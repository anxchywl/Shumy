GameModes.crowd = (() => {
  const tile = `
<button class="game-tile" type="button" data-mode="crowd" aria-pressed="false">
  <svg class="game-tile-art" viewBox="0 0 120 90" aria-hidden="true"><path d="M14 76V53h18v23Zm28 0V31h18v45Zm28 0V44h18v32Zm28 0V17h12v59Z" fill="#7fb59f" stroke="#30342f" stroke-width="3"/><path d="M8 77h106" stroke="#30342f" stroke-width="3"/></svg>
  <span class="game-tile-name">Угадай зал</span>
</button>`;
  const hostScreen = `
<section class="screen crowd-screen" id="s-crowd">
  <div class="top"><span id="crowdRound"></span><span id="crowdClock"></span></div>
  <div class="crowd-main">
    <p id="crowdLead"></p>
    <h1 id="crowdQuestion"></h1>
    <ol id="crowdOptions" hidden></ol>
    <p id="crowdStatus" role="status"></p>
    <ul id="crowdNames" hidden></ul>
    <div id="crowdJoin" hidden><img id="crowdQr" alt=""><strong id="crowdCode"></strong></div>
    <ol id="crowdBoard" hidden></ol>
    <div class="podium" id="crowdPodium" role="list" hidden></div>
  </div>
  <div class="bar"><button class="btn" id="crowdAdvance"></button><button class="btn" id="crowdNext"></button><button class="btn quiet" id="crowdMore"></button><button class="btn quiet" id="crowdLobby"></button></div>
</section>`;
  const phoneScreen = `
<section id="crowd" hidden>
  <p class="crowd-head"><span id="crowdRound"></span><span id="crowdClock" role="timer"></span></p>
  <div id="crowdSteps" hidden></div>
  <p id="crowdLead"></p>
  <h1 id="crowdQuestion"></h1>
  <strong id="crowdPoints" hidden></strong>
  <p id="crowdText" role="status"></p>
  <p id="crowdAsk" hidden></p>
  <div id="crowdOptions" hidden></div>
  <p id="crowdNote" hidden></p>
  <button type="button" id="crowdName" hidden></button>
  <p id="crowdFeedback" role="alert"></p>
  <div id="crowdFace" aria-hidden="true" hidden></div>
</section>`;

  const copy = {
    ru: {
      game: 'Угадай зал', description: 'Ответь и угадай, что выберет зал.', round: 'Вопрос {number} из {total}', finale: 'Последний вопрос', time: '{seconds} с', qr: 'QR-код для входа',
      rule: 'Ответь за себя и угадай, что выберет зал', repeated: 'Вопросы пошли по второму кругу', finaleRule: 'В этот раз можно рискнуть',
      ready: 'Готовы {ready} из {eligible}', dropping: 'Выбывают два самых редких ответа', argue: 'Спорьте вслух. Решили {ready} из {eligible}', hidden: 'Сколько набрал первый?', votes: 'Голосов: {count}',
      one: '{option}: {share}%', all: 'Зал единогласен: {option}', tie: 'Два ответа поровну, по {share}%', split: 'Зал раскололся', splitText: 'Первых слишком много, очков нет',
      hits: 'Вариант угадали: {right}', closest: 'Ближе всех с процентом: {close}', single: 'По одному голосу: {options}',
      skip: 'Вопрос не засчитан', skipText: 'Ответили меньше двух. Сейчас будет запасной', wait: 'Ждём четвёртого', waitMany: 'Ждём игроков: {missing}', scan: 'Сканируй код и заходи',
      final: 'Лучше всех знает зал', noPodium: 'Сегодня без подиума', noPodiumText: 'Зал никто не разгадал', needMore: 'Для новой партии позови ещё: {missing}', more: 'и ещё {count}', score: 'Очков: {score}', rank: '{place}', place: 'место',
      closeAnswers: 'Закрыть ответы', show: 'Показать ответ', next: 'Дальше', finish: 'Завершить', showAll: 'Показать всех', again: 'Ещё партия', extend: 'Ещё 15 секунд', lobby: 'В лобби', other: 'Другая игра',
      answer: 'Ответ', predict: 'Зал', percent: 'Процент', risk: 'Риск', risky: 'Рискую', safe: 'Без риска', askAnswer: 'Твой ответ', askPredict: 'А что выберет зал?', own: 'Ты: {option}', ownMark: 'твой', askPercent: 'Сколько процентов у первого?', askRisk: 'Рискнёшь?',
      percentNote: '50 очков делят те, кто ближе всех', riskNote: 'Сменишь прогноз и угадаешь: 50 очков',
      takeRisk: 'Рискнуть', noRisk: 'Не рисковать', takeRiskPrice: 'Угадаешь: 200. Ошибёшься: минус 100', noRiskPrice: 'Угадаешь: 100. Ошибёшься: 0',
      change: 'Нажми на строку, чтобы сменить', askEmpty: 'Сколько вариантов останется без голосов?', emptyNote: 'Без очков, знаешь только ты',
      look: 'Смотри на ТВ', out: 'Прогноз выбыл', outText: 'Сейчас выберешь из двух', holds: 'Прогноз держится', noGuess: 'Прогноза нет', stillIn: 'Твой прогноз: {option}',
      keepOrChange: 'Оставить или сменить?', pickTwo: 'Выбери из двух', keep: 'Оставить', swap: 'Сменить', keepPrice: 'Оставишь и угадаешь: {points}. Сменишь: 50', fiftyPrice: 'Угадаешь: 50 очков', talk: 'Говори вслух, убеждай соседей', persuade: 'Уговаривай соседей, выбор можно сменить',
      right: 'Прогноз верный', wrong: 'Прогноз мимо', noChoice: 'Прогноза не было', closeHit: 'Твой процент среди ближайших',
      yourPlace: 'Твоё место: {place}', noPlace: 'Пока без очков', finalNone: 'Сегодня без очков', finalNoneText: 'Этот зал полон сюрпризов', surprised: 'Удивил итог?', yes: 'Да', no: 'Нет', surpriseShare: 'Удивились: {percent}%',
      name: 'Назвать себя', nameNote: 'На ТВ появятся имя и ответ', named: 'Ты на экране', full: 'В этот раз без имени', emptyHit: 'Без голосов: {count}. Ты знал', emptyMiss: 'Без голосов: {count}. Не угадано',
      late: 'Ты в игре', lateText: 'Следующий вопрос уже с тобой', lateLast: 'Этот вопрос последний, дальше подиум', waitText: 'Покажи соседу код комнаты',
      sending: 'Отправляем', offline: 'Нет связи. Отправим, когда вернётся', tooLate: 'Последний выбор не успел дойти',
    },
    en: {
      game: 'Guess the Crowd', description: 'Answer, then predict the crowd.', round: 'Question {number} of {total}', finale: 'Last question', time: '{seconds} s', qr: 'QR code to join',
      rule: 'Answer for yourself, then guess what the room will pick', repeated: 'You’ve seen every question, so they’re coming round again', finaleRule: 'This time you can take a risk',
      ready: '{ready} of {eligible} ready', dropping: 'The two rarest answers drop out', argue: 'Argue out loud. {ready} of {eligible} decided', hidden: 'How much did the top answer get?', votes: 'Votes: {count}',
      one: '{option}: {share}%', all: 'Everyone picked: {option}', tie: 'Two answers tied at {share}%', split: 'The room is split', splitText: 'Too many answers on top, so no points',
      hits: 'Guessed the answer: {right}', closest: 'Closest percent: {close}', single: 'Just one vote: {options}',
      skip: 'This one doesn’t count', skipText: 'Fewer than two people answered. Here comes a spare', wait: 'Waiting for a fourth', waitMany: 'Players needed: {missing}', scan: 'Scan the code to join',
      final: 'Who read the room best', noPodium: 'No podium today', noPodiumText: 'Nobody cracked this room', needMore: 'Invite {missing} more to play again', more: 'and {count} more', score: 'Points: {score}', rank: '{nth}', place: 'place',
      closeAnswers: 'Close answers', show: 'Show the answer', next: 'Next', finish: 'Finish', showAll: 'Show everyone', again: 'Play again', extend: '15 more seconds', lobby: 'Back to lobby', other: 'Another game',
      answer: 'Answer', predict: 'Room', percent: 'Percent', risk: 'Risk', risky: 'Risking it', safe: 'Playing safe', askAnswer: 'Your answer', askPredict: 'And what will the room pick?', own: 'You: {option}', ownMark: 'yours', askPercent: 'What percent will the top answer get?', askRisk: 'Take a risk?',
      percentNote: 'The closest guesses share 50 points', riskNote: 'Switch to the right answer later: 50 points',
      takeRisk: 'Take the risk', noRisk: 'Play it safe', takeRiskPrice: 'Right: 200. Wrong: minus 100', noRiskPrice: 'Right: 100. Wrong: 0',
      change: 'Tap a line to change it', askEmpty: 'How many answers will get no votes?', emptyNote: 'No points, only you see this',
      look: 'Look at the big screen', out: 'Your guess is out', outText: 'You’ll pick from the last two', holds: 'Your guess is still in', noGuess: 'No guess yet', stillIn: 'Your guess: {option}',
      keepOrChange: 'Keep it or switch?', pickTwo: 'Pick one of the two', keep: 'Keep', swap: 'Switch', keepPrice: 'Keep it and be right: {points}. Switch: 50', fiftyPrice: 'Right: 50 points', talk: 'Say it out loud and win people over', persuade: 'Talk your neighbours round. You can still switch',
      right: 'You guessed it', wrong: 'Not this time', noChoice: 'You didn’t guess', closeHit: 'Your percent was among the closest',
      yourPlace: 'Your place: {nth}', noPlace: 'No points yet', finalNone: 'No points today', finalNoneText: 'This room is full of surprises', surprised: 'Surprised by the result?', yes: 'Yes', no: 'No', surpriseShare: 'Surprised: {percent}%',
      name: 'Show my name', nameNote: 'The big screen will show your name and answer', named: 'You’re on the big screen', full: 'No name this time', emptyHit: 'No votes: {count}. You called it', emptyMiss: 'No votes: {count}. Not your guess',
      late: 'You’re in', lateText: 'The next question includes you', lateLast: 'This is the last question, the podium is next', waitText: 'Show the room code to someone nearby',
      sending: 'Sending', offline: 'No connection. We’ll send it when you’re back', tooLate: 'Your last pick didn’t arrive in time',
    },
    kk: {
      game: 'Көпшілікті тап', description: 'Жауап беріп, залдың таңдауын болжа.', round: '{number}-сұрақ, барлығы {total}', finale: 'Соңғы сұрақ', time: '{seconds} с', qr: 'Қосылуға арналған QR-код',
      rule: 'Өзің жауап бер де, зал нені таңдайтынын тап', repeated: 'Сұрақтар екінші айналымға кетті', finaleRule: 'Бұл жолы тәуекел етуге болады',
      ready: 'Дайын: {ready}/{eligible}', dropping: 'Ең сирек екі жауап шығады', argue: 'Дауыстап ақылдасыңдар. Шешкені: {ready}/{eligible}', hidden: 'Бірінші жауап қанша алды?', votes: 'Дауыс: {count}',
      one: '{option}: {share}%', all: 'Бәрі бірауыздан: {option}', tie: 'Екі жауап тең түсті: {share}%', split: 'Зал бөлініп кетті', splitText: 'Бірінші тым көп, ұпай жоқ',
      hits: 'Жауапты тапқаны: {right}', closest: 'Пайызы ең жақыны: {close}', single: 'Бір-бір дауыс: {options}',
      skip: 'Бұл сұрақ есепке алынбайды', skipText: 'Екі адамнан аз жауап берді. Қазір қосымша сұрақ шығады', wait: 'Төртінші ойыншыны күтеміз', waitMany: 'Тағы {missing} ойыншы керек', scan: 'Кодты сканерлеп қосыл',
      final: 'Залды ең жақсы білетін', noPodium: 'Бүгін жеңімпаз жоқ', noPodiumText: 'Залды ешкім таба алмады', needMore: 'Жаңа ойынға тағы {missing} адам шақыр', more: 'және тағы {count}', score: 'Ұпай: {score}', rank: '{place}', place: 'орын',
      closeAnswers: 'Жауапты жабу', show: 'Жауапты көрсету', next: 'Әрі қарай', finish: 'Аяқтау', showAll: 'Бәрін көрсету', again: 'Қайта ойнау', extend: 'Тағы 15 секунд', lobby: 'Бөлмеге оралу', other: 'Басқа ойын',
      answer: 'Жауап', predict: 'Зал', percent: 'Пайыз', risk: 'Тәуекел', risky: 'Тәуекел', safe: 'Тәуекелсіз', askAnswer: 'Сенің жауабың', askPredict: 'Ал зал нені таңдайды?', own: 'Сен: {option}', ownMark: 'сенікі', askPercent: 'Бірінші жауап неше пайыз алады?', askRisk: 'Тәуекел етесің бе?',
      percentNote: '50 ұпайды ең жақын тапқандар бөліседі', riskNote: 'Болжамды ауыстырып тапсаң: 50 ұпай',
      takeRisk: 'Тәуекел ету', noRisk: 'Тәуекел етпеу', takeRiskPrice: 'Тапсаң: 200. Таппасаң: минус 100', noRiskPrice: 'Тапсаң: 100. Таппасаң: 0',
      change: 'Ауыстыру үшін жолды бас', askEmpty: 'Неше нұсқа дауыссыз қалады?', emptyNote: 'Ұпайсыз, тек өзің көресің',
      look: 'Экранға қара', out: 'Болжамың шығып қалды', outText: 'Қазір екеуінің бірін таңдайсың', holds: 'Болжамың әлі ойында', noGuess: 'Болжам жоқ', stillIn: 'Болжамың: {option}',
      keepOrChange: 'Қалдырасың ба, ауыстырасың ба?', pickTwo: 'Екеуінің бірін таңда', keep: 'Қалдыру', swap: 'Ауыстыру', keepPrice: 'Қалдырып тапсаң: {points}. Ауыстырсаң: 50', fiftyPrice: 'Тапсаң: 50 ұпай', talk: 'Дауыстап айт, көршіңді көндір', persuade: 'Көршіңді көндір, таңдауды ауыстыруға болады',
      right: 'Болжамың дұрыс', wrong: 'Болжамың қате', noChoice: 'Болжам болмады', closeHit: 'Пайызың ең жақындардың бірі',
      yourPlace: 'Сенің орның: {place}', noPlace: 'Әзірге ұпай жоқ', finalNone: 'Бүгін ұпай жоқ', finalNoneText: 'Бұл зал таңғалдыра біледі', surprised: 'Нәтиже таңғалдырды ма?', yes: 'Иә', no: 'Жоқ', surpriseShare: 'Таңғалғандар: {percent}%',
      name: 'Атымды айту', nameNote: 'Экранда атың мен жауабың шығады', named: 'Атың экранда', full: 'Бұл жолы есімсіз', emptyHit: 'Дауыссыз: {count}. Таптың', emptyMiss: 'Дауыссыз: {count}. Таппадың',
      late: 'Ойынға қосылдың', lateText: 'Келесі сұраққа қатысасың', lateLast: 'Бұл соңғы сұрақ, енді жеңімпаздар шығады', waitText: 'Көршіңе бөлме кодын көрсет',
      sending: 'Жіберіп жатырмыз', offline: 'Байланыс жоқ. Қосылған соң жібереміз', tooLate: 'Соңғы таңдауың уақытында жетпеді',
    },
  };
  const t = (locale, key, values = {}) => (copy[locale] ?? copy.ru)[key].replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
  const nth = place => place + (place > 10 && place < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][place % 10] ?? 'th');
  const words = (text, locale) => text?.[locale] ?? text?.ru ?? '';
  const PERCENTS = [30, 40, 50, 60, 70, 80, 90, 100];
  const CLOCKED = ['answer', 'second', 'result', 'wait'];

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
  function tick(page) {
    const state = page?.state();
    if (state?.phase !== 'crowd' || !state.crowd) return;
    const label = t(page.locale, 'time', { seconds: Math.ceil(Math.max(0, page.deadline - performance.now()) / 1000) });
    if (page.$('crowdClock').textContent !== label) page.$('crowdClock').textContent = label;
  }

  // ---------- ТВ ----------
  let host = null;

  function initHost(options) {
    host = { ...options, deadline: 0, shown: '', since: 0, names: 0, namedAt: 0 };
    const { $, api, state, locale, room, transition } = host;
    for (const action of ['crowdAdvance', 'crowdMore', 'crowdNext']) {
      $(action).onclick = () => {
        const round = state()?.crowd;
        if (round) api(action, { round: round.id, v: round.version });
      };
    }
    $('crowdLobby').onclick = () => transition('lobby');
    $('crowdQr').src = './qr.svg?' + new URLSearchParams({ room, lang: locale });
    $('crowdQr').alt = t(locale, 'qr');
    $('crowdCode').textContent = room;
    setInterval(() => {
      tick(host);
      renderDetail();
    }, 200);
  }
  const primary = () => [host.$('crowdAdvance'), host.$('crowdNext')].find(button => !button.hidden && !button.disabled)?.click();

  function renderHost({ crowd: round }) {
    if (!round) return;
    const { $, locale } = host;
    const { phase, step, result, final, options } = round;
    const say = (key, values) => t(locale, key, values);
    host.deadline = performance.now() + round.deadlineInMs;
    $('s-crowd').dataset.crowdPhase = phase;
    $('crowdRound').textContent = ['final', 'wait'].includes(phase) ? say('game') : round.finale ? say('finale') : say('round', round);
    $('crowdClock').hidden = !CLOCKED.includes(phase);

    const view = hostView(round, say);
    show($('crowdLead'), view.lead);
    show($('crowdQuestion'), view.title);
    if (phase !== 'result') show($('crowdStatus'), view.status);
    renderColumns(round, say);
    if (result) rebuild($('crowdNames'), result.names, () => result.names.map(person => {
      const item = make('li');
      const text = make('div');
      item.insertAdjacentHTML('beforeend', host.avatar(person));
      text.append(make('strong', person.name), make('span', words(options[person.option], locale)));
      item.append(text);
      return item;
    }));
    $('crowdJoin').hidden = phase !== 'wait';
    renderBoard(round.board, say);
    watchResult(round);
    renderDetail();
    renderPodium(final, say);

    const advance = { answer: 'closeAnswers', second: 'show', result: 'next', skip: 'next', wait: 'finish', final: final?.done ? '' : 'showAll' }[phase];
    show($('crowdAdvance'), advance && say(advance));
    show($('crowdNext'), final?.done && say('again'));
    $('crowdNext').disabled = Boolean(round.lineup?.missing);
    show($('crowdMore'), result?.canExtend && say('extend'));
    $('crowdLobby').textContent = say(final ? 'other' : 'lobby');
  }
  function hostView(round, say) {
    const { phase, number, result, final, lineup } = round;
    const { locale } = host;
    const question = words(round.question, locale);
    if (phase === 'answer') return { lead: round.finale ? say('finaleRule') : round.repeated ? say('repeated') : number === 1 ? say('rule') : '', title: question, status: say('ready', round) };
    if (phase === 'drop') return { title: question, status: say('dropping') };
    if (phase === 'second') return { title: question, status: say('argue', round) };
    if (phase === 'reveal') return { title: question, status: !round.leaders ? say('hidden') : round.leaders.length > 1 ? say('tie', round) : say('votes', { count: round.open[round.leaders[0]] }) };
    if (phase === 'skip') return { title: say('skip'), status: say('skipText') };
    if (phase === 'wait') return { title: lineup.missing > 1 ? say('waitMany', lineup) : say('wait'), status: say('scan') };
    if (phase === 'final') {
      const empty = !final.steps.length;
      return { title: say(empty ? 'noPodium' : 'final'), status: final.done && lineup.missing ? say('needMore', lineup) : empty ? say('noPodiumText') : '' };
    }
    const names = indexes => indexes.map(index => words(round.options[index], locale)).join(', ');
    const facts = result.kind === 'split' ? [say('splitText')] : [say('hits', result), !result.close ? '' : say('closest', result)];
    return {
      lead: question, title: say(result.kind, { option: names(result.leaders), share: result.share }), status: facts.filter(Boolean).join('\n'),
      single: result.kind !== 'split' && result.single.length ? say('single', { options: names(result.single) }) : '',
    };
  }

  // под столбиками итога место одно: сначала числа, потом имена или одинокие голоса, потом тройка лидеров.
  // «+15 секунд» оставляет последний вид, а новое имя ненадолго возвращает имена
  const DETAIL = { facts: 2000, people: 2000, named: 2500 };
  function watchResult(round) {
    const key = `${round.id}:${round.version}`;
    const count = round.result?.names.length ?? 0;
    if (host.shown !== key) Object.assign(host, { shown: key, since: performance.now(), names: 0, namedAt: -Infinity });
    if (count > host.names) host.namedAt = performance.now();
    host.names = count;
  }
  function detailOf(hasPeople, hasBoard) {
    const now = performance.now();
    const spent = now - host.since;
    if (spent < DETAIL.facts) return 'facts';
    if (hasPeople && (!hasBoard || spent < DETAIL.facts + DETAIL.people || now - host.namedAt < DETAIL.named)) return 'people';
    return hasBoard ? 'board' : 'facts';
  }
  function renderDetail() {
    const round = host.state()?.crowd;
    const { $, locale } = host;
    $('crowdNames').hidden = true;
    if (round?.phase !== 'result') return;
    const view = hostView(round, (key, values) => t(locale, key, values));
    const named = round.result.names.length > 0;
    const detail = detailOf(named || Boolean(view.single), $('crowdBoard').childElementCount > 0 && round.board.top.length > 0);
    show($('crowdStatus'), detail === 'facts' ? view.status : detail === 'people' && !named ? view.single : '');
    $('crowdNames').hidden = detail !== 'people' || !named;
    $('crowdBoard').hidden = detail !== 'board';
  }

  // столбик варианта закрыт и стоит во весь рост, а открывшись, опускается до своей доли зала
  function renderColumns(round, say) {
    const { $, locale } = host;
    const { phase, options, finalists, result, share } = round;
    const list = $('crowdOptions');
    list.hidden = !options || phase === 'skip';
    if (list.hidden) return;
    list.classList.toggle('has-long', options.some(option => words(option, locale).split(/\s/).some(word => word.length > 9)));
    rebuild(list, options, () => options.map(option => {
      const item = make('li');
      const stage = make('div', undefined, 'crowd-stage');
      stage.append(make('b'), make('span', undefined, 'crowd-column'));
      item.append(stage, make('strong', words(option, locale)));
      return item;
    }));
    const open = result ? Object.fromEntries(result.counts.entries()) : round.open ?? {};
    const leaders = result ? result.leaders : round.leaders ?? [];
    const total = result ? result.answered : Math.max(1, round.eligible);
    list.dataset.count = String(finalists ? finalists.length : options.length);
    for (const [index, item] of [...list.children].entries()) {
      const count = open[index];
      const known = count !== undefined;
      const first = leaders.includes(index);
      const part = first ? result?.share ?? share : null;
      item.hidden = Boolean(finalists) && !finalists.includes(index);
      item.className = known ? first ? 'is-first' : 'is-open' : '';
      item.querySelector('.crowd-column').style.height = known ? `${Math.max(3, Math.min(100, part ?? count / total * 100))}%` : '100%';
      const label = !known ? '' : first && !result ? `${part}%` : say('votes', { count });
      if (item.querySelector('b').textContent !== label) item.querySelector('b').textContent = label;
    }
  }
  function renderBoard(board, say) {
    const { $, byId, avatar } = host;
    const top = board?.top.filter(({ id }) => byId(id)) ?? [];
    $('crowdBoard').hidden = !top.length;
    if (!top.length) return;
    rebuild($('crowdBoard'), [top, top.map(({ id }) => byId(id).name), board.more], () => top.map(({ id, score, place }, index) => {
      const item = make('li');
      const text = make('div');
      const rest = board.more && index === top.length - 1 ? ` ${say('more', { count: board.more })}` : '';
      item.append(make('b', String(place)));
      item.insertAdjacentHTML('beforeend', avatar(byId(id)));
      text.append(make('strong', byId(id).name + rest), make('span', say('score', { score })));
      item.append(text);
      return item;
    }));
  }
  function renderPodium(final, say) {
    const { $, byId, avatar } = host;
    $('crowdPodium').hidden = !final?.steps.length;
    if ($('crowdPodium').hidden) return;
    const { places, steps, open } = final;
    const taken = [2, 1, 3].filter(place => steps.includes(place));
    const fresh = steps[open - 1];
    $('crowdPodium').dataset.count = String(taken.length);
    const people = place => places.filter(entry => entry.place === place && byId(entry.id));
    rebuild($('crowdPodium'), [steps, taken.map(place => people(place).map(({ id }) => byId(id).name))], () => taken.map(place => {
      const winners = people(place);
      const limit = taken.length === 1 ? 6 : 3;
      const rest = winners.length - limit;
      const column = make('div', undefined, `step place-${place}`);
      column.setAttribute('role', 'listitem');
      const who = make('div', undefined, `step-player${place === fresh ? ' is-new' : ''}`);
      who.insertAdjacentHTML('beforeend', winners.slice(0, limit).map(({ id }) => avatar(byId(id))).join(''));
      if (winners.length) who.append(
        make('strong', winners.slice(0, limit).map(({ id }) => byId(id).name).join(', ') + (rest > 0 ? ` ${say('more', { count: rest })}` : '')),
        make('span', say('score', winners[0]), 'crowd-score'),
      );
      const block = make('div', undefined, 'block');
      block.append(make('span', say('rank', { place, nth: nth(place) }), 'rank'), make('span', say('place'), 'rank-label'));
      column.append(who, block);
      return column;
    }));
  }

  // ---------- телефон ----------
  let phone = null;
  // второе касание двойного нажатия не должно попасть в следующий экран
  const TAP_GUARD_MS = 400;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const requestId = () => crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');

  function initPhone(options) {
    phone = { ...options, deadline: 0, key: '', phase: '', view: '', settling: 0, edit: null, local: {}, sending: new Map(), note: '' };
    const { $ } = phone;
    const guarded = action => event => {
      const button = event.target.closest('button');
      if (button && !button.disabled && !phone.settling) action(button.dataset);
    };
    $('crowdSteps').onclick = guarded(({ step }) => {
      phone.edit = step;
      phone.render();
    });
    $('crowdOptions').onclick = guarded(({ step, value }) => choose(step, JSON.parse(value)));
    $('crowdName').onclick = guarded(() => send('name', 'crowdName', {}, true));
    setInterval(() => tick(phone), 200);
  }
  function choose(step, value) {
    phone.edit = null;
    if (step === 'second') send(step, 'crowdSecond', { option: value }, value);
    else if (step === 'surprise') send(step, 'crowdSurprise', { surprised: value }, value);
    else send(step, 'crowdPick', { step, value }, value);
  }
  // нажатое видно сразу, личный снимок подтвердит его позже
  const chosen = name => phone.local[name] ?? phone.state().crowdMine?.[name] ?? null;
  const refused = error => error.constructor === Error;

  // по одному запросу на поле: новый выбор ждёт прежний, поэтому старый не придёт последним
  async function send(slot, action, payload, value) {
    const { id, version } = phone.state().crowd;
    const key = `${id}:${version}`;
    const current = () => phone.key === key;
    const wanted = { payload, actionId: requestId() };
    phone.local[slot] = value;
    const busy = phone.sending.get(slot);
    phone.sending.set(slot, wanted);
    phone.render();
    if (busy?.key === key) {
      wanted.key = key;
      return;
    }
    wanted.key = key;
    const slow = setTimeout(() => { if (current() && phone.sending.has(slot)) feedback('sending'); }, 600);
    while (current()) {
      const job = phone.sending.get(slot);
      try {
        await phone.post(action, { round: id, v: version, actionId: job.actionId, ...job.payload }, AbortSignal.timeout(4000));
      } catch (error) {
        if (!refused(error)) {
          if (current()) feedback('offline');
          await new Promise(resolve => setTimeout(resolve, 1000));
          continue;
        }
        if (current()) delete phone.local[slot];
      }
      if (!current() || phone.sending.get(slot) === job) break;
    }
    clearTimeout(slow);
    if (phone.sending.get(slot)?.key === key) phone.sending.delete(slot);
    if (current() && ![...phone.sending.values()].some(job => job.key === key)) feedback('');
    phone.render();
  }
  function feedback(key) {
    phone.note = key;
    phone.$('crowdFeedback').textContent = key && t(phone.locale, key);
    phone.$('crowdFeedback').classList.toggle('is-calm', key === 'sending');
  }

  // новый экран появляется с неактивными кнопками, чтобы раннее касание не терялось молча
  function settle() {
    clearTimeout(phone.settling);
    phone.settling = setTimeout(() => {
      phone.settling = 0;
      phone.render();
    }, TAP_GUARD_MS);
    scrollTo(0, 0);
    if (!calm.matches) phone.$('crowd').animate([{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
  }

  function leavePhone() {
    clearTimeout(phone.settling);
    phone.settling = 0;
    phone.view = '';
    phone.key = '';
    phone.phase = '';
  }

  function renderPhone(state, connected) {
    const { $, locale } = phone;
    const { crowd: round, crowdMine: mine } = state;
    if (!round || !mine) return;
    const { phase } = round;
    const say = (key, values) => t(locale, key, values);
    const key = `${round.id}:${round.version}`;
    if (phone.key !== key) {
      // выбор, который не дошёл до конца шага, человек должен заметить
      const lost = phase !== phone.phase && ['answer', 'predict', 'percent', 'risk', 'second'].some(name => phone.local[name] !== undefined && phone.local[name] !== mine[name]);
      Object.assign(phone, { key, phase, edit: null, local: {} });
      feedback(lost && ['drop', 'reveal'].includes(phase) ? 'tooLate' : '');
    }
    if (phone.seen !== state.seq) {
      phone.seen = state.seq;
      phone.deadline = performance.now() + round.deadlineInMs;
    }
    const view = phoneView(round, mine, say);
    const shape = `${key}:${view.step ?? ''}:${Boolean(view.name)}`;
    if (phone.view !== shape) {
      phone.view = shape;
      settle();
    }
    $('crowd').dataset.crowdPhase = phase;
    $('crowd').dataset.crowdMood = view.mood ?? '';
    $('crowdRound').textContent = ['final', 'wait'].includes(phase) ? say('game') : round.finale ? say('finale') : say('round', round);
    $('crowdClock').hidden = !CLOCKED.includes(phase);
    const active = connected && !phone.settling;
    renderSteps(round, view, active, say);
    show($('crowdLead'), view.lead);
    show($('crowdQuestion'), view.title);
    show($('crowdPoints'), view.points);
    show($('crowdText'), view.text);
    show($('crowdAsk'), view.ask);
    renderOptions(view, active);
    show($('crowdNote'), view.note);
    const me = state.players.find(({ id }) => id === state.selfId);
    $('crowdFace').hidden = Boolean(view.choices) || !me;
    if (me) rebuild($('crowdFace'), me.id, () => {
      const face = make('span');
      face.innerHTML = AvatarArt.avatarSvg(me.avatar);
      return [face];
    });
    $('crowdName').hidden = !view.name;
    if (view.name) rebuild($('crowdName'), locale, () => [make('strong', say('name')), make('small', say('nameNote'))]);
    $('crowdName').disabled = !active || chosen('name') !== null;
    tick(phone);
  }

  const stepsOf = round => ['answer', 'predict', round.finale ? 'risk' : 'percent'];
  function valueText(round, step, value, say) {
    if (value === null) return '';
    return step === 'percent' ? `${value}%` : step === 'risk' ? say(value ? 'risky' : 'safe') : words(round.options[value], phone.locale);
  }
  function renderSteps(round, view, active, say) {
    const { $ } = phone;
    $('crowdSteps').hidden = round.phase !== 'answer';
    if (round.phase !== 'answer') return;
    rebuild($('crowdSteps'), [round.finale, phone.locale], () => stepsOf(round).map(step => {
      const button = make('button');
      button.type = 'button';
      button.dataset.step = step;
      button.append(make('small', say(step)), make('strong'));
      return button;
    }));
    $('crowdSteps').classList.toggle('is-summary', view.step === 'empty');
    for (const button of $('crowdSteps').children) {
      const value = valueText(round, button.dataset.step, chosen(button.dataset.step), say);
      const label = button.querySelector('strong');
      if (label.textContent !== value) label.textContent = value;
      button.classList.toggle('is-done', Boolean(value));
      if (button.dataset.step === view.step) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
      button.disabled = !active;
    }
  }
  function renderOptions(view, active) {
    const list = phone.$('crowdOptions');
    list.hidden = !view.choices;
    if (!view.choices) return;
    list.className = `crowd-${view.step}`;
    rebuild(list, [view.step, view.choices], () => view.choices.map(({ value, label, small }) => {
      const button = make('button');
      button.type = 'button';
      button.dataset.step = view.step;
      button.dataset.value = JSON.stringify(value);
      if (view.step === 'second' && small) button.append(make('small', small));
      button.append(make('span', label));
      if (view.step !== 'second' && small) button.append(make('small', small));
      return button;
    }));
    const value = JSON.stringify(chosen(view.step));
    for (const button of list.children) {
      button.setAttribute('aria-pressed', String(button.dataset.value === value));
      button.disabled = !active;
    }
  }

  function phoneView(round, mine, say) {
    const { phase, options } = round;
    const option = index => words(options[index], phone.locale);
    const question = words(round.question, phone.locale);
    if (phase === 'answer') return answerView(round, question, option, say);
    if (phase === 'drop') {
      if (mine.predict === null) return { lead: question, title: say('noGuess'), text: say('outText') };
      if (round.open[mine.predict] !== undefined) return { lead: question, title: say('out'), text: say('outText'), mood: 'miss' };
      return { lead: question, title: say(round.step > 1 ? 'holds' : 'look'), text: say('stillIn', { option: option(mine.predict) }), mood: round.step > 1 ? 'hit' : '' };
    }
    if (phase === 'second') {
      const alive = round.finalists.includes(mine.predict);
      const choices = round.finalists.map(index => ({ value: index, label: option(index), small: alive ? say(index === mine.predict ? 'keep' : 'swap') : '' }));
      const points = round.finale && mine.risk ? 200 : 100;
      return {
        lead: question, title: say(alive ? 'keepOrChange' : 'pickTwo'), text: say(chosen('second') !== null ? 'persuade' : 'talk'), step: 'second', choices,
        note: alive ? say('keepPrice', { points }) : say('fiftyPrice'),
      };
    }
    if (phase === 'skip') return { title: say('skip'), text: say('skipText') };
    if (phase === 'wait') return { title: phone.room, text: say('waitText'), note: mine.place ? say('yourPlace', { place: mine.place, nth: nth(mine.place) }) : '', mood: 'code' };
    if (phase === 'final') {
      if (mine.place) return { title: say('yourPlace', { place: mine.place, nth: nth(mine.place) }), text: say('score', { score: mine.score }), mood: 'hit' };
      return mine.place === 0 ? { title: say('finalNone'), text: say('finalNoneText') } : { title: say('look') };
    }
    const { outcome } = mine;
    if (phase === 'reveal') {
      if (mine.late) return { title: say('late'), text: lateText(round, say) };
      const guess = mine.second ?? mine.predict;
      if (!outcome) return { title: say('look'), text: guess === null ? '' : say('stillIn', { option: option(guess) }) };
      return { ...verdict(outcome, say), points: signed(outcome.points) };
    }
    return resultView(round, mine, say);
  }
  const lateText = (round, say) => say(round.finale ? 'lateLast' : 'lateText');
  // дальше своего ответа крупным становится задание, а вопрос уходит в строку над ним
  function answerView(round, question, option, say) {
    const open = stepsOf(round).find(step => chosen(step) === null);
    const step = phone.edit ?? open ?? 'empty';
    const own = chosen('answer');
    if (step === 'empty') {
      return {
        step, text: say('change'), ask: say('askEmpty'), choices: [0, 1, 2, 3].map(value => ({ value, label: String(value) })), note: say('emptyNote'),
      };
    }
    if (step === 'percent') return { lead: question, title: say('askPercent'), step, choices: PERCENTS.map(value => ({ value, label: `${value}%` })), note: say('percentNote') };
    if (step === 'risk') {
      return {
        lead: question, title: say('askRisk'), step, note: say('riskNote'),
        choices: [{ value: true, label: say('takeRisk'), small: say('takeRiskPrice') }, { value: false, label: say('noRisk'), small: say('noRiskPrice') }],
      };
    }
    if (step === 'predict') {
      return {
        lead: question, title: say('askPredict'), text: own === null ? '' : say('own', { option: option(own) }), step,
        choices: round.options.map((_, value) => ({ value, label: option(value), small: value === own ? say('ownMark') : '' })), mood: 'room',
      };
    }
    return { title: question, step, ask: say('askAnswer'), choices: round.options.map((_, value) => ({ value, label: option(value) })) };
  }
  const signed = points => points > 0 ? `+${points}` : points < 0 ? `−${-points}` : '0';
  function verdict({ right, close }, say) {
    return { title: say(right === null ? 'noChoice' : right ? 'right' : 'wrong'), text: close ? say('closeHit') : '', mood: right ? 'hit' : right === false ? 'miss' : '' };
  }
  function resultView(round, mine, say) {
    const { surprise } = round.result;
    const answered = chosen('surprise') !== null && surprise.total > 0;
    const naming = mine.naming === 'shown' ? say('named') : mine.naming === 'full' ? say('full') : '';
    return {
      title: mine.late ? say('late') : mine.place ? say('yourPlace', { place: mine.place, nth: nth(mine.place) }) : say('noPlace'),
      text: mine.late ? lateText(round, say) : mine.emptyHit === null ? '' : say(mine.emptyHit ? 'emptyHit' : 'emptyMiss', { count: mine.emptyCount }),
      ask: answered ? say('surpriseShare', { percent: Math.round(surprise.yes / surprise.total * 100) }) : say('surprised'),
      step: 'surprise', choices: [{ value: true, label: say('yes') }, { value: false, label: say('no') }],
      name: mine.naming === 'can', note: naming,
    };
  }

  return { tile, hostScreen, phoneScreen, versioned: true, t, initHost, renderHost, primary, initPhone, renderPhone, leavePhone };
})();
