// Run with: node --test tests/logic.test.js
const test = require('node:test');
const assert = require('node:assert');

global.window = global;
['config', 'format', 'wheels', 'energy', 'enemy', 'units', 'disruptors', 'materials', 'salvage', 'deploy', 'hold', 'upgrades', 'combat', 'player-actions', 'run-log']
  .forEach((file) => require(`../js/game/${file}.js`));

const config = OCC.CONFIG;
const wheels = OCC.buildWheels(config);
const fresh = () => OCC.createCombat(config);
const layoutOf = (wheelId, combat = fresh()) => OCC.wheelLayout(wheels[wheelId], combat, config);

function select(nav, combat = fresh()) {
  return OCC.selectSlot(nav, layoutOf(nav.wheelId, combat), config);
}

function enter(wheelId) {
  const segment = layoutOf(OCC.MAIN_WHEEL).find((candidate) => candidate.slot.target === wheelId);
  return select({ ...OCC.createNav(), position: (segment.start + segment.end) / 2 }).nav;
}

function withPlayer(overrides, combat = fresh()) {
  return { ...combat, player: { ...combat.player, ...overrides } };
}

// --- Dial -------------------------------------------------------------------

test('entering Energy puts the dial on Laser so you can fire immediately', () => {
  assert.strictEqual(select(enter(OCC.ENERGY_WHEEL)).action.actionId, 'laser');
});

test('an Energy action returns to COMMAND where the dial left it', () => {
  const inEnergy = enter(OCC.ENERGY_WHEEL);
  const { nav } = select(inEnergy);
  assert.strictEqual(nav.wheelId, OCC.MAIN_WHEEL);
  assert.strictEqual(nav.position, inEnergy.mainPosition);
});

test('an Energy tap reports where in the slot it landed', () => {
  const nav = enter(OCC.ENERGY_WHEEL);
  const laser = layoutOf(OCC.ENERGY_WHEEL)[0];
  const middle = (laser.start + laser.end) / 2;
  assert.ok(Math.abs(select({ ...nav, position: middle }).action.positionInSlot - 0.5) < 1e-9);
});

test('an untouched full section of COMMAND stores energy', () => {
  const result = OCC.updateNav({ ...OCC.createNav(), position: 0.3 }, wheels.main, layoutOf('main'), 0.2);
  assert.ok(result.events.includes('idleSection'));
});

test('after a tap, the next section boundary only starts the idle section', () => {
  const back = select(enter(OCC.ENERGY_WHEEL)).nav;
  const result = OCC.updateNav({ ...back, position: 0.32, holdTimer: 0 }, wheels.main, layoutOf('main'), 0.1);
  assert.ok(result.events.includes('step'));
  assert.ok(!result.events.includes('idleSection'));
});

test('holding a Deploy slot freezes the dial until release', () => {
  const held = select({ ...enter(OCC.DEPLOY_WHEEL), position: 0.1, holdTimer: 0 }).nav;
  assert.strictEqual(OCC.updateNav(held, wheels.deploy, layoutOf('deploy'), 1).nav.position, 0.1);
  assert.strictEqual(OCC.releaseHold(held, config).nav.wheelId, OCC.MAIN_WHEEL);
});

test('the small upgrade slot only appears when that menu\'s meter is full', () => {
  const combat = fresh();
  assert.ok(!layoutOf('energy', combat).some((segment) => segment.slot.kind === 'upgrade'));
  const ready = { ...combat, upgrades: { ...combat.upgrades, meters: { ...combat.upgrades.meters, energy: config.upgrades.meterSeconds } } };
  const layout = layoutOf('energy', ready);
  const upgrade = layout.find((segment) => segment.slot.kind === 'upgrade');
  assert.ok(upgrade && upgrade.end - upgrade.start < layout[0].end - layout[0].start);
});

// --- Energy -----------------------------------------------------------------

test('an Energy tap away from the middle spends all stored energy', () => {
  const { state } = OCC.applyEnergyAction(withPlayer({ energy: 5 }), 'laser', 0.9, config);
  assert.strictEqual(state.player.energy, 0);
});

