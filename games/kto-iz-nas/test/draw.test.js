const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { test } = require('node:test');
const { CARDS } = require('../draw-words.js');
const { createDraw, SECONDS } = require('../draw.js');
const { createMatcher, isRude } = require('../drawing.js');

const DOT = [0, 11, 100, 200, 100, 200];
const LINE = [0, 11, 100, 200, 150, 250];

function setup(t, count, { start = true } = {}) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const players = new Map();
  const connections = new Map();
  const room = { finals: 0, snapshots: 0, events: [] };
  const draw = createDraw({
    players, changed: () => { room.snapshots += 1; look(); }, sendEvent: (name, data) => room.events.push(data),
    toFinal() { room.finals += 1; }, latestConnection: id => connections.get(id),
  });
  // like the server: the phase is asked for before the rest of the snapshot
  function look(id) {
    const totals = draw.progress();
    return { ...totals, ...draw.publicState(), mine: draw.privateState(id, connections.get(id)) };
  }
  function join() {
    const id = randomUUID();
    players.set(id, { id, name: 'Guest ' + players.size, color: '#30342f', score: 0, online: true });
    connections.set(id, {});
    look();
    return id;
  }
  const game = {
    draw, players, connections, room, look, join,
    phase: () => draw.progress()?.phase,
    // small steps, so a timer armed by another one starts on time
    seconds(value) { for (let left = value * 2; left > 0; left--) t.mock.timers.tick(500); },
    artists: () => draw.publicState().boards.map(board => board.artist),
    guessers: () => [...players.values()].filter(({ id, online }) => online && !game.artists().includes(id)).map(({ id }) => id),
    word: () => look(game.artists().find(id => look(id).mine?.word)).mine.word.ru,
    act: (action, id, body = {}) => draw.playerActions[action](id, { turnId: draw.publicState().id, ...body }),
    guess: (id, text = game.word()) => game.act('guess', id, { text }),
    ink: (id, segments = [DOT, LINE]) => game.act('ink', id, { segments, inkSession: look(id).mine.inkSession }),
    score: id => players.get(id).score,
    leave(id) { players.delete(id); connections.delete(id); draw.presenceChanged(id); },
    online(id, online) { players.get(id).online = online; draw.presenceChanged(); },
    toDraw() { game.seconds(SECONDS.rule); assert.equal(game.phase(), 'draw'); },
    toPoints() {
      if (game.phase() === 'draw') draw.advance({ phase: 'draw', turnId: draw.publicState().id });
      game.seconds(SECONDS.miss + SECONDS.word);
      assert.equal(draw.publicState().step, 'points');
    },
    nextDraw() { game.toPoints(); game.seconds(SECONDS.points); },
    // every artist leaves a mark, everybody guesses nothing
    playTurns() {
      while (game.phase() === 'draw') {
        for (const id of game.artists()) assert.equal(game.ink(id).accepted, 2);
        game.nextDraw();
      }
    },
  };
  for (let i = 0; i < count; i++) join();
  t.after(() => draw.stop());
  if (start) assert.deepEqual(draw.start(), { ok: true });
  return game;
}

// ---------- whole games ----------
for (const [count, turns, pages] of [[2, 2, 2], [3, 3, 3], [5, 5, 5], [7, 7, 7], [8, 4, 4], [9, 5, 5], [10, 5, 5], [16, 8, 8], [17, 8, 8]]) {
  test(`a game of ${count} runs to the podium on its own`, t => {
    const game = setup(t, count);
    const began = Date.now();
    assert.equal(game.look().totalRounds, turns);
    const drew = [];
    game.toDraw();
    while (game.phase() === 'draw') {
      drew.push(game.artists());
      for (const id of game.artists()) game.ink(id);
      game.seconds(SECONDS.draw);
      assert.equal(game.phase(), 'draw-result');
      game.seconds(SECONDS.miss + SECONDS.word + SECONDS.points);
    }
    assert.equal(drew.length, turns);
    assert.equal(new Set(drew.flat()).size, Math.min(count, 16));
    if (count >= 8) assert.ok(drew.slice(0, count === 9 ? -1 : undefined).every(pair => pair.length === 2));
    if (count === 9) assert.equal(drew.at(-1).length, 1);
    assert.equal(game.phase(), 'draw-gallery');
    game.seconds(SECONDS.gallery * pages);
    if (count > 2) {
      assert.equal(game.phase(), 'draw-vote');
      game.seconds(SECONDS.vote);
    }
    assert.equal(game.phase(), undefined);
    assert.equal(game.room.finals, 1);
    const played = SECONDS.rule + turns * (SECONDS.draw + 8) + pages * SECONDS.gallery + (count > 2 ? SECONDS.vote : 0);
    assert.equal(Date.now() - began, played * 1000);
  });
}

