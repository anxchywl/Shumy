const assert = require('node:assert/strict');
const { test } = require('node:test');
const { PROMPTS } = require('../telephone-prompts.js');

const LOCALES = ['ru', 'en', 'kk'];
const normalize = value => value.normalize('NFKC').toLocaleLowerCase('ru').replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const wordCount = text => text.trim().split(/\s+/).length;

function assertUnique(values, label) {
  const seen = new Set();
  for (const value of values) {
    assert.ok(!seen.has(value), `${label}: повтор «${value}»`);
    seen.add(value);
  }
}

function assertText(text, { words, chars }) {
  assert.deepEqual(Object.keys(text), LOCALES);
  for (const locale of LOCALES) {
    const value = text[locale];
    assert.ok(normalize(value), `${locale}: пустой текст`);
    assert.equal(value, value.replace(/\s+/g, ' ').trim());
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
