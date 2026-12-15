import React, {useEffect, useRef, useState} from 'react';
import {
  certificates,
  contact,
  experience,
  organizations,
  practiceProjects,
  projects,
  skills,
  tools,
  webSkills,
} from '../../portfolio-data';

const ABOUT_STATEMENT_WORDS = [
  'Administration,', 'data', 'accuracy,', 'and', 'modern', 'web', 'systems', 'built',
  'with', 'discipline,', 'hospitality', 'standards,', 'and', 'quiet', 'attention', 'to', 'detail.',
];

const ABOUT_STATS = [
  {target: 6, suffix: '', label: 'Web projects built', decimals: 0},
  {target: 6, suffix: '', label: 'Verified certifications', decimals: 0},
  {target: 3.61, suffix: '', label: 'Management GPA · Uniga', decimals: 2},
  {target: 5, suffix: '+', label: 'Work & freelance roles', decimals: 0},
];

const DISCIPLINES = [
  {
    num: '01',
    title: 'Administration & Data',
    desc: 'Structured document archiving, Excel data processing, and accurate operational reporting.',
    art: 'admin',
  },
  {
    num: '02',
    title: 'Hospitality Operations',
    desc: 'Service-minded coordination, guest reception workflows, and hotel property systems.',
    art: 'hospitality',
  },
  {
    num: '03',
    title: 'Front-End & UI Systems',
    desc: 'Responsive React, Next.js, TypeScript, and Tailwind interfaces built with clarity.',
    art: 'frontend',
  },
  {
    num: '04',
    title: 'Event & HR Workflows',
    desc: 'Role-based HRIS planning, QR guestbook check-in, and tailored digital invitations.',
    art: 'workflows',
  },
];

const PROJECT_YEAR_TAG = {
  majuplus: '2026 · IN DEV',
  sapatamu: '2026 · DEMO',
  'wedding-v2': '2025 · LIVE',
  wedding: '2025 · LIVE',
  hotel: '2025 · LIVE',
  ota: '2025 · DEMO',
};

const MARQUEE_CARDS = projects.map((project, index) => ({
  id: project.id,
  num: String(index + 1).padStart(2, '0'),
  title: project.title.split(' - ')[0],
  category: project.category.split(' · ')[0].split(' / ')[0],
  image: '/assets/projects/' + project.slides[0][0],
  alt: project.slides[0][1] + ' — ' + project.title,
}));

function prefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function formatWibClock() {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Jakarta',
    }).format(new Date());
  } catch {
    return '09:00';
  }
}

