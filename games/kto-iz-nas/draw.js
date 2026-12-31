const { randomUUID } = require('crypto');
const { CARDS, normalize, maskWord, validSegment } = require('./drawing');

const DRAW_SECONDS = Number(process.env.DRAW_SECONDS) || 65;
const DRAW_INTRO_MS = 4000;
const DRAW_RESULT_MS = 5000;
const DRAW_WORD_DELAY_MS = 2200;
const DRAW_POINTS_DELAY_MS = 4200;

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function createDraw({ players, changed, toFinal, sendEvent, latestConnection }) {
  let phase = null;
  let round = 0;
  let route = [];
  let skipped = [];
  let deck = [];
  let turn = null;
  let timer = null;
  let endsAt = 0;

  const remainingMs = () => Math.max(0, endsAt - Date.now());
  const inPhase = (expected, turnId) => phase === expected && turn?.id === turnId;
  const activeTurn = turnId => inPhase('draw', turnId) && Date.now() < endsAt ? turn : null;
  const inkEvent = (segments, reset = false) => ['ink', { id: turn.id, segments, reset }];

  function clearRevealTimers() {
    for (const revealTimer of turn?.revealTimers ?? []) clearTimeout(revealTimer);
  }

  function stop() {
    clearTimeout(timer);
    clearTimeout(turn?.hintTimer);
    clearRevealTimers();
    phase = null;
    round = 0;
    route = [];
    skipped = [];
    turn = null;
  }

  function start() {
    stop();
    for (const player of players.values()) { player.score = 0; player.timesPicked = 0; }
    const online = [...players.values()].filter(player => player.online);
    route = shuffle(online.map(({ id, name, color }) => ({ id, name, color })));
    deck = shuffle([...CARDS]);
    openTurn();
    return { ok: true };
  }

  function openTurn(withIntro = round === 0) {
    while (round < route.length) {
      const { id: artist } = route[round++];
      if (players.get(artist)?.online) {
        prepareTurn(artist, withIntro);
        return;
      }
      skipped.push(artist);
    }
    phase = null;
    turn = null;
    toFinal();
  }

  function nextTurn(turnId) {
    if (!inPhase('draw-result', turnId)) return;
    clearTimeout(timer);
    clearRevealTimers();
    openTurn();
    changed();
  }

  function prepareTurn(artist, withIntro) {
    const prepared = {
      id: randomUUID(),
      artist,
      card: deck.pop(),
      hint: false,
      segments: [],
      inkBudget: 256,
      lastInk: Date.now(),
      solved: new Set(),
      guessedAt: new Map(),
      gained: {},
      teasers: [],
      revealTimers: [],
    };
    turn = prepared;
    if (!withIntro) {
      beginDrawing(prepared);
      return;
    }
    phase = 'draw-intro';
    endsAt = Date.now() + DRAW_INTRO_MS;
    timer = setTimeout(() => {
      if (!inPhase('draw-intro', prepared.id)) return;
      beginDrawing(prepared);
      changed();
    }, DRAW_INTRO_MS);
  }

  function beginDrawing(started) {
    phase = 'draw';
    endsAt = Date.now() + DRAW_SECONDS * 1000;
    timer = setTimeout(() => reveal(started.id), DRAW_SECONDS * 1000);
    started.hintTimer = setTimeout(() => {
      if (!activeTurn(started.id)) return;
      started.hint = true;
      changed();
    }, DRAW_SECONDS * 600);
  }

  function reveal(turnId) {
    if (!inPhase('draw', turnId)) return;
    clearTimeout(timer);
    clearTimeout(turn.hintTimer);
    phase = 'draw-result';
    endsAt = Date.now() + DRAW_RESULT_MS;
    turn.revealTimers = [DRAW_WORD_DELAY_MS, DRAW_POINTS_DELAY_MS].map(delay => setTimeout(() => {
      if (inPhase('draw-result', turnId)) changed();
    }, delay));
    timer = setTimeout(() => nextTurn(turnId), DRAW_RESULT_MS);
    changed();
  }

  function maybeAllGuessed() {
    if (phase !== 'draw') return false;
    const { id, artist, solved } = turn;
    const guessers = route.filter(player => player.id !== artist && players.get(player.id)?.online);
    if (guessers.length === 0 || !guessers.every(player => solved.has(player.id))) return false;
    reveal(id);
    return true;
  }

  function presenceChanged(leftId) {
    if (phase === 'draw-intro' && leftId === turn.artist) {
      clearTimeout(timer);
      skipped.push(leftId);
      openTurn(true);
    } else if (phase === 'draw' && leftId === turn.artist) reveal(turn.id);
    else maybeAllGuessed();
  }

  const playerActions = {
    ink(id, { turnId, inkSession, segments, clear }) {
      const current = activeTurn(turnId);
      if (!current || id !== current.artist) return { error: 'Сейчас рисует другой игрок' };
      if (!inkSession || latestConnection(id)?.inkSession !== inkSession) {
        return { error: 'Подключись заново, чтобы рисовать' };
      }
      const now = Date.now();
      current.inkBudget = Math.min(256, current.inkBudget + (now - current.lastInk) * .18);
      current.lastInk = now;
      if (clear === true) {
        if (current.inkBudget < 12) return { error: 'Подожди перед очисткой' };
        current.inkBudget -= 12;
        current.segments.length = 0;
        sendEvent(...inkEvent([], true));
        return { ok: true };
      }
      if (!Array.isArray(segments) || segments.length < 1 || segments.length > 96 || !segments.every(validSegment)) {
        return { error: 'Некорректный штрих' };
      }
      if (segments.length > current.inkBudget || current.segments.length + segments.length > 12000) return { error: 'Слишком много штрихов' };
      current.inkBudget -= segments.length;
      current.segments.push(...segments);
      sendEvent(...inkEvent(segments));
      return { ok: true };
    },
    guess(id, { turnId, text }) {
      const current = activeTurn(turnId);
      if (!current) return { error: 'Этот раунд уже закончился' };
      if (!id || id === current.artist || !route.some(player => player.id === id)) return { error: 'Сейчас ты не угадываешь' };
      if (current.solved.has(id)) return { correct: true };
      const guess = typeof text === 'string' && text.length <= 80 ? normalize(text) : '';
      if (!guess) return { error: 'Напиши свою догадку' };
      const now = Date.now();
      if (now - (current.guessedAt.get(id) ?? 0) < 450) return { error: 'Слишком быстро. Попробуй через секунду' };
      current.guessedAt.set(id, now);
      if (!current.card.answers.includes(guess)) {
        if (current.teasers.length < 2 && !current.teasers.some(teaser => teaser.id === id || teaser.guess === guess)) {
          current.teasers.push({ id, text: text.trim().replace(/\s+/g, ' '), guess });
        }
        return { correct: false };
      }
      current.solved.add(id);
      const gain = 100 + Math.round(200 * (endsAt - now) / (DRAW_SECONDS * 1000));
      current.gained[id] = gain;
      players.get(id).score += gain;
      const artist = players.get(current.artist);
      if (artist) {
        artist.score += 30;
        current.gained[artist.id] = (current.gained[artist.id] ?? 0) + 30;
      }
      if (!maybeAllGuessed()) changed();
      return { correct: true, gain };
    },
  };

  // ход двигает общая команда next, она уже закрыта ключом ведущего
  function advance({ phase: seenPhase, turnId }) {
    if (!turn) return null;
    if (turnId && inPhase(seenPhase, turnId)) {
      if (seenPhase === 'draw') reveal(turnId);
      if (seenPhase === 'draw-result') nextTurn(turnId);
    }
    return { ok: true };
  }

  function progress() {
    if (!route.length) return null;
    const totals = { round, totalRounds: route.length };
    return turn ? { ...totals, phase, remainingMs: remainingMs() } : totals;
  }

  function publicState() {
    if (!turn) return null;
    const intro = phase === 'draw-intro';
    const revealed = phase === 'draw-result';
    const left = remainingMs();
    return {
      id: turn.id,
      artist: turn.artist,
      category: intro ? null : turn.card.category,
      mask: intro ? null : maskWord(turn.card.word, turn.hint),
      skipped,
      solved: [...turn.solved],
      gained: turn.gained,
      word: revealed && left <= DRAW_RESULT_MS - DRAW_WORD_DELAY_MS ? turn.card.word : null,
      showPoints: revealed && left <= DRAW_RESULT_MS - DRAW_POINTS_DELAY_MS,
    };
  }

  function privateState(id, connection) {
    if (phase !== 'draw' || !id || id !== turn.artist) return null;
    // рисует только последнее подключение, если игрок открыл игру на двух устройствах
    const inkSession = latestConnection(id) === connection ? (connection.inkSession ??= randomUUID()) : undefined;
    return { secretWord: turn.card.word, inkSession };
  }

  function hostState(connection, state) {
    if (connection.pid || phase !== 'draw-result' || state.drawing.word) return null;
    return { drawTeasers: turn.teasers.map(({ id, text }) => ({ id, text })) };
  }

  return {
    limits: { min: 2 }, stateField: 'drawing', rootFields: true, durationMs: DRAW_SECONDS * 1000,
    start, stop, presenceChanged, advance, progress, playerActions, hostActions: {},
    played: id => route.some(player => player.id === id),
    connected: send => { if (turn) send(...inkEvent(turn.segments, true)); },
    rootState: () => ({ drawRoute: route }), publicState, privateState, hostState,
  };
}

module.exports = { createDraw };
