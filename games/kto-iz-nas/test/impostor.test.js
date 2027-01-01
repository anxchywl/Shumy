const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { EventEmitter } = require('node:events');
const { readFileSync } = require('node:fs');
const { createRequire } = require('node:module');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');
const { clean, isRude, makeRiddles, namesTopic, RIDDLE_WORDS, SECONDS, TRIAL } = require('../impostor.js');
const { PAIRS } = require('../impostor-pairs.js');

const root = join(__dirname, '..');
const serverFile = join(root, 'server.js');
const serverRequire = createRequire(serverFile);
const { createRoom } = runInNewContext(readFileSync(serverFile, 'utf8') + '\n;({ createRoom })', {
  __dirname: root, process, Buffer, URL, URLSearchParams, console, setTimeout: (...args) => setTimeout(...args),
  clearTimeout: (...args) => clearTimeout(...args), setInterval() {},
  Date: { now: () => Date.now() },
  require: name => name === 'http' ? { createServer: () => ({ listen() {} }) } : serverRequire(name),
});
const LOCALES = ['ru', 'en', 'kk'];

function connect(room, pid) {
  const req = new EventEmitter();
  req.headers = {};
  const snapshots = [];
  room.connect(req, {
    writeHead() {}, end() {},
    write(data) { if (data.startsWith('data: ')) snapshots.push(JSON.parse(data.slice(6))); },
  }, pid);
  return {
    pid, snapshots, state: () => snapshots.at(-1), round: () => snapshots.at(-1).impostor, mine: () => snapshots.at(-1).impostorMine,
    get id() { return snapshots.at(-1).selfId; }, close: () => req.emit('close'),
  };
}

function setup(t, count, start = true) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const room = createRoom('ABCD2345');
  t.after(() => room.destroy());
  const host = connect(room);
  let seq = 0;
  const game = {
    room, host, guests: [], round: host.round,
    tick: seconds => t.mock.timers.tick(seconds * 1000),
    join(name = 'Гость ' + (game.guests.length + 1)) {
      const guest = connect(room, randomUUID());
      assert.equal(room.actions.join({ pid: guest.pid, name }).ok, true);
      game.guests.push(guest);
      return guest;
    },
    act: (action, guest, body) => room.actions[action]({ pid: guest?.pid, round: host.round().id, v: host.round().version, seq: ++seq, ...body }),
    start: () => room.actions.next({}),
    advance: () => game.act('impostorAdvance'),
    write: (guest, text = `слово ${++seq}`) => game.act('impostorClue', guest, { text }),
    guest: id => game.guests.find(guest => guest.id === id),
    playing: () => game.round().people.map(({ id }) => game.guest(id)),
    watching: () => game.guests.filter(guest => guest.mine().audience),
    until(phase, circle) {
      for (let second = 0; second < 400; second += .5) {
        if (game.round().phase === phase && (circle === undefined || game.round().circle === circle)) return;
        game.tick(.5);
      }
      assert.fail(`no ${phase}, stuck in ${game.round().phase}`);
    },
    // тему пары узнаём по большинству, самозванцев сервер до раскрытия не называет
    roles() {
      const topics = new Map();
      for (const guest of game.playing()) {
        const key = JSON.stringify(guest.mine().topic);
        topics.set(key, [...topics.get(key) ?? [], guest]);
      }
      const [impostors, crowd] = [...topics.values()].sort((a, b) => a.length - b.length);
      return { impostors, crowd };
    },
    writeAll() { for (const guest of game.playing()) assert.equal(game.write(guest).ok, true); },
    toVote() {
      for (const circle of [1, 2]) {
        game.until('clue', circle);
        game.writeAll();
      }
      game.until('vote');
    },
  };
  for (let index = 0; index < count; index++) game.join();
  assert.equal(room.actions.settings({ mode: 'impostor' }).ok, true);
  if (start) assert.equal(game.start().ok, true);
  return game;
}
function toRound(game) {
  game.advance();
  assert.equal(game.round().phase, 'theme');
}
const score = (game, guest) => game.host.state().players.find(({ id }) => id === guest.id).score;
// форма значения без самих значений: ключи, типы, длины списков
const shape = value => Array.isArray(value) ? value.map(shape) : value && typeof value === 'object'
  ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shape(item)])) : value === null ? 'null' : typeof value;

for (const count of [4, 8, 12]) {
  test(`${count} players finish three rounds on their own`, t => {
    const game = setup(t, count);
    assert.equal(game.round().phase, 'trial');
    const phases = [];
    let last = 0;
    for (let second = 0; game.host.state().phase === 'impostor'; second++) {
      assert.ok(second < 900);
      const { phase, version, circle } = game.round();
      if (version !== last && phases.at(-1) !== `${phase}${circle}`) phases.push(`${phase}${circle}`);
      last = version;
      game.tick(1);
    }
    const round = ['theme1', 'clue1', 'clue2', 'vote2', 'votes2', 'reveal2', 'result2'];
    assert.deepEqual(phases, ['trial0', 'show0', 'trialEnd0', ...round, ...round, ...round]);
    assert.equal(game.host.state().phase, 'final');
    assert.deepEqual(game.host.state().standings.map(({ place }) => place), Array(count).fill(null));
  });
  test(`${count} players reach the final with everyone writing and voting`, t => {
    const game = setup(t, count);
    game.writeAll();
    for (let number = 1; number <= 3; number++) {
      game.until('theme');
      assert.equal(game.round().number, number);
      const { impostors, crowd } = game.roles();
      assert.equal(impostors.length, count < 9 ? 1 : 2);
      for (const guest of game.playing()) game.act('impostorSeen', guest);
      game.toVote();
      for (const guest of crowd) assert.equal(game.act('impostorVote', guest, { targets: impostors.map(({ id }) => id) }).ok, true);
      game.until('chance');
      for (const guest of impostors) {
        const choice = guest.mine().options.findIndex(option => option.ru === crowd[0].mine().topic.ru);
        assert.equal(game.act('impostorGuess', guest, { choice }).ok, true);
      }
      game.until('result');
      for (const guest of impostors) assert.equal(guest.mine().points, 100);
      for (const guest of crowd) assert.equal(guest.mine().points, 100 * impostors.length);
      if (number === 3) game.advance();
    }
    assert.equal(game.host.state().phase, 'final');
    for (const { place } of game.host.state().standings) assert.ok(place >= 1);
  });
}

