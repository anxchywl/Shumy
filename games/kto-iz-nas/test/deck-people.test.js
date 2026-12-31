const assert = require('node:assert/strict');
const { test } = require('node:test');
const { QUESTIONS: VOTE } = require('../vote-questions.js');
const { QUESTIONS: CROWD } = require('../crowd-questions.js');

const LOCALES = ['ru', 'en', 'kk'];
const FOREIGN = { ru: /[a-zәғқңөұүһі]/i, en: /\p{Script=Cyrillic}/u, kk: /[a-z]/i };
const normalize = value => value.normalize('NFKC').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const WORK = VOTE.filter(question => question.deck === 'work');
const FRIENDS = VOTE.filter(question => question.deck === 'friends');

// 'пив*' ловит слова с таким началом, 'вес' только слово целиком
const wordPattern = list => new RegExp(`(?<!\\p{L})(?:${list.trim().split(/\s+/).map(word => word.endsWith('*') ? `${word.slice(0, -1)}\\p{L}*` : word).join('|')})(?!\\p{L})`, 'iu');
const BODY_AND_FAMILY = {
  ru: wordPattern(`мама мамы маме маму мамой папа папы папе папу папой мать отец отца родител* бабушк* дедушк* сын* дочь дочк* дочер* брат* сестр* жена жены жену муж мужа мужу супруг* семь* потомк* свадьб* свекр* тещ*
    возраст* старик* старше младше пенси* лысин* лысе* живот* вес худе* толст* фигур* морщин* болезн* болеет заболе* больниц* врач* таблет* диет* температур* голый голая голы*
    секс* постел* нюдс* интим* поцел* раздева*`),
  en: wordPattern(`mom mother dad father parent* grand(?:ma|pa|mother|father)* son sons daughter* brother* sister* wife husband spouse family families wedding*
    aged old older younger retire* bald belly weight fat skinny diet* wrinkle* sick* ill illness disease* hospital* doctor* pill pills fever naked nude*
    sex sexy bed kiss* strip massage*`),
  kk: wordPattern(`ана анасы* әке әкес* ата-ана* әже* атасы* ұлы қызы ағасы інісі әпке* қарындас* әйелі* күйеу* отбас* жұбай* ұрпақ* үйлену*
    жасы кәрі қарт зейнет* таз салмақ* семіз* арық* әжім* ауру* ауыра* дәрігер* дәрі аурухана* диета* жалаңаш* секс* төсек* сүйіс* сүйе*`),
};
const WORK_ONLY = {
  ru: wordPattern(`деньг* зарплат* преми* кредит* долг долги долгов богат* бедн* тенге рубл* цена цены
    пив* вино вина вином водк* шампанск* коктейл* пьян* похмел* бокал* шот* бар баре тост
    уволь* уволит* начальник* начальниц* босс* директор* коллег* дедлайн* отчет* опозда* проспит компетентн* ошиб*
    бог бога церк* мечет* молит* политик* выбор* президент* парти* правые левые голубой голубого голубым свидан* бывш* роман сплетн*`),
  en: wordPattern(`money salar* bonus* loan* debt* rich poor price* tenge dollar*
    beer* wine* vodka champagne cocktail* drunk* hangover* shot shots bar bars toast
    fire fired layoff* boss* manager* director* coworker* colleague* deadline* late oversleep* mistake*
    god church* mosque* pray* politic* election* president* party's left right screw* dating date ex romance gossip*`),
  kk: wordPattern(`ақша* жалақы* сыйақы* несие* қарыз* бай кедей теңге баға*
    сыра* шарап* арақ* шампан* коктейл* мас
    жұмыстан бастық* басшы* директор* әріптес* дедлайн* кешігі* кешік* қате*
    құдай* алла* мешіт* шіркеу* намаз* дұға* саясат* биден* сайлау* президент* партия* кездесу* бұрынғысы* өсек*`),
};

// прошедшее время, краткие формы и местоимения, по которым виден пол
const GENDERED = /(?<!\p{L})(?:ты\s+(?:бы\s+)?\p{L}+(?:л|ла)|\p{L}+(?:л|ла)\s+(?:бы\s+)?ты|сам|сама|один$|одна$|первым|первой|последним|последней|должен|должна|готов|готова|рад|рада|его|ему)(?!\p{L})/iu;

// примеры из .orchestra/research/games/vote.md и crowd.md: в колодах нужны новые вопросы
const VOTE_EXAMPLES = [
  'раскроет дело о пропавшей ложке', 'на необитаемом острове найдёт розетку', 'даст роботу-пылесосу отчество',
  'зайдёт на минуту и уйдёт последним', 'победит в споре с навигатором', 'превратит поход за водой в экспедицию',
  'запротоколирует захват Земли', 'скажет «тут рядом» и заблудится', 'заберёт домой выигранного слона', 'нарисует карту офиса с драконами',
];
const CROWD_EXAMPLES = [
  'Лифт застрял. Что сделаешь?', 'В сутках лишний час. Что сделаешь?', 'Кто на столе самый болтливый?', 'Осталось одно печенье. Твой ход?',
  'Подарок пришельцу?', 'Чему научишь кухонного робота?', 'Голубь сел на подоконник. Зачем?', 'Шкаф оказался порталом. Куда ведёт?',
  'Какой звук поставить на дверь?', 'Что сделает привидение на работе?',
];
const COMMON = new Set('кто что чего чему чем как какой какую какие где куда для ради вместо под над его себе или без при после будет самый сделаешь нужно'.split(' '));
const stems = value => new Set(normalize(value).split(' ').filter(word => word.length > 2 && !COMMON.has(word)).map(word => word.slice(0, 5)));

