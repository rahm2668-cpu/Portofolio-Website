import assert from 'node:assert/strict';
import test from 'node:test';
import {getSharedAudioBus} from '../src/components/ui/audio-bus.js';
import {createCardSoundEngine} from '../src/components/ui/id-card-sound.js';

function createMockAudioContext() {
  const stats = {
    oscillators: 0,
    bufferSources: 0,
    filters: 0,
    gains: 0,
    resumed: 0,
    closed: 0,
    targetCalls: [],
  };

  function makeParam(initial = 0) {
    return {
      value: initial,
      setValueAtTime(v) { assert.ok(Number.isFinite(v)); this.value = v; },
      linearRampToValueAtTime(v) { assert.ok(Number.isFinite(v)); this.value = v; },
      exponentialRampToValueAtTime(v) { assert.ok(Number.isFinite(v) && v > 0); this.value = v; },
      setTargetAtTime(v, t, tc) {
        assert.ok(Number.isFinite(v) && Number.isFinite(t) && Number.isFinite(tc));
        this.value = v;
        stats.targetCalls.push(v);
      },
    };
  }

  class MockAudioContext {
    constructor() {
      this.state = 'suspended';
      this.currentTime = 1.0;
      this.sampleRate = 44100;
      this.destination = {};
    }
    resume() {
      this.state = 'running';
      stats.resumed++;
      return Promise.resolve();
    }
    close() {
      this.state = 'closed';
      stats.closed++;
      return Promise.resolve();
    }
    createBuffer(channels, length, sampleRate) {
      const data = new Float32Array(length);
      return {duration: length / sampleRate, getChannelData: () => data};
    }
    createGain() {
      stats.gains++;
      return {gain: makeParam(1), connect() {}};
    }
    createBiquadFilter() {
      stats.filters++;
      return {type: 'lowpass', frequency: makeParam(1000), Q: makeParam(1), connect() {}};
    }
    createOscillator() {
      stats.oscillators++;
      return {type: 'sine', frequency: makeParam(440), connect() {}, start() {}, stop() {}};
    }
    createBufferSource() {
      stats.bufferSources++;
      return {buffer: null, loop: false, connect() {}, start() {}, stop() {}};
    }
  }

  return {MockAudioContext, stats};
}

test('card sound engine synthesizes drop, grab, pull tension, release snap, spin whoosh, and throttled nudge safely', () => {
  const {MockAudioContext, stats} = createMockAudioContext();
  const engine = createCardSoundEngine({AudioContextCtor: MockAudioContext});

  // Before unlock, suspended context does not emit transient bursts
  engine.playDropBounce(0.9);
  assert.equal(stats.oscillators, 0);

  // Unlocking inside user gesture enables all Foley layers
  assert.equal(engine.unlock(), true);
  assert.equal(stats.resumed, 1);

  engine.playDropBounce(0.85);
  assert.ok(stats.oscillators >= 4, 'Drop bounce should create thump + clasp modal partials');

  const beforeGrab = stats.bufferSources;
  engine.playGrab();
  assert.ok(stats.bufferSources > beforeGrab, 'Grab should trigger PVC tap burst');

  engine.updatePullTension(0.75, 5.4);
  engine.updateSpinWhoosh(6.8, 0.85);
  assert.ok(stats.targetCalls.some(v => v > 0.1 && v <= 0.7), 'Continuous pull & spin whoosh should modulate audible bounded gains');

  const beforeRelease = stats.oscillators;
  engine.playReleaseSnap(0.8, 0.9);
  assert.ok(stats.oscillators > beforeRelease, 'Release snap should trigger clasp chimes');

  // Nudge is throttled against rapid mouse jitter
  const beforeNudge = stats.bufferSources;
  engine.playNudge(0.6);
  const afterFirstNudge = stats.bufferSources;
  engine.playNudge(0.6);
  assert.equal(afterFirstNudge, beforeNudge + 1);
  assert.equal(stats.bufferSources, afterFirstNudge, 'Second rapid nudge within cooldown must be throttled');

  // Muting silences continuous channels and blocks further transients
  engine.setEnabled(false);
  assert.equal(engine.isEnabled(), false);
  const beforeMutedSnap = stats.oscillators;
  engine.playReleaseSnap(0.9, 1);
  assert.equal(stats.oscillators, beforeMutedSnap);

  engine.dispose();
  assert.equal(stats.closed, 1);
});

test('card sound engine survives React StrictMode dispose-and-recreate cycle on shared bus', () => {
  const {MockAudioContext, stats} = createMockAudioContext();
  const prevAudio = globalThis.window?.AudioContext;
  const hadWindow = 'window' in globalThis;
  if (!hadWindow) globalThis.window = {};
  globalThis.window.AudioContext = MockAudioContext;

  try {
    // Mount 1 -> StrictMode simulated unmount disposes engine 1
    const first = createCardSoundEngine();
    first.dispose();
    assert.equal(stats.closed, 0, 'Disposing a shared-bus engine must not close the shared AudioContext');

    // Mount 2 -> fresh engine must unlock and synthesize normally on the shared bus
    const second = createCardSoundEngine();
    assert.equal(second.unlock(), true);
    const before = stats.oscillators;
    second.playGrab();
    assert.ok(stats.oscillators > before, 'Fresh engine after StrictMode remount must emit grab audio');
    second.dispose();
  } finally {
    getSharedAudioBus().close();
    if (!hadWindow) delete globalThis.window;
    else globalThis.window.AudioContext = prevAudio;
  }
});

test('card sound engine gracefully no-ops when Web Audio API is unavailable', () => {
  const engine = createCardSoundEngine();
  assert.equal(engine.unlock(), false);
  assert.doesNotThrow(() => {
    engine.playDropBounce(1);
    engine.playGrab();
    engine.updatePullTension(0.5, 4);
    engine.playReleaseSnap(0.7, 0.8);
    engine.updateSpinWhoosh(5, 0.5);
    engine.playNudge(0.5);
    engine.silenceContinuous();
    engine.dispose();
  });
});
