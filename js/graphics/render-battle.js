// Battlefield units (starfighter drones, missiles, EMP disruptors, crystal pickups) and juicy overlay effects.
(() => {
  window.OCC = window.OCC || {};

  const PICKUP_FADE_SECONDS = 3;

  function drawDrone(ctx, rawPos, owner, time) {
    const pos = OCC.projectWorldPoint(rawPos);
    const bob = Math.sin(time * 5 + pos.x) * 3.5;
    const bank = Math.sin(time * 3 + pos.x * 0.05) * 0.08;
    const dir = owner === 'player' ? -1 : 1;
    const color = OCC.THEME.units[owner];
    const x = pos.x;
    const y = pos.y + bob;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(bank);

    // Ion thruster flame
    const flameLen = 10 + Math.sin(time * 36 + x) * 4;
    ctx.fillStyle = owner === 'player' ? '#4df3ff' : '#ff6b4a';
    ctx.beginPath();
    ctx.moveTo(-4, -dir * 9);
    ctx.lineTo(0, -dir * (9 + flameLen));
    ctx.lineTo(4, -dir * 9);
    ctx.closePath();
    ctx.fill();

    // Swept delta hull
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, dir * 16);
    ctx.lineTo(14, -dir * 10);
    ctx.lineTo(4, -dir * 5);
    ctx.lineTo(0, -dir * 11);
    ctx.lineTo(-4, -dir * 5);
    ctx.lineTo(-14, -dir * 10);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    // Cockpit canopy highlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, dir * 2, 2.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawMissile(ctx, missile, time) {
    const pos = OCC.projectWorldPoint(OCC.missilePosition(missile));
    const dir = missile.owner === 'player' ? -1 : 1;
    const color = missile.owner === 'player' ? OCC.THEME.units.playerMissile : OCC.THEME.units.enemy;
    const tailLen = 32;

    const wakeGrad = OCC.linearGradient(
      ctx,
      pos.x, pos.y,
      pos.x, pos.y - dir * tailLen,
      [[0, OCC.hexToRgba(color, 0.85)], [1, 'rgba(0,0,0,0)']],
      OCC.hexToRgba(color, 0.55),
    );
    ctx.strokeStyle = wakeGrad;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    ctx.lineTo(pos.x, pos.y - dir * tailLen);
    ctx.stroke();

    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, dir * 13);
    ctx.lineTo(5, dir * 2);
    ctx.lineTo(5, -dir * 7);
    ctx.lineTo(9, -dir * 11);
    ctx.lineTo(-9, -dir * 11);
    ctx.lineTo(-5, -dir * 7);
    ctx.lineTo(-5, dir * 2);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -dir * 9, 3 + Math.sin(time * 40 + missile.id) * 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPickup(ctx, pickup, view) {
    const pos = OCC.projectWorldPoint(pickup);
    const remaining = OCC.pickupLifeLeft(pickup, view.config);
    const isFading = !pickup.isPulled && remaining < PICKUP_FADE_SECONDS;
    const alpha = isFading ? 0.35 + 0.65 * Math.abs(Math.sin(view.time * 10)) * (remaining / PICKUP_FADE_SECONDS) : 1;
    const size = 12 + pickup.value * 2;
    const color = OCC.THEME.pickup;

    ctx.save();
    ctx.globalAlpha = alpha;
    if (pickup.isPulled) {
      const origin = OCC.weaponOrigin('disruptor');
      OCC.drawGlowLine(ctx, pos.x, pos.y, origin.x, origin.y, color, 8, 1.5);
    }
    OCC.drawIcon(ctx, 'materials', pos.x, pos.y, size, color, {
      rotation: view.time * 2.2 + pickup.id,
      glow: true,
      glowBlur: 10,
    });
    ctx.restore();
  }

  function drawDisruptor(ctx, disruptor, view) {
    const isLatched = Boolean(disruptor.systemId);
    const pos = isLatched
      ? OCC.systemPoint(disruptor.systemId)
      : OCC.projectWorldPoint(OCC.disruptorPosition(disruptor));
    const lifeFraction = disruptor.life / disruptor.lifeSeconds;
    const color = OCC.THEME.units.disruptor;
    const size = isLatched ? 18 + 14 * lifeFraction : 20 + Math.sin(view.time * 18) * 3;

    ctx.save();
    OCC.drawIcon(ctx, 'disruptor', pos.x, pos.y, size, color, {
      rotation: view.time * (isLatched ? 3.5 : 1.5) + disruptor.id,
      glow: true,
      glowBlur: 14,
    });
    if (isLatched) {
      ctx.strokeStyle = OCC.hexToRgba(color, 0.7);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 16 + Math.sin(view.time * 24 + disruptor.id) * 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  OCC.drawUnits = function drawUnits(ctx, view) {
    view.combat.disruptors.forEach((disruptor) => drawDisruptor(ctx, disruptor, view));
    view.combat.pickups.forEach((pickup) => drawPickup(ctx, pickup, view));
    view.combat.missiles.forEach((missile) => drawMissile(ctx, missile, view.time));
    view.combat.drones.forEach((drone) => drawDrone(ctx, OCC.dronePosition(view.combat, drone.id), drone.owner, view.time));
  };

  function drawBeams(ctx, beams) {
    beams.forEach((beam) => {
      const progress = beam.age / beam.life;
      const alpha = Math.max(0, 1 - progress * progress);
      const width = beam.width * (1 - progress * 0.45);
      ctx.save();
      ctx.globalAlpha = alpha;
      OCC.drawGlowLine(ctx, beam.from.x, beam.from.y, beam.to.x, beam.to.y, beam.color, width * 1.9, Math.max(2, width * 0.25));
      if (beam.style === 'railgun') {
        for (let step = 0.2; step <= 0.8; step += 0.3) {
          const sx = beam.from.x + (beam.to.x - beam.from.x) * step;
          const sy = beam.from.y + (beam.to.y - beam.from.y) * step;
          ctx.strokeStyle = OCC.hexToRgba(beam.color, alpha * 0.8);
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(sx, sy, 18 + progress * 24, 6 + progress * 8, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    });
  }

  function drawShots(ctx, shots) {
    shots.forEach((shot) => {
      const progress = Math.min(1, shot.age / shot.travelSeconds);
      const tailProgress = Math.max(0, progress - 0.35);
      const x1 = shot.from.x + (shot.to.x - shot.from.x) * tailProgress;
      const y1 = shot.from.y + (shot.to.y - shot.from.y) * tailProgress;
      const x2 = shot.from.x + (shot.to.x - shot.from.x) * progress;
      const y2 = shot.from.y + (shot.to.y - shot.from.y) * progress;
      OCC.drawGlowLine(ctx, x1, y1, x2, y2, shot.color, shot.width * 1.35, Math.max(1.5, shot.width * 0.28));
    });
  }

  function drawRings(ctx, rings) {
    rings.forEach((ring) => {
      const progress = ring.age / ring.life;
      const radius = 8 + (ring.maxRadius - 8) * (1 - Math.pow(1 - progress, 2));
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - progress);
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = Math.max(1, ring.width * (1 - progress));
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawParticles(ctx, particles) {
    particles.forEach((particle) => {
      const alpha = Math.max(0, 1 - particle.age / particle.life);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (particle.isSpark) {
        ctx.strokeStyle = particle.color;
        ctx.lineWidth = particle.size * 0.7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(particle.x, particle.y);
        ctx.lineTo(particle.x - particle.vx * 0.032, particle.y - particle.vy * 0.032);
        ctx.stroke();
      } else {
        ctx.fillStyle = particle.color;
        ctx.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
      }
      ctx.restore();
    });
  }

  function drawPops(ctx, pops) {
    pops.forEach((pop) => {
      const progress = pop.age / pop.life;
      const scale = progress < 0.12 ? 0.4 + (progress / 0.12) * 1.0 : 1.4 - Math.min(0.4, (progress - 0.12) * 1.5);
      ctx.save();
      ctx.globalAlpha = (pop.alpha === undefined ? 1 : pop.alpha) * (progress > 0.7 ? 1 - (progress - 0.7) / 0.3 : 1);
      ctx.translate(pop.x + pop.driftX * progress, pop.y - progress * 82);
      ctx.scale(scale, scale);

      if (pop.icon) {
        OCC.drawIcon(ctx, pop.icon, -pop.size * 0.75, -2, pop.size * 0.75, pop.color, { glow: true });
      }

      ctx.lineWidth = 6;
      ctx.strokeStyle = OCC.THEME.palette.outline;
      OCC.setFont(ctx, pop.size, 900);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const textX = pop.icon ? pop.size * 0.25 : 0;
      ctx.strokeText(pop.text, textX, 0);
      OCC.drawText(ctx, pop.text, textX, 0, { size: pop.size, color: pop.color, weight: 900 });
      ctx.restore();
    });
  }

  function drawFlashes(ctx, flashes, size) {
    flashes.forEach((flash) => {
      ctx.save();
      ctx.globalAlpha = flash.strength * (1 - flash.age / flash.life);
      ctx.fillStyle = flash.color;
      ctx.fillRect(0, 0, size.width, size.height);
      ctx.restore();
    });
  }

  function drawTensionVignette(ctx, view, size) {
    const laser = view.combat.enemy.systems.laser;
    const low = view.config.feel.lowCountdownSeconds;
    if (!OCC.isSystemOnline(laser) || laser.chargeTimer > low) return;
    const intensity = (1 - laser.chargeTimer / low) * (0.55 + Math.sin(view.time * 14) * 0.2);
    const gradient = OCC.radialGradient(
      ctx,
      360, 640, 360,
      360, 640, 820,
      [[0, 'rgba(255,0,40,0)'], [1, `rgba(255,0,40,${intensity.toFixed(3)})`]],
      `rgba(255,0,40,${(intensity * 0.25).toFixed(3)})`,
    );
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size.width, size.height);
  }

  OCC.drawOverlayEffects = function drawOverlayEffects(ctx, view, size) {
    drawBeams(ctx, view.effects.beams);
    drawShots(ctx, view.effects.shots);
    drawRings(ctx, view.effects.rings);
    drawParticles(ctx, view.effects.particles);
    drawPops(ctx, view.effects.pops);
    drawTensionVignette(ctx, view, size);
    drawFlashes(ctx, view.effects.flashes, size);
  };
})();