function assertUnique(values, label) {
  const repeated = values.filter((value, index) => values.indexOf(value) !== index);
  assert.deepEqual(repeated, [], `${label}: повторы`);
}

function assertText(text, chars) {
  assert.deepEqual(Object.keys(text), LOCALES);
  for (const locale of LOCALES) {
    const value = text[locale];
    assert.ok(normalize(value), `${locale}: пустой текст`);
    assert.equal(value, value.replace(/\s+/g, ' ').trim());
    assert.ok(value.length <= chars, `длиннее ${chars} знаков: «${value}»`);
    assert.ok(!FOREIGN[locale].test(value), `${locale}: чужие буквы в «${value}»`);
    assert.doesNotMatch(value, /[.!…,;:]$/u, `лишний знак в конце: «${value}»`);
  }
}

function assertIds(deck) {
  assertUnique(deck.map(question => question.id), 'id');
  for (const { id } of deck) assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
}

function assertClean(text, bans) {
  for (const locale of LOCALES) {
    for (const ban of bans) assert.doesNotMatch(text[locale], ban[locale], `${locale}: запретная тема`);
  }
  assert.doesNotMatch(text.ru, GENDERED, 'ru: виден пол');
}

// у двух вопросов не больше одного общего корня, иначе это один и тот же вопрос другими словами
function assertDifferent(values, label) {
  const sets = values.map(stems);
  for (let i = 0; i < sets.length; i += 1) {
    for (let j = i + 1; j < sets.length; j += 1) {
      const shared = [...sets[i]].filter(stem => sets[j].has(stem));
      assert.ok(shared.length < 2, `${label}: «${values[i]}» и «${values[j]}» об одном: ${shared}`);
    }
  }
}

test('vote decks have the agreed size and shape', () => {
  assert.equal(WORK.filter(question => !question.soft).length, 72);
  assert.equal(WORK.filter(question => question.soft).length, 24);
  assert.equal(FRIENDS.length, 14);
  assert.equal(WORK.length + FRIENDS.length, VOTE.length);
  assertIds(VOTE);
  for (const locale of LOCALES) assertUnique(VOTE.map(question => normalize(question.text[locale])), locale);
  for (const question of VOTE) {
    assert.deepEqual(Object.keys(question), ['id', 'deck', 'soft', 'text']);
    assert.equal(typeof question.soft, 'boolean');
    assertText(question.text, question.deck === 'work' ? 55 : 70);
    // text продолжает фразу с экрана, вопросительный знак добавляет экран
    for (const locale of LOCALES) assert.match(question.text[locale], locale === 'kk' ? /^[^?]+$/u : /^\p{Ll}[^?]*$/u);
    assert.doesNotMatch(question.text.en, /^to /);
    assert.match(question.text.kk, /д[ыі]$/u, `kk: нет глагола в конце «${question.text.kk}»`);
  }
});

test('crowd questions have four even options in every language', () => {
  assert.equal(CROWD.length, 60);
  assertIds(CROWD);
  for (const locale of LOCALES) assertUnique(CROWD.map(question => normalize(question.text[locale])), locale);
  for (const { id, text, options, ...rest } of CROWD) {
    assert.deepEqual(rest, {});
    assertText(text, 55);
    assert.equal(options.length, 4, id);
    for (const option of options) assertText(option, 24);
    for (const locale of LOCALES) {
      assert.match(text[locale], /\?$/, id);
      assertUnique(options.map(option => normalize(option[locale])), `${id} ${locale}`);
      const lengths = options.map(option => option[locale].length);
      assert.ok(Math.max(...lengths) - Math.min(...lengths) <= 10, `${id} ${locale}: вариант выбивается длиной`);
    }
  }
});

test('decks avoid forbidden topics and never give away gender', () => {
  for (const { text } of WORK) assertClean(text, [BODY_AND_FAMILY, WORK_ONLY]);
  for (const { text } of FRIENDS) assertClean(text, [BODY_AND_FAMILY]);
  for (const { text, options } of CROWD) for (const value of [text, ...options]) assertClean(value, [BODY_AND_FAMILY, WORK_ONLY]);
});

test('questions repeat neither each other nor the research examples', () => {
  assertDifferent([...WORK.map(question => question.text.ru), ...VOTE_EXAMPLES], 'vote');
  assertDifferent([...CROWD.map(question => question.text.ru), ...CROWD_EXAMPLES], 'crowd');
});
