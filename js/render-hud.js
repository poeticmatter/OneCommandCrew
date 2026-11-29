// Draws enemy panel, attack telegraph, player panel, effects and screen overlays.
window.OCC = window.OCC || {};

function weaponById(config, weaponId) {
  return config.weapons.find((weapon) => weapon.id === weaponId);
}

function drawEnemyPanel(ctx, view) {
  const { config, combat, layout, displayEnemyHp } = view;
  const { enemy } = combat;
  OCC.drawText(ctx, config.enemy.name, 360, 56, { size: 30, color: '#e8ecff' });
  OCC.drawBar(ctx, layout.enemyHpBar, displayEnemyHp / config.enemy.maxHp, { fill: '#d8344f' });
  const bar = layout.enemyHpBar;
  OCC.drawText(ctx, OCC.formatNumber(Math.max(0, displayEnemyHp)), 360, bar.y + bar.height / 2 + 1, { size: 30, color: '#ffffff' });

  const enemyDefense = config.enemyDefenses[enemy.defenseIndex];
  const resisted = weaponById(config, enemyDefense.resists);
  OCC.drawText(ctx, `${enemyDefense.name} · resists`, 340, layout.enemyDefenseY, { size: 24, color: '#aab2d4', align: 'right', weight: 700 });
  OCC.drawText(ctx, resisted.name, 352, layout.enemyDefenseY, { size: 28, color: resisted.color, align: 'left' });
  const swapFraction = enemy.defenseTimer / config.enemy.defenseSwapSeconds;
  OCC.drawBar(ctx, { x: 160, y: layout.enemyDefenseY + 20, width: 400, height: 6 }, swapFraction, { fill: resisted.color, border: '#1b1f33' });
}

function drawTelegraph(ctx, view) {
  const { config, combat, layout, time } = view;
  const box = layout.telegraphBox;
  const { attack } = combat.enemy;
  ctx.strokeStyle = '#3a4060';
  ctx.lineWidth = 3;
  ctx.strokeRect(box.x, box.y, box.width, box.height);

  if (!attack) {
    OCC.drawText(ctx, 'enemy recharging…', 360, box.y + box.height / 2, { size: 28, color: '#5d6688', weight: 600 });
    return;
  }
  const attackType = config.enemyAttacks.types[attack.typeIndex];
  const counter = config.defense.slots.find((slot) => slot.blocks === attackType.id);
  const isLow = attack.timer <= config.feel.lowCountdownSeconds;
  const pulse = isLow ? 1 + Math.sin(time * 18) * 0.06 : 1;

  OCC.drawText(ctx, 'INCOMING', box.x + 30, box.y + 34, { size: 22, color: '#aab2d4', align: 'left', weight: 700 });
  OCC.drawText(ctx, attackType.name, box.x + 30, box.y + 84, { size: 50, color: attackType.color, align: 'left' });
  OCC.drawText(ctx, `${OCC.formatNumber(attack.damage)} dmg · counter: ${counter.name}`, box.x + 30, box.y + 132, { size: 22, color: '#aab2d4', align: 'left', weight: 600 });

  ctx.save();
  ctx.translate(box.x + box.width - 90, box.y + 84);
  ctx.scale(pulse, pulse);
  OCC.drawText(ctx, attack.timer.toFixed(1), 0, 0, { size: 76, color: isLow ? '#ff3b3b' : '#ffffff' });
  ctx.restore();

  const fraction = attack.timer / config.enemyAttacks.countdownSeconds;
  OCC.drawBar(ctx, { x: box.x + 20, y: box.y + box.height - 30, width: box.width - 40, height: 14 }, fraction, {
    fill: isLow ? '#ff3b3b' : attackType.color, border: '#1b1f33',
  });
}

