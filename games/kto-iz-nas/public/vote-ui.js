GameModes.vote = (() => {
  const tile = `
<button class="game-tile" type="button" data-mode="vote" aria-pressed="false">
  <svg class="game-tile-art" viewBox="0 0 120 90" aria-hidden="true">
    <g stroke="#30342f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
      <path d="M16 86c-2-26 6-42 22-42s24 16 22 42Z" fill="#ee9878"/>
      <circle cx="31" cy="64" r="3" fill="#30342f" stroke="none"/><circle cx="44" cy="64" r="3" fill="#30342f" stroke="none"/>
      <path d="M32 74c3 2 7 2 10 0" fill="none"/>
      <path d="M24 38l3-14 8 7 4-11 4 11 8-7 3 14Z" fill="#f3be63"/>
      <path d="M64 86c-2-30 7-48 24-48s26 18 24 48Z" fill="#7fb59f"/>
      <circle cx="81" cy="60" r="3" fill="#30342f" stroke="none"/><circle cx="95" cy="60" r="3" fill="#30342f" stroke="none"/>
      <ellipse cx="88" cy="72" rx="3" ry="4" fill="#30342f" stroke="none"/>
      <path d="M84 4h24c5 0 8 3 8 8v8c0 5-3 8-8 8h-12l-8 7 1-7h-5c-5 0-8-3-8-8v-8c0-5 3-8 8-8Z" fill="#fffaf1"/>
      <path d="M92 11c0-3 2-4 4-4s4 1 4 4c0 3-4 3-4 6" fill="none"/>
    </g>
  </svg>
  <span class="game-tile-name" data-vote="game">Кто из нас?</span>
</button>`;
  const hostScreen = `
<section class="screen vote-screen" id="s-vote">
  <div class="top"><span id="voteRound"></span><span id="voteClock"></span></div>
  <div class="vote-main">
    <p id="voteLead"></p>
    <h1 id="voteTitle"></h1>
    <p id="voteCount"></p>
    <div id="voteHeroes" hidden></div>
    <p id="voteStatus" role="status"></p>
    <div id="voteLineup" aria-hidden="true" hidden></div>
    <div id="voteJoin" hidden><img id="voteQr" alt=""><strong id="voteCode"></strong></div>
    <ol id="voteDeeds" hidden></ol>
    <div class="podium" id="votePodium" role="list" hidden></div>
  </div>
  <div class="bar"><button class="btn" id="voteAdvance"></button><button class="btn" id="voteNext"></button><button class="btn quiet" id="voteLobby"></button></div>
</section>`;
  const deckPicker = `
<div class="vote-deck" id="voteDeck" role="group" aria-labelledby="voteDeckLabel" hidden>
  <span id="voteDeckLabel"></span>
  <button type="button" data-deck="work"></button><button type="button" data-deck="friends"></button>
  <p id="voteDeckNote" role="status"></p>
</div>`;
  const phoneScreen = `
<section id="vote" hidden>
  <p class="vote-head"><span id="voteRound"></span><span id="voteClock" role="timer"></span></p>
  <p id="voteLead"></p>
  <h1 id="voteTitle"></h1>
  <p id="voteText" role="status"></p>
  <div id="voteNames" hidden></div>
  <ul id="voteDetails" hidden></ul>
  <div id="voteDeed" hidden><span id="voteDeedLabel"></span><strong id="voteDeedText"></strong></div>
  <div id="voteFaces" aria-hidden="true"></div>
  <p id="voteAsk" hidden></p>
  <div id="voteAnswers" hidden><button type="button" data-answer="true"></button><button type="button" data-answer="false"></button></div>
  <button type="button" id="voteSwap" hidden></button>
  <button type="button" id="voteExcuse" hidden></button>
  <p id="voteNote" hidden></p>
  <button type="button" class="vote-only" id="voteOnlyGame" hidden></button>
  <p id="voteFeedback" role="alert"></p>
</section>`;
  const lobbyToggle = '<button type="button" class="vote-only" id="voteOnly" hidden></button>';

  const copy = {
    ru: {
      game: 'Кто из нас?', lead: 'Кто из нас скорее всего…', round: 'Раунд {number} из {total}', time: '{seconds} с',
      rule: 'Угадай, кого выберут чаще. Голос тайный', another: 'Другой вопрос', answered: 'Ответили {count} из {total}',
      chose: 'Компания выбрала…', one: 'Компания выбрала', two: 'Голоса поровну', split: 'Компания не договорилась', splitText: 'Голоса разошлись, имён не будет',
      skip: 'Пропускаем', skipText: 'Ответили меньше четырёх', heroTurn: 'Слово за героем', heroesTurn: 'Слово за героями', admit: 'Признаю', protest: 'Протестую', silent: 'Без ответа',
      wait: 'Ждём игроков', waitMore: 'Позови ещё {missing}', voteNames: 'Почти все только голосуют. Нужны три имени',
      final: 'Лучше всех знает компанию', deeds: 'Кого и за что выбирали', noPodium: 'Сегодня без подиума', admitted: 'Признание', more: 'и ещё {count}', rank: '{place}', place: 'место',
      toVote: 'К голосованию', close: 'Закрыть голоса', next: 'Дальше', showAll: 'Показать всех', finish: 'Завершить', again: 'Ещё раунд', lobby: 'В лобби', other: 'Другая игра',
      deck: 'Вопросы', work: 'Работа', friends: 'Друзья 18+', friendsNote: 'Сначала 14 вопросов 18+, дальше пойдут вопросы из «Работы»', qr: 'QR-код для входа',
      swap: 'Заменить вопрос', swapsLeft: 'Осталось замен: {count}. Никто не узнает, кто нажал', noSwaps: 'Замены кончились, можно не голосовать', lastSwap: 'Этот вопрос остаётся, скоро голосуем',
      pick: 'Кого выберут чаще?', you: 'ты', resting: 'Ты отдыхаешь, в этом раунде тебя не выберут', accepted: 'Голос принят', sendingVote: 'Отправляем голос', sending: 'Отправляем ответ', secret: 'Никто не узнает, за кого',
      askDeal: 'Компания договорится?', askReply: '{name}: что скажет?', askBoth: 'Оба признаются?', willAdmit: 'Признает', willProtest: 'Запротестует', yes: 'Да', no: 'Нет', guessed: 'Прогноз принят',
      excuseLead: 'Отговорка, вдруг выберут тебя', excuseFriend: 'Подскажи отговорку тому, кого выберут', moreExcuses: 'Другая отговорка', argue: 'Спорь вслух', look: 'Смотри на экран', yourTurn: 'Выбрали тебя', yourAnswer: 'Что скажешь?', answerSaved: 'Ответ принят',
      hit: 'Угадано', miss: 'Мимо', none: 'Без очков', hitText: 'Плюс очко', tieText: 'Голоса поровну, очков нет', missText: 'Компания думает иначе', noVote: 'Голоса не было',
      dealHit: 'Прогноз про компанию сбылся', dealMiss: 'Прогноз про компанию не сбылся', replyHit: 'Ответ героя угадан', replyMiss: 'Герой удивил',
      late: 'Ты в игре', lateText: 'Следующий вопрос уже с тобой', waitText: 'Продолжим, как только хватит людей', waitNames: 'Мало имён. Разреши себя выбирать',
      yourPlace: 'Твоё место: {place}', score: 'Очков: {score}', noPlace: 'Сегодня без места', noPlaceText: 'Компания полна сюрпризов', noPlaces: 'Кого и за что выбирали, смотри на экране', justCame: 'Следующая партия с начала твоя', deed: 'Компания о тебе', deedAdmitted: 'Твоё признание',
      only: 'Только голосую', onlyOff: 'Сейчас тебя могут выбрать', onlyOn: 'Тебя нет среди имён', outNext: 'Нажми, и со следующего раунда тебя не выберут', outAlready: 'В следующих раундах тебя не выберут',
      offline: 'Нет связи. Отправим, когда вернётся', tooLate: 'Голос не успел дойти', lost: 'Нет связи с сервером',
    },
    en: {
      game: 'Who’s most likely?', lead: 'Who’s most likely to…', round: 'Round {number} of {total}', time: '{seconds} s',
      rule: 'Guess who gets picked the most. Votes are secret', another: 'New question', answered: '{count} of {total} voted',
      chose: 'The group picked…', one: 'The group picked', two: 'It’s a tie', split: 'The group couldn’t agree', splitText: 'The votes are all over the place, so no names',
      skip: 'Skipping this one', skipText: 'Fewer than four people voted', heroTurn: 'Over to the star', heroesTurn: 'Over to the stars', admit: 'Guilty', protest: 'Objection', silent: 'No comment',
      wait: 'Waiting for players', waitMore: 'Invite {missing} more', voteNames: 'Almost everyone is only voting. Three names are needed',
      final: 'Knows the group best', deeds: 'Who got picked for what', noPodium: 'No podium today', admitted: 'Guilty', more: 'and {count} more', rank: '{nth}', place: 'place',
      toVote: 'Start voting', close: 'Close voting', next: 'Next', showAll: 'Show everyone', finish: 'Finish', again: 'Play again', lobby: 'Back to lobby', other: 'Another game',
      deck: 'Questions', work: 'Work', friends: 'Friends 18+', friendsNote: '14 questions for 18+ come first, then questions from Work', qr: 'QR code to join',
      swap: 'Swap question', swapsLeft: 'Swaps left: {count}. Nobody will know it was you', noSwaps: 'No swaps left. You can skip the vote', lastSwap: 'This question stays. Voting is next',
      pick: 'Who will get the most votes?', you: 'you', resting: 'You’re resting. Nobody can pick you this round', accepted: 'Vote saved', sendingVote: 'Sending your vote', sending: 'Sending your answer', secret: 'Nobody will know who you picked',
      askDeal: 'Will the group agree?', askReply: '{name}: guilty or not?', askBoth: 'Will both plead guilty?', willAdmit: 'Will admit it', willProtest: 'Will object', yes: 'Yes', no: 'No', guessed: 'Prediction saved',
      excuseLead: 'An excuse, in case they pick you', excuseFriend: 'Lend an excuse to whoever gets picked', moreExcuses: 'Another excuse', argue: 'Argue out loud', look: 'Look at the big screen', yourTurn: 'They picked you', yourAnswer: 'How do you plead?', answerSaved: 'Answer saved',
      hit: 'Spot on', miss: 'Missed', none: 'No points', hitText: 'One more point', tieText: 'It’s a tie, so no points', missText: 'The group sees it differently', noVote: 'You didn’t vote',
      dealHit: 'You read the group right', dealMiss: 'The group surprised you', replyHit: 'You called the reply', replyMiss: 'The reply surprised you',
      late: 'You’re in', lateText: 'The next question includes you', waitText: 'We’ll go on as soon as enough people are here', waitNames: 'Too few names. Let others pick you',
      yourPlace: 'You came {nth}', score: 'Points: {score}', noPlace: 'No place today', noPlaceText: 'This group is full of surprises', noPlaces: 'See who got picked on the big screen', justCame: 'The next game is yours from the start', deed: 'The group picked you for this', deedAdmitted: 'Your confession',
      only: 'Just voting', onlyOff: 'People can pick you now', onlyOn: 'Your name is off the list', outNext: 'Tap to take your name off from the next round', outAlready: 'Nobody can pick you in the next rounds',
      offline: 'No connection. We’ll send it when you’re back', tooLate: 'Your vote didn’t arrive in time', lost: 'Can’t reach the server',
    },
    kk: {
      game: 'Кім көбірек?', lead: 'Арамыздан кім…', round: '{number}-раунд, барлығы {total}', time: '{seconds} с',
      rule: 'Кімді жиі таңдайтынын тап. Дауыс құпия', another: 'Басқа сұрақ', answered: 'Жауап берді: {count}/{total}',
      chose: 'Көпшілік таңдады…', one: 'Көпшіліктің таңдауы', two: 'Дауыс тең түсті', split: 'Көпшілік келісе алмады', splitText: 'Дауыс бөлініп кетті, есім аталмайды',
      skip: 'Өткізіп жібереміз', skipText: 'Төрт адамнан аз жауап берді', heroTurn: 'Сөз кейіпкерде', heroesTurn: 'Сөз кейіпкерлерде', admit: 'Мойындаймын', protest: 'Қарсымын', silent: 'Жауап жоқ',
      wait: 'Ойыншыларды күтеміз', waitMore: 'Тағы {missing} адам шақыр', voteNames: 'Көбі тек дауыс береді. Үш есім керек',
      final: 'Осы топты ең жақсы біледі', deeds: 'Кім не үшін таңдалды', noPodium: 'Бүгін жеңімпаз жоқ', admitted: 'Мойындады', more: 'және тағы {count}', rank: '{place}-орын', place: '',
      toVote: 'Дауыс беруге', close: 'Дауысты жабу', next: 'Әрі қарай', showAll: 'Бәрін көрсету', finish: 'Аяқтау', again: 'Қайта ойнау', lobby: 'Бөлмеге оралу', other: 'Басқа ойын',
      deck: 'Сұрақтар', work: 'Жұмыс', friends: 'Достар 18+', friendsNote: 'Алдымен 18+ 14 сұрақ, кейін «Жұмыс» сұрақтары келеді', qr: 'Қосылуға арналған QR-код',
      swap: 'Сұрақты ауыстыру', swapsLeft: 'Қалған ауыстыру: {count}. Кім басқанын ешкім білмейді', noSwaps: 'Ауыстыру бітті, дауыс бермеуге болады', lastSwap: 'Бұл сұрақ қалады, қазір дауыс береміз',
      pick: 'Кімді жиі таңдайды?', you: 'сен', resting: 'Сен демаласың, бұл раундта сені таңдамайды', accepted: 'Дауыс қабылданды', sendingVote: 'Дауысың жіберіліп жатыр', sending: 'Жауабың жіберіліп жатыр', secret: 'Кімді таңдағаныңды ешкім білмейді',
      askDeal: 'Көпшілік келісе ме?', askReply: '{name} не дейді?', askBoth: 'Екеуі де мойындай ма?', willAdmit: 'Мойындайды', willProtest: 'Қарсы болады', yes: 'Иә', no: 'Жоқ', guessed: 'Болжам қабылданды',
      excuseLead: 'Сені таңдаса, мынадай сылтау бар', excuseFriend: 'Таңдалған адамға сылтау айтып бер', moreExcuses: 'Басқа сылтау', argue: 'Дауыстап таласа бер', look: 'Экранға қара', yourTurn: 'Сені таңдады', yourAnswer: 'Не айтасың?', answerSaved: 'Жауап қабылданды',
      hit: 'Таптың', miss: 'Таппадың', none: 'Ұпай жоқ', hitText: 'Тағы бір ұпай', tieText: 'Дауыс тең түсті, ұпай жоқ', missText: 'Көпшілік басқаша ойлайды', noVote: 'Дауыс болмады',
      dealHit: 'Көпшілік туралы болжамың дұрыс', dealMiss: 'Көпшілік туралы болжамың қате', replyHit: 'Кейіпкердің жауабын таптың', replyMiss: 'Кейіпкер таңғалдырды',
      late: 'Ойынға қосылдың', lateText: 'Келесі сұраққа қатысасың', waitText: 'Адам жеткенде жалғастырамыз', waitNames: 'Есім аз. Өзіңді таңдауға рұқсат бер',
      yourPlace: 'Сенің орның: {place}', score: 'Ұпай: {score}', noPlace: 'Бүгін орын жоқ', noPlaceText: 'Бұл топ таңғалдыра біледі', noPlaces: 'Кім не үшін таңдалғанын экраннан қара', justCame: 'Келесі ойынға басынан қатысасың', deed: 'Көпшілік сен туралы', deedAdmitted: 'Өзің мойындағаның',
      only: 'Тек дауыс беремін', onlyOff: 'Қазір сені таңдай алады', onlyOn: 'Есімің тізімде жоқ', outNext: 'Бассаң, келесі раундтан бастап сені таңдамайды', outAlready: 'Келесі раундтарда сені таңдамайды',
      offline: 'Байланыс жоқ. Қосылған соң жібереміз', tooLate: 'Дауысың уақытында жетпеді', lost: 'Серверге қосылмады',
    },
  };
  // играет только на своём телефоне, на сервер ничего не уходит
  const excuses = {
    ru: ['Это был мой двойник', 'Меня заставил кот', 'Мне это приснилось, не считается', 'Один раз, и то случайно', 'Вы просто завидуете', 'Это было для науки', 'Меня подменили утром', 'Спросите моего адвоката'],
    en: ['That was my evil twin', 'The cat made me do it', 'It was a dream, it doesn’t count', 'Only once, and by accident', 'You’re all just jealous', 'It was for science', 'I was swapped this morning', 'Ask my lawyer'],
    kk: ['Ол менің егізім еді', 'Мені мысық мәжбүрледі', 'Түсімде болған, есепке жатпайды', 'Бір-ақ рет, оның өзі кездейсоқ', 'Жай ғана қызғанып отырсыңдар', 'Бұл ғылым үшін болды', 'Таңертең мені ауыстырып кеткен', 'Адвокатымнан сұраңдар'],
  };
  const hostText = Object.fromEntries(Object.entries(copy).map(([locale, { voteNames }]) => [locale, { voteNames }]));
  const phoneText = hostText;
  const t = (locale, key, values = {}) => (copy[locale] ?? copy.ru)[key].replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
  const nth = place => place + (place > 10 && place < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][place % 10] ?? 'th');
  const words = (text, locale) => text?.[locale] ?? text?.ru ?? '';
  function make(tag, text, className) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
  }
  function show(element, text) {
    element.hidden = !text;
    if (text && element.textContent !== text) element.textContent = text;
  }
  // перестраиваем список, только когда он изменился: иначе пропадёт нажатие и начнётся анимация
  function rebuild(element, key, build) {
    const value = JSON.stringify(key);
    if (element.dataset.built === value) return;
    element.dataset.built = value;
    element.replaceChildren(...build());
  }
  const clock = ({ deadline }, locale) => t(locale, 'time', { seconds: Math.ceil(Math.max(0, deadline - performance.now()) / 1000) });
  const fullQuestion = ({ question }, locale) => `${t(locale, 'lead').replace('…', '')} ${words(question, locale)}?`;
  const askedPhases = ['question', 'vote', 'suspense'];

  // ---------- ТВ ----------
  let host = null;

  function initHost(options) {
    host = { ...options, deadline: 0, page: 0 };
    const { $, api, state, locale, room, transition } = host;
    const send = action => () => {
      const round = state()?.vote;
      if (round) api(action, { round: round.id, v: round.version });
    };
    $('voteAdvance').onclick = send('voteAdvance');
    $('voteNext').onclick = send('voteNext');
    $('voteLobby').onclick = () => transition('lobby');
    $('voteQr').src = './qr.svg?' + new URLSearchParams({ room, lang: locale });
    $('voteQr').alt = t(locale, 'qr');
    $('voteCode').textContent = room;
    document.querySelector('.start-panel').insertAdjacentHTML('afterbegin', deckPicker);
    $('voteDeckLabel').textContent = t(locale, 'deck');
    for (const button of $('voteDeck').querySelectorAll('button')) {
      button.textContent = t(locale, button.dataset.deck);
      button.onclick = async () => {
        if (!await api('settings', { voteDeck: button.dataset.deck })) $('hostError').textContent = t(locale, 'lost');
      };
    }
    setInterval(tickHost, 200);
  }
  const primary = () => [host.$('voteAdvance'), host.$('voteNext')].find(button => !button.hidden && !button.disabled)?.click();

  // каркас зовёт leaveHost и в лобби, там живёт выбор колоды
  function leaveHost() {
    const { $, state, locale } = host;
    const { phase, mode, voteDeck } = state();
    $('voteDeck').hidden = phase !== 'lobby' || mode !== 'vote';
    if ($('voteDeck').hidden) return;
    for (const button of $('voteDeck').querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.deck === voteDeck));
    show($('voteDeckNote'), voteDeck === 'friends' ? t(locale, 'friendsNote') : '');
  }

  function renderHost({ vote: round }) {
    if (!round) return;
    const { $, locale, avatar } = host;
    const { phase, result, final } = round;
    const asked = askedPhases.includes(phase);
    const say = (key, values) => t(locale, key, values);
    host.deadline = performance.now() + round.deadlineInMs;
    $('voteDeck').hidden = true;
    $('s-vote').dataset.votePhase = phase;
    $('voteRound').textContent = ['final', 'wait'].includes(phase) ? say('game') : say('round', round);
    $('voteClock').hidden = !['question', 'vote', 'reply', 'wait'].includes(phase);

    const question = `${words(round.question, locale)}?`;
    const heroes = ['name', 'reply', 'result'].includes(phase) ? result.leaders : [];
    show($('voteLead'), ['question', 'vote'].includes(phase) ? say('lead') : heroes.length ? fullQuestion(round, locale) : '');
    $('voteTitle').textContent = phase === 'suspense' ? say('chose') : asked ? question
      : phase === 'skip' || phase === 'wait' ? say(phase) : phase === 'final' ? '' : say(result.kind);
    $('voteTitle').classList.toggle('is-long', asked && question.length > 36);
    $('voteCount').hidden = phase !== 'vote';
    if (phase === 'vote') $('voteCount').textContent = say('answered', { count: round.answered, total: round.eligible });
    show($('voteStatus'), statusText(round, say));

    const lineup = asked || phase === 'skip' || result?.kind === 'split';
    $('voteLineup').hidden = !lineup;
    if (lineup) rebuild($('voteLineup'), round.names, () => round.names.map(person => {
      const item = make('div');
      item.insertAdjacentHTML('beforeend', avatar(person));
      item.append(make('span', person.name));
      return item;
    }));
    $('voteHeroes').hidden = !heroes.length;
    rebuild($('voteHeroes'), [heroes, result?.replies, phase === 'result'], () => heroes.map(person => {
      const item = make('div', undefined, 'vote-hero');
      const reply = result.replies[person.id];
      item.insertAdjacentHTML('beforeend', avatar(person));
      item.append(make('strong', person.name));
      if (reply !== undefined || phase === 'result') item.append(make('span', say(reply === undefined ? 'silent' : reply ? 'admit' : 'protest'), reply ? 'vote-reply is-admit' : 'vote-reply'));
      return item;
    }));
    $('voteJoin').hidden = phase !== 'wait';
    renderFinal(final);

    const advance = { question: 'toVote', vote: 'close', reply: 'next', result: 'next', skip: 'next', wait: 'finish', final: final?.done ? '' : 'showAll' }[phase];
    show($('voteAdvance'), advance && say(advance));
    $('voteNext').hidden = !final?.done;
    $('voteNext').textContent = say('again');
    $('voteNext').disabled = Boolean(round.lineup?.reason);
    $('voteLobby').textContent = say(final ? 'other' : 'lobby');
  }
  function shortage(lineup, say) {
    return !lineup?.reason ? '' : lineup.reason === 'voteNames' ? say('voteNames') : say('waitMore', lineup);
  }
  function statusText({ phase, number, swapped, result, lineup, final }, say) {
    if (phase === 'question') return swapped ? say('another') : number === 1 ? say('rule') : '';
    if (phase === 'skip') return say('skipText');
    if (phase === 'reply') return say(result.leaders.length > 1 ? 'heroesTurn' : 'heroTurn');
    if (phase === 'wait' || final?.done) return shortage(lineup, say);
    return ['name', 'result'].includes(phase) && result.kind === 'split' ? say('splitText') : '';
  }

  // ---------- подиум и поступки ----------
  const PER_PAGE = 4;
  function renderFinal(final) {
    const { $ } = host;
    if (!final) {
      host.final = null;
      $('votePodium').hidden = $('voteDeeds').hidden = true;
      return;
    }
    if (final.done && !host.final?.done) host.doneAt = performance.now();
    host.final = final;
    renderPodium(final);
    turnPage();
  }
  function turnPage() {
    const { $, locale, final } = host;
    const { places, deeds, pageMs, done } = final;
    const pages = [];
    for (let index = 0; index < deeds.length; index += PER_PAGE) pages.push(deeds.slice(index, index + PER_PAGE));
    if (places.length || !done) pages.push(null);
    const page = pages.length ? pages[done ? Math.floor((performance.now() - host.doneAt) / pageMs) % pages.length : 0] : undefined;
    $('votePodium').hidden = page !== null;
    $('voteDeeds').hidden = !page;
    $('voteTitle').textContent = t(locale, page === undefined ? 'noPodium' : page ? 'deeds' : 'final');
    if (page) rebuild($('voteDeeds'), page, () => page.map(({ person, question, admitted }) => {
      const item = make('li');
      const text = make('div');
      item.insertAdjacentHTML('beforeend', host.avatar(person));
      text.append(make('strong', person.name), make('span', words(question, locale)));
      item.append(text);
      if (admitted) item.append(make('b', t(locale, 'admitted'), 'vote-reply is-admit'));
      return item;
    }));
  }
  function renderPodium({ places, steps, step }) {
    const { $, locale, byId, avatar } = host;
    const taken = [2, 1, 3].filter(place => steps.includes(place));
    const fresh = steps[step - 1];
    $('votePodium').dataset.count = String(taken.length);
    const people = place => places.filter(entry => entry.place === place).map(({ id }) => byId(id)).filter(Boolean);
    rebuild($('votePodium'), [steps, taken.map(place => people(place).map(({ name }) => name))], () => taken.map(place => {
      const winners = people(place);
      const limit = taken.length === 1 ? 6 : 3;
      const rest = winners.length - limit;
      const column = make('div', undefined, `step place-${place}`);
      column.setAttribute('role', 'listitem');
      const who = make('div', undefined, `step-player${place === fresh ? ' is-new' : ''}`);
      who.insertAdjacentHTML('beforeend', winners.slice(0, limit).map(avatar).join(''));
      if (winners.length) who.append(make('strong', winners.slice(0, limit).map(({ name }) => name).join(', ') + (rest > 0 ? ` ${t(locale, 'more', { count: rest })}` : '')));
      const block = make('div', undefined, 'block');
      block.append(make('span', t(locale, 'rank', { place, nth: nth(place) }), 'rank'), make('span', t(locale, 'place'), 'rank-label'));
      column.append(who, block);
      return column;
    }));
  }
  function tickHost() {
    const state = host.state();
    if (state?.phase !== 'vote' || !state.vote) return;
    const label = clock(host, host.locale);
    if (host.$('voteClock').textContent !== label) host.$('voteClock').textContent = label;
    if (host.final?.done) turnPage();
  }

  // ---------- телефон ----------
  let phone = null;

  function initPhone(options) {
    phone = { ...options, deadline: 0, swapAt: 0, key: '', local: {}, only: null, waiting: [], sending: new Set() };
    const { $ } = phone;
    document.querySelector('.lobby-players').insertAdjacentHTML('beforebegin', lobbyToggle);
    $('voteNames').onclick = event => {
      const target = event.target.closest('button')?.dataset.target;
      if (target && !chosen('choice')) send('vote', { target }, { choice: target });
    };
    $('voteAnswers').onclick = event => {
      const answer = event.target.closest('button')?.dataset.answer;
      if (!answer) return;
      const value = answer === 'true';
      const { vote: round, selfId } = phone.state();
      if (round.phase === 'vote') send('voteGuess', { guess: value }, { deal: value });
      else if (isHero(round, selfId)) send('voteReply', { admit: value }, { reply: value });
      else send('voteGuess', { guess: value }, { replyGuess: value });
    };
    $('voteExcuse').onclick = () => {
      phone.local.excuse = (phone.local.excuse ?? 0) + 1;
      redraw();
    };
    $('voteSwap').onclick = () => send('voteSwap', {}, { swap: true });
    $('voteOnly').onclick = $('voteOnlyGame').onclick = toggleOnly;
    setInterval(tickPhone, 200);
  }
  const isHero = ({ result }, id) => Boolean(result?.leaders.some(person => person.id === id));
  // нажатое видно сразу, личный снимок подтвердит его позже
  const chosen = name => phone.local[name] ?? phone.state().voteMine?.[name] ?? null;
  const pending = name => phone.waiting.includes(name) && phone.local[name] !== undefined && phone.state().voteMine?.[name] !== phone.local[name];
  const redraw = () => phone.render();

  // сеть могла моргнуть: повторяем, пока фаза не сменилась
  async function send(action, payload, mark) {
    const { id, version } = phone.state().vote;
    const key = `${id}:${version}`;
    const current = () => phone.key === key && phone.state()?.vote?.version === version;
    if (phone.sending.has(action + key)) return;
    phone.sending.add(action + key);
    Object.assign(phone.local, mark);
    phone.waiting = Object.keys(mark);
    note('');
    redraw();
    while (current()) {
      try {
        await phone.post(action, { round: id, v: version, ...payload }, AbortSignal.timeout(4000));
        if (current()) {
          note('');
          phone.waiting = [];
          delete phone.local.swap;
        }
        break;
      } catch (error) {
        if (refused(error)) {
          if (current()) for (const name of Object.keys(mark)) delete phone.local[name];
          if (action === 'vote') note('tooLate');
          break;
        }
        if (current()) note('offline');
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    phone.sending.delete(action + key);
    redraw();
  }
  const refused = error => error.constructor === Error;
  const note = key => { phone.$('voteFeedback').textContent = key && t(phone.locale, key); };
  async function toggleOnly() {
    if (phone.only !== null) return;
    const { $ } = phone;
    phone.only = !phone.state().voteMine?.only;
    redraw();
    try { await phone.post('voteOnly', { on: phone.only }, AbortSignal.timeout(4000)); }
    catch { $('error').textContent = t(phone.locale, 'lost'); }
    phone.only = null;
    redraw();
  }
  function renderOnly(button, visible, later) {
    button.hidden = !visible;
    if (!visible) return;
    const on = phone.only ?? phone.state().voteMine?.only ?? false;
    const { locale } = phone;
    button.setAttribute('aria-pressed', String(on));
    button.disabled = !phone.connected();
    rebuild(button, [on, later], () => [make('strong', t(locale, 'only')), make('small', t(locale, later ? (on ? 'outAlready' : 'outNext') : on ? 'onlyOn' : 'onlyOff'))]);
  }

  // каркас зовёт leavePhone и в лобби, там живёт «Только голосую»
  function leavePhone() {
    const state = phone.state();
    phone.key = '';
    renderOnly(phone.$('voteOnly'), state?.phase === 'lobby' && state.mode === 'vote' && state.selfId, false);
  }

  function renderPhone(state, connected) {
    const { $, locale } = phone;
    const { vote: round, voteMine: mine, selfId } = state;
    if (!round || !mine) return;
    const { phase, result } = round;
    const say = (key, values) => t(locale, key, values);
    const key = `${round.id}:${round.version}`;
    if (phone.key !== key) {
      // голос, который не дошёл до конца фазы, человек должен заметить
      const lostVote = phone.local.choice && phase !== 'vote' && mine.choice !== phone.local.choice;
      phone.key = key;
      phone.local = {};
      note(lostVote ? 'tooLate' : '');
      scrollTo(0, 0);
    }
    if (phone.seen !== state.seq) {
      phone.seen = state.seq;
      phone.deadline = performance.now() + round.deadlineInMs;
      phone.swapAt = performance.now() + round.swapInMs;
    }
    const hero = isHero(round, selfId);
    const view = phoneView(round, mine, hero, say);
    $('vote').dataset.votePhase = phase;
    $('vote').dataset.voteMood = view.mood ?? '';
    $('voteRound').textContent = ['final', 'wait'].includes(phase) ? say('game') : say('round', round);
    $('voteClock').hidden = !['question', 'vote', 'reply', 'wait'].includes(phase);
    show($('voteLead'), view.lead);
    show($('voteTitle'), view.title);
    show($('voteText'), view.text);

    $('voteNames').hidden = !view.names;
    if (view.names) {
      rebuild($('voteNames'), round.names, () => round.names.map(person => {
        const button = make('button');
        button.type = 'button';
        button.dataset.target = person.id;
        button.append(make('span', person.name));
        if (person.id === selfId) button.append(make('small', say('you')));
        return button;
      }));
      for (const button of $('voteNames').children) button.disabled = !connected;
    }
    // на телефоне стоит герой раунда, а пока его нет, свой монстр
    const faces = view.names || phase === 'question' ? [] : ['name', 'reply'].includes(phase) && !mine.late && result.leaders.length ? result.leaders : state.players.filter(player => player.id === selfId);
    rebuild($('voteFaces'), faces.map(({ id }) => id), () => faces.map(person => {
      const face = make('span');
      face.innerHTML = AvatarArt.avatarSvg(person.avatar);
      return face;
    }));
    show($('voteAsk'), view.ask);
    $('voteAnswers').hidden = !view.answers;
    if (view.answers) for (const [index, button] of [...$('voteAnswers').querySelectorAll('button')].entries()) {
      if (button.textContent !== view.answers[index]) button.textContent = view.answers[index];
      button.disabled = !connected;
    }
    $('voteDetails').hidden = !view.details?.length;
    if (view.details?.length) $('voteDetails').replaceChildren(...view.details.map(line => make('li', line)));
    $('voteDeed').hidden = !view.deed;
    if (view.deed) {
      $('voteDeedLabel').textContent = say(view.deed.admitted ? 'deedAdmitted' : 'deed');
      $('voteDeedText').textContent = words(view.deed.question, locale);
    }
    $('voteSwap').hidden = !view.swap;
    $('voteSwap').textContent = say('swap');
    show($('voteExcuse'), view.excuse && say('moreExcuses'));
    show($('voteNote'), view.note);
    renderOnly($('voteOnlyGame'), view.only, !['final', 'wait'].includes(phase));
    tickPhone();
  }

  function phoneView(round, mine, hero, say) {
    const { phase, names, result, canSwap } = round;
    const question = `${words(round.question, phone.locale)}?`;
    const whole = fullQuestion(round, phone.locale);
    const both = result?.leaders.length > 1;
    if (mine.late) return { title: say('late'), text: say('lateText'), only: true };
    if (phase === 'question') {
      return {
        lead: say('lead'), title: question, text: round.swapped ? say('another') : '', swap: canSwap && mine.swapsLeft > 0,
        note: !canSwap ? say('lastSwap') : mine.swapsLeft ? say('swapsLeft', { count: mine.swapsLeft }) : say('noSwaps'),
      };
    }
    if (phase === 'vote') {
      if (chosen('choice') === null) return { lead: whole, title: say('pick'), text: mine.resting ? say('resting') : '', names: true };
      if (pending('choice')) return { title: say('sendingVote') };
      if (pending('deal')) return { title: say('sending') };
      if (chosen('deal') === null) return { title: say('accepted'), text: say('secret'), ask: say('askDeal'), answers: [say('yes'), say('no')], only: true };
      const list = excuses[phone.locale] ?? excuses.ru;
      return { lead: say('guessed'), title: list[(round.number * 3 + (phone.local.excuse ?? 0)) % list.length], text: say(names.some(({ id }) => id === phone.state().selfId) ? 'excuseLead' : 'excuseFriend'), excuse: true, only: true };
    }
    if (phase === 'suspense') return { title: say('chose'), text: say('look') };
    if (phase === 'skip') return { title: say('skip'), text: say('skipText') };
    if (phase === 'wait') {
      const few = round.lineup.reason === 'voteNames';
      return { title: say('wait'), text: few && mine.only ? say('waitNames') : few ? say('voteNames') : say('waitText'), only: true };
    }
    if (phase === 'final') return finalView(round, mine, say);
    const people = result.leaders.map(({ name }) => name).join(', ');
    if (phase === 'name') {
      if (result.kind === 'split') return { title: say('split'), text: say('splitText') };
      return { lead: whole, title: hero ? say('yourTurn') : people, text: hero ? '' : say(result.kind), mood: 'name' };
    }
    if (phase === 'reply') {
      if (pending('reply') || pending('replyGuess')) return { title: say('sending') };
      if (hero) {
        if (chosen('reply') !== null || result.replies[phone.state().selfId] !== undefined) return { title: say('answerSaved'), text: say('look') };
        return { lead: whole, title: say('yourAnswer'), answers: [say('admit'), say('protest')], mood: 'hero' };
      }
      if (chosen('replyGuess') !== null) return { title: say('guessed'), text: say('argue') };
      return { lead: both ? people : whole, title: both ? say('askBoth') : say('askReply', { name: people }), answers: both ? [say('yes'), say('no')] : [say('willAdmit'), say('willProtest')] };
    }
    const { score, deal, reply } = mine.outcome;
    return {
      title: say(score), mood: score,
      text: score === 'hit' ? say(both ? 'tieText' : 'hitText') : score === 'miss' ? say(both ? 'tieText' : 'missText') : say(mine.choice ? 'split' : 'noVote'),
      details: [deal === null ? '' : say(deal ? 'dealHit' : 'dealMiss'), reply === null ? '' : say(reply ? 'replyHit' : 'replyMiss')].filter(Boolean),
    };
  }
  function finalView({ final }, mine, say) {
    if (!final.done || !mine.final) return { title: say('look') };
    const { counted, played, place, score, deed } = mine.final;
    if (!played && counted) return { title: say('late'), text: say('justCame'), only: true };
    if (!counted) return { title: say('noPodium'), text: final.deeds.length ? say('noPlaces') : '', deed, only: true };
    return place ? { title: say('yourPlace', { place, nth: nth(place) }), text: say('score', { score }), deed, mood: 'hit', only: true }
      : { title: say('noPlace'), text: say('noPlaceText'), deed, only: true };
  }
  function tickPhone() {
    const state = phone.state();
    if (state?.phase !== 'vote' || !state.vote) return;
    const label = clock(phone, phone.locale);
    if (phone.$('voteClock').textContent !== label) phone.$('voteClock').textContent = label;
    phone.$('voteSwap').disabled = !phone.connected() || Boolean(phone.local.swap) || performance.now() < phone.swapAt;
  }

  return { tile, hostScreen, phoneScreen, hostText, phoneText, versioned: true, t, initHost, renderHost, leaveHost, primary, initPhone, renderPhone, leavePhone };
})();
