GameModes.duel = (() => {
  const tile = `
<button class="game-tile" type="button" data-mode="duel" aria-pressed="false">
  <svg class="game-tile-art" viewBox="0 0 120 90" aria-hidden="true"><rect x="8" y="22" width="47" height="48" rx="7" fill="#ee9878" stroke="#30342f" stroke-width="3"/><rect x="65" y="22" width="47" height="48" rx="7" fill="#7fb59f" stroke="#30342f" stroke-width="3"/><path d="M25 39h14M25 49h9m47-10h14m-14 10h9" stroke="#30342f" stroke-width="3"/></svg>
  <span class="game-tile-name">Дуэль нелепых ответов</span>
</button>`;
  const hostScreen = `
<section class="screen plain-screen" id="s-duel">
  <div class="duel-top"><span id="duelClock" role="timer"></span><span id="duelRoom"></span></div>
  <h1 id="duelPrompt"></h1>
  <p id="duelStatus" role="status"></p>
  <div class="duel-stage"><div id="duelCards"></div><button class="mascot-badge" id="duelMascot" type="button" data-mascot="wave"></button></div>
  <div class="duel-bar"><button class="btn quiet" id="duelLobby" data-transition></button><button class="btn" id="duelAdvance" data-transition></button><button class="btn" id="duelNext" data-transition></button></div>
</section>`;
  const phoneScreen = `
<section id="duel" hidden>
  <div class="duel-top"><p id="duelAsk"></p><span id="duelClock" role="timer"></span></div>
  <h1 id="duelPrompt" tabindex="-1"></h1>
  <p id="duelLead" role="status"></p>
  <button class="mascot-badge" id="duelMascot" type="button" data-mascot="wave"></button>
  <button type="button" id="duelVolunteer" hidden></button>
  <form id="duelForm" hidden><label for="duelText" id="duelTextLabel"></label><input id="duelText" maxlength="90" autocomplete="off" enterkeyhint="send" required><button type="submit" id="duelSubmit"></button></form>
  <div id="duelChoices" hidden></div>
  <div id="duelResult" hidden></div>
  <p id="duelFeedback" role="alert"></p>
</section>`;

  const copy = {
    ru: {
      game: 'Дуэль нелепых ответов', description: 'Два ответа, один выбор зала.', lobbyMode: 'Двое добровольцев отвечают на один вопрос. Остальные выбирают любимый ответ.',
      which: 'Какой ответ смешнее?',
      volunteerLead: 'Хочешь ответить? Нужны двое.', volunteered: 'Ты отвечаешь. Ждём второго игрока.',
      composeLead: 'Напиши короткий смешной ответ.', composeWait: 'Участники пишут ответы. Скоро голосование.',
      reviewLead: 'Ведущий проверяет ответы перед показом.', voteLead: 'Нажми на ответ. Авторы пока скрыты.',
      contestantVote: 'Ты участник дуэли и не голосуешь.', noVolunteers: 'Никто не вызвался.', audience: 'Раунд уже идёт. Смотри на ТВ, сыграешь в следующем.',
      volunteers: 'Ищем добровольцев: {count} из 2', submitted: 'Пишем ответы: {count} из {total}', voted: 'Проголосовали: {count}',
      volunteerButton: 'Я отвечу', textLabel: 'Твой ответ', submit: 'Отправить', answerSent: 'Ответ принят. Ждём второго участника.',
      voteSent: 'Голос принят. Выбор ещё можно изменить.', noVote: 'Не голосовать',
      inspect: 'Проверить ответы', show: 'Начать голосование', closeVote: 'Закрыть голосование',
      choose: 'Выбрать добровольцев', lobby: 'В лобби',
      fallback: 'Готовый ответ', hide: 'Заменить готовым', restore: 'Вернуть ответ',
      card: 'Ответ {number}', votes: 'Голосов: {count}', tie: 'Ничья', winner: 'Любимый ответ', crowdFavorite: 'Выбор\u00a0зала: {name}', noVotes: 'Никто не голосовал',
      time: 'Осталось {seconds} с', sendFailed: 'Не удалось отправить. Проверь связь и попробуй снова.',
    },
    en: {
      game: 'Duel of Absurd Answers', description: 'Two answers, one crowd choice.', lobbyMode: 'Two volunteers answer the same prompt. Everyone else picks a favorite.',
      which: 'Which answer is funnier?',
      volunteerLead: 'Want to answer? We need two.', volunteered: 'You volunteered. Waiting for another player.',
      composeLead: 'Write a short, funny answer.', composeWait: 'Contestants are writing. Voting comes next.',
      reviewLead: 'The host checks answers before showing them.', voteLead: 'Tap an answer. Authors stay hidden for now.',
      contestantVote: 'You are a contestant and do not vote.', noVolunteers: 'Nobody volunteered.', audience: 'The round has started. Watch the TV and play next round.',
      volunteers: 'Looking for volunteers: {count} of 2', submitted: 'Writing answers: {count} of {total}', voted: 'Voted: {count}',
      volunteerButton: 'I will answer', textLabel: 'Your answer', submit: 'Send', answerSent: 'Answer received. Waiting for the other contestant.',
      voteSent: 'Vote received. You can still change it.', noVote: 'Do not vote',
      inspect: 'Review answers', show: 'Start voting', closeVote: 'Close vote',
      choose: 'Select volunteers', lobby: 'Back to lobby',
      fallback: 'Ready answer', hide: 'Use ready answer', restore: 'Restore answer',
      card: 'Answer {number}', votes: 'Votes: {count}', tie: 'Tie', winner: 'Favorite answer', crowdFavorite: 'Crowd favorite: {name}', noVotes: 'Nobody voted',
      time: '{seconds} s left', sendFailed: 'Could not send. Check your connection and try again.',
    },
    kk: {
      game: 'Күлкілі жауаптар жекпе-жегі', description: 'Екі жауап, залдың бір таңдауы.', lobbyMode: 'Екі ерікті бір сұраққа жауап береді. Қалғандары ұнағанын таңдайды.',
      which: 'Қай жауап күлкілірек?',
      volunteerLead: 'Жауап бергің келе ме? Екі ойыншы керек.', volunteered: 'Сен ерікті болдың. Екінші ойыншыны күтеміз.',
      composeLead: 'Қысқа әрі күлкілі жауап жаз.', composeWait: 'Қатысушылар жауап жазып жатыр. Жақында дауыс береміз.',
      reviewLead: 'Жүргізуші жауаптарды көрсетпес бұрын тексереді.', voteLead: 'Жауапты бас. Авторлар әзірге жасырын.',
      contestantVote: 'Сен қатысушысың, дауыс бермейсің.', noVolunteers: 'Ешкім шықпады.', audience: 'Раунд басталып кетті. Теледидардан көр, келесі раундта ойнайсың.',
      volunteers: 'Еріктілерді күтеміз: {count}/2', submitted: 'Жауап жазылып жатыр: {count}/{total}', voted: 'Дауыс берді: {count}',
      volunteerButton: 'Мен жауап беремін', textLabel: 'Жауабың', submit: 'Жіберу', answerSent: 'Жауап қабылданды. Екінші қатысушыны күтеміз.',
      voteSent: 'Дауыс қабылданды. Таңдауды әлі өзгертуге болады.', noVote: 'Дауыс бермеу',
      inspect: 'Жауаптарды тексеру', show: 'Дауыс беруді бастау', closeVote: 'Дауысты жабу',
      choose: 'Еріктілерді таңдау', lobby: 'Бөлмеге оралу',
      fallback: 'Дайын жауап', hide: 'Дайын жауапқа ауыстыру', restore: 'Жауапты қайтару',
      card: 'Жауап {number}', votes: 'Дауыс: {count}', tie: 'Дауыстар тең', winner: 'Ең ұнаған жауап', crowdFavorite: 'Зал таңдауы: {name}', noVotes: 'Ешкім дауыс бермеді',
      time: '{seconds} с қалды', sendFailed: 'Жіберілмеді. Байланысты тексеріп, қайта көр.',
    },
  };
  const t = (locale, key, values = {}) => (copy[locale] ?? copy.ru)[key].replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
  const pick = (value, locale) => typeof value === 'string' ? value : value?.[locale] ?? value?.ru ?? '';
  let host = null;
  let phone = null;

  // сторона и цвет ответа одни и те же на тв и на телефоне, поэтому номера не нужны
  function fill(element, locale, entry, { count, lost = false, source = false } = {}) {
    const text = pick(entry.text, locale);
    element.classList.add('answer');
    element.dataset.side = entry.index;
    element.dataset.size = text.length > 60 ? 'long' : text.length > 32 ? 'medium' : 'short';
    element.classList.toggle('is-lost', lost);
    const body = document.createElement('span');
    body.className = 'answer-text';
    body.textContent = text;
    element.replaceChildren(body);
    const notes = [];
    if (source && (entry.author || entry.fallback)) notes.push(entry.author || t(locale, 'fallback'));
    if (count !== undefined) notes.push(t(locale, 'votes', { count }));
    if (notes.length) {
      const note = document.createElement('small');
      note.textContent = notes.join(' · ');
      element.append(note);
    }
    return element;
  }
  function resultCards(locale, round) {
    const { counts, winners } = round.result;
    return round.entries.map(entry => fill(document.createElement('div'), locale, entry,
      { count: counts[entry.index], source: true, lost: winners.length === 1 && winners[0] !== entry.index }));
  }
  function outcome(locale, round) {
    const { winners, noVolunteers } = round.result;
    if (noVolunteers) return t(locale, 'noVolunteers');
    if (!winners.length) return t(locale, 'noVotes');
    if (winners.length > 1) return t(locale, 'tie');
    const { author } = round.entries.find(entry => entry.index === winners[0]);
    return author ? t(locale, 'crowdFavorite', { name: author }) : `${t(locale, 'winner')}: ${t(locale, 'card', { number: winners[0] + 1 })}`;
  }

  function initHost(options) {
    host = { ...options, deadline: 0 };
    const { $, api, state, transition } = host;
    $('duelAdvance').onclick = () => transition('duelAdvance');
    $('duelNext').onclick = () => transition('duelNext');
    $('duelLobby').onclick = () => transition('lobby');
    $('duelCards').onclick = event => {
      const button = event.target.closest('[data-hide]');
      if (!button) return;
      const round = state().duel;
      api('duelHide', { round: round.id, v: round.version, index: Number(button.dataset.hide), hidden: button.dataset.hidden === 'true' });
    };
    requestAnimationFrame(tickHost);
  }
  function renderHost(state) {
    if (!host || !state.duel) return;
    const { $, locale, finalActions } = host;
    const round = state.duel;
    const finished = round.phase === 'result';
    host.deadline = performance.now() + round.deadlineInMs;
    $('s-duel').dataset.phase = round.phase;
    $('duelRoom').textContent = host.room;
    $('duelPrompt').textContent = pick(round.prompt, locale);
    $('duelClock').hidden = ['review', 'result'].includes(round.phase);
    $('duelStatus').textContent = round.phase === 'volunteer' ? t(locale, 'volunteers', { count: round.volunteers })
      : round.phase === 'compose' ? t(locale, 'submitted', { count: round.submitted, total: round.slots })
      : round.phase === 'review' ? t(locale, 'reviewLead')
      : round.phase === 'vote' ? t(locale, 'voted', { count: round.voters })
      : outcome(locale, round);
    const review = round.phase === 'review' && state.duelHost;
    const cards = round.result?.noVolunteers ? [] : finished ? resultCards(locale, round)
      : (review ? review.entries : round.entries ?? []).map(entry => fill(document.createElement('div'), locale, entry, { source: Boolean(review) }));
    if (review) cards.forEach((panel, index) => {
      if (!review.original[index]) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.hide = String(index);
      button.dataset.hidden = String(!review.hidden[index]);
      button.textContent = t(locale, review.hidden[index] ? 'restore' : 'hide');
      panel.append(button);
    });
    $('duelCards').hidden = !cards.length;
    $('duelCards').replaceChildren(...cards);
    Shumi.mood($('duelMascot'), { volunteer: 'wave', compose: 'paint', review: 'look', vote: 'look', result: round.result?.winners.length ? 'dance' : 'huh' }[round.phase]);
    $('duelAdvance').hidden = finished;
    $('duelAdvance').classList.toggle('quiet', round.phase !== 'review');
    if (!finished) $('duelAdvance').textContent = t(locale, { volunteer: 'choose', compose: 'inspect', review: 'show', vote: 'closeVote' }[round.phase]);
    $('duelNext').hidden = !finished;
    $('duelNext').textContent = finalActions.again;
    $('duelLobby').textContent = finished ? finalActions.lobby : t(locale, 'lobby');
  }
  function tick(side) {
    const seconds = Math.ceil(Math.max(0, side.deadline - performance.now()) / 1000);
    const clock = side.$('duelClock');
    if (clock.textContent === String(seconds)) return;
    clock.textContent = String(seconds);
    clock.setAttribute('aria-label', t(side.locale, 'time', { seconds }));
  }
  function tickHost() {
    tick(host);
    requestAnimationFrame(tickHost);
  }

  function initPhone(options) {
    phone = { ...options, state: null, connected: false, pending: false, deadline: 0, key: '', votesKey: '' };
    const { $ } = phone;
    $('duelVolunteer').onclick = () => send('duelVolunteer', {});
    $('duelForm').onsubmit = event => { event.preventDefault(); send('duelSubmit', { text: $('duelText').value.trim() }); };
    $('duelChoices').onclick = event => {
      const button = event.target.closest('[data-choice]');
      if (button) send('duelVote', { choice: button.dataset.choice === '' ? null : Number(button.dataset.choice) });
    };
    requestAnimationFrame(tickPhone);
  }
  async function send(action, payload) {
    const { $, state, room, pid, locale } = phone;
    if (!state?.duel || !phone.connected || state.selfActive === false || phone.pending) return;
    const round = state.duel;
    phone.pending = true;
    $('duelFeedback').textContent = '';
    renderPhone(state, phone.connected);
    try {
      const response = await fetch('./api/' + action, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room, pid, round: round.id, v: round.version, actionId: crypto.randomUUID(), ...payload }),
        signal: AbortSignal.timeout(8000),
      });
      const result = await response.json();
      if (!response.ok) $('duelFeedback').textContent = result.error || t(locale, 'sendFailed');
    } catch { $('duelFeedback').textContent = t(locale, 'sendFailed'); }
    phone.pending = false;
    renderPhone(phone.state, phone.connected);
  }
  function renderPhone(state, connected) {
    if (!phone || !state.duel) return;
    const { $, locale } = phone;
    phone.state = state;
    phone.connected = connected;
    const round = state.duel;
    const mine = state.duelMine ?? { audience: true };
    phone.deadline = performance.now() + round.deadlineInMs;
    if (phone.key !== round.id) {
      phone.key = round.id;
      $('duelText').value = '';
      $('duelFeedback').textContent = '';
    }
    const phase = round.phase;
    const voting = phase === 'vote' && !mine.contestant && !mine.audience;
    const prompt = pick(round.prompt, locale);
    $('duel').dataset.phase = phase;
    $('duelAsk').textContent = voting || phase === 'result' ? prompt : '';
    $('duelPrompt').textContent = voting ? t(locale, 'which') : phase === 'result' ? outcome(locale, round) : prompt;
    $('duelLead').textContent = phase === 'result' ? phone.finalWait
      : mine.audience ? t(locale, 'audience')
      : phase === 'volunteer' ? t(locale, mine.volunteered ? 'volunteered' : 'volunteerLead')
      : phase === 'compose' ? mine.contestant ? mine.submitted ? t(locale, 'answerSent') : t(locale, 'composeLead') : t(locale, 'composeWait')
      : phase === 'review' ? t(locale, 'reviewLead')
      : mine.contestant ? t(locale, 'contestantVote') : mine.vote === undefined ? t(locale, 'voteLead') : t(locale, 'voteSent');
    $('duelVolunteer').hidden = phase !== 'volunteer' || mine.audience || mine.volunteered;
    $('duelVolunteer').textContent = t(locale, 'volunteerButton');
    $('duelForm').hidden = phase !== 'compose' || !mine.contestant || mine.submitted;
    $('duelTextLabel').textContent = t(locale, 'textLabel');
    $('duelSubmit').textContent = t(locale, 'submit');
    $('duelChoices').hidden = !voting;
    const key = `${round.id}:${phase}`;
    if (phase === 'vote' && phone.votesKey !== key) {
      phone.votesKey = key;
      const choices = [...round.entries, null].map(entry => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.choice = entry ? String(entry.index) : '';
        if (entry) return fill(button, locale, entry);
        button.className = 'duel-skip';
        button.textContent = t(locale, 'noVote');
        return button;
      });
      $('duelChoices').replaceChildren(...choices);
    }
    for (const button of $('duelChoices').children) {
      button.disabled = !connected || phone.pending || state.selfActive === false;
      button.setAttribute('aria-pressed', String(mine.vote === (button.dataset.choice === '' ? null : Number(button.dataset.choice))));
    }
    $('duelVolunteer').disabled = !connected || phone.pending || state.selfActive === false;
    $('duelSubmit').disabled = !connected || phone.pending || state.selfActive === false;
    $('duelClock').hidden = ['review', 'result'].includes(phase);
    $('duelResult').hidden = phase !== 'result' || round.result.noVolunteers;
    if (!$('duelResult').hidden) $('duelResult').replaceChildren(...resultCards(locale, round));
    // шуми скрашивает ожидание и уступает место, когда гостю есть что делать
    $('duelMascot').hidden = ['duelForm', 'duelChoices', 'duelResult'].some(id => !$(id).hidden);
    Shumi.mood($('duelMascot'), { volunteer: 'wave', compose: 'paint', review: 'look', vote: 'look', result: 'huh' }[phase]);
  }
  function tickPhone() {
    tick(phone);
    requestAnimationFrame(tickPhone);
  }
  function primary() {
    host.$(host.state().duel.phase === 'result' ? 'duelNext' : 'duelAdvance').click();
  }
  return { plain: true, tile, hostScreen, phoneScreen, t, versioned: true, initHost, renderHost, primary, initPhone, renderPhone };
})();
