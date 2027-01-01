const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { test } = require('node:test');
const { createQuiz, pickNumbers, SECONDS } = require('../quiz');
const { QUESTIONS } = require('../quiz-questions');

const [GUESS, THINK, SURE] = [0, 1, 2];
const TV = { pid: null };

function setup(t, count = 3, { tv = false } = {}) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1000 });
  const players = new Map();
  const seen = [];
  const room = { tv, final: false };
  const snapshot = () => {
    const state = quiz.publicState();
    const mine = Object.fromEntries([...players.keys()].map(id => [id, quiz.privateState(id)]));
    if (room.tv) quiz.hostState(TV);
    return { state, mine };
  };
  const quiz = createQuiz({
    players,
    changed: () => { seen.push(JSON.parse(JSON.stringify({ ...snapshot(), scores: [...players.values()].map(player => player.score) }))); },
    toFinal: () => { room.final = true; },
  });
  const join = (id, online = true) => { players.set(id, { id, online, score: 0 }); };
  for (let index = 0; index < count; index++) join(`p${index}`);
  const state = () => quiz.publicState();
  const mine = id => quiz.privateState(id);
  const send = (action, id, body) => quiz.playerActions[action](id, { round: state().id, v: state().version, actionId: randomUUID(), ...body });
  return {
    quiz, players, seen, room, join, state, mine, send,
    question: () => QUESTIONS.find(question => question.text.ru === state().question.text.ru),
    submit: (id, answer, confidence) => send('quizSubmit', id, { answer, confidence }),
    host: (action, body) => quiz.hostActions[action]({ round: state().id, v: state().version, ...body }),
    // по секунде, иначе цепочка таймеров внутри одного шага отсчитывается от его конца
    tick: seconds => {
      if (!seconds) t.mock.timers.tick(0);
      for (let step = 0; step < seconds; step++) t.mock.timers.tick(1000);
    },
    score: id => players.get(id).score,
    wrong() { return this.question().answer === 0 ? 1 : 0; },
    // досматривает текущий вопрос и открывает следующий
    ask(number) {
      for (let step = 0; step < 200 && !(state().number === number && ['answer', 'number'].includes(state().phase)); step++) this.tick(1);
      assert.equal(state().number, number);
    },
    reveal() {
      for (let step = 0; step < 80 && !state().result; step++) this.tick(1);
      assert.ok(state().result);
    },
    toBet() {
      for (let step = 0; step < 40 && state().phase === 'number'; step++) this.tick(1);
    },
  };
}

test('a silent party takes 364 seconds without bets and ends on its own', t => {
  const game = setup(t);
  assert.equal(game.quiz.start().ok, true);
  const phases = [];
  let seconds = 0;
  for (; !game.room.final && seconds < 600; seconds++) {
    const { phase, number } = game.state();
    if (phases.at(-1) !== `${phase}${number}`) phases.push(`${phase}${number}`);
    game.tick(1);
  }
  // без чисел обе ставки пропущены
  assert.equal(seconds, 364 - 2 * SECONDS.bet);
  assert.equal(phases.filter(phase => phase.startsWith('table')).join(), 'table4');
  assert.ok(phases.includes('number4') && phases.includes('number8'));
  assert.equal(game.state().phase, 'over');
  assert.deepEqual(['p0', 'p1', 'p2'].map(game.score), [200, 200, 200]);
});

for (const count of [2, 5, 20]) {
  test(`${count} players reach the podium`, t => {
    const game = setup(t, count);
    game.quiz.start();
    for (let seconds = 0; seconds < 400 && game.state().phase !== 'final'; seconds++) {
      const { phase, closing } = game.state();
      if (!closing) for (const [index, id] of [...game.players.keys()].entries()) {
        if (phase === 'answer') game.submit(id, index % 2, index % 3);
        if (phase === 'number') game.submit(id, index * 7);
        if (phase === 'bet') {
          assert.ok(game.state().numbers.length <= Math.min(5, count));
          game.submit(id, index % game.state().numbers.length, index % 3);
        }
      }
      game.tick(1);
    }
    assert.equal(game.state().phase, 'final');
    assert.deepEqual(game.state().final.places, []);
    game.tick(SECONDS.final - 1);
    assert.equal(game.state().final.places[0].place, 1);
    game.tick(1);
    assert.equal(game.room.final, true);
  });
}

