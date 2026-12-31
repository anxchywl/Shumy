const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { EventEmitter } = require('node:events');
const { readFileSync } = require('node:fs');
const { createRequire } = require('node:module');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

const root = join(__dirname, '..');
const code = 'ABCD2345';
const serverFile = join(root, 'server.js');
const serverRequire = createRequire(serverFile);
const createRoom = runInNewContext(readFileSync(serverFile, 'utf8') + '\ncreateRoom', {
  __dirname: root, process, Buffer, URL, URLSearchParams, console, setTimeout: (...args) => setTimeout(...args),
  clearTimeout: (...args) => clearTimeout(...args), setInterval() {},
  Date: { now: () => Date.now() },
  require: name => name === 'http' ? { createServer: () => ({ listen() {} }) } : serverRequire(name),
});
const playScript = ['modes.js', 'vote-ui.js', 'draw-ui.js', 'play.js']
  .map(file => readFileSync(join(root, 'public', file), 'utf8')).join('\n');

function connect(room, pid, headers = {}) {
  const req = new EventEmitter();
  req.headers = headers;
  const snapshots = [];
  const ink = [];
  room.connect(req, {
    writeHead() {},
    write(data) {
      if (data.startsWith('data: ')) snapshots.push(JSON.parse(data.slice(6)));
      if (data.startsWith('event: ink\ndata: ')) ink.push(JSON.parse(data.slice(17)));
    },
    end() {},
  }, pid);
  return { state: () => snapshots.at(-1), close: () => req.emit('close'), snapshots, pid, ink };
}

function setupRoom(t, mode, guestCount = 4, start = true) {
  const room = createRoom(code);
  t.after(() => room.destroy());
  const host = connect(room);
  const guests = Array.from({ length: guestCount }, (_, index) => {
    const guest = connect(room, randomUUID());
    assert.equal(room.actions.join({ pid: guest.pid, name: 'Guest ' + index }).ok, true);
    return guest;
  });
  const { state } = host;
  const token = () => {
    const { gameId, phase, round, drawing, [mode]: mini } = state();
    return { gameId, phase, mode, round: mini?.id ?? round, v: mini?.version, turnId: drawing?.id };
  };
  const act = (action, input = token()) => room.actions[action](input);
  assert.equal(act('settings', { mode, totalRounds: 1, anonymous: true }).ok, true);
  if (start) assert.equal(act('next').ok, true);
  return { room, host, guests, state, snapshots: host.snapshots, token, act };
}

test('draw starts after the rule and advances without a host, skipping an offline artist', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const { host, guests, state, act } = setupRoom(t, 'draw');
  const { drawRoute, drawing } = state();
  const player = id => guests.find(guest => guest.state().selfId === id);
  const first = player(drawRoute[0].id);
  assert.equal(first.state().phase, 'draw-intro');
  assert.equal(drawing.artist, drawRoute[0].id);
  assert.equal(first.state().secretWord, undefined);
  host.close();
  player(drawRoute[1].id).close();
  t.mock.timers.tick(3999);
  assert.equal(first.state().phase, 'draw-intro');
  t.mock.timers.tick(1);
  const duration = first.state().durationMs;
  assert.equal(first.state().remainingMs, duration);
  const guesser = player(drawRoute[2].id);
  const answer = act('guess', { pid: guesser.pid, turnId: drawing.id, text: first.state().secretWord });
  assert.equal(answer.gain, 300);
  t.mock.timers.tick(duration);
  assert.equal(first.state().phase, 'draw-result');
  t.mock.timers.tick(4999);
  assert.equal(first.state().drawing.id, drawing.id);
  t.mock.timers.tick(1);
  assert.equal(first.state().phase, 'draw');
  assert.equal(first.state().drawing.artist, drawRoute[2].id);
  assert.deepEqual(first.state().drawing.skipped, [drawRoute[1].id]);
  t.mock.timers.tick(duration);
  t.mock.timers.tick(5000);
  assert.equal(first.state().drawing.artist, drawRoute[3].id);
  t.mock.timers.tick(duration);
  t.mock.timers.tick(5000);
  assert.equal(first.state().phase, 'final');
  assert.equal(first.state().standings.length, guests.length);
  assert.deepEqual(first.state().standings.slice(0, 2).map(entry => entry.id), [drawRoute[2].id, drawRoute[0].id]);
  assert.equal(first.state().players.find(entry => entry.id === drawRoute[2].id).score, 300);
  assert.equal(first.state().players.find(entry => entry.id === drawRoute[0].id).score, 30);
});

test('draw deduplicates correct guesses and races between host commands and deadlines', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const { guests, state, token, act, snapshots } = setupRoom(t, 'draw', 3);
  t.mock.timers.tick(4000);
  const turn = token();
  const artist = guests.find(guest => guest.state().selfId === state().drawing.artist);
  const [first, last] = guests.filter(guest => guest !== artist);
  const answer = { turnId: turn.turnId, text: artist.state().secretWord };
  const guess = guest => act('guess', { ...answer, pid: guest.pid });
  assert.equal(guess(first).gain, 300);
  assert.equal(guess(first).correct, true);
  assert.equal(state().players.find(player => player.id === artist.state().selfId).score, 30);
  t.mock.timers.setTime(Date.now() + state().remainingMs - 1);
  assert.equal(guess(last).gain, 100);
  const result = token();
  const scores = state().players.map(player => player.score);
  act('next', turn);
  t.mock.timers.tick(1);
  assert.equal(snapshots.filter(snapshot => snapshot.phase === 'draw-result').length, 1);
  assert.deepEqual(state().players.map(player => player.score), scores);

  t.mock.timers.setTime(Date.now() + state().remainingMs);
  assert.equal(act('next', result).ok, true);
  t.mock.timers.tick(0);
  assert.equal(state().round, 2);
  const nextTurn = token();
  act('next', { ...nextTurn, turnId: turn.turnId });
  assert.equal(state().phase, 'draw');
  assert.ok(guess(first).error);
  assert.deepEqual(state().players.map(player => player.score), scores);
  t.mock.timers.setTime(Date.now() + state().remainingMs);
  const secondGuesser = guests.find(guest => guest.state().selfId !== state().drawing.artist);
  const secondArtist = guests.find(guest => guest !== secondGuesser && guest.state().secretWord);
  assert.ok(act('guess', { pid: secondGuesser.pid, turnId: nextTurn.turnId, text: secondArtist.state().secretWord }).error);
  t.mock.timers.tick(0);
  const secondResult = token();
  t.mock.timers.tick(5000);
  act('next', secondResult);
  assert.equal(state().round, 3);
  assert.equal(state().phase, 'draw');
  t.mock.timers.tick(state().remainingMs);
  assert.equal(state().phase, 'draw-result');
  assert.deepEqual(state().players.map(player => player.score), scores);
  assert.equal(act('lobby').ok, true);
  t.mock.timers.tick(5000);
  assert.equal(state().phase, 'lobby');
});

