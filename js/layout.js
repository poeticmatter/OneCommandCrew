// Screen layout (720×1280 design space) and shared drawing helpers.
window.OCC = window.OCC || {};

OCC.LAYOUT = {
  enemyHpBar: { x: 40, y: 92, width: 640, height: 44 },
  enemyDefenseY: 182,
  telegraphBox: { x: 40, y: 232, width: 640, height: 190 },
  wheelCenter: { x: 360, y: 730 },
  wheelOuterRadius: 255,
  wheelInnerRadius: 112,
  highlightLift: 20,
  playerDefenseBar: { x: 40, y: 1060, width: 640, height: 30 },
  playerHpBar: { x: 40, y: 1130, width: 640, height: 44 },
  tapHintY: 1236,
  enemyTarget: { x: 360, y: 114 },
  playerOrigin: { x: 360, y: 1130 },
};

OCC.FONT = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

OCC.formatNumber = function formatNumber(value) {
  return Math.round(value).toLocaleString('en-US');
};

OCC.setFont = function setFont(ctx, sizePixels, weight = 800) {
  ctx.font = `${weight} ${sizePixels}px ${OCC.FONT}`;
};

OCC.drawText = function drawText(ctx, text, x, y, { size, color, align = 'center', weight = 800, baseline = 'middle' }) {
  OCC.setFont(ctx, size, weight);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(text, x, y);
};

OCC.drawBar = function drawBar(ctx, rect, fraction, { fill, back = '#1b1f33', border = '#3a4060' }) {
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
