const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { test } = require('node:test');
const { createCrowd, SECONDS } = require('../crowd');
const { QUESTIONS } = require('../crowd-questions');

const UUID = /[0-9a-f]{8}-[0-9a-f-]{27}/g;
const copy = value => JSON.parse(JSON.stringify(value));

function setup(t, count = 4) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const players = new Map();
  const seen = [];
  const ids = () => [...players.keys()];
  const crowd = createCrowd({
    players,
    changed: () => seen.push(copy({
      state: crowd.publicState(), mine: Object.fromEntries(ids().map(id => [id, crowd.privateState(id)])), scores: ids().map(id => players.get(id).score),
    })),
  });
  const join = (id, online = true) => players.set(id, { id, name: id, color: '#fff', avatar: {}, online, score: 0 });
  for (let index = 0; index < count; index++) join(`p${index}`);
  const game = {
    crowd, players, seen, join, ids,
    state: () => crowd.publicState(),
    mine: id => crowd.privateState(id),
    score: id => players.get(id).score,
    scores: () => ids().map(id => players.get(id).score),
    send: (action, id, body) => crowd.playerActions[action](id, { round: game.state().id, v: game.state().version, actionId: randomUUID(), ...body }),
    pick: (id, step, value) => assert.deepEqual(game.send('crowdPick', id, { step, value }), { ok: true }),
    second: (id, option) => assert.deepEqual(game.send('crowdSecond', id, { option }), { ok: true }),
    host: (action, body) => crowd.hostActions[action]({ round: game.state().id, v: game.state().version, ...body }),
    // по секунде, иначе цепочка таймеров внутри одного шага отсчитывается от его конца
    tick: seconds => { for (let step = 0; step < seconds; step++) t.mock.timers.tick(1000); },
    online(id, online) { players.get(id).online = online; crowd.presenceChanged(); },
    leave(id) { players.delete(id); crowd.presenceChanged(id); },
    until(phase, step = 1) {
      for (let second = 0; second < 90 && !(game.state().phase === phase && game.state().step >= step); second++) game.tick(1);
      assert.equal(game.state().phase, phase);
    },
    // ответы по игрокам, null значит промолчал
    answers(list, predict, percent) {
      list.forEach((answer, index) => {
        if (answer !== null) game.pick(`p${index}`, 'answer', answer);
        if (predict?.[index] != null) game.pick(`p${index}`, 'predict', predict[index]);
        if (percent?.[index] != null) game.pick(`p${index}`, 'percent', percent[index]);
      });
    },
    nextRound() {
      const { number } = game.state();
      for (let second = 0; second < 90 && !(game.state().phase === 'answer' && game.state().number > number); second++) game.tick(1);
      assert.equal(game.state().number, number + 1);
    },
    toFinale() {
      while (game.state().number < 7) {
        game.answers([0, 1]);
        game.nextRound();
      }
    },
  };
  assert.equal(crowd.start().ok, true);
  return game;
}

test('a slow party takes 301 seconds and ends on the podium by itself', t => {
  const game = setup(t);
  const phases = [];
  let seconds = 0;
  for (; game.state().phase !== 'final' && seconds < 600; seconds++) {
    const { phase, number } = game.state();
    if (phases.at(-1) !== `${phase}${number}`) {
      phases.push(`${phase}${number}`);
      if (phase === 'answer') game.answers([0, 0, 0, 1], [0]);
    }
    game.tick(1);
  }
  assert.equal(seconds, 301);
  assert.equal(phases.length, 7 * 5);
  assert.deepEqual(phases.slice(0, 5), ['answer1', 'drop1', 'second1', 'reveal1', 'result1']);
  assert.equal(game.score('p0'), 700);
  assert.equal(game.state().final.done, false);
  game.tick(SECONDS.place);
  assert.equal(game.state().final.done, true);
  assert.deepEqual(game.state().final.places, [{ id: 'p0', score: 700, place: 1 }]);
  game.tick(600);
  assert.equal(game.state().phase, 'final');
  assert.equal(game.host('crowdNext').ok, true);
  assert.deepEqual([game.state().phase, game.state().number, game.score('p0')], ['answer', 1, 0]);
});

