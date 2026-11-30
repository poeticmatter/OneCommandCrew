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
  const DIM_ALPHA = 0.55;
  const WHITE = '#ffffff';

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

  // "menu:energy:laser" — on COMMAND, circle the Energy slot; inside Energy, circle Laser.
  function menuTarget(view, target) {
    const [, menuId, slotId] = target.split(':');
    if (view.nav.wheelId === OCC.MAIN_WHEEL) return slotTarget(view, OCC.MAIN_WHEEL, menuId);
    if (view.nav.wheelId === menuId) return slotTarget(view, menuId, slotId);
    return { ...view.layout.wheelCenter, r: view.layout.wheelInnerRadius };
  }

  function resolveTarget(view, target) {
    const { layout } = view;
    if (target.startsWith('menu:')) return menuTarget(view, target);
    if (target === 'enemyHull') {
      const bar = layout.enemyHullBar;
      return { x: bar.x + bar.width / 2, y: bar.y + bar.height / 2, r: 40 };
    }
    if (target === 'enemySystems') {
      const laser = OCC.systemPoint('laser');
      return { x: laser.x, y: laser.y - 20, r: 120 };
    }
    if (target === 'playerHull') {
      const bar = layout.playerHullBar;
      return { x: bar.x + bar.width / 2, y: bar.y + bar.height / 2, r: 40 };
    }
    if (target === 'commandWheel') return { ...layout.wheelCenter, r: layout.wheelOuterRadius + layout.highlightLift + 14 };
    if (target === 'energyReadout') return { ...layout.wheelCenter, r: layout.wheelInnerRadius - 6 };
    throw new Error(`Tutorial target "${target}" has no screen position`);
  }

  // Leader goes out of the ring diagonally, then runs flat under the label. It heads toward the
  // roomier side of the screen and flips if the label would run off the edge.
  function leaderPath(ctx, target, labelWidth, size) {
    const vertical = target.y < size.height / 2 ? 1 : -1;
    const underlineLength = labelWidth + UNDERLINE_PADDING;
    const pathFor = (horizontal) => {
      const start = { x: target.x + horizontal * target.r * Math.SQRT1_2, y: target.y + vertical * target.r * Math.SQRT1_2 };
      const elbow = { x: start.x + horizontal * LEADER_DIAGONAL, y: start.y + vertical * LEADER_DIAGONAL };
      const end = { x: elbow.x + horizontal * underlineLength, y: elbow.y };
      return { start, elbow, end, horizontal };
    };
    const fits = (path) => path.end.x >= SCREEN_MARGIN && path.end.x <= size.width - SCREEN_MARGIN;
    const preferred = pathFor(target.x <= size.width / 2 ? 1 : -1);
    const flipped = pathFor(-preferred.horizontal);
    const path = fits(preferred) || !fits(flipped) ? preferred : flipped;
    // Keep the label on screen vertically.
    const clampY = (point) => ({ ...point, y: Math.max(70, Math.min(size.height - 50, point.y)) });
    return { ...path, elbow: clampY(path.elbow), end: clampY(path.end) };
  }

  function drawSpotlight(ctx, target, size) {
    ctx.save();
    ctx.fillStyle = `rgba(2,4,12,${DIM_ALPHA})`;
    ctx.beginPath();
    ctx.rect(0, 0, size.width, size.height);
    ctx.arc(target.x, target.y, target.r + 10, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    ctx.restore();
  }

  function drawTargetRing(ctx, target, time) {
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

  function drawLabel(ctx, path, tutorial, isReading) {
    const align = path.horizontal > 0 ? 'left' : 'right';
    const textX = path.elbow.x + path.horizontal * (UNDERLINE_PADDING / 2);
    OCC.drawText(ctx, tutorial.step.label, textX, path.elbow.y - 10, { size: LABEL_SIZE, color: WHITE, align, baseline: 'bottom', weight: 900 });
    const counter = `${tutorial.stepIndex + 1}/${tutorial.stepCount}`;
    const caption = isReading ? `TAP NEXT · HOLD SKIP   ${counter}` : counter;
    OCC.drawText(ctx, caption, textX, path.elbow.y + 10, { size: CAPTION_SIZE, color: 'rgba(255,255,255,0.7)', align, baseline: 'top', weight: 700 });
    if (isReading && tutorial.skipProgress > 0) {
      const width = Math.abs(path.end.x - path.elbow.x);
      const left = path.horizontal > 0 ? path.elbow.x : path.end.x;
      ctx.fillStyle = WHITE;
      ctx.fillRect(left, path.elbow.y + 32, width * tutorial.skipProgress, 3);
    }
  }

  OCC.drawTutorial = function drawTutorial(ctx, view, size) {
    const { tutorial } = view;
    if (!tutorial || view.screen !== 'playing') return;
    const target = resolveTarget(view, tutorial.step.target);
    if (!target) return;
    const isReading = tutorial.step.kind === 'info';
    if (isReading) drawSpotlight(ctx, target, size);
    OCC.setFont(ctx, LABEL_SIZE, 900);
    // measureText is always available in browsers; the headless smoke test's stub canvas returns nothing.
    const metrics = ctx.measureText(tutorial.step.label);
    const labelWidth = metrics ? metrics.width : tutorial.step.label.length * LABEL_SIZE * 0.62;
    const path = leaderPath(ctx, target, Math.max(labelWidth, 120), size);
    drawTargetRing(ctx, target, view.time);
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
