const { randomUUID } = require('crypto');
const { PAIRS } = require('./impostor-pairs');

// все секунды игры в одном месте, их поправит живой плейтест
const SECONDS = {
  trial: 25, trialEnd: 8, theme: 8, themeFirst: 12, clue: [25, 20], review: 8, card: 4, cardMany: 3,
  vote: 30, votes: 3, reveal: 5, chance: 12, result: 10, waiting: 20,
  close: 3, // все ответили: столько ещё можно поправить
  read: 5, // первая тема партии: правило успевают дочитать
  quick: 1, // там, где править нечего
  tail: 10, // ответила половина: остальным остаётся не больше
  grace: 1, // последний черновик успевает дойти после нуля на часах
  poll: 1,
};
const MIN = 4, MAX = 12, ROUNDS = 3, TEXT_MAX = 40, MANY = 8, PAIR_FROM = 9;
const POINTS = { named: 100, escaped: 200, guessed: 100 };
const RIDDLES = 60, RIDDLE_GAP = 300;
const LOCALES = ['ru', 'en', 'kk'];

// проба: тема открыта всем, лишнюю подсказку даёт Шуми
const SHUMI = 'shumi';
const TRIAL = {
  topic: { ru: 'компот', en: 'fruit punch', kk: 'компот' },
  other: { ru: 'кисель', en: 'jelly', kk: 'кисель' },
  clue: { ru: 'Можно резать ложкой', en: 'You can cut it with a spoon', kk: 'Қасықпен кесуге болады' },
};

// загадка «что лишнее»: три слова одного рода и чужое, слова берём из ложных вариантов колоды
// внутри одной строки роды похожи, вместе в загадку они не попадают
const KINDS = [
  [['ананас', 'манго', 'гранат', 'грейпфрут', 'апельсин'], ['какао', 'сок', 'молоко'], ['карамель', 'конфеты', 'сироп'], ['чеснок', 'тыква', 'перец'], ['роза', 'ёлка', 'пальма']],
  [['кролик', 'черепаха', 'дикобраз', 'страус', 'морж'], ['муха', 'стрекоза', 'жук'], ['кит', 'осьминог', 'медуза']],
  [['озеро', 'водопад', 'канал', 'фонтан'], ['комета', 'солнце', 'радуга', 'туман']],
  [['матрас', 'кресло', 'шезлонг', 'раскладушка'], ['утюг', 'пылесос', 'кондиционер', 'холодильник']],
  [['арфа', 'виолончель', 'аккордеон', 'домбра']],
  [['мопед', 'трамвай', 'метро', 'вертолёт', 'фуникулёр']],
  [['сапоги', 'тапочки', 'пижама', 'капюшон']],
  [['галерея', 'театр', 'школа', 'гостиница']],
  [['маркер', 'ручка', 'клей', 'скрепки', 'дырокол']],
];

