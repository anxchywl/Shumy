const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { EventEmitter, once } = require('node:events');
const { readFileSync } = require('node:fs');
const http = require('node:http');
const { createRequire } = require('node:module');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');
const { clean, isRude, validDrawing, SECONDS, POINTS_MAX, STROKES_MAX } = require('../telephone.js');
const { PROMPTS } = require('../telephone-prompts.js');

const root = join(__dirname, '..');
const serverFile = join(root, 'server.js');
const serverRequire = createRequire(serverFile);
let handler;
const { createRoom, newRoom } = runInNewContext(readFileSync(serverFile, 'utf8') + '\n;({ createRoom, newRoom })', {
  __dirname: root, process, Buffer, URL, URLSearchParams, console, setTimeout: (...args) => setTimeout(...args),
  clearTimeout: (...args) => clearTimeout(...args), setInterval() {},
  Date: { now: () => Date.now() },
  require: name => name === 'http' ? { createServer: listener => { handler = listener; return { listen() {} }; } } : serverRequire(name),
});
const ui = runInNewContext(['modes.js', 'telephone-ui.js'].map(file => readFileSync(join(root, 'public', file), 'utf8')).join('\n') + '\n;GameModes.telephone', {});
const LINE = [[0, 0, 600, 400]];
const FULL_STEP = kind => (SECONDS[kind] + SECONDS.grace) * 1000;

function connect(room, pid) {
  const req = new EventEmitter();
  req.headers = {};
  const snapshots = [];
  room.connect(req, {
    writeHead() {}, end() {},
    write(data) { if (data.startsWith('data: ')) snapshots.push(JSON.parse(data.slice(6))); },
  }, pid);
  return { pid, state: () => snapshots.at(-1), round: () => snapshots.at(-1).telephone, mine: () => snapshots.at(-1).telephoneMine, close: () => req.emit('close') };
}

function setup(t, count, start = true) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const room = createRoom('ABCD2345');
  t.after(() => room.destroy());
  const host = connect(room);
  const game = {
    room, host, guests: [], round: host.round,
    tick: seconds => t.mock.timers.tick(seconds * 1000),
    join() {
      const guest = connect(room, randomUUID());
      assert.equal(room.actions.join({ pid: guest.pid, name: 'Гость ' + game.guests.length }).ok, true);
      game.guests.push(guest);
      return guest;
    },
    act: (action, guest, body) => room.actions[action]({ pid: guest?.pid, round: host.round().id, v: host.round().version, ...body }),
    submit(guest, content) {
      const { kind, given } = guest.mine().task;
      return game.act('telephoneSubmit', guest, { given: given.id, seq: 1, actionId: randomUUID(), ...(content ?? (kind === 'draw' ? { paths: LINE } : { text: 'Кот на лыжах' })) });
    },
    // все, у кого есть шаг, отвечают, пока фаза не сменится
    step(content = () => undefined) {
      const { version } = host.round();
      for (const guest of game.guests) if (host.round().version === version && guest.mine().task) assert.equal(game.submit(guest, content(guest)).ok, true);
    },
    check() {
      while (host.round().phase === 'check') {
        const guest = game.guests.find(item => item.mine().checks.some(check => !check.done));
        assert.equal(game.act('telephoneCheck', guest, { chain: guest.mine().checks.find(check => !check.done).chain, fine: true }).ok, true);
      }
    },
    toReveal(content) {
      game.tick(SECONDS.intro);
      for (let step = 0; step < 4; step++) game.step(content);
      game.check();
    },
    skipReveal() { while (host.round().phase === 'reveal') assert.equal(game.act('telephoneAdvance').ok, true); },
  };
  for (let index = 0; index < count; index++) game.join();
  assert.equal(room.actions.settings({ mode: 'telephone' }).ok, true);
  if (start) assert.equal(room.actions.next({}).ok, true);
  return game;
}