test('draw restores the current role, accepted ink, score and original deadline on SSE reconnect', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const { room, guests, state, act } = setupRoom(t, 'draw');
  t.mock.timers.tick(4000);
  const { durationMs, drawing: { id, artist } } = state();
  const painter = guests.find(guest => guest.state().selfId === artist);
  const guesser = guests.find(guest => guest !== painter);
  const word = painter.state().secretWord;
  assert.ok(word);
  const segments = [[0, 11, 100, 200, 150, 250]];
  const stroke = { pid: painter.pid, turnId: id, inkSession: painter.state().inkSession };
  assert.equal(act('ink', { ...stroke, segments }).ok, true);
  t.mock.timers.tick(4000);
  const answer = act('guess', { pid: guesser.pid, turnId: id, text: word });
  assert.equal(answer.correct, true);
  painter.close();
  guesser.close();
  t.mock.timers.tick(3000);
  const restoredPainter = connect(room, painter.pid);
  const restoredGuesser = connect(room, guesser.pid);
  for (const restored of [restoredPainter, restoredGuesser]) {
    assert.equal(restored.state().drawing.id, id);
    assert.equal(restored.state().drawing.artist, artist);
    assert.equal(restored.state().drawing.word, null);
    assert.deepEqual(restored.state().drawing.solved, [restoredGuesser.state().selfId]);
    assert.equal(restored.state().remainingMs, durationMs - 7000);
    assert.deepEqual(restored.ink, [{ id, reset: true, segments }]);
    assert.equal(restored.state().players.find(player => player.id === artist).score, 30);
    assert.equal(restored.state().players.find(player => player.id === restoredGuesser.state().selfId).score, answer.gain);
  }
  assert.equal(restoredPainter.state().secretWord, word);
  assert.equal(restoredGuesser.state().secretWord, undefined);
  assert.equal(state().secretWord, undefined);
  assert.ok(act('ink', { ...stroke, clear: true }).error);
  assert.equal(restoredPainter.ink.length, 1);
  assert.equal(act('ink', { ...stroke, inkSession: restoredPainter.state().inkSession, segments }).ok, true);
  restoredPainter.close();
  restoredGuesser.close();
  t.mock.timers.tick(durationMs - 7000);
  t.mock.timers.tick(5000);
  const later = connect(room, painter.pid);
  assert.equal(later.state().phase, 'draw');
  assert.notEqual(later.state().drawing.id, id);
  assert.equal(later.state().secretWord, undefined);
  assert.deepEqual(later.ink, [{ id: later.state().drawing.id, reset: true, segments: [] }]);
  assert.deepEqual(later.state().drawing.solved, []);
});

test('draw shows distinct wrong guesses to the host before revealing the word and points', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const { room, guests, state, token, act } = setupRoom(t, 'draw');
  const host = connect(room, undefined, { cookie: `kto_host_${code}=${room.hostKey}` });
  t.mock.timers.tick(4000);
  const turn = token();
  const artist = guests.find(guest => guest.state().secretWord);
  const [first, second] = guests.filter(guest => guest !== artist);
  const word = artist.state().secretWord;
  const guess = (guest, text) => act('guess', { pid: guest.pid, turnId: turn.turnId, text });
  assert.equal(guess(first, '  летающая кастрюля  ').correct, false);
  assert.equal(guess(second, 'Летающая кастрюля').correct, false);
  t.mock.timers.tick(450);
  assert.equal(guess(second, 'космический тостер').correct, false);
  assert.equal(host.state().drawTeasers, undefined);
  assert.equal(state().drawTeasers, undefined);
  t.mock.timers.tick(450);
  assert.equal(guess(first, word).correct, true);
  act('next', turn);
  assert.deepEqual(host.state().drawTeasers, [
    { id: first.state().selfId, text: 'летающая кастрюля' },
    { id: second.state().selfId, text: 'космический тостер' },
  ]);
  assert.equal(second.state().drawTeasers, undefined);
  assert.equal(state().drawTeasers, undefined);
  assert.equal(second.state().drawing.word, null);
  t.mock.timers.tick(2199);
  const reconnected = connect(room, second.pid);
  assert.equal(reconnected.state().drawing.word, null);
  reconnected.close();
  t.mock.timers.tick(1);
  assert.equal(second.state().drawing.word, word);
  assert.equal(second.state().drawing.showPoints, false);
  assert.equal(host.state().drawTeasers, undefined);
  t.mock.timers.tick(2000);
  assert.equal(second.state().drawing.showPoints, true);
  t.mock.timers.tick(800);
  assert.equal(state().phase, 'draw');
  assert.equal(state().drawTeasers, undefined);
});

test('telephone introduces the queue without leaking material, then restores timed turns', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const { room, guests, state, token, act } = setupRoom(t, 'telephone', 3);
  assert.equal(state().telephone.phase, 'intro');
  assert.equal(state().telephone.remainingMs, 4000);
  assert.ok(guests.every(guest => !guest.state().telephoneMine.turn && !guest.state().telephoneMine.previous));
  assert.equal(state().telephone.chains[0].reveal, null);
  t.mock.timers.tick(3999);
  assert.equal(state().telephone.phase, 'intro');
  t.mock.timers.tick(1);
  assert.equal(state().telephone.chains[0].remainingMs, 20000);
  const first = guests.find(guest => guest.state().telephoneMine.turn);
  assert.ok(first.state().telephoneMine.previous.content.ru);
  assert.ok(guests.filter(guest => guest !== first).every(guest => !guest.state().telephoneMine.previous));
  t.mock.timers.tick(7000);
  assert.equal(connect(room, first.pid).state().telephone.chains[0].remainingMs, 13000);
  const { chain, v } = first.state().telephoneMine;
  const paths = [[[0, 0], [1, 1]]];
  const answer = { ...token(), pid: first.pid, chain, v, actionId: randomUUID(), paths };
  assert.equal(act('telephoneSubmit', answer).ok, true);
  assert.equal(act('telephoneSubmit', answer).ok, true);
  assert.equal(connect(room, first.pid).state().telephoneMine.outcome, 'accepted');
  assert.equal(state().telephone.chains[0].remainingMs, 12000);
  const second = guests.find(guest => guest.state().telephoneMine.turn);
  assert.deepEqual(second.state().telephoneMine.previous.content, paths);
  assert.equal(first.state().telephoneMine.previous, null);
});

