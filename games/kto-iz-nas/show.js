const { randomUUID } = require('crypto');
const { WARMUPS, WORDS } = require('./show-words');

// все секунды партии здесь, их поправит живой плейтест
const SECONDS = { call: 12, exit: 8, act: 60, result: 12, final: 15, empty: 5, away: 10 };
const MAX_TURNS = 6;
const TURN_WORDS = 12;
const PAIR_FROM = 6;
const MAX_RECALLS = 2;
const MAX_PAIRS = 3;
const MAX_TEXT = 60;

const normalize = value => value.normalize('NFKC').toLocaleLowerCase('ru').replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// корни проверяются от начала слова: «ебать» грубое, а «себет», «себу» и «Себастьян» нет
const RUDE = [
  /^(?:на|по|до|за|ни|о|от|рас|у|вы|при|пере|под)?ху[йеяию]/, /^(?:вы|до|за|на|об|от|отъ|под|пере|при|про|раз|разъ|съ|у|долбо)?еб(?:а|л|у|и|ы|о|н|ен)/,
  /^(?:рас|с|за|на|от|о|в|до|при)?пизд/, /^бля(?:$|д|т)/, /^муд(?:ак|ач|ил|озвон)/, /^сук(?:а|и|у|ой|ин)$/, /^суч(?:ка|ара)$/, /^г[ао]ндон/, /^пид[ао]р/,
  /^залуп/, /^манд(?:а|ы|у|ой)$/, /^шлюх/, /^говн/, /^дерьм/, /^жоп(?:$|а|у|ы|е|к)/, /^(?:по|на|за)?дроч/, /^трах(?:а|н)/,
  /^(?:mother)?fuck/, /^(?:bull)?shit(?:$|s|t|head)/, /^bitch/, /^cunt/, /^dick(?:s|heads?)?$/, /^cocksuck/, /^(?:ass|arse)holes?$/, /^puss(?:y|ies)$/, /^whore/, /^slut/, /^nigg(?:er|a)/, /^faggot/,
  /^қотақ/, /^көт(?:$|іңді|іңе|ке$)/, /^боқ(?:$|тан|ты)/, /^сік(?:$|тір|ей)/, /^сіг(?:ей|ем|у|іп)/, /^амың/, /^жәлеп/, /^шешеңді$/,
];
const isRude = text => normalize(text).split(' ').some(word => RUDE.some(root => root.test(word)));
const accepts = (word, answer) => Object.values(word.answers).flat().some(value => normalize(value) === answer);

