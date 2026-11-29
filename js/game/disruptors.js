// Disruptors: player ordnance that flies to the enemy, latches onto a random live system and jams it while it lasts.
// They wear out over time; enemy interceptors shoot them and every enemy laser shot destroys one.
window.OCC = window.OCC || {};

const DISRUPTOR_PATH = { fromY: 960, toY: 170 };

OCC.disruptorPosition = function disruptorPosition(disruptor) {
  const x = OCC.missileLaneX(disruptor.lane);
  if (disruptor.systemId) return { x, y: DISRUPTOR_PATH.toY };
  const progress = Math.min(1, disruptor.age / disruptor.flightSeconds);
  return { x, y: DISRUPTOR_PATH.fromY + (DISRUPTOR_PATH.toY - DISRUPTOR_PATH.fromY) * progress };
};

OCC.createDisruptor = function createDisruptor(state, disruptorConfig) {
  const disruptor = {
    id: state.nextId, age: 0, lane: Math.random(), flightSeconds: disruptorConfig.flightSeconds,
    lifeSeconds: disruptorConfig.lifeSeconds, life: disruptorConfig.lifeSeconds, systemId: null,
  };
  return { ...state, nextId: state.nextId + 1, disruptors: [...state.disruptors, disruptor] };
};

OCC.removeDisruptor = function removeDisruptor(state, disruptorId) {
  return { ...state, disruptors: state.disruptors.filter((disruptor) => disruptor.id !== disruptorId) };
};

function latch(disruptor, enemy, events) {
  const targets = OCC.ENEMY_SYSTEMS.filter((systemId) => OCC.isSystemOnline(enemy.systems[systemId]));
  if (targets.length === 0) {
    events.push({ type: 'disruptorFizzled', disruptorId: disruptor.id });
    return null;
  }
  const systemId = targets[Math.floor(Math.random() * targets.length)];
  events.push({ type: 'disruptorLatched', disruptorId: disruptor.id, systemId });
  return { ...disruptor, systemId };
}

// Flight → latch on arrival → wear out. A disruptor on a system that goes offline falls off.
function advanceDisruptor(disruptor, dt, enemy, events) {
  const aged = { ...disruptor, age: disruptor.age + dt };
  if (!aged.systemId) return aged.age >= aged.flightSeconds ? latch(aged, enemy, events) : aged;
  const life = aged.life - dt;
  if (life <= 0 || !OCC.isSystemOnline(enemy.systems[aged.systemId])) {
    events.push({ type: 'disruptorExpired', disruptorId: aged.id, systemId: aged.systemId });
    return null;
  }
  return { ...aged, life };
}

// Jam state lives on the systems so enemy.js can pause them: disruptedTimer = longest remaining disruptor life.
function applyJams(enemy, disruptors) {
  const systems = { ...enemy.systems };
  OCC.ENEMY_SYSTEMS.forEach((systemId) => {
    const lives = disruptors.filter((disruptor) => disruptor.systemId === systemId).map((disruptor) => disruptor.life);
    systems[systemId] = { ...systems[systemId], disruptedTimer: lives.length ? Math.max(...lives) : 0 };
  });
  return { ...enemy, systems };
}

OCC.updateDisruptors = function updateDisruptors(state, dt, events) {
  const disruptors = state.disruptors.map((disruptor) => advanceDisruptor(disruptor, dt, state.enemy, events)).filter(Boolean);
  return { ...state, disruptors, enemy: applyJams(state.enemy, disruptors) };
};

// Every enemy laser shot also destroys one disruptor (the oldest).
OCC.laserDestroysDisruptor = function laserDestroysDisruptor(state, events) {
  const target = state.disruptors[0];
  if (!target) return state;
  events.push({ type: 'disruptorDestroyed', disruptorId: target.id, by: 'laser', ...OCC.disruptorPosition(target) });
  return OCC.removeDisruptor(state, target.id);
};
