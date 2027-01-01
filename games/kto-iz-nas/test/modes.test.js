const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { EventEmitter, once } = require('node:events');
const { readFileSync } = require('node:fs');
const http = require('node:http');
const { createRequire } = require('node:module');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

const root = join(__dirname, '..');
const serverFile = join(root, 'server.js');
const serverRequire = createRequire(serverFile);
let handler;
const { createRoom, newRoom, MODE_IDS } = runInNewContext(readFileSync(serverFile, 'utf8') + '\n;({ createRoom, newRoom, MODE_IDS })', {
  __dirname: root, process, Buffer, URL, URLSearchParams, console, setTimeout: (...args) => setTimeout(...args),
  clearTimeout: (...args) => clearTimeout(...args), setInterval() {},
  Date: { now: () => Date.now() },
  require: name => name === 'http' ? { createServer: listener => { handler = listener; return { listen() {} }; } } : serverRequire(name),
});

// список записан отдельно от модулей, иначе команда, потерявшая защиту, пропала бы и из проверки
const HOST_ACTIONS = {
  vote: [],
  draw: [],
  dub: ['dubAdvance', 'dubExtend', 'dubFinish', 'dubReopen', 'dubCancel', 'dubPlay', 'dubHide', 'dubNext', 'dubScreen', 'dubHold', 'dubDrop', 'dubAgain'],
  crowd: ['crowdAdvance', 'crowdNext'],
  quiz: ['quizAdvance', 'quizNext'],
  duel: ['duelAdvance', 'duelHide', 'duelNext'],
  fake: ['fakeAdvance', 'fakeHide', 'fakeNext'],
  telephone: ['telephoneAdvance', 'telephoneNext'],
  show: ['showAdvance', 'showNext'],
  impostor: ['impostorAdvance', 'impostorHide', 'impostorNext'],
  tower: ['towerAdvance', 'towerNext'],
  monster: ['monsterAdvance', 'monsterHide', 'monsterPage', 'monsterNext'],
  dictation: ['dictationCancel', 'dictationNext', 'dictationRetry'],
};
const ROOM_ACTIONS = ['next', 'lobby', 'settings', 'kick'];
const HOST_ONLY = 'Это действие доступно только ведущему комнаты';

function connect(room, pid) {
  const req = new EventEmitter();
  req.headers = {};
  const snapshots = [];
  room.connect(req, {
    writeHead() {}, end() {},
    write(data) { if (data.startsWith('data: ')) snapshots.push(JSON.parse(data.slice(6))); },
  }, pid);
  return { pid, state: () => snapshots.at(-1), close: () => req.emit('close') };
}

function startMode(t, mode, room = createRoom('ABCD2345')) {
  t.after(() => room.destroy());
  const host = connect(room);
  const guests = Array.from({ length: 4 }, (_, index) => {
    const guest = connect(room, randomUUID());
    assert.equal(room.actions.join({ pid: guest.pid, name: 'Guest ' + index }).ok, true);
    return guest;
  });
  assert.equal(room.actions.settings({ mode }).ok, true);
  assert.equal(room.actions.next({}).ok, true);
  assert.notEqual(host.state().phase, 'lobby');
  return { room, state: host.state, guests, guest: id => guests.find(item => item.state().selfId === id) };
}

// оставшиеся таймеры снимаются в конце, иначе упавшая проверка держала бы весь прогон
function trackTimers(t) {
  const active = new Set();
  const { setTimeout: realSet, clearTimeout: realClear } = globalThis;
  globalThis.setTimeout = (run, delay, ...args) => {
    const timer = realSet(() => { active.delete(timer); run(...args); }, delay);
    active.add(timer);
    return timer;
  };
  globalThis.clearTimeout = timer => { active.delete(timer); realClear(timer); };
  t.after(() => {
    Object.assign(globalThis, { setTimeout: realSet, clearTimeout: realClear });
    active.forEach(realClear);
  });
  return active;
}

