const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { EventEmitter } = require('node:events');
const { readFileSync } = require('node:fs');
const { createRequire } = require('node:module');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');
const { SECONDS } = require('../vote');
const { QUESTIONS } = require('../vote-questions');

const root = join(__dirname, '..');
const serverFile = join(root, 'server.js');
const serverRequire = createRequire(serverFile);
const createRoom = runInNewContext(readFileSync(serverFile, 'utf8') + '\ncreateRoom', {
  __dirname: root, process, Buffer, URL, URLSearchParams, console, setTimeout: (...args) => setTimeout(...args),
  clearTimeout: (...args) => clearTimeout(...args), setInterval() {},
  Date: { now: () => Date.now() },
  require: name => name === 'http' ? { createServer: () => ({ listen() {} }) } : serverRequire(name),
});
const questionOf = text => QUESTIONS.find(question => question.text.ru === text.ru);

function connect(room, pid) {
  const req = new EventEmitter();
  req.headers = {};
  const raw = [];
  room.connect(req, {
    writeHead() {}, end() {},
    write(data) { if (data.startsWith('data: ')) raw.push(data.slice(6)); },
  }, pid);
  return { pid, raw, state: () => JSON.parse(raw.at(-1)), close: () => req.emit('close') };
}

function party(t, count, { start = true, deck } = {}) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const room = createRoom('ABCD2345');
  t.after(() => room.destroy());
  const tv = connect(room);
  const guests = [];
  const enter = () => {
    const guest = connect(room, randomUUID());
    assert.equal(room.actions.join({ pid: guest.pid, name: 'Гость ' + guests.length }).ok, true);
    guest.id = guest.state().selfId;
    guest.mine = () => guest.state().voteMine;
    guests.push(guest);
    return guest;
  };
  for (let index = 0; index < count; index++) enter();
  const vote = () => tv.state().vote;
  const game = {
    room, tv, guests, enter, vote,
    // поддельные часы сразу прыгают к концу шага, поэтому шаг мелкий: таймер из таймера встаёт вовремя
    tick(seconds) { for (let left = Math.round(seconds * 10); left > 0; left--) t.mock.timers.tick(100); },
    act: (action, body = {}) => room.actions[action]({ round: vote()?.id, v: vote()?.version, ...body }),
    as: (guest, action, body) => game.act(action, { pid: guest.pid, ...body }),
    begin: () => room.actions.next({}),
    toVote() {
      game.tick(SECONDS.question);
      assert.equal(vote().phase, 'vote');
    },
    // голоса списком номеров гостей, null значит, что гость молчит
    cast(targets) {
      targets.forEach((target, index) => { if (target !== null) assert.equal(game.as(guests[index], 'vote', { target: guests[target].id }).ok, true); });
      if (vote().phase === 'vote') game.tick(2);
      if (vote().phase === 'vote') game.tick(SECONDS.vote);
    },
    // лидера и тех, кто отдыхает, выбирает сама партия
    round(targets) {
      game.toVote();
      game.cast(targets);
    },
    names: () => vote().names.map(({ id }) => guests.findIndex(guest => guest.id === id)),
    playRound(leaders = names => [names[0]]) {
      const picked = leaders(game.names());
      // мимо голосует каждый четвёртый, по очереди: без промахов мест не будет
      const other = game.names().find(name => !picked.includes(name));
      game.round(guests.map((_, index) => picked.length === 1 && (index + vote().number) % 4 === 0 ? other : picked[index % picked.length]));
      game.finishRound();
      return picked;
    },
    finishRound() {
      for (const phase of ['suspense', 'name', 'reply', 'result', 'skip']) if (vote().phase === phase) game.tick(SECONDS[phase]);
    },
  };
  assert.equal(room.actions.settings({ mode: 'vote', voteDeck: deck }).ok, true);
  if (start) assert.equal(game.begin().ok, true);
  return game;
}

for (const size of [4, 6, 14]) {
  test(`${size} players reach a podium without sums and can play again`, t => {
    const game = party(t, size);
    const asked = new Set();
    for (let number = 1; number <= 8; number++) {
      assert.equal(game.vote().number, number);
      asked.add(questionOf(game.vote().question).id);
      game.playRound();
    }
    assert.equal(asked.size, 8);
    assert.equal(game.vote().phase, 'final');
    assert.deepEqual(game.vote().final.places, []);
    assert.equal(game.guests[0].mine().final, null);
    game.tick(SECONDS.place);
    assert.equal(game.vote().final.places.length, size);
    assert.ok(game.vote().final.places.every(({ place }) => place === 1));
    game.tick(SECONDS.place * 3);
    assert.equal(game.vote().final.done, true);
    assert.deepEqual(game.guests.map(guest => guest.mine().final.score), game.guests.map(() => 6));
    assert.equal(game.tv.state().phase, 'vote');
    assert.ok(game.tv.raw.every(data => JSON.parse(data).players.every(({ score }) => score === 0)));
    const old = game.vote();
    assert.deepEqual(game.act('voteNext'), { ok: true });
    assert.deepEqual([game.vote().phase, game.vote().number], ['question', 1]);
    assert.ok(!asked.has(questionOf(game.vote().question).id));
    assert.deepEqual(game.act('voteNext', { round: old.id, v: old.version }), { ok: true });
    assert.equal(game.vote().number, 1);
  });
}

