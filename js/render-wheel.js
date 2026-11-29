// Draws the active wheel: ring segments, highlight, labels, and the step-progress ring.
window.OCC = window.OCC || {};

const SEGMENT_GAP_RADIANS = 0.04;

function slotSubLabel(slot, view) {
  const { config, combat } = view;
  if (slot.kind === 'fire') {
    const weapon = config.weapons[slot.weaponIndex];
    const isResisted = config.enemyDefenses[combat.enemy.defenseIndex].resists === weapon.id;
    const damage = isResisted ? slot.damage * (1 - config.enemy.resistReduction) : slot.damage;
    return { text: OCC.formatNumber(damage), isResisted };
  }
  if (slot.kind === 'defend') return { text: `${slot.durationSeconds}s`, isResisted: false };
  if (slot.kind === 'enter' && slot.target !== OCC.DEFENSE_WHEEL) {
    const isResisted = config.enemyDefenses[combat.enemy.defenseIndex].resists === slot.target;
    return { text: isResisted ? 'RESISTED' : '', isResisted };
  }
  return { text: '', isResisted: false };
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

function drawSlot(ctx, slot, slotIndex, slotCount, view) {
  const { layout, nav, effects, backMode } = view;
  const span = (Math.PI * 2) / slotCount;
  const midAngle = -Math.PI / 2 + slotIndex * span;
  const isHighlighted = slotIndex === nav.index;
  const lift = isHighlighted ? layout.highlightLift + effects.slotPunch * 24 : 0;
  const outerRadius = layout.wheelOuterRadius + lift;
  const innerRadius = layout.wheelInnerRadius + lift * 0.4;

  if (isHighlighted) {
    ctx.shadowColor = slot.color;
    ctx.shadowBlur = 40;
  }
  drawSegment(ctx, {
    startAngle: midAngle - span / 2 + SEGMENT_GAP_RADIANS,
    endAngle: midAngle + span / 2 - SEGMENT_GAP_RADIANS,
    innerRadius, outerRadius,
    fill: isHighlighted ? slot.color : OCC.dimColor(slot.color, 0.78),
    stroke: isHighlighted ? '#ffffff' : OCC.dimColor(slot.color, 0.35),
  });
  ctx.shadowBlur = 0;

  const labelRadius = (innerRadius + outerRadius) / 2;
  const labelX = layout.wheelCenter.x + Math.cos(midAngle) * labelRadius;
  const labelY = layout.wheelCenter.y + Math.sin(midAngle) * labelRadius;
  const textColor = isHighlighted ? '#0a0c18' : OCC.dimColor('#ffffff', 0.25);
  const label = slot.kind === 'back' && backMode === 'auto' ? 'AUTO BACK' : slot.label;
  const labelSize = isHighlighted ? 30 : 24;
  OCC.drawText(ctx, label, labelX, labelY - 14, { size: labelSize, color: textColor });

  const subLabel = slotSubLabel(slot, view);
  if (subLabel.text) {
    const subColor = subLabel.isResisted ? (isHighlighted ? '#5a1020' : '#ff8095') : textColor;
    OCC.drawText(ctx, subLabel.text, labelX, labelY + 18, { size: isHighlighted ? 26 : 22, color: subColor, weight: 700 });
  }
}

function drawCenter(ctx, wheel, view) {
  const { layout, nav, config, effects } = view;
  const { x, y } = layout.wheelCenter;
  const radius = layout.wheelInnerRadius - 18 + effects.wheelPunch * 14;

  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#0d1020';
  ctx.fill();

  // Progress ring: how long until the highlight steps again — the "think fast" clock.
  const progress = nav.holdTimer > 0 ? 0 : nav.stepTimer / config.wheel.stepSeconds;
  ctx.beginPath();
  ctx.arc(x, y, radius, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
  ctx.strokeStyle = wheel.color;
  ctx.lineWidth = 8;
  ctx.stroke();

  OCC.drawText(ctx, wheel.title, x, y - 8, { size: 30, color: wheel.color });
  const hint = wheel.id === OCC.MAIN_WHEEL ? 'choose system' : 'choose power';
  OCC.drawText(ctx, hint, x, y + 26, { size: 18, color: '#7d86a8', weight: 600 });
}

OCC.drawWheel = function drawWheel(ctx, view) {
  const wheel = view.wheels[view.nav.wheelId];
  const slotCount = wheel.slots.length;
  wheel.slots.forEach((slot, slotIndex) => {
    if (slotIndex !== view.nav.index) drawSlot(ctx, slot, slotIndex, slotCount, view);
  });
  // Highlighted slot last so its glow and lift sit on top of its neighbors.
  drawSlot(ctx, wheel.slots[view.nav.index], view.nav.index, slotCount, view);
  drawCenter(ctx, wheel, view);
};