test('those who had no turn draw first in the next game', t => {
  const game = setup(t, 17);
  game.toDraw();
  const drew = new Set(game.artists());
  while (game.phase() === 'draw') { game.nextDraw(); if (game.phase() === 'draw') game.artists().forEach(id => drew.add(id)); }
  const [left] = [...game.players.keys()].filter(id => !drew.has(id));
  game.draw.start();
  assert.ok(game.artists().includes(left));
});

// ---------- secrets ----------
test('snapshots keep the word, the queue and the guesses private', t => {
  const game = setup(t, 5);
  const [chooser] = game.artists();
  const outsider = game.guessers()[0];
  const { choices } = game.look(chooser).mine.upcoming;
  const hidden = (state, words) => {
    const text = JSON.stringify(state);
    for (const word of words) for (const value of Object.values(word)) assert.ok(!text.includes(value), `${value} in ${text}`);
  };
  assert.equal(choices.length, 2);
  hidden(game.look(outsider), choices.map(choice => choice.text));
  assert.equal(game.act('drawChoose', outsider, { card: choices[1].id }).error, 'Слово уже выбрано');
  assert.deepEqual(game.act('drawChoose', chooser, { card: choices[1].id }), { ok: true });
  assert.deepEqual(game.act('drawChoose', chooser, { card: choices[0].id }), { ok: true });
  game.toDraw();
  const word = game.look(chooser).mine.word;
  assert.deepEqual(word, choices[1].text);
  const [first, second, third] = game.guessers();
  game.guess(first, 'зелёный шкаф');
  assert.equal(game.guess(second).correct, true);
  for (const id of [undefined, first, third]) {
    const state = game.look(id);
    hidden(state, [word]);
    assert.ok(!JSON.stringify(state).includes('зелёный шкаф'));
    assert.ok(!(state.mine?.inkSession || state.mine?.misses));
  }
  hidden(game.look(second), [word]);
  assert.deepEqual(game.look(chooser).mine.misses, ['зелёный шкаф']);
  assert.deepEqual(game.look(second).mine.misses.map(miss => miss.text), ['зелёный шкаф']);

  game.draw.advance({ phase: 'draw', turnId: game.look().id });
  assert.equal(game.look().miss, 'зелёный шкаф');
  hidden(game.look(first), [word]);
  assert.equal(game.look().gained, null);
  assert.equal(game.score(chooser), 0);
  game.seconds(SECONDS.miss);
  assert.deepEqual(game.look().word, word);
  assert.equal(game.look().miss, null);
  assert.equal(game.look().next, null);
  assert.equal(game.score(chooser), 0);
  game.seconds(SECONDS.word);
  assert.equal(game.look().next.length, 1);
  assert.equal(game.score(chooser), 50);
});

// ---------- turns ----------
test('a pair shares the word and the points, each on an own canvas', t => {
  const game = setup(t, 10);
  const [chooser, partner] = game.artists();
  assert.equal(game.look(partner).mine.upcoming.choices, null);
  assert.equal(game.look(partner).mine.upcoming.chooser, game.players.get(chooser).name);
  game.toDraw();
  assert.deepEqual(game.look(chooser).mine.word, game.look(partner).mine.word);
  game.ink(partner);
  assert.deepEqual(game.look().boards.map(board => board.size), [0, 2]);
  for (const id of game.guessers().slice(0, 4)) assert.equal(game.guess(id).gain, 300);
  game.toPoints();
  assert.equal(game.score(chooser), 100);
  assert.equal(game.score(partner), 100);
});

for (const [count, rushAt] of [[2, 1], [3, 2], [4, 2], [5, 3], [6, 4], [10, 6]]) {
  test(`with ${count} players the end comes closer after ${rushAt} correct guesses`, t => {
    const game = setup(t, count);
    game.toDraw();
    const guessers = game.guessers();
    const word = game.word();
    for (const [index, id] of guessers.entries()) {
      game.guess(id, word);
      const solved = index + 1;
      if (solved === guessers.length) assert.equal(game.phase(), 'draw-result');
      else assert.equal(game.look().remainingMs, (solved >= rushAt ? SECONDS.rush : SECONDS.draw) * 1000);
    }
  });
}

test('points for speed count from the full time even in a rush', t => {
  const game = setup(t, 5);
  game.toDraw();
  const word = game.word();
  const guessers = game.guessers();
  for (const id of guessers.slice(0, 3)) game.guess(id, word);
  game.seconds(SECONDS.rush / 2);
  assert.equal(game.guess(guessers[3], word).gain, 100 + Math.round(200 * (SECONDS.draw - SECONDS.rush / 2) / SECONDS.draw));
});

