const test = require('node:test');
const assert = require('node:assert');
const { loadGame } = require('./harness');

const { createEnemy } = loadGame();

test('createEnemy: applies the slime stat template', () => {
  const e = createEnemy('slime', 100, 200);
  assert.equal(e.type, 'slime');
  assert.equal(e.x, 100);
  assert.equal(e.y, 200);
  assert.equal(e.w, 32);
  assert.equal(e.h, 24);
  assert.equal(e.hp, 2);
  assert.equal(e.maxHp, 2);
  assert.equal(e.speed, 1.4);
  assert.equal(e.coinDrop, 1);
  assert.equal(e.isBoss, false);
  assert.equal(e.flies, false);
});

test('createEnemy: flying enemies carry the flies flag', () => {
  assert.equal(createEnemy('bat', 0, 0).flies, true);
  assert.equal(createEnemy('storm_bird', 0, 0).flies, true);
  assert.equal(createEnemy('phantom', 0, 0).flies, true);
  assert.equal(createEnemy('slime', 0, 0).flies, false);
});

test('createEnemy: bosses are flagged and drop many coins', () => {
  const boss = createEnemy('boss_titan', 0, 0);
  assert.equal(boss.isBoss, true);
  assert.equal(boss.hp, 100);
  assert.equal(boss.maxHp, 100);
  assert.equal(boss.coinDrop, 70);
});

test('createEnemy: wraith has the phases flag', () => {
  const w = createEnemy('wraith', 0, 0);
  assert.equal(w.phases, true);
  assert.equal(w.phaseMode, 0);
  assert.equal(w.phaseTimer, 0);
});

test('createEnemy: unknown type falls back to slime stats', () => {
  const e = createEnemy('does_not_exist', 5, 6);
  const slime = createEnemy('slime', 5, 6);
  assert.equal(e.w, slime.w);
  assert.equal(e.h, slime.h);
  assert.equal(e.hp, slime.hp);
  assert.equal(e.speed, slime.speed);
  // type is preserved as passed in even for unknown enemies
  assert.equal(e.type, 'does_not_exist');
});

test('createEnemy: initial dynamic fields and patrol bounds', () => {
  const e = createEnemy('spider', 300, 50);
  assert.equal(e.dead, false);
  assert.equal(e.dir, 1);
  assert.equal(e.onGround, false);
  assert.equal(e.attacking, false);
  assert.equal(e.attackTimer, 0);
  assert.equal(e.vx, e.speed); // starts moving at its speed
  assert.equal(e.vy, 0);
  assert.equal(e.patrolMin, 300 - 80);
  assert.equal(e.patrolMax, 300 + 80);
});

test('createEnemy: hp equals maxHp for every defined enemy type', () => {
  const types = [
    'slime', 'bat', 'spider', 'fire_sprite', 'lava_bat', 'rock_golem',
    'storm_bird', 'ice_cube', 'phantom', 'wraith',
    'boss_slime', 'boss_dragon', 'boss_titan',
  ];
  for (const t of types) {
    const e = createEnemy(t, 0, 0);
    assert.equal(e.hp, e.maxHp, `${t} hp should equal maxHp`);
    assert.ok(e.hp > 0, `${t} should have positive hp`);
    assert.ok(e.coinDrop >= 1, `${t} should drop at least 1 coin`);
  }
});
