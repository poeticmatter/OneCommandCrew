// Tactical Vector HUD dock (enemy hull bar, player resource pods, hull/shield bars),
// hardpoint telemetry collars, and title/end message screens.
(() => {
  window.OCC = window.OCC || {};

  function drawResourcePod(ctx, x, y, width, height, { icon, label, value, color }) {
    const palette = OCC.THEME.palette;
    OCC.drawChamferedRect(ctx, x, y, width, height, 6);
    ctx.fillStyle = OCC.hexToRgba(palette.panel, 0.9);
    ctx.fill();
    ctx.strokeStyle = OCC.hexToRgba(color, 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();

    OCC.drawIcon(ctx, icon, x + 22, y + height / 2, 20, color, { glow: true });
    OCC.drawText(ctx, label, x + 42, y + height / 2, {
      size: 12, color: palette.textDim, align: 'left', weight: 700,
    });
    OCC.drawText(ctx, String(value), x + width - 12, y + height / 2, {
      size: 18, color: palette.white, align: 'right', weight: 900,
    });
  }

  OCC.drawShieldBar = function drawShieldBar(ctx, view, bar) {
    const { combat } = view;
    const { shield } = combat.player;
    const palette = OCC.THEME.palette;
    const pulse = view.effects.shieldPulse;

    if (!shield) {
      OCC.drawSegmentedBar(ctx, bar, 0, {
        fill: OCC.THEME.shield.laser,
        back: palette.barBack,
        border: palette.borderDim,
        segments: 14,
      });
      OCC.drawIcon(ctx, 'shield', bar.x + 22, bar.y + bar.height / 2, 18, palette.muted);
      OCC.drawText(ctx, 'SHIELD OFFLINE', 360, bar.y + bar.height / 2 + 1, {
        size: 15, color: palette.muted, weight: 800,
      });
      return;
    }

    const status = OCC.shieldStatus(shield, view.config.energy);
    const isFullBlock = status.fullBlockSeconds > 0;
    OCC.drawSegmentedBar(ctx, bar, Math.min(1, status.pool / OCC.THEME.shield.displayFullPool), {
      fill: OCC.THEME.shield.laser,
      back: palette.barBack,
      border: pulse > 0 || isFullBlock ? palette.white : OCC.THEME.shield.laser,
      segments: 16,
      glow: pulse > 0.2 || isFullBlock,
    });
    if (isFullBlock) {
      // Full-block timer: a thin bright strip under the bar (5 s reads as full; longer stacked windows stay full).
      const windowFraction = Math.min(1, status.fullBlockSeconds / view.config.energy.shield.fullBlockMaxSeconds);
      ctx.fillStyle = palette.white;
      ctx.fillRect(bar.x, bar.y + bar.height + 2, bar.width * windowFraction, 4);
    }

    const percent = (fraction) => `${Math.round(fraction * 100)}%`;
    const label = isFullBlock
      ? `FULL BLOCK ${status.fullBlockSeconds.toFixed(1)}s · ${OCC.formatNumber(status.pool)}`
      : `${percent(status.laserBlock)} LASER · ${percent(status.missileBlock)} MSL · ${OCC.formatNumber(status.pool)}`;
    OCC.drawIcon(ctx, 'shield', bar.x + 22, bar.y + bar.height / 2, 18, palette.white, { glow: true });
    OCC.drawText(ctx, label, 368, bar.y + bar.height / 2 + 1, {
      size: 15, color: palette.white, weight: 900,
    });
  };

  // What each enemy system does when its countdown runs out.
  const FIRE_VERBS = { laser: 'FIRE', missile: 'LAUNCH', interceptor: 'DEPLOY' };

  OCC.drawHardpointCollar = function drawHardpointCollar(ctx, systemId, point, view) {
    const { config, combat, time, effects } = view;
    const system = combat.enemy.systems[systemId];
    const systemConfig = config.enemy.systems[systemId];
    const isOnline = OCC.isSystemOnline(system);
    const isJammed = OCC.isSystemDisrupted(system);
    const isExposed = combat.enemy.exposedId === systemId;
    const graceSeconds = combat.enemy.graceSeconds;
    const isPoweringUp = graceSeconds > 0;
    const lowSeconds = config.feel.lowCountdownSeconds;
    // 0 until the last lowSeconds before firing, then rising to 1 at the moment it fires.
    const urgency = isOnline && !isPoweringUp && !isJammed && system.chargeTimer <= lowSeconds ? 1 - system.chargeTimer / lowSeconds : 0;
    const isLow = urgency > 0;
    // The laser is the big hitter: its countdown goes red; the others escalate in their own colour.
    const urgentColor = systemId === 'laser' ? OCC.THEME.palette.danger : OCC.THEME.enemySystems[systemId];
    const palette = OCC.THEME.palette;
    const baseColor = isOnline ? OCC.THEME.enemySystems[systemId] : palette.muted;
    const hitFlash = effects.systemHitFlash[systemId] || 0;
    const radius = 26;

    ctx.save();
    ctx.translate(point.x, point.y);

    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(7, 10, 18, 0.84)';
    ctx.fill();
    ctx.strokeStyle = hitFlash > 0.1 ? palette.white : OCC.hexToRgba(baseColor, 0.55);
    ctx.lineWidth = 2.5;
    ctx.stroke();

    if (isOnline) {
      // Charge ring; during the grace period it shows the systems powering up instead.
      const chargeFrac = isPoweringUp
        ? 1 - Math.min(1, graceSeconds / config.enemy.graceSeconds)
        : 1 - system.chargeTimer / systemConfig.chargeSeconds;
      ctx.beginPath();
      ctx.arc(0, 0, radius - 3, -Math.PI / 2, -Math.PI / 2 + chargeFrac * Math.PI * 2);
      const flashOn = Math.sin(time * (10 + urgency * 16)) > 0;
      ctx.strokeStyle = isPoweringUp ? OCC.hexToRgba(baseColor, 0.45) : (isLow && flashOn ? urgentColor : baseColor);
      ctx.lineWidth = 4 + urgency * 4;
      ctx.lineCap = 'round';
      ctx.stroke();
      if (isLow) {
        // Escalating warning halo in the last seconds.
        ctx.beginPath();
        ctx.arc(0, 0, radius + 6 + urgency * 10 + Math.sin(time * 20) * 2, 0, Math.PI * 2);
        ctx.strokeStyle = OCC.hexToRgba(urgentColor, 0.25 + urgency * 0.55);
        ctx.lineWidth = 2 + urgency * 3;
        ctx.stroke();
      }
    }

    const iconId = !isOnline ? 'offline' : OCC.SYSTEM_ICONS[systemId];
    OCC.drawIcon(ctx, iconId, 0, 0, 22, isJammed ? palette.jammed : baseColor, { glow: isOnline });

    if (isExposed) {
      const pulse = 32 + Math.sin(time * 8) * 2.5;
      ctx.strokeStyle = palette.exposed;
      ctx.lineWidth = 3;
      const bracket = 10;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.moveTo(sx * pulse, sy * (pulse - bracket));
        ctx.lineTo(sx * pulse, sy * pulse);
        ctx.lineTo(sx * (pulse - bracket), sy * pulse);
        ctx.stroke();
      });
      OCC.drawText(ctx, 'EXPOSED', 0, -pulse - 9, { size: 12, color: palette.exposed, weight: 900 });
    }

    const barW = 76;
    const barY = radius + 6;
    ctx.fillStyle = palette.barBack;
    ctx.fillRect(-barW / 2, barY, barW, 7);
    ctx.fillStyle = baseColor;
    ctx.fillRect(-barW / 2, barY, barW * Math.max(0, system.hp / systemConfig.maxHp), 7);
    ctx.strokeStyle = palette.borderDim;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-barW / 2, barY, barW, 7);

    let statusText = `${FIRE_VERBS[systemId]} ${system.chargeTimer.toFixed(1)}`;
    let statusColor = isLow ? urgentColor : palette.text;
    if (!isOnline) {
      statusText = `OFF ${system.offlineTimer.toFixed(0)}s`;
      statusColor = palette.muted;
    } else if (isPoweringUp) {
      statusText = `ONLINE ${Math.ceil(graceSeconds)}s`;
      statusColor = palette.textDim;
    } else if (isJammed) {
      statusText = `JAM ${system.disruptedTimer.toFixed(1)}`;
      statusColor = palette.jammed;
    }
    // Countdown text grows over the last seconds before firing.
    const statusSize = 17 + urgency * 13;
    const statusScale = isLow ? 1 + Math.sin(time * 18) * 0.06 * urgency : 1;
    ctx.save();
    ctx.translate(0, barY + 20 + urgency * 5);
    ctx.scale(statusScale, statusScale);
    ctx.lineWidth = 5;
    ctx.strokeStyle = palette.outline;
    OCC.setFont(ctx, statusSize, 900);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText(statusText, 0, 0);
    OCC.drawText(ctx, statusText, 0, 0, { size: statusSize, color: statusColor, weight: 900 });
    ctx.restore();

    ctx.restore();
  };

  OCC.drawHud = function drawHud(ctx, view) {
    const { config, combat, layout, displayEnemyHull, displayPlayerHull, time } = view;
    const palette = OCC.THEME.palette;

    const enemyBar = layout.enemyHullBar;
    OCC.drawSegmentedBar(ctx, enemyBar, displayEnemyHull / config.enemy.maxHull, {
      fill: palette.enemyHull,
      back: OCC.hexToRgba(palette.barBack, 0.92),
      border: view.effects.enemyHitFlash > 0.2 ? palette.white : palette.border,
      segments: 18,
      glow: view.effects.enemyHitFlash > 0.1,
    });
    OCC.drawIcon(ctx, 'hull', enemyBar.x + 18, enemyBar.y + enemyBar.height / 2, 16, palette.enemyHull);
    OCC.drawText(ctx, `${config.enemy.name}  ${OCC.formatNumber(Math.max(0, displayEnemyHull))}`, 366, enemyBar.y + enemyBar.height / 2 + 1, {
      size: 16, color: palette.white, weight: 900,
    });

    const podY = layout.playerStatusY - 12;
    const playerDrones = combat.drones.filter((drone) => drone.owner === 'player').length;
    drawResourcePod(ctx, 40, podY, 204, 30, {
      icon: 'materials', label: 'MATS', value: Math.floor(combat.player.materials), color: OCC.THEME.pickup,
    });
    drawResourcePod(ctx, 258, podY, 204, 30, {
      icon: 'ammo', label: 'AMMO', value: `${combat.player.ammo}/${config.player.maxAmmo}`, color: OCC.THEME.units.playerMissile,
    });
    drawResourcePod(ctx, 476, podY, 204, 30, {
      icon: 'drone', label: 'DRONES', value: `${playerDrones}/${config.deploy.interceptors.maxActive}`, color: OCC.THEME.units.player,
    });

    const hullBar = layout.playerHullBar;
    OCC.drawSegmentedBar(ctx, hullBar, displayPlayerHull / config.player.maxHull, {
      fill: palette.playerHull,
      back: OCC.hexToRgba(palette.barBack, 0.92),
      border: view.effects.playerHitFlash > 0.2 ? palette.danger : palette.border,
      segments: 20,
    });
    OCC.drawIcon(ctx, 'hull', hullBar.x + 20, hullBar.y + hullBar.height / 2, 18, palette.white);
    OCC.drawText(ctx, `HULL ${OCC.formatNumber(Math.max(0, displayPlayerHull))}`, 360, hullBar.y + hullBar.height / 2 + 1, {
      size: 20, color: palette.white, weight: 900,
    });

    OCC.drawShieldBar(ctx, view, { x: 40, y: layout.shieldRowY - 14, width: 640, height: 28 });

    const hintAlpha = 0.42 + Math.sin(time * 3) * 0.16;
    OCC.drawText(ctx, 'TAP OR HOLD SPACE / CLICK', 360, layout.tapHintY, {
      size: 13, color: OCC.hexToRgba(palette.textDim, hintAlpha), weight: 700,
    });
  };

  OCC.drawMessageScreen = function drawMessageScreen(ctx, size, {
    title, subtitle, lines, color, time, titleY = 440, tapY = 1010, legend = null,
  }) {
    const palette = OCC.THEME.palette;
    ctx.fillStyle = 'rgba(4, 6, 13, 0.86)';
    ctx.fillRect(0, 0, size.width, size.height);

    OCC.drawText(ctx, title, 360, titleY, { size: 58, color, weight: 900 });
    OCC.drawText(ctx, subtitle, 360, titleY + 64, { size: 26, color: palette.text, weight: 700 });

    if (legend) {
      legend.forEach((item, idx) => {
        const y = titleY + 132 + idx * 54;
        OCC.drawChamferedRect(ctx, 84, y - 20, 552, 42, 8);
        ctx.fillStyle = OCC.hexToRgba(palette.panel, 0.9);
        ctx.fill();
        ctx.strokeStyle = OCC.hexToRgba(item.color, 0.45);
        ctx.lineWidth = 1.5;
        ctx.stroke();
        OCC.drawIcon(ctx, item.icon, 118, y + 1, 24, item.color, { glow: true });
        OCC.drawText(ctx, item.text, 148, y + 2, {
          size: 19, color: palette.textDim, align: 'left', weight: 700,
        });
      });
    } else {
      lines.forEach((line, i) => {
        OCC.drawText(ctx, line, 360, titleY + 150 + i * 38, {
          size: 22, color: palette.textDim, weight: 600,
        });
      });
    }

    const alpha = 0.6 + Math.sin(time * 4) * 0.32;
    OCC.drawText(ctx, 'TAP OR PRESS SPACE TO START', 360, tapY, {
      size: 30, color: `rgba(255,255,255,${alpha.toFixed(2)})`, weight: 900,
    });
  };
})();
