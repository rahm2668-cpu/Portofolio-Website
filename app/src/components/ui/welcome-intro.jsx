import React, {useEffect, useRef, useState} from 'react';
import {createIntroSoundEngine} from './welcome-intro-sound';
import {getSharedAudioBus} from './audio-bus';

export const PRELOADER_PHOTOS = [
  '/assets/profile/poses/pose-1-wave.png',
  '/assets/profile/poses/pose-2-arms-crossed.png',
  '/assets/profile/poses/pose-3-thumbs-up.png',
  '/assets/profile/poses/pose-4-welcome.png',
  '/assets/profile/poses/pose-5-thinking.png',
  '/assets/profile/poses/pose-6-namaste.png',
];

const GATE_AUDIO_PRELOAD = [
  '/assets/audio/opening-bloom.wav?v=4d',
];

const OPENING_AUDIO_PRELOAD = [
  '/assets/audio/opening-bloom.wav?v=4d',
  '/assets/audio/opening-brand.wav?v=4d',
  '/assets/audio/opening-card-flick.wav?v=4d',
  '/assets/audio/opening-curtain.wav?v=4d',
];

let prefetched3D = false;
function warmPrefetch3DChunk() {
  if (prefetched3D || typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  prefetched3D = true;
  const run = () => { import('./id-card-3d.jsx').catch(() => {}); };
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, {timeout: 1200});
  } else if (typeof window.requestAnimationFrame === 'function' && typeof document.createElement === 'function') {
    Promise.resolve().then(run);
  }
}

let predecodedPoses = false;
function warmDecodePreloaderPhotos() {
  if (predecodedPoses || typeof Image !== 'function') return;
  predecodedPoses = true;
  for (const src of PRELOADER_PHOTOS) {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    img.decode?.().catch(() => {});
  }
}

const CARD_COUNT_PER_SIDE = 10;

// Subtle studio-lighting variants in the Deep Navy & Champagne Gold palette so shingled cards stay distinct.
const CARD_TONES = ['navy', 'gold-rim', 'midnight', 'slate', 'warm-navy'];

export const LEFT_CARDS = Array.from({length: CARD_COUNT_PER_SIDE}, (_, index) => ({
  id: 'left-' + index,
  src: PRELOADER_PHOTOS[index % PRELOADER_PHOTOS.length],
  tone: CARD_TONES[index % CARD_TONES.length],
  index,
}));

export const RIGHT_CARDS = Array.from({length: CARD_COUNT_PER_SIDE}, (_, index) => ({
  id: 'right-' + index,
  src: PRELOADER_PHOTOS[(index + 3) % PRELOADER_PHOTOS.length],
  tone: CARD_TONES[(index + 2) % CARD_TONES.length],
  index,
}));

export const CASCADE_START_MS = 2550;
export const CASCADE_DURATION_MS = 2050;
export const SPLIT_AT_MS = 3950;
export const FINISH_AT_MS = 4900;

// Measured curved path knots (X%, Y%) for s = -1..8 (1 unit = 1 card spacing):
// Segment 1 (s < -1): straight diagonal entry (+9.896% X, -6.300% Y per step)
// Segment 2 (-1 <= s <= 8): smooth curved arc flattening near Y=63% and sweeping up to X=20%
// Segment 3 (s > 8): straight vertical exit at X=20% (-15.6687% Y per step)
const ARC_KNOTS = [
  [-47.54, 69.80],
  [-37.64, 64.93],
  [-27.83, 63.03],
  [-18.35, 58.60],
  [-9.46, 51.77],
  [-1.20, 42.60],
  [6.60, 29.90],
  [14.20, 11.50],
  [18.90, -10.50],
  [20.00, -30.90],
];

const ENTRY_DX = 9.896;
const ENTRY_DY = -6.3;
const EXIT_DY = -15.6687;
const HEAD_START_S = -0.8;
const HEAD_END_S = 21.6;

