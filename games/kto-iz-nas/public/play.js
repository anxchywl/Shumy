const $ = id => document.getElementById(id);
for (const mode of Object.values(GameModes)) {
  if (mode.phoneScreen) $('final').insertAdjacentHTML('beforebegin', mode.phoneScreen);
}
const screens = document.querySelectorAll('main > section');
const embedParameters = new URLSearchParams(location.search);
const embeddedPlayer = embedParameters.get('shumyEmbed') === 'player';
const embedParentOrigin = embedParameters.get('shumyParentOrigin') || location.origin;
const copy = {
  ru:{ enterName:'Введи имя', nameVisible:'Имя будет видно на общем экране.', roomCode:'Код комнаты', next:'Продолжить', yourName:'Твоё имя', joinGame:'Войти в игру', joining:'Входим…', enterCode:'Введи код', checkingRoom:'Проверяем код…', roomRequired:'Введи код комнаты.', codeVisible:'Код комнаты виден на экране ведущего.', invalidCode:'Сверь 8 символов кода на ТВ. В коде нет 0, O, 1 и I.', roomNotFound:'Комната не найдена. Сверь код на ТВ.', enterNameError:'Введи имя', noConnection:'Нет связи с сервером. Попробуй ещё раз.', connectionLost:'Восстанавливаем связь…', connecting:'Подключаемся…', connected:'На связи', lobbyTitle:'Ты в игре!', waiting:'Ждём, когда ведущий начнёт игру.', choosing:'Ведущий ещё выбирает игру.', playersNeed:'До старта не хватает игроков: {missing}.', playersLimit:'Сейчас игроков {count}, максимум {max}. Ведущий может выбрать другую игру.', scenesUnavailable:'Для этой игры нет доступных сцен.', offline:'Не в сети', leaveRoom:'Назад', roomJoined:'Ты подключился к комнате', playersInRoom:'Игроки в комнате', leaveTitle:'Выйти из комнаты?', leaveCopy:'Ты покинешь эту комнату и вернёшься на страницу входа.', stay:'Остаться', confirmLeave:'Выйти', you:'ты', players:'Игроки',
    results: 'Итоги', finalWait: 'Ведущий выбирает, во что сыграть дальше.', finalPlace: '{place}-е место', finalPoints: 'Всего очков — {score}', finalNoPoints: 'У тебя 0 очков', finalAudience: 'Сыграешь в следующем раунде' },
  en:{ enterName:'Enter your name', nameVisible:'Your name will appear on the shared screen.', roomCode:'Room code', next:'Continue', yourName:'Your name', joinGame:'Join game', joining:'Joining…', enterCode:'Enter room code', checkingRoom:'Checking code…', roomRequired:'Please enter a room code.', codeVisible:'Find the room code on the host screen.', invalidCode:'Check the 8 characters on the TV. The code never uses 0, O, 1 or I.', roomNotFound:'Room not found. Check the code on the TV.', enterNameError:'Enter your name', noConnection:'Could not reach the server. Try again.', connectionLost:'Reconnecting…', connecting:'Connecting…', connected:'Connected', lobbyTitle:'You’re in!', waiting:'Waiting for the host to start the game.', choosing:'The host is still choosing a game.', playersNeed:'Waiting for {missing} more to join.', playersLimit:'There are {count} players. This game allows up to {max}. The host can pick another game.', scenesUnavailable:'There are no playable scenes for this game.', offline:'Away', leaveRoom:'Back', roomJoined:'Connected to the room', playersInRoom:'Players in this room', leaveTitle:'Leave the room?', leaveCopy:'You’ll leave this room and return to the join page.', stay:'Stay here', confirmLeave:'Leave room', you:'you', players:'Players',
    results: 'Results', finalWait: 'The host decides what to play next.', finalPlace: 'Place {place}', finalPoints: 'Total points — {score}', finalNoPoints: 'You scored 0 points', finalAudience: 'You can play in the next round' },
  kk:{ enterName:'Атыңды енгіз', nameVisible:'Атың ортақ экранда көрінеді.', roomCode:'Бөлме коды', next:'Жалғастыру', yourName:'Атың', joinGame:'Ойынға қосылу', joining:'Қосылып жатыр…', enterCode:'Бөлме кодын енгіз', checkingRoom:'Кодты тексеріп жатырмыз…', roomRequired:'Бөлме кодын енгіз.', codeVisible:'Бөлме коды жүргізуші экранында.', invalidCode:'Экрандағы 8 таңбаны тексер. Кодта 0, O, 1 және I болмайды.', roomNotFound:'Бөлме табылмады. Экрандағы кодты тексер.', enterNameError:'Атыңды енгіз', noConnection:'Серверге қосылмады. Қайталап көр.', connectionLost:'Қайта қосылып жатыр…', connecting:'Қосылып жатыр…', connected:'Қосылды', lobbyTitle:'Ойынға қосылдың!', waiting:'Жүргізуші ойынды бастағанша күте тұр.', choosing:'Жүргізуші ойын таңдап жатыр.', playersNeed:'Бастауға тағы {missing} ойыншы керек.', playersLimit:'Қазір {count} ойыншы бар, ең көбі {max} ойыншы ойнай алады. Жүргізуші басқа ойын таңдай алады.', scenesUnavailable:'Бұл ойынға қолжетімді көріністер жоқ.', offline:'Желіде жоқ', leaveRoom:'Артқа', roomJoined:'Бөлмеге қосылдың', playersInRoom:'Бөлмедегі ойыншылар', leaveTitle:'Бөлмеден шығасың ба?', leaveCopy:'Бөлмеден шығып, қосылу бетіне қайтасың.', stay:'Қалу', confirmLeave:'Шығу', you:'сен', players:'Ойыншылар',
    results: 'Қорытынды', finalWait: 'Келесі ойынды жүргізуші таңдайды.', finalPlace: '{place}-орын', finalPoints: 'Жалпы ұпай — {score}', finalNoPoints: 'Сенде 0 ұпай', finalAudience: 'Келесі раундта ойнай аласың' }
}[playerLocale];
for (const mode of Object.values(GameModes)) Object.assign(copy, mode.phoneText?.[playerLocale]);
const t = (key, values = {}) => (copy[key] ?? key).replace(/\{(\w+)\}/g, (token, name) => values[name] ?? token);
document.querySelectorAll('[data-i18n]').forEach(element => { element.textContent = t(element.dataset.i18n); });
document.querySelectorAll('[data-i18n-aria-label]').forEach(element => { element.setAttribute('aria-label', t(element.dataset.i18nAriaLabel)); });
$('gameBrand').textContent = '';
$('lobbyHeading').textContent = t('lobbyTitle');
document.title = 'Shumy · ' + t('joinGame');
if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') {
  $('homeLink').href = `${location.protocol}//${location.hostname}:8080/`;
}
const stored = key => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const save = (key, value) => {
  try { localStorage.setItem(key, value); } catch {}
};
const pid = stored('kto.pid') || (crypto.randomUUID?.() ??
  Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join(''));
