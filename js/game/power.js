// Power diversion: one boosted system at a time; boosts build with laps and fade once abandoned.
window.OCC = window.OCC || {};

OCC.POWER_SYSTEMS = ['shields', 'weapons', 'mechanics'];

OCC.createPower = function createPower() {
  return {
    boosted: null,
    levels: { shields: 0, weapons: 0, mechanics: 0 },
    fadeTimers: { shields: 0, weapons: 0, mechanics: 0 },
  };
};

// Re-picking the boosted system adds onto it; picking another moves the boost and the old one starts fading.
OCC.applyPowerPick = function applyPowerPick(power, systemId, lapsPassed, powerConfig) {
  const levelsAdded = powerConfig.baseLevelsPerPick + lapsPassed;
  const levelAfter = Math.min(powerConfig.maxLevel, power.levels[systemId] + levelsAdded);
  return {
    power: {
      boosted: systemId,
      levels: { ...power.levels, [systemId]: levelAfter },
      fadeTimers: { ...power.fadeTimers, [systemId]: 0 },
    },
    event: { type: 'powerPick', systemId, levelsAdded, levelAfter, previousBoosted: power.boosted },
  };
};

OCC.updatePowerFade = function updatePowerFade(power, dt, powerConfig) {
  const levels = { ...power.levels };
  const fadeTimers = { ...power.fadeTimers };
  OCC.POWER_SYSTEMS.forEach((systemId) => {
    if (systemId === power.boosted || levels[systemId] === 0) {
      fadeTimers[systemId] = 0;
      return;
    }
    fadeTimers[systemId] += dt;
    if (fadeTimers[systemId] >= powerConfig.fadeSecondsPerLevel) {
      fadeTimers[systemId] -= powerConfig.fadeSecondsPerLevel;
      levels[systemId] -= 1;
    }
  });
  return { ...power, levels, fadeTimers };
};

// attackKind: 'laser' (lasers and similar, including drone fire) or 'missile'.
OCC.shieldReduction = function shieldReduction(power, attackKind, powerConfig) {
  const level = power.levels.shields;
  const reduction = attackKind === 'missile'
    ? powerConfig.shieldMissileReductionBase + level * powerConfig.shieldMissileReductionPerLevel
    : powerConfig.shieldLaserReductionBase + level * powerConfig.shieldLaserReductionPerLevel;
  return Math.min(powerConfig.maxShieldReduction, reduction);
};

OCC.utilityMultiplier = function utilityMultiplier(power, powerConfig) {
  return 1 + power.levels.mechanics * powerConfig.utilityBoostPerLevel;
};

OCC.weaponMultiplier = function weaponMultiplier(power, powerConfig) {
  return 1 + power.levels.weapons * powerConfig.weaponDamagePerLevel;
};
