const fs = require('fs');
const path = require('path');
const { randomBytes, randomUUID } = require('crypto');

const MEDIA_TYPES = { '.svg': 'image/svg+xml', '.mp4': 'video/mp4' };
const LOCALES = ['ru', 'en'];
const SAMPLE_RATE = 16000;
const BYTES_PER_SECOND = SAMPLE_RATE * 2;
const TAKE_MAX_MS = 8000;
const TAKE_MIN_MS = 150;
const TAKE_TOLERANCE_MS = 150;
const TAKE_MAX_BYTES = 44 + Math.ceil(BYTES_PER_SECOND * (TAKE_MAX_MS + TAKE_TOLERANCE_MS) / 1000);
const TEXT_MAX = 80;
const ATTEMPTS_PER_ROUND = 6;
const UPLOAD_GAP_MS = 1000;
const ACTION_ID = /^[a-f0-9-]{32,36}$/;

function localized(value) {
  return Boolean(value) && LOCALES.every(locale => typeof value[locale] === 'string' && value[locale].trim());
}

function validateScene(scene, publicDir) {
  const problems = [];
  const fail = message => problems.push(message);
  if (!/^[a-z0-9-]{1,40}$/.test(scene.id ?? '')) fail('нет корректного id');
  if (!localized(scene.title)) fail('нет названия на всех языках');
  if (!localized(scene.tone)) fail('нет описания тона на всех языках');

  const asset = scene.asset ?? {};
  const duration = asset.durationMs;
  if (!Number.isInteger(duration) || duration < 5000 || duration > 30000) fail('длительность должна быть от 5 до 30 секунд');
  if (!asset.license) fail('не указана лицензия материала');
  let source = '';
  if (typeof asset.file !== 'string' || asset.file.includes('..') || !/^dub\/[a-z0-9-]+\.[a-z0-9]+$/.test(asset.file)) fail('некорректный путь материала');
  else if (MEDIA_TYPES[path.extname(asset.file)] !== asset.type) fail(`тип материала ${asset.type} не поддерживается`);
  else {
    try {
      if (asset.type === 'image/svg+xml') source = fs.readFileSync(path.join(publicDir, asset.file), 'utf8');
      else if (!fs.statSync(path.join(publicDir, asset.file)).isFile()) fail(`файл ${asset.file} не найден`);
    } catch { fail(`файл ${asset.file} не найден`); }
    if (source && !/^\s*<svg[\s>]/.test(source)) fail(`файл ${asset.file} не является SVG`);
  }

  const segments = Array.isArray(scene.segments) ? scene.segments : [];
  if (!segments.length) fail('нет визуальных сегментов');
  let cursor = 0;
  for (const [index, segment] of segments.entries()) {
    const label = `сегмент ${index + 1}`;
    if (!Number.isInteger(segment.startMs) || !Number.isInteger(segment.endMs) || segment.startMs >= segment.endMs) fail(`${label}: неверные границы`);
    else if (segment.startMs !== cursor) fail(`${label}: сегменты должны идти подряд без наложений`);
    cursor = segment.endMs;
    if (!localized(segment.alt)) fail(`${label}: нет текста раскадровки`);
    if (source && (!segment.frame || !source.includes(`id="${segment.frame}"`))) fail(`${label}: в материале нет кадра ${segment.frame}`);
  }
  if (segments.length && cursor !== duration) fail('сегменты не покрывают всю сцену');

  const slots = Array.isArray(scene.slots) ? scene.slots : [];
  if (slots.length < 1 || slots.length > 6) fail('в сцене должно быть от 1 до 6 реплик');
  if (!Number.isInteger(scene.gapMs) || scene.gapMs < 200) fail('пауза между репликами должна быть не короче 200 мс');
  const ids = new Set();
  let previousEnd = null;
  for (const [index, slot] of slots.entries()) {
    const label = `реплика ${index + 1}`;
    if (!/^[a-z0-9-]{1,40}$/.test(slot.id ?? '') || ids.has(slot.id)) fail(`${label}: нет уникального id`);
    ids.add(slot.id);
    const length = slot.endMs - slot.startMs;
    if (!Number.isInteger(slot.startMs) || !Number.isInteger(slot.endMs) || slot.startMs < 0 || slot.endMs > duration) fail(`${label}: выходит за пределы сцены`);
    else if (length < 1000 || length > TAKE_MAX_MS) fail(`${label}: длина должна быть от 1 до 8 секунд`);
    else if (previousEnd !== null && slot.startMs < previousEnd + scene.gapMs) fail(`${label}: накладывается на предыдущую или идёт без паузы`);
    previousEnd = slot.endMs;
    if (!localized(slot.role)) fail(`${label}: нет имени роли`);
    if (!localized(slot.cue)) fail(`${label}: нет подсказки`);
    if (!localized(slot.caption)) fail(`${label}: нет запасного титра`);
    if (slot.line !== undefined && !localized(slot.line)) fail(`${label}: готовая реплика не на всех языках`);
  }
  return problems;
}

function loadScenes(list, publicDir) {
  const seen = new Set();
  return list.map(scene => {
    const problems = validateScene(scene, publicDir);
    if (seen.has(scene.id)) problems.push('id сцены повторяется');
    seen.add(scene.id);
    return { ...scene, problems };
  });
}

// accepts only 16 kHz mono 16-bit pcm, so the format and the duration are checked from the bytes themselves
function parseWav(buffer, limitMs) {
  const bad = error => ({ error });
  if (buffer.length < 44 || buffer.toString('latin1', 0, 4) !== 'RIFF' || buffer.readUInt32LE(4) !== buffer.length - 8 || buffer.toString('latin1', 8, 12) !== 'WAVE') return bad('Запись повреждена');
  let offset = 12;
  let format = null;
  let dataBytes = null;
  while (offset + 8 <= buffer.length) {
    const id = buffer.toString('latin1', offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    const body = offset + 8;
    if (id === 'fmt ') {
      if (size < 16 || body + 16 > buffer.length) return bad('Запись повреждена');
      format = {
        code: buffer.readUInt16LE(body),
        channels: buffer.readUInt16LE(body + 2),
        rate: buffer.readUInt32LE(body + 4),
        byteRate: buffer.readUInt32LE(body + 8),
        blockAlign: buffer.readUInt16LE(body + 12),
        bits: buffer.readUInt16LE(body + 14),
      };
    } else if (id === 'data') {
      if (body + size !== buffer.length) return bad('Запись повреждена');
      dataBytes = size;
      break;
    }
    offset = body + size + (size % 2);
  }
  if (!format || dataBytes === null) return bad('Запись повреждена');
  if (format.code !== 1 || format.channels !== 1 || format.rate !== SAMPLE_RATE || format.byteRate !== BYTES_PER_SECOND || format.blockAlign !== 2 || format.bits !== 16 || dataBytes % 2) return bad('Формат записи не поддерживается');
  const durationMs = Math.round(dataBytes / BYTES_PER_SECOND * 1000);
  if (durationMs < TAKE_MIN_MS) return bad('Запись пустая');
  if (durationMs > limitMs + TAKE_TOLERANCE_MS) return bad('Запись длиннее реплики');
  return { durationMs };
}

function cleanText(value) {
  if (typeof value !== 'string') return { error: 'Напиши реплику' };
  const text = value.replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!text) return { error: 'Напиши реплику' };
  if (text.length > TEXT_MAX) return { error: `Реплика длиннее ${TEXT_MAX} знаков` };
  if (/[<>]/.test(text)) return { error: 'Убери угловые скобки из реплики' };
  return { text };
}

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

const seconds = (name, fallback) => (Number(process.env[name]) || fallback) * 1000;
// starting playtest values, not a tuned balance
const CONFIG = {
  introMs: seconds('DUB_INTRO_SECONDS', 8),
  slotMs: seconds('DUB_SLOT_SECONDS', 30),
  voteMs: seconds('DUB_VOTE_SECONDS', 20),
  handoffMs: seconds('DUB_HANDOFF_SECONDS', 4),
  extendMs: 10000,
  reopenMs: 15000,
  retakeMinMs: 5000,
  playLeadMs: 1500,
  roomBytes: 2 * 1024 * 1024,
};
const DECK = require('./dub-scenes');
const SCENES = loadScenes(DECK.CLIPS, path.join(__dirname, 'public'));
for (const scene of SCENES) {
  if (scene.problems.length) console.error(`\n  Сцена «${scene.id}» не пройдёт в игру:\n   - ${scene.problems.join('\n   - ')}`);
}
const SCENE_FILES = SCENES.filter(scene => !scene.problems.length).map(scene => scene.asset);