test('telephone counts one reaction per player on the current step and restores it on reconnect', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const { room, guests, state, token, act } = setupRoom(t, 'telephone');
  t.mock.timers.tick(4000);
  while (state().telephone.phase === 'play') assert.equal(act('telephoneAdvance').ok, true);
  assert.equal(act('telephoneReact', { ...token(), pid: guests[0].pid }).status, 409);
  t.mock.timers.tick(state().telephone.frame.remainingMs);

  const [first, second, observer] = guests;
  const step = token();
  const before = state().telephone.frame;
  const react = (pid, command = step) => act('telephoneReact', { ...command, pid });
  assert.equal(react(randomUUID()).status, 403);
  assert.equal(react(first.pid, { ...step, round: randomUUID() }).status, 409);
  assert.equal(react(first.pid).ok, true);
  assert.equal(react(second.pid).ok, true);
  assert.equal(react(first.pid).ok, true);
  assert.equal(react(second.pid).ok, true);
  assert.deepEqual(token(), step);
  assert.deepEqual(state().telephone.frame, { ...before, reactionCount: 2 });
  const refreshedHost = connect(room);
  assert.equal(refreshedHost.state().telephone.frame.reactionCount, 2);
  assert.equal(refreshedHost.state().telephoneMine, undefined);
  assert.equal(refreshedHost.state().telephone.chains[0].reveal.steps.length, 1);
  assert.equal(refreshedHost.state().telephone.chains[1].reveal, null);

  first.close();
  const refreshedPhone = connect(room, first.pid);
  assert.deepEqual(refreshedPhone.state().telephone.frame, refreshedHost.state().telephone.frame);
  assert.equal(refreshedPhone.state().telephoneMine.reacted, true);
  assert.equal(second.state().telephoneMine.reacted, true);
  assert.equal(observer.state().telephoneMine.reacted, false);

  t.mock.timers.setTime(Date.now() + before.remainingMs);
  assert.equal(act('telephoneAdvance', step).ok, true);
  t.mock.timers.tick(0);
  assert.equal(state().telephone.frame.opened, before.opened + 1);
  assert.equal(state().telephone.version, step.v + 1);
  assert.equal(state().telephone.frame.reactionCount, 0);
  assert.equal(refreshedPhone.state().telephoneMine.reacted, false);
  assert.equal(react(observer.pid).status, 409);
  assert.equal(state().telephone.frame.reactionCount, 0);
});

test('telephone runs the reveal automatically and deduplicates timer and click in either order', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const { room, guests, state, token, act } = setupRoom(t, 'telephone', 5);
  const frame = () => state().telephone.frame;
  const submit = (guest, fields) => {
    const { chain, v } = guest.state().telephoneMine;
    return act('telephoneSubmit', { ...token(), pid: guest.pid, chain, v, actionId: randomUUID(), ...fields });
  };
  t.mock.timers.tick(4000);
  const [firstChain] = state().telephone.chains;
  assert.equal(submit(guests.find(guest => guest.state().telephoneMine.turn && guest.state().telephoneMine.chain === firstChain.id), { paths: [[[0, 0], [1, 1]]] }).ok, true);
  for (let pass = 0; pass < 3; pass++) {
    for (const guest of guests.filter(guest => guest.state().telephoneMine.turn)) {
      assert.equal(submit(guest, { skip: true }).ok, true);
    }
  }
  assert.equal(frame().kind, 'prompt');
  assert.equal(frame().remainingMs, 2000);
  assert.equal(state().telephone.chains[1].reveal, null);
  assert.deepEqual(state().telephone.chains[0].reveal.steps, []);
  const first = token();
  t.mock.timers.tick(1999);
  assert.equal(frame().kind, 'prompt');
  t.mock.timers.tick(1);
  assert.equal(act('telephoneAdvance', first).status, 409);
  assert.equal(frame().kind, 'step');
  assert.equal(frame().remainingMs, 3000);
  assert.equal(state().telephone.chains[0].reveal.steps.length, 1);
  assert.equal(state().telephone.chains[0].reveal.comparison, undefined);
  assert.deepEqual(connect(room, guests[0].pid).state().telephone.frame, frame());

  const click = token();
  t.mock.timers.setTime(Date.now() + 3000);
  assert.equal(act('telephoneAdvance', click).ok, true);
  assert.equal(act('telephoneAdvance', click).status, 409);
  t.mock.timers.tick(0);
  assert.equal(state().telephone.chains[0].reveal.steps.length, 2);
  t.mock.timers.tick(3000);
  assert.equal(state().telephone.chains[0].reveal.steps.length, 3);
  t.mock.timers.tick(3000);
  assert.equal(frame().kind, 'compare');
  assert.equal(frame().remainingMs, 8000);
  assert.deepEqual(state().telephone.chains[0].reveal.comparison, { last: 0, fallback: true });
  const firstComparison = token();
  t.mock.timers.tick(7999);
  assert.equal(frame().kind, 'compare');
  t.mock.timers.tick(1);
  assert.equal(act('telephoneAdvance', firstComparison).status, 409);
  assert.equal(frame().kind, 'between');
  assert.equal(state().telephone.chains[1].reveal, null);
  assert.ok(frame().remainingMs <= 2000);
  t.mock.timers.tick(frame().remainingMs);
  assert.equal(frame().chain, 1);
  for (const kind of ['prompt', 'step', 'step']) {
    assert.equal(frame().kind, kind);
    t.mock.timers.tick(frame().remainingMs);
  }
  assert.equal(frame().kind, 'compare');
  assert.equal(frame().remainingMs, 8000);
  const finalComparison = token();
  t.mock.timers.setTime(Date.now() + frame().remainingMs);
  assert.equal(act('telephoneAdvance', finalComparison).ok, true);
  const resultVersion = state().telephone.version;
  t.mock.timers.tick(0);
  assert.equal(act('telephoneAdvance', finalComparison).status, 409);
  assert.equal(state().telephone.version, resultVersion);
  assert.equal(state().telephone.phase, 'result');
  assert.deepEqual(state().telephone.chains[1].reveal.comparison, { last: -1, fallback: true });

  assert.equal(act('telephoneNext').ok, true);
  t.mock.timers.tick(4000);
  for (let pass = 0; pass < 3; pass++) assert.equal(act('telephoneAdvance').ok, true);
  while (state().telephone.phase === 'reveal') assert.equal(act('telephoneAdvance').ok, true);
  assert.equal(act('telephoneNext').ok, true);
  const newRound = state().telephone.id;
  t.mock.timers.tick(3999);
  assert.equal(state().telephone.id, newRound);
  assert.equal(state().telephone.phase, 'intro');
  t.mock.timers.tick(1);
  assert.equal(state().telephone.phase, 'play');
  t.mock.timers.tick(2500);
  assert.equal(state().telephone.id, newRound);
  assert.equal(state().telephone.phase, 'play');
  assert.deepEqual(state().telephone.chains.map(chain => chain.done), [0, 0]);
});

