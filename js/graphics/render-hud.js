// Draws the enemy panel (hull + systems), the player panel (hull, ammo, shield) and message screens.
window.OCC = window.OCC || {};


function systemStatusText(system, systemId, isLow) {
  if (!OCC.isSystemOnline(system)) return { text: `OFFLINE ${system.offlineTimer.toFixed(0)}s`, color: OCC.THEME.palette.muted };
  if (OCC.isSystemDisrupted(system)) return { text: `JAMMED ${system.disruptedTimer.toFixed(1)}`, color: OCC.THEME.palette.jammed };
  if (systemId === 'laser') return { text: `FIRES ${system.chargeTimer.toFixed(1)}`, color: isLow ? OCC.THEME.palette.danger : OCC.THEME.palette.text };
  return { text: `${system.chargeTimer.toFixed(1)}s`, color: OCC.THEME.palette.textDim };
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
    ctx.strokeStyle = OCC.THEME.palette.exposed;
    ctx.lineWidth = 3;
    ctx.strokeRect(30, y - 4, 660, layout.systemRowHeight - 6);
    OCC.drawText(ctx, 'EXPOSED', 688, y - 6, { size: 14, color: OCC.THEME.palette.exposed, align: 'right', weight: 800, baseline: 'bottom' });
  }
  const color = OCC.isSystemOnline(system) ? OCC.THEME.enemySystems[systemId] : OCC.THEME.palette.border;
  OCC.drawText(ctx, systemConfig.name, 44, y + 12, { size: 20, color, align: 'left' });
  OCC.drawBar(ctx, { x: 44, y: y + 26, width: 260, height: 10 }, system.hp / systemConfig.maxHp, { fill: color, border: OCC.THEME.palette.barBack });

  const chargeFraction = OCC.isSystemOnline(system) ? 1 - system.chargeTimer / systemConfig.chargeSeconds : 0;
  OCC.drawBar(ctx, { x: 330, y: y + 8, width: 200, height: 24 }, chargeFraction, { fill: OCC.dimColor(color, 0.35), border: OCC.THEME.palette.borderDim });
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
  OCC.drawText(ctx, config.enemy.name, 360, layout.enemyNameY, { size: 26, color: OCC.THEME.palette.text });
  OCC.drawBar(ctx, layout.enemyHullBar, displayEnemyHull / config.enemy.maxHull, { fill: OCC.THEME.palette.enemyHull });
  const bar = layout.enemyHullBar;
  OCC.drawText(ctx, OCC.formatNumber(Math.max(0, displayEnemyHull)), 360, bar.y + bar.height / 2 + 1, { size: 28, color: OCC.THEME.palette.white });
  OCC.ENEMY_SYSTEMS.forEach((systemId, rowIndex) => drawSystemRow(ctx, systemId, rowIndex, view));
  const enemyDrones = combat.drones.filter((drone) => drone.owner === 'enemy').length;
  if (enemyDrones > 0) OCC.drawText(ctx, `enemy drones ${enemyDrones}`, 44, OCC.WORLD.enemyDroneY, { size: 16, color: OCC.THEME.units.enemy, align: 'left', weight: 700 });
}

// The shield pool: a bar that empties as it absorbs hits, labelled with its current strength.
function drawShieldRow(ctx, view) {
  const { combat, layout } = view;
  const { shield } = combat.player;
  const bar = { x: 40, y: layout.shieldRowY - 14, width: 640, height: 30 };
  if (!shield) {
    OCC.drawBar(ctx, bar, 0, { fill: OCC.THEME.shield.laser, border: OCC.THEME.palette.borderDim });
    OCC.drawText(ctx, 'NO SHIELD', 360, bar.y + bar.height / 2 + 1, { size: 17, color: OCC.THEME.palette.muted });
    return;
  }
  const shieldConfig = view.config.energy.shield;
  OCC.drawBar(ctx, bar, shield.pool / shieldConfig.poolCapacity, { fill: OCC.dimColor(OCC.THEME.shield.laser, 0.35), border: OCC.THEME.shield.laser });
  const laser = Math.round(OCC.shieldReduction(shield, 'laser', view.config.energy) * 100);
  const missile = Math.round(OCC.shieldReduction(shield, 'missile', view.config.energy) * 100);
  const text = `SHIELD ${laser}% laser · ${missile}% missile · ${OCC.formatNumber(shield.pool)}`;
  OCC.drawText(ctx, text, 360, bar.y + bar.height / 2 + 1, { size: 17, color: OCC.THEME.palette.white });
}

function drawPlayerPanel(ctx, view) {
  const { config, combat, layout, displayPlayerHull, time } = view;
  const playerDrones = combat.drones.filter((drone) => drone.owner === 'player').length;
  const status = `MATERIALS ${Math.floor(combat.player.materials)}    AMMO ${combat.player.ammo}    DRONES ${playerDrones}/${config.deploy.interceptors.maxActive}`;
  OCC.drawText(ctx, status, 360, layout.playerStatusY, { size: 22, color: OCC.THEME.palette.text, weight: 700 });
  OCC.drawBar(ctx, layout.playerHullBar, displayPlayerHull / config.player.maxHull, { fill: OCC.THEME.palette.playerHull });
  const hullBar = layout.playerHullBar;
  OCC.drawText(ctx, `HULL ${OCC.formatNumber(displayPlayerHull)}`, 360, hullBar.y + hullBar.height / 2 + 1, { size: 28, color: OCC.THEME.palette.white });
  drawShieldRow(ctx, view);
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
  OCC.drawText(ctx, subtitle, 360, titleY + 76, { size: 30, color: OCC.THEME.palette.text, weight: 700 });
  lines.forEach((line, i) => OCC.drawText(ctx, line, 360, titleY + 160 + i * 40, { size: 23, color: OCC.THEME.palette.textDim, weight: 600 }));
  const alpha = 0.6 + Math.sin(time * 4) * 0.3;
  OCC.drawText(ctx, 'TAP TO START', 360, tapY, { size: 36, color: `rgba(255,255,255,${alpha})` });
};
