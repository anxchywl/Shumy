const LOCALES = ['ru', 'en', 'kk'];

const plainText = text => text.normalize('NFKC').toLowerCase().replaceAll('ё', 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function normalize(text) {
  return text.toLowerCase().replaceAll('ё', 'е').replace(/[^\p{L}\p{N}]/gu, '');
}

// a key pattern ending in * matches any word with that beginning
const readPattern = pattern => ({ stem: plainText(pattern), prefix: pattern.endsWith('*') });
const fits = (word, { stem, prefix }) => prefix ? word.startsWith(stem) : word === stem;

// real words one letter away from a key, they are different things and not typos
const LOOKALIKES = new RegExp(`^(${[
  // ru
  'бабочк баланс банкет банко барак барон башк бокам боком будет буклет буфет булк булоч бурен великан велики[йех] велика[яю] венок вечер волок воском',
  'газел глазе гольф$ греб[елц] гриф деревн дешев забастов землян каникул какой карто[гнт] карточ каскад касса копей корица корочк кортик коротк коротч короче',
  'косте[йм] костью косточк котел котл красив кровав кровот кроль кроной куница курок куск кусок кусоч кушак ковать колба колен компот комик кошмар крышк',
  'лапоч лишен мадин малин марков маршрут машинист могил мостик моток мотив моряк московск новорожд носик носом обеим обоим облав общим одним оскар отнима отнять',
  'пальц пастел пестик персик песк песок печат пижон пистон плакат планет пожар покорн покуда порог посел поспел постав постепен постлат постул привес привез привет',
  'привед(е[тм]|ут|и) привел признак причас причем причин причис прине[сл] принима присе присут притес притон провед провид пучок работ ракетк расста расчет расчит рубин русак рысак рычат',
  'самк самок скреп[кл] скрип[еи] склон следам слово сложен солонк солом[оа]н старан ствол столб столи[цч] столк страст страх струс трактир трактов траект тарал труб[аеуы]$',
  'улика ударом цилиндра черепа$ шагами шланг штаны эскимос',
  // en
  'baking beaker bikini blush brook bugger burner bushes candies chain chip click cloak clown coach coffer combin coming copies copper crowd facet fisher freez fring frying',
  'glob glosses grasses groves hooker hooper hover martial martin money pains panama pants place plane plant point printed rabbi racket rolled roots scars seating shade shake shape share',
  'shear shock shooter sinking sinning slat sleeping slider slower spade spark speaker stake state sticking stinging straps suffer swears tablet tales touch trailer traitor wales weigh winger',
  // kk
  'айқай ақшала алаң алла алмат алғаш арада арал арқала арқан аспан атағ бабал бағала баған балал балаға балан баласы балаң бақшал бұқара керек керемет келес күдік күшін күлк',
  'қабат қабық қазақ қазық қайғ қайы[мнңрс] ешкім пайда қалақ қалмақ басқаш жүгіріп шамам екіге ананы атаны жырла кеңес кетті қаймақ қайта қақпа қалаға қалған қалта қанша қант қанық қарап қарақ қарама қараған қараша қарсы қарыз қасым қастық қисық қоңыз қозғ қолға қолда қорша қойдым қорға құнды құнды[қл]',
  'маманы машық мұрат салат саған сурет сиқырл табақ тамақ тарат тарм таулы тауып тауыс тиімді тұрақ түркі түрік түск түсті түтін шағын шалғы шаңда шараш шарал шапал шешек',
].join(' ').replaceAll(' ', '|')})`);
const TYPO_LETTERS = 6;

function oneSlip(word, target) {
  let start = 0;
  while (start < word.length && word[start] === target[start]) start++;
  // people rarely miss the first letter, and there it turns a crown into a crow
  if (start === 0) return /^[ао]{2}$/.test(word[0] + target[0]) && word.slice(1) === target.slice(1);
  const [rest, targetRest] = [word.slice(start), target.slice(start)];
  if (rest.length === targetRest.length) {
    return rest.slice(1) === targetRest.slice(1) ||
      (rest[0] === targetRest[1] && rest[1] === targetRest[0] && rest.slice(2) === targetRest.slice(2));
  }
  return rest.slice(1) === targetRest || rest === targetRest.slice(1);
}

// a short root says too little, so the word is compared with whole forms of it
function fitsWithSlip(word, { stem, prefix, forms }) {
  if (stem.length < TYPO_LETTERS) return forms.some(form => oneSlip(word, form));
  if (!prefix) return oneSlip(word, stem);
  return [-1, 0, 1].some(extra => oneSlip(word.slice(0, stem.length + extra), stem));
}

function createMatcher(cards) {
  const patterns = {};
  const vocabulary = [];
  for (const locale of LOCALES) {
    const known = new Map();
    patterns[locale] = new Map();
    const shown = cards.flatMap(card => plainText(card.text[locale]).split(' '));
    for (const card of cards) for (const key of card.keys) for (const variant of key[locale]) {
      const parts = variant.split(' ');
      for (const part of parts) {
        if (known.has(part)) continue;
        const pattern = readPattern(part);
        pattern.forms = [...new Set(shown.filter(word => word.length >= TYPO_LETTERS && fits(word, pattern)))];
        if (pattern.prefix && pattern.stem.length === TYPO_LETTERS - 1) pattern.forms.push(pattern.stem);
        known.set(part, pattern);
      }
      patterns[locale].set(variant, parts.map(part => known.get(part)));
    }
    vocabulary.push(...known.values());
  }

  // a word that names something else in the deck is never a typo
  const mayBeTypo = word => word.length >= TYPO_LETTERS - 1 && !LOOKALIKES.test(word) &&
    !vocabulary.some(pattern => fits(word, pattern));

  const readGuess = guess => plainText(guess).split(' ').map(word => ({ word, typo: mayBeTypo(word) }));

  function hasKey(words, key, locale) {
    const hasWord = pattern => words.some(({ word, typo }) => fits(word, pattern) || (typo && fitsWithSlip(word, pattern)));
    return key[locale].some(variant => patterns[locale].get(variant).every(hasWord));
  }

  // «өрт» alone gives away half of «өрт сөндіргіш», short linking words do not count
  function namesPart(card, guess, locale) {
    const words = readGuess(guess);
    const parts = card.keys.flatMap(key => key[locale].flatMap(variant => patterns[locale].get(variant)));
    return parts.some(part => part.stem.length > 2 && words.some(({ word }) => fits(word, part)));
  }

  // every card named by the guess in this one language
  function matches(guess, locale) {
    const words = readGuess(guess);
    return cards.filter(card => card.keys.every(key => hasKey(words, key, locale)));
  }

  function check(card, guess) {
    const found = LOCALES.map(locale => {
      const words = readGuess(guess);
      return card.keys.filter(key => hasKey(words, key, locale)).length;
    });
    if (found.includes(card.keys.length)) return 'correct';
    return found.some(count => count > 0) || LOCALES.some(locale => namesPart(card, guess, locale)) ? 'close' : 'miss';
  }

  return { matches, check };
}

// roots are matched from the start of a word, so «хлеба» or «страх» stay clean
const RUDE = [
  /^(на|по|за|от|вы|до|ни|не|о|об|раз|рас|пере|про|при|под|съ|у)?(ху[йеяию]|пизд|[её]б([алну]|ет|и(?!т))|бля|муд[аио]|пид[оа]р|гандон|залуп|дроч|шлюх|шалав)/,
  /^(бля|сук[аиуе]|суко[йю]|сучк|говн|дерьм|жоп|трах|сиськ|секс|порно|минет|дебил|идиот|урод|дур(а|ы|у|ой|ак)$|дурац|член(а|ы|ом)?$)/,
  /^(хер(а|у|ом|ы|ов|н[яю]|ово|ов(ый|ая|ое|ые))?|(на|по|ни|до|о)хер(а|у|ел[аио]?|еть)?|лох(а|у|ом|и|ов|ушк[аиу])?|чмо(шни.*)?)$/,
  /^(suk[ai]$|bly[ay]|bliad|pizd|huy|huj|hui$|xuy|ebat|eban|yeb|pid[oa]r|mudak|gandon)/,
  /^(қотақ|амы[нң][аы]|котак|сікт|сіге|жәлеп|қаншық|шешең|боқ$|көт(і|ің|ке)?$)/,
  /^(mother)?(fuck|shit(?!a)|cunt|bitch|asshole|pussy|dicks?$|penis|vagina|slut|whore|nigg|fag|porn|sexy?$|tits|boobs|ass$|cocks?$|rape)/,
];
const LETTER_MASKS = { 0: 'о', 3: 'з', 4: 'ч', 6: 'б', a: 'а', b: 'в', c: 'с', e: 'е', h: 'н', k: 'к', m: 'м', o: 'о', p: 'р', t: 'т', x: 'х', y: 'у' };

function isRude(text) {
  let words = plainText(text).split(' ');
  if (words.length > 2 && words.every(word => word.length === 1)) words = [words.join('')];
  return words.some(word => {
    const unmasked = word.replace(/[0346abcehkmoptxy]/g, letter => LETTER_MASKS[letter]);
    return [word, unmasked].some(version => RUDE.some(root => root.test(version) || root.test(version.replace(/(.)\1+/gu, '$1'))));
  });
}

function maskWord(word, hint) {
  let first = true;
  return word.replace(/\p{L}/gu, letter => {
    const show = first && hint;
    first = false;
    return show ? letter : '_';
  });
}

function validSegment(segment) {
  if (!Array.isArray(segment) || segment.length !== 6 || !segment.every(Number.isInteger)) return false;
  const [color, width, x1, y1, x2, y2] = segment;
  return color >= 0 && color < 7 && [5, 11, 23].includes(width) &&
    x1 >= 0 && x1 <= 960 && x2 >= 0 && x2 <= 960 &&
    y1 >= 0 && y1 <= 600 && y2 >= 0 && y2 <= 600;
}

// a stroke opens with a dot: its first segment starts and ends at the same point
function lastStrokeStart(segments) {
  return Math.max(0, segments.findLastIndex(([, , x1, y1, x2, y2]) => x1 === x2 && y1 === y2));
}

module.exports = { LOCALES, plainText, normalize, createMatcher, isRude, maskWord, validSegment, lastStrokeStart };