function knotTangent(index, axis) {
  if (index === 0) return axis === 0 ? ENTRY_DX : ENTRY_DY;
  if (index === ARC_KNOTS.length - 1) return axis === 0 ? 0 : EXIT_DY;
  return (ARC_KNOTS[index + 1][axis] - ARC_KNOTS[index - 1][axis]) * 0.5;
}

export function evalPreloaderCardPath(s) {
  if (s <= -1) {
    const delta = s + 1;
    return {x: ARC_KNOTS[0][0] + ENTRY_DX * delta, y: ARC_KNOTS[0][1] + ENTRY_DY * delta};
  }
  const lastIndex = ARC_KNOTS.length - 1;
  if (s >= 8) {
    return {x: 20, y: ARC_KNOTS[lastIndex][1] + EXIT_DY * (s - 8)};
  }

  const shifted = s + 1;
  const seg = Math.min(Math.floor(shifted), lastIndex - 1);
  const t = shifted - seg;
  const t2 = t * t;
  const t3 = t2 * t;
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;

  const x = h00 * ARC_KNOTS[seg][0]
    + h10 * knotTangent(seg, 0)
    + h01 * ARC_KNOTS[seg + 1][0]
    + h11 * knotTangent(seg + 1, 0);
  const y = h00 * ARC_KNOTS[seg][1]
    + h10 * knotTangent(seg, 1)
    + h01 * ARC_KNOTS[seg + 1][1]
    + h11 * knotTangent(seg + 1, 1);

  return {x: Math.min(20, x), y};
}

// Smooth slow-mid modulation: fast sweep-in -> silky mid-screen glide -> crisp whip-out.
export function evalCascadeProgress(u) {
  const clamped = Math.max(0, Math.min(1, u));
  const centered = clamped - 0.5;
  return 0.3 * clamped + 0.7 * (0.5 + 4 * centered * centered * centered);
}

function shouldShowIntro() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    return localStorage.getItem('rahmawan-focus') !== 'true'
      && sessionStorage.getItem('rahmawan-intro-seen') !== 'true';
  } catch {
    return true;
  }
}

function isSoundEnabled() {
  try {
    return localStorage.getItem('rahmawan-sound') !== 'false';
  } catch {
    return true;
  }
}

