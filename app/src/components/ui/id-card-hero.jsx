import React, {lazy, Suspense, useCallback, useEffect, useRef, useState} from 'react';

const IdCard3D = lazy(() => import('./id-card-3d.jsx'));

function shouldUse3D() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

export function IdCardHero({soundEnabled = true} = {}) {
  const stageRef = useRef(null);
  const controllerRef = useRef(null);
  const fallbackSoundRef = useRef(null);
  // Decide 3D synchronously on client mount so the 2D card never flashes before the 3D drop entrance
  const [enable3D, setEnable3D] = useState(shouldUse3D);
  const [ready3D, setReady3D] = useState(false);

  const getFallbackSound = useCallback(async () => {
    if (fallbackSoundRef.current) return fallbackSoundRef.current;
    try {
      const mod = await import('./id-card-sound.js');
      const engine = mod.createCardSoundEngine();
      engine.setEnabled(soundEnabled);
      fallbackSoundRef.current = engine;
      return engine;
    } catch {
      return null;
    }
  }, [soundEnabled]);

  useEffect(() => {
    fallbackSoundRef.current?.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => () => {
    fallbackSoundRef.current?.dispose();
    fallbackSoundRef.current = null;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const sync = () => {
      if (media?.matches) {
        setEnable3D(false);
        setReady3D(false);
      } else if (shouldUse3D()) {
        setEnable3D(true);
      }
    };
    media?.addEventListener('change', sync);
    return () => media?.removeEventListener('change', sync);
  }, []);

  const handleReady = useCallback(() => setReady3D(true), []);
  const handleUnavailable = useCallback(() => {
    setEnable3D(false);
    setReady3D(false);
  }, []);

  const onPointerMove = event => {
    if (enable3D || event.pointerType === 'touch') return;
    const node = stageRef.current;
    if (!node) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = node.getBoundingClientRect();
    if (!rect.width) return;
    const norm = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
    node.style.setProperty('--id-tilt', (norm * 2.2).toFixed(2) + 'deg');
    node.style.setProperty('--id-back-shift', (norm * -4).toFixed(2) + 'px');
    if (soundEnabled && Math.abs(event.movementX || 0) > 4) {
      fallbackSoundRef.current?.playNudge(Math.min(1, Math.abs(event.movementX) / 22));
    }
  };

  const onPointerDown2D = () => {
    if (enable3D || !soundEnabled) return;
    getFallbackSound().then(engine => {
      engine?.unlock();
      engine?.playGrab();
    });
  };

  const onPointerUp2D = () => {
    if (enable3D || !soundEnabled) return;
    fallbackSoundRef.current?.playReleaseSnap(0.4, 0.55);
  };

  const onPointerLeave = () => {
    const node = stageRef.current;
    if (!node) return;
    node.style.removeProperty('--id-tilt');
    node.style.removeProperty('--id-back-shift');
  };

  const onKeyDown = event => {
    if (!ready3D) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      controllerRef.current?.spin();
    }
  };

  return (
    <div
      ref={stageRef}
      className={'id-hero-stage' + (ready3D ? ' is-3d-ready' : '')}
      tabIndex={ready3D ? 0 : undefined}
      role={ready3D ? 'button' : undefined}
      aria-label={ready3D ? 'Interactive 3D ID card of Hans (Rah Ma Wan). Drag to pull and spin, or press Enter.' : undefined}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown2D}
      onPointerUp={onPointerUp2D}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      onPointerCancel={onPointerLeave}
    >
      <div className="id-frame" aria-hidden="true">
        <span className="id-corner id-corner-tl" />
        <span className="id-corner id-corner-tr" />
        <span className="id-corner id-corner-bl" />
        <span className="id-corner id-corner-br" />
      </div>

      {/* Render 2D fallback ONLY in SSR, reduced-motion, or non-WebGL browsers to avoid double-card flash */}
      {!enable3D && (
        <div className="id-pendulum">
          <div className="id-lanyard-wrap" aria-hidden="true">
            <div className="id-lanyard-strap" />
            <svg className="id-clasp" viewBox="0 0 64 96" fill="none" aria-hidden="true">
              <defs>
                <linearGradient id="clasp-metal" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#F4F6F9" />
                  <stop offset="40%" stopColor="#B8C0CC" />
                  <stop offset="72%" stopColor="#5C6675" />
                  <stop offset="100%" stopColor="#DDE2EA" />
                </linearGradient>
                <linearGradient id="clasp-dark" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8C96A6" />
                  <stop offset="100%" stopColor="#3B4554" />
                </linearGradient>
              </defs>
              <rect x="11" y="6" width="42" height="22" rx="11" stroke="url(#clasp-metal)" strokeWidth="6" />
              <rect x="14" y="9" width="36" height="16" rx="8" stroke="#1E293B" strokeOpacity="0.22" strokeWidth="1.2" />
              <rect x="25" y="25" width="14" height="13" rx="4" fill="url(#clasp-metal)" stroke="#475569" strokeWidth="1" />
              <circle cx="32" cy="31.5" r="2.2" fill="url(#clasp-dark)" />
              <path d="M27 38h10l4 24c1 8-4 14-9 14s-10-6-9-14l4-24Z" fill="url(#clasp-metal)" stroke="#475569" strokeWidth="1.2" />
              <path d="M29 44h6l2.2 16c.5 4-1.8 7-5.2 7s-5.7-3-5.2-7L29 44Z" fill="#FDFBF7" fillOpacity="0.88" stroke="#64748B" strokeWidth="1" />
              <rect x="37" y="47" width="8" height="4.5" rx="2.2" fill="url(#clasp-metal)" stroke="#475569" strokeWidth="1" />
              <rect x="26" y="72" width="12" height="16" rx="4" fill="url(#clasp-metal)" stroke="#475569" strokeWidth="1" />
            </svg>
          </div>

          <div className="id-cards-cluster">
            <div className="id-card-back" aria-hidden="true" />
            <div className="id-card-front">
              <div className="id-card-slot" aria-hidden="true" />
              <div className="id-card-photo-wrap">
                <img
                  className="id-card-photo"
                  src="/assets/profile/rahmawan-original.png"
                  alt="Portrait of Rah Ma Wan (Hans)"
                  width="1165"
                  height="1350"
                  fetchPriority="high"
                  loading="eager"
                  decoding="async"
                />
              </div>
              <div className="id-card-footer">
                <svg className="id-card-wave" viewBox="0 0 280 140" preserveAspectRatio="none" aria-hidden="true">
                  <path
                    d="M0 14 L152 14 C178 14 186 44 216 44 L280 44 L280 140 L0 140 Z"
                    fill="#0F243E"
                  />
                  <path
                    d="M0 14 L152 14 C178 14 186 44 216 44 L280 44"
                    fill="none"
                    stroke="#C5A25D"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="id-card-name">Hans</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Interactive 3D Rapier Physics ID Card */}
      {enable3D && (
        <Suspense fallback={null}>
          <IdCard3D
            onReady={handleReady}
            onUnavailable={handleUnavailable}
            controllerRef={controllerRef}
            soundEnabled={soundEnabled}
          />
        </Suspense>
      )}
    </div>
  );
}
