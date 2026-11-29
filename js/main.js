// Game loop, single-button input, and screen flow (title → playing → over).
window.OCC = window.OCC || {};

(function startGame() {
  const config = OCC.CONFIG;
  const size = config.canvas;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  canvas.width = size.width;
  canvas.height = size.height;

  const urlBackMode = new URLSearchParams(window.location.search).get('back');
  const backMode = urlBackMode === 'auto' || urlBackMode === 'slot' ? urlBackMode : config.wheel.backMode;
  const wheelConfig = { ...config.wheel, backMode };
  const wheels = OCC.buildWheels(config);
  const END_SCREEN_DELAY_SECONDS = 1.2;
  const HP_DISPLAY_CATCHUP_PER_SECOND = 8;

  const game = {
    config, wheels, sfx: OCC.createSfx(),
    screen: 'title', // 'title' | 'playing' | 'over'
    time: 0, screenTimer: 0, endDelay: 0,
    nav: OCC.createNav(), combat: OCC.createCombat(config), effects: OCC.createEffects(), runLog: OCC.createRunLog(),
    displayEnemyHp: config.enemy.maxHp, displayEnemyHpTarget: config.enemy.maxHp,
    displayPlayerHp: config.player.maxHp, displayPlayerHpTarget: config.player.maxHp,
  };

  function resetRun() {
    game.nav = OCC.createNav();
    game.combat = OCC.createCombat(config);
    game.effects = OCC.createEffects();
    game.displayEnemyHp = game.displayEnemyHpTarget = config.enemy.maxHp;
    game.displayPlayerHp = game.displayPlayerHpTarget = config.player.maxHp;
    game.endDelay = 0;
    game.screen = 'playing';
    game.screenTimer = 0;
    game.runLog = OCC.createRunLog();
    const { enemy } = game.combat;
    recordEntries([
      { type: 'enemyDefenseSwap', defenseIndex: enemy.defenseIndex },
      { type: 'attackTelegraph', typeIndex: enemy.attack.typeIndex, damage: enemy.attack.damage },
    ]);
    OCC.hideRunLogPanel();
  }

  function recordEntries(entries) {
    entries.forEach((entry) => {
      game.runLog = OCC.recordRunEntry(game.runLog, game.combat.elapsed, entry);
    });
  }

  function showRunLog() {
    const text = OCC.formatRunLog(game.runLog, game.combat, { config, backMode });
    console.log(text);
    OCC.showRunLogPanel(text);
  }

  function performAction(slot) {
    if (slot.kind === 'fire') return OCC.applyFire(game.combat, slot.weaponIndex, slot.power, config);
    if (slot.kind === 'defend') return OCC.applyDefend(game.combat, slot.defenseIndex, config);
    return null;
  }

  function onPress() {
    game.sfx.unlock();
    if (game.screen !== 'playing') {
      if (game.screenTimer >= config.feel.restartLockSeconds || game.screen === 'title') resetRun();
      return;
    }
    if (game.combat.outcome) return;
    const { nav, action } = OCC.selectSlot(game.nav, wheels, wheelConfig);
    game.nav = nav;
    game.effects.slotPunch = 1;
    game.effects.wheelPunch = 1;
    if (action.kind === 'back') {
      game.sfx.back();
      recordEntries([{ type: 'back' }]);
      return;
    }
    game.sfx.select();
    if (action.kind === 'enter') recordEntries([{ type: 'enter', wheelTitle: wheels[action.target].title }]);
    const result = performAction(action);
    if (!result) return;
    game.combat = result.state;
    recordEntries(result.events);
    OCC.playCombatFeedback(result.events, game);
  }

  function updatePlaying(dt) {
    if (!game.combat.outcome) {
      const navResult = OCC.updateNav(game.nav, wheels, dt, wheelConfig);
      game.nav = navResult.nav;
      recordEntries(navResult.events.filter((event) => event === 'autoBack').map(() => ({ type: 'autoBack' })));
      OCC.playNavFeedback(navResult.events, game);
    }
    const combatResult = OCC.updateCombat(game.combat, dt, config);
    game.combat = combatResult.state;
    recordEntries(combatResult.events.filter((event) => event.type !== 'countdownTick'));
    OCC.playCombatFeedback(combatResult.events, game);

    if (game.combat.outcome) {
      game.endDelay += dt;
      if (game.endDelay >= END_SCREEN_DELAY_SECONDS) {
        game.screen = 'over';
        game.screenTimer = 0;
        showRunLog();
      }
    }
  }

  function approach(current, target, dt) {
    return current + (target - current) * Math.min(1, dt * HP_DISPLAY_CATCHUP_PER_SECOND);
  }

  function update(dt) {
    game.time += dt;
    game.screenTimer += dt;
    if (game.screen === 'playing') updatePlaying(dt);
    OCC.updateEffects(game.effects, dt);
    game.displayEnemyHp = approach(game.displayEnemyHp, game.displayEnemyHpTarget, dt);
    game.displayPlayerHp = approach(game.displayPlayerHp, game.displayPlayerHpTarget, dt);
  }

  function buildView() {
    return {
      config, wheels, layout: OCC.LAYOUT, backMode, time: game.time,
      nav: game.nav, combat: game.combat, effects: game.effects,
      displayEnemyHp: game.displayEnemyHp, displayPlayerHp: game.displayPlayerHp,
    };
  }

  function drawEndScreen(view) {
    const isWin = game.combat.outcome === 'won';
    const seconds = Math.floor(game.combat.elapsed);
    const timeText = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    OCC.drawMessageScreen(ctx, size, {
      title: isWin ? 'TARGET DOWN' : 'HULL BREACHED',
      subtitle: isWin ? `Victory in ${timeText}` : `Survived ${timeText}`,
      lines: [`Enemy hull left: ${OCC.formatNumber(game.combat.enemy.hp)}`],
      color: isWin ? '#2fd18a' : '#ff3b3b', time: view.time,
      // Raised so the run-log panel can sit across the lower half.
      titleY: 150, tapY: 560,
    });
  }

  function drawTitleScreen(view) {
    OCC.drawMessageScreen(ctx, size, {
      title: 'ONE COMMAND CREW', subtitle: 'One button. Think fast.',
      lines: ['Tap when the highlight is on what you want.', 'Later slots hit harder — waiting costs time.', 'Raise the shield that counters the incoming attack.', `back mode: ${backMode}`],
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
    OCC.drawOverlayEffects(ctx, view, size);
    ctx.restore();
    if (game.screen === 'title') drawTitleScreen(view);
    if (game.screen === 'over') drawEndScreen(view);
  }

  const MAX_FRAME_SECONDS = 0.05;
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
  window.addEventListener('keydown', (event) => {
    if (event.code !== 'Space' || event.repeat) return;
    event.preventDefault();
    onPress();
  });
  requestAnimationFrame(frame);
})();
