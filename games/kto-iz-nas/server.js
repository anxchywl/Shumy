const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { randomBytes, randomUUID, timingSafeEqual } = require('crypto');
const { renderQrSvg } = require('./qr');
const QUESTIONS = require('./questions');
const { createDraw } = require('./draw');
const { createDub, SCENE_FILES, TAKE_MAX_BYTES } = require('./dub');
const { createCrowd } = require('./crowd');
const { createQuiz } = require('./quiz');
const { createDuel } = require('./duel');
const { createFakeDefinition } = require('./fake-definition');
const { createTelephone } = require('./telephone');
const { createShow } = require('./show');
const { createImpostor } = require('./impostor');
const { createTower } = require('./tower');
const { createMonster } = require('./monster');
const { createDictation } = require('./dictation');
const { generateAvatar, AVATARS } = require('./avatar');

const PORT = Number(process.env.PORT) || 5181;
const VOTE_SECONDS = Number(process.env.VOTE_SECONDS) || 20;

// новая игра добавляет сюда одну строку, режим vote пока живёт в этом файле
const MODES = {
  draw: createDraw,
  dub: createDub,
  crowd: createCrowd,
  quiz: createQuiz,
  duel: createDuel,
  fake: createFakeDefinition,
  telephone: createTelephone,
  show: createShow,
  impostor: createImpostor,
  tower: createTower,
  monster: createMonster,
  dictation: createDictation,
};
const MODE_IDS = ['vote', ...Object.keys(MODES)];
const ROOM_HOST_ACTIONS = ['next', 'lobby', 'settings', 'kick'];

function lanIp() {
  if (process.env.HOST_IP) return process.env.HOST_IP;
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal) return a.address;
  }
  return 'localhost';
}
const publicUrl = process.env.PUBLIC_URL ? new URL(process.env.PUBLIC_URL) : null;
if (publicUrl && (publicUrl.protocol !== 'https:' || !publicUrl.pathname.endsWith('/'))) {
  throw new Error('PUBLIC_URL must be an HTTPS URL ending in /');
}
const JOIN_URL = publicUrl?.href ?? `http://${lanIp()}:${PORT}/`;
const COOKIE_PATH = publicUrl?.pathname ?? '/';

function matches(input, expected) {
  const value = Buffer.from(input);
  const secret = Buffer.from(expected);
  return value.length === secret.length && timingSafeEqual(value, secret);
}

function cookies(req) {
  return Object.fromEntries((req.headers.cookie || '').split(';').map(part => part.trim().split('=')).filter(([key, value]) => key && value));
}

function isHost(req, room) {
  const key = cookies(req)[`kto_host_${room.code}`];
  return Boolean(key) && matches(key, room.hostKey);
}