test('a guess counts once and equal misses are shown once', t => {
  const game = setup(t, 5);
  game.toDraw();
  const word = game.word();
  const [first, second, third, last] = game.guessers();
  assert.deepEqual([game.guess(first, word).gain, game.guess(first, word).gain], [300, 300]);
  assert.equal(game.score(first), 300);
  for (const text of ['', '  ', '?!', 'я'.repeat(81), 5, null]) assert.ok(game.guess(second, text).error);
  assert.equal(game.guess(second, ' Синий   кувшин ').correct, false);
  assert.ok(game.guess(second, 'другое').error);
  game.guess(third, 'синий кувшин!');
  game.guess(last, 'зелёный забор');
  const { misses } = game.look(first).mine;
  assert.deepEqual(misses.map(miss => miss.text), ['Синий кувшин', 'зелёный забор']);

  assert.ok(game.act('drawMark', second, { miss: misses[1].id }).error);
  assert.deepEqual(game.act('drawMark', first, { miss: misses[1].id }), { ok: true });
  assert.deepEqual(game.look(first).mine.misses.map(miss => miss.marked), [false, true]);
  assert.deepEqual(game.act('drawReact', first, { reaction: 2 }), { ok: true });
  assert.deepEqual(game.act('drawReact', first, { reaction: 2 }), { ok: true });
  assert.ok(game.act('drawReact', first, { reaction: 3 }).error);
  assert.deepEqual(game.look().reactions, [0, 0, 1]);
  game.draw.advance({ phase: 'draw', turnId: game.look().id });
  assert.equal(game.look().miss, 'зелёный забор');
});

test('without marks the most frequent miss is shown, then the latest', t => {
  const game = setup(t, 5);
  game.toDraw();
  const [first, second, third] = game.guessers();
  game.guess(first, 'синий кувшин');
  game.seconds(1);
  game.guess(second, 'синий кувшин');
  game.guess(third, 'зелёный забор');
  game.draw.advance({ phase: 'draw', turnId: game.look().id });
  assert.equal(game.look().miss, 'синий кувшин');
  game.nextDraw();
  const [one, two] = game.guessers();
  game.guess(one, 'зелёный забор');
  game.seconds(1);
  game.guess(two, 'синий кувшин');
  game.draw.advance({ phase: 'draw', turnId: game.look().id });
  assert.equal(game.look().miss, 'синий кувшин');
});

test('a close guess is told to its author only and never reaches the tv', t => {
  const game = setup(t, 4);
  game.toDraw();
  const [artist] = game.artists();
  const card = CARDS.find(item => item.text.ru === game.word());
  const half = card.keys[0].ru.find(variant => !/[* ]/.test(variant)) ?? card.keys[0].ru[0].replaceAll('*', '');
  const [author, other, solver] = game.guessers();
  assert.equal(createMatcher(CARDS).check(CARDS.find(item => item.id === 'dragon-extinguisher'), 'өрт'), 'close');
  assert.deepEqual(game.guess(author, half), { correct: false, close: true });
  game.guess(solver, card.text.ru);
  assert.deepEqual(game.look(solver).mine.misses, []);
  assert.ok(!JSON.stringify(game.look(other)).includes(half));
  assert.deepEqual(game.look(artist).mine.misses, [half]);
  game.draw.advance({ phase: 'draw', turnId: game.look().id });
  assert.equal(game.look().miss, null);
});

