const { randomUUID } = require('crypto');
const { CARDS } = require('./draw-words');
const { LOCALES, plainText, createMatcher, isRude, maskWord, validSegment, lastStrokeStart } = require('./drawing');

// every pace of the game lives here, live playtests will tune it
const SECONDS = {
  rule: 6,
  draw: Number(process.env.DRAW_SECONDS) || 40,
  rush: 10,
  miss: 2,
  word: 2,
  points: 4,
  gallery: 2,
  vote: 10,
  lastLook: 3,
  favorite: 4,
  comeback: 5,
  waiting: 15,
};
const DRAW_MS = SECONDS.draw * 1000;
const HINT_LEFT_MS = DRAW_MS * .4;
const MAX_TURNS = 8;
const PAIRS_FROM = 8;
// two full boards still fit into the send buffer of one connection
const BOARD_SEGMENTS = 6000;
const INK_BURST = 256;
const REACTIONS = 3;
const TURN_PHASES = ['draw-intro', 'draw', 'draw-result'];

const { check } = createMatcher(CARDS);

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function createDraw({ players, changed, toFinal, sendEvent, latestConnection }) {
  // these two outlive a game: words stay used and missed turns stay owed while the room is open
  let shownCards = [];
  let owedTurn = new Set();

  let phase = null;
  let people = new Map();
  let queue = [];
  let opened = 0;
  let turn = null;
  let upcoming = null;
  let postponed = new Set();
  let gallery = [];
  let page = 0;
  let votes = new Map();
  let favorites = [];
  let missesOff = false;
  let pause = null;
  let timer = null;
  let onTime = null;
  let endsAt = 0;
  let hintTimer = null;
  let watchTimer = null;
  let screenTimer = null;
  const comebackTimers = new Map();
  // players who are away for longer than a page reload, the vote goes on without them
  const lost = new Set();

  const isOnline = id => Boolean(players.get(id)?.online);
  const onlineCount = () => [...players.values()].filter(player => player.online).length;
  const remainingMs = () => Math.max(0, endsAt - Date.now());
  const nameOf = id => (players.get(id) ?? people.get(id)).name;
  const isArtist = (someTurn, id) => someTurn.boards.some(board => board.artist === id);
  const guessers = () => [...players.values()].filter(player => player.online && !isArtist(turn, player.id)).map(player => player.id);
  const activeTurn = turnId => phase === 'draw' && turn.id === turnId && Date.now() < endsAt ? turn : null;
  const totalTurns = () => opened + (upcoming ? 1 : 0) + queue.length;

  function arm(ms, run) {
    clearTimeout(timer);
    endsAt = Date.now() + ms;
    onTime = run;
    timer = setTimeout(run, ms);
  }

  function clearTimers() {
    clearTimeout(timer);
    clearTimeout(hintTimer);
    clearTimeout(watchTimer);
    clearTimeout(screenTimer);
    comebackTimers.forEach(clearTimeout);
    comebackTimers.clear();
  }

  function stop() {
    clearTimers();
    phase = null;
    people = new Map();
    queue = [];
    opened = 0;
    turn = null;
    upcoming = null;
    postponed = new Set();
    gallery = [];
    page = 0;
    votes = new Map();
    lost.clear();
    favorites = [];
    missesOff = false;
    pause = null;
    onTime = null;
    endsAt = 0;
  }

  // ---------- who draws and when ----------
  function start() {
    stop();
    for (const player of players.values()) { player.score = 0; player.timesPicked = 0; }
    const online = shuffle([...players.values()].filter(player => player.online).map(player => player.id));
    for (const id of online) meet(id);
    const order = [...online.filter(id => owedTurn.has(id)), ...online.filter(id => !owedTurn.has(id))];
    const seats = order.splice(0, online.length < PAIRS_FROM ? MAX_TURNS : MAX_TURNS * 2);
    owedTurn = new Set(order);
    const size = online.length < PAIRS_FROM ? 1 : 2;
    while (seats.length) queue.push(seats.splice(0, size));
    prepareTurn();
    openIntro();
    return { ok: true };
  }

  function meet(id) {
    const { name, color } = players.get(id);
    people.set(id, { name, color });
  }

  // the room does not announce a join, so newcomers are met before the next snapshot
  function meetNewcomers() {
    if (!phase || !TURN_PHASES.includes(pause?.phase ?? phase)) return;
    for (const { id, online } of players.values()) {
      if (!online || people.has(id)) continue;
      meet(id);
      seat(id);
    }
    if (pause && canPlay(pause.phase)) resume();
  }

  function seat(id) {
    const single = queue.findLast(artists => artists.length === 1);
    if (single) single.push(id);
    else if (totalTurns() < MAX_TURNS) queue.push([id]);
    else owedTurn.add(id);
  }

  function dealCards() {
    const fresh = shuffle(CARDS.filter(card => !shownCards.includes(card)));
    const cards = [...fresh, ...shownCards].slice(0, 2);
    shownCards = [...shownCards.filter(card => !cards.includes(card)), ...cards];
    return cards;
  }

  // an artist who is away gets one more chance at the end of the line
  function nextArtists() {
    while (queue.length) {
      const artists = queue.shift();
      const here = artists.filter(isOnline);
      for (const id of artists) {
        if (here.includes(id) || !players.has(id) || postponed.has(id)) continue;
        postponed.add(id);
        if (totalTurns() + (here.length ? 1 : 0) < MAX_TURNS) queue.push([id]);
        else owedTurn.add(id);
      }
      // a pair needs somebody left to guess
      if (here.length === 2 && onlineCount() === 2) queue.unshift([here.pop()]);
      if (here.length) return here;
    }
    return null;
  }

  function prepareTurn() {
    upcoming = null;
    const artists = nextArtists();
    if (!artists) return;
    upcoming = {
      id: randomUUID(),
      boards: artists.map(artist => ({ id: randomUUID(), artist, segments: [], inkBudget: INK_BURST, lastInk: Date.now(), gone: false })),
      choices: dealCards(),
      card: null,
      step: null,
      hint: false,
      deadline: 0,
      solved: new Map(),
      guessedAt: new Map(),
      misses: new Map(),
      reactions: new Map(),
      artistGain: 0,
      share: 0,
      gained: {},
      miss: null,
    };
  }

  // ---------- phases ----------
  function openIntro() {
    clearTimers();
    turn = null;
    if (!upcoming) return openGallery();
    phase = 'draw-intro';
    arm(SECONDS.rule * 1000, () => { beginDrawing(); changed(); });
  }

  function beginDrawing() {
    clearTimers();
    if (!upcoming) return openGallery();
    turn = upcoming;
    upcoming = null;
    opened += 1;
    turn.card ??= turn.choices[0];
    turn.deadline = Date.now() + DRAW_MS;
    for (const board of turn.boards) board.lastInk = Date.now();
    phase = 'draw';
    arm(DRAW_MS, () => { reveal(); changed(); });
    armHint();
    watchScreens();
    presenceChanged();
  }

  // a closed screen is not reported while the artist has another one open, so the newest is looked up
  function watchScreens() {
    screenTimer = setTimeout(() => {
      watchScreens();
      const moved = turn.boards.some(board => {
        const session = latestConnection(board.artist)?.inkSession;
        return session && session !== board.inkSession;
      });
      if (moved) changed();
    }, 500);
  }

  function armHint() {
    clearTimeout(hintTimer);
    if (turn.hint) return;
    hintTimer = setTimeout(() => {
      turn.hint = true;
      changed();
    }, Math.max(0, turn.deadline - Date.now() - HINT_LEFT_MS));
  }

  function reveal() {
    clearTimers();
    const present = guessers();
    turn.share = present.length ? present.filter(id => turn.solved.has(id)).length / present.length : 0;
    turn.miss = funniestMiss();
    phase = 'draw-result';
    turn.step = 'miss';
    arm(SECONDS.miss * 1000, () => {
      turn.step = 'word';
      arm(SECONDS.word * 1000, () => {
        turn.step = 'points';
        payArtists();
        prepareTurn();
        arm(SECONDS.points * 1000, () => { nextTurn(); changed(); });
        changed();
      });
      changed();
    });
  }

  function funniestMiss() {
    const misses = [...turn.misses.values()].filter(miss => miss.fit);
    const best = misses.sort((a, b) => b.marks.size - a.marks.size || b.count - a.count || b.last - a.last)[0];
    return missesOff ? null : best?.text ?? null;
  }

  function payArtists() {
    for (const { artist } of turn.boards) {
      const player = players.get(artist);
      if (!player) continue;
      turn.gained[artist] = Math.round(200 * turn.share);
      player.score += turn.gained[artist];
    }
  }

  function closeTurn() {
    if (turn?.boards.some(board => board.segments.length)) gallery.push(turn);
  }

  function nextTurn() {
    closeTurn();
    beginDrawing();
  }

  function openGallery() {
    clearTimers();
    turn = null;
    upcoming = null;
    page = 0;
    if (!gallery.length) return finish();
    lost.clear();
    for (const { id, online } of players.values()) if (!online) lost.add(id);
    phase = 'draw-gallery';
    arm(SECONDS.gallery * 1000, turnPage);
  }

  function turnPage() {
    page += 1;
    if (page < gallery.length) arm(SECONDS.gallery * 1000, turnPage);
    // two players can only point at each other, there is nothing to vote on
    else if (gallery.length > 1 && voters().length > 2) {
      page = gallery.length - 1;
      phase = 'draw-vote';
      const seconds = everyoneVoted() ? SECONDS.lastLook : SECONDS.vote;
      arm(seconds * 1000, () => { countVotes(); changed(); });
    } else finish();
    changed();
  }

  const voters = () => [...players.keys()].filter(id => !lost.has(id));
  const everyoneVoted = () => voters().every(id => votes.has(id));

  function checkVoters() {
    for (const { id, online } of players.values()) {
      if (online) {
        clearTimeout(comebackTimers.get(id));
        comebackTimers.delete(id);
        lost.delete(id);
      } else if (!lost.has(id) && !comebackTimers.has(id)) {
        comebackTimers.set(id, setTimeout(() => {
          comebackTimers.delete(id);
          if (!players.has(id)) return;
          lost.add(id);
          checkVoters();
          changed();
        }, SECONDS.comeback * 1000));
      }
    }
    if (phase === 'draw-vote' && everyoneVoted()) countVotes();
  }

  function countVotes() {
    clearTimers();
    const tally = shown => [...votes.values()].filter(id => id === shown.id).length;
    const best = Math.max(...gallery.map(tally));
    if (!best) return finish();
    // sort is stable, so equal shares keep the order of play
    favorites = gallery.filter(shown => tally(shown) === best).sort((a, b) => b.share - a.share).slice(0, 2);
    phase = 'draw-favorite';
    arm(SECONDS.favorite * 1000, () => { finish(); changed(); });
  }

  function finish() {
    clearTimers();
    phase = null;
    turn = null;
    upcoming = null;
    pause = null;
    toFinal();
  }

  // ---------- presence ----------
  const canPlay = phaseName => onlineCount() > 1 && (phaseName !== 'draw' || guessers().length > 0);

  function wait() {
    pause = { phase, left: remainingMs(), since: Date.now(), run: onTime };
    clearTimers();
    phase = 'draw-wait';
    arm(SECONDS.waiting * 1000, () => {
      if (pause.phase === 'draw-result' && turn.step !== 'points') payArtists();
      finish();
      changed();
    });
  }

  function resume() {
    const { left, since, run } = pause;
    phase = pause.phase;
    pause = null;
    arm(left, run);
    if (phase !== 'draw') return;
    turn.deadline += Date.now() - since;
    armHint();
    watchScreens();
    checkArtists();
  }

  function presenceChanged(leftId) {
    meetNewcomers();
    if (!phase) return;
    if (leftId) forget(leftId);
    if (phase === 'draw-wait') {
      if (canPlay(pause.phase)) resume();
    } else if (TURN_PHASES.includes(phase)) {
      if (canPlay(phase)) checkArtists();
      else wait();
    } else if (['draw-gallery', 'draw-vote'].includes(phase)) checkVoters();
  }

  function forget(id) {
    queue = queue.map(artists => artists.filter(artist => artist !== id)).filter(artists => artists.length);
    owedTurn.delete(id);
    votes.delete(id);
    const board = turn?.boards.find(item => item.artist === id);
    if (board) board.gone = true;
    if (!upcoming || !isArtist(upcoming, id)) return;
    upcoming.boards = upcoming.boards.filter(item => item.artist !== id);
    if (upcoming.boards.length) return;
    prepareTurn();
    if (phase === 'draw-intro') openIntro();
  }

  function checkArtists() {
    if (phase !== 'draw') return;
    for (const board of turn.boards) {
      if (board.gone || isOnline(board.artist)) {
        clearTimeout(comebackTimers.get(board));
        comebackTimers.delete(board);
      } else if (!comebackTimers.has(board)) {
        comebackTimers.set(board, setTimeout(() => {
          board.gone = true;
          checkArtists();
          changed();
        }, SECONDS.comeback * 1000));
      }
    }
    if (turn.boards.some(board => !board.gone)) hurry();
    else if (turn.boards.some(board => board.segments.length)) reveal();
    else {
      opened -= 1;
      prepareTurn();
      openIntro();
    }
  }

  function hurry() {
    const present = guessers();
    const solved = present.filter(id => turn.solved.has(id)).length;
    if (solved === present.length) reveal();
    else if (solved >= Math.ceil(present.length * 2 / 3) && remainingMs() > SECONDS.rush * 1000) {
      arm(SECONDS.rush * 1000, onTime);
    }
  }

  // ---------- player commands ----------
  function noteMiss(id, text, close) {
    const words = plainText(text);
    if (isRude(text)) return;
    const miss = turn.misses.get(words) ??
      { id: randomUUID(), text: text.trim().replace(/\s+/g, ' '), fit: !close, authors: new Set(), marks: new Set(), count: 0, last: 0 };
    turn.misses.delete(words);
    turn.misses.set(words, miss);
    miss.authors.add(id);
    miss.count = miss.authors.size;
    miss.last = Date.now();
  }

  const playerActions = {
    drawChoose(id, { turnId, card }) {
      if (!upcoming || upcoming.id !== turnId || upcoming.boards[0].artist !== id) return { error: 'Слово уже выбрано' };
      const chosen = upcoming.choices.find(choice => choice.id === card);
      if (!chosen) return { error: 'Нет такого слова' };
      if (upcoming.card) return { ok: true };
      upcoming.card = chosen;
      changed();
      return { ok: true };
    },
    ink(id, { turnId, inkSession, segments, clear, undo }) {
      const board = activeTurn(turnId)?.boards.find(item => item.artist === id && !item.gone);
      if (!board) return { error: 'Сейчас рисует другой игрок' };
      if (!inkSession || latestConnection(id)?.inkSession !== inkSession) {
        return { error: 'Подключись заново, чтобы рисовать' };
      }
      const now = Date.now();
      board.inkBudget = Math.min(INK_BURST, board.inkBudget + (now - board.lastInk) * .18);
      board.lastInk = now;
      if (clear === true || undo === true) {
        if (board.inkBudget < 12) return { ok: true, accepted: 0 };
        board.inkBudget -= 12;
        board.segments.length = clear === true ? 0 : lastStrokeStart(board.segments);
        sendEvent('ink', { id: board.id, segments: [], length: board.segments.length });
        return { ok: true, accepted: 1 };
      }
      if (!Array.isArray(segments) || segments.length < 1 || segments.length > 96 || !segments.every(validSegment)) {
        return { error: 'Некорректный штрих' };
      }
      // what does not fit now goes back to the phone, a line never disappears silently
      const room = BOARD_SEGMENTS - board.segments.length;
      const taken = segments.slice(0, Math.min(room, Math.floor(board.inkBudget)));
      board.inkBudget -= taken.length;
      board.segments.push(...taken);
      if (taken.length) sendEvent('ink', { id: board.id, segments: taken });
      return { ok: true, accepted: taken.length, full: taken.length === room };
    },
    guess(id, { turnId, text }) {
      const current = activeTurn(turnId);
      if (!current) return { error: 'Этот раунд уже закончился' };
      if (!players.has(id) || isArtist(current, id)) return { error: 'Сейчас ты не угадываешь' };
      if (current.solved.has(id)) return { correct: true, gain: current.gained[id] };
      if (typeof text !== 'string' || text.length > 80 || !plainText(text)) return { error: 'Напиши свою догадку' };
      const now = Date.now();
      if (now - (current.guessedAt.get(id) ?? 0) < 450) return { error: 'Слишком быстро. Попробуй через секунду' };
      current.guessedAt.set(id, now);
      const verdict = check(current.card, text);
      if (verdict !== 'correct') {
        noteMiss(id, text, verdict === 'close');
        changed();
        return { correct: false, close: verdict === 'close' };
      }
      const gain = 100 + Math.round(200 * (current.deadline - now) / DRAW_MS);
      current.solved.set(id, gain);
      current.gained[id] = gain;
      players.get(id).score += gain;
      hurry();
      changed();
      return { correct: true, gain };
    },
    drawMark(id, { turnId, miss }) {
      const current = activeTurn(turnId);
      if (!current?.solved.has(id)) return { error: 'Отмечать промахи могут угадавшие' };
      const chosen = [...current.misses.values()].find(item => item.id === miss && item.fit);
      if (!chosen || missesOff) return { error: 'Этого промаха уже нет' };
      for (const item of current.misses.values()) item.marks.delete(id);
      chosen.marks.add(id);
      changed();
      return { ok: true };
    },
    drawReact(id, { turnId, reaction }) {
      const current = activeTurn(turnId);
      if (!current?.solved.has(id)) return { error: 'Отвечать художнику могут угадавшие' };
      if (!Number.isInteger(reaction) || reaction < 0 || reaction >= REACTIONS) return { error: 'Нет такого ответа' };
      if (current.reactions.get(id) === reaction) return { ok: true };
      current.reactions.set(id, reaction);
      changed();
      return { ok: true };
    },
    drawVote(id, { target }) {
      const open = shownPages();
      if (!open.length || phase === 'draw-favorite') return { error: 'Голосование закончилось' };
      const chosen = open.find(shown => shown.id === target);
      if (!players.has(id) || !chosen || isArtist(chosen, id)) return { error: 'За этот ход нельзя голосовать' };
      if (votes.get(id) === target) return { ok: true };
      votes.set(id, target);
      if (phase === 'draw-vote' && everyoneVoted()) countVotes();
      changed();
      return { ok: true };
    },
    // finished drawings are public, a screen that missed the strokes asks for them here
    drawSketch(id, { board }) {
      const found = shownPages().flatMap(shown => shown.boards).find(item => item.id === board);
      return found ? { segments: found.segments } : { error: 'Нет такого рисунка' };
    },
  };

  const hostActions = {
    drawMisses({ off }) {
      if (off !== true || !phase) return { error: 'Промахи сейчас не показываем' };
      missesOff = true;
      if (turn) turn.miss = null;
      changed();
      return { ok: true };
    },
    drawVoid({ turnId }) {
      if (!turn || turn.id !== turnId || !['draw', 'draw-result'].includes(phase)) return { error: 'Этот ход уже закончился' };
      for (const [id, gain] of Object.entries(turn.gained)) {
        const player = players.get(id);
        if (player) player.score -= gain;
      }
      if (!upcoming) prepareTurn();
      openIntro();
      changed();
      return { ok: true };
    },
  };

  // ход двигает общая команда next, она уже закрыта ключом ведущего
  function advance({ phase: seenPhase, turnId }) {
    if (!phase) return null;
    const current = shownTurn();
    if (seenPhase !== phase || (current?.id ?? turnId) !== turnId) return { ok: true };
    if (phase === 'draw') reveal();
    else if (phase === 'draw-result' && turn.step === 'points') nextTurn();
    else if (phase === 'draw-vote') countVotes();
    else if (phase === 'draw-favorite') finish();
    else return { ok: true };
    changed();
    return { ok: true };
  }

  // ---------- snapshots ----------
  function shownPages() {
    if (phase === 'draw-gallery') return gallery.slice(0, page + 1);
    return ['draw-vote', 'draw-favorite'].includes(phase) ? gallery : [];
  }

  function shownTurn() {
    if (phase === 'draw-gallery') return gallery[page];
    return phase === 'draw-intro' ? upcoming : turn;
  }

  function progress() {
    meetNewcomers();
    if (!people.size) return null;
    // in the gallery every page is a round of its own, the tv uses it to notice the change
    const totals = phase === 'draw-gallery' ? { round: page + 1, totalRounds: gallery.length }
      : { round: Math.max(1, opened + (phase === 'draw-intro' ? 1 : 0)), totalRounds: Math.max(1, totalTurns()) };
    return phase ? { ...totals, phase, remainingMs: remainingMs() } : totals;
  }

  const showBoards = ({ boards }) => boards.map(({ id, artist, segments, gone }) => ({ id, artist, name: nameOf(artist), size: segments.length, gone }));
  const showPage = shown => ({ id: shown.id, word: shown.card.text, boards: showBoards(shown) });

  function publicState() {
    if (!phase) return favorites.length ? { id: null, favorites: favorites.map(showPage) } : null;
    const shown = shownTurn();
    const drawing = phase === 'draw';
    const step = phase === 'draw-result' ? turn.step : null;
    const state = {
      id: shown?.id ?? null,
      boards: shown && phase !== 'draw-wait' ? showBoards(shown) : [],
      missesOff,
      pages: shownPages().map(showPage),
      voted: votes.size,
      favorites: phase === 'draw-favorite' ? favorites.map(showPage) : [],
    };
    if (!drawing && !step) return state;
    const points = step === 'points';
    return {
      ...state,
      mask: drawing ? Object.fromEntries(LOCALES.map(locale => [locale, maskWord(turn.card.text[locale], turn.hint)])) : null,
      guessers: guessers().length,
      solved: [...turn.solved.keys()].map(id => ({ id, name: nameOf(id) })),
      reactions: Array.from({ length: REACTIONS }, (_, index) => [...turn.reactions.values()].filter(value => value === index).length),
      step,
      miss: step === 'miss' ? turn.miss : null,
      word: step && step !== 'miss' ? turn.card.text : null,
      gained: points ? turn.gained : null,
      next: points && upcoming ? upcoming.boards.map(({ artist }) => nameOf(artist)) : null,
    };
  }

  function privateState(id, connection) {
    if (!phase || !id || phase === 'draw-wait') return null;
    const mine = {};
    if (upcoming && isArtist(upcoming, id)) {
      const chooses = upcoming.boards[0].artist === id;
      mine.upcoming = {
        id: upcoming.id,
        chooser: chooses ? null : nameOf(upcoming.boards[0].artist),
        choices: chooses && !upcoming.card ? upcoming.choices.map(card => ({ id: card.id, text: card.text })) : null,
        word: upcoming.card?.text ?? null,
      };
    }
    if (phase === 'draw' && isArtist(turn, id)) {
      mine.word = turn.card.text;
      mine.board = turn.boards.find(board => board.artist === id).id;
      // рисует только последнее подключение, если игрок открыл игру на двух устройствах
      if (latestConnection(id) === connection) {
        if (!connection.inkSession) {
          connection.inkSession = randomUUID();
          // the screen that was drawing before has to hear about it at once
          clearTimeout(watchTimer);
          watchTimer = setTimeout(changed, 0);
        }
        mine.inkSession = connection.inkSession;
        turn.boards.find(board => board.artist === id).inkSession = connection.inkSession;
      }
      mine.misses = missesOff ? [] : [...turn.misses.values()].slice(-3).map(miss => miss.text);
    }
    if (turn?.solved.has(id)) mine.gain = turn.solved.get(id);
    if (phase === 'draw' && turn.solved.has(id)) {
      const misses = missesOff ? [] : [...turn.misses.values()].filter(miss => miss.fit);
      mine.misses = misses.slice(-6).map(miss => ({ id: miss.id, text: miss.text, marked: miss.marks.has(id) }));
      mine.reaction = turn.reactions.get(id) ?? null;
    }
    if (shownPages().length) mine.vote = votes.get(id) ?? null;
    return mine;
  }

  return {
    limits: { min: 2 }, stateField: 'drawing', durationMs: DRAW_MS,
    start, stop, presenceChanged, advance, progress, playerActions, hostActions,
    played: id => people.has(id),
    connected: send => {
      for (const board of turn?.boards ?? []) send('ink', { id: board.id, segments: board.segments, reset: true });
    },
    publicState, privateState,
  };
}

module.exports = { createDraw, SECONDS };