function drawPlayerPanel(ctx, view) {
  const { config, combat, layout, displayPlayerHp, time } = view;
  const { defense } = combat.player;
  const defenseBar = layout.playerDefenseBar;
  if (defense) {
    const slot = config.defense.slots[defense.defenseIndex];
    const attackColor = config.enemyAttacks.types.find((type) => type.id === slot.blocks).color;
    OCC.drawBar(ctx, defenseBar, defense.remaining / slot.durationSeconds, { fill: OCC.dimColor(attackColor, 0.3) });
    OCC.drawText(ctx, `${slot.name}  ${defense.remaining.toFixed(1)}s`, 360, defenseBar.y + defenseBar.height / 2 + 1, { size: 22, color: '#ffffff' });
  } else {
    OCC.drawBar(ctx, defenseBar, 0, {});
    OCC.drawText(ctx, 'NO SHIELD', 360, defenseBar.y + defenseBar.height / 2 + 1, { size: 22, color: '#5d6688' });
  }

  OCC.drawBar(ctx, layout.playerHpBar, displayPlayerHp / config.player.maxHp, { fill: '#2fd18a' });
  const hpBar = layout.playerHpBar;
  OCC.drawText(ctx, `HULL ${OCC.formatNumber(displayPlayerHp)}`, 360, hpBar.y + hpBar.height / 2 + 1, { size: 28, color: '#ffffff' });

  const hintAlpha = 0.45 + Math.sin(time * 3) * 0.15;
  OCC.drawText(ctx, 'TAP ANYWHERE', 360, layout.tapHintY, { size: 22, color: `rgba(170,178,212,${hintAlpha})`, weight: 700 });
}

function drawEffects(ctx, effects) {
  effects.shots.forEach((shot) => {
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
  effects.particles.forEach((particle) => {
    ctx.globalAlpha = 1 - particle.age / particle.life;
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
  });
  ctx.globalAlpha = 1;
  effects.pops.forEach((pop) => {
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

function drawFlashes(ctx, effects, size) {
  effects.flashes.forEach((flash) => {
    ctx.globalAlpha = flash.strength * (1 - flash.age / flash.life);
    ctx.fillStyle = flash.color;
    ctx.fillRect(0, 0, size.width, size.height);
  });
  ctx.globalAlpha = 1;
}

// Red edge glow that grows as the incoming countdown runs low.
function drawTensionVignette(ctx, view, size) {
  const { attack } = view.combat.enemy;
  const low = view.config.feel.lowCountdownSeconds;
  if (!attack || attack.timer > low) return;
  const intensity = (1 - attack.timer / low) * (0.55 + Math.sin(view.time * 14) * 0.2);
  const gradient = ctx.createRadialGradient(360, 640, 380, 360, 640, 820);
  gradient.addColorStop(0, 'rgba(255,0,40,0)');
  gradient.addColorStop(1, `rgba(255,0,40,${intensity})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size.width, size.height);
}

OCC.drawHud = function drawHud(ctx, view) {
  drawEnemyPanel(ctx, view);
  drawTelegraph(ctx, view);
  drawPlayerPanel(ctx, view);
};

OCC.drawOverlayEffects = function drawOverlayEffects(ctx, view, size) {
  drawEffects(ctx, view.effects);
  drawTensionVignette(ctx, view, size);
  drawFlashes(ctx, view.effects, size);
};

OCC.drawMessageScreen = function drawMessageScreen(ctx, size, { title, subtitle, lines, color, time, titleY = 480, tapY = 1000 }) {
  ctx.fillStyle = 'rgba(5,6,13,0.82)';
  ctx.fillRect(0, 0, size.width, size.height);
  OCC.drawText(ctx, title, 360, titleY, { size: 72, color });
  OCC.drawText(ctx, subtitle, 360, titleY + 80, { size: 30, color: '#e8ecff', weight: 700 });
  lines.forEach((line, i) => OCC.drawText(ctx, line, 360, titleY + 170 + i * 44, { size: 24, color: '#aab2d4', weight: 600 }));
  const alpha = 0.6 + Math.sin(time * 4) * 0.3;
  OCC.drawText(ctx, 'TAP TO START', 360, tapY, { size: 36, color: `rgba(255,255,255,${alpha})` });
};