async function serve(t) {
  const server = http.createServer(handler).listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  return async (action, body, cookie) => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/${action}`, {
      method: 'POST', body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', Connection: 'close', ...(cookie && { Cookie: cookie }) },
    });
    return { status: response.status, body: await response.json() };
  };
}

test('every mode is covered here', () => {
  assert.deepEqual(Object.keys(HOST_ACTIONS).sort(), [...MODE_IDS].sort());
});

for (const [mode, modeActions] of Object.entries(HOST_ACTIONS)) {
  test(`${mode}: a host action needs the host cookie`, async t => {
    trackTimers(t);
    const { room, state, guests } = startMode(t, mode, newRoom());
    const other = newRoom();
    t.after(() => other.destroy());
    const post = await serve(t);
    const before = JSON.stringify([state().phase, state().players, state().mode, state().round]);
    for (const action of [...ROOM_ACTIONS, ...modeActions]) {
      const body = { room: room.code, pid: guests[0].pid };
      for (const cookie of [undefined, `kto_host_${room.code}=wrong`, `kto_host_${other.code}=${other.hostKey}`]) {
        assert.deepEqual(await post(action, body, cookie), { status: 401, body: { error: HOST_ONLY } }, action);
      }
      const { status } = await post(action, { room: room.code, target: '', gameId: 'old', totalRounds: 0 }, `kto_host_${room.code}=${room.hostKey}`);
      assert.ok([200, 400, 409].includes(status), `${action} returned ${status} to its own host`);
    }
    assert.equal(JSON.stringify([state().phase, state().players, state().mode, state().round]), before);
  });

  test(`${mode}: closing the room leaves no timers`, t => {
    const active = trackTimers(t);
    const { room } = startMode(t, mode);
    assert.ok(active.size > 0, 'a running game waits for something');
    room.destroy();
    assert.equal(active.size, 0);
  });
}

test('an unknown action keeps its error, with and without the host cookie', async t => {
  const room = newRoom();
  t.after(() => room.destroy());
  const post = await serve(t);
  for (const action of ['nope', 'toString', 'dubnext', '__proto__']) {
    for (const cookie of [undefined, `kto_host_${room.code}=${room.hostKey}`]) {
      assert.deepEqual(await post(action, { room: room.code }, cookie), { status: 404, body: { error: 'unknown action' } });
    }
  }
});

test('draw hears that its artist left', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const { room, state, guest } = startMode(t, 'draw');
  t.mock.timers.tick(4000);
  assert.equal(state().phase, 'draw');
  room.actions.leave({ pid: guest(state().drawing.artist).pid });
  assert.equal(state().phase, 'draw-result');
});

test('dub hears that the owner of a line left', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const { room, state, guest } = startMode(t, 'dub');
  const { owner } = state().dub.slots.find(slot => slot.owner);
  room.actions.leave({ pid: guest(owner).pid });
  assert.ok(state().dub.slots.every(slot => slot.owner !== owner));
});

test('quiz hears that the last silent player left', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const { room, state, guests } = startMode(t, 'quiz');
  const { id: round, version: v } = state().quiz;
  assert.equal(room.actions.quizAdvance({ round, v }).ok, true);
  for (const { pid } of guests.slice(1)) {
    const answer = { pid, round, v: state().quiz.version, answer: 0, confidence: 0, actionId: randomUUID() };
    assert.equal(room.actions.quizSubmit(answer).ok, true);
  }
  t.mock.timers.tick(5000);
  assert.equal(state().quiz.phase, 'answer');
  room.actions.leave({ pid: guests[0].pid });
  t.mock.timers.tick(5000);
  assert.equal(state().quiz.phase, 'result');
});

test('dictation hears that its director left', t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const { room, state, guest } = startMode(t, 'dictation');
  room.actions.leave({ pid: guest(state().dictation.director).pid });
  t.mock.timers.tick(8000);
  assert.equal(state().dictation.phase, 'cancelled');
});
