import React from 'react';

const selectedItems = [
  {
    number: '01',
    title: 'HRIS & Shift Operations',
    subtitle: 'MAJU+ · Planned HRIS & Hospitality Shifts',
    href: '#project-majuplus',
    preview: 'hris',
  },
  {
    number: '02',
    title: 'Guest & Event Reception',
    subtitle: 'SapaTamu · Digital Guestbook & Check-in',
    href: '#project-sapatamu',
    preview: 'reception',
  },
  {
    number: '03',
    title: 'Hotel & OTA Operations',
    subtitle: 'Kayarra · Reservations, Rates & Revenue',
    href: '#project-ota',
    preview: 'ota',
  },
];

function WireframePreview({type}) {
  if (type === 'hris') {
    return (
      <svg className="work-wireframe" viewBox="0 0 320 148" fill="none" aria-hidden="true">
        <rect x="0.5" y="0.5" width="319" height="147" rx="10" fill="#FAF8F4" stroke="#E8E3D9" />
        <circle cx="14" cy="14" r="2.5" fill="#D9D2C5" />
        <circle cx="23" cy="14" r="2.5" fill="#D9D2C5" />
        <circle cx="32" cy="14" r="2.5" fill="#D9D2C5" />
        <line x1="1" y1="26" x2="319" y2="26" stroke="#ECE7DE" />
        <rect x="14" y="38" width="90" height="44" rx="6" fill="#FFFFFF" stroke="#E8E3D9" />
        <rect x="22" y="48" width="40" height="5" rx="2.5" fill="#0F243E" fillOpacity="0.22" />
        <rect x="22" y="59" width="66" height="4" rx="2" fill="#CBD5E1" />
        <rect x="22" y="68" width="48" height="4" rx="2" fill="#E2E8F0" />
        <rect x="114" y="38" width="92" height="44" rx="6" fill="#FFFFFF" stroke="#E8E3D9" />
        <rect x="122" y="48" width="34" height="5" rx="2.5" fill="#C5A25D" fillOpacity="0.6" />
        <rect x="122" y="59" width="72" height="4" rx="2" fill="#CBD5E1" />
        <rect x="122" y="68" width="52" height="4" rx="2" fill="#E2E8F0" />
        <rect x="216" y="38" width="90" height="44" rx="6" fill="#FFFFFF" stroke="#E8E3D9" />
        <rect x="224" y="48" width="44" height="5" rx="2.5" fill="#0F243E" fillOpacity="0.22" />
        <rect x="224" y="59" width="68" height="4" rx="2" fill="#CBD5E1" />
        <rect x="224" y="68" width="40" height="4" rx="2" fill="#E2E8F0" />
        <rect x="14" y="94" width="292" height="40" rx="6" fill="#FFFFFF" stroke="#E8E3D9" />
        <rect x="24" y="105" width="72" height="6" rx="3" fill="#0F243E" fillOpacity="0.16" />
        <rect x="108" y="105" width="96" height="6" rx="3" fill="#C5A25D" fillOpacity="0.45" />
        <rect x="216" y="105" width="76" height="6" rx="3" fill="#0F243E" fillOpacity="0.12" />
        <rect x="24" y="119" width="116" height="5" rx="2.5" fill="#E2E8F0" />
        <rect x="152" y="119" width="84" height="5" rx="2.5" fill="#E2E8F0" />
      </svg>
    );
  }

  if (type === 'reception') {
    return (
      <svg className="work-wireframe" viewBox="0 0 320 148" fill="none" aria-hidden="true">
        <rect x="0.5" y="0.5" width="319" height="147" rx="10" fill="#FAF8F4" stroke="#E8E3D9" />
        <circle cx="14" cy="14" r="2.5" fill="#D9D2C5" />
        <circle cx="23" cy="14" r="2.5" fill="#D9D2C5" />
        <circle cx="32" cy="14" r="2.5" fill="#D9D2C5" />
        <line x1="1" y1="26" x2="319" y2="26" stroke="#ECE7DE" />
        <line x1="34" y1="50" x2="34" y2="122" stroke="#D9D2C5" strokeWidth="1.5" />
        <circle cx="34" cy="50" r="7" fill="#0F243E" />
        <circle cx="34" cy="86" r="7" fill="#FFFFFF" stroke="#C5A25D" strokeWidth="2" />
        <circle cx="34" cy="122" r="7" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
        <rect x="52" y="45" width="86" height="5" rx="2.5" fill="#0F243E" fillOpacity="0.25" />
        <rect x="52" y="54" width="60" height="4" rx="2" fill="#CBD5E1" />
        <rect x="52" y="81" width="76" height="5" rx="2.5" fill="#0F243E" fillOpacity="0.2" />
        <rect x="52" y="90" width="54" height="4" rx="2" fill="#CBD5E1" />
        <rect x="52" y="117" width="80" height="5" rx="2.5" fill="#CBD5E1" />
        <rect x="164" y="38" width="140" height="96" rx="8" fill="#FFFFFF" stroke="#E8E3D9" />
        <rect x="178" y="52" width="62" height="5" rx="2.5" fill="#0F243E" fillOpacity="0.22" />
        <rect x="178" y="66" width="112" height="14" rx="4" fill="#F5F2EB" />
        <rect x="186" y="71" width="46" height="4" rx="2" fill="#0F243E" fillOpacity="0.22" />
        <rect x="260" y="70" width="22" height="6" rx="3" fill="#C5A25D" fillOpacity="0.55" />
        <rect x="178" y="86" width="112" height="14" rx="4" fill="#F5F2EB" />
        <rect x="186" y="91" width="56" height="4" rx="2" fill="#0F243E" fillOpacity="0.18" />
        <rect x="178" y="106" width="112" height="14" rx="4" fill="#F5F2EB" />
        <rect x="186" y="111" width="40" height="4" rx="2" fill="#0F243E" fillOpacity="0.18" />
      </svg>
    );
  }

  return (
    <svg className="work-wireframe" viewBox="0 0 320 148" fill="none" aria-hidden="true">
      <rect x="0.5" y="0.5" width="319" height="147" rx="10" fill="#FAF8F4" stroke="#E8E3D9" />
      <circle cx="14" cy="14" r="2.5" fill="#D9D2C5" />
      <circle cx="23" cy="14" r="2.5" fill="#D9D2C5" />
      <circle cx="32" cy="14" r="2.5" fill="#D9D2C5" />
      <line x1="1" y1="26" x2="319" y2="26" stroke="#ECE7DE" />
      <rect x="14" y="38" width="174" height="96" rx="8" fill="#FFFFFF" stroke="#E8E3D9" />
      <line x1="28" y1="62" x2="174" y2="62" stroke="#F1EDE5" />
      <line x1="28" y1="86" x2="174" y2="86" stroke="#F1EDE5" />
      <line x1="28" y1="110" x2="174" y2="110" stroke="#F1EDE5" />
      <rect x="36" y="84" width="16" height="36" rx="3" fill="#E8E3D9" />
      <rect x="62" y="68" width="16" height="52" rx="3" fill="#CBD5E1" />
      <rect x="88" y="76" width="16" height="44" rx="3" fill="#CBD5E1" />
      <rect x="114" y="54" width="16" height="66" rx="3" fill="#0F243E" fillOpacity="0.82" />
      <rect x="140" y="62" width="16" height="58" rx="3" fill="#C5A25D" fillOpacity="0.72" />
      <rect x="198" y="38" width="108" height="44" rx="8" fill="#FFFFFF" stroke="#E8E3D9" />
      <rect x="210" y="50" width="42" height="5" rx="2.5" fill="#C5A25D" fillOpacity="0.65" />
      <rect x="210" y="62" width="74" height="6" rx="3" fill="#0F243E" fillOpacity="0.22" />
      <rect x="198" y="90" width="108" height="44" rx="8" fill="#FFFFFF" stroke="#E8E3D9" />
      <rect x="210" y="102" width="54" height="5" rx="2.5" fill="#0F243E" fillOpacity="0.22" />
      <rect x="210" y="114" width="66" height="5" rx="2.5" fill="#CBD5E1" />
    </svg>
  );
}

export function SelectedWork() {
  return (
    <div className="selected-work">
      <div className="selected-work-header">
        <h2>SELECTED WORK</h2>
        <span className="selected-work-rule" aria-hidden="true" />
        <a className="selected-work-all" href="#projects-list">
          All projects <span aria-hidden="true">↓</span>
        </a>
      </div>
      <div className="selected-work-grid">
        {selectedItems.map(item => (
          <a key={item.number} href={item.href} className="work-card">
            <span className="work-card-num">{item.number}</span>
            <h3 className="work-card-title">{item.title}</h3>
            <p className="work-card-sub">{item.subtitle}</p>
            <div className="work-card-preview">
              <WireframePreview type={item.preview} />
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
