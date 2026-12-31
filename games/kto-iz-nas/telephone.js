const { randomUUID } = require('crypto');

const PROMPTS = [
  { ru: 'Пингвин сушит варежки феном', en: 'A penguin blow-dries its mittens', kk: 'Пингвин биялайларын фенмен кептіріп жатыр' },
  { ru: 'Краб выгуливает чайник на поводке', en: 'A crab walks a kettle on a leash', kk: 'Шаян шәйнекті қарғыбаумен серуендетіп жүр' },
  { ru: 'Почтальон вручает письмо снеговику', en: 'A mail carrier hands a snowman a letter', kk: 'Пошташы аққалаға хат беріп жатыр' },
  { ru: 'Дворник метёт луну шваброй', en: 'A street sweeper sweeps the moon with a mop', kk: 'Аула сыпырушы айды еден жуғышпен сыпырып жүр' },
  { ru: 'Улитка везёт торт на самокате', en: 'A snail carries a cake on a scooter', kk: 'Ұлу самокатпен торт алып бара жатыр' },
];
const FRAME_MS = { prompt: 2000, step: 3000, compare: 8000, between: 1500 };
function shuffle(items) {
  for (let index = items.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [items[index], items[other]] = [items[other], items[index]];
  }
  return items;
}
function clean(text) {
  if (typeof text !== 'string') return null;
  const value = text.replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim();
  return value && value.length <= 90 && !/[<>]/.test(value) ? value : null;
}
function validDrawing(paths) {
  return Array.isArray(paths) && paths.length > 0 && paths.length <= 24 && paths.every(path =>
    Array.isArray(path) && path.length >= 2 && path.length <= 90 && path.every(point =>
      Array.isArray(point) && point.length === 2 && point.every(value => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1))) &&
    paths.reduce((sum, path) => sum + path.length, 0) <= 800;
}
function createTelephone({ players, changed }) {
  let round = null;
  let number = 0;
  let deck = [];
  const error = (message, status = 409) => ({ error: message, status });
  function stop() {
    if (!round) return;
    clearTimeout(round.timer);
    for (const chain of round.chains) clearTimeout(chain.timer);
    round = null;
  }
  function deal(previous) {
    if (!deck.length) {
      deck = shuffle([...PROMPTS]);
      if (deck.at(-1) === previous) [deck[0], deck[deck.length - 1]] = [deck.at(-1), deck[0]];
    }
    return deck.pop();
  }
  function arm(chain) {
    clearTimeout(chain.timer);
    const stepMs = chain.step % 2 ? 12000 : 20000;
    chain.endsAt = Date.now() + stepMs;
    const id = round.id, step = chain.step;
    chain.timer = setTimeout(() => {
      if (round?.id !== id || chain.step !== step || round.phase !== 'play') return;
      advanceChain(chain, null, 'expired');
      publishAdvance();
    }, stepMs);
  }
  const connected = () => [...players.values()].filter(player => player.online);
  function availability(count = connected().length) {
    const min = 3, max = 10;
    const missing = Math.max(0, min - count);
    const reason = missing ? 'playersNeed' : count > max ? 'playersLimit' : null;
    return { count, min, max, missing, reason };
  }
  function start() {
    const shuffled = connected();
    const capacity = availability(shuffled.length);
    if (capacity.reason) return { ...error('Для «Телефона без слов» нужно 3–10 игроков на связи'), ...capacity };
    const previous = round?.chains.flatMap(chain => chain.people);
    stop();
    shuffle(shuffled);
    if (previous?.length === shuffled.length && shuffled.every((person, index) => person.id === previous[index].id)) {
      shuffled.push(shuffled.shift());
    }
    const split = Math.ceil(shuffled.length / 2);
    const groups = shuffled.length === 3 ? [shuffled] : [shuffled.slice(0, split), shuffled.slice(split)];
    const prompts = [deal()];
    if (groups.length > 1) prompts.push(deal(prompts[0]));
    const chains = groups.map((group, index) => ({
      id: randomUUID(), prompt: prompts[index],
      people: group.map(({ id, name, color, avatar }) => ({ id, name, color, avatar })),
      steps: [], step: 0, version: 1, endsAt: 0, timer: null,
    }));
    const id = randomUUID();
    round = { id, number: ++number, phase: 'intro', version: 1, chains, actions: new Map(), endsAt: Date.now() + 4000 };
    round.timer = setTimeout(() => {
      if (round?.id !== id) return;
      round.phase = 'play';
      round.lastHandoff = Date.now();
      round.version += 1;
      for (const chain of chains) arm(chain);
      changed();
    }, 4000);
    changed();
    return { ok: true };
  }
  function advanceChain(chain, contribution, outcome = contribution === null ? 'skipped' : 'accepted') {
    clearTimeout(chain.timer);
    const person = chain.people[chain.step];
    chain.steps.push({ kind: chain.step % 2 ? 'text' : 'draw', by: person.name, author: person, content: contribution, outcome });
    chain.step += 1;
    chain.version += 1;
    if (chain.step < chain.people.length) arm(chain);
    else chain.endsAt = 0;
  }
  function showFrame(kind, chain, opened) {
    round.phase = 'reveal';
    round.frame = { kind, chain, opened };
    round.reactions = kind === 'step' ? new Set() : null;
    const duration = FRAME_MS[kind];
    round.endsAt = Date.now() + duration;
    const { id, version } = round;
    round.timer = setTimeout(() => advanceFrame(id, version), duration);
  }
  function advanceFrame(id, version) {
    if (round?.id !== id || round.version !== version || round.phase !== 'reveal') return error('Экран устарел');
    clearTimeout(round.timer);
    const { kind, chain, opened } = round.frame;
    round.version += 1;
    if (kind === 'between') showFrame('prompt', chain + 1, 0);
    else if (kind === 'compare') {
      if (chain < round.chains.length - 1) showFrame('between', chain, opened);
      else round.phase = 'result';
    } else if (opened < round.chains[chain].steps.length) showFrame('step', chain, opened + 1);
    else showFrame('compare', chain, opened);
    changed();
    return { ok: true };
  }
  function publishAdvance() {
    round.lastHandoff = Date.now();
    round.version += 1;
    if (round.chains.every(chain => chain.step >= chain.people.length)) showFrame('prompt', 0, 0);
    changed();
  }
  const playerActions = {
    telephoneReact(id, body) {
      if (!players.has(id)) return error('Сначала войди в комнату', 403);
      if (round?.phase !== 'reveal' || round.frame.kind !== 'step' ||
          round.id !== body.round || round.version !== body.v) return error('Экран устарел');
      if (!round.reactions.has(id)) {
        round.reactions.add(id);
        changed();
      }
      return { ok: true };
    },
    telephoneSubmit(id, body) {
      if (!round || round.id !== body.round) return error('Раунд изменился');
      const chain = round.chains.find(item => item.id === body.chain);
      if (!chain) return error('Нет такой цепочки', 400);
      if (!/^[a-f0-9-]{32,36}$/.test(body.actionId ?? '')) return error('Некорректный запрос', 400);
      const key = `${id}:${body.actionId}`;
      if (round.actions.has(key)) return round.actions.get(key);
      if (round.phase !== 'play') return error('Раунд изменился');
      if (chain.people[chain.step]?.id !== id) return error('Сейчас ход другого игрока', 403);
      if (body.v !== chain.version || Date.now() >= chain.endsAt) return error('Время хода вышло');
      const content = body.skip === true ? null : chain.step % 2 ? clean(body.text) : validDrawing(body.paths) ? body.paths : null;
      if (body.skip !== true && !content) return error('Добавь рисунок или короткое описание', 400);
      const result = { ok: true };
      round.actions.set(key, result);
      advanceChain(chain, content);
      publishAdvance();
      return result;
    },
  };
  const hostActions = {
    telephoneAdvance(body) {
      if (!round || round.id !== body.round || round.version !== body.v) return error('Экран устарел');
      if (round.phase === 'play') {
        const active = round.chains.filter(chain => chain.step < chain.people.length);
        const now = Date.now();
        if (active.some(chain => chain.endsAt <= now)) return error('Экран устарел');
        for (const chain of active) advanceChain(chain, null);
        publishAdvance();
      } else if (round.phase === 'reveal') {
        return advanceFrame(body.round, body.v);
      } else return error('Сейчас переход недоступен');
      return { ok: true };
    },
    telephoneNext(body) {
      if (!round || round.id !== body.round || round.version !== body.v || round.phase !== 'result') return error('Сначала закончи раунд');
      return start();
    },
  };
  function publicState() {
    if (!round) return null;
    const { phase, frame } = round;
    const now = Date.now();
    const remainingMs = Math.max(0, round.endsAt - now);
    return { id: round.id, number: round.number, phase, version: round.version,
      remainingMs: phase === 'intro' ? remainingMs : undefined,
      idleMs: phase === 'play' ? now - round.lastHandoff : undefined,
      frame: phase === 'reveal' ? { ...frame, remainingMs, reactionCount: round.reactions?.size } : undefined,
      replay: phase === 'result' ? availability() : undefined,
      chains: round.chains.map((chain, index) => {
        const fullyOpen = phase === 'result' || (phase === 'reveal' && index < frame.chain);
        const activeFrame = phase === 'reveal' && index === frame.chain;
        let reveal = null;
        if (fullyOpen || activeFrame) {
          reveal = { prompt: chain.prompt, steps: fullyOpen ? chain.steps : chain.steps.slice(0, frame.opened) };
          if (fullyOpen || ['compare', 'between'].includes(frame.kind)) {
            const last = chain.steps.findLastIndex(step => step.content !== null);
            reveal.comparison = { last, fallback: last !== chain.steps.length - 1 };
          }
        }
        return { id: chain.id, index, done: chain.step, total: chain.people.length,
          remainingMs: Math.max(0, chain.endsAt - now),
          queue: phase === 'intro' || phase === 'play' ? chain.people : undefined, reveal };
      }) };
  }
  function privateState(id) {
    if (!round || !id) return null;
    const reacted = round.reactions?.has(id);
    const chain = round.chains.find(item => item.people.some(person => person.id === id));
    if (!chain) return { audience: true, reacted };
    const position = chain.people.findIndex(person => person.id === id);
    const current = round.phase === 'play' && position === chain.step;
    const previous = current ? chain.steps.at(-1) : null;
    return { audience: false, reacted, chain: chain.id, turn: current, done: position < chain.step,
      predecessor: chain.people[position - 1]?.name ?? null, outcome: chain.steps[position]?.outcome ?? null,
      step: chain.step, v: chain.version, kind: current ? chain.step % 2 ? 'text' : 'draw' : null,
      previous: current ? previous ? { kind: previous.kind, content: previous.content } : { kind: 'text', content: chain.prompt } : null };
  }
  return { availability, versioned: true, start, stop, playerActions, hostActions, publicState, privateState };
}
module.exports = { createTelephone, clean, validDrawing };
