// Combat rules: player actions, enemy actions, impacts. Pure: functions return { state, events } with new state.
window.OCC = window.OCC || {};

OCC.createCombat = function createCombat(config) {
  return {
    elapsed: 0,
    outcome: null, // null | 'won' | 'lost'
    nextId: 1,
    player: { hull: config.player.maxHull, ammo: config.player.startingMissileAmmo, power: OCC.createPower() },
    enemy: OCC.createEnemy(config.enemy),
    missiles: [], // { id, owner, damage, systemShare, flightSeconds, age, lane, isSweetSpot }
    drones: [], // { id, owner, fireTimer }
  };
};

function withOutcome(state, events) {
  if (state.outcome) return state;
  if (state.enemy.hull <= 0) {
    events.push({ type: 'won' });
    return { ...state, outcome: 'won' };
  }
  if (state.player.hull <= 0) {
    events.push({ type: 'lost' });
    return { ...state, outcome: 'lost' };
  }
  return state;
}

function hitPlayer(state, rawDamage, attackKind, config) {
  const reduction = OCC.shieldReduction(state.player.power, attackKind, config.power);
  const damage = Math.round(rawDamage * (1 - reduction));
  const hull = Math.max(0, state.player.hull - damage);
  return { state: { ...state, player: { ...state.player, hull } }, damage, prevented: rawDamage - damage, hullAfter: hull };
}

function hitEnemy(state, { hullDamage, systemDamage }, config, events) {
  const result = OCC.damageEnemy(state.enemy, { hullDamage, systemDamage }, config.enemy, events);
  return { state: { ...state, enemy: result.enemy }, totalHullDamage: result.totalHullDamage, systemId: result.systemId };
}

// --- Enemy actions -------------------------------------------------------

const ENEMY_ACTIONS = {
  laser(state, config, events) {
    const effectiveness = OCC.systemEffectiveness(state.enemy, 'laser', config.enemy);
    const rawDamage = Math.round(config.enemy.systems.laser.damage * effectiveness);
    const hit = hitPlayer(state, rawDamage, 'laser', config);
    events.push({ type: 'enemyLaserHit', rawDamage, damage: hit.damage, prevented: hit.prevented, hullAfter: hit.hullAfter });
    return hit.state;
  },
  missile(state, config, events) {
    const systemConfig = config.enemy.systems.missile;
    const effectiveness = OCC.systemEffectiveness(state.enemy, 'missile', config.enemy);
    const count = Math.max(1, Math.round(systemConfig.salvo * effectiveness));
    let next = state;
    for (let i = 0; i < count; i++) {
      next = OCC.createMissile(next, { owner: 'enemy', damage: systemConfig.damage, systemShare: 0, flightSeconds: systemConfig.flightSeconds, isSweetSpot: false });
    }
    events.push({ type: 'missileLaunched', owner: 'enemy', count });
    return next;
  },
  interceptor(state, config, events) {
    const { state: next, deployCount } = OCC.createDrones(state, {
      owner: 'enemy', count: 1, maxActive: config.enemy.systems.interceptor.maxActive, fireIntervalSeconds: config.enemy.drone.fireIntervalSeconds,
    });
    if (deployCount > 0) events.push({ type: 'dronesDeployed', owner: 'enemy', count: deployCount });
    return next;
  },
};

// --- Per-tick resolution -------------------------------------------------

function resolveMissileArrivals(state, arrived, config, events) {
  let next = state;
  arrived.forEach((missile) => {
    if (missile.owner === 'enemy') {
      const hit = hitPlayer(next, missile.damage, 'missile', config);
      events.push({ type: 'missileImpact', owner: 'enemy', lane: missile.lane, rawDamage: missile.damage, damage: hit.damage, prevented: hit.prevented, hullAfter: hit.hullAfter });
      next = hit.state;
      return;
    }
    const systemDamage = Math.round(missile.damage * missile.systemShare);
    const hit = hitEnemy(next, { hullDamage: missile.damage - systemDamage, systemDamage }, config, events);
    events.push({ type: 'missileImpact', owner: 'player', damage: missile.damage, hullDamage: hit.totalHullDamage, systemId: hit.systemId, isSweetSpot: missile.isSweetSpot, lane: missile.lane, hullAfter: hit.state.enemy.hull });
    next = hit.state;
  });
  return next;
}

function resolveDroneHullShots(state, droneEvents, config, events) {
  let next = state;
  droneEvents.forEach((event) => {
    if (event.targetKind !== 'hull') {
      events.push(event);
      return;
    }
    if (event.owner === 'player') {
      const damage = Math.round(config.weapons.interceptors.hullDamage * OCC.weaponMultiplier(next.player.power, config.power));
      const hit = hitEnemy(next, { hullDamage: damage, systemDamage: 0 }, config, events);
      events.push({ ...event, damage, hullAfter: hit.state.enemy.hull });
      next = hit.state;
      return;
    }
    const hit = hitPlayer(next, config.enemy.drone.hullDamage, 'laser', config);
    events.push({ ...event, rawDamage: config.enemy.drone.hullDamage, damage: hit.damage, prevented: hit.prevented, hullAfter: hit.hullAfter });
    next = hit.state;
  });
  return next;
}

