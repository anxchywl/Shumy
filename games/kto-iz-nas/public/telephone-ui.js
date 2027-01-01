GameModes.telephone = (() => {
  const WIDTH = 600, HEIGHT = 400, STROKES_MAX = 250, POINTS_MAX = 1000, TEXT_MAX = 60, SEATS = 10;
  const tile = `
<button class="game-tile" type="button" data-mode="telephone" aria-pressed="false">
  <svg class="game-tile-art" viewBox="0 0 120 90" aria-hidden="true"><rect x="9" y="15" width="40" height="34" rx="5" fill="#7fb59f" stroke="#30342f" stroke-width="3"/><rect x="71" y="41" width="40" height="34" rx="5" fill="#f3be63" stroke="#30342f" stroke-width="3"/><path d="M49 32h23l-7-6m7 6-7 6" fill="none" stroke="#30342f" stroke-width="3"/></svg>
  <span class="game-tile-name" data-telephone="game">Телефон без слов</span>
</button>`;
  const hostScreen = `
<section class="screen flagship" id="s-telephone">
  <div class="top"><h1 id="telephoneTitle"></h1><span id="telephoneMeta" role="status"></span><span id="telephoneTimer" role="timer" hidden></span></div>
  <p id="telephoneHostConnection" role="status" hidden></p>
  <div id="telephoneStage"></div>
  <div class="bar"><ul id="telephonePeople" hidden></ul><button class="btn" id="telephoneAdvance" data-transition></button><button class="btn" id="telephoneNext" data-transition></button><button class="btn quiet" id="telephoneLobby" data-transition></button><p id="telephoneReplayHint" role="status" hidden></p></div>
</section>`;
  const phoneScreen = `
<section id="telephone" hidden>
  <div class="telephone-head"><p class="eyebrow" id="telephonePhase"></p><p id="telephoneClock" role="timer" hidden></p></div>
  <h1 id="telephoneLead" tabindex="-1" aria-live="polite"></h1>
  <p id="telephoneDetail"></p>
  <form id="telephoneForm" hidden novalidate>
    <div id="telephoneGiven"></div>
    <button id="telephoneFlag" type="button"></button>
    <canvas id="telephoneCanvas" class="telephone-canvas"></canvas>
    <div id="telephoneTextRow"><label id="telephoneTextLabel" for="telephoneText"></label><output id="telephoneCount" for="telephoneText"></output><input id="telephoneText" maxlength="${TEXT_MAX}" autocomplete="off" enterkeyhint="done"></div>
    <div class="telephone-actions"><button id="telephoneUndo" type="button"></button><button id="telephoneSubmit" type="submit"></button></div>
  </form>
  <p id="telephoneFeedback" role="status"></p>
  <div id="telephoneBody"></div>
</section>`;

  const copy = {
    ru: {
      game: 'Телефон без слов', capacity: 'Нужно от {min} игроков. Играют до {max}, остальные смотрят и голосуют',
      rule: 'Нарисуй фразу, подпиши чужой рисунок и смотри, во что она превратилась.',
      back: 'В лобби', seconds: '{count} с', step: 'Шаг {step} из {steps}', ready: 'Готово', readyCount: 'Готово {done} из {total}', away: 'Нет связи',
      drawAll: 'Все рисуют', captionAll: 'Все подписывают', checkAll: 'Что получилось?', checkNote: 'Последний взгляд на подписи, и открываем цепочки.',
      exampleAsk: 'Что здесь нарисовано?', exampleHow: 'Шаг сделан? Выбери подпись на телефоне.', exampleAnswer: 'Зал решил', exampleNobody: 'Каждый видит своё',
      chainOf: 'Цепочка {number} из {total}', chain: 'Цепочка {number}', claps: 'Аплодисменты: {count}', source: 'Сначала было', was: 'Было', became: 'Стало', lossless: 'Дошло без потерь',
      next: 'Дальше', hide: 'Скрыть', vote: 'Какая цепочка лучше?', votes: 'Голосов: {count}', winner: 'Лучшая цепочка', winners: 'Лучшие цепочки', tie: 'Поровну голосов', result: 'Раунд окончен',
      hiddenNote: 'Все цепочки этого раунда скрыты.', nobody: 'Никто не успел', nobodyNote: 'В этом раунде не осталось ни одной подписи.',
      replayNeedsPlayers: 'Для нового раунда нужно хотя бы {min} игрока на связи.',
      introLead: 'Сейчас рисуешь', introDetail: 'Фраза появится здесь.', watchLead: 'Ты в зале', watchLate: 'Раунд уже идёт, ты войдёшь в следующем.', watchDetail: 'Сейчас мест нет, в следующем раунде зрители играют в первую очередь.',
      draw: 'Нарисуй фразу', caption: 'Что здесь нарисовано?', retell: 'Перескажи фразу иначе', flag: 'Неуместно', flagged: 'Убрали. Вот другая фраза.',
      undo: 'Отменить штрих', canvas: 'Лист для рисунка', drawing: 'Рисунок', yourCaption: 'Твоя подпись', edit: 'Поправить', readyLead: 'Шаг принят', readyDetail: 'Пока остальные заканчивают, выбери подпись к рисунку.', waitDetail: 'Ждём остальных.',
      drawRequired: 'Сначала нарисуй что-нибудь.', captionRequired: 'Сначала напиши подпись.', rude: 'Напиши то же самое без грубых слов.', full: 'Лист заполнен. Отмени пару штрихов.',
      late: 'Время вышло.', offline: 'Нет связи. Подключаемся снова.', retry: 'Не отправилось. Нажми ещё раз.', sending: 'Отправляем', resend: 'Нет связи. Отправим сами, не закрывай страницу.',
      otherDevice: 'Игра открыта на другом устройстве.', check: 'Эту подпись можно на ТВ?', checkWait: 'Сейчас всё увидим', checkDetail: 'Смотри на ТВ.', fine: 'Можно', checked: 'Ответ принят',
      reveal: 'Смотри на ТВ', own: 'Твой шаг', ownDetail: 'Кроме тебя этого никто не знает.', react: 'Аплодировать', reacted: 'Хлопок засчитан', like: 'Нравится этот шаг? Похлопай.', begin: 'Сейчас увидим, что нарисовали.', compared: 'Сравни начало и конец.', drew: 'Рисовали это',
      choose: 'Выбрать', chosen: 'Твой голос', voteDetail: 'Голос можно поменять, пока идёт время.', story: 'Твоя история', historyLead: 'Все цепочки', historyDetail: 'Листай и ищи свои шаги.',
    },
    en: {
      game: 'Telephone Without Words', capacity: 'At least {min} players. Up to {max} play, the rest watch and vote',
      rule: 'Draw a phrase, caption someone else’s drawing and see what it turns into.',
      back: 'Back to lobby', seconds: '{count} s', step: 'Step {step} of {steps}', ready: 'Done', readyCount: '{done} of {total} done', away: 'Offline',
      drawAll: 'Everyone is drawing', captionAll: 'Everyone is writing captions', checkAll: 'So what came out?', checkNote: 'One last look at the captions, then we open the chains.',
      exampleAsk: 'What is this a drawing of?', exampleHow: 'Done with your step? Pick a caption on your phone.', exampleAnswer: 'The room says', exampleNobody: 'Everyone sees their own thing',
      chainOf: 'Chain {number} of {total}', chain: 'Chain {number}', claps: 'Applause: {count}', source: 'It started as', was: 'Before', became: 'After', lossless: 'Arrived intact',
      next: 'Next', hide: 'Hide', vote: 'Which chain is the best?', votes: 'Votes: {count}', winner: 'Best chain', winners: 'Best chains', tie: 'It’s a tie', result: 'Round over',
      hiddenNote: 'Every chain of this round is hidden.', nobody: 'Nobody made it', nobodyNote: 'Not a single caption survived this round.',
      replayNeedsPlayers: 'A new round needs at least {min} connected players.',
      introLead: 'You draw first', introDetail: 'Your phrase will appear here.', watchLead: 'You’re in the audience', watchLate: 'This round is already on. You’re in for the next one.', watchDetail: 'All seats are taken. Next round, the audience plays first.',
      draw: 'Draw this phrase', caption: 'What is this a drawing of?', retell: 'Say it another way', flag: 'Not OK', flagged: 'Removed. Here’s another phrase.',
      undo: 'Undo stroke', canvas: 'Drawing sheet', drawing: 'Drawing', yourCaption: 'Your caption', edit: 'Change it', readyLead: 'Got your step', readyDetail: 'While the others finish, pick a caption for this drawing.', waitDetail: 'Waiting for the others.',
      drawRequired: 'Draw something first.', captionRequired: 'Write a caption first.', rude: 'Say the same thing without rude words.', full: 'The sheet is full. Undo a few strokes.',
      late: 'Time’s up.', offline: 'Connection lost. Reconnecting.', retry: 'That didn’t send. Tap again.', sending: 'Sending', resend: 'No connection. We’ll keep sending, leave this page open.',
      otherDevice: 'The game is open on another device.', check: 'Is this caption OK for the TV?', checkWait: 'About to find out', checkDetail: 'Watch the TV.', fine: 'It’s OK', checked: 'Answer saved',
      reveal: 'Watch the TV', own: 'Your step', ownDetail: 'Nobody knows but you.', react: 'Applaud', reacted: 'Applause counted', like: 'Like this step? Give it a hand.', begin: 'Let’s see what they drew.', compared: 'Compare the start and the end.', drew: 'Drawn from',
      choose: 'Choose', chosen: 'Your vote', voteDetail: 'You can change your vote until time runs out.', story: 'Your story', historyLead: 'All chains', historyDetail: 'Scroll through and find your steps.',
    },
    kk: {
      game: 'Сөзсіз телефон', capacity: 'Кемінде {min} ойыншы керек. {max} адамға дейін ойнайды, қалғаны көріп, дауыс береді',
      rule: 'Сөйлемді суретке сал, өзгенің суретіне атау бер де, соңында не шыққанын көр.',
      back: 'Бөлмеге оралу', seconds: '{count} с', step: '{step}-қадам, барлығы {steps}', ready: 'Дайын', readyCount: 'Дайын: {done}/{total}', away: 'Байланыс жоқ',
      drawAll: 'Бәрі сурет салады', captionAll: 'Бәрі атау береді', checkAll: 'Не шықты екен?', checkNote: 'Атауларды соңғы рет қарап шығып, тізбектерді ашамыз.',
      exampleAsk: 'Мұнда не салынған?', exampleHow: 'Қадамың дайын ба? Телефоннан атау таңда.', exampleAnswer: 'Көпшілік таңдауы', exampleNobody: 'Әркім әртүрлі көреді',
      chainOf: '{number}-тізбек, барлығы {total}', chain: '{number}-тізбек', claps: 'Қошемет: {count}', source: 'Басында былай еді', was: 'Басында', became: 'Соңында', lossless: 'Өзгеріссіз жетті',
      next: 'Әрі қарай', hide: 'Жасыру', vote: 'Қай тізбек үздік?', votes: 'Дауыс саны: {count}', winner: 'Үздік тізбек', winners: 'Үздік тізбектер', tie: 'Дауыс тең түсті', result: 'Раунд аяқталды',
      hiddenNote: 'Бұл раундтың барлық тізбегі жасырылды.', nobody: 'Ешкім үлгермеді', nobodyNote: 'Бұл раундта бірде-бір атау қалмады.',
      replayNeedsPlayers: 'Жаңа раунд үшін кемінде {min} ойыншы байланыста болуы керек.',
      introLead: 'Қазір сурет саласың', introDetail: 'Сөйлем осы жерде шығады.', watchLead: 'Сен көрерменсің', watchLate: 'Раунд басталып кетті, келесісінде ойнайсың.', watchDetail: 'Қазір орын жоқ, келесі раундта алдымен көрермендер ойнайды.',
      draw: 'Сөйлемді суретке сал', caption: 'Мұнда не салынған?', retell: 'Сөйлемді басқаша айт', flag: 'Орынсыз', flagged: 'Алып тастадық. Міне, басқа сөйлем.',
      undo: 'Сызықты қайтару', canvas: 'Сурет салатын парақ', drawing: 'Сурет', yourCaption: 'Сенің атауың', edit: 'Түзету', readyLead: 'Қадамың қабылданды', readyDetail: 'Басқалар аяқтағанша, мына суретке атау таңда.', waitDetail: 'Басқаларды күтеміз.',
      drawRequired: 'Алдымен бірдеңе сал.', captionRequired: 'Алдымен атау жаз.', rude: 'Соны дөрекі сөзсіз жаз.', full: 'Парақ толды. Бірнеше сызықты қайтар.',
      late: 'Уақыт бітті.', offline: 'Байланыс жоқ. Қайта қосылып жатырмыз.', retry: 'Жіберілмеді. Тағы бір рет бас.', sending: 'Жіберіліп жатыр', resend: 'Байланыс жоқ. Өзіміз жібереміз, бетті жаппа.',
      otherDevice: 'Ойын басқа құрылғыда ашық.', check: 'Мына атауды теледидарға шығаруға бола ма?', checkWait: 'Қазір бәрін көреміз', checkDetail: 'Теледидарға қара.', fine: 'Болады', checked: 'Жауабың қабылданды',
      reveal: 'Теледидарға қара', own: 'Сенің қадамың', ownDetail: 'Мұны сенен басқа ешкім білмейді.', react: 'Қол соқ', reacted: 'Қол соққаның есепке алынды', like: 'Осы қадам ұнады ма? Қол соқ.', begin: 'Не салғанын қазір көреміз.', compared: 'Басы мен соңын салыстыр.', drew: 'Осы сөйлем салынды',
      choose: 'Таңдау', chosen: 'Сенің дауысың', voteDetail: 'Уақыт біткенше дауысыңды өзгерте аласың.', story: 'Сенің тарихың', historyLead: 'Барлық тізбек', historyDetail: 'Парақтап, өз қадамдарыңды тап.',
    },
  };
  const t = (locale, key, values = {}) => (copy[locale] ?? copy.ru)[key].replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
  const pick = (value, locale) => typeof value === 'string' ? value : value?.[locale] ?? value?.ru ?? '';

  // примеры для ожидания: рисунок на листе 600 на 400 и три подписи
  const ring = (x, y, rx, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0`;
  const examples = [
    { // кот в стиральной машине
      art: `M165 45L435 42L440 368L162 371ZM164 98L437 96${ring(395, 70, 13)}M190 62h70v18h-70z${ring(300, 232, 108)}${ring(300, 232, 88)}M243 262L240 178L272 204Q300 194 328 204L360 178L357 262Q330 300 300 298Q268 298 243 262${ring(276, 236, 5)}${ring(324, 236, 5)}M293 254h14l-7 8zM300 262q-8 14-20 8M300 262q8 14 20 8M262 258l-40-8M262 266l-38 8M338 258l40-8M338 266l38 8`,
      captions: {
        ru: ['Кот выбрал деликатный режим', 'Космонавт просится домой', 'Отпуск, где всё включено'],
        en: ['The cat picked a delicate cycle', 'An astronaut wants to go home', 'An all-inclusive spa day'],
        kk: ['Мысық нәзік режимді таңдады', 'Ғарышкер үйіне сұранып тұр', 'Мысықтың спадағы демалысы'],
      },
    },
    { // летающая тарелка уносит носок
      art: `M185 118Q300 60 415 118Q430 150 300 156Q170 150 185 118ZM238 95Q245 38 300 36Q355 38 362 95${ring(230, 124, 8)}${ring(300, 132, 8)}${ring(370, 124, 8)}${ring(284, 72, 5)}${ring(316, 72, 5)}M288 88q12 8 24 0M245 158L170 368M355 158L430 368M278 205L322 200L326 275Q372 282 374 308Q370 328 335 325Q290 326 284 300ZM279 222L323 217M330 322q-4-26 22-38M100 370h390`,
      captions: {
        ru: ['Так вот куда пропадают носки', 'Инопланетяне мёрзнут', 'Доставка обуви за 30 минут'],
        en: ['So that’s where the socks go', 'The aliens have cold feet', 'Laundry pickup, galaxy-wide'],
        kk: ['Шұлықтар осында жоғалады екен', 'Бөтен планеталық тоңып қалды', 'Кір жинау қызметі келді'],
      },
    },
    { // кактус обнимает воздушный шарик
      art: `M212 285Q205 120 250 100Q298 118 292 285M212 220Q160 225 158 165Q160 145 178 148Q190 152 188 172Q190 190 212 188M292 235Q350 240 392 210Q405 192 390 186Q372 190 350 204Q320 210 292 205M185 285L320 285L300 372L205 372ZM180 285v-20h145v20${ring(236, 160, 5)}${ring(268, 160, 5)}M236 182q16 16 32 0M388 188Q408 170 420 152M420 152Q360 110 385 62Q425 20 465 62Q485 115 420 152M412 160h18l-10-9M225 125l-10-8M275 125l10-8M250 215v14M232 245v14M270 250v14M166 180l-14 4M340 238l4 12M445 62q14 10 12 30`,
      captions: {
        ru: ['Шарик верит в лучшее', 'Кактус обещал не обниматься', 'Дружба до первого укола'],
        en: ['The balloon hopes for the best', 'The cactus promised: no hugs', 'Friends until the first poke'],
        kk: ['Шар жақсылыққа сеніп тұр', 'Кактус құшақтамаймын деп уәде берді', 'Алғашқы тікенге дейінгі достық'],
      },
    },
    { // рыба под зонтом
      art: `M150 262Q230 170 360 232Q390 250 440 205Q432 262 446 322Q395 285 360 296Q230 352 150 262M205 250a7 7 0 1 0 1 0M172 278q22 10 40 2M242 222Q262 260 240 306M285 250q14 10 0 24M320 250q14 10 0 24M290 215L290 82M290 82M160 132Q180 52 290 48Q400 52 420 132Q398 112 376 132Q354 112 332 132Q312 112 290 132Q268 112 246 132Q224 112 204 132Q182 112 160 132M290 48v-14M90 60l-12 34M130 100l-12 34M470 60l-12 34M510 110l-12 34M100 180l-12 34M490 190l-12 34M60 130l-12 34M60 360q30-20 60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0`,
      captions: {
        ru: ['Рыба боится промокнуть', 'Щука вышла в свет', 'Суп пока не в курсе'],
        en: ['The fish hates getting wet', 'A trout on a night out', 'Nobody has told the soup yet'],
        kk: ['Балық су боламын деп қорқады', 'Шортан қыдыруға шықты', 'Сорпа әлі ештеңе білмейді'],
      },
    },
    { // привидение на скейте
      art: `M205 298Q195 90 300 72Q410 90 398 298Q375 275 352 300Q328 276 302 300Q276 276 252 300Q228 278 205 298M262 150a10 14 0 1 0 1 0M330 150a10 14 0 1 0 1 0M282 212a16 20 0 1 0 32 0a16 20 0 1 0 -32 0M208 215Q160 205 140 170M397 210Q440 190 462 212M140 310Q160 330 190 328L420 328Q450 330 468 308${ring(215, 350, 17)}${ring(395, 350, 17)}M40 368h520M40 180h70M30 225h100M50 270h80`,
      captions: {
        ru: ['Привидение опаздывает на работу', 'Простыня сбежала из стирки', 'Дедушка вспомнил молодость'],
        en: ['The ghost is late for work', 'A bedsheet escapes laundry day', 'Grandpa feels young again'],
        kk: ['Елес жұмысқа кешігіп барады', 'Ақжайма кір жуудан қашты', 'Атам жастығын есіне алды'],
      },
    },
    { // яйцо убегает от сковороды
      art: `M400 205Q392 95 450 82Q512 95 505 205Q500 252 452 254Q405 252 400 205${ring(437, 160, 6)}${ring(472, 160, 6)}${ring(455, 200, 12, 15)}M400 190L362 160M505 190L545 215M432 252L405 300L372 296M475 252L500 305L535 292M428 142l-14-8M480 142l14-8M75 265Q80 325 175 326Q268 325 275 265M75 265Q175 238 275 265Q175 292 75 265M78 272L14 190L4 200L76 288M120 232q-14-18 0-36t0-36M175 226q-14-18 0-36t0-36M230 232q-14-18 0-36t0-36M300 180h36M295 225h46M300 268h40M20 345h560`,
      captions: {
        ru: ['Завтрак передумал', 'Утренняя пробежка', 'Яйцо увидело меню'],
        en: ['Breakfast changed its mind', 'A brisk morning run', 'The egg has read the menu'],
        kk: ['Таңғы ас райынан қайтты', 'Таңертеңгі жүгіріс', 'Жұмыртқа мәзірді оқып қойды'],
      },
    },
    { // диван на лыжах
      art: `M190 206L190 120Q190 92 218 92L382 92Q410 92 410 120L410 206M190 176Q188 152 166 152Q142 152 144 180L150 262L450 262L456 180Q458 152 434 152Q412 152 410 176M190 206L410 206M300 206L300 262M190 206L188 262M410 206L412 262${ring(266, 138, 15, 18)}${ring(334, 138, 15, 18)}${ring(270, 142, 5)}${ring(338, 142, 5)}M272 174Q300 196 328 174M146 196Q112 206 92 172M454 196Q488 206 508 172${ring(88, 162, 13)}${ring(512, 162, 13)}M90 138L62 322M48 300L80 306M510 138L538 322M520 306L552 300M190 262L190 300M410 262L410 300M110 300L500 300Q532 300 544 274M84 328L474 328Q506 328 518 302M30 352Q160 340 300 354T570 348M60 40v24M48 52h24M52 44l16 16M52 60l16-16M150 50v20M140 60h20M450 46v24M438 58h24M442 50l16 16M442 66l16-16M548 70v20M538 80h20`,
      captions: {
        ru: ['Диван дождался отпуска', 'Спорт для тех, кто устал', 'Доставка мебели в горы'],
        en: ['The sofa finally got a holiday', 'Sport for tired people', 'Furniture delivery, alpine style'],
        kk: ['Диван демалысқа әрең жетті', 'Шаршағандарға арналған спорт', 'Тауға жиһаз жеткізу'],
      },
    },
    { // осьминог с кружками
      art: `M225 215Q195 60 300 52Q405 60 375 215M225 215Q300 238 375 215${ring(270, 135, 16)}${ring(330, 135, 16)}${ring(272, 138, 4)}${ring(332, 138, 4)}M280 180q20 16 40 0M228 205Q150 205 122 160M240 220Q170 260 98 248M262 226Q245 300 172 336M338 226Q355 300 428 336M360 220Q430 260 502 248M372 205Q450 205 478 160M90 105h52l-6 52h-40zM90 115q-22 14 6 30M458 105h52l-6 52h-40zM510 115q22 14-6 30M56 205h52l-6 52h-40zM56 215q-22 14 6 30M492 205h52l-6 52h-40zM544 215q22 14-6 30M130 310h52l-6 52h-40zM130 320q-22 14 6 30M418 310h52l-6 52h-40zM470 320q22 14-6 30M108 92q-8-12 2-24M124 92q-8-12 2-24M476 92q-8-12 2-24M492 92q-8-12 2-24`,
      captions: {
        ru: ['Обычный понедельник', 'Осьминог устроился официантом', 'Тебе с сахаром или без?'],
        en: ['Just a regular Monday', 'The octopus got a barista job', 'One coffee per arm, please'],
        kk: ['Кәдімгі дүйсенбі', 'Сегізаяқ даяшы болып орналасты', 'Саған қант қосайын ба?'],
      },
    },
    { // утка с галстуком и портфелем
      art: `M235 118Q236 62 290 60Q342 64 340 118Q338 150 325 168Q410 172 470 140Q474 250 390 288Q300 312 240 270Q200 226 250 172Q236 150 235 118M238 100L170 116L180 134L238 134M172 122L236 118${ring(272, 98, 6)}M256 172L300 174M280 174L270 190L282 250L298 232L292 190L282 174M330 210Q380 240 425 200M290 296L288 348L262 352M288 348L306 354M350 296L354 348L328 352M354 348L372 354M118 262h106v72h-106zM150 262v-18h42v18M118 292h106M164 286h14v14h-14zM236 250L205 246L190 244M50 360h500`,
      captions: {
        ru: ['Утка идёт на собеседование', 'Новый директор пруда', 'Кряк по расписанию в девять'],
        en: ['The duck has a job interview', 'The new head of the pond', 'Quack meeting at nine sharp'],
        kk: ['Үйрек сұхбатқа бара жатыр', 'Көлдің жаңа директоры', 'Сағат тоғызда барқылдау жиналысы'],
      },
    },
    { // улитка с телевизором вместо домика
      art: `M70 330Q80 292 150 292L395 292Q425 290 428 245Q430 190 470 184Q512 188 508 238Q502 330 420 332ZM452 186L436 132M488 186L502 130${ring(434, 124, 9)}${ring(504, 122, 9)}M478 232q12 10 24 2${ring(486, 212, 4)}M150 130L372 126L376 290L148 292ZM168 148L318 146L320 270L166 272Z${ring(346, 164, 9)}${ring(346, 194, 9)}M334 226h24M334 242h24M334 258h24M262 126L220 62M262 126L318 58M206 252L206 206L244 176L284 206L284 252ZM232 252v-28h22v28M30 345h540`,
      captions: {
        ru: ['Улитка не пропустит сериал', 'Домашний кинотеатр ползёт к тебе', 'Работаю из дома, дом со мной'],
        en: ['The snail never misses an episode', 'Home cinema, very slow delivery', 'Working from home, literally'],
        kk: ['Ұлу сериалды өткізіп алмайды', 'Үй кинотеатры жылжып келеді', 'Үйден жұмыс істеймін, үйім арқамда'],
      },
    },
  ];

  // по http в локальной сети randomUUID нет
  const uuid = () => crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function setText(node, text) {
    if (node.textContent !== text) node.textContent = text;
  }
  // гладкая линия идёт через все точки и отходит от прямых между ними не дальше
  // чем на единицу листа, а крутой поворот остаётся углом
  const BEND = 1.5, CORNER = Math.PI / 4, CORNER_SIDE = 12;
  function curve(path) {
    const count = path.length / 2;
    const side = index => [path[index * 2 + 2] - path[index * 2], path[index * 2 + 3] - path[index * 2 + 1]];
    const tangent = index => {
      if (index === 0 || index === count - 1) return null;
      const [ax, ay] = side(index - 1), [bx, by] = side(index);
      const turn = Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by));
      if (turn > CORNER && Math.min(Math.hypot(ax, ay), Math.hypot(bx, by)) > CORNER_SIDE) return null;
      const length = Math.hypot(ax + bx, ay + by);
      return length ? [(ax + bx) / length, (ay + by) / length] : null;
    };
    return Array.from({ length: count - 1 }, (_, index) => {
      const [dx, dy] = side(index), length = Math.hypot(dx, dy);
      const [x, y, toX, toY] = path.slice(index * 2, index * 2 + 4);
      const reach = way => {
        const slope = way && length ? Math.abs(way[0] * dy - way[1] * dx) / length : 0;
        return slope ? Math.min(length / 3, BEND / slope) : length / 3;
      };
      const from = tangent(index), to = tangent(index + 1), start = reach(from), end = reach(to);
      return [from ? x + from[0] * start : x, from ? y + from[1] * start : y, to ? toX - to[0] * end : toX, to ? toY - to[1] * end : toY, toX, toY];
    });
  }
  function trace(path) {
    const line = new Path2D();
    line.moveTo(path[0], path[1]);
    for (const part of curve(path)) line.bezierCurveTo(...part);
    return line;
  }
  function paint(canvas, lines) {
    const context = canvas.getContext('2d');
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.scale(canvas.width / WIDTH, canvas.height / HEIGHT);
    context.strokeStyle = '#30342f';
    context.lineWidth = 5;
    context.lineCap = context.lineJoin = 'round';
    for (const line of lines) context.stroke(line);
  }
  function sheet(lines, label, scale = 1) {
    const canvas = el('canvas', 'telephone-canvas');
    canvas.width = WIDTH * scale;
    canvas.height = HEIGHT * scale;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', label);
    paint(canvas, lines);
    return canvas;
  }
  const drawn = (paths, locale, scale) => sheet(paths.map(trace), t(locale, 'drawing'), scale);
  const exampleArt = (index, locale, scale) => sheet([new Path2D(examples[index].art)], t(locale, 'drawing'), scale);
  const exampleCaptions = (index, locale) => examples[index].captions[locale] ?? examples[index].captions.ru;
  const finalCaption = chain => chain.steps.findLast(step => step.kind === 'caption').content;

  function fitted(canvas) {
    const box = el('div', 'telephone-fit');
    box.append(canvas);
    return box;
  }
  // рисунок вместе с подписью под ним, как в показе
  function frames(chain, locale, scale, own = []) {
    const list = [];
    chain.steps.forEach((step, index) => {
      const before = list.at(-1);
      const joins = step.kind === 'caption' && before && !before.querySelector('.telephone-caption');
      const figure = joins ? before : el('figure', 'telephone-frame');
      if (step.kind === 'draw') figure.append(scale > 1 ? fitted(drawn(step.content, locale, scale)) : drawn(step.content, locale, scale));
      else figure.append(el('figcaption', 'telephone-caption', step.content));
      if (own.includes(index)) figure.append(el('small', 'telephone-own', t(locale, 'own')));
      if (!joins) list.push(figure);
    });
    for (const figure of list) figure.classList.toggle('is-words', !figure.querySelector('canvas'));
    return list;
  }
  function chainStory(chain, locale, scale, own) {
    const box = el('div', 'telephone-story');
    const source = el('p', 'telephone-source', pick(chain.source, locale));
    const path = el('div', 'telephone-path');
    path.append(...frames(chain, locale, scale, own));
    path.dataset.count = path.childElementCount;
    box.append(source, path);
    if (chain.lossless) box.append(el('p', 'telephone-lossless', t(locale, 'lossless')));
    return box;
  }
  // коротко: с чего началось, последний рисунок и чем кончилось
  function chainBrief(chain, locale, scale) {
    const card = el('article', 'telephone-brief');
    const drawing = chain.steps.findLast(step => step.kind === 'draw');
    card.append(el('p', 'telephone-source', pick(chain.source, locale)));
    if (drawing) card.append(drawn(drawing.content, locale, scale));
    card.append(el('p', 'telephone-caption', finalCaption(chain)));
    return card;
  }

  // ---------- ТВ ----------
  let host, phone;
  function initHost(options) {
    host = { ...options, key: '', deadline: 0 };
    const { $, api, state, transition } = host;
    $('telephoneAdvance').onclick = () => { if (!$('telephoneAdvance').hidden) transition('telephoneAdvance'); };
    $('telephoneNext').onclick = () => transition('telephoneNext');
    $('telephoneLobby').onclick = () => transition('lobby');
    $('telephoneStage').onclick = event => {
      const button = event.target.closest('button[data-chain]');
      const round = state().telephone;
      if (button && round) api('telephoneHide', { round: round.id, v: round.version, chain: button.dataset.chain });
    };
    requestAnimationFrame(tickHost);
  }
  function tickHost() {
    const clock = host.$('telephoneTimer');
    if (!clock.hidden) setText(clock, t(host.locale, 'seconds', { count: Math.ceil(Math.max(0, host.deadline - performance.now()) / 1000) }));
    requestAnimationFrame(tickHost);
  }
  function hideButton(chain) {
    const button = el('button', 'telephone-hide', t(host.locale, 'hide'));
    button.type = 'button';
    button.dataset.chain = chain.id;
    button.setAttribute('aria-label', `${t(host.locale, 'hide')}: ${pick(chain.source, host.locale)}`);
    return button;
  }
  function renderPeople(round, state) {
    const { $, locale, avatar } = host;
    const list = $('telephonePeople');
    list.hidden = !round.people;
    if (!round.people) return;
    const working = ['draw', 'caption'].includes(round.phase);
    list.replaceChildren(...round.people.map(({ id, ready, away }) => {
      const player = state.players.find(item => item.id === id);
      const entry = el('li', ready ? 'is-ready' : away ? 'is-away' : '');
      if (!player) return entry;
      entry.insertAdjacentHTML('afterbegin', avatar(player));
      const label = el('div');
      label.append(el('span', 'telephone-name', player.name));
      entry.append(label);
      if (working && ready) entry.insertAdjacentHTML('beforeend', `<svg class="icon" role="img" aria-label="${t(locale, 'ready')}"><use href="./icons.svg#check"/></svg>`);
      else if (working && away) label.append(el('small', '', t(locale, 'away')));
      return entry;
    }));
  }
  function exampleStage(example, locale) {
    const box = el('div', 'telephone-example');
    const side = el('div', 'telephone-side');
    const answer = example.phase === 'answer';
    const best = answer ? Math.max(...example.counts) : 0;
    side.append(el('h2', '', t(locale, !answer ? 'exampleAsk' : best ? 'exampleAnswer' : 'exampleNobody')));
    const list = el('ol');
    exampleCaptions(example.index, locale).forEach((caption, index) => {
      const entry = el('li', best && example.counts[index] === best ? 'is-best' : '', caption);
      if (best) entry.append(el('strong', '', String(example.counts[index])));
      list.append(entry);
    });
    side.append(list);
    // строка остаётся на месте, иначе список прыгает при ответе
    const how = el('p', '', t(locale, 'exampleHow'));
    how.style.visibility = answer ? 'hidden' : '';
    side.append(how);
    box.append(fitted(exampleArt(example.index, locale, 2)), side);
    return box;
  }
  function revealStage({ frame, chain }, locale) {
    const box = el('div', 'telephone-reveal');
    box.dataset.kind = frame.kind;
    if (frame.kind === 'compare') {
      const was = el('p', 'telephone-was', pick(chain.source, locale));
      was.prepend(el('small', '', t(locale, 'was')));
      const became = el('p', 'telephone-became', finalCaption(chain));
      became.prepend(el('small', '', t(locale, chain.lossless ? 'lossless' : 'became')));
      box.append(was, became);
      return box;
    }
    const source = el('p', 'telephone-source', pick(chain.source, locale));
    source.prepend(el('small', '', t(locale, 'source')));
    box.append(source);
    const current = frames(chain, locale, 2).at(-1);
    if (current) {
      const picture = current.querySelector('.telephone-fit');
      if (picture) {
        const middle = el('div', 'telephone-middle');
        // второй рисунок без своей фразы не понять, она стоит рядом
        const drawing = chain.steps.findLastIndex(step => step.kind === 'draw');
        const before = chain.steps.slice(0, drawing).findLast(step => step.kind === 'caption');
        if (before) {
          const phrase = el('p', 'telephone-before', before.content);
          phrase.prepend(el('small', '', t(locale, 'drew')));
          middle.append(phrase);
        }
        middle.append(picture);
        box.append(middle);
      } else box.classList.add('is-words');
      box.append(current.querySelector('.telephone-caption') ?? el('p', 'telephone-caption'));
    }
    return box;
  }
  function renderStage(round, locale) {
    const { phase, example } = round;
    if (phase === 'intro') {
      const box = el('div', 'telephone-intro');
      box.append(el('p', 'telephone-rule', t(locale, 'rule')), fitted(exampleArt(round.cover, locale, 2)));
      return [box];
    }
    if (phase === 'draw' || phase === 'caption') return example ? [exampleStage(example, locale)] : [];
    if (phase === 'check') return [el('p', 'telephone-rule', t(locale, 'checkNote'))];
    if (phase === 'reveal') return [revealStage(round, locale)];
    if (phase === 'winner' || (phase === 'result' && round.winners.length === 1)) {
      const chain = round.winners[phase === 'winner' ? round.winner : 0];
      const box = chainStory(chain, locale, 2);
      box.append(hideButton(chain));
      return [box];
    }
    const chains = phase === 'vote' ? round.chains : round.winners.length ? round.winners : round.chains.slice(0, 4);
    if (!chains.length) return [el('p', 'telephone-rule', t(locale, round.empty ? 'nobodyNote' : 'hiddenNote'))];
    const grid = el('div', 'telephone-cards');
    grid.dataset.count = chains.length;
    grid.append(...chains.map(chain => {
      const card = chainBrief(chain, locale, 2);
      card.append(hideButton(chain));
      return card;
    }));
    return [grid];
  }
  function titleOf(round, locale) {
    if (round.phase === 'reveal') return t(locale, 'chainOf', { number: round.frame.chain, total: round.frame.chains });
    if (round.phase === 'winner') return t(locale, round.winners.length > 1 ? 'tie' : 'winner');
    if (round.phase === 'result') return t(locale, round.empty ? 'nobody' : round.winners.length > 1 ? 'winners' : round.winners.length ? 'winner' : 'result');
    return t(locale, { intro: 'game', draw: 'drawAll', caption: 'captionAll', check: 'checkAll', vote: 'vote' }[round.phase]);
  }
  function metaOf(round, locale) {
    if (round.phase === 'reveal') return t(locale, 'claps', { count: round.frame.claps });
    if (round.phase === 'vote') return t(locale, 'votes', { count: round.votes });
    if (round.score) return t(locale, 'votes', { count: round.score });
    if (['draw', 'caption'].includes(round.phase)) {
      return `${t(locale, 'step', round)} · ${t(locale, 'readyCount', { done: round.people.filter(person => person.ready).length, total: round.people.length })}`;
    }
    return '';
  }
  function renderHost(state) {
    if (!host || !state.telephone) return;
    const { $, locale, finalActions } = host, round = state.telephone, { phase } = round;
    host.deadline = performance.now() + round.remainingMs;
    $('telephoneTimer').hidden = !['draw', 'caption', 'vote'].includes(phase);
    setText($('telephoneTitle'), titleOf(round, locale));
    setText($('telephoneMeta'), metaOf(round, locale));
    renderPeople(round, state);
    const finished = phase === 'result';
    const hint = $('telephoneReplayHint');
    hint.hidden = !finished || !round.replay.reason;
    if (!hint.hidden) setText(hint, t(locale, 'replayNeedsPlayers', round.replay));
    // счётчики живут отдельно, кадр перерисовываем только со сменой содержания
    const shown = [...round.chains ?? [], ...round.winners ?? []].map(chain => chain.id);
    const key = [round.id, round.version, round.example?.index, round.example?.phase, ...shown].join(':');
    if (host.key === key) return;
    host.key = key;
    const stage = $('telephoneStage');
    stage.dataset.phase = phase;
    stage.replaceChildren(...renderStage(round, locale));
    $('telephoneAdvance').hidden = phase !== 'reveal';
    $('telephoneAdvance').textContent = t(locale, 'next');
    $('telephoneNext').hidden = !finished;
    $('telephoneNext').textContent = finalActions.again;
    $('telephoneLobby').hidden = !['intro', 'draw', 'caption', 'result'].includes(phase);
    $('telephoneLobby').textContent = finished ? finalActions.lobby : t(locale, 'back');
  }
  function setHostConnection(connected) {
    const status = host.$('telephoneHostConnection');
    status.textContent = connected ? '' : t(host.locale, 'offline');
    status.hidden = connected;
  }
  function primary() {
    const { phase } = host.state().telephone;
    if (phase === 'reveal') host.$('telephoneAdvance').click();
    if (phase === 'result') host.$('telephoneNext').click();
  }
  function renderPending(pending) {
    host.$('telephoneNext').disabled = Boolean(pending || host.state().telephone.replay?.reason);
  }

  // ---------- рисование ----------
  // убирает точки, которые лежат почти на прямой между соседями
  function simplify(path, tolerance) {
    const keep = new Set([0, path.length / 2 - 1]);
    const spans = [[0, path.length / 2 - 1]];
    while (spans.length) {
      const [from, to] = spans.pop();
      const x = path[from * 2], y = path[from * 2 + 1];
      const dx = path[to * 2] - x, dy = path[to * 2 + 1] - y, length = dx * dx + dy * dy;
      let far = tolerance, index = -1;
      for (let point = from + 1; point < to; point++) {
        const px = path[point * 2] - x, py = path[point * 2 + 1] - y;
        const along = length ? Math.min(1, Math.max(0, (px * dx + py * dy) / length)) : 0;
        const distance = Math.hypot(px - along * dx, py - along * dy);
        if (distance > far) { far = distance; index = point; }
      }
      if (index < 0) continue;
      keep.add(index);
      spans.push([from, index], [index, to]);
    }
    return path.filter((_, index) => keep.has(index >> 1));
  }
  const TOLERANCE = 1.3;
  // длинный рисунок грубеет, но не обрывается: сервер принимает ограниченное число точек
  function fitPaths(paths) {
    let tolerance = TOLERANCE;
    let result = paths.map(path => simplify(path, tolerance));
    while (result.reduce((sum, path) => sum + path.length / 2, 0) > POINTS_MAX) {
      tolerance *= 1.4;
      result = paths.map(path => simplify(path, tolerance));
    }
    return result;
  }

  // ---------- телефон ----------
  function initPhone(options) {
    phone = { ...options, state: null, connected: false, task: null, paths: [], lines: [], active: null, bodyKey: '', notice: '', deadline: 0, seq: 0, sentAt: 0 };
    const { $ } = phone, canvas = $('telephoneCanvas');
    canvas.width = WIDTH * 2;
    canvas.height = HEIGHT * 2;
    canvas.onpointerdown = event => {
      if (!editable() || phone.active) return;
      if (phone.paths.length >= STROKES_MAX) return say('full');
      event.preventDefault();
      canvas.setPointerCapture(event.pointerId);
      phone.active = { id: event.pointerId, path: [] };
      phone.paths.push(phone.active.path);
      addPoints(event);
    };
    canvas.onpointermove = event => { if (phone.active?.id === event.pointerId) addPoints(event); };
    canvas.onpointerup = canvas.onpointercancel = event => { if (phone.active?.id === event.pointerId) endStroke(); };
    $('telephoneUndo').onclick = () => {
      endStroke();
      phone.paths.pop();
      touched();
      paintSheet();
    };
    $('telephoneText').oninput = () => { touched(); renderCount(); };
    $('telephoneForm').onsubmit = event => { event.preventDefault(); submit(); };
    // поле теряет фокус по нажатию, экран сдвигается, и кнопка уходит из-под пальца
    $('telephoneSubmit').onmousedown = $('telephoneFlag').onmousedown = event => event.preventDefault();
    $('telephoneFlag').onclick = () => {
      const task = phone.state.telephoneMine?.task;
      if (task) command('telephoneFlag', { given: task.given.id });
    };
    $('telephoneBody').onclick = event => {
      const button = event.target.closest('button[data-action]');
      if (!button || button.getAttribute('aria-disabled') === 'true') return;
      command(button.dataset.action, JSON.parse(button.dataset.body));
    };
    const viewport = window.visualViewport;
    const main = $('telephone').closest('main');
    const updateViewport = () => main.style.setProperty('--telephone-viewport', `${viewport?.height ?? window.innerHeight}px`);
    updateViewport();
    viewport?.addEventListener('resize', updateViewport);
    requestAnimationFrame(tickPhone);
  }
  const editable = () => Boolean(phone.task && !phone.task.request && phone.state.selfActive !== false && phone.state.telephoneMine?.task && !phone.state.telephoneMine.task.ready);
  function addPoints(event) {
    const box = phone.$('telephoneCanvas').getBoundingClientRect();
    const { path } = phone.active;
    const events = event.getCoalescedEvents?.() ?? [];
    for (const { clientX, clientY } of events.length ? events : [event]) {
      const x = Math.round(Math.min(1, Math.max(0, (clientX - box.left) / box.width)) * WIDTH);
      const y = Math.round(Math.min(1, Math.max(0, (clientY - box.top) / box.height)) * HEIGHT);
      if (path.at(-2) !== x || path.at(-1) !== y) path.push(x, y);
    }
    touched();
    paintSheet();
  }
  function endStroke() {
    if (!phone.active) return;
    phone.active = null;
    paintSheet();
  }
  function paintSheet() {
    // автор сразу видит ту линию, которая уйдёт остальным
    if (!phone.active) phone.lines = fitPaths(sendable()).map(trace);
    const { path } = phone.active ?? {};
    const current = path ? [trace(simplify(path.length === 2 ? [...path, ...path] : path, TOLERANCE))] : [];
    paint(phone.$('telephoneCanvas'), [...phone.lines, ...current]);
    phone.$('telephoneUndo').disabled = !phone.paths.length;
  }
  function renderCount() {
    setText(phone.$('telephoneCount'), `${phone.$('telephoneText').value.length}/${TEXT_MAX}`);
  }
  function touched() {
    if (phone.task) phone.task.dirty = true;
    if (phone.notice) say('');
  }
  function say(key) {
    phone.notice = key;
    renderFeedback();
  }
  function renderFeedback() {
    const { $, state, connected, locale, notice } = phone;
    const key = !connected ? 'offline' : state?.selfActive === false ? 'otherDevice' : notice;
    setText($('telephoneFeedback'), key ? t(locale, key) : '');
  }
  function draft() {
    if (phone.task.kind === 'caption') return { text: phone.$('telephoneText').value };
    return { paths: fitPaths(sendable()) };
  }
  // точка это линия нулевой длины
  const sendable = () => phone.paths.filter(path => path.length).map(path => path.length === 2 ? [...path, ...path] : path);
  async function send(action, body, timeout = 4000) {
    const { room, pid } = phone;
    const response = await fetch('./api/' + action, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ room, pid, ...body }), signal: AbortSignal.timeout(timeout),
    });
    return response.status;
  }
  // черновик уходит сам, по таймеру сервер возьмёт последний
  async function saveDraft() {
    const { task } = phone;
    if (!task?.dirty || task.saving || !editable()) return;
    task.dirty = false;
    task.saving = true;
    task.savedAt = performance.now();
    try {
      await send('telephoneDraft', { round: task.round, v: task.v, given: task.given, seq: ++task.seq, ...draft() });
    } catch {
      task.dirty = true;
    }
    task.saving = false;
  }
  async function submit() {
    const { $, task } = phone;
    if (!editable()) return;
    endStroke();
    const content = draft();
    if (task.kind === 'draw' ? !content.paths.length : !content.text.trim()) return say(task.kind === 'draw' ? 'drawRequired' : 'captionRequired');
    const body = { round: task.round, v: task.v, given: task.given, seq: ++task.seq, actionId: uuid(), ...content };
    task.request = body;
    $('telephoneText').blur();
    say('sending');
    render();
    let status = 0;
    while (phone.task === task && !status) {
      try {
        status = await send('telephoneSubmit', body);
      } catch {
        if (phone.task !== task) return;
        say('resend');
        await new Promise(resolve => window.setTimeout(resolve, 1500));
      }
    }
    if (phone.task !== task) return;
    task.request = null;
    if (status !== 200) task.dirty = true;
    say({ 200: '', 422: 'rude', 400: task.kind === 'draw' ? 'drawRequired' : 'captionRequired' }[status] ?? 'late');
    render();
  }
  async function command(action, body) {
    const { telephone: round } = phone.state;
    if (phone.busy || !phone.connected || phone.state.selfActive === false) return;
    phone.busy = true;
    try {
      await send(action, { round: round.id, v: round.version, ...body });
      if (phone.notice === 'retry') say('');
    } catch {
      say('retry');
    } finally {
      phone.busy = false;
    }
  }
  function tickPhone() {
    const now = performance.now();
    const clock = phone.$('telephoneClock');
    const left = phone.deadline - now;
    if (!clock.hidden) setText(clock, t(phone.locale, 'seconds', { count: Math.ceil(Math.max(0, left) / 1000) }));
    const { task } = phone;
    if (task?.dirty && (now - (task.savedAt ?? 0) > 1200 || left < 400)) saveDraft();
    requestAnimationFrame(tickPhone);
  }
  const render = () => phone.state && renderPhone(phone.state, phone.connected);

  function openTask(round, task) {
    const { $, locale } = phone;
    const key = `${round.id}:${round.version}:${task.given.id}`;
    if (phone.task?.key === key) return;
    const swapped = phone.task?.round === round.id && phone.task.v === round.version;
    phone.task = { key, kind: task.kind, round: round.id, v: round.version, given: task.given.id, seq: task.seq, dirty: false };
    phone.active = null;
    phone.notice = swapped ? 'flagged' : '';
    phone.paths = task.kind === 'draw' ? task.draft ?? [] : [];
    $('telephoneText').value = task.kind === 'caption' ? task.draft ?? '' : '';
    renderCount();
    paintSheet();
    const drawing = task.given.kind === 'draw';
    $('telephoneGiven').replaceChildren(drawing ? drawn(task.given.content, locale, 2) : el('p', 'telephone-source', pick(task.given.content, locale)));
    $('telephoneForm').dataset.kind = task.kind;
    $('telephoneForm').dataset.given = task.given.kind;
    $('telephoneFlag').hidden = !task.given.id;
    $('telephoneFlag').textContent = t(locale, 'flag');
    $('telephoneCanvas').hidden = task.kind !== 'draw';
    $('telephoneCanvas').setAttribute('aria-label', t(locale, 'canvas'));
    $('telephoneTextRow').hidden = task.kind !== 'caption';
    $('telephoneTextLabel').textContent = t(locale, 'yourCaption');
    $('telephoneUndo').hidden = task.kind !== 'draw';
    $('telephoneUndo').textContent = t(locale, 'undo');
    $('telephoneSubmit').textContent = t(locale, 'ready');
  }
  function actionButton(action, body, label, { pressed, quiet, disabled } = {}) {
    const button = el('button', quiet ? 'is-quiet' : '', label);
    button.type = 'button';
    button.dataset.action = action;
    button.dataset.body = JSON.stringify(body);
    if (pressed !== undefined) button.setAttribute('aria-pressed', String(pressed));
    if (disabled) button.setAttribute('aria-disabled', 'true');
    return button;
  }
  function exampleBody(round, mine, locale) {
    const { example } = round;
    if (!example) return [];
    const box = el('div', 'telephone-guess');
    box.append(exampleArt(example.index, locale, 2));
    const list = el('div', 'telephone-choices');
    const best = example.counts ? Math.max(...example.counts) : 0;
    exampleCaptions(example.index, locale).forEach((caption, choice) => {
      const button = actionButton('telephoneExample', { example: example.index, choice }, caption, { pressed: mine.choice === choice, disabled: Boolean(example.counts) });
      if (best) button.append(el('strong', '', String(example.counts[choice])));
      if (best && example.counts[choice] === best) button.classList.add('is-best');
      list.append(button);
    });
    box.append(list);
    return [box];
  }
  // экран телефона по фазе: заголовок, пояснение, содержание
  function screenOf(round, mine) {
    const { locale } = phone;
    const text = key => t(locale, key);
    const seat = () => text(round.people.length < SEATS ? 'watchLate' : 'watchDetail');
    if (round.phase === 'intro') return mine.audience ? [text('watchLead'), seat(), []] : [text('introLead'), text('introDetail'), []];
    if (mine.task && !mine.task.ready) return [text(mine.task.kind === 'draw' ? 'draw' : mine.task.given.kind === 'draw' ? 'caption' : 'retell'), '', []];
    if (['draw', 'caption'].includes(round.phase)) {
      const body = exampleBody(round, mine, locale);
      if (mine.audience) return [text('watchLead'), seat(), body];
      return [text('readyLead'), text(round.example?.phase === 'choice' ? 'readyDetail' : 'waitDetail'), [...body, actionButton('telephoneReopen', {}, text('edit'), { quiet: true })]];
    }
    if (round.phase === 'check') {
      const open = mine.checks?.filter(check => !check.done) ?? [];
      if (!open.length) return [text(mine.checks?.length ? 'checked' : 'checkWait'), text('checkDetail'), []];
      return [text('check'), '', open.map(check => {
        const card = el('div', 'telephone-check');
        card.append(el('p', 'telephone-source', check.text),
          actionButton('telephoneCheck', { chain: check.chain, fine: false }, text('flag'), { quiet: true }),
          actionButton('telephoneCheck', { chain: check.chain, fine: true }, text('fine')));
        return card;
      })];
    }
    if (round.phase === 'reveal') {
      const step = ['draw', 'caption'].includes(round.frame.kind);
      return [text(mine.own ? 'own' : 'reveal'), text(mine.own ? 'ownDetail' : step ? 'like' : round.frame.kind === 'source' ? 'begin' : 'compared'),
        step ? [actionButton('telephoneReact', {}, text(mine.reacted ? 'reacted' : 'react'), { pressed: Boolean(mine.reacted), disabled: mine.reacted })] : []];
    }
    if (round.phase === 'vote') {
      return [text('vote'), text('voteDetail'), round.chains.map(chain => {
        const card = chainBrief(chain, locale, 1);
        const chosen = mine.vote === chain.id;
        card.classList.toggle('is-chosen', chosen);
        card.append(actionButton('telephoneVote', { chain: chain.id }, text(chosen ? 'chosen' : 'choose'), { pressed: chosen }));
        return card;
      })];
    }
    if (round.phase === 'winner') {
      return mine.story ? [text('story'), '', [chainStory(mine.story, locale, 1, mine.steps[mine.story.id])]] : [text('reveal'), '', []];
    }
    if (!round.chains.length) return [text(round.empty ? 'nobody' : 'result'), text(round.empty ? 'nobodyNote' : 'hiddenNote'), []];
    return [text('historyLead'), mine.audience ? '' : text('historyDetail'), round.chains.map((chain, index) => {
      const details = el('details');
      details.open = index === 0;
      details.append(el('summary', '', `${chain.number}. ${pick(chain.source, locale)}`), chainStory(chain, locale, 1, mine.steps?.[chain.id]));
      return details;
    })];
  }
  function renderPhone(state, connected) {
    if (!phone || !state.telephone) return;
    const { $, locale } = phone, round = state.telephone, mine = state.telephoneMine ?? { audience: true };
    if (state !== phone.state) phone.deadline = performance.now() + round.remainingMs;
    phone.state = state;
    phone.connected = connected;
    if (mine.task) openTask(round, mine.task);
    else if (phone.task) {
      phone.task = null;
      phone.active = null;
      phone.notice = '';
    }
    const working = Boolean(mine.task && !mine.task.ready);
    $('telephoneForm').hidden = !working;
    $('telephoneSubmit').disabled = Boolean(phone.task?.request) || state.selfActive === false;
    $('telephone').dataset.phase = round.phase;
    $('telephoneClock').hidden = !['draw', 'caption', 'vote'].includes(round.phase);
    setText($('telephonePhase'), ['draw', 'caption'].includes(round.phase) ? t(locale, 'step', round)
      : round.phase === 'reveal' ? t(locale, 'chainOf', { number: round.frame.chain, total: round.frame.chains }) : '');
    renderFeedback();
    // список не пересобираем без перемен: иначе он закроется и потеряет фокус
    const { example, frame } = round;
    const bodyKey = JSON.stringify([round.id, round.version, mine.task?.ready, mine.task?.given.id, example && [example.index, example.counts], mine.choice, mine.checks,
      mine.own, mine.reacted, mine.vote, frame?.kind, round.chains?.map(chain => chain.id), mine.story?.id]);
    if (phone.bodyKey === bodyKey) return;
    phone.bodyKey = bodyKey;
    const [lead, detail, body] = screenOf(round, mine);
    setText($('telephoneLead'), lead);
    setText($('telephoneDetail'), detail);
    const focused = document.activeElement?.closest('#telephoneBody') ? [document.activeElement.dataset.action, document.activeElement.dataset.body] : null;
    $('telephoneBody').replaceChildren(...body);
    if (focused) [...$('telephoneBody').querySelectorAll('button')].find(button => button.dataset.action === focused[0] && button.dataset.body === focused[1])?.focus();
  }

  return {
    tile, hostScreen, phoneScreen, t, versioned: true, requirement: (locale, start) => t(locale, 'capacity', start),
    initHost, renderHost, renderPending, setHostConnection, primary, initPhone, renderPhone,
    curve, fitPaths, examples,
  };
})();
