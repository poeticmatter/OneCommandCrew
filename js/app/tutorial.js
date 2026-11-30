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
// isDone(events, combat, nav): when an action step is complete.
OCC.TUTORIAL_STEPS = [
  { kind: 'info', target: 'commandWheel', label: 'COMMAND MODULE', body: ['The dial spins until you', 'tap a subsystem.'] },
  { kind: 'action', target: 'menu:energy:laser', label: 'GO INTO ENERGY', body: [], isDone: isInWheel('energy') },
  { kind: 'info', target: 'sweetSpot:laser', label: 'SWEET SPOT', body: ['Energy actions use all your', 'energy. Tap mid-slot, on the', 'bright band, to spend less.'] },
  { kind: 'action', target: 'menu:energy:laser', label: 'FIRE THE LASER', body: [], isDone: (events) => hasEvent(events, (event) => event.type === 'playerFire' && event.weaponId === 'laser') },
  { kind: 'action', target: 'menu:deploy:interceptors', label: 'GO INTO DEPLOY', body: [], isDone: isInWheel('deploy') },
  { kind: 'info', target: 'menu:deploy:interceptors', label: 'HOLD TO DEPLOY', body: ['Hold to load more.', 'Release to launch.', 'Each costs 1 ammo.'] },
  { kind: 'action', target: 'menu:deploy:interceptors', label: 'DEPLOY INTERCEPTORS', body: [], isDone: (events) => hasEvent(events, (event) => event.type === 'deployLaunched' && event.itemId === 'interceptors') },
  { kind: 'action', target: 'menu:salvage:collect', label: 'GO INTO SALVAGE', body: [], isDone: isInWheel('salvage') },
  { kind: 'info', target: 'menu:salvage:collect', label: 'MATERIALS', body: ['Hold COLLECT to pull in', 'drifting materials. Spend', 'them on AMMO and REPAIR.'] },
  { kind: 'action', target: 'menu:salvage:collect', label: 'COLLECT MATERIALS', body: [], isDone: (events) => hasEvent(events, (event) => event.type === 'holdEnd' && event.id === 'collect') },
  { kind: 'info', target: 'energyReadout', label: 'STORING ENERGY', body: ['Leave COMMAND alone: each', 'full section it passes', 'stores 1 ⚡ energy.'] },
  { kind: 'action', target: 'energyReadout', label: 'STORE 2 ENERGY', body: [], isDone: (events, combat) => combat.player.energy >= 2 },
  { kind: 'info', target: 'enemySystems', label: 'ENEMY SYSTEMS', body: ['Each one fires when its', 'countdown runs out.'] },
  { kind: 'info', target: 'exposedSystem', label: 'EXPOSED', body: ['Your railgun damages', 'exposed systems.'] },
  { kind: 'info', target: 'enemyHullBar', label: 'DREADNOUGHT HULL', body: ['Bring it to zero to', 'destroy the dreadnought.'] },
];

OCC.createTutorial = function createTutorial() {
  // pressedAt: real time an info-step press began (to tell a tap from a skip-hold), or null.
  return { stepIndex: 0, stepAge: 0, pressedAt: null };
};

OCC.tutorialStep = function tutorialStep(tutorial) {
  return OCC.TUTORIAL_STEPS[tutorial.stepIndex];
};

OCC.isTutorialInfoStep = function isTutorialInfoStep(tutorial) {
  return OCC.tutorialStep(tutorial).kind === 'info';
};

// Returns the next tutorial state, or null when the last step is done.
OCC.advanceTutorial = function advanceTutorial(tutorial) {
  const stepIndex = tutorial.stepIndex + 1;
  if (stepIndex >= OCC.TUTORIAL_STEPS.length) return null;
  return { stepIndex, stepAge: 0, pressedAt: null };
};

OCC.isTutorialActionDone = function isTutorialActionDone(tutorial, events, combat, nav) {
  const step = OCC.tutorialStep(tutorial);
  return step.kind === 'action' && step.isDone(events, combat, nav);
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
