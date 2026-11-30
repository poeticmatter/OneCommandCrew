// Transient juice: screen shake, pops, shots, beams, shockwave rings, recoil, hit flashes, and detent sparks.
(() => {
  window.OCC = window.OCC || {};

  const MAX_TRAUMA = 1;
  const TRAUMA_DECAY_PER_SECOND = 1.6;
  const MAX_SHAKE_PIXELS = 28;
  const MAX_NEEDLE_TRAIL = 10;

  OCC.createEffects = function createEffects() {
    return {
      trauma: 0,
      pops: [],
      shots: [],
      particles: [],
      flashes: [],
      rings: [],
      beams: [],
      needleTrail: [],
      slotPunch: 0,
      wheelPunch: 0,
      wheelTransition: 0,
      enemyHitFlash: 0,
      enemyRecoil: 0,
      playerHitFlash: 0,
      playerRecoil: 0,
      shieldPulse: 0,
      sweetSpotFlash: 0,
      detentFlash: 0,
      detentAngle: 0,
      systemHitFlash: { laser: 0, missile: 0, interceptor: 0 },
      repairGlow: 0,
      tractorPulse: 0,
    };
  };

  OCC.addShake = function addShake(effects, amount) {
    effects.trauma = Math.min(MAX_TRAUMA, effects.trauma + amount);
  };

  OCC.addPop = function addPop(effects, { x, y, text, color, size, icon = null, alpha = 1 }) {
    effects.pops.push({
      x, y, text, color, size, icon, alpha,
      age: 0, life: 1.15, driftX: (Math.random() - 0.5) * 64,
    });
  };

  // The one way to pop a number or word: color by meaning (dealt / taken / gain / info),
  // size and opacity by importance (faint / minor / normal / major). See THEME.numbers.
  OCC.popNumber = function popNumber(effects, { x, y, text, meaning, importance = 'normal', icon = null }) {
    const numbers = OCC.THEME.numbers;
    if (!numbers.colors[meaning]) throw new Error(`Unknown popup meaning "${meaning}"`);
    OCC.addPop(effects, {
      x, y, text, icon,
      color: numbers.colors[meaning], size: numbers.sizes[importance], alpha: numbers.alphas[importance],
    });
  };

  OCC.addFlash = function addFlash(effects, color, strength) {
    effects.flashes.push({ color, strength, age: 0, life: 0.35 });
  };

  OCC.addRing = function addRing(effects, { x, y, maxRadius = 80, color = '#ffffff', width = 5, life = 0.4 }) {
    effects.rings.push({ x, y, maxRadius, color, width, life, age: 0 });
  };

  OCC.addBeam = function addBeam(effects, { from, to, color, width = 14, life = 0.28, style = 'laser' }) {
    effects.beams.push({ from, to, color, width, life, style, age: 0 });
  };

  OCC.addShot = function addShot(effects, { from, to, color, width, travelSeconds, onArrive }) {
    effects.shots.push({ from, to, color, width, travelSeconds, onArrive, age: 0, hasArrived: false });
  };

  OCC.addBurst = function addBurst(effects, {
    x, y, color, count, speed, isSpark = false, angle = null, spread = Math.PI * 2,
  }) {
    for (let i = 0; i < count; i++) {
      const dir = angle === null
        ? Math.random() * Math.PI * 2
        : angle + (Math.random() - 0.5) * spread;
      const velocity = speed * (0.3 + Math.random() * 0.75);
      effects.particles.push({
        x, y, color,
        vx: Math.cos(dir) * velocity,
        vy: Math.sin(dir) * velocity,
        age: 0,
        life: (isSpark ? 0.25 : 0.38) + Math.random() * 0.38,
        size: isSpark ? (2 + Math.random() * 3) : (3 + Math.random() * 5),
        isSpark,
      });
    }
  };

  OCC.triggerWheelTransition = function triggerWheelTransition(effects) {
    if (!effects) return;
    effects.wheelTransition = 1;
    effects.wheelPunch = 1;
  };

  OCC.recordNeedleTrail = function recordNeedleTrail(effects, position) {
    const trail = effects.needleTrail;
    if (trail.length > 0 && Math.abs(trail[trail.length - 1] - position) < 0.004) return;
    trail.push(position);
    if (trail.length > MAX_NEEDLE_TRAIL) trail.shift();
  };

  // Effects are a render-side scratchpad mutated every frame; game rules never read it.
  OCC.updateEffects = function updateEffects(effects, dt) {
    effects.trauma = Math.max(0, effects.trauma - TRAUMA_DECAY_PER_SECOND * dt);
    effects.slotPunch = Math.max(0, effects.slotPunch - dt * 6);
    effects.wheelPunch = Math.max(0, effects.wheelPunch - dt * 4);
    effects.wheelTransition = Math.max(0, effects.wheelTransition - dt * 5.2);
    effects.enemyHitFlash = Math.max(0, effects.enemyHitFlash - dt * 5.5);
    effects.enemyRecoil = Math.max(0, effects.enemyRecoil - dt * 6.5);
    effects.playerHitFlash = Math.max(0, effects.playerHitFlash - dt * 4.5);
    effects.playerRecoil = Math.max(0, effects.playerRecoil - dt * 6);
    effects.shieldPulse = Math.max(0, effects.shieldPulse - dt * 2.8);
    effects.sweetSpotFlash = Math.max(0, effects.sweetSpotFlash - dt * 3.5);
    effects.detentFlash = Math.max(0, effects.detentFlash - dt * 6);
    effects.repairGlow = Math.max(0, effects.repairGlow - dt * 2.5);
    effects.tractorPulse = Math.max(0, effects.tractorPulse - dt * 3);

    ['laser', 'missile', 'interceptor'].forEach((sysId) => {
      effects.systemHitFlash[sysId] = Math.max(0, effects.systemHitFlash[sysId] - dt * 4.5);
    });

    effects.pops.forEach((pop) => { pop.age += dt; });
    effects.pops = effects.pops.filter((pop) => pop.age < pop.life);

    effects.flashes.forEach((flash) => { flash.age += dt; });
    effects.flashes = effects.flashes.filter((flash) => flash.age < flash.life);

    effects.rings.forEach((ring) => { ring.age += dt; });
    effects.rings = effects.rings.filter((ring) => ring.age < ring.life);

    effects.beams.forEach((beam) => { beam.age += dt; });
    effects.beams = effects.beams.filter((beam) => beam.age < beam.life);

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
})();
