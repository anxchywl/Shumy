const { randomUUID } = require('crypto');
const { QUESTIONS } = require('./vote-questions');

// все секунды партии здесь, их поправит живой плейтест
const SECONDS = {
  question: 5, swapDelay: 1, vote: Number(process.env.VOTE_SECONDS) || 15, tick: 1,
  suspense: 2, name: 4, reply: 8, away: 2, result: 3, skip: 3, wait: 15, place: 3, deeds: 4,
};
const ROUNDS = 8;
const MIN_PLAYERS = 4;
const MIN_NAMES = 3;
const MIN_VOTES = 4;
const MAX_NAMES = 12;
const FEW_NAMES = 4;
const SWAPS_PER_ROUND = 3;
const SWAPS_PER_PLAYER = 3;
const MIN_SCORED_ROUNDS = 3;
const BIG_PARTY = 7;
const TV_PLACES = 3;
const TV_DEEDS = 8;
const DECKS = { work: ['work'], friends: ['friends', 'work'] };

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function createVote({ players, changed }) {
  // живут, пока открыта комната
  const voteOnly = new Set();
  const shown = new Map(); // id вопроса -> номер показа
  const swapped = new Set();
  let shows = 0;
  let deck = 'work';
  let game = null;

  const error = (message, status = 409) => ({ error: message, status });
  const online = () => [...players.values()].filter(player => player.online);
  const eligible = () => online().filter(player => !voteOnly.has(player.id));

  function availability() {
    const count = online().length;
    const missing = Math.max(0, MIN_PLAYERS - count);
    const reason = missing ? 'playersNeed' : eligible().length < MIN_NAMES ? 'voteNames' : null;
    return { reason, min: MIN_PLAYERS, max: null, count, missing };
  }

  function stop() {
    clearTimeout(game?.timer);
    clearTimeout(game?.ticker);
    game = null;
  }
  function arm(seconds, callback) {
    clearTimeout(game.timer);
    const current = game;
    game.next = callback;
    game.endsAt = Date.now() + seconds * 1000;
    game.timer = setTimeout(() => { if (game === current) callback(); }, seconds * 1000);
  }
  function everySecond(callback) {
    const current = game;
    game.ticker = setTimeout(() => {
      if (game !== current) return;
      everySecond(callback);
      callback();
    }, SECONDS.tick * 1000);
  }
  function enter(phase, seconds, next) {
    clearTimeout(game.ticker);
    game.phase = phase;
    game.version += 1;
    arm(seconds, next);
    changed();
  }

  function start() {
    const { reason, ...counts } = availability();
    if (reason) return { ...error('Не хватает игроков для голосования'), reason, ...counts };
    stop();
    game = {
      id: randomUUID(), version: 0, phase: '', number: 0, question: null, names: [], rested: [], leaders: [], named: new Map(),
      swaps: 0, swapsBy: new Map(), askedAt: 0, votes: new Map(), counted: new Set(), deals: new Map(), present: new Set(),
      result: null, replies: new Map(), replyGuesses: new Map(), replyEndsAt: 0,
      scores: new Map(), misses: new Map(), scoredRounds: 0, deeds: new Map(), waited: false, final: null, next: null, timer: null, ticker: null, endsAt: 0,
    };
    for (const player of players.values()) player.score = 0;
    openRound();
    return { ok: true };
  }

  // ---------- вопрос ----------
  const random = list => list[Math.floor(Math.random() * list.length)];
  const oldest = list => list.reduce((a, b) => shown.get(a.id) <= shown.get(b.id) ? a : b);
  function pickQuestion(soft) {
    const decks = soft ? ['work'] : DECKS[deck];
    const pool = QUESTIONS.filter(question => question.soft === soft && decks.includes(question.deck));
    for (const name of decks) {
      const fresh = pool.filter(question => question.deck === name && !shown.has(question.id));
      if (fresh.length) return random(fresh);
    }
    const kept = pool.filter(question => !swapped.has(question.id));
    return oldest(kept.length ? kept : pool);
  }
  function ask(soft = false) {
    game.question = pickQuestion(soft);
    shown.set(game.question.id, ++shows);
    game.askedAt = Date.now();
    enter('question', SECONDS.question, toVote);
  }

  function pickNames() {
    const all = eligible();
    const rested = all.filter(player => !game.leaders.includes(player.id));
    const pool = rested.length >= MIN_NAMES ? rested : all;
    game.rested = all.filter(player => !pool.includes(player)).map(player => player.id);
    let names = pool;
    // в большой компании имена идут по очереди из всех
    if (pool.length > MAX_NAMES) {
      names = shuffle([...pool]).sort((a, b) => (game.named.get(a.id) ?? 0) - (game.named.get(b.id) ?? 0)).slice(0, FEW_NAMES);
    }
    for (const { id } of names) game.named.set(id, game.number);
    return names.map(({ id, name, color, avatar }) => ({ id, name, color, avatar }));
  }
  function openRound() {
    Object.assign(game, {
      number: game.number + 1, swaps: 0, votes: new Map(), counted: new Set(), deals: new Map(), present: new Set(),
      result: null, replies: new Map(), replyGuesses: new Map(),
    });
    game.names = pickNames();
    ask();
  }

  // ---------- голос ----------
  const allVoted = () => online().length > 0 && online().every(player => game.votes.has(player.id));
  function toVote() {
    enter('vote', SECONDS.vote, closeVote);
    // снимок уходит каждую секунду, был голос или нет, иначе его время выдало бы человека
    everySecond(() => {
      const ready = allVoted() && online().every(player => game.counted.has(player.id));
      if (ready) return closeVote();
      game.counted = new Set(game.votes.keys());
      changed();
    });
  }
  function closeVote() {
    game.present = new Set(players.keys());
    if (game.votes.size < MIN_VOTES) {
      game.leaders = [];
      game.result = { kind: 'skip', leaders: [] };
      enter('skip', SECONDS.skip, proceed);
    } else enter('suspense', SECONDS.suspense, toName);
  }
  function toName() {
    const tally = new Map();
    for (const target of game.votes.values()) tally.set(target, (tally.get(target) ?? 0) + 1);
    const most = Math.max(...tally.values());
    const leaders = game.names.filter(({ id }) => tally.get(id) === most);
    const kind = leaders.length === 1 ? 'one' : leaders.length === 2 ? 'two' : 'split';
    game.leaders = kind === 'split' ? [] : leaders.map(({ id }) => id);
    game.result = { kind, leaders: kind === 'split' ? [] : leaders };
    for (const id of game.votes.keys()) if (!game.scores.has(id)) game.scores.set(id, 0);
    // при ничьей очков нет: почти все попали, и места выдали бы остальных
    if (kind === 'one') {
      game.scoredRounds += 1;
      for (const [id, target] of game.votes) {
        const column = game.leaders.includes(target) ? game.scores : game.misses;
        column.set(id, (column.get(id) ?? 0) + 1);
      }
    }
    enter('name', SECONDS.name, kind === 'split' ? toResult : toReply);
  }

  // ---------- ответ героя ----------
  const silentHeroes = () => game.leaders.filter(id => !game.replies.has(id));
  const heroWaiting = () => silentHeroes().some(id => players.get(id)?.online);
  function toReply() {
    game.replyEndsAt = Date.now() + SECONDS.reply * 1000;
    enter('reply', heroWaiting() ? SECONDS.reply : SECONDS.away, toResult);
  }
  // обновление страницы тоже выглядит как уход, поэтому вернувшийся герой получает прежний срок
  function presenceChanged(leftId) {
    if (leftId) voteOnly.delete(leftId);
    if (game?.phase !== 'reply') return;
    const left = game.replyEndsAt - Date.now();
    arm(Math.max(0, heroWaiting() ? left : Math.min(left, SECONDS.away * 1000)) / 1000, toResult);
  }
  function toResult() {
    for (const person of game.result.leaders) {
      const admitted = game.replies.get(person.id) ?? null;
      const before = game.deeds.get(person.id);
      if (!before || (admitted && !before.admitted)) game.deeds.set(person.id, { person, question: game.question.text, admitted: admitted === true });
    }
    enter('result', SECONDS.result, proceed);
  }

  function proceed() {
    if (game.number >= ROUNDS) return toFinal();
    if (!availability().reason) return openRound();
    if (game.waited) return toFinal();
    game.waited = true;
    enter('wait', SECONDS.wait, toFinal);
    everySecond(() => { if (!availability().reason) openRound(); });
  }

  // ---------- конец ----------
  // одни попадания или одни промахи раскрыли бы каждый голос; в большой компании ноль не виден, пока с очками есть кто-то ещё вне экрана
  function placesAreSafe(voters, places) {
    const shown = places.filter(({ place }) => place <= TV_PLACES);
    const missed = ({ id }) => game.misses.has(id);
    if (voters.length < BIG_PARTY) return places.length === voters.length && places.every(missed);
    return shown.every(missed) && (places.length === voters.length || shown.length < places.length);
  }
  function toFinal() {
    const voters = [...game.scores.keys()].filter(id => players.has(id) && (game.scores.get(id) || game.misses.has(id)));
    const ranked = voters.map(id => [id, game.scores.get(id)]).filter(([, score]) => score > 0).sort((a, b) => b[1] - a[1]);
    let place = 0;
    const all = ranked.map(([id, score], index) => {
      if (score !== ranked[index - 1]?.[1]) place = index + 1;
      return { id, place };
    });
    // ушедшего на экране нет, но его голоса видны из счёта остальных
    const gone = [...game.scores.keys()].filter(id => !players.has(id));
    const goneAreSafe = gone.every(id => Boolean(game.scores.get(id)) === game.misses.has(id));
    const counted = game.scoredRounds >= MIN_SCORED_ROUNDS && goneAreSafe && placesAreSafe(voters, all);
    const places = counted ? all : [];
    const deeds = shuffle([...game.deeds.values()]).sort((a, b) => b.admitted - a.admitted);
    game.final = { counted, places, deeds, step: 0, steps: [...[3, 2, 1].filter(value => places.some(entry => entry.place === value)), 'deeds'] };
    enter('final', SECONDS.place, nextStep);
    if (game.final.steps.length === 1) nextStep();
  }
  function nextStep() {
    const { final } = game;
    final.step += 1;
    game.version += 1;
    if (final.step < final.steps.length) arm(SECONDS.place, nextStep);
    else clearTimeout(game.timer);
    changed();
  }
  const finished = () => game.phase === 'final' && game.final.step >= game.final.steps.length;

  // ---------- команды ----------
  const stale = body => !game || body.round !== game.id || body.v !== game.version;
  const playerActions = {
    vote(id, body) {
      if (!id || !players.has(id)) return error('Сначала войди в игру', 403);
      if (stale(body) || game.phase !== 'vote' || Date.now() >= game.endsAt) return error('Голосование уже закрыто');
      if (!game.names.some(person => person.id === body.target)) return error('Нет такого имени', 400);
      if (!game.votes.has(id)) game.votes.set(id, body.target);
      return { ok: true, choice: game.votes.get(id) };
    },
    // ответ одинаков для всех, остаток замен приходит в личном снимке
    voteSwap(id, body) {
      if (!id || !players.has(id) || stale(body) || game.phase !== 'question' || game.swaps >= SWAPS_PER_ROUND) return { ok: true };
      const used = game.swapsBy.get(id) ?? 0;
      if (used >= SWAPS_PER_PLAYER || Date.now() - game.askedAt < SECONDS.swapDelay * 1000) return { ok: true };
      game.swapsBy.set(id, used + 1);
      game.swaps += 1;
      swapped.add(game.question.id);
      ask(game.swaps === SWAPS_PER_ROUND);
      return { ok: true };
    },
    // прогноз личный: о нём не рассылаем, чтобы время снимка ничего не выдало
    voteGuess(id, body) {
      if (!id || !players.has(id)) return error('Сначала войди в игру', 403);
      if (typeof body.guess !== 'boolean') return error('Выбери ответ', 400);
      if (stale(body) || Date.now() >= game.endsAt) return error('Время вышло');
      if (game.phase === 'vote') game.deals.set(id, body.guess);
      else if (game.phase === 'reply' && !game.leaders.includes(id)) game.replyGuesses.set(id, body.guess);
      else return error('Время вышло');
      return { ok: true };
    },
    voteReply(id, body) {
      if (typeof body.admit !== 'boolean') return error('Выбери ответ', 400);
      if (stale(body) || game.phase !== 'reply' || !game.leaders.includes(id)) return error('Время вышло');
      if (!game.replies.has(id)) {
        game.replies.set(id, body.admit);
        if (!silentHeroes().length) toResult();
        else {
          presenceChanged();
          changed();
        }
      }
      return { ok: true };
    },
    voteOnly(id, body) {
      if (!id || !players.has(id)) return error('Сначала войди в игру', 403);
      if (typeof body.on !== 'boolean') return error('Некорректный запрос', 400);
      if (body.on) voteOnly.add(id);
      else voteOnly.delete(id);
      changed();
      return { ok: true };
    },
  };
  const hostActions = {
    voteAdvance(body) {
      if (stale(body) || ['suspense', 'name'].includes(game.phase) || finished()) return { ok: true };
      if (game.phase === 'final') {
        game.final.step = game.final.steps.length - 1;
        nextStep();
      } else game.next();
      return { ok: true };
    },
    voteNext(body) {
      if (stale(body) || !finished()) return { ok: true };
      return start();
    },
  };

  // ---------- снимки ----------
  function publicState() {
    if (!game) return null;
    const { phase, result, final, question } = game;
    const asking = !['wait', 'final'].includes(phase);
    const connected = online();
    return {
      id: game.id, version: game.version, phase, number: game.number, total: ROUNDS,
      question: asking ? question.text : null, names: asking ? game.names : null,
      canSwap: phase === 'question' && game.swaps < SWAPS_PER_ROUND, swapped: phase === 'question' && game.swaps > 0,
      swapInMs: phase === 'question' ? Math.max(0, game.askedAt + SECONDS.swapDelay * 1000 - Date.now()) : 0,
      deadlineInMs: finished() ? 0 : Math.max(0, game.endsAt - Date.now()),
      answered: connected.filter(player => game.counted.has(player.id)).length, eligible: connected.length,
      result: ['name', 'reply', 'result', 'skip'].includes(phase) ? { ...result, replies: Object.fromEntries(game.replies) } : null,
      final: final && finalState(final), lineup: phase === 'final' || phase === 'wait' ? availability() : null,
    };
  }
  function finalState({ places, deeds, step, steps }) {
    const open = steps.slice(0, step);
    return {
      step, steps, done: finished(), places: places.filter(({ place }) => open.includes(place)),
      deeds: open.includes('deeds') ? deeds.slice(0, TV_DEEDS) : [], pageMs: SECONDS.deeds * 1000,
    };
  }

  function outcomeFor(id) {
    const { kind } = game.result;
    const choice = game.votes.get(id);
    const answers = game.leaders.map(hero => game.replies.get(hero));
    const hit = (guess, fact) => guess === undefined || fact === null ? null : guess === fact;
    return {
      score: !choice || kind === 'split' || kind === 'skip' ? 'none' : game.leaders.includes(choice) ? 'hit' : 'miss',
      deal: hit(game.deals.get(id), kind === 'skip' ? null : kind !== 'split'),
      reply: hit(game.replyGuesses.get(id), answers.includes(undefined) || !answers.length ? null : answers.every(Boolean)),
    };
  }
  function privateState(id) {
    if (!id || !players.has(id)) return null;
    const only = voteOnly.has(id);
    if (!game) return only ? { only } : null;
    const { phase, final } = game;
    const closed = ['suspense', 'name', 'reply', 'result', 'skip'].includes(phase);
    const mine = {
      only, resting: game.rested.includes(id), late: closed && !game.present.has(id),
      swapsLeft: SWAPS_PER_PLAYER - (game.swapsBy.get(id) ?? 0), choice: game.votes.get(id) ?? null,
      deal: game.deals.get(id) ?? null, replyGuess: game.replyGuesses.get(id) ?? null,
      outcome: ['result', 'skip'].includes(phase) ? outcomeFor(id) : null, final: null,
    };
    if (final && finished()) {
      mine.final = {
        counted: final.counted, played: game.scores.has(id), place: final.places.find(entry => entry.id === id)?.place ?? null,
        score: final.counted ? game.scores.get(id) ?? null : null, deed: final.deeds.find(({ person }) => person.id === id) ?? null,
      };
    }
    return mine;
  }

  return {
    versioned: true, availability, start, stop, presenceChanged, playerActions, hostActions, publicState, privateState,
    configure({ voteDeck }) {
      if (voteDeck === undefined) return null;
      if (typeof voteDeck !== 'string' || !Object.hasOwn(DECKS, voteDeck)) return error('Нет такой колоды', 400);
      deck = voteDeck;
      return null;
    },
    rootState: ({ inLobby }) => inLobby ? { voteDeck: deck } : {},
  };
}

module.exports = { createVote, SECONDS };
