// Draws the active wheel: ring segments, current-slot highlight, the continuous dial needle,
// weapon sweet spots and the Power lap mark.
window.OCC = window.OCC || {};

const SEGMENT_GAP_RADIANS = 0.03;
const TOP_ANGLE = -Math.PI / 2;

function angleAt(position) {
  return TOP_ANGLE + position * Math.PI * 2;
}

function weaponSubLabel(slot, view) {
  const { config, combat } = view;
  const multiplier = OCC.weaponMultiplier(combat.player.power, config.power);
  const weapons = config.weapons;
  if (slot.weaponId === 'laser') return OCC.formatNumber(weapons.laser.hullDamage * multiplier);
  if (slot.weaponId === 'railgun') return OCC.formatNumber(weapons.railgun.damage * multiplier);
  if (slot.weaponId === 'missile') return `${OCC.formatNumber(weapons.missile.damage * multiplier)} ×${combat.player.ammo}`;
  const activeCount = combat.drones.filter((drone) => drone.owner === 'player').length;
  return `drones ${activeCount}/${weapons.interceptors.maxActive}`;
}

function slotSubLabel(slot, view) {
  if (slot.kind === 'fire') return weaponSubLabel(slot, view);
  if (slot.kind === 'power') return `Lv ${view.combat.player.power.levels[slot.systemId]}`;
  if (slot.kind === 'disabled') return 'soon';
  return '';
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

function slotColors(slot, isHighlighted) {
  if (slot.kind === 'disabled') return { fill: '#151827', stroke: '#2a2f45', text: '#4a5170' };
  if (isHighlighted) return { fill: slot.color, stroke: '#ffffff', text: '#0a0c18' };
  return { fill: OCC.dimColor(slot.color, 0.78), stroke: OCC.dimColor(slot.color, 0.35), text: OCC.dimColor('#ffffff', 0.25) };
}

function drawSweetSpot(ctx, slotIndex, slotCount, radii, view, isHighlighted) {
  const { x, y } = view.layout.wheelCenter;
  const slotEnd = (slotIndex + 1) / slotCount;
  const sweetStart = slotEnd - view.config.weapons.sweetSpotFraction / slotCount;
  ctx.beginPath();
  ctx.arc(x, y, radii.outerRadius + 8, angleAt(sweetStart), angleAt(slotEnd) - SEGMENT_GAP_RADIANS);
  ctx.strokeStyle = isHighlighted ? '#ffffff' : 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 12;
  ctx.stroke();
}

function drawSlot(ctx, wheel, slotIndex, view, isHighlighted) {
  const slot = wheel.slots[slotIndex];
  const slotCount = wheel.slots.length;
  const radii = slotRadii(view, isHighlighted);
  const colors = slotColors(slot, isHighlighted);
  const startAngle = angleAt(slotIndex / slotCount) + SEGMENT_GAP_RADIANS;
  const endAngle = angleAt((slotIndex + 1) / slotCount) - SEGMENT_GAP_RADIANS;

  if (isHighlighted) {
    ctx.shadowColor = slot.color;
    ctx.shadowBlur = 40;
  }
  drawSegment(ctx, { startAngle, endAngle, ...radii, fill: colors.fill, stroke: colors.stroke });
  ctx.shadowBlur = 0;
  if (wheel.hasSweetSpots) drawSweetSpot(ctx, slotIndex, slotCount, radii, view, isHighlighted);

  const midAngle = (startAngle + endAngle) / 2;
  const labelRadius = (radii.innerRadius + radii.outerRadius) / 2;
  const labelX = view.layout.wheelCenter.x + Math.cos(midAngle) * labelRadius;
  const labelY = view.layout.wheelCenter.y + Math.sin(midAngle) * labelRadius;
  OCC.drawText(ctx, slot.label, labelX, labelY - 14, { size: isHighlighted ? 28 : 23, color: colors.text });
  const subLabel = slotSubLabel(slot, view);
  if (subLabel) OCC.drawText(ctx, subLabel, labelX, labelY + 17, { size: isHighlighted ? 23 : 20, color: colors.text, weight: 700 });
}

function drawNeedle(ctx, view) {
  const { layout, nav } = view;
  const { x, y } = layout.wheelCenter;
  const angle = angleAt(nav.position);
  const outer = layout.wheelOuterRadius + layout.highlightLift + 26;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(angle) * (layout.wheelInnerRadius - 14), y + Math.sin(angle) * (layout.wheelInnerRadius - 14));
  ctx.lineTo(x + Math.cos(angle) * outer, y + Math.sin(angle) * outer);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + Math.cos(angle) * outer, y + Math.sin(angle) * outer, 9, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
}

function drawLapMark(ctx, view) {
  const { x, y } = view.layout.wheelCenter;
  const top = y - view.layout.wheelOuterRadius - view.layout.highlightLift - 40;
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.moveTo(x, top + 26);
  ctx.lineTo(x - 14, top);
  ctx.lineTo(x + 14, top);
  ctx.closePath();
  ctx.fill();
}

function drawCenter(ctx, wheel, view) {
  const { layout, nav, effects, config } = view;
  const { x, y } = layout.wheelCenter;
  const radius = layout.wheelInnerRadius - 18 + effects.wheelPunch * 14;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#0d1020';
  ctx.fill();
  ctx.strokeStyle = OCC.dimColor(wheel.color, 0.4);
  ctx.lineWidth = 4;
  ctx.stroke();

  if (wheel.hasLapMark) {
    const pending = Math.min(config.power.maxLevel, config.power.baseLevelsPerPick + nav.lapsPassed);
    OCC.drawText(ctx, `+${pending}`, x, y - 10, { size: 54, color: wheel.color });
    OCC.drawText(ctx, wheel.hint, x, y + 36, { size: 18, color: '#7d86a8', weight: 600 });
    return;
  }
  OCC.drawText(ctx, wheel.title, x, y - 8, { size: 28, color: wheel.color });
  if (wheel.hint) OCC.drawText(ctx, wheel.hint, x, y + 24, { size: 18, color: '#7d86a8', weight: 600 });
}

OCC.drawWheel = function drawWheel(ctx, view) {
  const wheel = view.wheels[view.nav.wheelId];
  const currentIndex = OCC.currentSlotIndex(view.nav, view.wheels);
  wheel.slots.forEach((slot, slotIndex) => {
    if (slotIndex !== currentIndex) drawSlot(ctx, wheel, slotIndex, view, false);
  });
  // Current slot last so its glow and lift sit on top of its neighbors.
  drawSlot(ctx, wheel, currentIndex, view, true);
  if (wheel.hasLapMark) drawLapMark(ctx, view);
  drawCenter(ctx, wheel, view);
  drawNeedle(ctx, view);
};