test('the phases follow the seconds of the research', t => {
  const game = party(t, 5);
  const phases = [];
  for (let second = 0; second < 25; second++) {
    phases.push(game.vote().phase);
    if (second === 6) game.guests.forEach(guest => game.as(guest, 'vote', { target: game.guests[1].id }));
    game.tick(1);
  }
  const lengths = phase => phases.filter(item => item === phase).length;
  assert.deepEqual(['question', 'suspense', 'name', 'reply', 'result'].map(lengths), [5, 2, 4, 8, 3]);
  assert.equal(lengths('vote'), 3);
});

// ---------- тайна голоса ----------

// случайность одинакова у обеих комнат, отличается только выбор голосующих
function replay(t, targets, guesses) {
  const values = Array.from({ length: 997 }, (_, index) => (index * 7919 % 997) / 997);
  let index = 0;
  const random = Math.random;
  Math.random = () => values[index++ % values.length];
  try {
    const game = party(t, 6);
    const ids = new Map([...game.guests.map((guest, number) => [guest.id, `guest${number}`]), [game.vote().id, 'party'], [game.tv.state().gameId, 'game']]);
    const avatars = new Map(game.tv.state().players.flatMap(({ id, avatar, color }) => [[JSON.stringify(avatar), `"avatar ${ids.get(id)}"`], [`"${color}"`, '"color"']]));
    const clean = data => [...ids, ...avatars].reduce((text, [from, to]) => text.replaceAll(from, to), data);
    game.toVote();
    const begin = [game.tv, ...game.guests].map(client => client.raw.length);
    const times = [];
    targets.forEach((target, voter) => {
      const before = game.tv.raw.length;
      assert.equal(game.as(game.guests[voter], 'vote', { target: game.guests[target].id }).ok, true);
      assert.equal(game.as(game.guests[voter], 'voteGuess', { guess: guesses[voter] }).ok, true);
      assert.equal(game.tv.raw.length, before, 'голос и прогноз не рассылаются');
      game.tick(1);
      times.push(game.tv.raw.length - before);
    });
    const closed = [game.tv, ...game.guests].map(client => client.raw.length);
    game.finishRound();
    return { game, times, clients: [game.tv, ...game.guests].map((client, number) => client.raw.slice(begin[number], closed[number]).map(clean)) };
  } finally {
    Math.random = random;
    t.mock.timers.reset();
  }
}

test('snapshots for the tv and other phones do not depend on a vote or a forecast', t => {
  const first = replay(t, [1, 1, 1, 2, 2, 3], [true, true, false, false, true, true]);
  // голос и прогноз поменял только последний гость
  const second = replay(t, [1, 1, 1, 2, 2, 4], [true, true, false, false, true, false]);
  for (let client = 0; client <= 5; client++) assert.deepEqual(first.clients[client], second.clients[client]);
  assert.notDeepEqual(first.clients[6], second.clients[6]);
  assert.deepEqual(first.times, second.times);
  assert.deepEqual(new Set(first.times), new Set([1]));
});

test('a silent room gets snapshots at the same moments as a voting one', t => {
  const times = [[], [0, 1, 2]].map(voters => {
    const game = party(t, 5);
    game.toVote();
    const seen = [];
    for (let half = 0; half < 20; half++) {
      if (voters.includes(half)) game.as(game.guests[half], 'vote', { target: game.guests[3].id });
      game.tick(.5);
      seen.push([game.tv, ...game.guests].map(client => client.raw.length));
    }
    t.mock.timers.reset();
    return seen.map(row => row.map((value, index) => value - seen[0][index]));
  });
  assert.deepEqual(times[0], times[1]);
});

