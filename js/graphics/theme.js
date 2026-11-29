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
    main: { title: 'COMMAND', color: '#e8ecff', hint: 'wait = energy' },
    energy: { title: 'ENERGY', color: '#ffd23f', hint: 'tap at the end' },
    deploy: { title: 'DEPLOY', color: '#ffb000', hint: 'hold = more' },
    salvage: { title: 'SALVAGE', color: '#3fd0ff', hint: 'hold' },
  },

  // Keyed by wheel id, then slot id. 'upgrade' is the small offer slot (its label is the offer text).
  slots: {
    main: {
      energy: { label: 'ENERGY', color: '#ffd23f' },
      deploy: { label: 'DEPLOY', color: '#ffb000' },
      salvage: { label: 'SALVAGE', color: '#3fd0ff' },
    },
    energy: {
      laser: { label: 'LASER', color: '#ff4d6d' },
      railgun: { label: 'RAILGUN', color: '#ff8a3d' },
      shield: { label: 'SHIELD', color: '#7cf2c8' },
      upgrade: { label: 'UPGRADE', color: '#c9a2ff' },
    },
    deploy: {
      missile: { label: 'MISSILE', color: '#ffb000' },
      interceptors: { label: 'DRONES', color: '#ffe066' },
      disruptor: { label: 'DISRUPTOR', color: '#c9a2ff' },
      upgrade: { label: 'UPGRADE', color: '#ff9ef0' },
    },
    salvage: {
      collect: { label: 'COLLECT', color: '#3fd0ff' },
      buildAmmo: { label: 'AMMO', color: '#ffb000' },
      repair: { label: 'REPAIR', color: '#2fd18a' },
      upgrade: { label: 'UPGRADE', color: '#c9a2ff' },
    },
  },

  enemySystems: { laser: '#ff4d6d', missile: '#ffb000', interceptor: '#ff8a3d' },
  shield: { laser: '#7cf2c8', missile: '#4fa3c7' },
  units: { player: '#ffe066', enemy: '#ff5a5a', playerMissile: '#ffb000', disruptor: '#c9a2ff' },
  energy: '#ffd23f',
  pickup: '#3fd0ff',

  weaponShots: {
    laser: { color: '#ff4d6d', width: 8, popSize: 44 },
    railgun: { color: '#ff8a3d', width: 20, popSize: 60 },
    missile: { color: '#ffb000', width: 0, popSize: 70 },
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