for (const count of [4, 9, 20, 50]) {
  test(`${count} players reach the podium`, t => {
    const game = setup(t, count);
    for (let second = 0; second < 400 && game.state().phase !== 'final'; second++) {
      const { phase, finale, finalists } = game.state();
      for (const [index, id] of game.ids().entries()) {
        if (phase === 'answer' && game.mine(id).answer === null) {
          game.pick(id, 'answer', index % 4 ? index % 3 : 0);
          game.pick(id, 'predict', index % 4);
          game.pick(id, finale ? 'risk' : 'percent', finale ? index % 2 === 0 : 30 + index % 8 * 10);
        }
        if (phase === 'second' && game.mine(id).second === null) game.second(id, finalists[index % 2]);
      }
      game.tick(1);
    }
    game.tick(10);
    const { done, places } = game.state().final;
    assert.equal(done, true);
    assert.equal(places[0].place, 1);
    for (const { id, score, place } of places) assert.equal(place, 1 + game.scores().filter(other => other > score).length, id);
  });
}

test('fewer than four players cannot start', t => {
  const game = setup(t);
  game.crowd.stop();
  game.players.get('p3').online = false;
  const refusal = game.crowd.start();
  assert.deepEqual([refusal.reason, refusal.missing, refusal.status], ['playersNeed', 1, 409]);
  assert.equal(game.state(), null);
  assert.equal(game.mine('p0'), null);
});

test('everyone ready leaves two seconds to change, and a change does not restart them', t => {
  const game = setup(t);
  game.answers([0, 0, 0, 1], [0, 0, 0, 0], [70, 70, 70]);
  assert.deepEqual([game.state().ready, game.state().deadlineInMs], [3, 20000]);
  game.pick('p3', 'percent', 50);
  assert.deepEqual([game.state().ready, game.state().deadlineInMs], [4, 2000]);
  game.tick(1);
  game.pick('p3', 'answer', 0);
  assert.equal(game.state().deadlineInMs, 1000);
  game.tick(1);
  assert.equal(game.state().phase, 'drop');
  game.until('second');
  for (const id of game.ids()) game.second(id, game.state().finalists[0]);
  // на спор остаётся пять секунд от начала фазы
  assert.equal(game.state().deadlineInMs, 5000);
  game.tick(4);
  assert.equal(game.state().phase, 'second');
  game.tick(1);
  assert.equal(game.state().phase, 'reveal');
  game.nextRound();
  game.answers([0, 0, 0, 1]);
  game.until('second');
  game.tick(4);
  for (const id of game.ids()) game.second(id, game.state().finalists[0]);
  assert.equal(game.state().deadlineInMs, 2000);
});

test('the phase does not wait for a player who left, and a reload gets the time back', t => {
  const game = setup(t, 6);
  game.answers([0, 0, 1, 1], [0, 0, 0, 0], [50, 50, 50, 50]);
  game.pick('p4', 'answer', 2);
  game.leave('p4');
  assert.equal(game.state().deadlineInMs, 20000);
  game.online('p5', false);
  assert.equal(game.state().deadlineInMs, 2000);
  game.tick(1);
  game.online('p5', true);
  assert.equal(game.state().deadlineInMs, 19000);
  game.until('result');
  assert.deepEqual(game.state().result.counts, [2, 2, 0, 0]);
});

test('leaving takes the vote back, a closed phone keeps it', t => {
  const game = setup(t, 5);
  game.answers([0, 0, 1, 1, 2]);
  for (let index = 0; index < 5; index++) {
    game.join(`again${index}`);
    game.pick(`again${index}`, 'answer', 3);
    game.leave(`again${index}`);
  }
  game.online('p4', false);
  game.until('drop');
  game.leave('p0');
  game.until('result');
  assert.deepEqual(game.state().result.counts, [2, 2, 1, 0]);
  game.send('crowdSurprise', 'p1', { surprised: true });
  game.leave('p1');
  assert.equal(game.state().result.surprise.total, 0);
});

test('a late guest joins the current phase without moving its clock', t => {
  const game = setup(t);
  game.answers([0, 0, 0, 1], [0, 0, 0, 0], [70, 70, 70, 70]);
  game.join('late');
  assert.equal(game.state().deadlineInMs, 2000);
  game.pick('late', 'answer', 0);
  game.until('drop');
  game.join('dropper');
  game.until('second');
  game.second('dropper', 0);
  assert.equal(game.state().deadlineInMs, 8000);
  game.until('reveal');
  game.join('spectator');
  assert.equal(game.mine('spectator').late, true);
  game.until('result');
  assert.equal(game.score('dropper'), 50);
  assert.equal(game.mine('spectator').outcome, null);
  assert.equal(game.send('crowdSurprise', 'spectator', { surprised: true }).ok, true);
  game.nextRound();
  assert.equal(game.mine('spectator').late, false);
  game.pick('spectator', 'answer', 0);
});

