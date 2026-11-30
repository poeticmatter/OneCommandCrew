// Combat rules: player actions, enemy actions, impacts. Pure: functions return { state, events } with new state.
window.OCC = window.OCC || {};

OCC.createCombat = function createCombat(config) {
  return {
    elapsed: 0,
    outcome: null, // null | 'won' | 'lost'
    nextId: 1,
    player: {
      hull: config.player.maxHull, ammo: config.player.startingAmmo, materials: config.materials.starting,
      energy: 0, // stored by idle COMMAND sections, spent in full by any Energy action
      // The raised shield, if any (see energy.js). Runs start with one up.
      shield: { pool: config.player.startingShieldPool, fullBlockSeconds: 0 },
      hold: null, // the Deploy/Salvage action being held, if any (hold.js)
    },
    enemy: OCC.createEnemy(config.enemy),
    missiles: [], // { id, owner, damage, systemShare, flightSeconds, age, lane }
    drones: [], // { id, owner, fireTimer }
    disruptors: [], // { id, lane, age, flightSeconds, life, lifeSeconds, systemId } (disruptors.js)
    pickups: [], // { id, x, y, vx, vy, value, age, ... } collectable materials
    upgrades: OCC.createUpgrades(),
  };
};

OCC.withOutcome = function withOutcome(state, events) {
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
};

function hitPlayer(state, rawDamage, attackKind, config, events) {
  const { shield } = state.player;
  const isFullBlock = OCC.shieldReduction(shield, attackKind, config.energy) >= 1;
  const absorbed = OCC.absorbHit(shield, rawDamage, attackKind, config.energy);
  const damage = Math.round(rawDamage - absorbed.blocked);
  const prevented = rawDamage - damage;
  const hull = Math.max(0, state.player.hull - damage);
  if (shield && !absorbed.shield) events.push({ type: 'shieldBroken' });
  return {
    state: { ...state, player: { ...state.player, hull, shield: absorbed.shield } },
    damage, prevented, hullAfter: hull, shieldPoolAfter: absorbed.shield ? absorbed.shield.pool : 0, isFullBlock: isFullBlock && damage === 0,
  };
}

// Each enemy laser shot may also kill one of your drones; the stronger your shield, the less likely.
function laserMayKillDrone(state, laserReduction, events) {
  const target = state.drones.find((drone) => drone.owner === 'player');
  if (!target || Math.random() >= 1 - laserReduction) return state;
  events.push({ type: 'droneLost', cause: 'laser', ...OCC.dronePosition(state, target.id) });
  return { ...state, drones: state.drones.filter((drone) => drone.id !== target.id) };
}

OCC.hitEnemy = function hitEnemy(state, { hullDamage, systemDamage }, config, events) {
  const result = OCC.damageEnemy(state.enemy, { hullDamage, systemDamage }, config.enemy, events);
  return { state: { ...state, enemy: result.enemy }, totalHullDamage: result.totalHullDamage, systemId: result.systemId };
};

// --- Enemy actions -------------------------------------------------------

const ENEMY_ACTIONS = {
  laser(state, config, events) {
    const effectiveness = OCC.systemEffectiveness(state.enemy, 'laser', config.enemy);
    const rawDamage = Math.round(config.enemy.systems.laser.damage * effectiveness);
    const reduction = OCC.shieldReduction(state.player.shield, 'laser', config.energy);
    const hit = hitPlayer(state, rawDamage, 'laser', config, events);
    events.push({ type: 'enemyLaserHit', rawDamage, damage: hit.damage, prevented: hit.prevented, hullAfter: hit.hullAfter, shieldPoolAfter: hit.shieldPoolAfter, isFullBlock: hit.isFullBlock });
    return laserMayKillDrone(OCC.laserDestroysDisruptor(hit.state, events), reduction, events);
  },
  missile(state, config, events) {
    const systemConfig = config.enemy.systems.missile;
    const effectiveness = OCC.systemEffectiveness(state.enemy, 'missile', config.enemy);
    const count = Math.max(1, Math.round(systemConfig.salvo * effectiveness));
    let next = state;
    for (let i = 0; i < count; i++) {
      next = OCC.createMissile(next, { owner: 'enemy', damage: systemConfig.damage, systemShare: 0, flightSeconds: systemConfig.flightSeconds });
    }
    events.push({ type: 'missileLaunched', owner: 'enemy', count });
    return next;
  },
  interceptor(state, config, events) {
    const { state: next, deployCount } = OCC.createDrones(state, {
      owner: 'enemy', count: config.enemy.systems.interceptor.perDeploy, maxActive: config.enemy.systems.interceptor.maxActive, fireIntervalSeconds: config.enemy.drone.fireIntervalSeconds,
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
      const hit = hitPlayer(next, missile.damage, 'missile', config, events);
      events.push({ type: 'missileImpact', owner: 'enemy', lane: missile.lane, rawDamage: missile.damage, damage: hit.damage, prevented: hit.prevented, hullAfter: hit.hullAfter });
      next = hit.state;
      return;
    }
    const systemDamage = Math.round(missile.damage * missile.systemShare);
    const hit = OCC.hitEnemy(next, { hullDamage: missile.damage - systemDamage, systemDamage }, config, events);
    events.push({ type: 'missileImpact', owner: 'player', damage: missile.damage, hullDamage: hit.totalHullDamage, systemDamage, systemId: hit.systemId, lane: missile.lane, hullAfter: hit.state.enemy.hull });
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
      const damage = config.deploy.interceptors.hullDamage;
      const hit = OCC.hitEnemy(next, { hullDamage: damage, systemDamage: 0 }, config, events);
      events.push({ ...event, damage, hullAfter: hit.state.enemy.hull });
      next = hit.state;
      return;
    }
    const hit = hitPlayer(next, config.enemy.drone.hullDamage, 'laser', config, events);
    events.push({ ...event, rawDamage: config.enemy.drone.hullDamage, damage: hit.damage, prevented: hit.prevented, hullAfter: hit.hullAfter });
    next = hit.state;
  });
  return next;
}

