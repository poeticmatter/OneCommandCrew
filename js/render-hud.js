// Draws the enemy panel (hull + systems), the player panel (hull, ammo, power) and message screens.
window.OCC = window.OCC || {};

const SYSTEM_COLORS = { laser: '#ff4d6d', missile: '#ffb000', interceptor: '#ff8a3d' };
const POWER_COLORS = { shields: '#7cf2c8', weapons: '#ff6b8a', mechanics: '#3fd0ff' };
const EXPOSED_COLOR = '#ffd23f';

function systemStatusText(system, systemId, isLow) {
  if (!OCC.isSystemOnline(system)) return { text: `OFFLINE ${system.offlineTimer.toFixed(0)}s`, color: '#5d6688' };
  if (OCC.isSystemDisrupted(system)) return { text: `JAMMED ${system.disruptedTimer.toFixed(1)}`, color: '#c9a2ff' };
  if (systemId === 'laser') return { text: `FIRES ${system.chargeTimer.toFixed(1)}`, color: isLow ? '#ff3b3b' : '#e8ecff' };
  return { text: `${system.chargeTimer.toFixed(1)}s`, color: '#aab2d4' };
}

function drawSystemRow(ctx, systemId, rowIndex, view) {
  const { config, combat, layout, time } = view;
  const { enemy } = combat;
  const system = enemy.systems[systemId];
  const systemConfig = config.enemy.systems[systemId];
  const y = layout.systemRowsY + rowIndex * layout.systemRowHeight;
  const isExposed = enemy.exposedId === systemId;
  const isLow = systemId === 'laser' && OCC.isSystemOnline(system) && system.chargeTimer <= config.feel.lowCountdownSeconds;

  if (isExposed) {
    ctx.strokeStyle = EXPOSED_COLOR;
    ctx.lineWidth = 3;
    ctx.strokeRect(30, y - 4, 660, layout.systemRowHeight - 6);
    OCC.drawText(ctx, 'EXPOSED', 688, y - 6, { size: 14, color: EXPOSED_COLOR, align: 'right', weight: 800, baseline: 'bottom' });
  }
  const color = OCC.isSystemOnline(system) ? SYSTEM_COLORS[systemId] : '#3a4060';
  OCC.drawText(ctx, systemConfig.name, 44, y + 12, { size: 20, color, align: 'left' });
  OCC.drawBar(ctx, { x: 44, y: y + 26, width: 260, height: 10 }, system.hp / systemConfig.maxHp, { fill: color, border: '#1b1f33' });

  const chargeFraction = OCC.isSystemOnline(system) ? 1 - system.chargeTimer / systemConfig.chargeSeconds : 0;
  OCC.drawBar(ctx, { x: 330, y: y + 8, width: 200, height: 24 }, chargeFraction, { fill: OCC.dimColor(color, 0.35), border: '#2a2f45' });
  const status = systemStatusText(system, systemId, isLow);
  const pulse = isLow ? 1 + Math.sin(time * 18) * 0.08 : 1;
  ctx.save();
  ctx.translate(610, y + 20);
  ctx.scale(pulse, pulse);
  OCC.drawText(ctx, status.text, 0, 0, { size: isLow ? 28 : 20, color: status.color });
  ctx.restore();
}

function drawEnemyPanel(ctx, view) {
  const { config, combat, layout, displayEnemyHull } = view;
  OCC.drawText(ctx, config.enemy.name, 360, layout.enemyNameY, { size: 26, color: '#e8ecff' });
  OCC.drawBar(ctx, layout.enemyHullBar, displayEnemyHull / config.enemy.maxHull, { fill: '#d8344f' });
  const bar = layout.enemyHullBar;
  OCC.drawText(ctx, OCC.formatNumber(Math.max(0, displayEnemyHull)), 360, bar.y + bar.height / 2 + 1, { size: 28, color: '#ffffff' });
  OCC.ENEMY_SYSTEMS.forEach((systemId, rowIndex) => drawSystemRow(ctx, systemId, rowIndex, view));
  const enemyDrones = combat.drones.filter((drone) => drone.owner === 'enemy').length;
  if (enemyDrones > 0) OCC.drawText(ctx, `enemy drones ${enemyDrones}`, 44, layout.enemyDroneY, { size: 16, color: '#ff5a5a', align: 'left', weight: 700 });
}