test('the voting author is absent from every foreign snapshot of a whole party', t => {
  const game = party(t, 5);
  for (let number = 0; number < 8; number++) {
    const names = game.names();
    game.toVote();
    const targets = [names[0], names[0], names[0], names[1], names[2]];
    game.guests.forEach((guest, index) => {
      const target = game.guests[targets[(index + number) % 5]].id;
      assert.equal(game.as(guest, 'vote', { target }).choice, target);
      game.as(guest, 'voteGuess', { guess: true });
    });
    game.tick(2);
    game.finishRound();
  }
  game.tick(30);
  const allowed = {
    vote: ['id', 'version', 'phase', 'number', 'total', 'question', 'names', 'canSwap', 'swapped', 'swapInMs', 'deadlineInMs', 'answered', 'eligible', 'result', 'final', 'lineup'],
    player: ['id', 'name', 'color', 'avatar', 'score', 'online'],
    result: ['kind', 'leaders', 'replies'],
    final: ['step', 'steps', 'done', 'places', 'deeds', 'pageMs'],
  };
  for (const client of [game.tv, ...game.guests]) for (const data of client.raw) {
    const { vote, voteMine, players, selfId } = JSON.parse(data);
    for (const player of players) assert.deepEqual(Object.keys(player), allowed.player);
    if (!vote) continue;
    assert.deepEqual(Object.keys(vote), allowed.vote);
    if (vote.result) assert.deepEqual(Object.keys(vote.result), allowed.result);
    if (vote.final) {
      assert.deepEqual(Object.keys(vote.final), allowed.final);
      for (const entry of vote.final.places) assert.deepEqual(Object.keys(entry), ['id', 'place']);
    }
    if (['question', 'vote', 'suspense'].includes(vote.phase)) assert.equal(vote.result, null);
    if (!['result', 'skip'].includes(vote.phase)) assert.equal(voteMine?.outcome ?? null, null);
    assert.equal(Boolean(voteMine), Boolean(selfId));
  }
  // суммы разошлись, но видны только своему телефону
  assert.deepEqual(game.guests.map(guest => guest.mine().final.score), [6, 5, 4, 4, 5]);
});

test('the counter moves once a second and counts the same people on both sides', t => {
  const game = party(t, 5);
  game.toVote();
  const target = game.guests[0].id;
  game.as(game.guests[0], 'vote', { target });
  game.as(game.guests[1], 'vote', { target });
  game.enter();
  assert.deepEqual([game.vote().answered, game.vote().eligible], [0, 6]);
  game.tick(1);
  assert.deepEqual([game.vote().answered, game.vote().eligible], [2, 6]);
  game.guests[1].close();
  assert.deepEqual([game.vote().answered, game.vote().eligible], [1, 5]);
});

// ---------- голос ----------

test('the first vote stays, survives a refresh and refuses strange targets', t => {
  const game = party(t, 5);
  const early = game.as(game.guests[0], 'vote', { target: game.guests[1].id });
  assert.ok(early.error);
  game.toVote();
  const [guest, second, third] = game.guests;
  assert.ok(game.as(guest, 'vote', { target: 'nobody' }).error);
  assert.ok(game.act('vote', { pid: randomUUID(), target: second.id }).error);
  assert.equal(game.as(guest, 'vote', { target: second.id }).choice, second.id);
  assert.equal(game.as(guest, 'vote', { target: third.id }).choice, second.id);
  assert.equal(game.as(second, 'vote', { target: second.id }).ok, true);
  guest.close();
  const again = connect(game.room, guest.pid);
  assert.equal(again.state().voteMine.choice, second.id);
  assert.equal(again.state().vote.phase, 'vote');
  assert.equal(game.tv.state().voteMine, undefined);
});

test('a closed phone is not waited for and its vote still counts', t => {
  const game = party(t, 5);
  game.toVote();
  game.as(game.guests[0], 'vote', { target: game.guests[2].id });
  game.guests[0].close();
  game.guests[4].close();
  for (const index of [1, 2, 3]) game.as(game.guests[index], 'vote', { target: game.guests[2].id });
  game.tick(2);
  assert.equal(game.vote().phase, 'suspense');
});

test('fewer than four votes skip the round without points', t => {
  const game = party(t, 5);
  game.round([1, 1, 1, null, null]);
  assert.equal(game.vote().phase, 'skip');
  assert.deepEqual(game.vote().result, { kind: 'skip', leaders: [], replies: {} });
  assert.equal(game.guests[0].mine().outcome.score, 'none');
  game.tick(SECONDS.skip);
  assert.deepEqual([game.vote().phase, game.vote().number], ['question', 2]);
});