// --- Materials -----------------------------------------------------------

function randomHullPoint() {
  const { left, right, y } = OCC.WORLD.enemyHullTop;
  return { x: left + Math.random() * (right - left), y };
}

// Hits on the enemy knock debris loose; shot-down missiles and destroyed drones (either side) leave salvage.
function dropFor(event, config) {
  const materials = config.materials;
  const fromDamage = (hullDamage, systemDamage) => OCC.materialsFromDamage(hullDamage, materials.hullDamagePerMaterial)
    + OCC.materialsFromDamage(systemDamage || 0, materials.systemDamagePerMaterial);
  if (event.type === 'playerFire' && event.weaponId !== 'shield') return { ...randomHullPoint(), value: fromDamage(event.hullDamage, event.systemDamage) };
  if (event.type === 'missileImpact' && event.owner === 'player') {
    return { x: OCC.missileLaneX(event.lane), y: OCC.WORLD.enemyHullTop.y, value: fromDamage(event.hullDamage, event.systemDamage) };
  }
  if (event.type === 'laserSweep') {
    return { x: event.x, y: event.y, value: event.targetKind === 'missile' ? materials.fromDestroyedMissile : materials.fromDestroyedDrone };
  }
  if (event.type !== 'droneShot') return null;
  if (event.targetKind === 'missile') return { x: event.x, y: event.y, value: materials.fromDestroyedMissile };
  if (event.targetKind === 'drone') return { x: event.x, y: event.y, value: materials.fromDestroyedDrone };
  if (event.owner === 'player') return { ...randomHullPoint(), value: fromDamage(event.damage, 0) };
  return null;
}

OCC.spawnDrops = function spawnDrops(state, events, config) {
  return events.reduce((next, event) => {
    const drop = dropFor(event, config);
    return drop ? OCC.spawnMaterials(next, drop) : next;
  }, state);
};

function updateMaterials(state, dt, config, events) {
  const { hold } = state.player;
  const isCollecting = Boolean(hold) && hold.id === 'collect';
  const pickupEvents = [];
  const next = OCC.updatePickups(state, dt, { isCollecting }, config, pickupEvents);
  events.push(...pickupEvents);
  const collected = pickupEvents.filter((event) => event.type === 'materialsCollected').reduce((total, event) => total + event.value, 0);
  if (!isCollecting || collected === 0) return next;
  return { ...next, player: { ...next.player, hold: { ...next.player.hold, collected: next.player.hold.collected + collected } } };
}

// --- Tick ------------------------------------------------------------------

// activeMenuId: the sub-menu the dial is in (its upgrade meter pauses), or null.
OCC.updateCombat = function updateCombat(state, dt, config, { activeMenuId = null } = {}) {
  if (state.outcome) return { state, events: [] };
  const events = [];
  let next = { ...state, elapsed: state.elapsed + dt };
  next = { ...next, player: { ...next.player, shield: OCC.updateShield(next.player.shield, dt) } };
  next = OCC.updateHold(next, dt, config, events);
  next = { ...next, upgrades: OCC.updateUpgradeMeters(next.upgrades, dt, activeMenuId, config.upgrades, events) };
  next = OCC.updateDisruptors(next, dt, events);

  const enemyEvents = [];
  next = { ...next, enemy: OCC.updateEnemy(next.enemy, dt, config.enemy, enemyEvents) };
  enemyEvents.forEach((event) => {
    if (event.type === 'enemyAct') next = ENEMY_ACTIONS[event.systemId](next, config, events);
    else events.push(event);
  });

  const droneEvents = [];
  const fireIntervalFor = (owner) => (owner === 'player' ? config.deploy.interceptors.fireIntervalSeconds : config.enemy.drone.fireIntervalSeconds);
  next = OCC.updateDrones(next, dt, fireIntervalFor, droneEvents, config.deploy.interceptors.blastDeathChance);
  next = resolveDroneHullShots(next, droneEvents, config, events);

  const { inFlight, arrived } = OCC.advanceMissiles(next.missiles, dt);
  next = resolveMissileArrivals({ ...next, missiles: inFlight }, arrived, config, events);
  next = OCC.spawnDrops(next, events, config);
  next = updateMaterials(next, dt, config, events);
  return { state: OCC.withOutcome(next, events), events };
};

