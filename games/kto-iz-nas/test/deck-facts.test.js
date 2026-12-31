const assert = require('node:assert/strict');
const { test } = require('node:test');
const { QUESTIONS } = require('../quiz-questions.js');

const LOCALES = ['ru', 'en', 'kk'];
const FOREIGN = { ru: /[a-zәғқңөұүһі]/i, en: /\p{Script=Cyrillic}/u, kk: /[a-z]/i };
// названия, которые и по-русски, и по-казахски пишут латиницей
const LATIN_NAMES = /Bluetooth|YouTube|Nintendo|QR/g;
const normalize = value => value.normalize('NFKC').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function assertUnique(values, label) {
  const repeated = values.filter((value, index) => values.indexOf(value) !== index);
  assert.deepEqual(repeated, [], `${label}: повторы`);
}

function assertScript(value, locale) {
  assert.ok(!FOREIGN[locale].test(value.replace(LATIN_NAMES, '')), `${locale}: чужие буквы в «${value}»`);
}

function assertText(text, chars) {
  assert.deepEqual(Object.keys(text), LOCALES);
  for (const locale of LOCALES) {
    const value = text[locale];
    assert.ok(normalize(value), `${locale}: пустой текст`);
    assert.equal(value, value.replace(/\s+/g, ' ').trim());
    assert.ok(value.length <= chars, `длиннее ${chars} знаков: «${value}»`);
    assertScript(value, locale);
  }
}

function assertUniqueTexts(deck) {
  assertUnique(deck.map(item => item.id), 'id');
  for (const locale of LOCALES) assertUnique(deck.map(item => normalize(item.text[locale])), locale);
}

test('quiz questions have a valid answer, a fact and a source', () => {
  assert.equal(QUESTIONS.filter(question => question.kind === 'choice').length, 36);
  assert.equal(QUESTIONS.filter(question => question.kind === 'number').length, 12);
  assert.equal(QUESTIONS.length, 48);
  assertUniqueTexts(QUESTIONS);
  assert.deepEqual([...new Set(QUESTIONS.map(question => question.level))].sort(), [1, 2, 3]);
  for (const { id, kind, text, options, answer, unit, fact, source } of QUESTIONS) {
    assertText(text, 90);
    assertText(fact, 90);
    assert.equal(new URL(source).protocol, 'https:', id);
    if (kind === 'choice') {
      assert.ok(options.length >= 2 && options.length <= 4, id);
      assert.ok(Number.isInteger(answer) && options[answer], `${id}: верного ответа нет среди вариантов`);
      for (const option of options) assertText(option, 32);
      for (const locale of LOCALES) assertUnique(options.map(option => normalize(option[locale])), `${id} ${locale}`);
    } else {
      assert.ok(Number.isFinite(answer), id);
      assertText(unit, 12);
    }
  }
  const places = new Set(QUESTIONS.filter(question => question.kind === 'choice').map(question => question.answer));
  assert.equal(places.size, 4, 'верный ответ стоит не на всех местах');
});
