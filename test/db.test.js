const test = require('node:test');
const assert = require('node:assert');
const { loadGame } = require('./harness');

test('DB.defaults: returns a fresh, sensible starting save', () => {
  const { DB } = loadGame();
  const d = DB.defaults();
  assert.equal(d.coins, 0);
  assert.equal(d.totalCoins, 0);
  assert.equal(d.xp, 0);
  assert.equal(d.level, 1);
  assert.deepEqual(d.unlockedWorlds, [0]);
  assert.deepEqual(d.unlockedSkins, ['default']);
  assert.equal(d.activeSkin, 'default');
  assert.deepEqual(d.ownedPowers, []);
  assert.deepEqual(d.activePowers, []);
  assert.equal(d.totalDeaths, 0);
  assert.equal(d.totalKills, 0);
  assert.equal(d.lastDaily, null);
});

test('DB.defaults: returns a new object each call (no shared mutation)', () => {
  const { DB } = loadGame();
  const a = DB.defaults();
  const b = DB.defaults();
  assert.notEqual(a, b);
  a.unlockedWorlds.push(1);
  assert.deepEqual(b.unlockedWorlds, [0]);
});

test('DB.load: returns defaults when storage is empty', () => {
  const { DB } = loadGame();
  assert.deepEqual(DB.load(), DB.defaults());
});

test('DB.save then DB.load round-trips the data', () => {
  const { DB } = loadGame();
  const data = { ...DB.defaults(), coins: 500, level: 7, activeSkin: 'ninja' };
  DB.save(data);
  const loaded = DB.load();
  assert.equal(loaded.coins, 500);
  assert.equal(loaded.level, 7);
  assert.equal(loaded.activeSkin, 'ninja');
});

test('DB.load: merges stored partial data over defaults', () => {
  const { DB, localStorage } = loadGame();
  // Simulate an older save that only stored a subset of fields.
  localStorage.setItem(DB.KEY, JSON.stringify({ coins: 42 }));
  const loaded = DB.load();
  assert.equal(loaded.coins, 42); // stored value wins
  assert.equal(loaded.level, 1); // missing field filled from defaults
  assert.deepEqual(loaded.unlockedSkins, ['default']);
});

test('DB.load: falls back to defaults on corrupted JSON', () => {
  const { DB, localStorage } = loadGame();
  localStorage.setItem(DB.KEY, '{not valid json');
  assert.deepEqual(DB.load(), DB.defaults());
});

test('DB.save: writes under the expected storage key', () => {
  const { DB, localStorage } = loadGame();
  DB.save({ ...DB.defaults(), coins: 9 });
  assert.ok(localStorage.getItem(DB.KEY));
  assert.equal(JSON.parse(localStorage.getItem(DB.KEY)).coins, 9);
});
