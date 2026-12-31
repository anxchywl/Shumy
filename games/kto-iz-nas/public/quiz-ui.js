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
    <h1 id="quizQuestion"></h1><p id="quizRule"></p>
    <div id="quizReveal" hidden><p id="quizCorrect" role="status"></p><p id="quizFact"></p><p id="quizTopBet"></p></div>
    <ol id="quizOptions"></ol>
    <p id="quizStatus" role="status"></p>
  </div>
  <div class="bar"><button class="btn" id="quizAdvance"></button><button class="btn" id="quizNext"></button><button class="btn quiet" id="quizLobby"></button></div>
</section>`;
  const phoneScreen = `
<section id="quiz" hidden>
  <p class="eyebrow" id="quizPhase"></p>
  <h1 id="quizQuestion" tabindex="-1"></h1>
  <p class="muted" id="quizLead" role="status"></p>
  <p class="quiz-rule" id="quizRule"></p>
  <div class="choices" id="quizOptions"></div>
  <fieldset class="quiz-confidence" id="quizConfidence"><legend id="quizConfidenceLabel"></legend><div id="quizConfidenceOptions"></div></fieldset>
  <button type="button" id="quizSubmit"></button>
  <p id="quizClock" role="timer"></p>
  <p id="quizFeedback" role="alert"></p>
  <div class="card" id="quizResult" hidden></div>
