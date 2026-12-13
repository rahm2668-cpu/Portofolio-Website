import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';

const require = createRequire(new URL('../package.json', import.meta.url));
const React = require('react');
const {renderToStaticMarkup} = require('react-dom/server');
const {transformSync} = require('esbuild');

function loadJsx(relPath) {
  const source = readFileSync(new URL(relPath, import.meta.url), 'utf8');
  const mod = {exports: {}};
  const code = transformSync(source, {loader: 'jsx', format: 'cjs', jsx: 'automatic'}).code;
  new Function('require', 'module', 'exports', code)(require, mod, mod.exports);
  return mod.exports;
}

test('IdCardHero renders hanging lanyard, clasp, tilted backing card, corner brackets and Hans badge label', () => {
  const {IdCardHero} = loadJsx('../src/components/ui/id-card-hero.jsx');
  const html = renderToStaticMarkup(React.createElement(IdCardHero));
  assert.match(html, /class="id-hero-stage"/);
  assert.match(html, /class="id-lanyard-strap"/);
  assert.match(html, /class="id-clasp"/);
  assert.match(html, /class="id-card-back"/);
  assert.match(html, /class="id-corner id-corner-tl"/);
  assert.match(html, /class="id-corner id-corner-br"/);
  assert.match(html, /src="\/assets\/profile\/rahmawan-original\.png"/);
  assert.match(html, /<span class="id-card-name">Hans<\/span>/);
});

test('SelectedWork renders three numbered editorial cards scrolling to single-page project anchors', () => {
  const {SelectedWork} = loadJsx('../src/components/ui/selected-work.jsx');
  const html = renderToStaticMarkup(React.createElement(SelectedWork));
  assert.match(html, /SELECTED WORK/);
  assert.equal([...html.matchAll(/class="work-card"/g)].length, 3);
  assert.match(html, />01<\/span>/);
  assert.match(html, />02<\/span>/);
  assert.match(html, />03<\/span>/);
  assert.match(html, /href="#project-majuplus"/);
  assert.match(html, /href="#project-sapatamu"/);
  assert.match(html, /href="#project-ota"/);
});

test('Single-page architecture, ItsHansDev rolling header, Rah Ma Wan centered card-first hero, and scrollspy are configured', () => {
  const css = readFileSync(new URL('../src/replica.css', import.meta.url), 'utf8');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../src/Replica.jsx', import.meta.url), 'utf8');
  assert.match(css, /--bg-primary:\s*#FDFBF7/i);
  assert.match(css, /--bg-subtle:\s*#F5F2EB/i);
  assert.match(css, /--brand-navy:\s*#0F243E/i);
  assert.match(css, /--brand-gold:\s*#C5A25D/i);
  assert.match(css, /--border-subtle:\s*#E8E3D9/i);
  assert.match(css, /scroll-target-group:\s*auto/);
  assert.match(css, /\.rolling-char\s*\{/);
  assert.match(css, /\.site-header\s*\{[^}]*background:\s*transparent/);
  assert.match(css, /\.site-header\.is-scrolled\s*\{[^}]*border-bottom-color:\s*var\(--border-subtle\)/);
  assert.match(html, /Playfair\+Display/);
  assert.match(app, /<RollingText>ItsHansDev<\/RollingText>/);
  assert.match(app, /<h1 className="hero-name"[^>]*>Rah Ma Wan<\/h1>/);
  assert.match(app, /You can call me Hans\./);
  assert.ok(app.includes('className="hero-left"') && app.includes('className="hero-visual"') && app.includes('className="hero-right"'), '3-column editorial hero structure is present');
  assert.match(css, /\.hero-visual\s*\{\s*order:\s*-1;/);
  for (const id of ['about', 'work', 'experience', 'skills', 'contact']) {
    assert.match(app, new RegExp(`id="${id}"`), `Missing section #${id}`);
  }
});