for (const [count, chains, drawings] of [[3, 6, 1], [4, 4, 2], [10, 10, 2]]) {
  test(`${count} players: everyone works at once and the game reaches a winner`, t => {
    const game = setup(t, count);
    const { round, guests, tick } = game;
    assert.equal(round().phase, 'intro');
    assert.ok(guests.every(guest => !guest.mine().task && !guest.mine().audience));
    tick(SECONDS.intro);
    const met = new Map(guests.map(guest => [guest, []]));
    for (const [step, kind] of ['draw', 'caption', 'draw', 'caption'].entries()) {
      assert.equal(round().phase, kind);
      assert.equal(round().step, step + 1);
      assert.equal(round().remainingMs, SECONDS[kind] * 1000);
      const tasks = guests.map(guest => guest.mine().task);
      assert.ok(tasks.every(task => task.kind === kind && task.given.content && !task.ready));
      assert.equal(new Set(tasks.map(task => JSON.stringify(task.given.content))).size, count, 'nobody shares a task');
      for (const guest of guests) met.get(guest).push(guest.mine().task.given.content);
      // свой рисунок и своя фраза к автору не возвращаются
      const author = guest => guests.indexOf(guest);
      game.step(guest => kind === 'draw' ? { paths: [[step, author(guest), 600, 400]] } : { text: `Подпись ${step} ${author(guest)}` });
    }
    for (const [guest, given] of met) {
      const index = guests.indexOf(guest);
      assert.notEqual(given[1][0][1], index, 'nobody captions their own drawing');
      if (count > 3) assert.notEqual(given[2], `Подпись 1 ${index}`, 'nobody draws their own caption');
    }
    assert.equal(round().phase, 'check');
    assert.equal(guests.flatMap(guest => guest.mine().checks).length, chains);
    guests.forEach((guest, index) => assert.ok(guest.mine().checks.every(check => !check.text.endsWith(' ' + index)), 'nobody checks their own caption'));
    game.check();

    let seconds = 0;
    const kinds = [];
    while (round().phase === 'reveal') {
      kinds.push(round().frame.kind);
      assert.equal(round().remainingMs, SECONDS.frame[round().frame.kind] * 1000);
      seconds += SECONDS.frame[round().frame.kind];
      tick(SECONDS.frame[round().frame.kind]);
    }
    assert.deepEqual(kinds.slice(0, kinds.length / chains), ['source', ...Array(drawings).fill(['draw', 'caption']).flat(), 'compare']);
    assert.equal(seconds, chains * (drawings === 2 ? 20 : 13));
    assert.equal(round().phase, 'vote');
    assert.equal(round().chains.length, 4);
    const best = round().chains[1].id;
    for (const guest of guests) assert.equal(game.act('telephoneVote', guest, { chain: best }).ok, true);
    assert.equal(round().phase, 'winner');
    assert.deepEqual(round().winners.map(chain => chain.id), [best]);
    assert.equal(round().score, count);
    assert.ok(guests.every(guest => guest.mine().story));
    tick(SECONDS.winner);
    assert.equal(round().phase, 'result');
    assert.equal(round().chains.length, chains);
    assert.equal(game.act('telephoneNext').ok, true);
    assert.equal(round().phase, 'intro');
  });
}

test('snapshots keep authors, answers and the future secret', t => {
  const game = setup(t, 4);
  const { round, guests, host, tick } = game;
  const known = PROMPTS.map(prompt => prompt.text.ru);
  const phrases = text => known.filter(phrase => text.includes(phrase));
  assert.deepEqual(phrases(JSON.stringify([host.state(), ...guests.map(guest => guest.state())])), []);
  tick(SECONDS.intro);
  assert.deepEqual(phrases(JSON.stringify(host.state())), []);
  for (const guest of guests) assert.equal(phrases(JSON.stringify(guest.state())).length, 1);
  assert.deepEqual(round().people.map(person => person.id), host.state().players.map(player => player.id), 'the circle is not visible');
  game.step(guest => ({ paths: [[guests.indexOf(guest), 7, 600, 400]] }));
  assert.ok(!JSON.stringify(host.state()).includes(',7,600,400'));
  for (const guest of guests) assert.equal(JSON.stringify(guest.state()).split(',7,600,400').length, 2, 'only the drawing to caption');
  game.step(guest => ({ text: 'Тайна ' + guests.indexOf(guest) }));
  game.step();
  game.step(guest => ({ text: 'Финал ' + guests.indexOf(guest) }));
  assert.ok(!JSON.stringify(host.state()).includes('Финал'));
  game.check();
  // в показе открыто только то, что уже на ТВ, и у телефона, и у ТВ
  for (let index = 0; round().frame.chain === 1; index++) {
    const { frame, chain } = round();
    assert.equal(chain.steps.length, Math.min(index, 4));
    assert.equal(phrases(JSON.stringify(guests[0].state())).length, 1);
    assert.equal(JSON.stringify(guests[0].state()).includes('Финал'), index >= 4);
    assert.equal(guests.filter(guest => guest.mine().own).length, ['draw', 'caption'].includes(frame.kind) ? 1 : 0);
    tick(SECONDS.frame[frame.kind]);
  }
  game.skipReveal();
  tick(SECONDS.vote);
  const { telephoneMine, selfId, ...shared } = host.state();
  assert.equal(telephoneMine, undefined);
  for (const { id } of shared.players) assert.ok(!JSON.stringify(shared.telephone).includes(id), 'authors stay on the server');
});

test('the timer takes the unfinished draft and a late draft cannot replace it', t => {
  const game = setup(t, 4);
  const { round, guests, tick } = game;
  tick(SECONDS.intro);
  const [first, second, third] = guests;
  const draft = (guest, body) => game.act('telephoneDraft', guest, { given: null, ...body });
  assert.equal(draft(first, { seq: 2, paths: [[1, 1, 2, 2], [3, 3, 4, 4]] }).ok, true);
  assert.equal(draft(first, { seq: 1, paths: [[9, 9, 9, 9]] }).ok, true, 'an older draft is ignored');
  assert.deepEqual(first.mine().task.draft, null, 'a draft sends no snapshot');
  assert.deepEqual(connect(game.room, first.pid).mine().task.draft, [[1, 1, 2, 2], [3, 3, 4, 4]], 'a reload restores the draft');
  assert.equal(draft(second, { seq: 1, paths: [] }).ok, true);
  game.submit(third, { paths: [[5, 5, 6, 6]] });
  assert.equal(draft(third, { seq: 9, paths: LINE }).ok, true);
  const old = { round: round().id, v: round().version };
  tick(SECONDS.draw);
  assert.equal(round().phase, 'draw', 'one more second for the last draft');
  tick(SECONDS.grace);
  assert.equal(round().phase, 'caption');
  const given = guests.map(guest => guest.mine().task.given);
  assert.deepEqual(given.filter(item => item.kind === 'draw').map(item => item.content).sort(), [[[1, 1, 2, 2], [3, 3, 4, 4]], [[5, 5, 6, 6]]]);
  assert.equal(given.filter(item => item.kind === 'caption' && item.id === null).length, 2, 'the others retell the phrase');
  assert.equal(draft(first, { ...old, seq: 5, paths: LINE }).status, 409);
});