OCC.updateCombat = function updateCombat(state, dt, config) {
  if (state.outcome) return { state, events: [] };
  const events = [];
  let next = { ...state, elapsed: state.elapsed + dt };
  next = { ...next, player: { ...next.player, power: OCC.updatePowerFade(next.player.power, dt, config.power) } };

  const enemyEvents = [];
  next = { ...next, enemy: OCC.updateEnemy(next.enemy, dt, config.enemy, enemyEvents) };
  enemyEvents.forEach((event) => {
    if (event.type === 'enemyAct') next = ENEMY_ACTIONS[event.systemId](next, config, events);
    else events.push(event);
  });

  const droneEvents = [];
  const fireIntervalFor = (owner) => (owner === 'player' ? config.weapons.interceptors.fireIntervalSeconds : config.enemy.drone.fireIntervalSeconds);
  next = OCC.updateDrones(next, dt, fireIntervalFor, droneEvents);
  next = resolveDroneHullShots(next, droneEvents, config, events);

  const { inFlight, arrived } = OCC.advanceMissiles(next.missiles, dt);
  next = resolveMissileArrivals({ ...next, missiles: inFlight }, arrived, config, events);
  return { state: withOutcome(next, events), events };
};

// --- Player actions ------------------------------------------------------

function fireDamage(state, baseDamage, isSweetSpot, config) {
  const sweet = isSweetSpot ? config.weapons.sweetSpotMultiplier : 1;
  return Math.round(baseDamage * sweet * OCC.weaponMultiplier(state.player.power, config.power));
}

const PLAYER_WEAPONS = {
  laser(state, isSweetSpot, config, events) {
    const damage = fireDamage(state, config.weapons.laser.hullDamage, isSweetSpot, config);
    const hit = hitEnemy(state, { hullDamage: damage, systemDamage: 0 }, config, events);
    events.push({ type: 'playerFire', weaponId: 'laser', isSweetSpot, damage, hullDamage: hit.totalHullDamage, systemDamage: 0, hullAfter: hit.state.enemy.hull });
    return hit.state;
  },
  railgun(state, isSweetSpot, config, events) {
    const damage = fireDamage(state, config.weapons.railgun.damage, isSweetSpot, config);
    const systemDamage = Math.round(damage * config.weapons.railgun.systemShare);
    const hit = hitEnemy(state, { hullDamage: damage - systemDamage, systemDamage }, config, events);
    events.push({ type: 'playerFire', weaponId: 'railgun', isSweetSpot, damage, hullDamage: hit.totalHullDamage, systemDamage, systemId: hit.systemId, hullAfter: hit.state.enemy.hull });
    return hit.state;
  },
  missile(state, isSweetSpot, config, events) {
    if (state.player.ammo <= 0) {
      events.push({ type: 'fireFailed', weaponId: 'missile', reason: 'no ammo' });
      return state;
    }
    const missileConfig = config.weapons.missile;
    const damage = fireDamage(state, missileConfig.damage, isSweetSpot, config);
    const armed = { ...state, player: { ...state.player, ammo: state.player.ammo - 1 } };
    events.push({ type: 'missileLaunched', owner: 'player', count: 1, damage, isSweetSpot, ammoAfter: armed.player.ammo });
    return OCC.createMissile(armed, { owner: 'player', damage, systemShare: missileConfig.systemShare, flightSeconds: missileConfig.flightSeconds, isSweetSpot });
  },
  interceptors(state, isSweetSpot, config, events) {
    const interceptorConfig = config.weapons.interceptors;
    const count = interceptorConfig.deployCount * (isSweetSpot ? config.weapons.sweetSpotMultiplier : 1);
    const { state: next, deployCount } = OCC.createDrones(state, { owner: 'player', count, maxActive: interceptorConfig.maxActive, fireIntervalSeconds: interceptorConfig.fireIntervalSeconds });
    events.push({ type: 'dronesDeployed', owner: 'player', count: deployCount, requested: count, isSweetSpot });
    return next;
  },
};

OCC.applyFire = function applyFire(state, weaponId, isSweetSpot, config) {
  const events = [];
  const next = PLAYER_WEAPONS[weaponId](state, isSweetSpot, config, events);
  return { state: withOutcome(next, events), events };
};

OCC.applyPower = function applyPower(state, systemId, lapsPassed, config) {
  const { power, event } = OCC.applyPowerPick(state.player.power, systemId, lapsPassed, config.power);
  return { state: { ...state, player: { ...state.player, power } }, events: [event] };
};