test('equal scores share a place', t => {
  const game = setup(t, 4);
  toRound(game);
  const { impostors: [impostor], crowd } = game.roles();
  game.toVote();
  for (const guest of crowd) game.act('impostorVote', guest, { targets: [impostor.id] });
  while (game.host.state().phase === 'impostor') game.tick(1);
  const places = new Map(game.host.state().standings.map(({ id, place }) => [id, place]));
  const scores = new Map(game.host.state().players.map(player => [player.id, player.score]));
  for (const [a, place] of places) for (const [b, other] of places) assert.equal(place === other, scores.get(a) === scores.get(b));
});

test('nothing tells the impostor apart before the reveal', t => {
  const game = setup(t, 12);
  game.join();
  toRound(game);
  const [watcher] = game.watching();
  const { impostors, crowd } = game.roles();
  const players = [...impostors, ...crowd];
  const secret = new Set(['theme', 'clue', 'review', 'show', 'vote', 'votes']);
  const seen = new Set();
  const pair = [impostors[0].mine().topic, crowd[0].mine().topic];
  // одинаковые действия дают одинаковые по форме и тексту ответы
  const same = (action, body) => {
    const answers = players.map(guest => game.act(action, guest, typeof body === 'function' ? body(guest) : body));
    for (const answer of answers) assert.deepEqual(answer, answers[0], action);
    return answers[0];
  };
  const compare = () => {
    const { phase } = game.round();
    if (!secret.has(phase)) return;
    seen.add(phase);
    const common = game.host.state();
    for (const key of ['impostors', 'chance', 'result']) assert.equal(common.impostor[key], null);
    assert.ok(!JSON.stringify(common.impostor).includes(impostors[0].mine().topic.ru) && !JSON.stringify(common.impostor).includes(crowd[0].mine().topic.ru));
    for (const guest of players) {
      const state = guest.state();
      const { topic, tasks, marks, text, first, ...rest } = guest.mine();
      // задания раздаёт жребий, остальное обязано совпасть целиком
      const view = { ...rest, votes: rest.votes.length, riddle: shape(rest.riddle), types: [shape(topic), typeof text, shape(first)], keys: Object.keys(guest.mine()) };
      const { topic: t1, tasks: t2, marks: t3, text: t4, first: t5, ...base } = crowd[0].mine();
      assert.deepEqual(view, { ...base, votes: base.votes.length, riddle: shape(base.riddle), types: [shape(t1), typeof t4, shape(t5)], keys: Object.keys(crowd[0].mine()) });
      assert.deepEqual(state.impostor, { ...common.impostor });
      assert.deepEqual(state.players, common.players);
      assert.deepEqual(Object.keys(state), Object.keys(crowd[0].state()));
      assert.equal(state.impostorHost, undefined);
      // чужая тема на телефон не приходит ни в каком поле
      const foreign = pair.find(item => item.ru !== topic.ru);
      for (const locale of LOCALES) assert.ok(!JSON.stringify({ ...guest.mine(), riddle: null }).includes(`"${foreign[locale]}"`) || foreign[locale] === topic[locale]);
    }
    assert.equal(watcher.mine().topic, null);
  };
  compare();
  same('impostorGuess', { choice: 0 });
  same('impostorBet', { yes: true });
  same('impostorSeen');
  compare();
  for (const circle of [1, 2]) {
    game.until('clue', circle);
    compare();
    assert.equal(same('impostorClue', guest => ({ text: guest.mine().topic.ru })).code, 'topic');
    assert.equal(same('impostorClue', { text: 'какая хуйня' }).code, 'rude');
    // чужая тема принимается так же, как любая подсказка
    const other = guest => pair.find(({ ru }) => ru !== guest.mine().topic.ru);
    const free = players.every(guest => !namesTopic(other(guest).ru, guest.mine().topic));
    if (free && circle === 1) assert.deepEqual(same('impostorClue', guest => ({ text: other(guest).ru })), { ok: true });
    same('impostorDraft', guest => ({ text: other(guest).ru }));
    assert.deepEqual(same('impostorClue', guest => ({ text: `намёк ${players.indexOf(guest) + 1} ${circle}` })), { ok: true });
    compare();
    while (game.round().phase !== (circle === 1 ? 'clue' : 'vote') || game.round().circle !== 2) {
      game.tick(.5);
      compare();
    }
  }
  assert.equal(same('impostorVote', guest => ({ targets: [guest.id] })).code, 'bad');
  same('impostorVote', guest => ({ targets: [players.find(other => other !== guest).id] }));
  compare();
  same('impostorVote', guest => ({ targets: players.filter(other => other !== guest).slice(0, 2).map(({ id }) => id) }));
  compare();
  while (game.round().phase !== 'reveal') {
    game.tick(.5);
    compare();
  }
  assert.deepEqual([...seen].sort(), [...secret].sort());
  assert.deepEqual(game.round().impostors.map(({ id }) => id).sort(), impostors.map(({ id }) => id).sort());
  assert.equal(game.round().result, null);
  assert.deepEqual(impostors[0].mine().topic, pair[0]);
});

