GameModes.impostor = (() => {
  const tile = `
<button class="game-tile" type="button" data-mode="impostor" aria-pressed="false">
  <svg class="game-tile-art" viewBox="0 0 120 90" aria-hidden="true"><circle cx="28" cy="36" r="11" fill="#7fb59f" stroke="#30342f" stroke-width="3"/><circle cx="60" cy="36" r="11" fill="#7fb59f" stroke="#30342f" stroke-width="3"/><circle cx="92" cy="36" r="11" fill="#ee9878" stroke="#30342f" stroke-width="3"/><path d="M11 77q2-25 17-25t17 25M43 77q2-25 17-25t17 25M75 77q2-25 17-25t17 25" fill="none" stroke="#30342f" stroke-width="3"/></svg>
  <span class="game-tile-name" data-impostor="game">Самозванец</span>
</button>`;
  const hostScreen = `
<section class="screen imp-screen" id="s-impostor">
  <div class="top"><span id="impostorStep"></span><span class="sketch-clock" id="impostorClock"></span></div>
  <div class="imp-main" id="impostorMain">
    <h1 id="impostorTitle"></h1>
    <div id="impostorStage"></div>
    <p id="impostorNote" hidden></p>
    <p id="impostorStatus" role="status"></p>
    <p id="impostorPage" hidden></p>
  </div>
  <div class="bar"><button class="btn" id="impostorAdvance"></button><button class="btn quiet" id="impostorHide" hidden></button><button class="btn quiet" id="impostorLobby"></button><span id="impostorHideHint" hidden></span></div>
</section>`;
  const phoneScreen = `
<section id="impostor" hidden>
  <p class="imp-head"><span id="impostorStep"></span><span id="impostorClock" role="timer"></span></p>
  <h1 id="impostorLead" tabindex="-1"></h1>
  <p id="impostorNote"></p>
  <button type="button" id="impostorTopic" hidden></button>
  <form id="impostorForm" novalidate hidden>
    <label class="sr-only" for="impostorText" id="impostorLabel"></label>
    <input id="impostorText" maxlength="40" autocomplete="off" enterkeyhint="done">
    <button type="submit" id="impostorSubmit"></button>
    <button type="button" class="imp-quiet" id="impostorHelp"></button>
  </form>
  <p id="impostorFeedback" role="alert"></p>
  <div id="impostorBody"></div>
  <div id="impostorRiddle" hidden><p id="impostorRiddleLabel" role="status"></p><div class="imp-grid" id="impostorRiddleOptions"></div></div>
</section>`;

  const copy = {
    ru: {
      game: 'Самозванец', requirement: '4–12 игроков, лишние входят в следующий раунд',
      trial: 'Проба', round: 'Раунд {number} из {total}', time: '{seconds} с', lobby: 'В лобби', shumi: 'Шуми',
      trialTitle: 'Тема: {topic}', trialRule: 'Подскажи тему в 1–3 словах, но не называй её', ready: 'Готово: {done} из {total}', readyMark: 'готово',
      themeTitle: 'У одного тема другая. Возможно, у тебя', themeTitle2: 'У двоих тема другая. Возможно, у тебя', themeRule: 'Подскажи свою тему, но не называй её. Потом найдём лишнего', seen: 'Тему посмотрели: {done} из {total}',
      repeated: 'Новые темы кончились, берём старые', watching: 'Смотрят: {names}', watchingCount: 'Смотрят: {count}',
      clue1: 'Подскажи свою тему', clue2: 'Добавь вторую подсказку', closing: 'Ещё можно поправить',
      review: 'Проверяем подсказки', reviewRule: 'Двое смотрят каждую, прежде чем её увидят все', reviewed: 'Проверили: {done} из {total}',
      card: 'Подсказка {number} из {total}', hidden: 'Скрыто', none: 'Без подсказки', hide: 'Скрыть подсказку', restore: 'Вернуть подсказку', hideHint: 'Нажми на подсказку, чтобы скрыть',
      trialEnd: 'Лишним был Шуми', trialEndRule: 'У всех {topic}, его ложкой не режут. У Шуми {other}. Дальше лишним может быть любой',
      vote: 'У кого другая тема?', vote2: 'У каких двоих другая тема?', voteRule: 'Спорьте вслух и голосуйте на телефоне', voted: 'Голоса: {done} из {total}',
      votes: 'Кого подозревает зал', votesNone: 'Никто не голосовал', impostor: 'Самозванец: {names}', impostors: 'Самозванцы: {names}', culprit: 'Самозванец', culprits: 'Самозванцы',
      caught: 'Голосов: {count} из {total}. Пойман', escaped: 'Голосов: {count} из {total}. Не пойман', silentOne: 'Подсказок не было, очков тоже нет',
      chance: '{names} угадает общую тему?', chance2: 'Хоть один угадает общую тему?', chanceRule: 'Остальные делают ставку', yes: 'Угадает', no: 'Нет', answered: 'Ответили: {done} из {total}',
      common: 'У всех', other: 'У самозванца', other2: 'У самозванцев', guessRight: '{name}: «{topic}», верно', guessWrong: '{name}: «{topic}», мимо', guessNone: '{name}: без ответа',
      result: 'Темы раунда', waiting: 'Нужно ещё {count}', waitingRule: 'Ждём игроков, потом покажем итоги',
      skipTrial: 'Пропустить пробу', toClue: 'К подсказкам', closeClue: 'Закрыть подсказки', toShow: 'Показать подсказки', next: 'Дальше', closeVote: 'Закрыть голосование', toResult: 'Открыть темы', nextRound: 'Следующий раунд', finish: 'К итогам',
      hold: 'Держи, чтобы увидеть тему', holdHint: 'Прикрой экран от соседей', label: 'Подсказка', placeholder: '1–3 слова', done: 'Готово', edit: 'Изменить', help: 'Помощь',
      help0: 'Где это встретишь?', help1: 'Когда это нужно?', help2: 'Зачем это людям?', first: 'Твоя первая: «{text}»', firstNone: 'Первой подсказки не было', accepted: 'Подсказка принята', yourClue: '«{text}»',
      audience: 'Этот раунд ты смотришь', audienceNext: 'В следующий войдёшь игроком', audienceLast: 'Это последний раунд, голосуй вместе со всеми',
      check: 'Показать это всем?', checkRule: 'Скрывай только грубость', show: 'Показать', hideShort: 'Скрыть', suspicious: 'Подозрительно', marked: 'Отмечено', own: 'Это твоя подсказка',
      voteLead: 'У кого другая тема?', voteLead2: 'Выбери одного или двоих', voteOut: 'Голос зрителя в счёт не идёт', voteDone: 'Твой голос: {names}', oneEnough: 'Хватит одного', suspected: 'под подозрением',
      look: 'Смотри на ТВ', you: 'Самозванцем был ты', you2: 'Самозванцев двое, и ты среди них', yourTopic: 'Твоя тема: {topic}', hit: 'Твой голос попал в цель', missed: 'Твой голос ушёл мимо', noVote: 'Твоего голоса не было',
      pick: 'Какая тема у остальных?', pickRule: 'Угадаешь, получишь 100 очков', betRule: 'Ставка без очков', betYes: 'Ставка: угадает', betNo: 'Ставка: не угадает',
      plus: '+{points}', zero: '0', total: 'Всего очков: {score}', topics: 'У всех {common}, у самозванца {other}', topics2: 'У всех {common}, у самозванцев {other}', betHit: 'Ставка сыграла', betMiss: 'Ставка не сыграла',
      hideRule: 'Лишний ты? Прячься: пиши так, чтобы подошло обоим', scoreRule: 'Подскажи тему, не называя её. За лишнего 100 очков, за маскировку 200',
      obvious: 'Было видно', twist: 'Вот это поворот', reacts: 'Было видно: {obvious}. Вот это поворот: {twist}', page: 'Игроки {from}–{to} из {total}',
      riddle: 'Пока ждёшь: что лишнее?', riddleRight: 'Верно', riddleWrong: 'Лишнее: {word}',
      err_empty: 'Напиши подсказку', err_rude: 'Напиши без грубых слов', err_topic: 'Не называй тему', err_repeat: 'Такая уже была', err_late: 'Не успели, этот шаг закончился', offline: 'Нет связи. Отправим, когда она вернётся',
    },
    en: {
      game: 'The Impostor', requirement: '4–12 players, extras join the next round',
      trial: 'Practice', round: 'Round {number} of {total}', time: '{seconds} s', lobby: 'Back to lobby', shumi: 'Shumi',
      trialTitle: 'Topic: {topic}', trialRule: 'Hint at the topic in 1–3 words without naming it', ready: 'Ready: {done} of {total}', readyMark: 'ready',
      themeTitle: 'One topic is different. It may be yours', themeTitle2: 'Two players have a different topic. One may be you', themeRule: 'Hint at your topic without naming it. Then we find the odd one out', seen: 'Checked their topic: {done} of {total}',
      repeated: 'No new topics left, reusing old ones', watching: 'Watching: {names}', watchingCount: 'Watching: {count}',
      clue1: 'Hint at your topic', clue2: 'Add a second clue', closing: 'You can still change it',
      review: 'Checking the clues', reviewRule: 'Two people read each clue before everyone sees it', reviewed: 'Checked: {done} of {total}',
      card: 'Clue {number} of {total}', hidden: 'Hidden', none: 'No clue', hide: 'Hide clue', restore: 'Restore clue', hideHint: 'Click a clue to hide it',
      trialEnd: 'Shumi was the odd one out', trialEndRule: 'Everyone had {topic}, and nobody cuts that with a spoon. Shumi had {other}. From now on it can be anyone',
      vote: 'Who has a different topic?', vote2: 'Which two have a different topic?', voteRule: 'Argue out loud and vote on your phone', voted: 'Votes: {done} of {total}',
      votes: 'Who the room suspects', votesNone: 'Nobody voted', impostor: 'The impostor: {names}', impostors: 'The impostors: {names}', culprit: 'The impostor', culprits: 'The impostors',
      caught: 'Votes: {count} of {total}. Caught', escaped: 'Votes: {count} of {total}. Got away', silentOne: 'No clues, so no points',
      chance: 'Will {names} guess the shared topic?', chance2: 'Will either of them guess the shared topic?', chanceRule: 'Everyone else places a bet', yes: 'Yes', no: 'No', answered: 'Answered: {done} of {total}',
      common: 'Everyone had', other: 'The impostor had', other2: 'The impostors had', guessRight: '{name}: “{topic}”, right', guessWrong: '{name}: “{topic}”, wrong', guessNone: '{name}: no answer',
      result: 'The topics', waiting: 'Players needed: {count}', waitingRule: 'Waiting for players, then the results',
      skipTrial: 'Skip practice', toClue: 'To the clues', closeClue: 'Close clues', toShow: 'Show clues', next: 'Next', closeVote: 'Close voting', toResult: 'Reveal topics', nextRound: 'Next round', finish: 'To results',
      hold: 'Hold to see your topic', holdHint: 'Keep it away from your neighbours', label: 'Clue', placeholder: '1–3 words', done: 'Done', edit: 'Change', help: 'Help',
      help0: 'Where do you find it?', help1: 'When do you need it?', help2: 'What is it for?', first: 'Your first clue: “{text}”', firstNone: 'You had no first clue', accepted: 'Clue saved', yourClue: '“{text}”',
      audience: 'You are watching this round', audienceNext: 'You play in the next one', audienceLast: 'This is the last round, vote along with everyone',
      check: 'Show this to everyone?', checkRule: 'Hide it only if it is rude', show: 'Show', hideShort: 'Hide', suspicious: 'Suspicious', marked: 'Marked', own: 'This one is yours',
      voteLead: 'Who has a different topic?', voteLead2: 'Pick one or two', voteOut: 'Watchers vote just for fun', voteDone: 'Your vote: {names}', oneEnough: 'One is enough', suspected: 'suspected',
      look: 'Look at the TV', you: 'You were the impostor', you2: 'You were one of the two impostors', yourTopic: 'Your topic: {topic}', hit: 'Your vote hit the mark', missed: 'Your vote missed', noVote: 'You did not vote',
      pick: 'What topic did the others have?', pickRule: 'A right guess is worth 100 points', betRule: 'Just a bet, no points', betYes: 'Your bet: yes', betNo: 'Your bet: no',
      plus: '+{points}', zero: '0', total: 'Total points: {score}', topics: 'Everyone had {common}, the impostor had {other}', topics2: 'Everyone had {common}, the impostors had {other}', betHit: 'You won the bet', betMiss: 'You lost the bet',
      hideRule: 'Is it you? Hide: write something that fits both topics', scoreRule: 'Hint, but do not name it. Spotting the odd one: 100 points, hiding: 200',
      obvious: 'I could tell', twist: 'What a twist', reacts: 'I could tell: {obvious}. What a twist: {twist}', page: 'Players {from}–{to} of {total}',
      riddle: 'While you wait: which is the odd one?', riddleRight: 'Right', riddleWrong: 'Odd one: {word}',
      err_empty: 'Write a clue', err_rude: 'No swearing, please', err_topic: 'Do not name your topic', err_repeat: 'That clue was already used', err_late: 'Too late, this step is over', offline: 'No connection. We will send it when you are back',
    },
    kk: {
      game: 'Жалған ойыншы', requirement: '4–12 ойыншы, қалғаны келесі раундта ойнайды',
      trial: 'Сынақ', round: '{number}-раунд, барлығы {total}', time: '{seconds} с', lobby: 'Бөлмеге оралу', shumi: 'Шуми',
      trialTitle: 'Тақырып: {topic}', trialRule: 'Тақырыпты атамай, 1–3 сөзбен тұспалда', ready: 'Дайын: {done}/{total}', readyMark: 'дайын',
      themeTitle: 'Бір адамның тақырыбы басқа. Бәлкім, ол сенсің', themeTitle2: 'Екі адамның тақырыбы басқа. Бәлкім, бірі сенсің', themeRule: 'Тақырыбыңды атамай тұспалда. Сосын бөтенді іздейміз', seen: 'Тақырыбын көрді: {done}/{total}',
      repeated: 'Жаңа тақырып қалмады, ескілерін аламыз', watching: 'Қарап отыр: {names}', watchingCount: 'Қарап отыр: {count}',
      clue1: 'Тақырыбыңды тұспалда', clue2: 'Екінші тұспалды қос', closing: 'Әлі де түзетуге болады',
      review: 'Тұспалдарды тексереміз', reviewRule: 'Әр тұспалды алдымен екі адам оқиды', reviewed: 'Тексерді: {done}/{total}',
      card: '{number}-тұспал, барлығы {total}', hidden: 'Жасырылды', none: 'Тұспал жоқ', hide: 'Тұспалды жасыру', restore: 'Тұспалды қайтару', hideHint: 'Жасыру үшін тұспалды бас',
      trialEnd: 'Бөтен Шуми екен', trialEndRule: 'Бәрінде {topic}, оны қасықпен кеспейді. Шумиде {other}. Енді кез келген адам бөтен болуы мүмкін',
      vote: 'Кімнің тақырыбы басқа?', vote2: 'Қай екеуінің тақырыбы басқа?', voteRule: 'Дауыстап таласып, телефоннан дауыс бер', voted: 'Дауыс берді: {done}/{total}',
      votes: 'Зал кімнен күдіктенеді', votesNone: 'Ешкім дауыс бермеді', impostor: 'Жалған ойыншы: {names}', impostors: 'Жалған ойыншылар: {names}', culprit: 'Жалған ойыншы', culprits: 'Жалған ойыншылар',
      caught: 'Дауыс: {count}/{total}. Ұсталды', escaped: 'Дауыс: {count}/{total}. Ұсталмады', silentOne: 'Тұспал болмады, ұпай да жоқ',
      chance: '{names} ортақ тақырыпты таба ма?', chance2: 'Екеуінің бірі ортақ тақырыпты таба ма?', chanceRule: 'Қалғандары бәс тігеді', yes: 'Табады', no: 'Таппайды', answered: 'Жауап берді: {done}/{total}',
      common: 'Бәрінде', other: 'Жалған ойыншыда', other2: 'Жалған ойыншыларда', guessRight: '{name}: «{topic}», дұрыс', guessWrong: '{name}: «{topic}», қате', guessNone: '{name}: жауап жоқ',
      result: 'Раунд тақырыптары', waiting: 'Тағы {count} ойыншы керек', waitingRule: 'Ойыншыларды күтеміз, сосын қорытынды',
      skipTrial: 'Сынақты өткізу', toClue: 'Тұспалға көшу', closeClue: 'Тұспалды жабу', toShow: 'Тұспалды көрсету', next: 'Әрі қарай', closeVote: 'Дауысты жабу', toResult: 'Тақырыпты ашу', nextRound: 'Келесі раунд', finish: 'Қорытындыға',
      hold: 'Тақырыпты көру үшін басып тұр', holdHint: 'Көршіңе көрсетпе', label: 'Тұспал', placeholder: '1–3 сөз', done: 'Дайын', edit: 'Өзгерту', help: 'Көмек',
      help0: 'Оны қайдан көресің?', help1: 'Ол қашан керек?', help2: 'Ол не үшін керек?', first: 'Бірінші тұспалың: «{text}»', firstNone: 'Бірінші тұспалың болмады', accepted: 'Тұспал қабылданды', yourClue: '«{text}»',
      audience: 'Бұл раундты қарап отырсың', audienceNext: 'Келесі раундта ойнайсың', audienceLast: 'Бұл соңғы раунд, бәрімен бірге дауыс бер',
      check: 'Мұны бәріне көрсетеміз бе?', checkRule: 'Тек дөрекі сөзді жасыр', show: 'Көрсету', hideShort: 'Жасыру', suspicious: 'Күдікті', marked: 'Белгіленді', own: 'Бұл сенің тұспалың',
      voteLead: 'Кімнің тақырыбы басқа?', voteLead2: 'Бір не екі адамды таңда', voteOut: 'Көрерменнің дауысы есепке кірмейді', voteDone: 'Сенің дауысың: {names}', oneEnough: 'Біреуі жетеді', suspected: 'күдікті',
      look: 'Теледидарға қара', you: 'Жалған ойыншы сен едің', you2: 'Екі жалған ойыншының бірі сен едің', yourTopic: 'Сенің тақырыбың: {topic}', hit: 'Дауысың дәл тиді', missed: 'Дауысың қате кетті', noVote: 'Сен дауыс бермедің',
      pick: 'Басқалардың тақырыбы қандай?', pickRule: 'Тапсаң, 100 ұпай аласың', betRule: 'Бәс ұпайсыз', betYes: 'Бәсің: табады', betNo: 'Бәсің: таппайды',
      plus: '+{points}', zero: '0', total: 'Барлық ұпай: {score}', topics: 'Бәрінде {common}, жалған ойыншыда {other}', topics2: 'Бәрінде {common}, жалған ойыншыларда {other}', betHit: 'Бәсті ұттың', betMiss: 'Бәсті ұтылдың',
      hideRule: 'Бөтен сен болсаң, жасырын: екі тақырыпқа да келетін сөз жаз', scoreRule: 'Атамай тұспалда. Бөтенді тапсаң 100 ұпай, жасырына алсаң 200',
      obvious: 'Байқалып тұрды', twist: 'Күтпеген жағдай', reacts: 'Байқалып тұрды: {obvious}. Күтпеген жағдай: {twist}', page: '{from}–{to}-ойыншылар, барлығы {total}',
      riddle: 'Күте тұр: қайсысы артық?', riddleRight: 'Дұрыс', riddleWrong: 'Артығы: {word}',
      err_empty: 'Тұспал жаз', err_rude: 'Дөрекі сөзсіз жаз', err_topic: 'Тақырыпты атама', err_repeat: 'Мұндай тұспал болған', err_late: 'Үлгермедің, бұл қадам бітті', offline: 'Байланыс жоқ. Қосылған соң жібереміз',
    },
  };
  const t = (locale, key, values = {}) => ((copy[locale] ?? copy.ru)[key] ?? '').replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
  const requirement = locale => t(locale, 'requirement');
  const pick = (value, locale) => typeof value === 'string' ? value : value?.[locale] ?? value?.ru ?? '';
  const WRITING = ['trial', 'clue'];
  const HOLDING = ['theme', 'clue', 'show', 'vote'];
  const TIMED = ['trial', 'theme', 'clue', 'review', 'vote', 'chance', 'result', 'waiting'];
  const RIDDLE_PAUSE = 1600;
  const TAP_GAP = 400; // второе касание подряд не попадает в то, что только что появилось
  const PAGE_MS = 6000;
  const SMALLEST = .815; // мельче 3,3% высоты текст с дивана не читается, тогда показываем игроков по очереди
  const SHUMI = '<svg class="imp-shumi" viewBox="0 0 64 64" aria-hidden="true"><path d="M13 50C3 44 2 32 8 26 3 16 10 8 21 11 25 1 39 1 44 11 56 7 64 18 57 27c8 12 0 25-12 27-9 5-22 4-32-4Z" fill="#ee9878"/><ellipse cx="24" cy="29" rx="7" ry="10" fill="#fffaf1"/><ellipse cx="42" cy="27" rx="7" ry="10" fill="#fffaf1"/><ellipse cx="26" cy="30" rx="2.5" ry="4.5" fill="#30342f"/><ellipse cx="44" cy="28" rx="2.5" ry="4.5" fill="#30342f"/><path d="M18 53c10 5 22 5 32 1" fill="none" stroke="#3f7b7e" stroke-width="5" stroke-linecap="round"/></svg>';
  let host = null;
  let phone = null;

  function make(tag, text, className) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
  }
  function button(text, act, data = {}, pressed) {
    const element = make('button', text);
    element.type = 'button';
    Object.assign(element.dataset, { act, ...data });
    if (pressed !== undefined) element.setAttribute('aria-pressed', String(pressed));
    return element;
  }
  // снимки приходят часто, узлы меняем только вместе с содержимым: фокус и анимация остаются на месте
  function paint(element, key, build) {
    if (element.dataset.key === key) return;
    element.dataset.key = key;
    element.replaceChildren(...build().filter(Boolean));
  }
  const setText = (element, text) => { if (element.textContent !== text) element.textContent = text; };
  const nameOf = (round, id, locale) => id === 'shumi' ? t(locale, 'shumi') : round.people.find(person => person.id === id)?.name ?? '';
  const names = (round, ids, locale) => ids.map(id => nameOf(round, id, locale)).join(', ');
  const clueText = ({ text, hidden }, locale) => hidden ? t(locale, 'hidden') : text ? t(locale, 'yourClue', { text: pick(text, locale) }) : t(locale, 'none');
  const stepText = (round, locale) => round.number ? t(locale, 'round', round) : t(locale, 'trial');
  const two = round => round.limit > 1;
  // слово целиком и чуть мельче лучше, чем разорванное посреди имени
  let ruler = null;
  function fitWords(elements, smallest) {
    ruler ??= document.createElement('canvas').getContext('2d');
    for (const element of elements) element.style.fontSize = '';
    const sizes = elements.map(element => {
      const style = getComputedStyle(element);
      const size = parseFloat(style.fontSize);
      ruler.font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
      const widest = Math.max(...element.textContent.split(/[\s-]+/).map(word => ruler.measureText(word).width + (parseFloat(style.letterSpacing) || 0) * word.length));
      return { size, fits: size * element.clientWidth / (widest * 1.03) };
    });
    elements.forEach((element, index) => {
      const { size, fits } = sizes[index];
      if (element.clientWidth && fits < size) element.style.fontSize = `${Math.max(fits, Math.min(size, smallest)).toFixed(2)}px`;
    });
  }

  function initHost(options) {
    host = { ...options, deadline: 0, version: 0, changedAt: 0, pages: 1, page: 0, pagedAt: 0, fitKey: '' };
    const { $, api, state, transition } = host;
    const send = (action, body) => {
      const round = state()?.impostor;
      if (round) api(action, { round: round.id, v: round.version, ...body });
    };
    $('impostorAdvance').onclick = () => { if (performance.now() - host.changedAt > TAP_GAP) send('impostorAdvance'); };
    $('impostorHide').onclick = () => {
      const { card } = state().impostor;
      if (card) send('impostorHide', { clue: card.id, hidden: !card.hidden });
    };
    $('impostorStage').onclick = event => {
      const target = event.target.closest('[data-clue]');
      if (target) send('impostorHide', { clue: target.dataset.clue, hidden: target.dataset.hidden !== 'true' });
    };
    $('impostorLobby').onclick = () => transition('lobby');
    new ResizeObserver(fit).observe($('impostorMain'));
    requestAnimationFrame(tickHost);
  }
  const items = () => [...host.$('impostorStage').querySelectorAll('.imp-people > li')];
  function showPage(page) {
    const list = items();
    const size = Math.ceil(list.length / host.pages);
    host.page = page;
    list.forEach((item, index) => { item.hidden = Math.floor(index / size) !== page; });
    const label = host.$('impostorPage');
    label.hidden = host.pages < 2;
    setText(label, t(host.locale, 'page', { from: page * size + 1, to: Math.min(list.length, (page + 1) * size), total: list.length }));
  }
  function shrink(from) {
    const main = host.$('impostorMain');
    const lines = [...main.querySelectorAll('strong, figcaption, .imp-points span, h1')].filter(element => element.clientWidth);
    for (let scale = from; ; scale -= .03) {
      main.style.setProperty('--fit', scale.toFixed(2));
      fitWords(lines, innerHeight * .023);
      if (main.scrollHeight <= main.clientHeight + 1 || scale < .4) return scale;
    }
  }
  // длинные подсказки двенадцати человек не мельчим, а показываем игроков по очереди
  function fit() {
    const main = host.$('impostorMain');
    if (!main.clientHeight) return;
    const list = host.$('impostorStage').querySelector('.imp-people');
    const count = items().length;
    const layouts = [1, 2, 3].filter(pages => pages === 1 || count / pages > 2).flatMap(pages => (count === 4 ? [2, 3] : [3, 2]).map(columns => ({ pages, columns })));
    for (const { pages, columns } of list ? layouts : [{ pages: 1 }]) {
      host.pages = pages;
      list?.style.setProperty('--columns', columns);
      let scale = 1;
      for (let page = 0; page < pages; page++) {
        showPage(page);
        scale = shrink(scale);
      }
      if (scale >= SMALLEST) break;
    }
    turnPage();
  }
  const turnPage = () => showPage(Math.floor((performance.now() - host.pagedAt) / PAGE_MS) % host.pages);
  function face(id) {
    const player = host.byId(id);
    const box = make('span', undefined, 'imp-face');
    box.innerHTML = id === 'shumi' ? SHUMI : player ? host.avatar(player) : '';
    return box;
  }
  const votesFor = (round, id) => round.votes.counts.find(entry => entry.id === id).count;
  function personTile(person, round, locale, { clues = false, votes = false }) {
    const item = make('li', undefined, person.ready ? 'is-ready' : '');
    const head = make('div', undefined, 'imp-who');
    head.append(face(person.id), make('strong', person.name));
    if (person.ready) {
      // рядом с подсказками места мало, там хватает галочки
      const mark = make('small', clues ? '✓' : t(locale, 'readyMark'));
      mark.setAttribute('aria-label', t(locale, 'readyMark'));
      head.append(mark);
    }
    if (votes) head.append(make('b', String(votesFor(round, person.id))));
    item.append(head);
    if (clues) for (const clue of round.clues.find(({ id }) => id === person.id)?.clues ?? []) {
      const given = clue.text || clue.hidden;
      const line = make(given ? 'button' : 'p', clueText(clue, locale), 'imp-clue');
      if (given) {
        Object.assign(line, { type: 'button', title: t(locale, clue.hidden ? 'restore' : 'hide') });
        Object.assign(line.dataset, { clue: clue.id, hidden: String(clue.hidden) });
      }
      item.append(line);
    }
    return item;
  }
  function people(round, locale, options = {}) {
    const element = make('ul', undefined, options.clues ? 'imp-people' : 'imp-lineup');
    element.append(...round.people.map(person => personTile(person, round, locale, options)));
    return [element];
  }
  const STAGES = {
    trial: people,
    theme: people,
    clue: (round, locale) => people(round, locale, { clues: round.circle === 2 }),
    review: people,
    vote: (round, locale) => people(round, locale, { clues: true }),
    votes: (round, locale) => people(round, locale, { votes: true }),
    waiting: people,
    show(round, locale) {
      const { card } = round;
      const figure = make('figure', undefined, 'imp-card');
      const who = make('figcaption');
      who.append(face(card.author), make('strong', nameOf(round, card.author, locale)));
      figure.append(who, make('blockquote', clueText(card, locale), card.text ? '' : 'is-empty'));
      return [figure];
    },
    trialEnd(round, locale) {
      const figure = make('figure', undefined, 'imp-card');
      figure.append(face('shumi'), make('blockquote', t(locale, 'yourClue', { text: pick(round.shumi.clue, locale) })));
      return [figure];
    },
    reveal(round, locale) {
      const box = make('ul', undefined, 'imp-culprits');
      box.append(...round.impostors.map(({ id, caught, silent }) => {
        const item = make('li');
        item.append(face(id), make('strong', nameOf(round, id, locale)), make('p', silent ? t(locale, 'silentOne') : t(locale, caught ? 'caught' : 'escaped', { count: votesFor(round, id), total: round.votes.voters })));
        return item;
      }));
      return [box];
    },
    chance({ chance }, locale) {
      const all = Math.max(1, chance.yes + chance.no);
      const bets = make('div', undefined, 'imp-bets');
      for (const side of ['yes', 'no']) {
        const row = make('div');
        const track = make('i');
        track.style.setProperty('--share', chance[side] / all);
        row.append(make('strong', t(locale, side)), track, make('b', String(chance[side])));
        bets.append(row);
      }
      return [bets];
    },
    result(round, locale) {
      const { common, other, guesses, points } = round.result;
      const pair = make('div', undefined, 'imp-pair');
      for (const [label, topic] of [['common', common], [two(round) ? 'other2' : 'other', other]]) {
        const side = make('p');
        side.append(make('small', t(locale, label)), make('strong', pick(topic, locale)));
        pair.append(side);
      }
      const scores = make('ul', undefined, 'imp-points');
      scores.append(...points.map(({ id, points: gained }) => {
        const item = make('li', undefined, gained ? 'is-gain' : '');
        item.append(make('span', nameOf(round, id, locale)), make('b', gained ? t(locale, 'plus', { points: gained }) : t(locale, 'zero')));
        return item;
      }));
      const lines = guesses.map(({ id, topic, right }) => make('p', t(locale, !topic ? 'guessNone' : right ? 'guessRight' : 'guessWrong', { name: nameOf(round, id, locale), topic: pick(topic, locale) }), 'imp-guess'));
      return [pair, ...lines, scores];
    },
  };
  const culprits = (round, locale) => t(locale, round.impostors.length > 1 ? 'impostors' : 'impostor', { names: names(round, round.impostors.map(({ id }) => id), locale) });
  const question = ({ chance, people }, locale) => chance.solvers.length > 1 ? t(locale, 'chance2') : t(locale, 'chance', { names: names({ people }, chance.solvers, locale) });
  function hostTitle(round, locale) {
    switch (round.phase) {
      case 'trial': return t(locale, 'trialTitle', { topic: pick(round.topic, locale) });
      case 'theme': return t(locale, two(round) ? 'themeTitle2' : 'themeTitle');
      case 'clue': return t(locale, round.circle === 2 ? 'clue2' : 'clue1');
      case 'vote': return t(locale, two(round) ? 'vote2' : 'vote');
      case 'votes': return t(locale, round.votes.voters ? 'votes' : 'votesNone');
      case 'show': return t(locale, 'card', round.card);
      case 'reveal': return t(locale, round.impostors.length > 1 ? 'culprits' : 'culprit');
      case 'chance': return question(round, locale);
      case 'waiting': return t(locale, 'waiting', { count: round.missing });
      default: return t(locale, round.phase);
    }
  }
  function hostNote(round, locale) {
    const { phase } = round;
    if (phase === 'trialEnd') return t(locale, 'trialEndRule', { topic: pick(round.topic, locale), other: pick(round.shumi.topic, locale) });
    if (phase === 'theme') return [t(locale, round.number === 1 ? 'scoreRule' : 'themeRule'), round.number === 1 && t(locale, 'hideRule'), round.repeated && t(locale, 'repeated')].filter(Boolean).join('\n');
    if (phase === 'vote' && round.people.length > 6) return '';
    if (['reveal', 'result'].includes(phase) && round.reacts.obvious + round.reacts.twist) return t(locale, 'reacts', round.reacts);
    const key = { trial: 'trialRule', review: 'reviewRule', vote: 'voteRule', chance: 'chanceRule', waiting: 'waitingRule' }[phase];
    return key ? t(locale, key) : '';
  }
  function hostStatus(round, locale) {
    const { phase, count, closing, watchers } = round;
    const key = { trial: 'ready', clue: 'ready', theme: 'seen', review: 'reviewed', vote: 'voted', chance: 'answered' }[phase];
    const parts = key && count ? [t(locale, key, count)] : [];
    if (closing && !['theme', 'review'].includes(phase)) parts.push(t(locale, 'closing'));
    if (phase === 'theme' && watchers.length) {
      const list = watchers.map(id => host.byId(id)?.name).filter(Boolean);
      parts.push(t(locale, list.length > 3 ? 'watchingCount' : 'watching', { names: list.join(', '), count: list.length }));
    }
    return parts.join('. ');
  }
  function advanceText(round, locale) {
    const { phase, number, total } = round;
    if (!number && !['waiting', 'trialEnd'].includes(phase)) return t(locale, 'skipTrial');
    if (phase === 'result') return t(locale, number === total ? 'finish' : 'nextRound');
    return t(locale, { theme: 'toClue', clue: 'closeClue', review: 'toShow', vote: 'closeVote', chance: 'toResult', waiting: 'finish' }[phase] ?? 'next');
  }
  function renderHost(state) {
    const round = state.impostor;
    if (!host || !STAGES[round?.phase]) return;
    const { $, locale } = host;
    const { phase, card } = round;
    host.deadline = performance.now() + round.remainingMs;
    if (host.version !== round.id + round.version) Object.assign(host, { version: round.id + round.version, changedAt: performance.now(), pagedAt: performance.now() });
    $('s-impostor').dataset.phase = phase;
    setText($('impostorStep'), stepText(round, locale));
    setText($('impostorTitle'), hostTitle(round, locale));
    setText($('impostorNote'), hostNote(round, locale));
    $('impostorNote').hidden = !$('impostorNote').textContent;
    setText($('impostorStatus'), hostStatus(round, locale));
    $('impostorStatus').hidden = !$('impostorStatus').textContent;
    const { remainingMs, version, count, watchers, closing, missing, reacts, ...content } = round;
    paint($('impostorStage'), JSON.stringify([content, state.players.map(({ id }) => id)]), () => STAGES[phase](round, locale));
    $('impostorClock').hidden = !TIMED.includes(phase);
    setText($('impostorAdvance'), advanceText(round, locale));
    $('impostorHide').hidden = !card || card.author === 'shumi' || (!card.text && !card.hidden);
    setText($('impostorHide'), t(locale, card?.hidden ? 'restore' : 'hide'));
    $('impostorHideHint').hidden = !(phase === 'vote' || (phase === 'clue' && round.circle === 2));
    setText($('impostorHideHint'), t(locale, 'hideHint'));
    setText($('impostorLobby'), t(locale, 'lobby'));
    const fitKey = [$('impostorStage').dataset.key, $('impostorTitle').textContent, $('impostorNote').textContent, $('impostorStatus').textContent.length].join();
    if (host.fitKey !== fitKey) {
      host.fitKey = fitKey;
      fit();
    }
  }
  function showTime({ $, locale, deadline }) {
    setText($('impostorClock'), t(locale, 'time', { seconds: Math.ceil(Math.max(0, deadline - performance.now()) / 1000) }));
  }
  function tickHost() {
    if (host.state()?.impostor) {
      showTime(host);
      if (host.pages > 1 && items().length) turnPage();
    }
    requestAnimationFrame(tickHost);
  }

  function initPhone(options) {
    phone = {
      ...options, state: null, connected: false, key: '', editing: false, dirty: false, draftTimer: null, seq: 0, outbox: new Map(), sending: false, deadline: 0,
      checked: new Set(), marks: new Map(), votes: [], voteDone: false, choice: null, bet: null, help: -1, riddle: null, riddleRound: '', nextRiddle: null, verdict: null, verdictTimer: null, holding: false, react: null, scene: '', sceneAt: 0, tapped: '', tappedAt: 0,
    };
    const { $ } = phone;
    initHold();
    $('impostorText').oninput = () => {
      $('impostorFeedback').textContent = '';
      phone.dirty = true;
      clearTimeout(phone.draftTimer);
      phone.draftTimer = setTimeout(saveDraft, 250);
      redraw();
    };
    $('impostorForm').onsubmit = event => {
      event.preventDefault();
      if ($('impostorSubmit').disabled) return;
      clearTimeout(phone.draftTimer);
      phone.dirty = false;
      phone.outbox.delete('impostorDraft');
      send('impostorClue', { text: $('impostorText').value });
    };
    $('impostorHelp').onclick = () => {
      phone.help = (phone.help + 1) % 3;
      redraw();
    };
    $('impostorBody').onclick = event => {
      const target = event.target.closest('[data-act]');
      if (!target || tooSoon()) return;
      // двойное касание имени не снимает только что отданный голос
      const tapped = target.dataset.act + (target.dataset.id ?? '');
      const again = phone.tapped === tapped && performance.now() - phone.tappedAt < TAP_GAP;
      if (target.dataset.act === 'vote' && again) return;
      Object.assign(phone, { tapped, tappedAt: performance.now() });
      ACTIONS[target.dataset.act](target.dataset);
    };
    $('impostorRiddleOptions').onclick = event => {
      const target = event.target.closest('[data-choice]');
      if (target && !tooSoon()) solve(Number(target.dataset.choice));
    };
    window.addEventListener('pagehide', saveDraft);
    window.addEventListener('resize', fitNames);
    requestAnimationFrame(tickPhone);
  }
  const tooSoon = () => performance.now() - phone.sceneAt < TAP_GAP;
  const redraw = () => { if (phone.state) renderPhone(phone.state, phone.connected); };

  // тема видна, только пока палец или клавиша на кнопке
  function initHold() {
    const topic = phone.$('impostorTopic');
    const show = () => {
      if (phone.holding) return;
      phone.holding = true;
      redraw();
    };
    topic.onpointerdown = event => {
      if (event.button) return;
      topic.setPointerCapture?.(event.pointerId);
      show();
    };
    // фокус остаётся в поле, иначе клавиатура телефона закроется
    topic.onmousedown = event => event.preventDefault();
    topic.oncontextmenu = event => event.preventDefault();
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) topic.addEventListener(name, letGo);
    topic.onkeydown = event => {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      event.preventDefault();
      show();
    };
    topic.onkeyup = letGo;
    for (const name of ['blur', 'pagehide', 'resize', 'orientationchange']) window.addEventListener(name, letGo);
    document.addEventListener('visibilitychange', letGo);
  }
  function letGo() {
    if (!phone.holding) return;
    phone.holding = false;
    if (phone.state.impostor?.phase === 'theme' && !phone.state.impostorMine?.done) send('impostorSeen');
    redraw();
  }

  const ACTIONS = {
    edit() {
      phone.editing = true;
      redraw();
      phone.$('impostorText').focus();
    },
    check({ clue, hide }) {
      phone.checked.add(clue);
      send('impostorCheck', { clue, hide: hide === 'true' }, clue);
      redraw();
    },
    mark({ clue, on }) {
      phone.marks.set(clue, on === 'true');
      send('impostorMark', { clue, on: on === 'true' }, clue);
      redraw();
    },
    vote({ id }) {
      const { limit } = phone.state.impostor;
      phone.votes = phone.votes.includes(id) ? phone.votes.filter(vote => vote !== id) : limit === 1 ? [id] : [...phone.votes, id].slice(-limit);
      phone.voteDone = phone.votes.length === limit;
      send('impostorVote', { targets: phone.votes });
      redraw();
    },
    enough() {
      phone.voteDone = true;
      send('impostorVote', { targets: phone.votes, done: true });
      redraw();
    },
    revote() {
      phone.voteDone = false;
      redraw();
    },
    guess({ choice }) {
      phone.choice = Number(choice);
      send('impostorGuess', { choice: phone.choice });
      redraw();
    },
    react({ obvious }) {
      phone.react = obvious === 'true';
      send('impostorReact', { obvious: phone.react });
      redraw();
    },
    bet({ yes }) {
      phone.bet = yes === 'true';
      send('impostorBet', { yes: phone.bet });
      redraw();
    },
  };
  function saveDraft() {
    if (!phone.dirty) return;
    clearTimeout(phone.draftTimer);
    phone.dirty = false;
    send('impostorDraft', { text: phone.$('impostorText').value });
  }

  // последнее действие ждёт в очереди и уходит повторно, пока шаг не закрылся
  function send(action, body = {}, part = '') {
    const { id, version } = phone.state.impostor;
    phone.seq = Math.max(phone.seq + 1, Date.now());
    const key = action + part;
    phone.outbox.delete(key);
    phone.outbox.set(key, { action, body: { round: id, v: version, seq: phone.seq, ...body } });
    flush();
  }
  async function flush() {
    if (phone.sending) return;
    phone.sending = true;
    const { $, room, pid, locale, outbox } = phone;
    while (outbox.size) {
      const [key, entry] = outbox.entries().next().value;
      const { action, body } = entry;
      const drop = () => { if (outbox.get(key) === entry) outbox.delete(key); };
      const current = () => phone.state.impostor?.id === body.round && (['impostorMark', 'impostorReact'].includes(action) || phone.state.impostor.version === body.v);
      if (!current()) {
        drop();
        continue;
      }
      try {
        const response = await fetch(`./api/${action}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
          body: JSON.stringify({ room, pid, ...body }), signal: AbortSignal.timeout(4000),
        });
        if (response.status >= 500) throw new Error();
        const result = await response.json();
        drop();
        if (action === 'impostorDraft') continue;
        if (action === 'impostorClue' && response.ok) phone.editing = false;
        setText($('impostorFeedback'), response.ok ? '' : t(locale, `err_${result.code}`));
      } catch {
        if (current()) setText($('impostorFeedback'), t(locale, 'offline'));
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      redraw();
    }
    phone.sending = false;
  }

  async function solve(choice) {
    const { riddle, room, pid } = phone;
    if (phone.verdict) return;
    phone.verdict = { choice, answer: null };
    redraw();
    const { id } = phone.state.impostor;
    try {
      const response = await fetch('./api/impostorRiddle', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room, pid, round: id, number: riddle.number, choice }), signal: AbortSignal.timeout(3000),
      });
      const result = await response.json();
      phone.verdict.answer = result.answer ?? null;
      phone.nextRiddle = result.riddle ?? null;
    } catch {
      phone.nextRiddle = null;
    }
    redraw();
    clearTimeout(phone.verdictTimer);
    phone.verdictTimer = setTimeout(() => {
      phone.verdict = null;
      if (phone.nextRiddle && phone.riddle === riddle) phone.riddle = phone.nextRiddle;
      redraw();
    }, phone.verdict.answer === null ? 300 : RIDDLE_PAUSE);
  }

  function renderPhone(state, connected) {
    const round = state?.impostor;
    if (!phone || !STAGES[round?.phase]) return;
    const { $, locale } = phone;
    const mine = state.impostorMine ?? { audience: true, marks: [], tasks: [], votes: [], text: '' };
    const { phase } = round;
    Object.assign(phone, { state, connected, deadline: performance.now() + round.remainingMs });
    const key = `${round.id}:${round.version}`;
    if (phone.key !== key) {
      clearTimeout(phone.draftTimer);
      Object.assign(phone, {
        key, editing: false, dirty: false, checked: new Set(), marks: new Map(), votes: mine.votes, voteDone: Boolean(mine.done), choice: mine.guess ?? null, bet: mine.bet ?? null, react: mine.react ?? null, help: -1,
      });
      $('impostorText').value = mine.text;
      $('impostorFeedback').textContent = '';
    }
    const riddleRound = `${round.id}:${round.number}`;
    if (mine.riddle && (phone.riddleRound !== riddleRound || (!phone.verdict && mine.riddle.number > phone.riddle.number))) {
      if (phone.riddleRound !== riddleRound) phone.verdict = null;
      Object.assign(phone, { riddle: mine.riddle, riddleRound });
    }
    const blocked = state.selfActive === false;
    const view = phoneView(round, mine, state, locale);
    const scene = `${key}:${view.scene}`;
    if (phone.scene !== scene) Object.assign(phone, { scene, sceneAt: performance.now() });
    const writing = WRITING.includes(phase) && !mine.audience && (!mine.done || phone.editing);

    $('impostor').dataset.phase = phase;
    setText($('impostorStep'), stepText(round, locale));
    $('impostorClock').hidden = !TIMED.includes(phase);
    setText($('impostorLead'), view.lead);
    setText($('impostorNote'), view.note);
    $('impostorNote').hidden = !view.note;

    const topic = $('impostorTopic');
    topic.hidden = !mine.topic || !HOLDING.includes(phase);
    if (topic.hidden) phone.holding = false;
    topic.classList.toggle('is-open', phone.holding);
    setText(topic, phone.holding ? pick(mine.topic, locale) : t(locale, 'hold'));

    $('impostorForm').hidden = !writing;
    setText($('impostorLabel'), t(locale, 'label'));
    $('impostorText').placeholder = t(locale, 'placeholder');
    setText($('impostorSubmit'), t(locale, 'done'));
    $('impostorSubmit').disabled = blocked || !/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test($('impostorText').value);
    setText($('impostorHelp'), t(locale, phone.help < 0 ? 'help' : `help${phone.help}`));

    paint($('impostorBody'), JSON.stringify([round.version, ...view.key]), view.body);
    for (const element of $('impostorBody').querySelectorAll('button')) element.disabled = blocked;
    fitNames();
    renderRiddle(view.riddle && !blocked, locale);
  }

  const fitNames = () => fitWords([phone.$('impostorLead'), ...phone.$('impostorBody').querySelectorAll('.imp-grid span')], 11.5);

  // что на телефоне в каждой фазе: заголовок, строка под ним, содержимое и загадка для тех, кто свободен
  const screen = (lead, note = '', body = () => [], key = []) => ({ lead, note, body, key, riddle: false, scene: '' });
  const waiting = (...parts) => ({ ...screen(...parts), riddle: true, scene: 'free' });
  const reactions = locale => grid([true, false].map(obvious => button(t(locale, obvious ? 'obvious' : 'twist'), 'react', { obvious }, phone.react === obvious)), 'imp-pairs');
  const grid = (items, className = 'imp-grid') => {
    const box = make('div', undefined, className);
    box.append(...items);
    return box;
  };
  function phoneFace(state, id) {
    const box = make('div', undefined, 'imp-hero');
    const avatar = state.players.find(player => player.id === id)?.avatar;
    box.innerHTML = id === 'shumi' ? SHUMI : avatar ? AvatarArt.avatarSvg(avatar) : '';
    return box;
  }
  const sent = (text, act, locale) => () => {
    const box = make('div', undefined, 'imp-sent');
    box.append(make('p', text), button(t(locale, 'edit'), act));
    return [box];
  };
  const PHONE = {
    trial: (round, mine, locale) => writingView(round, mine, locale, screen(t(locale, 'trialTitle', { topic: pick(round.topic, locale) }), t(locale, 'trialRule'))),
    clue: (round, mine, locale) => writingView(round, mine, locale, round.circle === 2
      ? screen(t(locale, 'clue2'), mine.first ? t(locale, 'first', { text: mine.first }) : t(locale, 'firstNone'))
      : screen(t(locale, 'clue1'))),
    theme(round, mine, locale) {
      if (mine.audience) return audience(round, locale);
      const rule = !mine.done ? t(locale, 'holdHint') : round.number === 1 ? `${t(locale, 'hideRule')}\n${t(locale, 'scoreRule')}` : t(locale, 'themeRule');
      return { ...screen(t(locale, two(round) ? 'themeTitle2' : 'themeTitle'), rule), riddle: mine.done };
    },
    review(round, mine, locale) {
      const task = mine.tasks.find(({ id }) => !phone.checked.has(id));
      if (!task) return waiting(t(locale, 'review'));
      return { ...screen(t(locale, 'check'), t(locale, 'checkRule'), () => [
        make('p', t(locale, 'yourClue', { text: task.text }), 'imp-quote'),
        grid([button(t(locale, 'show'), 'check', { clue: task.id, hide: false }), button(t(locale, 'hideShort'), 'check', { clue: task.id, hide: true })], 'imp-pairs'),
      ], [task.id]), scene: task.id };
    },
    show(round, mine, locale, state) {
      const { card } = round;
      const own = card.author === state.selfId;
      const on = phone.marks.get(card.id) ?? mine.marks.some(({ clue }) => clue === card.id);
      return screen(nameOf(round, card.author, locale), own ? t(locale, 'own') : '', () => [
        make('p', clueText(card, locale), 'imp-quote'),
        !own && button(t(locale, on ? 'marked' : 'suspicious'), 'mark', { clue: card.id, on: !on }, on),
      ], [card, on]);
    },
    trialEnd: (round, mine, locale, state) => screen(t(locale, 'trialEnd'), t(locale, 'trialEndRule', { topic: pick(round.topic, locale), other: pick(round.shumi.topic, locale) }), () => [phoneFace(state, 'shumi')]),
    vote(round, mine, locale, state) {
      const out = mine.audience ? t(locale, 'voteOut') : '';
      if (phone.voteDone && phone.votes.length) {
        return waiting(t(locale, 'voteDone', { names: names(round, phone.votes, locale) }), out || (round.closing ? t(locale, 'closing') : ''), sent('', 'revote', locale), ['voted']);
      }
      const marked = new Set(mine.marks.map(({ author }) => author));
      return screen(t(locale, two(round) ? 'voteLead2' : 'voteLead'), out, () => [
        grid([...round.people.filter(({ id }) => id !== state.selfId).map(({ id, name }) => {
          const item = button(undefined, 'vote', { id }, phone.votes.includes(id));
          item.append(make('span', name));
          if (marked.has(id)) item.append(make('small', t(locale, 'suspected')));
          return item;
        }), ...(two(round) && phone.votes.length === 1 ? [button(t(locale, 'oneEnough'), 'enough')] : [])]),
      ], [round.people.map(({ id }) => id), phone.votes, [...marked]]);
    },
    votes: (round, mine, locale) => screen(t(locale, 'look'), mine.votes.length ? t(locale, 'voteDone', { names: names(round, mine.votes, locale) }) : ''),
    reveal(round, mine, locale, state) {
      const ids = mine.impostor ? [state.selfId] : round.impostors.map(({ id }) => id);
      const look = () => [reactions(locale), grid(ids.map(id => phoneFace(state, id)), 'imp-faces')];
      if (mine.impostor) return screen(t(locale, two(round) ? 'you2' : 'you'), t(locale, 'yourTopic', { topic: pick(mine.topic, locale) }), look, [phone.react]);
      const found = mine.votes.some(vote => round.impostors.some(({ id }) => id === vote));
      return screen(culprits(round, locale), t(locale, !mine.votes.length ? 'noVote' : found ? 'hit' : 'missed'), look, [phone.react]);
    },
    chance(round, mine, locale) {
      if (mine.options) return screen(t(locale, 'pick'), t(locale, 'pickRule'), () => [grid(mine.options.map((topic, choice) => button(pick(topic, locale), 'guess', { choice }, phone.choice === choice)))], [phone.choice]);
      const note = t(locale, phone.bet === null ? 'betRule' : phone.bet ? 'betYes' : 'betNo');
      const bets = () => [grid([true, false].map(yes => button(t(locale, yes ? 'yes' : 'no'), 'bet', { yes }, phone.bet === yes)), 'imp-pairs')];
      return { ...screen(question(round, locale), note, bets, [phone.bet]), riddle: phone.bet !== null };
    },
    result(round, mine, locale, state) {
      const { common, other, guesses } = round.result;
      const topics = t(locale, two(round) ? 'topics2' : 'topics', { common: pick(common, locale), other: pick(other, locale) });
      const won = guesses.length && mine.bet !== null ? t(locale, guesses.some(({ right }) => right) === mine.bet ? 'betHit' : 'betMiss') : '';
      if (mine.audience) return screen(topics, [won, round.number < round.total ? t(locale, 'audienceNext') : ''].filter(Boolean).join('. '), () => [reactions(locale)], [phone.react]);
      const score = state.players.find(({ id }) => id === state.selfId)?.score ?? 0;
      return screen(topics, '', () => [
        make('strong', mine.points ? t(locale, 'plus', mine) : t(locale, 'zero'), 'imp-gain'),
        make('p', [won, t(locale, 'total', { score })].filter(Boolean).join('. '), 'imp-total'),
        reactions(locale),
      ], [mine.points, score, won, phone.react]);
    },
    waiting: (round, mine, locale) => waiting(t(locale, 'waiting', { count: round.missing }), t(locale, 'waitingRule')),
  };
  const phoneView = (round, mine, state, locale) => PHONE[round.phase](round, mine, locale, state);
  const audience = (round, locale) => waiting(t(locale, 'audience'), t(locale, round.number < round.total ? 'audienceNext' : 'audienceLast'));
  function writingView(round, mine, locale, asking) {
    if (mine.audience) return audience(round, locale);
    if (!mine.done || phone.editing) return asking;
    return waiting(t(locale, 'accepted'), round.closing ? t(locale, 'closing') : '', sent(t(locale, 'yourClue', { text: mine.text }), 'edit', locale), ['sent', mine.text]);
  }
  function renderRiddle(visible, locale) {
    const { $, riddle, verdict } = phone;
    $('impostorRiddle').hidden = !visible || !riddle;
    if (!visible || !riddle) return;
    const answer = verdict?.answer ?? null;
    setText($('impostorRiddleLabel'), answer === null ? t(locale, 'riddle') : answer === verdict.choice ? t(locale, 'riddleRight') : t(locale, 'riddleWrong', { word: pick(riddle.options[answer], locale) }));
    paint($('impostorRiddleOptions'), JSON.stringify([riddle, verdict]), () => riddle.options.map((word, choice) => {
      const item = button(pick(word, locale), 'riddle', { choice }, verdict?.choice === choice);
      if (choice === answer) item.classList.add('is-odd');
      return item;
    }));
  }
  function tickPhone() {
    if (phone.state?.impostor) {
      showTime(phone);
      // набранное уходит само, если кнопку не успели нажать
      if (phone.dirty && phone.deadline - performance.now() < 500) saveDraft();
    }
    requestAnimationFrame(tickPhone);
  }
  function leavePhone() {
    phone.holding = false;
    phone.key = '';
  }

  const primary = () => host.$('impostorAdvance').click();
  return { tile, hostScreen, phoneScreen, copy, t, requirement, initHost, renderHost, primary, initPhone, renderPhone, leavePhone };
})();