test('a step ends as soon as the last player is ready, and «Поправить» reopens it', t => {
  const game = setup(t, 4);
  const { round, guests } = game;
  game.tick(SECONDS.intro);
  for (const guest of guests.slice(0, 3)) game.submit(guest);
  assert.equal(round().people.filter(person => person.ready).length, 3);
  assert.equal(game.act('telephoneReopen', guests[0]).ok, true);
  game.submit(guests[3]);
  assert.equal(round().phase, 'draw');
  game.submit(guests[0], { paths: [[8, 8, 9, 9]] });
  assert.equal(round().phase, 'caption');
  assert.ok(guests.some(guest => guest.mine().task.given.content[0][0] === 8));
});

test('a repeated answer counts once, even after the step has changed', t => {
  const game = setup(t, 3);
  const { round, guests, room } = game;
  game.tick(SECONDS.intro);
  const answer = { pid: guests[0].pid, round: round().id, v: round().version, given: null, seq: 1, actionId: randomUUID(), paths: LINE };
  assert.deepEqual(room.actions.telephoneSubmit(answer), { ok: true });
  assert.deepEqual(room.actions.telephoneSubmit(answer), { ok: true });
  assert.deepEqual(room.actions.telephoneSubmit({ ...answer, actionId: randomUUID() }), { ok: true });
  for (const guest of guests.slice(1)) game.submit(guest);
  assert.equal(round().phase, 'caption');
  assert.deepEqual(room.actions.telephoneSubmit(answer), { ok: true });
  assert.equal(guests[0].mine().task.ready, false);
  assert.equal(room.actions.telephoneSubmit({ ...answer, actionId: randomUUID() }).status, 409);
});

test('an empty, long or rude answer is refused and a silent step is skipped', t => {
  const game = setup(t, 4);
  const { round, guests } = game;
  game.tick(SECONDS.intro);
  assert.equal(game.submit(guests[0], { paths: [] }).status, 400);
  game.step();
  assert.equal(game.submit(guests[0], { text: '   ' }).status, 400);
  assert.equal(game.submit(guests[0], { text: 'а'.repeat(61) }).status, 400);
  assert.equal(game.submit(guests[0], { text: 'Вот блядь' }).status, 422);
  assert.equal(game.submit(guests[0], { text: 'а'.repeat(60) }).ok, true);
  game.act('telephoneDraft', guests[1], { given: guests[1].mine().task.given.id, seq: 1, text: 'Вот блядь' });
  game.tick(SECONDS.caption + SECONDS.grace);
  const given = guests.map(guest => guest.mine().task.given);
  assert.equal(given.filter(item => item.content === 'а'.repeat(60)).length, 1);
  assert.equal(given.filter(item => item.id === null).length, 3, 'skipped captions give the last living phrase');
  assert.equal(round().phase, 'draw');
});

test('«Неуместно» swaps the task, works once and keeps the step away from the TV', t => {
  const game = setup(t, 4);
  const { guests } = game;
  game.tick(SECONDS.intro);
  assert.equal(game.act('telephoneFlag', guests[0], { given: null }).status, 400);
  game.step(guest => ({ paths: [[guests.indexOf(guest), 7, 1, 1]] }));
  const bad = guests[0].mine().task.given;
  const flag = { given: bad.id };
  assert.equal(game.act('telephoneFlag', guests[0], flag).ok, true);
  assert.equal(guests[0].mine().task.given.id, null, 'the source phrase replaces a drawing');
  assert.equal(game.act('telephoneFlag', guests[0], flag).ok, true);
  assert.equal(game.submit(guests[0], { text: 'Пересказ' }).ok, true);
  game.step(guest => ({ text: 'Подпись ' + guests.indexOf(guest) }));
  const reader = guests.find(guest => guest.mine().task.given.content !== 'Пересказ');
  const caption = reader.mine().task.given;
  assert.equal(game.act('telephoneFlag', reader, { given: caption.id }).ok, true);
  assert.equal(reader.mine().task.given.id, null, 'the phrase before the caption comes back');
  game.step();
  game.step(() => ({ text: 'Конец' }));
  game.check();
  let seen = '';
  while (game.round().phase === 'reveal') {
    seen += JSON.stringify(game.round());
    game.tick(SECONDS.frame[game.round().frame.kind]);
  }
  assert.ok(seen.includes('Пересказ'));
  assert.ok(!seen.includes(JSON.stringify(bad.content)));
  assert.ok(!seen.includes(caption.content));
});

