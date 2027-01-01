const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { EventEmitter } = require('node:events');
const { readFileSync } = require('node:fs');
const { createRequire } = require('node:module');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');
const { createShow, isRude, SECONDS } = require('../show');
const { WARMUPS, WORDS } = require('../show-words');

const root = join(__dirname, '..');
const serverRequire = createRequire(join(root, 'server.js'));
const { createRoom } = runInNewContext(readFileSync(join(root, 'server.js'), 'utf8') + '\n;({ createRoom })', {
  __dirname: root, process, Buffer, URL, URLSearchParams, console, setTimeout: (...args) => setTimeout(...args),
  clearTimeout: (...args) => clearTimeout(...args), setInterval() {}, Date: { now: () => Date.now() },
  require: name => name === 'http' ? { createServer: () => ({ listen() {} }) } : serverRequire(name),
});
const TURN = SECONDS.call + SECONDS.exit + SECONDS.act + SECONDS.result;

// настоящая комната: снимки смотрим такими, какими они ушли в сеть
function setup(t, count = 3, { start = true } = {}) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const room = createRoom('ABCD2345');
  t.after(() => room.destroy());
  const connect = (pid, cookie) => {
    const req = new EventEmitter();
    req.headers = cookie ? { cookie } : {};
    const raw = [];
    room.connect(req, { writableLength: 0, writeHead() {}, end() {}, destroy() {}, write(data) { raw.push(data); } }, pid);
    return { pid, raw, close: () => req.emit('close'), state: () => JSON.parse(raw.filter(line => line.startsWith('data: ')).at(-1).slice(6)) };
  };
  const hostCookie = `kto_host_ABCD2345=${room.hostKey}`;
  const tv = connect(undefined, hostCookie);
  const add = (name, pid = randomUUID()) => {
    const phone = connect(pid);
    assert.equal(room.actions.join({ pid, name }).ok, true);
    return Object.assign(phone, { id: phone.state().selfId });
  };
  const phones = Array.from({ length: count }, (_, index) => add(`P${index}`));
  const show = () => tv.state().show;
  const game = {
    room, tv, phones, connect, hostCookie, add, show,
    mine: phone => phone.state().showMine,
    send(action, phone, body) {
      const { id: round, version: v, word } = show();
      return room.actions[action]({ pid: phone.pid, round, v, word, actionId: randomUUID(), ...body });
    },
    host(action, body) {
      const { id: round, turn, phase, call, word } = show();
      return room.actions[action]({ round, turn, phase, call, word, attempt: tv.state().showHost?.attempt?.id, ...body });
    },
    guess: (phone, text, body) => game.send('showGuess', phone, { text, ...body }).result,
    skip: (phone, body) => game.send('showSkip', phone, body).result,
    tick(seconds) { for (let step = 0; step < seconds; step++) t.mock.timers.tick(1000); },
    word: () => WORDS.find(word => word.text.ru === tv.state().showHost.word.ru),
    guessers: () => game.phones.filter(phone => show().guessers.some(({ id }) => id === phone.state().selfId)),
    toExit(...volunteers) {
      for (const phone of volunteers) assert.equal(game.send('showVolunteer', phone).ok, true);
      if (show().phase === 'call') game.host('showAdvance');
      assert.equal(show().phase, 'exit');
    },
    toAct(...volunteers) {
      game.toExit(...volunteers);
      for (const phone of game.guessers()) game.send('showReady', phone);
      assert.equal(show().phase, 'act');
    },
  };
  room.actions.settings({ mode: 'show' });
  if (start) assert.equal(room.actions.next({}).ok, true);
  return game;
}
const mentions = (raw, word) => raw.some(line => Object.values(word.text).some(text => line.includes(JSON.stringify(text))));

for (const [count, turns, perTurn] of [[3, 3, TURN - SECONDS.call], [6, 6, TURN], [12, 6, TURN]]) {
  test(`${count} players reach the final on timers alone`, t => {
    const game = setup(t, count);
    const sizes = new Map();
    let passed = 0;
    for (; game.show().phase !== 'final' && passed < 900; passed++) {
      // трое вызвались втроём, и вызов закрылся сразу, в большом зале он идёт до конца
      if (game.show().phase === 'call' && !game.show().volunteers) for (const phone of game.phones.slice(0, 3)) game.send('showVolunteer', phone);
      const { turn, guessers } = game.show();
      if (guessers.length) sizes.set(turn, guessers.length);
      game.tick(1);
    }
    assert.equal(passed, turns * perTurn);
    assert.deepEqual([...sizes.values()], Array(turns).fill(count >= 6 ? 2 : 1));
    assert.equal(game.show().score, 0);
    assert.deepEqual(game.show().final, { best: 0, turns: [] });
    assert.ok(game.tv.state().players.every(player => player.score === 0));
  });
}

