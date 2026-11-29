// Visual theme: every color, font, wheel title, slot label and hint shown on screen.
// Safe to edit freely — game rules never read this file.
window.OCC = window.OCC || {};

OCC.THEME = {
  font: "'Segoe UI', 'Helvetica Neue', Arial, sans-serif",

  palette: {
    background: '#070912',
    pageBackground: '#04050a',
    panel: '#0d1020',
    chip: '#11142a',
    barBack: '#1b1f33',
    border: '#3a4060',
    borderDim: '#2a2f45',
    text: '#e8ecff',
    textDim: '#aab2d4',
    hint: '#7d86a8',
    muted: '#5d6688',
    neutral: '#8890b0',
    white: '#ffffff',
    ink: '#0a0c18', // dark text on bright highlighted slots
    outline: '#05060d', // stroke behind number pops
    danger: '#ff3b3b',
    dangerFlash: '#ff0028',
    playerHull: '#2fd18a',
    enemyHull: '#d8344f',
    exposed: '#ffd23f',
    jammed: '#c9a2ff',
    disabledSlot: { fill: '#151827', stroke: '#2a2f45', text: '#4a5170' },
  },

  // Keyed by wheel id. title shows in the wheel center; hint under it.
  wheels: {
    main: { title: 'COMMAND', color: '#e8ecff' },
    weapons: { title: 'WEAPONS', color: '#ff4d6d', hint: 'tap at the end' },
    power: { title: 'POWER', color: '#ffd23f', hint: 'laps = boost' },
    utility: { title: 'UTILITY', color: '#3fd0ff', hint: 'hold' },
    upgrades: { title: 'UPGRADES', color: '#c9a2ff', hint: 'time slowed' },
  },

  // Keyed by wheel id, then slot id.
  slots: {
    main: {
      weapons: { label: 'WEAPONS', color: '#ff4d6d' },
      power: { label: 'POWER', color: '#ffd23f' },
      utility: { label: 'UTILITY', color: '#3fd0ff' },
      upgrades: { label: 'UPGRADES', color: '#c9a2ff' },
    },
    weapons: {
      laser: { label: 'LASERS', color: '#ff4d6d' },
      railgun: { label: 'RAILGUN', color: '#ff8a3d' },
      missile: { label: 'MISSILES', color: '#ffb000' },
      interceptors: { label: 'INTERCEPT', color: '#ffe066' },
    },
    power: {
      shields: { label: 'SHIELDS', color: '#7cf2c8' },
      weapons: { label: 'WEAPONS', color: '#ff6b8a' },
      mechanics: { label: 'MECHANICS', color: '#3fd0ff' },
    },
    utility: {
      repair: { label: 'REPAIR', color: '#2fd18a' },
      buildAmmo: { label: 'AMMO', color: '#ffb000' },
      collect: { label: 'COLLECT', color: '#3fd0ff' },
      disruption: { label: 'DISRUPT', color: '#c9a2ff' },
    },
    upgrades: {
      offer0: { label: 'OFFER', color: '#ff9ef0' },
      offer1: { label: 'OFFER', color: '#c9a2ff' },
      offer2: { label: 'OFFER', color: '#9ea8ff' },
      back: { label: 'BACK', color: '#6b7390' },
    },
  },

  enemySystems: { laser: '#ff4d6d', missile: '#ffb000', interceptor: '#ff8a3d' },
  powerSystems: { shields: '#7cf2c8', weapons: '#ff6b8a', mechanics: '#3fd0ff' },
  units: { player: '#ffe066', enemy: '#ff5a5a', playerMissile: '#ffb000', perfectMissile: '#ffffff' },
  pickup: '#3fd0ff',

  weaponShots: {
    laser: { color: '#ff4d6d', width: 8, popSize: 44 },
    railgun: { color: '#ff8a3d', width: 20, popSize: 60 },
    missile: { color: '#ffb000', width: 0, popSize: 70 },
    interceptors: { color: '#ffe066', width: 0, popSize: 30 },
  },
};

OCC.wheelStyle = function wheelStyle(wheelId) {
  return OCC.THEME.wheels[wheelId];
};

OCC.slotStyle = function slotStyle(wheelId, slot) {
  const style = OCC.THEME.slots[wheelId][slot.id];
  if (!style) throw new Error(`theme.js has no style for slot "${slot.id}" on wheel "${wheelId}"`);
  return style;
};
