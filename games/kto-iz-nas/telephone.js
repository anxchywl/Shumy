const { randomUUID } = require('crypto');
const { PROMPTS } = require('./telephone-prompts');

// все секунды игры в одном месте, их поправит живой плейтест
const SECONDS = {
  intro: 5, draw: 45, caption: 30, check: 6, vote: 15, winner: 10, tie: 5,
  frame: { source: 3, draw: 3, caption: 4, compare: 3 },
  example: { choice: 8, answer: 4, min: 8 },
  grace: 1, // последний черновик успевает дойти после нуля на часах
  offline: 10, // столько шаг ждёт пропавший телефон
  tail: 5, // ответила половина: остальным остаётся не больше
};
const MIN = 3, MAX = 10, STEPS = 4, FINALISTS = 4, EXAMPLES = 10, EXAMPLE_CAPTIONS = 3;
const WIDTH = 600, HEIGHT = 400, TEXT_MAX = 60;
// сервер рвёт запрос длиннее 10 000 знаков, самый большой рисунок обязан пройти целиком
const STROKES_MAX = 250, POINTS_MAX = 1000;

// корни ищем только с начала слова, иначе пострадают «хлебать» и «оскорблять»
const RUDE = [
  '(?:на|по|о|а|ни|до|за)?ху(?:й|е|я|ю|и)\\p{L}*', '(?:на|по)?хер(?:а|у|ом|ня|ни|ню|ово)?',
  // «с» только с твёрдым знаком: «себет» и «Себастьян» ни при чём
  '(?:(?:от|вы|за|на|у|до|раз|об|под|при|про|пере|по)[ъь]?|[св][ъь])?еб(?!итд)(?:а|у|л|н|ет|ешь|и)\\p{L}*',
  '(?:до|за|въ|подъ|разъ)?еб', 'долбоеб\\p{L}*', 'сцук(?:а|и|у|ой)', 'suka', 'blyat\\p{L}*', 'pizd\\p{L}*', 'ass(?:es)?',
  'бля(?:[дт]\\p{L}*)?', '\\p{L}*пизд\\p{L}*', 'муда[кч]\\p{L}*', 'мудил\\p{L}*', 'залуп\\p{L}*',
  'пид[оа]р\\p{L}*', 'шлюх\\p{L}*', '(?:на|по|за|от)?дроч\\p{L}*', 'порн(?:о|ух)\\p{L}*',
  'ниггер\\p{L}*', 'сук(?:а|и|у|ой)', 'сучк(?:а|у|ой)', 'говн(?:о|а|у|ом|е|ян)\\p{L}*', 'говнюк\\p{L}*', 'жоп(?:а|ы|у|е|ой)', 'жид(?:ы|а|ов|у)?', 'хач(?:и|а|ей|у)?',
  '(?:mother)?fuck\\p{L}*', '(?:bull)?shit(?:s|ty|head)?', 'cunts?', 'bitch(?:es|y)?', 'whores?', 'sluts?', 'assholes?',
  '(?<!moby )dicks?(?! tracy)', 'dickheads?', 'cocks?', 'cocksuckers?', 'wank(?:er|ers|ing)?', 'pussy(?! willow)', 'nigg(?:er|a)s?', 'fagg?ots?', 'porn\\p{L}*',
  '[кқ]ота[кқ]\\p{L}*', 'көт(?:ің|і|ім|ке)?', 'сіг(?:у|ем|ей|іп|іс)\\p{L}*', 'жәлеп\\p{L}*', 'с[иі]кт[иі]р\\p{L}*',
  'г[ао]ндон\\p{L}*', '(?:у|вы|за)ебо\\p{L}*', 'мудозвон\\p{L}*', 'манд(?:а|ы|у|ой)', 'сучар\\p{L}*', 'сукин\\p{L}*', '(?:за|от|вы|по)?трах(?:а|н)\\p{L}*', 'дерьм\\p{L}*',
  'боқ(?:тан|ты)?', 'сік(?:ей\\p{L}*)?', 'амың(?:ды)?', 'көтіңді', 'шешеңді(?! \\p{L})',
  'cyka', 'nahu[iy]', '(?:на|об[оъ]?|по|за|у|про)?сра(?:л|т|н)\\p{L}*', '[кқ]отағ(?:ы|у)\\p{L}*', 'шешеңнің амы(?:н|ң|на)?',
];
const RUDE_WORD = new RegExp(`(?<!\\p{L})(?:${RUDE.join('|')})(?!\\p{L})`, 'u');

