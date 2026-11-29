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

// A raised shield: stronger and longer with more energy. Shields stay weak against missiles.
OCC.shieldFor = function shieldFor(energySpent, energyConfig) {
  const shield = energyConfig.shield;
  const laserReduction = between(shield.baseLaserReduction, shield.maxLaserReduction, energySpent, shield.stepFraction);
  const durationSeconds = between(shield.baseSeconds, shield.maxSeconds, energySpent, shield.stepFraction);
  return { laserReduction, missileReduction: laserReduction * shield.missileShare, durationSeconds, remaining: durationSeconds };
};

// attackKind: 'laser' (lasers and similar, including drone fire) or 'missile'. shield may be null.
OCC.shieldReduction = function shieldReduction(shield, attackKind) {
  if (!shield) return 0;
  return attackKind === 'missile' ? shield.missileReduction : shield.laserReduction;
};

OCC.updateShield = function updateShield(shield, dt, events) {
  if (!shield) return null;
  const remaining = shield.remaining - dt;
  if (remaining > 0) return { ...shield, remaining };
  events.push({ type: 'shieldExpired' });
  return null;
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
