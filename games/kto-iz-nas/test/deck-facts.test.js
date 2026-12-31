const assert = require('node:assert/strict');
const { test } = require('node:test');
const { CARDS } = require('../draw-words.js');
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

function includesWord(words, pattern) {
  const stem = normalize(pattern);
  return words.some(word => pattern.endsWith('*') ? word.startsWith(stem) : word === stem);
}

function accepts(card, guess, locale) {
  const words = normalize(guess).split(' ');
  return card.keys.every(key => key[locale].some(variant => variant.split(' ').every(pattern => includesWord(words, pattern))));
}

test('draw words accept their own text and never the text of another card', () => {
  assert.equal(CARDS.length, 120);
  assertUniqueTexts(CARDS);
  for (const card of CARDS) {
    assert.deepEqual(Object.keys(card), ['id', 'text', 'keys']);
    assert.ok(card.keys.length >= 2, `${card.id}: меньше двух признаков`);
    assertText(card.text, 40);
    for (const locale of LOCALES) {
      const text = card.text[locale];
      // «fire extinguisher» и «теңіз қарақшысы» это один предмет из двух слов, английские артикли не считаем
      const words = text.split(' ').filter(word => !/^(an?|the)$/i.test(word));
      assert.ok(words.length <= (locale === 'ru' ? 3 : 4), `длинно: «${text}»`);
      for (const key of card.keys) {
        assert.ok(key[locale].length > 0, `${card.id} ${locale}: пустой ключ`);
        for (const variant of key[locale]) {
          assert.match(variant, /^\p{L}+\*?( \p{L}+\*?)*$/u);
          assertScript(variant, locale);
        }
      }
      const accepted = CARDS.filter(other => accepts(other, text, locale)).map(other => other.id);
      assert.deepEqual(accepted, [card.id], `«${text}»`);
    }
  }
  const uses = CARDS.flatMap(card => card.keys);
  assert.ok(uses.every(key => uses.filter(other => other === key).length <= 2), 'герой или предмет чаще двух раз');
});

const GUESSES = [
  // id, язык, принять, отклонить
  ['cat-printer', 'ru', ['На ПРИНТЕРЕ сидит котик', 'кошка и принтер'], ['котлета на принтере', 'кот']],
  ['car-tree', 'ru', ['машинка на деревьях'], ['машина в деревне', 'машинист на дереве']],
  ['turtle-rocket', 'ru', ['черепашка летит на ракете'], ['черепаха с ракеткой']],
  ['robot-flower', 'ru', ['робот с цветочком'], ['робот цветной']],
  ['hippo-wings', 'ru', ['крылатый бегемот'], ['бегемот на крыльце']],
  ['frog-glass', 'ru', ['лягушка в банке'], ['лягушка и банкир']],
  ['onion-crying', 'ru', ['лук ревёт', 'плачущий лук'], ['лук и ревность']],
  ['clock-legs', 'ru', ['часы на ножках'], ['часы и ногти']],
  ['watermelon-helmet', 'ru', ['арбуз в шлеме'], ['арбузный каскад']],
  ['teapot-sled', 'ru', ['чайник едет на санках'], ['чайник и санкции']],
  ['alien-pizza', 'ru', ['пришелец ест пиццу'], ['кто-то пришёл с пиццей']],
  ['mouse-motorcycle', 'ru', ['мышка на байке'], ['мышь на Байкале']],
  ['cat-aquarium', 'ru', ['кот в банке'], ['кот в банкомате']],
  ['duck-fishing', 'ru', ['утка ловит рыбу'], ['утка и рыба']],
  ['goat-roof', 'ru', ['козлик на крыше', 'коза стоит на доме'], ['коза и крышка', 'коза в доме']],
  ['dinosaur-cake', 'en', ['T-Rex with a cake'], ['dinosaur']],
  ['camel-skates', 'en', ['camel skates'], ['camel on a skateboard']],
  ['fork-spoon', 'en', ['a fork hugging a spoon'], ['fork and huge spoon']],
  ['mosquito-straw', 'en', ['mosquito with straws'], ['mosquito on a strawberry']],
  ['onion-crying', 'en', ['the onion cries'], ['crystal onion']],
  ['duck-surfboard', 'en', ['surfing duck'], ['duck on the surface']],
  ['cat-aquarium', 'en', ['kitty in a tank'], ['cat on a tanker']],
  ['snail-house', 'kk', ['ұлу үйімен жүр'], ['ұлу мен үйрек']],
  ['astronaut-horse', 'kk', ['аттағы ғарышкер'], ['ғарышкер']],
  ['snowman-campfire', 'kk', ['аққала отта тұр'], ['аққала отыр']],
  ['goat-roof', 'kk', ['шатырдағы ешкі', 'үйдің төбесіне шыққан ешкі'], ['төбеде ешкім жоқ', 'ешкі төбелесіп жатыр']],
  ['potato-crown', 'kk', ['картоптың тәжі бар'], ['картоп тәжірибесі']],
  ['pirate-iron', 'kk', ['қарақшы үтікпен'], ['теңіз қарақшысы']],
];

test('draw words take obvious guesses and refuse lookalikes', () => {
  for (const [id, locale, right, wrong] of GUESSES) {
    const card = CARDS.find(item => item.id === id);
    for (const guess of right) assert.ok(accepts(card, guess, locale), `${id}: отклонено «${guess}»`);
    for (const guess of wrong) assert.ok(!accepts(card, guess, locale), `${id}: принято «${guess}»`);
  }
});
