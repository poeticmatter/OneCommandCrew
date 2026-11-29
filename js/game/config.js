// All tunables live here. Values marked CLAUDE in DESIGN_JOURNAL.md are placeholders awaiting design review.
window.OCC = window.OCC || {};

OCC.CONFIG = {
  canvas: { width: 720, height: 1280 },

  wheel: {
    // Seconds for the dial to make one full lap, per wheel. Lower = faster.
    // Equal lap time = equal angular speed on every wheel. Upgrades will change these (one-way).
    secondsPerLapByWheel: { main: 3.6, weapons: 3.6, utility: 3.6, upgrades: 3.6 },
    // Dial holds still this long after a selection so the choice reads before it moves on.
    selectHoldSeconds: 0.2,
  },

  player: {
    maxHull: 60000,
    startingMissileAmmo: 8,
    maxMissileAmmo: 12,
  },

  weapons: {
    // Fraction at the END of each weapon slot that counts as a perfect hit.
    sweetSpotFraction: 0.15,
    sweetSpotMultiplier: 2,
    laser: { hullDamage: 12000 },
    railgun: { damage: 40000, systemShare: 0.75 },
    missile: { damage: 50000, systemShare: 0.5, flightSeconds: 1.6 },
    interceptors: { deployCount: 1, maxActive: 4, fireIntervalSeconds: 1.0, hullDamage: 2500 },
  },

  // Shields charge while you leave the COMMAND dial alone (see game/shields.js).
  shields: {
    // Strength approaches these maxima but never reaches them.
    maxLaserReduction: 0.85,
    maxMissileReduction: 0.35,
    // Each charge (one untouched COMMAND section) closes this fraction of the remaining gap: 1st 40% of max, 2nd 64%, 3rd 78%...
    stepFraction: 0.4,
    // One charge drains away every this many seconds.
    decaySecondsPerCharge: 6,
  },

  // Utility wheel: hold to use. The dial freezes on the slot while held; release returns to COMMAND.
  utility: {
    repair: {
      hullPerSecond: 2500,
      // Repair rate ramps up the longer you hold: × (1 + rampPerSecond × held), capped.
      rampPerSecond: 0.5,
      maxRampMultiplier: 3,
      materialsPerSecond: 4,
      noMaterialsRateFraction: 0.2,
    },
    buildAmmo: { secondsPerMissile: 1.2, materialsPerMissile: 8 },
    collect: { pullSpeed: 900, pullAcceleration: 2400, pickupRadius: 40 },
    disruption: { disableSecondsPerChargeSecond: 2.5, maxDisableSeconds: 12 },
  },

  upgrades: {
    intervalSeconds: 30,
    // Each full lap of the Upgrades dial cuts this much off the wait for the next pick.
    sweepBonusSeconds: 5,
    // Fight speed while the Upgrades wheel is open (the dial itself runs at normal speed).
    slowMotionFactor: 0.5,
  },

  materials: {
    starting: 10,
    driftLifeSeconds: 12,
    hullDamagePerMaterial: 12000,
    systemDamagePerMaterial: 8000,
    fromDestroyedMissile: 3,
    fromDestroyedDrone: 4,
  },

  enemy: {
    name: 'DREADNOUGHT',
    maxHull: 1500000,
    exposedSwapSeconds: 10,
    // A damaged system works at (minEffectiveness + rest × hp fraction) of full strength.
    minEffectiveness: 0.4,
    offlineSeconds: 15,
    rebootHpFraction: 0.4,
    systems: {
      laser: { name: 'LASER BATTERY', maxHp: 120000, chargeSeconds: 8, damage: 9000 },
      missile: { name: 'MISSILE BAY', maxHp: 120000, chargeSeconds: 14, salvo: 3, damage: 3500, flightSeconds: 3.5 },
      interceptor: { name: 'INTERCEPTOR BAY', maxHp: 120000, chargeSeconds: 12, maxActive: 3 },
    },
    drone: { fireIntervalSeconds: 1.4, hullDamage: 700 },
  },

  feel: {
    lowCountdownSeconds: 3,
    shotTravelSeconds: 0.18,
    shakeByWeapon: { laser: 0.12, railgun: 0.3, missile: 0.4, interceptors: 0.08 },
    shakeOnPlayerHit: 0.7,
    shakeOnSmallHit: 0.2,
    restartLockSeconds: 1.2,
  },
};