export function WelcomeIntro({children}) {
  // 'gate' (editorial Enter Portfolio 1-click audio unlock) -> 'playing' -> 'splitting' -> 'done'
  const [stage, setStage] = useState(() => (shouldShowIntro() ? 'gate' : 'done'));
  const leftCardRefs = useRef([]);
  const rightCardRefs = useRef([]);

  // Allow Quick Access ("Replay Opening") to jump straight into 'playing' with already-unlocked audio
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    const onReplay = () => {
      try { sessionStorage.removeItem('rahmawan-intro-seen'); } catch { /* ignore */ }
      setStage('playing');
    };
    window.addEventListener('rahmawan:replay-intro', onReplay);
    return () => window.removeEventListener('rahmawan:replay-intro', onReplay);
  }, []);

  // Staged lightweight preload on the entry gate: warm-decode pose photos, prefetch 3D chunk, and only 1 small bloom WAV
  useEffect(() => {
    if (stage !== 'gate') return;
    if (isSoundEnabled()) {
      getSharedAudioBus().preloadSamples(GATE_AUDIO_PRELOAD);
    }
    warmDecodePreloaderPhotos();
    warmPrefetch3DChunk();

    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotionChange = event => {
      if (event.matches) {
        try { sessionStorage.setItem('rahmawan-intro-seen', 'true'); } catch { /* ignore */ }
        setStage('done');
      }
    };
    const onKeyDown = event => {
      if (event.key === 'Escape') {
        try { sessionStorage.setItem('rahmawan-intro-seen', 'true'); } catch { /* ignore */ }
        setStage('done');
      }
    };
    document.addEventListener('keydown', onKeyDown);
    motion.addEventListener('change', onMotionChange);

    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', onKeyDown);
      motion.removeEventListener('change', onMotionChange);
    };
  }, [stage === 'gate']);

  useEffect(() => {
    if (stage !== 'playing' && stage !== 'splitting') return;

    const sound = createIntroSoundEngine();
    const wantSound = isSoundEnabled();
    sound.setEnabled(wantSound);
    sound.unlock();

    const markSeen = () => {
      try { sessionStorage.setItem('rahmawan-intro-seen', 'true'); } catch { /* Storage can be disabled. */ }
    };
    const finishNow = () => {
      sound.dispose();
      markSeen();
      setStage('done');
    };

    const applyCardFrame = headS => {
      for (let i = 0; i < CARD_COUNT_PER_SIDE; i++) {
        const {x, y} = evalPreloaderCardPath(headS - i);
        const visible = x > -34 && y > -135 && y < 120;
        const leftEl = leftCardRefs.current[i];
        if (leftEl) {
          leftEl.style.transform = `translate3d(${x.toFixed(3)}vw, ${y.toFixed(3)}vh, 0)`;
          leftEl.style.opacity = visible ? '1' : '0';
        }
        const rightEl = rightCardRefs.current[i];
        if (rightEl) {
          rightEl.style.transform = `translate3d(${(-x).toFixed(3)}vw, ${(-y).toFixed(3)}vh, 0)`;
          rightEl.style.opacity = visible ? '1' : '0';
        }
      }
    };

    applyCardFrame(HEAD_START_S);

    const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const startTime = now();
    let rafId = 0;
    let playedTagline = false;
    let playedBrand = false;
    let lastFlickStep = -1;

    const tick = () => {
      const elapsed = now() - startTime;
      if (!playedTagline && elapsed >= 120) {
        playedTagline = true;
        sound.playTaglineBloom();
      }
      if (!playedBrand && elapsed >= 1620) {
        playedBrand = true;
        sound.playBrandSettle();
      }
      if (elapsed >= CASCADE_START_MS) {
        const rawU = (elapsed - CASCADE_START_MS) / CASCADE_DURATION_MS;
        const clampedU = Math.max(0, Math.min(1, rawU));
        const headS = HEAD_START_S + (HEAD_END_S - HEAD_START_S) * evalCascadeProgress(clampedU);
        applyCardFrame(headS);

        // Derivative of evalCascadeProgress gives smooth normalized sweep velocity (0.125 at slow-mid -> 1.0 at edges)
        const centered = clampedU - 0.5;
        const speedNorm = Math.min(1, (0.3 + 8.4 * centered * centered) / 2.4);
        sound.updateCascadeSweep(rawU < 1 ? speedNorm : 0, clampedU);

        const flickStep = Math.floor(headS);
        if (flickStep > lastFlickStep && flickStep >= 0 && flickStep <= 18) {
          lastFlickStep = flickStep;
          sound.playCardFlick(clampedU, speedNorm);
        }

        if (rawU >= 1) return;
      }
      if (typeof window.requestAnimationFrame === 'function') {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    if (typeof window.requestAnimationFrame === 'function') {
      rafId = window.requestAnimationFrame(tick);
    }

    const splitTimer = window.setTimeout(() => {
      sound.playCurtainSplit();
      setStage('splitting');
    }, SPLIT_AT_MS);
    const doneTimer = window.setTimeout(finishNow, FINISH_AT_MS);
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotionChange = event => { if (event.matches) finishNow(); };
    const onKeyDown = event => {
      sound.unlock();
      if (event.key === 'Escape') finishNow();
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    motion.addEventListener('change', onMotionChange);

    return () => {
      if (rafId && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(rafId);
      }
      window.clearTimeout(splitTimer);
      window.clearTimeout(doneTimer);
      sound.dispose();
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', onKeyDown);
      motion.removeEventListener('change', onMotionChange);
    };
  }, [stage === 'playing' || stage === 'splitting']);

  const handleEnter = withSound => {
    try { localStorage.setItem('rahmawan-sound', String(withSound)); } catch { /* ignore */ }
    if (withSound) {
      const bus = getSharedAudioBus();
      bus.unlock();
      bus.preloadSamples(OPENING_AUDIO_PRELOAD);
    }
    warmPrefetch3DChunk();
    setStage('playing');
  };

  if (stage === 'done') return children;

  if (stage === 'gate') {
    return (
      <div
        className="welcome-intro welcome-intro-gate"
        role="dialog"
        aria-modal="true"
        aria-label="Enter ItsHansDev Portfolio"
      >
        <div className="welcome-corners welcome-corners-gate" aria-hidden="true">
          <span className="wc-dot wc-tl" />
          <span className="wc-dot wc-tr" />
          <span className="wc-dot wc-bl" />
          <span className="wc-dot wc-br" />
        </div>

        <div className="welcome-gate-card">
          <p className="welcome-gate-eyebrow">RAH MA WAN · PORTFOLIO</p>
          <p className="welcome-gate-brand">
            ItsHansDev<span className="welcome-brand-dot" />
          </p>
          <button
            type="button"
            className="welcome-enter-btn"
            onClick={() => handleEnter(true)}
            autoFocus
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
            <span>Enter Portfolio</span>
          </button>
          <button
            type="button"
            className="welcome-enter-silent"
            onClick={() => handleEnter(false)}
          >
            Enter without sound
          </button>
        </div>
      </div>
    );
  }

  const splitting = stage === 'splitting';

  return (
    <>
      {splitting ? children : null}
      <div
        className={'welcome-intro' + (splitting ? ' is-splitting' : '')}
        role="status"
        aria-live="polite"
        aria-label="Welcome to My Portfolio — ItsHansDev"
      >
        {/* Left 50% curtain slides UP on reveal; carries curved bottom-left -> top-left shingled stream */}
        <div className="welcome-curtain welcome-curtain-left" aria-hidden="true">
          <div className="welcome-stream-mask">
            {LEFT_CARDS.map(card => (
              <div
                key={card.id}
                ref={el => { leftCardRefs.current[card.index] = el; }}
                className={'welcome-card welcome-card-left tone-' + card.tone}
                style={{zIndex: 100 - card.index}}
              >
                <img src={card.src} alt="" width="240" height="214" loading="eager" decoding="async" />
              </div>
            ))}
          </div>
        </div>

        {/* Right 50% curtain slides DOWN on reveal; carries mirrored top-right -> bottom-right shingled stream */}
        <div className="welcome-curtain welcome-curtain-right" aria-hidden="true">
          <div className="welcome-stream-mask">
            {RIGHT_CARDS.map(card => (
              <div
                key={card.id}
                ref={el => { rightCardRefs.current[card.index] = el; }}
                className={'welcome-card welcome-card-right tone-' + card.tone}
                style={{zIndex: 100 - card.index}}
              >
                <img src={card.src} alt="" width="240" height="214" loading="eager" decoding="async" />
              </div>
            ))}
          </div>
        </div>

        {/* Four 6px corner framing dots matching premiumpreloader reference */}
        <div className="welcome-corners" aria-hidden="true">
          <span className="wc-dot wc-tl" />
          <span className="wc-dot wc-tr" />
          <span className="wc-dot wc-bl" />
          <span className="wc-dot wc-br" />
        </div>

        {/* Center typographic beats: horizontal-glide blur-fade tagline -> scale-down ItsHansDev wordmark */}
        <div className="welcome-center">
          <div className="welcome-tagline-wrap">
            <p className="welcome-tagline">
              {['Welcome', 'to', 'My', 'Portfolio'].map((word, idx) => (
                <span key={word} className="welcome-word" style={{'--word-i': idx}}>
                  {word}
                </span>
              ))}
            </p>
          </div>
          <p className="welcome-brand" aria-hidden="true">
            ItsHansDev<span className="welcome-brand-dot" />
          </p>
        </div>
      </div>
    </>
  );
}