test('nobody volunteers: a second call with a new warmup, then the lobby', t => {
  const game = setup(t, 4);
  const { warmup } = game.show();
  game.tick(SECONDS.call);
  assert.equal(game.show().call, 2);
  assert.notDeepEqual(game.show().warmup, warmup);
  game.tick(SECONDS.call);
  assert.deepEqual([game.show().phase, game.show().reason], ['empty', 'nobody']);
  game.tick(SECONDS.empty);
  assert.equal(game.tv.state().phase, 'lobby');
  assert.equal(game.show(), null);
});

test('nobody volunteers after a played turn: the final', t => {
  const game = setup(t, 4);
  game.toAct(game.phones[0]);
  game.guess(game.phones[0], game.word().text.ru);
  game.tick(SECONDS.act + SECONDS.result + 2 * SECONDS.call);
  assert.deepEqual([game.show().phase, game.show().reason, game.show().score], ['final', 'nobody', 1]);
  assert.deepEqual(game.show().final, { best: 1, turns: [['P0']] });
});

test('the turn goes to those who guessed less, never twice in a row by chance', t => {
  const game = setup(t, 5);
  const seen = [];
  for (let turn = 0; turn < 5; turn++) {
    game.toExit(...game.phones);
    seen.push(game.show().guessers[0].name);
    game.host('showAdvance');
    game.host('showAdvance');
    game.host('showAdvance');
  }
  assert.deepEqual(seen.sort(), ['P0', 'P1', 'P2', 'P3', 'P4']);
});

test('exit waits for every guesser or for its timer', t => {
  const game = setup(t, 6);
  game.toExit(game.phones[0], game.phones[1]);
  assert.equal(game.tv.state().showHost, undefined);
  game.send('showReady', game.phones[0]);
  assert.equal(game.show().phase, 'exit');
  assert.equal(game.send('showReady', game.phones[2]).status, 403);
  assert.equal(game.show().deadlineInMs, SECONDS.ready * 1000);
  game.tick(1);
  game.send('showReady', game.phones[0]);
  game.tick(SECONDS.ready - 1);
  assert.equal(game.show().phase, 'act');
});

test('raw snapshots never carry the word to a guesser, its second tab or a stranger', t => {
  const game = setup(t, 6);
  const [first, second, crowd] = game.phones;
  const stranger = game.connect(randomUUID());
  const bare = game.connect(undefined);
  const hostPhone = game.connect(first.pid, game.hostCookie);
  game.toAct(first, second);
  const blind = [first, second, stranger, bare, hostPhone, game.connect(first.pid), game.connect(second.pid)];
  const late = game.add('Late');
  const played = [];
  for (let step = 0; step < 6; step++) {
    const word = game.word();
    played.push(word);
    assert.deepEqual(game.mine(crowd).word, word.text);
    assert.deepEqual(game.mine(late).word, word.text);
    assert.equal(game.mine(first).word, null);
    game.guess(first, `zebra ${step}`);
    if (step === 2) {
      first.close();
      blind.push(game.connect(first.pid));
    }
    if (step === 3) {
      game.room.actions.leave({ pid: second.pid });
      assert.equal(game.room.actions.join({ pid: second.pid, name: 'P1' }).ok, true);
      assert.ok(game.show().guessers.some(({ id }) => id === second.state().selfId));
      assert.equal(game.mine(second).guesser, true);
    }
    for (const phone of blind) for (const shown of played) assert.equal(mentions(phone.raw, shown), false, JSON.stringify(shown.text));
    assert.ok(blind.every(phone => !phone.raw.some(line => line.includes('zebra'))));
    step % 2 ? game.skip(first) : game.guess(second, word.text.en);
  }
  // роли держатся до конца хода
  assert.equal(game.send('showGuess', crowd, { text: 'x' }).status, 403);
  assert.equal(game.send('showGuess', late, { text: 'x' }).status, 403);
  assert.deepEqual(game.show().guessers.map(({ name }) => name).sort(), ['P0', 'P1']);
  assert.equal(game.show().solved, 3);
});