test('energy actions still work with no energy', () => {
  const { events } = OCC.applyEnergyAction(fresh(), 'laser', 0.9, config);
  assert.strictEqual(events.find((event) => event.type === 'playerFire').damage, config.energy.laser.baseDamage);
});

test('each extra energy adds less laser damage than the one before', () => {
  const at = (energy) => OCC.laserDamageFor(energy, config.energy);
  assert.ok(at(1) - at(0) > at(2) - at(1));
});

test('a sweet-spot laser sweeps more but does the same damage, and still spends all energy', () => {
  const plain = OCC.applyEnergyAction(withPlayer({ energy: 4 }), 'laser', 0.9, config).events.find((event) => event.type === 'playerFire');
  const { state, events } = OCC.applyEnergyAction(withPlayer({ energy: 4 }), 'laser', OCC.sweetSpotRange(config.energy).peak, config);
  const boosted = events.find((event) => event.type === 'playerFire');
  assert.strictEqual(boosted.damage, plain.damage);
  assert.strictEqual(boosted.sweepCount, 1 + config.energy.laser.maxExtraSweeps);
  assert.strictEqual(plain.sweepCount, 1);
  assert.strictEqual(state.player.energy, 0);
});

test('energy raises railgun damage; the sweet spot raises its system-hit chance', () => {
  const low = OCC.railgunDamageFor(0, config.energy);
  assert.strictEqual(low.systemDamage, 32000);
  assert.ok(OCC.railgunDamageFor(3, config.energy).systemDamage > low.systemDamage);
  assert.strictEqual(OCC.railgunSystemChanceFor(0, config.energy), config.energy.railgun.baseSystemChance);
  assert.ok(Math.abs(OCC.railgunSystemChanceFor(1, config.energy) - config.energy.railgun.maxSystemChance) < 1e-9);
});

test('the sweet spot starts at ×1.1, rises toward the middle, and is ×1 just past it', () => {
  const { rampStart, peak } = OCC.sweetSpotRange(config.energy);
  assert.ok(Math.abs(OCC.sweetSpotMultiplier(rampStart, config.energy) - 1.1) < 1e-9);
  const halfway = OCC.sweetSpotMultiplier((rampStart + peak) / 2, config.energy);
  assert.ok(halfway > 1.1 && halfway < 2.5);
  assert.strictEqual(OCC.sweetSpotMultiplier(peak + 0.01, config.energy), 1);
  assert.strictEqual(OCC.sweetSpotMultiplier(rampStart - 0.01, config.energy), 1);
});

test('shield pool added follows 8,000 + 2,750 × energy^0.8', () => {
  assert.strictEqual(OCC.shieldPoolFor(0, config.energy), 8000);
  assert.ok(Math.abs(OCC.shieldPoolFor(3, config.energy) - 14630) < 10);
  assert.ok(Math.abs(OCC.shieldPoolFor(10, config.energy) - 25350) < 10);
});

test('raising a shield adds to the pool, with no cap', () => {
  let shield = null;
  for (let i = 0; i < 6; i++) shield = OCC.raiseShield(shield, 10, config.energy);
  assert.ok(shield.pool > 6 * 25000);
});

test('the shield blocks a fixed share of each hit and pays for it from the pool', () => {
  const shield = OCC.raiseShield(null, 3, config.energy);
  const first = OCC.absorbHit(shield, 9000, 'laser', config.energy);
  const second = OCC.absorbHit(first.shield, 9000, 'laser', config.energy);
  assert.ok(Math.abs(first.blocked - 6300) < 1e-6);
  assert.ok(Math.abs(second.blocked - 6300) < 1e-6);
  assert.ok(Math.abs(first.shield.pool - (shield.pool - 6300)) < 1e-6);
});

test('missiles are blocked at 40% of the laser rate', () => {
  const shield = OCC.raiseShield(null, 3, config.energy);
  assert.ok(Math.abs(OCC.shieldReduction(shield, 'missile', config.energy) - 0.28) < 1e-9);
});