// запись с микрофона по одной реплике, включается настройкой dubMic
function createVoiceDub({ players, changed, toLobby, scenes = SCENES, config = CONFIG }) {
  let chosenScene = null;
  let round = null;
  let roundNumber = 0;
  let played = [];

  const slotLimit = slot => Math.min(TAKE_MAX_MS, slot.spec.endMs - slot.spec.startMs);
  const hasContent = slot => Boolean(slot.take || slot.text);
  const finished = slot => !['pending', 'open'].includes(slot.status);
  const usage = () => round ? round.slots.reduce((sum, slot) => sum + (slot.take?.data.length ?? 0), 0) : 0;
  const bump = () => { round.version += 1; };

  function refuse(error, status = 400) {
    return { error, status, phase: round?.phase ?? 'lobby', version: round?.version ?? 0 };
  }
  const stale = () => ({ ...refuse('Экран устарел. Показываем актуальный ход игры', 409), stale: true });

  function arm(at, callback) {
    clearTimeout(round.timer);
    const current = round;
    round.endsAt = at;
    round.totalMs = Math.max(0, at - Date.now());
    round.timer = setTimeout(() => { if (round === current) callback(); }, round.totalMs);
  }

  function disarm() {
    clearTimeout(round.timer);
    round.endsAt = 0;
    round.totalMs = 0;
  }

  function assign(slot, player) {
    slot.owner = player.id;
    slot.ownerName = player.name;
  }

  // only people who were present at the start and have no line yet can take over a line
  function substitute() {
    return [...round.participants].map(id => players.get(id))
      .find(player => player?.online && !round.slots.some(slot => slot.owner === player.id));
  }

  function nextScene() {
    const playable = scenes.filter(scene => !scene.problems.length);
    if (playable.every(scene => played.includes(scene.id))) played = [];
    return playable.find(scene => !played.includes(scene.id)) ?? null;
  }

  function start(sceneId) {
    const scene = sceneId ? scenes.find(candidate => candidate.id === sceneId) : nextScene();
    if (!scene) return refuse('Нет сцены, которую можно запустить');
    if (scene.problems.length) return refuse(`Сцена не запускается: ${scene.problems[0]}`);
    const present = shuffle([...players.values()].filter(player => player.online));
    if (present.length < 2) return refuse('Нужно 2+ игрока на связи');
    stop();
    const slots = scene.slots.map((spec, index) => ({
      spec, index, owner: null, ownerName: '', status: 'caption', take: null, text: null, hidden: false, deadline: 0,
    }));
    const voiced = shuffle(slots.map(slot => slot.index)).slice(0, present.length);
    voiced.forEach((index, order) => {
      assign(slots[index], present[order]);
      slots[index].status = 'pending';
    });
    round = {
      id: randomUUID(), number: ++roundNumber, version: 1, phase: 'intro', scene, slots,
      participants: new Set(present.map(player => player.id)),
      active: -1, handoff: false, extended: false, reopened: false,
      attempts: new Map(), lastUpload: new Map(), actions: new Map(), votes: new Map(),
      playback: null, result: null, endsAt: 0, totalMs: 0, timer: null,
    };
    played.push(scene.id);
    arm(Date.now() + config.introMs, openNext);
    changed();
    return { ok: true };
  }

  function stop() {
    if (!round) return;
    clearTimeout(round.timer);
    round = null;
  }

  function openNext() {
    round.handoff = false;
    const slot = round.slots.find(candidate => candidate.status === 'pending');
    if (!slot) return toReview();
    const owner = players.get(slot.owner);
    if (!owner?.online) {
      const player = substitute();
      if (player) assign(slot, player);
      else if (!owner) {
        slot.status = 'caption';
        slot.owner = null;
        return openNext();
      }
    }
    slot.status = 'open';
    slot.deadline = Date.now() + config.slotMs;
    round.phase = 'record';
    round.active = slot.index;
    arm(slot.deadline, () => settle(slot));
    bump();
    changed();
  }

  // content replaces what the slot held in one step, without content the slot keeps what was accepted before
  function settle(slot, content) {
    if (content) Object.assign(slot, content);
    else slot.status = slot.take ? 'voice' : slot.text ? 'text' : 'skipped';
    round.handoff = true;
    arm(Date.now() + config.handoffMs, openNext);
    bump();
    changed();
  }

  function toReview() {
    disarm();
    round.phase = 'review';
    round.active = -1;
    round.handoff = false;
    bump();
    changed();
  }

  const votable = () => round.slots.filter(slot => hasContent(slot) && !slot.hidden);

  function toVote() {
    if (votable().length < 2 || players.size < 2) return toResult();
    round.phase = 'vote';
    arm(Date.now() + config.voteMs, toResult);
    bump();
    changed();
  }

  function toResult() {
    disarm();
    const open = new Set(votable().map(slot => slot.spec.id));
    const counts = {};
    let abstained = 0;
    for (const target of round.votes.values()) {
      if (open.has(target)) counts[target] = (counts[target] ?? 0) + 1;
      else abstained += 1;
    }
    const top = Math.max(0, ...Object.values(counts));
    round.result = {
      counts,
      winners: top ? Object.keys(counts).filter(id => counts[id] === top) : [],
      totalVotes: Object.values(counts).reduce((sum, count) => sum + count, 0),
      abstained,
    };
    round.phase = 'result';
    bump();
    changed();
  }

  function everyoneVoted() {
    const online = [...players.values()].filter(player => player.online);
    return online.length > 0 && online.every(player => round.votes.has(player.id));
  }

  function maybeAllVoted() {
    if (round?.phase !== 'vote' || !everyoneVoted()) return;
    const current = round;
    setTimeout(() => {
      if (round === current && round.phase === 'vote' && everyoneVoted()) toResult();
    }, 600);
  }

  function remember(playerId, actionId, result) {
    round.actions.set(`${playerId}:${actionId}`, result);
    if (round.actions.size > 300) round.actions.delete(round.actions.keys().next().value);
    return result;
  }

  // a repeated action returns its first result before any freshness check, so a retry is always safe
  function check(body, needsActionId, playerId = '') {
    if (!round) return stale();
    if (needsActionId) {
      if (typeof body.actionId !== 'string' || !ACTION_ID.test(body.actionId)) return refuse('Некорректный запрос');
      if (round.actions.has(`${playerId}:${body.actionId}`)) return round.actions.get(`${playerId}:${body.actionId}`);
    }
    if (body.round !== round.id || body.v !== round.version) return stale();
    return null;
  }

  function ownOpenSlot(playerId, slotId) {
    const slot = round.slots.find(candidate => candidate.spec.id === slotId);
    if (!playerId || !players.has(playerId) || !slot || slot.owner !== playerId) return { failure: refuse('Эта реплика назначена другому игроку', 403) };
    if (round.phase !== 'record' || slot.status !== 'open' || Date.now() >= slot.deadline) return { failure: refuse('Время этой реплики вышло', 409) };
    return { slot };
  }

  function submitTake(playerId, body, data) {
    const early = check(body, true, playerId);
    if (early) return early;
    const { slot, failure } = ownOpenSlot(playerId, body.slot);
    if (failure) return failure;
    const now = Date.now();
    const attempts = round.attempts.get(playerId) ?? 0;
    if (attempts >= ATTEMPTS_PER_ROUND) return refuse('Слишком много попыток записи. Отправь реплику текстом или пропусти', 429);
    if (now - (round.lastUpload.get(playerId) ?? 0) < UPLOAD_GAP_MS) return refuse('Слишком быстро. Попробуй через секунду', 429);
    round.attempts.set(playerId, attempts + 1);
    round.lastUpload.set(playerId, now);
    const wav = parseWav(data, slotLimit(slot));
    if (wav.error) return { ...refuse(`${wav.error}. Запиши ещё раз или отправь текст`), retry: true };
    if (usage() - (slot.take?.data.length ?? 0) + data.length > config.roomBytes) return refuse('В комнате закончилось место для записей. Отправь реплику текстом', 413);
    const result = remember(playerId, body.actionId, { ok: true, durationMs: wav.durationMs });
    settle(slot, { status: 'voice', take: { id: randomUUID(), data, durationMs: wav.durationMs }, text: null });
    return result;
  }

  const playerActions = {
    dubText(playerId, body) {
      const early = check(body, true, playerId);
      if (early) return early;
      const { slot, failure } = ownOpenSlot(playerId, body.slot);
      if (failure) return failure;
      const clean = cleanText(body.text);
      if (clean.error) return refuse(clean.error);
      const result = remember(playerId, body.actionId, { ok: true });
      settle(slot, { status: 'text', text: clean.text, take: null });
      return result;
    },
    dubSkip(playerId, body) {
      const early = check(body, true, playerId);
      if (early) return early;
      const { slot, failure } = ownOpenSlot(playerId, body.slot);
      if (failure) return failure;
      const result = remember(playerId, body.actionId, { ok: true });
      settle(slot, hasContent(slot) ? undefined : { status: 'skipped' });
      return result;
    },
    // reopens the player's own accepted line during the handoff, the original deadline stays
    dubRetake(playerId, body) {
      const early = check(body, false);
      if (early) return early;
      const slot = round.slots[round.active];
      if (!round.handoff || !slot || slot.owner !== playerId || !hasContent(slot)) return refuse('Эту реплику уже нельзя перезаписать', 409);
      if (slot.deadline - Date.now() < config.retakeMinMs) return refuse('На перезапись не осталось времени', 409);
      slot.status = 'open';
      round.handoff = false;
      arm(slot.deadline, () => settle(slot));
      bump();
      changed();
      return { ok: true };
    },
    dubVote(playerId, body) {
      const early = check(body, true, playerId);
      if (early) return early;
      if (!playerId || !players.has(playerId)) return refuse('Сначала войди в игру', 403);
      if (round.phase !== 'vote' || Date.now() >= round.endsAt) return refuse('Голосование уже закрыто', 409);
      const target = body.target ?? null;
      if (target !== null) {
        const slot = votable().find(candidate => candidate.spec.id === target);
        if (!slot) return refuse('Нет такой реплики');
        if (slot.owner === playerId) return refuse('За свою реплику голосовать нельзя');
      }
      round.votes.set(playerId, target);
      const result = remember(playerId, body.actionId, { ok: true });
      changed();
      maybeAllVoted();
      return result;
    },
  };

  const hostActions = {
    dubAdvance(body) {
      const early = check(body, false);
      if (early) return early;
      if (round.phase === 'intro') openNext();
      else if (round.phase === 'play') toVote();
      else if (round.phase === 'vote') toResult();
      else return refuse('Сейчас это действие недоступно', 409);
      return { ok: true };
    },
    dubExtend(body) {
      const early = check(body, false);
      if (early) return early;
      const slot = round.slots[round.active];
      if (round.phase !== 'record' || round.handoff || slot?.status !== 'open') return refuse('Сейчас никто не записывает', 409);
      if (round.extended) return refuse('Время в этом раунде уже добавляли', 409);
      round.extended = true;
      slot.deadline += config.extendMs;
      arm(slot.deadline, () => settle(slot));
      changed();
      return { ok: true };
    },
    dubFinish(body) {
      const early = check(body, false);
      if (early) return early;
      if (round.phase !== 'record') return refuse('Запись уже закончилась', 409);
      for (const slot of round.slots) {
        if (!finished(slot)) slot.status = slot.take ? 'voice' : slot.text ? 'text' : 'skipped';
      }
      toReview();
      return { ok: true };
    },
    dubReopen(body) {
      const early = check(body, false);
      if (early) return early;
      const slot = round.slots[round.active];
      if (round.phase !== 'record' || !round.handoff || slot?.status !== 'skipped' || !players.has(slot.owner)) return refuse('Эту реплику уже нельзя вернуть', 409);
      if (round.reopened) return refuse('Реплику в этом раунде уже возвращали', 409);
      round.reopened = true;
      round.handoff = false;
      slot.status = 'open';
      slot.deadline = Math.max(slot.deadline, Date.now() + config.reopenMs);
      arm(slot.deadline, () => settle(slot));
      bump();
      changed();
      return { ok: true };
    },
    dubCancel(body) {
      const early = check(body, false);
      if (early) return early;
      toLobby();
      return { ok: true };
    },
    // count names the playback the host saw, a second click on the same button does not restart the scene twice
    dubPlay(body) {
      const early = check(body, false);
      if (early) return early;
      if (!['review', 'play', 'vote', 'result'].includes(round.phase)) return refuse('Сцена ещё не собрана', 409);
      const count = round.playback?.count ?? 0;
      if (body.count !== count) return stale();
      round.playback = { startedAt: Date.now() + config.playLeadMs, count: count + 1 };
      if (round.phase === 'review') {
        round.phase = 'play';
        bump();
      }
      changed();
      return { ok: true };
    },
    dubHide(body) {
      const early = check(body, false);
      if (early) return early;
      const slot = round.slots.find(candidate => candidate.spec.id === body.slot);
      if (!slot || !hasContent(slot) || round.phase === 'intro' || round.phase === 'record') return refuse('Эту реплику нельзя скрыть', 409);
      slot.hidden = body.hidden === true;
      changed();
      return { ok: true };
    },
    dubNext(body) {
      const early = check(body, false);
      if (early) return early;
      if (!['review', 'play', 'vote', 'result'].includes(round.phase)) return refuse('Сначала закончи запись', 409);
      return start(null);
    },
  };

  function playerLeft(playerId) {
    if (!round) return;
    round.votes.delete(playerId);
    const slot = round.slots.find(candidate => candidate.owner === playerId && !finished(candidate));
    if (!slot) return maybeAllVoted();
    if (hasContent(slot)) return settle(slot);
    const player = substitute();
    if (player) {
      assign(slot, player);
      if (slot.status === 'open') {
        slot.deadline = Date.now() + config.slotMs;
        arm(slot.deadline, () => settle(slot));
        bump();
      }
    } else if (slot.status === 'open') {
      slot.status = 'caption';
      slot.owner = null;
      slot.ownerName = '';
      return openNext();
    } else {
      slot.status = 'caption';
      slot.owner = null;
      slot.ownerName = '';
    }
    changed();
  }

  const publicStatus = slot => slot.status === 'voice' || slot.status === 'text' ? 'ready' : slot.status;

  function lines() {
    return round.slots.map(slot => {
      const line = { slot: slot.spec.id, by: slot.ownerName, fromPlayer: hasContent(slot), hidden: slot.hidden };
      if (slot.status === 'voice' && !slot.hidden) return { ...line, kind: 'voice', take: slot.take.id };
      if (slot.status === 'text' && !slot.hidden) return { ...line, kind: 'text', text: slot.text };
      return { ...line, kind: 'caption', text: slot.spec.caption };
    });
  }

  function publicState() {
    if (!round) return null;
    const { scene } = round;
    const shown = ['play', 'vote', 'result'].includes(round.phase);
    const now = Date.now();
    return {
      kind: 'voice',
      id: round.id,
      number: round.number,
      version: round.version,
      phase: round.phase,
      handoff: round.handoff,
      active: round.active,
      extended: round.extended,
      canReopen: round.phase === 'record' && round.handoff && !round.reopened
        && round.slots[round.active]?.status === 'skipped' && players.has(round.slots[round.active].owner),
      deadlineInMs: round.endsAt ? Math.max(0, round.endsAt - now) : 0,
      deadlineTotalMs: round.totalMs,
      scene: {
        id: scene.id, title: scene.title, tone: scene.tone, durationMs: scene.asset.durationMs,
        asset: `./${scene.asset.file}`, assetType: scene.asset.type,
        credit: scene.asset.credit, sourceUrl: scene.asset.sourceUrl, licenseUrl: scene.asset.licenseUrl,
        segments: scene.segments,
        slots: scene.slots.map(({ id, startMs, endMs, role }) => ({ id, startMs, endMs, role })),
      },
      slots: round.slots.map(slot => ({ id: slot.spec.id, owner: slot.owner, ownerName: slot.ownerName, status: publicStatus(slot) })),
      lines: shown ? lines() : null,
      playback: round.playback && { count: round.playback.count, elapsedMs: now - round.playback.startedAt },
      votable: round.phase === 'vote' || round.phase === 'result' ? votable().map(slot => slot.spec.id) : [],
      voted: round.phase === 'vote' ? [...round.votes.keys()] : [],
      result: round.result,
      hasNext: scenes.some(scene => !scene.problems.length),
    };
  }

  function privateState(playerId) {
    if (!round || !playerId) return null;
    const mine = { vote: round.votes.has(playerId) ? round.votes.get(playerId) : undefined };
    const slot = round.slots.find(candidate => candidate.owner === playerId);
    if (!slot) return { ...mine, audience: true };
    const ahead = round.slots.filter(candidate => candidate.index < slot.index && !finished(candidate)).length;
    return {
      ...mine,
      slot: slot.spec.id,
      index: slot.index,
      status: slot.status,
      cue: slot.status === 'open' ? slot.spec.cue : null,
      line: slot.status === 'open' ? slot.spec.line ?? null : null,
      limitMs: slotLimit(slot),
      ahead,
      accepted: slot.take ? 'voice' : slot.text ? 'text' : null,
      canRetake: round.handoff && round.active === slot.index && hasContent(slot) && slot.deadline - Date.now() >= config.retakeMinMs,
      attemptsLeft: ATTEMPTS_PER_ROUND - (round.attempts.get(playerId) ?? 0),
    };
  }

  // the host sees player text before the room does, to hide a line that should not be shown
  function hostState() {
    return round?.phase === 'review' ? { lines: lines() } : null;
  }

  function takeFor(takeId, { host, playerId }) {
    if (!round) return null;
    const slot = round.slots.find(candidate => candidate.take?.id === takeId);
    if (!slot) return null;
    if (host && round.phase !== 'intro' && round.phase !== 'record') return slot.take.data;
    if (playerId && players.has(playerId) && !slot.hidden && ['play', 'vote', 'result'].includes(round.phase)) return slot.take.data;
    return null;
  }

  function presenceChanged(leftId) {
    if (leftId) playerLeft(leftId);
    else maybeAllVoted();
  }

  // выбор сцены живёт дольше раунда и доступен при любом выбранном режиме
  function configure({ dubScene }) {
    if (dubScene === undefined) return null;
    if (dubScene !== null && !scenes.some(scene => scene.id === dubScene)) return { error: 'Нет такой сцены' };
    chosenScene = dubScene;
    return null;
  }

  const unavailable = () => scenes.some(scene => !scene.problems.length && (!chosenScene || scene.id === chosenScene)) ? null : 'scenesUnavailable';

  function rootState({ inLobby }) {
    return {
      dubScene: chosenScene,
      dubScenes: inLobby ? scenes.map(scene => ({
        id: scene.id, title: scene.title, tone: scene.tone, durationMs: scene.asset?.durationMs ?? 0,
        slots: scene.slots?.length ?? 0, problem: scene.problems[0] ?? null,
      })) : undefined,
    };
  }

  return {
    limits: { min: 2 }, unavailable, configure, rootState,
    start: () => start(chosenScene), stop, submitTake, playerActions, hostActions, presenceChanged,
    publicState, privateState, hostState, takeFor, usage,
    active: () => Boolean(round),
  };
}

