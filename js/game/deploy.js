// Deploy: hold to load more, release to launch. Each item (missile, interceptor, disruptor) costs 1 ammo.
window.OCC = window.OCC || {};

// How many items a hold of this length launches, limited by ammo and (for interceptors) free drone slots.
OCC.deployCountFor = function deployCountFor(state, itemId, heldSeconds, config) {
  const deployConfig = config.deploy;
  const loaded = Math.min(deployConfig.maxPerDeploy, 1 + Math.floor(heldSeconds / deployConfig.secondsPerExtra));
  let limit = state.player.ammo;
  if (itemId === 'interceptors') {
    const active = state.drones.filter((drone) => drone.owner === 'player').length;
    limit = Math.min(limit, deployConfig.interceptors.maxActive - active);
  }
  return Math.max(0, Math.min(loaded, limit));
};

const LAUNCHERS = {
  missile: (state, config) => OCC.createMissile(state, {
    owner: 'player', damage: config.deploy.missile.damage, systemShare: config.deploy.missile.systemShare,
    flightSeconds: config.deploy.missile.flightSeconds, isSweetSpot: false,
  }),
  interceptors: (state, config) => OCC.createDrones(state, {
    owner: 'player', count: 1, maxActive: config.deploy.interceptors.maxActive, fireIntervalSeconds: config.deploy.interceptors.fireIntervalSeconds,
  }).state,
  disruptor: (state, config) => OCC.createDisruptor(state, config.deploy.disruptor),
};

OCC.launchDeploy = function launchDeploy(state, itemId, heldSeconds, config, events) {
  const count = OCC.deployCountFor(state, itemId, heldSeconds, config);
  if (count === 0) {
    const reason = state.player.ammo === 0 ? 'no ammo' : 'drones full';
    events.push({ type: 'fireFailed', weaponId: itemId, reason });
    return state;
  }
  let next = { ...state, player: { ...state.player, ammo: state.player.ammo - count } };
  for (let i = 0; i < count; i++) next = LAUNCHERS[itemId](next, config);
  events.push({ type: 'deployLaunched', itemId, count, heldSeconds, ammoAfter: next.player.ammo });
  return next;
};
