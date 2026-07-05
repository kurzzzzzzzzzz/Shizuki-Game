const test = require('node:test');
const assert = require('node:assert');
const { loadGame } = require('./harness');

const { generateLevel, WORLDS } = loadGame();

test('generateLevel: produces the expected shape', () => {
  const lvl = generateLevel(0, 0);
  for (const key of ['platforms', 'movingPlatforms', 'coins', 'enemies', 'spikes']) {
    assert.ok(Array.isArray(lvl[key]), `${key} should be an array`);
  }
  assert.equal(typeof lvl.flagX, 'number');
  assert.equal(typeof lvl.flagY, 'number');
  assert.equal(typeof lvl.width, 'number');
  assert.equal(lvl.world, WORLDS[0]);
  assert.equal(lvl.level, WORLDS[0].levels[0]);
  assert.equal(lvl.isBoss, false);
});

test('generateLevel: is deterministic (seeded) for the same world/level', () => {
  const a = generateLevel(0, 1);
  const b = generateLevel(0, 1);
  assert.equal(a.platforms.length, b.platforms.length);
  assert.equal(a.coins.length, b.coins.length);
  assert.equal(a.enemies.length, b.enemies.length);
  assert.equal(a.width, b.width);
  assert.deepEqual(a.platforms, b.platforms);
});

test('generateLevel: always includes a full-width ground platform first', () => {
  const lvl = generateLevel(0, 0);
  const ground = lvl.platforms[0];
  assert.equal(ground.type, 'ground');
  assert.equal(ground.x, 0);
  assert.equal(ground.w, lvl.width);
});

test('generateLevel: flag sits near the right end of the level', () => {
  const lvl = generateLevel(0, 0);
  assert.equal(lvl.flagX, lvl.width - 100);
  assert.ok(lvl.flagX > 0);
});

test('generateLevel: boss levels are flagged and spawn a boss enemy', () => {
  const lvl = generateLevel(0, 2); // 1-3 Boss - Roi Slime
  assert.equal(lvl.isBoss, true);
  const bosses = lvl.enemies.filter((e) => e.isBoss);
  assert.equal(bosses.length, 1);
  assert.equal(bosses[0].type, 'boss_slime');
});

test('generateLevel: non-boss levels spawn only non-boss enemies', () => {
  const lvl = generateLevel(0, 0);
  assert.ok(lvl.enemies.length > 0);
  for (const e of lvl.enemies) {
    assert.equal(e.isBoss, false);
  }
});

test('generateLevel: later worlds introduce spikes / hazards', () => {
  // World 0 level 0 has no ground spikes; world 1 adds hazards.
  const volcano = generateLevel(1, 0);
  assert.ok(volcano.spikes.length > 0, 'volcano world should contain spikes');
});

test('generateLevel: every world/level combination generates without throwing', () => {
  WORLDS.forEach((w, wi) => {
    w.levels.forEach((_lvl, li) => {
      const lvl = generateLevel(wi, li);
      assert.ok(lvl.width >= 1800, 'level width has a floor of 1800');
      assert.ok(lvl.enemies.length >= 1);
    });
  });
});

test('generateLevel: level width respects the levelWidth multiplier floor', () => {
  const lvl = generateLevel(2, 1); // levelWidth 6.5, canvas width 1280
  // W = max(canvas.width * levelWidth, 1800) = max(1280*6.5, 1800) = 8320
  assert.equal(lvl.width, 1280 * 6.5);
});
