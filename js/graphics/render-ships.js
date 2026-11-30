// Tactical Vector space backdrop, Enemy Dreadnought (top), and Player Command Cruiser (bottom)
// with the Command Wheel built inside the player ship's cutaway central bridge core.
(() => {
  window.OCC = window.OCC || {};

  const STARS = Array.from({ length: 85 }, (_, i) => ({
    x: (i * 197 + 53) % 720,
    y: (i * 331 + 19) % 1280,
    radius: 0.8 + (i % 3) * 0.7,
    speed: 6 + (i % 4) * 5,
    phase: i * 0.9,
  }));

  OCC.drawSpaceBackground = function drawSpaceBackground(ctx, view, size) {
    const bgGrad = OCC.linearGradient(
      ctx,
      0, 0,
      0, size.height,
      [[0, '#040712'], [0.5, '#070d20'], [1, '#040610']],
      '#050814',
    );
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size.width, size.height);

    // Atmospheric nebula blooms behind both ships
    const topAura = OCC.radialGradient(
      ctx, 360, 150, 20, 360, 150, 360,
      [[0, 'rgba(255, 61, 104, 0.16)'], [1, 'rgba(0,0,0,0)']],
      'rgba(255, 61, 104, 0.05)',
    );
    ctx.fillStyle = topAura;
    ctx.fillRect(0, 0, size.width, 460);

    const botAura = OCC.radialGradient(
      ctx, 360, 810, 40, 360, 810, 420,
      [[0, 'rgba(60, 240, 255, 0.14)'], [1, 'rgba(0,0,0,0)']],
      'rgba(60, 240, 255, 0.04)',
    );
    ctx.fillStyle = botAura;
    ctx.fillRect(0, 460, size.width, 820);

    // Parallax starfield drifting slowly downward
    STARS.forEach((star) => {
      const starY = (star.y + view.time * star.speed) % size.height;
      const twinkle = 0.45 + 0.55 * Math.sin(view.time * 2.5 + star.phase);
      ctx.fillStyle = `rgba(215, 235, 255, ${(twinkle * 0.75).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(star.x, starY, star.radius, 0, Math.PI * 2);
      ctx.fill();
    });
  };

  function drawEnemyDreadnought(ctx, view) {
    const { combat, config, time, effects } = view;
    const recoilY = -effects.enemyRecoil * 12;
    const hullFrac = combat.enemy.hull / config.enemy.maxHull;
    const laser = combat.enemy.systems.laser;
    const laserCharge = OCC.isSystemOnline(laser)
      ? 1 - laser.chargeTimer / config.enemy.systems.laser.chargeSeconds
      : 0;

    ctx.save();
    ctx.translate(360, 146 + recoilY);

    // Swept dreadnought main silhouette pointing straight down
    ctx.beginPath();
    ctx.moveTo(0, -86);
    ctx.lineTo(74, -68);
    ctx.lineTo(138, -28);
    ctx.lineTo(318, 4);
    ctx.lineTo(298, 46);
    ctx.lineTo(156, 36);
    ctx.lineTo(84, 72);
    ctx.lineTo(28, 96);
    ctx.lineTo(0, 82);
    ctx.lineTo(-28, 96);
    ctx.lineTo(-84, 72);
    ctx.lineTo(-156, 36);
    ctx.lineTo(-298, 46);
    ctx.lineTo(-318, 4);
    ctx.lineTo(-138, -28);
    ctx.lineTo(-74, -68);
    ctx.closePath();

    const hullGrad = OCC.linearGradient(
      ctx, 0, -90, 0, 96,
      [[0, '#2a1828'], [0.55, '#411b2d'], [1, '#1e101c']],
      '#321726',
    );
    ctx.fillStyle = hullGrad;
    ctx.fill();
    ctx.strokeStyle = effects.enemyHitFlash > 0.15 ? '#ffffff' : '#ff4d6d';
    ctx.lineWidth = effects.enemyHitFlash > 0.15 ? 4 : 2.5;
    ctx.stroke();

    // Inner armored ribs & crimson trim
    ctx.fillStyle = '#140b14';
    ctx.beginPath();
    ctx.moveTo(0, -64);
    ctx.lineTo(54, -40);
    ctx.lineTo(62, 48);
    ctx.lineTo(0, 70);
    ctx.lineTo(-62, 48);
    ctx.lineTo(-54, -40);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 77, 109, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Glowing dorsal reactor spine
    ctx.strokeStyle = OCC.hexToRgba('#ff3d68', 0.45 + Math.sin(time * 6) * 0.2);
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.lineTo(0, 62);
    ctx.stroke();

    // Prow spinal laser charging orb
    if (OCC.isSystemOnline(laser)) {
      const orbRadius = 6 + laserCharge * 12;
      ctx.save();
      ctx.shadowColor = OCC.THEME.enemySystems.laser;
      ctx.shadowBlur = 18 + laserCharge * 18;
      ctx.fillStyle = laserCharge > 0.65 ? '#ffffff' : OCC.THEME.enemySystems.laser;
      ctx.beginPath();
      ctx.arc(0, 70, orbRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Progressive hull damage cracks below 65% and 30%
    if (hullFrac < 0.65) {
      ctx.strokeStyle = 'rgba(255, 160, 60, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-120, 12);
      ctx.lineTo(-82, 24);
      ctx.lineTo(-66, 8);
      ctx.stroke();
    }
    if (hullFrac < 0.3) {
      ctx.beginPath();
      ctx.moveTo(95, -8);
      ctx.lineTo(132, 16);
      ctx.lineTo(116, 32);
      ctx.stroke();
    }

    if (effects.enemyHitFlash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${(effects.enemyHitFlash * 0.45).toFixed(2)})`;
      ctx.fill();
    }
    ctx.restore();

    OCC.ENEMY_SYSTEMS.forEach((sysId) => {
      OCC.drawHardpointCollar(ctx, sysId, OCC.systemPoint(sysId), view);
    });
  }

  function drawPlayerShieldDome(ctx, view) {
    const { shield } = view.combat.player;
    if (!shield) return;
    const isFullBlock = shield.fullBlockSeconds > 0;
    const strength = isFullBlock ? 1 : Math.max(0.15, Math.min(1, shield.pool / OCC.THEME.shield.displayFullPool));
    const pulse = view.effects.shieldPulse;
    const color = OCC.THEME.shield.laser;

    ctx.save();
    const alpha = Math.min(0.95, 0.25 + strength * 0.45 + pulse * 0.4);
    ctx.shadowColor = color;
    ctx.shadowBlur = 16 + pulse * 18;
    ctx.strokeStyle = OCC.hexToRgba(color, alpha);
    ctx.lineWidth = 4 + pulse * 5;
    ctx.beginPath();
    ctx.arc(360, 668, 206, -Math.PI * 0.82, -Math.PI * 0.18);
    ctx.stroke();

    ctx.strokeStyle = OCC.hexToRgba('#ffffff', alpha * 0.45);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(360, 668, 198, -Math.PI * 0.78, -Math.PI * 0.22);
    ctx.stroke();
    ctx.restore();
  }

  function drawPlayerCruiser(ctx, view) {
    const { combat, config, time, effects, layout } = view;
    const recoilY = effects.playerRecoil * 12;
    const hullFrac = combat.player.hull / config.player.maxHull;
    const wheelColor = OCC.wheelStyle(view.nav.wheelId).color;

    ctx.save();
    ctx.translate(0, recoilY);

    // Roaring twin aft ion thrusters
    [-76, 76].forEach((tx) => {
      const flicker = 26 + Math.sin(time * 42 + tx) * 9;
      const flameGrad = OCC.linearGradient(
        ctx, 360 + tx, 1084, 360 + tx, 1084 + flicker,
        [[0, '#ffffff'], [0.35, '#3cf0ff'], [1, 'rgba(60, 240, 255, 0)']],
        '#3cf0ff',
      );
      ctx.fillStyle = flameGrad;
      ctx.beginPath();
      ctx.moveTo(360 + tx - 16, 1084);
      ctx.lineTo(360 + tx, 1084 + flicker);
      ctx.lineTo(360 + tx + 16, 1084);
      ctx.closePath();
      ctx.fill();
    });

    // Main player command cruiser silhouette pointing upward, wrapping around the central Command Wheel
    ctx.beginPath();
    ctx.moveTo(360, 502);
    ctx.lineTo(418, 526);
    ctx.lineTo(454, 594);
    ctx.lineTo(548, 672);
    ctx.lineTo(682, 838);
    ctx.lineTo(664, 964);
    ctx.lineTo(506, 988);
    ctx.lineTo(458, 1084);
    ctx.lineTo(396, 1072);
    ctx.lineTo(360, 1094);
    ctx.lineTo(324, 1072);
    ctx.lineTo(262, 1084);
    ctx.lineTo(214, 988);
    ctx.lineTo(56, 964);
    ctx.lineTo(38, 838);
    ctx.lineTo(172, 672);
    ctx.lineTo(266, 594);
    ctx.lineTo(302, 526);
    ctx.closePath();

    const hullGrad = OCC.linearGradient(
      ctx, 360, 502, 360, 1094,
      [[0, '#182b4c'], [0.5, '#111d38'], [1, '#0c1428']],
      '#13203d',
    );
    ctx.fillStyle = hullGrad;
    ctx.fill();
    ctx.strokeStyle = effects.playerHitFlash > 0.2 ? '#ff3860' : '#3cf0ff';
    ctx.lineWidth = effects.playerHitFlash > 0.2 ? 4 : 2.5;
    ctx.stroke();

    // Forward prow cannon barrels (Laser left, Railgun right)
    [
      { x: 300, color: OCC.THEME.weaponShots.laser.color },
      { x: 420, color: OCC.THEME.weaponShots.railgun.color },
    ].forEach((mount) => {
      ctx.fillStyle = '#203254';
      ctx.fillRect(mount.x - 6, 514, 12, 34);
      ctx.fillStyle = mount.color;
      ctx.fillRect(mount.x - 3, 510, 6, 12);
    });

    // Glowing energy conduits linking the central Command Module outward to wings and bow
    ctx.strokeStyle = OCC.hexToRgba(wheelColor, 0.42);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(360, layout.wheelCenter.y - layout.wheelOuterRadius);
    ctx.lineTo(360, 534);
    ctx.moveTo(360 - layout.wheelOuterRadius, layout.wheelCenter.y);
    ctx.lineTo(92, 876);
    ctx.moveTo(360 + layout.wheelOuterRadius, layout.wheelCenter.y);
    ctx.lineTo(628, 876);
    ctx.stroke();

    // Circular cutaway bridge bay socket housing the Command Wheel
    ctx.beginPath();
    ctx.arc(layout.wheelCenter.x, layout.wheelCenter.y, layout.wheelOuterRadius + 24, 0, Math.PI * 2);
    ctx.fillStyle = '#060a16';
    ctx.fill();
    ctx.strokeStyle = '#2b4b7a';
    ctx.lineWidth = 4;
    ctx.stroke();

    if (effects.repairGlow > 0.1) {
      ctx.strokeStyle = OCC.hexToRgba('#3ef59e', effects.repairGlow * 0.7);
      ctx.lineWidth = 5;
      ctx.stroke();
    }
    if (hullFrac < 0.5) {
      ctx.strokeStyle = 'rgba(255, 110, 60, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(140, 880);
      ctx.lineTo(182, 854);
      ctx.lineTo(195, 892);
      ctx.stroke();
    }

    drawPlayerShieldDome(ctx, view);
    ctx.restore();
  }

  OCC.drawShips = function drawShips(ctx, view) {
    drawEnemyDreadnought(ctx, view);
    drawPlayerCruiser(ctx, view);
  };
})();