test('two leaders both score, three or more get nobody named', t => {
  const game = party(t, 6);
  game.round([1, 1, 2, 2, 3, null]);
  game.tick(SECONDS.suspense);
  assert.equal(game.vote().result.kind, 'two');
  assert.deepEqual(game.vote().result.leaders.map(({ id }) => id), [game.guests[1].id, game.guests[2].id]);
  game.tick(SECONDS.name);
  assert.equal(game.as(game.guests[1], 'voteReply', { admit: true }).ok, true);
  assert.equal(game.vote().phase, 'reply');
  game.as(game.guests[2], 'voteReply', { admit: false });
  assert.equal(game.vote().phase, 'result');
  assert.deepEqual(game.guests.map(guest => guest.mine().outcome.score), ['hit', 'hit', 'hit', 'hit', 'miss', 'none']);
  game.tick(SECONDS.result);

  game.round([0, 0, 3, 3, 4, 4]);
  game.tick(SECONDS.suspense);
  assert.deepEqual(game.vote().result, { kind: 'split', leaders: [], replies: {} });
  game.tick(SECONDS.name);
  assert.equal(game.vote().phase, 'result');
  assert.ok(game.guests.every(guest => guest.mine().outcome.score === 'none'));
});

// ---------- герой ----------

test('only the hero answers, once, and a silent hero costs eight seconds', t => {
  const game = party(t, 5);
  game.round([1, 1, 1, 1, 1]);
  game.tick(SECONDS.suspense + SECONDS.name);
  assert.ok(game.as(game.guests[0], 'voteReply', { admit: true }).error);
  assert.ok(game.as(game.guests[1], 'voteReply', { admit: 'да' }).error);
  game.tick(SECONDS.reply - .1);
  assert.equal(game.vote().phase, 'reply');
  game.tick(.1);
  assert.equal(game.vote().phase, 'result');
  game.tick(SECONDS.result);

  game.round([2, 2, 2, 2, 2]);
  game.tick(SECONDS.suspense + SECONDS.name);
  assert.equal(game.as(game.guests[2], 'voteReply', { admit: false }).ok, true);
  assert.deepEqual(game.vote().result.replies, { [game.guests[2].id]: false });
  assert.equal(game.vote().phase, 'result');
});

test('a hero who left costs two seconds, a hero who refreshed keeps the time', t => {
  const game = party(t, 6);
  game.round([1, 1, 1, 1, 1, 1]);
  game.tick(SECONDS.suspense + SECONDS.name);
  game.guests[1].close();
  game.tick(1);
  const back = connect(game.room, game.guests[1].pid);
  game.tick(3);
  assert.equal(game.vote().phase, 'reply');
  assert.equal(game.vote().deadlineInMs, 7000);
  back.close();
  game.tick(SECONDS.away);
  assert.equal(game.vote().phase, 'result');
  game.tick(SECONDS.result);

  const hero = game.guests[2];
  game.round([2, 2, 2, 2, 2, null]);
  game.tick(SECONDS.suspense);
  game.room.actions.leave({ pid: hero.pid });
  game.tick(SECONDS.name);
  assert.equal(game.vote().result.leaders[0].name, 'Гость 2');
  game.tick(SECONDS.away);
  assert.equal(game.vote().phase, 'result');
});

test('forecasts give no points and are judged in private', t => {
  const game = party(t, 5);
  game.toVote();
  game.guests.forEach((guest, index) => game.as(guest, 'voteGuess', { guess: index % 2 === 0 }));
  game.cast([1, 1, 1, 1, 1]);
  game.tick(SECONDS.suspense + SECONDS.name);
  const before = game.tv.raw.length;
  assert.equal(game.as(game.guests[0], 'voteGuess', { guess: true }).ok, true);
  assert.equal(game.as(game.guests[3], 'voteGuess', { guess: false }).ok, true);
  assert.ok(game.as(game.guests[1], 'voteGuess', { guess: true }).error);
  assert.equal(game.tv.raw.length, before);
  game.as(game.guests[1], 'voteReply', { admit: true });
  const outcomes = game.guests.map(guest => guest.mine().outcome);
  assert.deepEqual(outcomes.map(({ deal }) => deal), [true, false, true, false, true]);
  assert.deepEqual(outcomes.map(({ reply }) => reply), [true, null, null, false, null]);
  assert.ok(outcomes.every(({ score }) => score === 'hit'));
});

// ---------- замена вопроса ----------

