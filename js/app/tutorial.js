// First-run tutorial: a sequence of callouts that introduce each subsystem and how it is used.
// Info steps pause the fight and advance on tap (hold skips the tutorial); action steps let the player play
// at reduced fight speed and advance when the action happens.
window.OCC = window.OCC || {};

OCC.TUTORIAL = {
  skipHoldSeconds: 0.8,
  actionFightSpeed: 0.5,
  storageKey: 'oneCommandCrew.tutorialDone',
};

const hasEvent = (events, predicate) => events.some(predicate);
const isInWheel = (wheelId) => (events, combat, nav) => nav.wheelId === wheelId;

// target: what the callout circles (resolved to screen positions by graphics/render-tutorial.js).
// body: short lines under the label (keep each line short; they are not wrapped).
// expectWheel (action steps): where the player should be; opening any other menu is a mistake (see tutorialMistake).
// isDone(events, combat, nav): when an action step is complete.
// ensureMaterials: drop some materials to practise on when this step starts, if there aren't enough already.
const collectedSomething = (events, combat) => hasEvent(events, (event) => event.type === 'holdEnd' && event.id === 'collect'
  && (event.collected > 0 || combat.pickups.length === 0));

OCC.TUTORIAL_STEPS = [
  { kind: 'info', target: 'commandWheel', label: 'COMMAND MODULE', body: ['The dial spins until you', 'tap a subsystem.'] },
  { kind: 'action', target: 'menu:energy:laser', label: 'GO INTO ENERGY', body: [], expectWheel: 'energy', isDone: isInWheel('energy') },
  { kind: 'info', target: 'sweetSpot:laser', label: 'SWEET SPOT', body: ['Tap on the bright band for a', 'bonus: more sweeps, better', 'aim, or a full-block shield.', 'Best right at its end.'] },
  { kind: 'action', target: 'menu:energy:laser', label: 'FIRE THE LASER', body: [], expectWheel: 'energy', isDone: (events) => hasEvent(events, (event) => event.type === 'playerFire' && event.weaponId === 'laser') },
  { kind: 'action', target: 'menu:deploy:interceptors', label: 'GO INTO DEPLOY', body: [], expectWheel: 'deploy', isDone: isInWheel('deploy') },
  { kind: 'info', target: 'menu:deploy:interceptors', label: 'HOLD TO DEPLOY', body: ['Hold to load more.', 'Release to launch.', 'Each costs 1 ammo.'] },
  { kind: 'action', target: 'menu:deploy:interceptors', label: 'DEPLOY INTERCEPTORS', body: [], expectWheel: 'deploy', isDone: (events) => hasEvent(events, (event) => event.type === 'deployLaunched' && event.itemId === 'interceptors') },
  { kind: 'action', target: 'menu:salvage:collect', label: 'GO INTO SALVAGE', body: [], expectWheel: 'salvage', isDone: isInWheel('salvage') },
  { kind: 'info', target: 'menu:salvage:collect', label: 'MATERIALS', body: ['Hold COLLECT to pull in', 'drifting materials. Spend', 'them on AMMO and REPAIR.'], ensureMaterials: true },
  { kind: 'action', target: 'menu:salvage:collect', label: 'COLLECT MATERIALS', body: [], expectWheel: 'salvage', isDone: collectedSomething },
  { kind: 'info', target: 'energyReadout', label: 'STORING ENERGY', body: ['Leave COMMAND alone: each', 'full section it passes', 'stores 1 ⚡ energy.'] },
  { kind: 'action', target: 'energyReadout', label: 'STORE 2 ENERGY', body: [], expectWheel: 'main', isDone: (events, combat) => combat.player.energy >= 2 },
  { kind: 'info', target: 'enemySystems', label: 'ENEMY SYSTEMS', body: ['Each one fires when its', 'countdown runs out.'] },
  { kind: 'info', target: 'exposedSystem', label: 'EXPOSED', body: ['Your railgun damages', 'exposed systems.'] },
  { kind: 'info', target: 'enemyHullBar', label: 'DREADNOUGHT HULL', body: ['Bring it to zero to', 'destroy the dreadnought.'] },
];

// Materials dropped for the Collect practice, and the least the screen should hold before dropping more.
OCC.TUTORIAL_PRACTICE_MATERIALS = { value: 8, minimumOnScreen: 4, at: { x: 360, y: 160 } };