test('the stop list catches swearing and spares ordinary words', () => {
  for (const word of ['хлебать', 'оскорблять', 'барсук', 'сук дерева', 'рубля', 'корабля', 'употреблять', 'учёба', 'хлеб', 'небо', 'погреб', 'требовать', 'застрахуй', 'психует', 'бляха', 'мудрец',
    'похудеть', 'духи', 'хуже', 'жидкий', 'хачапури', 'Нигерия', 'бляшка', 'себе', 'тебя', 'дрожь', 'порнуть', 'команда', 'мандарин', 'сделать ребёнка счастливым', 'съел', 'гребец',
    'Scunthorpe', 'shiitake', 'cocktail', 'grass', 'classic', 'assassin', 'Moby Dick', 'peacock', 'badger', 'therapist', 'button', 'title', 'analysis',
    'көтеру', 'көтерді', 'борсық', 'себебі', 'еңбек', 'ебедейсіз', 'сөгу', 'ұрттау', 'қорлау', 'котёнок', 'сығу', 'сиыр', 'амбар', 'сіңлі', 'қотыр']) {
    assert.equal(isRude(word), false, word);
  }
  for (const word of ['Хуйня какая-то', 'ОХУЕТЬ', 'ёбаный кот', 'заебал', 'съебал', 'блять', 'распиздяй', 'мудак', 'fucking cat', 'Bullshit!', 'қотақ', 'сігейін',
    'хер', 'Сука!', 'говно', 'dick', 'cock', 'х у й', 'это х у й', 'я х.у.й', 'б-л-я', 'f u c k', 'F.U.C.K', 'xуй', 'xyй', 'x у й', 'fuсk', 'cукa',
    'суку', 'сучка', 'говнюк', 'говнюки', 'жопа', 'в жопу', 'жопе', 'жопой', 'сиктир', 'хууй', 'хуууууй', 'fuuuck', 'ху й', 'х уй', 'fuc k', 'пи3да', '3аебал', 'sh1t', 'd1ck', 'бляdь', 'сука х',
    'гондон', 'уёбок', 'выебон', 'мудозвон', 'манда', 'сучара', 'сукин сын', 'трахать', 'дерьмо', 'боқ', 'сік', 'амың', 'көтіңді', 'шешеңді', 'говняный',
    'долбоёб', 'cyka', 'nahui', 'насрал', 'қотағым', 'шешеңнің амы', 'долбоёбы', 'ёб', 'ебёт', 'доёб', 'въебал', 'подъеб', 'подъебал', 'ass', 'х*й', 'бл*ть', 'f*ck', 'сцука', 'suka', 'blyat', 'pizda']) assert.equal(isRude(word), true, word);
  for (const word of ['бл*ть', 'еб*ть', 'п*зда', 'ахуеть', 'nahui', 'dolboeb', 'лох', 'лохи', 'чмо', 'чмошник', 'старый хер', 'нахер', 'хреновина хера', 'иди на xyй', 'ты дебил', 'идиот',
    'урод', 'дурак', 'шалава', 'размудак', 'нехуй', 'распидор', 'охереть', 'pizdec', 'huy', 'pidor', 'penis', 'sexy', 'boobs', 'қаншық', 'амына', 'амыңа қой', 'сікті']) assert.equal(isRude(word), true, word);
  for (const word of ['страх', 'сухарь', 'дуб', 'cockpit', 'class', 'забетонировать', 'сучки на дереве', 'ебонит', 'херес', 'херувим', 'Херсон', 'лохматый', 'лохмотья', 'чмок', 'чмокнуть', 'sukiyaki',
    'амин', 'аман', 'членистоногое', 'природа', 'дуршлаг', 'дурман', 'мудрый', 'помудреть', 'похуже', 'grape', 'Sussex', 'therapy', 'huge']) assert.equal(isRude(word), false, word);
});

