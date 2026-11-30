// Synthesized sound effects (WebAudio, no asset files).
// Sound is optional: any audio failure switches sound off (logged once) and the game carries on.
window.OCC = window.OCC || {};

OCC.createSfx = function createSfx() {
  let context = null;
  let master = null;
  let noiseBuffer = null;
  let isDisabled = false;

  // iOS keeps a new context suspended until resumed inside a user gesture; older iOS has no resume() promise.
  function resumeContext() {
    if (context.state === 'running' || typeof context.resume !== 'function') return;
    const resumed = context.resume();
    if (resumed && typeof resumed.catch === 'function') {
      resumed.catch((error) => console.warn('Audio could not resume; staying silent until the next tap.', error));
    }
  }

  function ensureContext() {
    if (context) {
      resumeContext();
      return true;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      console.warn('WebAudio unavailable; running without sound.');
      isDisabled = true;
      return false;
    }
    context = new AudioContextClass();
    resumeContext();
    master = context.createGain();
    master.gain.value = 0.5;
    master.connect(context.destination);
    noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = noiseBuffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    return true;
  }

  function tone({ type = 'square', from, to = from, duration, volume = 0.2, delay = 0 }) {
    if (!context) return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  function noise({ duration, volume = 0.3, filterFrom = 4000, filterTo = 200, delay = 0 }) {
    if (!context) return;
    const start = context.currentTime + delay;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = noiseBuffer;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFrom, start);
    filter.frequency.exponentialRampToValueAtTime(filterTo, start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
    source.stop(start + duration + 0.02);
  }

  const sounds = {
    unlock: ensureContext,
    // slotIndex raises pitch along the wheel so you can hear how far in you are.
    tick(slotIndex, isTense) {
      const base = isTense ? 900 : 620;
      tone({ type: 'triangle', from: base + slotIndex * 140, duration: 0.04, volume: 0.12 });
    },
    select() {
      tone({ type: 'square', from: 520, to: 1040, duration: 0.07, volume: 0.14 });
    },
    back() {
      tone({ type: 'triangle', from: 700, to: 300, duration: 0.1, volume: 0.12 });
    },
    fire(power) {
      tone({ type: 'sawtooth', from: 1400 - power * 200, to: 120, duration: 0.18 + power * 0.06, volume: 0.16 + power * 0.03 });
      noise({ duration: 0.08 + power * 0.05, volume: 0.1 + power * 0.05, filterFrom: 6000 });
    },
    enemyHit(power, isResisted) {
      if (isResisted) {
        tone({ type: 'square', from: 220, to: 160, duration: 0.15, volume: 0.12 });
        return;
      }
      noise({ duration: 0.2 + power * 0.12, volume: 0.25 + power * 0.08, filterFrom: 3000, filterTo: 80 });
      tone({ type: 'sine', from: 160, to: 40, duration: 0.25 + power * 0.1, volume: 0.3 });
    },
    playerHit(isMatched) {
      if (isMatched) {
        tone({ type: 'triangle', from: 900, to: 1500, duration: 0.15, volume: 0.18 });
        noise({ duration: 0.2, volume: 0.15, filterFrom: 8000, filterTo: 2000 });
        return;
      }
      noise({ duration: 0.6, volume: 0.45, filterFrom: 2500, filterTo: 60 });
      tone({ type: 'sawtooth', from: 120, to: 30, duration: 0.5, volume: 0.3 });
    },
    countdownBeep(isUrgent) {
      tone({ type: 'square', from: isUrgent ? 1320 : 880, duration: 0.08, volume: isUrgent ? 0.16 : 0.08 });
    },
    telegraph() {
      tone({ type: 'sawtooth', from: 300, to: 600, duration: 0.25, volume: 0.12 });
      tone({ type: 'sawtooth', from: 300, to: 600, duration: 0.25, volume: 0.12, delay: 0.28 });
    },
    defenseUp() {
      tone({ type: 'sine', from: 300, to: 900, duration: 0.3, volume: 0.2 });
    },
    defenseDown() {
      tone({ type: 'sine', from: 700, to: 200, duration: 0.25, volume: 0.12 });
    },
    enemySwap() {
      tone({ type: 'square', from: 200, to: 260, duration: 0.12, volume: 0.1 });
      tone({ type: 'square', from: 260, to: 200, duration: 0.12, volume: 0.1, delay: 0.13 });
    },
    dud() {
      tone({ type: 'square', from: 140, to: 110, duration: 0.12, volume: 0.12 });
    },
    perfect() {
      tone({ type: 'triangle', from: 1568, duration: 0.09, volume: 0.16 });
      tone({ type: 'triangle', from: 2093, duration: 0.14, volume: 0.16, delay: 0.07 });
    },
    lap(lapCount) {
      tone({ type: 'sine', from: 440 * Math.pow(1.122, Math.min(lapCount, 12)), duration: 0.22, volume: 0.18 });
    },
    droneShot() {
      tone({ type: 'square', from: 1800, to: 900, duration: 0.04, volume: 0.05 });
    },
    holdStart() {
      tone({ type: 'sine', from: 220, to: 330, duration: 0.15, volume: 0.15 });
    },
    collectBlip() {
      tone({ type: 'sine', from: 1200, to: 1800, duration: 0.05, volume: 0.08 });
    },
    ammoBuilt() {
      tone({ type: 'square', from: 660, to: 990, duration: 0.08, volume: 0.12 });
    },
    disruption(strength) {
      tone({ type: 'sawtooth', from: 2000, to: 80, duration: 0.3 + strength * 0.5, volume: 0.2 });
      noise({ duration: 0.3 + strength * 0.4, volume: 0.25, filterFrom: 9000, filterTo: 300 });
    },
    upgradeReady() {
      [784, 1175].forEach((frequency, i) => tone({ type: 'triangle', from: frequency, duration: 0.18, volume: 0.15, delay: i * 0.1 }));
    },
    upgradeTaken() {
      [523, 784, 1046, 1568].forEach((frequency, i) => tone({ type: 'triangle', from: frequency, duration: 0.15, volume: 0.15, delay: i * 0.06 }));
    },
    win() {
      [523, 659, 784, 1046].forEach((frequency, i) => tone({ type: 'square', from: frequency, duration: 0.25, volume: 0.15, delay: i * 0.12 }));
    },
    lose() {
      [392, 330, 262, 196].forEach((frequency, i) => tone({ type: 'sawtooth', from: frequency, duration: 0.35, volume: 0.15, delay: i * 0.18 }));
    },
  };

  // Every sound goes through this guard: a failure turns sound off for the session instead of breaking input or the loop.
  const guarded = {};
  Object.keys(sounds).forEach((name) => {
    guarded[name] = (...args) => {
      if (isDisabled) return undefined;
      try {
        return sounds[name](...args);
      } catch (error) {
        isDisabled = true;
        console.error(`Sound turned off after an audio error in "${name}".`, error);
        return undefined;
      }
    };
  });
  return guarded;
};