// буквы, спрятанные за звёздочкой: «х*й», «f*ck»
const STARRED = /(?<!\p{L})(?:х[*#@]+[йяею]|бл[*#@]+[тд]ь|п[*#@]+зд|с[*#@]+ка(?!\p{L})|f[*#@]+ck|sh[*#@]+t(?!\p{L}))/iu;

// буквы, которыми подменяют друг друга, и цифры вместо букв
const LATIN = 'aeopcxykmthudbzsl', CYRILLIC = 'аеорсхукмтнудбзсл';
const DIGITS = '01346', DIGITS_CYRILLIC = 'оізчб', DIGITS_LATIN = 'oieab';
const swap = (word, from, to) => [...word].map(letter => to[from.indexOf(letter)] ?? letter).join('');

const words = text => text.normalize('NFKC').toLowerCase().replaceAll('ё', 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// «х у й» и «ху й» дописываем в конец слитно; «сук и ветка» не трогаем, «и» само слово
function joined(text) {
  const list = text.split(' ');
  const extra = (text.match(/(?<!\p{L})\p{L}(?: \p{L}(?!\p{L})){2,}/gu) ?? []).flatMap(run => {
    const letters = run.replaceAll(' ', '');
    return [...letters].map((_, index) => letters.slice(index));
  });
  list.forEach((word, index) => {
    if (!/^\p{L}$/u.test(word) || 'аеиоуювксяaiou'.includes(word)) return;
    extra.push((list[index - 1] ?? '') + word, word + (list[index + 1] ?? ''));
  });
  return [text, ...extra].join(' ');
}
function isRude(text) {
  if (STARRED.test(text)) return true;
  const plain = words(text.replace(/['’ʼ`]/g, ''));
  const digits = to => plain.replace(/[\p{L}\p{N}]+/gu, word => /\p{L}/u.test(word) ? swap(word, DIGITS, to) : word);
  return [plain, digits(DIGITS_CYRILLIC), digits(DIGITS_LATIN)].map(joined).some(line => {
    const mixed = (from, to) => line.replace(/\p{L}+/gu, word => /[a-z]/.test(word) && /[а-я]/.test(word) ? swap(word, from, to) : word);
    return [line, mixed(LATIN, CYRILLIC), mixed(CYRILLIC, LATIN)].some(variant =>
      RUDE_WORD.test(variant) || RUDE_WORD.test(variant.replace(/(\p{L})\1+/gu, '$1')));
  });
}
function clean(text) {
  if (typeof text !== 'string') return null;
  const value = text.replace(/[\p{C}\u2028\u2029]/gu, ' ').replace(/\s+/g, ' ').trim();
  return value.length <= TEXT_MAX && /[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(value) ? value : null;
}
// рисунок это список линий, линия это целые x, y подряд на листе 600 на 400
function validDrawing(paths) {
  return Array.isArray(paths) && paths.length > 0 && paths.length <= STROKES_MAX && paths.every(path =>
    Array.isArray(path) && path.length >= 4 && path.length % 2 === 0 && path.every((value, index) =>
      Number.isInteger(value) && value >= 0 && value <= (index % 2 ? HEIGHT : WIDTH))) &&
    paths.reduce((sum, path) => sum + path.length / 2, 0) <= POINTS_MAX;
}
function shuffle(items) {
  for (let index = items.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [items[index], items[other]] = [items[other], items[index]];
  }
  return items;
}

function createTelephone({ players, changed }) {
  let round = null;
  let number = 0;
  let deck = [];
  let exampleIndex = Math.floor(Math.random() * EXAMPLES);
  let lastPeople = null;
  const waited = new Map(); // сколько раундов подряд человек смотрел
  const error = (message, status = 409) => ({ error: message, status });
  const ms = seconds => seconds * 1000;
  const online = () => [...players.values()].filter(player => player.online);
  const same = (id, version) => round?.id === id && round.version === version;

  function stop() {
    if (!round) return;
    clearTimeout(round.timer);
    clearTimeout(round.exampleTimer);
    for (const timer of round.lost.values()) clearTimeout(timer);
    round = null;
  }
  // верхнего предела для старта нет: одиннадцатый и дальше смотрят
  function availability() {
    const count = online().length;
    const missing = Math.max(0, MIN - count);
    return { count, min: MIN, max: MAX, missing, reason: missing ? 'playersNeed' : null };
  }
  function deal(taken) {
    if (!deck.length) deck = shuffle(PROMPTS.filter(prompt => !taken.includes(prompt)));
    const prompt = deck.pop();
    taken.push(prompt);
    return prompt.text;
  }
  function choosePeople() {
    const present = online();
    if (!lastPeople) return present.slice(0, MAX);
    const watchers = present.filter(person => !lastPeople.has(person.id))
      .sort((a, b) => (waited.get(b.id) ?? 0) - (waited.get(a.id) ?? 0));
    return [...watchers, ...shuffle(present.filter(person => lastPeople.has(person.id)))].slice(0, MAX);
  }
  function start() {
    const capacity = availability();
    if (capacity.reason) return { ...error(`Для «Телефона без слов» нужно хотя бы ${MIN} игрока на связи`), ...capacity };
    const people = shuffle(choosePeople().map(person => person.id));
    stop();
    lastPeople = new Set(people);
    for (const { id } of online()) {
      if (lastPeople.has(id)) waited.delete(id);
      else waited.set(id, (waited.get(id) ?? 0) + 1);
    }
    for (const id of waited.keys()) if (!players.has(id)) waited.delete(id);
    const taken = [];
    const chains = Array.from({ length: people.length === MIN ? MIN * 2 : people.length }, () => ({
      id: randomUUID(), source: deal(taken), steps: [], claps: 0, removed: false, frames: [],
    }));
    round = { id: randomUUID(), number: ++number, version: 0, phase: 'intro', step: -1, people, chains,
      tasks: new Map(), checks: new Map(), votes: new Map(), choices: new Map(), actions: new Map(),
      lost: new Map(), away: new Set(), shown: [], frame: null, claps: new Set(), winners: [], winner: 0,
      example: null, exampleTimer: null, timer: null, endsAt: 0 };
    for (const id of people) watch(id);
    enter('intro', ms(SECONDS.intro), () => startStep(0));
    changed();
    return { ok: true };
  }
  function enter(phase, duration, next, grace = 0) {
    round.phase = phase;
    round.version += 1;
    arm(duration, next, grace);
  }
  function arm(duration, next, grace = 0) {
    clearTimeout(round.timer);
    const { id, version } = round;
    round.next = next;
    round.endsAt = Date.now() + duration;
    round.timer = setTimeout(() => { if (same(id, version)) run(next); }, duration + grace);
  }
  function run(next) {
    clearTimeout(round.timer);
    next();
    changed();
  }

  // ---------- шаги ----------
  // втроём играем две короткие серии: своя фраза, рисунок, подпись, во второй серии сосед другой
  function place(index, step) {
    const count = round.people.length;
    if (count > MIN) return (index - step + count * STEPS) % count;
    const series = step >> 1;
    return series * MIN + (index - step % 2 * (series + 1) + MIN * 2) % MIN;
  }
  const lastPhrase = chain => chain.steps.findLast(step => step.kind === 'caption' && step.live) ??
    { id: null, kind: 'caption', content: chain.source };
  function given(chain, kind) {
    const last = chain.steps.at(-1);
    return kind === 'caption' && last?.kind === 'draw' && last.live ? last : lastPhrase(chain);
  }
  function startStep(step) {
    round.step = step;
    const kind = step % 2 ? 'caption' : 'draw';
    round.tasks = new Map(round.people.map((id, index) => {
      const chain = round.chains[place(index, step)];
      return [id, { chain, kind, given: given(chain, kind), draft: null, seq: 0, ready: false }];
    }));
    enter(kind, ms(SECONDS[kind]), endStep, ms(SECONDS.grace));
    startExample();
  }
  function endStep() {
    clearTimeout(round.exampleTimer);
    round.example = null;
    for (const [id, { chain, kind, draft }] of round.tasks) {
      const live = draft !== null && (kind === 'draw' || !isRude(draft));
      chain.steps.push({ id: randomUUID(), kind, author: id, content: live ? draft : null, live });
    }
    round.tasks = new Map();
    if (round.step + 1 < STEPS) startStep(round.step + 1);
    else startCheck();
  }
  const present = () => round.people.filter(id => !round.away.has(id));
  function maybeEndStep() {
    if (!round?.tasks.size) return false;
    const active = present();
    // пропали все сразу: похоже на обрыв сети в зале, шаг доживает по часам
    if (!active.length || !active.every(id => round.tasks.get(id).ready)) return false;
    run(endStep);
    return true;
  }
  function watch(id) {
    clearTimeout(round.lost.get(id));
    round.lost.delete(id);
    const player = players.get(id);
    if (player?.online) return round.away.delete(id);
    if (!player) return round.away.add(id);
    if (round.away.has(id)) return;
    const roundId = round.id;
    round.lost.set(id, setTimeout(() => {
      if (round?.id !== roundId) return;
      round.lost.delete(id);
      round.away.add(id);
      if (!settle()) changed();
    }, ms(SECONDS.offline)));
  }
  function settle() {
    if (maybeEndStep()) return true;
    if (round.phase === 'check') return maybeEndCheck();
    if (round.phase === 'vote') return maybeEndVote();
    return false;
  }
  function presenceChanged() {
    if (!round) return;
    for (const id of round.people) {
      const isOnline = Boolean(players.get(id)?.online);
      if (isOnline ? round.lost.has(id) || round.away.has(id) : !round.lost.has(id)) watch(id);
    }
    if (!settle()) wakeExample();
  }

  // ---------- пример для тех, кто уже готов, и для зрителей ----------
  function startExample() {
    clearTimeout(round.exampleTimer);
    const left = round.endsAt - Date.now();
    if (left < ms(SECONDS.example.min)) return;
    round.choices = new Map();
    round.example = { index: exampleIndex, phase: 'choice', endsAt: 0 };
    // по кругу: повтор начинается с самого давнего
    exampleIndex = (exampleIndex + 1) % EXAMPLES;
    // пока все заняты, выбирать некому, и пример ждёт первого свободного
    armExample(idle().length ? choiceTime() : left - ms(SECONDS.example.answer), answerExample);
  }
  // если следующий пример уже не влезет, выбор длится до конца шага, иначе экран замрёт
  function choiceTime() {
    const { choice, answer, min } = SECONDS.example;
    const longest = round.endsAt - Date.now() - ms(answer);
    return longest - ms(choice) < ms(min) ? longest : ms(choice);
  }
  function wakeExample() {
    if (round.example?.phase !== 'choice' || !idle().length) return;
    const time = choiceTime();
    if (time > 0 && round.example.endsAt - Date.now() > time) armExample(time, answerExample);
  }
  function armExample(duration, next) {
    clearTimeout(round.exampleTimer);
    const { id, version } = round;
    round.example.endsAt = Date.now() + duration;
    round.exampleTimer = setTimeout(() => {
      if (!same(id, version)) return;
      next();
      changed();
    }, duration);
  }
  function answerExample() {
    round.example.phase = 'answer';
    armExample(ms(SECONDS.example.answer), startExample);
  }
  const idle = () => online().filter(({ id }) => !round.tasks.has(id) || round.tasks.get(id).ready);
  function hurryExample() {
    const { tail, example } = SECONDS;
    if (round.choices.size * 2 < idle().length || round.example.endsAt - Date.now() <= ms(tail)) return;
    // последний пример шага не торопим: после него до конца шага смотреть нечего
    if (round.endsAt - Date.now() - ms(tail + example.answer) >= ms(example.min)) armExample(ms(tail), answerExample);
  }

  // ---------- проверка последних подписей ----------
  function startCheck() {
    round.checks = new Map();
    round.chains.forEach((chain, index) => {
      const last = chain.steps.at(-1);
      if (!last.live) return;
      const from = round.people.indexOf(last.author);
      const gap = round.people.length === MIN ? (index < MIN ? 1 : 2) : 1;
      const order = round.people.map((_, turn) => round.people[(from + gap * (turn + 1)) % round.people.length]);
      const reader = order.find(id => id !== last.author && !round.away.has(id));
      if (reader) round.checks.set(chain.id, { step: last, reader, done: false });
    });
    if (round.checks.size) enter('check', ms(SECONDS.check), startReveal);
    else startReveal();
  }
  function maybeEndCheck() {
    if (![...round.checks.values()].every(check => check.done || round.away.has(check.reader))) return false;
    run(startReveal);
    return true;
  }

  // ---------- показ ----------
  function startReveal() {
    for (const chain of round.chains) {
      const last = chain.steps.findLastIndex(step => step.kind === 'caption' && step.live);
      chain.open = chain.steps.slice(0, last + 1).filter(step => step.live);
      chain.lossless = last >= 0 && Object.values(chain.source).some(text => words(text) === words(chain.steps[last].content));
      chain.frames = ['source', ...chain.open.map(step => step.kind), 'compare'];
    }
    round.shown = round.chains.filter(chain => chain.open.length);
    if (round.shown.length) showFrame(0, 0);
    else toResult();
  }
  function showFrame(chain, index) {
    round.frame = { chain, index };
    round.claps = new Set();
    const { frames } = round.shown[chain];
    enter('reveal', ms(SECONDS.frame[frames[index]]), () => index + 1 < frames.length ? showFrame(chain, index + 1) : nextChain());
  }
  function nextChain() {
    if (round.frame.chain + 1 < round.shown.length) showFrame(round.frame.chain + 1, 0);
    else startVote();
  }

  // ---------- выбор ----------
  const kept = () => round.shown.filter(chain => !chain.removed);
  const finalists = () => kept().sort((a, b) => b.claps - a.claps).slice(0, FINALISTS);
  function startVote() {
    round.frame = null;
    round.finalists = finalists();
    if (round.finalists.length < 2) return toResult();
    enter('vote', ms(SECONDS.vote), startWinner);
  }
  function maybeEndVote() {
    const voters = online();
    const voted = voters.filter(({ id }) => round.votes.has(id)).length;
    if (!voted) return false;
    if (voted === voters.length) {
      run(startWinner);
      return true;
    }
    if (voted * 2 >= voters.length && round.endsAt - Date.now() > ms(SECONDS.tail)) arm(ms(SECONDS.tail), startWinner);
    return false;
  }
  function startWinner() {
    const counts = new Map(round.finalists.map(chain => [chain, 0]));
    for (const chain of round.votes.values()) counts.set(chain, counts.get(chain) + 1);
    const best = Math.max(...counts.values());
    round.winners = best ? round.finalists.filter(chain => counts.get(chain) === best).slice(0, 2) : [];
    round.score = best;
    if (round.winners.length) showWinner(0);
    else toResult();
  }
  function showWinner(index) {
    round.winner = index;
    enter('winner', ms(round.winners.length > 1 ? SECONDS.tie : SECONDS.winner),
      () => index + 1 < round.winners.length ? showWinner(index + 1) : toResult());
  }
  function toResult() {
    clearTimeout(round.timer);
    round.phase = 'result';
    round.frame = null;
    round.version += 1;
    round.endsAt = 0;
  }

  // ---------- команды ----------
  const stale = body => !round || round.id !== body.round || round.version !== body.v;
  function task(id, body) {
    if (stale(body) || !round.tasks.has(id)) return error('Этот шаг уже закончился');
    return round.tasks.get(id);
  }
  const draftOf = (kind, body) => kind === 'caption' ? clean(body.text) : validDrawing(body.paths) ? body.paths : null;
  const isActionId = value => typeof value === 'string' && /^[a-f0-9-]{32,36}$/.test(value);
  const playerActions = {
    telephoneDraft(id, body) {
      const mine = task(id, body);
      if (mine.error) return mine;
      if (!Number.isInteger(body.seq)) return error('Некорректный запрос', 400);
      // отправленный шаг меняет только «Поправить», запоздавший черновик его не портит
      if (!mine.ready && body.seq > mine.seq && body.given === mine.given.id) {
        mine.draft = draftOf(mine.kind, body);
        mine.seq = body.seq;
      }
      return { ok: true };
    },
    telephoneSubmit(id, body) {
      if (!isActionId(body.actionId) || !Number.isInteger(body.seq)) return error('Некорректный запрос', 400);
      const key = `${id}:${body.actionId}`;
      if (round?.actions.has(key)) return { ok: true };
      const mine = task(id, body);
      if (mine.error) return mine;
      if (mine.ready) return { ok: true };
      if (body.given !== mine.given.id) return error('Задание сменилось');
      const draft = draftOf(mine.kind, body);
      if (!draft) return error('Добавь рисунок или подпись до 60 знаков', 400);
      if (mine.kind === 'caption' && isRude(draft)) return error('Напиши без грубых слов', 422);
      Object.assign(mine, { draft, seq: Math.max(mine.seq, body.seq), ready: true });
      round.actions.set(key, true);
      if (!maybeEndStep()) {
        wakeExample();
        changed();
      }
      return { ok: true };
    },
    telephoneReopen(id, body) {
      const mine = task(id, body);
      if (mine.error) return mine;
      mine.ready = false;
      round.choices.delete(id);
      changed();
      return { ok: true };
    },
    telephoneFlag(id, body) {
      const mine = task(id, body);
      if (mine.error) return mine;
      if (typeof body.given !== 'string') return error('Начальную фразу дали мы, её нельзя убрать', 400);
      // второе нажатие не должно снять следующее задание
      if (mine.given.id !== body.given) return { ok: true };
      mine.chain.steps.find(step => step.id === body.given).live = false;
      Object.assign(mine, { given: lastPhrase(mine.chain), draft: null, ready: false });
      changed();
      return { ok: true };
    },
    telephoneCheck(id, body) {
      if (stale(body) || round.phase !== 'check') return error('Проверка закончилась');
      const check = round.checks.get(body.chain);
      if (check?.reader !== id || typeof body.fine !== 'boolean') return error('Это не твоя подпись', 403);
      if (!check.done) {
        check.done = true;
        check.step.live = body.fine;
        if (!maybeEndCheck()) changed();
      }
      return { ok: true };
    },
    telephoneExample(id, body) {
      if (!players.has(id)) return error('Сначала войди в комнату', 403);
      if (stale(body) || round.example?.phase !== 'choice' || round.example.index !== body.example) return error('Пример сменился');
      if (round.tasks.has(id) && !round.tasks.get(id).ready) return error('Сначала закончи свой шаг');
      if (!Number.isInteger(body.choice) || body.choice < 0 || body.choice >= EXAMPLE_CAPTIONS) return error('Нет такой подписи', 400);
      round.choices.set(id, body.choice);
      hurryExample();
      changed();
      return { ok: true };
    },
    telephoneReact(id, body) {
      if (!players.has(id)) return error('Сначала войди в комнату', 403);
      if (stale(body) || round.phase !== 'reveal' || !['draw', 'caption'].includes(frameKind())) return error('Кадр сменился');
      if (!round.claps.has(id)) {
        round.claps.add(id);
        round.shown[round.frame.chain].claps += 1;
        changed();
      }
      return { ok: true };
    },
    telephoneVote(id, body) {
      if (!players.has(id)) return error('Сначала войди в комнату', 403);
      if (stale(body) || round.phase !== 'vote') return error('Выбор закончился');
      const chain = round.finalists.find(item => item.id === body.chain);
      if (!chain) return error('Нет такой цепочки', 400);
      round.votes.set(id, chain);
      if (!maybeEndVote()) changed();
      return { ok: true };
    },
  };
  const frameKind = () => round.shown[round.frame.chain].frames[round.frame.index];
  const hostActions = {
    telephoneAdvance(body) {
      if (stale(body)) return error('Экран устарел');
      if (round.phase !== 'reveal') return error('Сейчас переход недоступен');
      run(nextChain);
      return { ok: true };
    },
    telephoneHide(body) {
      if (stale(body) || !['vote', 'winner', 'result'].includes(round.phase)) return error('Экран устарел');
      const chain = round.shown.find(item => item.id === body.chain);
      if (!chain) return error('Нет такой цепочки', 400);
      if (chain.removed) return { ok: true };
      chain.removed = true;
      if (round.phase === 'vote') {
        round.finalists = round.finalists.filter(item => item !== chain);
        for (const [id, choice] of round.votes) if (choice === chain) round.votes.delete(id);
        if (round.finalists.length < 2) toResult();
      } else {
        const current = round.phase === 'winner' ? round.winners[round.winner] : null;
        const next = round.winners[round.winner + 1];
        round.winners = round.winners.filter(item => item !== chain);
        if (current && current !== chain) round.winner = round.winners.indexOf(current);
        else if (current && next) showWinner(round.winners.indexOf(next));
        else if (current) toResult();
      }
      changed();
      return { ok: true };
    },
    telephoneNext(body) {
      if (stale(body) || round.phase !== 'result') return error('Сначала закончи раунд');
      return start();
    },
  };

  // ---------- снимки ----------
  const story = (chain, opened = chain.open.length) => ({
    id: chain.id, number: round.shown.indexOf(chain) + 1, source: chain.source,
    steps: chain.open.slice(0, opened).map(({ kind, content }) => ({ kind, content })),
    lossless: opened === chain.open.length && chain.lossless,
  });
  function publicExample() {
    if (!round.example) return undefined;
    const { index, phase, endsAt } = round.example;
    const counts = Array(EXAMPLE_CAPTIONS).fill(0);
    for (const choice of round.choices.values()) counts[choice] += 1;
    return { index, phase, remainingMs: Math.max(0, endsAt - Date.now()), counts: phase === 'answer' ? counts : undefined };
  }
  function publicState() {
    if (!round) return null;
    const { id, version, phase, step, frame } = round;
    const state = { id, number: round.number, version, phase, remainingMs: Math.max(0, round.endsAt - Date.now()) };
    if (['intro', 'draw', 'caption', 'check'].includes(phase)) {
      state.step = step + 1;
      state.steps = STEPS;
      // порядок входа, а не круг: по кругу было бы видно, кто чью фразу получил
      state.people = [...players.keys()].filter(person => round.people.includes(person))
        .map(person => ({ id: person, ready: Boolean(round.tasks.get(person)?.ready), away: round.away.has(person) }));
      state.example = publicExample();
      // рисунок вступления станет первым примером
      if (phase === 'intro') state.cover = exampleIndex;
    } else if (phase === 'reveal') {
      const chain = round.shown[frame.chain];
      const kind = frameKind();
      const opened = kind === 'compare' ? chain.open.length : frame.index;
      state.frame = { kind, chain: frame.chain + 1, chains: round.shown.length, claps: chain.claps };
      state.chain = story(chain, opened);
      // место под весь путь видно сразу, без содержания
      state.chain.total = chain.open.length;
      state.chain.lossless = kind === 'compare' && chain.lossless;
    } else if (phase === 'vote') {
      state.chains = round.finalists.map(chain => story(chain));
      state.votes = round.votes.size;
    } else {
      state.winners = round.winners.map(chain => story(chain));
      state.score = round.winners.length ? round.score : undefined;
      if (phase === 'winner') Object.assign(state, { winner: round.winner });
      else Object.assign(state, { chains: kept().map(chain => story(chain)), empty: !round.shown.length, replay: availability() });
    }
    return state;
  }
  const ownSteps = (id, chain) => chain.open.flatMap((step, index) => step.author === id ? [index] : []);
  function privateState(id) {
    if (!round || !id || !players.has(id)) return null;
    const mine = { audience: !round.people.includes(id) };
    if (round.tasks.size) {
      const own = round.tasks.get(id);
      if (own) {
        const { kind, given: { id: givenId, kind: givenKind, content }, draft, seq, ready } = own;
        mine.task = { kind, given: { id: givenId, kind: givenKind, content }, draft, seq, ready };
      }
      mine.choice = round.choices.get(id);
    } else if (round.phase === 'check') {
      mine.checks = [...round.checks].filter(([, check]) => check.reader === id)
        .map(([chain, { step, done }]) => ({ chain, text: step.content, done }));
    } else if (round.phase === 'reveal') {
      const { chain, index } = round.frame;
      mine.reacted = round.claps.has(id);
      mine.own = round.shown[chain].open[index - 1]?.author === id;
    } else if (round.phase === 'vote') mine.vote = round.votes.get(id)?.id;
    else if (['winner', 'result'].includes(round.phase)) {
      mine.steps = Object.fromEntries(kept().map(chain => [chain.id, ownSteps(id, chain)]));
      const own = kept().filter(chain => ownSteps(id, chain).length);
      const first = own.find(chain => chain.steps[0].author === id) ?? own[0];
      if (round.phase === 'winner' && first) mine.story = story(first);
    }
    return mine;
  }
  return { availability, versioned: true, start, stop, presenceChanged, playerActions, hostActions, publicState, privateState };
}
module.exports = { createTelephone, clean, isRude, validDrawing, SECONDS, POINTS_MAX, STROKES_MAX };
