const assert = require('node:assert/strict');
const { test } = require('node:test');
const { CARDS } = require('../draw-words.js');
const { createMatcher } = require('../drawing.js');
const { QUESTIONS } = require('../quiz-questions.js');

const { matches, check } = createMatcher(CARDS);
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
      const accepted = matches(text, locale).map(other => other.id);
      assert.deepEqual(accepted, [card.id], `«${text}»`);
    }
  }
  const uses = CARDS.flatMap(card => card.keys);
  assert.ok(uses.every(key => uses.filter(other => other === key).length <= 2), 'герой или предмет чаще двух раз');
});

const GUESSES = [
  // id, язык, принять, отклонить
  ['cat-printer', 'ru', ['На ПРИНТЕРЕ сидит котик', 'кошка и принтер'], ['котлета на принтере', 'кот']],
  ['car-tree', 'ru', ['машинка на деревьях'], ['машина в деревне', 'машинист на дереве', 'малина на дереве']],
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
  ['mosquito-straw', 'ru', ['комар с соломкой', 'комар и солома', 'комар пьёт соломой'], ['комар в солонке']],
  ['snail-rollers', 'en', ['snail on skates', 'skating snail'], ['snail on a skateboard']],
  ['hippo-wings', 'ru', ['летающий бегемот', 'бегемот летает'], ['бегемот летом']],
  ['sofa-wings', 'ru', ['летающий диван', 'диван летает'], ['диван летом']],
  ['goat-roof', 'en', ['goat on house', 'goat on the house'], ['goat in a house']],
  ['fox-binoculars', 'ru', ['лисица с биноклем'], ['лист с биноклем']],
  ['donut-pool', 'ru', ['донат в бассейне'], ['донор в бассейне']],
  ['shark-glass', 'ru', ['акула в бокале'], ['акула сбоку']],
  ['wolf-hammock', 'ru', ['волчица в гамаке'], ['волчок и гамма']],
  ['fish-boots', 'ru', ['рыбина в сапогах'], ['рыбак в сапогах']],
  ['robot-flower', 'ru', ['робот с букетом'], ['робот с буквой']],
  ['seagull-sandwich', 'ru', ['чайка крадёт бургер'], ['чайка и бугор']],
  ['seagull-sandwich', 'en', ['seagull steals a burger'], ['seagull burglar']],
  ['bear-cactus', 'en', ['teddy on a cactus'], ['ted on a cactus']],
  ['king-mop', 'ru', ['король моет пол'], ['король моет посуду', 'король на полу']],
  ['spider-broom', 'ru', ['паук подметает'], ['паук подметил']],
  ['squirrel-drill', 'ru', ['белка сверлит'], ['белка сверкает']],
  ['duck-surfboard', 'ru', ['утка на сёрфе', 'утка на серфинге'], ['утка на доске', 'доска и утка']],
  ['beaver-chainsaw', 'kk', ['құндыз мотор ара ұстап тұр', 'бензопиламен құндыз'], ['құндыз ара', 'құндыз бен ара']],
  ['camel-skates', 'en', ['camel skating'], ['camel skate']],
];

test('draw words take obvious guesses and refuse lookalikes', () => {
  for (const [id, locale, right, wrong] of GUESSES) {
    const card = CARDS.find(item => item.id === id);
    for (const guess of right) assert.ok(matches(guess, locale).includes(card), `${id}: отклонено «${guess}»`);
    for (const guess of wrong) assert.ok(!matches(guess, locale).includes(card), `${id}: принято «${guess}»`);
  }
});

// один пропуск, одна замена, одна перестановка соседних букв
function slips(word) {
  const letters = [...word];
  return letters.flatMap((letter, index) => index === 0 ? [] : [
    letters.toSpliced(index, 1),
    letters.toSpliced(index, 1, letter === 'а' ? 'о' : 'а'),
    letters.toSpliced(index - 1, 2, letter, letters[index - 1]),
  ]).map(changed => changed.join('')).filter(changed => changed !== word);
}