function DisciplineArtwork({type}) {
  if (type === 'admin') {
    return (
      <svg className="v-service-art-svg" viewBox="0 0 320 300" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="v-art-admin" x1="0" y1="0" x2="320" y2="300" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F4F1EA" />
            <stop offset="100%" stopColor="#E4DFD4" />
          </linearGradient>
        </defs>
        <rect width="320" height="300" rx="14" fill="url(#v-art-admin)" />
        <rect x="46" y="42" width="164" height="216" rx="12" fill="#FFFFFF" stroke="#D8D2C5" />
        <rect x="68" y="70" width="64" height="7" rx="3.5" fill="#0F243E" />
        <rect x="68" y="92" width="118" height="5" rx="2.5" fill="#B8C2CE" />
        <rect x="68" y="108" width="96" height="5" rx="2.5" fill="#D5DCE4" />
        <rect x="68" y="136" width="120" height="36" rx="8" fill="#F6F3EC" />
        <rect x="80" y="149" width="44" height="10" rx="4" fill="#C5A25D" />
        <rect x="134" y="149" width="42" height="10" rx="4" fill="#0F243E" fillOpacity=".16" />
        <rect x="68" y="186" width="120" height="44" rx="8" fill="#0F243E" />
        <rect x="82" y="201" width="56" height="6" rx="3" fill="#FDFBF7" />
        <rect x="82" y="214" width="84" height="4" rx="2" fill="#C5A25D" />
        <rect x="176" y="88" width="98" height="124" rx="12" fill="#0F243E" fillOpacity=".92" />
        <circle cx="225" cy="134" r="24" stroke="#C5A25D" strokeWidth="2.5" />
        <path d="M214 134l7 7 15-16" stroke="#FDFBF7" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="200" y="176" width="50" height="5" rx="2.5" fill="#FDFBF7" fillOpacity=".85" />
        <rect x="208" y="189" width="34" height="4" rx="2" fill="#C5A25D" />
      </svg>
    );
  }
  if (type === 'hospitality') {
    return (
      <svg className="v-service-art-svg" viewBox="0 0 320 300" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="v-art-hosp" x1="0" y1="0" x2="320" y2="300" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#132946" />
            <stop offset="100%" stopColor="#081220" />
          </linearGradient>
        </defs>
        <rect width="320" height="300" rx="14" fill="url(#v-art-hosp)" />
        <circle cx="160" cy="150" r="96" stroke="#C5A25D" strokeOpacity=".28" strokeWidth="1.5" />
        <circle cx="160" cy="150" r="68" stroke="#FDFBF7" strokeOpacity=".16" strokeWidth="1.5" />
        <path d="M98 188C98 153.758 125.758 126 160 126C194.242 126 222 153.758 222 188H98Z" fill="#C5A25D" fillOpacity=".92" />
        <rect x="82" y="192" width="156" height="12" rx="6" fill="#FDFBF7" />
        <rect x="150" y="106" width="20" height="10" rx="5" fill="#FDFBF7" />
        <rect x="157" y="114" width="6" height="14" fill="#FDFBF7" />
        <circle cx="222" cy="84" r="18" fill="#1E3B61" stroke="#C5A25D" strokeOpacity=".6" />
        <circle cx="222" cy="84" r="5" fill="#C5A25D" />
      </svg>
    );
  }
  if (type === 'frontend') {
    return (
      <svg className="v-service-art-svg" viewBox="0 0 320 300" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="v-art-fe" x1="0" y1="0" x2="320" y2="300" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E9EEF2" />
            <stop offset="100%" stopColor="#D6DFE8" />
          </linearGradient>
        </defs>
        <rect width="320" height="300" rx="14" fill="url(#v-art-fe)" />
        <rect x="34" y="46" width="252" height="208" rx="14" fill="#0F243E" />
        <circle cx="56" cy="68" r="4" fill="#C5A25D" />
        <circle cx="70" cy="68" r="4" fill="#526985" />
        <circle cx="84" cy="68" r="4" fill="#526985" />
        <line x1="34" y1="86" x2="286" y2="86" stroke="#223856" />
        <rect x="54" y="106" width="96" height="124" rx="10" fill="#183254" />
        <rect x="68" y="124" width="54" height="6" rx="3" fill="#C5A25D" />
        <rect x="68" y="142" width="68" height="44" rx="6" fill="#0B192C" />
        <rect x="68" y="198" width="62" height="6" rx="3" fill="#FDFBF7" fillOpacity=".75" />
        <rect x="166" y="106" width="100" height="56" rx="10" fill="#FDFBF7" />
        <rect x="180" y="122" width="58" height="6" rx="3" fill="#0F243E" />
        <rect x="180" y="136" width="70" height="5" rx="2.5" fill="#94A3B8" />
        <rect x="166" y="174" width="100" height="56" rx="10" fill="#C5A25D" />
        <rect x="180" y="192" width="52" height="6" rx="3" fill="#0B1626" />
        <rect x="180" y="206" width="68" height="5" rx="2.5" fill="#0B1626" fillOpacity=".5" />
      </svg>
    );
  }
  return (
    <svg className="v-service-art-svg" viewBox="0 0 320 300" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="v-art-wf" x1="0" y1="0" x2="320" y2="300" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5F2EB" />
          <stop offset="100%" stopColor="#E6E1D5" />
        </linearGradient>
      </defs>
      <rect width="320" height="300" rx="14" fill="url(#v-art-wf)" />
      <path d="M88 94H180C208 94 226 112 226 140V148C226 176 208 194 180 194H132" stroke="#0F243E" strokeWidth="2.5" strokeDasharray="6 6" />
      <rect x="44" y="64" width="104" height="58" rx="12" fill="#0F243E" />
      <circle cx="68" cy="93" r="10" fill="#C5A25D" />
      <rect x="88" y="84" width="44" height="6" rx="3" fill="#FDFBF7" />
      <rect x="88" y="96" width="32" height="4" rx="2" fill="#94A3B8" />
      <rect x="172" y="122" width="104" height="58" rx="12" fill="#FFFFFF" stroke="#D5CFC1" />
      <circle cx="196" cy="151" r="10" fill="#0F243E" />
      <rect x="216" y="142" width="44" height="6" rx="3" fill="#0F243E" />
      <rect x="216" y="154" width="32" height="4" rx="2" fill="#94A3B8" />
      <rect x="78" y="180" width="124" height="58" rx="12" fill="#C5A25D" />
      <rect x="98" y="200" width="66" height="6" rx="3" fill="#0B1626" />
      <rect x="98" y="213" width="84" height="5" rx="2.5" fill="#0B1626" fillOpacity=".55" />
    </svg>
  );
}