test('a shield that cannot cover the block blocks what it can and breaks', () => {
  const result = OCC.absorbHit({ pool: 2000, fullBlockSeconds: 0 }, 9000, 'laser', config.energy);
  assert.strictEqual(result.blocked, 2000);
  assert.strictEqual(result.shield, null);
});

test('a sweet-spot shield blocks lasers completely for a window, paid from the pool', () => {
  const shield = OCC.raiseShield(null, 3, config.energy, 1);
  assert.strictEqual(shield.fullBlockSeconds, config.energy.shield.fullBlockMaxSeconds);
  const hit = OCC.absorbHit(shield, 9000, 'laser', config.energy);
  assert.strictEqual(hit.blocked, 9000);
  assert.ok(Math.abs(hit.shield.pool - (shield.pool - 9000)) < 1e-6);
  assert.strictEqual(OCC.updateShield(shield, 6).fullBlockSeconds, 0);
});

test('full-block windows add up with no cap', () => {
  const first = OCC.raiseShield(null, 0, config.energy, 1);
  const second = OCC.raiseShield(first, 0, config.energy, 1);
  assert.strictEqual(second.fullBlockSeconds, 2 * config.energy.shield.fullBlockMaxSeconds);
});

test('a raised shield does not expire on its own', () => {
  const combat = withPlayer({ shield: { pool: 10000, fullBlockSeconds: 0 } });
  const quiet = { ...combat, enemy: { ...combat.enemy, systems: Object.fromEntries(Object.entries(combat.enemy.systems).map(([id, system]) => [id, { ...system, chargeTimer: 999 }])) } };
  assert.strictEqual(OCC.updateCombat(quiet, 30, config).state.player.shield.pool, 10000);
});

test('a sweet-spot laser sweeps enemy missiles off the field', () => {
  let state = fresh();
  state = OCC.createMissile(state, { owner: 'enemy', damage: 3500, systemShare: 0, flightSeconds: 3 });
  state = OCC.createMissile(state, { owner: 'enemy', damage: 3500, systemShare: 0, flightSeconds: 3 });
  const peak = OCC.sweetSpotRange(config.energy).peak;
  const { state: after } = OCC.applyEnergyAction(state, 'laser', peak, config);
  assert.strictEqual(after.missiles.filter((missile) => missile.owner === 'enemy').length, 0);
});

test('a drone that shoots down a missile can die in the blast', () => {
  let state = OCC.createMissile(fresh(), { owner: 'enemy', damage: 3500, systemShare: 0, flightSeconds: 3 });
  state = { ...state, drones: [{ id: 99, owner: 'player', fireTimer: 0.001 }] };
  const original = Math.random;
  Math.random = () => 0.1; // aims at missiles, and the blast roll succeeds
  try {
    const events = [];
    const after = OCC.updateDrones(state, 0.01, () => 1, events, 0.5);
    assert.ok(events[0].isShooterDestroyed);
    assert.strictEqual(after.drones.length, 0);
  } finally {
    Math.random = original;
  }
});

test('railgun always damages the hull, even when it misses the system', () => {
  const original = Math.random;
  Math.random = () => 0.999;
  try {
    const { events } = OCC.applyEnergyAction(fresh(), 'railgun', 0.9, config);
    const fire = events.find((event) => event.type === 'playerFire');
    assert.ok(!fire.isSystemHit && fire.hullDamage === OCC.railgunDamageFor(0, config.energy).hullDamage);
  } finally {
    Math.random = original;
  }
});

// --- Deploy -----------------------------------------------------------------

test('holding Deploy longer launches more, each costing one ammo', () => {
  const combat = withPlayer({ ammo: 10 });
  const short = OCC.deployCountFor(combat, 'missile', 0.6, config);
  const long = OCC.deployCountFor(combat, 'missile', 2.1, config);
  assert.ok(long > short);
  const after = OCC.launchDeploy(combat, 'missile', 2.1, config, []);
  assert.strictEqual(after.player.ammo, 10 - long);
  assert.strictEqual(after.missiles.length, long);
});

