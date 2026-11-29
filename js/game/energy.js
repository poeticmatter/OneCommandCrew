// Energy: stored by idling on COMMAND (1 per untouched section), spent in full by any Energy action.
// Every Energy action scales with energy spent through curve(e) = 1 - (1 - step)^e: big first gains,
// smaller after, never reaching the maximum.
window.OCC = window.OCC || {};

function curve(energySpent, stepFraction) {
  return 1 - Math.pow(1 - stepFraction, energySpent);
}

function between(base, max, energySpent, stepFraction) {
  return base + (max - base) * curve(energySpent, stepFraction);
}

OCC.laserDamageFor = function laserDamageFor(energySpent, energyConfig) {
  const laser = energyConfig.laser;
  return Math.round(laser.baseDamage * (1 + laser.maxBonusMultiplier * curve(energySpent, laser.stepFraction)));
};

OCC.railgunSystemChanceFor = function railgunSystemChanceFor(energySpent, energyConfig) {
  const railgun = energyConfig.railgun;
  return between(railgun.baseSystemChance, railgun.maxSystemChance, energySpent, railgun.stepFraction);
};

// Pool added by raising a shield with this much energy (diminishing returns).
OCC.shieldPoolFor = function shieldPoolFor(energySpent, energyConfig) {
  const shield = energyConfig.shield;
  return between(shield.basePoolAdded, shield.maxPoolAdded, energySpent, shield.stepFraction);
};

// Raising adds to any existing pool, capped at capacity. shield may be null.
OCC.raiseShield = function raiseShield(shield, energySpent, energyConfig) {
  const current = shield ? shield.pool : 0;
  return { pool: Math.min(energyConfig.shield.poolCapacity, current + OCC.shieldPoolFor(energySpent, energyConfig)) };
};

// attackKind: 'laser' (lasers and similar, including drone fire) or 'missile'. shield may be null.
OCC.shieldReduction = function shieldReduction(shield, attackKind, energyConfig) {
  if (!shield) return 0;
  const config = energyConfig.shield;
  const laserReduction = config.fullLaserReduction * (shield.pool / config.poolCapacity);
  return attackKind === 'missile' ? laserReduction * config.missileShare : laserReduction;
};

// The shield pays for what it blocks; a nearly empty pool collapses.
OCC.absorbIntoShield = function absorbIntoShield(shield, blockedDamage, energyConfig) {
  if (!shield) return null;
  const pool = shield.pool - blockedDamage;
  return pool < energyConfig.shield.minimumPool ? null : { pool };
};

// Fraction of stored energy a tap spends, from where in the slot it landed (0 = slot start, 1 = slot end).
// Savings rise through the ramp before the middle, peak at the middle, and stop right after it.
OCC.energySpendFraction = function energySpendFraction(positionInSlot, energyConfig) {
  const middle = 0.5;
  const rampStart = middle - energyConfig.perfectRampFraction;
  if (positionInSlot < rampStart || positionInSlot > middle) return 1;
  const closeness = (positionInSlot - rampStart) / energyConfig.perfectRampFraction;
  return 1 - closeness * (1 - energyConfig.perfectSpendFraction);
};
