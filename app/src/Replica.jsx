import React, {lazy,Suspense,useEffect,useRef,useState} from 'react';
import {Preferences,usePreferences} from './preferences';
import {usePageMotion} from './Motion';
import {Prose} from './Prose';
import {VisitorActivity} from './VisitorActivity';
import {IdCardHero} from './components/ui/id-card-hero';
import {RollingText} from './components/ui/rolling-text';
import {getSharedAudioBus} from './components/ui/audio-bus';

const QuickAccess=lazy(()=>import('./QuickAccess').then(mod=>({default:mod.QuickAccess})));
const Gallery=lazy(()=>import('./ProjectGallery').then(mod=>({default:mod.Gallery})));
import {
  CopyEmailButton,
  LiveWibClock,
  VayroAboutBand,
  VayroBentoBand,
  VayroContactCta,
  VayroCredentialsCarousel,
  VayroGalleryBand,
  VayroProcessBand,
  VayroServicesBand,
  VayroWorkShowcase,
} from './components/ui/vayro-sections';
import {contact,profile,professionalTitle,projects} from './portfolio-data';

const sectionLinks=[
 ['About','#about'],
 ['Work','#work'],
 ['Skills','#skills'],
 ['Experience','#experience'],
 ['Contact','#contact'],
];

const routeToSection={
 '/projects':'work',
 '/work/experience':'experience',
 '/work/skills-and-tools':'skills',
 '/work/contact':'contact',
};

function Header({activeSection}){
 const {dark,setDark,sound,setSound,setQuick}=usePreferences();
 const [scrolled,setScrolled]=useState(false);
 const [menuOpen,setMenuOpen]=useState(false);
 const menuRef=useRef(null),triggerRef=useRef(null);

 useEffect(()=>{
  const onScroll=()=>setScrolled(window.scrollY>12);
  onScroll();
  window.addEventListener('scroll',onScroll,{passive:true});
  return()=>window.removeEventListener('scroll',onScroll);
 },[]);

 useEffect(()=>{
  function outside(e){if(!menuRef.current?.contains(e.target))setMenuOpen(false)}
  function key(e){if(e.key==='Escape'&&menuOpen){setMenuOpen(false);triggerRef.current?.focus()}}
  document.addEventListener('pointerdown',outside);
  document.addEventListener('keydown',key);
  return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',key)};
 },[menuOpen]);

 return <header className={'site-header'+(scrolled?' is-scrolled':'')}>
  <div className="header-inner" ref={menuRef}>
   <a href="#about" className="wordmark has-roll" aria-label="ItsHansDev — Back to top">
    <RollingText>ItsHansDev</RollingText><span className="wordmark-dot" aria-hidden="true"/>
   </a>
   <div className="header-right">
    <nav className="header-nav" aria-label="Main navigation">
     {sectionLinks.map(([label,href])=>{
      const id=href.slice(1);
      const active=activeSection===id;
      return <a key={href} href={href} className={'has-roll'+(active?' target-current':'')} aria-current={active?'true':undefined}><RollingText>{label}</RollingText></a>;
     })}
    </nav>
    <div className="header-actions">
     <button
      type="button"
      className="theme-toggle has-roll"
      aria-label={dark?'Switch to light mode':'Switch to dark mode'}
      aria-pressed={dark}
      title={dark?'Light mode':'Dark mode'}
      onClick={()=>setDark(value=>!value)}
     >
      {dark
       ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2.2M12 19.3v2.2M4.93 4.93l1.56 1.56M17.51 17.51l1.56 1.56M2.5 12h2.2M19.3 12h2.2M4.93 19.07l1.56-1.56M17.51 6.49l1.56-1.56"/></svg>
       : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.7 6.7 0 0 0 9.8 9.8Z"/></svg>
      }
      <span className="theme-toggle-label"><RollingText>{dark?'Light':'Dark'}</RollingText></span>
     </button>
     <button
      type="button"
      className={'sound-toggle'+(sound?' is-sound-on':'')}
      aria-label={sound?'Mute card sound effects':'Enable card sound effects'}
      aria-pressed={sound}
      title={sound?'Sound On (click to mute)':'Sound Muted (click to enable)'}
      onClick={()=>{
       const next=!sound;
       setSound(next);
       if(next){
        const bus=getSharedAudioBus();
        bus.unlock();
        bus.playConfirmationChime();
       }
      }}
     >
      {sound
       ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
       : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>
      }
     </button>
     <button
      type="button"
      className="quick-trigger"
      aria-label="Open Quick Access"
      title="Quick Access (Q)"
      onClick={()=>setQuick(true)}
     >
      <img src="/assets/quick-access.svg" alt="" width="17" height="17"/>
      <kbd>Q</kbd>
     </button>
     <button
      ref={triggerRef}
      type="button"
      className="mobile-menu-trigger"
      aria-label={menuOpen?'Close navigation menu':'Open navigation menu'}
      aria-expanded={menuOpen}
      aria-controls="mobile-navigation"
      onClick={()=>setMenuOpen(open=>!open)}
     >
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
       {menuOpen
        ? <><line x1="4" y1="4" x2="16" y2="16"/><line x1="16" y1="4" x2="4" y2="16"/></>
        : <><line x1="3" y1="6" x2="17" y2="6"/><line x1="3" y1="10" x2="17" y2="10"/><line x1="3" y1="14" x2="17" y2="14"/></>
       }
      </svg>
      <span className="mobile-menu-label">Menu</span>
     </button>
    </div>
   </div>
   <nav id="mobile-navigation" className="mobile-nav-panel" hidden={!menuOpen} aria-label="Mobile navigation">
    {sectionLinks.map(([text,href])=>{
     const id=href.slice(1);
     const active=activeSection===id;
     return <a key={href} href={href} aria-current={active?'true':undefined} onClick={()=>setMenuOpen(false)}>{text}</a>;
    })}
   </nav>
  </div>
 </header>;
}

