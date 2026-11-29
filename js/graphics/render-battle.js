// Battlefield units (missiles, drones) and screen-wide effects (shots, particles, pops, flashes, tension).
window.OCC = window.OCC || {};


function drawDrone(ctx, position, owner, time) {
  const bob = Math.sin(time * 5 + position.x) * 4;
  const direction = owner === 'player' ? -1 : 1;
  ctx.fillStyle = OCC.THEME.units[owner];
  ctx.beginPath();
  ctx.moveTo(position.x, position.y + bob + direction * 18);
  ctx.lineTo(position.x - 16, position.y + bob - direction * 12);
  ctx.lineTo(position.x + 16, position.y + bob - direction * 12);
  ctx.closePath();
  ctx.fill();
}

function drawMissile(ctx, missile) {
  const position = OCC.missilePosition(missile);
  const direction = missile.owner === 'player' ? -1 : 1;
  ctx.strokeStyle = missile.owner === 'player' ? 'rgba(255,176,0,0.5)' : 'rgba(255,90,90,0.5)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(position.x, position.y);
  ctx.lineTo(position.x, position.y - direction * 46);
  ctx.stroke();
  ctx.fillStyle = missile.owner === 'player' ? OCC.THEME.units.playerMissile : OCC.THEME.units.enemy;
  ctx.beginPath();
  ctx.arc(position.x, position.y, 9, 0, Math.PI * 2);
  ctx.fill();
}

const PICKUP_FADE_SECONDS = 3;

function drawPickup(ctx, pickup, view) {
  const remaining = view.config.materials.driftLifeSeconds - pickup.age;
  const isFading = !pickup.isPulled && remaining < PICKUP_FADE_SECONDS;
  ctx.globalAlpha = isFading ? 0.35 + 0.65 * Math.abs(Math.sin(view.time * 10)) * (remaining / PICKUP_FADE_SECONDS) : 1;
  const radius = 6 + pickup.value * 2;
  ctx.save();
  ctx.translate(pickup.x, pickup.y);
  ctx.rotate(view.time * 2 + pickup.id);
  ctx.fillStyle = OCC.THEME.pickup;
  ctx.fillRect(-radius / 2, -radius / 2, radius, radius);
  ctx.restore();
  if (pickup.isPulled) {
    ctx.strokeStyle = 'rgba(63,208,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pickup.x, pickup.y);
    ctx.lineTo(OCC.WORLD.playerShip.x, OCC.WORLD.playerShip.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// Disruptors: a pulsing ring in flight; once latched, a ring that shrinks as it wears out.
function drawDisruptor(ctx, disruptor, view) {
  const position = OCC.disruptorPosition(disruptor);
  const lifeFraction = disruptor.life / disruptor.lifeSeconds;
  const radius = disruptor.systemId ? 6 + 10 * lifeFraction : 10 + Math.sin(view.time * 20) * 2;
  ctx.strokeStyle = OCC.THEME.units.disruptor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(position.x, position.y, radius, 0, Math.PI * 2);
  ctx.stroke();
}

OCC.drawUnits = function drawUnits(ctx, view) {
  view.combat.disruptors.forEach((disruptor) => drawDisruptor(ctx, disruptor, view));
  view.combat.pickups.forEach((pickup) => drawPickup(ctx, pickup, view));
  view.combat.missiles.forEach((missile) => drawMissile(ctx, missile));
  view.combat.drones.forEach((drone) => drawDrone(ctx, OCC.dronePosition(view.combat, drone.id), drone.owner, view.time));
};

function drawShots(ctx, shots) {
  shots.forEach((shot) => {
    const progress = Math.min(1, shot.age / shot.travelSeconds);
    const tailProgress = Math.max(0, progress - 0.35);
    ctx.strokeStyle = shot.color;
    ctx.lineWidth = shot.width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(shot.from.x + (shot.to.x - shot.from.x) * tailProgress, shot.from.y + (shot.to.y - shot.from.y) * tailProgress);
    ctx.lineTo(shot.from.x + (shot.to.x - shot.from.x) * progress, shot.from.y + (shot.to.y - shot.from.y) * progress);
    ctx.stroke();
  });
}

function drawParticles(ctx, particles) {
  particles.forEach((particle) => {
    ctx.globalAlpha = 1 - particle.age / particle.life;
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
  });
  ctx.globalAlpha = 1;
}

function drawPops(ctx, pops) {
  pops.forEach((pop) => {
    const progress = pop.age / pop.life;
    const scale = progress < 0.12 ? 0.4 + (progress / 0.12) * 1.0 : 1.4 - Math.min(0.4, (progress - 0.12) * 1.5);
    ctx.globalAlpha = progress > 0.7 ? 1 - (progress - 0.7) / 0.3 : 1;
    ctx.save();
    ctx.translate(pop.x + pop.driftX * progress, pop.y - progress * 90);
    ctx.scale(scale, scale);
    ctx.lineWidth = 6;
    ctx.strokeStyle = OCC.THEME.palette.outline;
    OCC.setFont(ctx, pop.size, 900);
    ctx.textAlign = 'center';
    ctx.strokeText(pop.text, 0, 0);
    OCC.drawText(ctx, pop.text, 0, 0, { size: pop.size, color: pop.color, weight: 900 });
    ctx.restore();
  });
  ctx.globalAlpha = 1;
}

function drawFlashes(ctx, flashes, size) {
  flashes.forEach((flash) => {
    ctx.globalAlpha = flash.strength * (1 - flash.age / flash.life);
    ctx.fillStyle = flash.color;
    ctx.fillRect(0, 0, size.width, size.height);
  });
  ctx.globalAlpha = 1;
}

// Red edge glow that grows as the enemy laser finishes charging.
function drawTensionVignette(ctx, view, size) {
  const laser = view.combat.enemy.systems.laser;
  const low = view.config.feel.lowCountdownSeconds;
  if (!OCC.isSystemOnline(laser) || laser.chargeTimer > low) return;
  const intensity = (1 - laser.chargeTimer / low) * (0.55 + Math.sin(view.time * 14) * 0.2);
  const gradient = ctx.createRadialGradient(360, 640, 380, 360, 640, 820);
  gradient.addColorStop(0, 'rgba(255,0,40,0)');
  gradient.addColorStop(1, `rgba(255,0,40,${intensity})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size.width, size.height);
}

OCC.drawOverlayEffects = function drawOverlayEffects(ctx, view, size) {
  drawShots(ctx, view.effects.shots);
  drawParticles(ctx, view.effects.particles);
  drawPops(ctx, view.effects.pops);
  drawTensionVignette(ctx, view, size);
  drawFlashes(ctx, view.effects.flashes, size);
};
