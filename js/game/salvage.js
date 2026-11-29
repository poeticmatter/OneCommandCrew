// Salvage hold actions: Collect, Ammo, Repair. Pure: functions return new state and push events.
// The hold itself (player.hold, heldSeconds) is shared with Deploy and managed in hold.js.
window.OCC = window.OCC || {};

function updateRepair(state, dt, config) {
  const repairConfig = config.salvage.repair;
  const { player } = state;
  if (player.hull >= config.player.maxHull) return state;
  const ramp = Math.min(repairConfig.maxRampMultiplier, 1 + repairConfig.rampPerSecond * player.hold.heldSeconds);
  const materialsSpent = repairConfig.materialsPerSecond * dt;
  // Repair needs materials; with too few the hold auto-releases (see holdStopReason).
  if (player.materials < materialsSpent) return state;
  const hull = Math.min(config.player.maxHull, player.hull + repairConfig.hullPerSecond * ramp * dt);
  const hold = { ...player.hold, repaired: player.hold.repaired + (hull - player.hull), materialsSpent: player.hold.materialsSpent + materialsSpent };
  return { ...state, player: { ...player, hull, materials: player.materials - materialsSpent, hold } };
}

function updateBuildAmmo(state, dt, config, events) {
  const buildConfig = config.salvage.buildAmmo;
  const { player } = state;
  if (player.ammo >= config.player.maxAmmo) return state;
  const progressGain = dt / buildConfig.secondsPerAmmo;
  const materialsNeeded = progressGain * buildConfig.materialsPerAmmo;
  if (player.materials < materialsNeeded) return state;
  let ammoProgress = player.hold.ammoProgress + progressGain;
  let { ammo } = player;
  let ammoBuilt = player.hold.ammoBuilt;
  if (ammoProgress >= 1) {
    ammoProgress -= 1;
    ammo += 1;
    ammoBuilt += 1;
    events.push({ type: 'ammoBuilt', ammoAfter: ammo });
  }
  const hold = { ...player.hold, ammoProgress, ammoBuilt, materialsSpent: player.hold.materialsSpent + materialsNeeded };
  return { ...state, player: { ...player, ammo, materials: player.materials - materialsNeeded, hold } };
}

const SALVAGE_EFFECTS = {
  repair: updateRepair,
  buildAmmo: updateBuildAmmo,
  collect: (state) => state, // the tractor pull itself happens in updatePickups
};

OCC.updateSalvageHold = function updateSalvageHold(state, dt, config, events) {
  return SALVAGE_EFFECTS[state.player.hold.id](state, dt, config, events);
};