test('a flagged last caption ends the chain earlier, a chain without captions is not shown', t => {
  const game = setup(t, 4);
  const { round, guests } = game;
  game.tick(SECONDS.intro);
  game.step();
  game.step(() => ({ text: 'Первая' }));
  game.step();
  game.step(() => ({ text: 'Последняя' }));
  const reader = guests.find(guest => guest.mine().checks.length);
  const { chain } = reader.mine().checks[0];
  assert.equal(game.act('telephoneCheck', guests.find(guest => guest !== reader), { chain, fine: false }).status, 403);
  assert.equal(game.act('telephoneCheck', reader, { chain, fine: false }).ok, true);
  game.check();
  const lengths = {};
  while (round().phase === 'reveal') {
    if (round().frame.kind === 'compare') lengths[round().chain.id] = round().chain.steps.length;
    game.tick(SECONDS.frame[round().frame.kind]);
  }
  assert.equal(lengths[chain], 2);
  assert.deepEqual(Object.values(lengths).sort(), [2, 4, 4, 4]);
});

test('nobody answered: no reveal, no vote, straight to an empty result', t => {
  const game = setup(t, 4);
  game.tick(SECONDS.intro);
  for (const kind of ['draw', 'caption', 'draw', 'caption']) {
    assert.equal(game.round().phase, kind);
    game.tick(SECONDS[kind] + SECONDS.grace);
  }
  assert.equal(game.round().phase, 'result');
  assert.equal(game.round().empty, true);
  assert.equal(game.act('telephoneNext').ok, true);
});

test('one living chain is shown without a vote', t => {
  const game = setup(t, 4);
  game.tick(SECONDS.intro);
  game.step();
  game.submit(game.guests[0]);
  game.tick(SECONDS.caption + SECONDS.grace);
  game.tick(SECONDS.draw + SECONDS.grace);
  game.tick(SECONDS.caption + SECONDS.grace);
  assert.equal(game.round().phase, 'reveal');
  assert.equal(game.round().frame.chains, 1);
  game.skipReveal();
  assert.equal(game.round().phase, 'result');
  assert.deepEqual(game.round().winners, []);
  assert.equal(game.round().chains.length, 1);
});

test('an unchanged phrase arrives intact in any language', t => {
  const game = setup(t, 4);
  const sources = new Map();
  game.tick(SECONDS.intro);
  for (const guest of game.guests) sources.set(guest, guest.mine().task.given.content);
  game.step(guest => ({ paths: [[game.guests.indexOf(guest), 0, 1, 1]] }));
  game.step(guest => ({ text: sources.get(game.guests[guest.mine().task.given.content[0][0]]).en.toUpperCase() + '!' }));
  game.step();
  game.step(() => ({ text: 'Другое' }));
  game.check();
  assert.equal(game.round().phase, 'reveal');
  game.skipReveal();
  assert.ok(game.round().chains.every(chain => !chain.lossless));

  const trio = setup.bind(null, t);
  t.mock.timers.reset();
  const short = trio(3);
  short.tick(SECONDS.intro);
  const phrases = short.guests.map(guest => guest.mine().task.given.content);
  short.step(guest => ({ paths: [[short.guests.indexOf(guest), 0, 1, 1]] }));
  short.step(guest => ({ text: phrases[guest.mine().task.given.content[0][0]].kk.toUpperCase() + '!' }));
  short.step();
  short.step(() => ({ text: 'Другое' }));
  short.check();
  short.tick(3); short.tick(3);
  assert.equal(short.round().chain.lossless, false, 'not before the comparison');
  short.tick(4);
  assert.equal(short.round().frame.kind, 'compare');
  assert.equal(short.round().chain.lossless, true);
});

test('a lost phone leaves its draft to the chain', t => {
  const game = setup(t, 4);
  game.tick(SECONDS.intro);
  const [gone, ...rest] = game.guests;
  game.act('telephoneDraft', gone, { given: null, seq: 1, paths: [[1, 2, 3, 4]] });
  for (const guest of rest) game.submit(guest);
  gone.close();
  game.tick(SECONDS.offline);
  assert.equal(game.round().phase, 'caption');
  assert.ok(rest.some(guest => JSON.stringify(guest.mine().task.given.content) === '[[1,2,3,4]]'));
});

test('two players leave mid-step: ten seconds of patience', t => {
  const game = setup(t, 5);
  const { round, guests } = game;
  game.tick(SECONDS.intro);
  const [gone, back, ...rest] = guests;
  for (const guest of rest) game.submit(guest);
  gone.close();
  back.close();
  game.tick(SECONDS.offline - 1);
  assert.equal(round().phase, 'draw');
  const returned = connect(game.room, back.pid);
  assert.equal(returned.mine().task.ready, false, 'the step waits for a phone that came back');
  game.tick(1);
  assert.equal(round().people.filter(person => person.away).length, 1);
  assert.equal(round().phase, 'draw');
  returned.close();
  game.tick(SECONDS.offline);
  assert.equal(round().phase, 'caption');
  for (const guest of rest) game.submit(guest);
  assert.equal(round().phase, 'draw', 'nobody waits for the absent');
  const again = connect(game.room, gone.pid);
  assert.ok(again.mine().task, 'a returned player joins the current step');
  for (const guest of rest) game.submit(guest);
  assert.equal(round().phase, 'draw');
  assert.equal(game.submit(again).ok, true);
  assert.equal(round().phase, 'caption');
});