</section>`;

  const copy = {
    ru: {
      game: 'Квиз с уверенностью', lobbyMode: 'Выбери ответ и степень уверенности. Верный ответ даёт очки, неверный снимает ставку.',
      intro: 'Правила раунда', answer: 'Ответ и уверенность', result: 'Верный ответ',
      rule: 'Уверенность: 50, 100 или 200 очков. Верно: плюс ставка. Неверно: минус ставка. Пропуск: 0.',
      introLead: 'Сначала прочитай правило. Ведущий откроет вопрос.', answerLead: 'Выбери ответ и уверенность. Можно изменить до закрытия времени.',
      audience: 'Ты зритель этого раунда. Смотри общий экран.', confidence: 'Насколько уверен?',
      stake: '{points} очков', submit: 'Зафиксировать ответ', update: 'Изменить ответ', sent: 'Ответ принят. Можно изменить до закрытия времени.',
      noAnswer: 'Ты пропустил вопрос: 0 очков.', gained: 'Изменение счёта: {points}', correct: 'Правильный ответ: {answer}',
      answered: 'Ответили: {count} из {total}', start: 'Открыть вопрос', reveal: 'Показать ответ', next: 'Следующий вопрос', lobby: 'В лобби',
      closing: 'Последние секунды, чтобы изменить ответ или ставку',
      suspense: 'Какой ответ верный?', topBet: 'Выиграли ставку 200: {names}',
      round: 'Вопрос {number}', time: 'Осталось {seconds} с', sendFailed: 'Не удалось отправить. Проверь связь и нажми ещё раз.',
    },
    en: {
      game: 'Confident Quiz', lobbyMode: 'Choose an answer and confidence. A correct answer gains points; a wrong one loses the stake.',
      intro: 'Round rules', answer: 'Answer and confidence', result: 'Correct answer',
      rule: 'Confidence stakes 50, 100 or 200 points. Correct: gain the stake. Wrong: lose it. No answer: 0.',
      introLead: 'Read the rule first. The host opens the question.', answerLead: 'Choose an answer and confidence. You can change both until time closes.',
      audience: 'You are watching this round. Follow the shared screen.', confidence: 'How confident are you?',
      stake: '{points} points', submit: 'Lock answer', update: 'Change answer', sent: 'Answer received. You can change it until time closes.',
      noAnswer: 'You skipped this question: 0 points.', gained: 'Score change: {points}', correct: 'Correct answer: {answer}',
      answered: 'Answered: {count} of {total}', start: 'Open question', reveal: 'Show answer', next: 'Next question', lobby: 'Back to lobby',
      closing: 'Last seconds to change your answer or stake',
      suspense: 'Which answer is right?', topBet: 'Won the 200-point bet: {names}',
      round: 'Question {number}', time: '{seconds} s left', sendFailed: 'Could not send. Check your connection and try again.',
    },
    kk: {
      game: 'Сенімді квиз', lobbyMode: 'Жауап пен сенімділікті таңда. Дұрыс жауап ұпай қосады, қате жауап ұпай шегереді.',
      intro: 'Раунд ережесі', answer: 'Жауап және сенімділік', result: 'Дұрыс жауап',
      rule: 'Ставка: 50, 100 немесе 200 ұпай. Дұрыс: қосылады. Қате: шегеріледі. Жауапсыз: 0.',
      introLead: 'Ережені оқы. Жүргізуші сұрақты ашады.', answerLead: 'Жауап пен сенімділікті таңда. Уақыт біткенше өзгертуге болады.',
      audience: 'Сен бұл раундта көрерменсің. Ортақ экранға қара.', confidence: 'Қаншалықты сенімдісің?',
      stake: '{points} ұпай', submit: 'Жауапты бекіту', update: 'Жауапты өзгерту', sent: 'Жауап қабылданды. Уақыт біткенше өзгертуге болады.',
      noAnswer: 'Сұрақты өткіздің: 0 ұпай.', gained: 'Ұпай өзгерісі: {points}', correct: 'Дұрыс жауап: {answer}',
      answered: 'Жауап берді: {count}/{total}', start: 'Сұрақты ашу', reveal: 'Жауапты көрсету', next: 'Келесі сұрақ', lobby: 'Бөлмеге оралу',
      closing: 'Жауапты не ставканы өзгертуге санаулы секунд қалды',
      suspense: 'Қай жауап дұрыс?', topBet: '200 ұпайлық ставка ұтқандар: {names}',
      round: 'Сұрақ {number}', time: '{seconds} с қалды', sendFailed: 'Жіберілмеді. Байланысты тексеріп, қайта бас.',
    },
  };
  const t = (locale, key, values = {}) => (copy[locale] ?? copy.ru)[key].replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
  const pick = (value, locale) => value?.[locale] ?? value?.ru ?? '';
  let host = null;
  let phone = null;

  function initHost(options) {
    host = { ...options, deadline: 0, revealId: null, revealed: false };
    const { $, api, state } = host;
    $('quizAdvance').onclick = () => {
      const current = state();
      const round = current?.quiz;
      if (!round || $('quizAdvance').hidden) return;
      if (round.phase === 'result') revealHost(round.id);
      else api('quizAdvance', { round: round.id, v: round.version });
    };
    $('quizNext').onclick = () => { const round = state().quiz; api('quizNext', { round: round.id, v: round.version }); };
    $('quizLobby').onclick = () => api('lobby');
    requestAnimationFrame(tickHost);
  }
  function revealHost(id) {
    const current = host.state();
    if (current?.phase !== 'quiz' || current.quiz?.id !== id || host.revealed) return;
    host.revealed = true;
    renderHost(current);
  }
  function renderHost(state) {
    if (!host || !state.quiz) return;
    const { $, locale } = host;
    const round = state.quiz;
    const intro = round.phase === 'intro';
    const result = round.phase === 'result';
    if (result && host.revealId !== round.id) {
      host.revealId = round.id;
      host.revealed = false;
      setTimeout(() => revealHost(round.id), 2000);
    }
    const showAnswer = result && host.revealed;
    $('s-quiz').dataset.quizPhase = showAnswer ? 'reveal' : round.phase;
    host.deadline = performance.now() + round.deadlineInMs;
    $('quizRound').textContent = t(locale, 'round', { number: round.number });
    $('quizQuestion').textContent = intro ? t(locale, 'game') : pick(round.question, locale);
    $('quizRule').hidden = !intro;
    $('quizRule').textContent = t(locale, 'rule');
    $('quizOptions').hidden = intro;
    if (!intro) $('quizOptions').replaceChildren(...round.options.map((option, index) => {
      const item = document.createElement('li');
      if (showAnswer && round.result.correct === index) item.className = 'correct';
      const label = document.createElement('strong');
      label.textContent = pick(option, locale);
      item.append(label);
      if (result) {
        const count = document.createElement('span');
        count.textContent = String(round.result.counts[index]);
        item.append(count);
      }
      return item;
    }));
    $('quizReveal').hidden = !showAnswer;
    if (showAnswer) {
      $('quizCorrect').textContent = t(locale, 'correct', { answer: pick(round.options[round.result.correct], locale) });
      $('quizFact').textContent = pick(round.result.fact, locale);
      const topBet = round.stakes.at(-1);
      const names = state.players.filter(player => round.result.gained[player.id] === topBet).map(player => player.name);
      $('quizTopBet').hidden = !names.length;
      $('quizTopBet').textContent = t(locale, 'topBet', { names: names.join(', ') });
    }
    $('quizStatus').hidden = showAnswer;
    $('quizStatus').textContent = intro ? t(locale, 'introLead') : result ? t(locale, 'suspense')
      : round.closing ? t(locale, 'closing') : t(locale, 'answered', { count: round.answered, total: round.eligible });
    $('quizClock').hidden = result;
    $('quizAdvance').hidden = showAnswer || round.closing;
    $('quizAdvance').textContent = t(locale, intro ? 'start' : 'reveal');
    $('quizNext').hidden = !showAnswer;
    $('quizNext').textContent = t(locale, 'next');
    $('quizLobby').textContent = t(locale, 'lobby');
  }
  function tickHost() {
    if (host) host.$('quizClock').textContent = t(host.locale, 'time', { seconds: Math.ceil(Math.max(0, host.deadline - performance.now()) / 1000) });
    requestAnimationFrame(tickHost);
  }

  function initPhone(options) {
    phone = { ...options, state: null, connected: false, key: '', choicesKey: '', answer: null, confidence: null, pending: false, retry: null, deadline: 0 };
    const { $ } = phone;
    $('quizOptions').onclick = event => {
      const button = event.target.closest('[data-answer]');
      if (!button) return;
      phone.answer = Number(button.dataset.answer);
      phone.retry = null;
      renderPhone(phone.state, phone.connected);
    };
    $('quizConfidenceOptions').onclick = event => {
      const button = event.target.closest('[data-confidence]');
      if (!button) return;
      phone.confidence = Number(button.dataset.confidence);
      phone.retry = null;
      renderPhone(phone.state, phone.connected);
    };
    $('quizSubmit').onclick = submit;
    requestAnimationFrame(tickPhone);
  }
  async function submit() {
    const { $, state, room, pid, locale } = phone;
    const round = state.quiz;
    if (phone.pending || !phone.connected || state.selfActive === false || round.phase !== 'answer' || state.quizMine?.audience || phone.answer === null || phone.confidence === null) return;
    const payload = { answer: phone.answer, confidence: phone.confidence };
    const same = phone.retry?.answer === payload.answer && phone.retry?.confidence === payload.confidence;
    const actionId = same ? phone.retry.actionId : crypto.randomUUID();
    phone.retry = { ...payload, actionId };
    phone.pending = true;
    $('quizFeedback').textContent = '';
    renderPhone(state, phone.connected);
    try {
      const response = await fetch('./api/quizSubmit', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room, pid, round: round.id, v: round.version, ...payload, actionId }),
        signal: AbortSignal.timeout(8000),
      });
      const result = await response.json();
      if (!response.ok) {
        phone.retry = null;
        $('quizFeedback').textContent = result.error || t(locale, 'sendFailed');
      } else phone.retry = null;
    } catch { $('quizFeedback').textContent = t(locale, 'sendFailed'); }
    phone.pending = false;
    renderPhone(phone.state, phone.connected);
  }
  function renderPhone(state, connected) {
    if (!phone || !state.quiz) return;
    const { $, locale } = phone;
    phone.state = state;
    phone.connected = connected;
    const round = state.quiz;
    const mine = state.quizMine ?? { audience: true };
    phone.deadline = performance.now() + round.deadlineInMs;
    if (phone.key !== round.id) {
      phone.key = round.id;
      phone.answer = mine.submission?.answer ?? null;
      phone.confidence = mine.submission?.confidence ?? null;
      phone.retry = null;
      $('quizFeedback').textContent = '';
    }
    const phase = round.phase;
    $('quizPhase').textContent = `${t(locale, 'round', { number: round.number })} · ${t(locale, phase)}`;
    $('quizQuestion').textContent = phase === 'intro' ? t(locale, 'game') : pick(round.question, locale);
    $('quizRule').textContent = t(locale, 'rule');
    $('quizLead').textContent = mine.audience ? t(locale, 'audience') : phase === 'intro' ? t(locale, 'introLead') : phase === 'answer' ? round.closing ? t(locale, 'closing') : mine.submission ? t(locale, 'sent') : t(locale, 'answerLead')
      : t(locale, 'correct', { answer: pick(round.options[round.result.correct], locale) });
    const editing = phase === 'answer' && !mine.audience;
    $('quizOptions').hidden = !editing;
    $('quizConfidence').hidden = !editing;
    $('quizSubmit').hidden = !editing;
    $('quizConfidenceLabel').textContent = t(locale, 'confidence');
    if (editing) {
      if (phone.choicesKey !== round.id) {
        phone.choicesKey = round.id;
        $('quizOptions').replaceChildren(...round.options.map((option, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.answer = String(index);
        button.setAttribute('aria-pressed', String(phone.answer === index));
        button.textContent = pick(option, locale);
        return button;
        }));
      }
      if (!$('quizConfidenceOptions').children.length) $('quizConfidenceOptions').replaceChildren(...round.stakes.map((stake, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.confidence = String(index);
        button.setAttribute('aria-pressed', String(phone.confidence === index));
        button.textContent = t(locale, 'stake', { points: stake });
        return button;
      }));
      for (const button of $('quizOptions').children) button.setAttribute('aria-pressed', String(phone.answer === Number(button.dataset.answer)));
      for (const button of $('quizConfidenceOptions').children) button.setAttribute('aria-pressed', String(phone.confidence === Number(button.dataset.confidence)));
      $('quizSubmit').textContent = t(locale, mine.submission ? 'update' : 'submit');
      $('quizSubmit').disabled = !connected || state.selfActive === false || phone.pending || phone.answer === null || phone.confidence === null;
    }
    $('quizClock').hidden = phase === 'result';
    $('quizResult').hidden = phase !== 'result';
    if (phase === 'result') {
      const points = round.result.gained[state.selfId];
      $('quizResult').textContent = points === undefined ? t(locale, 'noAnswer') : t(locale, 'gained', { points: points > 0 ? `+${points}` : points });
    }
  }
  function tickPhone() {
    if (phone) phone.$('quizClock').textContent = t(phone.locale, 'time', { seconds: Math.ceil(Math.max(0, phone.deadline - performance.now()) / 1000) });
    requestAnimationFrame(tickPhone);
  }
  function primary() {
    const { $ } = host;
    ($('quizNext').hidden ? $('quizAdvance') : $('quizNext')).click();
  }
  return { tile, hostScreen, phoneScreen, t, initHost, renderHost, primary, initPhone, renderPhone };
})();
