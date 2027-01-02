document.querySelectorAll('.drifters span').forEach(element => {
  element.style.setProperty('--x', `${3 + Math.random() * 92}%`);
  element.style.setProperty('--y', `${3 + Math.random() * 92}%`);
  element.style.setProperty('--turn', `${Math.round(Math.random() * 40 - 20)}deg`);
});
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const locale = ['ru', 'en', 'kk'].includes(params.get('shumyLang') || params.get('lang'))
  ? params.get('shumyLang') || params.get('lang')
  : 'ru';
const modeCopy = {
  ru: {
    vote:['Кто из нас?', 'Выбери, кто из друзей лучше подходит к вопросу.'],
    draw:['Рисуй и угадывай', 'Рисуй слово, пока остальные его угадывают.'],
    dub:['Не тот дубляж', 'Озвучьте немую сцену по одной реплике.'],
    crowd:['Угадай зал', 'Ответь и угадай, что выберет зал.'],
    quiz:['Квиз с уверенностью', 'Выбери ответ и ставку за уверенность.'],
    duel:['Дуэль нелепых ответов', 'Два ответа, один выбор зала.'],
    fake:['Фальшивое определение', 'Придумай значение слова и найди настоящее.'],
    telephone:['Телефон без слов', 'Рисунок становится фразой, фраза — новым рисунком.'],
    dictation:['Рисуй по словам', 'Один объясняет рисунок голосом, остальные рисуют и угадывают.'],
    show:['Покажи, не говори', 'Один показывает слово, остальные угадывают.'],
    impostor:['Самозванец', 'Дай подсказку, найди игрока с другой темой.'],
    tower:['Спаси башню', 'Команды отвечают, чтобы достроить общую башню.'],
    monster:['Монстр на подиуме', 'Собери монстра и проголосуй за образ.'],
  },
  en: {
    vote:['Who’s most likely?', 'Pick the friend who best fits the prompt.'],
    draw:['Draw and guess', 'Draw a word while everyone else guesses.'],
    dub:['Wrong Dub', 'Dub a silent scene, one line at a time.'],
    crowd:['Guess the Crowd', 'Answer, then predict what the group will choose.'],
    quiz:['Confident Quiz', 'Choose an answer and how confident you are.'],
    duel:['Duel of Absurd Answers', 'Two answers compete for the group’s pick.'],
    fake:['Fake Definition', 'Invent a definition, then find the real one.'],
    telephone:['Telephone Without Words', 'Pass a drawing and phrase along a chain.'],
    dictation:['Draw by Directions', 'One player gives directions; everyone draws and guesses.'],
    show:['Show, Don’t Tell', 'Act out a word while everyone guesses.'],
    impostor:['The Impostor', 'Give clues, then find who got a different topic.'],
    tower:['Save the Tower', 'Answer as a team to build one tower.'],
    monster:['Monster Runway', 'Build a monster and vote for your favorite.'],
  },
  kk: {
    vote:['Кім көбірек?', 'Сұраққа көбірек сай келетін досты таңда.'],
    draw:['Сурет сал да тап', 'Сөзді сал, қалғандары оны табады.'],
    dub:['Қате дубляж', 'Үнсіз көрініске кезекпен дауыс қос.'],
    crowd:['Көпшілікті тап', 'Жауап беріп, залдың таңдауын болжа.'],
    quiz:['Сенімді квиз', 'Жауап пен сенімділік деңгейін таңда.'],
    duel:['Күлкілі жауаптар жекпе-жегі', 'Екі жауаптың бірін зал таңдайды.'],
    fake:['Жалған анықтама', 'Мағына ойлап тап та, шын анықтаманы тап.'],
    telephone:['Сөзсіз телефон', 'Сурет пен сөйлем тізбекпен беріледі.'],
    dictation:['Айтқандай сал', 'Бір ойыншы түсіндіреді, қалғандары салады және табады.'],
    show:['Көрсет, айтпа', 'Сөзді қимылмен көрсет, қалғандары тапсын.'],
    impostor:['Жалған ойыншы', 'Ишара беріп, басқа тақырып алған ойыншыны тап.'],
    tower:['Мұнараны құтқар', 'Командамен жауап беріп, мұнара тұрғыз.'],
    monster:['Монстрлар подиумы', 'Монстр құрастырып, ұнағанына дауыс бер.'],
  },
};
for (const mode of Object.values(GameModes)) {
  if (mode.hostScreen) $('hostError').insertAdjacentHTML('beforebegin', mode.hostScreen);
  if (mode.tile) document.querySelector('#gameModes .game-grid').insertAdjacentHTML('beforeend', mode.tile);
}
document.querySelectorAll('#gameModes [data-mode]').forEach(button => {
  const mode = GameModes[button.dataset.mode];
  const [name, description] = modeCopy[locale][button.dataset.mode] ?? [mode.t(locale, 'game'), mode.t(locale, 'description')];
  button.querySelector('.game-tile-name').textContent = name;
  button.insertAdjacentHTML('beforeend', '<span class="game-tile-about"></span>');
  button.lastElementChild.textContent = description;
});
const text = {
  ru: {
    hostScreen:'Экран ведущего', joinFromPhone:'Заходите с телефона', closeGames:'Закрыть', quizGame:'Квиз с уверенностью', chooseGame:'Выбери игру',
    waiting:'Ждём игроков…', playerCount:'Игроков: {count}',
    chooseFirst:'Сначала выбери игру', playersMin:'Минимум игроков: {min}', playersNeed:'Не хватает: {missing}', playersLimit:'Сейчас {count}, максимум {max}', scenesUnavailable:'Нет доступных сцен', start:'Начать', showQr:'QR-код для входа',
    savingMode:'Сохраняем выбор…', checkingMode:'Сверяем игру. Можешь выбрать её снова.', retryMode:'Не удалось сверить игру. Выбери её ещё раз.', modeUnchanged:'Выбор не сохранился. Выбери игру ещё раз.',
    copyLink:'Скопировать ссылку', copied:'Ссылка скопирована', themeLabel:'Тема оформления',
    lightTheme:'Светлая тема', darkTheme:'Тёмная тема', spaceKey:'Пробел', fullscreen:'Полный экран',
    next:'Дальше', results:'Итоги', playAgain:'Ещё раунд', otherGame:'Другая игра',
    pointsLeader:'Лидер по очкам — {name}', pointsTie:'Ничья за первое место', noPoints:'Никто не набрал очков', transitionFailed:'Не удалось перейти. Попробуй ещё раз.',
    score:'{score} очков', place:'{place}-е место, {name}, {score} очков', rankLabel:'место',
    nobody:'Игрок вышел', you:'ты'
  },
  en: {
    hostScreen:'Host screen', joinFromPhone:'Join on your phone', closeGames:'Close', quizGame:'Confident quiz', chooseGame:'Choose a game',
    waiting:'Waiting for players…', playerCount:'Players: {count}',
    chooseFirst:'Choose a game first', playersMin:'Minimum players: {min}', playersNeed:'Still needed: {missing}', playersLimit:'Too many players: {count} (max {max})', scenesUnavailable:'No playable scenes available', start:'Start', showQr:'QR code to join',
    savingMode:'Saving your choice…', checkingMode:'Checking the game. You can select it again.', retryMode:'Could not check the game. Select it again.', modeUnchanged:'Your choice wasn’t saved. Select the game again.',
    copyLink:'Copy link', copied:'Link copied', themeLabel:'Theme',
    lightTheme:'Light theme', darkTheme:'Dark theme', spaceKey:'Space', fullscreen:'Full screen',
    next:'Next', results:'Results', playAgain:'Play again', otherGame:'Choose another game',
    pointsLeader:'Points leader — {name}', pointsTie:'Tied for first', noPoints:'No one scored', transitionFailed:'Could not advance. Try again.',
    score:'{score} points', place:'{place}: {name}, {score} points', rankLabel:'place',
    nobody:'Player left', you:'you'
  },
  kk: {
    hostScreen:'Жүргізуші экраны', joinFromPhone:'Телефоннан қосылыңдар', closeGames:'Жабу', quizGame:'Сенімді викторина', chooseGame:'Ойынды таңда',
    waiting:'Ойыншыларды күтіп отырмыз…', playerCount:'Ойыншылар: {count}',
    chooseFirst:'Алдымен ойынды таңда', playersMin:'Кемінде {min} ойыншы керек', playersNeed:'Тағы {missing} ойыншы керек', playersLimit:'Ойыншы тым көп: {count} (ең көбі {max})', scenesUnavailable:'Қолжетімді көріністер жоқ', start:'Бастау', showQr:'Қосылуға арналған QR-код',
    savingMode:'Таңдауыңды сақтап жатырмыз…', checkingMode:'Ойынды тексеріп жатырмыз. Оны қайта таңдай аласың.', retryMode:'Ойынды тексере алмадық. Оны қайта таңда.', modeUnchanged:'Таңдауың сақталмады. Ойынды қайта таңда.',
    copyLink:'Сілтемені көшіру', copied:'Сілтеме көшірілді', themeLabel:'Тақырып',
    lightTheme:'Ашық тақырып', darkTheme:'Қараңғы тақырып', spaceKey:'Бос орын', fullscreen:'Толық экран',
    next:'Әрі қарай', results:'Қорытынды', playAgain:'Қайта ойнау', otherGame:'Басқа ойын таңдау',
    pointsLeader:'Ұпай көшбасшысы — {name}', pointsTie:'Бірінші орын ортақ', noPoints:'Ешкім ұпай жинамады', transitionFailed:'Келесі кезеңге өту мүмкін болмады. Қайта көр.',
    score:'{score} ұпай', place:'{place}-орын, {name}, {score} ұпай', rankLabel:'орын',
    nobody:'Ойыншы шықты', you:'сен'
  }
}[locale];
for (const mode of Object.values(GameModes)) Object.assign(text, mode.hostText?.[locale]);
const t = (key, values = {}) => Object.entries(values).reduce((value, [name, replacement]) => value.replaceAll(`{${name}}`, () => String(replacement)), text[key] ?? text.ru[key] ?? key);
document.documentElement.lang = locale;
document.title = `${t('chooseGame')} · ${t('hostScreen')}`;
document.querySelectorAll('[data-text]').forEach(element => { element.textContent = t(element.dataset.text); });
document.querySelectorAll('[data-label]').forEach(element => element.setAttribute('aria-label', t(element.dataset.label)));
document.querySelectorAll('[data-theme-choice]').forEach(button => {
  const label = t(button.dataset.themeChoice === 'light' ? 'lightTheme' : 'darkTheme');
  button.setAttribute('aria-label', label);
  button.title = label;
});
$('qr').alt = t('showQr');
$('inviteLink').setAttribute('aria-label', t('copyLink'));
$('inviteLink').title = t('copyLink');
const room = params.get('room') || '';
const gamePicker = document.querySelector('.game-picker');
const eventsUrl = './events?' + new URLSearchParams({ room });
let S = null;
let modeSave = Promise.resolve();
let pendingTransition = null;
const transitionButtons = document.querySelectorAll('[data-transition]');
let pendingMode = null;
let modeNotice = '';
let stopModeCheck = null;
async function api(action, body = {}, signal, isCurrent) {
  $('hostError').textContent = '';
  try {
    const response = await fetch('./api/' + action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ room, ...body }), signal });
    if (!response.ok) {
      const result = await response.json();
      if (isCurrent) {
        if (isCurrent()) $('hostError').textContent = t(result.reason || 'transitionFailed', result);
        return false;
      }
      throw new Error(result.error);
    }
    return true;
  } catch (error) {
    if (isCurrent) {
      if (isCurrent()) $('hostError').textContent = t('transitionFailed');
    } else if (action !== 'settings') $('hostError').textContent = error instanceof TypeError ? (locale === 'ru' ? 'Нет связи с сервером' : locale === 'en' ? 'Connection lost' : 'Байланыс жоқ') : error.message;
    return false;
  }
}
function saveMode(mode) {
  if (pendingTransition || S?.phase !== 'lobby') return;
  if (mode === S.mode && !pendingMode) return;
  if (mode === pendingMode?.mode && pendingMode.status === 'savingMode') return;
  stopModeCheck?.();
  const selection = { mode, status:'savingMode' };
  pendingMode = selection;
  modeNotice = '';
  renderStart();
  modeSave = modeSave.then(async () => {
    if (pendingMode !== selection) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 4000);
    const saved = await api('settings', { mode }, controller.signal);
    window.clearTimeout(timeout);
    if (pendingMode !== selection || S.phase !== 'lobby') return;
    if (saved && S.mode === mode) {
      pendingMode = null;
      renderStart();
    } else {
      checkMode(selection);
    }
  });
}
function checkMode(selection) {
  selection.status = 'checkingMode';
  renderStart();
  const probe = new EventSource(eventsUrl);
  const timeout = window.setTimeout(retry, 4000);
  const close = () => {
    probe.close();
    window.clearTimeout(timeout);
    if (stopModeCheck === close) stopModeCheck = null;
  };
  stopModeCheck = close;
  function retry() {
    close();
    if (pendingMode !== selection || S.phase !== 'lobby') return;
    selection.status = 'retryMode';
    renderStart();
  }
  probe.onmessage = event => {
    close();
    if (pendingMode !== selection) return;
    const snapshot = JSON.parse(event.data);
    const current = snapshot.seq > S.seq ? snapshot : S;
    pendingMode = null;
    modeNotice = current.mode === selection.mode ? '' : 'modeUnchanged';
    if (current === snapshot) receiveState(snapshot);
    else if (S.phase === 'lobby') renderStart();
  };
  probe.onerror = retry;
  probe.addEventListener('missing', retry);
}
function transitionRound(state) {
  if (activeMode(state)?.versioned) return state[state.phase];
}

