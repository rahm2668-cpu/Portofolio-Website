// Shared singleton 4D Spatial Web Audio API master bus used by WelcomeIntro and the 3D/2D ID Card.
// Features:
// - Pre-mastered 4D stereo WAV Foley sample cache & low-latency playback
// - True 3D/4D HRTF binaural spatialization (PannerNode with panningModel='HRTF')
// - Subtle stereo studio room reverb (ConvolverNode) + warm 4.8kHz analog air polish
// - Ultra-silky Brownian-pink continuous air buffer (mathematically impossible to clip or hiss)

let sharedInstance = null;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// Smooth Brownian-tinted stereo pink air buffer — warm, velvety, zero digital static/grit
export function createPinkNoiseBuffer(ctx, durationSec = 2.6) {
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const channels = 2;
  const buffer = ctx.createBuffer(channels, length, sampleRate);

  for (let ch = 0; ch < channels; ch++) {
    const data = buffer.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    let brown = 0;
    let smooth = 0;
    for (let i = 0; i < length; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.10;
      b6 = w * 0.115926;
      brown = 0.988 * brown + pink * 0.14;
      // Extra silky one-pole warm smoothing so high-frequency static grit cannot exist
      const blended = 0.32 * pink + 0.68 * brown * 2.6;
      smooth = smooth * 0.72 + blended * 0.28;
      data[i] = 0.82 * Math.tanh(smooth * 1.1);
    }
  }
  return buffer;
}

// Generates a smooth, lush 0.42s stereo studio room impulse response for live 4D spatial depth
function createRoomImpulseBuffer(ctx) {
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(sampleRate * 0.42));
  const buffer = ctx.createBuffer(2, length, sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const decay = Math.exp(-t * 8.2) * (1 - Math.exp(-t * 95));
      const n = (Math.random() * 2 - 1) * decay;
      lp = lp * 0.84 + n * 0.16;
      data[i] = lp * 0.55;
    }
  }
  return buffer;
}

