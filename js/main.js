// Game loop, single-button input, and screen flow (title → playing → over).
window.OCC = window.OCC || {};

(function startGame() {
  const config = OCC.CONFIG;
  const size = config.canvas;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  canvas.width = size.width;
  canvas.height = size.height;

  const wheels = OCC.buildWheels(config);
  const END_SCREEN_DELAY_SECONDS = 1.2;
  const HULL_DISPLAY_CATCHUP_PER_SECOND = 8;
  const MAX_FRAME_SECONDS = 0.05;

  const game = {
    config, wheels, sfx: OCC.createSfx(),
    screen: 'title', // 'title' | 'playing' | 'over'
    time: 0, screenTimer: 0, endDelay: 0,
    nav: OCC.createNav(), combat: OCC.createCombat(config), effects: OCC.createEffects(), runLog: OCC.createRunLog(),
    displayEnemyHull: config.enemy.maxHull, displayEnemyHullTarget: config.enemy.maxHull,
    displayPlayerHull: config.player.maxHull, displayPlayerHullTarget: config.player.maxHull,
  };

  function recordEntries(entries) {
    entries.forEach((entry) => {
      game.runLog = OCC.recordRunEntry(game.runLog, game.combat.elapsed, entry);
    });
  }

  function resetRun() {
    game.nav = OCC.createNav();
    game.combat = OCC.createCombat(config);
    game.effects = OCC.createEffects();
    game.runLog = OCC.createRunLog();
    game.displayEnemyHull = game.displayEnemyHullTarget = config.enemy.maxHull;
    game.displayPlayerHull = game.displayPlayerHullTarget = config.player.maxHull;
    game.endDelay = 0;
    game.screen = 'playing';
    game.screenTimer = 0;
    recordEntries([{ type: 'exposedSwap', systemId: game.combat.enemy.exposedId }]);
    OCC.hideRunLogPanel();
  }

  function showRunLog() {
    const text = OCC.formatRunLog(game.runLog, game.combat, { config });
    console.log(text);
    OCC.showRunLogPanel(text);
  }

  function performAction(action) {
    if (action.kind === 'fire') return OCC.applyFire(game.combat, action.weaponId, action.isSweetSpot, config);
    if (action.kind === 'power') return OCC.applyPower(game.combat, action.systemId, action.lapsPassed, config);
    return null;
  }

  function applyCombatResult(result) {
    const previousCombat = game.combat;
    game.combat = result.state;
    recordEntries(result.events.filter((event) => event.type !== 'countdownTick'));
    OCC.playCombatFeedback(result.events, game, previousCombat);
  }

  function pressDuringPlay() {
    const { nav, action } = OCC.selectSlot(game.nav, wheels, config);
    if (action.kind === 'disabled') {
      game.sfx.dud();
      recordEntries([{ type: 'disabledTap', label: action.label }]);
      return;
    }
    game.nav = nav;
    game.effects.slotPunch = 1;
    game.effects.wheelPunch = 1;
    game.sfx.select();
    if (action.kind === 'enter') {
      recordEntries([{ type: 'enter', wheelTitle: wheels[action.target].title }]);
      return;
    }
    if (action.kind === 'hold') {
      applyCombatResult(OCC.startUtility(game.combat, action.utilityId));
      return;
    }
    applyCombatResult(performAction(action));
  }

  function onRelease() {
    if (game.screen !== 'playing' || !game.nav.isHolding) return;
    const { nav } = OCC.releaseHold(game.nav, wheels, config);
    game.nav = nav;
    game.effects.wheelPunch = 1;
    applyCombatResult(OCC.endUtility(game.combat, config));
  }

  function onPress() {
    game.sfx.unlock();
    if (game.screen === 'playing') {
      if (!game.combat.outcome) pressDuringPlay();
      return;
    }
    if (game.screen === 'title' || game.screenTimer >= config.feel.restartLockSeconds) resetRun();
  }

  function updatePlaying(dt) {
    if (!game.combat.outcome) {
      const navResult = OCC.updateNav(game.nav, wheels, dt);
      game.nav = navResult.nav;
      if (navResult.events.includes('lap') && wheels[game.nav.wheelId].hasLapMark) {
        recordEntries([{ type: 'powerLap', lapsPassed: game.nav.lapsPassed }]);
      }
      OCC.playNavFeedback(navResult.events, game);
    }
    applyCombatResult(OCC.updateCombat(game.combat, dt, config));
    if (!game.combat.outcome) return;
    game.endDelay += dt;
    if (game.endDelay >= END_SCREEN_DELAY_SECONDS) {
      game.screen = 'over';
      game.screenTimer = 0;
      showRunLog();
    }
  }

  function approach(current, target, dt) {
    return current + (target - current) * Math.min(1, dt * HULL_DISPLAY_CATCHUP_PER_SECOND);
  }

  function update(dt) {
    game.time += dt;
    game.screenTimer += dt;
    if (game.screen === 'playing') updatePlaying(dt);
    OCC.updateEffects(game.effects, dt);
    game.displayEnemyHull = approach(game.displayEnemyHull, game.displayEnemyHullTarget, dt);
    game.displayPlayerHull = approach(game.displayPlayerHull, game.displayPlayerHullTarget, dt);
  }

  function buildView() {
    return {
      config, wheels, layout: OCC.LAYOUT, time: game.time,
      nav: game.nav, combat: game.combat, effects: game.effects,
      displayEnemyHull: game.displayEnemyHull, displayPlayerHull: game.displayPlayerHull,
    };
  }

  function drawEndScreen(view) {
    const isWin = game.combat.outcome === 'won';
    const seconds = Math.floor(game.combat.elapsed);
    const timeText = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    OCC.drawMessageScreen(ctx, size, {
      title: isWin ? 'TARGET DOWN' : 'HULL BREACHED',
      subtitle: isWin ? `Victory in ${timeText}` : `Survived ${timeText}`,
      lines: [`Enemy hull left: ${OCC.formatNumber(game.combat.enemy.hull)}`],
      color: isWin ? '#2fd18a' : '#ff3b3b', time: view.time,
      // Raised so the run-log panel can sit across the lower half.
      titleY: 150, tapY: 560,
    });
  }

  function drawTitleScreen(view) {
    OCC.drawMessageScreen(ctx, size, {
      title: 'ONE COMMAND CREW', subtitle: 'One button. Think fast.',
      lines: [
        'Tap when the dial is on what you want.',
        'WEAPONS: tap at the very end of a slot for ×2.',
        'POWER: every lap past the mark adds boost.',
        'UTILITY: hold. Release to finish.',
        'Every action returns you to COMMAND.',
      ],
      color: '#e8ecff', time: view.time,
    });
  }

  function draw() {
    const view = buildView();
    ctx.fillStyle = '#070912';
    ctx.fillRect(0, 0, size.width, size.height);
    const shake = OCC.shakeOffset(game.effects);
    ctx.save();
    ctx.translate(shake.x, shake.y);
    OCC.drawHud(ctx, view);
    OCC.drawWheel(ctx, view);
    OCC.drawUnits(ctx, view);
    OCC.drawOverlayEffects(ctx, view, size);
    ctx.restore();
    if (game.screen === 'title') drawTitleScreen(view);
    if (game.screen === 'over') drawEndScreen(view);
  }

  let lastTimestamp = performance.now();
  function frame(timestamp) {
    const dt = Math.min(MAX_FRAME_SECONDS, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  window.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    onPress();
  });
  window.addEventListener('pointerup', onRelease);
  window.addEventListener('pointercancel', onRelease);
  window.addEventListener('blur', onRelease);
  window.addEventListener('keydown', (event) => {
    if (event.code !== 'Space' || event.repeat) return;
    event.preventDefault();
    onPress();
  });
  window.addEventListener('keyup', (event) => {
    if (event.code !== 'Space') return;
    event.preventDefault();
    onRelease();
  });
  requestAnimationFrame(frame);
})();