// корни ищем только с начала слова, иначе пострадают «хлебать» и «оскорблять»
const RUDE = [
  '(?:на|по|о|а|ни|до|за)?ху(?:й|е|я|ю|и)\\p{L}*', '(?:на|по)?хер(?:а|у|ом|ня|ни|ню|ово)?',
  // «с» только с твёрдым знаком: «себет» и «Себастьян» ни при чём
  '(?:(?:от|вы|за|на|у|до|раз|об|под|при|про|пере|по)[ъь]?|[св][ъь])?еб(?:а|у|л|н|ет|ешь|и)\\p{L}*',
  '(?:до|за|въ|подъ|разъ)?еб', 'долбоеб\\p{L}*', 'сцук(?:а|и|у|ой)', 'suka', 'blyat\\p{L}*', 'pizd\\p{L}*', 'ass(?:es)?',
  'бля(?:[дт]\\p{L}*)?', '\\p{L}*пизд\\p{L}*', 'муда[кч]\\p{L}*', 'мудил\\p{L}*', 'залуп\\p{L}*',
  'пид[оа]р\\p{L}*', 'шлюх\\p{L}*', '(?:на|по|за|от)?дроч\\p{L}*', 'порн(?:о|ух)\\p{L}*',
  'ниггер\\p{L}*', 'сук(?:а|и|у|ой)', 'сучк(?:а|у|ой)', 'говн(?:о|а|у|ом|е|ян)\\p{L}*', 'говнюк\\p{L}*', 'жоп(?:а|ы|у|е|ой)', 'жид(?:ы|а|ов|у)?', 'хач(?:и|а|ей|у)?',
  '(?:mother)?fuck\\p{L}*', '(?:bull)?shit(?:s|ty|head)?', 'cunts?', 'bitch(?:es|y)?', 'whores?', 'sluts?', 'assholes?',
  '(?<!moby )dicks?(?! tracy)', 'dickheads?', 'cocks?', 'cocksuckers?', 'wank(?:er|ers|ing)?', 'pussy(?! willow)', 'nigg(?:er|a)s?', 'fagg?ots?', 'porn\\p{L}*',
  '[кқ]ота[кқ]\\p{L}*', 'көт(?:ің|і|ім|ке)?', 'сіг(?:у|ем|ей|іп|іс)\\p{L}*', 'жәлеп\\p{L}*', 'с[иі]кт[иі]р\\p{L}*',
  'г[ао]ндон\\p{L}*', '(?:у|вы|за)ебо\\p{L}*', 'мудозвон\\p{L}*', 'манд(?:а|ы|у|ой)', 'сучар\\p{L}*', 'сукин\\p{L}*', '(?:за|от|вы|по)?трах(?:а|н)\\p{L}*', 'дерьм\\p{L}*',
  'боқ(?:тан|ты)?', 'сік(?:ей\\p{L}*)?', 'амың(?:ды)?', 'көтіңді', 'шешеңді(?! \\p{L})',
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

function shuffle(items) {
  for (let index = items.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [items[index], items[other]] = [items[other], items[index]];
  }
  return items;
}
function clean(text) {
  if (typeof text !== 'string') return null;
  const value = text.replace(/[\p{C}\u2028\u2029]/gu, ' ').replace(/\s+/g, ' ').trim();
  return value.length <= TEXT_MAX && /[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(value) ? value : null;
}

// короткая тема ловится только с настоящим окончанием, иначе «гора» запретит «город», «мёд» запретит «медведь», а «бал» запретит «балкон»
const SOFTENED = { г: 'ж', к: 'ч', х: 'ш', ц: 'ч' };
const RU_TAIL = '(?:а|я|о|е|у|ю|ы|и|ь|й|ой|ей|ом|ем|ою|ею|ью|ам|ям|ами|ями|ах|ях|ов|ев|ок|ек|ик(?:а|у|е|и|ом|ов|ам|ами|ах)?|н(?:[аоыу]\\p{L}{1,2}|ик\\p{L}*|иц\\p{L}*)|(?:ск|к|ов|ев|ин|енн)\\p{L}*)?$';
const KK_TAIL = '(?:лар|лер|дар|дер|тар|тер)?(?:ым|ім|ың|ің|сы|сі|ы|і|м|ң)?(?:[дтн][ыі]ң|[дтн][ыі]|н|ға|ге|қа|ке|на|не|[дт][ае]н?|н[ае]н|[мпб]ен)?(?:л[ыі]|[дт][ае]й|[дт]ағы|[дт]егі)?$';
function topicForms(word, locale) {
  const forms = [];
  if (locale === 'en') forms.push(word.length > 3 ? word.replace(/y$/, '') : `${word}(?:s|es)?$`);
  else if (locale === 'kk') {
    forms.push(word.length > 3 ? word : word + KK_TAIL);
    if (word.length > 3 && /[кқп]$/.test(word)) forms.push(word.slice(0, -1) + { к: 'г', қ: 'ғ', п: 'б' }[word.at(-1)]);
  } else {
    const stem = word.length > 3 ? word.replace(/[аеиоуыэюяьй]$/, '') : word;
    if (!/^\p{L}{2}й$/u.test(word)) forms.push(stem.length > 3 ? stem : stem + RU_TAIL);
    // снег и снежок, река и речка, птица и птичка
    if (stem.length > 2 && SOFTENED[stem.at(-1)]) forms.push(`${stem.slice(0, -1)}${SOFTENED[stem.at(-1)]}(?:ок|ек|к|н|ник|ищ)(?:\\p{L}{0,3})$`);
    if (/^\p{L}{3,}к[аио]$/u.test(word)) forms.push(`${word.slice(0, -2)}(?:ч|ек|ок|ечк|очк|ечн|очн|ач)`);
    if (/^\p{L}{3,}[ео][кц]$/u.test(word)) forms.push(`${word.slice(0, -2)}(?:${word.at(-1)}|оч|еч)`);
    if (/й$/.test(word)) forms.push(`${word.slice(0, -1)}(?:й|я|ю|е|ем|и|ев|ям|ями|ях|ек|йн\\p{L}*)$`);
  }
  return forms;
}
function namesTopic(text, topic) {
  const plain = words(text);
  const tokens = plain.split(' ');
  const mixed = tokens.filter(word => /[a-z]/.test(word) && /[а-я]/.test(word)).map(word => swap(word, LATIN, CYRILLIC));
  const glued = plain.replaceAll(' ', '');
  const spelled = (plain.match(/(?<!\p{L})\p{L}(?: \p{L}(?!\p{L}))+/gu) ?? []).map(run => run.replaceAll(' ', ''));
  return LOCALES.some(locale => words(topic[locale]).split(' ').some(word => topicForms(word, locale).some(form => {
    const pattern = new RegExp(`^${form}`, 'u');
    return [...tokens, ...mixed, ...spelled, ...(word.length > 4 ? [glued] : [])].some(token => pattern.test(token));
  })));
}

const RIDDLE_WORDS = (() => {
  const topics = new Set(PAIRS.flatMap(({ a, b }) => [a, b]).flatMap(topic => LOCALES.map(locale => topic[locale])));
  const decoys = new Map(PAIRS.flatMap(pair => pair.decoys).map(word => [word.ru, word]));
  const usable = word => word && !LOCALES.some(locale => topics.has(word[locale]));
  return KINDS.flatMap((realm, index) => realm.map(names => ({ realm: index, words: names.map(name => decoys.get(name)).filter(usable) })));
})();
// один набор на раунд для всех; слова из вариантов этого раунда подсказали бы разгадку
function makeRiddles(banned = []) {
  const skip = new Set(banned.map(word => word.ru));
  const kinds = RIDDLE_WORDS.map(({ realm, words }) => ({ realm, words: words.filter(word => !skip.has(word.ru)) })).filter(({ words }) => words.length);
  const full = kinds.filter(({ words }) => words.length > 2);
  const riddles = new Map();
  for (let attempt = 0; attempt < RIDDLES * 20 && riddles.size < RIDDLES; attempt++) {
    const kind = full[Math.floor(Math.random() * full.length)];
    const others = kinds.filter(({ realm }) => realm !== kind.realm);
    const other = others[Math.floor(Math.random() * others.length)].words;
    const three = shuffle([...kind.words]).slice(0, 3);
    const odd = other[Math.floor(Math.random() * other.length)];
    const options = shuffle([...three, odd]);
    const key = [...three.map(word => word.ru).sort(), odd.ru].join();
    if (!riddles.has(key)) riddles.set(key, { options, answer: options.indexOf(odd) });
  }
  return [...riddles.values()];
}

function createImpostor({ players, changed, toFinal }) {
  let game = null;
  // живёт, пока открыта комната
  let trialDone = false;
  let lastPeople = null;
  const played = new Map();
  const deck = shuffle([...PAIRS]).map(pair => ({ pair, flip: Math.random() < .5, used: false }));

  const error = (code, message, status = 409) => ({ error: message, code, status });
  const online = () => [...players.values()].filter(player => player.online).map(player => player.id);
  const inRound = id => game.people.some(person => person.id === id);
  const impostor = id => game.impostors.includes(id);
  const topicOf = id => !game.pair ? TRIAL.topic : impostor(id) ? game.pair.other : game.pair.common;
  const writing = () => ['trial', 'clue'].includes(game.phase);

  function stop() {
    clearTimeout(game?.timer);
    clearTimeout(game?.poll);
    game = null;
  }
  function availability() {
    const count = online().length;
    const missing = Math.max(0, MIN - count);
    return { count, min: MIN, max: MAX, missing, reason: missing ? 'playersNeed' : null };
  }

  function arm(ms, callback) {
    clearTimeout(game.timer);
    const current = game;
    game.next = callback;
    game.endsAt = Date.now() + ms;
    game.timer = setTimeout(() => { if (game === current) callback(); }, ms);
  }
  function enter(phase, seconds, next) {
    clearTimeout(game.poll);
    Object.assign(game, { phase, version: game.version + 1, closing: false, half: false, done: new Set() });
    game.grace = writing() ? SECONDS.grace * 1000 : 0;
    arm(seconds * 1000 + game.grace, next);
    changed();
  }

  function start() {
    const capacity = availability();
    if (capacity.reason) return { ...error('players', `Нужно ещё ${capacity.missing}`), ...capacity };
    stop();
    game = {
      id: randomUUID(), version: 0, phase: '', round: 0, circle: 0, people: [], impostors: [], pair: null, repeated: false,
      party: new Set(), clues: new Map(), drafts: new Map(), done: new Set(), cards: [], card: 0, tasks: new Map(), checks: new Map(),
      marks: new Map(), votes: new Map(), tally: null, solvers: [], options: new Map(), guesses: new Map(), bets: new Map(), reacts: new Map(), points: new Map(),
      riddles: [], solved: new Map(), answered: new Map(), closing: false, half: false, grace: 0, next: null, timer: null, poll: null, endsAt: 0,
    };
    for (const player of players.values()) player.score = 0;
    if (trialDone) startRound();
    else startTrial();
    return { ok: true };
  }
  // зрители входят первыми, место им уступает тот, кто сыграл больше раундов
  function deal() {
    const rank = id => lastPeople && !lastPeople.has(id) ? -1 : played.get(id) ?? 0;
    const chosen = shuffle(online()).sort((a, b) => rank(a) - rank(b)).slice(0, MAX);
    lastPeople = new Set(chosen);
    Object.assign(game, {
      people: shuffle(chosen).map(id => ({ id, name: players.get(id).name })), impostors: [], pair: null,
      clues: new Map(chosen.map(id => [id, []])), drafts: new Map(), tasks: new Map(), checks: new Map(), marks: new Map(), votes: new Map(), tally: null,
      solvers: [], options: new Map(), guesses: new Map(), bets: new Map(), reacts: new Map(), points: new Map(), riddles: [], solved: new Map(), answered: new Map(),
    });
  }
  function startTrial() {
    deal();
    game.circle = 0;
    game.riddles = makeRiddles();
    enter('trial', SECONDS.trial, toReview);
  }
  function startRound() {
    trialDone = true;
    if (online().length < MIN) return toWaiting();
    deal();
    game.round += 1;
    game.circle = 1;
    const item = deck.shift();
    deck.push(item);
    const { a, b } = item.pair;
    game.repeated = item.used;
    game.pair = item.flip ? { common: b, other: a, decoys: item.pair.decoys } : { common: a, other: b, decoys: item.pair.decoys };
    game.riddles = makeRiddles(item.pair.decoys);
    Object.assign(item, { used: true, flip: !item.flip });
    game.impostors = shuffle(game.people.map(person => person.id)).slice(0, game.people.length < PAIR_FROM ? 1 : 2);
    for (const { id } of game.people) {
      game.party.add(id);
      played.set(id, (played.get(id) ?? 0) + 1);
    }
    enter('theme', game.round === 1 ? SECONDS.themeFirst : SECONDS.theme, () => enter('clue', SECONDS.clue[0], toReview));
  }

  function refusal(id, text) {
    if (!text) return error('empty', 'Напиши подсказку до 40 знаков', 400);
    if (isRude(text)) return error('rude', 'Напиши без грубых слов', 422);
    if (namesTopic(text, topicOf(id))) return error('topic', 'Не называй тему', 422);
    if (game.circle === 2) {
      // совпадение со скрытой подсказкой не выдаём
      const same = [...game.clues].some(([author, [first]]) => first?.text && (author === id || !first.hidden) && words(first.text) === words(text));
      if (same) return error('repeat', 'Такая уже была', 422);
    }
    return null;
  }
  function toReview() {
    const index = Math.max(0, game.circle - 1);
    const fresh = [];
    for (const { id } of game.people) {
      const { text = null, sent = null } = game.drafts.get(id) ?? {};
      const clue = { id: randomUUID(), author: id, text: text && !refusal(id, text) ? text : sent, hidden: false, shown: false };
      game.clues.get(id)[index] = clue;
      fresh.push(clue);
    }
    game.drafts = new Map();
    const written = fresh.filter(clue => clue.text);
    assign(written);
    game.cards = shuffle(fresh);
    if (!game.circle) game.cards.splice(Math.floor(Math.random() * (fresh.length + 1)), 0, { id: SHUMI, author: SHUMI, text: TRIAL.clue, hidden: false, shown: false });
    if (game.tasks.size) enter('review', SECONDS.review, toShow);
    else toShow();
  }
  // каждую подсказку смотрят двое, сначала зрители, роль автора и проверяющего тут неизвестна
  function assign(written) {
    game.tasks = new Map();
    game.checks = new Map();
    const pool = shuffle(online());
    const load = id => game.tasks.get(id)?.length ?? 0;
    const weight = id => load(id) + (!inRound(id) && load(id) < 2 ? -10 : 0);
    for (let pass = 0; pass < 2; pass++) for (const clue of shuffle([...written])) {
      const free = pool.filter(id => id !== clue.author && !game.tasks.get(id)?.includes(clue)).sort((a, b) => weight(a) - weight(b));
      if (free.length) game.tasks.set(free[0], [...game.tasks.get(free[0]) ?? [], clue]);
    }
  }
  function toShow() {
    for (const clue of game.cards) {
      const verdicts = [...game.checks.values()].map(list => list.get(clue.id)).filter(value => value !== undefined);
      if (verdicts.length > 1 && verdicts.every(Boolean)) clue.hidden = true;
    }
    game.card = -1;
    if (game.cards.some(clue => clue.text)) return nextCard();
    for (const clue of game.cards) clue.shown = true;
    afterShow();
  }
  function nextCard() {
    game.card += 1;
    if (game.card >= game.cards.length) return afterShow();
    game.cards[game.card].shown = true;
    enter('show', game.people.length < MANY ? SECONDS.card : SECONDS.cardMany, nextCard);
  }
  function afterShow() {
    if (!game.circle) return enter('trialEnd', SECONDS.trialEnd, startRound);
    if (game.circle === 2) return enter('vote', SECONDS.vote, toVotes);
    game.circle = 2;
    enter('clue', SECONDS.clue[1], toReview);
  }

  function toVotes() {
    const counts = new Map(game.people.map(({ id }) => [id, 0]));
    const ballots = [...game.votes].filter(([id, targets]) => inRound(id) && targets.length);
    for (const [, targets] of ballots) for (const target of targets) counts.set(target, counts.get(target) + 1);
    game.tally = { voters: ballots.length, counts };
    enter('votes', SECONDS.votes, () => enter('reveal', SECONDS.reveal, toChance));
  }
  const silent = id => !game.clues.get(id).some(clue => clue.text);
  const caught = id => game.tally.voters > 0 && game.tally.counts.get(id) * 2 >= game.tally.voters;
  function toChance() {
    game.solvers = game.impostors.filter(id => caught(id) && !silent(id) && players.has(id));
    if (!game.solvers.length) return toResult();
    for (const id of game.solvers) game.options.set(id, shuffle([game.pair.common, ...game.pair.decoys]));
    enter('chance', SECONDS.chance, toResult);
  }
  const guessedRight = id => game.options.get(id)?.[game.guesses.get(id)] === game.pair.common;
  function toResult() {
    for (const { id } of game.people) {
      let points = 0;
      if (!impostor(id)) points = POINTS.named * (game.votes.get(id) ?? []).filter(impostor).length;
      else if (game.tally.voters && !silent(id)) points = !caught(id) ? POINTS.escaped : guessedRight(id) ? POINTS.guessed : 0;
      game.points.set(id, points);
      const player = players.get(id);
      if (player) player.score += points;
    }
    enter('result', SECONDS.result, afterResult);
  }
  function afterResult() {
    if (game.round >= ROUNDS) finish();
    else startRound();
  }
  function toWaiting() {
    enter('waiting', SECONDS.waiting, finish);
    const current = game;
    // о входе нового гостя сервер режиму не сообщает
    const look = () => {
      if (game !== current || game.phase !== 'waiting') return;
      if (online().length >= MIN) startRound();
      else game.poll = setTimeout(look, SECONDS.poll * 1000);
    };
    game.poll = setTimeout(look, SECONDS.poll * 1000);
  }
  function finish() {
    clearTimeout(game.timer);
    clearTimeout(game.poll);
    game.phase = 'over';
    game.version += 1;
    toFinal();
    changed();
  }

  // кого ждём в этой фазе, счётчик и досрочный конец считают один и тот же список
  function awaited() {
    const present = online();
    if (['trial', 'theme', 'clue', 'vote', 'chance'].includes(game.phase)) return present.filter(inRound);
    return game.phase === 'review' ? present.filter(id => game.tasks.has(id)) : [];
  }
  function isDone(id) {
    if (game.phase === 'review') return game.tasks.get(id).every(clue => game.checks.get(id)?.has(clue.id));
    if (game.phase === 'chance') return game.solvers.includes(id) ? game.guesses.has(id) : game.bets.has(id);
    return game.done.has(id);
  }
  function trim(seconds) {
    const ms = seconds * 1000 + game.grace;
    if (game.endsAt - Date.now() > ms) arm(ms, game.next);
  }
  function settle() {
    const people = awaited();
    if (!people.length || game.closing) return;
    const done = people.filter(isDone).length;
    if (done === people.length) {
      game.closing = true;
      trim(game.phase === 'theme' && game.round === 1 ? SECONDS.read : ['theme', 'review'].includes(game.phase) ? SECONDS.quick : SECONDS.close);
    } else if (!game.half && done * 2 >= people.length) {
      game.half = true;
      trim(SECONDS.tail);
    }
  }
  function presenceChanged(leftId) {
    if (!game) return;
    if (leftId && game.phase === 'chance') {
      game.solvers = game.solvers.filter(id => id !== leftId || game.guesses.has(id));
      if (!game.solvers.length) trim(SECONDS.quick);
    }
    settle();
  }

  const late = () => error('late', 'Этот шаг уже закончился');
  function check(id, body, phases) {
    if (!game || body.round !== game.id) return late();
    if (!id || !players.has(id)) return error('join', 'Сначала войди в игру', 403);
    return phases.includes(game.phase) && body.v === game.version ? null : late();
  }
  const saved = () => {
    settle();
    changed();
    return { ok: true };
  };
  // запоздавший запрос не затирает более новый текст
  function saveDraft(id, body) {
    const draft = game.drafts.get(id) ?? { text: null, sent: null, seq: 0 };
    game.drafts.set(id, draft);
    if (!Number.isFinite(body.seq) || body.seq < draft.seq) return null;
    draft.seq = body.seq;
    draft.text = clean(body.text);
    return draft;
  }
  const watcher = () => error('watcher', 'Ты зритель этого раунда', 403);
  const playerActions = {
    impostorSeen(id, body) {
      const early = check(id, body, ['theme']) ?? (inRound(id) ? null : watcher());
      if (early) return early;
      game.done.add(id);
      return saved();
    },
    impostorDraft(id, body) {
      const early = check(id, body, ['trial', 'clue']) ?? (inRound(id) ? null : watcher());
      if (early) return early;
      saveDraft(id, body);
      return { ok: true };
    },
    impostorClue(id, body) {
      const early = check(id, body, ['trial', 'clue']) ?? (inRound(id) ? null : watcher());
      if (early) return early;
      const refused = refusal(id, clean(body.text));
      if (refused) return refused;
      const draft = saveDraft(id, body);
      if (!draft) return { ok: true };
      draft.sent = draft.text;
      game.done.add(id);
      return saved();
    },
    impostorCheck(id, body) {
      const early = check(id, body, ['review']);
      if (early) return early;
      if (typeof body.hide !== 'boolean' || !game.tasks.get(id)?.some(clue => clue.id === body.clue)) return error('bad', 'Нет такой подсказки', 400);
      if (!game.checks.has(id)) game.checks.set(id, new Map());
      game.checks.get(id).set(body.clue, body.hide);
      return saved();
    },
    // карточка могла смениться, пока шёл запрос, поэтому версию не сверяем
    impostorMark(id, body) {
      const early = check(id, { ...body, v: game?.version }, ['show', 'clue', 'vote']);
      if (early) return early;
      const clue = game.cards.find(card => card.id === body.clue && card.shown);
      if (!clue || clue.author === id || typeof body.on !== 'boolean') return error('bad', 'Нет такой подсказки', 400);
      if (!game.marks.has(id)) game.marks.set(id, new Set());
      game.marks.get(id)[body.on ? 'add' : 'delete'](clue.id);
      changed();
      return { ok: true };
    },
    impostorVote(id, body) {
      const early = check(id, body, ['vote']);
      if (early) return early;
      const { targets } = body;
      const limit = game.impostors.length;
      if (!Array.isArray(targets) || targets.length > limit || new Set(targets).size !== targets.length || !targets.every(target => target !== id && inRound(target))) {
        return error('bad', 'Выбери других игроков', 400);
      }
      game.votes.set(id, [...targets]);
      // второе имя можно не называть, тогда нужна кнопка «Готово»
      if (targets.length === limit || (targets.length && body.done === true)) game.done.add(id);
      else game.done.delete(id);
      return saved();
    },
    impostorGuess(id, body) {
      const early = check(id, body, ['chance']);
      if (early) return early;
      if (!game.solvers.includes(id)) return error('bad', 'Сейчас угадывает самозванец', 403);
      if (!Number.isInteger(body.choice) || !game.options.get(id)[body.choice]) return error('bad', 'Нет такой темы', 400);
      game.guesses.set(id, body.choice);
      return saved();
    },
    impostorBet(id, body) {
      const early = check(id, body, ['chance']);
      if (early) return early;
      if (game.solvers.includes(id) || typeof body.yes !== 'boolean') return error('bad', 'Ставку делают остальные', 400);
      game.bets.set(id, body.yes);
      return saved();
    },
    // раскрытие и темы стоят на экране подряд, поэтому версию не сверяем
    impostorReact(id, body) {
      const early = check(id, { ...body, v: game?.version }, ['reveal', 'result']);
      if (early) return early;
      if (typeof body.obvious !== 'boolean') return error('bad', 'Нет такого ответа', 400);
      game.reacts.set(id, body.obvious);
      changed();
      return { ok: true };
    },
    // ответ на загадку никому больше не интересен, общий снимок не рассылаем
    impostorRiddle(id, body) {
      const early = check(id, { ...body, v: game?.version }, game && game.phase !== 'over' ? [game.phase] : []);
      if (early) return early;
      const number = game.solved.get(id) ?? 0;
      const tooSoon = Date.now() - (game.answered.get(id) ?? -Infinity) < RIDDLE_GAP;
      if (tooSoon || body.number !== number || ![0, 1, 2, 3].includes(body.choice)) return { ok: true, answer: null, riddle: riddleFor(id) };
      const { answer } = riddleAt(number);
      game.answered.set(id, Date.now());
      game.solved.set(id, number + 1);
      return { ok: true, answer, riddle: riddleFor(id) };
    },
  };
  const riddleAt = number => game.riddles[number % game.riddles.length];
  function riddleFor(id) {
    if (game.phase === 'over' || !game.riddles.length) return null;
    const number = game.solved.get(id) ?? 0;
    return { number, options: riddleAt(number).options };
  }

  const hostActions = {
    // второе нажатие опоздало за сменой экрана, ошибки для ведущего тут нет
    impostorAdvance(body) {
      if (!game || body.round !== game.id || body.v !== game.version || game.phase === 'over') return { ok: true };
      if (game.round || game.phase === 'waiting') game.next();
      else startRound();
      return { ok: true };
    },
    // грубость скрываем, даже если карточка успела смениться
    impostorHide(body) {
      if (!game || body.round !== game.id) return { ok: true };
      const clue = [...game.clues.values()].flat().find(item => item.id === body.clue && item.shown);
      if (clue?.text && typeof body.hidden === 'boolean') {
        clue.hidden = body.hidden;
        changed();
      }
      return { ok: true };
    },
  };

  const shownClue = ({ id, text, hidden }) => ({ id, text: hidden ? null : text, hidden });
  function publicState() {
    if (!game) return null;
    const { phase } = game;
    const present = online();
    const people = awaited();
    const open = ['reveal', 'chance', 'result', 'over'].includes(phase) && game.tally;
    const final = ['result', 'over'].includes(phase) && game.tally;
    const card = phase === 'show' ? game.cards[game.card] : null;
    return {
      id: game.id, version: game.version, phase, number: game.round, total: ROUNDS, circle: game.circle, repeated: game.repeated,
      remainingMs: Math.max(0, game.endsAt - game.grace - Date.now()), closing: game.closing, limit: game.round && game.people.length >= PAIR_FROM ? 2 : 1,
      people: phase === 'waiting' ? present.map(id => ({ id, name: players.get(id).name, ready: false }))
        : game.people.map(person => ({ ...person, ready: ['trial', 'clue', 'vote'].includes(phase) && game.done.has(person.id) })),
      watchers: phase === 'waiting' ? [] : present.filter(id => !inRound(id)),
      count: people.length ? { done: people.filter(isDone).length, total: people.length } : null,
      missing: phase === 'waiting' ? Math.max(0, MIN - present.length) : 0,
      topic: game.round ? null : TRIAL.topic,
      shumi: phase === 'trialEnd' ? { topic: TRIAL.other, clue: TRIAL.clue } : null,
      card: card && { ...shownClue(card), author: card.author, number: game.card + 1, total: game.cards.length },
      clues: game.round ? game.people.map(({ id }) => ({ id, clues: game.clues.get(id).filter(clue => clue.shown).map(shownClue) })) : [],
      votes: game.tally && { voters: game.tally.voters, counts: game.people.map(({ id }) => ({ id, count: game.tally.counts.get(id) })) },
      impostors: open ? game.impostors.map(id => ({ id, caught: caught(id), silent: silent(id) })) : null,
      chance: open && game.solvers.length ? { solvers: game.solvers, yes: [...game.bets.values()].filter(Boolean).length, no: [...game.bets.values()].filter(yes => !yes).length } : null,
      reacts: open ? { obvious: [...game.reacts.values()].filter(Boolean).length, twist: [...game.reacts.values()].filter(value => !value).length } : null,
      result: final ? {
        common: game.pair.common, other: game.pair.other,
        guesses: game.solvers.map(id => ({ id, topic: game.options.get(id)[game.guesses.get(id)] ?? null, right: guessedRight(id) })),
        points: game.people.map(({ id }) => ({ id, points: game.points.get(id) })),
      } : null,
    };
  }
  // до раскрытия набор полей у всех один, самозванца отличает только текст его темы
  function privateState(id) {
    if (!game || !id) return null;
    const { phase } = game;
    const playing = inRound(id);
    const draft = game.drafts.get(id);
    const open = ['reveal', 'chance', 'result', 'over'].includes(phase) && game.tally;
    const final = ['result', 'over'].includes(phase) && game.tally;
    const [first] = game.clues.get(id) ?? [];
    return {
      audience: !playing, topic: playing && game.round ? topicOf(id) : null,
      text: draft?.text ?? draft?.sent ?? '', done: phase !== 'review' && game.done.has(id),
      first: game.circle === 2 && first ? first.text : null,
      tasks: phase === 'review' ? (game.tasks.get(id) ?? []).filter(clue => !game.checks.get(id)?.has(clue.id)).map(({ id: clue, text }) => ({ id: clue, text })) : [],
      marks: [...game.marks.get(id) ?? []].map(clue => ({ clue, author: [...game.clues.values()].flat().find(item => item.id === clue)?.author ?? SHUMI })),
      votes: game.votes.get(id) ?? [], riddle: riddleFor(id),
      impostor: open ? impostor(id) : null,
      options: phase === 'chance' ? game.options.get(id) ?? null : null,
      guess: open ? game.guesses.get(id) ?? null : null, bet: open ? game.bets.get(id) ?? null : null, react: open ? game.reacts.get(id) ?? null : null,
      points: final ? game.points.get(id) ?? null : null,
    };
  }
  return {
    availability, start, stop, presenceChanged, playerActions, hostActions, publicState, privateState,
    played: id => Boolean(game?.party.has(id)),
  };
}
module.exports = { createImpostor, clean, isRude, namesTopic, makeRiddles, SECONDS, RIDDLE_WORDS, TRIAL };