function transitionKey(state) {
  const mini = transitionRound(state);
  return [state.gameId, state.mode, state.phase, state.round, mini?.id, mini?.version,
    ...(mini?.chains?.map(chain => chain.done) ?? [])].join(':');
}

function renderTransition() {
  for (const button of transitionButtons) button.disabled = Boolean(pendingTransition);
  activeMode(S)?.renderPending?.(Boolean(pendingTransition));
  if (S.phase === 'lobby') renderStart();
}

function finishTransition() {
  const { timer, controller } = pendingTransition;
  pendingTransition = null;
  window.clearTimeout(timer);
  controller.abort();
  renderTransition();
}

async function transition(action) {
  if (pendingTransition || !S || (S.phase === 'lobby' && $('start').disabled)) return;
  const { gameId, phase, round, mode } = S;
  const mini = transitionRound(S);
  const key = transitionKey(S);
  const controller = new AbortController();
  const timer = window.setTimeout(() => {
    finishTransition();
    $('hostError').textContent = t('transitionFailed');
  }, 4000);
  const request = { key, timer, controller };
  pendingTransition = request;
  renderTransition();
  const isCurrent = () => pendingTransition === request;
  const ok = await api(action, { gameId, phase, mode, round: mini?.id ?? round, v: mini?.version, turnId: S.drawing?.id },
    controller.signal, isCurrent);
  if (!ok && isCurrent()) finishTransition();
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const byId = id => S.players.find(p => p.id === id);
const hostAvatar = p => `<span class="player-avatar" style="--player:${p.color}" aria-hidden="true">${AvatarArt.avatarSvg(p.avatar)}</span>`;
const pill = (p, text = p.name, extra = '') => `<span class="pill ${extra}"><span class="dot" style="--player:${p.color}"></span>${esc(text)}</span>`;
const lobbyPlayer = player => `<div class="lobby-player${player.name.length > 10 ? ' is-long' : ''}" role="listitem">${player.avatar ? `<span class="lobby-monster" title="${esc(AvatarArt.avatarTitle(player.avatar, locale))}" aria-hidden="true">${AvatarArt.avatarSvg(player.avatar)}</span>` : ''}
  <span>${esc(player.name)}${player.online ? '' : ` <small>${locale === 'en' ? 'Away' : locale === 'kk' ? 'Желіде жоқ' : 'Не в сети'}</small>`}</span></div>`;

const es = new EventSource(eventsUrl);
// an expired room sends the host back to /tv, which opens a fresh one
es.addEventListener('missing', () => { es.close(); location.replace('./tv' + location.search.replace(/([?&])room=[^&]*&?/, '$1').replace(/[?&]$/, '')); });
async function colorQrFinders() {
  const qr = $('qr');
  try {
    const response = await fetch(qr.src, { cache: 'no-store' });
    if (!response.ok) return;
    const image = new DOMParser().parseFromString(await response.text(), 'image/svg+xml').documentElement;
    const viewBox = image.getAttribute('viewBox').trim().split(/\s+/).map(Number);
    const size = viewBox[2];
    const moduleCount = size - 8;
    if (viewBox[3] !== size || moduleCount < 21) return;
    const palette = ['#355f50', '#a34d42', '#806018'];
    const offset = [...room].reduce((sum, character) => (sum + character.charCodeAt(0)) % palette.length, 0);
    const colors = palette.map((_, index) => palette[(index + offset) % palette.length]);
    const namespace = 'http://www.w3.org/2000/svg';
    const corners = [[4, 4], [moduleCount - 3, 4], [4, moduleCount - 3]];
    corners.forEach(([x, y], corner) => {
      [[0, 7, colors[corner]], [1, 5, '#fff'], [2, 3, colors[corner]]].forEach(([inset, side, fill]) => {
        const rect = document.createElementNS(namespace, 'rect');
        rect.setAttribute('x', String(x + inset));
        rect.setAttribute('y', String(y + inset));
        rect.setAttribute('width', String(side));
        rect.setAttribute('height', String(side));
        rect.setAttribute('fill', fill);
        image.append(rect);
      });
    });
    const source = new Blob([new XMLSerializer().serializeToString(image)], { type: 'image/svg+xml' });
    const sourceUrl = URL.createObjectURL(source);
    qr.addEventListener('load', () => URL.revokeObjectURL(sourceUrl), { once: true });
    qr.src = sourceUrl;
  } catch {}
}
$('qr').src = './qr.svg?' + new URLSearchParams({ room, lang: locale });
$('qr').addEventListener('load', colorQrFinders, { once: true });
$('roomCode').textContent = room;
const joinUrl = () => {
  const url = new URL(S?.joinUrl || location.href);
  url.searchParams.set('lang', locale);
  return url.href;
};
const playerCount = count => {
  if (locale === 'en') return `${count} ${count === 1 ? 'player' : 'players'}`;
  if (locale === 'kk') return `${count} ойыншы`;
  const lastTwo = count % 100;
  const ending = lastTwo >= 11 && lastTwo <= 14 ? 'игроков' : count % 10 === 1 ? 'игрок' : count % 10 >= 2 && count % 10 <= 4 ? 'игрока' : 'игроков';
  return `${count} ${ending}`;
};
es.onmessage = event => {
  if (S) activeMode(S)?.setHostConnection?.(true);
  receiveState(JSON.parse(event.data));
};
es.onerror = () => {
  if (S) activeMode(S)?.setHostConnection?.(false);
};
es.onopen = () => {
  if (S?.phase === 'lobby' && pendingMode?.status === 'retryMode') checkMode(pendingMode);
};

function receiveState(snapshot) {
  if (S && snapshot.seq <= S.seq) return;
  S = snapshot;
  if (pendingTransition && pendingTransition.key !== transitionKey(S)) finishTransition();
  if (S.phase !== 'lobby') {
    stopModeCheck?.();
    pendingMode = null;
    modeNotice = '';
  }
  render();
}

function show(name) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === 's-' + name)); }