test('telephone deals all five original prompts per cycle without matching parallel chains', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const { guests, state, act } = setupRoom(t, 'telephone');
  const dealt = [];
  for (let round = 0; round < 5; round++) {
    t.mock.timers.tick(4000);
    const pair = guests.filter(guest => guest.state().telephoneMine.turn)
      .sort((a, b) => state().telephone.chains.findIndex(chain => chain.id === a.state().telephoneMine.chain) -
        state().telephone.chains.findIndex(chain => chain.id === b.state().telephoneMine.chain))
      .map(guest => guest.state().telephoneMine.previous.content);
    assert.equal(pair.length, 2);
    assert.notEqual(pair[0].ru, pair[1].ru);
    for (const prompt of pair) assert.ok(['ru', 'en', 'kk'].every(locale => prompt[locale]?.length > 10));
    dealt.push(...pair.map(prompt => prompt.ru));
    while (state().telephone.phase !== 'result') assert.equal(act('telephoneAdvance').ok, true);
    assert.equal(act('telephoneNext').ok, true);
  }
  const original = ['Пингвин сушит варежки феном', 'Краб выгуливает чайник на поводке', 'Почтальон вручает письмо снеговику', 'Дворник метёт луну шваброй', 'Улитка везёт торт на самокате'].sort();
  assert.deepEqual(dealt.slice(0, 5).sort(), original);
  assert.deepEqual(dealt.slice(5).sort(), original);
});

test('telephone starts and replays with 3–10 connected players', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const { room, guests, state, token, act } = setupRoom(t, 'telephone', 11, false);
  const join = () => {
    const guest = connect(room, randomUUID());
    assert.equal(act('join', { pid: guest.pid, name: 'Поздний гость' }).ok, true);
    return guest;
  };
  const finish = () => {
    t.mock.timers.tick(4000);
    while (state().telephone.phase !== 'result') assert.equal(act('telephoneAdvance').ok, true);
  };
  assert.equal(state().lobbyStart.reason, 'playersLimit');
  assert.match(act('next').error, /3–10/);
  assert.equal(state().phase, 'lobby');
  guests[10].close();
  assert.equal(state().lobbyStart.reason, null);
  assert.equal(act('next').ok, true);
  assert.equal(state().telephone.chains.reduce((sum, chain) => sum + chain.total, 0), 10);

  const order = state().telephone.chains.flatMap(chain => chain.queue.map(person => person.id));
  finish();
  assert.equal(act('telephoneNext').ok, true);
  const replayOrder = state().telephone.chains.flatMap(chain => chain.queue.map(person => person.id));
  assert.deepEqual([...replayOrder].sort(), [...order].sort());
  assert.notDeepEqual(replayOrder, order);

  finish();
  const result = token();
  const late = join();
  assert.match(act('telephoneNext', result).error, /3–10/);
  assert.equal(state().telephone.phase, 'result');
  guests.slice(2, 10).forEach(guest => guest.close());
  late.close();
  assert.match(act('telephoneNext', result).error, /3–10/);
  assert.equal(state().telephone.phase, 'result');
  const returned = connect(room, late.pid);
  assert.equal(act('telephoneNext', result).ok, true);
  assert.equal(state().telephone.chains[0].total, 3);
  assert.equal(returned.state().telephoneMine.audience, false);
  assert.equal(act('telephoneNext', result).status, 409);

  finish();
  assert.equal(act('lobby').ok, true);
  returned.close();
  assert.equal(state().lobbyStart.reason, 'playersNeed');
  assert.match(act('next').error, /3–10/);
  assert.equal(state().phase, 'lobby');
});

for (let size = 3; size <= 10; size++) {
  test('telephone assigns one turn to each of ' + size + ' players', t => {
    t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
    const { guests, state, token, act } = setupRoom(t, 'telephone', size);
    t.mock.timers.tick(4000);
    const { chains } = state().telephone;
    assert.equal(chains.length, size === 3 ? 1 : 2);
    assert.deepEqual(chains.map(chain => chain.total), size === 3 ? [3] : [Math.ceil(size / 2), Math.floor(size / 2)]);
    const seen = new Set();
    for (let step = 0; step < chains[0].total; step++) {
      const current = guests.filter(guest => guest.state().telephoneMine.turn);
      assert.equal(current.length, chains.filter(chain => chain.total > step).length);
      assert.ok(state().telephone.chains.every(chain => chain.reveal === null));
      for (const guest of guests.filter(guest => !current.includes(guest))) {
        assert.equal(guest.state().telephoneMine.previous, null);
      }
      for (const guest of current) {
        assert.ok(!seen.has(guest.pid));
        seen.add(guest.pid);
        const { chain, v, kind } = guest.state().telephoneMine;
        assert.equal(kind, step % 2 ? 'text' : 'draw');
        assert.equal(act('telephoneSubmit', {
          ...token(), pid: guest.pid, chain, v, actionId: randomUUID(),
          paths: [[[0, 0], [1, 1]]], text: 'Кот',
        }).ok, true);
      }
    }
    assert.equal(seen.size, size);
    assert.equal(state().telephone.phase, 'reveal');
  });
}

