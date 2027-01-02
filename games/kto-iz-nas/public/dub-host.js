// запись с микрофона, включается настройкой dubMic
const DubVoiceHost = (() => {
  const tile = `
<button class="game-tile" type="button" data-mode="dub" aria-pressed="false">
  <svg class="game-tile-art" viewBox="0 0 120 90" aria-hidden="true"><rect x="12" y="15" width="96" height="60" rx="8" fill="#f3be63" stroke="#30342f" stroke-width="3"/><path d="M25 59h35m-35 8h48" stroke="#30342f" stroke-width="3"/><circle cx="83" cy="43" r="13" fill="#ee9878" stroke="#30342f" stroke-width="3"/></svg>
  <span class="game-tile-name">Не тот дубляж</span>
</button>`;
  const hostScreen = `
<section class="screen dub-screen" id="s-dub">
  <div class="top"><div><span id="dubKicker"></span><h1 id="dubTitle"></h1></div><span class="sketch-clock" id="dubClock"></span></div>
  <div class="dub-layout">
    <div class="dub-main"><div id="dubStage"></div></div>
    <aside class="dub-side"><div class="dub-status" id="dubStatus" role="status"></div><p class="dub-sub" id="dubSub"></p><ol class="dub-slots" id="dubSlots"></ol></aside>
  </div>
  <div class="dub-bar">
    <button class="btn" id="dubStartNow" data-dub="startNow">Начать запись</button>
    <button class="btn quiet" id="dubSoundCheck" data-dub="soundCheck">Проверить звук</button>
    <button class="btn quiet" id="dubExtend"><span id="dubExtendLabel"></span></button>
    <button class="btn quiet" id="dubReopen" data-dub="reopen">Вернуть реплику</button>
    <button class="btn quiet" id="dubFinish" data-dub="finish">Завершить с пропусками</button>
    <button class="btn" id="dubWatch" data-dub="watch">Смотреть дубляж</button>
    <button class="btn quiet" id="dubTexts" data-dub="showTexts">Показать реплики игроков</button>
    <button class="btn quiet" id="dubUnmute" data-dub="enableSound">Включить звук</button>
    <button class="btn quiet" id="dubReplay" data-dub="replay">С начала</button>
    <button class="btn" id="dubContinue" data-dub="continue">Дальше</button>
    <button class="btn" id="dubCloseVote" data-dub="closeVote">Закрыть голосование</button>
    <button class="btn" id="dubNextScene" data-dub="nextScene">Следующая сцена</button>
    <button class="btn quiet" id="dubSkipScene" data-dub="skipScene">Пропустить сцену</button>
    <button class="btn quiet" id="dubToLobby" data-dub="toLobby">В лобби</button>
    <button class="btn quiet" id="dubCancel" data-dub="cancel">Отменить раунд</button>
    <p class="dub-hint" id="dubHint"></p>
  </div>
</section>`;

  let $, api, locale, t, stage, sound, section;
  const clock = Dub.playClock();
  const retried = new Set();
  let S = null;
  let deadlineAt = 0;
  let showTexts = false;
  let note = '';
  let noteRound = '';

  const esc = value => String(value).replace(/[&<>"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[character]));
  const send = (action, body = {}) => api(action, { round: S.dub.id, v: S.dub.version, ...body });
  const roleOf = (dub, slotId) => Dub.pick(dub.scene.slots.find(slot => slot.id === slotId).role, locale);
  const visibleLines = () => S.dub.lines ?? S.dubHost?.lines ?? null;

  function slotRows(dub) {
    return dub.slots.map((slot, index) => {
      const label = slot.status === 'caption' ? t('captionLine', { role: roleOf(dub, slot.id) }) : t('playerLine', { role: roleOf(dub, slot.id), name: slot.ownerName });
      const status = t({ pending: 'statusPending', open: 'statusOpen', ready: 'statusReady', skipped: 'statusSkipped', caption: 'statusCaption' }[slot.status]);
      const current = dub.phase === 'record' && index === dub.active;
      return `<li ${current ? 'aria-current="step"' : ''}><b>${index + 1}</b><span>${esc(label)}</span><span class="dub-slot-state" data-status="${slot.status}">${status}</span></li>`;
    }).join('');
  }

  // after recording the list shows what will play, with the host's controls for each player line
  function lineRows(dub, lines) {
    return lines.map((line, index) => {
      const role = roleOf(dub, line.slot);
      const label = line.fromPlayer ? t('playerLine', { role, name: line.by }) : t('captionLine', { role });
      let detail = '';
      let controls = '';
      if (line.fromPlayer) {
        const broken = line.kind === 'voice' && sound.state(line.take) === null;
        if (line.hidden) detail = t('hiddenLine');
        else if (broken) detail = t('takeBroken');
        else if (line.kind === 'voice') detail = t('voiceLine');
        else if (dub.phase !== 'review' || showTexts) detail = `«${line.text}»`;
        if (broken && !retried.has(line.take)) controls += `<button type="button" class="dub-mini" data-retry="${esc(line.take)}">${t('takeRetry')}</button>`;
        controls += `<button type="button" class="dub-mini" data-hide="${esc(line.slot)}" data-hidden="${!line.hidden}">${t(line.hidden ? 'showLine' : broken ? 'useCaption' : 'hideLine')}</button>`;
      }
      const count = dub.phase === 'result' && dub.result.counts[line.slot] ? ` · ${t('votes', { count: dub.result.counts[line.slot] })}` : '';
      return `<li><b>${index + 1}</b><span>${esc(label)}${count}${detail ? `<small>${esc(detail)}</small>` : ''}</span><span class="dub-line-tools">${controls}</span></li>`;
    }).join('');
  }

  function resultText(dub) {
    const { result } = dub;
    if (dub.votable.length < 2 && !result.totalVotes) return [t('resultNoVote'), ''];
    if (!result.winners.length) return [t('resultNone'), ''];
    const names = result.winners.map(id => dub.lines.find(line => line.slot === id)).filter(Boolean)
      .map(line => t('playerLine', { role: roleOf(dub, line.slot), name: line.by }));
    return [t(result.winners.length > 1 ? 'resultTie' : 'resultWinner'), `${names.join(', ')} (${t('votes', { count: result.counts[result.winners[0]] })})`];
  }

  async function preload(dub) {
    const lines = visibleLines();
    if (!lines) return;
    const voices = lines.filter(line => line.kind === 'voice' && sound.state(line.take) === undefined);
    if (!voices.length) return;
    await Promise.all(voices.map(line => sound.load(line.take)));
    if (S?.dub?.id === dub.id) render(S);
  }

  async function restart() {
    const dub = S.dub;
    await Promise.all(dub.lines.filter(line => line.kind === 'voice').map(line => sound.load(line.take)));
    const position = clock.position();
    if (S?.dub !== dub || position === null) return;
    sound.schedule(dub.scene, dub.lines, position);
  }

  function render(state) {
    S = state;
    const dub = S.dub;
    if (!dub) return;
    if (noteRound !== `${dub.id}:${dub.phase}`) {
      noteRound = `${dub.id}:${dub.phase}`;
      note = '';
      if (dub.phase === 'intro') showTexts = false;
    }
    const scene = dub.scene;
    const seconds = Math.round(scene.durationMs / 1000);
    const lines = visibleLines();
    section.dataset.phase = dub.phase;
    stage.setScene(scene);
    deadlineAt = performance.now() + dub.deadlineInMs;
    $('dubKicker').textContent = `${t('game')} · ${t('round', { number: dub.number })}`;
    $('dubTitle').textContent = Dub.pick(scene.title, locale);
    $('dubClock').hidden = !(dub.phase === 'intro' || dub.phase === 'vote' || (dub.phase === 'record' && !dub.handoff));

    let status = '';
    let sub = '';
    const current = dub.slots[dub.active];
    if (dub.phase === 'intro') {
      status = Dub.pick(scene.tone, locale);
      sub = t('introStatus', { seconds, lines: Dub.lineCount(locale, scene.slots.length) });
    } else if (dub.phase === 'record') {
      const upcoming = dub.slots.find(slot => slot.status === 'pending');
      status = dub.handoff ? t(current?.status === 'skipped' ? 'slotSkipped' : 'slotAccepted') : t('recordingNow', { name: current?.ownerName ?? '' });
      sub = `${t('lineOf', { index: dub.active + 1, total: scene.slots.length })}. ${dub.handoff ? upcoming ? t('nextUp', { name: upcoming.ownerName }) : t('lastDone') : ''}`;
    } else if (dub.phase === 'review') {
      status = t('reviewStatus');
      sub = t('reviewLead');
    } else if (dub.phase === 'vote') {
      status = t('voteStatus');
      sub = `${t('voteLead')} ${t('voteCount', { count: dub.voted.length, total: S.players.filter(player => player.online).length })}`;
    } else if (dub.phase === 'result') {
      [status, sub] = resultText(dub);
    }
    $('dubStatus').textContent = status;
    $('dubSub').textContent = sub;
    $('dubSlots').innerHTML = lines && dub.phase !== 'play' ? lineRows(dub, lines) : slotRows(dub);

    const position = clock.position();
    const ended = position !== null && position > scene.durationMs;
    const silent = dub.phase === 'play' && !sound.running() && dub.lines.some(line => line.kind === 'voice');
    const buttons = {
      dubStartNow: dub.phase === 'intro',
      dubSoundCheck: dub.phase === 'intro' || dub.phase === 'review',
      dubExtend: dub.phase === 'record',
      dubReopen: dub.canReopen,
      dubFinish: dub.phase === 'record',
      dubWatch: dub.phase === 'review',
      dubTexts: dub.phase === 'review' && lines.some(line => line.kind === 'text' || (line.hidden && line.fromPlayer)),
      dubContinue: dub.phase === 'play',
      dubUnmute: silent,
      dubCloseVote: dub.phase === 'vote',
      dubNextScene: dub.phase === 'result',
      dubReplay: ['play', 'vote', 'result'].includes(dub.phase),
      dubSkipScene: dub.phase === 'review',
      dubCancel: dub.phase === 'intro' || dub.phase === 'record',
      dubToLobby: dub.phase === 'review' || dub.phase === 'result',
    };
    for (const [id, shown] of Object.entries(buttons)) $(id).hidden = !shown;
    $('dubExtend').disabled = dub.extended || dub.handoff;
    $('dubExtendLabel').textContent = t(dub.extended ? 'extendUsed' : 'extend');
    $('dubTexts').textContent = t(showTexts ? 'hideTexts' : 'showTexts');
    $('dubTexts').setAttribute('aria-pressed', String(showTexts));
    $('dubContinue').classList.toggle('quiet', !ended);
    $('dubHint').textContent = note || (
      dub.phase === 'intro' ? t('cancelHint')
      : dub.phase === 'record' ? `${t('finishHint')} ${dub.canReopen ? t('reopenHint') + ' ' : ''}${t('cancelHint')}`
      : dub.phase === 'play' ? silent ? t('soundBlocked') : ended ? t('sceneEnded') : t('playStatus')
      : '');

    if (clock.sync(dub.playback) && dub.lines) restart();
    preload(dub);
  }

  function tick() {
    const dub = S?.dub;
    if (dub) {
      const left = Math.max(0, deadlineAt - performance.now());
      $('dubClock').textContent = Dub.clockText(left);
      $('dubClock').classList.toggle('urgent', left > 0 && left <= 10000 && dub.phase === 'record');
      const position = clock.position();
      const duration = dub.scene.durationMs;
      if (dub.lines && position !== null && position >= 0 && position <= duration) stage.play(position, dub.lines);
      else {
        stage.rest();
        if (dub.phase === 'record' && dub.active >= 0) stage.showSlot(dub.active);
        else stage.showAt(dub.lines && position !== null && position > duration ? duration : 0);
        stage.mark(dub.phase === 'record' ? dub.active : -1, dub.slots.map(slot => slot.status));
        // the buttons change once when the scene runs out
        if (dub.phase === 'play' && position !== null && position > duration && $('dubContinue').classList.contains('quiet')) render(S);
      }
    }
    requestAnimationFrame(tick);
  }

  function init(options) {
    ({ $, api, locale } = options);
    t = Dub.strings(locale);
    section = $('s-dub');
    stage = Dub.stage($('dubStage'), locale);
    sound = Dub.audio(options.room, null);
    for (const element of section.querySelectorAll('[data-dub]')) element.textContent = t(element.dataset.dub);

    $('dubStartNow').onclick = () => send('dubAdvance');
    $('dubContinue').onclick = $('dubCloseVote').onclick = () => { sound.stop(); send('dubAdvance'); };
    $('dubExtend').onclick = () => send('dubExtend');
    $('dubReopen').onclick = () => send('dubReopen');
    $('dubFinish').onclick = () => send('dubFinish');
    $('dubCancel').onclick = () => send('dubCancel');
    $('dubToLobby').onclick = () => { sound.stop(); api('lobby'); };
    $('dubNextScene').onclick = $('dubSkipScene').onclick = () => { sound.stop(); send('dubNext'); };
    // the click is what lets the browser play sound later, so the context is unlocked right here
    $('dubWatch').onclick = $('dubReplay').onclick = async () => {
      await sound.unlock();
      send('dubPlay', { count: S.dub.playback?.count ?? 0 });
    };
    $('dubUnmute').onclick = async () => {
      if (await sound.unlock()) await restart();
      render(S);
    };
    $('dubSoundCheck').onclick = async () => {
      if (await sound.unlock()) sound.beep();
      note = t('soundPlayed');
      render(S);
    };
    $('dubTexts').onclick = () => { showTexts = !showTexts; render(S); };
    $('dubSlots').onclick = async event => {
      const hide = event.target.closest('[data-hide]');
      const retry = event.target.closest('[data-retry]');
      if (hide) send('dubHide', { slot: hide.dataset.hide, hidden: hide.dataset.hidden === 'true' });
      if (retry) {
        retried.add(retry.dataset.retry);
        sound.forget(retry.dataset.retry);
        render(S);
      }
    };
    requestAnimationFrame(tick);
  }

  function primary() {
    [...section.querySelectorAll('.dub-bar .btn:not(.quiet)')].find(button => !button.hidden && !button.disabled)?.click();
  }

  return { tile, hostScreen, t: (language, key) => Dub.strings(language)(key), initHost: init, renderHost: render, primary };
})();

// дубляж текстом: игроки пишут на телефонах, этот экран показывает ролик и произносит реплики
const DubTextHost = (() => {
  const hostScreen = `
<section class="screen dubline-screen" id="s-dubline">
  <div class="dubline-top"><h1 id="dublineTitle"></h1><strong id="dublineClock" role="timer"></strong></div>
  <div class="dubline-body">
    <div class="dubline-show" id="dublineShow">
      <div class="dubline-picture"><div id="dublineStage"></div></div>
      <div class="dubline-side"><p id="dublineTask"></p><p id="dublineStatus" role="status"></p></div>
      <p id="dublineCaption"><b></b> <span></span></p>
    </div>
    <ol id="dublineList" hidden></ol>
    <div id="dublineWinner" hidden></div>
    <div id="dublineFinal" hidden><div class="podium" id="dublinePodium" role="list"></div><p id="dublineRest"></p></div>
    <div id="dublineChorus" hidden><p></p><strong></strong><small></small></div>
  </div>
  <div class="bar">
    <button class="btn" id="dublineAgain"></button>
    <button class="btn quiet" id="dublineDrop"></button>
    <button class="btn quiet" id="dublineSound"></button>
    <button class="btn quiet" id="dublineLeave"></button>
    <strong id="dublineTogether" hidden></strong>
    <span id="dublineVoted" role="status" hidden></span>
  </div>
</section>`;

  const copy = {
    ru: {
      scene: 'Сцена {number} из {total}', version: 'Версия {number} из {total}', important: 'важным голосом', sleepy: 'сонным голосом',
      onPhone: 'Пиши на телефоне', ready: 'Готово {count} из {total}', repeated: 'Сцены пошли по второму кругу',
      picking: 'Команды выбирают', picked: 'Выбрали {count} из {total}', pickTask: 'Какая реплика пойдёт на экран?',
      vote: 'Чья реплика лучше?', voted: 'Ответили {count} из {total}', dropWhich: 'Какую версию скрыть?',
      replay: 'Победила версия {number}', replayTie: 'Победа общая: версии {list}', score: 'Счёт: {list}', together: 'Читаем вместе', quote: '«{text}»', won: 'Победа', tie: 'Ничья, победа общая', script: 'Победил сценарий', scriptBy: 'Запасная версия, без очков',
      noVotes: 'Никто не голосовал', noChoice: 'Голосования не было', noLines: 'Сегодня говорил сценарий', hidden: 'Реплика скрыта',
      team: 'Команда {number}', more: 'и ещё {count}', podium: 'Итоги дубляжа', end: 'Дубляж окончен', noPoints: 'Очков никто не набрал', place: 'место',
      chorus: 'Читаем хором', again: 'Ещё партия', drop: 'Скрыть', dropOne: 'Скрыть версию', dropCancel: 'Не скрывать', mute: 'Звука нет', unmute: 'Включить голос', allow: 'Включить звук',
      leave: 'В лобби', leaveSure: 'Выйти из партии?', paused: 'Нет связи с игрой', checkVoice: 'Проверить голос', checkText: 'Раз, два, три. Это говорит телевизор.',
      noVoice: 'Голоса нет, читаем вместе', micOn: 'Микрофон: включён', micOff: 'Микрофон: выключен', start: 'Минимум игроков: {min}',
      votes: { one: '{count} голос', few: '{count} голоса', many: '{count} голосов' }, points: { one: '{count} очко', few: '{count} очка', many: '{count} очков' },
    },
    en: {
      scene: 'Scene {number} of {total}', version: 'Version {number} of {total}', important: 'in an important voice', sleepy: 'in a sleepy voice',
      onPhone: 'Write on your phone', ready: 'Ready: {count} of {total}', repeated: 'Scenes are going round again',
      picking: 'Teams are choosing', picked: 'Chosen: {count} of {total}', pickTask: 'Which line goes on screen?',
      vote: 'Whose line is best?', voted: 'Answered: {count} of {total}', dropWhich: 'Which version to hide?',
      replay: 'Version {number} wins', replayTie: 'A shared win: versions {list}', score: 'Score: {list}', together: 'Read it together', quote: '“{text}”', won: 'Winner', tie: 'A tie, both win', script: 'The script wins', scriptBy: 'A spare line, no points',
      noVotes: 'Nobody voted', noChoice: 'There was no vote', noLines: 'The script spoke today', hidden: 'The line is hidden',
      team: 'Team {number}', more: 'and {count} more', podium: 'Dub results', end: 'That’s a wrap', noPoints: 'Nobody scored', place: 'place',
      chorus: 'All together now', again: 'Play again', drop: 'Hide', dropOne: 'Hide a version', dropCancel: 'Keep them all', mute: 'No sound', unmute: 'Turn voice on', allow: 'Turn sound on',
      leave: 'To lobby', leaveSure: 'Leave the game?', paused: 'Connection lost', checkVoice: 'Check the voice', checkText: 'One, two, three. This is your TV speaking.',
      noVoice: 'No voice here, we read together', micOn: 'Microphone: on', micOff: 'Microphone: off', start: 'Minimum players: {min}',
      votes: { one: '{count} vote', other: '{count} votes' }, points: { one: '{count} point', other: '{count} points' },
    },
    kk: {
      scene: '{number}-көрініс, барлығы {total}', version: '{number}-нұсқа, барлығы {total}', important: 'салтанатты дауыспен', sleepy: 'ұйқылы дауыспен',
      onPhone: 'Телефоныңа жаз', ready: 'Дайын: {count}/{total}', repeated: 'Көріністер екінші айналымға кетті',
      picking: 'Командалар таңдап жатыр', picked: 'Таңдады: {count}/{total}', pickTask: 'Экранға қай реплика шығады?',
      vote: 'Кімнің репликасы жақсы?', voted: 'Жауап берді: {count}/{total}', dropWhich: 'Қай нұсқаны жасырамыз?',
      replay: '{number}-нұсқа жеңді', replayTie: 'Жеңіс ортақ: {list}-нұсқалар', score: 'Есеп: {list}', together: 'Бірге оқимыз', quote: '«{text}»', won: 'Жеңіс', tie: 'Тең түсті, жеңіс ортақ', script: 'Сценарий жеңді', scriptBy: 'Қосалқы нұсқа, ұпайсыз',
      noVotes: 'Ешкім дауыс бермеді', noChoice: 'Дауыс беру болмады', noLines: 'Бүгін сценарий сөйледі', hidden: 'Реплика жасырылды',
      team: '{number}-команда', more: 'және тағы {count}', podium: 'Дубляж қорытындысы', end: 'Дубляж аяқталды', noPoints: 'Ешкім ұпай жинамады', place: 'орын',
      chorus: 'Хормен оқимыз', again: 'Тағы ойнау', drop: 'Жасыру', dropOne: 'Нұсқаны жасыру', dropCancel: 'Жасырмау', mute: 'Дыбыс жоқ', unmute: 'Дауысты қосу', allow: 'Дыбысты қосу',
      leave: 'Лоббиге', leaveSure: 'Ойыннан шығамыз ба?', paused: 'Байланыс жоқ', checkVoice: 'Дауысты тексеру', checkText: 'Бір, екі, үш. Сөйлеп тұрған теледидар.',
      noVoice: 'Дауыс жоқ, бірге оқимыз', micOn: 'Микрофон: қосулы', micOff: 'Микрофон: өшірулі', start: 'Кемінде {min} ойыншы керек',
      votes: { other: '{count} дауыс' }, points: { other: '{count} ұпай' },
    },
  };

  const FINAL = ['podium', 'chorus', 'end'];
  const TAP_GUARD_MS = 500; // второй клик двойного не должен достаться следующему экрану
  const SURE_MS = 600; // раньше второе «В лобби» ещё не подтверждение
  const CHARS_PER_MS = 0.014; // столько успевает обычный голос, дальше ускоряем до 1,2
  let host, $, locale, stage;
  let S = null; // снимок дубляжа, пока экран открыт
  let key = '';
  let origin = 0;
  let deadline = 0;
  let dropping = false;
  let leaving = 0;
  let leavingSince = 0;
  let guard = 0;
  let reported = null; // что сервер знает о голосе этого экрана
  let voice = null;
  let blocked = false; // браузер ждёт касания
  let speech = null;
  let said = '';
  let held = '';

  const t = (name, values = {}) => {
    const plural = typeof copy[locale][name] === 'object' ? copy[locale][name][new Intl.PluralRules(locale).select(values.count)] ?? copy[locale][name].other : copy[locale][name];
    return plural.replace(/\{(\w+)\}/g, (_, field) => values[field]);
  };
  const say = value => value?.[locale] ?? value?.ru ?? '';
  const put = (element, text) => { if (element.textContent !== text) element.textContent = text; };
  const quiet = () => !voice || blocked || S?.silent;
  const send = (action, body = {}) => host.api(action, { round: S.id, v: S.version, ...body });

  // ---------- голос ----------
  // только локальный голос нужного языка, текст игроков не уходит из комнаты
  function findVoice() {
    const all = window.speechSynthesis?.getVoices?.() ?? [];
    const fits = all.filter(item => item.localService && item.lang.toLowerCase().split(/[-_]/)[0] === locale);
    voice = fits.find(item => item.default) ?? fits[0] ?? null;
    report();
  }
  // без голоса сервер показывает версии быстрее
  function report() {
    const audible = Boolean(voice) && !blocked;
    if (reported === audible) return;
    reported = audible;
    host.api('dubScreen', { lang: locale, voice: audible });
  }
  function hold() {
    clearTimeout(guard);
    guard = setTimeout(() => { guard = 0; if (S) render(); }, TAP_GUARD_MS);
  }
  function hush() {
    speech = null;
    try { window.speechSynthesis?.cancel(); } catch {}
  }
  function speak(text, tone, roomMs, done) {
    hush();
    if (!voice) return;
    const line = new SpeechSynthesisUtterance(text);
    const current = { started: false };
    Object.assign(line, { voice, lang: voice.lang, pitch: tone === 'sleepy' ? .6 : .95,
      rate: Math.min(1.2, Math.max(tone === 'sleepy' ? .8 : 1, text.length / CHARS_PER_MS / roomMs)) });
    const finish = () => {
      if (speech !== current) return;
      speech = null;
      done?.();
    };
    line.onstart = () => { current.started = true; };
    line.onend = finish;
    line.onerror = event => {
      if (event.error === 'not-allowed' && speech === current) {
        blocked = true;
        report();
        if (S) render();
      }
      finish();
    };
    speech = current;
    // ссылка держит фразу живой: без неё chrome иногда теряет onend
    current.line = line;
    try { window.speechSynthesis.speak(line); } catch { finish(); }
  }

  // ---------- ролик ----------
  const clipMs = () => S.scene.endMs - S.scene.gapMs;
  function moment() {
    const { scene, phase, show } = S;
    const elapsed = performance.now() - origin;
    const lead = show?.leadMs ?? scene.gapMs - scene.startMs;
    const length = lead + clipMs();
    const looping = ['scene', 'write', 'pick'].includes(phase);
    const at = looping ? elapsed % (length + 1000) : elapsed;
    return { elapsed, lead, length, at, position: Math.min(scene.endMs - 1, scene.gapMs - lead + at), playing: at < length };
  }
  function play() {
    const { elapsed, lead, length, at, position, playing } = moment();
    const { scene, phase, show } = S;
    stage.showAt(position, playing);
    const answering = at >= lead;
    const caption = $('dublineCaption');
    const text = !answering ? say(scene.line.text) : show ? show.text ?? t('hidden') : '…';
    put(caption.firstChild, `${say(answering ? scene.gap.role : scene.line.role)}:`);
    put(caption.lastChild, text);
    caption.classList.toggle('is-answer', Boolean(show) && answering);
    $('dublineTogether').hidden = !(show && quiet() && answering);
    if (S.paused || quiet() || ['write', 'pick'].includes(phase) || elapsed > length + 5000) return;
    const part = answering && show ? 'answer' : 'line';
    const mark = `${key}:${part}`;
    const since = part === 'answer' ? elapsed - lead : elapsed;
    // страница, открытая посреди реплики, договаривать её не начинает
    if (said !== mark && since < 700 && (part === 'answer' || lead > 1000)) {
      said = mark;
      const { version } = S;
      if (part === 'line') speak(say(scene.line.text), 'important', lead);
      else if (show.text) speak(show.text, show.tone, clipMs(), () => { if (held === key && S?.version === version) send('dubHold', { done: true }); });
    }
    if (part === 'answer' && speech?.started && elapsed >= length && held !== key) {
      held = key;
      send('dubHold');
    }
  }
  function tick() {
    requestAnimationFrame(tick);
    if (!S) return;
    put($('dublineClock'), S.deadlineInMs ? String(Math.max(0, Math.ceil((deadline - performance.now()) / 1000))) : '');
    if (!$('dublineShow').hidden) play();
  }

  // ---------- экран ----------
  // имена и счёт отдаём разметкой: bdi переносится целиком вместе со своей запятой
  const whole = text => `<bdi>${esc(text)}</bdi>`;
  const row = (parts, mark = ',') => parts.map((part, index) => index < parts.length - 1 ? part.replace(/<\/bdi>$/, `${mark}</bdi>`) : part).join(' ');
  const few = (list, most) => row(list.slice(0, most).map(whole)) + (list.length > most ? ` ${whole(t('more', { count: list.length - most }))}` : '');
  const people = unit => unit.people.map(({ name }) => name);
  const short = unit => unit.team ? t('team', { number: unit.team }) : people(unit).join(', ');
  const listed = (unit, most) => unit.team ? `${whole(`${short(unit)}:`)} ${few(people(unit), most)}` : whole(short(unit));
  const names = unit => listed(unit, 3);
  // имён столько, сколько влезает под ступень, остальные числом
  function fits(unit, room) {
    const list = people(unit);
    let shown = 1;
    while (shown < list.length && list.slice(0, shown + 1).join(', ').length <= room) shown += 1;
    return shown;
  }
  function score(units, most) {
    if (!units.some(({ points }) => points)) return '';
    return t('score', { list: few(units.map(unit => `${short(unit)} — ${unit.points}`), most) });
  }
  const face = unit => unit.people[0]?.avatar ? `<span class="podium-avatar" aria-hidden="true">${AvatarArt.avatarSvg(unit.people[0].avatar)}</span>` : '';
  const esc = value => String(value).replace(/[&<>"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[character]));
  function fill(element, html) {
    if (element.dataset.html === html) return;
    element.dataset.html = html;
    element.innerHTML = html;
  }

  function title() {
    const { phase, show, number, total, result, teams } = S;
    if (phase === 'premiere') return t('version', show) + (teams ? ` · ${t(show.tone)}` : '');
    if (phase === 'pick') return t('picking');
    if (phase === 'vote') return t(dropping ? 'dropWhich' : 'vote');
    if (phase === 'replay') return show.tie ? t('replayTie', { list: show.tie.join(', ') }) : t('replay', show);
    if (phase === 'author') return result.reason ? t('scene', { number, total }) : result.winners.length > 1 ? t('tie') + (result.winners.length > 4 ? ` · ${t('votes', { count: result.votes })}` : '') : t(result.winners[0].spare ? 'script' : 'won');
    if (FINAL.includes(phase)) return t(phase);
    return t('scene', { number, total });
  }

  function render() {
    const { phase, scene } = S;
    const section = $('s-dubline');
    const showing = ['scene', 'write', 'pick', 'premiere', 'replay'].includes(phase);
    section.dataset.phase = phase;
    section.dataset.view = ['premiere', 'replay'].includes(phase) ? 'wide' : 'side';
    put($('dublineTitle'), title());
    $('dublineShow').hidden = !showing;
    if (!showing) $('dublineTogether').hidden = true;
    if (showing) stage.setScene({ ...scene, slots: [] });
    put($('dublineTask'), phase === 'pick' ? t('pickTask') : say(scene.gap.task));
    const progress = S.ready ? t('ready', S.ready) : S.picked ? t('picked', S.picked) : '';
    const hint = phase === 'pick' ? '' : S.repeated && phase === 'scene' ? t('repeated') : t('onPhone');
    fill($('dublineStatus'), `${hint ? `<span>${esc(hint)}</span>` : ''}<strong>${esc(progress)}</strong>`);

    $('dublineList').hidden = phase !== 'vote';
    if (phase === 'vote') {
      $('dublineList').dataset.count = S.versions.length;
      fill($('dublineList'), S.versions.map(({ id, number, text }) => {
        const inside = `<b>${number}</b><span>${esc(text)}</span>`;
        return `<li>${dropping ? `<button type="button" data-drop="${esc(id)}">${inside}</button>` : inside}</li>`;
      }).join(''));
    }

    const winners = phase === 'author' ? S.result.winners : [];
    $('dublineWinner').hidden = phase !== 'author';
    $('dublineWinner').dataset.count = winners.length;
    if (phase === 'author') {
      fill($('dublineWinner'), winners.map(({ text, spare, by }) => `<article><strong>${text === null ? esc(t('hidden')) : esc(t('quote', { text }))}</strong>
        <p>${by.length === 1 ? face(by[0]) : ''}<span>${spare ? esc(t('scriptBy')) : row(by.map(unit => winners.length > 2 ? whole(short(unit)) : names(unit)))}</span></p></article>`).join('')
        + (S.result.reason ? `<strong>${esc(t(S.result.reason))}</strong>` : '')
        + (winners.length && winners.length < 5 ? `<em>${esc(t('votes', { count: S.result.votes }))}</em>` : '')
        + `<footer>${score(S.result.score, winners.length > 6 ? 2 : winners.length > 4 ? 3 : winners.length > 1 ? 4 : 8)}</footer>`);
    }

    const podium = phase === 'podium' || phase === 'end';
    $('dublineFinal').hidden = !podium;
    if (podium) {
      const { places } = S.final;
      const top = places.filter(({ place }) => place).slice(0, 3);
      const order = [1, 0, 2].filter(index => top[index]).map(index => top[index]);
      $('dublinePodium').hidden = !top.length;
      $('dublinePodium').dataset.count = top.length;
      fill($('dublinePodium'), order.map(unit => `<div class="step place-${unit.place}" role="listitem"><div class="step-player">${face(unit)}
        <strong>${esc(short(unit))}</strong><span>${esc(t('points', { count: unit.points }))}</span>${unit.team ? `<small>${few(people(unit), fits(unit, 30))}</small>` : ''}</div>
        <div class="block"><span class="rank">${unit.place}</span><span class="rank-label">${esc(t('place'))}</span></div></div>`).join(''));
      const rest = places.slice(top.length).map(unit => listed(unit, fits(unit, 20)));
      fill($('dublineRest'), top.length ? row(rest, ' ·') : esc(t('noPoints')));
    }
    const { best } = S.final ?? {};
    $('dublineChorus').hidden = phase !== 'chorus';
    if (phase === 'chorus' && best) {
      const [line, text, by] = $('dublineChorus').children;
      put(line, `${say(best.line.role)}: ${say(best.line.text)}`);
      put(text, best.text);
      fill(by, best.spare ? esc(t('scriptBy')) : row(best.by.map(names)));
    }

    $('dublineAgain').hidden = !FINAL.includes(phase);
    const droppable = ['premiere', 'replay'].includes(phase) && S.show.text !== null;
    $('dublineVoted').hidden = phase !== 'vote';
    if (S.voted) put($('dublineVoted'), t('voted', S.voted));
    $('dublineDrop').hidden = !droppable && phase !== 'vote';
    $('dublineDrop').disabled = Boolean(guard);
    put($('dublineDrop'), t(phase !== 'vote' ? 'drop' : dropping ? 'dropCancel' : 'dropOne'));
    $('dublineSound').hidden = !voice || FINAL.includes(phase) || phase === 'vote' || phase === 'author';
    put($('dublineSound'), t(blocked ? 'allow' : S.silent ? 'unmute' : 'mute'));
    put($('dublineLeave'), t(leaving && !FINAL.includes(phase) ? 'leaveSure' : 'leave'));
  }

  function renderHost(state) {
    const next = state.dub;
    const nextKey = `${next.id}:${next.version}`;
    renderLobby(state);
    S = next;
    if (key !== nextKey) {
      key = nextKey;
      origin = performance.now() - S.elapsedMs;
      dropping = false;
      hush();
      hold();
    }
    deadline = performance.now() + S.deadlineInMs;
    render();
  }

  // ---------- лобби ----------
  function renderLobby(state) {
    const open = state?.phase === 'lobby' && state.mode === 'dub';
    $('dublineTools').hidden = !open;
    if (!open) return;
    put($('dublineCheck'), t('checkVoice'));
    $('dublineCheck').hidden = state.dubMic || !voice;
    put($('dublineNoVoice'), voice || state.dubMic ? '' : t('noVoice'));
    put($('dublineMic'), t(state.dubMic ? 'micOn' : 'micOff'));
    $('dublineMic').setAttribute('aria-pressed', String(state.dubMic));
  }
  // каркас зовёт это при каждой отрисовке чужого экрана, в том числе лобби
  function leaveHost() {
    if (S) {
      hush();
      stage.rest();
      S = null;
      key = '';
    }
    if (host) renderLobby(host.state());
  }

  function initHost(options) {
    host = options;
    ({ $, locale } = options);
    if (!copy[locale]) locale = 'ru';
    put($('dublineTogether'), t('together'));
    stage = Dub.stage($('dublineStage'), locale);
    document.querySelector('#s-lobby .start-panel').insertAdjacentHTML('afterbegin', `<div id="dublineTools" hidden>
      <p id="dublineNoVoice"></p><button type="button" id="dublineCheck"></button><button type="button" id="dublineMic"></button></div>`);
    findVoice();
    window.speechSynthesis?.addEventListener?.('voiceschanged', () => {
      findVoice();
      if (S) render();
      else renderLobby(host.state());
    });
    put($('dublineAgain'), t('again'));
    $('dublineAgain').onclick = () => { if (S && !guard) send('dubAgain'); };
    $('dublineDrop').onclick = () => {
      if (!S || guard) return;
      hold();
      if (S.phase !== 'vote') {
        hush();
        send('dubDrop', { version: S.show.id });
        return render();
      }
      dropping = !dropping;
      render();
    };
    $('dublineList').onclick = event => {
      const version = event.target.closest('[data-drop]')?.dataset.drop;
      if (!version || !S || guard) return;
      hold();
      dropping = false;
      send('dubDrop', { version });
      render();
    };
    $('dublineSound').onclick = () => {
      if (!S || guard) return;
      if (blocked) {
        blocked = false;
        report();
        said = '';
        return render();
      }
      if (!S.silent) hush();
      host.api('dubScreen', { silent: !S.silent });
    };
    // выход из партии просит второе нажатие, итоги отпускают сразу
    $('dublineLeave').onclick = () => {
      if (!S || (leaving && performance.now() - leavingSince < SURE_MS)) return;
      if (leaving || FINAL.includes(S.phase)) {
        clearTimeout(leaving);
        leaving = 0;
        return host.transition('lobby');
      }
      leavingSince = performance.now();
      leaving = setTimeout(() => { leaving = 0; if (S) render(); }, 3000);
      render();
    };
    $('dublineCheck').onclick = () => { blocked = false; report(); speak(t('checkText'), 'important', 4000); };
    $('dublineMic').onclick = () => host.api('settings', { dubMic: !host.state().dubMic });
    window.addEventListener('pagehide', hush);
    requestAnimationFrame(tick);
  }

  return { hostScreen, initHost, renderHost, leaveHost, primary: () => { if (S && FINAL.includes(S.phase)) send('dubAgain'); } };
})();

GameModes.dub = {
  tile: DubVoiceHost.tile,
  hostScreen: DubVoiceHost.hostScreen + DubTextHost.hostScreen,
  t: DubVoiceHost.t,
  screen: state => state.dub?.kind === 'text' ? 'dubline' : 'dub',
  initHost(options) {
    DubVoiceHost.initHost(options);
    DubTextHost.initHost(options);
  },
  renderHost(state) {
    if (state.dub?.kind === 'text') return DubTextHost.renderHost(state);
    DubTextHost.leaveHost();
    DubVoiceHost.renderHost(state);
  },
  leaveHost: DubTextHost.leaveHost,
  primary() {
    if (document.getElementById('s-dubline').classList.contains('on')) DubTextHost.primary();
    else DubVoiceHost.primary();
  },
};
