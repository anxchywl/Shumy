GameModes.fake = (() => {
  const tile = `
<button class="game-tile" type="button" data-mode="fake" aria-pressed="false">
  <svg class="game-tile-art" viewBox="0 0 120 90" aria-hidden="true"><rect x="18" y="14" width="84" height="62" rx="6" fill="#fffaf1" stroke="#30342f" stroke-width="3"/><path d="M30 30h55M30 43h43M30 56h49" stroke="#30342f" stroke-width="3"/></svg>
  <span class="game-tile-name" data-fake="game">Фальшивое определение</span>
</button>`;
  const hostScreen = `
<section class="screen duel-screen flagship" id="s-fake">
  <div class="top"><span id="fakeRound"></span><span class="sketch-clock" id="fakeClock"></span></div>
  <div class="duel-main"><p class="lead" id="fakePhase"></p><h1 id="fakeWord"></h1><p id="fakeStatus" role="status"></p><div class="duel-cards" id="fakeCards"></div><a id="fakeSource" hidden target="_blank" rel="noopener noreferrer"></a></div>
  <div class="bar"><button class="btn" id="fakeAdvance" data-transition></button><button class="btn" id="fakeNext" data-transition></button><button class="btn quiet" id="fakeLobby" data-transition></button></div>
</section>`;
  const phoneScreen = `
<section id="fake" hidden>
  <p class="eyebrow" id="fakePhase"></p><h1 id="fakeWord" tabindex="-1"></h1><p class="muted" id="fakeLead" role="status"></p>
  <form id="fakeForm" hidden><label id="fakeTextLabel" for="fakeText"></label><input id="fakeText" maxlength="110" autocomplete="off" required><button id="fakeSubmit" type="submit"></button></form>
  <div class="choices" id="fakeChoices" hidden></div><p id="fakeClock" role="timer"></p><p id="fakeFeedback" role="alert"></p>
  <details class="card" id="fakeResult" hidden><summary id="fakeResultLabel"></summary><div id="fakeResultCards"></div></details>
</section>`;

  const copy = {
    ru: { game: 'Фальшивое определение', description: 'Придумай значение слова и найди настоящее.', lobby: '3–8 игроков. Напиши ложное определение, затем найди настоящее.', write: 'Придумываем определения', review: 'Проверка ведущего', vote: 'Ищем настоящее', result: 'Настоящее определение', writeLead: 'Напиши ложное определение, которому поверят. До 110 знаков.', sent: 'Определение принято. Жди остальных.', reviewLead: 'Ведущий проверяет определения.', voteLead: 'Выбери настоящее определение. Авторы пока скрыты.', voted: 'Выбор принят. До конца времени его можно изменить.', audience: 'Ты присоединился после начала раунда. Смотри за игрой.', text: 'Твоё определение', submit: 'Отправить', advanceWrite: 'Проверить определения', advanceReview: 'Показать определения', advanceVote: 'Открыть ответ', back: 'В лобби', hide: 'Скрыть', restore: 'Вернуть', correct: 'Верно', fake: 'Выдумано', source: 'Источник определения', count: 'Ответов: {count} из {total}', seconds: 'Осталось {count} с', error: 'Не удалось отправить. Проверь связь и попробуй снова.',
      round: 'Раунд {number}', leaders: 'Лидеры по очкам — {names} · {score}', leader: 'Лидер по очкам — {names} · {score}', bestScore: 'Лучший результат — {score}', noVotes: 'Никто не проголосовал', noPoints: 'Никто не набрал очков',
      writeGoal: 'Придумай определение, которому поверят другие.', voteGoal: 'Выбери на телефоне настоящее определение.', ballot: 'Проголосовали {count} из {total}',
      reveal: 'Раскрываем определения', watch: 'Смотри, кто кого убедил, на общем экране.', seeAnswers: 'Посмотреть ответы', nextDefinition: 'Открыть следующее', showScores: 'Показать очки', fooled: 'Поверили — {count}', found: 'Угадали — {count}' },
    en: { game: 'Fake Definition', description: 'Invent a meaning, then find the real one.', lobby: '3–8 players. Write a fake definition, then find the real one.', write: 'Writing definitions', review: 'Host review', vote: 'Find the real meaning', result: 'The real definition', writeLead: 'Write a fake definition others will believe, up to 110 characters.', sent: 'Definition received. Waiting for others.', reviewLead: 'The host is checking definitions.', voteLead: 'Pick the real definition. Authors are hidden for now.', voted: 'Choice received. You can change it before time runs out.', audience: 'You joined after the round started. Watch this round.', text: 'Your definition', submit: 'Submit', advanceWrite: 'Review definitions', advanceReview: 'Show definitions', advanceVote: 'Reveal answer', back: 'Back to lobby', hide: 'Hide', restore: 'Restore', correct: 'Real', fake: 'Invented', source: 'Definition source', count: 'Definitions: {count} of {total}', seconds: '{count} s left', error: 'Could not send. Check your connection and try again.',
      round: 'Round {number}', leaders: 'Tied for most points — {names} · {score}', leader: 'Points leader — {names} · {score}', bestScore: 'Top score — {score}', noVotes: 'Nobody voted', noPoints: 'No one scored',
      writeGoal: 'Make up a definition that other players will believe.', voteGoal: 'Pick the real definition on your phone.', ballot: '{count} of {total} voted',
      reveal: 'Revealing the definitions', watch: 'Watch the shared screen to see who fooled whom.', seeAnswers: 'See the answers', nextDefinition: 'Reveal the next definition', showScores: 'Show scores', fooled: 'Fooled — {count}', found: 'Guessed correctly — {count}' },
    kk: { game: 'Жалған анықтама', description: 'Мағына ойлап тап та, шын анықтаманы тап.', lobby: '3–8 ойыншы. Жалған анықтама жазып, шындықты тап.', write: 'Анықтама жазылып жатыр', review: 'Жүргізуші тексереді', vote: 'Шын мағынаны іздейміз', result: 'Шын анықтама', writeLead: 'Басқалар сенетін жалған анықтама жаз. 110 таңбаға дейін.', sent: 'Анықтама қабылданды. Басқаларды күт.', reviewLead: 'Жүргізуші анықтамаларды тексереді.', voteLead: 'Шын анықтаманы таңда. Авторлар әзірге жасырын.', voted: 'Таңдау қабылданды. Уақыт біткенше өзгерте аласың.', audience: 'Сен раунд басталғаннан кейін қосылдың. Бұл раундты бақыла.', text: 'Сенің анықтамаң', submit: 'Жіберу', advanceWrite: 'Анықтамаларды тексеру', advanceReview: 'Анықтамаларды көрсету', advanceVote: 'Жауапты ашу', back: 'Бөлмеге оралу', hide: 'Жасыру', restore: 'Қайтару', correct: 'Шын', fake: 'Ойдан шығарылған', source: 'Анықтама көзі', count: 'Анықтамалар: {count}/{total}', seconds: '{count} с қалды', error: 'Жіберілмеді. Байланысты тексеріп, қайта көр.',
      round: '{number}-раунд', leaders: 'Ұпай көшбасшылары — {names} · {score}', leader: 'Ұпай көшбасшысы — {names} · {score}', bestScore: 'Үздік нәтиже — {score}', noVotes: 'Ешкім дауыс бермеді', noPoints: 'Ешкім ұпай жинамады',
      writeGoal: 'Басқалар сенетін анықтама ойлап тап.', voteGoal: 'Телефоннан шын анықтаманы таңда.', ballot: '{total} ойыншының {count}-і дауыс берді',
      reveal: 'Анықтамаларды ашамыз', watch: 'Кім кімді сендіргенін ортақ экраннан көр.', seeAnswers: 'Жауаптарды көру', nextDefinition: 'Келесі анықтаманы ашу', showScores: 'Ұпайларды көрсету', fooled: 'Сенгендер — {count}', found: 'Дұрыс тапқандар — {count}' },
  };
  const t = (locale, key, values = {}) => (copy[locale] ?? copy.ru)[key].replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
  const pick = (value, locale) => typeof value === 'string' ? value : value?.[locale] ?? value?.ru ?? '';
  let host;
  let phone;
  function paragraph(value) { const p = document.createElement('p'); p.textContent = value; return p; }
  function choiceCard(choice, locale, result) {
    const card = document.createElement('div');
    card.className = 'duel-card';
    card.append(paragraph(pick(choice.text, locale)));
    if (result) {
      const count = result.counts[choice.id];
      const votes = t(locale, choice.real ? 'found' : 'fooled', { count });
      const credit = paragraph([t(locale, choice.real ? 'correct' : 'fake'), votes, choice.authors?.filter(Boolean).join(', ')].filter(Boolean).join(' · '));
      credit.className = 'fake-credit';
      card.append(credit);
    }
    return card;
  }
  function initHost(options) {
    host = { ...options, deadline: 0 };
    const { $, api, state, transition } = host;
    $('fakeAdvance').onclick = () => {
      if (state().fake?.phase === 'result') advanceReveal();
      else transition('fakeAdvance');
    };
    $('fakeNext').onclick = () => transition('fakeNext');
    $('fakeLobby').onclick = () => transition('lobby');
    $('fakeCards').onclick = event => {
      const button = event.target.closest('[data-author]');
      if (!button) return;
      const round = state().fake;
      api('fakeHide', { round: round.id, v: round.version, author: button.dataset.author, hidden: button.dataset.hidden === 'true' });
    };
    requestAnimationFrame(tickHost);
  }
  function advanceReveal() {
    const state = host.state();
    if (state.phase !== 'fake' || state.fake?.id !== host.reveal.id || state.fake.phase !== 'result') return;
    clearTimeout(host.reveal.timer);
    host.reveal.timer = undefined;
    if (host.reveal.step < state.fake.choices.length) host.reveal.step += 1;
    renderHost(state);
  }
  function renderHost(state) {
    if (!host || !state.fake) return;
    const { $, locale, finalActions } = host;
    const round = state.fake;
    const finished = round.phase === 'result';
    if (finished && host.reveal?.id !== round.id) {
      clearTimeout(host.reveal?.timer);
      host.reveal = { id: round.id, step: 0 };
    }
    const step = finished ? host.reveal.step : 0;
    const scoresVisible = finished && step === round.choices.length;
    const realVisible = finished && step >= round.choices.length - 1;
    if (finished && !scoresVisible && host.reveal.timer === undefined) {
      host.reveal.timer = setTimeout(advanceReveal, 3000);
    }
    host.deadline = performance.now() + round.deadlineInMs;
    $('fakeRound').textContent = t(locale, 'round', round);
    $('fakePhase').textContent = t(locale, { write: 'writeGoal', vote: 'voteGoal', result: realVisible ? 'result' : 'reveal' }[round.phase] ?? round.phase);
    $('fakeWord').textContent = pick(round.word, locale);
    $('fakeClock').hidden = ['review', 'result'].includes(round.phase);
    let summary = '';
    if (scoresVisible) {
      const scores = Object.values(round.result.gained);
      const topScore = Math.max(0, ...scores);
      const leaders = state.players.filter(player => round.result.gained[player.id] === topScore);
      const chose = Object.values(round.result.counts).some(count => count > 0);
      const allLeadersPresent = leaders.length === scores.filter(score => score === topScore).length;
      const title = !allLeadersPresent ? 'bestScore' : leaders.length > 1 ? 'leaders' : 'leader';
      summary = topScore ? t(locale, title, { names: leaders.map(player => player.name).join(', '), score: topScore })
        : t(locale, chose ? 'noPoints' : 'noVotes');
    } else if (round.phase === 'write') summary = t(locale, 'count', { count: round.submitted, total: round.eligible });
    else if (round.phase === 'vote') summary = t(locale, 'ballot', { count: round.voters, total: round.eligible });
    $('fakeStatus').textContent = summary;
    $('fakeStatus').hidden = !summary;
    const choices = finished
      ? [...round.choices].sort((a, b) => Number(a.real) - Number(b.real) || round.result.counts[b.id] - round.result.counts[a.id])
      : round.choices ?? [];
    const shownChoices = finished ? [choices[Math.min(step, choices.length - 1)]] : choices;
    $('fakeCards').classList.toggle('is-result', finished);
    const cards = round.phase === 'review' ? (state.fakeHost?.submissions ?? []).map(item => {
      const card = choiceCard({ text: item.text }, locale);
      card.prepend(paragraph(item.name));
      const button = document.createElement('button');
      button.type = 'button'; button.dataset.author = item.id; button.dataset.hidden = String(!item.hidden); button.textContent = t(locale, item.hidden ? 'restore' : 'hide');
      card.append(button);
      return card;
    }) : shownChoices.map(choice => {
      const card = choiceCard(choice, locale, round.result);
      if (finished && choice.real) card.classList.add('is-correct');
      return card;
    });
    $('fakeCards').replaceChildren(...cards);
    $('fakeAdvance').hidden = scoresVisible;
    if (!scoresVisible) $('fakeAdvance').textContent = t(locale, { write: 'advanceWrite', review: 'advanceReview', vote: 'advanceVote', result: step === choices.length - 1 ? 'showScores' : 'nextDefinition' }[round.phase]);
    $('fakeNext').hidden = !scoresVisible; $('fakeNext').textContent = finalActions.again; $('fakeLobby').textContent = finished ? finalActions.lobby : t(locale, 'back');
    $('fakeSource').hidden = !scoresVisible;
    if (scoresVisible) { $('fakeSource').href = round.result.source; $('fakeSource').textContent = t(locale, 'source'); }
  }
  function tickHost() {
    if (host) host.$('fakeClock').textContent = t(host.locale, 'seconds', { count: Math.ceil(Math.max(0, host.deadline - performance.now()) / 1000) });
    requestAnimationFrame(tickHost);
  }
  function initPhone(options) {
    phone = { ...options, state: null, connected: false, pending: false, deadline: 0, round: '' };
    const { $ } = phone;
    $('fakeForm').onsubmit = event => { event.preventDefault(); send('fakeWrite', { text: $('fakeText').value.trim() }); };
    $('fakeChoices').onclick = event => { const button = event.target.closest('[data-choice]'); if (button) send('fakeVote', { choice: button.dataset.choice }); };
    requestAnimationFrame(tickPhone);
  }
  async function send(action, payload) {
    const { $, state, room, pid, locale } = phone;
    if (!state?.fake || !phone.connected || state.selfActive === false || phone.pending) return;
    const round = state.fake;
    const body = { room, pid, round: round.id, v: round.version, actionId: crypto.randomUUID(), ...payload };
    phone.pending = true;
    $('fakeFeedback').textContent = '';
    renderPhone(state, phone.connected);
    try {
      const response = await fetch('./api/' + action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000) });
      const result = await response.json();
      if (!response.ok) $('fakeFeedback').textContent = result.error || t(locale, 'error');
    } catch { $('fakeFeedback').textContent = t(locale, 'error'); }
    phone.pending = false;
    renderPhone(phone.state, phone.connected);
  }
  function renderPhone(state, connected) {
    if (!phone || !state.fake) return;
    const { $, locale } = phone;
    phone.state = state; phone.connected = connected;
    const round = state.fake, mine = state.fakeMine ?? { audience: true };
    phone.deadline = performance.now() + round.deadlineInMs;
    if (phone.round !== round.id) { phone.round = round.id; $('fakeText').value = ''; $('fakeFeedback').textContent = ''; $('fakeResult').open = false; }
    $('fakePhase').textContent = t(locale, round.phase === 'result' ? 'reveal' : round.phase);
    $('fakeWord').textContent = pick(round.word, locale);
    $('fakeLead').textContent = round.phase === 'result' ? t(locale, 'watch') : mine.audience ? t(locale, 'audience') : round.phase === 'write' ? t(locale, mine.submitted ? 'sent' : 'writeLead') : round.phase === 'review' ? t(locale, 'reviewLead') : t(locale, mine.vote === undefined ? 'voteLead' : 'voted');
    $('fakeForm').hidden = round.phase !== 'write' || mine.audience || mine.submitted;
    $('fakeTextLabel').textContent = t(locale, 'text'); $('fakeSubmit').textContent = t(locale, 'submit');
    $('fakeSubmit').disabled = !connected || phone.pending || state.selfActive === false;
    $('fakeChoices').hidden = round.phase !== 'vote' || mine.audience;
    if (round.phase === 'vote') $('fakeChoices').replaceChildren(...round.choices.filter(choice => !mine.ownChoices.includes(choice.id)).map(choice => {
      const button = document.createElement('button'); button.type = 'button'; button.dataset.choice = choice.id; button.textContent = pick(choice.text, locale);
      button.setAttribute('aria-pressed', String(mine.vote === choice.id)); button.disabled = !connected || phone.pending || state.selfActive === false; return button;
    }));
    $('fakeResult').hidden = round.phase !== 'result';
    if (round.phase === 'result') {
      $('fakeResultLabel').textContent = t(locale, 'seeAnswers');
      $('fakeResultCards').replaceChildren(...round.choices.map(choice => choiceCard(choice, locale, round.result)));
    }
    $('fakeClock').hidden = ['review', 'result'].includes(round.phase);
  }
  function tickPhone() {
    if (phone) phone.$('fakeClock').textContent = t(phone.locale, 'seconds', { count: Math.ceil(Math.max(0, phone.deadline - performance.now()) / 1000) });
    requestAnimationFrame(tickPhone);
  }
  function primary() {
    const { $ } = host;
    ($('fakeAdvance').hidden ? $('fakeNext') : $('fakeAdvance')).click();
  }
  return { tile, hostScreen, phoneScreen, t, versioned: true, initHost, renderHost, primary, initPhone, renderPhone };
})();