test('one tap swaps the question, the third swap is soft and final', t => {
  const game = party(t, 5);
  const [guest] = game.guests;
  const first = game.vote();
  assert.deepEqual(game.as(guest, 'voteSwap'), { ok: true });
  assert.equal(game.vote().version, first.version, 'кнопка оживает через секунду');
  game.tick(3);
  assert.deepEqual(game.as(guest, 'voteSwap'), { ok: true });
  assert.equal(game.vote().deadlineInMs, SECONDS.question * 1000);
  assert.deepEqual([guest.mine().swapsLeft, game.guests[1].mine().swapsLeft], [2, 3]);
  // одновременное нажатие проиграло и лимит не тратит
  assert.deepEqual(game.as(game.guests[1], 'voteSwap', { v: first.version }), { ok: true });
  assert.equal(game.guests[1].mine().swapsLeft, 3);
  game.tick(1);
  game.as(guest, 'voteSwap');
  game.tick(1);
  assert.equal(game.vote().canSwap, true);
  game.as(guest, 'voteSwap');
  assert.equal(questionOf(game.vote().question).soft, true);
  assert.equal(game.vote().canSwap, false);
  const { version } = game.vote();
  game.tick(1);
  assert.deepEqual(game.as(game.guests[1], 'voteSwap'), { ok: true });
  assert.equal(game.vote().version, version);
  game.playRound();
  game.tick(1);
  const next = game.vote().version;
  assert.deepEqual(game.as(guest, 'voteSwap'), { ok: true });
  assert.equal(game.vote().version, next, 'личный лимит на партию');
  assert.equal(game.tv.raw.some(data => data.includes('swapsLeft')), false);
});

test('questions stay new through three parties with every swap', t => {
  const game = party(t, 6);
  const seen = [];
  const swapper = function* () { for (;;) yield* game.guests; }();
  for (let round = 0; round < 24; round++) {
    seen.push(questionOf(game.vote().question).id);
    for (let swap = 0; swap < 2; swap++) {
      game.tick(1);
      const { version } = game.vote();
      for (let tries = 0; tries < 6 && game.vote().version === version; tries++) game.as(swapper.next().value, 'voteSwap');
      if (game.vote().version !== version) seen.push(questionOf(game.vote().question).id);
    }
    game.playRound();
    if (game.vote().phase === 'final') {
      game.tick(30);
      assert.equal(game.act('voteNext').ok, true);
    }
  }
  assert.equal(new Set(seen).size, seen.length);
  assert.ok(seen.length >= 64);
  assert.ok(seen.every(id => QUESTIONS.find(question => question.id === id).deck === 'work'));
});

test('the friends deck goes first, then work, then the oldest questions nobody swapped', t => {
  const game = party(t, 4, { deck: 'friends' });
  const seen = [];
  const refused = questionOf(game.vote().question).id;
  game.tick(1);
  game.as(game.guests[0], 'voteSwap');
  for (let round = 0; round < 88; round++) {
    seen.push(questionOf(game.vote().question));
    game.playRound(names => [names[round % names.length]]);
    if (game.vote().phase === 'final') {
      game.tick(30);
      game.act('voteNext');
    }
  }
  assert.deepEqual(seen.slice(0, 13).map(question => question.deck), Array(13).fill('friends'));
  assert.ok(seen.slice(13, 85).every(question => question.deck === 'work' && !question.soft));
  assert.equal(new Set(seen.slice(0, 85)).size, 85);
  assert.deepEqual(seen.slice(85), seen.slice(0, 3));
  assert.ok(seen.every(question => question.id !== refused));
});

// ---------- варианты ----------

test('the leader rests one round but still votes', t => {
  const game = party(t, 5);
  game.playRound(() => [1]);
  assert.ok(!game.names().includes(1));
  assert.equal(game.guests[1].mine().resting, true);
  game.round([2, 2, 2, 2, 2]);
  assert.equal(game.vote().phase, 'suspense');
  game.finishRound();
  assert.deepEqual(game.names(), [0, 1, 3, 4]);
});

test('nobody rests when that would leave fewer than three names', t => {
  const game = party(t, 4);
  assert.equal(game.as(game.guests[3], 'voteOnly', { on: true }).ok, true);
  game.playRound(() => [0]);
  assert.deepEqual(game.names(), [0, 1, 2]);
});

test('a big party gets four names in turn from everyone', t => {
  const game = party(t, 14);
  const seen = [];
  for (let round = 0; round < 3; round++) {
    assert.equal(game.names().length, 4);
    seen.push(...game.names());
    game.playRound();
  }
  assert.equal(new Set(seen).size, 12);
});

test('vote only hides a name from the next round and can close the start', t => {
  const game = party(t, 4, { start: false });
  game.as(game.guests[0], 'voteOnly', { on: true });
  assert.equal(game.tv.state().lobbyStart.reason, null);
  game.as(game.guests[1], 'voteOnly', { on: true });
  assert.equal(game.tv.state().lobbyStart.reason, 'voteNames');
  assert.equal(game.begin().reason, 'voteNames');
  assert.equal(game.tv.state().phase, 'lobby');
  game.as(game.guests[1], 'voteOnly', { on: false });
  assert.equal(game.begin().ok, true);
  assert.deepEqual(game.names(), [1, 2, 3]);
  assert.equal(game.guests[0].mine().only, true);
  assert.equal(game.tv.raw.some(data => data.includes('"only"')), false);
});