test('draw words forgive one slip in a long word', () => {
  for (const [id, guess] of [
    ['penguin-suitcase', 'пнигвин с чемоданом'], ['penguin-suitcase', 'пингвин с чимоданом'], ['penguin-suitcase', 'pengiun with a suitcase'],
    ['cactus-scarf', 'кактс в шарфе'], ['camel-skates', 'верблют на коньках'], ['robot-flower', 'робот с цвитком'],
    ['snail-rollers', 'улетка на роликах'], ['chicken-phone', 'куреца с телефоном'], ['dog-newspaper', 'сабака с газетой'], ['frog-glass', 'лигушка в стакане'],
    ['cucumber-bed', 'агурец в кровати'], ['knight-vacuum', 'рыцер с пылесосом'], ['wolf-hammock', 'волк в гомаке'],
    ['mushroom-shower', 'душтағі саңырауқұлақ'], ['cucumber-bed', 'төсектэ жатқан қияр'], ['fork-spoon', 'қасыкты құшақтаған шанышқы'],
    ['beaver-chainsaw', 'бензопла ұстаған құндыз'],
  ]) assert.equal(check(CARDS.find(card => card.id === id), guess), 'correct', guess);
  for (const [id, guess] of [
    ['cat-printer', 'кто на принтере'], ['penguin-suitcase', 'пнигивн с чемоданом'], ['turtle-rocket', 'turtle with a locket'],
  ]) assert.equal(check(CARDS.find(card => card.id === id), guess), 'close', guess);
});

test('a slip in any language never lands on another card', () => {
  const others = new Map();
  for (const card of CARDS) for (const locale of LOCALES) {
    const words = normalize(card.text[locale]).split(' ');
    for (const [index, word] of words.entries()) {
      if (word.length < 6) continue;
      for (const slip of slips(word)) others.set(words.with(index, slip).join(' '), card);
    }
  }
  assert.ok(others.size > 5000);
  for (const [guess, own] of others) {
    const wrong = LOCALES.flatMap(locale => matches(guess, locale)).filter(card => card !== own);
    assert.deepEqual(wrong.map(card => card.id), [], guess);
  }
});

// everyday words one or two letters away from a key
const EVERYDAY = {
  ru: `бабочка баланс банкет банка барабан барон башня будет буфет булочка великан великий вечерком волос волна газель глазет гребец гриф
    деревня дешево забастовка земля каникулы какой камера картина картон карточка картридж каска кассета каскад кастрюля коллега колбаса колено колода
    комод компот комик конверт копейка корица короткий корочка косточка костюм котлета красивый кровавый кролик куница курорт курок кусочек ложа лопата
    малина маршрут машинист могильник молоко мотив моряк московский носилки обеим общим отнимать пальцы пастель персик песок печать пистолет плакат планета
    пожар покорный порог поселок постепенно постулат принести причина признак привет провод пучок работа ракетка расчет рубин русский рысак рычать
    сапфир свиток скрепка скрипит следами словом сложный соловей солонка солома собор стадион старание стена столица страсть струсить строка тарантул трактир траектория труба
    улица улыбка ударом цилиндрик чайник черепица шагами шланг штаны шарлотка эскимос`,
  en: `baking beaker bikini blush brook burner bushes candies chain chips cloak clown coach coffer coming copies copper crowd crowned facet fringe frying
    globes glosses grasses groves hooker hover martial martin money pains panama pants places planes plant pointer printed rabbit racket roots scars
    seating shade shakes shapes shares shear shock sinking sleeping slider slower spade spark speaker stakes states sticking straps suffer tablet tales touches trailer traitor wales weight`,
  kk: `керек саған қарап тамақ қабат қайғы түркі қолға келесі қалаға күшін баланың балаға балалар суретті құнды тиімді қараған қарыз түрік тауып аллаға қайын
    керемет қайың түскі түтін бағаның қастық атағы күдік сиқырлы қисық қантты қоңыз қақпаға қалтаға қаймақ бұқара салат аспан алматы шалғы маманы қарақат арадағы
    ешкімге пайда қалақ қалмақ басқаша жүгіріп шамамен екіге ананың атаның жырла кеңес кеттің`,
};

test('words of the deck and everyday words never stand for another card', () => {
  for (const locale of LOCALES) {
    const own = CARDS.flatMap(card => [...card.text[locale].split(' '), ...card.keys.flatMap(key => key[locale]).join(' ').replaceAll('*', '').split(' ')]);
    const words = new Set([...own, ...EVERYDAY[locale].split(/\s+/)].map(normalize));
    for (const card of CARDS) {
      const text = normalize(card.text[locale]).split(' ');
      for (const index of text.keys()) {
        if (matches(text.toSpliced(index, 1).join(' '), locale).includes(card)) continue;
        for (const word of words) {
          const exact = card.keys.some(key => key[locale].some(variant => variant.split(' ').some(part => {
            const stem = normalize(part).trim();
            return part.endsWith('*') ? word.startsWith(stem) : word === stem;
          })));
          if (!exact) assert.notEqual(check(card, text.with(index, word).join(' ')), 'correct', `${card.id}: ${text.with(index, word).join(' ')}`);
        }
      }
    }
  }
});
