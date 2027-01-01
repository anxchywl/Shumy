const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { EventEmitter } = require('node:events');
const { test } = require('node:test');
const { createDub, loadGaps, isRude, SCENES, SECONDS } = require('../dub.js');
const { GAPS } = require('../dub-scenes.js');

const LANGS = ['ru', 'en', 'kk'];
const all = text => Object.fromEntries(LANGS.map(lang => [lang, `${text} ${lang}`]));
// заглушки только для тестов: настоящие сцены пишутся отдельно и проверяются ниже
const stub = (id, clip, startMs, gapMs) => ({
  id, clip, excerpt: { startMs, gapMs, endMs: gapMs + 3000 },
  line: { role: all('Тот'), text: all(`Вопрос ${id}`), alt: all('кадр') },
  gap: { role: all('Этот'), task: all('Ответь'), alt: all('кадр') },
  hints: [all('Начало раз'), all('Начало два'), all('Начало три')],
  spares: [all(`запас1 ${id}`), all(`запас2 ${id}`)],
});
const STUBS = loadGaps([
  stub('one', 'toaster', 1500, 5300), stub('two', 'cookie', 1200, 4800), stub('three', 'party', 6400, 10400), stub('four', 'delivery', 8400, 12000),
], SCENES);

function setup(t, size, { gaps = STUBS, lang = 'ru' } = {}) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const players = new Map();
  const log = [];
  let dub;
  const observe = () => {
    const state = dub.publicState();
    log.push({ state, text: JSON.stringify(state), mine: new Map([...players.keys()].map(id => [id, JSON.stringify(dub.privateState(id))])) });
  };
  dub = createDub({ players, changed: observe, toLobby: () => dub.stop(), gaps });
  const join = name => {
    const player = { id: randomUUID(), name, avatar: { seed: name }, online: true };
    players.set(player.id, player);
    if (dub.active()) observe();
    return player.id;
  };
  const ids = Array.from({ length: size }, (_, index) => join(`Гость${String(index).padStart(2, '0')}`));
  assert.equal(dub.hostActions.dubScreen({ lang }).ok, true);
  const state = () => dub.publicState();
  const act = (id, name, body) => dub.playerActions[name](id, { round: state()?.id, v: state()?.version, ...body });
  const host = (name, body) => dub.hostActions[name]({ round: state()?.id, v: state()?.version, ...body });
  const write = (id, text, ready = true) => act(id, 'dubWrite', { text, ready });
  const tick = seconds => t.mock.timers.tick(Math.round(seconds * 1000));
  const until = (phase, limit = 200) => {
    for (let step = 0; step < limit * 4 && state()?.phase !== phase; step++) tick(0.25);
    assert.equal(state()?.phase, phase);
  };
  const leave = id => { players.delete(id); dub.presenceChanged(id); observe(); };
  t.after(() => dub.stop());
  return { dub, players, ids, log, join, state, mine: id => dub.privateState(id), act, host, write, tick, until, leave };
}

const vote = (game, id, text) => game.act(id, 'dubChoose', { version: game.state().versions.find(version => version.text === text).id });

