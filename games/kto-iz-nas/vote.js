const QUESTIONS = require('./questions');

const VOTE_SECONDS = Number(process.env.VOTE_SECONDS) || 20;

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function createVote({ players, changed, toFinal }) {
  let game = freshGame();
  function freshGame() {
    return {
      phase: null,
      round: 0,
      totalRounds: 0,
      deck: shuffle([...QUESTIONS]),
      question: null,
      startedAt: 0,
      endsAt: 0,
      votes: new Map(), // voterId -> targetId
      voteTimes: new Map(),
      results: null,
      timer: null,
    };
  }
  let anonymous = false;

  function availability() {
    const count = players.size;
    const missing = Math.max(0, 2 - count);
    return { reason: missing ? 'playersNeed' : null, min: 2, max: null, count, missing };
  }

  function start({ totalRounds }) {
    for (const p of players.values()) { p.score = 0; p.timesPicked = 0; }
    game.totalRounds = totalRounds;
    startQuestion();
    return { ok: true };
  }

  function stop() {
    clearTimeout(game.timer);
    game = freshGame();
  }

  function startQuestion() {
    game.round += 1;
    if (game.deck.length === 0) game.deck = shuffle([...QUESTIONS]);
    game.question = game.deck.pop();
    game.votes = new Map();
    game.voteTimes = new Map();
    game.results = null;
    game.phase = 'question';
    game.startedAt = Date.now();
    game.endsAt = game.startedAt + VOTE_SECONDS * 1000;
    clearTimeout(game.timer);
    game.timer = setTimeout(reveal, VOTE_SECONDS * 1000 + 300);
  }

  function reveal() {
    if (game.phase !== 'question') return;
    clearTimeout(game.timer);
    const tally = new Map();
    for (const [voter, target] of game.votes) {
      if (!tally.has(target)) tally.set(target, []);
      tally.get(target).push(voter);
    }
    const max = Math.max(0, ...[...tally.values()].map(v => v.length));
    const winners = max > 0 ? [...tally].filter(([, v]) => v.length === max).map(([t]) => t) : [];
    const gained = {};
    for (const [voter, target] of game.votes) {
      if (winners.includes(target)) {
        const t = game.voteTimes.get(voter) ?? game.endsAt;
        const speed = Math.max(0, (game.endsAt - t) / (VOTE_SECONDS * 1000));
        gained[voter] = 500 + Math.round(500 * speed);
        const p = players.get(voter);
        if (p) p.score += gained[voter];
      }
    }
    for (const w of winners) { const p = players.get(w); if (p) p.timesPicked += 1; }
    const bars = [...tally]
      .map(([id, voters]) => ({ id, count: voters.length, voters: anonymous ? [] : voters }))
      .sort((a, b) => b.count - a.count);
    game.results = { bars, winners, gained, totalVotes: game.votes.size };
    game.phase = 'reveal';
    changed();
  }

  // ход двигает общая команда next, она уже закрыта ключом ведущего
  function advance({ phase, round }) {
    if (!game.phase) return players.size < 2 ? { ok: true } : null;
    if (phase !== undefined && (phase !== game.phase || round !== game.round)) return { ok: true };
    if (game.phase === 'question') reveal();
    else {
      if (game.round >= game.totalRounds) {
        game.phase = null;
        toFinal();
      } else startQuestion();
      changed();
    }
    return { ok: true };
  }

  function allOnlinePlayersVoted() {
    const online = [...players.values()].filter(p => p.online);
    return online.length > 0 && online.every(p => game.votes.has(p.id));
  }

  function maybeAllVoted() {
    if (game.phase !== 'question' || !allOnlinePlayersVoted()) return;
    const roundVotes = game.votes;
    setTimeout(() => {
      if (game.votes === roundVotes && allOnlinePlayersVoted()) reveal();
    }, 600);
  }

  const playerActions = {
    vote(voter, { target, round }) {
      if (game.phase !== 'question' || (round !== undefined && round !== game.round) || Date.now() >= game.endsAt) {
        return { error: 'Этот раунд уже закрыт для голосования' };
      }
      if (!voter || !players.has(target)) return { error: 'Нет такого игрока' };
      if (game.votes.has(voter)) return { error: 'Ты уже проголосовал' };
      game.votes.set(voter, target);
      game.voteTimes.set(voter, Date.now());
      changed();
      maybeAllVoted();
      return { ok: true };
    },
  };

  function progress() {
    if (!game.phase) return { round: game.round };
    return {
      phase: game.phase, round: game.round,
      remainingMs: game.phase === 'question' ? Math.max(0, game.endsAt - Date.now()) : 0,
    };
  }

  return {
    stateField: 'question', rootFields: true, durationMs: VOTE_SECONDS * 1000,
    availability, start, stop, advance, progress, playerActions, hostActions: {},
    configure(settings) { if (typeof settings.anonymous === 'boolean') anonymous = settings.anonymous; },
    presenceChanged(leftId) {
      if (leftId) game.votes.delete(leftId);
      maybeAllVoted();
    },
    hasVoted: id => game.votes.has(id),
    publicState: () => game.question, rootState: () => ({ results: game.results }), privateState: () => null,
  };
}

module.exports = { createVote };