test('a kept guess pays 100, a changed one 50, and the closest percents share 50', t => {
  const game = setup(t, 5);
  // 3 из 5 это 60 процентов: ближе всех двое
  game.answers([0, 0, 0, 1, 1], [0, 1, 0, 2, null], [60, 100, 30, 60, null]);
  game.until('second');
  game.second('p1', 0);
  game.second('p2', 1);
  game.second('p3', 0);
  game.until('reveal', 3);
  assert.deepEqual(game.scores(), [125, 50, 0, 75, 0]);
  assert.deepEqual(game.mine('p0').outcome, { right: true, close: true, risky: false, points: 125 });
  assert.equal(game.mine('p4').outcome.right, null);
  game.until('result');
  const { result, board } = game.state();
  assert.deepEqual([result.kind, result.share, result.right, result.close], ['one', 60, 3, 2]);
  assert.deepEqual(board, { top: [{ id: 'p0', score: 125, place: 1 }, { id: 'p3', score: 75, place: 2 }, { id: 'p1', score: 50, place: 3 }], more: 0 });
});

test('the split of 50 rounds half up and a return to the first guess counts as kept', t => {
  const game = setup(t, 4);
  game.answers([0, 0, 0, 1], [0], [70, 80, 80, 80]);
  game.until('second');
  game.second('p0', 1);
  game.second('p0', 0);
  game.until('result');
  // 75 одинаково далеко от 70 и 80, 50 на четверых это 12,5
  assert.deepEqual(game.scores(), [113, 13, 13, 13]);
});

test('a guest who left does not take a share of the 50', t => {
  const game = setup(t, 5);
  game.answers([0, 0, 0, 1, 1], null, [60, 60, 30, 60, 60]);
  game.until('second');
  game.leave('p3');
  game.leave('p4');
  game.until('result');
  assert.deepEqual(game.scores(), [25, 25, 0]);
});

test('the finale asks for a risk instead of a percent', t => {
  const game = setup(t, 6);
  game.toFinale();
  for (const player of game.players.values()) player.score = 150;
  game.players.get('p2').score = 30;
  assert.equal(game.send('crowdPick', 'p0', { step: 'percent', value: 50 }).status, 400);
  // p0 рискнул и удержал, p1 сменил на верный, p2 и p4 ошиблись, p3 не рисковал, p5 рискнул и промолчал
  game.answers([0, 0, 0, 0, 1, 1], [0, 1, 1, 0, null, null]);
  for (const id of ['p0', 'p1', 'p2', 'p4', 'p5']) game.pick(id, 'risk', true);
  game.pick('p3', 'risk', false);
  game.until('second');
  game.second('p1', 0);
  game.second('p4', 1);
  game.until('result');
  assert.deepEqual(game.scores(), [350, 200, 0, 250, 50, 150]);
  assert.equal(game.mine('p2').outcome.points, -30);
  assert.equal(game.state().result.close, null);
  game.tick(6);
  assert.equal(game.state().phase, 'final');
});

test('two leaders both win, three or more end the round without points', t => {
  const game = setup(t, 5);
  game.answers([0, 0, 1, 1, 2], [0, 1, 2], [40, 50, 30]);
  game.until('reveal');
  assert.equal(Object.keys(game.state().open).length, 2);
  game.until('reveal', 2);
  assert.deepEqual([game.state().leaders, game.state().share], [[0, 1], 40]);
  game.until('result');
  assert.equal(game.state().result.kind, 'tie');
  assert.deepEqual(game.scores(), [150, 100, 0, 0, 0]);
  game.nextRound();
  const before = game.scores();
  game.answers([0, 1, 2, 3, null], [0, 0, 0, 0, 0], [30, 30, 30, 30, 30]);
  game.tick(20);
  assert.equal(game.state().phase, 'result');
  assert.deepEqual([game.state().result.kind, game.state().result.share, game.state().result.leaders], ['split', null, []]);
  game.tick(3);
  assert.deepEqual(game.scores(), before);
});