// ---------- состав ----------

test('the start needs four people online', t => {
  const game = party(t, 4, { start: false });
  game.guests[0].close();
  const { reason, min, missing } = game.tv.state().lobbyStart;
  assert.deepEqual([reason, min, missing], ['playersNeed', 4, 1]);
  assert.ok(game.begin().error);
});

test('a party that lost people waits once, continues or ends', t => {
  const game = party(t, 4);
  game.round([1, 1, 1, 1]);
  const gone = game.guests[3];
  gone.close();
  game.finishRound();
  assert.equal(game.vote().phase, 'wait');
  assert.deepEqual([game.vote().lineup.reason, game.vote().lineup.missing], ['playersNeed', 1]);
  game.tick(4);
  const back = connect(game.room, gone.pid);
  game.tick(1);
  assert.deepEqual([game.vote().phase, game.vote().number], ['question', 2]);
  game.round([0, 0, 0, 0]);
  back.close();
  game.finishRound();
  assert.equal(game.vote().phase, 'final');
});

test('nobody comes back: the party ends after fifteen seconds without places', t => {
  const game = party(t, 4);
  game.round([1, 1, 1, 1]);
  game.guests[3].close();
  game.finishRound();
  game.tick(SECONDS.wait);
  assert.equal(game.vote().phase, 'final');
  assert.deepEqual(game.vote().final.places, []);
  assert.equal(game.vote().final.done, true);
  assert.equal(game.vote().final.deeds.length, 1);
  assert.deepEqual([game.guests[0].mine().final.counted, game.guests[0].mine().final.score], [false, null]);
  assert.equal(game.vote().lineup.reason, 'playersNeed');
  assert.ok(game.act('voteNext').error);
});

test('a latecomer votes at once and becomes a name in the next round', t => {
  const game = party(t, 5);
  game.toVote();
  const late = game.enter();
  assert.ok(!game.names().includes(5));
  assert.equal(late.mine().late, false);
  assert.equal(game.as(late, 'vote', { target: game.guests[1].id }).ok, true);
  game.cast([1, 1, 1, 1, 1]);
  const later = game.enter();
  assert.equal(later.mine().late, true);
  game.finishRound();
  assert.ok(game.names().includes(5));
  assert.ok(game.names().includes(6));
});

// ---------- конец ----------

test('places need three scored rounds, equal scores share a place', t => {
  const game = party(t, 5);
  for (let number = 0; number < 8; number++) {
    const [a, b] = game.names();
    if (number < 3) game.round([[a, a, a, b, b], [b, a, a, a, b], [a, b, b, a, a]][number]);
    else game.round([a, null, null, null, null]);
    game.finishRound();
  }
  game.tick(SECONDS.place);
  assert.deepEqual(game.vote().final.places, [0, 1, 2, 3].map(index => ({ id: game.guests[index].id, place: 1 })));
  game.tick(SECONDS.place);
  assert.deepEqual([game.guests[0].mine().final.place, game.guests[0].mine().final.score], [1, 2]);
  assert.deepEqual([game.guests[4].mine().final.place, game.guests[4].mine().final.score], [5, 1]);
});

test('places stay hidden when somebody only hit or only missed', t => {
  for (const [count, votes] of [[4], [5, (a, b, number) => [a, a, a, number % 2 ? a : b, number % 2 ? b : a]], [5, (a, b, number) => [b, number % 2 ? a : b, a, a, a]]]) {
    const game = party(t, count);
    for (let number = 0; number < 8; number++) {
      const [a, b, c] = game.names();
      if (count === 4) game.round(number < 3 ? [a, a, b, c] : [a, a, null, null]);
      else game.round(votes(a, b, number));
      game.finishRound();
    }
    assert.deepEqual([game.vote().final.places, game.vote().final.steps, game.vote().final.done], [[], ['deeds'], true]);
    assert.ok(game.guests.every(guest => !guest.mine().final.counted && guest.mine().final.score === null && guest.mine().final.place === null));
    t.mock.timers.reset();
  }
});

test('a guest who left still counts when places could give votes away', t => {
  const finish = rounds => {
    const game = party(t, 5);
    for (let number = 0; number < 8; number++) {
      if (number === 7) game.room.actions.leave({ pid: game.guests[4].pid });
      const names = game.names();
      game.round((rounds[number] ?? [null, null, null, null, null]).map(name => name === null ? null : names[name]));
      game.finishRound();
    }
    game.tick(SECONDS.place * 4);
    t.mock.timers.reset();
    return game.vote().final.places.map(({ place }) => place);
  };
  assert.deepEqual(finish([[0, 1, 2, 3, 0], [1, 0, 2, null, 0], [1, 2, 0, 0, null]]), []);
  assert.deepEqual(finish([[0, 1, 2, 0, 3], [1, 0, 2, 3, 0], [1, 2, 0, 0, null]]), [1, 2, 2, 2]);
});

