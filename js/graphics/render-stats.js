// End-of-run screens: the player statistics card, then the "aftermath" (the frozen battlefield with a replay prompt).
// Reads view.playerStats (built by game/player-stats.js) and view.endView; never changes game state.
(() => {
  window.OCC = window.OCC || {};

  const CARD = { x: 60, y: 110, width: 600, rowHeight: 52, firstRowY: 322 };
  const ICON_SIZE = 26;

  function formatRunTime(elapsedSeconds) {
    const seconds = Math.floor(elapsedSeconds);
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  function drawRow(ctx, row, y) {
    const palette = OCC.THEME.palette;
    const color = OCC.THEME.numbers.colors[row.meaning];
    OCC.drawIcon(ctx, row.icon, CARD.x + 34, y, ICON_SIZE, color, { glow: true });
    OCC.drawText(ctx, row.label, CARD.x + 66, y, { size: 22, color: palette.textDim, align: 'left', weight: 700 });
    OCC.drawText(ctx, OCC.formatNumber(row.value), CARD.x + CARD.width - 24, y, { size: 28, color, align: 'right', weight: 900 });
    ctx.fillStyle = OCC.hexToRgba(palette.borderDim, 0.6);
    ctx.fillRect(CARD.x + 24, y + CARD.rowHeight / 2, CARD.width - 48, 1);
  }

  function drawStatsCard(ctx, view, size) {
    const palette = OCC.THEME.palette;
    const stats = view.playerStats;
    const resultColor = stats.isWin ? OCC.THEME.numbers.colors.gain : OCC.THEME.numbers.colors.taken;
    const cardHeight = CARD.firstRowY - CARD.y + stats.rows.length * CARD.rowHeight + 30;

    ctx.fillStyle = 'rgba(3,4,11,0.82)';
    ctx.fillRect(0, 0, size.width, size.height);
    OCC.drawChamferedRect(ctx, CARD.x, CARD.y, CARD.width, cardHeight, 18);
    ctx.fillStyle = OCC.hexToRgba(palette.panel, 0.96);
    ctx.fill();
    ctx.strokeStyle = resultColor;
    ctx.lineWidth = 3;
    ctx.stroke();

    OCC.drawText(ctx, stats.isWin ? 'TARGET DOWN' : 'HULL BREACHED', 360, CARD.y + 60, { size: 54, color: resultColor, weight: 900 });
    OCC.drawText(ctx, `${stats.isWin ? 'Victory' : 'Survived'} in ${formatRunTime(stats.elapsedSeconds)}`, 360, CARD.y + 116, { size: 26, color: palette.text, weight: 700 });
    OCC.drawText(ctx, stats.headline, 360, CARD.y + 152, { size: 20, color: palette.textDim, weight: 600 });

    stats.rows.forEach((row, index) => drawRow(ctx, row, CARD.firstRowY + index * CARD.rowHeight));

    drawPrompt(ctx, 'TAP TO SEE THE BATTLEFIELD', CARD.y + cardHeight + 50, view.time);
  }

  // A pulsing prompt on a solid strip, so it reads over anything behind it.
  function drawPrompt(ctx, text, y, time) {
    ctx.fillStyle = 'rgba(3,4,11,0.92)';
    ctx.fillRect(0, y - 30, 720, 60);
    const alpha = 0.75 + Math.sin(time * 4) * 0.25;
    OCC.drawText(ctx, text, 360, y, { size: 28, color: `rgba(255,255,255,${alpha.toFixed(2)})`, weight: 900 });
  }

  // Aftermath: the battlefield stays visible; only a slim prompt at the bottom.
  function drawAftermathPrompt(ctx, view, size) {
    const y = size.height - 70;
    ctx.fillStyle = 'rgba(3,4,11,0.92)';
    ctx.fillRect(0, y - 40, size.width, 110);
    drawPrompt(ctx, 'TAP TO PLAY AGAIN', y - 8, view.time);
    OCC.drawTutorialHoldHint(ctx, view, y + 28);
  }

  OCC.drawEndScreen = function drawEndScreen(ctx, view, size) {
    if (view.endView === 'stats' && view.playerStats) drawStatsCard(ctx, view, size);
    else drawAftermathPrompt(ctx, view, size);
  };
})();