test('a unanimous room is named so and offers no introductions', t => {
  const game = setup(t);
  game.answers([2, 2, 2, 2], [2, 2, 2, 2], [100, 90, 90, 90]);
  game.until('second');
  assert.ok(game.state().finalists.includes(2));
  game.until('result');
  assert.equal(game.state().result.kind, 'all');
  assert.deepEqual(game.scores(), [150, 100, 100, 100]);
  assert.equal(game.mine('p0').naming, null);
  assert.equal(game.send('crowdName', 'p0', {}).status, 400);
});

test('an empty question gets one replacement, the second in a row ends the party', t => {
  const game = setup(t);
  const first = game.state().question.ru;
  game.answers([0]);
  game.tick(20);
  assert.equal(game.state().phase, 'skip');
  game.tick(3);
  assert.deepEqual([game.state().phase, game.state().number], ['answer', 1]);
  assert.notEqual(game.state().question.ru, first);
  game.tick(20);
  assert.equal(game.state().phase, 'final');
  assert.deepEqual([game.state().final.done, game.state().final.places], [true, []]);
  assert.equal(game.mine('p0').place, 0);
});

test('a short room pauses once for the fourth player', t => {
  const game = setup(t);
  game.answers([0, 0, 1, 1], [0]);
  game.leave('p3');
  game.until('wait');
  assert.deepEqual([game.state().lineup.missing, game.state().board.top.length, game.state().question], [1, 1, null]);
  game.tick(5);
  game.join('p4');
  game.tick(1);
  assert.deepEqual([game.state().phase, game.state().number], ['answer', 2]);
  game.leave('p4');
  game.answers([0, 1]);
  game.until('result');
  game.tick(6);
  assert.equal(game.state().phase, 'final');
});

test('nobody comes to the pause, so the podium opens', t => {
  const game = setup(t);
  game.leave('p3');
  game.tick(20);
  assert.equal(game.state().phase, 'wait');
  game.tick(19);
  assert.equal(game.state().phase, 'wait');
  game.tick(1);
  assert.equal(game.state().phase, 'final');
  assert.deepEqual(game.host('crowdNext').status, 409);
});

test('the party goes on after everyone lost the network', t => {
  const game = setup(t);
  for (const id of game.ids()) game.online(id, false);
  assert.equal(game.state().deadlineInMs, 20000);
  game.tick(60);
  assert.equal(game.state().phase, 'final');
});

test('questions do not repeat before the deck ends, then the oldest return', t => {
  const game = setup(t);
  const asked = [];
  for (let second = 0; asked.length < 63 && second < 9000; second++) {
    const { phase, question, repeated, final, version } = game.state();
    if (phase === 'answer' && asked.at(-1)?.version !== version) {
      asked.push({ text: question.ru, repeated, version });
      game.answers([0, 1]);
    } else if (final?.done) {
      game.host('crowdNext');
      asked.at(-1).version = -1;
      continue;
    }
    game.tick(1);
  }
  const texts = asked.map(({ text }) => text);
  assert.equal(new Set(texts.slice(0, 60)).size, QUESTIONS.length);
  assert.deepEqual(texts.slice(60), texts.slice(0, 3));
  assert.deepEqual(asked.map(({ repeated }) => repeated).lastIndexOf(false), 59);
});

// две партии различаются только тем, кто из двух последних впереди: до развязки снимки обязаны совпасть
test('nothing before the reveal depends on the last two options', t => {
  t.mock.method(Math, 'random', () => 0);
  const play = (inner, answers) => {
    const game = setup(inner, 7);
    const replies = [];
    game.ids().forEach((id, index) => {
      replies.push(game.send('crowdPick', id, { step: 'answer', value: answers[index] }), game.send('crowdPick', id, { step: 'predict', value: index % 4 }));
      replies.push(game.send('crowdPick', id, { step: 'percent', value: 40 }), game.send('crowdPick', id, { step: 'empty', value: 0 }));
    });
    game.until('second');
    replies.push(game.send('crowdSecond', 'p0', { option: 1 }), game.send('crowdSecond', 'p1', { option: 0 }), game.send('crowdSecond', 'p6', { option: 3 }));
    game.until('reveal');
    const before = game.seen.filter(({ state }) => ['answer', 'drop', 'second'].includes(state.phase)).map(({ state, mine, scores }) => {
      const others = Object.fromEntries(Object.entries(mine).filter(([id]) => id !== 'p2'));
      return { state, mine: others, scores };
    });
    // до раскрытия первого и до очков счёт в общем снимке стоит на месте
    for (const { state, scores } of game.seen) if (state.phase === 'reveal' && state.step < 3) assert.deepEqual(scores, [0, 0, 0, 0, 0, 0, 0]);
    for (const { state, mine } of game.seen) if (state.phase === 'reveal' && state.step === 1) assert.ok(state.leaders === null && state.share === null && mine.p0.outcome === null);
    const text = JSON.stringify({ before, replies }).replace(UUID, 'id');
    inner.mock.timers.reset();
    return text;
  };
  assert.equal(play(t, [0, 0, 0, 1, 1, 2, 3]), play(t, [0, 0, 1, 1, 1, 2, 3]));
});