test('deploying with no ammo launches nothing', () => {
  const events = [];
  const after = OCC.launchDeploy(withPlayer({ ammo: 0 }), 'disruptor', 2, config, events);
  assert.strictEqual(after.disruptors.length, 0);
  assert.strictEqual(events[0].type, 'fireFailed');
});

test('a disruptor that arrives jams a system until it wears out', () => {
  let state = OCC.createDisruptor(fresh(), config.deploy.disruptor);
  state = OCC.updateDisruptors(state, config.deploy.disruptor.flightSeconds + 0.01, []);
  const jammedId = state.disruptors[0].systemId;
  assert.ok(OCC.isSystemDisrupted(state.enemy.systems[jammedId]));
  state = OCC.updateDisruptors(state, config.deploy.disruptor.lifeSeconds, []);
  assert.strictEqual(state.disruptors.length, 0);
  assert.ok(!OCC.isSystemDisrupted(state.enemy.systems[jammedId]));
});

test('an enemy laser shot destroys a disruptor', () => {
  const state = OCC.createDisruptor(fresh(), config.deploy.disruptor);
  assert.strictEqual(OCC.laserDestroysDisruptor(state, []).disruptors.length, 0);
});

// --- Salvage ----------------------------------------------------------------

function holding(id, overrides = {}) {
  return OCC.startHold(withPlayer(overrides), { holdKind: 'salvage', utilityId: id }).state;
}

test('repairing needs materials', () => {
  const state = OCC.updateHold(holding('repair', { hull: 10000, materials: 0 }), 0.1, config, []);
  assert.strictEqual(state.player.hull, 10000);
});

test('a hold stops itself when it runs out of what it needs', () => {
  assert.strictEqual(OCC.holdStopReason(holding('repair', { hull: 10000, materials: 0 }), config), 'no materials');
  assert.strictEqual(OCC.holdStopReason(holding('repair', { materials: 50 }), config), 'hull full');
  assert.strictEqual(OCC.holdStopReason(holding('buildAmmo', { ammo: config.player.maxAmmo, materials: 50 }), config), 'ammo full');
  assert.strictEqual(OCC.holdStopReason(holding('buildAmmo', { ammo: 0, materials: 0 }), config), 'no materials');
  assert.strictEqual(OCC.holdStopReason(holding('collect'), config), null);
});

function deploying(itemId, heldSeconds, overrides = {}) {
  const state = OCC.startHold(withPlayer(overrides), { holdKind: 'deploy', itemId }).state;
  return { ...state, player: { ...state.player, hold: { ...state.player.hold, heldSeconds } } };
}

test('a Deploy hold releases itself once nothing more can be loaded', () => {
  assert.strictEqual(OCC.holdStopReason(deploying('missile', 0, { ammo: 0 }), config), 'no ammo');
  assert.strictEqual(OCC.holdStopReason(deploying('missile', 0, { ammo: 5 }), config), null);
  assert.strictEqual(OCC.holdStopReason(deploying('missile', 1.6, { ammo: 3 }), config), 'out of ammo');
  assert.strictEqual(OCC.holdStopReason(deploying('interceptors', 1.1, { ammo: 9 }), config), 'drones full');
  assert.strictEqual(OCC.holdStopReason(deploying('missile', 10, { ammo: 20 }), config), 'max loaded');
});

test('even the first Deploy item takes time to load', () => {
  assert.strictEqual(OCC.deployCountFor(withPlayer({ ammo: 5 }), 'missile', 0.1, config), 0);
  assert.strictEqual(OCC.deployCountFor(withPlayer({ ammo: 5 }), 'missile', config.deploy.secondsPerItem, config), 1);
});

