// Transient juice: screen shake, number pops, shots, particles, flashes, slot punches.
window.OCC = window.OCC || {};

const MAX_TRAUMA = 1;
const TRAUMA_DECAY_PER_SECOND = 1.6;
const MAX_SHAKE_PIXELS = 28;

OCC.createEffects = function createEffects() {
  return { trauma: 0, pops: [], shots: [], particles: [], flashes: [], slotPunch: 0, wheelPunch: 0 };
};

OCC.addShake = function addShake(effects, amount) {
  effects.trauma = Math.min(MAX_TRAUMA, effects.trauma + amount);
};

OCC.addPop = function addPop(effects, { x, y, text, color, size }) {
  effects.pops.push({ x, y, text, color, size, age: 0, life: 1.1, driftX: (Math.random() - 0.5) * 80 });
};

OCC.addFlash = function addFlash(effects, color, strength) {
  effects.flashes.push({ color, strength, age: 0, life: 0.35 });
};

OCC.addShot = function addShot(effects, { from, to, color, width, travelSeconds, onArrive }) {
  effects.shots.push({ from, to, color, width, travelSeconds, onArrive, age: 0, hasArrived: false });
};

OCC.addBurst = function addBurst(effects, { x, y, color, count, speed }) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const velocity = speed * (0.3 + Math.random() * 0.7);
    effects.particles.push({
      x, y, color, vx: Math.cos(angle) * velocity, vy: Math.sin(angle) * velocity,
      age: 0, life: 0.4 + Math.random() * 0.4, size: 3 + Math.random() * 5,
    });
  }
};

// Effects are a render-side scratchpad that is mutated in place every frame; game rules never read it.
OCC.updateEffects = function updateEffects(effects, dt) {
  effects.trauma = Math.max(0, effects.trauma - TRAUMA_DECAY_PER_SECOND * dt);
  effects.slotPunch = Math.max(0, effects.slotPunch - dt * 6);
  effects.wheelPunch = Math.max(0, effects.wheelPunch - dt * 4);

  effects.pops.forEach((pop) => { pop.age += dt; });
  effects.pops = effects.pops.filter((pop) => pop.age < pop.life);

  effects.flashes.forEach((flash) => { flash.age += dt; });
  effects.flashes = effects.flashes.filter((flash) => flash.age < flash.life);

  effects.particles.forEach((particle) => {
    particle.age += dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.92;
    particle.vy *= 0.92;
  });
  effects.particles = effects.particles.filter((particle) => particle.age < particle.life);

  effects.shots.forEach((shot) => {
    shot.age += dt;
    if (!shot.hasArrived && shot.age >= shot.travelSeconds) {
      shot.hasArrived = true;
      shot.onArrive();
    }
  });
  effects.shots = effects.shots.filter((shot) => shot.age < shot.travelSeconds + 0.15);
};

OCC.shakeOffset = function shakeOffset(effects) {
  const magnitude = effects.trauma * effects.trauma * MAX_SHAKE_PIXELS;
  return { x: (Math.random() * 2 - 1) * magnitude, y: (Math.random() * 2 - 1) * magnitude };
};
