import {Dialog,DialogPanel,DialogTitle} from '@headlessui/react';
import {PreferenceToggle} from './ui-styles';
import {Preferences,usePreferences} from './preferences';
export {Preferences,usePreferences};
const quickLinks=[['About','#about'],['Work','#work'],['Experience','#experience'],['Skills & Tools','#skills'],['Contact','#contact']];
export function QuickAccess(){
 const {dark,setDark,focus,setFocus,setQuick}=usePreferences();
 return <Dialog open onClose={()=>setQuick(false)} className="quick-root"><div className="quick-backdrop"><DialogPanel as="section" className="quick-panel"><button data-autofocus className="quick-close" aria-label="Close Quick Access" onClick={()=>setQuick(false)}>×</button><p className="eyebrow">Quick Access</p><DialogTitle as="h2" id="quick-title">Action Center</DialogTitle><div className="quick-toggles"><PreferenceToggle checked={dark} onChange={setDark} aria-label="Dark Mode"><span className="toggle-name">Dark Mode</span><span className="toggle-status">{dark?'On':'Off'}</span><span className="preference-switch" aria-hidden="true"/></PreferenceToggle><PreferenceToggle checked={focus} onChange={setFocus} aria-label="Focus"><span className="toggle-name">Focus</span><span className="toggle-status">{focus?'On':'Off'}</span><span className="preference-switch" aria-hidden="true"/></PreferenceToggle></div><p className="focus-explanation">Focus keeps the page content in view and hides decorative imagery and the footer.</p><nav aria-label="Quick navigation"><h3>Jump to section</h3>{quickLinks.map(([label,href])=><a href={href} key={href} onClick={()=>setQuick(false)}>{label}<span aria-hidden="true">↓</span></a>)}</nav><p className="quick-shortcuts"><kbd>Q</kbd> Quick Access <span>·</span> <kbd>Esc</kbd> Close</p></DialogPanel></div></Dialog>;
}