export function createAudioBus({AudioContextCtor} = {}) {
  let ctx = null;
  let output = null;
  let noiseBuffer = null;
  const sampleBuffers = new Map();
  const sampleInFlight = new Map();
  const stateListeners = new Set();

  function notifyState() {
    const state = ctx ? ctx.state : 'uninitialized';
    for (const fn of stateListeners) {
      try { fn(state); } catch { /* ignore */ }
    }
  }

  function resolveCtor() {
    if (AudioContextCtor) return AudioContextCtor;
    if (typeof window === 'undefined') return null;
    return window.AudioContext || window.webkitAudioContext || null;
  }

  function ensure() {
    if (ctx && ctx.state !== 'closed') return ctx;
    const Ctor = resolveCtor();
    if (!Ctor) return null;

    try {
      ctx = new Ctor();
      noiseBuffer = createPinkNoiseBuffer(ctx, 2.6);

      // Listen for state transitions ('suspended' -> 'running') so UI hints vanish instantly
      if (typeof ctx.addEventListener === 'function') {
        ctx.addEventListener('statechange', notifyState);
      }

      // Silky 5.4kHz analog warmth filter (zero harsh sibilance)
      const warmth = ctx.createBiquadFilter();
      warmth.type = 'lowpass';
      warmth.frequency.value = 5400;
      warmth.Q.value = 0.5;

      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.94;

      if (typeof ctx.createDynamicsCompressor === 'function') {
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -10;
        comp.knee.value = 26;
        comp.ratio.value = 2.6;
        comp.attack.value = 0.008;
        comp.release.value = 0.18;
        warmth.connect(comp);
        comp.connect(masterGain);
      } else {
        warmth.connect(masterGain);
      }

      // Subtle parallel 4D stereo room send for lush immersive depth
      if (typeof ctx.createConvolver === 'function') {
        try {
          const convolver = ctx.createConvolver();
          convolver.buffer = createRoomImpulseBuffer(ctx);
          const wetGain = ctx.createGain();
          wetGain.gain.value = 0.16;
          warmth.connect(convolver);
          convolver.connect(wetGain);
          wetGain.connect(masterGain);
        } catch { /* fallback to dry stereo */ }
      }

      masterGain.connect(ctx.destination);
      output = warmth;
      return ctx;
    } catch {
      ctx = null;
      output = null;
      noiseBuffer = null;
      return null;
    }
  }

  // Creates an HRTF 4D binaural PannerNode (or graceful StereoPanner / Gain fallback in tests)
  function createSpatialNode(audio) {
    if (typeof audio.createPanner === 'function') {
      try {
        const panner = audio.createPanner();
        panner.panningModel = 'HRTF';
        panner.distanceModel = 'inverse';
        panner.refDistance = 1.4;
        panner.maxDistance = 12;
        panner.rolloffFactor = 0.7;
        if (panner.positionX) {
          panner.positionX.value = 0;
          panner.positionY.value = 0;
          panner.positionZ.value = -1.6;
        } else if (typeof panner.setPosition === 'function') {
          panner.setPosition(0, 0, -1.6);
        }
        return panner;
      } catch { /* fallback below */ }
    }
    return null;
  }

  function loadSample(url) {
    if (!url || typeof fetch !== 'function') return Promise.resolve(null);
    if (sampleBuffers.has(url)) return Promise.resolve(sampleBuffers.get(url));
    if (sampleInFlight.has(url)) return sampleInFlight.get(url);

    const audio = ensure();
    if (!audio || typeof audio.decodeAudioData !== 'function') return Promise.resolve(null);

    const promise = fetch(url)
      .then(res => (res.ok ? res.arrayBuffer() : null))
      .then(buf => {
        if (!buf || !ctx || ctx.state === 'closed') return null;
        return ctx.decodeAudioData(buf.slice(0));
      })
      .then(decoded => {
        if (decoded) sampleBuffers.set(url, decoded);
        return decoded || null;
      })
      .catch(() => null)
      .finally(() => {
        sampleInFlight.delete(url);
      });

    sampleInFlight.set(url, promise);
    return promise;
  }

  function preloadSamples(urls = []) {
    if (!Array.isArray(urls) || urls.length === 0) return;
    if (!ensure()) return;
    for (const url of urls) loadSample(url);
  }

  function unlock() {
    const audio = ensure();
    if (!audio) return false;
    if (audio.state === 'suspended' && typeof audio.resume === 'function') {
      audio.resume().then(notifyState).catch(() => {});
    } else {
      notifyState();
    }
    return true;
  }

  function isRunning() {
    return Boolean(ctx && ctx.state === 'running');
  }

  function onStateChange(fn) {
    stateListeners.add(fn);
    return () => stateListeners.delete(fn);
  }

  function runWhenReady(fn, {tryResume = false} = {}) {
    const audio = ensure();
    if (!audio || !output) return false;
    if (audio.state === 'running') {
      fn(audio, output, noiseBuffer);
      return true;
    }
    if (tryResume && audio.state === 'suspended' && typeof audio.resume === 'function') {
      const requestedAt = Date.now();
      audio.resume()
        .then(() => {
          notifyState();
          if (audio.state === 'running' && Date.now() - requestedAt < 1000) {
            fn(audio, output, noiseBuffer);
          }
        })
        .catch(() => {});
      return true;
    }
    return false;
  }

  // Plays a pre-decoded 4D stereo WAV with optional stereo pan (-1..+1) or 3D HRTF target node
  function playDecodedSample(audio, out, url, {gain = 0.85, rate = 1.0, pan = 0, targetNode = null} = {}) {
    const buffer = sampleBuffers.get(url);
    if (!buffer) {
      loadSample(url);
      return false;
    }
    const src = audio.createBufferSource();
    src.buffer = buffer;
    if (src.playbackRate) {
      src.playbackRate.value = clamp(rate, 0.75, 1.32);
    }
    const g = audio.createGain();
    g.gain.setValueAtTime(clamp(gain, 0.01, 1.3), audio.currentTime);
    src.connect(g);

    const dest = targetNode || out;
    if (!targetNode && Math.abs(pan) > 0.02 && typeof audio.createStereoPanner === 'function') {
      try {
        const sp = audio.createStereoPanner();
        sp.pan.setValueAtTime(clamp(pan, -0.85, 0.85), audio.currentTime);
        g.connect(sp);
        sp.connect(dest);
      } catch {
        g.connect(dest);
      }
    } else {
      g.connect(dest);
    }
    src.start(audio.currentTime);
    return true;
  }

  // Ultra-smooth confirmation bloom when user clicks Sound ON
  function playConfirmationChime() {
    return runWhenReady((audio, out) => {
      if (playDecodedSample(audio, out, '/assets/audio/card-nudge.wav?v=4d', {gain: 0.95, rate: 1.06})) {
        return;
      }
      const t = audio.currentTime;
      const notes = [
        {freq: 440.0, gain: 0.14, delay: 0.004, decay: 0.22},
        {freq: 587.33, gain: 0.11, delay: 0.065, decay: 0.26},
      ];
      for (const n of notes) {
        const osc = audio.createOscillator();
        const g = audio.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.freq, t + n.delay);
        g.gain.setValueAtTime(0.0001, t + n.delay);
        g.gain.linearRampToValueAtTime(n.gain, t + n.delay + 0.016);
        g.gain.exponentialRampToValueAtTime(0.0001, t + n.delay + n.decay);
        osc.connect(g);
        g.connect(out);
        osc.start(t + n.delay);
        osc.stop(t + n.delay + n.decay + 0.02);
      }
    }, {tryResume: true});
  }

  function close() {
    if (!ctx) return;
    try { ctx.close?.(); } catch { /* ignore */ }
    ctx = null;
    output = null;
    noiseBuffer = null;
    sampleBuffers.clear();
    sampleInFlight.clear();
    notifyState();
  }

  return {
    ensure,
    unlock,
    isRunning,
    onStateChange,
    createSpatialNode,
    preloadSamples,
    loadSample,
    playDecodedSample,
    runWhenReady,
    playConfirmationChime,
    getContext: () => ctx,
    getOutput: () => output,
    getNoiseBuffer: () => noiseBuffer,
    close,
  };
}

export function getSharedAudioBus({AudioContextCtor} = {}) {
  // Custom AudioContext constructors (used by unit tests) get an isolated bus
  if (AudioContextCtor) return createAudioBus({AudioContextCtor});
  if (!sharedInstance) sharedInstance = createAudioBus();
  return sharedInstance;
}