test('a big party hides places only when the screen would give a vote away', t => {
  const finish = (count, votes) => {
    const game = party(t, count);
    for (let number = 0; number < 8; number++) {
      const [a, b, c, d] = game.names();
      game.round(votes(number, { a, b, c, d }));
      game.finishRound();
    }
    game.tick(SECONDS.place * 4);
    t.mock.timers.reset();
    return { game, final: game.vote().final };
  };
  // очки по убыванию, у последнего ноль: сколько раундов из восьми попадает каждый
  const plan = hits => (number, { a, b, c }) => hits.map((count, index) => (number + index) % 8 < count ? a : index % 2 ? b : c);
  const hidden = finish(7, plan([7, 7, 6, 6, 6, 6, 0]));
  assert.deepEqual([hidden.final.places, hidden.final.steps], [[], ['deeds']]);
  const open = finish(8, plan([7, 7, 6, 6, 6, 5, 5, 0]));
  assert.deepEqual(open.final.places.map(({ place }) => place), [1, 1, 3, 3, 3]);
  assert.deepEqual([6, 7].map(index => open.game.guests[index].mine().final.place), [6, null]);
  const perfect = finish(8, plan([8, 7, 6, 6, 6, 5, 5, 0]));
  assert.deepEqual(perfect.final.places, []);
  const small = finish(6, plan([7, 7, 6, 6, 5, 0]));
  assert.deepEqual(small.final.places, []);
});

test('a tie gives no points and does not count for places', t => {
  const game = party(t, 5);
  for (let number = 0; number < 8; number++) {
    const [a, b, c] = game.names();
    game.round([a, a, b, b, c].map((_, index, list) => list[(index + number) % 5]));
    assert.equal(game.vote().phase, 'suspense');
    game.finishRound();
  }
  assert.deepEqual(game.vote().final.places, []);
});

test('two scored rounds are too few for places', t => {
  const game = party(t, 5);
  for (let number = 0; number < 8; number++) {
    const [a] = game.names();
    game.round(number < 2 ? [a, a, a, a, a] : [a, null, null, null, null]);
    game.finishRound();
  }
  assert.deepEqual(game.vote().final.places, []);
  assert.equal(game.vote().final.done, true);
  assert.ok(game.guests.every(guest => guest.mine().final.score === null));
});

test('a party of silence ends without places and deeds', t => {
  const game = party(t, 4);
  for (let number = 0; number < 8; number++) game.round([null, null, null, null]), game.finishRound();
  assert.deepEqual([game.vote().final.places, game.vote().final.deeds, game.vote().final.done], [[], [], true]);
  assert.equal(game.guests[0].mine().final.played, false);
});

test('a deed keeps the first confession and the tv shows eight at most', t => {
  const game = party(t, 12);
  const pair = [[0, 1], [2, 3], [4, 5], [6, 7], [8, 9], [0, 1], [2, 3], [10, 11]];
  const asked = [];
  for (const leaders of pair) {
    asked.push(game.vote().question.ru);
    game.round(game.guests.map((_, index) => leaders[index % 2]));
    game.tick(SECONDS.suspense + SECONDS.name);
    if (asked.length === 6) for (const index of leaders) game.as(game.guests[index], 'voteReply', { admit: index === 0 });
    game.finishRound();
  }
  game.tick(SECONDS.place * 4);
  const { deeds } = game.vote().final;
  assert.equal(deeds.length, 8);
  assert.deepEqual([deeds[0].person.id, deeds[0].question.ru, deeds[0].admitted], [game.guests[0].id, asked[5], true]);
  assert.equal(game.guests[1].mine().final.deed.question.ru, asked[0]);
  assert.ok(game.guests.every(guest => guest.mine().final.deed));
});

// ---------- ведущий ----------

