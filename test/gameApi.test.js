const test = require('node:test');
const assert = require('node:assert');
const { loadGame } = require('./harness');

// The bot-facing API (window.GAME_API) is the integration surface for the
// Discord bot, so it deserves solid coverage. Each test gets its own freshly
// loaded game instance to avoid shared state.

function freshGame() {
  const g = loadGame();
  // G.save starts null until init(); seed it with defaults via the API.
  g.GAME_API.importSave(JSON.stringify(g.DB.defaults()));
  return g;
}

test('GAME_API.importSave: valid JSON is merged over defaults and returns true', () => {
  const { GAME_API, DB } = loadGame();
  const ok = GAME_API.importSave(JSON.stringify({ coins: 123, level: 4 }));
  assert.equal(ok, true);
  const save = GAME_API.getSave();
  assert.equal(save.coins, 123);
  assert.equal(save.level, 4);
  // defaults still fill unspecified fields
  assert.deepEqual(save.unlockedSkins, DB.defaults().unlockedSkins);
});

test('GAME_API.importSave: invalid JSON returns false', () => {
  const { GAME_API } = loadGame();
  assert.equal(GAME_API.importSave('<<<not json>>>'), false);
});

test('GAME_API.exportSave: round-trips through importSave', () => {
  const { GAME_API } = freshGame();
  GAME_API.addCoins(77);
  const exported = GAME_API.exportSave();
  assert.equal(typeof exported, 'string');
  assert.equal(JSON.parse(exported).coins, 77);
});

test('GAME_API.getSave: returns a deep copy, not a live reference', () => {
  const { GAME_API } = freshGame();
  const a = GAME_API.getSave();
  a.coins = 99999;
  const b = GAME_API.getSave();
  assert.notEqual(b.coins, 99999);
});

test('GAME_API.addCoins: increases current and total coins', () => {
  const { GAME_API } = freshGame();
  GAME_API.addCoins(10);
  GAME_API.addCoins(5);
  assert.equal(GAME_API.getCoins(), 15);
  assert.equal(GAME_API.getSave().totalCoins, 15);
});

test('GAME_API.addCoins: floors fractional amounts', () => {
  const { GAME_API } = freshGame();
  GAME_API.addCoins(3.9);
  assert.equal(GAME_API.getCoins(), 3);
});

test('GAME_API.getLevel / getCoins reflect the current save', () => {
  const { GAME_API } = loadGame();
  GAME_API.importSave(JSON.stringify({ coins: 42, level: 9 }));
  assert.equal(GAME_API.getLevel(), 9);
  assert.equal(GAME_API.getCoins(), 42);
});

test('GAME_API.setPlayer: assigns id, name and merges provided data', () => {
  const { GAME_API } = loadGame();
  GAME_API.setPlayer('discord-123', 'Ryu', { coins: 88, level: 3 });
  const save = GAME_API.getSave();
  assert.equal(save.discordId, 'discord-123');
  assert.equal(save.playerName, 'Ryu');
  assert.equal(save.coins, 88);
  assert.equal(save.level, 3);
});

test('GAME_API.claimDaily: first claim succeeds, second same-day fails', () => {
  const { GAME_API } = freshGame();
  const before = GAME_API.getCoins();
  const first = GAME_API.claimDaily();
  assert.equal(first.success, true);
  assert.ok(first.coins > 0);
  assert.equal(GAME_API.getCoins(), before + first.coins);

  const second = GAME_API.claimDaily();
  assert.equal(second.success, false);
});

test('GAME_API.claimDaily: reward scales with player level', () => {
  const { GAME_API } = loadGame();
  GAME_API.importSave(JSON.stringify({ level: 10 }));
  const res = GAME_API.claimDaily();
  // reward = 25 + level*6
  assert.equal(res.coins, 25 + 10 * 6);
});