test('letting go before the first item loads keeps the hold until it launches', () => {
  const early = deploying('missile', 0.1, { ammo: 5 });
  const queued = OCC.queueEarlyRelease(early, config);
  assert.ok(queued.player.hold.isReleaseQueued);
  assert.ok(!OCC.isQueuedReleaseReady(queued, config));
  const loaded = { ...queued, player: { ...queued.player, hold: { ...queued.player.hold, heldSeconds: config.deploy.secondsPerItem } } };
  assert.ok(OCC.isQueuedReleaseReady(loaded, config));
});

test('an early release with no ammo is not queued', () => {
  assert.strictEqual(OCC.queueEarlyRelease(deploying('missile', 0.1, { ammo: 0 }), config), null);
});

test('repairing at full hull spends no materials', () => {
  assert.strictEqual(OCC.updateHold(holding('repair', { materials: 50 }), 0.5, config, []).player.materials, 50);
});

test('holding Ammo spends materials to build ammo', () => {
  let state = holding('buildAmmo', { materials: 100, ammo: 0 });
  for (let i = 0; i < 20; i++) state = OCC.updateHold(state, 0.1, config, []);
  assert.ok(state.player.ammo >= 1 && state.player.materials < 100);
});

test('uncollected materials drift away after their lifetime', () => {
  let state = OCC.spawnMaterials(fresh(), { x: 360, y: 500, value: 3 });
  const events = [];
  state = OCC.updatePickups(state, config.materials.driftLifeSeconds + 0.1, { isCollecting: false }, config, events);
  assert.strictEqual(state.pickups.length, 0);
  assert.strictEqual(events[0].type, 'materialsLost');
});

test('holding Collect pulls materials into the ship', () => {
  let state = OCC.spawnMaterials(fresh(), { x: 360, y: 500, value: 3 });
  const before = state.player.materials;
  for (let i = 0; i < 60; i++) state = OCC.updatePickups(state, 1 / 30, { isCollecting: true }, config, []);
  assert.strictEqual(state.player.materials, before + 3);
});

// --- Upgrades ---------------------------------------------------------------

test('an upgrade meter fills while you are away from that menu and pauses inside it', () => {
  const upgrades = OCC.updateUpgradeMeters(OCC.createUpgrades(), 10, OCC.ENERGY_WHEEL, config.upgrades, []);
  assert.strictEqual(upgrades.meters.energy, 0);
  assert.strictEqual(upgrades.meters.deploy, 10);
});

test('taking an upgrade empties that menu\'s meter and records it', () => {
  const combat = fresh();
  const { state } = OCC.takeUpgrade(combat, OCC.DEPLOY_WHEEL, config);
  assert.strictEqual(state.upgrades.meters.deploy, 0);
  assert.deepStrictEqual(state.upgrades.taken, [combat.upgrades.offers.deploy]);
});

test('a dial speed upgrade makes that wheel faster and leaves the base config alone', () => {
  const upgraded = OCC.applyUpgrades(config, ['speed.energy']);
  assert.ok(upgraded.wheel.secondsPerLapByWheel.energy < config.wheel.secondsPerLapByWheel.energy);
  assert.strictEqual(config.wheel.secondsPerLapByWheel.energy, 3.6);
});

// --- Enemy ------------------------------------------------------------------

test('a destroyed system goes offline and the overflow spills onto the hull', () => {
  const combat = fresh();
  const fragile = { ...combat.enemy, systems: { ...combat.enemy.systems, laser: { ...combat.enemy.systems.laser, hp: 100 } } };
  const result = OCC.damageEnemy(fragile, { hullDamage: 0, systemDamage: 1100 }, config.enemy, []);
  assert.ok(!OCC.isSystemOnline(result.enemy.systems.laser));
  assert.strictEqual(result.enemy.hull, combat.enemy.hull - 1000);
});

test('an interceptor drone with no targets hits the hull', () => {
  const withDrone = { ...fresh(), drones: [{ id: 99, owner: 'player', fireTimer: 0.001 }] };
  const events = [];
  OCC.updateDrones(withDrone, 0.01, () => 1, events);
  assert.strictEqual(events[0].targetKind, 'hull');
});