// ---------- фильтр грубых слов, копия из telephone.js ----------
// корни ищем только с начала слова, иначе пострадают «хлебать» и «оскорблять»
const RUDE = [
  '(?:на|по|о|а|ни|до|за)?ху(?:й|е|я|ю|и)\\p{L}*', '(?:на|по)?хер(?:а|у|ом|ня|ни|ню|ово)?',
  // «с» только с твёрдым знаком: «себет» и «Себастьян» ни при чём
  '(?:(?:от|вы|за|на|у|до|раз|об|под|при|про|пере|по)[ъь]?|[св][ъь])?еб(?!итд)(?:а|у|л|н|ет|ешь|и)\\p{L}*',
  '(?:до|за|въ|подъ|разъ)?еб', 'долбоеб\\p{L}*', 'сцук(?:а|и|у|ой)', 'suka', 'blyat\\p{L}*', 'pizd\\p{L}*', 'ass(?:es)?',
  'бля(?:[дт]\\p{L}*)?', '\\p{L}*пизд\\p{L}*', 'муда[кч]\\p{L}*', 'мудил\\p{L}*', 'залуп\\p{L}*',
  'пид[оа]р\\p{L}*', 'шлюх\\p{L}*', '(?:на|по|за|от)?дроч\\p{L}*', 'порн(?:о|ух)\\p{L}*',
  'ниггер\\p{L}*', 'сук(?:а|и|у|ой)', 'сучк(?:а|у|ой)', 'говн(?:о|а|у|ом|е|ян)\\p{L}*', 'говнюк\\p{L}*', 'жоп(?:а|ы|у|е|ой)', 'жид(?:ы|а|ов|у)?', 'хач(?:и|а|ей|у)?',
  '(?:mother)?fuck\\p{L}*', '(?:bull)?shit(?:s|ty|head)?', 'cunts?', 'bitch(?:es|y)?', 'whores?', 'sluts?', 'assholes?',
  '(?<!moby )dicks?(?! tracy)', 'dickheads?', 'cocks?', 'cocksuckers?', 'wank(?:er|ers|ing)?', 'pussy(?! willow)', 'nigg(?:er|a)s?', 'fagg?ots?', 'porn\\p{L}*',
  '[кқ]ота[кқ]\\p{L}*', 'көт(?:ің|і|ім|ке)?', 'сіг(?:у|ем|ей|іп|іс)\\p{L}*', 'жәлеп\\p{L}*', 'с[иі]кт[иі]р\\p{L}*',
  'г[ао]ндон\\p{L}*', '(?:у|вы|за)ебо\\p{L}*', 'мудозвон\\p{L}*', 'манд(?:а|ы|у|ой)', 'сучар\\p{L}*', 'сукин\\p{L}*', '(?:за|от|вы|по)?трах(?:а|н)\\p{L}*', 'дерьм\\p{L}*',
  'cyka', 'nahu[iy]', '(?:на|об[оъ]?|по|за|у|про)?сра(?:л|т|н)\\p{L}*', '[кқ]отағ(?:ы|у)\\p{L}*', 'шешеңнің амы(?:н|ң|на)?',
  'боқ(?:тан|ты)?', 'сік(?:ей\\p{L}*)?', 'амың(?:ды)?', 'көтіңді', 'шешеңді(?! \\p{L})',
];
const RUDE_WORD = new RegExp(`(?<!\\p{L})(?:${RUDE.join('|')})(?!\\p{L})`, 'u');

