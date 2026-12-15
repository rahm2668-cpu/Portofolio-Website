// 4D Spatial HRTF Foley audio engine for the interactive 3D/2D ID card.
// Routes pre-mastered zero-static stereo WAVs + ultra-silky lowpass Brownian-pink air layers
// through a real-time Web Audio HRTF PannerNode tracking the card's live 3D physics coordinates.

import {getSharedAudioBus} from './audio-bus.js';

const CARD_SAMPLES = {
  dropCatch: '/assets/audio/card-drop-catch.wav?v=4d',
  grab: '/assets/audio/card-grab.wav?v=4d',
  releaseSnap: '/assets/audio/card-release-snap.wav?v=4d',
  nudge: '/assets/audio/card-nudge.wav?v=4d',
};

const ALL_CARD_SAMPLE_URLS = Object.values(CARD_SAMPLES);

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function jitter(base, ratio = 0.035) {
  return base * (1 + (Math.random() * 2 - 1) * ratio);
}

export function createCardSoundEngine({AudioContextCtor} = {}) {
  const ownsBus = Boolean(AudioContextCtor);
  const bus = getSharedAudioBus({AudioContextCtor});

  let spatialPanner = null;
  let whooshSource = null;
  let whooshFilter = null;
  let whooshGain = null;
  let pullSource = null;
  let pullFilter = null;
  let pullGain = null;
  let continuousReady = false;

  let enabled = true;
  let disposed = false;
  let lastNudgeAt = 0;
  let lastBounceAt = 0;

  if (!ownsBus && typeof window !== 'undefined') {
    bus.preloadSamples(ALL_CARD_SAMPLE_URLS);
  }

  function ensureSpatialTarget(ctx, output) {
    if (spatialPanner) return spatialPanner;
    const node = bus.createSpatialNode(ctx);
    if (node) {
      node.connect(output);
      spatialPanner = node;
      return spatialPanner;
    }
    return output;
  }

  function ensureContinuousNodes() {
    if (disposed || !enabled || continuousReady) return;
    const ctx = bus.ensure();
    const output = bus.getOutput();
    const noiseBuffer = bus.getNoiseBuffer();
    if (!ctx || !output || !noiseBuffer) return;

    try {
      const target = ensureSpatialTarget(ctx, output);

      // Ultra-silky velvet lowpass aerodynamic air vortex (zero harsh bandpass static!)
      whooshSource = ctx.createBufferSource();
      whooshSource.buffer = noiseBuffer;
      whooshSource.loop = true;

      whooshFilter = ctx.createBiquadFilter();
      whooshFilter.type = 'lowpass';
      whooshFilter.frequency.value = 260;
      whooshFilter.Q.value = 0.55;

      whooshGain = ctx.createGain();
      whooshGain.gain.value = 0;

      whooshSource.connect(whooshFilter);
      whooshFilter.connect(whooshGain);
      whooshGain.connect(target);
      whooshSource.start();

      // Whisper-soft plush woven-lanyard stretch air bed (warm lowpass < 520Hz)
      pullSource = ctx.createBufferSource();
      pullSource.buffer = noiseBuffer;
      pullSource.loop = true;

      pullFilter = ctx.createBiquadFilter();
      pullFilter.type = 'lowpass';
      pullFilter.frequency.value = 340;
      pullFilter.Q.value = 0.55;

      pullGain = ctx.createGain();
      pullGain.gain.value = 0;

      pullSource.connect(pullFilter);
      pullFilter.connect(pullGain);
      pullGain.connect(target);
      pullSource.start();

      continuousReady = true;
    } catch {
      continuousReady = false;
    }
  }

  // Updates real-time 4D HRTF binaural position from the 3D card's physics coordinates
  function updateSpatialPosition(x = 0, y = 0, z = 0) {
    if (disposed || !spatialPanner) return;
    const ctx = bus.getContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const sx = clamp(x * 0.72, -2.6, 2.6);
    const sy = clamp((y - 0.3) * 0.52, -1.8, 2.2);
    const sz = clamp(-1.55 + z * 0.45, -2.6, -0.7);
    if (spatialPanner.positionX) {
      spatialPanner.positionX.setTargetAtTime(sx, t, 0.03);
      spatialPanner.positionY.setTargetAtTime(sy, t, 0.03);
      spatialPanner.positionZ.setTargetAtTime(sz, t, 0.03);
    } else if (typeof spatialPanner.setPosition === 'function') {
      spatialPanner.setPosition(sx, sy, sz);
    }
  }

  function unlock() {
    if (disposed || !enabled) return false;
    const ok = bus.unlock();
    if (ok) {
      if (!ownsBus) bus.preloadSamples(ALL_CARD_SAMPLE_URLS);
      ensureContinuousNodes();
    }
    return ok;
  }

  // Clean, zero-static warm acoustic fallback (used only while WAV decodes or in Node unit tests)
  function synthWarmHit(ctx, target, noiseBuffer, t, {bodyFreq = 220, bodyEnd = 128, bodyGain = 0.28, burstFreq = 420, burstGain = 0.16, claspGain = 0.10} = {}) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(jitter(bodyFreq, 0.03), t);
    osc.frequency.exponentialRampToValueAtTime(bodyEnd, t + 0.075);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(bodyGain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    osc.connect(g);
    g.connect(target);
    osc.start(t);
    osc.stop(t + 0.12);

    if (noiseBuffer && burstGain > 0.01) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(jitter(burstFreq, 0.05), t);
      filter.Q.setValueAtTime(0.6, t);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.linearRampToValueAtTime(burstGain, t + 0.012);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      src.connect(filter);
      filter.connect(ng);
      ng.connect(target);
      src.start(t, Math.random() * 1.2, 0.09);
    }

    if (claspGain > 0.01) {
      const partials = [
        {f: 1580, w: 0.56, d: 0.055},
        {f: 2420, w: 0.30, d: 0.040},
        {f: 3320, w: 0.14, d: 0.028},
      ];
      for (const p of partials) {
        const c = ctx.createOscillator();
        const cg = ctx.createGain();
        c.type = 'sine';
        c.frequency.setValueAtTime(jitter(p.f, 0.025), t + 0.01);
        cg.gain.setValueAtTime(0.0001, t + 0.01);
        cg.gain.linearRampToValueAtTime(claspGain * p.w, t + 0.016);
        cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.01 + p.d);
        c.connect(cg);
        cg.connect(target);
        c.start(t + 0.01);
        c.stop(t + 0.025 + p.d);
      }
    }
  }

  // 1. 4D Drop & lanyard catch bounce (plays card-drop-catch.wav through HRTF spatializer)
  function playDropBounce(intensity = 0.8) {
    if (disposed || !enabled) return;
    const power = clamp(intensity, 0.25, 1);
    bus.runWhenReady((ctx, output, noiseBuffer) => {
      const nowMs = Date.now();
      if (nowMs - lastBounceAt < 210) return;
      lastBounceAt = nowMs;
      ensureContinuousNodes();
      const target = ensureSpatialTarget(ctx, output);

      const played = bus.playDecodedSample(ctx, output, CARD_SAMPLES.dropCatch, {
        gain: clamp(0.50 + power * 0.55, 0.42, 1.08),
        rate: jitter(0.96 + power * 0.06, 0.025),
        targetNode: target,
      });
      if (!played) {
        synthWarmHit(ctx, target, noiseBuffer, ctx.currentTime, {
          bodyFreq: 215,
          bodyEnd: 125,
          bodyGain: 0.34 * power,
          burstFreq: 400,
          burstGain: 0.20 * power,
          claspGain: 0.12 * power,
        });
      }
    });
  }

  // 2. Plush matte-PVC fingertip grab (tryResume guarantees very first click plays immediately!)
  function playGrab() {
    if (disposed || !enabled) return;
    bus.runWhenReady((ctx, output, noiseBuffer) => {
      ensureContinuousNodes();
      const target = ensureSpatialTarget(ctx, output);
      const played = bus.playDecodedSample(ctx, output, CARD_SAMPLES.grab, {
        gain: 0.88,
        rate: jitter(1.0, 0.03),
        targetNode: target,
      });
      if (!played) {
        synthWarmHit(ctx, target, noiseBuffer, ctx.currentTime, {
          bodyFreq: 260,
          bodyEnd: 150,
          bodyGain: 0.22,
          burstFreq: 480,
          burstGain: 0.12,
          claspGain: 0.06,
        });
      }
    }, {tryResume: true});
  }

  // 3. Whisper-soft plush woven-lanyard stretch air glide (zero harsh hiss)
  function updatePullTension(stretchRatio = 0, dragSpeed = 0) {
    if (disposed) return;
    const ctx = bus.getContext();
    if (!ctx) return;
    ensureContinuousNodes();
    if (!pullGain || !pullFilter) return;

    const t = ctx.currentTime;
    if (!enabled || ctx.state !== 'running' || dragSpeed < 0.28) {
      pullGain.gain.setTargetAtTime(0, t, 0.065);
      return;
    }
    const tension = clamp(stretchRatio, 0, 1);
    const vel = clamp(dragSpeed / 10.5, 0, 1);
    const targetGain = clamp(vel * (0.14 + tension * 0.20), 0, 0.32);
    const targetFreq = 260 + tension * 240 + vel * 140;
    pullFilter.frequency.setTargetAtTime(targetFreq, t, 0.055);
    pullGain.gain.setTargetAtTime(targetGain, t, 0.05);
  }

  // 4. Silky 4D elastic strap recoil + orbiting air sweep + gentle brushed-steel settle
  function playReleaseSnap(stretchRatio = 0.45, spinStrength = 0.55) {
    if (disposed || !enabled) return;
    const power = clamp(0.35 + stretchRatio * 0.45 + spinStrength * 0.25, 0.34, 1);
    bus.runWhenReady((ctx, output, noiseBuffer) => {
      ensureContinuousNodes();
      const target = ensureSpatialTarget(ctx, output);
      const t = ctx.currentTime;
      if (pullGain) pullGain.gain.setTargetAtTime(0, t, 0.03);

      const played = bus.playDecodedSample(ctx, output, CARD_SAMPLES.releaseSnap, {
        gain: clamp(0.48 + power * 0.52, 0.42, 1.05),
        rate: jitter(0.95 + power * 0.07, 0.025),
        targetNode: target,
      });
      if (!played) {
        synthWarmHit(ctx, target, noiseBuffer, t, {
          bodyFreq: 250,
          bodyEnd: 138,
          bodyGain: 0.28 * power,
          burstFreq: 420,
          burstGain: 0.18 * power,
          claspGain: 0.13 * power,
        });
      }
    }, {tryResume: true});
  }

  // 5. Continuous 4D silky aerodynamic spin & fall velvet air-vortex (lowpass < 520Hz, zero grit)
  function updateSpinWhoosh(angularSpeed = 0, forwardX = 0, fallSpeed = 0) {
    if (disposed) return;
    const ctx = bus.getContext();
    if (!ctx) return;
    ensureContinuousNodes();
    if (!whooshGain || !whooshFilter) return;

    const t = ctx.currentTime;
    const spinNorm = angularSpeed > 1.25 ? clamp((angularSpeed - 1.25) / 9.5, 0, 1) : 0;
    const fallNorm = fallSpeed > 1.2 ? clamp((fallSpeed - 1.2) / 6.0, 0, 0.72) : 0;
    const energy = Math.max(spinNorm, fallNorm);

    if (!enabled || ctx.state !== 'running' || energy <= 0.01) {
      whooshGain.gain.setTargetAtTime(0, t, 0.075);
      return;
    }
    const flutter = spinNorm > 0 ? (0.62 + 0.38 * Math.abs(forwardX)) : 1.0;
    const targetGain = clamp(energy * 0.34 * flutter, 0, 0.36);
    const targetFreq = 210 + energy * 300 + (spinNorm > 0 ? flutter * 90 : 0);
    whooshFilter.frequency.setTargetAtTime(targetFreq, t, 0.05);
    whooshGain.gain.setTargetAtTime(targetGain, t, 0.05);
  }

  // 6. Feather-soft 4D silk-glass touch on cursor hover (ZERO static hiss, gentle 340ms spacing)
  function playNudge(speed = 0.45) {
    if (disposed || !enabled) return;
    const power = clamp(speed, 0.22, 1);
    bus.runWhenReady((ctx, output, noiseBuffer) => {
      const nowMs = Date.now();
      if (nowMs - lastNudgeAt < 340) return;
      lastNudgeAt = nowMs;
      ensureContinuousNodes();
      const target = ensureSpatialTarget(ctx, output);

      const played = bus.playDecodedSample(ctx, output, CARD_SAMPLES.nudge, {
        gain: clamp(0.30 + power * 0.38, 0.28, 0.72),
        rate: jitter(1.0, 0.04),
        targetNode: target,
      });
      if (!played) {
        synthWarmHit(ctx, target, noiseBuffer, ctx.currentTime, {
          bodyFreq: 392,
          bodyEnd: 386,
          bodyGain: 0.12 * power,
          burstFreq: 420,
          burstGain: 0.08 * power,
          claspGain: 0.04 * power,
        });
      }
    });
  }

  function playToggleConfirmation() {
    if (disposed || !enabled) return;
    bus.playConfirmationChime();
  }

  function silenceContinuous() {
    const ctx = bus.getContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    if (whooshGain) whooshGain.gain.setTargetAtTime(0, t, 0.04);
    if (pullGain) pullGain.gain.setTargetAtTime(0, t, 0.04);
  }

  function setEnabled(nextEnabled) {
    enabled = Boolean(nextEnabled);
    if (!enabled) silenceContinuous();
  }

  function isEnabled() {
    return enabled;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    try { whooshSource?.stop(); } catch { /* ignore */ }
    try { pullSource?.stop(); } catch { /* ignore */ }
    try { whooshGain?.disconnect(); } catch { /* ignore */ }
    try { pullGain?.disconnect(); } catch { /* ignore */ }
    try { spatialPanner?.disconnect(); } catch { /* ignore */ }
    whooshSource = null;
    whooshFilter = null;
    whooshGain = null;
    pullSource = null;
    pullFilter = null;
    pullGain = null;
    spatialPanner = null;
    continuousReady = false;
    if (ownsBus) bus.close();
  }

  return {
    unlock,
    setEnabled,
    isEnabled,
    updateSpatialPosition,
    playDropBounce,
    playGrab,
    updatePullTension,
    playReleaseSnap,
    updateSpinWhoosh,
    playNudge,
    playToggleConfirmation,
    silenceContinuous,
    dispose,
  };
}