test('telephone rejects invalid submissions and resolves one transition at the deadline', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const { room, guests, state, snapshots, token, act } = setupRoom(t, 'telephone', 3);
  t.mock.timers.tick(4000);
  const submit = () => {
    const guest = guests.find(item => item.state().telephoneMine.turn);
    const { chain, v } = guest.state().telephoneMine;
    return { ...token(), pid: guest.pid, chain, v, actionId: randomUUID(), paths: [[[0, 0], [1, 1]]], text: 'Кот' };
  };
  const first = submit();
  const count = snapshots.length;
  assert.equal(act('telephoneSubmit', { ...first, pid: guests.find(guest => guest.pid !== first.pid).pid }).status, 403);
  assert.equal(act('telephoneSubmit', { ...first, v: first.v - 1 }).status, 409);
  assert.equal(snapshots.length, count);
  assert.deepEqual(act('telephoneSubmit', first), { ok: true });
  assert.deepEqual(act('telephoneSubmit', first), { ok: true });
  assert.equal(snapshots.length, count + 1);
  const accepted = connect(room, first.pid);
  assert.equal(accepted.state().telephoneMine.outcome, 'accepted');

  const second = submit();
  t.mock.timers.tick(state().telephone.chains[0].remainingMs - 1);
  assert.equal(act('telephoneSubmit', second).ok, true);
  t.mock.timers.tick(1);
  assert.equal(state().telephone.chains[0].done, 2);

  const third = submit();
  const hostCommand = token();
  const beforeDeadline = snapshots.length;
  t.mock.timers.setTime(Date.now() + state().telephone.chains[0].remainingMs - 1);
  assert.equal(act('telephoneSubmit', third).status, 409);
  assert.equal(act('telephoneAdvance', hostCommand).status, 409);
  assert.equal(snapshots.length, beforeDeadline);
  t.mock.timers.tick(0);
  assert.equal(snapshots.length, beforeDeadline + 1);
  assert.equal(state().telephone.phase, 'reveal');
  assert.equal(state().telephone.chains[0].done, 3);
  assert.equal(guests.find(guest => guest.pid === third.pid).state().telephoneMine.outcome, 'expired');
  assert.equal(act('telephoneAdvance', hostCommand).status, 409);
  assert.equal(act('telephoneSubmit', third).status, 409);
  assert.deepEqual(act('telephoneSubmit', second), { ok: true });
  assert.equal(snapshots.length, beforeDeadline + 1);
});

test('telephone host advances once per snapshot, including the transition to reveal', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const { guests, state, snapshots, token, act } = setupRoom(t, 'telephone', 5);
  t.mock.timers.tick(4000);
  assert.deepEqual(state().telephone.chains.map(chain => chain.done), [0, 0]);
  const firstDeadline = Date.now() + state().telephone.chains[0].remainingMs;
  t.mock.timers.tick(9000);
  for (const [phase, steps] of [['play', [1, 1]], ['play', [2, 2]], ['reveal', [3, 2]]]) {
    const command = token();
    const count = snapshots.length;
    const before = state().telephone;
    const ownTurns = guests.map(guest => guest.state().telephoneMine);
    assert.equal(act('telephoneAdvance', command).ok, true);
    const after = state().telephone;
    const turns = guests.map(guest => guest.state().telephoneMine);
    assert.equal(act('telephoneAdvance', command).status, 409);
    assert.equal(snapshots.length, count + 1);
    assert.equal(after.phase, phase);
    assert.deepEqual(after.chains.map(chain => chain.done), steps);
    assert.notEqual(after.version, before.version);
    for (const [index, turn] of turns.entries()) {
      const previous = ownTurns[index];
      const chain = after.chains.find(item => item.id === turn.chain);
      assert.equal(turn.step, chain.done);
      assert.equal(turn.v, previous.v + chain.done - previous.step);
    }
    assert.deepEqual(state().telephone, after);
    assert.deepEqual(guests.map(guest => guest.state().telephoneMine), turns);
    if (steps[0] === 1) {
      t.mock.timers.tick(firstDeadline - Date.now());
      assert.equal(snapshots.length, count + 1);
      assert.deepEqual(state().telephone, after);
      assert.deepEqual(guests.map(guest => guest.state().telephoneMine), turns);
    }
  }
});

test('telephone keeps both new turns when the host command arrives after both timers', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const { guests, state, snapshots, token, act } = setupRoom(t, 'telephone');
  t.mock.timers.tick(4000);
  const command = token();
  const firstPlayers = guests.filter(guest => guest.state().telephoneMine.turn);
  t.mock.timers.tick(state().telephone.chains[0].remainingMs);

  const count = snapshots.length;
  assert.equal(act('telephoneAdvance', command).status, 409);
  assert.equal(snapshots.length, count);
  assert.equal(state().telephone.phase, 'play');
  assert.deepEqual(state().telephone.chains.map(chain => chain.done), [1, 1]);
  const nextPlayers = guests.filter(guest => guest.state().telephoneMine.turn);
  assert.equal(nextPlayers.length, 2);
  assert.ok(nextPlayers.every(guest => !firstPlayers.includes(guest)));
  for (const guest of nextPlayers) {
    const { chain, v, kind } = guest.state().telephoneMine;
    assert.equal(kind, 'text');
    assert.equal(act('telephoneSubmit', { pid: guest.pid, round: command.round, chain, v, actionId: randomUUID(), text: 'Кот' }).ok, true);
  }
  assert.equal(state().telephone.phase, 'reveal');
  assert.deepEqual(state().telephone.chains.map(chain => chain.done), [2, 2]);
});

test('telephone rejects a stale host advance after an answer or a timer changes one chain', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const { guests, state, snapshots, token, act } = setupRoom(t, 'telephone');
  t.mock.timers.tick(4000);
  const assertStale = command => {
    const count = snapshots.length;
    const before = state().telephone;
    const turns = guests.map(guest => guest.state().telephoneMine);
    assert.equal(act('telephoneAdvance', command).status, 409);
    assert.equal(snapshots.length, count);
    assert.deepEqual(state().telephone, before);
    assert.deepEqual(guests.map(guest => guest.state().telephoneMine), turns);
  };
  const first = token();
  const guest = guests.find(guest => guest.state().telephoneMine.turn);
  const { chain, v } = guest.state().telephoneMine;
  t.mock.timers.tick(100);
  assert.equal(act('telephoneSubmit', { pid: guest.pid, round: first.round, chain, v, actionId: randomUUID(), paths: [[[0, 0], [1, 1]]] }).ok, true);
  assert.equal(state().telephone.chains.find(item => item.id === chain).done, 1);
  assertStale(first);

  const second = token();
  t.mock.timers.tick(12000);
  assert.equal(state().telephone.chains.find(item => item.id === chain).done, 2);
  assert.equal(state().telephone.chains.find(item => item.id !== chain).done, 0);
  assertStale(second);
});