function renderStart() {
  const start = S.lobbyStart;
  $('start').disabled = Boolean(pendingTransition || pendingMode || start.reason);
  $('start').hidden = !S.mode;
  gamePicker.classList.toggle('is-empty', !S.mode);
  const requirements = [];
  const requirement = S.mode && GameModes[S.mode].requirement?.(locale, start);
  if (requirement) requirements.push(requirement);
  if (S.mode && start.reason) requirements.push(...requirement ? [] : [t('playersMin', { min:start.min })], t(start.reason, start));
  const status = pendingMode?.status || modeNotice;
  if (status) requirements.push(t(status));
  const label = requirements.join(' · ');
  if ($('startHint').textContent !== label) $('startHint').textContent = label;
}

function render() {
  document.documentElement.dataset.gameMode = S.mode;
  document.documentElement.dataset.look = lookOf(S);
  show(screenOf(S));
  const active = activeMode(S);
  for (const mode of Object.values(GameModes)) if (mode !== active) mode.leaveHost?.();
  active?.renderHost(S);
  active?.renderPending?.(Boolean(pendingTransition));
  if (S.phase === 'lobby') {
    const selected = GameModes[S.mode]?.t(locale, 'game') ?? t('chooseGame');
    if ($('lobbyTitle').textContent !== selected) $('lobbyTitle').textContent = selected;
    document.title = `${selected} · ${t('hostScreen')}`;
    const players = S.players.length;
    $('count').textContent = players ? playerCount(players) : t('waiting');
    $('lobbyPlayers').innerHTML = S.players.map(lobbyPlayer).join('');
    for (const button of $('gameModes').querySelectorAll('[data-mode]')) {
      button.setAttribute('aria-pressed', String(button.dataset.mode === S.mode));
    }
    renderStart();
  }
  if (S.phase === 'final') {
    const ranked = S.standings.map(({ id, place }) => ({ ...byId(id), place }));
    const leader = ranked[0]?.place === 1 ? ranked[0] : null;
    const summary = !leader ? 'noPoints' : ranked[1]?.place === 1 ? 'pointsTie' : 'pointsLeader';
    $('finalSummary').textContent = t(summary, { name: leader?.name });
    const order = leader ? [1, 0, 2].filter(i => ranked[i]) : [];
    $('podium').hidden = !order.length;
    $('podium').dataset.count = String(order.length);
    $('podium').innerHTML = order.map(i => { const p = ranked[i];
      return `<div class="step place-${p.place}" role="listitem">
        <div class="step-player">
          <span class="podium-avatar" aria-hidden="true">${AvatarArt.avatarSvg(p.avatar)}</span>
          <span class="n">${esc(p.name)}</span><span class="s">${t('score', { score: p.score })}</span>
        </div>
        <div class="block"><span class="rank">${p.place}</span><span class="rank-label">${t('rankLabel')}</span></div>
      </div>`; }).join('');
    $('rest').innerHTML = ranked.slice(order.length).map(p => pill(p, p.place ? t('place', p) : p.name)).join('');
    const note = GameModes[S.mode]?.finalNote?.(S) ?? '';
    $('titles').hidden = !note;
    $('titles').textContent = note;
  }
}