test('run log reports damage the enemy prevented by intercepting your missiles', () => {
  let runLog = OCC.createRunLog();
  runLog = OCC.recordRunEntry(runLog, 1, { type: 'droneShot', owner: 'enemy', droneId: 1, targetKind: 'missile', targetId: 2, missileDamage: 50000 });
  const text = OCC.formatRunLog(runLog, { ...fresh(), outcome: 'lost', elapsed: 2 }, { config });
  assert.match(text, /Enemy prevented \(intercepts\):\s+50,000/);
});

test('the enemy interceptor bay launches two drones at a time', () => {
  const combat = fresh();
  const bay = { ...combat.enemy.systems.interceptor, chargeTimer: 0.01 };
  const ready = { ...combat, enemy: { ...combat.enemy, systems: { ...combat.enemy.systems, interceptor: bay } } };
  const { state } = OCC.updateCombat(ready, 0.02, config);
  assert.strictEqual(state.drones.filter((drone) => drone.owner === 'enemy').length, 2);
});

test('run log clock never shows 60 seconds', () => {
  let runLog = OCC.createRunLog();
  runLog = OCC.recordRunEntry(runLog, 119.96, { type: 'won' });
  const text = OCC.formatRunLog(runLog, { ...fresh(), outcome: 'won', elapsed: 120 }, { config });
  assert.match(text, /2:00\.0  ENEMY DESTROYED/);
});

test('every upgrade in every pool changes only existing numbers and keeps them valid', () => {
  const numbersOf = (node, path = '') => (typeof node === 'number' ? [[path, node]]
    : (node && typeof node === 'object' ? Object.entries(node).flatMap(([key, child]) => numbersOf(child, `${path}.${key}`)) : []));
  const basePaths = new Set(numbersOf(config).map(([path]) => path));
  OCC.ALL_UPGRADE_IDS.forEach((upgradeId) => {
    const numbers = numbersOf(OCC.applyUpgrades(config, [upgradeId]));
    numbers.forEach(([path, value]) => {
      assert.ok(Number.isFinite(value), `${upgradeId} made ${path} = ${value}`);
      assert.ok(basePaths.has(path), `${upgradeId} added unknown setting ${path}`);
    });
  });
});

test('slot previews come from the same rules the actions use', () => {
  const combat = withPlayer({ energy: 4 });
  const preview = OCC.energyPreview(combat, config.energy);
  const { events } = OCC.applyEnergyAction(combat, 'laser', 0.9, config);
  const fire = events.find((event) => event.type === 'playerFire');
  assert.strictEqual(preview.laser.damage, fire.damage);
});

test('a perfect sweet-spot tap is flagged by the game, not guessed by the UI', () => {
  const peak = OCC.sweetSpotRange(config.energy).peak;
  const { events } = OCC.applyEnergyAction(withPlayer({ energy: 4 }), 'laser', peak - 0.001, config);
  assert.ok(events.find((event) => event.type === 'energySpent').isPerfect);
});

test('the Deploy preview reports when nothing more can load', () => {
  const held = deploying('missile', 1.6, { ammo: 3 });
  const preview = OCC.deployPreview(held, config);
  assert.strictEqual(preview.count, 3);
  assert.ok(preview.isAtLimit);
});

test('Salvage slots report why they are blocked', () => {
  assert.strictEqual(OCC.salvageBlockedReason(withPlayer({ ammo: config.player.maxAmmo }), 'buildAmmo', config), 'ammo full');
  assert.strictEqual(OCC.salvageBlockedReason(withPlayer({ hull: 100, materials: 0 }), 'repair', config), 'no materials');
  assert.strictEqual(OCC.salvageBlockedReason(withPlayer({ hull: 100, materials: 50 }), 'repair', config), null);
});

// --- Tutorial ---------------------------------------------------------------

require('../js/app/tutorial.js');

function tutorialAt(label) {
  return { ...OCC.createTutorial(), stepIndex: OCC.TUTORIAL_STEPS.findIndex((step) => step.label === label) };
}