test('the pace never depends on who the impostor is', t => {
  const log = [];
  for (const silent of ['impostor', 'crowd']) {
    const sub = { mock: t.mock, after: t.after.bind(t) };
    if (log.length) t.mock.timers.reset();
    const game = setup(sub, 5);
    toRound(game);
    const { impostors, crowd } = game.roles();
    const quiet = silent === 'impostor' ? impostors[0] : crowd[0];
    const times = [];
    const wait = (phase, circle) => {
      const from = Date.now();
      game.until(phase, circle);
      times.push(Date.now() - from);
    };
    wait('clue', 1);
    for (const guest of game.playing()) if (guest !== quiet) game.write(guest);
    wait('show', 1);
    wait('clue', 2);
    for (const guest of game.playing()) if (guest !== quiet) game.write(guest);
    wait('vote');
    for (const guest of game.playing()) if (guest !== quiet) game.act('impostorVote', guest, { targets: [game.playing().find(other => other !== guest).id] });
    wait('votes');
    wait('reveal');
    log.push(times);
  }
  assert.deepEqual(log[0], log[1]);
});

test('reviewers never see their own clue and both have to hide it', t => {
  const game = setup(t, 12);
  game.join();
  toRound(game);
  const [watcher] = game.watching();
  game.until('clue', 1);
  for (const guest of game.playing()) game.write(guest, `от № ${game.round().people.findIndex(({ id }) => id === guest.id) + 1}`);
  game.until('review');
  assert.equal(watcher.mine().tasks.length, 2);
  const seen = new Map();
  for (const guest of game.guests) for (const { id, text } of guest.mine().tasks) {
    assert.notEqual(text, `от № ${game.round().people.findIndex(({ id }) => id === guest.id) + 1}`);
    seen.set(id, [...seen.get(id) ?? [], guest]);
  }
  assert.equal(seen.size, 12);
  const [both, one] = [...seen];
  for (const [id, guests] of seen) {
    assert.equal(guests.length, 2);
    guests.forEach((guest, index) => assert.equal(game.act('impostorCheck', guest, { clue: id, hide: id === both[0] || (id === one[0] && !index) }).ok, true));
  }
  assert.deepEqual(game.round().count.done, game.round().count.total);
  game.until('clue', 2);
  const clues = game.round().clues.flatMap(({ clues }) => clues);
  assert.deepEqual(clues.filter(({ hidden }) => hidden), [{ id: both[0], text: null, hidden: true }]);
});

test('the host hides a clue even after the card has gone, its text leaves the snapshot', t => {
  const game = setup(t, 4);
  toRound(game);
  game.until('clue', 1);
  for (const guest of game.playing()) game.write(guest, `от № ${game.round().people.findIndex(({ id }) => id === guest.id) + 1}`);
  game.until('show');
  const { id, text } = game.round().card;
  const v = game.round().version;
  const unseen = game.round().people.map(({ id: person }) => `от № ${game.round().people.findIndex(({ id }) => id === person) + 1}`).filter(line => line !== text);
  for (const line of unseen) assert.ok(!JSON.stringify(game.host.state()).includes(line));
  game.tick(SECONDS.card);
  assert.equal(game.act('impostorHide', null, { v, clue: id, hidden: true }).ok, true);
  assert.ok(!JSON.stringify(game.host.state()).includes(text));
  game.until('clue', 2);
  // совпадение со скрытой подсказкой принято, с показанной нет
  const author = game.playing().find(guest => guest.mine().first === text);
  const other = game.playing().find(guest => guest !== author);
  assert.equal(game.write(other, text).ok, true);
  assert.equal(game.write(other, unseen[0]).code, 'repeat');
  assert.equal(game.write(author, text).code, 'repeat');
  game.until('vote');
  assert.equal(game.round().clues.find(({ id: person }) => person === author.id).clues[0].text, null);
  assert.equal(game.act('impostorHide', null, { clue: id, hidden: false }).ok, true);
  assert.ok(JSON.stringify(game.host.state()).includes(text));
});

test('a late host press is ignored without an error', t => {
  const game = setup(t, 4);
  const v = game.round().version;
  game.advance();
  const { version } = game.round();
  assert.deepEqual(game.act('impostorAdvance', null, { v }), { ok: true });
  assert.deepEqual(game.act('impostorAdvance', null, { round: 'old' }), { ok: true });
  assert.equal(game.round().version, version);
});

test('the trial opens its topic, points at Shumi and runs once per room', t => {
  const game = setup(t, 4);
  assert.deepEqual(game.round().topic, TRIAL.topic);
  assert.equal(game.write(game.guests[0], 'компотный').code, 'topic');
  game.writeAll();
  game.until('show');
  const authors = [];
  while (game.round().phase === 'show') {
    if (authors.at(-1) !== game.round().card.author) authors.push(game.round().card.author);
    game.tick(1);
  }
  assert.equal(authors.length, 5);
  assert.ok(authors.includes('shumi'));
  assert.equal(game.round().phase, 'trialEnd');
  assert.deepEqual(game.round().shumi, { topic: TRIAL.other, clue: TRIAL.clue });
  game.until('theme');
  game.room.actions.lobby({});
  assert.equal(game.start().ok, true);
  assert.equal(game.round().phase, 'theme');
});

