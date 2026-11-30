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
    tutorial: null, // tutorial.js state while the tutorial runs
    endView: 'stats', // on the end screen: 'stats' (player statistics) then 'aftermath' (the battlefield)
    playerStats: null,
    screenPressedAt: null, // real time a press began on the title/end screen (a hold there starts the tutorial)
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

  function resetRun({ withTutorial }) {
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
    game.tutorial = withTutorial ? OCC.createTutorial() : null;
    if (game.tutorial) recordEntries([{ type: 'tutorialStep', stepIndex: 0, label: OCC.tutorialStep(game.tutorial).label }]);
    OCC.hideRunLogPanel();
  }

  // --- Tutorial ------------------------------------------------------------

  // The enemy is held offline through the tutorial; it comes online (opening countdowns intact) with the shield topped up.
  function endTutorial({ isSkipped }) {
    recordEntries([{ type: 'tutorialEnd', isSkipped, stepIndex: game.tutorial.stepIndex }]);
    applyCombatResult(OCC.releaseEnemyFire(game.combat));
    const shield = OCC.topUpShield(game.combat.player.shield, baseConfig.player.startingShieldPool);
    game.combat = { ...game.combat, player: { ...game.combat.player, shield } };
    game.tutorial = null;
    OCC.markTutorialDone();
    game.sfx.upgradeTaken();
  }

  function advanceTutorial() {
    const wasDetour = Boolean(game.tutorial.detour);
    const next = OCC.advanceTutorial(game.tutorial);
    if (!next) {
      endTutorial({ isSkipped: false });
      return;
    }
    game.tutorial = next;
    game.sfx.select();
    if (wasDetour) return;
    const step = OCC.tutorialStep(next);
    recordEntries([{ type: 'tutorialStep', stepIndex: next.stepIndex, label: step.label }]);
    if (step.ensureMaterials) dropPracticeMaterials();
  }

  // The Collect practice needs something to collect; earlier drops have usually drifted away by then.
  function dropPracticeMaterials() {
    const practice = OCC.TUTORIAL_PRACTICE_MATERIALS;
    const onScreen = game.combat.pickups.reduce((total, pickup) => total + pickup.value, 0);
    if (onScreen >= practice.minimumOnScreen) return;
    game.combat = OCC.spawnMaterials(game.combat, { ...practice.at, value: practice.value });
  }

  // Wrong menu → back to COMMAND with a correction; Collect let go too early → a correction.
  function handleTutorialMistake(events) {
    const detour = OCC.tutorialMistake(game.tutorial, events, game.combat, game.nav);
    if (!detour) return false;
    if (detour.mistake === 'wrongMenu') game.nav = OCC.returnToMainWheel(game.nav, game.config);
    game.tutorial = OCC.withTutorialDetour(game.tutorial, detour);
    game.sfx.dud();
    recordEntries([{ type: 'tutorialDetour', label: detour.label }]);
    return true;
  }

  function isTutorialReading() {
    return Boolean(game.tutorial) && OCC.isTutorialInfoStep(game.tutorial);
  }

  // Called with the events of every combat change, and once a frame with none (for steps that
  // depend on state, like which wheel the dial is on or how much energy is stored).
  function checkTutorialAction(events) {
    if (!game.tutorial || handleTutorialMistake(events)) return;
    if (OCC.isTutorialActionDone(game.tutorial, events, game.combat, game.nav)) {
      game.sfx.perfect();
      advanceTutorial();
    }
  }

  // Dev mode (?dev=1) keeps the full developer run log; everyone else gets the player statistics.
  const isDevMode = new URLSearchParams(window.location.search).get('dev') === '1';

  function finishRun() {
    game.screen = 'over';
    game.screenTimer = 0;
    game.endView = 'stats';
    game.playerStats = OCC.playerStats(game.runLog, game.combat, game.config);
    if (isDevMode) console.log(OCC.formatRunLog(game.runLog, game.combat, { config: game.config }));
  }

  // Shown on the aftermath view in dev mode, so it doesn't cover the statistics card.
  function showDevRunLog() {
    if (isDevMode) OCC.showRunLogPanel(OCC.formatRunLog(game.runLog, game.combat, { config: game.config }));
  }

  function applyCombatResult(result) {
    const previousCombat = game.combat;
    game.combat = result.state;
    recordEntries(result.events.filter((event) => event.type !== 'countdownTick'));
    OCC.playCombatFeedback(result.events, game, previousCombat);
    checkTutorialAction(result.events);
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

  // On the title/end screens a run starts on release, so a hold can choose the tutorial.
  // While a tutorial info step is showing, the button belongs to the tutorial (tap = next, hold = skip).
  // The press is recorded before anything else (audio unlock included), so nothing can swallow it.
  function onPress() {
    if (game.screen !== 'playing') {
      game.screenPressedAt = game.time;
      game.sfx.unlock();
      return;
    }
    game.sfx.unlock();
    if (isTutorialReading()) {
      game.tutorial = { ...game.tutorial, pressedAt: game.time };
      return;
    }
    if (!game.combat.outcome) pressDuringPlay();
  }

  // End screen: first tap hides the statistics to show the battlefield; the next tap restarts (hold = tutorial).
  function releaseOnScreen() {
    const heldSeconds = game.time - game.screenPressedAt;
    game.screenPressedAt = null;
    if (game.screen === 'over') {
      if (game.screenTimer < baseConfig.feel.restartLockSeconds) return;
      if (game.endView === 'stats') {
        game.endView = 'aftermath';
        showDevRunLog();
        return;
      }
    }
    resetRun({ withTutorial: heldSeconds >= OCC.TUTORIAL.skipHoldSeconds || !OCC.isTutorialDone() });
  }

  function releaseHold() {
    game.nav = OCC.releaseHold(game.nav, game.config).nav;
    game.effects.wheelPunch = 1;
    applyCombatResult(OCC.endHold(game.combat, game.config));
  }

  function onRelease() {
    if (game.screen !== 'playing') {
      if (game.screenPressedAt !== null) releaseOnScreen();
      return;
    }
    if (game.tutorial && game.tutorial.pressedAt !== null) {
      advanceTutorial();
      return;
    }
    if (!game.nav.isHolding) return;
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

  // Tutorial info steps freeze everything; action steps slow only the fight (the dial keeps its real rhythm).
  function updatePlaying(realDt) {
    if (game.tutorial) {
      game.tutorial = { ...game.tutorial, stepAge: game.tutorial.stepAge + realDt };
      game.combat = OCC.holdEnemyFire(game.combat);
    }
    if (isTutorialReading()) {
      if (OCC.tutorialSkipProgress(game.tutorial, game.time) >= 1) endTutorial({ isSkipped: true });
      return;
    }
    const dt = game.tutorial ? realDt * OCC.TUTORIAL.actionFightSpeed : realDt;
    if (!game.combat.outcome) {
      const navResult = OCC.updateNav(game.nav, game.wheels[game.nav.wheelId], currentLayout(), realDt);
      game.nav = navResult.nav;
      if (navResult.events.includes('idleSection')) applyCombatResult(OCC.applyIdleSection(game.combat));
      OCC.playNavFeedback(navResult.events, game);
    }
    applyCombatResult(OCC.updateCombat(game.combat, dt, game.config, { activeMenuId: activeMenuId() }));
    autoReleaseIfStuck();
    checkTutorialAction([]);
    if (!game.combat.outcome) return;
    game.endDelay += realDt;
    if (game.endDelay >= END_SCREEN_DELAY_SECONDS) finishRun();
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

  function tutorialView() {
    if (!game.tutorial) return null;
    return {
      step: OCC.tutorialCallout(game.tutorial), stepIndex: game.tutorial.stepIndex, stepCount: OCC.TUTORIAL_STEPS.length,
      stepAge: game.tutorial.stepAge, skipProgress: OCC.tutorialSkipProgress(game.tutorial, game.time),
    };
  }

  function buildView() {
    return {
      screen: game.screen, config: game.config, wheels: game.wheels, layout: OCC.LAYOUT, time: game.time,
      nav: game.nav, combat: game.combat, effects: game.effects,
      displayEnemyHull: game.displayEnemyHull, displayPlayerHull: game.displayPlayerHull,
      tutorial: tutorialView(),
      endView: game.endView, playerStats: game.playerStats,
      titlePressProgress: game.screenPressedAt === null ? 0 : Math.min(1, (game.time - game.screenPressedAt) / OCC.TUTORIAL.skipHoldSeconds),
    };
  }

  // If a frame ever throws, the loop keeps running and the error is logged and shown on screen
  // (once per message), so a tester sees something to report instead of a frozen screen.
  const reportedErrors = new Set();
  let lastError = null;

  function reportFrameError(error) {
    lastError = error;
    const key = String(error && error.message);
    if (reportedErrors.has(key)) return;
    reportedErrors.add(key);
    console.error('Frame failed; the game keeps running.', error);
  }

  function drawErrorNotice() {
    if (!lastError) return;
    ctx.save();
    ctx.fillStyle = 'rgba(120,0,20,0.85)';
    ctx.fillRect(0, 0, baseConfig.canvas.width, 44);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 16px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Error: ${String(lastError.message).slice(0, 70)}`, 12, 22);
    ctx.restore();
  }

  let lastTimestamp = performance.now();
  function frame(timestamp) {
    requestAnimationFrame(frame);
    const dt = Math.min(MAX_FRAME_SECONDS, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;
    try {
      update(dt);
      OCC.renderFrame(ctx, buildView());
    } catch (error) {
      reportFrameError(error);
    }
    drawErrorNotice();
  }

  // iOS: stop touches turning into scrolling, zooming, text selection or the long-press callout (any of which can
  // cancel a hold). Listeners are explicitly non-passive (iOS makes document-level touch listeners passive otherwise).
  // Pointer events below still fire, so taps and holds are unaffected. The dev-mode log panel keeps normal touch.
  const runLogPanel = document.getElementById('run-log-panel');
  const blockTouchGesture = (event) => {
    if (runLogPanel && runLogPanel.contains(event.target)) return;
    event.preventDefault();
  };
  ['touchstart', 'touchmove'].forEach((type) => {
    canvas.addEventListener(type, blockTouchGesture, { passive: false });
    document.addEventListener(type, blockTouchGesture, { passive: false });
  });

  // Input listens on the whole window so the letterbox bars around the canvas count as "tap anywhere" too.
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