test('telephone rejects a host advance when a deadline has passed and its timer has yet to run', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const { guests, state, snapshots, token, act } = setupRoom(t, 'telephone');
  t.mock.timers.tick(4000);
  const command = token();
  const count = snapshots.length;
  const stepMs = state().telephone.chains[0].remainingMs;
  t.mock.timers.setTime(Date.now() + stepMs);
  assert.equal(act('telephoneAdvance', command).status, 409);
  assert.equal(snapshots.length, count);
  assert.deepEqual(state().telephone.chains.map(chain => chain.done), [0, 0]);

  t.mock.timers.tick(0);
  assert.equal(state().telephone.phase, 'play');
  assert.deepEqual(state().telephone.chains.map(chain => chain.done), [1, 1]);
  assert.deepEqual(state().telephone.chains.map(chain => chain.remainingMs), [12000, 12000]);
  const nextPlayers = guests.filter(guest => guest.state().telephoneMine.turn);
  assert.equal(nextPlayers.length, 2);
  assert.ok(nextPlayers.every(guest => guest.state().telephoneMine.kind === 'text'));
});

test('telephone saves the last answer and rejects the old host command during reveal', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const { guests, state, snapshots, token, act } = setupRoom(t, 'telephone');
  t.mock.timers.tick(4000);
  assert.equal(act('telephoneAdvance').ok, true);
  const nextPlayers = guests.filter(guest => guest.state().telephoneMine.turn);
  assert.equal(nextPlayers.length, 2);
  const [first, last] = nextPlayers.map(guest => {
    const { chain, v } = guest.state().telephoneMine;
    return { pid: guest.pid, round: token().round, chain, v, actionId: randomUUID() };
  });
  assert.equal(act('telephoneSubmit', { ...first, text: 'Кот' }).ok, true);
  assert.equal(state().telephone.phase, 'play');
  const command = token();
  const count = snapshots.length;
  const text = 'Кот чинит ракету';
  assert.equal(act('telephoneSubmit', { ...last, text }).ok, true);
  assert.equal(snapshots.length, count + 1);
  const opening = state().telephone;
  assert.equal(opening.phase, 'reveal');
  assert.deepEqual(opening.chains.map(chain => chain.done), [2, 2]);
  assert.deepEqual(opening.chains[0].reveal.steps, []);
  assert.equal(act('telephoneAdvance', command).status, 409);
  assert.equal(snapshots.length, count + 1);
  assert.deepEqual(state().telephone, opening);

  while (state().telephone.phase === 'reveal') assert.equal(act('telephoneAdvance').ok, true);
  assert.equal(state().telephone.phase, 'result');
  const completedChain = state().telephone.chains.find(chain => chain.id === last.chain);
  assert.equal(completedChain.reveal.steps.at(-1).content, text);
});

for (const mode of ['vote', 'draw']) {
  test(mode + ' replays once after the last reveal and keeps the room', t => {
    if (mode === 'draw') t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
    const { room, guests, state, token, act } = setupRoom(t, mode);
    const firstPhase = state().phase;
    const firstCommand = token();
    if (mode === 'draw') t.mock.timers.tick(4000);
    for (let round = 1; round <= state().totalRounds; round++) {
      assert.equal(act('next').ok, true);
      assert.equal(state().phase, mode === 'vote' ? 'reveal' : 'draw-result');
      assert.equal(state().standings, undefined);
      if (mode === 'vote') assert.equal(state().results.winners.length, 0);
      else assert.equal(state().drawing.solved.length, 0);
      assert.equal(act('next').ok, true);
    }
    assert.equal(state().phase, 'final');
    assert.ok(state().standings.every(player => player.place === null));

    const final = token();
    const joinUrl = state().joinUrl;
    const ids = guests.map(guest => guest.state().selfId);
    guests[0].close();
    assert.equal(act('next', final).ok, true);
    assert.equal(state().phase, firstPhase);
    assert.equal(state().round, 1);
    assert.equal(state().anonymous, true);
    act('next', final);
    act('next', firstCommand);
    act('lobby', final);
    assert.equal(state().phase, firstPhase);
    assert.equal(state().round, 1);
    assert.equal(connect(room, guests[0].pid).state().selfId, ids[0]);

    if (mode === 'draw') t.mock.timers.tick(4000);
    for (let round = 1; round <= state().totalRounds; round++) {
      act('next');
      act('next');
    }
    assert.equal(state().phase, 'final');
    assert.equal(act('lobby').ok, true);
    assert.equal(state().phase, 'lobby');
    assert.equal(state().joinUrl, joinUrl);
    assert.deepEqual(state().players.map(player => player.id), ids);
  });
}

for (const [mode, phases] of [
  ['telephone', ['intro', 'play']],
  ['duel', ['volunteer', 'compose', 'review', 'vote']],
  ['fake', ['write', 'review', 'vote']],
]) {
  test(mode + ' finishes its reveal before replay and ignores stale final commands', t => {
    if (mode === 'telephone') t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
    const { room, guests, state, token, act } = setupRoom(t, mode);
    const advance = mode + 'Advance';
    const next = mode + 'Next';
    const finish = () => {
      for (const phase of phases) {
        assert.equal(state()[mode].phase, phase);
        assert.ok(act(next).error);
        if (mode === 'telephone' && phase === 'intro') {
          t.mock.timers.tick(4000);
          continue;
        }
        if (mode === 'duel' && phase === 'volunteer') {
          for (const guest of guests.slice(0, 2)) {
            assert.equal(act('duelVolunteer', { ...token(), pid: guest.pid, actionId: randomUUID() }).ok, true);
          }
        }
        assert.equal(act(advance).ok, true);
      }
      if (mode === 'telephone') {
        const { chains } = state().telephone;
        for (let turn = 1; turn < Math.max(...chains.map(chain => chain.total)); turn++) {
          assert.equal(act(advance).ok, true);
        }
        while (state().telephone.phase === 'reveal') {
          const before = state().telephone.chains;
          assert.ok(act(next).error);
          assert.equal(act(advance).ok, true);
          if (state().telephone.phase === 'result') {
            for (const chain of before) {
              assert.equal(chain.reveal.steps.length, chain.total);
              assert.ok(chain.reveal.steps.every(step => step.content === null));
            }
          }
        }
      }
      assert.equal(state()[mode].phase, 'result');
      if (mode === 'duel') assert.equal(state().duel.result.winners.length, 0);
      if (mode === 'fake') assert.deepEqual(state().fake.result.gained, {});
    };
    finish();
    const final = token();
    const ids = guests.map(guest => guest.state().selfId);
    const joinUrl = state().joinUrl;
    assert.equal(act(next, final).ok, true);
    assert.ok(act(next, final).error);
    assert.ok(act(advance, final).error);
    act('lobby', final);
    assert.equal(state()[mode]?.phase, phases[0]);
    assert.equal(state()[mode].number, 2);
    finish();
    assert.equal(act('lobby').ok, true);
    assert.equal(state().phase, 'lobby');
    assert.equal(state().joinUrl, joinUrl);
    assert.deepEqual(guests.map(guest => guest.state().selfId), ids);
  });
}

