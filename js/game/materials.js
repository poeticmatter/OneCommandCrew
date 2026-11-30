// Collectable materials: spawned from hits and wrecks, drift away unless tractored in by Salvage → Collect.
window.OCC = window.OCC || {};

const MAX_CHUNKS_PER_DROP = 6;
const DRIFT_SPEED = 60;
const SCATTER_SPEED = 220;
const SCATTER_DAMPING_PER_SECOND = 2.5;
const OFFSCREEN_MARGIN = 60;

// Converts damage into a whole number of materials; the fractional part is a chance of one more.
OCC.materialsFromDamage = function materialsFromDamage(damage, damagePerMaterial) {
  const exact = damage / damagePerMaterial;
  return Math.floor(exact) + (Math.random() < exact % 1 ? 1 : 0);
};

OCC.spawnMaterials = function spawnMaterials(state, { x, y, value }) {
  if (value <= 0) return state;
  const chunkCount = Math.min(value, MAX_CHUNKS_PER_DROP);
  const pickups = [...state.pickups];
  let { nextId } = state;
  for (let i = 0; i < chunkCount; i++) {
    const chunkValue = Math.floor(value / chunkCount) + (i < value % chunkCount ? 1 : 0);
    const angle = Math.random() * Math.PI * 2;
    pickups.push({
      id: nextId, x, y, value: chunkValue, age: 0, isPulled: false,
      vx: Math.cos(angle) * SCATTER_SPEED, vy: Math.sin(angle) * SCATTER_SPEED,
      driftX: (Math.random() < 0.5 ? -1 : 1) * DRIFT_SPEED * (0.5 + Math.random()),
      driftY: (Math.random() - 0.3) * DRIFT_SPEED,
    });
    nextId += 1;
  }
  return { ...state, pickups, nextId };
};

function pullToward(pickup, target, dt, { pullSpeed, pullAcceleration }) {
  const dx = target.x - pickup.x;
  const dy = target.y - pickup.y;
  const distance = Math.hypot(dx, dy) || 1;
  const speed = Math.min(pullSpeed, Math.hypot(pickup.vx, pickup.vy) + pullAcceleration * dt);
  const vx = (dx / distance) * speed;
  const vy = (dy / distance) * speed;
  return { ...pickup, isPulled: true, vx, vy, x: pickup.x + vx * dt, y: pickup.y + vy * dt };
}

function drift(pickup, dt) {
  const damping = Math.max(0, 1 - SCATTER_DAMPING_PER_SECOND * dt);
  const vx = pickup.vx * damping;
  const vy = pickup.vy * damping;
  return { ...pickup, isPulled: false, vx, vy, x: pickup.x + (vx + pickup.driftX) * dt, y: pickup.y + (vy + pickup.driftY) * dt };
}

// Seconds before an uncollected pickup drifts away (it can also leave the screen earlier).
OCC.pickupLifeLeft = function pickupLifeLeft(pickup, config) {
  return config.materials.driftLifeSeconds - pickup.age;
};

function isGone(pickup, lifeSeconds, canvas) {
  const isOffscreen = pickup.x < -OFFSCREEN_MARGIN || pickup.x > canvas.width + OFFSCREEN_MARGIN
    || pickup.y < -OFFSCREEN_MARGIN || pickup.y > canvas.height + OFFSCREEN_MARGIN;
  return pickup.age >= lifeSeconds || isOffscreen;
}

// isCollecting: Utility → Collect is being held. Emits aggregated 'materialsCollected' / 'materialsLost'.
OCC.updatePickups = function updatePickups(state, dt, { isCollecting }, config, events) {
  const target = OCC.WORLD.playerShip;
  const collectConfig = config.salvage.collect;
  let collected = 0;
  let lost = 0;
  const pickups = [];
  state.pickups.forEach((pickup) => {
    const aged = { ...pickup, age: pickup.age + dt };
    const moved = isCollecting ? pullToward(aged, target, dt, collectConfig) : drift(aged, dt);
    if (Math.hypot(target.x - moved.x, target.y - moved.y) <= collectConfig.pickupRadius && isCollecting) {
      collected += moved.value;
    } else if (!isCollecting && isGone(moved, config.materials.driftLifeSeconds, config.canvas)) {
      lost += moved.value;
    } else {
      pickups.push(moved);
    }
  });
  if (collected > 0) events.push({ type: 'materialsCollected', value: collected });
  if (lost > 0) events.push({ type: 'materialsLost', value: lost });
  const materials = state.player.materials + collected;
  return { ...state, pickups, player: { ...state.player, materials } };
};