test('scores follow the order penalty, zero, author bonus', t => {
  const game = setup(t, 3);
  game.quiz.start();
  game.ask(1);
  game.submit('p0', game.wrong(), SURE);
  game.submit('p1', game.question().answer, THINK);
  game.reveal();
  assert.deepEqual(['p0', 'p1', 'p2'].map(game.score), [0, 300, 200]);

  game.ask(4);
  const near = game.question().answer;
  game.submit('p0', near);
  game.submit('p1', near + 50);
  game.submit('p2', near);
  game.toBet();
  assert.deepEqual(game.state().numbers, [near, near + 50]);
  game.submit('p0', 1, THINK);
  game.join('late');
  game.state();
  game.reveal();
  // штраф упёрся в ноль раньше премии, автор без ставки тоже её получил
  assert.deepEqual(['p0', 'p1', 'p2', 'late'].map(game.score), [100, 300, 300, 0]);

  game.ask(8);
  const last = game.question().answer;
  game.submit('p1', last + 50);
  game.submit('p2', last);
  game.toBet();
  assert.deepEqual(game.state().stakes, [{ win: 100, lose: 0 }, { win: 200, lose: 100 }, { win: 400, lose: 400 }]);
  game.submit('p1', 0, SURE);
  game.submit('p2', 1, SURE);
  game.submit('late', 0, GUESS);
  game.reveal();
  assert.deepEqual(['p0', 'p1', 'p2', 'late'].map(game.score), [100, 700, 100, 100]);
  game.tick(SECONDS.result);
  assert.deepEqual(game.state().final.steps, [2, 1, 'intuition']);
  game.tick(SECONDS.finalStep);
  assert.deepEqual(game.state().final.places.map(({ place }) => place), [2, 2, 2]);
  assert.equal(game.mine('p1').place, null);
  game.tick(SECONDS.finalStep);
  assert.equal(game.mine('p1').place, 1);
  game.tick(SECONDS.finalStep);
  assert.deepEqual(game.state().final.intuition, { count: 2, ids: ['p2'] });
});

test('an option without a stake counts as a guess', t => {
  const game = setup(t, 2);
  game.quiz.start();
  game.ask(1);
  game.submit('p0', game.question().answer);
  game.submit('p1', game.wrong());
  game.tick(SECONDS.close + SECONDS.suspense);
  assert.equal(game.state().result, null);
  game.reveal();
  assert.deepEqual(['p0', 'p1'].map(game.score), [250, 200]);
});

test('no snapshot tells the answer, points or other choices before the reveal', t => {
  const game = setup(t, 3);
  game.quiz.start();
  game.ask(1);
  game.submit('p0', game.question().answer, SURE);
  game.submit('p1', game.wrong(), SURE);
  game.reveal();
  game.ask(4);
  game.submit('p0', 11);
  game.submit('p1', 987654);
  game.toBet();
  game.submit('p0', 0, SURE);
  game.submit('p1', 1, THINK);
  game.reveal();
  let score = null;
  let hidden = 0;
  for (const { state, mine, scores } of game.seen) {
    if (!['answer', 'number', 'bet', 'result'].includes(state.phase) || state.result) {
      score = scores;
      continue;
    }
    hidden += 1;
    assert.deepEqual(scores, score);
    assert.deepEqual(Object.keys(state.question).sort(), ['kind', 'options', 'text', 'unit']);
    assert.equal(state.result, null);
    for (const [id, own] of Object.entries(mine)) {
      for (const key of ['outcome', 'place', 'history']) assert.equal(own[key], null);
      assert.equal(own.score, score[Object.keys(mine).indexOf(id)]);
    }
    if (state.phase === 'number') assert.ok(!JSON.stringify([state, mine.p0]).includes('987654'));
    assert.ok(!/p[0-2]/.test(JSON.stringify(state)));
  }
  assert.ok(hidden > 8);
});

