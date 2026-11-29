// Missiles in flight and interceptor drones for both sides (disruptors are in disruptors.js).
window.OCC = window.OCC || {};

const OPPONENT = { player: 'enemy', enemy: 'player' };

// World positions (720×1280 design space). Game rules use them for drops and tractor pulls; rendering draws them.
OCC.WORLD = {
  playerDroneY: 985,
  enemyDroneY: 300,
  playerShip: { x: 360, y: 1100 },
  enemyHullTop: { y: 90, left: 200, right: 520 },
};

const DRONE_SPACING = 70;
const MISSILE_LANE_LEFT = 170;
const MISSILE_LANE_WIDTH = 380;
const MISSILE_PATH = {
  player: { fromY: 960, toY: 100 },
  enemy: { fromY: 320, toY: 1090 },
};
OCC.dronePosition = function dronePosition(combat, droneId) {
  const drone = combat.drones.find((candidate) => candidate.id === droneId);
  if (!drone) return null;
  const squad = combat.drones.filter((candidate) => candidate.owner === drone.owner);
  const index = squad.findIndex((candidate) => candidate.id === droneId);
  const y = drone.owner === 'player' ? OCC.WORLD.playerDroneY : OCC.WORLD.enemyDroneY;
  return { x: 360 + (index - (squad.length - 1) / 2) * DRONE_SPACING, y };
};

OCC.missileLaneX = function missileLaneX(lane) {
  return MISSILE_LANE_LEFT + lane * MISSILE_LANE_WIDTH;
};

OCC.missilePosition = function missilePosition(missile) {
  const path = MISSILE_PATH[missile.owner];
  const progress = Math.min(1, missile.age / missile.flightSeconds);
  // Ease-in so missiles accelerate toward the target.
  const eased = progress * progress;
  return { x: OCC.missileLaneX(missile.lane), y: path.fromY + (path.toY - path.fromY) * eased };
};


OCC.createMissile = function createMissile(state, { owner, damage, systemShare, flightSeconds }) {
  const missile = { id: state.nextId, owner, damage, systemShare, flightSeconds, age: 0, lane: Math.random() };
  return { ...state, nextId: state.nextId + 1, missiles: [...state.missiles, missile] };
};

OCC.createDrones = function createDrones(state, { owner, count, maxActive, fireIntervalSeconds }) {
  const activeCount = state.drones.filter((drone) => drone.owner === owner).length;
  const deployCount = Math.max(0, Math.min(count, maxActive - activeCount));
  const drones = [...state.drones];
  let { nextId } = state;
  for (let i = 0; i < deployCount; i++) {
    // Stagger first shots so a squad doesn't fire in lockstep.
    drones.push({ id: nextId, owner, fireTimer: fireIntervalSeconds * (0.5 + Math.random() * 0.5) });
    nextId += 1;
  }
  return { state: { ...state, drones, nextId }, deployCount };
};

// Advances missiles; returns arrivals separately so combat.js applies their damage.
OCC.advanceMissiles = function advanceMissiles(missiles, dt) {
  const moved = missiles.map((missile) => ({ ...missile, age: missile.age + dt }));
  return {
    inFlight: moved.filter((missile) => missile.age < missile.flightSeconds),
    arrived: moved.filter((missile) => missile.age >= missile.flightSeconds),
  };
};

// The missile closest to impact is the most urgent one to shoot down.
function mostAdvanced(missiles) {
  return missiles.reduce((best, missile) => (
    !best || missile.age / missile.flightSeconds > best.age / best.flightSeconds ? missile : best
  ), null);
}

// What each side's drones can aim at. Each shot picks one kind at random (equal odds);
// if the opponent has none of that kind, the shot hits the hull instead.
const DRONE_TARGET_KINDS = { player: ['missile', 'drone'], enemy: ['missile', 'drone', 'disruptor'] };

function shootMissile(state, opponent) {
  const target = mostAdvanced(state.missiles.filter((missile) => missile.owner === opponent));
  if (!target) return null;
  const missiles = state.missiles.filter((missile) => missile.id !== target.id);
  return { state: { ...state, missiles }, shot: { targetKind: 'missile', targetId: target.id, missileDamage: target.damage, ...OCC.missilePosition(target) } };
}

function shootDrone(state, opponent) {
  const target = state.drones.find((other) => other.owner === opponent);
  if (!target) return null;
  const position = OCC.dronePosition(state, target.id);
  const drones = state.drones.filter((other) => other.id !== target.id);
  return { state: { ...state, drones }, shot: { targetKind: 'drone', targetId: target.id, ...position } };
}

function shootDisruptor(state) {
  const target = state.disruptors[0];
  if (!target) return null;
  const position = OCC.disruptorPosition(target);
  return { state: OCC.removeDisruptor(state, target.id), shot: { targetKind: 'disruptor', targetId: target.id, ...position } };
}

const SHOOTERS = { missile: shootMissile, drone: shootDrone, disruptor: shootDisruptor };

// blastDeathChance: chance a player drone dies in the blast of a missile it shoots down.
function resolveDroneShot(state, drone, blastDeathChance) {
  const kinds = DRONE_TARGET_KINDS[drone.owner];
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  const result = SHOOTERS[kind](state, OPPONENT[drone.owner]) || { state, shot: { targetKind: 'hull' } };
  const isBlastDeath = drone.owner === 'player' && result.shot.targetKind === 'missile' && Math.random() < blastDeathChance;
  if (!isBlastDeath) return result;
  const drones = result.state.drones.filter((candidate) => candidate.id !== drone.id);
  return { state: { ...result.state, drones }, shot: { ...result.shot, isShooterDestroyed: true } };
}

// Ticks every drone; a drone that was shot down earlier in the same tick doesn't fire.
OCC.updateDrones = function updateDrones(state, dt, fireIntervalFor, events, blastDeathChance = 0) {
  let next = state;
  state.drones.forEach((drone) => {
    const current = next.drones.find((candidate) => candidate.id === drone.id);
    if (!current) return;
    const fireTimer = current.fireTimer - dt;
    if (fireTimer > 0) {
      next = { ...next, drones: next.drones.map((candidate) => (candidate.id === drone.id ? { ...candidate, fireTimer } : candidate)) };
      return;
    }
    const reloaded = { ...current, fireTimer: fireTimer + fireIntervalFor(drone.owner) };
    next = { ...next, drones: next.drones.map((candidate) => (candidate.id === drone.id ? reloaded : candidate)) };
    const result = resolveDroneShot(next, reloaded, blastDeathChance);
    next = result.state;
    events.push({ type: 'droneShot', owner: drone.owner, droneId: drone.id, ...result.shot });
  });
  return next;
};
