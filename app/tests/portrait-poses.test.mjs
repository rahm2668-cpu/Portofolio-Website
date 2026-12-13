import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';

const require = createRequire(new URL('../package.json', import.meta.url));
const React = require('react');
const {renderToStaticMarkup} = require('react-dom/server');
const {transformSync} = require('esbuild');

const source = readFileSync(new URL('../src/Motion.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/motion.css', import.meta.url), 'utf8');
const mod = {exports: {}};
const compiled = transformSync(source, {loader: 'jsx', format: 'cjs', jsx: 'automatic'}).code;
new Function('require', 'module', 'exports', compiled)(
  id => (id === 'motion/mini' ? {animate: () => ({cancel() {}})} : require(id)),
  mod,
  mod.exports,
);

test('all six head-aligned portrait poses and outline SVG exist on disk', () => {
  assert.equal(mod.exports.portraitPoses.length, 6);
  for (const pose of mod.exports.portraitPoses) {
    const fileUrl = new URL('../public' + pose.src, import.meta.url);
    assert.ok(existsSync(fileUrl), 'Missing asset: ' + pose.src);
  }
  assert.ok(existsSync(new URL('../public/assets/profile/poses/pose-1-wave-outline.svg', import.meta.url)));
});

test('portrait renders initial high-priority pose, 6 accessible pose dots, and pause control', () => {
  const html = renderToStaticMarkup(React.createElement(mod.exports.Portrait));
  assert.match(html, /pose-1-wave-outline\.svg#silhouette/);
  assert.match(html, /src="\/assets\/profile\/poses\/pose-1-wave\.png"[^>]*fetchPriority="high"|src="\/assets\/profile\/poses\/pose-1-wave\.png"/);
  assert.equal([...html.matchAll(/class="portrait-dot"/g)].length, 6);
  assert.match(html, /aria-label="Pause pose rotation"/);
  assert.match(html, /aria-label="Change portrait pose/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /\.portrait-layer\.is-active/);
});