test('everyone ready closes the step in four seconds and a choice can still change', t => {
  const game = setup(t, 2);
  game.quiz.start();
  game.ask(1);
  const right = game.question().answer;
  game.submit('p0', right, SURE);
  game.submit('p1', right);
  assert.equal(game.state().closing, false);
  game.submit('p1', right, THINK);
  assert.equal(game.state().closing, true);
  game.tick(3);
  assert.equal(game.submit('p0', game.wrong(), THINK).ok, true);
  game.tick(1);
  assert.equal(game.state().phase, 'result');
  assert.ok(game.submit('p0', right, SURE).error);
  game.tick(SECONDS.suspense);
  assert.deepEqual(['p0', 'p1'].map(game.score), [150, 300]);
});

test('a guess sent by the ready button closes the step', t => {
  const game = setup(t, 2);
  game.quiz.start();
  for (const number of [1, 4]) {
    game.ask(number);
    if (number === 4) {
      game.submit('p0', 1);
      game.submit('p1', 2);
      game.toBet();
    }
    game.submit('p0', 0, SURE);
    game.submit('p1', 0);
    assert.equal(game.state().closing, false);
    game.submit('p1', 0, GUESS);
    assert.equal(game.state().closing, true);
  }
});

test('the answer counter and its total count the same players', t => {
  const game = setup(t, 3);
  game.quiz.start();
  game.ask(1);
  for (const id of ['p0', 'p1']) {
    game.submit(id, 0, GUESS);
    game.players.get(id).online = false;
  }
  assert.deepEqual([game.state().answered, game.state().eligible], [0, 1]);
  game.players.get('p1').online = true;
  assert.deepEqual([game.state().answered, game.state().eligible], [1, 2]);
});

test('a second press on the old screen is silent and moves nothing', t => {
  const game = setup(t, 2);
  game.quiz.start();
  game.ask(1);
  const old = { round: game.state().id, v: game.state().version };
  for (let press = 0; press < 2; press++) assert.deepEqual(game.quiz.hostActions.quizAdvance(old), { ok: true });
  assert.equal(game.state().result, null);
  assert.deepEqual(game.host('quizAdvance'), { ok: true });
  assert.equal(game.state().result, null);
});

test('a player who dropped out is not waited for and keeps the answer and the score', t => {
  const game = setup(t, 3);
  game.quiz.start();
  game.ask(1);
  game.submit('p0', game.question().answer, THINK);
  game.submit('p1', game.question().answer, THINK);
  for (const id of ['p0', 'p2']) game.players.get(id).online = false;
  game.quiz.presenceChanged();
  assert.equal(game.state().closing, true);
  game.players.get('p2').online = true;
  game.reveal();
  assert.equal(game.score('p0'), 300);
  assert.equal(game.mine('p0').outcome.points, 100);
});

test('repeated and broken requests change nothing', t => {
  const game = setup(t, 2);
  game.quiz.start();
  game.ask(1);
  const { id: round, version: v } = game.state();
  const body = { round, v, answer: 0, confidence: SURE, actionId: randomUUID() };
  const { quizSubmit } = game.quiz.playerActions;
  assert.equal(quizSubmit('p0', body).ok, true);
  assert.equal(quizSubmit('p0', body).ok, true);
  assert.equal(game.state().answered, 1);
  for (const wrong of [{ answer: 9 }, { answer: '0' }, { confidence: 3 }, { v: v - 1 }, { round: 'old' }, { actionId: 'x' }]) {
    assert.ok(quizSubmit('p1', { ...body, actionId: randomUUID(), ...wrong }).error);
  }
  assert.ok(quizSubmit(undefined, body).error);
  game.ask(4);
  for (const answer of [null, '', -1, 1.5, 1000000000]) assert.ok(game.submit('p0', answer).error);
  assert.equal(game.submit('p0', 999999999).ok, true);
});

for (const { name, answers, scores } of [
  { name: 'equal numbers pay both authors', answers: [7, 7], scores: [300, 300] },
  { name: 'a lone number pays its author', answers: [7], scores: [300, 200] },
  { name: 'no numbers pay nobody', answers: [], scores: [200, 200] },
]) {
  test(`${name} and skip the bets, in the last question too`, t => {
    const game = setup(t, 2);
    game.quiz.start();
    for (const number of [4, 8]) {
      game.ask(number);
      const before = ['p0', 'p1'].map(game.score);
      answers.forEach((answer, player) => game.submit(`p${player}`, answer));
      game.toBet();
      assert.equal(game.state().phase, 'result');
      game.reveal();
      assert.deepEqual(['p0', 'p1'].map((id, index) => game.score(id) - before[index]), scores.map(score => score - 200));
    }
  });
}