OCC.createTutorial = function createTutorial() {
  // pressedAt: real time an info-step press began (to tell a tap from a skip-hold), or null.
  // detour: a correction shown after a mistake (an info callout); tapping returns to the current step.
  return { stepIndex: 0, stepAge: 0, pressedAt: null, detour: null };
};

OCC.tutorialStep = function tutorialStep(tutorial) {
  return OCC.TUTORIAL_STEPS[tutorial.stepIndex];
};

// What the callout shows right now: a detour if there is one, otherwise the step.
OCC.tutorialCallout = function tutorialCallout(tutorial) {
  return tutorial.detour || OCC.tutorialStep(tutorial);
};

OCC.isTutorialInfoStep = function isTutorialInfoStep(tutorial) {
  return OCC.tutorialCallout(tutorial).kind === 'info';
};

// Tap on an info callout: a detour returns to its step; a step moves on. Returns null when the tutorial is over.
OCC.advanceTutorial = function advanceTutorial(tutorial) {
  if (tutorial.detour) return { ...tutorial, detour: null, stepAge: 0, pressedAt: null };
  const stepIndex = tutorial.stepIndex + 1;
  if (stepIndex >= OCC.TUTORIAL_STEPS.length) return null;
  return { stepIndex, stepAge: 0, pressedAt: null, detour: null };
};

OCC.isTutorialActionDone = function isTutorialActionDone(tutorial, events, combat, nav) {
  const step = OCC.tutorialStep(tutorial);
  return !tutorial.detour && step.kind === 'action' && step.isDone(events, combat, nav);
};

const SKIP_LINE = ['or hold to skip the tutorial', 'and explore on your own.'];

function wrongMenuDetour(step, openedWheelId) {
  const opened = openedWheelId.toUpperCase();
  const body = step.expectWheel === OCC.MAIN_WHEEL
    ? ["To store energy, don't tap:", 'let COMMAND spin. Or hold', 'to skip and explore.']
    : [`That's the ${opened} system.`, `Tap ${step.expectWheel.toUpperCase()} instead,`, ...SKIP_LINE];
  return { kind: 'info', target: `mainSlot:${openedWheelId}`, label: `THAT'S ${opened}`, body, mistake: 'wrongMenu' };
}

const SHORT_COLLECT_DETOUR = {
  kind: 'info', target: 'menu:salvage:collect', label: 'HOLD LONGER',
  body: ['Keep holding COLLECT until', 'the materials reach the ship.'], mistake: 'shortCollect',
};

// A correction for what the player just did on an action step, or null if nothing went wrong.
OCC.tutorialMistake = function tutorialMistake(tutorial, events, combat, nav) {
  const step = OCC.tutorialStep(tutorial);
  if (tutorial.detour || step.kind !== 'action') return null;
  const isInOtherMenu = OCC.SUB_MENUS.includes(nav.wheelId) && nav.wheelId !== step.expectWheel;
  if (step.expectWheel && isInOtherMenu) return wrongMenuDetour(step, nav.wheelId);
  const releasedCollectEmpty = hasEvent(events, (event) => event.type === 'holdEnd' && event.id === 'collect' && event.collected === 0);
  if (step.isDone === collectedSomething && releasedCollectEmpty && combat.pickups.length > 0) return SHORT_COLLECT_DETOUR;
  return null;
};

OCC.withTutorialDetour = function withTutorialDetour(tutorial, detour) {
  return { ...tutorial, detour, stepAge: 0, pressedAt: null };
};

// How far a held press is toward skipping the tutorial (0..1).
OCC.tutorialSkipProgress = function tutorialSkipProgress(tutorial, now) {
  if (tutorial.pressedAt === null) return 0;
  return Math.min(1, (now - tutorial.pressedAt) / OCC.TUTORIAL.skipHoldSeconds);
};

// Browser storage can be missing or blocked (private mode, file://); a failure just means "show the tutorial".
OCC.isTutorialDone = function isTutorialDone() {
  try {
    return window.localStorage.getItem(OCC.TUTORIAL.storageKey) === 'yes';
  } catch (error) {
    console.warn('Tutorial progress unavailable (storage blocked); showing the tutorial.', error);
    return false;
  }
};

OCC.markTutorialDone = function markTutorialDone() {
  try {
    window.localStorage.setItem(OCC.TUTORIAL.storageKey, 'yes');
  } catch (error) {
    console.warn('Could not remember that the tutorial was finished (storage blocked).', error);
  }
};