test('the tutorial starts on an info step and ends after its last step', () => {
  let tutorial = OCC.createTutorial();
  assert.ok(OCC.isTutorialInfoStep(tutorial));
  for (let i = 1; i < OCC.TUTORIAL_STEPS.length; i++) tutorial = OCC.advanceTutorial(tutorial);
  assert.strictEqual(OCC.advanceTutorial(tutorial), null);
});

test('an action step completes only when the player does that action', () => {
  const tutorial = tutorialAt('FIRE THE LASER');
  const laser = [{ type: 'playerFire', weaponId: 'laser' }];
  const railgun = [{ type: 'playerFire', weaponId: 'railgun' }];
  assert.ok(OCC.isTutorialActionDone(tutorial, laser, fresh(), OCC.createNav()));
  assert.ok(!OCC.isTutorialActionDone(tutorial, railgun, fresh(), OCC.createNav()));
});

test('the store-energy step completes from game state, whatever events arrive', () => {
  const tutorial = tutorialAt('STORE 2 ENERGY');
  assert.ok(!OCC.isTutorialActionDone(tutorial, [], withPlayer({ energy: 1 }), OCC.createNav()));
  assert.ok(OCC.isTutorialActionDone(tutorial, [], withPlayer({ energy: 2 }), OCC.createNav()));
});

test('holding long enough on an info step reaches full skip progress', () => {
  const pressed = { ...OCC.createTutorial(), pressedAt: 10 };
  assert.ok(OCC.tutorialSkipProgress(pressed, 10.2) < 1);
  assert.strictEqual(OCC.tutorialSkipProgress(pressed, 10 + OCC.TUTORIAL.skipHoldSeconds), 1);
});

test('blocked browser storage means the tutorial shows instead of crashing', () => {
  assert.strictEqual(OCC.isTutorialDone(), false); // node has no localStorage
});

test('a go-into step completes once the dial is in that menu', () => {
  const tutorial = tutorialAt('GO INTO DEPLOY');
  assert.ok(!OCC.isTutorialActionDone(tutorial, [], fresh(), OCC.createNav()));
  assert.ok(OCC.isTutorialActionDone(tutorial, [], fresh(), { ...OCC.createNav(), wheelId: 'deploy' }));
});

test('opening the wrong menu during a go-into step triggers a correction', () => {
  const tutorial = tutorialAt('GO INTO ENERGY');
  const detour = OCC.tutorialMistake(tutorial, [], fresh(), { ...OCC.createNav(), wheelId: 'deploy' });
  assert.strictEqual(detour.label, "THAT'S DEPLOY");
  assert.ok(OCC.isTutorialInfoStep(OCC.withTutorialDetour(tutorial, detour)));
});

test('the right menu is not a mistake', () => {
  assert.strictEqual(OCC.tutorialMistake(tutorialAt('GO INTO ENERGY'), [], fresh(), { ...OCC.createNav(), wheelId: 'energy' }), null);
});

test('opening any menu while storing energy is a mistake', () => {
  const detour = OCC.tutorialMistake(tutorialAt('STORE 2 ENERGY'), [], fresh(), { ...OCC.createNav(), wheelId: 'energy' });
  assert.strictEqual(detour.mistake, 'wrongMenu');
});

test('tapping through a correction returns to the same step', () => {
  const tutorial = tutorialAt('GO INTO ENERGY');
  const corrected = OCC.withTutorialDetour(tutorial, { kind: 'info', label: 'X', body: [] });
  const back = OCC.advanceTutorial(corrected);
  assert.strictEqual(back.stepIndex, tutorial.stepIndex);
  assert.strictEqual(back.detour, null);
});

test('letting go of Collect before materials arrive explains to hold longer', () => {
  const tutorial = tutorialAt('COLLECT MATERIALS');
  const withPickups = OCC.spawnMaterials(fresh(), { x: 360, y: 200, value: 4 });
  const events = [{ type: 'holdEnd', id: 'collect', collected: 0 }];
  assert.strictEqual(OCC.tutorialMistake(tutorial, events, withPickups, OCC.createNav()).label, 'HOLD LONGER');
  assert.ok(!OCC.isTutorialActionDone(tutorial, events, withPickups, OCC.createNav()));
});