test('two numbers at the same distance both win', t => {
  const game = setup(t, 2);
  game.quiz.start();
  game.ask(4);
  const { answer } = game.question();
  game.submit('p0', answer - 1);
  game.submit('p1', answer + 1);
  game.toBet();
  game.submit('p0', 0, THINK);
  game.submit('p1', 1, THINK);
  game.reveal();
  assert.deepEqual(['p0', 'p1'].map(game.score), [400, 400]);
});

test('five numbers keep the closest ones and spread the rest', () => {
  assert.deepEqual(pickNumbers([1, 2, 3, 4, 5, 6, 7, 8, 9, 100], 100), [1, 4, 6, 9, 100]);
  assert.deepEqual(pickNumbers([10, 20, 30, 40, 49, 51, 60, 70, 51], 50), [10, 40, 49, 51, 70]);
  assert.deepEqual(pickNumbers([5, 5, 3], 9), [3, 5]);
});

test('forecasts about the room are compared at the reveal', t => {
  const game = setup(t, 2);
  game.quiz.start();
  game.ask(1);
  game.submit('p0', game.question().answer, GUESS);
  assert.equal(game.send('quizGuess', 'p0', { guess: 3 }).ok, true);
  assert.equal(game.send('quizGuess', 'p1', { guess: 0 }).ok, true);
  assert.ok(game.send('quizGuess', 'p1', { guess: 4 }).error);
  game.reveal();
  assert.deepEqual(game.mine('p0').outcome.forecasts, [{ step: 'answer', hit: true }]);
  assert.deepEqual(game.mine('p1').outcome.forecasts, [{ step: 'answer', hit: false }]);
});

test('a cancelled question returns scores, forecasts and instinct', t => {
  const game = setup(t, 2);
  game.quiz.start();
  game.ask(1);
  assert.ok(game.host('quizVoid').error);
  game.submit('p0', game.wrong(), SURE);
  game.reveal();
  assert.equal(game.score('p0'), 0);
  assert.equal(game.host('quizVoid').ok, true);
  assert.equal(game.score('p0'), 200);
  assert.equal(game.host('quizVoid').ok, true);
  assert.equal(game.score('p0'), 200);
  game.ask(4);
  game.submit('p1', game.question().answer);
  game.send('quizGuess', 'p1', { guess: 1 });
  game.reveal();
  assert.equal(game.score('p1'), 300);
  game.join('late');
  game.state();
  game.host('quizVoid');
  assert.deepEqual(['p0', 'p1', 'late'].map(game.score), [200, 200, 200]);
  assert.deepEqual(game.mine('p1').outcome.forecasts, []);
  for (let step = 0; step < 300 && !game.room.final; step++) game.tick(1);
  assert.deepEqual(game.state().final.intuition, { count: 0, ids: [] });
});

test('a latecomer starts from the lowest score, practises, then plays', t => {
  const game = setup(t, 2);
  game.quiz.start();
  game.ask(2);
  game.submit('p0', game.wrong(), THINK);
  const current = game.question().text;
  game.reveal();
  game.join('late');
  game.state();
  assert.equal(game.score('late'), 150);
  assert.ok(game.mine('late').practice);
  assert.notDeepEqual(game.mine('late').practice.text, current);
  assert.deepEqual([game.mine('late').late, game.mine('late').outcome], [true, null]);
  assert.equal(game.mine('p0').practice, null);
  game.ask(3);
  assert.equal(game.mine('late').practice, null);
  assert.equal(game.submit('late', 0, GUESS).ok, true);
  while (game.state().phase !== 'final') game.tick(1);
  assert.equal(game.mine('late').history.length, 6);
  game.join('last');
  game.state();
  assert.equal(game.mine('last').joined, false);
  assert.ok(game.mine('last').practice);
  assert.equal(game.quiz.played('last'), false);
});

