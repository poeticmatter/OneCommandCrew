// All tunables live here. Values marked CLAUDE in DESIGN_JOURNAL.md are placeholders awaiting design review.
window.OCC = window.OCC || {};

OCC.CONFIG = {
  canvas: { width: 720, height: 1280 },

  wheel: {
    // Seconds for the dial to make one full lap, per wheel. Lower = faster. Upgrades make these faster (one-way).
    secondsPerLapByWheel: { main: 3.6, energy: 3.6, deploy: 3.6, salvage: 3.6 },
    // Dial holds still this long after a selection so the choice reads before it moves on.
    selectHoldSeconds: 0.2,
    // Width of an upgrade offer slot relative to a normal slot ("not full size").
    upgradeSlotWeight: 0.45,
  },

  player: {
    maxHull: 60000,
    // One ordnance pool shared by missiles, interceptors and disruptors; built in Salvage → Ammo.
    startingAmmo: 8,
    // Runs start with a shield already up (and the tutorial tops it back up to this when it ends).
    startingShieldPool: 16000,
    maxAmmo: 12,
  },

  // Energy: each untouched COMMAND section stores 1 energy; any Energy action spends all of it.
  // Bonuses follow curve(e) = 1 - (1 - stepFraction)^e, which rises fast at first and never reaches 1.
  energy: {
    // Sweet spot = a band leading up to the middle of each Energy slot. Its strength goes from
    // ×sweetSpotMinMultiplier where the band starts to ×sweetSpotMaxMultiplier at the middle (×1 elsewhere,
    // including just past the middle). Laser, Railgun and Shield use it
    // strength (as a 0..1 fraction) for sweeps, system-hit chance and the Shield's full-block window.
    // Every Energy action spends all stored energy.
    perfectRampFraction: 0.15,
    sweetSpotMinMultiplier: 1.1,
    sweetSpotMaxMultiplier: 2.5,
    // A tap within this fraction of the band's end (the middle) counts as PERFECT.
    perfectTolerance: 0.03,
    // Energy raises damage (Laser and Railgun). The sweet spot raises the special effect instead:
    // Laser sweeps 1 enemy missile/drone, up to 1 + maxExtraSweeps at the band's peak (missiles first);
    // Railgun's chance to also hit the exposed system rises from baseSystemChance to maxSystemChance at the peak.
    laser: { baseDamage: 12000, maxBonusMultiplier: 3, stepFraction: 0.3, maxExtraSweeps: 4 },
    railgun: { hullDamage: 8000, systemDamage: 32000, maxBonusMultiplier: 3, stepFraction: 0.3, baseSystemChance: 0.25, maxSystemChance: 0.95 },
    // Shield = a pool that never expires on time; it only drains when hit. It blocks a FIXED share of each hit
    // (laserBlock vs lasers and drone fire, laserBlock × missileShare vs missiles) and whatever it blocks comes out
    // of the pool; if the pool can't cover the full block it blocks what it can and breaks. Raising spends all energy
    // and adds basePoolAdded + energyPoolCoefficient × energy^energyPoolExponent (the exponent is the tuning knob for
    // how much less efficient big shields are). No pool cap. Sweet spot: laser block becomes 100% for up to
    // fullBlockMaxSeconds (scaled by sweet-spot strength); repeated windows add up with no cap.
    shield: {
      basePoolAdded: 8000, energyPoolCoefficient: 2750, energyPoolExponent: 0.8,
      laserBlock: 0.7,
      missileShare: 0.4,
      fullBlockMaxSeconds: 5,
    },
  },

  // Deploy: hold to load, release to launch. Every item (the first too) takes secondsPerItem to load; each costs 1 ammo.
  // Letting go before the first item is loaded keeps the hold going until it is (if there's anything to launch).
  deploy: {
    secondsPerItem: 0.5,
    maxPerDeploy: 6,
    missile: { damage: 50000, systemShare: 0.5, flightSeconds: 1.6 },
    // A drone that shoots down a missile is destroyed in the blast with blastDeathChance.
    // Each enemy laser shot kills one of your drones with chance (1 − your current laser shield %).
    interceptors: { maxActive: 2, fireIntervalSeconds: 1.0, hullDamage: 2500, blastDeathChance: 0.5 },
    disruptor: { flightSeconds: 1.2, lifeSeconds: 10 },
  },

  // Salvage: hold to use. The dial freezes on the slot while held; release returns to COMMAND.
  salvage: {
    collect: { pullSpeed: 900, pullAcceleration: 2400, pickupRadius: 40 },
    buildAmmo: { secondsPerAmmo: 1.2, materialsPerAmmo: 8 },
    repair: {
      hullPerSecond: 2500,
      // Repair rate ramps up the longer you hold: × (1 + rampPerSecond × held), capped.
      rampPerSecond: 0.5,
      maxRampMultiplier: 3,
      materialsPerSecond: 4,
    },
  },

  // Each sub-menu's upgrade meter fills while you're not in that menu; full = a small offer slot appears there.
  upgrades: {
    meterSeconds: 30,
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
    // Extra seconds on each system's first countdowns, so a run eases in: the 1st countdown is +10 s,
    // the 2nd +5 s, then the normal chargeSeconds. (During the tutorial the systems are held offline instead.)
    openingExtraSeconds: [10, 5],
    maxHull: 1500000,
    exposedSwapSeconds: 10,
    // A damaged system works at (minEffectiveness + rest × hp fraction) of full strength.
    minEffectiveness: 0.4,
    offlineSeconds: 15,
    rebootHpFraction: 0.4,
    systems: {
      laser: { name: 'LASER BATTERY', maxHp: 120000, chargeSeconds: 8, damage: 9000 },
      missile: { name: 'MISSILE BAY', maxHp: 120000, chargeSeconds: 14, salvo: 3, damage: 3500, flightSeconds: 3.5 },
      interceptor: { name: 'INTERCEPTOR BAY', maxHp: 120000, chargeSeconds: 30, perDeploy: 2, maxActive: 3 },
    },
    drone: { fireIntervalSeconds: 1.4, hullDamage: 700 },
  },

  feel: {
    lowCountdownSeconds: 3,
    shotTravelSeconds: 0.18,
    shakeByWeapon: { laser: 0.12, railgun: 0.3, missile: 0.4, interceptors: 0.08, disruptor: 0.1 },
    shakeOnPlayerHit: 0.7,
    shakeOnSmallHit: 0.2,
    restartLockSeconds: 1.2,
  },
};