test('the only guesser leaves and comes back into the same role', t => {
  const game = setup(t, 4);
  const [first] = game.phones;
  game.toAct(first);
  const word = game.word();
  game.room.actions.leave({ pid: first.pid });
  assert.equal(game.show().waiting, true);
  game.tick(SECONDS.away - 1);
  game.room.actions.join({ pid: first.pid, name: 'Back' });
  assert.equal(game.show().waiting, false);
  game.tick(5);
  assert.equal(game.show().phase, 'act');
  assert.equal(mentions(first.raw, word), false);
  game.guess(first, 'мимо');
  assert.equal(game.tv.state().showHost.attempt.text, 'мимо');
  first.close();
  assert.deepEqual([game.show().waiting, game.tv.state().showHost.attempt], [true, null]);
  Object.assign(first, game.connect(first.pid));
  assert.equal(game.tv.state().showHost.attempt.text, 'мимо');
  assert.equal(game.guess(first, word.text.kk), 'correct');
});

test('two correct answers give one point, a double skip drops one word', t => {
  const game = setup(t, 6);
  const [first, second] = game.phones;
  game.toAct(first, second);
  const word = game.show().word;
  const text = game.word().text.ru.toUpperCase() + '!';
  const actionId = randomUUID();
  assert.equal(game.guess(first, text, { actionId }), 'correct');
  assert.equal(game.guess(first, text, { actionId, word }), 'correct');
  assert.equal(game.guess(second, text, { word }), 'already');
  assert.equal(game.guess(second, 'мимо', { word }), 'moved');
  assert.deepEqual([game.show().solved, game.tv.state().showHost.attempt], [1, null]);
  const next = game.show().word;
  const answer = game.word().text.ru;
  assert.equal(game.skip(first, { word: next }), 'skipped');
  assert.equal(game.skip(second, { word: next }), 'moved');
  assert.equal(game.guess(second, answer, { word: next }), 'moved');
  assert.equal(game.show().solved, 1);
  game.tick(SECONDS.act);
  assert.equal(game.show().result.total, 3);
});

test('twelve words end the turn early', t => {
  const game = setup(t, 3);
  const [first] = game.phones;
  game.toAct(first);
  const levels = [];
  for (let step = 0; step < 12; step++) {
    levels.push(game.word().level);
    step % 2 ? game.skip(first) : game.guess(first, game.word().text.ru);
  }
  assert.deepEqual(levels, [1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2]);
  assert.equal(game.show().phase, 'result');
  assert.deepEqual([game.show().result.solved, game.show().result.total, game.show().result.words.length], [6, 12, 3]);
});

test('accept counts the attempt the host saw and ignores a late press', t => {
  const game = setup(t, 3);
  const [first] = game.phones;
  game.toAct(first);
  game.guess(first, 'почти то');
  const seen = game.tv.state().showHost.attempt;
  const { word } = game.show();
  assert.deepEqual([seen.text, seen.name], ['почти то', 'P0']);
  game.guess(first, 'совсем не то');
  assert.equal(game.host('showAccept', { attempt: seen.id }).ok, true);
  assert.equal(game.show().solved, 1);
  assert.equal(game.tv.state().showHost.attempt, null);
  assert.equal(game.host('showAccept', { attempt: seen.id, word }).ok, true);
  assert.equal(game.host('showAccept', { attempt: 999 }).ok, true);
  assert.equal(game.show().solved, 1);
  game.tick(SECONDS.act);
  assert.deepEqual(game.show().result.pairs.map(({ text }) => text), ['совсем не то']);
});

test('the result keeps three last different misses, hidden ones are not replaced', t => {
  const game = setup(t, 3);
  const [first] = game.phones;
  game.toAct(first);
  for (const text of ['раз', 'два', 'Раз!', 'три', 'четыре', 'пять']) game.guess(first, text);
  game.host('showHide');
  assert.equal(game.tv.state().showHost.attempt, null);
  game.tick(SECONDS.act);
  const texts = () => game.show().result.pairs.map(({ text }) => text);
  assert.deepEqual(texts(), ['раз', 'три', 'четыре']);
  for (const { id } of game.show().result.pairs) {
    assert.deepEqual(game.show().result.words, []);
    assert.equal(game.host('showHide', { attempt: id }).ok, true);
    assert.equal(game.host('showHide', { attempt: id }).ok, true);
  }
  assert.deepEqual(texts(), []);
  assert.equal(game.show().result.words.length, 1);
});