function drawPowerRow(ctx, view) {
  const { combat, config, layout } = view;
  const { power } = combat.player;
  const chipWidth = 205;
  OCC.POWER_SYSTEMS.forEach((systemId, index) => {
    const x = 40 + index * (chipWidth + 12);
    const isBoosted = power.boosted === systemId;
    const level = power.levels[systemId];
    ctx.fillStyle = isBoosted ? OCC.dimColor(POWER_COLORS[systemId], 0.55) : '#11142a';
    ctx.fillRect(x, layout.powerRowY - 22, chipWidth, 44);
    ctx.strokeStyle = isBoosted ? POWER_COLORS[systemId] : '#2a2f45';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, layout.powerRowY - 22, chipWidth, 44);
    let detail = `Lv ${level}`;
    if (systemId === 'shields') detail = `${Math.round(OCC.shieldReduction(power, 'laser', config.power) * 100)}% laser`;
    if (systemId === 'weapons') detail = `×${OCC.weaponMultiplier(power, config.power).toFixed(1)} dmg`;
    if (systemId === 'mechanics') detail = `×${OCC.utilityMultiplier(power, config.power).toFixed(1)} utility`;
    const fadeMark = !isBoosted && level > 0 ? '↓' : '';
    OCC.drawText(ctx, `${systemId.toUpperCase()} ${level}${fadeMark}`, x + chipWidth / 2, layout.powerRowY - 8, { size: 16, color: '#e8ecff' });
    OCC.drawText(ctx, detail, x + chipWidth / 2, layout.powerRowY + 11, { size: 15, color: '#aab2d4', weight: 600 });
  });
}

function drawPlayerPanel(ctx, view) {
  const { config, combat, layout, displayPlayerHull, time } = view;
  const playerDrones = combat.drones.filter((drone) => drone.owner === 'player').length;
  const status = `MATERIALS ${Math.floor(combat.player.materials)}    MISSILES ×${combat.player.ammo}    DRONES ${playerDrones}/${config.weapons.interceptors.maxActive}`;
  OCC.drawText(ctx, status, 360, layout.playerStatusY, { size: 22, color: '#e8ecff', weight: 700 });
  OCC.drawBar(ctx, layout.playerHullBar, displayPlayerHull / config.player.maxHull, { fill: '#2fd18a' });
  const hullBar = layout.playerHullBar;
  OCC.drawText(ctx, `HULL ${OCC.formatNumber(displayPlayerHull)}`, 360, hullBar.y + hullBar.height / 2 + 1, { size: 28, color: '#ffffff' });
  drawPowerRow(ctx, view);
  const hintAlpha = 0.45 + Math.sin(time * 3) * 0.15;
  OCC.drawText(ctx, 'TAP ANYWHERE', 360, layout.tapHintY, { size: 20, color: `rgba(170,178,212,${hintAlpha})`, weight: 700 });
}

OCC.drawHud = function drawHud(ctx, view) {
  drawEnemyPanel(ctx, view);
  drawPlayerPanel(ctx, view);
};

OCC.drawMessageScreen = function drawMessageScreen(ctx, size, { title, subtitle, lines, color, time, titleY = 480, tapY = 1000 }) {
  ctx.fillStyle = 'rgba(5,6,13,0.85)';
  ctx.fillRect(0, 0, size.width, size.height);
  OCC.drawText(ctx, title, 360, titleY, { size: 64, color });
  OCC.drawText(ctx, subtitle, 360, titleY + 76, { size: 30, color: '#e8ecff', weight: 700 });
  lines.forEach((line, i) => OCC.drawText(ctx, line, 360, titleY + 160 + i * 40, { size: 23, color: '#aab2d4', weight: 600 }));
  const alpha = 0.6 + Math.sin(time * 4) * 0.3;
  OCC.drawText(ctx, 'TAP TO START', 360, tapY, { size: 36, color: `rgba(255,255,255,${alpha})` });
};