// буквы, спрятанные за звёздочкой: «х*й», «f*ck»
const STARRED = /(?<!\p{L})(?:х[*#@]+[йяею]|бл[*#@]+[тд]ь|п[*#@]+зд|с[*#@]+ка(?!\p{L})|f[*#@]+ck|sh[*#@]+t(?!\p{L}))/iu;

// буквы, которыми подменяют друг друга, и цифры вместо букв
const LATIN = 'aeopcxykmthudbzsl', CYRILLIC = 'аеорсхукмтнудбзсл';
const DIGITS = '01346', DIGITS_CYRILLIC = 'оізчб', DIGITS_LATIN = 'oieab';
const swap = (word, from, to) => [...word].map(letter => to[from.indexOf(letter)] ?? letter).join('');

const words = text => text.normalize('NFKC').toLowerCase().replaceAll('ё', 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// «х у й» и «ху й» дописываем в конец слитно; «сук и ветка» не трогаем, «и» само слово
function joined(text) {
  const list = text.split(' ');
  const extra = (text.match(/(?<!\p{L})\p{L}(?: \p{L}(?!\p{L})){2,}/gu) ?? []).flatMap(run => {
    const letters = run.replaceAll(' ', '');
    return [...letters].map((_, index) => letters.slice(index));
  });
  list.forEach((word, index) => {
    if (!/^\p{L}$/u.test(word) || 'аеиоуювксяaiou'.includes(word)) return;
    extra.push((list[index - 1] ?? '') + word, word + (list[index + 1] ?? ''));
  });
  return [text, ...extra].join(' ');
}
function isRude(text) {
  if (STARRED.test(text)) return true;
  const plain = words(text.replace(/['’ʼ`]/g, ''));
  const digits = to => plain.replace(/[\p{L}\p{N}]+/gu, word => /\p{L}/u.test(word) ? swap(word, DIGITS, to) : word);
  return [plain, digits(DIGITS_CYRILLIC), digits(DIGITS_LATIN)].map(joined).some(line => {
    const mixed = (from, to) => line.replace(/\p{L}+/gu, word => /[a-z]/.test(word) && /[а-я]/.test(word) ? swap(word, from, to) : word);
    return [line, mixed(LATIN, CYRILLIC), mixed(CYRILLIC, LATIN)].some(variant =>
      RUDE_WORD.test(variant) || RUDE_WORD.test(variant.replace(/(\p{L})\1+/gu, '$1')));
  });
}

// ---------- дубляж текстом: все пишут одну реплику, тв её произносит ----------
// все секунды партии здесь, их поправит живой плейтест
const SECONDS = {
  scene: 12, clip: 8, write: 30, pick: 15, first: 10, next: 7, nextSilent: 5, nextSilentLong: 6, hold: 3, laugh: 2, vote: 15, replay: 7, author: 3, authorLong: 5, authorTie: 7,
  podium: 12, chorus: 8,
  grace: 1, // последний черновик успевает дойти после нуля на часах
  settle: 1, // последний ответ ещё можно поправить
  screen: 3, // столько обновляется страница тв
};
const ROUNDS = 3, LINE_MAX = 60, LINE_LONG = 40, TIE_BIG = 4, GAP_MAX_MS = 4000, GAP_MIN_MS = 1000;
const SOLO_MAX = 8, TEAM_MIN = 3, TEAMS_MAX = 6, PICK_MAX = 4, VERSIONS_MIN = 3, HINTS = 3, SPARES = 2;
const LANGS = ['ru', 'en', 'kk'];
const TONES = ['important', 'sleepy'];
const ENDING = ['podium', 'chorus', 'end'];

const spoken = text => words(text) || text;
const everywhere = value => Boolean(value) && typeof value === 'object' && LANGS.every(lang => typeof value[lang] === 'string' && value[lang].trim());

function validateGap(gap, clips) {
  if (!gap || typeof gap !== 'object') return ['сцена не описана'];
  const problems = [];
  const fail = message => problems.push(message);
  const check = (value, label, max) => {
    if (!everywhere(value)) return fail(`${label}: нет текста на ru, en и kk`);
    for (const lang of LANGS) {
      if (max && value[lang].length > max) fail(`${label}: ${lang} длиннее ${max} знаков`);
      if (isRude(value[lang])) fail(`${label}: ${lang} не проходит фильтр грубых слов`);
    }
  };
  if (typeof gap.id !== 'string' || !/^[a-z0-9-]{1,40}$/.test(gap.id)) fail('нет корректного id');
  const clip = clips.find(({ id }) => id === gap.clip);
  if (!clip) fail(`нет ролика ${gap.clip}`);
  else if (clip.problems.length) fail(`ролик ${clip.id} не готов: ${clip.problems[0]}`);
  const { startMs, gapMs, endMs } = gap.excerpt ?? {};
  if (![startMs, gapMs, endMs].every(Number.isInteger)) fail('отрывок: нужны целые startMs, gapMs и endMs');
  else {
    for (const [label, length] of [['готовая реплика', gapMs - startMs], ['пропуск', endMs - gapMs]]) {
      if (length < GAP_MIN_MS || length > GAP_MAX_MS) fail(`${label}: длина должна быть от 1 до 4 секунд`);
    }
    if (startMs < 0 || (clip && endMs > clip.asset?.durationMs)) fail('отрывок выходит за пределы ролика');
  }
  check(gap.line?.role, 'кто говорит');
  check(gap.line?.text, 'готовая реплика', LINE_MAX);
  check(gap.line?.alt, 'кадр готовой реплики');
  check(gap.gap?.role, 'кто отвечает');
  check(gap.gap?.task, 'задание', LINE_MAX);
  check(gap.gap?.alt, 'кадр пропуска');
  for (const [list, size, label] of [[gap.hints, HINTS, 'подсказка'], [gap.spares, SPARES, 'запасная версия']]) {
    if (!Array.isArray(list) || list.length !== size) fail(`${label}: нужно ровно ${size}`);
    else list.forEach((value, index) => check(value, `${label} ${index + 1}`, size === HINTS ? LINE_MAX / 2 : LINE_MAX));
  }
  return problems;
}

function loadGaps(list, clips) {
  const seen = new Set();
  return list.map(gap => {
    const problems = validateGap(gap, clips);
    if (seen.has(gap?.id)) problems.push('id сцены повторяется');
    seen.add(gap?.id);
    return { ...gap, problems };
  });
}

const GAPS = loadGaps(DECK.GAPS, SCENES);
for (const gap of GAPS) {
  if (gap.problems.length) console.error(`\n  Пропуск «${gap.id}» не пройдёт в игру:\n   - ${gap.problems.join('\n   - ')}`);
}

// пустая строка это честный пустой черновик, null значит негодный ответ
function tidy(value) {
  if (typeof value !== 'string' || value.length > LINE_MAX * 4) return null;
  const text = value.replace(/[\p{C}\u2028\u2029]/gu, ' ').replace(/\s+/g, ' ').trim();
  return text.length <= LINE_MAX ? text : null;
}

function createTextDub({ players, changed, gaps = GAPS, clips = SCENES }) {
  const shown = new Map(); // id сцены -> номер показа, живёт, пока открыта комната
  const screens = new Set();
  const deck = gaps.filter(gap => !gap.problems.length);
  let shows = 0;
  let game = null;
  let lang = 'ru';
  let silent = false;
  let voice = true; // есть ли у тв голос, скажет сам тв
  let lostScreen = null;

  const refuse = (error, code, status = 400) => ({ error, code, status });
  const stale = () => ({ ...refuse('Этот шаг уже закончился', 'late', 409), stale: true });
  const late = () => ({ ok: true, late: true });
  const newId = () => randomBytes(5).toString('hex');
  const online = () => [...players.values()].filter(player => player.online);
  const pick = list => list[Math.floor(Math.random() * list.length)];

  // ---------- таймеры ----------
  function stop() {
    clearTimeout(lostScreen);
    lostScreen = null;
    if (!game) return;
    clearTimeout(game.timer);
    clearTimeout(game.soon);
    game = null;
  }
  function later(ms, callback) {
    const current = game;
    const { version } = game;
    return setTimeout(() => { if (game === current && game.version === version && !game.paused) callback(); }, Math.max(0, ms));
  }
  function arm(endsAt) {
    clearTimeout(game.timer);
    game.endsAt = endsAt;
    game.timer = later(endsAt - Date.now() + game.step.grace * 1000, game.step.next);
  }
  function run(step) {
    clearTimeout(game.soon);
    Object.assign(game, { step, hold: null, startedAt: Date.now() });
    arm(game.startedAt + step.seconds * 1000);
  }
  function enter(phase, seconds, next, grace = 0) {
    game.phase = phase;
    game.version += 1;
    // письмо начинается ещё во время сцены, черновик оттуда не опоздал
    if (phase !== 'write') game.since = game.version;
    run({ seconds, next, grace });
    changed();
  }

  // ---------- места ----------
  const unitOf = id => game.units.find(unit => unit.people.has(id));
  const members = unit => [...unit.people.keys()].filter(id => players.has(id));
  const alive = () => game.units.filter(unit => members(unit).length);
  const holdsSeat = unit => members(unit).length || [...unit.people.keys()].some(id => game.texts.has(id));
  const card = player => ({ name: player.name, avatar: player.avatar });
  function addUnit(list) {
    game.units.push({ number: game.units.length + 1, people: new Map(list.map(player => [player.id, card(player)])), points: 0 });
  }
  // вход в комнату доходит до режима только вместе со снимком, поэтому новых сажаем перед ним
  function admit() {
    for (const player of players.values()) {
      const unit = unitOf(player.id);
      if (unit) unit.people.set(player.id, card(player));
      else if (!player.online || ENDING.includes(game.phase)) continue;
      else if (game.teams) {
        const least = Math.min(...game.units.map(team => members(team).length));
        game.units.find(team => members(team).length === least).people.set(player.id, card(player));
      } else if (game.units.filter(holdsSeat).length < SOLO_MAX) addUnit([player]);
    }
  }

  function start() {
    if (!deck.length) return refuse('Нет сцены, которую можно запустить', 'deck', 409);
    const present = shuffle(online());
    if (present.length < 2) return { ...refuse('Нужно 2+ игрока на связи', 'players', 409), reason: 'playersNeed', missing: 2 - present.length };
    stop();
    game = {
      id: randomUUID(), version: 0, since: 0, phase: 'scene', number: 0, teams: present.length > SOLO_MAX, units: [],
      used: new Set(), history: [], texts: new Map(), versions: [], votes: new Map(), marks: new Map(), budget: new Map(),
      timer: null, soon: null, paused: false,
    };
    if (game.teams) {
      const count = Math.min(TEAMS_MAX, Math.floor(present.length / TEAM_MIN));
      for (let index = 0; index < count; index++) addUnit(present.filter((_, order) => order % count === index));
    } else present.forEach(player => addUnit([player]));
    toScene();
    return { ok: true };
  }

  // ---------- сцена и письмо ----------
  function nextGap() {
    const fresh = deck.filter(gap => !shown.has(gap.id));
    const newClip = fresh.filter(gap => !game.used.has(gap.clip));
    if (fresh.length) return pick(newClip.length ? newClip : fresh);
    return deck.reduce((oldest, gap) => shown.get(gap.id) < shown.get(oldest.id) ? gap : oldest);
  }
  function toScene() {
    const gap = nextGap();
    game.repeated = shown.has(gap.id);
    shown.set(gap.id, ++shows);
    game.used.add(gap.clip);
    Object.assign(game, { gap, clip: clips.find(({ id }) => id === gap.clip), number: game.number + 1,
      texts: new Map(), versions: [], votes: new Map(), marks: new Map(), picking: null, index: -1, result: null });
    enter('scene', SECONDS.scene, () => writersReady() ? finishWriting() : enter('write', SECONDS.write, finishWriting, SECONDS.grace));
  }
  const writers = () => online().filter(player => unitOf(player.id));
  const writersReady = () => writers().length > 0 && writers().every(player => game.texts.get(player.id)?.ready);
  const bareHint = text => game.gap.hints.some(hint => LANGS.some(key => words(hint[key]) === words(text) && words(text)));
  const speakable = text => /[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(text) && !bareHint(text);
  const live = id => {
    const text = game.texts.get(id)?.text;
    return text && speakable(text) && !isRude(text) ? text : null;
  };

  function finishWriting() {
    if (!game.teams) return toPremiere(game.units.flatMap(unit => {
      const text = live([...unit.people.keys()][0]);
      return text ? [{ text, unit, tone: TONES[0] }] : [];
    }));
    const teams = new Map(game.units.map(unit => {
      const lines = [];
      for (const id of unit.people.keys()) {
        const text = live(id);
        if (!text) continue;
        const same = lines.find(line => spoken(line.text) === spoken(text));
        if (same) same.authors.add(id);
        else lines.push({ id: newId(), text, authors: new Set([id]), blocked: false });
      }
      return [unit, shuffle(lines)];
    }));
    game.picking = { teams, lists: new Map(), choices: new Map(), tones: new Map() };
    if (pickers().length) enter('pick', SECONDS.pick, finishPick);
    else finishPick();
  }

  // ---------- выбор команды ----------
  // каждый видит до четырёх чужих реплик, сдвиг по кругу показывает все
  function optionsOf(id) {
    const unit = unitOf(id);
    if (!unit || !game.picking) return [];
    const { teams, lists } = game.picking;
    if (!lists.has(id)) {
      const others = teams.get(unit).filter(line => !line.authors.has(id));
      const from = [...unit.people.keys()].indexOf(id);
      lists.set(id, others.map((_, index) => others[(from + index) % others.length]).slice(0, PICK_MAX));
    }
    return lists.get(id).filter(line => !line.blocked);
  }
  const pickers = () => online().filter(player => optionsOf(player.id).length);
  const picked = id => optionsOf(id).some(line => line.id === game.picking.choices.get(id)) && game.picking.tones.has(id);
  const pickDone = () => online().length > 0 && pickers().every(player => picked(player.id));
  function finishPick() {
    const { teams, choices, tones } = game.picking;
    toPremiere(game.units.flatMap(unit => {
      const open = teams.get(unit).filter(line => !line.blocked);
      if (!open.length) return [];
      const ids = members(unit);
      const count = line => ids.filter(id => choices.get(id) === line.id).length;
      const most = Math.max(...open.map(count));
      const tone = value => ids.filter(id => tones.get(id) === value).length;
      return [{ text: pick(open.filter(line => count(line) === most)).text, unit, tone: TONES[Number(tone('sleepy') > tone('important'))] }];
    }));
  }

  // ---------- премьера ----------
  function toPremiere(entries) {
    const versions = [];
    for (const { text, unit, tone } of entries) {
      const same = versions.find(version => spoken(version.text) === spoken(text));
      if (same) same.units.add(unit);
      else versions.push({ id: newId(), text, units: new Set([unit]), tone, spare: false, dropped: false, votes: 0 });
    }
    const need = versions.length ? VERSIONS_MIN - versions.length : 1;
    const spares = shuffle(game.gap.spares.map(spare => spare[lang])).filter(text => !versions.some(version => spoken(version.text) === spoken(text)));
    for (const text of spares.slice(0, Math.max(0, need))) {
      versions.push({ id: newId(), text, units: new Set(), tone: TONES[0], spare: true, dropped: false, votes: 0 });
    }
    game.versions = shuffle(versions);
    game.versions.forEach((version, index) => { version.number = index + 1; });
    showNext();
  }
  function showNext() {
    const index = game.versions.findIndex((version, at) => at > game.index && !version.dropped);
    if (index < 0) return toVote();
    const first = game.index < 0;
    game.index = index;
    game.leadMs = first ? game.gap.excerpt.gapMs - game.gap.excerpt.startMs : GAP_MIN_MS;
    const unheard = game.versions[index].text.length > LINE_LONG ? SECONDS.nextSilentLong : SECONDS.nextSilent;
    enter('premiere', first ? SECONDS.first : silent || !voice ? unheard : SECONDS.next, showNext);
  }

  // ---------- голосование и итог ----------
  const open = () => game.versions.filter(version => !version.dropped);
  const own = (id, version) => version.units.has(unitOf(id));
  // у команды на экране может звучать чужая реплика
  const wrote = (id, version) => own(id, version) && spoken(game.texts.get(id)?.text ?? '') === spoken(version.text);
  const votable = () => open().length > 1 && open().some(version => version.units.size);
  const voters = () => online().filter(player => open().some(version => !own(player.id, version)));
  const voteDone = () => voters().length > 0 && voters().every(player => game.votes.has(player.id));
  function toVote() {
    if (votable()) enter('vote', SECONDS.vote, toResult);
    else toResult();
  }
  function toResult() {
    if (!votable()) game.votes.clear();
    for (const [id, target] of game.votes) {
      const version = open().find(candidate => candidate.id === target);
      if (!version || own(id, version)) continue;
      version.votes += 1;
      for (const unit of version.units) unit.points += 1;
    }
    const top = Math.max(0, ...open().map(version => version.votes));
    game.result = {
      winners: top ? open().filter(version => version.votes === top) : [], votes: top,
      reason: top ? null : votable() ? 'noVotes' : game.versions.some(version => version.units.size) ? 'noChoice' : 'noLines',
    };
    game.history.push({ gap: game.gap, versions: game.versions });
    game.leadMs = GAP_MIN_MS;
    if (top) enter('replay', SECONDS.replay, toAuthor);
    else toAuthor();
  }
  function toAuthor() {
    const { winners } = game.result;
    const slow = winners.length > 1 || winners.some(({ text }) => text.length > LINE_LONG);
    enter('author', winners.length >= TIE_BIG ? SECONDS.authorTie : slow ? SECONDS.authorLong : SECONDS.author, () => game.number < ROUNDS && alive().length > 1 ? toScene() : toFinal());
  }

  // ---------- финал ----------
  function bestLine() {
    const all = game.history.flatMap(({ gap, versions }) => versions.filter(version => !version.dropped).map(version => ({ gap, version })));
    const most = Math.max(0, ...all.map(({ version }) => version.votes));
    if (!most) return all.at(-1) ?? null;
    const top = all.filter(({ version }) => version.votes === most);
    return top.find(({ version }) => !version.spare) ?? top[0];
  }
  function toFinal() {
    const units = alive().sort((a, b) => b.points - a.points);
    game.places = units.map(unit => ({ unit, place: unit.points ? 1 + units.filter(other => other.points > unit.points).length : null }));
    const finish = () => {
      enter('end', 0, () => {});
      clearTimeout(game.timer);
    };
    enter('podium', SECONDS.podium, () => bestLine() ? enter('chorus', SECONDS.chorus, finish) : finish());
  }

  // ---------- ранний конец шага ----------
  const DONE = { scene: writersReady, write: writersReady, pick: pickDone, vote: voteDone };
  function settle() {
    if (!game || game.paused || !DONE[game.phase]?.()) return;
    clearTimeout(game.soon);
    const clip = game.phase === 'scene' ? game.startedAt + SECONDS.clip * 1000 - Date.now() : 0;
    game.soon = later(Math.max(clip, SECONDS.settle * 1000), () => { if (DONE[game.phase]()) game.step.next(); });
  }
  function presenceChanged() {
    if (!game || game.paused) return;
    if (['scene', 'write', 'pick'].includes(game.phase) && alive().length < 2) return toFinal();
    settle();
  }

  // ---------- экран тв ----------
  // сервер зовёт hostState только для экранов ведущего, так режим узнаёт об их соединениях
  function hostState(connection) {
    const res = connection?.res;
    if (!res || typeof res.once !== 'function' || screens.has(res)) return null;
    screens.add(res);
    res.once('close', () => {
      screens.delete(res);
      if (screens.size || !game) return;
      clearTimeout(lostScreen);
      lostScreen = setTimeout(pause, SECONDS.screen * 1000);
    });
    clearTimeout(lostScreen);
    lostScreen = null;
    // мы внутри рассылки снимка, новая рассылка ждёт её конца
    if (game?.paused) lostScreen = setTimeout(resume, 0);
    return null;
  }
  function pause() {
    if (!game || game.paused || screens.size || game.phase === 'end') return;
    clearTimeout(game.timer);
    clearTimeout(game.soon);
    game.paused = true;
    changed();
  }
  function resume() {
    if (!game?.paused) return;
    game.paused = false;
    game.version += 1;
    run(game.step);
    changed();
    presenceChanged();
  }

  // ---------- команды игрока ----------
  // ведро на двадцать запросов, четыре в секунду: быстрый набор проходит, поток нет
  function spend(id, cost) {
    const now = Date.now();
    const last = game.budget.get(id) ?? { left: 20, at: now };
    const left = Math.min(20, last.left + (now - last.at) / 250) - cost;
    game.budget.set(id, { left: Math.max(0, left), at: now });
    return left >= 0;
  }
  function guard(id, body, phases, cost = 1) {
    if (!game) return stale();
    if (typeof id !== 'string' || !players.has(id)) return refuse('Сначала войди в игру', 'join', 403);
    if (!spend(id, cost)) return refuse('Слишком часто. Подожди секунду', 'fast', 429);
    if (body?.round !== game.id || !Number.isInteger(body.v) || body.v < game.since || body.v > game.version || !phases.includes(game.phase)) return stale();
    return null;
  }

  const playerActions = {
    dubWrite(id, body) {
      const early = guard(id, body, ['scene', 'write']);
      if (early) return early;
      admit();
      if (!unitOf(id)) return refuse('В этой партии ты голосуешь', 'seat', 403);
      const text = tidy(body.text);
      if (text === null || typeof body.ready !== 'boolean') return refuse(`Реплика до ${LINE_MAX} знаков`, 'text');
      const before = game.texts.get(id)?.ready ?? false;
      const empty = body.ready && !speakable(text);
      const rude = body.ready && !empty && isRude(text);
      const ready = body.ready && !empty && !rude;
      game.texts.set(id, { text, ready });
      if (ready !== before) changed();
      settle();
      if (empty) return refuse('Напиши реплику', 'empty');
      if (rude) return refuse('Эту не покажем, напиши другую', 'rude', 422);
      return { ok: true };
    },
    dubPick(id, body) {
      const early = guard(id, body, ['pick'], 2);
      if (early) return early;
      const { line, tone, block } = body;
      const mine = optionsOf(id);
      if (block !== undefined) {
        const target = mine.find(option => option.id === block);
        if (!target) return stale();
        target.blocked = true;
      } else if (tone !== undefined) {
        if (!TONES.includes(tone) || !mine.length) return refuse('Нет такого тона', 'choice');
        game.picking.tones.set(id, tone);
      } else {
        if (!mine.some(option => option.id === line)) return refuse('Этой реплики уже нет', 'choice');
        game.picking.choices.set(id, line);
      }
      changed();
      settle();
      return { ok: true };
    },
    // личная отметка: никому не рассылается, даже самому игроку придёт со следующим снимком
    dubRemember(id, body) {
      const early = guard(id, body, ['premiere']);
      if (early) return early;
      const version = game.versions[game.index];
      if (body.version !== version.id || typeof body.on !== 'boolean') return refuse('Этой версии сейчас нет', 'choice');
      const marks = game.marks.get(id) ?? new Set();
      if (body.on) marks.add(version.id);
      else marks.delete(version.id);
      game.marks.set(id, marks);
      return { ok: true };
    },
    dubChoose(id, body) {
      const early = guard(id, body, ['vote'], 2);
      if (early) return early;
      const version = open().find(candidate => candidate.id === body.version);
      if (!version) return refuse('Этой версии уже нет', 'choice');
      if (own(id, version)) return refuse('За свою голосовать нельзя', 'own');
      if (game.votes.get(id) !== version.id) {
        game.votes.set(id, version.id);
        changed();
      }
      settle();
      return { ok: true };
    },
  };

  // ---------- команды ведущего ----------
  // нажатие, опоздавшее к своему шагу, для ведущего не ошибка
  const hostActions = {
    // на каком языке говорит тв и слышно ли его, помним, пока открыта комната
    dubScreen(body) {
      const next = { lang: body?.lang ?? lang, silent: body?.silent ?? silent, voice: body?.voice ?? voice };
      if (!LANGS.includes(next.lang) || typeof next.silent !== 'boolean' || typeof next.voice !== 'boolean') return refuse('Неверная настройка экрана', 'screen');
      if (next.lang === lang && next.silent === silent && next.voice === voice) return { ok: true };
      ({ lang, silent, voice } = next);
      changed();
      return { ok: true };
    },
    // голос не уложился: один раз за показ держим кадр, done отпускает его раньше
    dubHold(body) {
      if (!game || body?.round !== game.id || body.v !== game.version || game.paused || !['premiere', 'replay'].includes(game.phase)) return late();
      if (body.done === true) {
        if (!game.hold || game.hold.done) return late();
        game.hold.done = true;
        arm(Math.min(game.endsAt, Math.max(game.hold.from, Date.now() + SECONDS.laugh * 1000)));
      } else {
        if (game.hold) return late();
        game.hold = { from: game.endsAt, done: false };
        arm(game.endsAt + SECONDS.hold * 1000);
      }
      changed();
      return { ok: true };
    },
    dubDrop(body) {
      if (!game || body?.round !== game.id || !['premiere', 'vote', 'replay', 'author'].includes(game.phase)) return late();
      const at = game.versions.findIndex(version => version.id === body.version);
      const version = game.versions[at];
      // ещё не звучавшую версию тв не показывал, скрывать там нечего
      if (!version || version.dropped || (game.phase === 'premiere' && at > game.index)) return late();
      version.dropped = true;
      for (const [id, target] of game.votes) if (target === version.id) game.votes.delete(id);
      if (!game.paused && game.phase === 'premiere' && at === game.index) showNext();
      else if (!game.paused && game.phase === 'vote' && !votable()) toResult();
      else if (!game.paused && game.phase === 'replay' && version === game.result.winners[0]) toAuthor();
      else {
        changed();
        settle();
      }
      return { ok: true };
    },
    dubAgain(body) {
      if (!game || body?.round !== game.id || !ENDING.includes(game.phase)) return late();
      return start();
    },
  };

  // ---------- снимки ----------
  const label = unit => ({ team: game.teams ? unit.number : null, people: [...unit.people].filter(([id]) => players.has(id) || !members(unit).length).map(([, person]) => person) });
  const clockPhase = () => !['end'].includes(game.phase);
  const shownText = version => version.dropped ? null : version.text;
  function showOf(version) {
    return { id: version.id, number: version.number, total: game.versions.length, text: shownText(version), tone: version.tone, leadMs: game.leadMs };
  }
  function excerpt() {
    const { gap, clip } = game;
    const { startMs, gapMs, endMs } = gap.excerpt;
    return {
      id: gap.id, startMs, gapMs, endMs, durationMs: clip.asset.durationMs, asset: `./${clip.asset.file}`, assetType: clip.asset.type,
      credit: clip.asset.credit, sourceUrl: clip.asset.sourceUrl, licenseUrl: clip.asset.licenseUrl,
      segments: clip.segments.filter(segment => segment.endMs > startMs && segment.startMs < endMs)
        .map(({ startMs: from, endMs: to, frame }) => ({ startMs: from, endMs: to, frame, alt: (from + to) / 2 < gapMs ? gap.line.alt : gap.gap.alt })),
      line: { role: gap.line.role, text: gap.line.text }, gap: { role: gap.gap.role, task: gap.gap.task },
    };
  }

  function publicState() {
    if (!game) return null;
    admit();
    const { phase, result } = game;
    const now = Date.now();
    const count = (list, done) => ({ count: list.filter(({ id }) => done(id)).length, total: list.length });
    const state = {
      kind: 'text', id: game.id, version: game.version, phase, number: game.number, total: ROUNDS, teams: game.teams, paused: game.paused, silent,
      deadlineInMs: clockPhase() && !game.paused ? Math.max(0, game.endsAt - now) : 0, elapsedMs: now - game.startedAt,
      scene: excerpt(), repeated: game.repeated,
      ready: ['scene', 'write'].includes(phase) ? count(writers(), id => game.texts.get(id)?.ready) : null,
      picked: phase === 'pick' ? count(pickers(), picked) : null,
      show: phase === 'premiere' ? showOf(game.versions[game.index]) : phase === 'replay' ? { ...showOf(result.winners[0]), tie: result.winners.length > 1 ? result.winners.map(({ number }) => number) : null } : null,
      versions: phase === 'vote' ? open().map(({ id, number, text }) => ({ id, number, text })) : null,
      voted: phase === 'vote' ? count(voters(), id => game.votes.has(id)) : null,
      result: null, final: null,
    };
    if (phase === 'author') {
      state.result = {
        reason: result.reason, votes: result.votes,
        winners: result.winners.map(version => ({ id: version.id, number: version.number, text: shownText(version), spare: version.spare, by: [...version.units].map(label) })),
        score: alive().sort((a, b) => b.points - a.points).map(unit => ({ points: unit.points, ...label(unit) })),
      };
    }
    if (ENDING.includes(phase)) {
      const best = bestLine();
      state.final = {
        places: game.places.map(({ unit, place }) => ({ place, points: unit.points, ...label(unit) })),
        best: best && { text: best.version.text, spare: best.version.spare, by: [...best.version.units].map(label),
          role: best.gap.gap.role, line: { role: best.gap.line.role, text: best.gap.line.text } },
      };
    }
    return state;
  }

  function privateState(id) {
    if (!game || !id || !players.has(id)) return null;
    const { phase } = game;
    const unit = unitOf(id);
    const mine = { seated: Boolean(unit), team: unit && game.teams ? { number: unit.number, size: members(unit).length } : null };
    if (['scene', 'write'].includes(phase) && unit) {
      const { text = '', ready = false } = game.texts.get(id) ?? {};
      Object.assign(mine, { text, ready, hints: game.gap.hints });
    }
    if (phase === 'pick') {
      Object.assign(mine, { options: optionsOf(id).map(({ id: line, text }) => ({ id: line, text })), choice: game.picking.choices.get(id) ?? null, tone: game.picking.tones.get(id) ?? null });
    }
    if (phase === 'premiere') mine.remembered = Boolean(game.marks.get(id)?.has(game.versions[game.index].id));
    if (phase === 'vote') {
      Object.assign(mine, { closed: open().filter(version => own(id, version)).map(version => version.id), mine: open().find(version => wrote(id, version))?.id ?? null, vote: game.votes.get(id) ?? null,
        marks: open().filter(version => game.marks.get(id)?.has(version.id)).map(version => version.id) });
    }
    if (phase === 'author') {
      const version = game.versions.find(candidate => own(id, candidate));
      Object.assign(mine, { line: version?.dropped ? null : version?.text ?? null, dropped: Boolean(version?.dropped), votes: version?.votes ?? 0, points: unit?.points ?? 0, mine: Boolean(version && wrote(id, version)), won: game.result.winners.includes(version) });
    }
    if (ENDING.includes(phase)) {
      const entry = game.places.find(place => place.unit === unit);
      Object.assign(mine, { place: entry?.place ?? null, points: unit?.points ?? 0, inBest: Boolean(unit && bestLine()?.version.units.has(unit)) });
    }
    return mine;
  }

  return { start, stop, hostState, presenceChanged, publicState, privateState, playerActions, hostActions,
    unavailable: () => deck.length ? null : 'scenesUnavailable', active: () => Boolean(game) };
}

// вид партии выбирает настройка на старте, в каждый момент идёт только один
function createDub(options) {
  const voice = createVoiceDub(options);
  const text = createTextDub(options);
  let microphone = false;
  const current = () => voice.active() ? voice : text;
  const next = () => microphone ? voice : text;
  function stop() {
    voice.stop();
    text.stop();
  }
  return {
    limits: { min: 2 }, stop,
    unavailable: () => next().unavailable(),
    start() {
      stop();
      return next().start();
    },
    configure(settings) {
      if (settings.dubMic !== undefined && typeof settings.dubMic !== 'boolean') return { error: 'Неверная настройка микрофона' };
      const refusal = voice.configure(settings);
      if (refusal) return refusal;
      microphone = settings.dubMic ?? microphone;
      return null;
    },
    rootState: room => ({ ...voice.rootState({ inLobby: room.inLobby && microphone }), dubMic: microphone }),
    playerActions: { ...voice.playerActions, ...text.playerActions },
    hostActions: { ...voice.hostActions, ...text.hostActions },
    presenceChanged(leftId) {
      voice.presenceChanged(leftId);
      text.presenceChanged();
    },
    publicState: () => current().publicState(),
    privateState: playerId => current().privateState(playerId),
    hostState(connection) {
      text.hostState(connection);
      return voice.hostState();
    },
    submitTake: voice.submitTake, takeFor: voice.takeFor, usage: voice.usage,
    active: () => current().active(),
  };
}

module.exports = { loadScenes, validateScene, loadGaps, validateGap, parseWav, cleanText, isRude, createDub, SCENES, SECONDS, SCENE_FILES, TAKE_MAX_BYTES };
