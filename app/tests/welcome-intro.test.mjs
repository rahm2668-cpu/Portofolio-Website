import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';

const require = createRequire(new URL('../package.json', import.meta.url));
const React = require('react');
const {renderToStaticMarkup} = require('react-dom/server');
const {transformSync} = require('esbuild');
const source = readFileSync(new URL('../src/components/ui/welcome-intro.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/components/ui/welcome-intro.css', import.meta.url), 'utf8');
const compiled = transformSync(source, {loader: 'jsx', format: 'cjs', jsx: 'automatic'}).code;

function harness({seen = false, focus = false, reduced = false, blocked = false} = {}) {
  let state, effect, cleanup;
  const refs = [];
  let refCursor = 0;
  const timers = new Map();
  const rafs = new Map();
  let nextTimerId = 1;
  let nextRafId = 1;
  const handlers = new Map();
  const storage = new Map([['rahmawan-intro-seen', String(seen)], ['rahmawan-focus', String(focus)]]);
  const store = {
    getItem(key) { if (blocked) throw Error('Storage disabled'); return storage.get(key); },
    setItem(key, value) { if (blocked) throw Error('Storage disabled'); storage.set(key, value); },
  };
  const motion = {matches: reduced, addEventListener: (_, fn) => handlers.set('motion', fn), removeEventListener: () => handlers.delete('motion')};
  const window = {
    matchMedia: () => motion,
    setTimeout(fn, ms) { const id = nextTimerId++; timers.set(id, {fn, ms}); return id; },
    clearTimeout(id) { timers.delete(id); },
    requestAnimationFrame(fn) { const id = nextRafId++; rafs.set(id, fn); return id; },
    cancelAnimationFrame(id) { rafs.delete(id); },
  };
  const document = {
    body: {style: {overflow: 'auto'}},
    addEventListener: (type, fn) => handlers.set(type, fn),
    removeEventListener: type => handlers.delete(type),
  };
  const mockReact = {
    ...React,
    useState(initial) {
      if (state === undefined) state = typeof initial === 'function' ? initial() : initial;
      return [state, value => { state = typeof value === 'function' ? value(state) : value; }];
    },
    useRef(initial) {
      const idx = refCursor++;
      if (!refs[idx]) refs[idx] = {current: initial};
      return refs[idx];
    },
    useEffect(fn) { effect = fn; },
  };
  const mod = {exports: {}};
  new Function('require', 'module', 'exports', 'window', 'document', 'localStorage', 'sessionStorage', compiled)(
    name => (name === 'react' ? mockReact : require(name)), mod, mod.exports, window, document, store, store,
  );
  return {
    exports: mod.exports,
    render: () => {
      refCursor = 0;
      return mod.exports.WelcomeIntro({children: React.createElement('p', null, 'Portfolio content')});
    },
    mount() { cleanup = effect?.(); },
    unmount() { cleanup?.(); },
    runAllTimers() {
      const list = [...timers.values()].sort((a, b) => a.ms - b.ms);
      timers.clear();
      return list;
    },
    handlers, document, storage, timers, rafs,
  };
}

