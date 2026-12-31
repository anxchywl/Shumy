'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { PROMPTS, WARMUPS } = require('../duel-prompts');
const { WORDS, TRUE_OR_FAKE } = require('../fake-words');

const LOCALES = ['ru', 'en', 'kk'];
const FOREIGN = { ru: /[a-zәғқңөұүһі]/i, en: /\p{Script=Cyrillic}/u, kk: /[a-z]/i };
// Kazakh cards stop where the open dictionary stopped
const CARDS = { ru: 280, en: 280, kk: 120 };
const BLOCK = { ru: 70, en: 70, kk: 60 };
// Kazakh glues prepositions to the noun, three words there are a full phrase
const MIN_WORDS = { ru: 4, en: 4, kk: 3 };
const SOURCES = {
  ru: [/^https:\/\/raw\.githubusercontent\.com\/Layerex\/ozhegov-dict\/master\/ozhegov\.txt$/],
  en: [
    /^https:\/\/raw\.githubusercontent\.com\/wordset\/wordset-dictionary\/master\/data\/[a-z]\.json$/,
    /^https:\/\/raw\.githubusercontent\.com\/matthewreagan\/WebstersEnglishDictionary\/master\/dictionary\.json$/,
  ],
  kk: [
    /^https:\/\/github\.com\/newpath21\/kazakh_monolingual$/,
    /^https:\/\/raw\.githubusercontent\.com\/yyerali\/Kazakh-Russian-Dictionary-for-Amazon-Kindle\/main\/content\/content\d+\.html$/,
  ],
};
const RETOLD = {
  yes: [
    ['ru-kneht', 'столбик на пристани для швартовки'], ['ru-supon', 'верёвка, чтобы затянуть хомут'],
    ['ru-epancha', 'старинная накидка'], ['ru-gat', 'дорожка из хвороста через топь'],
    ['ru-otava', 'новая трава после покоса'], ['ru-fizhmy', 'каркас под платье'],
    ['ru-mezdra', 'плёнка с изнанки шкуры'], ['ru-tulya', 'верх шляпы'],
    ['en-hawser', 'big rope to tow boats'], ['en-tompion', 'cork for a cannon barrel'],
    ['en-eyas', 'baby falcon'], ['en-spall', 'a flake of rock'], ['ru-mashtak', 'пони'], ['en-clepsydra', 'water clock'],
    ['kk-qolamta', 'ошақтағы ыстық шоқ'], ['kk-qamba', 'бидай сақтайтын орын'],
  ],
  no: [
    ['ru-kneht', 'верёвка на корабле'], ['ru-gat', 'топливо из брёвен'], ['ru-tulya', 'верхняя полка'],
    ['ru-mezdra', 'слой кожуры'], ['ru-supon', 'деталь хомута'], ['ru-slega', 'длинная верёвка'],
    ['ru-otava', 'сено в стогу'], ['ru-pasmo', 'клубок ниток'],
    ['en-hawser', 'a heavy ship'], ['en-tompion', 'a cannon ball'], ['en-eyas', 'a nest for baby birds'],
    ['en-cantle', 'a saddle bag'], ['en-cantle', 'a strap on the back of a saddle'], ['kk-qolamta', 'ыстық күлкілі әңгіме'], ['kk-qamba', 'бидай наны'],
  ],
};

const normalize = value => value.normalize('NFKC').toLowerCase().replace(/ё/g, 'е')
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const tokens = value => normalize(value).split(' ');
const average = values => values.reduce((sum, value) => sum + value, 0) / values.length;

function assertUnique(values, label) {
  const repeated = values.filter((value, index) => values.indexOf(value) !== index);
  assert.deepEqual(repeated, [], `${label}: повторы`);
}

function assertLine(value, locale, max, label) {
  assert.equal(typeof value, 'string', label);
  assert.equal(value, value.trim(), `${label}: пробелы по краям`);
  assert.ok(value.length > 0 && value.length <= max, `${label}: длина ${value.length}`);
  assert.doesNotMatch(value, FOREIGN[locale], `${label}: чужая письменность`);
  assert.doesNotMatch(value, /[<>!—]|\s{2}/, `${label}: лишние знаки`);
}

function assertEnding(value, label) {
  assert.doesNotMatch(value, /[.…,;:]$/, `${label}: знак в конце`);
}

