// Missiles in flight and interceptor drones for both sides.
window.OCC = window.OCC || {};

const OPPONENT = { player: 'enemy', enemy: 'player' };

OCC.createMissile = function createMissile(state, { owner, damage, systemShare, flightSeconds, isSweetSpot }) {
  const missile = { id: state.nextId, owner, damage, systemShare, flightSeconds, isSweetSpot, age: 0, lane: Math.random() };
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

// Each shot: 50% aims at the opponent's missiles, 50% at the opponent's drones; with no such target it hits the hull.
function resolveDroneShot(state, drone) {
  const opponent = OPPONENT[drone.owner];
  const isAimingAtMissiles = Math.random() < 0.5;
  if (isAimingAtMissiles) {
    const target = mostAdvanced(state.missiles.filter((missile) => missile.owner === opponent));
    if (target) {
      const missiles = state.missiles.filter((missile) => missile.id !== target.id);
      return { state: { ...state, missiles }, shot: { targetKind: 'missile', targetId: target.id, missileDamage: target.damage } };
    }
  } else {
    const target = state.drones.find((other) => other.owner === opponent);
    if (target) {
      const drones = state.drones.filter((other) => other.id !== target.id);
      return { state: { ...state, drones }, shot: { targetKind: 'drone', targetId: target.id } };
    }
  }
  return { state, shot: { targetKind: 'hull' } };
}

// Ticks every drone; a drone that was shot down earlier in the same tick doesn't fire.
OCC.updateDrones = function updateDrones(state, dt, fireIntervalFor, events) {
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
    const result = resolveDroneShot(next, reloaded);
    next = result.state;
    events.push({ type: 'droneShot', owner: drone.owner, droneId: drone.id, ...result.shot });
  });
  return next;
};