for (const size of [2, 5, 12, 50]) for (const lang of LANGS) {
  test(`a party of ${size} reaches the final in ${lang} without naming an author early`, t => {
    const game = setup(t, size, { lang });
    assert.equal(game.dub.start().ok, true);
    const teams = size > 8;
    const expected = { 2: 3, 5: 5, 12: 4, 50: 6 }[size];
    const clips = new Set();
    for (let scene = 1; scene <= 3; scene++) {
      game.until('scene');
      assert.equal(game.state().number, scene);
      clips.add(game.state().scene.asset);
      const from = game.log.length;
      game.ids.forEach((id, index) => assert.deepEqual(game.write(id, `Ответ ${scene} номер ${index}`), { ok: true }));
      game.tick(SECONDS.clip + 0.1);
      if (teams) {
        assert.equal(game.state().phase, 'pick');
        for (const id of game.ids) {
          const { options } = game.mine(id);
          assert.ok(options.length >= 2 && options.length <= 4);
          assert.ok(options.every(({ text }) => text !== `Ответ ${scene} номер ${game.ids.indexOf(id)}`));
          assert.equal(game.act(id, 'dubPick', { line: options[0].id }).ok, true);
          assert.equal(game.act(id, 'dubPick', { tone: 'sleepy' }).ok, true);
        }
        game.tick(1.1);
      }
      assert.equal(game.state().phase, 'premiere');
      assert.equal(game.state().show.total, expected);
      assert.equal(game.state().show.tone, game.state().show.text.startsWith('Ответ') && teams ? 'sleepy' : 'important');
      game.until('vote');
      assert.equal(game.state().versions.length, expected);
      for (const id of game.ids) {
        const { closed } = game.mine(id);
        assert.equal(closed.length, 1);
        assert.equal(game.act(id, 'dubChoose', { version: closed[0] }).code, 'own');
        const target = game.state().versions.find(version => version.id !== closed[0] && version.text.startsWith('Ответ'));
        assert.equal(game.act(id, 'dubChoose', { version: target.id }).ok, true);
      }
      game.tick(1.1);
      assert.equal(game.state().phase, 'replay');
      for (const { text, mine, state } of game.log.slice(from)) {
        if (state.phase === 'author') break;
        assert.ok(!/Гость|"avatar"|"people"|"spare|"units|"seed/.test(text), text);
        for (const id of game.ids) assert.ok(!text.includes(id));
        for (const own of mine.values()) assert.ok(!/Гость|"avatar"|"people"|"spare/.test(own), own);
      }
      game.tick(SECONDS.replay);
      assert.equal(game.state().phase, 'author');
      assert.match(game.state().result.winners[0].by[0].people[0].name, /^Гость/);
      game.tick(game.state().deadlineInMs / 1000);
    }
    assert.equal(clips.size, 3);
    assert.equal(game.state().phase, 'podium');
    assert.equal(game.state().final.places.length, teams ? expected : size);
    assert.equal(game.state().final.places[0].place, 1);
    assert.equal(game.state().final.places.reduce((sum, { points }) => sum + points, 0), size * 3);
    game.tick(SECONDS.podium);
    assert.equal(game.state().phase, 'chorus');
    assert.match(game.state().final.best.text, /^Ответ/);
    game.tick(SECONDS.chorus);
    assert.equal(game.state().phase, 'end');
    assert.equal(game.state().deadlineInMs, 0);
  });
}

test('teams follow the table of the research', t => {
  for (const [size, teams] of [[9, 3], [11, 3], [12, 4], [15, 5], [17, 5], [18, 6], [49, 6]]) {
    const game = setup(t, size);
    game.dub.start();
    assert.equal(game.state().teams, true);
    const sizes = new Map(game.ids.map(id => [game.mine(id).team.number, game.mine(id).team.size]));
    assert.equal(sizes.size, teams);
    assert.ok(Math.max(...sizes.values()) - Math.min(...sizes.values()) <= 1);
    assert.ok(Math.min(...sizes.values()) >= 3);
    game.dub.stop();
    t.mock.timers.reset();
  }
});

test('an untouched party runs on its own timers and plays one spare line without a vote', t => {
  const game = setup(t, 5);
  game.dub.start();
  const seen = [];
  for (let second = 0; second < 400 && game.state().phase !== 'end'; second++) {
    const key = `${game.state().number}:${game.state().phase}`;
    if (seen.at(-1) !== key) seen.push(key);
    game.tick(1);
  }
  const scene = number => ['scene', 'write', 'premiere', 'author'].map(phase => `${number}:${phase}`);
  assert.deepEqual(seen, [...scene(1), ...scene(2), ...scene(3), '3:podium', '3:chorus']);
  const author = game.log.find(({ state }) => state.phase === 'author').state;
  assert.equal(author.result.reason, 'noLines');
  assert.deepEqual(author.result.winners, []);
  assert.equal(game.log.filter(({ state }) => state.phase === 'premiere')[0].state.show.total, 1);
  assert.ok(game.state().final.places.every(({ place }) => place === null));
  assert.equal(game.state().final.best.spare, true);
});

test('a typed draft leaves by itself, a hint alone and a rude draft do not', t => {
  const game = setup(t, 5);
  game.dub.start();
  const [a, b, c, d, e] = game.ids;
  const before = game.log.length;
  game.write(a, 'Недописанная фра', false);
  game.write(b, 'Начало раз ru', false);
  game.write(c, 'ну ты и мудак', false);
  game.write(d, '?!', false);
  assert.equal(game.log.length, before, 'a draft is not sent to the room');
  assert.equal(game.write(b, 'Начало раз ru').code, 'empty');
  assert.equal(game.write(c, 'ну ты и мудак').code, 'rude');
  assert.equal(game.write(e, '   ').code, 'empty');
  game.until('write');
  // черновик, отправленный ещё из сцены, не опоздал
  assert.equal(game.act(a, 'dubWrite', { v: game.state().version - 1, text: 'Недописанная фраза', ready: false }).ok, true);
  game.tick(SECONDS.write + 0.5);
  assert.equal(game.state().phase, 'write');
  assert.equal(game.write(a, 'Недописанная фраза кота', false).ok, true);
  game.until('vote');
  const texts = game.state().versions.map(({ text }) => text);
  assert.equal(texts.length, 3);
  assert.ok(texts.includes('Недописанная фраза кота'));
  assert.equal(texts.filter(text => text.startsWith('запас')).length, 2);
});

test('everyone ready ends the writing early and a correction keeps it open', t => {
  const game = setup(t, 2);
  game.dub.start();
  game.until('write');
  const [a, b] = game.ids;
  game.write(a, 'раз');
  game.write(a, 'раз');
  assert.deepEqual(game.state().ready, { count: 1, total: 2 });
  game.write(b, 'два');
  game.tick(0.5);
  game.write(b, 'два с половиной', false);
  game.tick(2);
  assert.equal(game.state().phase, 'write');
  game.write(b, 'два с половиной');
  game.tick(1.1);
  assert.equal(game.state().phase, 'premiere');
  assert.equal(game.write(b, 'поздно').stale, true);
});

test('equal answers become one version, both are closed, both score, nobody learns the pair early', t => {
  const game = setup(t, 4);
  game.dub.start();
  const [a, b, c, d] = game.ids;
  game.write(a, 'Я просто чайник!');
  game.write(b, 'я просто  ЧАЙНИК');
  game.write(c, 'Я суп');
  game.write(d, 'Я лифт');
  const from = game.log.length;
  game.until('vote');
  assert.equal(game.state().versions.length, 3);
  const merged = game.state().versions.find(({ text }) => /чайник/i.test(text));
  assert.deepEqual(game.mine(a).closed, [merged.id]);
  assert.deepEqual(game.mine(b).closed, [merged.id]);
  for (const id of [a, b]) vote(game, id, 'Я суп');
  for (const id of [c, d]) vote(game, id, merged.text);
  game.until('author');
  for (const { text, state } of game.log.slice(from)) if (state.phase !== 'author') assert.ok(!/Гость/.test(text));
  const { winners } = game.state().result;
  assert.equal(winners.length, 2);
  assert.deepEqual(winners.find(({ id }) => id === merged.id).by.map(({ people }) => people[0].name).sort(), ['Гость00', 'Гость01']);
  assert.deepEqual([a, b, c, d].map(id => game.mine(id).points), [2, 2, 2, 0]);
});

test('a tie replays the earlier version and a winning spare scores nothing', t => {
  const game = setup(t, 2);
  game.dub.start();
  const [a, b] = game.ids;
  game.write(a, 'первый');
  game.write(b, 'второй');
  game.until('vote');
  const spare = game.state().versions.find(({ text }) => text.startsWith('запас'));
  game.act(a, 'dubChoose', { version: spare.id });
  game.act(a, 'dubChoose', { version: spare.id });
  game.act(b, 'dubChoose', { version: spare.id });
  assert.deepEqual(game.state().voted, { count: 2, total: 2 });
  game.until('author');
  assert.equal(game.state().result.winners[0].spare, true);
  assert.equal(game.state().result.votes, 2);
  assert.deepEqual([a, b].map(id => game.mine(id).points), [0, 0]);
  game.until('scene');
  game.write(a, 'первый');
  game.write(b, 'второй');
  game.until('vote');
  const order = game.state().versions.filter(({ text }) => !text.startsWith('запас'));
  vote(game, a, 'второй');
  vote(game, b, 'первый');
  game.until('replay');
  assert.equal(game.state().show.id, order[0].id);
  game.until('author');
  assert.equal(game.state().result.winners.length, 2);
});

test('nobody voting gives no points and no replay', t => {
  const game = setup(t, 3);
  game.dub.start();
  game.ids.forEach((id, index) => game.write(id, `строка ${index}`));
  game.until('vote');
  game.tick(SECONDS.vote);
  assert.equal(game.state().phase, 'author');
  assert.equal(game.state().result.reason, 'noVotes');
});

test('the host drops a line in the premiere, in the vote and in the replay', t => {
  const game = setup(t, 3);
  game.dub.start();
  game.ids.forEach((id, index) => game.write(id, `строка ${index}`));
  game.until('premiere');
  const first = game.state().show;
  assert.deepEqual(game.host('dubDrop', { version: 'nope' }), { ok: true, late: true });
  game.host('dubDrop', { version: first.id });
  assert.equal(game.state().show.number, 2);
  assert.equal(game.host('dubDrop', { version: first.id }).late, true);
  game.until('vote');
  assert.equal(game.state().versions.length, 2);
  const [kept, gone] = game.state().versions;
  const voter = game.ids.find(id => !game.mine(id).closed.includes(gone.id));
  game.act(voter, 'dubChoose', { version: gone.id });
  game.host('dubDrop', { version: gone.id });
  assert.equal(game.state().phase, 'author');
  assert.equal(game.state().result.reason, 'noChoice');
  assert.ok(game.ids.every(id => game.mine(id).points === 0));
  assert.ok(kept);
  game.until('scene');
  game.ids.forEach((id, index) => game.write(id, `фраза ${index}`));
  game.until('vote');
  vote(game, game.ids[0], 'фраза 1');
  game.until('replay');
  game.host('dubDrop', { version: game.state().show.id });
  assert.equal(game.state().phase, 'author');
  assert.equal(game.state().result.winners[0].text, null);
  game.until('chorus', 300);
  assert.notEqual(game.state().final.best.text, 'фраза 1');
});

test('a team can block every line, then it only votes', t => {
  const game = setup(t, 9);
  game.dub.start();
  game.ids.forEach((id, index) => game.write(id, `строка ${index}`));
  game.until('pick');
  const team = game.ids.filter(id => game.mine(id).team.number === 1);
  for (const id of team) for (const { id: line } of game.mine(id).options) assert.equal(game.act(id, 'dubPick', { block: line }).ok, true);
  assert.ok(team.every(id => game.mine(id).options.length === 0));
  game.until('vote');
  assert.equal(game.state().versions.length, 3);
  assert.equal(game.state().versions.filter(({ text }) => text.startsWith('строка')).length, 2);
  assert.ok(team.every(id => game.mine(id).closed.length === 0));
  assert.equal(game.act(team[0], 'dubChoose', { version: game.state().versions[0].id }).ok, true);
});

test('the choice of a team can change and an unpicked team sends a random line', t => {
  const game = setup(t, 9);
  game.dub.start();
  game.ids.forEach((id, index) => game.write(id, `строка ${index}`));
  game.until('pick');
  const team = game.ids.filter(id => game.mine(id).team.number === 1);
  const target = game.mine(team[0]).options[0].text;
  for (const id of team) {
    const { options } = game.mine(id);
    for (const option of [...options.filter(({ text }) => text !== target), ...options.filter(({ text }) => text === target)]) game.act(id, 'dubPick', { line: option.id });
  }
  game.until('vote');
  assert.ok(game.state().versions.some(({ text }) => text === target));
  assert.equal(game.state().versions.length, 3);
});

test('a late guest writes until the writing ends, takes a free seat or the smallest team', t => {
  const game = setup(t, 7);
  game.dub.start();
  game.until('write');
  const eighth = game.join('Опоздал');
  assert.equal(game.write(eighth, 'я успел').ok, true);
  const ninth = game.join('Девятый');
  assert.equal(game.mine(ninth).seated, false);
  assert.equal(game.write(ninth, 'а я нет').code, 'seat');
  game.until('vote');
  assert.ok(game.state().versions.some(({ text }) => text === 'я успел'));
  assert.equal(vote(game, ninth, 'я успел').ok, true);
  game.dub.stop();
  t.mock.timers.reset();

  const big = setup(t, 10);
  big.dub.start();
  const guest = big.join('Опоздал');
  assert.equal(big.mine(guest).team.size, 4);
});

test('the line of a guest who left still plays, one seat left means the final', t => {
  const game = setup(t, 3);
  game.dub.start();
  game.ids.forEach((id, index) => game.write(id, `строка ${index}`));
  game.leave(game.ids[0]);
  game.until('vote');
  assert.ok(game.state().versions.some(({ text }) => text === 'строка 0'));
  game.leave(game.ids[1]);
  game.until('author');
  game.tick(SECONDS.author);
  assert.equal(game.state().phase, 'podium');
  game.dub.stop();
  t.mock.timers.reset();

  const pair = setup(t, 2);
  pair.dub.start();
  pair.leave(pair.ids[0]);
  assert.equal(pair.state().phase, 'podium');
  pair.until('end');
});

test('a refreshed page gets its draft, its vote and its mark back', t => {
  const game = setup(t, 3);
  game.dub.start();
  const [a] = game.ids;
  game.write(a, 'мой черновик', false);
  assert.equal(game.mine(a).text, 'мой черновик');
  game.ids.forEach((id, index) => game.write(id, `строка ${index}`));
  game.until('premiere');
  const before = game.log.length;
  const { id: version } = game.state().show;
  assert.equal(game.act(a, 'dubRemember', { version, on: true }).ok, true);
  assert.equal(game.act(a, 'dubRemember', { version, on: true }).ok, true);
  assert.equal(game.log.length, before, 'the mark is not sent to anyone');
  assert.equal(game.mine(a).remembered, true);
  game.until('vote');
  assert.deepEqual(game.mine(a).marks, [version]);
  for (const id of game.ids.slice(1)) assert.deepEqual(game.mine(id).marks, []);
  assert.ok(!JSON.stringify(game.state()).includes('mark'));
  const target = game.state().versions.find(({ id }) => !game.mine(a).closed.includes(id));
  game.act(a, 'dubChoose', { version: target.id });
  assert.equal(game.mine(a).vote, target.id);
});

test('the tv can hold a slow voice once and for three seconds at most', t => {
  const game = setup(t, 3);
  game.dub.start();
  game.ids.forEach((id, index) => game.write(id, `строка ${index}`));
  game.until('premiere');
  const { version } = game.state();
  game.tick(8);
  const left = game.state().deadlineInMs;
  assert.equal(game.host('dubHold', {}).ok, true);
  assert.equal(game.host('dubHold', {}).late, true);
  assert.equal(game.state().deadlineInMs, left + 3000);
  game.tick(1);
  game.host('dubHold', { done: true });
  game.host('dubHold', { done: true });
  assert.equal(game.state().deadlineInMs, SECONDS.laugh * 1000);
  assert.equal(game.state().version, version);
  game.tick(2);
  assert.equal(game.state().show.number, 2);
  assert.equal(game.host('dubHold', { v: version }).late, true);
  game.host('dubHold', {});
  game.tick(SECONDS.next + SECONDS.hold);
  assert.equal(game.state().show.number, 3);
});

test('a lost tv pauses the step, a quick refresh does not, texts and votes stay', t => {
  const game = setup(t, 3);
  const screen = () => {
    const res = new EventEmitter();
    game.dub.hostState({ res });
    return res;
  };
  let res = screen();
  game.dub.start();
  game.ids.forEach((id, index) => index && game.write(id, `строка ${index}`));
  game.until('write');
  game.tick(10);
  res.emit('close');
  game.tick(2);
  res = screen();
  game.tick(5);
  assert.equal(game.state().paused, false);
  res.emit('close');
  game.tick(3);
  assert.equal(game.state().paused, true);
  const { version } = game.state();
  game.write(game.ids[0], 'написал в паузе');
  game.tick(500);
  assert.equal(game.state().phase, 'write');
  res = screen();
  game.tick(0);
  assert.equal(game.state().paused, false);
  assert.equal(game.state().version, version + 1);
  assert.equal(game.state().deadlineInMs, SECONDS.write * 1000);
  game.tick(1.1);
  assert.equal(game.state().phase, 'premiere');
  game.until('vote');
  const target = game.state().versions.find(({ id }) => !game.mine(game.ids[0]).closed.includes(id)).id;
  game.act(game.ids[0], 'dubChoose', { version: target });
  res.emit('close');
  game.tick(3);
  screen();
  game.tick(0);
  assert.equal(game.mine(game.ids[0]).vote, target);
  assert.equal(game.state().deadlineInMs, SECONDS.vote * 1000);
});

test('scenes repeat only after the whole deck, the oldest first, also in the next party', t => {
  const game = setup(t, 2);
  game.dub.start();
  const order = [];
  const first = game.state().id;
  for (let scene = 0; scene < 6; scene++) {
    if (scene === 3) {
      game.until('podium', 400);
      assert.equal(game.host('dubAgain', {}).ok, true);
      assert.equal(game.host('dubAgain', { round: first }).late, true);
    }
    game.until('scene', 400);
    order.push([game.state().scene.id, game.state().repeated]);
    game.until('write');
  }
  assert.equal(new Set(order.slice(0, 4).map(([id]) => id)).size, 4);
  assert.deepEqual(order.map(([, repeated]) => repeated), [false, false, false, false, true, true]);
  assert.deepEqual(order.slice(4).map(([id]) => id), order.slice(0, 2).map(([id]) => id));
});

test('a party works with a single scene in the deck', t => {
  const game = setup(t, 2, { gaps: STUBS.slice(0, 1) });
  game.dub.start();
  game.until('end', 400);
  assert.equal(game.log.filter(({ state }) => state.repeated && state.phase === 'scene').length, 2);
});

test('any json in any field is refused without an exception', t => {
  const game = setup(t, 9);
  const nasty = [undefined, null, 0, -1, 1e999, NaN, true, '', 'x'.repeat(9000), '__proto__', 'constructor', [], [[]], {}, { toString: 1 }, { toString: null, valueOf: null },
    JSON.parse('{"__proto__":{"a":1}}'), [null], '\u0000', '\ud800'];
  const fields = ['round', 'v', 'text', 'ready', 'line', 'tone', 'block', 'version', 'on', 'lang', 'silent', 'done', 'actionId', 'slot', 'target', 'count', 'hidden'];
  const attack = () => {
    for (const [name, action] of [...Object.entries(game.dub.playerActions), ...Object.entries(game.dub.hostActions).filter(([key]) => key !== 'dubAgain').map(([key, run]) => [key, (_, body) => run(body)])]) {
      for (const field of fields) for (const value of nasty) {
        const good = { round: game.state()?.id, v: game.state()?.version };
        const result = action(game.ids[0], { ...good, [field]: value });
        assert.equal(typeof result, 'object', `${name} ${field}`);
        assert.ok(result.ok === true || typeof result.error === 'string', `${name} ${field}`);
      }
      for (const id of [undefined, null, {}, 'нет']) assert.equal(typeof action(id, {}), 'object');
    }
    assert.ok(JSON.stringify(game.state() ?? null).length < 20000);
  };
  attack();
  game.dub.start();
  attack();
  game.tick(6);
  game.ids.forEach((id, index) => game.write(id, `строка ${index}`));
  game.until('pick');
  attack();
  game.until('premiere');
  attack();
  game.until('vote');
  attack();
  game.until('end', 600);
  attack();
  for (const value of nasty) if (value !== undefined && typeof value !== 'boolean') assert.ok(game.dub.configure({ dubMic: value }).error);
  assert.equal(game.dub.configure({}), null);
});

test('a flood of requests is stopped and then forgiven', t => {
  const game = setup(t, 2);
  game.dub.start();
  const results = Array.from({ length: 60 }, (_, index) => game.write(game.ids[0], `т${index}`, false));
  assert.ok(results.some(({ code }) => code === 'fast'));
  assert.equal(game.write(game.ids[1], 'сосед пишет').ok, true);
  game.tick(1);
  assert.equal(game.write(game.ids[0], 'снова можно').ok, true);
});

test('stop clears every timer in every phase', t => {
  const active = new Set();
  const { setTimeout: realSet, clearTimeout: realClear } = globalThis;
  globalThis.setTimeout = (run, delay) => {
    const timer = realSet(() => { active.delete(timer); run(); }, delay);
    active.add(timer);
    return timer;
  };
  globalThis.clearTimeout = timer => { active.delete(timer); realClear(timer); };
  t.after(() => Object.assign(globalThis, { setTimeout: realSet, clearTimeout: realClear }));
  const players = new Map(['a', 'b'].map(id => [id, { id, name: id, online: true }]));
  const dub = createDub({ players, changed() {}, toLobby() {}, gaps: STUBS });
  const res = new EventEmitter();
  dub.hostState({ res });
  dub.start();
  const { id: round, version: v } = dub.publicState();
  for (const id of players.keys()) dub.playerActions.dubWrite(id, { round, v, text: `я ${id}`, ready: true });
  res.emit('close');
  assert.ok(active.size >= 3);
  dub.stop();
  assert.equal(active.size, 0);
  assert.equal(dub.publicState(), null);
  assert.equal(dub.playerActions.dubWrite('a', { round, v, text: 'поздно', ready: true }).stale, true);
  assert.equal(dub.hostActions.dubAgain({ round }).ok, true);
});

// ---------- запись с микрофона ----------
function wav(ms) {
  const bytes = Math.round(16 * ms) * 2;
  const data = Buffer.alloc(44 + bytes);
  data.write('RIFF', 0);
  data.writeUInt32LE(36 + bytes, 4);
  data.write('WAVEfmt ', 8);
  [[16, 16, 4], [1, 20, 2], [1, 22, 2], [16000, 24, 4], [32000, 28, 4], [2, 32, 2], [16, 34, 2]].forEach(([value, at, size]) => data.writeUIntLE(value, at, size));
  data.write('data', 36);
  data.writeUInt32LE(bytes, 40);
  return data;
}

test('the microphone setting brings the recorded dub back from start to result', t => {
  const game = setup(t, 4);
  assert.equal(game.dub.rootState({ inLobby: true }).dubMic, false);
  assert.equal(game.dub.rootState({ inLobby: true }).dubScenes, undefined);
  assert.equal(game.dub.configure({ dubMic: true }), null);
  assert.equal(game.dub.rootState({ inLobby: true }).dubScenes.length, SCENES.length);
  assert.equal(game.dub.start().ok, true);
  assert.equal(game.state().kind, 'voice');
  assert.equal(game.write(game.ids[0], 'текстом сюда нельзя').stale, true);
  const scene = game.state().scene.slots.length;
  game.host('dubAdvance', {});
  for (let index = 0; index < scene; index++) {
    const slot = game.state().slots[game.state().active];
    const body = { slot: slot.id, round: game.state().id, v: game.state().version, actionId: randomUUID() };
    if (index % 2) assert.equal(game.dub.playerActions.dubText(slot.owner, { ...body, text: 'Реплика текстом' }).ok, true);
    else assert.equal(game.dub.submitTake(slot.owner, body, wav(1200)).durationMs, 1200);
    game.tick(4);
  }
  assert.equal(game.state().phase, 'review');
  assert.equal(game.host('dubPlay', { count: 0 }).ok, true);
  const line = game.state().lines.find(({ kind }) => kind === 'voice');
  assert.ok(game.dub.takeFor(line.take, { host: true }).length > 1000);
  game.host('dubAdvance', {});
  assert.equal(game.state().phase, 'vote');
  game.host('dubAdvance', {});
  assert.equal(game.state().phase, 'result');
  assert.equal(game.host('dubNext', {}).ok, true);
  assert.equal(game.state().phase, 'intro');
});

test('the recorded dub gives the line of a guest who left to someone else', t => {
  const game = setup(t, 4);
  game.dub.configure({ dubMic: true });
  game.dub.start();
  const { owner } = game.state().slots.find(slot => slot.owner);
  game.leave(owner);
  assert.ok(game.state().slots.every(slot => slot.owner !== owner));
});

test('changing the setting during a party does not touch it', t => {
  const game = setup(t, 2);
  game.dub.start();
  game.dub.configure({ dubMic: true });
  assert.equal(game.state().kind, 'text');
  assert.equal(game.dub.submitTake(game.ids[0], { slot: 'x', round: game.state().id, v: 1, actionId: randomUUID() }, wav(500)).stale, true);
  assert.equal(game.host('dubAdvance', {}).stale, true);
  assert.equal(game.write(game.ids[0], 'пишу дальше').ok, true);
});

// ---------- колода и фильтр ----------
test('every scene of the deck is ready and a broken one explains itself', () => {
  for (const gap of loadGaps(GAPS, SCENES)) assert.deepEqual(gap.problems, [], gap.id);
  const good = GAPS[0];
  const problem = change => loadGaps([{ ...good, ...change }], SCENES)[0].problems.join('; ');
  assert.match(problem({ clip: 'nope' }), /нет ролика nope/);
  assert.match(problem({ excerpt: { startMs: 0, gapMs: 5000, endMs: 9000 } }), /готовая реплика: длина/);
  assert.match(problem({ excerpt: undefined }), /отрывок/);
  assert.match(problem({ hints: good.hints.slice(1) }), /подсказка: нужно ровно 3/);
  assert.match(problem({ spares: [good.spares[0], { ...good.spares[1], kk: '' }] }), /запасная версия 2: нет текста/);
  assert.match(problem({ spares: [good.spares[0], { ...good.spares[1], en: 'x'.repeat(61) }] }), /en длиннее 60/);
  assert.match(loadGaps([good, good], SCENES)[1].problems.join(), /повторяется/);
  for (const value of [null, 7, 'x', [], {}]) assert.ok(loadGaps([value], SCENES)[0].problems.length);
});

test('the filter stops rude words and their disguises', () => {
  for (const word of ['хлебать', 'оскорблять', 'барсук', 'сук дерева', 'рубля', 'корабля', 'употреблять', 'учёба', 'хлеб', 'небо', 'погреб', 'требовать', 'застрахуй', 'психует', 'бляха', 'мудрец',
    'похудеть', 'духи', 'хуже', 'жидкий', 'хачапури', 'Нигерия', 'бляшка', 'себе', 'тебя', 'дрожь', 'порнуть', 'команда', 'мандарин', 'сделать ребёнка счастливым', 'съел', 'гребец',
    'Scunthorpe', 'shiitake', 'cocktail', 'grass', 'classic', 'assassin', 'Moby Dick', 'peacock', 'badger', 'therapist', 'button', 'title', 'analysis',
    'ебитда', 'EBITDA', 'Ебитды', 'сразу', 'сравнить', 'сражение', 'страна', 'шешеңнің амандығы', 'қотан', 'көтеру', 'көтерді', 'борсық', 'себебі', 'еңбек', 'ебедейсіз', 'сөгу', 'ұрттау', 'қорлау', 'котёнок', 'сығу', 'сиыр', 'амбар', 'сіңлі', 'қотыр']) {
    assert.equal(isRude(word), false, word);
  }
  for (const word of ['Хуйня какая-то', 'ОХУЕТЬ', 'ёбаный кот', 'заебал', 'съебал', 'блять', 'распиздяй', 'мудак', 'fucking cat', 'Bullshit!', 'қотақ', 'сігейін',
    'хер', 'Сука!', 'говно', 'dick', 'cock', 'х у й', 'это х у й', 'я х.у.й', 'б-л-я', 'f u c k', 'F.U.C.K', 'xуй', 'xyй', 'x у й', 'fuсk', 'cукa',
    'суку', 'сучка', 'говнюк', 'говнюки', 'жопа', 'в жопу', 'жопе', 'жопой', 'сиктир', 'хууй', 'хуууууй', 'fuuuck', 'ху й', 'х уй', 'fuc k', 'пи3да', '3аебал', 'sh1t', 'd1ck', 'бляdь', 'сука х',
    'гондон', 'уёбок', 'выебон', 'мудозвон', 'манда', 'сучара', 'сукин сын', 'трахать', 'дерьмо', 'боқ', 'сік', 'амың', 'көтіңді', 'шешеңді', 'говняный',
    'долбоёб', 'долбоёбы', 'ёб', 'ебёт', 'доёб', 'въебал', 'подъеб', 'подъебал', 'ass', 'х*й', 'бл*ть', 'f*ck', 'сцука', 'хер знает', 'cyka', 'nahui', 'насрал', 'обосрался', 'қотағым', 'шешеңнің амы', 'suka', 'blyat', 'pizda']) assert.equal(isRude(word), true, word);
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

test('a silent tv moves the versions faster, a tie or a long line stays longer in the result', t => {
  const game = setup(t, 3);
  assert.equal(game.host('dubScreen', { voice: 'да' }).code, 'screen');
  game.dub.start();
  game.ids.forEach((id, index) => game.write(id, `строка ${index}`));
  game.until('premiere');
  assert.equal(game.state().deadlineInMs, SECONDS.first * 1000);
  game.host('dubScreen', { voice: false });
  game.tick(SECONDS.first);
  assert.equal(game.state().deadlineInMs, SECONDS.nextSilent * 1000);
  game.host('dubScreen', { voice: true });
  game.tick(SECONDS.nextSilent);
  assert.equal(game.state().deadlineInMs, SECONDS.next * 1000);
  game.until('vote');
  game.ids.forEach((id, index) => vote(game, id, `строка ${(index + 1) % 3}`));
  game.until('replay');
  assert.deepEqual(game.state().show.tie, [1, 2, 3]);
  assert.ok(!/Гость/.test(JSON.stringify(game.state())));
  game.until('author');
  assert.equal(game.state().deadlineInMs, SECONDS.authorLong * 1000);
  assert.deepEqual(game.state().result.score.map(({ points }) => points), [1, 1, 1]);
  game.until('write');
  game.ids.forEach((id, index) => game.write(id, `фраза ${index}`));
  game.until('vote');
  vote(game, game.ids[0], 'фраза 1');
  game.until('replay');
  assert.equal(game.state().show.tie, null);
  game.until('author');
  assert.equal(game.state().deadlineInMs, SECONDS.author * 1000);
});

test('a teammate learns only on the own phone whether the line of the team is theirs', t => {
  const game = setup(t, 9);
  game.dub.start();
  game.ids.forEach((id, index) => game.write(id, `строка ${index}`));
  game.until('vote');
  for (const id of game.ids) {
    const [closed] = game.mine(id).closed;
    const { text } = game.state().versions.find(version => version.id === closed);
    assert.equal(game.mine(id).mine, text === `строка ${game.ids.indexOf(id)}` ? closed : null);
  }
  assert.ok(!('mine' in game.state()));
});

test('a long line on a silent tv and a tie of four stay longer', t => {
  const game = setup(t, 4);
  game.host('dubScreen', { voice: false });
  game.dub.start();
  const texts = game.ids.map((_, index) => `длинная строка ${index} ${'слово '.repeat(5)}конец`);
  assert.ok(texts[0].length > 40);
  game.ids.forEach((id, index) => game.write(id, texts[index]));
  game.until('premiere');
  game.tick(SECONDS.first);
  assert.equal(game.state().deadlineInMs, SECONDS.nextSilentLong * 1000);
  game.until('vote');
  game.ids.forEach((id, index) => vote(game, id, texts[(index + 1) % 4]));
  game.until('author');
  assert.equal(game.state().result.winners.length, 4);
  assert.equal(game.state().deadlineInMs, SECONDS.authorTie * 1000);
});