function createShow({ players, changed, toLobby, latestConnection = () => undefined }) {
  const shownWords = new Set();
  const shownWarmups = new Set();
  const guessed = new Map();
  let game = null;

  const error = (message, status = 409) => ({ error: message, status });
  const online = () => [...players.values()].filter(player => player.online);
  const isOnline = id => Boolean(players.get(id)?.online);
  const guesser = id => game.guessers.find(entry => entry.id === id);

  function stop() {
    clearTimeout(game?.timer);
    clearTimeout(game?.awayTimer);
    game = null;
  }
  function arm(seconds, callback) {
    clearTimeout(game.timer);
    const current = game;
    game.next = callback;
    game.endsAt = Date.now() + seconds * 1000;
    game.timer = setTimeout(() => { if (game === current) callback(); }, seconds * 1000);
  }
  function enter(phase, seconds, next) {
    clearTimeout(game.awayTimer);
    game.awayTimer = null;
    game.phase = phase;
    game.version += 1;
    game.waiting = false;
    arm(seconds, next);
  }
  function draw(deck, shown, keep = []) {
    if (deck.every(item => shown.has(item.id))) {
      shown.clear();
      keep.forEach(id => shown.add(id));
    }
    const left = deck.filter(item => !shown.has(item.id));
    const level = game.words.length % 2 + 1;
    const fitting = left.filter(item => item.level === level);
    const pool = fitting.length ? fitting : left;
    const item = pool[Math.floor(Math.random() * pool.length)];
    shown.add(item.id);
    return item;
  }

  function start() {
    const count = online().length;
    if (count < 3) return { ...error('Для «Покажи, не говори» нужны трое на связи'), reason: 'playersNeed', min: 3, count, missing: 3 - count };
    if (count > 20) return { ...error('В «Покажи, не говори» играют до 20 человек'), reason: 'playersLimit', max: 20, count };
    stop();
    game = {
      id: randomUUID(), version: 0, phase: '', turn: 1, turns: Math.min(count, MAX_TURNS), calls: 0, recalls: 0,
      warmup: null, volunteers: new Set(), guessers: [], words: [], pairs: [], past: [], actions: new Map(), sequence: 0,
      reason: '', waiting: false, next: null, timer: null, awayTimer: null, endsAt: 0,
    };
    call(1);
    return { ok: true };
  }

  function call(number) {
    Object.assign(game, { calls: number, volunteers: new Set(), guessers: [], words: [], pairs: [], actions: new Map() });
    game.warmup = draw(WARMUPS, shownWarmups);
    enter('call', SECONDS.call, choose);
    changed();
  }
  function choose() {
    if (online().length < 3) return finish('few');
    const order = new Map([...game.volunteers].map(id => [id, Math.random()]));
    const ready = [...order.keys()].filter(isOnline)
      .sort((a, b) => (guessed.get(a) ?? 0) - (guessed.get(b) ?? 0) || order.get(a) - order.get(b));
    if (!ready.length) return game.calls < 2 ? call(2) : finish('nobody');
    game.guessers = ready.slice(0, online().length >= PAIR_FROM ? 2 : 1)
      .map(id => ({ id, pid: latestConnection(id)?.pid ?? null, name: players.get(id).name, ready: false }));
    enter('exit', SECONDS.exit, act);
    changed();
  }
  // угадывающий пропал до показа: ход не тратится, но и бесконечно не повторяется
  function recall() {
    if (game.recalls < MAX_RECALLS) {
      game.recalls += 1;
      return call(1);
    }
    advanceTurn();
  }
  function act() {
    if (game.waiting) return recall();
    game.recalls = 0;
    for (const { id } of game.guessers) guessed.set(id, (guessed.get(id) ?? 0) + 1);
    enter('act', SECONDS.act, endTurn);
    openWord();
    watchGuessers();
    changed();
  }
  function openWord() {
    const word = draw(WORDS, shownWords, game.words.map(entry => entry.word.id));
    game.words.push({ id: ++game.sequence, word, outcome: 'open', misses: [] });
    game.version += 1;
  }
  const currentWord = () => game.phase === 'act' && Date.now() < game.endsAt ? game.words.at(-1) : null;
  function closeWord(outcome) {
    game.words.at(-1).outcome = outcome;
    if (game.words.length >= TURN_WORDS) return endTurn();
    openWord();
    changed();
  }
  const solvedIn = words => words.filter(entry => entry.outcome === 'solved').length;
  function endTurn() {
    const pairs = game.words.flatMap(({ word, misses }) => misses.filter(miss => !miss.hidden).map(miss => ({ word, miss })));
    // одинаковый промах на двух словах остаётся один раз, последний
    game.pairs = pairs.filter(({ miss }, index) => !pairs.slice(index + 1).some(other => other.miss.answer === miss.answer))
      .sort((a, b) => a.miss.order - b.miss.order).slice(-MAX_PAIRS);
    game.past.push({ names: game.guessers.map(({ name }) => name), solved: solvedIn(game.words) });
    enter('result', SECONDS.result, advanceTurn);
    changed();
  }
  function advanceTurn() {
    game.recalls = 0;
    if (game.turn >= game.turns) return finish('done');
    if (online().length < 3) return finish('few');
    game.turn += 1;
    call(1);
  }
  function finish(reason) {
    game.reason = reason;
    if (game.past.length) enter('final', SECONDS.final, () => {});
    else enter('empty', SECONDS.empty, toLobby);
    changed();
  }

  // вошедший заново с того же телефона получает прежнюю роль, а не слово
  function reclaim() {
    if (!game || !['exit', 'act'].includes(game.phase)) return;
    for (const entry of game.guessers) {
      if (players.has(entry.id) || !entry.pid) continue;
      const back = [...players.values()].find(player => latestConnection(player.id)?.pid === entry.pid);
      if (!back) continue;
      guessed.set(back.id, guessed.get(entry.id) ?? 0);
      entry.id = back.id;
      entry.name = back.name;
    }
    watchGuessers();
  }
  function watchGuessers() {
    const gone = !game.guessers.some(({ id }) => isOnline(id));
    if (gone === game.waiting) return;
    game.waiting = gone;
    if (game.phase === 'exit') arm(gone ? SECONDS.away : SECONDS.exit, gone ? recall : act);
    else if (gone) {
      const current = game;
      game.awayTimer = setTimeout(() => { if (game === current) endTurn(); }, SECONDS.away * 1000);
    } else {
      clearTimeout(game.awayTimer);
      game.awayTimer = null;
    }
  }
  function presenceChanged() {
    if (!game) return;
    reclaim();
    closeEarly();
  }
  function closeEarly() {
    if (game.phase === 'call' && online().length >= 3 && online().every(({ id }) => game.volunteers.has(id))) choose();
    else if (game.phase === 'exit' && !game.waiting && game.guessers.every(({ id, ready }) => ready || !isOnline(id))) act();
  }

  function check(id, body) {
    if (!game || body.round !== game.id) return error('Партия изменилась');
    if (!id || !players.has(id)) return error('Сначала войди в игру', 403);
    if (typeof body.actionId !== 'string' || !/^[a-f0-9-]{32,36}$/.test(body.actionId)) return error('Некорректный запрос', 400);
    return game.actions.get(`${id}:${body.actionId}`) ?? null;
  }
  function remember(id, body, result) {
    game.actions.set(`${id}:${body.actionId}`, result);
    return result;
  }
  const playerActions = {
    showVolunteer(id, body) {
      const early = check(id, body);
      if (early) return early;
      if (game.phase !== 'call' || body.v !== game.version || Date.now() >= game.endsAt) return { ok: true, result: 'late' };
      game.volunteers.add(id);
      const result = remember(id, body, { ok: true });
      closeEarly();
      changed();
      return result;
    },
    showReady(id, body) {
      const early = check(id, body);
      if (early) return early;
      const entry = guesser(id);
      if (!entry) return error('Это нажимает угадывающий', 403);
      if (game.phase !== 'exit' || body.v !== game.version) return { ok: true, result: 'late' };
      entry.ready = true;
      const result = remember(id, body, { ok: true });
      closeEarly();
      changed();
      return result;
    },
    showGuess(id, body) {
      const early = check(id, body);
      if (early) return early;
      if (!guesser(id)) return error('Сейчас угадывает другой', 403);
      if (typeof body.text !== 'string' || body.text.length > MAX_TEXT || /[\u0000-\u001f]/.test(body.text)) return error('Напиши слово покороче', 400);
      const answer = normalize(body.text);
      if (!answer) return error('Напиши слово', 400);
      const entry = currentWord();
      if (!entry) return { ok: true, result: 'late' };
      if (entry.id !== body.word) {
        const closed = game.words.find(({ id: wordId }) => wordId === body.word);
        const already = closed?.outcome === 'solved' && accepts(closed.word, answer);
        return remember(id, body, { ok: true, result: already ? 'already' : 'moved' });
      }
      if (accepts(entry.word, answer)) {
        const result = remember(id, body, { ok: true, result: 'correct' });
        closeWord('solved');
        return result;
      }
      if (isRude(body.text)) return remember(id, body, { ok: true, result: 'rude' });
      const known = entry.misses.find(miss => miss.answer === answer);
      const order = ++game.sequence;
      if (known) known.order = order;
      else entry.misses.push({ id: order, order, answer, text: body.text.trim().replace(/\s+/g, ' '), name: players.get(id).name, hidden: false });
      const result = remember(id, body, { ok: true, result: 'wrong' });
      changed();
      return result;
    },
    showSkip(id, body) {
      const early = check(id, body);
      if (early) return early;
      if (!guesser(id)) return error('Сейчас угадывает другой', 403);
      const entry = currentWord();
      if (!entry) return { ok: true, result: 'late' };
      if (entry.id !== body.word) return { ok: true, result: 'moved' };
      const result = remember(id, body, { ok: true, result: 'skipped' });
      closeWord('skipped');
      return result;
    },
  };

  // нажатие, которое опоздало за сменой экрана, для ведущего не ошибка
  const stale = body => !game || body.round !== game.id;
  const hostActions = {
    showAdvance(body) {
      if (stale(body) || body.turn !== game.turn || body.phase !== game.phase || body.call !== game.calls) return { ok: true };
      if (['call', 'exit', 'act', 'result'].includes(game.phase)) game.next();
      return { ok: true };
    },
    showAccept(body) {
      const entry = game && currentWord();
      if (stale(body) || !entry || entry.id !== body.word) return { ok: true };
      const index = entry.misses.findIndex(miss => miss.id === body.attempt && !miss.hidden);
      if (index < 0) return { ok: true };
      entry.misses.splice(index, 1);
      closeWord('solved');
      return { ok: true };
    },
    showHide(body) {
      if (stale(body)) return { ok: true };
      const miss = game.words.flatMap(entry => entry.misses).find(({ id }) => id === body.attempt);
      if (!miss || miss.hidden) return { ok: true };
      miss.hidden = true;
      changed();
      return { ok: true };
    },
    showNext(body) {
      if (stale(body) || game.phase !== 'final') return { ok: true };
      return start();
    },
  };

  function resultState() {
    const pairs = game.pairs.filter(({ miss }) => !miss.hidden).map(({ word, miss }) => ({ id: miss.id, word: word.text, text: miss.text }));
    return {
      pairs, words: pairs.length ? [] : game.words.slice(-MAX_PAIRS).map(({ word }) => word.text),
      solved: solvedIn(game.words), total: game.words.length,
    };
  }
  function finalState() {
    const best = Math.max(0, ...game.past.map(({ solved }) => solved));
    return { best, turns: best ? game.past.filter(({ solved }) => solved === best).map(({ names }) => names) : [] };
  }
  const score = () => game.past.reduce((sum, { solved }) => sum + solved, 0) + (game.phase === 'act' ? solvedIn(game.words) : 0);

  // это видят и телефоны угадывающих, поэтому слова и попыток здесь нет до конца хода
  function publicState() {
    if (!game) return null;
    reclaim();
    const { phase } = game;
    return {
      id: game.id, version: game.version, phase, turn: game.turn, turns: game.turns, call: game.calls,
      warmup: phase === 'call' ? game.warmup.text : null,
      volunteers: phase === 'call' ? [...game.volunteers].filter(isOnline).length : 0,
      guessers: ['exit', 'act', 'result'].includes(phase) ? game.guessers.map(({ id, name, ready }) => ({ id, name, ready })) : [],
      waiting: game.waiting, word: phase === 'act' ? game.words.at(-1).id : null,
      score: score(), solved: ['act', 'result'].includes(phase) ? solvedIn(game.words) : 0,
      reason: ['final', 'empty'].includes(phase) ? game.reason : null,
      result: phase === 'result' ? resultState() : null,
      final: phase === 'final' ? finalState() : null,
      deadlineInMs: Math.max(0, game.endsAt - Date.now()),
    };
  }
  function privateState(id, connection) {
    if (!game || !id || !players.has(id)) return null;
    const entry = guesser(id);
    // второй замок: телефон угадывающего узнаём и по соединению
    const samePhone = Boolean(connection?.pid) && game.guessers.some(({ pid }) => pid === connection.pid);
    return {
      guesser: Boolean(entry), ready: Boolean(entry?.ready), volunteered: game.volunteers.has(id),
      word: game.phase === 'act' && !entry && !samePhone ? game.words.at(-1).word.text : null,
    };
  }
  // ведущий может играть с того же браузера, тогда его телефон слова отсюда не получает
  function hostState(connection) {
    if (!game || connection.pid || game.phase !== 'act') return null;
    const { word, misses } = game.words.at(-1);
    const last = [...misses].sort((a, b) => b.order - a.order)[0];
    return { word: word.text, attempt: last && !last.hidden ? { id: last.id, text: last.text, name: last.name } : null };
  }

  return { limits: { min: 3, max: 20 }, versioned: true, start, stop, presenceChanged, playerActions, hostActions, publicState, privateState, hostState };
}

module.exports = { createShow, isRude, SECONDS };