test('leaving the room closes the step at once and the rest play on', t => {
  const game = setup(t, 3);
  const { round, guests, room } = game;
  game.tick(SECONDS.intro);
  game.submit(guests[0]);
  room.actions.leave({ pid: guests[1].pid });
  assert.equal(round().phase, 'draw');
  room.actions.leave({ pid: guests[2].pid });
  assert.equal(round().phase, 'caption');
  for (let step = 0; step < 3; step++) game.submit(guests[0]);
  game.tick(SECONDS.check);
  game.skipReveal();
  if (round().phase === 'vote') game.tick(SECONDS.vote);
  assert.equal(round().phase, 'result');
  assert.equal(round().replay.reason, 'playersNeed');
  const refusal = game.act('telephoneNext');
  assert.equal(refusal.reason, 'playersNeed');
  assert.equal(round().phase, 'result');
});

test('everyone lost the network: the step lives by the clock', t => {
  const game = setup(t, 3);
  game.tick(SECONDS.intro);
  for (const guest of game.guests) guest.close();
  game.tick(SECONDS.offline + 1);
  assert.equal(game.round().phase, 'draw');
});

test('fewer than three cannot start', t => {
  const game = setup(t, 2, false);
  assert.equal(game.host.state().lobbyStart.missing, 1);
  assert.equal(game.room.actions.next({}).reason, 'playersNeed');
  assert.equal(game.host.state().phase, 'lobby');
});

test('eleven join: ten play, the eleventh watches, votes and goes first next time', t => {
  const game = setup(t, 11);
  const { round, guests } = game;
  const watcher = guests[10];
  assert.equal(round().people.length, 10);
  assert.equal(watcher.mine().audience, true);
  assert.equal(guests.filter(guest => guest.mine().audience).length, 1);
  game.tick(SECONDS.intro);
  assert.equal(game.act('telephoneSubmit', watcher, { given: null, seq: 1, actionId: randomUUID(), paths: LINE }).status, 409);
  assert.equal(game.act('telephoneExample', watcher, { example: round().example.index, choice: 1 }).ok, true);
  const late = game.join();
  assert.equal(late.mine().audience, true);
  for (let step = 0; step < 4; step++) game.step();
  game.check();
  game.tick(SECONDS.frame.source);
  assert.equal(game.act('telephoneReact', watcher).ok, true);
  game.skipReveal();
  assert.equal(game.act('telephoneVote', watcher, { chain: round().chains[0].id }).ok, true);
  game.tick(SECONDS.vote);
  game.tick(SECONDS.winner);
  assert.equal(game.act('telephoneNext').ok, true);
  assert.equal(watcher.mine().audience, false);
  assert.equal(late.mine().audience, false);
  assert.equal(guests.filter(guest => guest.mine().audience).length, 2);
});

test('the example gives a choice, then an answer, and hurries when half have chosen', t => {
  const game = setup(t, 4);
  const { round, guests } = game;
  game.tick(SECONDS.intro);
  const { index } = round().example;
  assert.equal(game.act('telephoneExample', guests[0], { example: index, choice: 0 }).status, 409, 'work comes first');
  game.submit(guests[0]);
  assert.equal(game.act('telephoneExample', guests[0], { example: index, choice: 3 }).status, 400);
  assert.equal(game.act('telephoneExample', guests[0], { example: index, choice: 2 }).ok, true);
  assert.equal(round().example.counts, undefined, 'phones wait for the TV');
  assert.equal(round().example.remainingMs, SECONDS.tail * 1000);
  game.tick(SECONDS.tail);
  assert.deepEqual(round().example.counts, [0, 0, 1]);
  assert.equal(game.act('telephoneExample', guests[0], { example: index, choice: 1 }).status, 409);
  game.tick(SECONDS.example.answer);
  assert.equal(round().example.phase, 'choice');
  assert.equal(round().example.index, (index + 1) % 10);
  assert.equal(guests[0].mine().choice, undefined);
});

test('an example waits for the first free player, then the answer comes in eight seconds', t => {
  const game = setup(t, 5);
  const { round, guests } = game;
  const { cover } = round();
  game.tick(SECONDS.intro);
  assert.equal(round().example.index, cover, 'the intro drawing becomes the first example');
  game.tick(15);
  assert.equal(round().example.phase, 'choice');
  game.submit(guests[0]);
  assert.equal(round().example.remainingMs, SECONDS.example.choice * 1000);
  game.tick(SECONDS.example.choice);
  assert.equal(round().example.phase, 'answer');
  let quiet = 0;
  while (round().phase === 'draw' && round().remainingMs > 1000) {
    quiet = round().example.phase === 'choice' ? 0 : quiet + 1;
    assert.ok(quiet <= 5, `quiet for ${quiet} s, ${round().remainingMs} ms left`);
    game.tick(1);
  }
});