test('the stop list catches swearing and spares ordinary words', () => {
  for (const word of ['хлебать', 'оскорблять', 'барсук', 'сук дерева', 'рубля', 'корабля', 'употреблять', 'учёба', 'хлеб', 'небо', 'погреб', 'требовать', 'застрахуй', 'психует', 'бляха', 'мудрец',
    'похудеть', 'духи', 'хуже', 'жидкий', 'хачапури', 'Нигерия', 'бляшка', 'себе', 'тебя', 'дрожь', 'порнуть', 'команда', 'мандарин', 'сделать ребёнка счастливым', 'съел', 'гребец',
    'Scunthorpe', 'shiitake', 'cocktail', 'grass', 'classic', 'assassin', 'Moby Dick', 'peacock', 'badger', 'therapist', 'button', 'title', 'analysis',
    'көтеру', 'көтерді', 'борсық', 'себебі', 'еңбек', 'ебедейсіз', 'сөгу', 'ұрттау', 'қорлау', 'котёнок', 'сығу', 'сиыр', 'амыңа', 'жоппай', 'көтіңкі', 'боқша', 'веб', 'сучки на дереве', 'амбар', 'сіңлі', 'қотыр']) {
    assert.equal(isRude(word), false, word);
  }
  for (const word of ['Хуйня какая-то', 'ОХУЕТЬ', 'ёбаный кот', 'заебал', 'съебал', 'блять', 'распиздяй', 'мудак', 'fucking cat', 'Bullshit!', 'қотақ', 'сігейін',
    'хер', 'Сука!', 'говно', 'dick', 'cock', 'х у й', 'это х у й', 'я х.у.й', 'б-л-я', 'f u c k', 'F.U.C.K', 'xуй', 'xyй', 'x у й', 'fuсk', 'cукa',
    'суку', 'сучка', 'говнюк', 'говнюки', 'жопа', 'в жопу', 'жопе', 'жопой', 'сиктир', 'хууй', 'хуууууй', 'fuuuck', 'ху й', 'х уй', 'fuc k', 'пи3да', '3аебал', 'sh1t', 'd1ck', 'бляdь', 'сука х',
    'гондон', 'уёбок', 'выебон', 'мудозвон', 'манда', 'сучара', 'сукин сын', 'трахать', 'дерьмо', 'боқ', 'сік', 'амың', 'көтіңді', 'шешеңді', 'говняный',
    'долбоёб', 'долбоёбы', 'ёб', 'ебёт', 'доёб', 'въебал', 'подъеб', 'подъебал', 'ass', 'х*й', 'бл*ть', 'f*ck', 'сцука', 'suka', 'blyat', 'pizda', 'F*cking', 'ахуенно']) assert.equal(isRude(word), true, word);
});

test('the stop list spares every deck of the game and a hundred look-alikes', () => {
  const decks = ['crowd-questions', 'draw-words', 'dub-scenes', 'impostor-pairs', 'questions', 'quiz-questions', 'show-words', 'vote-questions', 'telephone-prompts'];
  const rude = [];
  let total = 0;
  const walk = value => {
    if (typeof value === 'string') {
      total += 1;
      if (isRude(value)) rude.push(value);
    } else if (value && typeof value === 'object') Object.values(value).forEach(walk);
  };
  for (const deck of decks) walk(require(`../${deck}.js`));
  assert.ok(total > 5000);
  const lookalikes = `
    себет себетте себеттен себетке себеті себу себеді себіл себеп себебі Себастьян Себастьяна Себастопол ебелек еңбек көбелек себя себестоимость
    хлеб хлебу хлебать небу небеса учеба учебник ребенок ребус требует потребует гребет погреб погребу жеребец стебель стебли мебель колебание
    лебедь лебеди волшебник служебный целебный враждебный судебный зебу зебра щебет щебень дебаты дебют серебро теребить усугубить плебей хребет
    худой худеть похудел художник хутор хурма хулиган хула худи духи духовка ухо уху уха воздухе кухня сухие сухой мухи муха петухи пастухи старухи
    слухи чихуахуа страхуй застрахую психует кухарка шкатулка Хуан ухудшить похуже нахулиганить захудалый
    рубля корабля употребля дубляж бляшка бляха бляшки ансамбля грабля сабля вопля оскорбляет вдохновляет республика публика
    көтер көтеру көтеріп көтерме көтерілді көтерем көтен қотан қотару қотарып қотыр қотырлау қотарыс котлета котенок котята котик
    мандат мандала трахея страх страхи бокал бок боком шешең амыр
    ебонит класс ас масса bass pass assign asset насос вьюга подъезд разъезд въезд доед заезд
    херес жопар сучок сучки сучке сучковатая сучья херсон херувим хересом шиллер сук сучок сукно суккулент сукно барсук рисунок мандарин команда скипидар
    cocktail cockpit cockatoo peacock shuttlecock dickens dictionary scunthorpe shiitake therapist cookie
  `.trim().split(/\s+/);
  assert.ok(lookalikes.length > 100);
  for (const word of [...lookalikes, 'а и б сидели на трубе', 'я и ты и он', 'у а о', 'План А и Б и В', 'vitamin A B C', 'T-shirt и кот', 'кота к врачу', 'Dick Tracy', 'pussy willow', 'Let’s hit the road', 'it\'s hit', 'сук и ветка', 'сук а на нём кот', '3 кота', '6 лет', '4 сыра', 'в 3D', 'MP3', 'R2D2', 'А4', 'план Б', 'группа Х']) if (isRude(word)) rude.push(word);
  assert.deepEqual(rude, []);
});