test('a silent player cannot hold the room and the last second catches the draft', t => {
  const game = setup(t, 4);
  toRound(game);
  game.until('clue', 1);
  const [quiet, ...rest] = game.playing();
  assert.equal(game.round().remainingMs, 25000);
  game.act('impostorDraft', quiet, { text: 'черновик' });
  for (const guest of rest) game.write(guest);
  assert.ok(game.round().remainingMs <= 10000);
  assert.deepEqual(game.round().count, { done: 3, total: 4 });
  game.tick(10.5);
  assert.equal(game.round().phase, 'clue');
  assert.deepEqual(game.act('impostorDraft', quiet, { text: 'черновик готов' }), { ok: true });
  game.tick(.6);
  game.until('clue', 2);
  assert.equal(quiet.mine().first, 'черновик готов');
  for (const guest of game.playing()) game.write(guest);
  assert.equal(game.round().closing, true);
  assert.ok(game.round().remainingMs <= 3000);
});

test('a bad draft becomes no clue, or the last accepted one', t => {
  const game = setup(t, 5);
  toRound(game);
  game.until('clue', 1);
  const [rude, topic, edited, empty] = game.playing();
  game.act('impostorDraft', rude, { text: 'хуйня' });
  game.act('impostorDraft', topic, { text: topic.mine().topic.ru });
  game.write(edited, 'хорошая');
  game.act('impostorDraft', edited, { text: '' });
  game.until('clue', 2);
  assert.deepEqual([rude, topic, edited, empty].map(guest => guest.mine().first), [null, null, 'хорошая', null]);
  const shown = game.round().clues.find(({ id }) => id === rude.id).clues[0];
  assert.deepEqual([shown.text, shown.hidden], [null, false]);
});

test('an older draft never replaces a newer one', t => {
  const game = setup(t, 4);
  const [guest] = game.playing();
  game.act('impostorDraft', guest, { text: 'новый', seq: 900 });
  game.act('impostorDraft', guest, { text: 'старый', seq: 800 });
  game.act('impostorClue', game.playing()[1], { text: 'что угодно' });
  assert.equal(guest.mine().text, 'новый');
});

test('reconnecting restores the draft, the done mark and the vote', t => {
  const game = setup(t, 4);
  toRound(game);
  game.until('clue', 1);
  const [guest] = game.playing();
  game.write(guest, 'мой намёк');
  const again = () => {
    guest.close();
    const fresh = connect(game.room, guest.pid);
    const mine = fresh.mine();
    fresh.close();
    return mine;
  };
  assert.deepEqual([again().text, again().done], ['мой намёк', true]);
});

test('a vote may change, two names are for nine players and more', t => {
  const game = setup(t, 9);
  toRound(game);
  game.toVote();
  assert.equal(game.round().limit, 2);
  const [voter, a, b, c] = game.playing();
  const vote = (targets, done) => game.act('impostorVote', voter, { targets, done });
  for (const targets of [[voter.id], [a.id, a.id], [a.id, b.id, c.id], ['nobody'], 'x', null]) assert.equal(vote(targets).code, 'bad');
  assert.equal(vote([a.id]).ok, true);
  assert.equal(voter.mine().done, false);
  assert.equal(vote([a.id], true).ok, true);
  assert.equal(voter.mine().done, true);
  assert.equal(vote([b.id, c.id]).ok, true);
  assert.deepEqual(voter.mine().votes, [b.id, c.id]);
});

test('watchers vote outside the tally and are not waited for', t => {
  const game = setup(t, 4);
  const watcher = game.join();
  const { impostors: [impostor], crowd } = (toRound(game), game.roles());
  // новый раунд мог взять и пятого, тогда зритель тот, кто пришёл после раздачи
  const late = watcher.mine().audience ? watcher : game.join();
  game.toVote();
  assert.equal(game.act('impostorVote', late, { targets: [crowd[0].id] }).ok, true);
  assert.equal(game.round().count.done, 0);
  for (const guest of crowd) game.act('impostorVote', guest, { targets: [impostor.id] });
  game.act('impostorVote', impostor, { targets: [crowd[0].id] });
  assert.equal(game.round().closing, true);
  game.until('votes');
  assert.equal(game.round().votes.voters, crowd.length + 1);
  assert.equal(game.round().impostors, null);
  game.until('result');
  assert.equal(late.mine().points, null);
});

test('a tie at half catches both, the innocent loses nothing', t => {
  const game = setup(t, 4);
  toRound(game);
  const { impostors: [impostor], crowd } = game.roles();
  game.toVote();
  for (const guest of crowd.slice(1)) game.act('impostorVote', guest, { targets: [impostor.id] });
  for (const guest of [crowd[0], impostor]) game.act('impostorVote', guest, { targets: [crowd.find(other => other !== guest).id] });
  game.until('chance');
  assert.equal(impostor.mine().options.length, 4);
  assert.ok(!impostor.mine().options.some(option => option.ru === impostor.mine().topic.ru));
  for (const guest of crowd) assert.equal(guest.mine().options, null);
  assert.ok(!JSON.stringify(game.host.state().impostor).includes(crowd[0].mine().topic.ru));
  assert.equal(game.act('impostorGuess', crowd[0], { choice: 0 }).code, 'bad');
  assert.equal(game.act('impostorBet', impostor, { yes: true }).code, 'bad');
  assert.equal(game.act('impostorBet', crowd[0], { yes: false }).ok, true);
  assert.deepEqual([game.round().chance.yes, game.round().chance.no], [0, 1]);
  game.until('result');
  assert.equal(score(game, impostor), 0);
  assert.equal(score(game, crowd[0]), 0);
  assert.equal(score(game, crowd[1]), 100);
});

