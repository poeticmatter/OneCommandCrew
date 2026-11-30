// Screen layout (720×1280 design space), Tactical Vector world projection, and shared text/bar helpers.
(() => {
  window.OCC = window.OCC || {};

  OCC.LAYOUT = {
    enemyNameY: 26,
    enemyHullBar: { x: 96, y: 12, width: 528, height: 28 },
    wheelCenter: { x: 360, y: 810 },
    wheelOuterRadius: 214,
    wheelInnerRadius: 94,
    highlightLift: 18,
    playerStatusY: 1138,
    playerHullBar: { x: 40, y: 1168, width: 640, height: 34 },
    shieldRowY: 1226,
    tapHintY: 1266,
    enemyTarget: { x: 360, y: 190 },
    playerOrigin: { x: 360, y: 515 },
  };

  const SHIP_HARDPOINTS = {
    missile: { x: 132, y: 164 },
    laser: { x: 360, y: 216 },
    interceptor: { x: 588, y: 164 },
  };

  const SHIP_WEAPON_ORIGINS = {
    laser: { x: 300, y: 522 },
    railgun: { x: 420, y: 522 },
    missile: { x: 360, y: 502 },
    interceptors: { x: 360, y: 512 },
    disruptor: { x: 360, y: 512 },
  };

  const CORRIDOR = { topY: 244, bottomY: 504 };

  // Maps logical OCC.WORLD coordinates (y in [90, 1100]) cleanly into the open battle corridor
  // between Enemy Dreadnought (y ~ 244) and Player Command Cruiser (y ~ 504).
  OCC.projectWorldPoint = function projectWorldPoint(point) {
    if (!point) return null;
    const t = Math.max(-0.08, Math.min(1.03, (point.y - 90) / (1100 - 90)));
    return { x: point.x, y: CORRIDOR.topY + t * (CORRIDOR.bottomY - CORRIDOR.topY) };
  };

  OCC.systemRowY = function systemRowY(systemId) {
    return SHIP_HARDPOINTS[systemId].y;
  };

  OCC.systemPoint = function systemPoint(systemId) {
    return { ...SHIP_HARDPOINTS[systemId] };
  };

  OCC.weaponOrigin = function weaponOrigin(weaponId) {
    return { ...(SHIP_WEAPON_ORIGINS[weaponId] || OCC.LAYOUT.playerOrigin) };
  };

  OCC.enemyImpactPoint = function enemyImpactPoint() {
    return { x: 360 + (Math.random() - 0.5) * 260, y: 175 + (Math.random() - 0.5) * 48 };
  };

  OCC.playerImpactPoint = function playerImpactPoint() {
    return { x: 360 + (Math.random() - 0.5) * 130, y: 530 };
  };

  OCC.setFont = function setFont(ctx, sizePixels, weight = 800, family = OCC.THEME.font) {
    ctx.font = `${weight} ${sizePixels}px ${family}`;
  };

  OCC.drawText = function drawText(ctx, text, x, y, { size, color, align = 'center', weight = 800, baseline = 'middle', font }) {
    OCC.setFont(ctx, size, weight, font || OCC.THEME.font);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    ctx.fillText(text, x, y);
  };

  OCC.drawBar = function drawBar(ctx, rect, fraction, { fill, back = OCC.THEME.palette.barBack, border = OCC.THEME.palette.border }) {
    ctx.fillStyle = back;
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
    ctx.fillStyle = fill;
    ctx.fillRect(rect.x, rect.y, rect.width * Math.max(0, Math.min(1, fraction)), rect.height);
    ctx.strokeStyle = border;
    ctx.lineWidth = 3;
    ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
  };

  // Blends a #rrggbb color toward black (amount 0..1) for dim, unselected states.
  OCC.dimColor = function dimColor(hex, amount) {
    const value = parseInt(hex.slice(1), 16);
    const scale = 1 - amount;
    const red = Math.round(((value >> 16) & 255) * scale);
    const green = Math.round(((value >> 8) & 255) * scale);
    const blue = Math.round((value & 255) * scale);
    return `rgb(${red},${green},${blue})`;
  };
})();
