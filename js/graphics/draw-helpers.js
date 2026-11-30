// Shared Canvas2D drawing primitives and defensive gradient wrappers.
// Safe under headless tests/smoke.js where createLinearGradient may be absent.
(() => {
  window.OCC = window.OCC || {};

  function buildGradient(gradient, stops, fallback) {
    if (!gradient || typeof gradient.addColorStop !== 'function') return fallback;
    for (let i = 0; i < stops.length; i++) {
      gradient.addColorStop(stops[i][0], stops[i][1]);
    }
    return gradient;
  }

  OCC.linearGradient = function linearGradient(ctx, x0, y0, x1, y1, stops, fallback) {
    if (typeof ctx.createLinearGradient !== 'function') return fallback;
    return buildGradient(ctx.createLinearGradient(x0, y0, x1, y1), stops, fallback);
  };

  OCC.radialGradient = function radialGradient(ctx, x0, y0, r0, x1, y1, r1, stops, fallback) {
    if (typeof ctx.createRadialGradient !== 'function') return fallback;
    return buildGradient(ctx.createRadialGradient(x0, y0, r0, x1, y1, r1), stops, fallback);
  };

  OCC.hexToRgba = function hexToRgba(color, alpha) {
    if (!color || color[0] !== '#') return color;
    const hex = color.slice(1);
    const full = hex.length === 3
      ? hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2]
      : hex;
    const value = parseInt(full, 16);
    const red = (value >> 16) & 255;
    const green = (value >> 8) & 255;
    const blue = value & 255;
    return `rgba(${red},${green},${blue},${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
  };

  OCC.drawChamferedRect = function drawChamferedRect(ctx, x, y, width, height, cut) {
    const chamfer = Math.min(cut, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + chamfer, y);
    ctx.lineTo(x + width - chamfer, y);
    ctx.lineTo(x + width, y + chamfer);
    ctx.lineTo(x + width, y + height - chamfer);
    ctx.lineTo(x + width - chamfer, y + height);
    ctx.lineTo(x + chamfer, y + height);
    ctx.lineTo(x, y + height - chamfer);
    ctx.lineTo(x, y + chamfer);
    ctx.closePath();
  };

  OCC.drawHexagon = function drawHexagon(ctx, cx, cy, radius, rotation = 0) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = rotation + (i * Math.PI) / 3;
      const px = cx + Math.cos(angle) * radius;
      const py = cy + Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };

  OCC.drawSegmentedBar = function drawSegmentedBar(ctx, rect, fraction, opts) {
    const {
      fill,
      back = '#090e1f',
      border = '#2e4e7e',
      segments = 16,
      gap = 3,
      glow = false,
    } = opts;
    const clamped = Math.max(0, Math.min(1, fraction));
    const chamfer = Math.min(6, rect.height * 0.25);

    OCC.drawChamferedRect(ctx, rect.x, rect.y, rect.width, rect.height, chamfer);
    ctx.fillStyle = back;
    ctx.fill();

    const innerX = rect.x + 4;
    const innerY = rect.y + 4;
    const innerW = rect.width - 8;
    const innerH = rect.height - 8;
    const segW = (innerW - gap * (segments - 1)) / segments;
    const filledFloat = clamped * segments;

    if (glow && clamped > 0) {
      ctx.shadowColor = fill;
      ctx.shadowBlur = 12;
    }
    for (let i = 0; i < segments; i++) {
      const sx = innerX + i * (segW + gap);
      const segFill = Math.max(0, Math.min(1, filledFloat - i));
      ctx.fillStyle = OCC.hexToRgba(border, 0.22);
      ctx.fillRect(sx, innerY, segW, innerH);
      if (segFill > 0) {
        ctx.fillStyle = fill;
        ctx.fillRect(sx, innerY, segW * segFill, innerH);
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(sx, innerY, segW * segFill, Math.max(2, innerH * 0.22));
      }
    }
    ctx.shadowBlur = 0;

    OCC.drawChamferedRect(ctx, rect.x, rect.y, rect.width, rect.height, chamfer);
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.stroke();
  };

  OCC.drawGlowLine = function drawGlowLine(ctx, x1, y1, x2, y2, color, outerWidth, coreWidth) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = OCC.hexToRgba(color, 0.32);
    ctx.lineWidth = outerWidth;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = outerWidth * 0.55;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = coreWidth;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  };
})();
