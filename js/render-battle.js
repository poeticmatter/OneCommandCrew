// Battlefield units (missiles, drones) and screen-wide effects (shots, particles, pops, flashes, tension).
window.OCC = window.OCC || {};

const DRONE_SPACING = 70;
const MISSILE_LANE_LEFT = 170;
const MISSILE_LANE_WIDTH = 380;
const MISSILE_PATH = {
  player: { fromY: 960, toY: 100 },
  enemy: { fromY: 320, toY: 1090 },
};
const UNIT_COLORS = { player: '#ffe066', enemy: '#ff5a5a' };

OCC.dronePosition = function dronePosition(combat, droneId) {
  const drone = combat.drones.find((candidate) => candidate.id === droneId);
  if (!drone) return null;
  const squad = combat.drones.filter((candidate) => candidate.owner === drone.owner);
  const index = squad.findIndex((candidate) => candidate.id === droneId);
  const y = drone.owner === 'player' ? OCC.LAYOUT.playerDroneY : OCC.LAYOUT.enemyDroneY;
  return { x: 360 + (index - (squad.length - 1) / 2) * DRONE_SPACING, y };
};

OCC.missilePosition = function missilePosition(missile) {
  const path = MISSILE_PATH[missile.owner];
  const progress = Math.min(1, missile.age / missile.flightSeconds);
  // Ease-in so missiles accelerate toward the target.
  const eased = progress * progress;
  return { x: MISSILE_LANE_LEFT + missile.lane * MISSILE_LANE_WIDTH, y: path.fromY + (path.toY - path.fromY) * eased };
};

function drawDrone(ctx, position, owner, time) {
  const bob = Math.sin(time * 5 + position.x) * 4;
  const direction = owner === 'player' ? -1 : 1;
  ctx.fillStyle = UNIT_COLORS[owner];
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
  ctx.fillStyle = missile.owner === 'player' ? (missile.isSweetSpot ? '#ffffff' : '#ffb000') : UNIT_COLORS.enemy;
  ctx.beginPath();
  ctx.arc(position.x, position.y, 9, 0, Math.PI * 2);
  ctx.fill();
}

OCC.drawUnits = function drawUnits(ctx, view) {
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
    ctx.strokeStyle = '#05060d';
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
