const { randomUUID } = require('crypto');
const { QUESTIONS } = require('./quiz-questions');

// все секунды партии здесь, их поправит живой плейтест
const SECONDS = {
  intro: 8, answer: 25, number: 25, bet: 20, close: 4, suspense: 3, result: 8, table: 8,
  final: 20, finalStep: 3, tvWait: 120, tvBack: 5,
};
const PARTY = ['choice', 'choice', 'choice', 'number', 'choice', 'choice', 'choice', 'number'];
const TABLE_AFTER = 4;
const START_SCORE = 200;
const STAKES = [{ win: 50, lose: 0 }, { win: 100, lose: 50 }, { win: 200, lose: 200 }];
const SURE = 2;
const AUTHOR_BONUS = 100;
const MAX_NUMBERS = 5;
const MAX_NUMBER = 999999999;
const ASKING = ['answer', 'number', 'bet'];
const needed = kind => PARTY.filter(item => item === kind).length;

// ближайшие к ответу числа остаются всегда, остальные места делятся поровну между прочими
function pickNumbers(values, answer) {
  const distinct = [...new Set(values)].sort((a, b) => a - b);
  const nearest = nearestTo(distinct, answer);
  if (distinct.length <= MAX_NUMBERS) return distinct;
  const others = distinct.filter(value => !nearest.includes(value));
  const places = MAX_NUMBERS - nearest.length;
  const spread = Array.from({ length: places }, (_, index) => others[Math.round(index * (others.length - 1) / (places - 1))]);
  return [...nearest, ...spread].sort((a, b) => a - b);
}

function nearestTo(values, answer) {
  const best = Math.min(...values.map(value => Math.abs(value - answer)));
  return values.filter(value => Math.abs(value - answer) === best);
}

