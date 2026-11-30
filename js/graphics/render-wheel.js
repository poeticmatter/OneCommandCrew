// Draws the active icon-first rotary command wheel inside the player cruiser's bridge core.
(() => {
  window.OCC = window.OCC || {};

  const SEGMENT_GAP_RADIANS = 0.032;
  const TOP_ANGLE = -Math.PI / 2;
  const SWEET_SPOT_STEPS = 8;

  function angleAt(position) {
    return TOP_ANGLE + position * Math.PI * 2;
  }

  function drawBezelHousing(ctx, view) {
    const { layout, time } = view;
    const { x, y } = layout.wheelCenter;
    const outer = layout.wheelOuterRadius;
    const accent = OCC.THEME.palette.accent;

    ctx.save();
    ctx.strokeStyle = OCC.hexToRgba(accent, 0.28);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, outer + 24, 0, Math.PI * 2);
    ctx.stroke();

    ctx.translate(x, y);
    ctx.rotate(time * 0.25);
    ctx.strokeStyle = OCC.hexToRgba(accent, 0.45);
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const start = i * (Math.PI / 2) + 0.18;
      ctx.beginPath();
      ctx.arc(0, 0, outer + 18, start, start + Math.PI / 2 - 0.36);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSegment(ctx, center, { startAngle, endAngle, innerRadius, outerRadius, fill, stroke, accent, isHighlighted }) {
    const { x, y } = center;
    ctx.beginPath();
    ctx.arc(x, y, outerRadius, startAngle, endAngle);
    ctx.arc(x, y, innerRadius, endAngle, startAngle, true);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = isHighlighted ? 4 : 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y, outerRadius - 5, startAngle + 0.02, endAngle - 0.02);
    ctx.strokeStyle = OCC.hexToRgba(accent, isHighlighted ? 0.85 : 0.3);
    ctx.lineWidth = isHighlighted ? 3 : 2;
    ctx.stroke();
  }

  function slotRadii(view, isHighlighted) {
    const { layout, effects } = view;
    const lift = isHighlighted ? layout.highlightLift + effects.slotPunch * 18 : 0;
    return {
      outerRadius: layout.wheelOuterRadius + lift,
      innerRadius: layout.wheelInnerRadius + lift * 0.35,
    };
  }

  function slotColors(color, isHighlighted) {
    const palette = OCC.THEME.palette;
    if (isHighlighted) {
      return {
        fill: color,
        stroke: palette.white,
        text: palette.ink,
        icon: palette.ink,
      };
    }
    return {
      fill: OCC.dimColor(color, 0.78),
      stroke: OCC.dimColor(color, 0.35),
      text: OCC.dimColor(palette.white, 0.22),
      icon: color,
    };
  }

  function drawSweetSpot(ctx, segment, radii, view, isHighlighted) {
    const { x, y } = view.layout.wheelCenter;
    const span = segment.end - segment.start;
    const range = OCC.sweetSpotRange(view.config.energy);
    const rampStart = segment.start + range.rampStart * span;
    const middle = segment.start + range.peak * span;
    const maxAlpha = isHighlighted ? 1 : 0.55;
    for (let step = 0; step < SWEET_SPOT_STEPS; step++) {
      const from = rampStart + ((middle - rampStart) * step) / SWEET_SPOT_STEPS;
      const to = rampStart + ((middle - rampStart) * (step + 1)) / SWEET_SPOT_STEPS;
      const strength = (step + 1) / SWEET_SPOT_STEPS;
      ctx.beginPath();
      ctx.arc(x, y, radii.outerRadius + 7, angleAt(from), angleAt(to));
      ctx.strokeStyle = `rgba(255,255,255,${(maxAlpha * strength).toFixed(2)})`;
      ctx.lineWidth = 3 + 9 * strength;
      ctx.stroke();
    }
    const midAngle = angleAt(middle);
    const markerR = radii.outerRadius + 9;
    OCC.drawIcon(
      ctx,
      'sweetSpot',
      x + Math.cos(midAngle) * markerR,
      y + Math.sin(midAngle) * markerR,
      isHighlighted ? 18 : 13,
      OCC.THEME.palette.white,
      { glow: isHighlighted },
    );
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
      ctx.shadowBlur = 32;
    }
    drawSegment(ctx, view.layout.wheelCenter, {
      startAngle,
      endAngle,
      ...radii,
      fill: colors.fill,
      stroke: colors.stroke,
      accent: style.color,
      isHighlighted,
    });
    ctx.shadowBlur = 0;

    if (wheel.hasSweetSpots && slot.kind === 'energy') {
      drawSweetSpot(ctx, segment, radii, view, isHighlighted);
    }

    const midAngle = (startAngle + endAngle) / 2;
    const bandWidth = radii.outerRadius - radii.innerRadius;
    const labelRadius = (radii.innerRadius + radii.outerRadius) / 2;
    const cx = view.layout.wheelCenter.x + Math.cos(midAngle) * labelRadius;
    const cy = view.layout.wheelCenter.y + Math.sin(midAngle) * labelRadius;
    const scaleFactor = Math.min(1, bandWidth / 120);

    const iconId = OCC.slotIcon(wheel.id, slot);
    const label = OCC.slotLabel(slot, view);
    const subLabel = OCC.slotSubLabel(slot, view);
    const iconSize = (isHighlighted ? 34 : 28) * scaleFactor * (isUpgrade ? 0.72 : 1);

    const iconOffsetY = subLabel ? -22 * scaleFactor : -14 * scaleFactor;
    OCC.drawIcon(ctx, iconId, cx, cy + iconOffsetY, iconSize, colors.icon, {
      glow: !isHighlighted,
      glowBlur: 10,
    });

    const labelSize = Math.round((isHighlighted ? 20 : 16) * scaleFactor * (label.length > 9 || isUpgrade ? 0.78 : 1));
    OCC.drawText(ctx, label, cx, cy + (subLabel ? 6 * scaleFactor : 14 * scaleFactor), {
      size: Math.max(11, labelSize),
      color: colors.text,
      weight: 900,
    });

    if (subLabel) {
      const subSize = Math.round((isHighlighted ? 16 : 14) * scaleFactor);
      OCC.drawText(ctx, subLabel, cx, cy + 25 * scaleFactor, {
        size: Math.max(10, subSize),
        color: isHighlighted ? colors.text : style.color,
        weight: 800,
      });
    }

    const badgeIcon = OCC.slotBadgeIcon(slot, view);
    if (badgeIcon) {
      const pulse = 1 + Math.sin(view.time * 7) * 0.16;
      const badgeR = radii.outerRadius - 14 * scaleFactor;
      const bx = view.layout.wheelCenter.x + Math.cos(midAngle + 0.34) * badgeR;
      const by = view.layout.wheelCenter.y + Math.sin(midAngle + 0.34) * badgeR;
      OCC.drawIcon(ctx, badgeIcon, bx, by, 20 * scaleFactor * pulse, OCC.THEME.palette.exposed, { glow: true });
    }

    // Tap / hold cue in the slot's other corner, so you know before you commit.
    if (!isUpgrade) {
      const cueR = radii.outerRadius - 22 * scaleFactor;
      const cx2 = view.layout.wheelCenter.x + Math.cos(midAngle - 0.42) * cueR;
      const cy2 = view.layout.wheelCenter.y + Math.sin(midAngle - 0.42) * cueR;
      drawPressCue(ctx, cx2, cy2, slot.kind === 'hold', colors.icon, scaleFactor, view.time);
    }
  }

  // TAP: a dot in a thin ring. HOLD: a dot with a three-quarter progress arc that fills and resets.
  function drawPressCue(ctx, x, y, isHold, color, scaleFactor, time) {
    const radius = 13 * scaleFactor;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = isHold ? 4 : 2.5;
    ctx.beginPath();
    if (isHold) {
      const fill = 0.25 + ((time * 0.8) % 1) * 0.75;
      ctx.arc(x, y, radius, -Math.PI / 2, -Math.PI / 2 + fill * Math.PI * 2);
    } else {
      ctx.arc(x, y, radius, 0, Math.PI * 2);
    }
    ctx.stroke();
    OCC.drawText(ctx, isHold ? 'HOLD' : 'TAP', x, y + radius + 11 * scaleFactor, { size: Math.max(14, Math.round(16 * scaleFactor)), color, weight: 900 });
    ctx.restore();
  }

  // Hold wheels (Deploy, Salvage) get a slowly turning dashed outer ring, so they read differently from tap wheels.
  function drawHoldWheelRing(ctx, wheel, view) {
    if (!wheel.slots.some((slot) => slot.kind === 'hold')) return;
    const { x, y } = view.layout.wheelCenter;
    const radius = view.layout.wheelOuterRadius + view.layout.highlightLift + 12;
    ctx.save();
    ctx.setLineDash([14, 10]);
    ctx.lineDashOffset = -view.time * 18;
    ctx.strokeStyle = OCC.hexToRgba(OCC.wheelStyle(wheel.id).color, 0.6);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawNeedle(ctx, view) {
    const { layout, nav, effects } = view;
    const { x, y } = layout.wheelCenter;
    const angle = angleAt(nav.position);
    const outer = layout.wheelOuterRadius + layout.highlightLift + 22;
    const inner = layout.wheelInnerRadius - 10;

    const trail = effects.needleTrail;
    if (trail && trail.length > 1) {
      for (let i = 0; i < trail.length - 1; i++) {
        const a0 = angleAt(trail[i]);
        const a1 = angleAt(trail[i + 1]);
        const diff = ((a1 - a0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        if (Math.abs(diff) > 0.4) continue;
        const alpha = ((i + 1) / trail.length) * 0.32;
        ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, outer - 4, a0, a0 + diff, diff < 0);
        ctx.stroke();
      }
    }

    ctx.save();
    ctx.shadowColor = OCC.THEME.palette.white;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = OCC.THEME.palette.white;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * inner, y + Math.sin(angle) * inner);
    ctx.lineTo(x + Math.cos(angle) * outer, y + Math.sin(angle) * outer);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x + Math.cos(angle) * outer, y + Math.sin(angle) * outer, 7, 0, Math.PI * 2);
    ctx.fillStyle = OCC.THEME.palette.white;
    ctx.fill();
    ctx.restore();

    if (effects.detentFlash > 0) {
      const da = effects.detentAngle;
      const dx = x + Math.cos(da) * (outer - 6);
      const dy = y + Math.sin(da) * (outer - 6);
      ctx.save();
      ctx.globalAlpha = effects.detentFlash;
      ctx.fillStyle = OCC.THEME.palette.white;
      ctx.beginPath();
      ctx.arc(dx, dy, 12 * effects.detentFlash, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawCenter(ctx, wheel, view) {
    const { layout, effects, nav, time } = view;
    const { x, y } = layout.wheelCenter;
    const baseRadius = layout.wheelInnerRadius - 12;
    const radius = baseRadius + effects.wheelPunch * 11;
    const wheelColor = OCC.wheelStyle(wheel.id).color;
    const palette = OCC.THEME.palette;
    const readout = OCC.centerReadout(wheel, view);
    const activeColor = readout.isLive ? OCC.slotStyle(wheel.id, nav.heldSlot).color : wheelColor;
    const scaleFactor = Math.min(1, baseRadius / 92);

    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = palette.panel;
    ctx.fill();
    ctx.strokeStyle = OCC.dimColor(activeColor, 0.35);
    ctx.lineWidth = 3.5;
    ctx.stroke();

    if (readout.progress !== undefined && readout.progress > 0) {
      ctx.beginPath();
      ctx.arc(x, y, radius - 2, TOP_ANGLE, TOP_ANGLE + Math.min(1, readout.progress) * Math.PI * 2);
      ctx.strokeStyle = activeColor;
      ctx.lineWidth = 8 * scaleFactor;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    if (effects.sweetSpotFlash > 0) {
      ctx.beginPath();
      ctx.arc(x, y, radius + 6, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,255,255,${effects.sweetSpotFlash.toFixed(2)})`;
      ctx.lineWidth = 6;
      ctx.stroke();
    }

    if (readout.icon) {
      OCC.drawIcon(ctx, readout.icon, x, y - 34 * scaleFactor, 26 * scaleFactor, activeColor, { glow: true });
    }

    if (readout.title) {
      OCC.drawText(ctx, readout.title, x, y + 2 * scaleFactor, {
        size: Math.round(23 * scaleFactor),
        color: activeColor,
        weight: 900,
      });
    } else {
      const pulse = readout.isLive ? 1 + Math.sin(time * 12) * 0.05 : 1;
      ctx.save();
      ctx.translate(x, y + 2 * scaleFactor);
      ctx.scale(pulse, pulse);
      OCC.drawText(ctx, readout.big, 0, 0, {
        size: Math.round((readout.bigSize || 38) * scaleFactor),
        color: activeColor,
        weight: 900,
      });
      ctx.restore();
    }

    if (readout.small) {
      OCC.drawText(ctx, readout.small, x, y + 32 * scaleFactor, {
        size: Math.round(14 * scaleFactor),
        color: palette.hint,
        weight: 700,
      });
    }
    ctx.restore();
  }

  OCC.drawWheel = function drawWheel(ctx, view) {
    const { effects, nav } = view;
    if (effects.lastWheelId && effects.lastWheelId !== nav.wheelId) {
      OCC.triggerWheelTransition(effects);
    }
    effects.lastWheelId = nav.wheelId;
    OCC.recordNeedleTrail(effects, nav.position);

    const wheel = view.wheels[nav.wheelId];
    const layout = OCC.wheelLayout(wheel, view.combat, view.config);
    const current = OCC.segmentAt(layout, nav.position);

    const center = view.layout.wheelCenter;
    const spring = effects.wheelTransition > 0
      ? 0.88 + 0.12 * (1 - effects.wheelTransition) + Math.sin(effects.wheelTransition * Math.PI) * 0.08
      : 1;

    ctx.save();
    if (spring !== 1) {
      ctx.translate(center.x, center.y);
      ctx.scale(spring, spring);
      ctx.translate(-center.x, -center.y);
    }

    drawBezelHousing(ctx, view);
    drawHoldWheelRing(ctx, wheel, view);
    layout.forEach((segment) => {
      if (segment !== current) drawSlot(ctx, wheel, segment, view, false);
    });
    drawSlot(ctx, wheel, current, view, true);
    drawCenter(ctx, wheel, view);
    drawNeedle(ctx, view);
    ctx.restore();
  };
})();