save('kto.pid', pid);
$('name').value = stored('kto.name') || '';
const roomCodePattern = /^[A-HJ-NP-Z2-9]{8}$/;
const normalizeCode = value => value.replace(/[\s-]+/g, '').replace(/[a-z]/g, letter => letter.toUpperCase());
const room = normalizeCode(embedParameters.get('room') || '');
const hasRoom = roomCodePattern.test(room);

let state = null;
let gameName = '';
let connected = false;
let roomConfirmed = false;
let joinRequest = null;
let roomEvents = null;
let screen = 'join';
let embeddedJoinNotified = false;
const roomUpdates = new EventTarget();

function closeRoomEvents() {
  const source = roomEvents;
  roomEvents = null;
  source?.close();
}

function roomMissing(message) {
  closeRoomEvents();
  roomConfirmed = false;
  connected = false;
  joinRequest?.abort();
  state = null;
  gameName = '';
  $('gameBrand').textContent = '';
  $('roomInput').value = room;
  askForRoom(message);
  $('roomInput').setAttribute('aria-invalid', 'true');
  render();
}

function openRoomEvents() {
  closeRoomEvents();
  roomUpdates.dispatchEvent(new MessageEvent('connecting'));
  const source = new EventSource('./events?' + new URLSearchParams({ room, pid }));
  roomEvents = source;
  source.onmessage = event => {
    if (roomEvents === source) receiveRoomSnapshot(event);
  };
  source.onerror = () => {
    if (roomEvents !== source) return;
    connected = false;
    roomUpdates.dispatchEvent(new MessageEvent('lost'));
    render();
    if (!state && !$('joinForm').hidden) $('joinStatus').textContent = t('connectionLost');
  };
  source.addEventListener('missing', () => {
    if (roomEvents === source) roomMissing(t('roomNotFound'));
  });
  source.addEventListener('ink', event => {
    if (roomEvents === source) roomUpdates.dispatchEvent(new MessageEvent('ink', { data: event.data }));
  });
}