// copies the join address, with a textarea fallback where the clipboard api is blocked
$('inviteLink').onclick = async () => {
  const link = joinUrl();
  try {
    await navigator.clipboard.writeText(link);
  } catch {
    const field = Object.assign(document.createElement('textarea'), { value: link });
    document.body.append(field);
    field.select();
    document.execCommand('copy');
    field.remove();
  }
  const button = $('inviteLink');
  button.classList.add('is-copied');
  $('inviteLinkLabel').textContent = t('copied');
  button.setAttribute('aria-label', t('copied'));
  button.title = t('copied');
  $('shareStatus').textContent = t('copied');
  clearTimeout(button.resetTimer);
  button.resetTimer = setTimeout(() => {
    button.classList.remove('is-copied');
    $('inviteLinkLabel').textContent = t('copyLink');
    button.setAttribute('aria-label', t('copyLink'));
    button.title = t('copyLink');
    $('shareStatus').textContent = '';
  }, 1600);
};
$('gameModes').onclick = e => {
  const mode = e.target.closest('[data-mode]')?.dataset.mode;
  if (mode) {
    saveMode(mode);
    // фокус не возвращаем: следующий пробел должен начать игру
    gamePicker.open = false;
  } else if (e.target.id === 'closeGames') closeGames();
};
function closeGames() {
  gamePicker.open = false;
  gamePicker.querySelector('summary').focus({ preventScroll: true });
}
$('start').onclick = $('again').onclick = () => transition('next');
$('finalLobby').onclick = () => transition('lobby');
const modeHost = {
  $, api, locale, room, t, esc, byId, pill, transition, transitionKey, events: es, state: () => S, avatar: hostAvatar,
  finalActions: { again: t('playAgain'), lobby: t('otherGame') },
  capacityHint: capacity => capacity.reason ? t(capacity.reason, capacity) : '',
};
for (const [id, mode] of Object.entries(GameModes)) {
  mode.initHost(modeHost);
  document.querySelectorAll(`[data-${id}]`).forEach(element => { element.textContent = mode.t(locale, element.dataset[id]); });
}
document.addEventListener('keydown', e => {
  if (e.repeat) return;
  if (gamePicker.open) {
    if (e.code === 'Escape') closeGames();
    return;
  }
  if ((e.code === 'Space' || e.code === 'Enter') && !e.target.closest('button, input, summary, a')) {
    e.preventDefault();
    if (['lobby', 'final'].includes(S?.phase)) transition('next');
    else if (S) activeMode(S)?.primary?.();
  }
  if (e.code === 'KeyF') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
});