test('one player holds every step to the end: nobody free waits over five seconds', t => {
  for (const eager of [true, false]) {
    const game = setup(t, 11);
    const { round, guests } = game;
    const watcher = guests.find(guest => guest.mine().audience);
    const [slow, ...rest] = guests.filter(guest => guest !== watcher);
    const shown = [];
    let quiet = 0, step = 0, inStep = [];
    game.tick(SECONDS.intro);
    while (['draw', 'caption'].includes(round().phase)) {
      if (round().step !== step) {
        step = round().step;
        inStep = [];
        for (const guest of rest) game.submit(guest);
        if (step % 2 === 0) game.act('telephoneDraft', slow, { given: slow.mine().task.given.id, seq: 1, paths: LINE });
      }
      const { index, phase, remainingMs } = round().example;
      if (inStep.at(-1) !== index) {
        assert.ok(!inStep.includes(index), 'no repeats within a step');
        inStep.push(index);
        shown.push(index);
      }
      if (eager && phase === 'choice') for (const guest of [watcher, ...rest]) if (guest.mine().choice === undefined) game.act('telephoneExample', guest, { example: index, choice: 0 });
      quiet = phase === 'choice' && remainingMs > 0 ? 0 : quiet + 0.25;
      assert.ok(quiet <= 5, `quiet for ${quiet} s in step ${step}`);
      game.tick(0.25);
    }
    assert.ok(shown.length > 10);
    assert.equal(new Set(shown.slice(0, 10)).size, 10, 'all ten come first');
    shown.slice(10).forEach((index, turn) => assert.equal(index, shown[turn], 'then the oldest'));
    game.room.destroy();
    t.mock.timers.reset();
  }
});

test('applause counts once per frame and picks the finalists', t => {
  const game = setup(t, 5);
  const { round, guests } = game;
  game.toReveal();
  const order = [];
  while (round().phase === 'reveal') {
    const { kind, chain } = round().frame;
    if (kind === 'source') {
      order.push(round().chain.id);
      assert.equal(game.act('telephoneReact', guests[0]).status, 409);
    }
    if (kind === 'draw' && chain > 1) {
      assert.equal(game.act('telephoneReact', guests[0]).ok, true);
      assert.equal(game.act('telephoneReact', guests[0]).ok, true);
      if (chain === 4) game.act('telephoneReact', guests[1]);
    }
    game.tick(SECONDS.frame[kind]);
  }
  assert.deepEqual(round().chains.map(chain => chain.id), [order[3], order[1], order[2], order[4]]);
});

test('the host button skips the rest of the current chain only once', t => {
  const game = setup(t, 4);
  assert.equal(game.act('telephoneAdvance').status, 409);
  game.toReveal();
  const press = { round: game.round().id, v: game.round().version };
  assert.equal(game.act('telephoneAdvance', null, press).ok, true);
  assert.equal(game.act('telephoneAdvance', null, press).status, 409);
  assert.equal(game.round().frame.chain, 2);
  assert.equal(game.round().frame.kind, 'source');
});

test('half the votes shorten the wait and a vote can change', t => {
  const game = setup(t, 4);
  const { round, guests } = game;
  game.toReveal();
  game.skipReveal();
  const [a, b] = round().chains.map(chain => chain.id);
  game.act('telephoneVote', guests[0], { chain: a });
  assert.ok(round().remainingMs > SECONDS.tail * 1000);
  game.act('telephoneVote', guests[0], { chain: b });
  assert.equal(round().votes, 1);
  game.act('telephoneVote', guests[1], { chain: b });
  assert.equal(round().remainingMs, SECONDS.tail * 1000);
  game.tick(SECONDS.tail);
  assert.deepEqual(round().winners.map(chain => chain.id), [b]);
});

test('a tie shows two chains for five seconds each', t => {
  const game = setup(t, 4);
  const { round, guests } = game;
  game.toReveal();
  game.skipReveal();
  const ids = round().chains.map(chain => chain.id);
  [2, 1, 0, 2].forEach((choice, index) => { if (index < 3) game.act('telephoneVote', guests[index], { chain: ids[choice] }); });
  game.tick(SECONDS.tail);
  assert.deepEqual(round().winners.map(chain => chain.id), ids.slice(0, 2), 'three tied, the first two are shown');
  assert.equal(round().remainingMs, 5000);
  game.tick(5);
  assert.equal(round().winner, 1);
  game.tick(5);
  assert.equal(round().phase, 'result');
  assert.deepEqual(round().winners.map(chain => chain.id), ids.slice(0, 2), 'both stay on the final screen');
});

test('no votes means no winner', t => {
  const game = setup(t, 4);
  game.toReveal();
  game.skipReveal();
  game.tick(SECONDS.vote);
  assert.equal(game.round().phase, 'result');
  assert.deepEqual(game.round().winners, []);
});

test('the host hides a chain after the reveal, from the vote, the winner and the history', t => {
  const game = setup(t, 4);
  const { round, guests } = game;
  game.toReveal();
  assert.equal(game.act('telephoneHide', null, { chain: round().chain.id }).status, 409);
  game.skipReveal();
  const [a, b, c] = round().chains.map(chain => chain.id);
  game.act('telephoneVote', guests[0], { chain: a });
  assert.equal(game.act('telephoneHide', null, { chain: a }).ok, true);
  assert.equal(round().votes, 0);
  assert.equal(game.act('telephoneVote', guests[0], { chain: a }).status, 400);
  game.act('telephoneVote', guests[0], { chain: b });
  game.act('telephoneVote', guests[1], { chain: c });
  game.tick(SECONDS.tail);
  assert.equal(round().winners.length, 2);
  assert.equal(game.act('telephoneHide', null, { chain: b }).ok, true);
  assert.deepEqual(round().winners.map(chain => chain.id), [c]);
  assert.equal(round().winner, 0);
  game.tick(SECONDS.winner);
  assert.equal(round().phase, 'result');
  assert.equal(game.act('telephoneHide', null, { chain: c }).ok, true);
  assert.deepEqual(round().winners, []);
  assert.equal(round().chains.length, 1);
  assert.ok(![a, b, c].some(id => JSON.stringify(guests.map(guest => guest.state())).includes(id)));
});

