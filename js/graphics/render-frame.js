// Graphics entry point. The app calls OCC.renderFrame(ctx, view) once per frame; nothing else draws.
(() => {
  window.OCC = window.OCC || {};

  function formatRunTime(elapsedSeconds) {
    const seconds = Math.floor(elapsedSeconds);
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  function drawTitleScreen(ctx, view) {
    const palette = OCC.THEME.palette;
    OCC.drawMessageScreen(ctx, view.config.canvas, {
      title: 'ONE COMMAND CREW',
      subtitle: 'One button. Command the whole crew.',
      legend: [
        { icon: 'energy', color: OCC.THEME.energy, text: 'Wait on COMMAND sections to charge ⚡ energy' },
        { icon: 'sweetSpot', color: palette.white, text: 'ENERGY: tap on the bright band for up to ×2.5' },
        { icon: 'deploy', color: OCC.THEME.units.playerMissile, text: 'DEPLOY & SALVAGE: hold, release to finish' },
        { icon: 'upgrade', color: palette.exposed, text: 'Upgrades charge in menus you leave alone' },
      ],
      lines: [],
      color: palette.text,
      time: view.time,
      titleY: 340,
      tapY: 960,
    });
    OCC.drawTutorialHoldHint(ctx, view, 1010);
  }

  function drawEndScreen(ctx, view) {
    const isWin = view.combat.outcome === 'won';
    const timeText = formatRunTime(view.combat.elapsed);
    OCC.drawMessageScreen(ctx, view.config.canvas, {
      title: isWin ? 'TARGET DOWN' : 'HULL BREACHED',
      subtitle: isWin ? `Victory in ${timeText}` : `Survived ${timeText}`,
      lines: [`Enemy hull left: ${OCC.formatNumber(view.combat.enemy.hull)}`],
      color: isWin ? OCC.THEME.palette.playerHull : OCC.THEME.palette.danger,
      time: view.time,
      // Raised so the run-log panel can sit across the lower half.
      titleY: 150,
      tapY: 560,
    });
    OCC.drawTutorialHoldHint(ctx, view, 600);
  }

  OCC.renderFrame = function renderFrame(ctx, view) {
    const size = view.config.canvas;
    const shake = OCC.shakeOffset(view.effects);

    ctx.fillStyle = OCC.THEME.palette.background;
    ctx.fillRect(0, 0, size.width, size.height);

    ctx.save();
    ctx.translate(shake.x, shake.y);

    OCC.drawSpaceBackground(ctx, view, size);
    OCC.drawShips(ctx, view);

    ctx.save();
    ctx.translate(0, view.effects.playerRecoil * 12);
    OCC.drawWheel(ctx, view);
    ctx.restore();

    OCC.drawUnits(ctx, view);
    OCC.drawHud(ctx, view);
    OCC.drawOverlayEffects(ctx, view, size);

    ctx.restore();

    // Tutorial callouts sit outside the shake so they stay steady and readable.
    OCC.drawTutorial(ctx, view, size);
    if (view.screen === 'title') drawTitleScreen(ctx, view);
    if (view.screen === 'over') drawEndScreen(ctx, view);
  };
})();