test('vote standings keep an equal first place in an anonymous game', t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1000 });
  const { guests, state, act } = setupRoom(t, 'vote');
  const ids = guests.map(guest => guest.state().selfId);
  for (const [index, guest] of guests.entries()) {
    assert.equal(act('vote', { pid: guest.pid, target: ids[index % 2], round: 1 }).ok, true);
  }
  assert.equal(act('next').ok, true);
  assert.deepEqual(state().results.winners, ids.slice(0, 2));
  assert.ok(state().results.bars.every(bar => bar.voters.length === 0));
  assert.equal(act('next').ok, true);
  assert.deepEqual(state().standings.map(player => player.place), [1, 1, 1, 1]);
});

test('duel can tie on ready answers without naming an author', t => {
  const { guests, state, token, act } = setupRoom(t, 'duel');
  assert.equal(act('duelVolunteer', { ...token(), pid: guests[0].pid, actionId: randomUUID() }).ok, true);
  for (const phase of ['volunteer', 'compose', 'review']) {
    assert.equal(state().duel.phase, phase);
    assert.equal(act('duelAdvance').ok, true);
  }
  for (const [choice, guest] of guests.slice(1, 3).entries()) {
    assert.equal(act('duelVote', { ...token(), choice, pid: guest.pid, actionId: randomUUID() }).ok, true);
  }
  assert.equal(act('duelAdvance').ok, true);
  assert.deepEqual(state().duel.result.winners, [0, 1]);
  assert.ok(state().duel.entries.every(entry => entry.author === null));
});

function phone(t, room, locale, { confirmRoom = true } = {}) {
  const elements = new Map();
  const storage = new Map();
  const requests = [];
  const documentElement = { dataset: {}, toggleAttribute() {} };
  const location = { search: '?room=' + code };
  const sources = [];
  const inkEvents = [];
  const node = () => ({
    value: '', textContent: '', children: [], style: { setProperty() {} },
    classList: { add() {}, toggle() {} }, append() {}, replaceChildren() {}, setAttribute() {}, removeAttribute() {}, focus() {},
  });
  const element = id => {
    if (!elements.has(id)) {
      const nodeForId = node();
      const label = node();
      nodeForId.querySelector = () => label;
      elements.set(id, nodeForId);
    }
    return elements.get(id);
  };
  class FakeEventSource extends EventTarget {
    constructor(url) {
      super();
      this.params = new URL(url, 'http://localhost').searchParams;
      this.connection = connect(room, this.params.get('pid'));
      sources.push(this);
    }
    emit(type, data) {
      const event = new MessageEvent(type, { data });
      this['on' + type]?.(event);
      this.dispatchEvent(event);
    }
    refresh() { this.emit('message', JSON.stringify(this.connection.state())); }
    close() {
      if (this.closed) return;
      this.closed = true;
      this.connection.close();
    }
    disconnect() {
      this.close();
      this.emit('error');
    }
  }
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const mini = { initPhone() {} };
  runInNewContext(playScript, {
    playerLocale: locale, location, URLSearchParams, crypto: { randomUUID },
    document: { documentElement, getElementById: element, querySelector: element, querySelectorAll: () => [], createElement: node },
    localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    EventSource: FakeEventSource, EventTarget, MessageEvent,
    setInterval() {}, Sketch: {
      board(canvas, events) {
        events.addEventListener('ink', event => inkEvents.push(event.data));
        return { select() {} };
      },
      clock() {}, colors: [],
    },
    DubPhone: { init() {}, leave() {} }, AvatarArt: { avatarSvg() {}, avatarTitle() {} },
    CrowdUi: mini, QuizUi: mini, DuelUi: mini, FakeUi: mini, TelephoneUi: mini, DictationUi: mini,
    ShowUi: mini, ImpostorUi: mini, TowerUi: mini, MonsterUi: mini,
    AbortController, innerHeight: 640, window: { setTimeout, clearTimeout, addEventListener() {} },
    fetch(url, { body, signal }) {
      assert.equal(url, './api/join');
      const request = JSON.parse(body);
      requests.push(request);
      return new Promise((resolve, reject) => {
        request.respond = (result, ok = true) => resolve({ ok, json: async () => result });
        signal?.addEventListener('abort', () => reject(signal.reason), { once: true });
      });
    },
  });
  const refresh = () => sources.at(-1).refresh();
  if (confirmRoom) refresh();
  element('name').value = 'Guest';
  return {
    element, storage, requests, refresh, documentElement, sources, inkEvents, location,
    submit: () => element('joinForm').onsubmit({ preventDefault() {} }),
    submitCode: () => element('roomForm').onsubmit({ preventDefault() {} }),
  };
}

for (const locale of ['ru', 'en', 'kk']) {
  test(locale + ' join uses the server name when the POST response is lost', async t => {
    const room = createRoom(code);
    t.after(() => room.destroy());
    room.actions.join({ pid: randomUUID(), name: 'Guest' });
    const client = phone(t, room, locale);
    const joining = client.submit();
    t.mock.timers.tick(3999);
    assert.equal(client.element('joinButton').disabled, true);
    assert.equal(client.storage.get('kto.name'), undefined);
    assert.equal(room.actions.join(client.requests[0]).name, 'Guest 2');
    client.refresh();
    t.mock.timers.tick(1);
    await joining;
    assert.equal(client.documentElement.dataset.playerScreen, 'lobby');
    assert.equal(client.storage.get('kto.name'), 'Guest 2');
    assert.equal(client.element('joinError').textContent, '');
  });

  test(locale + ' join unlocks after four seconds and reuses the pid after a late join', async t => {
    const room = createRoom(code);
    t.after(() => room.destroy());
    const client = phone(t, room, locale);
    const joining = client.submit();
    t.mock.timers.tick(4000);
    await joining;
    assert.equal(client.element('joinButton').disabled, false);
    assert.ok(client.element('joinError').textContent);
    assert.equal(client.storage.get('kto.name'), undefined);
    const retry = client.submit();
    assert.equal(client.requests[1].pid, client.requests[0].pid);
    room.actions.join(client.requests[0]);
    client.refresh();
    client.requests[1].respond(room.actions.join(client.requests[1]));
    await retry;
    assert.equal(connect(room).state().players.length, 1);
    assert.equal(client.storage.get('kto.name'), 'Guest');
    assert.equal(client.element('joinError').textContent, '');
  });
}

