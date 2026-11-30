// Visual theme: Tactical Vector color palette, font, wheel titles, hints, and slot labels.
// Safe to edit freely — game rules never read this file.
(() => {
  window.OCC = window.OCC || {};

  OCC.THEME = {
    font: "'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
    monoFont: "Consolas, 'Courier New', monospace",

    // Popup numbers and words, by meaning and importance. One small palette used everywhere:
    // dealt = damage you deal, taken = damage you take / losses, gain = repair, materials, energy, shield,
    // info = neutral notices. Importance sets size and opacity: faint for routine noise, major for big moments.
    numbers: {
      colors: { dealt: '#ffd54a', taken: '#ff3b5c', gain: '#4ef59a', info: '#c8d2f0' },
      sizes: { faint: 17, minor: 22, normal: 30, major: 48 },
      alphas: { faint: 0.55, minor: 0.85, normal: 1, major: 1 },
      // A hit on the enemy at least this big pops as major.
      bigHitDamage: 60000,
    },

    palette: {
      background: '#050814',
      pageBackground: '#03040b',
      panel: '#0b1126',
      panelHi: '#152042',
      chip: '#0e1630',
      barBack: '#090e1f',
      border: '#2e4e7e',
      borderDim: '#1c2d4d',
      text: '#ecf6ff',
      textDim: '#9bc4e8',
      hint: '#6b94bd',
      muted: '#465d82',
      neutral: '#7a95ba',
      white: '#ffffff',
      ink: '#050814',
      outline: '#03050d',
      danger: '#ff3860',
      dangerFlash: '#ff003c',
      playerHull: '#3ef59e',
      enemyHull: '#ff3d68',
      exposed: '#ffd54a',
      jammed: '#b884ff',
      accent: '#3cf0ff',
      disabledSlot: { fill: '#10162b', stroke: '#223052', text: '#4a5a80' },
    },

    wheels: {
      main: { title: 'COMMAND', color: '#ecf6ff', hint: 'wait = energy' },
      energy: { title: 'ENERGY', color: '#ffd54a', hint: 'band = bonus' },
      deploy: { title: 'DEPLOY', color: '#ffb833', hint: 'hold = more' },
      salvage: { title: 'SALVAGE', color: '#3cf0ff', hint: 'hold' },
    },

    slots: {
      main: {
        energy: { label: 'ENERGY', color: '#ffd54a' },
        deploy: { label: 'DEPLOY', color: '#ffb833' },
        salvage: { label: 'SALVAGE', color: '#3cf0ff' },
      },
      energy: {
        laser: { label: 'LASER', color: '#ff3d68' },
        railgun: { label: 'RAILGUN', color: '#ff8438' },
        shield: { label: 'SHIELD', color: '#4ef5be' },
        upgrade: { label: 'UPGRADE', color: '#b884ff' },
      },
      deploy: {
        missile: { label: 'MISSILE', color: '#ffb833' },
        interceptors: { label: 'DRONES', color: '#ffe366' },
        disruptor: { label: 'DISRUPTOR', color: '#b884ff' },
        upgrade: { label: 'UPGRADE', color: '#ff9ef0' },
      },
      salvage: {
        collect: { label: 'COLLECT', color: '#3cf0ff' },
        buildAmmo: { label: 'AMMO', color: '#ffb833' },
        repair: { label: 'REPAIR', color: '#3ef59e' },
        upgrade: { label: 'UPGRADE', color: '#b884ff' },
      },
    },

    enemySystems: { laser: '#ff3d68', missile: '#ffb02e', interceptor: '#ff7a3d' },
    // displayFullPool: pool size drawn as a full HUD bar / brightest dome (display scale only; the pool has no cap).
    shield: { laser: '#4ef5be', missile: '#3cf0ff', displayFullPool: 30000 },
    units: { player: '#ffe366', enemy: '#ff4b6e', playerMissile: '#ffb833', disruptor: '#b884ff' },
    energy: '#ffd54a',
    pickup: '#3cf0ff',

    weaponShots: {
      laser: { color: '#ff3d68', width: 9, popSize: 44 },
      railgun: { color: '#ff8438', width: 22, popSize: 58 },
      missile: { color: '#ffb833', width: 0, popSize: 66 },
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
})();
