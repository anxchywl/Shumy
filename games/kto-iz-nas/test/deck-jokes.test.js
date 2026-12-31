'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { PROMPTS, WARMUPS } = require('../duel-prompts');
const { WORDS, TRUE_OR_FAKE } = require('../fake-words');

const LOCALES = ['ru', 'en', 'kk'];
const FOREIGN = { ru: /[a-zәғқңөұүһі]/i, en: /\p{Script=Cyrillic}/u, kk: /[a-z]/i };
// Kazakh cards stop where the open dictionary stopped
const CARDS = { ru: 280, en: 280, kk: 120 };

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
        assertEnding(value, `${item.id}/${locale}`);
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
      assertLine(option, locale, 60, `${item.id}: ${option}`);
      assertEnding(option, `${item.id}: ${option}`);
      assert.doesNotMatch(option, /^\p{Lu}|["«»()]/u, `${item.id}: ${option}`);
      assert.ok(!tokens(option).includes(normalize(item.word)), `${item.id}: слово в значении`);
    }
    if (locale === 'en') {
      const articles = options.filter(option => /^(a|an|the|one) /.test(option)).length;
      assert.ok(articles === 0 || articles === 4, `${item.id}: артикль выдаёт правду`);
    }
  }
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
      assertLine(card.text, locale, 60, card.id);
      assertEnding(card.text, card.id);
    }
    for (const card of fake) assert.notEqual(normalize(card.text), normalize(card.truth), card.id);
    const gap = average(real.map(card => card.text.length)) - average(fake.map(card => card.text.length));
    assert.ok(Math.abs(gap) < 3, `${locale}: разница длины ${gap}`);
  }
});

test('every word and card names the dictionary page', () => {
  for (const locale of LOCALES) for (const item of [...WORDS[locale], ...TRUE_OR_FAKE[locale]]) {
    assert.match(item.source, /^https:\/\/raw\.githubusercontent\.com\/\S+$/, item.id);
  }
});