test('a rude guess stays off the tv and the turn goes on', t => {
  const game = setup(t, 3);
  const [first] = game.phones;
  game.toAct(first);
  assert.equal(game.guess(first, 'блядь'), 'rude');
  assert.equal(game.tv.state().showHost.attempt, null);
  assert.equal(game.show().phase, 'act');
  game.tick(SECONDS.act);
  assert.deepEqual(game.show().result.pairs, []);
});

test('bad input is refused, late input is not an error', t => {
  const game = setup(t, 3);
  const [first] = game.phones;
  game.toAct(first);
  for (const text of ['', ' ! ', 'я'.repeat(61), 5, null]) assert.equal(game.send('showGuess', first, { text }).status, 400);
  assert.equal(game.send('showGuess', first, { text: 'я', actionId: 'x' }).status, 400);
  assert.ok(game.send('showGuess', first, { text: 'я', round: 'old' }).error);
  const answer = game.word().text.ru;
  const { word } = game.show();
  game.tick(SECONDS.act);
  assert.equal(game.guess(first, answer, { word }), 'late');
  assert.equal(game.skip(first, { word }), 'late');
  assert.equal(game.show().score, 0);
});

test('one guesser of two leaves, the other goes on', t => {
  const game = setup(t, 6);
  game.toAct(game.phones[0], game.phones[1]);
  game.room.actions.leave({ pid: game.phones[0].pid });
  game.tick(SECONDS.away + 1);
  assert.deepEqual([game.show().phase, game.show().waiting], ['act', false]);
  assert.equal(game.guess(game.phones[1], game.word().text.ru), 'correct');
  game.phones[1].close();
  game.tick(SECONDS.away - 1);
  assert.equal(game.show().phase, 'act');
  game.tick(1);
  assert.equal(game.show().phase, 'result');
});

test('a guesser lost on the way out costs no turn twice, the third time it does', t => {
  const game = setup(t, 5);
  for (let time = 0; time < 3; time++) {
    assert.deepEqual([game.show().phase, game.show().turn, game.show().call], ['call', 1, 1]);
    const phone = game.phones[time];
    game.toExit(phone);
    phone.close();
    assert.equal(game.show().waiting, true);
    game.tick(SECONDS.away);
    game.phones[time] = Object.assign(game.connect(phone.pid), { id: phone.id });
  }
  assert.deepEqual([game.show().phase, game.show().turn], ['call', 2]);
});

test('a guesser who blinks on the way out gets the time again', t => {
  const game = setup(t, 4);
  const [first] = game.phones;
  game.toExit(first);
  game.tick(6);
  first.close();
  game.tick(6);
  game.connect(first.pid);
  assert.deepEqual([game.show().phase, game.show().waiting, game.show().deadlineInMs], ['exit', false, SECONDS.exit * 1000]);
});

test('fewer than three: the turn is played out, then the final', t => {
  const game = setup(t, 3);
  game.toAct(game.phones[0]);
  game.room.actions.leave({ pid: game.phones[2].pid });
  assert.equal(game.guess(game.phones[0], game.word().text.ru), 'correct');
  game.tick(SECONDS.act + SECONDS.result);
  assert.deepEqual([game.show().phase, game.show().reason, game.show().score], ['final', 'few', 1]);
});

