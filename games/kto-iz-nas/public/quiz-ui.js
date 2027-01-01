GameModes.quiz = (() => {
  const tile = `
<button class="game-tile" type="button" data-mode="quiz" aria-pressed="false">
  <svg class="game-tile-art" viewBox="0 0 120 90" aria-hidden="true">
    <g stroke="#30342f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
      <path d="M48 58c0-8-10-12-10-26a22 22 0 0 1 44 0c0 14-10 18-10 26Z" fill="#f3be63"/>
      <path d="M50 66h20m-16 8h12" fill="none"/>
      <path d="M30 16l6 5m54-5-6 5M24 34h8m56 0h8" fill="none"/>
      <rect x="14" y="78" width="92" height="8" rx="4" fill="#fffaf1"/>
      <rect x="14" y="78" width="62" height="8" rx="4" fill="#7fb59f"/>
    </g>
  </svg>
  <span class="game-tile-name" data-text="quizGame">Квиз с уверенностью</span>
</button>`;
  const hostScreen = `
<section class="screen quiz-screen" id="s-quiz">
  <div class="top"><span id="quizRound"></span><span class="sketch-clock" id="quizClock"></span></div>
  <div class="quiz-main">
    <h1 id="quizQuestion"></h1>
    <p id="quizAnswer" role="status" hidden></p>
    <ol id="quizStakes" hidden></ol>
    <ol id="quizOptions" hidden></ol>
    <ol id="quizNumbers" hidden></ol>
    <p id="quizFact" hidden></p>
    <ol id="quizTable" hidden></ol>
    <div class="podium" id="quizPodium" role="list" hidden></div>
    <p id="quizStatus" role="status"></p>
  </div>
  <div class="bar"><button class="btn" id="quizAdvance"></button><button class="btn quiet" id="quizPause"></button><button class="btn quiet" id="quizVoid"></button><button class="btn quiet" id="quizLobby"></button></div>
</section>`;
  const phoneScreen = `
<section id="quiz" hidden>
  <p class="quiz-head"><span id="quizPhase"></span><span id="quizClock" role="timer"></span></p>
  <h1 id="quizQuestion" tabindex="-1"></h1>
  <p id="quizLead" role="status"></p>
  <ol id="quizRules" hidden></ol>
  <div id="quizAsk" hidden>
    <div id="quizOptions"></div>
    <form id="quizNumberForm" novalidate><label for="quizNumber" id="quizUnit"></label><input id="quizNumber" type="text" inputmode="numeric" maxlength="9" autocomplete="off" enterkeyhint="done"></form>
    <fieldset id="quizConfidence"><legend id="quizConfidenceLabel"></legend><div id="quizConfidenceOptions"></div></fieldset>
    <button type="button" id="quizDone"></button>
  </div>
  <div id="quizForecast" hidden>
    <p id="quizForecastLabel"></p>
    <div id="quizForecastOptions"></div>
    <button type="button" class="quiz-quiet" id="quizEdit"></button>
  </div>
  <div id="quizOutcome" hidden><strong id="quizPoints"></strong><p id="quizDetails"></p></div>
  <p id="quizHistoryLabel" hidden></p>
  <ol id="quizHistory" hidden></ol>
  <p id="quizFeedback" role="alert"></p>
</section>`;

  const copy = {
    ru: {
      game: 'Квиз с уверенностью', rule: 'Выбери ответ и поставь на него очки', rulePhone: 'Чем смелее ставка, тем больше выигрыш и потеря',
      stake0: 'Наугад', stake1: 'Думаю', stake2: 'Точно', right: 'верно {points}', wrong: 'мимо {points}',
      round: 'Вопрос {number} из {total}', last: 'Последний вопрос, ставки вдвое', time: '{seconds} с',
      answered: 'Ответили: {count} из {total}', numberHint: 'Напиши число на телефоне', betHint: 'Поставь на любое, можно чужое', betCount: 'Поставили: {count} из {total}',
      closing: 'Ещё можно передумать', suspense: 'Какой ответ верный?', suspenseNumber: 'Какое число ближе?', look: 'Смотри на ТВ',
      sure: '«Точно»: {total}, верно {right}', nobody: 'Никто не ответил', noNumber: 'Никто не назвал число', betsOn: 'ставок: {count}',
      voided: 'Вопрос снят, очки вернулись', pausedHost: 'Пауза', pausedTv: 'Ждём, когда вернётся ТВ',
      table: 'Кто впереди', final: 'Итоги квиза', noPoints: 'Никто не набрал очков', more: 'и ещё {count}', points: 'Очков: {points}',
      intuition: 'Чутьё: {names}. Ближе всех к верному числу', intuitionTimes: 'Чутьё: {names}. Дважды ближе всех к верному числу',
      start: 'Открыть вопрос', close: 'Закрыть ответы', closeBets: 'Закрыть ставки', next: 'Дальше', showAll: 'Показать всех', finish: 'К итогам',
      pause: 'Пауза', resume: 'Продолжить', void: 'Снять вопрос', lobby: 'В лобби',
      pick: 'Выбери ответ и ставку', stakeLabel: 'Твоя ставка', noStake: 'Без ставки: +{points}, если верно', done: 'Готово', send: 'Отправить число', edit: 'Изменить', mine: 'твоё',
      your: 'Твой ответ: {answer}', yourBet: 'Ставка на {answer}', saved: 'Принято, можно изменить',
      ask_answer: 'А сколько игроков ответят верно?', answer0: 'Никто', answer1: 'Меньше половины', answer2: 'Половина или больше', answer3: 'Все',
      ask_number: 'Какие числа назовёт зал?', number0: 'Меньше верного', number1: 'Больше верного', ask_bet: 'На какое число поставят чаще?',
      hit: 'Прогноз про зал сбылся', miss: 'Прогноз про зал не сбылся', correct: 'Верно', incorrect: 'Мимо', skipped: 'Без ответа', skippedBet: 'Без ставки', bonus: 'за ближайшее число', score: 'Всего очков: {score}',
      practice: 'Пока разминка без очков', practiceRight: 'Верно: {answer}', practiceWrong: 'Верный ответ: {answer}', check: 'Проверить', wait: 'Следующий вопрос уже с тобой',
      yourPlace: 'Твоё место: {place}', placeSoon: 'Место узнаешь на ТВ', yourAnswers: 'Твои ответы', rightAnswer: 'Верно: {answer}',
      offline: 'Нет связи. Отправим, когда она вернётся', late: 'Ответ не успел дойти, время вышло', sending: 'Отправляем',
      zero: 'Пока ни у кого нет очков', double: 'ставки вдвое', yourNumber: 'Твоё число: {number}',
    },
    en: {
      game: 'Confident Quiz', rule: 'Pick an answer and bet points on it', rulePhone: 'The bolder the bet, the more you win or lose',
      stake0: 'Guess', stake1: 'I think so', stake2: 'Certain', right: 'right {points}', wrong: 'wrong {points}',
      round: 'Question {number} of {total}', last: 'Last question, double bets', time: '{seconds} s',
      answered: 'Answered: {count} of {total}', numberHint: 'Type a number on your phone', betHint: "Bet on any number, even someone else's", betCount: 'Bets in: {count} of {total}',
      closing: 'You can still change your mind', suspense: 'Which answer is right?', suspenseNumber: 'Which number is closest?', look: 'Look at the TV',
      sure: '“Certain” bets: {total}, {right} paid off', nobody: 'Nobody answered', noNumber: 'Nobody named a number', betsOn: 'bets: {count}',
      voided: 'Question cancelled, points restored', pausedHost: 'Paused', pausedTv: 'Waiting for the TV to come back',
      table: 'Who is ahead', final: 'Quiz results', noPoints: 'Nobody scored any points', more: 'and {count} more', points: 'Points: {points}',
      intuition: 'Best instinct: {names}. Closest to the right number', intuitionTimes: 'Best instinct: {names}. Closest to the right number twice',
      start: 'Open question', close: 'Close answers', closeBets: 'Close bets', next: 'Next', showAll: 'Show everyone', finish: 'To results',
      pause: 'Pause', resume: 'Resume', void: 'Cancel question', lobby: 'Back to lobby',
      pick: 'Pick an answer and a bet', stakeLabel: 'Your bet', noStake: 'No bet: +{points} if right', done: 'Done', send: 'Send number', edit: 'Change', mine: 'yours',
      your: 'Your answer: {answer}', yourBet: 'Your bet is on {answer}', saved: 'Saved, you can change it',
      ask_answer: 'How many players will get it right?', answer0: 'Nobody', answer1: 'Less than half', answer2: 'Half or more', answer3: 'Everyone',
      ask_number: 'Will the room guess too low or too high?', number0: 'Too low', number1: 'Too high', ask_bet: 'Which number will get the most bets?',
      hit: 'You read the room right', miss: 'The room surprised you', correct: 'Right', incorrect: 'Wrong', skipped: 'No answer', skippedBet: 'No bet', bonus: 'for the closest number', score: 'Total points: {score}',
      practice: 'A warm-up without points', practiceRight: 'Right: {answer}', practiceWrong: 'Right answer: {answer}', check: 'Check', wait: 'You are in from the next question',
      yourPlace: 'You are #{place}', placeSoon: 'Your place appears on the TV', yourAnswers: 'Your answers', rightAnswer: 'Right: {answer}',
      offline: 'No connection. We will send it when you are back', late: 'Your answer did not arrive in time', sending: 'Sending',
      zero: 'Nobody has any points yet', double: 'double bets', yourNumber: 'Your number: {number}',
    },
    kk: {
      game: 'Сенімді квиз', rule: 'Жауапты таңда да, ставка қой', rulePhone: 'Ставка батыл болған сайын ұтыс та, шығын да көп',
      stake0: 'Жобалап', stake1: 'Ойлаймын', stake2: 'Анық', right: 'дұрыс {points}', wrong: 'қате {points}',
      round: '{number}-сұрақ, барлығы {total}', last: 'Соңғы сұрақ, ставка екі есе', time: '{seconds} с',
      answered: 'Жауап берді: {count}/{total}', numberHint: 'Санды телефонға жаз', betHint: 'Кез келген санға ставка қой, өзгенікі де болады', betCount: 'Ставка қойды: {count}/{total}',
      closing: 'Әлі де өзгертуге болады', suspense: 'Қай жауап дұрыс?', suspenseNumber: 'Қай сан жақынырақ?', look: 'Теледидарға қара',
      sure: '«Анық»: {total}, дұрысы {right}', nobody: 'Ешкім жауап бермеді', noNumber: 'Ешкім сан атамады', betsOn: 'ставка: {count}',
      voided: 'Сұрақ алынып тасталды, ұпай қайтарылды', pausedHost: 'Үзіліс', pausedTv: 'Теледидардың қосылуын күтеміз',
      table: 'Кім алда', final: 'Квиз қорытындысы', noPoints: 'Ешкім ұпай жинамады', more: 'тағы {count}', points: 'Ұпай: {points}',
      intuition: 'Түйсігі мықты: {names}. Дұрыс санға ең жақын', intuitionTimes: 'Түйсігі мықты: {names}. Дұрыс санға екі рет ең жақын',
      start: 'Сұрақты ашу', close: 'Жауапты жабу', closeBets: 'Ставканы жабу', next: 'Әрі қарай', showAll: 'Бәрін көрсету', finish: 'Қорытындыға',
      pause: 'Үзіліс', resume: 'Жалғастыру', void: 'Сұрақты алып тастау', lobby: 'Бөлмеге оралу',
      pick: 'Жауап пен ставканы таңда', stakeLabel: 'Сенің ставкаң', noStake: 'Ставкасыз: дұрыс болса +{points}', done: 'Дайын', send: 'Санды жіберу', edit: 'Өзгерту', mine: 'сенікі',
      your: 'Жауабың: {answer}', yourBet: 'Ставкаң: {answer}', saved: 'Қабылданды, өзгертуге болады',
      ask_answer: 'Қанша ойыншы дұрыс жауап береді?', answer0: 'Ешкім', answer1: 'Жартысынан азы', answer2: 'Жартысы не көбі', answer3: 'Бәрі',
      ask_number: 'Зал қандай сандар атайды?', number0: 'Дұрысынан аз', number1: 'Дұрысынан көп', ask_bet: 'Қай санға көбірек ставка қойылады?',
      hit: 'Зал туралы болжамың дұрыс', miss: 'Зал туралы болжамың қате', correct: 'Дұрыс', incorrect: 'Қате', skipped: 'Жауап жоқ', skippedBet: 'Ставка жоқ', bonus: 'ең жақын сан үшін', score: 'Барлық ұпай: {score}',
      practice: 'Әзірге ұпайсыз жаттығу', practiceRight: 'Дұрыс: {answer}', practiceWrong: 'Дұрыс жауап: {answer}', check: 'Тексеру', wait: 'Келесі сұрақтан бастап ойнайсың',
      yourPlace: 'Сенің орның: {place}', placeSoon: 'Орныңды теледидардан көресің', yourAnswers: 'Сенің жауаптарың', rightAnswer: 'Дұрысы: {answer}',
      offline: 'Байланыс жоқ. Қосылған соң жібереміз', late: 'Жауап уақытында жетпеді', sending: 'Жіберіп жатырмыз',
      zero: 'Әзірге ешкімде ұпай жоқ', double: 'ставка екі есе', yourNumber: 'Сенің саның: {number}',
    },
  };
  const hostText = {
    ru: { quizEmpty: 'Новые вопросы в этой комнате закончились. Выбери другую игру' },
    en: { quizEmpty: 'This room has no new questions left. Pick another game' },
    kk: { quizEmpty: 'Бұл бөлмеде жаңа сұрақ қалмады. Басқа ойын таңда' },
  };
  const phoneText = hostText;
  const t = (locale, key, values = {}) => (copy[locale] ?? copy.ru)[key].replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
  // короткая частица после дефиса не должна уезжать на следующую строку
  const pick = (value, locale) => (value?.[locale] ?? value?.ru ?? '').replace(/-(?=\p{L}{1,3}(?!\p{L}))/gu, '\u2011');
  // по http в локальной сети randomUUID недоступен
  const newId = () => crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
  const signed = points => points > 0 ? `+${points}` : points < 0 ? `−${-points}` : '0';
  // тонкий пробел между тысячами не даёт длинному числу переноситься
  const spaced = number => String(number).replace(/\B(?=(\d{3})+$)/g, '\u202f');
  const unitLabel = (unit, locale) => {
    const word = pick(unit, locale);
    return `${word.charAt(0).toLocaleUpperCase(locale)}${word.slice(1)}:`;
  };
  const answerText = ({ kind, options, unit }, answer, locale) => kind === 'number' ? `${unitLabel(unit, locale)} ${spaced(answer)}` : pick(options[answer], locale);
  const stakeName = (index, locale) => locale === 'en' ? `“${t(locale, `stake${index}`)}”` : `«${t(locale, `stake${index}`)}»`;
  function make(tag, text, className) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
  }
  function stakeItem(stake, index, locale) {
    const item = make('li');
    item.append(make('strong', t(locale, `stake${index}`)), make('span', t(locale, 'right', { points: signed(stake.win) })), make('span', t(locale, 'wrong', { points: signed(-stake.lose) })));
    return item;
  }
  let host = null;
  let phone = null;

  function initHost(options) {
    host = { ...options, deadline: 0 };
    const { $, api, state, transition } = host;
    const send = (action, extra) => {
      const round = state()?.quiz;
      if (round) api(action, { round: round.id, v: round.version, ...extra?.(round) });
    };
    $('quizAdvance').onclick = () => { if (!$('quizAdvance').hidden) send('quizAdvance'); };
    $('quizPause').onclick = () => send('quizPause', round => ({ paused: !round.paused }));
    $('quizVoid').onclick = () => send('quizVoid');
    $('quizLobby').onclick = () => transition('lobby');
    window.addEventListener('resize', () => { if (state()?.quiz && state().phase === 'quiz') renderHost(state()); });
    requestAnimationFrame(tickHost);
  }

  function renderHost(state) {
    if (!host || !state.quiz) return;
    const { $, locale } = host;
    const round = state.quiz;
    const { phase, question, result, numbers } = round;
    const byNumber = question?.kind === 'number';
    const suspense = phase === 'result' && !result;
    const shown = result && !result.voided;
    host.deadline = performance.now() + round.deadlineInMs;
    $('s-quiz').dataset.quizPhase = suspense ? 'suspense' : phase;
    $('quizRound').textContent = !question ? t(locale, 'game')
      : `${t(locale, 'round', round)}${round.number === round.total && !result ? `. ${t(locale, 'last')}` : ''}`;
    $('quizQuestion').textContent = phase === 'intro' ? t(locale, 'rule') : phase === 'table' ? t(locale, round.table[0]?.place ? 'table' : 'zero') : phase === 'final' ? t(locale, 'final') : pick(question?.text, locale);

    $('quizAnswer').hidden = !(shown && byNumber);
    if (shown && byNumber) $('quizAnswer').textContent = answerText(question, result.answer, locale);
    $('quizFact').hidden = !shown;
    if (shown) $('quizFact').textContent = pick(result.fact, locale);

    $('quizStakes').hidden = phase !== 'intro';
    if (phase === 'intro') $('quizStakes').replaceChildren(...round.stakes.map((stake, index) => stakeItem(stake, index, locale)));

    $('quizOptions').hidden = !question?.options;
    if (question?.options) {
      $('quizOptions').dataset.count = String(question.options.length);
      $('quizOptions').replaceChildren(...question.options.map((option, index) => {
        const item = make('li', undefined, shown ? result.right.includes(index) ? 'is-right' : 'is-wrong' : '');
        item.append(make('strong', pick(option, locale)));
        if (shown) item.append(make('span', String(result.counts[index])));
        return item;
      }));
    }
    $('quizNumbers').hidden = !numbers?.length;
    if (numbers?.length) $('quizNumbers').replaceChildren(...numbers.map((number, index) => {
      const item = make('li', undefined, shown ? result.right.includes(index) ? 'is-right' : 'is-wrong' : '');
      item.append(make('strong', spaced(number)));
      if (shown && numbers.length > 1) item.append(make('span', t(locale, 'betsOn', { count: result.counts[index] })));
      return item;
    }));

    $('quizTable').hidden = phase !== 'table';
    if (phase === 'table') $('quizTable').replaceChildren(...round.table.filter(entry => host.byId(entry.id)).map(entry => {
      const player = host.byId(entry.id);
      const item = make('li', undefined, entry.place === 1 ? 'is-leader' : '');
      item.append(make('b', entry.place ?? '–'));
      item.insertAdjacentHTML('beforeend', host.avatar(player));
      item.append(make('strong', player.name), make('span', String(entry.score)));
      return item;
    }));

    $('quizStatus').textContent = round.paused ? t(locale, round.paused === 'tv' ? 'pausedTv' : 'pausedHost') : statusText(round, locale);
    $('quizStatus').hidden = !$('quizStatus').textContent;
    renderPodium(round.final);
    $('quizClock').hidden = !['intro', 'answer', 'number', 'bet'].includes(phase);
    $('quizAdvance').hidden = suspense || round.closing;
    $('quizAdvance').textContent = t(locale, phase === 'intro' ? 'start' : phase === 'bet' ? 'closeBets' : ['answer', 'number'].includes(phase) ? 'close'
      : phase === 'final' ? round.final.step < round.final.steps.length ? 'showAll' : 'finish' : 'next');
    $('quizPause').hidden = !result && phase !== 'table';
    $('quizPause').textContent = t(locale, round.paused ? 'resume' : 'pause');
    $('quizVoid').hidden = !shown;
    $('quizVoid').textContent = t(locale, 'void');
    $('quizLobby').textContent = t(locale, 'lobby');
  }
  function statusText(round, locale) {
    const { phase, question, result } = round;
    if (phase === 'result') {
      if (!result) return t(locale, question.kind === 'number' ? 'suspenseNumber' : 'suspense');
      if (result.voided) return t(locale, 'voided');
      if (!result.answered) return t(locale, question.kind === 'number' ? 'noNumber' : 'nobody');
      return result.sure.total ? t(locale, 'sure', result.sure) : '';
    }
    if (phase === 'final') return !round.final.scored ? t(locale, 'noPoints') : intuitionText(round.final.intuition, host.state().players, locale);
    if (!question) return '';
    if (round.closing) return t(locale, 'closing');
    const values = { count: round.answered, total: round.eligible };
    if (phase === 'bet') return `${t(locale, 'betHint')}. ${t(locale, 'betCount', values)}`;
    return phase === 'number' ? `${t(locale, 'numberHint')}. ${t(locale, 'answered', values)}` : t(locale, 'answered', values);
  }
  function nameList(ids, players, locale, limit) {
    const names = ids.map(id => players.find(player => player.id === id)?.name).filter(Boolean);
    const rest = names.length - limit;
    return names.slice(0, limit).join(', ') + (rest > 0 ? ` ${t(locale, 'more', { count: rest })}` : '');
  }
  function intuitionText(intuition, players, locale) {
    const names = intuition && nameList(intuition.ids, players, locale, 2);
    return names ? t(locale, intuition.count > 1 ? 'intuitionTimes' : 'intuition', { names }) : '';
  }
  // место стоит на экране заранее, имя появляется в свою очередь
  function renderPodium(final) {
    const { $, locale, byId, avatar } = host;
    $('quizPodium').hidden = !final?.scored;
    if (!final?.scored) return;
    // снимок приходит и без нового шага, повторная отрисовка запустила бы появление заново
    const shown = JSON.stringify(final.places);
    const key = JSON.stringify([final.steps, shown, $('quizStatus').textContent, innerWidth, innerHeight]);
    if (host.podium === key) return;
    host.podium = key;
    const fresh = shown === host.podiumShown ? null : final.steps[final.step - 1];
    host.podiumShown = shown;
    const taken = [2, 1, 3].filter(place => final.steps.includes(place));
    const main = $('quizPodium').parentElement;
    $('quizPodium').dataset.count = String(taken.length);
    // при большой ничьей на ступени остаётся столько имён, сколько влезает в экран
    for (let limit = 3; limit > 0; limit--) {
      $('quizPodium').replaceChildren(...taken.map(place => {
        const winners = final.places.filter(entry => entry.place === place && byId(entry.id));
        const step = make('div', undefined, `step place-${place}`);
        step.setAttribute('role', 'listitem');
        const who = make('div', undefined, `step-player${place === fresh ? ' is-new' : ''}`);
        if (winners.length) {
          who.insertAdjacentHTML('beforeend', winners.slice(0, limit).map(({ id }) => avatar(byId(id))).join(''));
          who.append(make('strong', nameList(winners.map(({ id }) => id), host.state().players, locale, limit)), make('span', t(locale, 'points', { points: winners[0].score })));
        }
        const block = make('div', undefined, 'block');
        block.append(make('span', String(place), 'rank'));
        step.append(who, block);
        return step;
      }));
      if (main.scrollHeight <= main.clientHeight) break;
    }
  }
  function tickHost() {
    if (host) showTime(host);
    requestAnimationFrame(tickHost);
  }
  function showTime({ $, locale, deadline }) {
    const label = t(locale, 'time', { seconds: Math.ceil(Math.max(0, deadline - performance.now()) / 1000) });
    if ($('quizClock').textContent !== label) $('quizClock').textContent = label;
  }

  function initPhone(options) {
    phone = { ...options, state: null, connected: false, key: '', built: '', choice: null, confidence: null, guess: null, done: false, sent: '', outbox: new Map(), sending: false, deadline: 0, practice: '', tried: null };
    const { $ } = phone;
    const onPick = (id, name, act) => {
      $(id).onclick = event => {
        const button = event.target.closest(`[data-${name}]`);
        if (!button) return;
        act(Number(button.dataset[name]));
        redraw();
      };
    };
    onPick('quizOptions', 'answer', answer => {
      phone.choice = answer;
      if (!phone.practice) queueChoice();
    });
    onPick('quizConfidenceOptions', 'confidence', confidence => {
      phone.confidence = confidence;
      if (phone.choice !== null) queueChoice();
    });
    onPick('quizForecastOptions', 'guess', guess => {
      phone.guess = guess;
      queue('quizGuess', { guess });
    });
    $('quizNumber').oninput = () => {
      $('quizNumber').value = $('quizNumber').value.replace(/\D/g, '');
      redraw();
    };
    $('quizNumberForm').onsubmit = event => {
      event.preventDefault();
      if (!$('quizDone').disabled) finishStep();
    };
    $('quizDone').onclick = finishStep;
    $('quizEdit').onclick = () => {
      phone.done = false;
      redraw();
    };
    requestAnimationFrame(tickPhone);
  }
  const redraw = () => renderPhone(phone.state, phone.connected);
  const queueChoice = () => queue('quizSubmit', { answer: phone.choice, confidence: phone.confidence });
  function queueNumber() {
    const { value } = phone.$('quizNumber');
    if (!value || value === phone.sent) return;
    phone.sent = value;
    queue('quizSubmit', { answer: Number(value) });
  }
  function finishStep() {
    if (phone.practice) phone.tried = phone.state.quizMine.practice.kind === 'number' ? Number(phone.$('quizNumber').value) : phone.choice;
    else {
      if (phone.state.quiz.phase === 'number') queueNumber();
      else if (phone.confidence === null) {
        phone.confidence = 0;
        queueChoice();
      }
      phone.done = true;
      phone.$('quizNumber').blur();
    }
    redraw();
  }

  // последний выбор ждёт в очереди и уходит повторно, пока шаг не закрылся
  function queue(action, payload) {
    const { id, version } = phone.state.quiz;
    phone.outbox.set(action, { round: id, v: version, ...payload, actionId: newId() });
    flush();
  }
  async function flush() {
    if (phone.sending) return;
    phone.sending = true;
    const { $, room, pid, locale, outbox } = phone;
    while (outbox.size) {
      const [action, payload] = outbox.entries().next().value;
      const current = () => phone.state.quiz?.version === payload.v && phone.state.quiz.id === payload.round;
      if (!current()) {
        outbox.delete(action);
        phone.offline = false;
        if (action === 'quizSubmit' && !landed(payload)) $('quizFeedback').textContent = t(locale, 'late');
        continue;
      }
      try {
        const response = await fetch(`./api/${action}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ room, pid, ...payload }), signal: AbortSignal.timeout(4000),
        });
        if (response.status >= 500) throw new Error();
        if (outbox.get(action) === payload) outbox.delete(action);
        phone.offline = false;
        $('quizFeedback').textContent = response.ok || action !== 'quizSubmit' ? '' : t(locale, 'late');
        redraw();
      } catch {
        phone.offline = current();
        if (phone.offline) $('quizFeedback').textContent = t(locale, 'offline');
        redraw();
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    phone.sending = false;
  }

  // ответ сервера мог потеряться уже после того, как он принял выбор
  function landed({ answer, confidence }) {
    const { submission, own } = phone.state.quizMine ?? {};
    return confidence === undefined ? own === answer : submission?.answer === answer && submission.confidence === confidence;
  }

  function buttons(id, name, labels, selected, disabled) {
    const { $ } = phone;
    const list = $(id);
    const key = JSON.stringify(labels);
    if (list.dataset.built !== key) {
      list.dataset.built = key;
      list.replaceChildren(...labels.map((label, index) => {
        const button = make('button');
        button.type = 'button';
        button.dataset[name] = String(index);
        if (/[^\s-]{13,}/.test([label].flat()[0])) button.className = 'is-long';
        button.append(...[label].flat().map((part, line) => make(line ? 'small' : 'span', part)));
        return button;
      }));
    }
    for (const button of list.children) {
      button.setAttribute('aria-pressed', String(selected === Number(button.dataset[name])));
      button.disabled = disabled;
    }
  }

  function renderPhone(state, connected) {
    if (!phone || !state?.quiz) return;
    const { $, locale } = phone;
    phone.state = state;
    phone.connected = connected;
    const round = state.quiz;
    const mine = state.quizMine ?? {};
    const { phase, question, result } = round;
    const asking = ['answer', 'number', 'bet'].includes(phase);
    phone.deadline = performance.now() + round.deadlineInMs;
    phone.phase = phase;
    const practice = asking ? null : mine.practice;
    const key = asking ? `${round.id}:${round.version}` : practice ? `practice:${JSON.stringify(practice.text)}` : '';
    if (phone.key !== key) {
      phone.key = key;
      phone.practice = practice ? key : '';
      phone.tried = null;
      // после обновления страницы законченный шаг остаётся законченным
      phone.done = asking && Boolean(mine.submission) && mine.submission.confidence !== null;
      phone.choice = asking && phase !== 'number' ? mine.submission?.answer ?? null : null;
      phone.confidence = asking ? mine.submission?.confidence ?? null : null;
      phone.guess = mine.guess ?? null;
      phone.sent = phase === 'number' && mine.submission ? String(mine.submission.answer) : '';
      $('quizNumber').value = phone.sent;
      $('quizFeedback').textContent = '';
    }
    const blocked = state.selfActive === false;
    const step = practice ? practice.kind === 'number' ? 'number' : 'answer' : phase;
    const answering = asking && !phone.done || Boolean(practice) && phone.tried === null;

    $('quiz').classList.toggle('is-bet', phase === 'bet');
    $('quiz').toggleAttribute('data-revealed', Boolean(result && !practice));
    $('quizPhase').textContent = practice ? t(locale, 'practice') : question ? `${t(locale, 'round', round)}${asking && round.number === round.total ? `, ${t(locale, 'double')}` : ''}` : t(locale, phase === 'intro' ? 'game' : phase === 'table' ? 'table' : 'final');
    if (round.paused) $('quizPhase').textContent = t(locale, round.paused === 'tv' ? 'pausedTv' : 'pausedHost');
    $('quizClock').hidden = !asking && phase !== 'intro';
    $('quizQuestion').textContent = practice ? pick(practice.text, locale) : question ? pick(question.text, locale) : phase === 'intro' ? t(locale, 'rule')
      : mine.place ? t(locale, 'yourPlace', { place: mine.place }) : t(locale, phase === 'final' ? round.final.scored ? 'placeSoon' : 'noPoints' : mine.late ? 'wait' : 'zero');
    $('quizLead').textContent = leadText(round, mine, practice, locale);
    $('quizLead').hidden = !$('quizLead').textContent;

    $('quizRules').hidden = phase !== 'intro';
    if (phase === 'intro') $('quizRules').replaceChildren(...round.stakes.map((stake, index) => stakeItem(stake, index, locale)));

    $('quizAsk').hidden = !answering;
    if (answering) {
      const typing = step === 'number';
      $('quizOptions').hidden = typing;
      $('quizNumberForm').hidden = !typing;
      $('quizConfidence').hidden = typing || Boolean(practice);
      if (typing) $('quizUnit').textContent = unitLabel((practice ?? question).unit, locale);
      else {
        const labels = phase === 'bet' ? round.numbers.map(number => number === mine.own ? [spaced(number), t(locale, 'mine')] : spaced(number)) : (practice ?? question).options.map(option => pick(option, locale));
        buttons('quizOptions', 'answer', labels, phone.choice, blocked);
      }
      $('quizConfidenceLabel').textContent = t(locale, 'stakeLabel');
      buttons('quizConfidenceOptions', 'confidence', round.stakes.map(({ win, lose }, index) => [t(locale, `stake${index}`), `${signed(win)}/${signed(-lose)}`]), phone.confidence, blocked);
      $('quizDone').textContent = t(locale, practice ? 'check' : typing ? 'send' : 'done');
      $('quizDone').disabled = blocked || (typing ? !$('quizNumber').value : phone.choice === null);
    }
    const forecasting = asking && phone.done;
    $('quizForecast').hidden = !forecasting;
    if (forecasting) {
      $('quizForecastLabel').textContent = t(locale, `ask_${phase}`);
      buttons('quizForecastOptions', 'guess', phase === 'bet' ? round.numbers.map(spaced) : Array.from({ length: phase === 'number' ? 2 : 4 }, (_, index) => t(locale, `${phase}${index}`)), phone.guess, blocked);
      $('quizEdit').textContent = t(locale, 'edit');
    }
    renderOutcome(mine.outcome && !practice ? mine : null);
    $('quizHistory').hidden = !mine.history || Boolean(practice);
    if (!$('quizHistory').hidden) $('quizHistory').replaceChildren(...mine.history.map(entry => {
      const item = make('li');
      item.append(make('span', pick(entry.text, locale)), make('b', entry.voided ? '' : signed(entry.points + entry.bonus)), make('small', ownText(entry, locale)),
        make('small', entry.voided ? t(locale, 'voided') : t(locale, 'rightAnswer', { answer: answerText(entry, entry.right, locale) })));
      return item;
    }));
    $('quizHistoryLabel').hidden = $('quizHistory').hidden;
    $('quizHistoryLabel').textContent = t(locale, 'yourAnswers');
  }
  // без ставки выбор считается как «Наугад»
  function ownText({ kind, options, answer, own, bet, confidence }, locale) {
    const stake = stakeName(confidence ?? 0, locale);
    if (kind === 'choice') return answer === null ? t(locale, 'skipped') : `${t(locale, 'your', { answer: pick(options[answer], locale) })}, ${stake}`;
    return [own === null ? '' : t(locale, 'yourNumber', { number: spaced(own) }), bet === null ? '' : `${t(locale, 'yourBet', { answer: spaced(bet) })}, ${stake}`].filter(Boolean).join('. ') || t(locale, 'skipped');
  }
  function leadText(round, mine, practice, locale) {
    const { phase, question, result } = round;
    if (practice) return phone.tried === null ? '' : `${t(locale, phone.tried === practice.answer ? 'practiceRight' : 'practiceWrong', { answer: answerText(practice, practice.answer, locale) })}. ${pick(practice.fact, locale)}`;
    if (phase === 'intro') return t(locale, 'rulePhone');
    if (phase === 'table') return t(locale, 'score', { score: mine.score ?? 0 });
    if (phase === 'final') return mine.score === null ? '' : t(locale, 'score', { score: mine.score });
    if (phase === 'result') {
      if (mine.late) return t(locale, 'wait');
      return !result ? t(locale, 'look') : result.voided ? '' : t(locale, 'rightAnswer', { answer: answerText(question, result.answer, locale) });
    }
    if (phone.done) {
      const chosen = phase === 'number' ? answerText(question, Number(phone.sent), locale) : phase === 'bet' ? spaced(round.numbers[phone.choice]) : pick(question.options[phone.choice], locale);
      return `${t(locale, phase === 'bet' ? 'yourBet' : 'your', { answer: chosen })}${phase === 'number' ? '' : `, ${stakeName(phone.confidence, locale)}`}${round.closing ? `. ${t(locale, 'closing')}` : ''}`;
    }
    if (round.closing) return t(locale, 'closing');
    if (phase === 'number' || phone.offline) return '';
    if (phone.choice !== null && phone.confidence === null) return t(locale, 'noStake', { points: round.stakes[0].win });
    return t(locale, phase === 'bet' ? 'betHint' : phone.choice === null ? 'pick' : phone.outbox.has('quizSubmit') ? 'sending' : 'saved');
  }
  function renderOutcome(mine) {
    const { $, locale } = phone;
    $('quizOutcome').hidden = !mine;
    if (!mine) return;
    const { outcome, score } = mine;
    const byNumber = phone.state.quiz.question.kind === 'number';
    $('quizPoints').textContent = outcome.voided ? t(locale, 'voided') : signed(outcome.points + outcome.bonus);
    $('quizPoints').classList.toggle('is-text', outcome.voided);
    const verdict = outcome.correct === null ? byNumber ? outcome.own === null ? 'skipped' : 'skippedBet' : 'skipped' : outcome.correct ? 'correct' : 'incorrect';
    const lines = outcome.voided ? [] : [
      t(locale, verdict),
      outcome.bonus ? `${signed(outcome.bonus)} ${t(locale, 'bonus')}` : '',
      ...outcome.forecasts.map(({ hit }) => t(locale, hit ? 'hit' : 'miss')).slice(-1),
    ];
    $('quizDetails').replaceChildren(...[...lines, t(locale, 'score', { score })].filter(Boolean).map(line => make('span', line)));
  }
  function tickPhone() {
    if (phone?.state?.quiz) {
      showTime(phone);
      // введённое число уходит само, если кнопку не успели нажать
      const left = phone.deadline - performance.now();
      if (phone.phase === 'number' && !phone.done && left > 0 && left < 900) queueNumber();
    }
    requestAnimationFrame(tickPhone);
  }

  const primary = () => host.$('quizAdvance').click();
  const finalNote = state => state.quiz ? intuitionText(state.quiz.final?.intuition, state.players, document.documentElement.lang) : '';
  return { tile, hostScreen, phoneScreen, hostText, phoneText, versioned: true, t, initHost, renderHost, primary, finalNote, initPhone, renderPhone };
})();