test('a guest who came between the close and the reveal gets no outcome', t => {
  const game = setup(t, 2);
  game.quiz.start();
  game.ask(1);
  game.tick(SECONDS.answer);
  game.join('late');
  game.state();
  game.reveal();
  assert.deepEqual([game.mine('late').late, game.mine('late').outcome, game.mine('late').practice], [true, null, null]);
  assert.equal(game.mine('p0').outcome.points, 0);
  assert.equal(game.host('quizVoid').ok, true);
  assert.equal(game.score('late'), 200);
});

test('one player left finishes the question and goes to the podium', t => {
  const game = setup(t, 2);
  game.quiz.start();
  game.ask(1);
  game.players.delete('p1');
  game.quiz.presenceChanged('p1');
  game.reveal();
  game.tick(SECONDS.result);
  assert.equal(game.state().phase, 'final');
});

test('all zero scores give no podium', t => {
  const game = setup(t, 2);
  game.quiz.start();
  game.ask(1);
  for (const id of ['p0', 'p1']) game.submit(id, game.wrong(), SURE);
  while (game.state().phase !== 'final') game.tick(1);
  assert.deepEqual(game.state().final.steps, ['intuition']);
  assert.equal(game.state().final.scored, false);
  game.tick(SECONDS.finalStep);
  assert.deepEqual(game.state().final.places, []);
});

test('the party waits for a lost tv after the answer, a reload does not hold it', t => {
  const game = setup(t, 2, { tv: true });
  game.quiz.start();
  game.ask(1);
  game.room.tv = false;
  game.reveal();
  game.tick(SECONDS.result);
  assert.equal(game.state().paused, 'tv');
  game.tick(60);
  assert.equal(game.state().number, 1);
  game.quiz.hostState({ pid: 'phone' });
  game.tick(1);
  assert.equal(game.state().paused, 'tv');
  game.room.tv = true;
  game.quiz.hostState(TV);
  game.tick(0);
  assert.equal(game.state().paused, null);
  assert.ok(game.state().result);
  game.tick(SECONDS.tvBack - 1);
  assert.equal(game.state().number, 1);
  game.tick(1);
  assert.equal(game.state().number, 2);

  game.room.tv = false;
  game.tick(1);
  game.room.tv = true;
  game.ask(3);
  game.room.tv = false;
  game.reveal();
  game.tick(SECONDS.result + SECONDS.tvWait);
  assert.equal(game.state().phase, 'final');
});

test('the host pause holds the time left and ends without the host', t => {
  const game = setup(t, 2, { tv: true });
  game.quiz.start();
  game.ask(1);
  assert.ok(game.host('quizPause', { paused: true }).error);
  game.reveal();
  game.tick(3);
  game.host('quizPause', { paused: true });
  game.tick(SECONDS.tvWait * 3);
  assert.equal(game.state().phase, 'result');
  game.host('quizPause', { paused: false });
  assert.equal(game.state().deadlineInMs, (SECONDS.result - 3) * 1000);
  game.host('quizPause', { paused: true });
  assert.equal(game.host('quizAdvance').ok, true);
  assert.equal(game.state().number, 2);
  game.reveal();
  game.host('quizPause', { paused: true });
  game.room.tv = false;
  game.tick(SECONDS.tvWait);
  assert.equal(game.state().phase, 'final');
});

test('questions do not repeat until the deck runs out, then the start is closed', t => {
  const game = setup(t, 2);
  const used = [];
  for (let party = 0; party < 6; party++) {
    game.room.final = false;
    assert.equal(game.quiz.unavailable(), null);
    assert.equal(game.quiz.start().ok, true);
    game.ask(1);
    if (party === 0) assert.equal(game.question().level, 1);
    for (let number = 1; number <= 8; number++) {
      game.ask(number);
      used.push(game.question().id);
    }
    while (!game.room.final) game.tick(1);
    game.quiz.stop();
  }
  assert.equal(new Set(used).size, 48);
  assert.equal(game.quiz.unavailable(), 'quizEmpty');
  assert.ok(game.quiz.start().error);
});

test('stop leaves nothing running in any phase', t => {
  const game = setup(t, 2);
  for (const phase of ['intro', 'answer', 'result', 'number', 'table', 'final']) {
    game.quiz.start();
    while (game.state().phase !== phase) game.tick(1);
    game.quiz.stop();
    const before = game.seen.length;
    game.tick(500);
    assert.equal(game.seen.length, before);
    assert.equal(game.state(), null);
  }
});