test('an uncaught impostor earns 200 and skips the last chance', t => {
  const game = setup(t, 5);
  toRound(game);
  const { impostors: [impostor], crowd } = game.roles();
  game.toVote();
  game.act('impostorVote', crowd[0], { targets: [impostor.id] });
  for (const guest of crowd.slice(1)) game.act('impostorVote', guest, { targets: [crowd[0].id] });
  game.until('reveal');
  assert.equal(score(game, impostor), 0, 'points wait for the result');
  game.tick(SECONDS.reveal);
  assert.equal(game.round().phase, 'result');
  assert.equal(score(game, impostor), 200);
  assert.equal(score(game, crowd[0]), 100);
});

test('nobody voted: no points, no last chance', t => {
  const game = setup(t, 4);
  toRound(game);
  game.toVote();
  game.until('reveal');
  game.tick(SECONDS.reveal);
  assert.equal(game.round().phase, 'result');
  assert.ok(game.round().result.points.every(({ points }) => points === 0));
});

test('an impostor without a single clue gets nothing and no chance', t => {
  for (const vote of [true, false]) {
    if (!vote) t.mock.timers.reset();
    const game = setup(t, 4);
    toRound(game);
    const { impostors: [impostor], crowd } = game.roles();
    for (const circle of [1, 2]) {
      game.until('clue', circle);
      for (const guest of crowd) game.write(guest);
    }
    game.until('vote');
    for (const guest of crowd) game.act('impostorVote', guest, { targets: [vote ? impostor.id : crowd.find(other => other !== guest).id] });
    game.until('reveal');
    assert.equal(game.round().impostors[0].silent, true);
    game.tick(SECONDS.reveal);
    assert.equal(game.round().phase, 'result');
    assert.equal(score(game, impostor), 0);
    assert.equal(score(game, crowd[0]), vote ? 100 : 0);
  }
});

test('an impostor who left is still named, the chance is skipped', t => {
  const game = setup(t, 5);
  toRound(game);
  const { impostors: [impostor], crowd } = game.roles();
  const { id, pid } = impostor;
  const name = game.round().people.find(person => person.id === id).name;
  game.toVote();
  const before = game.round();
  game.room.actions.leave({ pid });
  assert.deepEqual(Object.keys(game.round()), Object.keys(before));
  assert.equal(game.round().people.length, 5);
  for (const guest of crowd) game.act('impostorVote', guest, { targets: [id] });
  game.until('reveal');
  assert.equal(game.round().impostors[0].id, id);
  assert.equal(game.round().people.find(person => person.id === id).name, name);
  game.tick(SECONDS.reveal);
  assert.equal(game.round().phase, 'result');
  assert.equal(score(game, crowd[0]), 100);
});

test('an impostor who leaves during the chance ends it, one who lost the connection is waited for', t => {
  for (const leave of [true, false]) {
    if (!leave) t.mock.timers.reset();
    const game = setup(t, 5);
    toRound(game);
    const { impostors: [impostor], crowd } = game.roles();
    game.toVote();
    for (const guest of crowd) game.act('impostorVote', guest, { targets: [impostor.id] });
    if (!leave) impostor.close();
    game.until('chance');
    if (leave) game.room.actions.leave({ pid: impostor.pid });
    game.tick(2);
    assert.equal(game.round().phase, leave ? 'result' : 'chance');
  }
});

test('two caught impostors guess apart', t => {
  const game = setup(t, 9);
  toRound(game);
  const { impostors, crowd } = game.roles();
  assert.deepEqual(impostors[0].mine().topic, impostors[1].mine().topic);
  game.toVote();
  for (const guest of crowd) game.act('impostorVote', guest, { targets: impostors.map(({ id }) => id) });
  game.act('impostorVote', impostors[0], { targets: [impostors[1].id], done: true });
  game.until('chance');
  const right = impostors[0].mine().options.findIndex(({ ru }) => ru === crowd[0].mine().topic.ru);
  const wrong = impostors[1].mine().options.findIndex(({ ru }) => ru !== crowd[0].mine().topic.ru);
  assert.deepEqual(game.act('impostorGuess', impostors[0], { choice: right }), game.act('impostorGuess', impostors[1], { choice: wrong }));
  assert.equal(game.round().result, null);
  game.until('result');
  assert.deepEqual(impostors.map(guest => score(game, guest)), [100, 0]);
  assert.equal(score(game, crowd[0]), 200);
});

test('fewer than four: the start is closed, a round is finished, then twenty seconds to come back', t => {
  const few = setup(t, 3, false);
  assert.equal(few.start().reason, 'playersNeed');
  const fourth = few.join();
  assert.equal(few.start().ok, true);
  toRound(few);
  fourth.close();
  few.until('waiting');
  assert.equal(few.round().missing, 1);
  few.tick(5);
  few.join();
  few.tick(1.1);
  assert.equal(few.round().phase, 'theme');
  assert.equal(few.round().number, 2);
  few.guests.at(-1).close();
  few.until('waiting');
  few.tick(SECONDS.waiting);
  assert.equal(few.host.state().phase, 'final');
});

test('fourteen guests: watchers come in first, the most played step aside', t => {
  const game = setup(t, 14);
  toRound(game);
  const first = new Set(game.round().people.map(({ id }) => id));
  assert.equal(first.size, 12);
  const sat = game.round().watchers;
  assert.equal(sat.length, 2);
  game.until('theme', 1);
  while (game.round().number === 1) game.advance();
  const second = game.round();
  assert.ok(sat.every(id => second.people.some(person => person.id === id)));
  const out = second.watchers;
  while (game.round().number === 2) game.advance();
  assert.ok(out.every(id => game.round().people.some(person => person.id === id)));
  // те, кто уже уступал место, в третьем раунде играют
  assert.ok(game.round().watchers.every(id => !out.includes(id)));
});

