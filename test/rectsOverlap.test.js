const test = require('node:test');
const assert = require('node:assert');
const { loadGame } = require('./harness');

const { rectsOverlap } = loadGame();

const R = (x, y, w, h) => ({ x, y, w, h });

test('rectsOverlap: identical rectangles overlap', () => {
  assert.equal(rectsOverlap(R(0, 0, 10, 10), R(0, 0, 10, 10)), true);
});

test('rectsOverlap: partially overlapping rectangles', () => {
  assert.equal(rectsOverlap(R(0, 0, 10, 10), R(5, 5, 10, 10)), true);
});

test('rectsOverlap: one rectangle fully inside another', () => {
  assert.equal(rectsOverlap(R(0, 0, 100, 100), R(20, 20, 5, 5)), true);
});

test('rectsOverlap: separated on the x axis do not overlap', () => {
  assert.equal(rectsOverlap(R(0, 0, 10, 10), R(20, 0, 10, 10)), false);
});

test('rectsOverlap: separated on the y axis do not overlap', () => {
  assert.equal(rectsOverlap(R(0, 0, 10, 10), R(0, 20, 10, 10)), false);
});

test('rectsOverlap: edge-touching rectangles are treated as NOT overlapping (strict)', () => {
  // right edge of A (x=10) meets left edge of B (x=10)
  assert.equal(rectsOverlap(R(0, 0, 10, 10), R(10, 0, 10, 10)), false);
  // bottom edge of A (y=10) meets top edge of B (y=10)
  assert.equal(rectsOverlap(R(0, 0, 10, 10), R(0, 10, 10, 10)), false);
});

test('rectsOverlap: is symmetric', () => {
  const a = R(3, 4, 8, 8);
  const b = R(6, 6, 8, 8);
  assert.equal(rectsOverlap(a, b), rectsOverlap(b, a));
});

test('rectsOverlap: negative coordinates', () => {
  assert.equal(rectsOverlap(R(-10, -10, 5, 5), R(-12, -12, 4, 4)), true);
  assert.equal(rectsOverlap(R(-10, -10, 5, 5), R(-1, -1, 4, 4)), false);
});
