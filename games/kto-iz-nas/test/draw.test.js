const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { test } = require('node:test');
const { createDraw } = require('../draw.js');

function setup(t, count) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const players = new Map(Array.from({ length: count }, (_, index) => {
    const id = randomUUID();
    return [id, { id, name: 'Guest ' + index, color: '#30342f', score: 0, online: true }];
  }));
  const connections = new Map([...players.keys()].map(id => [id, { pid: id }]));
  const room = { finished: false };
  const draw = createDraw({
    players, changed() {}, sendEvent() {}, toFinal() { room.finished = true; }, latestConnection: id => connections.get(id),
  });
  t.after(() => draw.stop());
  assert.deepEqual(draw.start(), { ok: true });
  return {
    draw, players, room,
    turn: () => draw.publicState(),
    phase: () => draw.progress().phase,
    word: () => draw.privateState(draw.publicState().artist, connections.get(draw.publicState().artist)).secretWord,
    leave(id) { players.delete(id); draw.presenceChanged(id); },
  };
}

test('a turn is skipped when its artist leaves before drawing', t => {
  const { draw, players, turn, phase, word, leave } = setup(t, 4);
  const first = turn();
  leave(first.artist);
  assert.equal(phase(), 'draw-intro');
  const second = turn();
  assert.notEqual(second.id, first.id);
  assert.ok(players.has(second.artist));
  assert.deepEqual(second.skipped, [first.artist]);

  t.mock.timers.tick(4000);
  assert.equal(phase(), 'draw');
  assert.equal(turn().id, second.id);
  const guesser = [...players.keys()].find(id => id !== second.artist);
  const answer = draw.playerActions.guess(guesser, { turnId: second.id, text: word() });
  assert.equal(answer.correct, true);
  assert.equal(players.get(guesser).score, answer.gain);
  assert.equal(players.get(second.artist).score, 30);
});

test('the game ends when every artist has left', t => {
  const { room, turn, leave } = setup(t, 2);
  leave(turn().artist);
  leave(turn().artist);
  assert.equal(room.finished, true);
  assert.equal(turn(), null);
});

test('a correct guess counts without an artist in the room', t => {
  const { draw, players, turn, word } = setup(t, 3);
  t.mock.timers.tick(4000);
  const { id, artist } = turn();
  const text = word();
  players.delete(artist);
  const [guesser] = players.keys();
  const answer = draw.playerActions.guess(guesser, { turnId: id, text });
  assert.equal(answer.correct, true);
  assert.equal(players.get(guesser).score, answer.gain);
  assert.equal(turn().gained[artist], undefined);
});
