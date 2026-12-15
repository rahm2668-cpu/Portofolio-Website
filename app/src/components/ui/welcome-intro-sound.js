// 4D Cinema Spatial Foley & editorial reveal audio engine for WelcomeIntro.
// Plays pre-mastered zero-static stereo WAVs with wide L/R alternating spatial card flicks
// and silky velvet lowpass air glides on the shared singleton bus.

import {getSharedAudioBus} from './audio-bus.js';

const INTRO_SAMPLES = {
  bloom: '/assets/audio/opening-bloom.wav?v=4d',
  brand: '/assets/audio/opening-brand.wav?v=4d',
  cardFlick: '/assets/audio/opening-card-flick.wav?v=4d',
  curtain: '/assets/audio/opening-curtain.wav?v=4d',
};

const ALL_INTRO_SAMPLE_URLS = Object.values(INTRO_SAMPLES);

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function createIntroSoundEngine({AudioContextCtor} = {}) {
  const ownsBus = Boolean(AudioContextCtor);
  const bus = getSharedAudioBus({AudioContextCtor});

  let sweepSource = null;
  let sweepFilter = null;
  let sweepGain = null;
  let continuousReady = false;
  let enabled = true;
  let disposed = false;
  let flickIndex = 0;

  if (!ownsBus && typeof window !== 'undefined') {
    bus.preloadSamples(ALL_INTRO_SAMPLE_URLS);
  }

  function ensureSweepNode() {
    if (disposed || !enabled || continuousReady) return;
    const ctx = bus.ensure();
    const output = bus.getOutput();
    const noiseBuffer = bus.getNoiseBuffer();
    if (!ctx || !output || !noiseBuffer) return;

    try {
      // Ultra-silky velvet lowpass air bed (< 480Hz, zero static grit)
      sweepSource = ctx.createBufferSource();
      sweepSource.buffer = noiseBuffer;
      sweepSource.loop = true;

      sweepFilter = ctx.createBiquadFilter();
      sweepFilter.type = 'lowpass';
      sweepFilter.frequency.value = 300;
      sweepFilter.Q.value = 0.55;

      sweepGain = ctx.createGain();
      sweepGain.gain.value = 0;

      sweepSource.connect(sweepFilter);
      sweepFilter.connect(sweepGain);
      sweepGain.connect(output);
      sweepSource.start();
      continuousReady = true;
    } catch {
      continuousReady = false;
    }
  }

  function unlock() {
    if (disposed || !enabled) return false;
    const ok = bus.unlock();
    if (ok) {
      if (!ownsBus) bus.preloadSamples(ALL_INTRO_SAMPLE_URLS);
      ensureSweepNode();
    }
    return ok;
  }

  function isRunning() {
    return bus.isRunning();
  }

  function onStateChange(fn) {
    return bus.onStateChange(fn);
  }

  // 1. Wide-stereo 4D felt-harp Dmaj9 bloom ("Welcome to My Portfolio")
  function playTaglineBloom() {
    if (disposed || !enabled) return;
    bus.runWhenReady((ctx, output) => {
      ensureSweepNode();
      const played = bus.playDecodedSample(ctx, output, INTRO_SAMPLES.bloom, {gain: 0.96, rate: 1.0});
      if (played) return;

      const t = ctx.currentTime;
      const freqs = [293.66, 369.99, 440.0, 659.25];
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t + idx * 0.07);
        g.gain.setValueAtTime(0.0001, t + idx * 0.07);
        g.gain.linearRampToValueAtTime(0.14 / (idx * 0.3 + 1), t + 0.16 + idx * 0.07);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.92 + idx * 0.07);
        osc.connect(g);
        g.connect(output);
        osc.start(t + idx * 0.07);
        osc.stop(t + 0.98 + idx * 0.07);
      });
    }, {tryResume: true});
  }

  // 2. Lush 4D velvet cello-pad settle ("ItsHansDev •")
  function playBrandSettle() {
    if (disposed || !enabled) return;
    bus.runWhenReady((ctx, output) => {
      ensureSweepNode();
      const played = bus.playDecodedSample(ctx, output, INTRO_SAMPLES.brand, {gain: 0.96, rate: 1.0});
      if (played) return;

      const t = ctx.currentTime;
      const freqs = [220.0, 293.66, 587.33];
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.15 / (idx * 0.35 + 1), t + 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
        osc.connect(g);
        g.connect(output);
        osc.start(t);
        osc.stop(t + 0.78);
      });
    }, {tryResume: true});
  }

  // 3. Silky brushed-vellum card page turn alternating Left <-> Right across 4D stereo space
  function playCardFlick(cardProgress = 0.5, velocity = 0.6) {
    if (disposed || !enabled) return;
    const prog = clamp(cardProgress, 0, 1);
    const vel = clamp(velocity, 0.28, 1);

    bus.runWhenReady((ctx, output, noiseBuffer) => {
      ensureSweepNode();
      const pan = (flickIndex++ % 2 === 0 ? -0.46 : 0.46) * (0.7 + 0.3 * (1 - Math.abs(prog - 0.5) * 2));
      const played = bus.playDecodedSample(ctx, output, INTRO_SAMPLES.cardFlick, {
        gain: clamp(0.42 + vel * 0.40, 0.38, 0.85),
        rate: 0.90 + prog * 0.20 + (Math.random() * 0.03 - 0.015),
        pan,
      });
      if (played || !noiseBuffer) return;

      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420 + prog * 260, t);
      filter.Q.setValueAtTime(0.6, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.18 * vel, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
      src.connect(filter);
      filter.connect(g);
      g.connect(output);
      src.start(t, Math.random() * 1.2, 0.08);
    });
  }

  // 4. Continuous silky velvet air glide following curved cascade velocity
  function updateCascadeSweep(velocityNorm = 0, progress = 0) {
    if (disposed) return;
    const ctx = bus.getContext();
    if (!ctx) return;
    ensureSweepNode();
    if (!sweepGain || !sweepFilter) return;

    const t = ctx.currentTime;
    if (!enabled || ctx.state !== 'running' || velocityNorm <= 0.02) {
      sweepGain.gain.setTargetAtTime(0, t, 0.065);
      return;
    }
    const v = clamp(velocityNorm, 0, 1);
    const p = clamp(progress, 0, 1);
    sweepFilter.frequency.setTargetAtTime(220 + v * 220 + p * 120, t, 0.055);
    sweepGain.gain.setTargetAtTime(clamp(v * 0.22, 0, 0.24), t, 0.055);
  }

  // 5. Wide 4D cinema stereo parting air + lush Dmaj9 studio reveal
  function playCurtainSplit() {
    if (disposed || !enabled) return;
    bus.runWhenReady((ctx, output, noiseBuffer) => {
      ensureSweepNode();
      const t = ctx.currentTime;
      if (sweepGain) sweepGain.gain.setTargetAtTime(0, t, 0.05);

      const played = bus.playDecodedSample(ctx, output, INTRO_SAMPLES.curtain, {gain: 0.98, rate: 1.0});
      if (played) return;

      if (noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(220, t);
        filter.frequency.exponentialRampToValueAtTime(520, t + 0.42);
        filter.frequency.exponentialRampToValueAtTime(210, t + 0.9);
        filter.Q.setValueAtTime(0.6, t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.28, t + 0.34);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
        src.connect(filter);
        filter.connect(g);
        g.connect(output);
        src.start(t, 0, 0.96);
      }

      const notes = [293.66, 369.99, 440.0, 659.25];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const og = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t + 0.08 + idx * 0.045);
        og.gain.setValueAtTime(0.0001, t + 0.08 + idx * 0.045);
        og.gain.linearRampToValueAtTime(0.13 / (idx * 0.3 + 1), t + 0.28 + idx * 0.045);
        og.gain.exponentialRampToValueAtTime(0.0001, t + 1.05 + idx * 0.05);
        osc.connect(og);
        og.connect(output);
        osc.start(t + 0.08 + idx * 0.045);
        osc.stop(t + 1.15 + idx * 0.05);
      });
    });
  }

  function setEnabled(nextEnabled) {
    enabled = Boolean(nextEnabled);
    const ctx = bus.getContext();
    if (!enabled && sweepGain && ctx) {
      sweepGain.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    try { sweepSource?.stop(); } catch { /* ignore */ }
    try { sweepGain?.disconnect(); } catch { /* ignore */ }
    sweepSource = null;
    sweepFilter = null;
    sweepGain = null;
    continuousReady = false;
    if (ownsBus) bus.close();
  }

  return {
    unlock,
    isRunning,
    onStateChange,
    setEnabled,
    playTaglineBloom,
    playBrandSettle,
    playCardFlick,
    updateCascadeSweep,
    playCurtainSplit,
    dispose,
  };
}