test('the host can hurry every phase, late taps do nothing', t => {
  const game = party(t, 5);
  const old = game.vote();
  assert.deepEqual(game.act('voteAdvance'), { ok: true });
  assert.equal(game.vote().phase, 'vote');
  assert.deepEqual(game.act('voteAdvance', { v: old.version }), { ok: true });
  assert.equal(game.vote().phase, 'vote');
  game.guests.forEach(guest => game.as(guest, 'vote', { target: game.guests[1].id }));
  game.act('voteAdvance');
  assert.equal(game.vote().phase, 'suspense');
  game.act('voteAdvance');
  assert.equal(game.vote().phase, 'suspense');
  game.tick(SECONDS.suspense);
  game.act('voteAdvance');
  assert.equal(game.vote().phase, 'name');
  game.tick(SECONDS.name);
  game.act('voteAdvance');
  assert.equal(game.vote().phase, 'result');
  game.act('voteAdvance');
  assert.deepEqual([game.vote().phase, game.vote().number], ['question', 2]);
});

test('a replay and the lobby keep the room, a late lobby tap does nothing', t => {
  const game = party(t, 5);
  for (let number = 0; number < 8; number++) game.round([null, null, null, null, null]), game.finishRound();
  const { gameId, phase, joinUrl } = game.tv.state();
  const final = { gameId, phase, round: game.vote().id, v: game.vote().version };
  const ids = game.guests.map(guest => guest.id);
  game.guests[0].close();
  assert.equal(game.act('voteNext').ok, true);
  assert.equal(game.room.actions.lobby(final).ok, true);
  assert.deepEqual([game.vote().phase, game.vote().number], ['question', 1]);
  assert.equal(connect(game.room, game.guests[0].pid).state().selfId, ids[0]);
  assert.equal(game.room.actions.lobby({ ...final, round: game.vote().id, v: game.vote().version }).ok, true);
  assert.equal(game.tv.state().phase, 'lobby');
  assert.equal(game.tv.state().joinUrl, joinUrl);
  assert.deepEqual(game.tv.state().players.map(player => player.id), ids);
});

test('no timer outlives the room in any phase', t => {
  const real = { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
  for (const stopAt of ['question', 'vote', 'suspense', 'name', 'reply', 'result', 'wait', 'final']) {
    const game = party(t, 4);
    const active = new Set();
    const mocked = { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
    globalThis.setTimeout = (run, delay) => {
      const timer = mocked.setTimeout(() => { active.delete(timer); run(); }, delay);
      active.add(timer);
      return timer;
    };
    globalThis.clearTimeout = timer => { active.delete(timer); mocked.clearTimeout(timer); };
    for (let step = 0; step < 200 && game.vote().phase !== stopAt; step++) {
      if (game.vote().phase === 'vote') game.guests.forEach((guest, index) => game.as(guest, 'vote', { target: game.vote().names[(index + game.vote().number) % 4 ? 0 : 1].id }));
      if (game.vote().phase === 'result' && stopAt === 'wait') game.guests[3].close();
      game.tick(1);
    }
    assert.equal(game.vote().phase, stopAt);
    if (stopAt !== 'question') assert.ok(active.size > 0);
    game.room.actions.lobby({});
    assert.equal(active.size, 0, stopAt);
    assert.equal(game.tv.state().phase, 'lobby');
    Object.assign(globalThis, mocked);
    t.mock.timers.reset();
    Object.assign(globalThis, real);
  }
});

test('only known values are accepted in every field', t => {
  const game = party(t, 4, { start: false });
  const values = [null, 0, '', 'nope', 'toString', '__proto__', [], ['work'], {}, JSON.parse('{"toString":1,"valueOf":1}'), 'x'.repeat(9000)];
  for (const voteDeck of values) assert.ok(game.room.actions.settings({ voteDeck }).error);
  assert.equal(game.tv.state().voteDeck, 'work');
  game.begin();
  for (const phase of ['question', 'vote', 'suspense', 'name', 'reply', 'result']) {
    assert.equal(game.vote().phase, phase);
    const before = game.vote().version;
    for (const value of values) {
      for (const action of ['vote', 'voteSwap', 'voteGuess', 'voteReply', 'voteOnly']) {
        for (const field of ['round', 'v', 'pid']) game.as(game.guests[0], action, { target: game.guests[0].id, guess: true, admit: true, on: false, [field]: value });
      }
      assert.ok(game.as(game.guests[0], 'vote', { target: value }).error);
      assert.ok(game.as(game.guests[0], 'voteGuess', { guess: value }).error);
      assert.ok(game.as(game.guests[0], 'voteReply', { admit: value }).error);
      assert.ok(game.as(game.guests[0], 'voteOnly', { on: value }).error);
      for (const action of ['voteAdvance', 'voteNext']) for (const field of ['round', 'v']) assert.equal(game.act(action, { [field]: value }).ok, true);
    }
    assert.equal(game.vote().version, before);
    if (phase === 'question') game.toVote();
    else if (phase === 'vote') game.cast([0, 0, 0, 0]);
    else if (phase !== 'result') game.tick(SECONDS[phase]);
  }
});
