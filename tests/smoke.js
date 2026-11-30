// Headless smoke run: loads every script listed in index.html into ONE shared scope (like the browser,
// so duplicate top-level names fail here too), then plays random presses/holds against a stub canvas.
// Run with: node tests/smoke.js [frames]
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((match) => match[1]);

const noop = () => {};
const gradient = { addColorStop: noop };
const ctx = new Proxy({}, {
  get: (target, key) => (key in target ? target[key] : (key === 'createRadialGradient' ? () => gradient : noop)),
  set: (target, key, value) => { target[key] = value; return true; },
});
const element = () => ({ getContext: () => ctx, addEventListener: noop, contains: () => false, classList: { add: noop, remove: noop }, focus: noop, select: noop });
const listeners = {};
let now = 0;
let frameCallback = null;
const logs = [];
const errorsLogged = [];
// Fake WebAudio that behaves like older iOS Safari (connect() returns undefined, resume() is a promise),
// so every sound effect actually runs here — an iPhone once got stuck on the title because of audio.
const param = () => ({ value: 0, setValueAtTime: noop, exponentialRampToValueAtTime: noop });
const audioNode = () => ({ connect: () => undefined, gain: param(), frequency: param(), start: noop, stop: noop, type: '' });
class OldSafariAudioContext {
  constructor() { this.state = 'suspended'; this.currentTime = 0; this.sampleRate = 8000; this.destination = audioNode(); }
  resume() { this.state = 'running'; return Promise.resolve(); }
  createGain() { return audioNode(); }
  createOscillator() { return audioNode(); }
  createBufferSource() { return audioNode(); }
  createBiquadFilter() { return audioNode(); }
  createBuffer(channels, length) { const data = new Float32Array(length); return { getChannelData: () => data }; }
}

const sandbox = {
  AudioContext: OldSafariAudioContext, Float32Array, Promise,
  console: { log: (text) => logs.push(text), warn: noop, error: (...args) => { errorsLogged.push(args.map(String).join(' ')); console.error(...args); } },
  document: { getElementById: element, addEventListener: noop },
  location: { search: '?dev=1' }, // dev mode prints the full run log, which the coverage line reads
  performance: { now: () => now },
  requestAnimationFrame: (callback) => { frameCallback = callback; },
  addEventListener: (type, callback) => { listeners[type] = callback; },
  structuredClone, Math, Object, Array, Number, String, Boolean, Error, URLSearchParams, setTimeout: noop,
};
sandbox.window = sandbox;
vm.createContext(sandbox);
const bundle = scripts.map((src) => fs.readFileSync(path.join(root, src), 'utf8')).join('\n;\n');
vm.runInContext(bundle, sandbox, { filename: 'bundle.js' });

const key = (type) => listeners[type]({ code: 'Space', repeat: false, preventDefault: noop });
const frames = Number(process.argv[2] || 60 * 900);
let releaseAt = -1;
for (let frame = 0; frame < frames; frame++) {
  now += 16.7;
  frameCallback(now);
  if (frame === releaseAt) key('keyup');
  // Each 13 s cycle: 5 s of fast random taps, 4 s of slow taps (reaches late slots), 4 s idle (stores energy).
  const cyclePhase = frame % 780;
  const pressChance = cyclePhase < 300 ? 1 / 37 : (cyclePhase < 540 ? 1 / 200 : 0);
  if (releaseAt < frame && Math.random() < pressChance) {
    key('keydown');
    releaseAt = frame + Math.floor(Math.random() * 30);
  }
}
if (process.argv.includes('--print-log')) console.log(logs[0] || '(no run finished)');
// Which code paths the random play reached, across every finished run.
const COVERAGE_MARKERS = {
  laser: 'LASER →', railgun: 'RAILGUN →', shield: 'SHIELD +', fullBlock: 'FULL BLOCK +', sweetSpot: 'SWEET SPOT', missile: '× MISSILE',
  drones: '× INTERCEPTORS', disruptorLatched: 'disruptor jams', collect: 'release COLLECT', ammo: 'release BUILDAMMO',
  repair: 'release REPAIR', upgrade: 'UPGRADE (', energy: 'energy +1', autoRelease: 'auto-release', tutorialStep: 'tutorial step', tutorialDone: 'tutorial finished', tutorialSkipped: 'tutorial skipped', tutorialDetour: 'tutorial correction',
};
const allLogs = logs.join('\n');
const coverage = Object.entries(COVERAGE_MARKERS).map(([name, marker]) => `${name}:${allLogs.split(marker).length - 1}`);
if (errorsLogged.length) { console.error(`smoke FAILED: ${errorsLogged.length} error(s) logged`); process.exit(1); }
console.log(`smoke ok: ${scripts.length} scripts, ${frames} frames, ${logs.length} runs finished`);
console.log(`coverage ${coverage.join(' ')}`);