test('two left in a call end it in five seconds, a returned player restarts it', t => {
  const game = setup(t, 3);
  const [, , third] = game.phones;
  third.close();
  assert.deepEqual([game.show().waiting, game.show().deadlineInMs], [true, SECONDS.few * 1000]);
  game.tick(SECONDS.few - 1);
  const back = game.connect(third.pid);
  assert.deepEqual([game.show().waiting, game.show().deadlineInMs], [false, SECONDS.call * 1000]);
  game.tick(SECONDS.call - 3);
  back.close();
  assert.equal(game.show().deadlineInMs, 3000);
  game.tick(3);
  assert.deepEqual([game.show().phase, game.show().reason], ['empty', 'few']);
});

test('the result names the guessed words', t => {
  const game = setup(t, 4);
  game.toAct(game.phones[0]);
  const { text } = game.word();
  game.guess(game.phones[0], text.ru);
  game.skip(game.phones[0]);
  game.tick(SECONDS.act);
  assert.deepEqual(game.show().result.guessed, [text]);
});

test('a late guest shows at once and may volunteer in an open call', t => {
  const game = setup(t, 3);
  const late = game.add('Late');
  assert.equal(game.send('showVolunteer', late).ok, true);
  game.host('showAdvance');
  assert.deepEqual(game.show().guessers.map(({ name }) => name), ['Late']);
});

test('a stale host press changes nothing and shows no error', t => {
  const game = setup(t, 4);
  const { id: round, turn, phase, call } = game.show();
  game.toExit(game.phones[0]);
  assert.equal(game.host('showAdvance', { round, turn, phase, call }).ok, true);
  assert.equal(game.show().phase, 'exit');
  for (const action of ['showAdvance', 'showAccept', 'showHide', 'showNext']) assert.equal(game.room.actions[action]({ round: 'old' }).ok, true);
  assert.equal(game.show().phase, 'exit');
});

test('another party starts clean, the lobby and reloads work from the final', t => {
  const game = setup(t, 3);
  const shown = new Set();
  const play = () => {
    while (game.show().phase !== 'final') {
      game.toAct(game.phones[0]);
      for (let step = 0; step < 12; step++) {
        const { id } = game.word();
        assert.equal(shown.has(id), false, `${id} уже был`);
        shown.add(id);
        game.skip(game.phones[0]);
      }
      game.host('showAdvance');
    }
  };
  play();
  const final = game.show();
  const reloaded = game.connect(undefined, game.hostCookie);
  assert.deepEqual(reloaded.state().show.final, final.final);
  assert.equal(game.connect(game.phones[0].pid).state().show.phase, 'final');
  assert.equal(game.add('Late').state().show.phase, 'final');
  game.tick(60);
  assert.equal(game.show().phase, 'final');
  assert.equal(game.host('showNext').ok, true);
  assert.equal(game.host('showNext', { round: final.id }).ok, true);
  assert.deepEqual([game.show().phase, game.show().turn, game.show().score, game.show().turns], ['call', 1, 0, 4]);
  assert.notEqual(game.show().id, final.id);
  play();
  assert.equal(game.room.actions.lobby({ gameId: game.tv.state().gameId, phase: 'show', round: game.show().id, v: game.show().version }).ok, true);
  assert.equal(game.tv.state().phase, 'lobby');
  game.tick(200);
  assert.equal(game.tv.state().phase, 'lobby');
});

test('stop clears every timer, the short one for a lost guesser too', t => {
  const active = new Set();
  const { setTimeout: realSet, clearTimeout: realClear } = globalThis;
  globalThis.setTimeout = run => { const timer = { run }; active.add(timer); return timer; };
  globalThis.clearTimeout = timer => { active.delete(timer); };
  t.after(() => Object.assign(globalThis, { setTimeout: realSet, clearTimeout: realClear }));
  const players = new Map(['a', 'b', 'c'].map(id => [id, { id, name: id, online: true, score: 0 }]));
  const show = createShow({ players, changed() {}, toLobby() {} });
  show.start();
  const { id: round, version: v } = show.publicState();
  show.playerActions.showVolunteer('a', { round, v, actionId: randomUUID() });
  show.hostActions.showAdvance({ round, turn: 1, phase: 'call', call: 1 });
  show.hostActions.showAdvance({ round, turn: 1, phase: 'exit', call: 1 });
  players.get('a').online = false;
  show.presenceChanged();
  assert.equal(show.publicState().waiting, true);
  assert.equal(active.size, 2);
  show.stop();
  assert.equal(active.size, 0);
});
