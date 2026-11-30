// Enemy hull and systems: each system charges and acts on its own timer, can be damaged, knocked offline, and reboots.
window.OCC = window.OCC || {};

OCC.ENEMY_SYSTEMS = ['laser', 'missile', 'interceptor'];

// Countdown length for a system's next cycle: the opening cycles get extra time, then the normal chargeSeconds.
function countdownFor(systemConfig, enemyConfig, cyclesFired) {
  return systemConfig.chargeSeconds + (enemyConfig.openingExtraSeconds[cyclesFired] || 0);
}

OCC.createEnemy = function createEnemy(enemyConfig) {
  const systems = {};
  OCC.ENEMY_SYSTEMS.forEach((systemId) => {
    const systemConfig = enemyConfig.systems[systemId];
    const firstCountdown = countdownFor(systemConfig, enemyConfig, 0);
    // chargeDuration: the length of the current countdown (for the charge ring); cyclesFired: how many times it has acted.
    systems[systemId] = { hp: systemConfig.maxHp, chargeTimer: firstCountdown, chargeDuration: firstCountdown, cyclesFired: 0, offlineTimer: 0, disruptedTimer: 0 };
  });
  // isHoldingFire: during the tutorial the enemy's systems are held offline — nothing charges and exposure doesn't rotate.
  return { hull: enemyConfig.maxHull, systems, exposedId: 'laser', exposedTimer: enemyConfig.exposedSwapSeconds, isHoldingFire: false };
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
      systems[systemId] = {
        ...system, hp: systemConfig.maxHp * enemyConfig.rebootHpFraction,
        chargeTimer: systemConfig.chargeSeconds, chargeDuration: systemConfig.chargeSeconds, offlineTimer: 0, disruptedTimer: 0,
      };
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
    const cyclesFired = system.cyclesFired + 1;
    const nextCountdown = countdownFor(systemConfig, enemyConfig, cyclesFired);
    systems[systemId] = { ...system, cyclesFired, chargeTimer: chargeTimer + nextCountdown, chargeDuration: nextCountdown };
    events.push({ type: 'enemyAct', systemId });
  });
  return { ...enemy, systems };
}

OCC.updateEnemy = function updateEnemy(enemy, dt, enemyConfig, events) {
  if (enemy.isHoldingFire) return enemy;
  return updateExposed(updateSystems(enemy, dt, enemyConfig, events), dt, enemyConfig, events);
};

// The tutorial holds the enemy's systems offline; releasing brings them online with their opening countdowns intact.
OCC.holdEnemyFire = function holdEnemyFire(state) {
  return { ...state, enemy: { ...state.enemy, isHoldingFire: true } };
};

OCC.releaseEnemyFire = function releaseEnemyFire(state) {
  const events = state.enemy.isHoldingFire ? [{ type: 'enemyOnline' }] : [];
  return { state: { ...state, enemy: { ...state.enemy, isHoldingFire: false } }, events };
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
