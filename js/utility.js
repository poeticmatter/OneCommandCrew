// Utility hold actions: Repair, Build Ammo, Collect, Disruption. Pure: functions return new state and push events.
window.OCC = window.OCC || {};

OCC.startUtility = function startUtility(state, utilityId) {
  const utility = { activeId: utilityId, heldSeconds: 0, ammoProgress: 0, repaired: 0, materialsSpent: 0, ammoBuilt: 0, collected: 0 };
  return { state: { ...state, player: { ...state.player, utility } }, events: [{ type: 'utilityStart', utilityId }] };
};

function utilityMultiplier(state, config) {
  return OCC.utilityMultiplier(state.player.power, config.power);
}

function updateRepair(state, dt, config) {
  const repairConfig = config.utility.repair;
  const { player } = state;
  if (player.hull >= config.player.maxHull) return state;
  const ramp = Math.min(repairConfig.maxRampMultiplier, 1 + repairConfig.rampPerSecond * player.utility.heldSeconds);
  const materialsWanted = repairConfig.materialsPerSecond * dt;
  const hasMaterials = player.materials >= materialsWanted;
  const materialsSpent = hasMaterials ? materialsWanted : 0;
  const rate = repairConfig.hullPerSecond * ramp * utilityMultiplier(state, config) * (hasMaterials ? 1 : repairConfig.noMaterialsRateFraction);
  const hull = Math.min(config.player.maxHull, player.hull + rate * dt);
  const utility = { ...player.utility, repaired: player.utility.repaired + (hull - player.hull), materialsSpent: player.utility.materialsSpent + materialsSpent };
  return { ...state, player: { ...player, hull, materials: player.materials - materialsSpent, utility } };
}

function updateBuildAmmo(state, dt, config, events) {
  const buildConfig = config.utility.buildAmmo;
  const { player } = state;
  if (player.ammo >= config.player.maxMissileAmmo) return state;
  const progressGain = (dt * utilityMultiplier(state, config)) / buildConfig.secondsPerMissile;
  const materialsNeeded = progressGain * buildConfig.materialsPerMissile;
  if (player.materials < materialsNeeded) return state;
  let ammoProgress = player.utility.ammoProgress + progressGain;
  let { ammo } = player;
  let ammoBuilt = player.utility.ammoBuilt;
  if (ammoProgress >= 1) {
    ammoProgress -= 1;
    ammo += 1;
    ammoBuilt += 1;
    events.push({ type: 'ammoBuilt', ammoAfter: ammo });
  }
  const utility = { ...player.utility, ammoProgress, ammoBuilt, materialsSpent: player.utility.materialsSpent + materialsNeeded };
  return { ...state, player: { ...player, ammo, materials: player.materials - materialsNeeded, utility } };
}

const CONTINUOUS_EFFECTS = {
  repair: updateRepair,
  buildAmmo: updateBuildAmmo,
  collect: (state) => state, // the tractor pull itself happens in updatePickups
  disruption: (state) => state, // charge time is heldSeconds; the effect fires on release
};

OCC.updateUtility = function updateUtility(state, dt, config, events) {
  const { utility } = state.player;
  if (!utility) return state;
  const held = { ...state, player: { ...state.player, utility: { ...utility, heldSeconds: utility.heldSeconds + dt } } };
  return CONTINUOUS_EFFECTS[utility.activeId](held, dt, config, events);
};

function fireDisruption(state, config, events) {
  const disruptionConfig = config.utility.disruption;
  const chargeSeconds = state.player.utility.heldSeconds * utilityMultiplier(state, config);
  const duration = Math.min(disruptionConfig.maxDisableSeconds, chargeSeconds * disruptionConfig.disableSecondsPerChargeSecond);
  const targets = OCC.ENEMY_SYSTEMS.filter((systemId) => OCC.isSystemOnline(state.enemy.systems[systemId]));
  if (targets.length === 0 || duration <= 0) {
    events.push({ type: 'disruptionFired', systemId: null, duration: 0, chargeSeconds });
    return state;
  }
  const systemId = targets[Math.floor(Math.random() * targets.length)];
  events.push({ type: 'disruptionFired', systemId, duration, chargeSeconds });
  return { ...state, enemy: OCC.disruptSystem(state.enemy, systemId, duration) };
}

OCC.endUtility = function endUtility(state, config) {
  const { utility } = state.player;
  if (!utility) return { state, events: [] };
  const events = [];
  const fired = utility.activeId === 'disruption' ? fireDisruption(state, config, events) : state;
  events.unshift({
    type: 'utilityEnd', utilityId: utility.activeId, heldSeconds: utility.heldSeconds,
    repaired: utility.repaired, materialsSpent: utility.materialsSpent, ammoBuilt: utility.ammoBuilt, collected: utility.collected,
  });
  return { state: { ...fired, player: { ...fired.player, utility: null } }, events };
};
