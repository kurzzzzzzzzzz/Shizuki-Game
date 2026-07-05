// Test harness: loads the real game code from index.html into a sandboxed
// context with a minimal fake DOM, and exposes the internal (module-scoped)
// functions/objects so they can be unit-tested without a browser.
//
// The game ships as a single index.html with all logic in one inline <script>.
// Rather than duplicating that logic, we extract the script verbatim, append a
// statement that captures the internal bindings, and evaluate it in a vm
// context. This means the tests exercise the exact code that runs in the game.

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const INDEX_HTML = path.join(__dirname, '..', 'index.html');

function extractScript(html) {
  const start = html.indexOf('<script>');
  const end = html.lastIndexOf('</script>');
  if (start === -1 || end === -1) throw new Error('Could not find <script> block in index.html');
  return html.slice(start + '<script>'.length, end);
}

// A permissive fake DOM element: every property read that is not explicitly
// defined resolves to a chainable no-op, so draw/HUD code never throws.
function makeElement(id) {
  const el = {
    id,
    tagName: 'DIV',
    textContent: '',
    innerHTML: '',
    value: '',
    className: '',
    title: '',
    width: 0,
    height: 0,
    style: {},
    dataset: {},
    children: [],
    classList: {
      _set: new Set(),
      add(c) { this._set.add(c); },
      remove(c) { this._set.delete(c); },
      toggle(c, force) {
        const has = this._set.has(c);
        const on = force === undefined ? !has : !!force;
        if (on) this._set.add(c); else this._set.delete(c);
        return on;
      },
      contains(c) { return this._set.has(c); },
    },
    appendChild(child) { this.children.push(child); return child; },
    removeChild() {},
    remove() {},
    addEventListener() {},
    removeEventListener() {},
    setAttribute() {},
    getAttribute() { return null; },
    querySelectorAll() { return []; },
    querySelector() { return null; },
    focus() {},
    getContext() { return makeCtx(); },
  };
  return el;
}

// A canvas 2d context stub: any method call is a no-op, any property is settable.
function makeCtx() {
  const ctx = {};
  const noop = () => {};
  const methods = [
    'save', 'restore', 'translate', 'scale', 'rotate', 'beginPath', 'closePath',
    'moveTo', 'lineTo', 'arc', 'ellipse', 'quadraticCurveTo', 'fill', 'stroke',
    'fillRect', 'strokeRect', 'clearRect', 'fillText', 'strokeText', 'setTransform',
    'measureText', 'createLinearGradient', 'drawImage',
  ];
  for (const m of methods) ctx[m] = noop;
  ctx.measureText = () => ({ width: 0 });
  ctx.createLinearGradient = () => ({ addColorStop: noop });
  return ctx;
}

function createSandbox() {
  const elementCache = new Map();
  const getElementById = (id) => {
    if (!elementCache.has(id)) elementCache.set(id, makeElement(id));
    return elementCache.get(id);
  };

  const store = new Map();
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };

  const documentObj = {
    getElementById,
    createElement: (tag) => {
      const el = makeElement(null);
      el.tagName = String(tag).toUpperCase();
      return el;
    },
    querySelectorAll: () => [],
    querySelector: () => null,
    addEventListener: () => {},
    body: makeElement('body'),
  };

  const windowObj = {
    innerWidth: 1280,
    innerHeight: 720,
    addEventListener: () => {},
    removeEventListener: () => {},
    location: { search: '' },
  };

  const sandbox = {
    window: windowObj,
    document: documentObj,
    localStorage,
    location: windowObj.location,
    navigator: { userAgent: 'node' },
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    setTimeout: () => 0,
    clearTimeout: () => {},
    URLSearchParams,
    Math,
    Date,
    JSON,
    console,
    parseInt,
    parseFloat,
    isNaN,
    Object,
    Array,
    Number,
    String,
  };
  sandbox.window.document = documentObj;
  sandbox.globalThis = sandbox;
  return { sandbox, localStorage, elementCache };
}

// The internal bindings we want to expose for testing.
const EXPORT_NAMES = [
  'xpForLevel', 'createEnemy', 'generateLevel', 'rectsOverlap',
  'DB', 'WORLDS', 'SKINS', 'POWERS', 'G', 'Particle',
  'particles', 'projectiles', 'hazards', 'spawnParticles', 'spawnProj',
];

function loadGame() {
  const html = fs.readFileSync(INDEX_HTML, 'utf8');
  const script = extractScript(html);
  const capture =
    `\n;globalThis.__EXPORTS__ = { ${EXPORT_NAMES.map((n) => `${n}: (typeof ${n} !== 'undefined' ? ${n} : undefined)`).join(', ')} };\n`;

  const { sandbox, localStorage, elementCache } = createSandbox();
  const context = vm.createContext(sandbox);
  vm.runInContext(script + capture, context, { filename: 'index.html' });

  const exports = sandbox.__EXPORTS__;
  // GAME_API is attached to window rather than being a module-scoped binding.
  exports.GAME_API = sandbox.window.GAME_API;
  return { ...exports, localStorage, elementCache, sandbox };
}

module.exports = { loadGame };