function assertPlain(value, label) {
  assertEnding(value, label);
  assert.doesNotMatch(value, /^(?!I\b)\p{Lu}/u, `${label}: заглавная буква`);
}

function assertMeaning(value, locale, label) {
  assertLine(value, locale, 60, label);
  assertPlain(value, label);
  assert.doesNotMatch(value, /["«»()]/, label);
  const count = value.split(' ').length;
  assert.ok(count >= MIN_WORDS[locale] && count <= 9, `${label}: слов ${count}`);
}

function matchedKeys(text, keys) {
  const words = tokens(text);
  return keys.filter(group => group.some(key => {
    const stem = normalize(key);
    return words.some(word => key.endsWith('*') ? word.startsWith(stem) : word === stem);
  })).length;
}

test('the duel deck has seventy prompts and thirty six warmups', () => {
  assert.equal(PROMPTS.length, 70);
  assert.equal(WARMUPS.length, 36);
  assertUnique([...PROMPTS, ...WARMUPS].map(item => item.id), 'id');
  for (const item of [...PROMPTS, ...WARMUPS]) assert.match(item.id, /^[a-z0-9-]+$/);
});

test('every phrase start is short, unfinished and unique in its language', () => {
  for (const locale of LOCALES) {
    const texts = [...PROMPTS, ...WARMUPS].map(item => item.text[locale]);
    assertUnique(texts.map(normalize), locale);
    for (const text of texts) {
      assertLine(text, locale, 80, text);
      assert.match(text, /[^.,:;]…$/, `${text}: нет многоточия`);
    }
  }
});

test('every prompt offers six words and two ways to start', () => {
  for (const prompt of PROMPTS) for (const locale of LOCALES) {
    const label = `${prompt.id}/${locale}`;
    assert.equal(prompt.words[locale].length, 6, label);
    assertUnique(prompt.words[locale].map(normalize), label);
    prompt.words[locale].forEach(word => assertLine(word, locale, 20, label));
    assert.equal(prompt.starters[locale].length, 2, label);
    assertUnique(prompt.starters[locale].map(normalize), label);
    prompt.starters[locale].forEach(start => assertLine(start, locale, 40, label));
  }
});

test('every ready answer continues its phrase and never repeats', () => {
  for (const locale of LOCALES) {
    const answers = [];
    for (const item of [...PROMPTS, ...WARMUPS]) {
      assert.equal(item.ready.length, 4, item.id);
      for (const answer of item.ready) {
        const value = answer[locale];
        assertLine(value, locale, 60, `${item.id}/${locale}`);
        assertPlain(value, `${item.id}/${locale}`);
        answers.push(normalize(value));
      }
    }
    assertUnique(answers, locale);
  }
});

test('the fake deck has seventy own words in every language', () => {
  assert.deepEqual(Object.keys(WORDS), LOCALES);
  for (const locale of LOCALES) assert.equal(WORDS[locale].length, 70, locale);
  assertUnique(LOCALES.flatMap(locale => [...WORDS[locale], ...TRUE_OR_FAKE[locale]].map(item => item.id)), 'id');
  for (const locale of LOCALES) {
    const words = [...WORDS[locale], ...TRUE_OR_FAKE[locale]].map(item => normalize(item.word));
    assertUnique(words, locale);
  }
});

test('the truth and the lies are phrases of one kind', () => {
  for (const locale of LOCALES) for (const item of WORDS[locale]) {
    assert.match(item.id, /^[a-z0-9-]+$/);
    assertLine(item.word, locale, 20, item.id);
    assert.equal(item.lies.length, 3, item.id);
    const options = [item.truth, ...item.lies];
    assertUnique(options.map(normalize), item.id);
    for (const option of options) {
      assertMeaning(option, locale, `${item.id}: ${option}`);
      assert.ok(!tokens(option).includes(normalize(item.word)), `${item.id}: слово в значении`);
    }
    if (locale === 'en') {
      const articles = options.filter(option => /^(a|an|the|one) /.test(option)).length;
      assert.ok(articles === 0 || articles === 4, `${item.id}: артикль выдаёт правду`);
    }
  }
});

test('no meaning is used twice in the fake deck', () => {
  for (const locale of LOCALES) {
    assertUnique(WORDS[locale].flatMap(item => [item.truth, ...item.lies]).map(normalize), locale);
  }
});

test('the lies do not share an opening the truth lacks', () => {
  const first = value => normalize(value).replace(/^(?:a|an|the) /, '').split(' ')[0];
  // a Kazakh phrase ends with the thing itself, so its last word tells as much as the first
  const last = value => normalize(value).split(' ').at(-1);
  for (const locale of LOCALES) {
    for (const item of WORDS[locale]) {
      for (const pick of locale === 'kk' ? [first, last] : [first]) {
        const heads = new Set(item.lies.map(pick));
        assert.ok(heads.size > 1 || heads.has(pick(item.truth)), `${item.id}: ${[...heads]}`);
      }
    }
  }
});

test('the keys accept a retelling and refuse a neighbour of the thing', () => {
  const words = new Map(LOCALES.flatMap(locale => WORDS[locale].map(item => [item.id, item])));
  for (const [id, text] of RETOLD.yes) assert.ok(matchedKeys(text, words.get(id).keys) >= 2, `${id}: ${text}`);
  for (const [id, text] of RETOLD.no) assert.ok(matchedKeys(text, words.get(id).keys) < 2, `${id}: ${text}`);
});

test('the keys catch a retold truth, not a lie or another word', () => {
  for (const locale of LOCALES) for (const item of WORDS[locale]) {
    assert.ok(item.keys.length >= 2, item.id);
    assert.ok(item.keys.every(group => group.length > 0), item.id);
    assert.ok(matchedKeys(item.truth, item.keys) >= 2, `${item.id}: ключи мимо правды`);
    const others = WORDS[locale].filter(other => other !== item).map(other => other.truth);
    for (const text of [...item.lies, ...others]) {
      assert.ok(matchedKeys(text, item.keys) < 2, `${item.id}: ключи ловят «${text}»`);
    }
  }
});

test('the length of a definition does not give the truth away', () => {
  for (const locale of LOCALES) {
    const items = WORDS[locale];
    const longest = items.filter(item => item.lies.every(lie => lie.length < item.truth.length)).length;
    const shortest = items.filter(item => item.lies.every(lie => lie.length > item.truth.length)).length;
    assert.ok(longest / items.length <= 0.3, `${locale}: правда длиннее всех ${longest} раз`);
    assert.ok(shortest / items.length <= 0.3, `${locale}: правда короче всех ${shortest} раз`);
  }
});

test('true or fake has an honest half and no hint in the length', () => {
  assert.deepEqual(Object.keys(TRUE_OR_FAKE), LOCALES);
  for (const locale of LOCALES) {
    const cards = TRUE_OR_FAKE[locale];
    assert.equal(cards.length, CARDS[locale], locale);
    const real = cards.filter(card => card.real === true);
    const fake = cards.filter(card => card.real === false);
    assert.equal(real.length, cards.length / 2, locale);
    assert.equal(fake.length, cards.length / 2, locale);
    assertUnique(cards.map(card => normalize(card.text)), locale);
    for (const card of cards) {
      assert.match(card.id, /^[a-z0-9-]+$/);
      assertLine(card.word, locale, 20, card.id);
      assertMeaning(card.text, locale, card.id);
      if (!card.real) assertMeaning(card.truth, locale, card.id);
    }
    for (const card of fake) assert.notEqual(normalize(card.text), normalize(card.truth), card.id);
    const gap = average(real.map(card => card.text.length)) - average(fake.map(card => card.text.length));
    assert.ok(Math.abs(gap) < 3, `${locale}: разница длины ${gap}`);
  }
});

test('an open card does not solve another card of the same evening', () => {
  for (const locale of LOCALES) {
    const cards = TRUE_OR_FAKE[locale];
    const block = card => Math.floor(cards.indexOf(card) / BLOCK[locale]);
    for (let start = 0; start < cards.length; start += BLOCK[locale]) {
      const real = cards.slice(start, start + BLOCK[locale]).filter(card => card.real);
      assert.equal(real.length, BLOCK[locale] / 2, `${locale}: с карточки ${start}`);
    }
    for (const card of cards) for (const other of cards) {
      if (card.text === other.truth) assert.notEqual(block(card), block(other), `${card.id}, ${other.id}`);
    }
  }
});

test('every word and card names the dictionary page', () => {
  for (const locale of LOCALES) for (const item of [...WORDS[locale], ...TRUE_OR_FAKE[locale]]) {
    assert.ok(SOURCES[locale].some(source => source.test(item.source)), `${item.id}: ${item.source}`);
  }
});