function Footer(){
 return <footer className="site-footer v-footer">
  <div className="v-footer-inner">
   <div className="v-footer-top">
    <div className="v-footer-hello">
     <span className="v-mono-eyebrow">(SAY HELLO)</span>
     <div className="v-footer-email-row">
      <a className="v-footer-email" href={'mailto:'+contact.email}>
       <span>{contact.email}</span>
       <span className="v-footer-email-arrow" aria-hidden="true">→</span>
      </a>
      <CopyEmailButton email={contact.email}/>
     </div>
    </div>
    <div className="v-footer-clocks">
     <div className="v-clock-block">
      <span className="v-mono-eyebrow">GARUT (WIB)</span>
      <LiveWibClock/>
     </div>
     <div className="v-clock-block">
      <span className="v-mono-eyebrow">DIRECT LINE</span>
      <p className="v-clock-value tabular-nums"><a href={'tel:'+contact.tel}>{contact.phone}</a></p>
     </div>
    </div>
   </div>
   <div className="v-footer-nav-wrap">
    <nav className="v-footer-nav" aria-label="Footer navigation">
     {sectionLinks.map(([label,href])=><a key={href} href={href}>{label}</a>)}
     <a href="/assets/profile/Rahmawan-CV.pdf" target="_blank" rel="noopener noreferrer">Download CV</a>
    </nav>
   </div>
   <VisitorActivity/>
   <div className="copyright">
    <span>© {new Date().getFullYear()} ItsHansDev · Rah Ma Wan</span>
    <div className="v-footer-socials">
     <a href={contact.whatsapp} target="_blank" rel="noreferrer">WhatsApp</a>
     <a href={contact.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
     <a href="https://github.com/rahm2668-cpu" target="_blank" rel="noreferrer">GitHub</a>
     <a href={'mailto:'+contact.email}>Email</a>
    </div>
    <div className="v-footer-end">
     <span className="copyright-hint">Press <kbd>Q</kbd> for Quick Access</span>
     <a className="v-back-top" href="#about">Back to top <span aria-hidden="true">↑</span></a>
    </div>
   </div>
  </div>
 </footer>;
}

function SinglePagePortfolio(){
 const {sound,focus}=usePreferences();
 return <main id="main-content" className="home-main">
  {/* Section 1: Preserved 3-column desktop editorial hero & card-first mobile hero */}
  <div className="hero-shell">
   <section id="about" tabIndex="-1" className="hero page-section">
    <div className="hero-left">
     <h1 className="hero-name" data-entrance="1">Rah Ma Wan</h1>
     <span className="hero-accent-rule" aria-hidden="true" data-entrance="2"/>
     <p className="hero-nickname" data-entrance="2">You can call me Hans.</p>
     <p className="hero-subtitle" data-entrance="3">{professionalTitle}</p>
    </div>
    <div className="hero-visual">
     <IdCardHero soundEnabled={sound&&!focus}/>
    </div>
    <div className="hero-right">
     <p className="hero-desc" data-entrance="4">{profile}</p>
     <div className="hero-actions" data-entrance="5">
      <a className="btn-primary has-roll" href="#work"><RollingText>Explore Work</RollingText></a>
      <a className="btn-secondary has-roll" href="/assets/profile/Rahmawan-CV.pdf" target="_blank" rel="noopener noreferrer"><RollingText>Download CV</RollingText></a>
     </div>
    </div>
   </section>
  </div>

  {/* Section 2: Vayro About statement & 4-col stats */}
  <VayroAboutBand/>

  {/* Section 3: Vayro full-bleed project visual marquee */}
  <VayroGalleryBand/>

  {/* Section 4: Vayro dark Selected Work sticky deck + complete project galleries */}
  <section id="work" tabIndex="-1" className="v-band v-work-band page-section">
   <VayroWorkShowcase/>
   <div id="projects-list" className="v-container v-work-archive">
    <div className="v-work-archive-head">
     <div>
      <span className="v-mono-eyebrow v-mono-eyebrow-dark">(PROJECT ARCHIVE · 01 TO 06)</span>
      <h2 className="v-section-h2 v-section-h2-dark">Complete Project Galleries</h2>
     </div>
     <p className="v-body-dark-muted max-w-[44ch]">
      Inspect interactive screenshots, feature scopes, and live demos across every web application.
     </p>
    </div>
    <div className="projects-list">
     {projects.map((project,projectIndex)=>(
      <article className="project" id={'project-'+project.id} tabIndex="-1" key={project.id}>
       <div className="project-heading">
        <div>
         <p className="eyebrow">{project.category}</p>
         {project.status&&<p className="project-status">{project.status}</p>}
         <h3 className="text-balance leading-snug">{project.title}</h3>
        </div>
        <a className="text-button" href={project.url} target="_blank" rel="noreferrer">Visit website <span aria-hidden="true">↗</span></a>
       </div>
       <Suspense fallback={<div className="project-gallery"><div className="gallery-frame" style={project.imageAspectRatio?{aspectRatio:project.imageAspectRatio}:undefined}/></div>}>
        <Gallery project={project} priority={projectIndex===0}/>
       </Suspense>
       <div className="project-details">
        <Prose className="max-w-[68ch]"><p>{project.description}</p></Prose>
        <div>
         <h4>Built with</h4>
         <div className="tech-stack flex flex-wrap gap-x-5 gap-y-3">
          {(project.technologies||[['nextjs','Next.js'],['react','React']]).map(([icon,label])=>(
           <span key={icon}><img src={'/assets/'+icon+'.svg'} alt="" width="20" height="20"/>{label}</span>
          ))}
         </div>
        </div>
       </div>
       {project.featuresHeading&&<h4 className="v-features-heading mt-6">{project.featuresHeading}</h4>}
       <ul className="project-features grid grid-cols-1 gap-x-6 gap-y-3 text-sm leading-relaxed sm:grid-cols-2">
        {project.features.map(feature=><li key={feature}>{feature}</li>)}
       </ul>
       {project.accessNote&&<p className="project-access-note max-w-[75ch] text-pretty text-xs leading-relaxed">{project.accessNote}</p>}
      </article>
     ))}
    </div>
   </div>
  </section>

  {/* Section 5: Vayro 4-col Capabilities / Services band */}
  <VayroServicesBand id="skills"/>

  {/* Section 6: Vayro dark Experience Process Scrubber */}
  <VayroProcessBand id="experience"/>

  {/* Section 7: Vayro cool ice-gray Education & Stack Bento */}
  <VayroBentoBand/>

  {/* Section 8: Vayro hairline Credentials & Organizations Carousel */}
  <VayroCredentialsCarousel/>
 </main>;
}

export function App(){
 const [quick,setQuick]=useState(false);
 const [dark,setDark]=useState(()=>localStorage.getItem('rahmawan-editorial-theme')==='dark');
 const [focus,setFocus]=useState(()=>localStorage.getItem('rahmawan-focus')==='true');
 const [sound,setSound]=useState(()=>localStorage.getItem('rahmawan-sound')!=='false');
 const [activeSection,setActiveSection]=useState('about');
 usePageMotion(focus);

 useEffect(()=>{
  document.title='ItsHansDev — Rah Ma Wan Portfolio';
  const cleanPath=location.pathname.replace(/\/$/,'')||'/';
  const targetId=location.hash?location.hash.slice(1):routeToSection[cleanPath];
  if(targetId){
   const node=document.getElementById(targetId);
   if(node){
    setActiveSection(targetId.startsWith('project-')?'work':targetId);
    requestAnimationFrame(()=>node.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
   }
  }
 },[]);

 // Single source of truth for active section highlight so exactly ONE nav item is ever underlined
 useEffect(()=>{
  const ids=['about','work','skills','experience','contact'];
  let rafId=0;
  const syncActive=()=>{
   rafId=0;
   const triggerLine=Math.min(220,(window.innerHeight||900)*0.3);
   let current='about';
   for(const id of ids){
    const el=document.getElementById(id);
    if(el&&el.getBoundingClientRect().top<=triggerLine)current=id;
   }
   const atBottom=window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-40;
   if(atBottom)current='contact';
   setActiveSection(prev=>(prev===current?prev:current));
  };
  const onScroll=()=>{if(!rafId)rafId=window.requestAnimationFrame(syncActive)};
  syncActive();
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',onScroll,{passive:true});
  window.addEventListener('hashchange',syncActive);
  return()=>{
   if(rafId)window.cancelAnimationFrame(rafId);
   window.removeEventListener('scroll',onScroll);
   window.removeEventListener('resize',onScroll);
   window.removeEventListener('hashchange',syncActive);
  };
 },[]);

 useEffect(()=>{
  document.documentElement.classList.toggle('dark',dark);
  document.documentElement.dataset.theme=dark?'dark':'light';
  localStorage.setItem('rahmawan-editorial-theme',dark?'dark':'light');
 },[dark]);

 useEffect(()=>{localStorage.setItem('rahmawan-focus',String(focus))},[focus]);
 useEffect(()=>{localStorage.setItem('rahmawan-sound',String(sound))},[sound]);

 useEffect(()=>{
  const key=e=>{
   if(e.key.toLowerCase()==='q'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/input|textarea|select/i.test(e.target.tagName)&&!e.target.isContentEditable){
    e.preventDefault();
    setQuick(x=>!x);
   }
  };
  document.addEventListener('keydown',key);
  return()=>document.removeEventListener('keydown',key);
 },[]);

 return <Preferences.Provider value={{dark,setDark,focus,setFocus,sound,setSound,quick,setQuick}}>
  <div className={'portfolio-app font-portfolio antialiased'+(focus?' focus-mode':'')}>
   <a className="skip-link" href="#main-content">Skip to content</a>
   <Header activeSection={activeSection}/>
   <SinglePagePortfolio/>
   <VayroContactCta id="contact"/>
   <Footer/>
  </div>
  {quick&&<Suspense fallback={null}><QuickAccess/></Suspense>}
 </Preferences.Provider>;
}
