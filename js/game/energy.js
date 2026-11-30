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

// Railgun damage scales with energy like the laser's; hull and system damage scale together.
OCC.railgunDamageFor = function railgunDamageFor(energySpent, energyConfig) {
  const railgun = energyConfig.railgun;
  const scale = 1 + railgun.maxBonusMultiplier * curve(energySpent, railgun.stepFraction);
  return { hullDamage: Math.round(railgun.hullDamage * scale), systemDamage: Math.round(railgun.systemDamage * scale) };
};

// Sweet-spot strength as 0..1: 0 outside the band, a little at its start, 1 at the middle.
OCC.sweetSpotStrength = function sweetSpotStrength(positionInSlot, energyConfig) {
  const multiplier = OCC.sweetSpotMultiplier(positionInSlot, energyConfig);
  return (multiplier - 1) / (energyConfig.sweetSpotMaxMultiplier - 1);
};

// Laser sweep: 1 enemy missile/drone, plus up to maxExtraSweeps from the sweet spot.
OCC.laserSweepCountFor = function laserSweepCountFor(sweetStrength, energyConfig) {
  return 1 + Math.round(energyConfig.laser.maxExtraSweeps * sweetStrength);
};

// Railgun's chance to also hit the exposed system rises with the sweet spot.
OCC.railgunSystemChanceFor = function railgunSystemChanceFor(sweetStrength, energyConfig) {
  const railgun = energyConfig.railgun;
  return railgun.baseSystemChance + (railgun.maxSystemChance - railgun.baseSystemChance) * sweetStrength;
};

// --- Shield ---------------------------------------------------------------
// A pool that blocks a fixed share of each hit and pays for what it blocks. See config.energy.shield.

// Pool added by raising a shield with this much energy. Mild diminishing returns: big shields are fire-and-forget.
OCC.shieldPoolFor = function shieldPoolFor(energySpent, energyConfig) {
  const shield = energyConfig.shield;
  return shield.basePoolAdded + shield.energyPoolCoefficient * Math.pow(energySpent, shield.energyPoolExponent);
};

// Seconds of 100% laser block a sweet-spot tap adds (0 outside the band, the full window at the middle).
OCC.fullBlockSecondsFor = function fullBlockSecondsFor(sweetStrength, energyConfig) {
  return energyConfig.shield.fullBlockMaxSeconds * sweetStrength;
};

// Raising adds to the pool and to any running full-block window (no caps). shield may be null.
OCC.raiseShield = function raiseShield(shield, energySpent, energyConfig, sweetStrength = 0) {
  const pool = (shield ? shield.pool : 0) + OCC.shieldPoolFor(energySpent, energyConfig);
  const fullBlockSeconds = (shield ? shield.fullBlockSeconds : 0) + OCC.fullBlockSecondsFor(sweetStrength, energyConfig);
  return { pool, fullBlockSeconds };
};

// Share of a hit the shield blocks right now. attackKind: 'laser' (lasers and drone fire) or 'missile'.
OCC.shieldReduction = function shieldReduction(shield, attackKind, energyConfig) {
  if (!shield) return 0;
  const config = energyConfig.shield;
  if (attackKind === 'missile') return config.laserBlock * config.missileShare;
  return shield.fullBlockSeconds > 0 ? 1 : config.laserBlock;
};

// Resolves a hit against the shield: { blocked, shield } where shield is null if it broke.
OCC.absorbHit = function absorbHit(shield, rawDamage, attackKind, energyConfig) {
  if (!shield) return { blocked: 0, shield: null };
  const blocked = Math.min(rawDamage * OCC.shieldReduction(shield, attackKind, energyConfig), shield.pool);
  const pool = shield.pool - blocked;
  return { blocked, shield: pool > 0 ? { ...shield, pool } : null };
};

// The full-block window runs down in fight time; the pool itself never expires.
OCC.updateShield = function updateShield(shield, dt) {
  if (!shield || shield.fullBlockSeconds <= 0) return shield;
  return { ...shield, fullBlockSeconds: Math.max(0, shield.fullBlockSeconds - dt) };
};

// Raises the pool to at least this size (never lowers it). Used when the tutorial ends.
OCC.topUpShield = function topUpShield(shield, pool) {
  if (shield && shield.pool >= pool) return shield;
  return { pool, fullBlockSeconds: shield ? shield.fullBlockSeconds : 0 };
};

// Read-only summary for the HUD.
OCC.shieldStatus = function shieldStatus(shield, energyConfig) {
  if (!shield) return null;
  return {
    pool: shield.pool,
    laserBlock: OCC.shieldReduction(shield, 'laser', energyConfig),
    missileBlock: OCC.shieldReduction(shield, 'missile', energyConfig),
    fullBlockSeconds: shield.fullBlockSeconds,
  };
};

// --- Sweet spot -----------------------------------------------------------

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

// What each Energy action would do right now with the stored energy, outside the sweet spot (for slot previews).
OCC.energyPreview = function energyPreview(combat, energyConfig) {
  const energy = combat.player.energy;
  return {
    laser: { damage: OCC.laserDamageFor(energy, energyConfig) },
    railgun: OCC.railgunDamageFor(energy, energyConfig),
    shield: { poolAdded: OCC.shieldPoolFor(energy, energyConfig) },
  };
};