test('every chain hidden is not the same as nobody answered', t => {
  const game = setup(t, 4);
  const { round } = game;
  game.toReveal();
  game.skipReveal();
  game.tick(SECONDS.vote);
  for (const { id } of round().chains) assert.equal(game.act('telephoneHide', null, { chain: id }).ok, true);
  assert.deepEqual(round().chains, []);
  assert.equal(round().empty, false);
});

test('phrases do not repeat until the deck is over', t => {
  const game = setup(t, 10);
  const seen = [];
  for (let number = 0; number < 6; number++) {
    game.tick(SECONDS.intro);
    for (const guest of game.guests) seen.push(guest.mine().task.given.content.ru);
    if (number === 3) {
      game.room.actions.lobby({});
      game.room.actions.next({});
      continue;
    }
    for (let step = 0; step < 4; step++) game.step();
    game.check();
    game.skipReveal();
    game.tick(SECONDS.vote);
    assert.equal(game.act('telephoneNext').ok, true);
  }
  assert.equal(new Set(seen).size, 60);
});

test('stop clears every timer in every phase', t => {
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
  const again = () => { game.room.actions.lobby({}); assert.equal(active.size, 0); game.room.actions.next({}); game.tick(SECONDS.intro); };
  game.room.actions.lobby({});
  active.clear();
  game.room.actions.next({});
  again();
  assert.ok(active.size >= 2, 'the step and its example');
  game.guests[3].close();
  assert.ok(active.size >= 3, 'and the lost phone');
  again();
  game.tick(SECONDS.offline + 1);
  for (let step = 0; step < 4; step++) game.step();
  assert.equal(game.round().phase, 'check');
  assert.ok(active.size > 0);
  again();
  for (let step = 0; step < 4; step++) game.step();
  game.check();
  again();
  for (let step = 0; step < 4; step++) game.step();
  game.check();
  game.skipReveal();
  assert.equal(game.round().phase, 'vote');
  game.room.actions.lobby({});
  assert.equal(active.size, 0);
});