test('the Collect step completes when materials reach the ship', () => {
  const events = [{ type: 'holdEnd', id: 'collect', collected: 3 }];
  assert.ok(OCC.isTutorialActionDone(tutorialAt('COLLECT MATERIALS'), events, fresh(), OCC.createNav()));
});

// --- Readability pass -------------------------------------------------------

test('the first countdown is 10 s longer, the second 5 s, then normal', () => {
  const { chargeSeconds } = config.enemy.systems.laser;
  let combat = fresh();
  assert.strictEqual(combat.enemy.systems.laser.chargeTimer, chargeSeconds + 10);
  combat = OCC.updateCombat(combat, chargeSeconds + 10 + 0.01, config).state;
  assert.strictEqual(combat.enemy.systems.laser.chargeDuration, chargeSeconds + 5);
  combat = OCC.updateCombat(combat, chargeSeconds + 5, config).state;
  assert.strictEqual(combat.enemy.systems.laser.chargeDuration, chargeSeconds);
});

test('held offline during the tutorial, the enemy does not charge', () => {
  const held = OCC.holdEnemyFire(fresh());
  const later = OCC.updateCombat(held, 60, config).state;
  assert.strictEqual(later.enemy.systems.laser.chargeTimer, held.enemy.systems.laser.chargeTimer);
  const { state, events } = OCC.releaseEnemyFire(later);
  assert.ok(!state.enemy.isHoldingFire && events[0].type === 'enemyOnline');
});

test('runs start with a 16,000 shield', () => {
  assert.strictEqual(fresh().player.shield.pool, 16000);
});

test('topping up the shield raises a small pool but never lowers a big one', () => {
  assert.strictEqual(OCC.topUpShield({ pool: 3000, fullBlockSeconds: 0 }, 16000).pool, 16000);
  assert.strictEqual(OCC.topUpShield({ pool: 40000, fullBlockSeconds: 0 }, 16000).pool, 40000);
  assert.strictEqual(OCC.topUpShield(null, 16000).pool, 16000);
});

// --- Player statistics ------------------------------------------------------

require('../js/game/player-stats.js');

test('player statistics total the damage dealt and pick out the biggest hit', () => {
  let runLog = OCC.createRunLog();
  runLog = OCC.recordRunEntry(runLog, 1, { type: 'playerFire', weaponId: 'laser', hullDamage: 12000 });
  runLog = OCC.recordRunEntry(runLog, 2, { type: 'missileImpact', owner: 'player', hullDamage: 50000 });
  runLog = OCC.recordRunEntry(runLog, 3, { type: 'droneShot', owner: 'player', targetKind: 'hull', damage: 2500 });
  const stats = OCC.playerStats(runLog, { ...fresh(), outcome: 'lost', elapsed: 90 }, config);
  const row = (id) => stats.rows.find((candidate) => candidate.id === id).value;
  assert.strictEqual(row('damageDealt'), 64500);
  assert.strictEqual(row('biggestHit'), 50000);
  assert.strictEqual(stats.isWin, false);
});

test('player statistics count shield blocks and missiles stopped', () => {
  let runLog = OCC.createRunLog();
  runLog = OCC.recordRunEntry(runLog, 1, { type: 'enemyLaserHit', rawDamage: 9000, damage: 2700, prevented: 6300 });
  runLog = OCC.recordRunEntry(runLog, 2, { type: 'droneShot', owner: 'player', targetKind: 'missile' });
  runLog = OCC.recordRunEntry(runLog, 3, { type: 'laserSweep', targetKind: 'missile' });
  const stats = OCC.playerStats(runLog, { ...fresh(), outcome: 'won', elapsed: 200 }, config);
  const row = (id) => stats.rows.find((candidate) => candidate.id === id).value;
  assert.strictEqual(row('damageBlocked'), 6300);
  assert.strictEqual(row('damageTaken'), 2700);
  assert.strictEqual(row('missilesStopped'), 2);
});