test('preloader renders 20 curved-stream portrait cards, no Skip button, reference split easing, and cleans up', () => {
  const h = harness();
  for (const photo of h.exports.PRELOADER_PHOTOS) {
    assert.ok(existsSync(new URL('../public' + photo, import.meta.url)), 'Missing preloader photo: ' + photo);
  }
  const playingMarkup = renderToStaticMarkup(h.render());
  assert.match(playingMarkup, /Welcome/);
  assert.match(playingMarkup, /Portfolio/);
  assert.match(playingMarkup, /ItsHansDev/);
  assert.match(playingMarkup, /welcome-curtain-left/);
  assert.match(playingMarkup, /welcome-curtain-right/);
  assert.equal([...playingMarkup.matchAll(/class="welcome-card /g)].length, 20);
  assert.doesNotMatch(playingMarkup, /Skip intro|<button/i);
  assert.doesNotMatch(playingMarkup, /Portfolio content/);
  assert.match(css, /clip-path:\s*inset\(0 50% 0 0\)/);
  assert.match(css, /clip-path:\s*inset\(0 0 0 50%\)/);
  assert.match(css, /translate3d\(0,\s*-100%,\s*0\)/);
  assert.match(css, /translate3d\(0,\s*100%,\s*0\)/);
  assert.match(css, /cubic-bezier\(\.83,\s*0,\s*\.17,\s*1\)/);

  h.mount();
  assert.equal(h.document.body.style.overflow, 'hidden');
  assert.equal(h.timers.size, 2);
  assert.equal(h.rafs.size, 1);
  const [splitStep, finishStep] = h.runAllTimers();
  assert.equal(splitStep.ms, h.exports.SPLIT_AT_MS);
  assert.equal(finishStep.ms, h.exports.FINISH_AT_MS);

  // During split phase, portfolio children mount underneath the parting curtains
  splitStep.fn();
  const splitMarkup = renderToStaticMarkup(h.render());
  assert.match(splitMarkup, /Portfolio content/);
  assert.match(splitMarkup, /welcome-intro is-splitting/);

  // After split completes, curtain unmounts and session storage records seen
  finishStep.fn();
  assert.equal(renderToStaticMarkup(h.render()), '<p>Portfolio content</p>');
  assert.equal(h.storage.get('rahmawan-intro-seen'), 'true');

  h.unmount();
  assert.equal(h.timers.size, 0);
  assert.equal(h.rafs.size, 0);
  assert.equal(h.handlers.size, 0);
  assert.equal(h.document.body.style.overflow, 'auto');
});

test('curved card path clamps X at 20% and cascade progress modulates slow-mid smoothly', () => {
  const {evalPreloaderCardPath, evalCascadeProgress} = harness().exports;

  // Entry slope check (s < -1)
  const pEntryA = evalPreloaderCardPath(-4);
  const pEntryB = evalPreloaderCardPath(-3);
  assert.ok(Math.abs((pEntryB.x - pEntryA.x) - 9.896) < 0.01);
  assert.ok(Math.abs((pEntryB.y - pEntryA.y) - (-6.3)) < 0.01);

  // Arc never crosses X = 20% center clearance
  for (let s = -2; s <= 14; s += 0.25) {
    const pt = evalPreloaderCardPath(s);
    assert.ok(pt.x <= 20.0001, `Expected x <= 20 at s=${s}, got ${pt.x}`);
  }

  // Vertical exit check (s >= 8)
  const pExitA = evalPreloaderCardPath(10);
  const pExitB = evalPreloaderCardPath(11);
  assert.equal(pExitA.x, 20);
  assert.equal(pExitB.x, 20);
  assert.ok(Math.abs((pExitB.y - pExitA.y) - (-15.6687)) < 0.01);

  // Slow-mid velocity modulation check
  assert.equal(evalCascadeProgress(0), 0);
  assert.equal(evalCascadeProgress(0.5), 0.5);
  assert.equal(evalCascadeProgress(1), 1);
  const fastIn = evalCascadeProgress(0.1) - evalCascadeProgress(0);
  const slowMid = evalCascadeProgress(0.55) - evalCascadeProgress(0.45);
  const fastOut = evalCascadeProgress(1) - evalCascadeProgress(0.9);
  assert.ok(slowMid > 0 && slowMid < fastIn * 0.3, 'Mid-glide should linger smoothly without stopping');
  assert.ok(fastOut > slowMid * 3, 'Exit whip-out should accelerate cleanly into curtain split');
});

test('session, Focus and reduced motion bypass preloader immediately', () => {
  for (const options of [{seen: true}, {focus: true}, {reduced: true}]) {
    const h = harness(options);
    assert.equal(renderToStaticMarkup(h.render()), '<p>Portfolio content</p>');
    h.mount();
    assert.equal(h.handlers.size, 0);
    assert.equal(h.timers.size, 0);
    assert.equal(h.rafs.size, 0);
  }
});

test('Escape and motion preference changes finish preloader even when storage is blocked', () => {
  for (const action of ['escape', 'motion']) {
    const h = harness({blocked: true});
    h.render();
    h.mount();
    if (action === 'escape') h.handlers.get('keydown')({key: 'Escape'});
    if (action === 'motion') h.handlers.get('motion')({matches: true});
    assert.equal(renderToStaticMarkup(h.render()), '<p>Portfolio content</p>');
    h.unmount();
    assert.equal(h.handlers.size, 0);
    assert.equal(h.rafs.size, 0);
    assert.equal(h.document.body.style.overflow, 'auto');
  }
});
