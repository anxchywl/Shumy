const assert = require('node:assert/strict');
const { test } = require('node:test');
const { PAIRS } = require('../impostor-pairs.js');
const { PROMPTS } = require('../telephone-prompts.js');
const { WARMUPS, WORDS } = require('../show-words.js');

const LOCALES = ['ru', 'en', 'kk'];
const normalize = value => value.normalize('NFKC').toLocaleLowerCase('ru').replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const FOREIGN = { ru: /[a-zәғқңөұүһі]/i, en: /\p{Script=Cyrillic}/u, kk: /[a-z]/i };
const wordCount = text => text.trim().split(/\s+/).length;

function assertUnique(values, label) {
  const seen = new Set();
  for (const value of values) {
    assert.ok(!seen.has(value), `${label}: повтор «${value}»`);
    seen.add(value);
  }
}

function assertScript(value, locale) {
  assert.ok(value === 'dj' || !FOREIGN[locale].test(value), `${locale}: чужие буквы в «${value}»`);
}

function assertText(text, { words, chars }) {
  assert.deepEqual(Object.keys(text), LOCALES);
  for (const locale of LOCALES) {
    const value = text[locale];
    assert.ok(normalize(value), `${locale}: пустой текст`);
    assert.equal(value, value.replace(/\s+/g, ' ').trim());
    assertScript(value, locale);
    assert.ok(wordCount(value) <= words, `больше ${words} слов: «${value}»`);
    assert.ok(value.length <= chars, `длиннее ${chars} знаков: «${value}»`);
  }
}

function assertDeck(deck, size, limits) {
  assert.equal(deck.length, size);
  assertUnique(deck.map(item => item.id), 'id');
  for (const item of deck) assertText(item.text, limits);
  for (const locale of LOCALES) assertUnique(deck.map(item => normalize(item.text[locale])), locale);
}

test('telephone prompts are unique and short in every language', () => {
  assertDeck(PROMPTS, 60, { words: 5, chars: 60 });
});

test('impostor pairs keep five different topics in every language', () => {
  assert.equal(PAIRS.length, 60);
  assertUnique(PAIRS.map(pair => pair.id), 'id');
  for (const { a, b, decoys } of PAIRS) {
    assert.equal(decoys.length, 3);
    const topics = [a, b, ...decoys];
    for (const topic of topics) assertText(topic, { words: 2, chars: 20 });
    for (const locale of LOCALES) assertUnique(topics.map(topic => normalize(topic[locale])), locale);
  }
  for (const locale of LOCALES) assertUnique(PAIRS.flatMap(({ a, b }) => [a, b]).map(topic => normalize(topic[locale])), locale);
});

test('show words accept their own text and never share an answer', () => {
  assertDeck(WORDS, 240, { words: 2, chars: 24 });
  const easy = WORDS.filter(word => word.level === 1).length;
  const hard = WORDS.filter(word => word.level === 2).length;
  assert.equal(easy + hard, 240);
  assert.ok(Math.abs(easy - hard) <= 12, `уровни: ${easy} и ${hard}`);

  const owners = new Map();
  for (const { id, text, answers } of WORDS) {
    assert.deepEqual(Object.keys(answers), LOCALES);
    for (const locale of LOCALES) {
      for (const answer of answers[locale]) assertScript(answer, locale);
      const accepted = answers[locale].map(normalize);
      assert.ok(accepted.every(Boolean), `${id}: пустой ответ`);
      assert.ok(accepted.includes(normalize(text[locale])), `${id}: нет «${text[locale]}» в ответах`);
      assertUnique(accepted, `${id} ${locale}`);
      for (const answer of accepted) {
        assert.equal(owners.get(answer) ?? id, id, `«${answer}» принят для двух слов`);
        owners.set(answer, id);
      }
    }
  }
});

test('warmups are unique and short in every language', () => {
  assertDeck(WARMUPS, 40, { words: 6, chars: 40 });
});
