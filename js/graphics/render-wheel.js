// Draws the active wheel: ring segments, current-slot highlight, the continuous dial needle,
// Energy sweet spots, and the center readout (text comes from wheel-text.js).
window.OCC = window.OCC || {};

const SEGMENT_GAP_RADIANS = 0.03;
const TOP_ANGLE = -Math.PI / 2;
const SWEET_SPOT_STEPS = 6;

function angleAt(position) {
  return TOP_ANGLE + position * Math.PI * 2;
}

function drawSegment(ctx, { startAngle, endAngle, innerRadius, outerRadius, fill, stroke }) {
  const { x, y } = OCC.LAYOUT.wheelCenter;
  ctx.beginPath();
  ctx.arc(x, y, outerRadius, startAngle, endAngle);
  ctx.arc(x, y, innerRadius, endAngle, startAngle, true);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 4;
  ctx.stroke();
}

function slotRadii(view, isHighlighted) {
  const { layout, effects } = view;
  const lift = isHighlighted ? layout.highlightLift + effects.slotPunch * 24 : 0;
  return { outerRadius: layout.wheelOuterRadius + lift, innerRadius: layout.wheelInnerRadius + lift * 0.4 };
}

function slotColors(color, isHighlighted) {
  const palette = OCC.THEME.palette;
  if (isHighlighted) return { fill: color, stroke: palette.white, text: palette.ink };
  return { fill: OCC.dimColor(color, 0.78), stroke: OCC.dimColor(color, 0.35), text: OCC.dimColor(palette.white, 0.25) };
}

function drawSweetSpot(ctx, segment, radii, view, isHighlighted) {
  const { x, y } = view.layout.wheelCenter;
  const span = segment.end - segment.start;
  const middle = segment.start + span / 2;
  const rampStart = middle - view.config.energy.perfectRampFraction * span;
  // Drawn as steps that brighten and thicken toward the middle, matching the growing energy saving.
  const maxAlpha = isHighlighted ? 1 : 0.5;
  for (let step = 0; step < SWEET_SPOT_STEPS; step++) {
    const from = rampStart + ((middle - rampStart) * step) / SWEET_SPOT_STEPS;
    const to = rampStart + ((middle - rampStart) * (step + 1)) / SWEET_SPOT_STEPS;
    const strength = (step + 1) / SWEET_SPOT_STEPS;
    ctx.beginPath();
    ctx.arc(x, y, radii.outerRadius + 8, angleAt(from), angleAt(to));
    ctx.strokeStyle = `rgba(255,255,255,${(maxAlpha * strength).toFixed(2)})`;
    ctx.lineWidth = 4 + 10 * strength;
    ctx.stroke();
  }
}

function drawSlot(ctx, wheel, segment, view, isHighlighted) {
  const { slot } = segment;
  const style = OCC.slotStyle(wheel.id, slot);
  const isUpgrade = slot.kind === 'upgrade';
  const radii = slotRadii(view, isHighlighted);
  const colors = slotColors(style.color, isHighlighted);
  const startAngle = angleAt(segment.start) + SEGMENT_GAP_RADIANS;
  const endAngle = angleAt(segment.end) - SEGMENT_GAP_RADIANS;

  if (isHighlighted) {
    ctx.shadowColor = style.color;
    ctx.shadowBlur = 40;
  }
  drawSegment(ctx, { startAngle, endAngle, ...radii, fill: colors.fill, stroke: colors.stroke });
  ctx.shadowBlur = 0;
  if (wheel.hasSweetSpots && slot.kind === 'energy') drawSweetSpot(ctx, segment, radii, view, isHighlighted);

  const midAngle = (startAngle + endAngle) / 2;
  const labelRadius = (radii.innerRadius + radii.outerRadius) / 2;
  const labelX = view.layout.wheelCenter.x + Math.cos(midAngle) * labelRadius;
  const labelY = view.layout.wheelCenter.y + Math.sin(midAngle) * labelRadius;
  const label = OCC.slotLabel(slot, view);
  // Upgrade slots are narrow: smaller text, and the offer text sits under a small "UPGRADE" tag.
  const labelSize = (isHighlighted ? 28 : 23) * (label.length > 9 || isUpgrade ? 0.7 : 1);
  OCC.drawText(ctx, label, labelX, labelY - 14, { size: labelSize, color: colors.text });
  const subLabel = OCC.slotSubLabel(slot, view);
  if (subLabel) OCC.drawText(ctx, subLabel, labelX, labelY + 17, { size: isHighlighted ? 23 : 20, color: colors.text, weight: 700 });
}

function drawNeedle(ctx, view) {
  const { layout, nav } = view;
  const { x, y } = layout.wheelCenter;
  const angle = angleAt(nav.position);
  const outer = layout.wheelOuterRadius + layout.highlightLift + 26;
  ctx.strokeStyle = OCC.THEME.palette.white;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(angle) * (layout.wheelInnerRadius - 14), y + Math.sin(angle) * (layout.wheelInnerRadius - 14));
  ctx.lineTo(x + Math.cos(angle) * outer, y + Math.sin(angle) * outer);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + Math.cos(angle) * outer, y + Math.sin(angle) * outer, 9, 0, Math.PI * 2);
  ctx.fillStyle = OCC.THEME.palette.white;
  ctx.fill();
}

function drawCenter(ctx, wheel, view) {
  const { layout, effects, nav } = view;
  const { x, y } = layout.wheelCenter;
  const radius = layout.wheelInnerRadius - 18 + effects.wheelPunch * 14;
  const wheelColor = OCC.wheelStyle(wheel.id).color;
  const palette = OCC.THEME.palette;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = palette.panel;
  ctx.fill();
  ctx.strokeStyle = OCC.dimColor(wheelColor, 0.4);
  ctx.lineWidth = 4;
  ctx.stroke();

  const readout = OCC.centerReadout(wheel, view);
  const color = readout.isLive ? OCC.slotStyle(wheel.id, nav.heldSlot).color : wheelColor;
  if (readout.progress !== undefined) {
    ctx.beginPath();
    ctx.arc(x, y, radius, TOP_ANGLE, TOP_ANGLE + Math.min(1, readout.progress) * Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 10;
    ctx.stroke();
  }
  if (readout.title) {
    OCC.drawText(ctx, readout.title, x, y - 8, { size: 28, color });
  } else {
    const pulse = readout.isLive ? 1 + Math.sin(view.time * 12) * 0.04 : 1;
    ctx.save();
    ctx.translate(x, y - 10);
    ctx.scale(pulse, pulse);
    OCC.drawText(ctx, readout.big, 0, 0, { size: readout.bigSize || (readout.isLive ? 40 : 54), color });
    ctx.restore();
  }
  if (readout.small) OCC.drawText(ctx, readout.small, x, y + (readout.title ? 24 : 36), { size: 18, color: palette.hint, weight: 600 });
}

OCC.drawWheel = function drawWheel(ctx, view) {
  const wheel = view.wheels[view.nav.wheelId];
  const layout = OCC.wheelLayout(wheel, view.combat, view.config);
  const current = OCC.segmentAt(layout, view.nav.position);
  layout.forEach((segment) => {
    if (segment !== current) drawSlot(ctx, wheel, segment, view, false);
  });
  // Current slot last so its glow and lift sit on top of its neighbors.
  drawSlot(ctx, wheel, current, view, true);
  drawCenter(ctx, wheel, view);
  drawNeedle(ctx, view);
};