test('a latecomer watches the round, plays the next one and has no zero in the final', t => {
  const game = setup(t, 4);
  toRound(game);
  const late = game.join();
  assert.deepEqual([late.mine().audience, late.mine().topic, late.mine().riddle.number], [true, null, 0]);
  game.until('clue', 1);
  assert.equal(game.write(late).code, 'watcher');
  while (game.round().number === 1) game.advance();
  assert.equal(late.mine().audience, false);
  while (game.round().number === 2) game.advance();
  const last = game.join();
  while (game.host.state().phase === 'impostor') game.advance();
  const ids = game.host.state().standings.map(({ id }) => id);
  assert.ok(ids.includes(late.id));
  assert.ok(!ids.includes(last.id));
});

test('pairs never repeat in a room, an empty deck warns and flips the old ones', t => {
  const game = setup(t, 4);
  toRound(game);
  const seen = new Map();
  const nameOf = topic => PAIRS.find(({ a, b }) => [a.ru, b.ru].includes(topic.ru)).id;
  for (let number = 0; number < 120; number++) {
    const common = game.roles().crowd[0].mine().topic;
    const id = nameOf(common);
    assert.equal(game.round().repeated, number >= 60);
    if (number < 60) assert.ok(!seen.has(id));
    else assert.notEqual(seen.get(id), common.ru);
    seen.set(id, common.ru);
    const { number: round } = game.round();
    while (game.host.state().phase === 'impostor' && game.round().number === round) game.advance();
    if (game.host.state().phase === 'final') {
      game.room.actions.lobby({});
      game.start();
    }
  }
  assert.equal(seen.size, 60);
});

test('riddles are new inside a round, same for everyone and keep other topics safe', t => {
  const game = setup(t, 4);
  toRound(game);
  const [one, two] = game.guests;
  const topics = new Set(PAIRS.flatMap(({ a, b }) => LOCALES.flatMap(locale => [a[locale], b[locale]])));
  const keys = new Set();
  for (let number = 0; number < 60; number++) {
    const riddle = number ? one.last : one.mine().riddle;
    assert.equal(riddle.number, number);
    for (const option of riddle.options) for (const locale of LOCALES) assert.ok(!topics.has(option[locale]));
    keys.add(riddle.options.map(({ ru }) => ru).sort().join());
    game.tick(.3);
    const before = one.snapshots.length;
    const answer = game.act('impostorRiddle', one, { number, choice: 0 });
    assert.ok(answer.answer >= 0 && answer.answer < 4);
    assert.equal(one.snapshots.length, before, 'a riddle stays private');
    one.last = answer.riddle;
  }
  assert.equal(keys.size, 60);
  assert.deepEqual(game.act('impostorRiddle', one, { number: 3, choice: 0 }), { ok: true, answer: null, riddle: one.last });
  assert.equal(two.mine().riddle.number, 0);
  assert.equal(RIDDLE_WORDS.length, 17);
  assert.ok(RIDDLE_WORDS.every(({ words }) => words.length > 2));
  assert.equal(makeRiddles().length, 60);
});

test('a thousand riddle answers in a row stay quick and bounded', t => {
  const game = setup(t, 4);
  toRound(game);
  const [one] = game.guests;
  const round = game.round().id;
  const ask = number => game.room.actions.impostorRiddle({ pid: one.pid, round, number, choice: 1 });
  const from = performance.now();
  for (let index = 0; index < 1000; index++) assert.equal(ask(index).ok, true);
  assert.equal(game.guests[0].mine().riddle.number, 0);
  let number = 1;
  const seen = new Set();
  for (let index = 0; index < 1000 && game.round().number === 1; index++) {
    t.mock.timers.setTime(Date.now() + 300);
    const answer = ask(number);
    assert.ok(Number.isInteger(answer.answer));
    seen.add(JSON.stringify(answer.riddle.options));
    number = answer.riddle.number;
    assert.deepEqual(ask(number), { ok: true, answer: null, riddle: answer.riddle });
  }
  assert.ok(seen.size > 60 - 1 && seen.size <= 60);
  for (const wrong of ['1', 1.5, -1, null, 1e9, undefined]) assert.equal(ask(wrong).answer, null);
  assert.ok(performance.now() - from < 2000);
  while (game.host.state().phase === 'impostor') game.advance();
  assert.equal(ask(0).code, 'late');
  assert.equal(one.mine().riddle, null);
});

test('riddles never use the false topics of their round', () => {
  for (const { decoys } of PAIRS) {
    const riddles = makeRiddles(decoys);
    assert.ok(riddles.length === 60);
    for (const { options } of riddles) for (const { ru } of options) assert.ok(!decoys.some(word => word.ru === ru), ru);
  }
});

test('suspicion marks only shown clues of others', t => {
  const game = setup(t, 4);
  toRound(game);
  game.until('clue', 1);
  game.writeAll();
  game.until('show');
  const { id, author } = game.round().card;
  const other = game.playing().find(guest => guest.id !== author);
  assert.equal(game.act('impostorMark', game.guest(author), { clue: id, on: true }).code, 'bad');
  assert.equal(game.act('impostorMark', other, { clue: id, on: true, v: 1 }).ok, true);
  assert.deepEqual(other.mine().marks, [{ clue: id, author }]);
  game.act('impostorMark', other, { clue: id, on: false });
  assert.deepEqual(other.mine().marks, []);
});