function receiveRoomSnapshot(event) {
  state = JSON.parse(event.data);
  document.documentElement.dataset.gameMode = state.mode;
  gameName = GameModes[state.mode]?.t(playerLocale, 'game') ?? '';
  $('gameBrand').textContent = gameName;
  document.title = gameName ? `${gameName} · Шуми` : `Shumy · ${t('joinGame')}`;
  const me = currentPlayer();
  if (me) confirmName(me.name);
  roomConfirmed = true;
  connected = true;
  render();
}

async function post(action, payload, signal) {
  const response = await fetch('./api/' + action, {
    method:'POST',
    headers:{ 'Content-Type':'application/json' },
    body:JSON.stringify({ room, pid, ...payload }),
    signal,
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.error || (playerLocale === 'en' ? 'Please try again' : playerLocale === 'kk' ? 'Қайталап көр' : 'Попробуй ещё раз'));
    error.missing = result.missing === true;
    throw error;
  }
  return result;
}

function makePill(player) {
  const pill = document.createElement('li');
  pill.className = 'pill' + (player.online ? '' : ' off');
  const name = document.createElement('span');
  name.className = 'roster-name';
  name.textContent = player.name + (player.id === state.selfId ? ` (${t('you')})` : '');
  if (!player.online) {
    const status = document.createElement('small');
    status.className = 'roster-status';
    status.textContent = t('offline');
    name.append(status);
  }
  if (player.avatar) {
    const monster = document.createElement('span');
    monster.className = 'player-avatar monster-avatar';
    monster.title = AvatarArt.avatarTitle(player.avatar, playerLocale);
    monster.innerHTML = AvatarArt.avatarSvg(player.avatar);
    pill.append(monster, name);
    return pill;
  }
  const avatar = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  avatar.setAttribute('viewBox', '0 0 24 24');
  avatar.setAttribute('aria-hidden', 'true');
  avatar.classList.add('player-avatar');
  const head = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  head.setAttribute('cx', '12');
  head.setAttribute('cy', '8');
  head.setAttribute('r', '4');
  const body = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  body.setAttribute('d', 'M4.5 20a7.5 7.5 0 0 1 15 0');
  body.setAttribute('fill', 'none');
  body.setAttribute('stroke', 'currentColor');
  body.setAttribute('stroke-width', '2');
  body.setAttribute('stroke-linecap', 'round');
  avatar.append(head, body);
  pill.append(avatar, name);
  return pill;
}

function currentPlayer() {
  return state?.players.find(player => player.id === state.selfId);
}

function canJoin() {
  return roomConfirmed && !joinRequest && !currentPlayer();
}

function confirmName(name) {
  if (stored('kto.name') !== name) save('kto.name', name);
  $('name').value = name;
  $('joinError').textContent = '';
}

function render() {
  const me = currentPlayer();
  const nextScreen = me ? screenOf(state) : 'join';
  if (screen !== nextScreen) {
    $('error').textContent = '';
    screen = nextScreen;
    for (const section of screens) section.hidden = section.id !== screen;
  }
  document.documentElement.dataset.playerScreen = screen;
  $('leaveRoom').hidden = screen !== 'lobby';
  if (embeddedPlayer) {
    document.documentElement.dataset.embed = screen === 'join' ? 'player' : 'active';
    if (screen !== 'join' && !embeddedJoinNotified) {
      embeddedJoinNotified = true;
      window.parent.postMessage({ type:'shumy-player-joined' }, embedParentOrigin);
    }
  }
  const connection = connected ? t('connected') : state ? t('connectionLost') : t('connecting');
  $('connection').textContent = connection;
  $('joinStatus').hidden = connected || $('joinForm').hidden;
  $('joinStatus').textContent = connection;
  $('connection').classList.toggle('is-connected', connected);
  $('joinButton').disabled = !canJoin();
  $('joinButton').querySelector('span').textContent = joinRequest ? t('joining') : t('joinGame');
  const active = me && activeMode(state);
  for (const mode of Object.values(GameModes)) if (mode !== active) mode.leavePhone?.();
  active?.renderPhone(state, connected);

  if (screen === 'lobby') {
    const modeHeading = $('lobbyMode');
    modeHeading.hidden = !gameName;
    if (modeHeading.textContent !== gameName) modeHeading.textContent = gameName;
    const start = state.lobbyStart;
    const reason = !connected ? 'connectionLost' : start.reason === 'chooseFirst' ? 'choosing' : start.reason ?? 'waiting';
    const wait = t(reason, start);
    if ($('lobbyWait').textContent !== wait) $('lobbyWait').textContent = wait;
    $('roster').setAttribute('aria-label', t('players'));
    $('roster').replaceChildren(...state.players.map(makePill));
  } else if (screen === 'final') {
    const standing = state.standings.find(player => player.id === me.id);
    $('place').textContent = standing?.place ? t('finalPlace', standing) : t(standing ? 'finalNoPoints' : 'finalAudience');
    $('finalScore').hidden = !standing?.place;
    $('finalScore').textContent = standing?.place ? t('finalPoints', me) : '';
  }
}

