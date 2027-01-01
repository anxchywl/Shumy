const { randomUUID } = require('crypto');
const { QUESTIONS } = require('./crowd-questions');

// все секунды партии здесь, их поправит живой плейтест
const SECONDS = {
  answer: 20, ready: 2, drop: 2, second: 8, talk: 5, runnerUp: 3, leader: 1, points: 1,
  result: 6, more: 15, skip: 3, wait: 20, tick: 1, place: 3,
};
const ROUNDS = 7;
const MIN_PLAYERS = 4;
const MIN_ANSWERS = 2;
const PERCENTS = [30, 40, 50, 60, 70, 80, 90, 100];
const POINTS = { kept: 100, changed: 50, percent: 50, riskWon: 200, riskLost: 100 };
const BOARD = 3;
const MAX_NAMES = 3;
const KEPT_ACTIONS = 64;

const random = list => list[Math.floor(Math.random() * list.length)];
// доля до целого, половина вверх
const percentOf = (count, total) => Math.floor((200 * count + total) / (2 * total));

function createCrowd({ players, changed }) {
  const shown = new Map(); // id вопроса -> номер показа, живёт, пока открыта комната
  let shows = 0;
  let game = null;

  const error = (message, status = 409) => ({ error: message, status });
  const online = () => [...players.values()].filter(player => player.online);
  const isFinale = () => game.number === ROUNDS;
  const lineup = () => ({ count: online().length, min: MIN_PLAYERS, missing: Math.max(0, MIN_PLAYERS - online().length) });

  function stop() {
    clearTimeout(game?.timer);
    clearTimeout(game?.ticker);
    game = null;
  }
  function arm(ms, callback) {
    clearTimeout(game.timer);
    const current = game;
    game.next = callback;
    game.endsAt = Date.now() + ms;
    game.timer = setTimeout(() => { if (game === current) callback(); }, ms);
  }
  function enter(phase, seconds, next) {
    clearTimeout(game.ticker);
    Object.assign(game, { phase, version: game.version + 1, step: 1, closing: false, awaited: [], actions: new Map() });
    arm(seconds * 1000, next);
    game.fullEndsAt = game.endsAt;
    changed();
  }
  function step(seconds, next) {
    game.step += 1;
    game.version += 1;
    arm(seconds * 1000, next);
    changed();
  }

  function start() {
    const { missing } = lineup();
    if (missing) return { ...error('Для «Угадай зал» нужны четыре игрока на связи'), reason: 'playersNeed', ...lineup() };
    stop();
    game = { id: randomUUID(), version: 0, number: 0, empty: 0, waited: false, final: null, timer: null, ticker: null, endsAt: 0 };
    for (const player of players.values()) player.score = 0;
    openRound();
    return { ok: true };
  }

  // ---------- вопрос ----------
  function pickQuestion() {
    const fresh = QUESTIONS.filter(question => !shown.has(question.id));
    game.repeated = !fresh.length;
    const question = fresh.length ? random(fresh) : QUESTIONS.reduce((a, b) => shown.get(a.id) <= shown.get(b.id) ? a : b);
    shown.set(question.id, ++shows);
    return question;
  }
  function openRound() {
    Object.assign(game, {
      // незасчитанный вопрос заменяет запасной под тем же номером
      number: game.number + (game.empty ? 0 : 1), question: pickQuestion(),
      picks: { answer: new Map(), predict: new Map(), percent: new Map(), risk: new Map(), empty: new Map() }, second: new Map(),
      counts: [], open: new Map(), finalists: [], present: new Set(), outcomes: new Map(), result: null,
      surprise: new Map(), names: [], refused: new Set(), extended: false,
    });
    enter('answer', SECONDS.answer, closeAnswers);
  }

  const readySteps = () => ['answer', 'predict', isFinale() ? 'risk' : 'percent'];
  const isReady = id => game.phase === 'second' ? game.second.has(id) : readySteps().every(name => game.picks[name].has(id));
  // все готовы: остаются две секунды на замену. обновление страницы тоже выглядит как уход,
  // поэтому вернувшемуся неготовому отдаём прежний срок
  function presenceChanged(leftId) {
    if (!game) return;
    forget(leftId);
    if (!['answer', 'second'].includes(game.phase)) return;
    const left = game.endsAt - Date.now();
    const pause = closingMs();
    if (game.closing) {
      if (!game.awaited.some(id => players.get(id)?.online && !isReady(id))) return;
      game.closing = false;
      arm(Math.max(0, game.fullEndsAt - Date.now()), game.next);
    } else if (online().length && online().every(player => isReady(player.id)) && left > pause) {
      game.closing = true;
      game.awaited = [...players.values()].filter(player => !player.online && !isReady(player.id)).map(player => player.id);
      arm(pause, game.next);
    }
  }
  // на спор вслух остаётся пять секунд от начала второго шанса, даже если все нажали сразу
  function closingMs() {
    const talkEndsAt = game.phase === 'second' ? game.fullEndsAt - (SECONDS.second - SECONDS.talk) * 1000 : 0;
    return Math.max(SECONDS.ready * 1000, talkEndsAt - Date.now());
  }
  // вышедший может войти заново другим игроком, его прежний голос не должен остаться вторым
  function forget(id) {
    if (!id) return;
    if (game.phase === 'answer') for (const picks of Object.values(game.picks)) picks.delete(id);
    if (game.phase === 'result') game.surprise.delete(id);
  }

  function closeAnswers() {
    const { picks, question } = game;
    if (picks.answer.size < MIN_ANSWERS) return skip();
    game.empty = 0;
    game.counts = question.options.map((_, index) => [...picks.answer.values()].filter(answer => answer === index).length);
    const most = Math.max(...game.counts);
    if (game.counts.filter(count => count === most).length > 2) {
      game.present = new Set(players.keys());
      return toResult();
    }
    game.finalists = game.counts.map((_, index) => index);
    dropLowest();
    enter('drop', SECONDS.drop, () => {
      dropLowest();
      step(SECONDS.drop, () => enter('second', SECONDS.second, reveal));
    });
  }
  // из равных выбывает случайный, оставшиеся стоят в порядке вопроса
  function dropLowest() {
    const least = Math.min(...game.finalists.map(index => game.counts[index]));
    const lowest = random(game.finalists.filter(index => game.counts[index] === least));
    game.finalists = game.finalists.filter(index => index !== lowest);
    game.open.set(lowest, least);
  }

  // ---------- развязка ----------
  const leaders = () => game.finalists.filter(index => game.counts[index] === Math.max(...game.counts));
  const share = () => percentOf(Math.max(...game.counts), game.picks.answer.size);
  function reveal() {
    game.present = new Set(players.keys());
    const first = leaders();
    for (const index of game.finalists) if (!first.includes(index)) game.open.set(index, game.counts[index]);
    enter('reveal', SECONDS.runnerUp, () => {
      for (const index of first) game.open.set(index, game.counts[index]);
      step(SECONDS.leader, () => {
        // счёт виден всем в общем снимке, поэтому раньше этой секунды его не трогаем
        addPoints();
        step(SECONDS.points, toResult);
      });
    });
  }
  function nearestPercents() {
    const entries = isFinale() ? [] : [...game.picks.percent].filter(([id]) => players.has(id));
    const best = Math.min(...entries.map(([, percent]) => Math.abs(percent - share())));
    return entries.filter(([, percent]) => Math.abs(percent - share()) === best).map(([id]) => id);
  }
  function addPoints() {
    const first = leaders();
    const nearest = nearestPercents();
    for (const player of players.values()) {
      if (!game.present.has(player.id)) continue;
      const predicted = game.picks.predict.get(player.id);
      const choice = game.second.get(player.id) ?? predicted;
      const risky = isFinale() && game.picks.risk.get(player.id) === true;
      const right = choice === undefined ? null : first.includes(choice);
      const close = game.picks.percent.has(player.id) ? nearest.includes(player.id) : null;
      let points = 0;
      if (right) points = choice !== predicted ? POINTS.changed : risky ? POINTS.riskWon : POINTS.kept;
      else if (right === false && risky) points = -POINTS.riskLost;
      if (close) points += Math.round(POINTS.percent / nearest.length);
      const before = player.score;
      player.score = Math.max(0, before + points);
      game.outcomes.set(player.id, { right, close, risky, points: player.score - before });
    }
  }

  function toResult() {
    const { counts, picks } = game;
    const answered = picks.answer.size;
    const most = Math.max(...counts);
    const first = counts.flatMap((count, index) => count === most ? [index] : []);
    const kind = first.length > 2 ? 'split' : first.length === 2 ? 'tie' : most === answered ? 'all' : 'one';
    const outcomes = [...game.outcomes.values()];
    game.result = {
      kind, counts, leaders: kind === 'split' ? [] : first, share: kind === 'split' ? null : share(), answered,
      right: outcomes.filter(outcome => outcome.right).length, close: kind === 'split' || isFinale() ? null : outcomes.filter(outcome => outcome.close).length,
      single: counts.flatMap((count, index) => count === 1 ? [index] : []),
    };
    enter('result', SECONDS.result, proceed);
  }

  function skip() {
    game.empty += 1;
    if (lineup().missing) pause();
    else if (game.empty > 1) toFinal();
    else enter('skip', SECONDS.skip, proceed);
  }
  function proceed() {
    if (game.phase === 'result' && isFinale()) toFinal();
    else if (lineup().missing) pause();
    else openRound();
  }
  function pause() {
    if (game.waited) return toFinal();
    game.waited = true;
    enter('wait', SECONDS.wait, toFinal);
    watchLineup();
  }
  // вход в комнату не всегда приходит через presenceChanged, поэтому состав сверяем сами
  function watchLineup() {
    const current = game;
    game.ticker = setTimeout(() => {
      if (game !== current) return;
      if (lineup().missing) watchLineup();
      else openRound();
    }, SECONDS.tick * 1000);
  }

  // ---------- места ----------
  function ranking() {
    const ranked = [...players.values()].filter(player => player.score > 0).sort((a, b) => b.score - a.score);
    let place = 0;
    return ranked.map(({ id, score }, index) => {
      if (score !== ranked[index - 1]?.score) place = index + 1;
      return { id, score, place };
    });
  }
  function toFinal() {
    const places = ranking();
    game.final = { places, steps: [3, 2, 1].filter(value => places.some(({ place }) => place === value)), open: 0 };
    enter('final', SECONDS.place, nextPlace);
    if (!game.final.steps.length) clearTimeout(game.timer);
  }
  function nextPlace() {
    game.final.open += 1;
    step(SECONDS.place, nextPlace);
    if (finished()) clearTimeout(game.timer);
  }
  const finished = () => game.phase === 'final' && game.final.open >= game.final.steps.length;
  const openPlaces = () => game.final.steps.slice(0, game.final.open);

  // ---------- команды ----------
  const isOption = value => Number.isInteger(value) && value >= 0 && value < game.question.options.length;
  const PICKS = {
    answer: isOption,
    predict: isOption,
    percent: value => !isFinale() && PERCENTS.includes(value),
    risk: value => isFinale() && typeof value === 'boolean',
    empty: isOption,
  };
  const stale = body => !game || body.round !== game.id || body.v !== game.version;
  // повтор с тем же номером не перебивает выбор, сделанный после него
  function repeated(id, actionId) {
    const seen = game.actions.get(id) ?? new Set();
    game.actions.set(id, seen);
    if (seen.has(actionId)) return true;
    seen.add(actionId);
    if (seen.size > KEPT_ACTIONS) seen.delete(seen.values().next().value);
    return false;
  }
  function act(id, body, phase, valid, apply) {
    if (!id || !players.has(id)) return error('Сначала войди в игру', 403);
    if (stale(body) || game.phase !== phase || Date.now() >= game.endsAt) return error('Время этого шага вышло');
    if (typeof body.actionId !== 'string' || !/^[a-f0-9-]{32,36}$/.test(body.actionId)) return error('Некорректный запрос', 400);
    if (!valid()) return error('Нет такого варианта', 400);
    if (!repeated(id, body.actionId)) apply();
    return { ok: true };
  }
  const playerActions = {
    crowdPick(id, body) {
      const name = typeof body.step === 'string' && Object.hasOwn(PICKS, body.step) ? body.step : null;
      return act(id, body, 'answer', () => name && PICKS[name](body.value), () => {
        game.picks[name].set(id, body.value);
        // вопрос для ожидания личный, о нём не рассылаем
        if (name === 'empty') return;
        presenceChanged();
        changed();
      });
    },
    crowdSecond: (id, body) => act(id, body, 'second', () => game.finalists.includes(body.option), () => {
      game.second.set(id, body.option);
      presenceChanged();
      changed();
    }),
    crowdSurprise: (id, body) => act(id, body, 'result', () => typeof body.surprised === 'boolean', () => {
      game.surprise.set(id, body.surprised);
      changed();
    }),
    crowdName: (id, body) => act(id, body, 'result', () => canName(id), () => {
      if (game.names.some(person => person.id === id) || game.refused.has(id)) return;
      const { name, color, avatar } = players.get(id);
      if (namingIsSafe(id)) game.names.push({ id, name, color, avatar, option: game.picks.answer.get(id) });
      else game.refused.add(id);
      changed();
    }),
  };
  const canName = id => game.picks.answer.has(id) && game.result.kind !== 'all';
  // участник знает свой голос и вычитает его, поэтому ответы неназванных должны различаться и без любого из них
  function namingIsSafe(id) {
    const unnamed = [...game.picks.answer].filter(([other]) => other !== id && !game.names.some(person => person.id === other)).map(([, answer]) => answer);
    return game.names.length < MAX_NAMES && unnamed.every((_, skipped) => new Set(unnamed.filter((_, index) => index !== skipped)).size > 1);
  }

  // опоздавшее нажатие ведущего не ошибка
  const hostActions = {
    crowdAdvance(body) {
      if (stale(body) || ['drop', 'reveal'].includes(game.phase) || finished()) return { ok: true };
      if (game.phase === 'final') {
        game.final.open = game.final.steps.length - 1;
        nextPlace();
      } else game.next();
      return { ok: true };
    },
    crowdMore(body) {
      if (stale(body) || game.phase !== 'result' || game.extended) return { ok: true };
      game.extended = true;
      arm(game.endsAt - Date.now() + SECONDS.more * 1000, game.next);
      changed();
      return { ok: true };
    },
    crowdNext(body) {
      if (stale(body) || !finished()) return { ok: true };
      return start();
    },
  };

  // ---------- снимки ----------
  function publicState() {
    if (!game) return null;
    const { phase, final, question } = game;
    const asking = !['wait', 'final'].includes(phase);
    const connected = online();
    const choosing = ['answer', 'second'].includes(phase);
    const revealed = phase === 'reveal' && game.step > 1;
    return {
      id: game.id, version: game.version, phase, step: game.step, number: game.number, total: ROUNDS, finale: isFinale(), repeated: game.repeated,
      question: asking ? question.text : null, options: asking ? question.options : null,
      deadlineInMs: finished() ? 0 : Math.max(0, game.endsAt - Date.now()),
      ready: choosing ? connected.filter(player => isReady(player.id)).length : null, eligible: connected.length,
      open: ['drop', 'second', 'reveal'].includes(phase) ? Object.fromEntries(game.open) : null,
      finalists: ['second', 'reveal'].includes(phase) ? game.finalists : null,
      leaders: revealed ? leaders() : null, share: revealed ? share() : null,
      result: phase === 'result' ? {
        ...game.result, names: game.names, canExtend: !game.extended,
        surprise: { yes: [...game.surprise.values()].filter(Boolean).length, total: game.surprise.size },
      } : null,
      board: ['result', 'wait'].includes(phase) ? board() : null,
      lineup: ['wait', 'final'].includes(phase) ? lineup() : null,
      final: final && { steps: final.steps, open: final.open, done: finished(), places: final.places.filter(({ place }) => openPlaces().includes(place)) },
    };
  }
  function board() {
    const places = ranking();
    const top = places.slice(0, BOARD);
    return { top, more: places.slice(BOARD).filter(({ place }) => place === top.at(-1).place).length };
  }

  function privateState(id) {
    if (!game || !id || !players.has(id)) return null;
    const { phase, picks, final } = game;
    const pick = name => picks[name].get(id) ?? null;
    const late = ['reveal', 'result'].includes(phase) && !game.present.has(id);
    const scored = phase === 'result' || (phase === 'reveal' && game.step > 2);
    const mine = {
      late, answer: pick('answer'), predict: pick('predict'), percent: pick('percent'), risk: pick('risk'), empty: pick('empty'),
      second: game.second.get(id) ?? null, outcome: scored ? game.outcomes.get(id) ?? null : null,
      place: null, score: null, surprise: null, naming: null, emptyHit: null, emptyCount: null,
    };
    if (phase === 'result' || phase === 'wait') mine.place = ranking().find(entry => entry.id === id)?.place ?? null;
    if (phase === 'result') {
      mine.emptyCount = game.counts.filter(count => count === 0).length;
      mine.emptyHit = mine.empty === null ? null : mine.empty === mine.emptyCount;
      mine.surprise = game.surprise.get(id) ?? null;
      mine.naming = !canName(id) ? null : game.names.some(person => person.id === id) ? 'shown' : game.refused.has(id) ? 'full' : 'can';
    }
    // своё место телефон показывает вместе с тв, четвёртым и дальше ждать нечего
    if (phase === 'final') {
      const entry = final.places.find(place => place.id === id);
      if (!entry) mine.place = finished() ? 0 : null;
      else if (entry.place > 3 || openPlaces().includes(entry.place)) Object.assign(mine, { place: entry.place, score: entry.score });
    }
    return mine;
  }

  return { limits: { min: MIN_PLAYERS }, versioned: true, start, stop, presenceChanged, playerActions, hostActions, publicState, privateState };
}

module.exports = { createCrowd, SECONDS };
