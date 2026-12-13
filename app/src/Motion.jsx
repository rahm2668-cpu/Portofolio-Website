import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {animate} from 'motion/mini';

export const portraitPoses = [
  {src:'/assets/profile/poses/pose-1-wave.png',label:'Waving hello',alt:'Portrait of Rahmawan waving hello'},
  {src:'/assets/profile/poses/pose-2-arms-crossed.png',label:'Arms crossed',alt:'Portrait of Rahmawan smiling with arms crossed'},
  {src:'/assets/profile/poses/pose-3-thumbs-up.png',label:'Thumbs up',alt:'Portrait of Rahmawan giving a thumbs up'},
  {src:'/assets/profile/poses/pose-4-welcome.png',label:'Welcoming gesture',alt:'Portrait of Rahmawan with an open welcoming gesture'},
  {src:'/assets/profile/poses/pose-5-thinking.png',label:'Thinking pose',alt:'Portrait of Rahmawan in a thoughtful pose'},
  {src:'/assets/profile/poses/pose-6-namaste.png',label:'Greeting gesture',alt:'Portrait of Rahmawan with a polite greeting gesture'},
];
const POSE_INTERVAL_MS = 3400;
const REVEAL_SETTLE_MS = 1900;

// Enji's header uses x:-32 / opacity:0 with 0.1s staggered entrances.
// Motion's mini engine keeps the existing native-browser entrance sequence.
export function usePageMotion(focus) {
  useLayoutEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const running = new Set();
    let observer;
    const reveal = (node, delay = 0) => {
      if (preference.matches || !node.isConnected) return;
      const animation = animate(node, {
        opacity:[0,1],transform:['translateX(-32px)','translateX(0px)'],
      }, {duration:.65,delay:delay/1000,ease:[.16,1,.3,1]});
      running.add(animation);
      Promise.resolve(animation).then(() => running.delete(animation), () => running.delete(animation));
    };
    const stop = () => {
      observer?.disconnect();
      running.forEach(animation => animation.cancel());
      running.clear();
    };
    const start = () => {
      stop();
      if (preference.matches || typeof Element.prototype.animate !== 'function') return;
      document.querySelectorAll('[data-entrance]').forEach(node => {
        reveal(node, Number(node.dataset.entrance) * 100);
      });
      const items = document.querySelectorAll('.page-main section, .project, .timeline-item, .tool, .certificates article, .contact-grid > a, .development-skills li, .footer-grid > *');
      if (!('IntersectionObserver' in window)) return;
      observer = new IntersectionObserver(entries => {
        let sequence = 0;
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          reveal(entry.target, sequence++ * 70);
          observer.unobserve(entry.target);
        });
      }, {threshold: .08});
      items.forEach(node => observer.observe(node));
    };
    start();
    preference.addEventListener('change', start);
    return () => {stop(); preference.removeEventListener('change', start);};
  }, []);

  // Focus mode must also disable ambient CSS effects, regardless of OS settings.
  useLayoutEffect(() => {
    document.documentElement.dataset.focus = String(focus);
    return () => {delete document.documentElement.dataset.focus;};
  }, [focus]);
}

export function Portrait() {
  const firstImgRef = useRef(null);
  const [ready,setReady] = useState(false);
  const [revealed,setRevealed] = useState(false);
  const [index,setIndex] = useState(0);
  const [paused,setPaused] = useState(false);
  const [reduced,setReduced] = useState(() => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    if (firstImgRef.current?.complete) setReady(true);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (reduced) {
      setRevealed(true);
      return;
    }
    const timer = window.setTimeout(() => setRevealed(true), REVEAL_SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [ready, reduced]);

  useEffect(() => {
    if (!ready || !revealed || paused || reduced) return;
    let interval;
    const start = () => {
      window.clearInterval(interval);
      if (document.hidden || document.documentElement.dataset.focus === 'true') return;
      interval = window.setInterval(() => {
        setIndex(current => (current + 1) % portraitPoses.length);
      }, POSE_INTERVAL_MS);
    };
    start();
    document.addEventListener('visibilitychange', start);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', start);
    };
  }, [ready, revealed, paused, reduced]);

  const activePose = portraitPoses[index];
  const nextPose = () => setIndex(current => (current + 1) % portraitPoses.length);

  return <div className="portrait-stage">
    <div className="portrait-halo"/>
    <button type="button" className="portrait-trigger" onClick={nextPose} aria-label={'Change portrait pose (currently: ' + activePose.label + ')'}>
      <div className={'portrait-reveal'+(ready?' is-ready':'')}>
        <svg className="portrait-outline" viewBox="0 0 380 400" fill="none" aria-hidden="true">
          <use href="/assets/profile/poses/pose-1-wave-outline.svg#silhouette"/>
        </svg>
        <div className="portrait-stack">
          {portraitPoses.map((pose, i) => {
            if (i > 0 && !ready) return null;
            const active = i === index;
            return <img
              key={pose.src}
              ref={i === 0 ? firstImgRef : undefined}
              className={'portrait-layer'+(active?' is-active':'')}
              src={pose.src}
              alt={active ? pose.alt : ''}
              aria-hidden={active ? undefined : true}
              width="380"
              height="400"
              fetchPriority={i === 0 ? 'high' : 'low'}
              loading="eager"
              decoding="async"
              onLoad={i === 0 ? () => setReady(true) : undefined}
              onError={i === 0 ? () => setReady(true) : undefined}
            />;
          })}
        </div>
      </div>
    </button>
    <span className="portrait-caption">RAHMAWAN<span>Administration · AI-Native Development</span></span>
    <div className="portrait-controls" role="group" aria-label="Portrait pose controls">
      <div className="portrait-dots">
        {portraitPoses.map((pose, i) => (
          <button
            key={pose.src}
            type="button"
            className="portrait-dot"
            aria-label={'Show pose ' + (i + 1) + ': ' + pose.label}
            aria-current={i === index ? 'true' : undefined}
            onClick={() => setIndex(i)}
          />
        ))}
      </div>
      {!reduced && (
        <button
          type="button"
          className="portrait-pause"
          aria-label={paused ? 'Play pose rotation' : 'Pause pose rotation'}
          aria-pressed={paused}
          onClick={() => setPaused(value => !value)}
        >
          {paused
            ? <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M3 2.2v7.6L9.8 6 3 2.2z"/></svg>
            : <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><rect x="2.5" y="2" width="2.5" height="8" rx="0.7"/><rect x="7" y="2" width="2.5" height="8" rx="0.7"/></svg>
          }
        </button>
      )}
    </div>
  </div>;
}