function askForRoom(message = '') {
  $('roomForm').hidden = false;
  $('joinForm').hidden = true;
  document.querySelector('#join h1').textContent = t('enterCode');
  document.querySelector('#join .join-copy').textContent = t('codeVisible');
  $('joinError').textContent = message;
}
if (!hasRoom) {
  $('roomInput').value = room;
  askForRoom(room ? t('invalidCode') : '');
  if (room) $('roomInput').setAttribute('aria-invalid', 'true');
}

$('roomInput').oninput = () => {
  $('roomInput').removeAttribute('aria-invalid');
  $('joinError').textContent = '';
};

function checkRoom(code) {
  return new Promise((resolve, reject) => {
    const probe = new EventSource('./events?' + new URLSearchParams({ room:code }));
    function finish(callback, value) {
      window.clearTimeout(timeout);
      probe.close();
      callback(value);
    }
    const timeout = window.setTimeout(() => finish(reject), 4000);
    probe.onmessage = () => finish(resolve, true);
    probe.addEventListener('missing', () => finish(resolve, false));
    probe.onerror = () => finish(reject);
  });
}

// reload only after the room code resolves to a live room
$('roomForm').onsubmit = async event => {
  event.preventDefault();
  const button = $('roomButton');
  if ($('roomForm').hidden || button.disabled) return;
  const input = $('roomInput');
  const code = normalizeCode(input.value);
  input.value = code;
  if (!roomCodePattern.test(code)) {
    $('joinError').textContent = t(code ? 'invalidCode' : 'roomRequired');
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    return;
  }
  button.disabled = true;
  button.querySelector('span').textContent = t('checkingRoom');
  input.removeAttribute('aria-invalid');
  $('joinError').textContent = '';
  try {
    const found = await checkRoom(code);
    if (input.value !== code) return;
    if (found) {
      const params = new URLSearchParams(location.search);
      params.set('room', code);
      location.search = params;
    } else {
      $('joinError').textContent = t('roomNotFound');
      input.setAttribute('aria-invalid', 'true');
      input.focus();
    }
  } catch {
    if (input.value !== code) return;
    $('joinError').textContent = t('noConnection');
    input.focus();
  } finally {
    button.disabled = false;
    button.querySelector('span').textContent = t('next');
  }
};

$('joinForm').onsubmit = async event => {
  event.preventDefault();
  if (!canJoin()) return;
  const name = $('name').value.trim();
  if (!name) {
    $('joinError').textContent = t('enterNameError');
    $('name').focus();
    return;
  }
  const controller = new AbortController();
  joinRequest = controller;
  $('joinError').textContent = '';
  render();
  const timeout = window.setTimeout(() => controller.abort(), 4000);
  try {
    if (!connected) openRoomEvents();
    const result = await post('join', { name }, controller.signal);
    if (roomConfirmed) confirmName(currentPlayer()?.name ?? result.name);
  } catch (error) {
    if (!roomConfirmed) return;
    if (error.missing) {
      roomMissing(error.message);
      return;
    }
    const me = currentPlayer();
    if (me) confirmName(me.name);
    else $('joinError').textContent = controller.signal.aborted || error instanceof TypeError ? t('noConnection') : error.message;
  } finally {
    window.clearTimeout(timeout);
    joinRequest = null;
    render();
  }
};

$('leaveRoom').onclick = () => $('leaveRoomDialog').showModal();
$('stayInRoom').onclick = () => $('leaveRoomDialog').close();
$('confirmLeave').onclick = async () => {
  $('confirmLeave').disabled = true;
  try { await post('leave', {}, AbortSignal.timeout(1500)); } catch {}
  closeRoomEvents();
  if (embeddedPlayer) {
    window.parent.postMessage({ type:'shumy-player-leave' }, embedParentOrigin);
    return;
  }
  const joinUrl = new URL('/', location.href);
  joinUrl.searchParams.set('lang', playerLocale);
  location.assign(joinUrl.href);
};

const modePhone = {
  $, room, pid, locale: playerLocale, t, post, render, updates: roomUpdates, finalWait: t('finalWait'),
  state: () => state, connected: () => connected,
  reconnect() {
    connected = false;
    render();
    openRoomEvents();
  },
};
for (const mode of Object.values(GameModes)) mode.initPhone(modePhone);
if (hasRoom) {
  openRoomEvents();
  render();
}
