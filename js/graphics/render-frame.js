// Graphics entry point. The app calls OCC.renderFrame(ctx, view) once per frame; nothing else draws.
// view (built in app/main.js) is read-only here: { screen, config, wheels, layout, time, nav, combat, effects,
//   displayEnemyHull, displayPlayerHull } — see GRAPHICS.md.
window.OCC = window.OCC || {};

function formatRunTime(elapsedSeconds) {
  const seconds = Math.floor(elapsedSeconds);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function drawTitleScreen(ctx, view) {
  OCC.drawMessageScreen(ctx, view.config.canvas, {
    title: 'ONE COMMAND CREW', subtitle: 'One button. Think fast.',
    lines: [
      'Tap when the dial is on what you want.',
      'WEAPONS: tap at the very end of a slot for ×2.',
      'Let COMMAND pass a whole section untouched: shield up.',
      'UTILITY: hold. Release to finish.',
      'UPGRADES: time slows. A pick every 30s.',
      'Every action returns you to COMMAND.',
    ],
    color: OCC.THEME.palette.text, time: view.time,
  });
}

function drawEndScreen(ctx, view) {
  const isWin = view.combat.outcome === 'won';
  const timeText = formatRunTime(view.combat.elapsed);
  OCC.drawMessageScreen(ctx, view.config.canvas, {
    title: isWin ? 'TARGET DOWN' : 'HULL BREACHED',
    subtitle: isWin ? `Victory in ${timeText}` : `Survived ${timeText}`,
    lines: [`Enemy hull left: ${OCC.formatNumber(view.combat.enemy.hull)}`],
    color: isWin ? OCC.THEME.palette.playerHull : OCC.THEME.palette.danger, time: view.time,
    // Raised so the run-log panel can sit across the lower half.
    titleY: 150, tapY: 560,
  });
}

// Cool blue wash while the fight runs in slow motion (Upgrades wheel open).
function drawSlowMotionTint(ctx, view) {
  if (!view.wheels[view.nav.wheelId].isSlowMotion) return;
  ctx.fillStyle = 'rgba(120,140,255,0.08)';
  ctx.fillRect(0, 0, view.config.canvas.width, view.config.canvas.height);
}

OCC.renderFrame = function renderFrame(ctx, view) {
  const size = view.config.canvas;
  ctx.fillStyle = OCC.THEME.palette.background;
  ctx.fillRect(0, 0, size.width, size.height);
  const shake = OCC.shakeOffset(view.effects);
  ctx.save();
  ctx.translate(shake.x, shake.y);
  OCC.drawHud(ctx, view);
  OCC.drawWheel(ctx, view);
  OCC.drawUnits(ctx, view);
  OCC.drawOverlayEffects(ctx, view, size);
  drawSlowMotionTint(ctx, view);
  ctx.restore();
  if (view.screen === 'title') drawTitleScreen(ctx, view);
  if (view.screen === 'over') drawEndScreen(ctx, view);
};
