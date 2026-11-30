// Tutorial callouts: a white target ring, a stylized sci-fi leader line, and an underlined label.
// Reads view.tutorial (built by app/main.js from app/tutorial.js); never changes game state.
(() => {
  window.OCC = window.OCC || {};

  const SCREEN_MARGIN = 18;
  const LEADER_DIAGONAL = 74;
  const UNDERLINE_PADDING = 36;
  const DRAW_ON_SECONDS = 0.35;
  const LABEL_SIZE = 30;
  const CAPTION_SIZE = 15;
  const BODY_SIZE = 20;
  const BODY_LINE_HEIGHT = 25;
  const DIM_ALPHA = 0.55;
  const WHITE = '#ffffff';
  // Matches the dreadnought hull drawn in render-ships.js (translated to 360, 146).
  const DREADNOUGHT_RING = { x: 360, y: 146, r: 100 };
  const HARDPOINT_RING_RADIUS = 46;
  // Labels hanging from targets at the top start no higher than this (just under the dreadnought).
  const BELOW_DREADNOUGHT_Y = 270;
  // Gap between the top of the wheel and a label placed above it.
  const ABOVE_WHEEL_GAP = 46;

  function angleAt(position) {
    return -Math.PI / 2 + position * Math.PI * 2;
  }

  function slotTarget(view, wheelId, slotId) {
    const { layout } = view;
    const wheel = view.wheels[wheelId];
    const segment = OCC.wheelLayout(wheel, view.combat, view.config).find((candidate) => candidate.slot.id === slotId);
    if (!segment) return null;
    const angle = angleAt((segment.start + segment.end) / 2);
    const radius = (layout.wheelInnerRadius + layout.wheelOuterRadius) / 2;
    return { x: layout.wheelCenter.x + Math.cos(angle) * radius, y: layout.wheelCenter.y + Math.sin(angle) * radius, r: 58 };
  }

  // A box around a wide bar. x/y/r describe a circle hugging its centre so the leader leaves from its edge.
  function barHighlight(bar) {
    const padding = 5;
    const rect = { x: bar.x - padding, y: bar.y - padding, width: bar.width + padding * 2, height: bar.height + padding * 2 };
    return { x: bar.x + bar.width / 2, y: bar.y + bar.height / 2, r: rect.height / 2, rect };
  }

  // The bright sweet-spot band on an Energy slot (only visible inside the Energy wheel).
  function sweetSpotTarget(view, slotId) {
    if (view.nav.wheelId !== OCC.ENERGY_WHEEL) return slotTarget(view, OCC.MAIN_WHEEL, OCC.ENERGY_WHEEL);
    const { layout } = view;
    const segment = OCC.wheelLayout(view.wheels[OCC.ENERGY_WHEEL], view.combat, view.config).find((candidate) => candidate.slot.id === slotId);
    if (!segment) return null;
    const range = OCC.sweetSpotRange(view.config.energy);
    const span = segment.end - segment.start;
    const bandMiddle = segment.start + ((range.rampStart + range.peak) / 2) * span;
    const angle = angleAt(bandMiddle);
    const radius = layout.wheelOuterRadius + 8;
    return { x: layout.wheelCenter.x + Math.cos(angle) * radius, y: layout.wheelCenter.y + Math.sin(angle) * radius, r: 34 };
  }

  // "menu:energy:laser" — on COMMAND, circle the Energy slot; inside Energy, circle Laser.
  function menuTarget(view, target) {
    const [, menuId, slotId] = target.split(':');
    if (view.nav.wheelId === OCC.MAIN_WHEEL) return slotTarget(view, OCC.MAIN_WHEEL, menuId);
    if (view.nav.wheelId === menuId) return slotTarget(view, menuId, slotId);
    return { ...view.layout.wheelCenter, r: view.layout.wheelInnerRadius };
  }

  // Rings to draw for a target; the leader line leaves from the first ring.
  function resolveRings(view, target) {
    const { layout } = view;
    if (target.startsWith('menu:')) return [menuTarget(view, target)].filter(Boolean);
    if (target.startsWith('mainSlot:')) return [slotTarget(view, OCC.MAIN_WHEEL, target.split(':')[1])].filter(Boolean);
    if (target === 'enemyHull') return [DREADNOUGHT_RING];
    if (target === 'enemyHullBar') return [barHighlight(layout.enemyHullBar)];
    if (target === 'exposedSystem') return [{ ...OCC.systemPoint(view.combat.enemy.exposedId), r: HARDPOINT_RING_RADIUS }];
    if (target.startsWith('sweetSpot:')) return [sweetSpotTarget(view, target.split(':')[1])].filter(Boolean);
    if (target === 'enemySystems') {
      const ids = ['laser', 'missile', 'interceptor'];
      return ids.map((systemId) => ({ ...OCC.systemPoint(systemId), r: HARDPOINT_RING_RADIUS }));
    }
    if (target === 'playerHull') {
      const bar = layout.playerHullBar;
      return [{ x: bar.x + bar.width / 2, y: bar.y + bar.height / 2, r: 40 }];
    }
    if (target === 'commandWheel') return [{ ...layout.wheelCenter, r: layout.wheelOuterRadius + layout.highlightLift + 14 }];
    if (target === 'energyReadout') return [{ ...layout.wheelCenter, r: layout.wheelInnerRadius - 6 }];
    throw new Error(`Tutorial target "${target}" has no screen position`);
  }

  // The wheel is busy and isn't dimmed during action steps, so labels for anything on it go in the
  // open space just above it.
  function wheelClearance(layout) {
    return layout.wheelOuterRadius + layout.highlightLift + 14;
  }

  function isOnWheel(target, layout) {
    const { x, y } = layout.wheelCenter;
    return Math.hypot(target.x - x, target.y - y) < wheelClearance(layout);
  }

  // First guess for the elbow: diagonally out from the ring toward the screen's middle band,
  // or straight above the wheel for anything on it.
  function elbowFor(target, horizontal, layout, size, belowHeight) {
    if (isOnWheel(target, layout)) {
      const y = layout.wheelCenter.y - wheelClearance(layout) - ABOVE_WHEEL_GAP - belowHeight;
      return { x: target.x + horizontal * LEADER_DIAGONAL * 0.6, y };
    }
    const vertical = target.y < size.height / 2 ? 1 : -1;
    const reach = target.r * Math.SQRT1_2 + LEADER_DIAGONAL;
    // Labels for things at the very top go below the dreadnought, not over its hull.
    const y = vertical > 0 ? Math.max(target.y + reach, BELOW_DREADNOUGHT_Y) : target.y - reach;
    return { x: target.x + horizontal * reach, y };
  }

  // Leader: from the ring's edge toward the elbow, then flat under the label. Of the two horizontal
  // directions it takes the one needing less correction, then slides the label inward onto the screen.
  function leaderPath(target, block, layout, size) {
    const blockWidth = block.width;
    const underlineLength = blockWidth + UNDERLINE_PADDING;
    const minX = SCREEN_MARGIN;
    const maxX = size.width - SCREEN_MARGIN;
    const pathFor = (horizontal) => {
      const elbow = elbowFor(target, horizontal, layout, size, block.belowHeight);
      const end = { x: elbow.x + horizontal * underlineLength, y: elbow.y };
      const overflow = Math.max(0, Math.max(elbow.x, end.x) - maxX) + Math.max(0, minX - Math.min(elbow.x, end.x));
      return { elbow, end, horizontal, overflow };
    };
    const preferred = pathFor(target.x <= size.width / 2 ? 1 : -1);
    const flipped = pathFor(-preferred.horizontal);
    const path = flipped.overflow < preferred.overflow ? flipped : preferred;
    const shift = path.horizontal > 0 ? -Math.max(0, path.end.x - maxX) : Math.max(0, minX - path.end.x);
    const clampY = (y) => Math.max(70, Math.min(size.height - 30 - block.belowHeight, y));
    const elbow = { x: path.elbow.x + shift, y: clampY(path.elbow.y) };
    const end = { x: path.end.x + shift, y: elbow.y };
    const toElbow = Math.atan2(elbow.y - target.y, elbow.x - target.x);
    const start = { x: target.x + Math.cos(toElbow) * target.r, y: target.y + Math.sin(toElbow) * target.r };
    return { start, elbow, end, horizontal: path.horizontal };
  }

  function drawSpotlight(ctx, rings, size) {
    ctx.save();
    ctx.fillStyle = `rgba(2,4,12,${DIM_ALPHA})`;
    ctx.beginPath();
    ctx.rect(0, 0, size.width, size.height);
    rings.forEach((ring) => {
      if (ring.rect) {
        ctx.rect(ring.rect.x - 4, ring.rect.y - 4, ring.rect.width + 8, ring.rect.height + 8);
        return;
      }
      ctx.moveTo(ring.x + ring.r + 10, ring.y);
      ctx.arc(ring.x, ring.y, ring.r + 10, 0, Math.PI * 2, true);
    });
    ctx.fill('evenodd');
    ctx.restore();
  }

  // Box highlight: pulsing white frame with corner brackets.
  function drawTargetBox(ctx, rect, time) {
    const grow = Math.sin(time * 4) * 2;
    const x = rect.x - grow;
    const y = rect.y - grow;
    const width = rect.width + grow * 2;
    const height = rect.height + grow * 2;
    const bracket = 16;
    ctx.save();
    ctx.shadowColor = WHITE;
    ctx.shadowBlur = 16;
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, width, height);
    ctx.shadowBlur = 0;
    ctx.lineWidth = 4;
    [[x, y, 1, 1], [x + width, y, -1, 1], [x, y + height, 1, -1], [x + width, y + height, -1, -1]].forEach(([cornerX, cornerY, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(cornerX, cornerY + dy * bracket);
      ctx.lineTo(cornerX, cornerY);
      ctx.lineTo(cornerX + dx * bracket, cornerY);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawTargetRing(ctx, target, time) {
    if (target.rect) {
      drawTargetBox(ctx, target.rect, time);
      return;
    }
    const pulse = 1 + Math.sin(time * 4) * 0.035;
    const radius = target.r * pulse;
    ctx.save();
    ctx.shadowColor = WHITE;
    ctx.shadowBlur = 16;
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(target.x, target.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Rotating segmented outer ring.
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    const segments = 12;
    for (let i = 0; i < segments; i++) {
      const start = time * 0.8 + (i / segments) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(target.x, target.y, radius + 9, start, start + (Math.PI * 2) / segments * 0.55);
      ctx.stroke();
    }
    // Bracket ticks at the four compass points.
    ctx.lineWidth = 3;
    ctx.strokeStyle = WHITE;
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2 + Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(target.x + Math.cos(angle) * (radius + 14), target.y + Math.sin(angle) * (radius + 14));
      ctx.lineTo(target.x + Math.cos(angle) * (radius + 24), target.y + Math.sin(angle) * (radius + 24));
      ctx.stroke();
    }
    ctx.restore();
  }

  function pointAlong(points, fraction) {
    const lengths = points.slice(1).map((point, i) => Math.hypot(point.x - points[i].x, point.y - points[i].y));
    let remaining = fraction * lengths.reduce((total, length) => total + length, 0);
    for (let i = 0; i < lengths.length; i++) {
      if (remaining <= lengths[i]) {
        const t = lengths[i] === 0 ? 0 : remaining / lengths[i];
        return { point: { x: points[i].x + (points[i + 1].x - points[i].x) * t, y: points[i].y + (points[i + 1].y - points[i].y) * t }, segment: i };
      }
      remaining -= lengths[i];
    }
    return { point: points[points.length - 1], segment: lengths.length - 1 };
  }

  function strokePolyline(ctx, points) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    points.slice(1).forEach((point) => ctx.lineTo(point.x, point.y));
    ctx.stroke();
  }

  // Draws the leader up to drawFraction (it "draws on" when a step appears), with a glow, a thin
  // parallel rail, a diamond node at the elbow, end ticks, and an energy pulse running along it.
  function drawLeader(ctx, path, drawFraction, time) {
    const full = [path.start, path.elbow, path.end];
    const { point, segment } = pointAlong(full, drawFraction);
    const visible = [...full.slice(0, segment + 1), point];
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 9;
    strokePolyline(ctx, visible);
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 2.5;
    strokePolyline(ctx, visible);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    strokePolyline(ctx, visible.map((p) => ({ x: p.x, y: p.y + 5 })));

    ctx.fillStyle = WHITE;
    ctx.beginPath();
    ctx.arc(path.start.x, path.start.y, 4, 0, Math.PI * 2);
    ctx.fill();
    if (drawFraction >= 0.5) {
      const { x, y } = path.elbow;
      ctx.beginPath();
      ctx.moveTo(x, y - 7);
      ctx.lineTo(x + 7, y);
      ctx.lineTo(x, y + 7);
      ctx.lineTo(x - 7, y);
      ctx.closePath();
      ctx.fill();
    }
    if (drawFraction >= 1) {
      for (let i = 0; i < 3; i++) {
        const tickX = path.end.x - path.horizontal * i * 7;
        ctx.fillRect(tickX - 1.5, path.end.y - 7, 3, 14 - i * 3);
      }
      const pulse = pointAlong(full, (time * 0.7) % 1).point;
      ctx.shadowColor = WHITE;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(pulse.x, pulse.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function belowHeightFor(step) {
    return 12 + step.body.length * BODY_LINE_HEIGHT + 26;
  }

  function drawLabel(ctx, path, tutorial, isReading) {
    const align = path.horizontal > 0 ? 'left' : 'right';
    const textX = path.elbow.x + path.horizontal * (UNDERLINE_PADDING / 2);
    OCC.drawText(ctx, tutorial.step.label, textX, path.elbow.y - 10, { size: LABEL_SIZE, color: WHITE, align, baseline: 'bottom', weight: 900 });
    tutorial.step.body.forEach((line, index) => {
      OCC.drawText(ctx, line, textX, path.elbow.y + 12 + index * BODY_LINE_HEIGHT, { size: BODY_SIZE, color: WHITE, align, baseline: 'top', weight: 600 });
    });
    const captionY = path.elbow.y + 12 + tutorial.step.body.length * BODY_LINE_HEIGHT + (tutorial.step.body.length ? 6 : 0);
    OCC.drawText(ctx, captionFor(tutorial, isReading), textX, captionY - (tutorial.step.body.length ? 0 : 2), { size: CAPTION_SIZE, color: 'rgba(255,255,255,0.7)', align, baseline: 'top', weight: 700 });
    if (isReading && tutorial.skipProgress > 0) {
      const width = Math.abs(path.end.x - path.elbow.x);
      const left = path.horizontal > 0 ? path.elbow.x : path.end.x;
      ctx.fillStyle = WHITE;
      ctx.fillRect(left, captionY + 22, width * tutorial.skipProgress, 3);
    }
  }

  // measureText is always available in browsers; the headless smoke test's stub canvas returns nothing.
  function textWidth(ctx, text, size, weight) {
    OCC.setFont(ctx, size, weight);
    const metrics = ctx.measureText(text);
    return metrics ? metrics.width : text.length * size * 0.62;
  }

  function captionFor(tutorial, isReading) {
    const counter = `${tutorial.stepIndex + 1}/${tutorial.stepCount}`;
    return isReading ? `TAP NEXT · HOLD SKIP   ${counter}` : counter;
  }

  OCC.drawTutorial = function drawTutorial(ctx, view, size) {
    const { tutorial } = view;
    if (!tutorial || view.screen !== 'playing') return;
    const rings = resolveRings(view, tutorial.step.target);
    if (rings.length === 0) return;
    const isReading = tutorial.step.kind === 'info';
    if (isReading) drawSpotlight(ctx, rings, size);
    const block = {
      width: Math.max(
        textWidth(ctx, tutorial.step.label, LABEL_SIZE, 900),
        textWidth(ctx, captionFor(tutorial, isReading), CAPTION_SIZE, 700),
        ...tutorial.step.body.map((line) => textWidth(ctx, line, BODY_SIZE, 600)),
        120,
      ),
      belowHeight: belowHeightFor(tutorial.step),
    };
    const path = leaderPath(rings[0], block, view.layout, size);
    rings.forEach((ring) => drawTargetRing(ctx, ring, view.time));
    const drawFraction = Math.min(1, tutorial.stepAge / DRAW_ON_SECONDS);
    drawLeader(ctx, path, drawFraction, view.time);
    if (drawFraction >= 1) drawLabel(ctx, path, tutorial, isReading);
  };

  // Title/end screen: "HOLD FOR TUTORIAL", with a bar that fills while the button is held.
  OCC.drawTutorialHoldHint = function drawTutorialHoldHint(ctx, view, y) {
    OCC.drawText(ctx, 'HOLD FOR TUTORIAL', 360, y, { size: 20, color: 'rgba(255,255,255,0.6)', weight: 700 });
    if (view.titlePressProgress <= 0) return;
    const width = 220;
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(360 - width / 2, y + 18, width, 4);
    ctx.fillStyle = WHITE;
    ctx.fillRect(360 - width / 2, y + 18, width * view.titlePressProgress, 4);
  };
})();
