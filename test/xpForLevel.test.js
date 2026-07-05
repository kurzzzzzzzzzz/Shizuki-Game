const test = require('node:test');
const assert = require('node:assert');
const { loadGame } = require('./harness');

const { xpForLevel } = loadGame();

test('xpForLevel: level 1 requires the base 100 XP', () => {
  assert.equal(xpForLevel(1), 100);
});

test('xpForLevel: matches the 1.45^(l-1) growth formula', () => {
  for (let l = 1; l <= 10; l++) {
    assert.equal(xpForLevel(l), Math.floor(100 * Math.pow(1.45, l - 1)));
  }
});

test('xpForLevel: is strictly increasing across levels', () => {
  let prev = -1;
  for (let l = 1; l <= 25; l++) {
    const cur = xpForLevel(l);
    assert.ok(cur > prev, `level ${l} (${cur}) should exceed previous (${prev})`);
    prev = cur;
  }
});

test('xpForLevel: always returns an integer', () => {
  for (let l = 1; l <= 30; l++) {
    assert.ok(Number.isInteger(xpForLevel(l)));
  }
});

test('xpForLevel: known values', () => {
  assert.equal(xpForLevel(2), 145);
  assert.equal(xpForLevel(3), 210);
});
