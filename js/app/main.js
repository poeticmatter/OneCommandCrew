// App: game loop, single-button input (press / release), screen flow (title → playing → over).
// Owns game state; hands a read-only view to the graphics layer each frame.
window.OCC = window.OCC || {};

(function startGame() {
  const baseConfig = OCC.CONFIG;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  canvas.width = baseConfig.canvas.width;
  canvas.height = baseConfig.canvas.height;

  const END_SCREEN_DELAY_SECONDS = 1.2;
  const HULL_DISPLAY_CATCHUP_PER_SECOND = 8;
  const MAX_FRAME_SECONDS = 0.05;

  // config: the run's effective config (base + taken upgrades). wheels are rebuilt whenever it changes.
  const game = {
    config: baseConfig, wheels: OCC.buildWheels(baseConfig), sfx: OCC.createSfx(),
    screen: 'title', // 'title' | 'playing' | 'over'
    time: 0, screenTimer: 0, endDelay: 0,
    nav: OCC.createNav(), combat: OCC.createCombat(baseConfig), effects: OCC.createEffects(), runLog: OCC.createRunLog(),
    displayEnemyHull: baseConfig.enemy.maxHull, displayEnemyHullTarget: baseConfig.enemy.maxHull,
    displayPlayerHull: baseConfig.player.maxHull, displayPlayerHullTarget: baseConfig.player.maxHull,
  };

  function recordEntries(entries) {
    entries.forEach((entry) => {
      game.runLog = OCC.recordRunEntry(game.runLog, game.combat.elapsed, entry);
    });
  }

  function setRunConfig(config) {
    game.config = config;
    game.wheels = OCC.buildWheels(config);
  }

  function resetRun() {
    setRunConfig(baseConfig);
    game.nav = OCC.createNav();
    game.combat = OCC.createCombat(baseConfig);
    game.effects = OCC.createEffects();
    game.runLog = OCC.createRunLog();
    game.displayEnemyHull = game.displayEnemyHullTarget = baseConfig.enemy.maxHull;
    game.displayPlayerHull = game.displayPlayerHullTarget = baseConfig.player.maxHull;
    game.endDelay = 0;
    game.screen = 'playing';
    game.screenTimer = 0;
    recordEntries([{ type: 'exposedSwap', systemId: game.combat.enemy.exposedId }]);
    OCC.hideRunLogPanel();
  }

  function showRunLog() {
    const text = OCC.formatRunLog(game.runLog, game.combat, { config: game.config });
    console.log(text);
    OCC.showRunLogPanel(text);
  }

  function applyCombatResult(result) {
    const previousCombat = game.combat;
    game.combat = result.state;
    recordEntries(result.events.filter((event) => event.type !== 'countdownTick'));
    OCC.playCombatFeedback(result.events, game, previousCombat);
  }

  function pickUpgrade(action) {
    const result = OCC.takeUpgrade(game.combat, action.offerIndex, baseConfig);
    applyCombatResult(result);
    if (!result.isTaken) return;
    setRunConfig(OCC.applyUpgrades(baseConfig, game.combat.upgrades.taken));
    game.nav = OCC.returnToMainWheel(game.nav, game.config);
  }

  function performAction(action) {
    if (action.kind === 'fire') return applyCombatResult(OCC.applyFire(game.combat, action.weaponId, action.isSweetSpot, game.config));
    if (action.kind === 'power') return applyCombatResult(OCC.applyPower(game.combat, action.systemId, action.lapsPassed, game.config));
    if (action.kind === 'hold') return applyCombatResult(OCC.startUtility(game.combat, action.utilityId));
    if (action.kind === 'upgrade') return pickUpgrade(action);
    if (action.kind === 'enter') return recordEntries([{ type: 'enter', wheelId: action.target }]);
    if (action.kind === 'back') return recordEntries([{ type: 'back' }]);
    throw new Error(`Unhandled wheel action "${action.kind}"`);
  }

  function pressDuringPlay() {
    const { nav, action } = OCC.selectSlot(game.nav, game.wheels, game.config);
    if (action.kind === 'disabled') {
      game.sfx.dud();
      return;
    }
    game.nav = nav;
    game.effects.slotPunch = 1;
    game.effects.wheelPunch = 1;
    game.sfx.select();
    performAction(action);
  }

  function onPress() {
    game.sfx.unlock();
    if (game.screen === 'playing') {
      if (!game.combat.outcome) pressDuringPlay();
      return;
    }
    if (game.screen === 'title' || game.screenTimer >= baseConfig.feel.restartLockSeconds) resetRun();
  }

  function onRelease() {
    if (game.screen !== 'playing' || !game.nav.isHolding) return;
    game.nav = OCC.releaseHold(game.nav, game.wheels, game.config).nav;
    game.effects.wheelPunch = 1;
    applyCombatResult(OCC.endUtility(game.combat, game.config));
  }

  function onDialLap() {
    const wheelId = game.nav.wheelId;
    if (wheelId === OCC.POWER_WHEEL) recordEntries([{ type: 'powerLap', lapsPassed: game.nav.lapsPassed }]);
    if (wheelId === OCC.UPGRADES_WHEEL) applyCombatResult(OCC.applyUpgradeSweep(game.combat, game.config.upgrades));
  }

  function isSlowMotion() {
    return Boolean(game.wheels[game.nav.wheelId].isSlowMotion);
  }

  // The dial always runs in real time; the fight (and its effects) slow down inside Upgrades.
  function updatePlaying(realDt) {
    const fightDt = realDt * (isSlowMotion() ? game.config.upgrades.slowMotionFactor : 1);
    if (!game.combat.outcome) {
      const navResult = OCC.updateNav(game.nav, game.wheels, realDt);
      game.nav = navResult.nav;
      if (navResult.events.includes('lap')) onDialLap();
      OCC.playNavFeedback(navResult.events, game);
    }
    applyCombatResult(OCC.updateCombat(game.combat, fightDt, game.config));
    if (game.combat.outcome) {
      game.endDelay += realDt;
      if (game.endDelay >= END_SCREEN_DELAY_SECONDS) {
        game.screen = 'over';
        game.screenTimer = 0;
        showRunLog();
      }
    }
    return fightDt;
  }

  function approach(current, target, dt) {
    return current + (target - current) * Math.min(1, dt * HULL_DISPLAY_CATCHUP_PER_SECOND);
  }

  function update(realDt) {
    game.time += realDt;
    game.screenTimer += realDt;
    const fightDt = game.screen === 'playing' ? updatePlaying(realDt) : realDt;
    OCC.updateEffects(game.effects, fightDt);
    game.displayEnemyHull = approach(game.displayEnemyHull, game.displayEnemyHullTarget, realDt);
    game.displayPlayerHull = approach(game.displayPlayerHull, game.displayPlayerHullTarget, realDt);
  }

  function buildView() {
    return {
      screen: game.screen, config: game.config, wheels: game.wheels, layout: OCC.LAYOUT, time: game.time,
      nav: game.nav, combat: game.combat, effects: game.effects,
      displayEnemyHull: game.displayEnemyHull, displayPlayerHull: game.displayPlayerHull,
    };
  }

  let lastTimestamp = performance.now();
  function frame(timestamp) {
    const dt = Math.min(MAX_FRAME_SECONDS, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;
    update(dt);
    OCC.renderFrame(ctx, buildView());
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
