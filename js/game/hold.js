// Hold-and-release actions (Deploy and Salvage). While held, player.hold tracks the action and its running totals.
window.OCC = window.OCC || {};

OCC.startHold = function startHold(state, slot) {
  const id = slot.holdKind === 'deploy' ? slot.itemId : slot.utilityId;
  // isReleaseQueued: the button was let go before the first Deploy item finished loading; release once it has.
  const hold = { holdKind: slot.holdKind, id, heldSeconds: 0, ammoProgress: 0, repaired: 0, materialsSpent: 0, ammoBuilt: 0, collected: 0, isReleaseQueued: false };
  return { state: { ...state, player: { ...state.player, hold } }, events: [{ type: 'holdStart', holdKind: slot.holdKind, id }] };
};

OCC.updateHold = function updateHold(state, dt, config, events) {
  const { hold } = state.player;
  if (!hold) return state;
  const held = { ...state, player: { ...state.player, hold: { ...hold, heldSeconds: hold.heldSeconds + dt } } };
  return hold.holdKind === 'salvage' ? OCC.updateSalvageHold(held, dt, config, events) : held;
};

OCC.endHold = function endHold(state, config) {
  const { hold } = state.player;
  if (!hold) return { state, events: [] };
  const events = [{ type: 'holdEnd', ...hold }];
  const released = { ...state, player: { ...state.player, hold: null } };
  const next = hold.holdKind === 'deploy' ? OCC.launchDeploy(released, hold.id, hold.heldSeconds, config, events) : released;
  return { state: next, events };
};

// How far ahead a hold checks whether it can keep going (about three frames).
const HOLD_LOOKAHEAD_SECONDS = 0.05;

// Why a Deploy of itemId held this long can't load any more, or null.
function deployLimitReason(state, itemId, heldSeconds, config) {
  const deployConfig = config.deploy;
  const ammoLimit = state.player.ammo;
  let slotLimit = Infinity;
  if (itemId === 'interceptors') {
    const active = state.drones.filter((drone) => drone.owner === 'player').length;
    slotLimit = deployConfig.interceptors.maxActive - active;
  }
  const limit = Math.min(deployConfig.maxPerDeploy, ammoLimit, slotLimit);
  if (OCC.deployCountFor(state, itemId, heldSeconds, config) < limit) return null;
  if (ammoLimit === 0) return 'no ammo';
  if (limit === slotLimit) return 'drones full';
  if (limit === ammoLimit) return 'out of ammo';
  return 'max loaded';
}

// Why the Salvage action utilityId can't run right now, or null. Also used for slot labels.
OCC.salvageBlockedReason = function salvageBlockedReason(state, utilityId, config) {
  const { player } = state;
  const salvage = config.salvage;
  if (utilityId === 'repair') {
    if (player.hull >= config.player.maxHull) return 'hull full';
    if (player.materials < salvage.repair.materialsPerSecond * HOLD_LOOKAHEAD_SECONDS) return 'no materials';
  }
  if (utilityId === 'buildAmmo') {
    if (player.ammo >= config.player.maxAmmo) return 'ammo full';
    const materialsPerSecond = salvage.buildAmmo.materialsPerAmmo / salvage.buildAmmo.secondsPerAmmo;
    if (player.materials < materialsPerSecond * HOLD_LOOKAHEAD_SECONDS) return 'no materials';
  }
  return null;
};

// Why the current hold can't usefully continue (so it should release itself), or null.
OCC.holdStopReason = function holdStopReason(state, config) {
  const { hold } = state.player;
  if (!hold) return null;
  return hold.holdKind === 'deploy'
    ? deployLimitReason(state, hold.id, hold.heldSeconds, config)
    : OCC.salvageBlockedReason(state, hold.id, config);
};

// What the current Deploy hold looks like right now (for the wheel readout).
OCC.deployPreview = function deployPreview(state, config) {
  const { hold } = state.player;
  const count = OCC.deployCountFor(state, hold.id, hold.heldSeconds, config);
  const isAtLimit = deployLimitReason(state, hold.id, hold.heldSeconds, config) !== null;
  const { progressToNext } = OCC.deployLoadFor(hold.heldSeconds, config);
  return { count, isAtLimit, progressToNext: isAtLimit ? 1 : progressToNext, isReleaseQueued: hold.isReleaseQueued };
};

// Letting go of a Deploy hold before its first item has loaded queues the release instead,
// as long as there is something to launch. Returns the new state, or null if it should release now.
OCC.queueEarlyRelease = function queueEarlyRelease(state, config) {
  const { hold } = state.player;
  if (!hold || hold.holdKind !== 'deploy') return null;
  const isNothingLoaded = OCC.deployCountFor(state, hold.id, hold.heldSeconds, config) === 0;
  if (!isNothingLoaded || deployLimitReason(state, hold.id, hold.heldSeconds, config)) return null;
  return { ...state, player: { ...state.player, hold: { ...hold, isReleaseQueued: true } } };
};

// A queued early release fires as soon as the first item is loaded.
OCC.isQueuedReleaseReady = function isQueuedReleaseReady(state, config) {
  const { hold } = state.player;
  return Boolean(hold && hold.isReleaseQueued) && OCC.deployCountFor(state, hold.id, hold.heldSeconds, config) >= 1;
};
