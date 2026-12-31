const LOCALES = ['ru', 'en', 'kk'];

const plainText = text => text.normalize('NFKC').toLowerCase().replaceAll('ё', 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

function normalize(text) {
  return text.toLowerCase().replaceAll('ё', 'е').replace(/[^\p{L}\p{N}]/gu, '');
}

// a key pattern ending in * matches any word with that beginning
const readPattern = pattern => ({ stem: plainText(pattern), prefix: pattern.endsWith('*') });
const fits = (word, { stem, prefix }) => prefix ? word.startsWith(stem) : word === stem;

// real words one letter away from a key, they are different things and not typos
const LOOKALIKES = /^(деревн|машинист|малин|ракетк|солонк|каскад|картон|костью|столб|ствол|булк|bushes|plant|trailer|clowns)/;
const TYPO_LETTERS = 6;

function oneSlip(word, target) {
  let start = 0;
  while (start < word.length && word[start] === target[start]) start++;
  // people rarely miss the first letter, and there it turns a crown into a crow
  if (start === 0) return false;
  const [rest, targetRest] = [word.slice(start), target.slice(start)];
  if (rest.length === targetRest.length) {
    return rest.slice(1) === targetRest.slice(1) ||
      (rest[0] === targetRest[1] && rest[1] === targetRest[0] && rest.slice(2) === targetRest.slice(2));
  }
  return rest.slice(1) === targetRest || rest === targetRest.slice(1);
}

function fitsWithSlip(word, { stem, prefix }) {
  if (stem.length < TYPO_LETTERS) return false;
  if (!prefix) return oneSlip(word, stem);
  return [-1, 0, 1].some(extra => oneSlip(word.slice(0, stem.length + extra), stem));
}

function createMatcher(cards) {
  const patterns = new Map();
  const vocabulary = {};
  for (const locale of LOCALES) {
    const known = new Map();
    for (const card of cards) for (const key of card.keys) for (const variant of key[locale]) {
      const parts = variant.split(' ');
      for (const part of parts) if (!known.has(part)) known.set(part, readPattern(part));
      patterns.set(variant, parts.map(readPattern));
    }
    vocabulary[locale] = [...known.values()];
  }

  // a word that names something else in the deck is never a typo
  const mayBeTypo = (word, locale) => word.length >= TYPO_LETTERS - 1 && !LOOKALIKES.test(word) &&
    !vocabulary[locale].some(pattern => fits(word, pattern));

  const readGuess = (guess, locale) => plainText(guess).split(' ').map(word => ({ word, typo: mayBeTypo(word, locale) }));

  function hasKey(words, variants) {
    const hasWord = pattern => words.some(({ word, typo }) => fits(word, pattern) || (typo && fitsWithSlip(word, pattern)));
    return variants.some(variant => patterns.get(variant).every(hasWord));
  }

  // «өрт» alone gives away half of «өрт сөндіргіш», short linking words do not count
  function namesPart(card, guess, locale) {
    const words = readGuess(guess, locale);
    const parts = card.keys.flatMap(key => key[locale].flatMap(variant => patterns.get(variant)));
    return parts.some(part => part.stem.length > 2 && words.some(({ word }) => fits(word, part)));
  }

  // every card named by the guess in this one language
  function matches(guess, locale) {
    const words = readGuess(guess, locale);
    return cards.filter(card => card.keys.every(key => hasKey(words, key[locale])));
  }

  function check(card, guess) {
    const found = LOCALES.map(locale => {
      const words = readGuess(guess, locale);
      return card.keys.filter(key => hasKey(words, key[locale])).length;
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
  /^(қотақ|котак|сікт|сіге|жәлеп|қаншық|шешең|боқ$|көт(і|ің|ке)?$)/,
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