test('dropped numbers open one by one and the finalists keep the question order', t => {
  const game = setup(t, 7);
  game.answers([3, 3, 3, 1, 1, 2, 2]);
  game.until('drop');
  assert.deepEqual(game.state().open, { 0: 0 });
  assert.equal(game.state().finalists, null);
  game.tick(1);
  assert.equal(Object.keys(game.state().open).length, 1);
  game.tick(1);
  assert.equal(Object.keys(game.state().open).length, 2);
  game.until('second');
  assert.ok(['1,3', '2,3'].includes(game.state().finalists.join()));
  assert.equal(JSON.stringify(game.state()).includes('leaders":['), false);
  assert.equal(game.state().result, null);
});

test('the private question is silent and answers only in the result', t => {
  const game = setup(t);
  const snapshots = game.seen.length;
  game.pick('p0', 'empty', 2);
  assert.equal(game.seen.length, snapshots);
  assert.equal(game.mine('p0').empty, 2);
  game.answers([0, 0, 1, 1]);
  game.until('reveal', 3);
  assert.deepEqual([game.mine('p0').emptyHit, game.mine('p0').emptyCount], [null, null]);
  game.until('result');
  assert.deepEqual([game.mine('p0').emptyHit, game.mine('p1').emptyHit, game.mine('p0').emptyCount], [true, null, 2]);
  assert.equal(game.score('p0'), 0);
});

// перебор всех раскладов: после каждой просьбы назвать себя сверяем, что зритель и любой участник
// знают о чужих ответах не больше, чем из одних чисел
for (const count of [4, 5]) {
  test(`names give nobody else away among ${count} players`, t => {
    const worlds = Array.from({ length: 4 ** count }, (_, code) => Array.from({ length: count }, (_, index) => Math.floor(code / 4 ** index) % 4));
    const tally = answers => [0, 1, 2, 3].map(option => answers.filter(answer => answer === option).length).join();
    const byCounts = Map.groupBy(worlds, tally);
    const answersOf = (known, who) => new Set(known.map(answers => answers[who])).size;
    let shown = 0;
    for (const world of worlds) {
      const game = setup(t, count);
      game.answers(world);
      game.host('crowdAdvance');
      game.until('result');
      for (const id of game.ids()) {
        game.send('crowdName', id, {});
        const named = game.state().result.names.map(person => [Number(person.id.slice(1)), person.option]);
        if (named.at(-1)?.[0] !== Number(id.slice(1))) continue;
        shown += 1;
        for (let viewer = -1; viewer < count; viewer++) {
          const before = byCounts.get(tally(world)).filter(answers => viewer < 0 || answers[viewer] === world[viewer]);
          const after = before.filter(answers => named.every(([who, option]) => answers[who] === option));
          for (let who = 0; who < count; who++) {
            if (who === viewer || named.some(([other]) => other === who)) continue;
            assert.ok(answersOf(after, who) > 1 || answersOf(before, who) === 1, `${world} viewer ${viewer} learns ${who}`);
          }
        }
      }
      game.crowd.stop();
      t.mock.timers.reset();
    }
    assert.ok(shown > 0);
  });
}

test('a refused name is a private answer', t => {
  const game = setup(t, 4);
  game.answers([0, 1, 2, 2]);
  game.until('result');
  for (const id of ['p0', 'p2', 'p1']) assert.deepEqual(game.send('crowdName', id, {}), { ok: true });
  assert.deepEqual(game.state().result.names.map(({ id, option }) => [id, option]), [['p2', 2]]);
  assert.deepEqual(game.ids().map(id => game.mine(id).naming), ['full', 'full', 'shown', 'can']);
});