// each room is an independent game with its own players, timers and live connections
function createRoom(code) {
  // ---------- state ----------
  const players = new Map();
  const sessions = new Map();
  let game = freshGame();
  let sequence = 0;
  const modes = Object.fromEntries(Object.entries(MODES).map(([id, create]) => [id, create({
    players, sendEvent, latestConnection, changed: () => broadcast(), toLobby: () => toLobby(), toFinal: () => { game.phase = 'final'; },
  })]));
  function freshGame() {
    return {
      id: randomUUID(),
      phase: 'lobby',
      round: 0,
      totalRounds: 10,
      otherRounds: null,
      mode: null,
      anonymous: false,
      deck: shuffle([...QUESTIONS]),
      question: null,
      startedAt: 0,
      endsAt: 0,
      votes: new Map(), // voterId -> targetId
      voteTimes: new Map(),
      results: null,
      timer: null,
    };
  }
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function lobbyStart(list) {
    if (!game.mode) return { reason: 'chooseFirst' };
    const mode = modes[game.mode];
    if (mode?.availability) return mode.availability();
    const { min, max = null } = mode?.limits ?? { min: 2 };
    const count = mode ? list.filter(player => player.online).length : list.length;
    const missing = Math.max(0, min - count);
    let reason = mode?.unavailable?.() ?? null;
    if (missing) reason = 'playersNeed';
    else if (max !== null && count > max) reason = 'playersLimit';
    return { reason, min, max, count, missing };
  }

  // режим с собственными ходами сам называет фазу и номер хода
  function progress() {
    return { phase: game.phase, round: game.round, totalRounds: game.totalRounds, ...modes[game.mode]?.progress?.() };
  }

  function publicState() {
    const { phase, round, totalRounds, remainingMs = phase === 'question' ? Math.max(0, game.endsAt - Date.now()) : 0 } = progress();
    const list = [...players.values()].map(p => ({
      id: p.id, name: p.name, color: p.color, avatar: p.avatar, score: p.score, online: p.online,
      voted: game.votes.has(p.id), timesPicked: p.timesPicked,
    }));
    const state = {
      // clients drop a snapshot that arrives after a newer one
      seq: ++sequence,
      gameId: game.id,
      mode: game.mode,
      phase,
      lobbyStart: phase === 'lobby' ? lobbyStart(list) : undefined,
      round,
      totalRounds,
      anonymous: game.anonymous,
      question: game.question,
      remainingMs,
      durationMs: modes[game.mode]?.durationMs ?? VOTE_SECONDS * 1000,
      players: list,
      results: game.results,
      standings: phase === 'final' ? finalStandings(list) : undefined,
      joinUrl: `${JOIN_URL}?room=${code}`,
    };
    for (const [id, mode] of Object.entries(modes)) {
      state[mode.stateField ?? id] = mode.publicState();
      Object.assign(state, mode.rootState?.({ inLobby: game.mode === id && phase === 'lobby' }));
    }
    return state;
  }

  function finalStandings(list) {
    const ranked = list.filter(player => modes[game.mode]?.played?.(player.id) ?? true)
      .sort((a, b) => b.score - a.score);
    let place = null;
    return ranked.map((player, index) => {
      if (ranked[0].score > 0 && player.score !== ranked[index - 1]?.score) place = index + 1;
      return { id: player.id, place };
    });
  }

  // ---------- SSE ----------
  const clients = new Set(); // {res, pid}
  function broadcast() {
    const state = publicState();
    for (const c of clients) sendState(c, state);
  }
  function sendState(client, state = publicState()) {
    const selfId = sessions.get(client.pid) ?? null;
    // with one identity on two devices the latest connection is the active one
    const selfActive = !client.pid || [...clients].findLast(other => other.pid === client.pid) === client;
    const own = {};
    for (const [id, mode] of Object.entries(modes)) {
      const mine = mode.privateState(selfId, client) ?? undefined;
      const host = client.host ? mode.hostState?.(client, state) ?? undefined : undefined;
      Object.assign(own, mode.rootFields ? { ...mine, ...host } : { [`${id}Mine`]: mine, [`${id}Host`]: host });
    }
    writeEvent(client, `data: ${JSON.stringify({ ...state, selfId, selfActive, ...own })}\n\n`);
  }
  function writeEvent(client, event) {
    if (client.res.writableLength > 512 * 1024) client.res.destroy();
    else client.res.write(event);
  }
  const eventText = (name, data) => `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`;
  function sendEvent(name, data) {
    const message = eventText(name, data);
    for (const client of clients) writeEvent(client, message);
  }
  function latestConnection(playerId) {
    return [...clients].findLast(client => sessions.get(client.pid) === playerId);
  }

  function setOnline(pid) {
    const p = players.get(sessions.get(pid));
    if (!p) return;
    const on = [...clients].some(c => c.pid === pid);
    if (p.online !== on) {
      p.online = on;
      tellPresence();
    }
  }

  // режим узнаёт об уходе раньше общего снимка, чтобы снимок уже показывал его решение
  function tellPresence(leftId) {
    for (const mode of Object.values(modes)) mode.presenceChanged?.(leftId);
    broadcast();
    maybeAllVoted();
  }

  // ---------- game logic ----------
  function startQuestion() {
    game.round += 1;
    if (game.deck.length === 0) game.deck = shuffle([...QUESTIONS]);
    game.question = game.deck.pop();
    game.votes = new Map();
    game.voteTimes = new Map();
    game.results = null;
    game.phase = 'question';
    game.startedAt = Date.now();
    game.endsAt = game.startedAt + VOTE_SECONDS * 1000;
    clearTimeout(game.timer);
    game.timer = setTimeout(reveal, VOTE_SECONDS * 1000 + 300);
    broadcast();
  }

  function reveal() {
    if (game.phase !== 'question') return;
    clearTimeout(game.timer);
    const tally = new Map();
    for (const [voter, target] of game.votes) {
      if (!tally.has(target)) tally.set(target, []);
      tally.get(target).push(voter);
    }
    const max = Math.max(0, ...[...tally.values()].map(v => v.length));
    const winners = max > 0 ? [...tally].filter(([, v]) => v.length === max).map(([t]) => t) : [];
    const gained = {};
    for (const [voter, target] of game.votes) {
      if (winners.includes(target)) {
        const t = game.voteTimes.get(voter) ?? game.endsAt;
        const speed = Math.max(0, (game.endsAt - t) / (VOTE_SECONDS * 1000));
        gained[voter] = 500 + Math.round(500 * speed);
        const p = players.get(voter);
        if (p) p.score += gained[voter];
      }
    }
    for (const w of winners) { const p = players.get(w); if (p) p.timesPicked += 1; }
    const bars = [...tally]
      .map(([id, voters]) => ({ id, count: voters.length, voters: game.anonymous ? [] : voters }))
      .sort((a, b) => b.count - a.count);
    game.results = { bars, winners, gained, totalVotes: game.votes.size };
    game.phase = 'reveal';
    broadcast();
  }

  function next() {
    if (game.phase === 'lobby') {
      if (!game.mode) return { error: 'Сначала выбери игру' };
      const mode = modes[game.mode];
      const count = mode ? [...players.values()].filter(p => p.online).length : players.size;
      // режим со своей availability сам отвечает, скольких игроков не хватает
      if (count < 2 && !mode?.availability) return;
      if (mode) {
        const started = mode.start({ totalRounds: game.totalRounds });
        if (started.error) return started;
        game.phase = game.mode;
        broadcast();
        return;
      }
      for (const p of players.values()) { p.score = 0; p.timesPicked = 0; }
      startQuestion();
    } else if (game.phase === 'question') reveal();
    else if (game.phase === 'reveal') {
      if (game.round >= game.totalRounds) { game.phase = 'final'; broadcast(); }
      else startQuestion();
    }
  }

  function stopTimers() {
    clearTimeout(game.timer);
    for (const mode of Object.values(modes)) mode.stop();
  }

  function resetGame(keepGuests) {
    stopTimers();
    const { totalRounds, anonymous, mode, otherRounds } = game;
    game = freshGame();
    game.otherRounds = otherRounds;
    game.totalRounds = totalRounds;
    game.anonymous = anonymous;
    game.mode = mode;
    for (const p of players.values()) { p.score = 0; p.timesPicked = 0; }
    if (keepGuests) return;
    // drop players that left while in lobby
    for (const [pid, id] of sessions) {
      if (!players.get(id).online) {
        players.delete(id);
        sessions.delete(pid);
      }
    }
  }

  function toLobby(keepGuests = false) {
    resetGame(keepGuests);
    broadcast();
  }

  function allOnlinePlayersVoted() {
    const online = [...players.values()].filter(p => p.online);
    return online.length > 0 && online.every(p => game.votes.has(p.id));
  }

  function maybeAllVoted() {
    if (game.phase !== 'question' || !allOnlinePlayersVoted()) return;
    const roundVotes = game.votes;
    setTimeout(() => {
      if (game.votes === roundVotes && allOnlinePlayersVoted()) reveal();
    }, 600);
  }

  function uniqueName(name, id) {
    let n = name, i = 2;
    const taken = () => [...players.values()].some(p => p.id !== id && p.name.toLowerCase() === n.toLowerCase());
    while (taken()) n = `${name} ${i++}`;
    return n;
  }

  // ---------- actions ----------
  const actions = {
    join({ pid, name }) {
      name = typeof name === 'string' ? name.trim().slice(0, 16) : '';
      if (!name) return { error: 'Введи имя' };
      if (typeof pid !== 'string' || !/^[a-f0-9-]{32,36}$/.test(pid)) return { error: 'Обнови страницу и войди снова' };
      let p = players.get(sessions.get(pid));
      if (!p) {
        if (players.size >= 50) return { error: 'Комната заполнена' };
        // the avatar body colour becomes the player colour used by dots and bars
        const avatar = generateAvatar({ taken: [...players.values()].map(x => x.avatar) });
        const color = AVATARS.palette[avatar.color];
        p = { id: randomUUID(), name: '', color, avatar, score: 0, online: [...clients].some(c => c.pid === pid), timesPicked: 0 };
        players.set(p.id, p);
        sessions.set(pid, p.id);
      }
      p.name = uniqueName(name, p.id);
      broadcast();
      return { ok: true, name: p.name };
    },
    leave({ pid }) {
      const id = sessions.get(pid);
      sessions.delete(pid);
      players.delete(id);
      game.votes.delete(id);
      tellPresence(id);
      return { ok: true };
    },
    vote({ pid, target, round }) {
      if (game.phase !== 'question' || (round !== undefined && round !== game.round) || Date.now() >= game.endsAt) {
        return { error: 'Этот раунд уже закрыт для голосования' };
      }
      const voter = sessions.get(pid);
      if (!voter || !players.has(target)) return { error: 'Нет такого игрока' };
      if (game.votes.has(voter)) return { error: 'Ты уже проголосовал' };
      game.votes.set(voter, target);
      game.voteTimes.set(voter, Date.now());
      broadcast();
      maybeAllVoted();
      return { ok: true };
    },
    // host (TV) actions
    next({ phase, round, mode, gameId, turnId }) {
      if (gameId !== undefined && gameId !== game.id) return { ok: true };
      if (mode !== undefined && mode !== game.mode) {
        broadcast();
        return { ok: true };
      }
      const now = progress();
      if (now.phase === 'final') {
        if (phase !== now.phase || round !== now.round || gameId !== game.id) return { ok: true };
        const start = lobbyStart([...players.values()]);
        if (start.reason) return { error: 'Не хватает игроков для нового раунда', ...start };
        resetGame(true);
        return next() ?? { ok: true };
      }
      const advanced = modes[game.mode]?.advance?.({ phase, turnId });
      if (advanced) return advanced;
      if (phase === undefined || (phase === now.phase && round === now.round)) return next() ?? { ok: true };
      return { ok: true };
    },
    lobby({ phase, round, gameId, v }) {
      if (gameId !== undefined) {
        const now = progress();
        const mode = modes[game.phase];
        const roundState = mode?.versioned ? mode.publicState() : null;
        if (gameId !== game.id || phase !== now.phase || round !== (roundState?.id ?? now.round) ||
            (roundState && v !== roundState.version)) return { ok: true };
      }
      toLobby(gameId !== undefined);
      return { ok: true };
    },
    settings(body) {
      const { totalRounds, anonymous, mode } = body;
      if (game.phase !== 'lobby') return { error: 'Только в лобби' };
      if (totalRounds !== undefined && (!Number.isInteger(totalRounds) || totalRounds < 1 || totalRounds > 50)) return { error: 'Неверное число раундов' };
      if (mode !== undefined && !MODE_IDS.includes(mode)) return { error: 'Нет такой игры' };
      const rounds = modes[mode ?? game.mode]?.rounds;
      if (totalRounds !== undefined && rounds && !rounds.allowed.includes(totalRounds)) return { error: 'Неверное число раундов' };
      for (const other of Object.values(modes)) {
        const refusal = other.configure?.(body);
        if (refusal) return refusal;
      }
      if (mode !== undefined && mode !== game.mode) {
        // у режима со своим числом раундов оно не затирает общее
        const hadOwnRounds = Boolean(modes[game.mode]?.rounds);
        if (rounds && !hadOwnRounds) game.otherRounds = game.totalRounds;
        if (rounds) game.totalRounds = rounds.initial;
        else if (hadOwnRounds) game.totalRounds = game.otherRounds ?? 10;
        game.mode = mode;
      }
      if (totalRounds !== undefined) game.totalRounds = totalRounds;
      if (typeof anonymous === 'boolean') game.anonymous = anonymous;
      broadcast();
      return { ok: true };
    },
    kick({ target }) {
      const session = [...sessions].find(([, id]) => id === target);
      return session ? actions.leave({ pid: session[0] }) : { error: 'Нет такого игрока' };
    },
  };

  const hostActions = new Set(ROOM_HOST_ACTIONS);
  for (const mode of Object.values(modes)) {
    for (const [name, action] of Object.entries(mode.playerActions)) actions[name] = body => action(sessions.get(body.pid), body);
    for (const [name, action] of Object.entries(mode.hostActions)) {
      actions[name] = action;
      hostActions.add(name);
    }
  }

  function submitTake(pid, meta, data) {
    const out = modes.dub.submitTake(sessions.get(pid), meta, data);
    room.lastActive = Date.now();
    return out;
  }

  function take(takeId, req, pid) {
    return modes.dub.takeFor(takeId, { host: isHost(req, room), playerId: sessions.get(pid) });
  }

  const room = { code, hostKey: randomBytes(24).toString('hex'), createdAt: Date.now(), lastActive: Date.now(), clients, actions, hostActions, connect, setOnline, destroy, submitTake, take };

  function connect(req, res, pid) {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    const c = { res, pid, host: isHost(req, room) };
    clients.add(c);
    room.lastActive = Date.now();
    res.write('retry: 1500\n');
    sendState(c);
    for (const mode of Object.values(modes)) mode.connected?.((name, data) => writeEvent(c, eventText(name, data)));
    if (pid) setOnline(pid);
    req.on('close', () => {
      clients.delete(c);
      room.lastActive = Date.now();
      if (pid) setOnline(pid);
    });
  }

  function destroy() {
    stopTimers();
    for (const c of clients) c.res.end();
    clients.clear();
  }

  return room;
}