test('the reaction to the reveal counts once per person and gives no points', t => {
  const game = setup(t, 4);
  toRound(game);
  game.toVote();
  const [one, two] = game.guests;
  assert.equal(game.act('impostorReact', one, { obvious: true }).code, 'late');
  assert.equal(game.round().reacts, null);
  game.until('reveal');
  for (const obvious of [true, false, true]) assert.equal(game.act('impostorReact', one, { obvious }).ok, true);
  assert.equal(game.act('impostorReact', two, { obvious: 'yes' }).code, 'bad');
  game.until('result');
  assert.equal(game.act('impostorReact', two, { obvious: false }).ok, true);
  assert.deepEqual(game.round().reacts, { obvious: 1, twist: 1 });
  assert.equal(one.mine().react, true);
  assert.ok(game.guests.every(guest => guest.mine().points === 0));
});

test('stop clears every timer, short ones too', t => {
  const active = new Set();
  const { setTimeout: realSet, clearTimeout: realClear } = globalThis;
  const game = setup(t, 4);
  const { setTimeout: mockSet, clearTimeout: mockClear } = globalThis;
  globalThis.setTimeout = (run, delay) => {
    const timer = mockSet(() => { active.delete(timer); run(); }, delay);
    active.add(timer);
    return timer;
  };
  globalThis.clearTimeout = timer => { active.delete(timer); mockClear(timer); };
  t.after(() => Object.assign(globalThis, { setTimeout: realSet, clearTimeout: realClear }));
  toRound(game);
  game.guests[0].close();
  game.until('waiting');
  assert.equal(active.size, 2);
  game.room.actions.lobby({});
  assert.equal(active.size, 0);
  assert.equal(game.round(), null);
});

test('a player can lose the connection in any phase and the party still ends', t => {
  const game = setup(t, 4);
  for (const guest of game.guests) guest.close();
  for (let second = 0; second < 900 && game.host.state().phase === 'impostor'; second++) game.tick(1);
  assert.equal(game.host.state().phase, 'final');
});

test('own topic is caught in any form, ordinary words are spared', () => {
  const topic = name => PAIRS.flatMap(({ a, b }) => [a, b]).find(({ ru }) => ru === name) ?? (name === 'компот' ? TRIAL.topic : assert.fail(name));
  for (const [name, text] of [['компот', 'компота'], ['компот', 'Компотный!'], ['компот', 'ком-пот'], ['компот', 'кoмпoт'], ['компот', 'fruit'], ['кошка', 'две кошки'], ['кошка', 'кошек'],
    ['кошка', 'мысығы'], ['кошка', 'cats'], ['гора', 'горный'], ['река', 'рекой'], ['чай', 'чая'], ['подарок', 'подарки'], ['ёж', 'ежик'], ['носки', 'носок'], ['мёд', 'медовый'], ['мёд', 'мёда'], ['лес', 'лесной'], ['лес', 'лесок'], ['река', 'речка'], ['птица', 'птичка'], ['птица', 'птиц'], ['снег', 'снежок'], ['снег', 'снежный'], ['чай', 'чаёк'], ['чай', 'чайник'],
    ['лук', 'лучок'], ['лук', 'луком'], ['зонт', 'з о н т'], ['зонт', 'это з-о-н-т'], ['зонт', 'зонтик'], ['мёд', 'балды']]) {
    assert.equal(namesTopic(text, topic(name)), true, `${name}: ${text}`);
  }
  for (const [name, text] of [['компот', 'компас'], ['кошка', 'мышка'], ['гора', 'город'], ['река', 'рекорд'], ['чай', 'случай'], ['чай', 'team'], ['мёд', 'балкон'], ['мёд', 'медведь'], ['мёд', 'медленно'], ['мёд', 'медицина'], ['лес', 'лестница'], ['лес', 'лесть'], ['фен', 'феникс'], ['тень', 'теннис'], ['лук', 'лучше'], ['лук', 'случай'], ['река', 'речь'], ['река', 'реклама'], ['зонт', 'зона'],
    ['чай', 'чайка'], ['ёж', 'ежедневно'], ['луна', 'айва'], ['кошка', 'catch']]) {
    assert.equal(namesTopic(text, topic(name)), false, `${name}: ${text}`);
  }
  for (const { a, b } of PAIRS) for (const item of [a, b]) for (const locale of LOCALES) assert.equal(namesTopic(item[locale], item), true);
});

test('bad texts are refused', () => {
  assert.equal(clean('  где \n\u0000 тепло '), 'где тепло');
  for (const text of ['...', '', null, 5, 'х'.repeat(41)]) assert.equal(clean(text), null);
});

