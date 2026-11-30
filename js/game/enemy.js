// Enemy hull and systems: each system charges and acts on its own timer, can be damaged, knocked offline, and reboots.
window.OCC = window.OCC || {};

OCC.ENEMY_SYSTEMS = ['laser', 'missile', 'interceptor'];

OCC.createEnemy = function createEnemy(enemyConfig) {
  const systems = {};
  OCC.ENEMY_SYSTEMS.forEach((systemId) => {
    const systemConfig = enemyConfig.systems[systemId];
    systems[systemId] = { hp: systemConfig.maxHp, chargeTimer: systemConfig.chargeSeconds, offlineTimer: 0, disruptedTimer: 0 };
  });
  // graceSeconds: while above 0 the enemy holds fire — its systems don't charge and exposure doesn't rotate.
  return { hull: enemyConfig.maxHull, systems, exposedId: 'laser', exposedTimer: enemyConfig.exposedSwapSeconds, graceSeconds: enemyConfig.graceSeconds };
};

OCC.isSystemOnline = function isSystemOnline(system) {
  return system.offlineTimer <= 0;
};

// Disrupted (jammed) systems are online (damageable, can be exposed) but don't charge or act.
OCC.isSystemDisrupted = function isSystemDisrupted(system) {
  return system.disruptedTimer > 0;
};

OCC.systemEffectiveness = function systemEffectiveness(enemy, systemId, enemyConfig) {
  const system = enemy.systems[systemId];
  if (!OCC.isSystemOnline(system)) return 0;
  const fraction = system.hp / enemyConfig.systems[systemId].maxHp;
  return enemyConfig.minEffectiveness + (1 - enemyConfig.minEffectiveness) * fraction;
};

function pickNextExposed(enemy) {
  const candidates = OCC.ENEMY_SYSTEMS.filter((systemId) => systemId !== enemy.exposedId && OCC.isSystemOnline(enemy.systems[systemId]));
  if (candidates.length === 0) return enemy.exposedId;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function updateExposed(enemy, dt, enemyConfig, events) {
  const exposedTimer = enemy.exposedTimer - dt;
  const isExposedOffline = !OCC.isSystemOnline(enemy.systems[enemy.exposedId]);
  if (exposedTimer > 0 && !isExposedOffline) return { ...enemy, exposedTimer };
  const exposedId = pickNextExposed(enemy);
  if (exposedId !== enemy.exposedId) events.push({ type: 'exposedSwap', systemId: exposedId });
  return { ...enemy, exposedId, exposedTimer: enemyConfig.exposedSwapSeconds };
}

// Returns the enemy after its systems tick. Actions it takes are pushed to events as 'enemyAct' for combat.js to resolve.
function updateSystems(enemy, dt, enemyConfig, events) {
  const systems = { ...enemy.systems };
  OCC.ENEMY_SYSTEMS.forEach((systemId) => {
    const system = systems[systemId];
    const systemConfig = enemyConfig.systems[systemId];
    if (!OCC.isSystemOnline(system)) {
      const offlineTimer = system.offlineTimer - dt;
      if (offlineTimer > 0) {
        systems[systemId] = { ...system, offlineTimer };
        return;
      }
      systems[systemId] = { hp: systemConfig.maxHp * enemyConfig.rebootHpFraction, chargeTimer: systemConfig.chargeSeconds, offlineTimer: 0, disruptedTimer: 0 };
      events.push({ type: 'systemRebooted', systemId });
      return;
    }
    // Jammed by a disruptor (disruptors.js sets disruptedTimer): the system holds its charge.
    if (OCC.isSystemDisrupted(system)) return;
    const chargeTimer = system.chargeTimer - dt;
    if (systemId === 'laser' && Math.ceil(chargeTimer) < Math.ceil(system.chargeTimer) && chargeTimer > 0) {
      events.push({ type: 'countdownTick', secondsLeft: Math.ceil(chargeTimer) });
    }
    if (chargeTimer > 0) {
      systems[systemId] = { ...system, chargeTimer };
      return;
    }
    systems[systemId] = { ...system, chargeTimer: chargeTimer + systemConfig.chargeSeconds };
    events.push({ type: 'enemyAct', systemId });
  });
  return { ...enemy, systems };
}

OCC.updateEnemy = function updateEnemy(enemy, dt, enemyConfig, events) {
  if (enemy.graceSeconds > 0) {
    const graceSeconds = Math.max(0, enemy.graceSeconds - dt);
    if (graceSeconds === 0) events.push({ type: 'graceEnded' });
    return { ...enemy, graceSeconds };
  }
  return updateExposed(updateSystems(enemy, dt, enemyConfig, events), dt, enemyConfig, events);
};

// Keeps the enemy from firing for at least this many more seconds (used while the tutorial runs).
OCC.holdEnemyFire = function holdEnemyFire(state, seconds) {
  return { ...state, enemy: { ...state.enemy, graceSeconds: Math.max(state.enemy.graceSeconds, seconds) } };
};

// System damage goes to the exposed system; if it's offline, or the hit destroys it, the rest spills onto the hull.
OCC.damageEnemy = function damageEnemy(enemy, { hullDamage, systemDamage }, enemyConfig, events) {
  const systemId = enemy.exposedId;
  const system = enemy.systems[systemId];
  let spill = 0;
  let systems = enemy.systems;
  if (systemDamage > 0 && OCC.isSystemOnline(system)) {
    const hp = Math.max(0, system.hp - systemDamage);
    spill = Math.max(0, systemDamage - system.hp);
    const isDestroyed = hp === 0;
    systems = { ...systems, [systemId]: { ...system, hp, offlineTimer: isDestroyed ? enemyConfig.offlineSeconds : 0 } };
    events.push({ type: 'systemDamaged', systemId, damage: systemDamage - spill, hpAfter: hp });
    if (isDestroyed) events.push({ type: 'systemDestroyed', systemId });
  } else {
    spill = systemDamage;
  }
  const hull = Math.max(0, enemy.hull - hullDamage - spill);
  return { enemy: { ...enemy, systems, hull }, totalHullDamage: hullDamage + spill, systemId };
};
