const test = require('node:test');
const assert = require('node:assert');
const { loadGame } = require('./harness');

const { WORLDS, SKINS, POWERS } = loadGame();

test('WORLDS: ids are sequential starting at 0', () => {
  WORLDS.forEach((w, i) => assert.equal(w.id, i));
});

test('WORLDS: each world has 3 levels with unique ids', () => {
  const seen = new Set();
  for (const w of WORLDS) {
    assert.equal(w.levels.length, 3);
    for (const lvl of w.levels) {
      assert.ok(lvl.id, 'level needs an id');
      assert.ok(!seen.has(lvl.id), `duplicate level id ${lvl.id}`);
      seen.add(lvl.id);
    }
  }
});

test('WORLDS: exactly one boss level per world (the last one)', () => {
  for (const w of WORLDS) {
    const bossLevels = w.levels.filter((l) => l.isBoss);
    assert.equal(bossLevels.length, 1);
    assert.equal(w.levels[w.levels.length - 1].isBoss, true);
  }
});

test('WORLDS: only the first world is unlocked by default (rest have a cost)', () => {
  assert.equal(WORLDS[0].unlockCost, undefined);
  for (let i = 1; i < WORLDS.length; i++) {
    assert.ok(WORLDS[i].unlockCost > 0, `world ${i} needs an unlock cost`);
  }
});

test('WORLDS: unlock cost increases with world index (difficulty ramp)', () => {
  for (let i = 2; i < WORLDS.length; i++) {
    assert.ok(WORLDS[i].unlockCost > WORLDS[i - 1].unlockCost);
  }
});

test('SKINS: default skin is free and present', () => {
  const def = SKINS.find((s) => s.id === 'default');
  assert.ok(def);
  assert.equal(def.price, 0);
});

test('SKINS: ids are unique and non-default skins cost coins', () => {
  const ids = SKINS.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const s of SKINS) {
    if (s.id !== 'default') assert.ok(s.price > 0, `${s.id} should cost coins`);
    assert.ok(s.color && s.hatColor && s.shoeColor, `${s.id} needs colors`);
  }
});

test('POWERS: ids are unique and every power has a positive price', () => {
  const ids = POWERS.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const p of POWERS) {
    assert.ok(p.price > 0);
    assert.ok(p.name && p.icon && p.desc, `${p.id} needs display fields`);
  }
});

test('POWERS: the expected gameplay powers exist', () => {
  const ids = POWERS.map((p) => p.id);
  for (const expected of ['double_jump', 'shield', 'speed', 'magnet', 'fireball']) {
    assert.ok(ids.includes(expected), `missing power ${expected}`);
  }
});
