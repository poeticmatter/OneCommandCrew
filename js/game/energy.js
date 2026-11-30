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

// Laser sweep: 1 enemy missile/drone, +1 per sweepEnergyPerTarget energy.
OCC.laserSweepCountFor = function laserSweepCountFor(energySpent, energyConfig) {
  return 1 + Math.floor(energySpent / energyConfig.laser.sweepEnergyPerTarget);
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

// Raising adds to any existing pool, capped at capacity. shield may be null. multiplier: the sweet-spot bonus.
OCC.raiseShield = function raiseShield(shield, energySpent, energyConfig, multiplier = 1) {
  const current = shield ? shield.pool : 0;
  const added = OCC.shieldPoolFor(energySpent, energyConfig) * multiplier;
  return { pool: Math.min(energyConfig.shield.poolCapacity, current + added) };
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
// The sweet spot as fractions of an Energy slot: the multiplier starts at rampStart and peaks at peak (mid-slot).
OCC.sweetSpotRange = function sweetSpotRange(energyConfig) {
  const peak = 0.5;
  return { rampStart: peak - energyConfig.perfectRampFraction, peak };
};

// How close to the middle a tap landed, 0 at the start of the band to 1 at the middle; null outside the band.
function sweetSpotCloseness(positionInSlot, energyConfig) {
  const { rampStart, peak } = OCC.sweetSpotRange(energyConfig);
  if (positionInSlot < rampStart || positionInSlot > peak) return null;
  return (positionInSlot - rampStart) / (peak - rampStart);
}

// Power multiplier for an Energy tap at this point in the slot (×1 outside the sweet spot).
OCC.sweetSpotMultiplier = function sweetSpotMultiplier(positionInSlot, energyConfig) {
  const closeness = sweetSpotCloseness(positionInSlot, energyConfig);
  if (closeness === null) return 1;
  const { sweetSpotMinMultiplier: min, sweetSpotMaxMultiplier: max } = energyConfig;
  return min + (max - min) * closeness;
};

// A tap this close to the middle counts as PERFECT (for feedback and the run log).
OCC.isPerfectTap = function isPerfectTap(positionInSlot, energyConfig) {
  const closeness = sweetSpotCloseness(positionInSlot, energyConfig);
  return closeness !== null && closeness >= 1 - energyConfig.perfectTolerance;
};

// What each Energy action would do right now with the stored energy (for slot previews).
OCC.energyPreview = function energyPreview(combat, energyConfig) {
  const energy = combat.player.energy;
  const raised = OCC.raiseShield(combat.player.shield, energy, energyConfig);
  return {
    laser: { damage: OCC.laserDamageFor(energy, energyConfig), sweepCount: OCC.laserSweepCountFor(energy, energyConfig) },
    railgun: { systemChance: OCC.railgunSystemChanceFor(energy, energyConfig) },
    shield: { laserReductionAfter: OCC.shieldReduction(raised, 'laser', energyConfig) },
  };
};
