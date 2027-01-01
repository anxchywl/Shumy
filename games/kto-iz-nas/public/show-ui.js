GameModes.show = (() => {
  const tile = `
<button class="game-tile" type="button" data-mode="show" aria-pressed="false">
  <svg class="game-tile-art" viewBox="0 0 120 90" aria-hidden="true"><circle cx="45" cy="27" r="12" fill="#f3be63" stroke="#30342f" stroke-width="3"/><path d="M45 39v35m0-24-24 15m24-15 24 15M45 73 29 87m16-14 16 14" fill="none" stroke="#30342f" stroke-width="3"/><path d="M80 20h28v25H80l-8 8v-8h-5V20Z" fill="#fffaf1" stroke="#30342f" stroke-width="3"/></svg>
  <span class="game-tile-name" data-show="game">Покажи, не говори</span>
</button>`;
  const hostScreen = `
<section class="screen show-screen" id="s-show">
  <div class="top"><span id="showTurn"></span><span id="showRule"></span><span class="sketch-clock" id="showClock"></span></div>
  <div class="show-main">
    <h1 id="showTitle"></h1>
    <p id="showLabel"></p>
    <div class="show-stage" id="showStage"><strong id="showWord"></strong></div>
    <ol id="showPairs" hidden></ol>
    <div id="showAttempt" hidden><p id="showAttemptText"></p><button type="button" class="show-small" id="showAccept"></button><button type="button" class="show-small is-quiet" id="showHide"></button></div>
    <p id="showStatus" role="status"></p>
  </div>
  <div class="bar">
    <button class="btn" id="showAdvance"></button>
    <button class="btn" id="showNext"><svg class="icon" aria-hidden="true"><use href="./icons.svg#reset"/></svg><span id="showNextLabel"></span></button>
    <button class="btn quiet" id="showLobby"></button>
  </div>
</section>`;
  const phoneScreen = `
<section id="show" hidden>
  <p class="show-head"><span id="showTurn"></span><span id="showClock" role="timer"></span></p>
  <h1 id="showTitle" tabindex="-1"></h1>
  <p id="showLead"></p>
  <p id="showLabel"></p>
  <div class="show-stage" id="showStage"><strong id="showWord"></strong></div>
  <form id="showForm" novalidate>
    <label class="sr-only" for="showText" id="showTextLabel"></label>
    <input id="showText" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send">
    <button id="showGuess" type="submit"></button>
  </form>
  <button id="showMain" type="button"></button>
  <button class="show-quiet" id="showSkip" type="button"></button>
  <p id="showFeedback" role="status"></p>
</section>`;

  const copy = {
    ru: {
      game: 'Покажи, не говори', turn: 'Ход {turn} из {turns}', time: '{seconds} с', solved: 'Угадано: {solved}',
      call: 'Кто угадает?', callAgain: 'Нужен хотя бы один', warmup: 'А пока все вместе', volunteers: 'Вызвались: {count}',
      callLead: 'Ты угадываешь, зал показывает. Можно сидя.', volunteer: 'Я угадаю', volunteered: 'Ты в списке', volunteeredLead: 'Если желающих много, решит жребий.',
      back: 'Спиной к экрану', exitRule: 'Остальные показывают слово молча, с места', waiting: 'Ждём: {names}',
      youGuess: 'Угадываешь ты', youLead: 'Повернись спиной к экрану. Зал покажет слово, а ты пиши догадки сюда.', ready: 'Готово', readyDone: 'Сейчас начнём',
      crowdExit: 'Угадывает', crowdExitPair: 'Угадывают', crowdLead: 'Похлопай для смелости. Слово вот-вот появится, показывай его молча, с места.',
      silent: 'Показываем молча', showIt: 'Показывай молча', showLead: 'С места, вместе со всеми.', attempt: '{name}: «{text}»', noAttempt: 'Ждём первую догадку',
      accept: 'Засчитать', hide: 'Скрыть', hideMiss: 'Скрыть: {text}',
      guessTitle: 'Что показывает зал?', guessLabel: 'Твоя догадка', guess: 'Проверить', skip: 'Пропустить',
      wrong: '«{text}»: нет', already: 'Уже засчитано', moved: 'Это слово уже закрыто', rude: 'Такое на ТВ не покажем', late: 'Время вышло',
      counted: 'Верно! Новое слово', skipped: 'Новое слово', offline: 'Нет связи. Отправим, как только появится', otherTab: 'Игра открыта в другой вкладке',
      result: 'Угадано {solved} из {total}', turnAround: 'Обернись', turnAroundNames: '{names}, оборачивайся', turnAroundPair: '{names}, оборачивайтесь', misses: 'Загадано и услышано', words: 'Какие были слова', look: 'Догадки этого хода на экране.', lookWords: 'Слова этого хода на экране.',
      final: 'Зал угадал слов', best: 'Лучший ход: {names}, угадано {count}', bestMany: 'Лучшие ходы: {names}, угадано по {count}', pose: 'Замрите в общей позе', posePhone: 'Замри вместе со всеми в общей позе.', noneFinal: 'Слова победили. Зато разминка удалась', few: 'Осталось меньше трёх игроков',
      empty: 'Никто не вызвался', emptyLead: 'Возвращаемся в лобби', emptyFew: 'Нужно хотя бы трое',
      goExit: 'Начать ход', goAct: 'Показать слово', endTurn: 'Закончить ход', nextTurn: 'Следующий ход', toFinal: 'К итогам', lobby: 'В лобби', and: ' и ', more: 'и ещё {count}',
    },
    en: {
      game: 'Show, Don’t Tell', turn: 'Turn {turn} of {turns}', time: '{seconds} s', solved: 'Guessed: {solved}',
      call: 'Who will guess?', callAgain: 'We need at least one', warmup: 'Meanwhile, all together', volunteers: 'Volunteers: {count}',
      callLead: 'You guess, the room acts it out. Sitting is fine.', volunteer: 'I’ll guess', volunteered: 'You’re on the list', volunteeredLead: 'If there are many of you, we draw lots.',
      back: 'Turn your back to the screen', exitRule: 'Everyone else acts silently from their seat', waiting: 'Waiting for {names}',
      youGuess: 'You’re guessing', youLead: 'Turn your back to the screen. The room acts out a word, you type guesses here.', ready: 'Ready', readyDone: 'Starting now',
      crowdExit: 'Guessing now', crowdExitPair: 'Guessing now', crowdLead: 'Give them a clap. The word is coming, act it out silently from your seat.',
      silent: 'No talking', showIt: 'Act it out silently', showLead: 'From your seat, with everyone else.', attempt: '{name}: “{text}”', noAttempt: 'Waiting for the first guess',
      accept: 'Count it', hide: 'Hide', hideMiss: 'Hide: {text}',
      guessTitle: 'What is the room showing?', guessLabel: 'Your guess', guess: 'Check', skip: 'Skip',
      wrong: '“{text}”: no', already: 'Already counted', moved: 'That word is closed', rude: 'We won’t put that on the TV', late: 'Time is up',
      counted: 'Correct! New word', skipped: 'New word', offline: 'No connection. We’ll send it once you’re back', otherTab: 'The game is open in another tab',
      result: 'Guessed {solved} of {total}', turnAround: 'Turn around', turnAroundNames: '{names}, turn around', turnAroundPair: '{names}, turn around', misses: 'The word and the guess', words: 'The words were', look: 'The guesses are on the screen.', lookWords: 'The words are on the screen.',
      final: 'Words the room guessed', best: 'Best turn: {names}, {count} guessed', bestMany: 'Best turns: {names}, {count} guessed each', pose: 'Freeze in a group pose', posePhone: 'Freeze in a group pose with everyone.', noneFinal: 'The words won. Great warm-up though', few: 'Fewer than three players left',
      empty: 'Nobody volunteered', emptyLead: 'Going back to the lobby', emptyFew: 'We need at least three',
      goExit: 'Start turn', goAct: 'Show the word', endTurn: 'End turn', nextTurn: 'Next turn', toFinal: 'See results', lobby: 'Back to lobby', and: ' and ', more: 'and {count} more',
    },
    kk: {
      game: 'Көрсет, айтпа', turn: 'Кезек {turn}/{turns}', time: '{seconds} с', solved: 'Табылды: {solved}',
      call: 'Кім табады?', callAgain: 'Кемінде бір адам керек', warmup: 'Әзірге бәріміз бірге', volunteers: 'Ниет білдірді: {count}',
      callLead: 'Сен табасың, зал көрсетеді. Отырып ойнауға болады.', volunteer: 'Мен табамын', volunteered: 'Сен тізімдесің', volunteeredLead: 'Ниет білдірген көп болса, жеребе шешеді.',
      back: 'Экранға арқаңды бер', exitRule: 'Қалғандары сөзді орнынан үнсіз көрсетеді', waiting: 'Күтеміз: {names}',
      youGuess: 'Сен табасың', youLead: 'Экранға арқаңды бер. Зал сөзді көрсетеді, ал сен болжамыңды осында жаз.', ready: 'Дайынмын', readyDone: 'Қазір бастаймыз',
      crowdExit: 'Табатын ойыншы', crowdExitPair: 'Табатын ойыншылар', crowdLead: 'Қол шапалақтап қолда. Сөз қазір шығады, оны орныңнан үнсіз көрсет.',
      silent: 'Үнсіз көрсетеміз', showIt: 'Үнсіз көрсет', showLead: 'Орныңнан, бәрімен бірге.', attempt: '{name}: «{text}»', noAttempt: 'Алғашқы болжамды күтеміз',
      accept: 'Есептеу', hide: 'Жасыру', hideMiss: 'Жасыру: {text}',
      guessTitle: 'Зал нені көрсетіп тұр?', guessLabel: 'Болжамың', guess: 'Тексеру', skip: 'Өткізу',
      wrong: '«{text}»: жоқ', already: 'Бұл сөз есептелді', moved: 'Бұл сөз жабылды', rude: 'Мұндайды ТВ-да көрсетпейміз', late: 'Уақыт бітті',
      counted: 'Дұрыс! Жаңа сөз', skipped: 'Жаңа сөз', offline: 'Байланыс жоқ. Қосылған соң жібереміз', otherTab: 'Ойын басқа қойындыда ашық',
      result: 'Табылды: {solved}/{total}', turnAround: 'Бұрыл', turnAroundNames: '{names}, бұрыл', turnAroundPair: '{names}, бұрылыңдар', misses: 'Сөз және болжам', words: 'Мына сөздер болды', look: 'Осы кезектің болжамдары экранда.', lookWords: 'Осы кезектің сөздері экранда.',
      final: 'Зал тапқан сөздер', best: 'Үздік кезек: {names}, табылғаны {count}', bestMany: 'Үздік кезектер: {names}, әрқайсысында {count}', pose: 'Бәріміз бір қалыпта қатып қалайық', posePhone: 'Бәрімен бірге бір қалыпта қатып қал.', noneFinal: 'Сөздер жеңді. Есесіне жақсы қыздырындық', few: 'Үш ойыншыдан аз қалды',
      empty: 'Ешкім шықпады', emptyLead: 'Бөлмеге ораламыз', emptyFew: 'Кемінде үш ойыншы керек',
      goExit: 'Кезекті бастау', goAct: 'Сөзді көрсету', endTurn: 'Кезекті аяқтау', nextTurn: 'Келесі кезек', toFinal: 'Қорытындыға өту', lobby: 'Бөлмеге оралу', and: ' және ', more: 'және тағы {count}',
    },
  };
  const t = (locale, key, values = {}) => (copy[locale] ?? copy.ru)[key].replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
  const pick = (value, locale) => value?.[locale] ?? value?.ru ?? '';
  const newId = () => crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
  const nameList = (round, locale) => round.guessers.map(({ name }) => name).join(t(locale, 'and'));
  const waitingFor = round => round.guessers.filter(({ ready }) => round.waiting || !ready).map(({ name }) => name).join(', ');
  const write = (element, text) => {
    if (element.textContent !== text) element.textContent = text;
    element.hidden = !text;
  };
  let host, phone;

  // самый крупный кегль, при котором слова целиком стоят в своей плоскости
  function fit(element, max) {
    const box = element.parentElement;
    if (box.hidden || !box.clientWidth) return;
    const key = () => [element.textContent, max, innerWidth, innerHeight, box.clientWidth, box.clientHeight].join(':');
    if (element.dataset.fit === key()) return;
    element.style.fontSize = '16px';
    const style = getComputedStyle(box);
    const height = box.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    let low = 16;
    let high = max;
    while (high - low > 1) {
      const size = (low + high) / 2;
      element.style.fontSize = `${size}px`;
      if (element.scrollWidth <= element.clientWidth && element.offsetHeight <= height) low = size;
      else high = size;
    }
    element.style.fontSize = `${low}px`;
    element.dataset.fit = key();
  }

  function initHost(options) {
    host = { ...options, deadline: 0 };
    const { $, api, state } = host;
    const press = (action, values) => {
      const { id: round, turn, phase, call, word } = state().show;
      return api(action, { round, turn, phase, call, word, ...values });
    };
    $('showAdvance').onclick = () => press('showAdvance');
    $('showAccept').onclick = () => press('showAccept', { attempt: host.attempt });
    $('showHide').onclick = () => press('showHide', { attempt: host.attempt });
    $('showPairs').onclick = event => {
      const button = event.target.closest('[data-miss]');
      if (button) press('showHide', { attempt: Number(button.dataset.miss) });
    };
    // отказ приходит с причиной, каркас переводит её на язык экрана
    $('showNext').onclick = () => api('showNext', { round: state().show.id }, undefined, () => true);
    $('showLobby').onclick = () => host.transition('lobby');
    addEventListener('resize', () => { if (state()?.show) renderHost(state()); });
    requestAnimationFrame(tickHost);
  }
  function renderHost(state) {
    if (!host || !state.show) return;
    const { $, locale } = host;
    const round = state.show;
    const { phase, result, final } = round;
    const secret = state.showHost ?? {};
    host.deadline = performance.now() + round.deadlineInMs;
    $('s-show').dataset.showPhase = phase;
    const pair = round.guessers.length > 1;
    const names = nameList(round, locale);
    const finished = ['final', 'empty'].includes(phase);

    write($('showTurn'), finished ? t(locale, 'game') : phase === 'act' ? t(locale, 'solved', round) : t(locale, 'turn', round));
    write($('showRule'), phase === 'act' ? t(locale, 'silent') : '');
    write($('showTitle'), {
      call: () => t(locale, round.call > 1 ? 'callAgain' : 'call'), exit: () => t(locale, 'back'), act: () => '',
      result: () => t(locale, 'result', result), final: () => t(locale, 'final'), empty: () => t(locale, round.reason === 'few' ? 'emptyFew' : 'empty'),
    }[phase]());
    write($('showLabel'), {
      call: () => t(locale, 'warmup'), result: () => t(locale, pair ? 'turnAroundPair' : 'turnAroundNames', { names }),
      final: () => t(locale, 'pose'),
    }[phase]?.() ?? '');

    const big = { call: () => pick(round.warmup, locale), exit: () => names, act: () => pick(secret.word, locale), final: () => String(round.score) }[phase]?.() ?? '';
    $('showStage').hidden = !big;
    write($('showWord'), big);

    $('showPairs').hidden = phase !== 'result';
    if (result) renderPairs(result);

    const { attempt } = secret;
    host.attempt = attempt?.id;
    $('showAttempt').hidden = phase !== 'act';
    write($('showAttemptText'), attempt ? t(locale, 'attempt', attempt) : t(locale, round.waiting ? 'waiting' : 'noAttempt', { names: waitingFor(round) }));
    for (const id of ['showAccept', 'showHide']) $(id).hidden = !attempt;
    $('showAccept').textContent = t(locale, 'accept');
    $('showHide').textContent = t(locale, 'hide');

    write($('showStatus'), {
      call: () => t(locale, 'volunteers', { count: round.volunteers }),
      exit: () => round.waiting || round.guessers.some(({ ready }) => ready) ? t(locale, 'waiting', { names: waitingFor(round) }) : t(locale, 'exitRule'),
      final: () => finalText(round, locale), empty: () => t(locale, 'emptyLead'),
    }[phase]?.() ?? '');

    $('showAdvance').hidden = finished;
    $('showAdvance').classList.toggle('quiet', phase === 'act');
    $('showAdvance').textContent = finished ? '' : t(locale, { call: 'goExit', exit: 'goAct', act: 'endTurn', result: round.turn === round.turns ? 'toFinal' : 'nextTurn' }[phase]);
    $('showNext').hidden = !final;
    $('showNextLabel').textContent = host.finalActions.again;
    $('showLobby').textContent = final ? host.finalActions.lobby : t(locale, 'lobby');
    fit($('showWord'), innerHeight * (phase === 'call' ? .16 : .5));
    showTime(host, round);
  }
  function renderPairs({ pairs, words }) {
    const { $, locale } = host;
    const key = JSON.stringify([pairs, words]);
    if (host.pairs === key) return;
    host.pairs = key;
    $('showPairs').classList.toggle('is-words', !pairs.length);
    $('showPairs').setAttribute('aria-label', t(locale, pairs.length ? 'misses' : 'words'));
    $('showPairs').replaceChildren(...(pairs.length ? pairs : words.map(word => ({ word }))).map(({ id, word, text }) => {
      const item = document.createElement('li');
      const shown = document.createElement('strong');
      shown.textContent = pick(word, locale);
      item.append(shown);
      if (!text) return item;
      const miss = document.createElement('span');
      miss.textContent = locale === 'en' ? `“${text}”` : `«${text}»`;
      const hide = document.createElement('button');
      Object.assign(hide, { type: 'button', className: 'show-small is-quiet', textContent: t(locale, 'hide') });
      hide.dataset.miss = id;
      hide.setAttribute('aria-label', t(locale, 'hideMiss', { text }));
      item.append(miss, hide);
      return item;
    }));
  }
  function finalText(round, locale) {
    const { best, turns } = round.final;
    if (!best) return t(locale, 'noneFinal');
    const groups = turns.map(names => names.join(t(locale, 'and')));
    const names = groups.slice(0, 3).join(', ') + (groups.length > 3 ? ` ${t(locale, 'more', { count: groups.length - 3 })}` : '');
    return t(locale, turns.length > 1 ? 'bestMany' : 'best', { names, count: best });
  }
  function tickHost() {
    if (host.state()?.show) showTime(host, host.state().show);
    requestAnimationFrame(tickHost);
  }
  function showTime({ $, locale, deadline }, { phase }) {
    const left = Math.ceil(Math.max(0, deadline - performance.now()) / 1000);
    const label = t(locale, 'time', { seconds: left });
    if ($('showClock').textContent !== label) $('showClock').textContent = label;
    $('showClock').hidden = !left || phase === 'empty';
    $('showClock').classList.toggle('urgent', phase === 'act' && left <= 10);
  }

  function initPhone(options) {
    phone = { ...options, snapshot: null, wordKey: '', stepKey: '', solved: 0, sending: false, deadline: 0 };
    const { $ } = phone;
    $('showMain').onclick = () => send(phone.snapshot.show.phase === 'call' ? 'showVolunteer' : 'showReady');
    $('showSkip').onclick = () => {
      send('showSkip');
      $('showText').focus();
    };
    $('showForm').onsubmit = event => {
      event.preventDefault();
      const text = $('showText').value.trim();
      if (text && !$('showGuess').disabled) send('showGuess', { text });
      $('showText').focus();
    };
    $('showText').oninput = () => {
      keepDraft($('showText').value);
      redraw();
    };
    addEventListener('resize', () => { if (phone.snapshot?.show) redraw(); });
    requestAnimationFrame(tickPhone);
  }
  const redraw = () => renderPhone(phone.snapshot, phone.connected);
  // набранное переживает обновление страницы, но не смену слова
  function keepDraft(text) {
    try { sessionStorage.setItem('shumy-show-draft', JSON.stringify({ key: phone.wordKey, text })); } catch {}
  }
  function readDraft() {
    try {
      const { key, text } = JSON.parse(sessionStorage.getItem('shumy-show-draft')) ?? {};
      return key === phone.wordKey ? text : '';
    } catch { return ''; }
  }
  // запрос повторяется с тем же номером, пока открыт тот же шаг
  async function send(action, values = {}) {
    if (phone.sending || !phone.snapshot?.show) return;
    const { $, room, pid, locale } = phone;
    const { id: round, version: v, word, turn, phase } = phone.snapshot.show;
    const body = JSON.stringify({ room, pid, round, v, word, actionId: newId(), ...values });
    const current = () => {
      const now = phone.snapshot.show;
      return now?.id === round && now.turn === turn && now.phase === phase;
    };
    phone.sending = true;
    redraw();
    for (;;) {
      try {
        const response = await fetch(`./api/${action}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, signal: AbortSignal.timeout(4000) });
        if (response.status >= 500) throw new Error();
        const { result } = await response.json();
        if (!current()) break;
        // верный ответ и пропуск покажет новое слово из снимка
        if (['wrong', 'already', 'moved', 'rude', 'late'].includes(result)) $('showFeedback').textContent = t(locale, result, values);
        else if ($('showFeedback').textContent === t(locale, 'offline')) $('showFeedback').textContent = '';
        if (['wrong', 'rude'].includes(result) && $('showText').value.trim() === values.text) {
          $('showText').value = '';
          keepDraft('');
        }
        break;
      } catch {
        if (!current()) break;
        $('showFeedback').textContent = t(locale, 'offline');
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    phone.sending = false;
    redraw();
  }

  function renderPhone(state, connected) {
    if (!phone || !state?.show) return;
    const { $, locale } = phone;
    const round = state.show;
    const mine = state.showMine ?? {};
    const { phase, result } = round;
    Object.assign(phone, { snapshot: state, connected, deadline: performance.now() + round.deadlineInMs });
    const names = nameList(round, locale);
    const pair = round.guessers.length > 1;
    const guessing = phase === 'act' && mine.guesser;

    const stepKey = [round.id, round.turn, round.call, phase].join(':');
    if (phone.stepKey !== stepKey) {
      phone.stepKey = stepKey;
      $('showFeedback').textContent = '';
    }
    const wordKey = guessing ? [round.id, round.word].join(':') : '';
    const opened = phone.wordKey !== wordKey;
    if (opened) {
      if (phone.wordKey && wordKey) $('showFeedback').textContent = t(locale, round.solved > phone.solved ? 'counted' : 'skipped');
      phone.wordKey = wordKey;
      $('showText').value = wordKey ? readDraft() : '';
    }
    phone.solved = round.solved;

    $('show').dataset.showPhase = phase;
    $('show').classList.toggle('is-guesser', Boolean(mine.guesser));
    write($('showTurn'), ['final', 'empty'].includes(phase) ? '' : phase === 'act' ? t(locale, 'solved', round) : t(locale, 'turn', round));
    write($('showTitle'), {
      call: () => t(locale, mine.volunteered ? 'volunteered' : round.call > 1 ? 'callAgain' : 'call'),
      exit: () => mine.guesser ? t(locale, 'youGuess') : t(locale, pair ? 'crowdExitPair' : 'crowdExit'),
      act: () => t(locale, mine.guesser ? 'guessTitle' : 'showIt'),
      result: () => mine.guesser ? t(locale, 'turnAround') : t(locale, 'result', result),
      final: () => t(locale, 'final'), empty: () => t(locale, round.reason === 'few' ? 'emptyFew' : 'empty'),
    }[phase]());
    const waiting = t(locale, 'waiting', { names: waitingFor(round) });
    write($('showLead'), {
      call: () => t(locale, mine.volunteered ? 'volunteeredLead' : 'callLead'),
      exit: () => mine.guesser ? mine.ready ? waitingFor(round) ? waiting : t(locale, 'readyDone') : t(locale, 'youLead') : round.waiting ? waiting : t(locale, 'crowdLead'),
      act: () => mine.guesser ? '' : round.waiting ? waiting : t(locale, 'showLead'),
      result: () => `${mine.guesser ? `${t(locale, 'result', result)}. ` : ''}${t(locale, result.pairs.length ? 'look' : 'lookWords')}`,
      final: () => `${round.deadlineInMs > 0 ? `${t(locale, 'posePhone')} ` : ''}${round.reason === 'few' ? `${t(locale, 'few')}. ` : ''}${phone.finalWait}`,
      empty: () => `${t(locale, 'emptyLead')}.`,
    }[phase]());
    if (state.selfActive === false) write($('showLead'), t(locale, 'otherTab'));
    write($('showLabel'), phase === 'call' ? t(locale, 'warmup') : '');

    const big = { call: () => pick(round.warmup, locale), exit: () => mine.guesser ? '' : names, act: () => pick(mine.word, locale), result: () => result.solved ? `+${result.solved}` : '0', final: () => String(round.score) }[phase]?.() ?? '';
    $('showStage').hidden = !big;
    write($('showWord'), big);

    const blocked = state.selfActive === false || phone.sending;
    $('showForm').hidden = !guessing;
    write($('showTextLabel'), t(locale, 'guessLabel'));
    $('showText').placeholder = t(locale, 'guessLabel');
    $('showGuess').textContent = t(locale, 'guess');
    $('showGuess').disabled = blocked || !/[\p{L}\p{N}]/u.test($('showText').value);
    $('showSkip').hidden = !guessing;
    $('showSkip').textContent = t(locale, 'skip');
    $('showSkip').disabled = blocked;
    $('showMain').hidden = !(phase === 'call' && !mine.volunteered) && !(phase === 'exit' && mine.guesser && !mine.ready);
    $('showMain').textContent = t(locale, phase === 'call' ? 'volunteer' : 'ready');
    $('showMain').disabled = blocked;
    fit($('showWord'), Math.min(innerWidth * (phase === 'call' ? .085 : .3), phase === 'call' ? 40 : 160));
    showTime(phone, round);
    if (opened && guessing) $('showText').focus({ preventScroll: true });
  }
  function tickPhone() {
    if (phone.snapshot?.show) showTime(phone, phone.snapshot.show);
    requestAnimationFrame(tickPhone);
  }

  const primary = () => host.$(host.state().show?.phase === 'final' ? 'showNext' : 'showAdvance').click();
  return { tile, hostScreen, phoneScreen, versioned: true, t, initHost, renderHost, primary, initPhone, renderPhone };
})();