test('the stop list catches swearing and spares ordinary words', () => {
  for (const word of ['хлебать', 'оскорблять', 'барсук', 'сук дерева', 'рубля', 'корабля', 'употреблять', 'учёба', 'хлеб', 'небо', 'погреб', 'требовать', 'застрахуй', 'психует', 'бляха', 'мудрец',
    'похудеть', 'духи', 'хуже', 'жидкий', 'хачапури', 'Нигерия', 'бляшка', 'себе', 'тебя', 'дрожь', 'порнуть', 'команда', 'мандарин', 'сделать ребёнка счастливым', 'съел', 'гребец',
    'Scunthorpe', 'shiitake', 'cocktail', 'grass', 'classic', 'assassin', 'Moby Dick', 'peacock', 'badger', 'therapist', 'button', 'title', 'analysis',
    'көтеру', 'көтерді', 'борсық', 'себебі', 'еңбек', 'ебедейсіз', 'сөгу', 'ұрттау', 'қорлау', 'котёнок', 'сығу', 'сиыр', 'амбар', 'сіңлі', 'қотыр']) {
    assert.equal(isRude(word), false, word);
  }
  for (const word of ['Хуйня какая-то', 'ОХУЕТЬ', 'ёбаный кот', 'заебал', 'съебал', 'блять', 'распиздяй', 'мудак', 'fucking cat', 'Bullshit!', 'қотақ', 'сігейін',
    'хер', 'Сука!', 'говно', 'dick', 'cock', 'х у й', 'это х у й', 'я х.у.й', 'б-л-я', 'f u c k', 'F.U.C.K', 'xуй', 'xyй', 'x у й', 'fuсk', 'cукa',
    'суку', 'сучка', 'говнюк', 'говнюки', 'жопа', 'в жопу', 'жопе', 'жопой', 'сиктир', 'хууй', 'хуууууй', 'fuuuck', 'ху й', 'х уй', 'fuc k', 'пи3да', '3аебал', 'sh1t', 'd1ck', 'бляdь', 'сука х',
    'гондон', 'уёбок', 'выебон', 'мудозвон', 'манда', 'сучара', 'сукин сын', 'трахать', 'дерьмо', 'боқ', 'сік', 'амың', 'көтіңді', 'шешеңді', 'говняный',
    'долбоёб', 'долбоёбы', 'ёб', 'ебёт', 'доёб', 'въебал', 'подъеб', 'подъебал', 'ass', 'х*й', 'бл*ть', 'f*ck', 'сцука', 'suka', 'blyat', 'pizda']) assert.equal(isRude(word), true, word);
});

test('the stop list spares every deck of the game and a hundred look-alikes', () => {
  const decks = ['crowd-questions', 'draw-words', 'dub-scenes', 'impostor-pairs', 'questions', 'quiz-questions', 'show-words', 'vote-questions', 'telephone-prompts'];
  const rude = [];
  let total = 0;
  const walk = value => {
    if (typeof value === 'string') {
      total += 1;
      if (isRude(value)) rude.push(value);
    } else if (value && typeof value === 'object') Object.values(value).forEach(walk);
  };
  for (const deck of decks) walk(require(`../${deck}.js`));
  assert.ok(total > 5000);
  const lookalikes = `
    себет себетте себеттен себетке себеті себу себеді себіл себеп себебі Себастьян Себастьяна Себастопол ебелек еңбек көбелек себя себестоимость
    хлеб хлебу хлебать небу небеса учеба учебник ребенок ребус требует потребует гребет погреб погребу жеребец стебель стебли мебель колебание
    лебедь лебеди волшебник служебный целебный враждебный судебный зебу зебра щебет щебень дебаты дебют серебро теребить усугубить плебей хребет
    худой худеть похудел художник хутор хурма хулиган хула худи духи духовка ухо уху уха воздухе кухня сухие сухой мухи муха петухи пастухи старухи
    слухи чихуахуа страхуй застрахую психует кухарка шкатулка Хуан ухудшить похуже нахулиганить захудалый
    рубля корабля употребля дубляж бляшка бляха бляшки ансамбля грабля сабля вопля оскорбляет вдохновляет республика публика
    көтер көтеру көтеріп көтерме көтерілді көтерем көтен қотан қотару қотарып қотыр қотырлау қотарыс котлета котенок котята котик
    мандат мандала трахея страх страхи бокал бок боком шешең амыр
    ебонит класс ас масса bass pass assign asset насос вьюга подъезд разъезд въезд доед заезд
    херес жопар сучок сучки сучке сучковатая сучья херсон херувим хересом шиллер сук сучок сукно суккулент сукно барсук рисунок мандарин команда скипидар
    cocktail cockpit cockatoo peacock shuttlecock dickens dictionary scunthorpe shiitake therapist cookie
  `.trim().split(/\s+/);
  assert.ok(lookalikes.length > 100);
  for (const word of [...lookalikes, 'а и б сидели на трубе', 'я и ты и он', 'у а о', 'План А и Б и В', 'vitamin A B C', 'T-shirt и кот', 'кота к врачу', 'Dick Tracy', 'pussy willow', 'Let’s hit the road', 'it\'s hit', 'сук и ветка', 'сук а на нём кот', '3 кота', '6 лет', '4 сыра', 'в 3D', 'MP3', 'R2D2', 'А4', 'план Б', 'группа Х']) if (isRude(word)) rude.push(word);
  assert.deepEqual(rude, []);
});

test('the screens speak all three languages without long dashes or empty lines', () => {
  const source = require('node:fs').readFileSync(require.resolve('../public/impostor-ui.js'), 'utf8');
  const { impostor } = new Function(`const GameModes = {};\n${source}\nreturn GameModes;`)();
  const marks = text => [...text.matchAll(/\{(\w+)\}/g)].map(([, name]) => name).sort();
  for (const locale of ['en', 'kk']) {
    assert.deepEqual(Object.keys(impostor.copy[locale]).sort(), Object.keys(impostor.copy.ru).sort());
    for (const [key, text] of Object.entries(impostor.copy[locale])) assert.deepEqual(marks(text), marks(impostor.copy.ru[key]), `${locale} ${key}`);
  }
  for (const [locale, lines] of Object.entries(impostor.copy)) {
    assert.ok(lines.game, 'the shared header shows the game name');
    for (const [key, text] of Object.entries(lines)) {
      assert.ok(text.trim(), `${locale} ${key}`);
      assert.doesNotMatch(text, /[—\p{Extended_Pictographic}]/u, `${locale} ${key}`);
    }
  }
});