export function VayroAboutBand() {
  const sectionRef = useRef(null);
  const statsRef = useRef(null);
  const [revealProgress, setRevealProgress] = useState(1);
  const [statsVisible, setStatsVisible] = useState(false);
  const [counts, setCounts] = useState(() => ABOUT_STATS.map(item => item.target));

  useEffect(() => {
    if (prefersReducedMotion()) {
      setRevealProgress(1);
      setStatsVisible(true);
      return;
    }

    let rafId = 0;
    const updateReveal = () => {
      rafId = 0;
      const node = sectionRef.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const raw = (vh * 0.88 - rect.top) / (vh * 0.62);
      setRevealProgress(Math.max(0.18, Math.min(1, raw)));
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateReveal);
    };

    updateReveal();
    window.addEventListener('scroll', onScroll, {passive: true});
    window.addEventListener('resize', onScroll, {passive: true});
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  useEffect(() => {
    const node = statsRef.current;
    if (!node || typeof IntersectionObserver === 'undefined' || prefersReducedMotion()) {
      setStatsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setStatsVisible(true);
        observer.disconnect();
      }
    }, {threshold: 0.1});
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!statsVisible || prefersReducedMotion()) {
      setCounts(ABOUT_STATS.map(item => item.target));
      return;
    }
    let rafId = 0;
    const start = performance.now();
    const duration = 560;
    const tick = now => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setCounts(ABOUT_STATS.map(item => item.target * eased));
      if (t < 1) rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => { if (rafId) window.cancelAnimationFrame(rafId); };
  }, [statsVisible]);

  const activeWordCount = Math.round(revealProgress * ABOUT_STATEMENT_WORDS.length);

  return (
    <section ref={sectionRef} className="v-band v-about-band" aria-label="About Rah Ma Wan">
      <div className="v-container">
        <div className="v-top-meta">
          <span className="v-mono-eyebrow">(ABOUT)</span>
          <span className="v-mono-eyebrow">GARUT · WEST JAVA</span>
        </div>

        <div className="v-about-split">
          <div className="v-about-left">
            <p className="v-body-muted">
              Management graduate from Universitas Garut experienced in office administration,
              Microsoft Excel tracking, hospitality HRIS &amp; Xero accounting practice, and full-stack web engineering.
            </p>
            <a className="v-pill v-pill-outline" href="#experience">
              <span>How I work</span>
              <span className="v-pill-dot" aria-hidden="true" />
            </a>
          </div>

          <h2 className="v-about-statement">
            {ABOUT_STATEMENT_WORDS.map((word, index) => (
              <span
                key={word + '-' + index}
                className={'v-reveal-word' + (index < activeWordCount ? ' is-lit' : '')}
              >
                {word}{' '}
              </span>
            ))}
          </h2>
        </div>

        <div ref={statsRef} className="v-stats-grid">
          {ABOUT_STATS.map((stat, index) => {
            const val = counts[index] ?? stat.target;
            const formatted = stat.decimals > 0
              ? val.toFixed(stat.decimals)
              : String(Math.round(val)).padStart(2, '0');
            return (
              <div key={stat.label} className="v-stat-cell">
                <p className="v-stat-num tabular-nums">{formatted}{stat.suffix}</p>
                <p className="v-stat-label">{stat.label}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function VayroGalleryBand() {
  const bandRef = useRef(null);
  const [inView, setInView] = useState(true);
  const loopItems = [...MARQUEE_CARDS, ...MARQUEE_CARDS];

  useEffect(() => {
    const el = bandRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      entries => setInView(entries.some(entry => entry.isIntersecting)),
      {rootMargin: '160px 0px'},
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={bandRef} className={'v-band v-gallery-band' + (inView ? '' : ' is-offscreen')} aria-label="Selected project previews">
      <div className="v-marquee-viewport">
        <div className="v-marquee-track">
          {loopItems.map((item, idx) => {
            const duplicate = idx >= MARQUEE_CARDS.length;
            return (
              <a
                key={item.id + '-' + idx}
                href={'#project-' + item.id}
                className="v-marquee-card"
                aria-hidden={duplicate ? 'true' : undefined}
                tabIndex={duplicate ? -1 : undefined}
              >
                <img src={item.image} alt={duplicate ? '' : item.alt} width="440" height="278" loading="lazy" decoding="async" />
                <div className="v-marquee-caption">
                  <span className="v-mono-tag">{item.num}</span>
                  <span className="v-marquee-title">{item.title}</span>
                  <span className="v-marquee-cat">{item.category}</span>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function VayroWorkShowcase() {
  const trackRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let rafId = 0;

    const updateFromScroll = () => {
      rafId = 0;
      const track = trackRef.current;
      if (!track || window.innerWidth <= 960) return;
      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - window.innerHeight);
      const progress = Math.max(0, Math.min(0.9999, -rect.top / scrollable));
      const next = Math.min(projects.length - 1, Math.floor(progress * projects.length));
      setActiveIndex(prev => (prev === next ? prev : next));
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateFromScroll);
    };

    updateFromScroll();
    window.addEventListener('scroll', onScroll, {passive: true});
    window.addEventListener('resize', onScroll, {passive: true});
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const activeProject = projects[activeIndex] || projects[0];
  const shortName = activeProject.title.split(' - ')[0].toUpperCase();
  const shortCat = activeProject.category.toUpperCase();
  const yearBadge = PROJECT_YEAR_TAG[activeProject.id] || '2025';
  const totalLabel = String(projects.length).padStart(2, '0');

  return (
    <div className="v-work-stage-wrap">
      <div className="v-container v-work-header">
        <div>
          <span className="v-mono-eyebrow v-mono-eyebrow-dark">(SELECTED WORK 2021 TO 2026)</span>
          <h2 className="v-display-h2 v-display-h2-dark">Selected work</h2>
        </div>
        <div className="v-work-header-right">
          <p className="v-body-dark-muted">
            Web applications built for hospitality HRIS, event reception, hotel operations, and personalized digital invitations.
          </p>
          <a className="v-pill v-pill-dark-outline" href="#projects-list">
            <span>View full archive</span>
            <span className="v-pill-dot" aria-hidden="true" />
          </a>
        </div>
      </div>

      <div ref={trackRef} className="v-work-scroll-track">
        <div className="v-work-sticky-frame">
          <div className="v-container v-work-stage-grid">
            <div className="v-work-index-col">
              <div className="v-work-counter tabular-nums" aria-live="polite">
                <span className="v-work-counter-main">{String(activeIndex + 1).padStart(2, '0')}</span>
                <span className="v-work-counter-total">/{totalLabel}</span>
              </div>
              <div className="v-work-stepper" role="tablist" aria-label="Select featured project">
                {projects.map((project, index) => (
                  <button
                    key={project.id}
                    type="button"
                    role="tab"
                    aria-selected={index === activeIndex}
                    className={'v-work-step-btn' + (index === activeIndex ? ' is-active' : '')}
                    onClick={() => setActiveIndex(index)}
                  >
                    {String(index + 1).padStart(2, '0')}
                  </button>
                ))}
              </div>
            </div>

            <div className="v-work-deck-col">
              <div className="v-work-deck">
                {projects.map((project, index) => {
                  const offset = index - activeIndex;
                  const isHidden = offset < 0 || offset > 3;
                  const scale = offset >= 0 ? Math.max(0.86, 1 - offset * 0.045) : 1.04;
                  const translateY = offset >= 0 ? -offset * 14 : 28;
                  const opacity = isHidden ? 0 : Math.max(0.32, 1 - offset * 0.22);
                  return (
                    <a
                      key={project.id}
                      href={'#project-' + project.id}
                      className={'v-work-deck-card' + (offset === 0 ? ' is-current' : '')}
                      style={{
                        zIndex: projects.length - offset,
                        transform: `translate3d(0, ${translateY}px, 0) scale(${scale})`,
                        opacity,
                        pointerEvents: offset === 0 ? 'auto' : 'none',
                      }}
                      tabIndex={offset === 0 ? 0 : -1}
                      aria-hidden={offset !== 0 ? 'true' : undefined}
                    >
                      <img
                        src={'/assets/projects/' + project.slides[0][0]}
                        alt={project.slides[0][1] + ' — ' + project.title}
                        width="720"
                        height="460"
                        loading="lazy"
                        decoding="async"
                      />
                      <div className="v-work-deck-scrim" aria-hidden="true" />
                      {offset === 0 && (
                        <div className="v-work-deck-pills" aria-hidden="true">
                          <span>{shortName}</span>
                          <span>{shortCat}</span>
                          <span>{yearBadge}</span>
                        </div>
                      )}
                    </a>
                  );
                })}
              </div>
              <p className="v-keep-scrolling" aria-hidden="true">KEEP SCROLLING</p>
            </div>

            <div className="v-work-detail-col">
              {activeProject.status && (
                <span className="v-dark-status-pill">{activeProject.status}</span>
              )}
              <h3 className="v-work-detail-title">{activeProject.title}</h3>
              <p className="v-work-detail-desc">{activeProject.description}</p>
              <div className="v-work-detail-links">
                <a className="v-mono-link" href={activeProject.url} target="_blank" rel="noreferrer">
                  VISIT WEBSITE <span aria-hidden="true">→</span>
                </a>
                <a className="v-mono-link v-mono-link-muted" href={'#project-' + activeProject.id}>
                  INSPECT GALLERY <span aria-hidden="true">↓</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function VayroServicesBand({id = 'skills'} = {}) {
  return (
    <section id={id} tabIndex="-1" className="v-band v-services-band page-section">
      <div className="v-container">
        <div className="v-centered-header">
          <span className="v-mono-eyebrow">(CAPABILITIES)</span>
          <h2 className="v-section-h2">What I do</h2>
          <p className="v-body-muted v-centered-lead">
            Four core areas connecting structured administration, hospitality service standards,
            and clean full-stack web engineering.
          </p>
          <a className="v-pill v-pill-outline" href="/assets/profile/Rahmawan-CV.pdf" target="_blank" rel="noopener noreferrer">
            <span>Download CV</span>
            <span className="v-pill-dot" aria-hidden="true" />
          </a>
        </div>

        <div className="v-services-grid">
          {DISCIPLINES.map(item => (
            <div key={item.num} className="v-service-col">
              <span className="v-mono-index">{item.num}</span>
              <h3 className="v-service-title">{item.title}</h3>
              <p className="v-service-desc">{item.desc}</p>
              <div className="v-service-art">
                <DisciplineArtwork type={item.art} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function VayroProcessBand({id = 'experience'} = {}) {
  const trackRef = useRef(null);
  const manualLockUntil = useRef(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [scrubberPct, setScrubberPct] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let rafId = 0;

    const updateFromScroll = () => {
      rafId = 0;
      if (Date.now() < manualLockUntil.current) return;
      const track = trackRef.current;
      if (!track || window.innerWidth <= 960) return;
      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - window.innerHeight);
      const progress = Math.max(0, Math.min(1, -rect.top / scrollable));
      setScrubberPct(progress * 100);
      const next = Math.min(experience.length - 1, Math.floor(progress * experience.length * 0.999));
      setStepIndex(prev => (prev === next ? prev : next));
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateFromScroll);
    };

    updateFromScroll();
    window.addEventListener('scroll', onScroll, {passive: true});
    window.addEventListener('resize', onScroll, {passive: true});
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const selectStep = index => {
    manualLockUntil.current = Date.now() + 900;
    setStepIndex(index);
    setScrubberPct(experience.length > 1 ? (index / (experience.length - 1)) * 100 : 0);
  };

  const current = experience[stepIndex] || experience[0];
  const indicatorLeft = Math.max(6, Math.min(94, scrubberPct));

  return (
    <section id={id} tabIndex="-1" className="v-band v-process-band page-section">
      <div className="v-container v-process-header">
        <div>
          <span className="v-mono-eyebrow v-mono-eyebrow-dark">(EXPERIENCE · 01 TO {String(experience.length).padStart(2, '0')})</span>
          <h2 className="v-section-h2 v-section-h2-dark">Career journey</h2>
        </div>
        <p className="v-body-dark-muted v-process-sub">
          Hands-on roles across front-end internships, freelance digital services, office administration, and daily customer service.
        </p>
      </div>

      <div ref={trackRef} className="v-process-scroll-track">
        <div className="v-process-sticky-frame">
          <div className="v-container v-process-stage">
            <p className="v-process-role-meta">
              <span>{current.date}</span>
              {current.location && <span>· {current.location}</span>}
              <span>· {current.role}</span>
            </p>
            <h3 className="v-process-step-title">{current.company}</h3>

            <div className="v-process-card">
              <div className="v-process-card-head">
                <span className="v-mono-tag-dark">ROLE {String(stepIndex + 1).padStart(3, '0')}</span>
                <span className="v-process-card-role">{current.role}</span>
              </div>
              <ul className="v-process-points">
                {current.points.map(point => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </div>

            <div className="v-process-step-tabs" role="tablist" aria-label="Work experience roles">
              {experience.map((item, idx) => (
                <button
                  key={item.company}
                  type="button"
                  role="tab"
                  aria-selected={idx === stepIndex}
                  className={'v-process-tab' + (idx === stepIndex ? ' is-active' : '')}
                  onClick={() => selectStep(idx)}
                >
                  <span className="v-mono-tab-idx">{String(idx + 1).padStart(2, '0')}</span>
                  <span>{item.company}</span>
                </button>
              ))}
            </div>

            <div className="v-ruler-wrap" aria-hidden="true">
              <div className="v-ruler-ticks">
                {Array.from({length: 61}, (_, i) => (
                  <span key={i} className={'v-tick' + (i % 15 === 0 ? ' is-major' : '')} />
                ))}
              </div>
              <div className="v-ruler-head" style={{left: `${indicatorLeft}%`}}>
                <span className="v-ruler-caret" />
                <span className="v-ruler-line" />
                <span className="v-ruler-badge">STEP {String(stepIndex + 1).padStart(3, '0')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Self-Initiated Hospitality Practice Projects (P&C Coordinator + FAT) */}
      <div id="practice-projects" className="v-container v-practice-wrap">
        <div className="v-practice-section-head">
          <div>
            <span className="v-mono-eyebrow v-mono-eyebrow-dark">
              (SELF-INITIATED PRACTICE PROJECTS · 01 TO {String(practiceProjects.length).padStart(2, '0')})
            </span>
            <h3 className="v-section-h2 v-section-h2-dark">Personal Practice Portfolios</h3>
          </div>
          <p className="v-body-dark-muted v-practice-section-sub">
            Two hands-on hospitality case studies built with synthetic datasets in GajiHub HRIS, Xero Cloud Accounting, and Microsoft Excel—complete with full slide decks.
          </p>
        </div>

        <div className="v-practice-grid">
          {practiceProjects.map((practice, idx) => (
            <article key={practice.id} className="v-practice-card">
              <div className="v-practice-card-top">
                <span className="v-mono-tag-dark">
                  {String(idx + 1).padStart(2, '0')} · {practice.eyebrow}
                </span>
                <span className="v-practice-badge">{practice.badge}</span>
              </div>

              <h4 className="v-practice-title">{practice.title}</h4>
              <p className="v-practice-sub">{practice.subtitle}</p>

              <div className="v-practice-metrics">
                {practice.metrics.map(([num, label]) => (
                  <div key={label} className="v-practice-metric">
                    <strong className="tabular-nums">{num}</strong>
                    <span>{label}</span>
                  </div>
                ))}
              </div>

              <div className="v-practice-tools" aria-label="Tools and standards used">
                {practice.tools.map(tool => (
                  <span key={tool} className="v-practice-tool-chip">{tool}</span>
                ))}
              </div>

              <ul className="v-process-points v-practice-points">
                {practice.points.map(point => (
                  <li key={point}>{point}</li>
                ))}
              </ul>

              <div className="v-practice-footer">
                <span className="v-practice-note">Synthetic hotel dataset · Full slide deck</span>
                <a
                  className="v-pill v-pill-white v-practice-cta"
                  href={practice.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>{practice.pdfLabel}</span>
                  <span aria-hidden="true">↗</span>
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function VayroBentoBand() {
  return (
    <section className="v-band v-bento-band" aria-label="Education, tools, and technical stack">
      <div className="v-container">
        <div className="v-split-header">
          <div>
            <span className="v-mono-eyebrow">(EDUCATION &amp; STACK)</span>
            <h2 className="v-section-h2">Structured foundations<br />for reliable execution</h2>
          </div>
          <div className="v-split-header-right">
            <p className="v-body-muted">
              Academic management grounding, daily office software fluency, and modern front-end frameworks in one toolkit.
            </p>
            <a className="v-pill v-pill-solid" href="#contact">
              <span>Get in touch</span>
              <span className="v-pill-dot" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="v-bento-grid">
          <div className="v-bento-card v-bento-portrait">
            <img
              src="/assets/profile/poses/pose-2-arms-crossed.png"
              alt="Rah Ma Wan (Hans)"
              width="380"
              height="400"
              loading="lazy"
              decoding="async"
            />
            <div className="v-bento-portrait-scrim" aria-hidden="true" />
            <div className="v-bento-portrait-foot">
              <span className="v-bento-brand-mark">UNIVERSITAS GARUT</span>
              <span className="v-bento-brand-sub">Management · Class of 2022</span>
            </div>
          </div>

          <div className="v-bento-card v-bento-white">
            <div className="v-bento-stars" aria-hidden="true">
              <span className="v-bento-badge-gold">GPA 3.61 / 4.00</span>
            </div>
            <div className="v-bento-edu-body">
              <p className="v-bento-quote">
                Bachelor of Economics – Management (2018–2022), awarded the Academic Achievement Scholarship (PPA) by the Ministry of Education, Culture, Research, and Technology.
              </p>
            </div>
            <div className="v-bento-foot-meta">
              <strong>Universitas Garut</strong>
              <span>PPA Scholarship Recipient</span>
            </div>
          </div>

          <div className="v-bento-card v-bento-dark">
            <div className="v-bento-metric-top">
              <span className="v-bento-big-num tabular-nums">{webSkills.length}+</span>
              <span className="v-bento-metric-label">Web Technologies</span>
            </div>
            <div className="v-bento-tech-grid">
              {webSkills.map(([name, icon]) => (
                <span key={name} className="v-bento-tech-chip">
                  <img src={'/assets/' + icon + '.svg'} alt="" width="16" height="16" loading="lazy" />
                  <span>{name}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="v-bento-card v-bento-white">
            <div className="v-bento-metric-top">
              <span className="v-bento-big-num v-bento-big-num-dark tabular-nums">{tools.length}</span>
              <span className="v-bento-metric-label v-bento-metric-label-light">Daily Tools &amp; Core Skills</span>
            </div>
            <ul className="v-bento-tool-list">
              {tools.map(([title, , icon]) => (
                <li key={title}>
                  <img src={'/assets/' + icon + '.svg'} alt="" width="18" height="18" loading="lazy" />
                  <span>{title}</span>
                </li>
              ))}
            </ul>
            <div className="v-bento-skill-chips">
              {skills.slice(0, 6).map(skill => (
                <span key={skill}>{skill}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function VayroCredentialsCarousel() {
  const scrollerRef = useRef(null);

  const slideBy = direction => {
    const node = scrollerRef.current;
    if (!node) return;
    const step = Math.max(300, Math.round(node.clientWidth * 0.72));
    node.scrollBy({left: direction * step, behavior: prefersReducedMotion() ? 'auto' : 'smooth'});
  };

  return (
    <section className="v-band v-carousel-band" aria-label="Certifications and organizational experience">
      <div className="v-container">
        <div className="v-carousel-header">
          <div>
            <span className="v-mono-eyebrow">(CREDENTIALS &amp; ORGANIZATIONS)</span>
            <h2 className="v-section-h2 v-two-tone-h2">
              Verified credentials and{' '}
              <span>organizational leadership</span>
            </h2>
          </div>
          <div className="v-carousel-arrows">
            <button type="button" className="v-circle-btn" onClick={() => slideBy(-1)} aria-label="Scroll credentials left">
              ←
            </button>
            <button type="button" className="v-circle-btn" onClick={() => slideBy(1)} aria-label="Scroll credentials right">
              →
            </button>
          </div>
        </div>
      </div>

      <div className="v-carousel-shell">
        <div ref={scrollerRef} className="v-carousel-track" tabIndex="0" aria-label="Certifications and campus organizations list">
          <div className="v-cred-col v-cred-col-metric">
            <p className="v-cred-giant tabular-nums">{certificates.length}</p>
            <p className="v-cred-metric-sub">Verified industry, web &amp; English certificates (2021–2026)</p>
          </div>

          <div className="v-cred-col v-cred-col-crest">
            <div className="v-crest-shield" aria-hidden="true">
              <span className="v-crest-top">UNIGA</span>
              <span className="v-crest-banner">GPA 3.61</span>
              <span className="v-crest-bottom">PPA SCHOLAR</span>
            </div>
            <div className="v-cred-crest-copy">
              <p className="v-cred-issuer">Universitas Garut</p>
              <p className="v-cred-title-sm">Bachelor of Economics, 2022</p>
            </div>
          </div>

          {certificates.map(([title, detail], idx) => {
            const [issuer, year] = detail.split(' · ');
            return (
              <article key={title} className="v-cred-col">
                <p className="v-cred-org-mark">CERTIFIED {year ? '· ' + year : ''}</p>
                <div className="v-cred-body">
                  <span className="v-cred-quote-mark" aria-hidden="true">{String(idx + 1).padStart(2, '0')}</span>
                  <h3>{title}</h3>
                </div>
                <div className="v-cred-author">
                  <strong>{issuer || detail}</strong>
                  <span>{year ? 'Completed ' + year : 'Verified credential'}</span>
                </div>
              </article>
            );
          })}

          {organizations.map(org => (
            <article key={org.company} className="v-cred-col v-cred-col-org">
              <p className="v-cred-org-mark">ORGANIZATION · {org.date}</p>
              <div className="v-cred-body">
                <span className="v-cred-quote-mark" aria-hidden="true">“</span>
                <h3>{org.role}</h3>
                <p className="v-cred-org-summary">{org.points[0]} {org.points[1]}</p>
              </div>
              <div className="v-cred-author">
                <strong>{org.company}</strong>
                <span>{org.date}</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function VayroContactCta({id = 'contact'} = {}) {
  return (
    <div className="v-band v-contact-footer-wrap">
      <section id={id} tabIndex="-1" className="v-contact-section page-section">
        <div className="v-cta-card">
          <h2 className="v-cta-headline">
            Have a role or project<br />
            <span>in mind?</span>
          </h2>

          <div className="v-cta-divider" aria-hidden="true" />

          <div className="v-cta-bottom">
            <div className="v-cta-copy">
              <p>
                Tell me about your team, hospitality operations, or web application. I reply promptly with clear next steps.
              </p>
              <div className="v-cta-quick-links">
                <a href={contact.whatsapp} target="_blank" rel="noreferrer">WhatsApp ↗</a>
                <span aria-hidden="true">·</span>
                <a href={'tel:' + contact.tel}>{contact.phone}</a>
                <span aria-hidden="true">·</span>
                <a href={contact.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a>
              </div>
            </div>
            <div className="v-cta-actions">
              <a className="v-pill v-pill-white" href={'mailto:' + contact.email}>
                <span>Send an email</span>
                <span className="v-pill-dot" aria-hidden="true" />
              </a>
              <a className="v-pill v-pill-dark-outline" href="/assets/profile/Rahmawan-CV.pdf" target="_blank" rel="noopener noreferrer">
                <span>Download CV</span>
                <span className="v-pill-dot" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export function CopyEmailButton({email}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard?.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable; mailto link remains directly beside this button.
    }
  };

  return (
    <button
      type="button"
      className={'v-copy-pill' + (copied ? ' is-copied' : '')}
      onClick={handleCopy}
      aria-label={copied ? 'Email copied to clipboard' : 'Copy email address ' + email}
    >
      <span aria-live="polite">{copied ? 'Copied ✓' : 'Copy'}</span>
    </button>
  );
}

export function LiveWibClock() {
  const [wibTime, setWibTime] = useState(() => formatWibClock());

  useEffect(() => {
    const sync = () => setWibTime(formatWibClock());
    sync();
    const timer = window.setInterval(sync, 30000);
    return () => window.clearInterval(timer);
  }, []);

  return <p className="v-clock-value tabular-nums">• {wibTime}</p>;
}