test('the longest allowed drawing passes the request limit of the server', async t => {
  const server = http.createServer(handler).listen(0, '127.0.0.1');
  const room = newRoom();
  t.after(() => { room.destroy(); server.close(); });
  await once(server, 'listening');
  const guests = Array.from({ length: 3 }, (_, index) => {
    const guest = connect(room, randomUUID());
    room.actions.join({ pid: guest.pid, name: 'Гость ' + index });
    return guest;
  });
  room.actions.settings({ mode: 'telephone' });
  // вступление ждать не будем: предел проверяет сам запрос, а не шаг
  room.actions.next({});
  const each = POINTS_MAX / STROKES_MAX;
  const paths = Array.from({ length: STROKES_MAX }, () => Array.from({ length: each * 2 }, (_, index) => index % 2 ? 400 : 600));
  assert.equal(validDrawing(paths), true);
  assert.equal(validDrawing([...paths, [600, 400, 600, 400]]), false);
  const body = JSON.stringify({ room: room.code, pid: guests[0].pid, round: guests[0].round().id, v: 999, given: randomUUID(), seq: 999, actionId: randomUUID(), paths });
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/telephoneSubmit`, {
    method: 'POST', body, headers: { 'Content-Type': 'application/json', Connection: 'close' },
  });
  assert.equal(response.status, 409, `${body.length} characters reach the game`);
});

test('a scribble of any length is simplified, not cut', () => {
  const spiral = Array.from({ length: 6000 }, (_, index) => {
    const angle = index / 40, radius = 5 + index / 32;
    return [Math.round(300 + Math.cos(angle) * radius), Math.round(200 + Math.sin(angle) * radius)];
  }).flat();
  const dots = Array.from({ length: STROKES_MAX - 1 }, (_, index) => [index, index, index, index]);
  const sent = ui.fitPaths([spiral, ...dots]);
  assert.equal(sent.length, STROKES_MAX);
  assert.equal(validDrawing(JSON.parse(JSON.stringify(sent))), true);
  assert.deepEqual([...sent[0].slice(-2)], spiral.slice(-2), 'the end of the line survives');
  assert.ok(sent[0].length > 180, 'more than ninety points');
  assert.deepEqual([...ui.fitPaths([[0, 0, 100, 0, 200, 1, 300, 0]])[0]], [0, 0, 300, 0]);
});

// точки нарисованной кривой, как их проведёт canvas
function rendered(path) {
  let [x, y] = path;
  return [[x, y], ...Array.from(ui.curve(path)).flatMap(([ax, ay, bx, by, toX, toY]) => {
    const points = Array.from({ length: 12 }, (_, index) => {
      const t = (index + 1) / 12, u = 1 - t;
      const mix = (from, a, b, to) => u ** 3 * from + 3 * u * u * t * a + 3 * u * t * t * b + t ** 3 * to;
      return [mix(x, ax, bx, toX), mix(y, ay, by, toY)];
    });
    [x, y] = [toX, toY];
    return points;
  })];
}
const pairs = path => Array.from({ length: path.length / 2 }, (_, index) => [path[index * 2], path[index * 2 + 1]]);
function gap(points, line) {
  return Math.max(...points.map(([x, y]) => Math.min(...line.slice(1).map(([bx, by], index) => {
    const [ax, ay] = line[index], dx = bx - ax, dy = by - ay;
    const along = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - ax - along * dx, y - ay - along * dy);
  }))));
}
// палец ведёт линию шагами в несколько единиц и чуть дрожит
const stroke = (corners, step = 5) => corners.slice(1).flatMap(([bx, by], index) => {
  const [ax, ay] = corners[index], count = Math.ceil(Math.hypot(bx - ax, by - ay) / step);
  return Array.from({ length: count + 1 }, (_, turn) => [ax + (bx - ax) * turn / count + Math.sin(turn * 7) * 0.4, ay + (by - ay) * turn / count + Math.cos(turn * 5) * 0.4]);
}).flat().map(Math.round);
const around = (count, at) => Array.from({ length: count }, (_, index) => at(index)).flat().map(Math.round);

test('everyone sees the shape its author drew', () => {
  const shapes = {
    square: stroke([[150, 100], [150, 300], [430, 300], [430, 100], [150, 100]]),
    Z: stroke([[200, 80], [400, 80], [200, 320], [400, 320]]),
    zigzag: stroke([[40, 40], [60, 120], [80, 40], [100, 120], [120, 40]]),
    octagon: stroke(Array.from({ length: 9 }, (_, index) => [300 + Math.cos(index * Math.PI / 4) * 150, 200 + Math.sin(index * Math.PI / 4) * 150])),
    circle: around(200, index => [300 + Math.cos(index / 31) * 150, 200 + Math.sin(index / 31) * 150]),
    eye: around(40, index => [300 + Math.cos(index / 6) * 6, 200 + Math.sin(index / 6) * 6]),
    scribble: around(3000, index => [300 + Math.cos(index / 23) * 280 * Math.sin(index / 311), 200 + Math.sin(index / 17) * 190]),
  };
  for (const [name, path] of Object.entries(shapes)) {
    const [sent] = ui.fitPaths([path]);
    const line = rendered(sent);
    assert.equal(validDrawing([[...sent]]), true, name);
    assert.ok(gap(line, pairs(path)) <= 2, `${name}: drawn ${gap(line, pairs(path))} away from the hand`);
    assert.ok(gap(pairs(path), line) <= 2, `${name}: the hand is ${gap(pairs(path), line)} away from the line`);
    assert.deepEqual([...ui.fitPaths([sent])[0]], [...sent], `${name}: an opened draft does not change`);
  }
  const circle = rendered(ui.fitPaths([shapes.circle])[0]);
  const turns = circle.slice(2).map(([x, y], index) => {
    const [[ax, ay], [bx, by]] = circle.slice(index, index + 2);
    return Math.abs(Math.atan2((bx - ax) * (y - by) - (by - ay) * (x - bx), (bx - ax) * (x - bx) + (by - ay) * (y - by)));
  });
  assert.ok(Math.max(...turns) < 0.2, `a circle has no corners: ${Math.max(...turns)}`);
});

test('bad drawings and texts are refused', () => {
  for (const paths of [null, [], [[]], [[1, 1]], [[1, 1, 2]], [[-1, 0, 1, 1]], [[601, 0, 1, 1]], [[0, 401, 1, 1]], [[0.5, 0, 1, 1]], [['1', 0, 1, 1]]]) assert.equal(validDrawing(paths), false);
  assert.equal(clean('  кот \n\u0000 на\u202e  лыжах '), 'кот на лыжах');
  assert.equal(clean('...'), null);
  assert.equal(clean(5), null);
});

test('the stop list catches swearing and spares ordinary words', () => {
  for (const { text } of PROMPTS) for (const phrase of Object.values(text)) assert.equal(isRude(phrase), false, phrase);
  for (const { captions } of ui.examples) for (const list of Object.values(captions)) for (const phrase of list) assert.equal(isRude(phrase), false, phrase);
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
    'долбоёб', 'cyka', 'nahui', 'насрал', 'қотағым', 'шешеңнің амы', 'долбоёбы', 'ёб', 'ебёт', 'доёб', 'въебал', 'подъеб', 'подъебал', 'ass', 'х*й', 'бл*ть', 'f*ck', 'сцука', 'suka', 'blyat', 'pizda']) assert.equal(isRude(word), true, word);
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
    ебитда ебитду EBITDA сразу страна сравнить сражение себет себетте себеттен себетке себеті себу себеді себіл себеп себебі Себастьян Себастьяна Себастопол ебелек еңбек көбелек себя себестоимость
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

test('every text exists in three languages', () => {
  const keys = locale => [...readFileSync(join(root, 'public', 'telephone-ui.js'), 'utf8').split(`\n    ${locale}: {`)[1].split('\n    },')[0].matchAll(/(?:^|[{,]\s*|\n\s+)(\w+): '/g)].map(match => match[1]).sort();
  assert.ok(keys('ru').length > 60);
  assert.deepEqual(keys('en'), keys('ru'));
  assert.deepEqual(keys('kk'), keys('ru'));
  assert.equal(ui.examples.length, 10);
  for (const { captions } of ui.examples) for (const locale of ['ru', 'en', 'kk']) assert.equal(captions[locale].length, 3);
});
