// All tunables live here. Values marked CLAUDE in DESIGN_JOURNAL.md are placeholders awaiting design review.
window.OCC = window.OCC || {};

OCC.CONFIG = {
  canvas: { width: 720, height: 1280 },

  wheel: {
    // Seconds per highlight step, per wheel (keys = wheel ids). Lower = faster.
    // All equal at launch; upgrades will make individual wheels faster or slower (one-way).
    stepSecondsByWheel: { main: 0.9, laser: 0.9, missile: 0.9, ion: 0.9, defense: 0.9 },
    // Highlight holds still this long after a selection so the choice reads before it moves on.
    selectHoldSeconds: 0.2,
    // 'slot': the back slot must be tapped to leave a sub-wheel.
    // 'auto': the highlight reaching the back slot leaves automatically.
    // Override from the URL with ?back=auto or ?back=slot.
    backMode: 'slot',
  },

  player: {
    maxHp: 60000,
  },

  enemy: {
    name: 'DREADNOUGHT',
    maxHp: 2400000,
    defenseSwapSeconds: 12,
    // Fraction of damage removed when you hit with the damage type the enemy's active defense resists.
    resistReduction: 0.7,
  },

  // Damage sub-wheels. Order on the main wheel = order here. damage[] is slot 1..4 (later = stronger).
  weapons: [
    { id: 'laser', name: 'LASER', color: '#ff4d6d', damage: [10000, 22000, 38000, 60000] },
    { id: 'missile', name: 'MISSILE', color: '#ffb000', damage: [10000, 22000, 38000, 60000] },
    { id: 'ion', name: 'ION', color: '#3fd0ff', damage: [10000, 22000, 38000, 60000] },
  ],

  // Enemy defense types: each resists one of the player's weapons.
  enemyDefenses: [
    { name: 'REFLECTOR', resists: 'laser' },
    { name: 'FLAK SCREEN', resists: 'missile' },
    { name: 'GROUNDING', resists: 'ion' },
  ],

  // Enemy attack types, and the player defense slot that counters each.
  enemyAttacks: {
    countdownSeconds: 8,
    gapSeconds: 1.2,
    baseDamage: 9000,
    damageGrowthPerAttack: 1.04,
    types: [
      { id: 'beam', name: 'BEAM', color: '#ff6bd6' },
      { id: 'torpedo', name: 'TORPEDO', color: '#9dff5c' },
      { id: 'swarm', name: 'DRONE SWARM', color: '#c9a2ff' },
    ],
  },

  // Player defense sub-wheel. Slot order matters: later slots last longer.
  defense: {
    name: 'SHIELDS',
    color: '#7cf2c8',
    matchReduction: 0.75,
    mismatchReduction: 0.2,
    slots: [
      { name: 'DEFLECTOR', blocks: 'beam', durationSeconds: 5 },
      { name: 'INTERCEPT', blocks: 'torpedo', durationSeconds: 7 },
      { name: 'SCRAMBLER', blocks: 'swarm', durationSeconds: 9 },
    ],
  },

  feel: {
    lowCountdownSeconds: 3,
    shotTravelSeconds: 0.18,
    shakeOnFire: [0.08, 0.14, 0.22, 0.34], // trauma per power slot
    shakeOnPlayerHit: 0.7,
    shakeOnBlockedHit: 0.35,
    restartLockSeconds: 1.2,
  },
};
