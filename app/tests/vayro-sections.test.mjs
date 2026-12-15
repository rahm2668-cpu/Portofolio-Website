import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';

const require = createRequire(new URL('../package.json', import.meta.url));
const React = require('react');
const {renderToStaticMarkup} = require('react-dom/server');
const {buildSync} = require('esbuild');

function loadVayroSections() {
  const result = buildSync({
    entryPoints: [new URL('../src/components/ui/vayro-sections.jsx', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')],
    bundle: true,
    write: false,
    format: 'cjs',
    jsx: 'automatic',
    external: ['react', 'react-dom'],
  });
  const mod = {exports: {}};
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, mod, mod.exports);
  return mod.exports;
}

test('Vayro-inspired Section 2 through Footer render authentic Rah Ma Wan content with zero borrowed copy', () => {
  const sections = loadVayroSections();
  const css = readFileSync(new URL('../src/components/ui/vayro-sections.css', import.meta.url), 'utf8');
  const sectionLinks = [
    ['About', '#about'],
    ['Work', '#work'],
    ['Skills', '#skills'],
    ['Experience', '#experience'],
    ['Contact', '#contact'],
  ];

  const html = renderToStaticMarkup(
    React.createElement(
      React.Fragment,
      null,
      React.createElement(sections.VayroAboutBand),
      React.createElement(sections.VayroGalleryBand),
      React.createElement(sections.VayroWorkShowcase),
      React.createElement(sections.VayroServicesBand, {id: 'skills'}),
      React.createElement(sections.VayroProcessBand, {id: 'experience'}),
      React.createElement(sections.VayroBentoBand),
      React.createElement(sections.VayroCredentialsCarousel),
      React.createElement(sections.VayroContactCta, {id: 'contact'}),
      React.createElement(sections.CopyEmailButton, {email: 'halo@itshans.dev'}),
      React.createElement(sections.LiveWibClock),
    ),
  );

  // Authentic Rahmawan content present across all bands
  assert.match(html, /\(ABOUT\)/);
  assert.match(html, /3\.61/);
  assert.match(html, /Selected work/);
  assert.match(html, /MAJU\+/);
  assert.match(html, /SapaTamu/);
  assert.match(html, /What I do/);
  assert.match(html, /Administration &amp; Data/);
  assert.match(html, /Career journey/);
  assert.match(html, /Codealpha/);
  assert.match(html, /Self-Employed Digital Services/);
  assert.match(html, /Hotel People &amp; Culture Operations Simulation/);
  assert.match(html, /GajiHub/);
  assert.match(html, /Hospitality Finance, Accounting &amp; Tax Simulation/);
  assert.match(html, /Xero Cloud Accounting/);
  assert.match(html, /\/assets\/portfolios\/Hotel-PC-Operations-Practice-Portfolio\.pdf/);
  assert.match(html, /\/assets\/portfolios\/Hotel-FAT-Xero-Practice-Portfolio\.pdf/);
  assert.ok(existsSync(new URL('../public/assets/profile/Rahmawan-CV.pdf', import.meta.url)), 'Latest CV PDF exists');
  assert.ok(existsSync(new URL('../public/assets/portfolios/Hotel-PC-Operations-Practice-Portfolio.pdf', import.meta.url)), 'P&C practice PDF exists');
  assert.ok(existsSync(new URL('../public/assets/portfolios/Hotel-FAT-Xero-Practice-Portfolio.pdf', import.meta.url)), 'FAT practice PDF exists');
  assert.match(html, /STEP 001/);
  assert.match(html, /UNIVERSITAS GARUT/);
  assert.match(html, /Academic Achievement Scholarship \(PPA\)/);
  assert.match(html, /React Web Developer Expert/);
  assert.match(html, /Badan Eksekutif Mahasiswa/);
  assert.doesNotMatch(html, /Good questions/);
  assert.match(html, /Have a role or project/);
  assert.match(html, /halo@itshans\.dev/);
  assert.match(html, /https:\/\/wa\.me\/6287843110141/);
  assert.match(html, /Copy/);
  assert.match(html, /\+62 878-4311-0141/);
  assert.match(html, /https:\/\/www\.linkedin\.com\/in\/rahmawan-9a3395215\//);
  assert.match(html, /• \d{2}:\d{2}/);

  // Zero borrowed reference studio copy or fake logos
  for (const forbidden of ['Vayro', 'Brooklyn', 'Lisbon', 'Northwind', 'Squarespace', 'Awwwards', 'hello@vayro.studio']) {
    assert.ok(!html.includes(forbidden), `Found borrowed reference copy: ${forbidden}`);
  }

  // Signature Vayro structural styles
  assert.match(css, /border-top-left-radius:\s*28px/);
  assert.match(css, /\.v-ruler-ticks/);
  assert.match(css, /\.v-work-deck-card/);
  assert.match(css, /\.v-bento-grid/);
});