test('a late join snapshot clears the timeout error without another request', async t => {
  const room = createRoom(code);
  t.after(() => room.destroy());
  const client = phone(t, room, 'ru');
  const joining = client.submit();
  t.mock.timers.tick(4000);
  await joining;
  assert.ok(client.element('joinError').textContent);
  room.actions.join(client.requests[0]);
  client.refresh();
  assert.equal(client.documentElement.dataset.playerScreen, 'lobby');
  assert.equal(client.storage.get('kto.name'), 'Guest');
  assert.equal(client.element('joinError').textContent, '');
  assert.equal(client.requests.length, 1);
});

test('an explicit join refusal remains visible and does not save a name', async t => {
  const room = createRoom(code);
  t.after(() => room.destroy());
  const client = phone(t, room, 'ru');
  const joining = client.submit();
  client.requests[0].respond({ error: 'Комната заполнена' }, false);
  await joining;
  assert.equal(client.element('joinError').textContent, 'Комната заполнена');
  assert.equal(client.storage.get('kto.name'), undefined);
  assert.equal(client.element('joinButton').disabled, false);
});

for (const firstPostAccepted of [true, false]) {
  test(`join recovers when SSE breaks after a POST timeout (first POST ${firstPostAccepted ? 'accepted' : 'never received'})`, async t => {
    const room = createRoom(code);
    t.after(() => room.destroy());
    const host = connect(room);
    const client = phone(t, room, 'ru');
    const [firstSource] = client.sources;
    const staleSnapshot = JSON.stringify(firstSource.connection.state());
    const joining = client.submit();
    const [firstRequest] = client.requests;
    if (firstPostAccepted) assert.equal(room.actions.join(firstRequest).ok, true);
    assert.equal(host.state().players.length, Number(firstPostAccepted));
    const originalPlayer = host.state().players[0];
    t.mock.timers.tick(3999);
    assert.equal(client.element('joinButton').disabled, true);
    t.mock.timers.tick(1);
    await joining;
    const timeoutError = client.element('joinError').textContent;
    assert.ok(timeoutError);
    firstSource.disconnect();
    assert.equal(client.element('joinButton').disabled, false);
    assert.equal(client.element('name').value, 'Guest');
    assert.equal(client.element('joinError').textContent, timeoutError);
    assert.equal(client.documentElement.dataset.playerScreen, 'join');
    assert.equal(client.storage.has('kto.name'), false);

    const retry = client.submit();
    await client.submit();
    assert.equal(client.requests.length, 2);
    const retryRequest = client.requests[1];
    assert.equal(retryRequest.pid, firstRequest.pid);
    assert.equal(client.sources.length, 2);
    const retrySource = client.sources[1];
    assert.equal(retrySource.params.get('pid'), firstRequest.pid);
    assert.equal(retrySource.params.get('room'), code);
    firstSource.emit('missing');
    firstSource.emit('ink', 'stale ink');
    retrySource.emit('ink', 'current ink');
    assert.deepEqual(client.inkEvents, ['current ink']);
    assert.equal(client.documentElement.dataset.playerScreen, 'join');
    assert.equal(client.storage.has('kto.name'), false);

    const result = room.actions.join(retryRequest);
    assert.equal(result.ok, true);
    if (firstPostAccepted) t.mock.timers.tick(4000);
    else retryRequest.respond(result);
    await retry;
    if (firstPostAccepted) assert.equal(client.element('joinError').textContent, timeoutError);

    retrySource.refresh();
    firstSource.emit('message', staleSnapshot);
    firstSource.emit('error');
    assert.equal(host.state().players.length, 1);
    const [player] = host.state().players;
    assert.equal(player.online, true);
    if (firstPostAccepted) {
      assert.equal(player.id, originalPlayer.id);
      assert.deepEqual(player.avatar, originalPlayer.avatar);
    }
    assert.equal(client.documentElement.dataset.playerScreen, 'lobby');
    assert.equal(client.element('connection').textContent, 'На связи');
    assert.equal(client.storage.get('kto.name'), 'Guest');
    assert.equal(client.element('joinError').textContent, '');
  });
}

test('missing invalidates join until a valid room code is checked again', async t => {
  const room = createRoom(code);
  t.after(() => room.destroy());
  const client = phone(t, room, 'ru', { confirmRoom: false });
  const [source] = client.sources;
  await client.submit();
  assert.equal(client.requests.length, 0);
  client.refresh();
  const joining = client.submit();
  source.emit('missing');
  client.requests[0].respond({ ok: true, name: 'Late guest' });
  await joining;
  source.refresh();
  assert.equal(client.storage.has('kto.name'), false);
  assert.equal(client.element('joinButton').disabled, true);
  assert.equal(client.element('joinForm').hidden, true);
  assert.match(client.element('joinError').textContent, /Комната не найдена/);
  await client.submit();
  assert.equal(client.requests.length, 1);

  const check = client.submitCode();
  const probe = client.sources.at(-1);
  assert.equal(probe.params.has('pid'), false);
  probe.emit('missing');
  await check;
  await client.submit();
  assert.equal(client.requests.length, 1);
  assert.equal(client.location.search, '?room=' + code);

  client.element('roomInput').value = 'XYZW2345';
  const checkNewCode = client.submitCode();
  client.refresh();
  await checkNewCode;
  assert.equal(new URLSearchParams(client.location.search).get('room'), 'XYZW2345');
});

test('a join refusal for a missing room remains visible and blocks another POST', async t => {
  const room = createRoom(code);
  t.after(() => room.destroy());
  const client = phone(t, room, 'ru');
  const joining = client.submit();
  client.requests[0].respond({ error: 'Нет такой комнаты', missing: true }, false);
  await joining;
  assert.equal(client.element('joinError').textContent, 'Нет такой комнаты');
  assert.equal(client.element('joinButton').disabled, true);
  assert.equal(client.storage.has('kto.name'), false);
  await client.submit();
  assert.equal(client.requests.length, 1);
});