test('no more than three names fit', t => {
  const game = setup(t, 9);
  game.answers([0, 0, 0, 0, 0, 1, 1, 1, null]);
  game.until('result');
  for (const id of game.ids().slice(0, 5)) game.send('crowdName', id, {});
  assert.equal(game.state().result.names.length, 3);
  assert.equal(game.mine('p8').naming, null);
});

test('the host adds time once, skips only what may be skipped, and late taps are fine', t => {
  const game = setup(t);
  game.answers([0, 0, 1, 2]);
  const old = { round: game.state().id, v: game.state().version };
  assert.equal(game.crowd.hostActions.crowdAdvance(old).ok, true);
  assert.equal(game.state().phase, 'drop');
  assert.equal(game.crowd.hostActions.crowdAdvance(old).ok, true);
  game.host('crowdAdvance');
  assert.deepEqual([game.state().phase, game.state().step], ['drop', 1]);
  game.until('second');
  game.host('crowdAdvance');
  game.host('crowdAdvance');
  assert.equal(game.state().phase, 'reveal');
  game.until('result');
  game.host('crowdMore');
  game.host('crowdMore');
  assert.deepEqual([game.state().deadlineInMs, game.state().result.canExtend], [21000, false]);
  game.host('crowdAdvance');
  assert.equal(game.state().number, 2);
});

test('surprise shares are counted once per player', t => {
  const game = setup(t);
  game.answers([0, 0, 1, 2]);
  game.until('result');
  for (const surprised of [true, false, true]) game.send('crowdSurprise', 'p0', { surprised });
  game.send('crowdSurprise', 'p1', { surprised: false });
  assert.deepEqual(game.state().result.surprise, { yes: 1, total: 2 });
});

test('a repeated request does not undo a newer choice, a late one is refused', t => {
  const game = setup(t);
  const first = { step: 'answer', value: 1, actionId: randomUUID() };
  game.send('crowdPick', 'p0', first);
  game.pick('p0', 'answer', 2);
  assert.deepEqual(game.send('crowdPick', 'p0', first), { ok: true });
  assert.equal(game.mine('p0').answer, 2);
  const late = { ...first, actionId: randomUUID(), v: game.state().version };
  game.answers([0, 0, 1, 1]);
  game.until('drop');
  assert.equal(game.send('crowdPick', 'p0', late).status, 409);
  assert.equal(game.send('crowdPick', 'stranger', late).status, 403);
  assert.equal(game.send('crowdPick', undefined, late).status, 403);
});

test('any json in any field is refused without breaking the party', t => {
  const game = setup(t);
  const junk = [null, undefined, {}, [], [0], [[]], { toString: 1 }, '', 'x'.repeat(9000), '__proto__', 'constructor', 'answer', -1, 1.5, 4, 1e99, true, { value: 0 }];
  const poke = () => {
    for (const value of junk) {
      for (const field of ['round', 'v', 'actionId', 'step', 'value', 'option', 'surprised']) {
        for (const action of Object.keys(game.crowd.playerActions)) {
          for (const id of ['p0', undefined]) assert.equal(typeof game.send(action, id, { step: 'answer', value: 0, option: 0, surprised: true, [field]: value }), 'object');
        }
        if (['round', 'v'].includes(field)) for (const action of Object.keys(game.crowd.hostActions)) assert.equal(game.host(action, { [field]: value }).ok, true);
      }
      for (const step of ['answer', 'predict', 'percent', 'risk', 'empty']) game.send('crowdPick', 'p1', { step, value });
    }
  };
  for (const phase of ['answer', 'drop', 'second', 'reveal', 'result']) {
    game.until(phase);
    poke();
    if (phase === 'answer') {
      assert.equal(game.mine('p1').answer, null);
      assert.equal(game.mine('p1').percent, null);
      game.answers([0, 0, 1, 2]);
    }
  }
  game.nextRound();
});

test('stop leaves no timers in any phase', t => {
  for (const phase of ['answer', 'drop', 'second', 'reveal', 'result', 'final', 'wait']) {
    const game = setup(t);
    if (phase === 'wait') game.leave('p3');
    else if (phase === 'final') game.players.get('p0').score = 100;
    else game.answers([0, 0, 1, 2]);
    if (phase === 'final') {
      for (let second = 0; second < 60 && game.state().phase !== 'final'; second++) game.tick(1);
    } else game.until(phase);
    game.crowd.stop();
    const { length } = game.seen;
    game.tick(60);
    assert.equal(game.seen.length, length, phase);
    assert.equal(game.state(), null);
    t.mock.timers.reset();
  }
});
