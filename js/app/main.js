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

  function currentLayout() {
    return OCC.wheelLayout(game.wheels[game.nav.wheelId], game.combat, game.config);
  }

  function pickUpgrade(action) {
    applyCombatResult(OCC.takeUpgrade(game.combat, action.menuId, baseConfig));
    setRunConfig(OCC.applyUpgrades(baseConfig, game.combat.upgrades.taken));
  }

  function performAction(action) {
    if (action.kind === 'energy') return applyCombatResult(OCC.applyEnergyAction(game.combat, action.actionId, action.positionInSlot, game.config));
    if (action.kind === 'hold') return applyCombatResult(OCC.startHold(game.combat, action));
    if (action.kind === 'upgrade') return pickUpgrade(action);
    if (action.kind === 'enter') return recordEntries([{ type: 'enter', wheelId: action.target }]);
    throw new Error(`Unhandled wheel action "${action.kind}"`);
  }

  function pressDuringPlay() {
    const { nav, action } = OCC.selectSlot(game.nav, currentLayout(), game.config);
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

  function releaseHold() {
    game.nav = OCC.releaseHold(game.nav, game.config).nav;
    game.effects.wheelPunch = 1;
    applyCombatResult(OCC.endHold(game.combat, game.config));
  }

  function onRelease() {
    if (game.screen !== 'playing' || !game.nav.isHolding) return;
    const queued = OCC.queueEarlyRelease(game.combat, game.config);
    if (queued) {
      game.combat = queued;
      return;
    }
    releaseHold();
  }

  // A hold that has run out of ammo/materials/room releases itself, as if the button were let go.
  // The real release that follows finds no hold and does nothing.
  function autoReleaseIfStuck() {
    if (!game.nav.isHolding) return;
    if (OCC.isQueuedReleaseReady(game.combat, game.config)) {
      releaseHold();
      return;
    }
    const reason = OCC.holdStopReason(game.combat, game.config);
    if (!reason) return;
    applyCombatResult({ state: game.combat, events: [{ type: 'autoRelease', id: game.combat.player.hold.id, reason }] });
    releaseHold();
  }

  function activeMenuId() {
    return OCC.SUB_MENUS.includes(game.nav.wheelId) ? game.nav.wheelId : null;
  }

  function updatePlaying(dt) {
    if (!game.combat.outcome) {
      const navResult = OCC.updateNav(game.nav, game.wheels[game.nav.wheelId], currentLayout(), dt);
      game.nav = navResult.nav;
      if (navResult.events.includes('idleSection')) applyCombatResult(OCC.applyIdleSection(game.combat));
      OCC.playNavFeedback(navResult.events, game);
    }
    applyCombatResult(OCC.updateCombat(game.combat, dt, game.config, { activeMenuId: activeMenuId() }));
    autoReleaseIfStuck();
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

  function update(realDt) {
    game.time += realDt;
    game.screenTimer += realDt;
    if (game.screen === 'playing') updatePlaying(realDt);
    OCC.updateEffects(game.effects, realDt);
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