test('the stop list spares every deck of the game and a hundred look-alikes', () => {
  const decks = ['crowd-questions', 'draw-words', 'dub-scenes', 'impostor-pairs', 'questions', 'quiz-questions', 'show-words', 'vote-questions'];
  const rude = [];
  let total = 0;
  // another game may say «секс», a guess about a drawing may not
  const walk = value => {
    if (typeof value === 'string') {
      total += 1;
      if (isRude(value.replaceAll('секс', ''))) rude.push(value);
    } else if (value && typeof value === 'object') Object.values(value).forEach(walk);
  };
  for (const deck of decks) walk(require(`../${deck}.js`));
  assert.ok(total > 4500);
  const lookalikes = `
    ебитда ебитду EBITDA сразу страна сравнить сражение себет себетте себеттен себетке себеті себу себеді себіл себеп себебі Себастьян Себастьяна Себастопол ебелек еңбек көбелек себя себестоимость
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

test('rude guesses are never repeated and the host can hide all misses', t => {
  assert.ok(isRude('сука'));

  const game = setup(t, 4);
  game.toDraw();
  const [artist] = game.artists();
  const [first, second] = game.guessers();
  assert.deepEqual(game.guess(first, 'сука'), { correct: false, close: false });
  assert.deepEqual(game.look(artist).mine.misses, []);
  game.guess(second, 'синий кувшин');
  assert.deepEqual(game.look(artist).mine.misses, ['синий кувшин']);
  assert.ok(game.draw.hostActions.drawMisses({}).error);
  assert.deepEqual(game.draw.hostActions.drawMisses({ off: true }), { ok: true });
  assert.deepEqual(game.look(artist).mine.misses, []);
  game.draw.advance({ phase: 'draw', turnId: game.look().id });
  assert.equal(game.look().miss, null);
  game.nextDraw();
  assert.equal(game.look().missesOff, true);
  game.draw.start();
  assert.equal(game.look().missesOff, false);
});

test('a cancelled turn takes its points back and stays out of the gallery', t => {
  const game = setup(t, 4);
  game.toDraw();
  const [artist] = game.artists();
  const [guesser] = game.guessers();
  const { id } = game.look();
  game.ink(artist);
  game.guess(guesser);
  assert.ok(game.draw.hostActions.drawVoid({ turnId: 'old' }).error);
  assert.deepEqual(game.draw.hostActions.drawVoid({ turnId: id }), { ok: true });
  assert.ok(game.draw.hostActions.drawVoid({ turnId: id }).error);
  assert.equal(game.score(guesser), 0);
  assert.equal(game.phase(), 'draw-intro');
  game.toDraw();
  const [second] = game.artists();
  game.ink(second);
  const solver = game.guessers()[0];
  game.guess(solver);
  game.toPoints();
  assert.ok(game.score(second) > 0);
  game.draw.hostActions.drawVoid({ turnId: game.look().id });
  assert.deepEqual([...game.players.values()].map(player => player.score), [0, 0, 0, 0]);
  game.toDraw();
  game.playTurns();
  assert.equal(game.phase(), 'draw-gallery');
  assert.equal(game.look().totalRounds, 2);
});

// ---------- canvas ----------
test('undo removes one stroke, a full canvas says so and never drops a line silently', t => {
  const game = setup(t, 3);
  game.toDraw();
  const [artist] = game.artists();
  const { inkSession } = game.look(artist).mine;
  const command = body => game.act('ink', artist, { inkSession, ...body });
  assert.ok(game.act('ink', artist, { segments: [DOT] }).error);
  assert.ok(command({ segments: [[9, 11, 0, 0, 0, 0]] }).error);
  assert.deepEqual(game.ink(artist, [DOT, LINE, DOT, LINE, LINE]), { ok: true, accepted: 5, full: false });
  assert.deepEqual(command({ undo: true }), { ok: true, accepted: 1 });
  assert.equal(game.look().boards[0].size, 2);
  assert.deepEqual(game.room.events.at(-1), { id: game.look().boards[0].id, segments: [], length: 2 });

  const [start, ...rest] = [DOT, ...Array(95).fill(LINE)];
  let reply;
  let sent = 2;
  do {
    reply = game.ink(artist, [start, ...rest]);
    sent += reply.accepted;
    if (reply.accepted < 96 && !reply.full) game.seconds(.5);
  } while (game.phase() === 'draw' && !reply.full);
  assert.equal(reply.full, true);
  assert.equal(sent, 6000);
  assert.equal(game.look().boards[0].size, 6000);
  assert.deepEqual(game.ink(artist, [DOT]), { ok: true, accepted: 0, full: true });
  game.seconds(.5);
  assert.equal(command({ undo: true }).accepted, 1);
  assert.equal(game.ink(artist, [DOT]).accepted, 1);
  assert.equal(command({ clear: true }).accepted, 1);
  assert.equal(game.look().boards[0].size, 0);
});

test('a returning artist gets the role, the canvas and the clock back', t => {
  const game = setup(t, 4);
  game.toDraw();
  const [artist] = game.artists();
  game.ink(artist);
  const { id, mine } = game.look(artist);
  game.seconds(3);
  game.online(artist, false);
  game.seconds(SECONDS.comeback - 1);
  game.online(artist, true);
  const events = [];
  game.draw.connected((name, data) => events.push(data));
  assert.deepEqual(events, [{ id: mine.board, segments: [DOT, LINE], reset: true }]);
  game.seconds(SECONDS.comeback);
  assert.equal(game.phase(), 'draw');
  assert.equal(game.look(artist).id, id);
  assert.deepEqual(game.look(artist).mine.word, mine.word);
  assert.equal(game.look().remainingMs, (SECONDS.draw - 2 - SECONDS.comeback * 2) * 1000);
});

// ---------- people come and go ----------
test('a turn is skipped when its artist leaves before drawing', t => {
  const game = setup(t, 4);
  const first = game.look();
  game.seconds(SECONDS.rule - 1);
  game.leave(first.boards[0].artist);
  const second = game.look();
  assert.equal(second.phase, 'draw-intro');
  assert.notEqual(second.id, first.id);
  assert.equal(second.remainingMs, SECONDS.rule * 1000);
  assert.equal(second.totalRounds, 3);
  game.toDraw();
  const [guesser] = game.guessers();
  assert.equal(game.guess(guesser).correct, true);
  assert.equal(game.score(guesser), 300);
});

test('points survive an artist who has left the room', t => {
  const game = setup(t, 4);
  game.toDraw();
  const [artist] = game.artists();
  const [guesser] = game.guessers();
  game.ink(artist);
  assert.equal(game.guess(guesser).correct, true);
  game.leave(artist);
  assert.equal(game.phase(), 'draw-result');
  game.toPoints();
  assert.equal(game.score(guesser), 300);
  assert.equal(game.look().gained[artist], undefined);
});

test('an artist who left an empty canvas is followed by the next one at once', t => {
  const game = setup(t, 4);
  game.toDraw();
  const [artist] = game.artists();
  game.online(artist, false);
  game.seconds(SECONDS.comeback - 1);
  assert.equal(game.phase(), 'draw');
  game.seconds(1);
  assert.equal(game.phase(), 'draw-intro');
  assert.notEqual(game.artists()[0], artist);
});

test('a partner keeps drawing alone', t => {
  const game = setup(t, 9);
  const [chooser, partner] = game.artists();
  game.leave(chooser);
  assert.equal(game.look(partner).mine.upcoming.choices.length, 2);
  game.toDraw();
  assert.deepEqual(game.artists(), [partner]);
  game.nextDraw();
  const [first, second] = game.artists();
  game.leave(first);
  assert.equal(game.phase(), 'draw');
  assert.ok(game.ink(second).ok);
  assert.ok(game.act('ink', first, { segments: [DOT] }).error);
});

test('an artist who is away at the start of a turn draws at the end', t => {
  const game = setup(t, 4);
  game.toDraw();
  const [here, ...away] = game.guessers();
  for (const id of away) game.online(id, false);
  game.nextDraw();
  assert.deepEqual(game.artists(), [here]);
  assert.equal(game.look().totalRounds, 4);
  for (const id of away) game.online(id, true);
  const drew = [];
  for (const _ of away) { game.nextDraw(); drew.push(...game.artists()); }
  assert.deepEqual(drew.sort(), away.sort());
});

test('the share counts only guessers who are still here', t => {
  const game = setup(t, 5);
  game.toDraw();
  const [artist] = game.artists();
  const [first, second, third, last] = game.guessers();
  const word = game.word();
  game.guess(first, word);
  game.guess(second, word);
  assert.equal(game.look().remainingMs, SECONDS.draw * 1000);
  game.leave(last);
  assert.equal(game.look().remainingMs, SECONDS.rush * 1000);
  game.online(third, false);
  assert.equal(game.phase(), 'draw-result');
  game.toPoints();
  assert.equal(game.score(artist), 200);
});

test('a lone player waits, then the game goes on or ends', t => {
  const game = setup(t, 2);
  game.toDraw();
  const [artist] = game.artists();
  const [guesser] = game.guessers();
  game.ink(artist);
  game.seconds(10);
  game.online(guesser, false);
  assert.equal(game.phase(), 'draw-wait');
  assert.deepEqual(game.look(artist).mine, null);
  assert.ok(game.act('ink', artist, { segments: [DOT] }).error);
  game.seconds(SECONDS.waiting - 1);
  game.online(guesser, true);
  assert.equal(game.phase(), 'draw');
  assert.equal(game.look().remainingMs, (SECONDS.draw - 10) * 1000);
  assert.equal(game.guess(guesser).gain, 100 + Math.round(200 * (SECONDS.draw - 10) / SECONDS.draw));
  game.leave(guesser);
  game.seconds(SECONDS.waiting);
  assert.equal(game.phase(), undefined);
  assert.equal(game.room.finals, 1);
});

test('a newcomer ends the waiting', t => {
  const game = setup(t, 2);
  game.toDraw();
  const [artist] = game.artists();
  game.leave(game.guessers()[0]);
  assert.equal(game.phase(), 'draw-wait');
  const late = game.join();
  assert.equal(game.phase(), 'draw');
  assert.equal(game.guess(late).correct, true);
  assert.ok(game.players.has(artist));
});

test('a latecomer guesses at once and joins an artist who draws alone', t => {
  const game = setup(t, 3);
  game.toDraw();
  assert.equal(game.look().totalRounds, 3);
  const late = game.join();
  assert.equal(game.look().totalRounds, 3);
  assert.equal(game.guess(late).correct, true);
  assert.equal(game.draw.played(late), true);
  game.nextDraw();
  game.nextDraw();
  assert.equal(game.artists().length, 2);
  assert.ok(game.artists().includes(late));
});

test('a latecomer without a lone artist draws at the end or in the next game', t => {
  const game = setup(t, 8);
  game.toDraw();
  const fifth = game.join();
  assert.equal(game.look().totalRounds, 5);
  const partner = game.join();
  assert.equal(game.look().totalRounds, 5);
  for (let i = 0; i < 6; i++) game.join();
  assert.equal(game.look().totalRounds, 8);
  const owed = game.join();
  assert.equal(game.look().totalRounds, 8);
  for (let turn = 1; turn < 5; turn++) game.nextDraw();
  assert.deepEqual(game.artists(), [fifth, partner]);
  game.draw.start();
  assert.ok(game.artists().includes(owed));
});

// ---------- gallery and vote ----------
test('the favorite turn needs a vote for someone else’s drawing', t => {
  const game = setup(t, 3);
  game.toDraw();
  const seen = [];
  while (game.phase() === 'draw') {
    seen.push({ id: game.look().id, artist: game.artists()[0] });
    game.ink(game.artists()[0]);
    game.nextDraw();
  }
  const [a, b, c] = seen;
  const vote = (id, target) => game.draw.playerActions.drawVote(id, { target });
  assert.equal(game.look().pages.length, 1);
  assert.ok(vote(a.artist, b.id).error, 'a page nobody has seen yet');
  assert.ok(vote(a.artist, a.id).error, 'an own turn');
  assert.deepEqual(vote(b.artist, a.id), { ok: true });
  game.seconds(SECONDS.gallery * 3);
  assert.equal(game.phase(), 'draw-vote');
  assert.equal(game.look().pages.length, 3);
  assert.equal(game.look(b.artist).mine.vote, a.id);
  assert.deepEqual(vote(b.artist, a.id), { ok: true });
  assert.equal(game.look().voted, 1);
  vote(a.artist, b.id);
  assert.ok(!JSON.stringify(game.look(c.artist)).includes('share'));
  assert.deepEqual(game.look().favorites, []);
  vote(c.artist, a.id);
  assert.equal(game.phase(), 'draw-favorite');
  assert.deepEqual(game.look().favorites.map(page => page.id), [a.id]);
  game.seconds(SECONDS.favorite);
  assert.equal(game.room.finals, 1);
  assert.deepEqual(game.draw.publicState().favorites.map(page => page.id), [a.id]);
});

test('a tie shows two turns, the better guessed one first', t => {
  const game = setup(t, 3);
  game.toDraw();
  const seen = [];
  while (game.phase() === 'draw') {
    seen.push({ id: game.look().id, artist: game.artists()[0] });
    game.ink(game.artists()[0]);
    if (seen.length === 3) game.guess(game.guessers()[0]);
    game.nextDraw();
  }
  game.seconds(SECONDS.gallery * 3);
  const [a, b, c] = seen;
  for (const [voter, target] of [[a, b], [b, c], [c, a]]) game.draw.playerActions.drawVote(voter.artist, { target: target.id });
  assert.deepEqual(game.look().favorites.map(page => page.id), [c.id, a.id]);
});

for (const everybody of [false, true]) {
  test(`a vote waits for ${everybody ? 'everyone' : 'the last voter'} to reload the page`, t => {
    const game = setup(t, 4);
    game.toDraw();
    game.playTurns();
    game.seconds(SECONDS.gallery * 4);
    assert.equal(game.phase(), 'draw-vote');
    const ids = [...game.players.keys()];
    const last = ids.at(-1);
    const vote = id => game.draw.playerActions.drawVote(id, { target: game.look().pages.find(page => page.boards[0].artist !== id).id });
    if (!everybody) for (const id of ids.slice(0, -1)) assert.ok(vote(id).ok);
    const away = everybody ? ids : [last];
    for (const id of away) game.online(id, false);
    game.seconds(SECONDS.comeback - 1);
    assert.equal(game.phase(), 'draw-vote');
    for (const id of away) game.online(id, true);
    game.seconds(SECONDS.comeback - 2);
    assert.equal(game.phase(), 'draw-vote');
    for (const id of away) assert.ok(vote(id).ok);
    assert.equal(game.phase(), 'draw-favorite');
  });
}

test('a vote goes on without those who do not come back', t => {
  const game = setup(t, 4);
  game.toDraw();
  game.playTurns();
  game.seconds(SECONDS.gallery * 4);
  const [gone, ...ids] = game.players.keys();
  for (const id of ids) game.draw.playerActions.drawVote(id, { target: game.look().pages.find(page => page.boards[0].artist !== id).id });
  game.online(gone, false);
  game.seconds(SECONDS.comeback);
  assert.equal(game.phase(), 'draw-favorite');
});

test('a reload during the gallery does not cancel the vote of three', t => {
  const game = setup(t, 3);
  game.toDraw();
  game.playTurns();
  game.seconds(SECONDS.gallery * 3 - 1);
  const [id] = game.players.keys();
  game.online(id, false);
  game.seconds(1);
  assert.equal(game.phase(), 'draw-vote');
});

test('the first screen hears at once that another one draws', t => {
  const game = setup(t, 3);
  game.toDraw();
  const [artist] = game.artists();
  const first = game.connections.get(artist);
  assert.ok(game.draw.privateState(artist, first).inkSession);
  game.seconds(1);
  const second = {};
  game.connections.set(artist, second);
  const before = game.room.snapshots;
  assert.ok(game.draw.privateState(artist, second).inkSession);
  game.seconds(.5);
  assert.equal(game.room.snapshots, before + 1);
  assert.equal(game.draw.privateState(artist, first).inkSession, undefined);
});

test('the first screen draws again at once when the second is closed', t => {
  const game = setup(t, 3);
  game.toDraw();
  const [artist] = game.artists();
  const first = game.connections.get(artist);
  const session = game.look(artist).mine.inkSession;
  const second = {};
  game.connections.set(artist, second);
  game.look(artist);
  game.seconds(5);
  const quiet = game.room.snapshots;
  game.seconds(5);
  assert.equal(game.room.snapshots, quiet);
  game.connections.set(artist, first);
  game.seconds(.5);
  assert.equal(game.room.snapshots, quiet + 1);
  assert.equal(game.look(artist).mine.inkSession, session);
  assert.equal(game.ink(artist).accepted, 2);
  game.seconds(5);
  assert.equal(game.room.snapshots, quiet + 1);
});

test('no votes and empty canvases need no extra screens', t => {
  const game = setup(t, 3);
  game.toDraw();
  while (game.phase() === 'draw') game.nextDraw();
  assert.equal(game.phase(), undefined);
  assert.equal(game.draw.publicState(), null);
  game.draw.start();
  game.toDraw();
  game.playTurns();
  game.seconds(SECONDS.gallery * 3 + SECONDS.vote);
  assert.equal(game.phase(), undefined);
  assert.equal(game.draw.publicState(), null);
  assert.equal(game.room.finals, 2);
});

test('finished drawings can be asked for, the current one cannot', t => {
  const game = setup(t, 3);
  game.toDraw();
  const [board] = game.look().boards;
  game.ink(board.artist);
  const load = () => game.draw.playerActions.drawSketch(undefined, { board: board.id });
  assert.ok(load().error);
  game.playTurns();
  assert.deepEqual(load(), { segments: [DOT, LINE, DOT, LINE] });
});

// ---------- the room ----------
test('words do not repeat until the deck is over, then the oldest come back', t => {
  const game = setup(t, 2);
  const offered = [];
  const offer = () => offered.push(...game.look(game.artists()[0]).mine.upcoming.choices.map(choice => choice.id));
  offer();
  while (offered.length < CARDS.length) { game.draw.start(); offer(); }
  assert.equal(new Set(offered).size, CARDS.length);
  game.draw.start();
  offer();
  assert.deepEqual(offered.slice(-2).sort(), offered.slice(0, 2).sort());
});

test('stop removes every timer in every phase', t => {
  const game = setup(t, 4);
  const check = () => {
    const { finals } = game.room;
    game.draw.stop();
    assert.equal(game.draw.publicState(), null);
    game.seconds(600);
    assert.equal(game.room.finals, finals);
    assert.equal(game.phase(), undefined);
    for (const player of game.players.values()) player.online = true;
    game.draw.start();
  };
  check();
  game.toDraw();
  check();
  game.toDraw();
  game.online(game.artists()[0], false);
  check();
  game.toDraw();
  for (const id of game.guessers()) game.online(id, false);
  assert.equal(game.phase(), 'draw-wait');
  check();
  game.toDraw();
  game.toPoints();
  check();
  game.toDraw();
  game.playTurns();
  check();
  game.toDraw();
  game.playTurns();
  game.seconds(SECONDS.gallery * 4);
  assert.equal(game.phase(), 'draw-vote');
  check();
});

test('the host command moves only the phase it was sent for', t => {
  const game = setup(t, 3);
  const next = (phase, turnId) => game.draw.advance({ phase, turnId });
  assert.deepEqual(next('draw-intro', game.look().id), { ok: true });
  assert.equal(game.phase(), 'draw-intro');
  game.toDraw();
  const { id } = game.look();
  next('draw', 'old');
  assert.equal(game.phase(), 'draw');
  next('draw', id);
  next('draw', id);
  next('draw-result', id);
  assert.equal(game.look().step, 'miss');
  game.toPoints();
  next('draw-result', id);
  next('draw-result', id);
  assert.equal(game.phase(), 'draw');
  assert.equal(game.look().round, 2);
});
