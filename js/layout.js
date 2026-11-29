// Screen layout (720×1280 design space) and shared drawing helpers.
window.OCC = window.OCC || {};

OCC.LAYOUT = {
  enemyNameY: 36,
  enemyHullBar: { x: 40, y: 58, width: 640, height: 44 },
  systemRowsY: 124, // first system row; rows are systemRowHeight apart
  systemRowHeight: 50,
  enemyDroneY: 300,
  wheelCenter: { x: 360, y: 700 },
  wheelOuterRadius: 250,
  wheelInnerRadius: 112,
  highlightLift: 20,
  playerDroneY: 985,
  playerStatusY: 1040,
  playerHullBar: { x: 40, y: 1080, width: 640, height: 44 },
  powerRowY: 1162,
  tapHintY: 1240,
  enemyTarget: { x: 360, y: 80 },
  playerOrigin: { x: 360, y: 1100 },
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
