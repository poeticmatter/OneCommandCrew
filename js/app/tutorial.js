// First-run tutorial: a sequence of callouts. Info steps pause the fight and advance on tap (hold skips the
// tutorial); action steps let the player play at reduced fight speed and advance when the action happens.
// Steps only name things and set goals — how to do them is left for the player to discover.
window.OCC = window.OCC || {};

OCC.TUTORIAL = {
  skipHoldSeconds: 0.8,
  actionFightSpeed: 0.5,
  storageKey: 'oneCommandCrew.tutorialDone',
};

const hasEvent = (events, predicate) => events.some(predicate);

// target: what the callout circles (resolved to screen positions by graphics/render-tutorial.js).
OCC.TUTORIAL_STEPS = [
  { kind: 'info', target: 'enemyHull', label: 'DREADNOUGHT' },
  { kind: 'info', target: 'enemySystems', label: 'ITS SYSTEMS' },
  { kind: 'info', target: 'playerHull', label: 'YOUR HULL' },
  { kind: 'info', target: 'commandWheel', label: 'COMMAND' },
  { kind: 'info', target: 'energyReadout', label: 'ENERGY' },
  { kind: 'action', target: 'energyReadout', label: 'STORE 2 ENERGY', isDone: (events, combat) => combat.player.energy >= 2 },
  { kind: 'action', target: 'menu:energy:laser', label: 'FIRE THE LASER', isDone: (events) => hasEvent(events, (event) => event.type === 'playerFire' && event.weaponId === 'laser') },
  { kind: 'action', target: 'menu:energy:shield', label: 'RAISE A SHIELD', isDone: (events) => hasEvent(events, (event) => event.type === 'shieldRaised') },
  { kind: 'action', target: 'menu:deploy:interceptors', label: 'DEPLOY INTERCEPTORS', isDone: (events) => hasEvent(events, (event) => event.type === 'deployLaunched' && event.itemId === 'interceptors') },
  { kind: 'action', target: 'menu:salvage:collect', label: 'COLLECT MATERIALS', isDone: (events) => hasEvent(events, (event) => event.type === 'holdEnd' && event.id === 'collect') },
  { kind: 'info', target: 'commandWheel', label: 'UPGRADES APPEAR HERE' },
  { kind: 'info', target: 'enemyHull', label: 'DESTROY IT' },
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

OCC.isTutorialActionDone = function isTutorialActionDone(tutorial, events, combat) {
  const step = OCC.tutorialStep(tutorial);
  return step.kind === 'action' && step.isDone(events, combat);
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