// ---------- rooms ----------
// use 8 characters from a 32-symbol alphabet for 40 bits of room-code entropy
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_IDLE_MS = 10 * 60 * 1000;
const ROOM_MAX_MS = 6 * 60 * 60 * 1000;
const rooms = new Map();

function newRoom() {
  let code;
  do code = Array.from(randomBytes(8), byte => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join('');
  while (rooms.has(code));
  const room = createRoom(code);
  rooms.set(code, room);
  return room;
}

function roomFrom(value) {
  return rooms.get(String(value || '').toUpperCase()) ?? null;
}

setInterval(() => {
  for (const room of rooms.values()) for (const c of room.clients) c.res.write(': ping\n\n');
}, 15000);

setInterval(() => {
  const now = Date.now();
  for (const room of rooms.values()) {
    const idle = room.clients.size === 0 && now - room.lastActive > ROOM_IDLE_MS;
    if (idle || now - room.createdAt > ROOM_MAX_MS) {
      room.destroy();
      rooms.delete(room.code);
    }
  }
  for (const [key, list] of hits) if (!list.some(time => now - time < DAY_MS)) hits.delete(key);
}, 60 * 1000);

// ---------- rate limits ----------
// ip is only used for room creation and code guessing, game actions are never limited by ip
const DAY_MS = 24 * 60 * 60 * 1000;
const hits = new Map();

function recent(key, windowMs) {
  const now = Date.now();
  return (hits.get(key) ?? []).filter(time => now - time < windowMs).length;
}

function record(key) {
  const list = hits.get(key) ?? [];
  list.push(Date.now());
  hits.set(key, list.slice(-40));
}

function clientIp(req) {
  const forwarded = publicUrl ? req.headers['x-forwarded-for']?.split(',')[0].trim() : '';
  return forwarded || req.socket.remoteAddress || 'unknown';
}

function tooManyCreations(ip) {
  return recent(`create:${ip}`, 60 * 1000) >= 5 || recent(`create:${ip}`, DAY_MS) >= 30;
}

function tooManyMisses(ip) {
  return recent(`miss:${ip}`, 60 * 1000) >= 30;
}

function limitReached(res, message) {
  res.setHeader('Retry-After', '60');
  return send(res, 429, { error: message });
}

// ---------- http ----------
function send(res, code, body, type = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
const ASSET_TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const files = new Map([
  ['/', ['play.html', 'text/html']],
  ...fs.readdirSync(path.join(__dirname, 'public')).filter(name => ASSET_TYPES[path.extname(name)])
    .map(name => [`/${name}`, [name, ASSET_TYPES[path.extname(name)]]]),
  ...SCENE_FILES.map(({ file, type }) => [`/${file}`, [file, type]]),
]);

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const ip = clientIp(req);

  if (url.pathname === '/events') {
    const room = roomFrom(url.searchParams.get('room'));
    if (!room) {
      if (tooManyMisses(ip)) return limitReached(res, 'Слишком много попыток. Подожди минуту');
      record(`miss:${ip}`);
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
      return res.end('event: missing\ndata: {}\n\n');
    }
    return room.connect(req, res, url.searchParams.get('pid'));
  }

  // a voice take arrives as raw wav bytes, its identity travels in a header so it never lands in a url
  if (url.pathname === '/api/dubTake' && req.method === 'POST') {
    if (req.headers['content-type']?.split(';')[0] !== 'audio/wav') return send(res, 415, { error: 'Ожидается запись в формате WAV' });
    const room = roomFrom(url.searchParams.get('room'));
    if (!room) {
      if (tooManyMisses(ip)) return limitReached(res, 'Слишком много попыток. Подожди минуту');
      record(`miss:${ip}`);
      return send(res, 404, { error: 'Нет такой комнаты', missing: true });
    }
    const pid = String(req.headers['x-shumy-pid'] || '');
    const chunks = [];
    let size = 0;
    let tooLarge = false;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > TAKE_MAX_BYTES) tooLarge = true;
      else chunks.push(chunk);
    });
    req.on('end', () => {
      if (tooLarge) return send(res, 413, { error: 'Запись слишком большая. Запиши ещё раз или отправь текст', retry: true });
      const meta = {
        slot: url.searchParams.get('slot'),
        round: url.searchParams.get('round'),
        v: Number(url.searchParams.get('v')),
        actionId: url.searchParams.get('actionId'),
      };
      const out = room.submitTake(pid, meta, Buffer.concat(chunks));
      send(res, out.status ?? (out.error ? 400 : 200), out);
      room.setOnline(pid);
    });
    return;
  }

  if (url.pathname.startsWith('/media/dub/') && req.method === 'GET') {
    const room = roomFrom(url.searchParams.get('room'));
    const data = room?.take(url.pathname.slice(11), req, String(req.headers['x-shumy-pid'] || ''));
    if (!data) return send(res, 404, 'not found', 'text/plain');
    res.writeHead(200, { 'Content-Type': 'audio/wav', 'Content-Length': data.length, 'Cache-Control': 'private, no-store' });
    return res.end(data);
  }

  if (url.pathname.startsWith('/api/') && req.method === 'POST') {
    const action = url.pathname.slice(5);
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') return send(res, 415, { error: 'Ожидается JSON' });
    let raw = '';
    req.on('data', d => { raw += d; if (raw.length > 1e4) req.destroy(); });
    req.on('end', () => {
      let body = {};
      try { body = JSON.parse(raw || '{}'); } catch { return send(res, 400, { error: 'bad json' }); }
      if (!body || typeof body !== 'object' || Array.isArray(body)) return send(res, 400, { error: 'bad json' });
      const room = roomFrom(body.room);
      if (!room) {
        if (tooManyMisses(ip)) return limitReached(res, 'Слишком много попыток. Подожди минуту');
        record(`miss:${ip}`);
        return send(res, 404, { error: 'Нет такой комнаты', missing: true });
      }
      if (!Object.hasOwn(room.actions, action)) return send(res, 404, { error: 'unknown action' });
      if (room.hostActions.has(action) && !isHost(req, room)) return send(res, 401, { error: 'Это действие доступно только ведущему комнаты' });
      const out = room.actions[action](body);
      room.lastActive = Date.now();
      send(res, out.status ?? (out.error ? 400 : 200), out);
      if (body.pid) room.setOnline(body.pid);
    });
    return;
  }

  if (url.pathname === '/qr.svg') {
    const room = roomFrom(url.searchParams.get('room'));
    if (!room) return send(res, 404, 'not found', 'text/plain');
    const joinUrl = new URL(JOIN_URL);
    joinUrl.searchParams.set('room', room.code);
    const language = url.searchParams.get('lang');
    if (['ru', 'en', 'kk'].includes(language)) joinUrl.searchParams.set('lang', language);
    const svg = renderQrSvg(joinUrl.href);
    return send(res, 200, svg, 'image/svg+xml');
  }

  // the tv page always belongs to a room: reuse the host's live room or open a new one
  if (url.pathname === '/tv') {
    const asked = roomFrom(url.searchParams.get('room'));
    if (asked && isHost(req, asked)) return send(res, 200, fs.readFileSync(path.join(__dirname, 'public', 'tv.html')), 'text/html; charset=utf-8');
    const own = [...rooms.values()].reverse().find(room => isHost(req, room));
    let room = own;
    if (!room) {
      if (tooManyCreations(ip)) {
        res.setHeader('Retry-After', '60');
        return send(res, 429, 'Слишком много новых комнат. Подожди минуту и обнови страницу.', 'text/plain; charset=utf-8');
      }
      record(`create:${ip}`);
      room = newRoom();
      res.setHeader('Set-Cookie', `kto_host_${room.code}=${room.hostKey}; Path=${COOKIE_PATH}; Max-Age=${ROOM_MAX_MS / 1000}; HttpOnly; SameSite=Lax${publicUrl ? '; Secure' : ''}`);
    }
    url.searchParams.set('room', room.code);
    res.writeHead(303, { Location: `tv?${url.searchParams}`, 'Cache-Control': 'no-store' });
    return res.end();
  }

  const file = files.get(url.pathname);
  if (file) {
    const type = file[1].startsWith('text/') || file[1].includes('javascript') || file[1].includes('svg+xml')
      ? `${file[1]}; charset=utf-8`
      : file[1];
    return send(res, 200, fs.readFileSync(path.join(__dirname, 'public', file[0])), type);
  }
  send(res, 404, 'not found', 'text/plain');
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('\n  Кто из нас — сервер запущен\n');
  console.log(`  ТВ (открой на ноутбуке у телевизора):  http://localhost:${PORT}/tv`);
  console.log('  Каждое открытие экрана ведущего создаёт свою комнату с кодом');
  console.log(`  Телефоны входят по коду или QR:        ${JOIN_URL}\n`);
});