function createQuiz({ players, changed, toFinal }) {
  const shown = new Set();
  let game = null;
  let tvKnown = false;
  let tvSeen = false;

  const error = (message, status = 409) => ({ error: message, status, phase: game?.phase ?? 'lobby', version: game?.version ?? 0 });
  const unseen = kind => QUESTIONS.filter(question => question.kind === kind && !shown.has(question.id));
  const unavailable = () => ['choice', 'number'].some(kind => unseen(kind).length < needed(kind)) ? 'quizEmpty' : null;
  const online = () => [...game.scores.keys()].filter(id => players.get(id)?.online);
  const present = () => [...game.scores].filter(([id]) => players.has(id));
  const stop = () => { clearTimeout(game?.timer); game = null; };

  function arm(seconds, callback) {
    clearTimeout(game.timer);
    const current = game;
    game.next = callback;
    game.endsAt = Date.now() + seconds * 1000;
    game.timer = setTimeout(() => { if (game === current) callback(); }, seconds * 1000);
  }
  function enter(phase, seconds, next) {
    game.phase = phase;
    game.version += 1;
    game.closing = false;
    game.paused = null;
    arm(seconds, next);
    changed();
  }
  function setScore(id, score) {
    game.scores.set(id, score);
    const player = players.get(id);
    if (player) player.score = score;
  }

  function start() {
    const guests = [...players.values()].filter(player => player.online);
    if (guests.length < 2) return error('Для квиза нужны два игрока на связи');
    if (unavailable()) return error('Новые вопросы в этой комнате закончились');
    stop();
    game = {
      id: randomUUID(), version: 0, phase: '', index: 0, question: null, scores: new Map(), late: new Set(), past: [],
      answers: new Map(), bets: new Map(), guesses: null, actions: new Map(), numbers: [], result: null,
      closing: false, paused: null, left: 0, resume: null, places: null, steps: [], step: 0, intuition: null, next: null, timer: null, endsAt: 0,
    };
    for (const player of players.values()) player.score = 0;
    for (const player of guests) setScore(player.id, START_SCORE);
    enter('intro', SECONDS.intro, ask);
    return { ok: true };
  }

  // вход в комнату не всегда приходит через presenceChanged, поэтому новичка ищем при сборке снимка
  function enroll() {
    if (game.places) return;
    for (const player of players.values()) {
      if (!player.online || game.scores.has(player.id)) continue;
      const scores = present().map(([, score]) => score);
      setScore(player.id, scores.length ? Math.min(...scores) : START_SCORE);
      if (['result', 'table'].includes(game.phase)) game.late.add(player.id);
    }
  }

  function ask() {
    const kind = PARTY[game.index];
    let pool = unseen(kind);
    if (game.index === 0) {
      const easiest = Math.min(...pool.map(question => question.level));
      pool = pool.filter(question => question.level === easiest);
    }
    game.question = pool[Math.floor(Math.random() * pool.length)];
    shown.add(game.question.id);
    game.index += 1;
    Object.assign(game, {
      answers: new Map(), bets: new Map(), guesses: { answer: new Map(), number: new Map(), bet: new Map() },
      actions: new Map(), late: new Set(), numbers: [], result: null,
    });
    if (kind === 'choice') enter('answer', SECONDS.answer, toSuspense);
    else enter('number', SECONDS.number, toBets);
  }
  function toBets() {
    game.numbers = pickNumbers([...game.answers.values()].map(({ answer }) => answer), game.question.answer);
    if (game.numbers.length > 1) enter('bet', SECONDS.bet, toSuspense);
    else toSuspense();
  }
  // пауза перед ответом это начало result без результата, счёт до раскрытия не меняется
  function toSuspense() {
    enter('result', SECONDS.suspense, reveal);
  }

  function reveal() {
    const { question, numbers } = game;
    const byNumber = question.kind === 'number';
    const picks = byNumber ? game.bets : game.answers;
    const nearest = byNumber && numbers.length ? nearestTo(numbers, question.answer) : [];
    const right = byNumber ? nearest.map(value => numbers.indexOf(value)) : [question.answer];
    const counts = (byNumber ? numbers : question.options).map(() => 0);
    const outcomes = new Map();
    const sure = { total: 0, right: 0 };
    for (const [id, before] of game.scores) {
      if (game.late.has(id)) continue;
      const pick = picks.get(id);
      const correct = pick ? right.includes(pick.answer) : null;
      let score = before;
      if (pick) {
        counts[pick.answer] += 1;
        const stake = stakes()[pick.confidence ?? 0];
        score = Math.max(0, before + (correct ? stake.win : -stake.lose));
        if (pick.confidence === SURE) {
          sure.total += 1;
          if (correct) sure.right += 1;
        }
      }
      const bonus = nearest.includes(game.answers.get(id)?.answer) ? AUTHOR_BONUS : 0;
      outcomes.set(id, { before, correct, points: score - before, bonus });
      setScore(id, score + bonus);
    }
    const forecasts = forecastResults(counts, right);
    game.past.push({ question, outcomes, answers: game.answers, bets: game.bets, guesses: game.guesses, forecasts, numbers, voided: false });
    game.result = {
      answer: question.answer, fact: question.fact, right, counts, sure, answered: game.answers.size, voided: false,
    };
    enter('result', SECONDS.result, afterResult);
  }
  // какие прогнозы о зале сбылись, пустой список значит, что сравнить не с чем
  function forecastResults(counts, right) {
    const { question, answers, bets, numbers } = game;
    if (question.kind === 'choice') {
      const share = answers.size ? counts[right[0]] / answers.size : null;
      return { answer: share === null ? [] : [share === 0 ? 0 : share < .5 ? 1 : share < 1 ? 2 : 3] };
    }
    const values = [...answers.values()].map(({ answer }) => answer);
    const below = values.filter(value => value < question.answer).length;
    const above = values.filter(value => value > question.answer).length;
    const most = Math.max(...counts);
    return {
      number: below === above ? [] : [below > above ? 0 : 1],
      bet: bets.size ? numbers.map((_, index) => index).filter(index => counts[index] === most) : [],
    };
  }

  function stakes() {
    const factor = game.index === PARTY.length && game.question?.kind === 'number' ? 2 : 1;
    return STAKES.map(({ win, lose }) => ({ win: win * factor, lose: lose * factor }));
  }

  function afterResult() {
    if (online().length > 1 && tvGone()) {
      game.paused = 'tv';
      arm(SECONDS.tvWait, toPodium);
      changed();
      return;
    }
    proceed();
  }
  function proceed() {
    if (game.index === PARTY.length || online().length < 2) toPodium();
    else if (game.index === TABLE_AFTER) enter('table', SECONDS.table, ask);
    else ask();
  }
  // сервер не говорит об уходе тв, но при каждой рассылке спрашивает hostState для экрана ведущего
  function tvGone() {
    tvSeen = false;
    changed();
    return tvKnown && !tvSeen;
  }
  function hostState(connection) {
    if (connection.pid) return null;
    tvKnown = true;
    tvSeen = true;
    if (game?.paused === 'tv') {
      game.paused = null;
      // вернувшийся экран сначала показывает раскрытие, рассылать прямо отсюда нельзя: снимок ещё собирается
      arm(0, () => {
        arm(SECONDS.tvBack, afterResult);
        changed();
      });
    }
    return null;
  }

  function ranking() {
    const ranked = present().sort((a, b) => b[1] - a[1]);
    let place = 0;
    return ranked.map(([id, score], index) => {
      if (score !== ranked[index - 1]?.[1]) place = index + 1;
      return { id, score, place: ranked[0][1] > 0 ? place : null };
    });
  }
  function intuition() {
    const hits = new Map();
    for (const { question, outcomes, voided } of game.past) {
      if (voided || question.kind !== 'number') continue;
      for (const [id, { bonus }] of outcomes) if (bonus && players.has(id)) hits.set(id, (hits.get(id) ?? 0) + 1);
    }
    const best = Math.max(0, ...hits.values());
    return { count: best, ids: [...hits].filter(([, count]) => best && count === best).map(([id]) => id) };
  }

  function toPodium() {
    game.places = ranking();
    game.intuition = intuition();
    const taken = [3, 2, 1].filter(place => game.places.some(entry => entry.place === place));
    game.steps = [...taken, 'intuition'];
    game.step = 0;
    enter('final', SECONDS.finalStep, nextStep);
  }
  function nextStep() {
    game.step += 1;
    game.version += 1;
    const last = game.step >= game.steps.length;
    arm(last ? SECONDS.final - SECONDS.finalStep * game.steps.length : SECONDS.finalStep, last ? finish : nextStep);
    changed();
  }
  function finish() {
    clearTimeout(game.timer);
    game.phase = 'over';
    game.version += 1;
    toFinal();
    changed();
  }
  function revealedPlaces() {
    if (!game.places) return null;
    const open = game.steps.slice(0, game.step);
    const all = open.includes(1) || open.includes('intuition');
    return game.places.filter(({ place }) => all || open.includes(place));
  }

  const submissions = () => game.phase === 'bet' || (game.phase === 'result' && game.question.kind === 'number') ? game.bets : game.answers;
  const complete = id => {
    const entry = submissions().get(id);
    return Boolean(entry) && (game.phase === 'number' || entry.confidence !== null);
  };
  function presenceChanged() {
    if (!game || !ASKING.includes(game.phase) || game.closing) return;
    enroll();
    if (!submissions().size || !online().every(complete)) return;
    game.closing = true;
    if (game.endsAt - Date.now() > SECONDS.close * 1000) arm(SECONDS.close, game.next);
  }

  function check(id, body) {
    if (!game || body.round !== game.id) return error('Партия изменилась');
    if (!id || !game.scores.has(id)) return error('Сначала войди в игру', 403);
    if (typeof body.actionId !== 'string' || !/^[a-f0-9-]{32,36}$/.test(body.actionId)) return error('Некорректный запрос', 400);
    if (game.actions.has(`${id}:${body.actionId}`)) return { ok: true };
    if (body.v !== game.version || !ASKING.includes(game.phase) || Date.now() >= game.endsAt) return error('Ответы уже закрыты');
    return null;
  }
  const within = (value, count) => Number.isInteger(value) && value >= 0 && value < count;
  const playerActions = {
    quizSubmit(id, body) {
      const early = check(id, body);
      if (early) return early;
      const { answer, confidence = null } = body;
      if (game.phase === 'number') {
        if (!within(answer, MAX_NUMBER + 1)) return error('Напиши целое число до девяти цифр', 400);
        game.answers.set(id, { answer });
      } else {
        const count = game.phase === 'bet' ? game.numbers.length : game.question.options.length;
        if (!within(answer, count) || (confidence !== null && !within(confidence, STAKES.length))) return error('Выбери вариант и ставку', 400);
        submissions().set(id, { answer, confidence });
      }
      game.actions.set(`${id}:${body.actionId}`, true);
      presenceChanged();
      changed();
      return { ok: true };
    },
    quizGuess(id, body) {
      const early = check(id, body);
      if (early) return early;
      const count = { answer: 4, number: 2, bet: game.numbers.length }[game.phase];
      if (!within(body.guess, count)) return error('Нет такого варианта', 400);
      game.guesses[game.phase].set(id, body.guess);
      game.actions.set(`${id}:${body.actionId}`, true);
      changed();
      return { ok: true };
    },
  };

  // второе нажатие опоздало за сменой экрана, ошибки для ведущего тут нет
  const stale = body => !game || body.round !== game.id || body.v !== game.version;
  const revealed = () => game.phase === 'result' && game.result !== null;
  const hostActions = {
    quizAdvance(body) {
      if (stale(body)) return { ok: true };
      if (game.closing || game.phase === 'over' || (game.phase === 'result' && !game.result)) return { ok: true };
      if (game.phase === 'result') proceed();
      else if (game.phase === 'table') ask();
      else if (game.phase !== 'final') game.next();
      else if (game.step >= game.steps.length) finish();
      else {
        game.step = game.steps.length - 1;
        nextStep();
      }
      return { ok: true };
    },
    quizPause(body) {
      if (stale(body)) return { ok: true };
      if (!revealed() && game.phase !== 'table') return error('Пауза доступна после ответа');
      if (body.paused === true && !game.paused) {
        game.left = Math.max(0, game.endsAt - Date.now()) / 1000;
        game.resume = game.next;
        game.paused = 'host';
        watchPause();
      } else if (body.paused === false && game.paused === 'host') {
        game.paused = null;
        arm(game.left, game.resume);
      }
      changed();
      return { ok: true };
    },
    quizVoid(body) {
      if (stale(body)) return { ok: true };
      if (!revealed()) return error('Снять вопрос можно после ответа');
      if (game.result.voided) return { ok: true };
      const entry = game.past.at(-1);
      const lowest = Math.min(...[...entry.outcomes.values()].map(({ before }) => before));
      for (const id of game.scores.keys()) setScore(id, entry.outcomes.get(id)?.before ?? lowest);
      entry.voided = true;
      game.result = { ...game.result, voided: true };
      changed();
      return { ok: true };
    },
  };
  // ведущий, который ушёл посреди своей паузы, не должен оставить партию навсегда
  function watchPause() {
    arm(SECONDS.tvWait, () => tvGone() ? toPodium() : watchPause());
  }

  function publicState() {
    if (!game) return null;
    enroll();
    const { phase, question, result } = game;
    const open = ASKING.includes(phase) || phase === 'result';
    const places = revealedPlaces();
    const connected = open ? online() : [];
    return {
      id: game.id, version: game.version, phase, number: game.index, total: PARTY.length,
      question: open ? { kind: question.kind, text: question.text, options: question.options ?? null, unit: question.unit ?? null } : null,
      numbers: ['bet', 'result'].includes(phase) ? game.numbers : null,
      stakes: stakes(), bonus: AUTHOR_BONUS,
      deadlineInMs: game.paused ? 0 : Math.max(0, game.endsAt - Date.now()), paused: game.paused, closing: game.closing,
      answered: connected.filter(id => submissions().has(id)).length, eligible: connected.length,
      result: phase === 'result' ? result : null,
      table: phase === 'table' ? ranking().slice(0, 5) : null,
      final: places && {
        places: places.filter(({ place }) => place && place <= 3), steps: game.steps, step: game.step, scored: game.places[0]?.score > 0,
        intuition: game.steps.slice(0, game.step).includes('intuition') ? game.intuition : null,
      },
    };
  }
  function outcomeFor(id, { question, outcomes, answers, bets, guesses, forecasts, numbers, voided }) {
    const { correct = null, points = 0, bonus = 0 } = outcomes.get(id) ?? {};
    const pick = question.kind === 'number' ? bets.get(id) : answers.get(id);
    return {
      correct, points: voided ? 0 : points, bonus: voided ? 0 : bonus, voided,
      own: question.kind === 'number' ? answers.get(id)?.answer ?? null : null,
      bet: question.kind === 'number' && pick ? numbers[pick.answer] : null,
      answer: question.kind === 'choice' && pick ? pick.answer : null,
      confidence: pick?.confidence ?? null,
      forecasts: voided ? [] : Object.entries(forecasts).filter(([step, happened]) => happened.length && guesses[step].has(id))
        .map(([step, happened]) => ({ step, hit: happened.includes(guesses[step].get(id)) })),
    };
  }
  // вопрос для разминки уже раскрыт на тв, поэтому ответ можно прислать сразу
  function practiceFor(id) {
    if (!game.late.has(id) && !(game.phase === 'final' && !game.scores.has(id))) return null;
    const last = game.phase === 'result' && game.result ? game.past.slice(0, -1).at(-1) : game.past.at(-1);
    if (!last) return null;
    const { kind, text, options = null, unit = null, answer, fact } = last.question;
    return { kind, text, options, unit, answer, fact };
  }
  function privateState(id) {
    if (!game || !id) return null;
    const { phase } = game;
    const own = ASKING.includes(phase) || phase === 'result';
    return {
      joined: game.scores.has(id), late: game.late.has(id), score: phase === 'final' && !revealedPlaces().some(entry => entry.id === id) ? null : game.scores.get(id) ?? null,
      submission: own ? submissions().get(id) ?? null : null,
      own: own && game.question.kind === 'number' ? game.answers.get(id)?.answer ?? null : null,
      guess: ASKING.includes(phase) ? game.guesses[phase].get(id) ?? null : null,
      outcome: revealed() && !game.late.has(id) ? outcomeFor(id, game.past.at(-1)) : null,
      place: phase === 'table' ? ranking().find(entry => entry.id === id)?.place ?? null
        : phase === 'final' ? revealedPlaces().find(entry => entry.id === id)?.place ?? null : null,
      history: phase === 'final' && game.scores.has(id) ? game.past.filter(entry => entry.outcomes.has(id)).map(entry => ({
        kind: entry.question.kind, text: entry.question.text, options: entry.question.options ?? null, unit: entry.question.unit ?? null,
        right: entry.question.answer, ...outcomeFor(id, entry),
      })) : null,
      practice: practiceFor(id),
    };
  }

  return {
    limits: { min: 2 }, versioned: true, unavailable, start, stop, presenceChanged, playerActions, hostActions,
    publicState, privateState, hostState, played: id => game?.places?.some(entry => entry.id === id) ?? true,
  };
}

module.exports = { createQuiz, pickNumbers, SECONDS };
