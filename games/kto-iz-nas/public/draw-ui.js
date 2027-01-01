GameModes.draw = (() => {
  const tile = `
<button class="game-tile" type="button" data-mode="draw" aria-pressed="false">
  <svg class="game-tile-art" viewBox="0 0 120 90" aria-hidden="true">
    <g stroke="#30342f" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
      <rect x="14" y="10" width="70" height="66" rx="6" fill="#fffaf1" transform="rotate(-6 49 43)"/>
      <circle cx="66" cy="26" r="7" fill="#f3be63"/>
      <path d="M28 66V48l13-11 13 11v18Z" fill="#ee9878"/>
      <path d="M37 66v-9h8v9" fill="none"/>
      <path d="M20 70c14-3 40-5 58-4" fill="none" stroke="#3f7b7e"/>
      <path d="M76 82l26-42 9 6-26 42-11 3Z" fill="#f3be63"/>
      <path d="M76 82l-2 9 11-3" fill="#f2d6b0"/>
      <path d="M102 40l3-5c2-3 6-2 8 0 2 2 2 5 1 6l-3 5Z" fill="#e78362"/>
    </g>
  </svg>
  <span class="game-tile-name" data-draw="game">Рисуй и угадывай</span>
</button>`;
  const hostScreen = `
<section class="screen sketch-screen" id="s-sketch">
  <div class="top">
    <span id="sketchRound"></span>
    <span class="sketch-clock" id="sketchClock"></span>
  </div>
  <div class="sketch-layout" id="sketchLayout">
    <div class="sketch-stage">
      <div class="sketch-heading">
        <small id="sketchLabel" hidden></small>
        <h1 id="sketchTitle" aria-live="polite"></h1>
        <span class="sketch-mask" id="sketchClue"></span>
        <p id="sketchNote" hidden></p>
      </div>
      <div class="sketch-papers" id="sketchPapers"></div>
      <div class="sketch-wall" id="sketchWall" hidden></div>
    </div>
    <aside class="sketch-route" id="sketchRoute">
      <p id="sketchCount"></p>
      <div class="sketch-solvers" id="sketchSolvers"></div>
      <ul class="sketch-reactions" id="sketchReactions"></ul>
      <p id="sketchNext"></p>
    </aside>
  </div>
  <div class="bar">
    <button class="btn quiet" id="sketchMisses" data-text="sketchHideMisses"></button>
    <button class="btn quiet" id="sketchVoid" data-text="sketchVoid"></button>
    <button class="btn" id="sketchAdvance" data-transition><span id="sketchAdvanceLabel"></span><svg class="icon" aria-hidden="true"><use href="./icons.svg#arrow"/></svg></button>
  </div>
</section>`;
  const phoneScreen = `
<section id="sketch" hidden>
  <div class="sketch-top"><span class="sketch-kicker" id="drawRound"></span><span id="drawTotal"></span><span class="sketch-clock" id="drawClock"></span></div>
  <h1 class="sketch-title" id="drawHeading"></h1>
  <div class="sketch-mask" id="drawClue"></div>
  <p class="muted" id="drawRule"></p>
  <p id="drawMisses" hidden></p>
  <div class="draw-answers" id="drawChoices" hidden></div>
  <canvas class="sketch-board" id="drawCanvas" width="960" height="600" data-i18n-aria-label="roundDrawing"></canvas>
  <div id="drawTools" hidden>
    <div class="brush-tools palette" id="palette" role="group" data-i18n-aria-label="drawPalette"></div>
    <div class="brush-tools" id="drawActions">
      <button type="button" id="drawWidth"></button>
      <button type="button" id="drawUndo" data-i18n="drawUndo">Отменить</button>
      <button type="button" id="drawClear" data-i18n="drawClear">Очистить</button>
    </div>
  </div>
  <form class="draw-form" id="guessForm" hidden>
    <label for="guessInput" data-i18n="drawGuessLabel">Твоя догадка</label>
    <input id="guessInput" maxlength="80" autocomplete="off" autocapitalize="off" enterkeyhint="send" aria-describedby="guessFeedback" required>
    <button id="guessButton" data-i18n="drawSend">Отправить</button>
  </form>
  <p class="muted" id="guessFeedback" role="status"></p>
  <div class="draw-answers" id="drawAnswers" hidden></div>
  <div class="sketch-papers" id="drawPapers" hidden></div>
  <div class="draw-pages" id="drawPages" hidden></div>
</section>`;

  const REACTIONS = {
    ru: ['Узнаю', 'Что это?', 'Смело'],
    en: ['I see it', 'What is it?', 'Bold'],
    kk: ['Танып тұрмын', 'Бұл не?', 'Батыл'],
  };
  const hostText = {
    ru: {
      game: 'Рисуй и угадывай',
      roundDrawing: 'Рисунок раунда',
      sketchRule: 'Рисуй без букв, остальные угадывают',
      sketchBy: 'Рисует {name}',
      sketchByPair: 'Рисуют {name}',
      sketchStarting: 'Художник готовится рисовать',
      sketchOffline: 'Ждём связь',
      sketchCount: 'Угадали: {count} из {total}',
      sketchMore: 'и ещё {count}',
      sketchMissLabel: 'Чья-то версия',
      sketchSuspense: 'Что здесь?',
      sketchAnswer: 'Было загадано',
      sketchFirst: 'Первый верный ответ: {name}',
      sketchNobody: 'Загадка устояла',
      sketchNext: 'Дальше рисует {name}',
      sketchNextPair: 'Дальше рисуют {name}',
      sketchToGallery: 'Дальше все рисунки',
      sketchFinish: 'Завершить ход',
      sketchNextTurn: 'Следующий ход',
      sketchHideMisses: 'Скрыть промахи',
      sketchVoid: 'Снять ход',
      sketchTurn: 'Ход {round} из {total}',
      sketchGallery: 'Рисунки партии',
      sketchVote: 'Отметь любимый ход на телефоне',
      sketchVoted: 'Отметили: {count} из {total}',
      sketchToResults: 'Показать итоги',
      sketchFavorite: 'Любимый ход',
      sketchFavorites: 'Любимые ходы',
      sketchFavoriteNote: 'Любимый ход: {turns}',
      sketchFavoritesNote: 'Любимые ходы: {turns}',
      sketchWait: 'Ждём ещё одного игрока',
      sketchWaitNote: 'Если никто не вернётся, покажем итоги',
    },
    en: {
      game: 'Draw and guess',
      roundDrawing: 'Round drawing',
      sketchRule: 'Draw without letters while everyone else guesses',
      sketchBy: '{name} is drawing',
      sketchByPair: '{name} are drawing',
      sketchStarting: 'The artist is getting ready',
      sketchOffline: 'Waiting for connection',
      sketchCount: 'Guessed: {count} of {total}',
      sketchMore: 'and {count} more',
      sketchMissLabel: 'Somebody saw',
      sketchSuspense: 'What is this?',
      sketchAnswer: 'It was',
      sketchFirst: 'First to guess: {name}',
      sketchNobody: 'The drawing kept its secret',
      sketchNext: 'Next to draw: {name}',
      sketchNextPair: 'Next to draw: {name}',
      sketchToGallery: 'Next: all the drawings',
      sketchFinish: 'End turn',
      sketchNextTurn: 'Next turn',
      sketchHideMisses: 'Hide wrong guesses',
      sketchVoid: 'Cancel this turn',
      sketchTurn: 'Turn {round} of {total}',
      sketchGallery: 'Drawings of the game',
      sketchVote: 'Pick your favorite turn on your phone',
      sketchVoted: 'Picked: {count} of {total}',
      sketchToResults: 'Show results',
      sketchFavorite: 'Favorite turn',
      sketchFavorites: 'Favorite turns',
      sketchFavoriteNote: 'Favorite turn: {turns}',
      sketchFavoritesNote: 'Favorite turns: {turns}',
      sketchWait: 'Waiting for one more player',
      sketchWaitNote: 'If nobody comes back, we’ll show the results',
    },
    kk: {
      game: 'Сурет сал да тап',
      roundDrawing: 'Раунд суреті',
      sketchRule: 'Әріпсіз сурет сал, қалғандары табады',
      sketchBy: '{name} сурет салып жатыр',
      sketchByPair: '{name} сурет салып жатыр',
      sketchStarting: 'Суретші дайындалып жатыр',
      sketchOffline: 'Байланысты күтіп тұрмыз',
      sketchCount: 'Тапты: {count}/{total}',
      sketchMore: 'тағы {count}',
      sketchMissLabel: 'Біреудің болжамы',
      sketchSuspense: 'Мұнда не бар?',
      sketchAnswer: 'Жасырылған сөз',
      sketchFirst: 'Алғашқы дұрыс жауап: {name}',
      sketchNobody: 'Жұмбақ шешілмеді',
      sketchNext: 'Келесі суретші: {name}',
      sketchNextPair: 'Келесі суретшілер: {name}',
      sketchToGallery: 'Енді барлық суреттер',
      sketchFinish: 'Кезекті аяқтау',
      sketchNextTurn: 'Келесі кезек',
      sketchHideMisses: 'Қате болжамды жасыру',
      sketchVoid: 'Кезекті алып тастау',
      sketchTurn: '{total} кезектің {round}-кезегі',
      sketchGallery: 'Ойындағы суреттер',
      sketchVote: 'Телефоннан ең ұнаған кезекті белгіле',
      sketchVoted: 'Белгіледі: {count}/{total}',
      sketchToResults: 'Қорытындыны көрсету',
      sketchFavorite: 'Ең ұнаған кезек',
      sketchFavorites: 'Ең ұнаған кезектер',
      sketchFavoriteNote: 'Ең ұнаған кезек: {turns}',
      sketchFavoritesNote: 'Ең ұнаған кезектер: {turns}',
      sketchWait: 'Тағы бір ойыншыны күтіп тұрмыз',
      sketchWaitNote: 'Ешкім оралмаса, қорытындыны көрсетеміз',
    },
  };
  const phoneText = {
    ru: {
      roundDrawing: 'Рисунок раунда',
      drawBy: 'Рисует {name}',
      drawByPair: 'Рисуют {name}',
      drawIntroRule: 'Смотри на рисунок и пиши догадки.',
      drawPick: 'Что нарисуешь?',
      drawPartnerPicks: 'Ты рисуешь в паре. Слово выбирает {name}',
      drawSoonRule: 'Скоро начнём. Рисуй без букв и цифр.',
      drawSoonPair: 'Скоро начнём. Одно слово на двоих, у каждого свой холст.',
      drawRule: 'Рисуй без букв и цифр.',
      drawMisses: 'Думают, что это: {list}',
      drawWait: 'Ждём ещё одного игрока',
      drawWaitRule: 'Если никто не вернётся, покажем итоги.',
      drawRevealWait: 'Сейчас откроем слово на ТВ',
      drawRevealed: 'Было загадано «{word}»',
      drawRound: 'Ход {round} из {total}',
      drawOffline: 'Ждём связь, затем можно продолжить рисунок.',
      drawOtherDevice: 'Рисунок открыт на другом твоём экране.',
      drawGuessOffline: 'Ждём связь. Твой текст останется в поле.',
      drawGuessLabel: 'Твоя догадка',
      drawSend: 'Отправить',
      drawSending: 'Отправляем догадку',
      drawRetry: 'Не удалось отправить. Попробуй ещё раз.',
      drawMiss: 'Мимо. Попробуй ещё.',
      drawClose: 'Уже близко. Назови всё, что видишь.',
      drawSolved: 'Верно, +{gain}',
      drawPickMiss: 'Отметь самый смешной промах, его увидят на ТВ.',
      drawReact: 'Скажи художнику, что думаешь.',
      drawTotal: 'Очки {score}',
      drawScore: 'За ход +{gain}',
      drawGallery: 'Отметь любимый ход',
      drawGalleryRule: 'Свой ход отметить нельзя.',
      drawGalleryPair: 'Рисунки партии',
      drawVoted: 'Выбор принят, его можно поменять.',
      drawMine: 'Твой рисунок',
      drawFavorite: 'Любимый ход',
      drawFavorites: 'Любимые ходы',
      drawFull: 'Холст заполнен. Отмени линию или очисти его.',
      drawUndo: 'Отменить',
      drawClear: 'Очистить',
      drawPalette: 'Цвет кисти',
      drawColors: 'Чёрный,Красный,Жёлтый,Зелёный,Синий,Фиолетовый,Ластик',
      drawThin: 'Тонкая',
      drawMedium: 'Средняя',
      drawThick: 'Толстая',
    },
    en: {
      roundDrawing: 'Round drawing',
      drawBy: '{name} is drawing',
      drawByPair: '{name} are drawing',
      drawIntroRule: 'Watch the drawing and type your guesses.',
      drawPick: 'What will you draw?',
      drawPartnerPicks: 'You draw as a pair. {name} picks the word',
      drawSoonRule: 'Starting soon. No letters or numbers.',
      drawSoonPair: 'Starting soon. One word for two, a canvas for each.',
      drawRule: 'No letters or numbers.',
      drawMisses: 'They think it’s: {list}',
      drawWait: 'Waiting for one more player',
      drawWaitRule: 'If nobody comes back, we’ll show the results.',
      drawRevealWait: 'The TV is about to reveal it',
      drawRevealed: 'It was “{word}”',
      drawRound: 'Turn {round} of {total}',
      drawOffline: 'Reconnecting so you can keep drawing.',
      drawOtherDevice: 'Your canvas is open on another screen.',
      drawGuessOffline: 'Reconnecting. Your guess stays in the field.',
      drawGuessLabel: 'Your guess',
      drawSend: 'Send',
      drawSending: 'Sending your guess',
      drawRetry: 'Your guess couldn’t be sent. Try again.',
      drawMiss: 'Not that. Try another guess.',
      drawClose: 'So close. Name everything you see.',
      drawSolved: 'Correct, +{gain}',
      drawPickMiss: 'Pick the funniest wrong guess for the TV.',
      drawReact: 'Tell the artist what you think.',
      drawTotal: 'Score {score}',
      drawScore: 'This turn +{gain}',
      drawGallery: 'Pick your favorite turn',
      drawGalleryRule: 'You can’t pick your own.',
      drawGalleryPair: 'Drawings of the game',
      drawVoted: 'Got it. You can still change your pick.',
      drawMine: 'Your drawing',
      drawFavorite: 'Favorite turn',
      drawFavorites: 'Favorite turns',
      drawFull: 'The canvas is full. Undo a line or clear it.',
      drawUndo: 'Undo',
      drawClear: 'Clear',
      drawPalette: 'Brush color',
      drawColors: 'Black,Red,Yellow,Green,Blue,Purple,Eraser',
      drawThin: 'Thin brush',
      drawMedium: 'Medium brush',
      drawThick: 'Thick brush',
    },
    kk: {
      roundDrawing: 'Раунд суреті',
      drawBy: '{name} сурет салып жатыр',
      drawByPair: '{name} сурет салып жатыр',
      drawIntroRule: 'Суретке қарап, болжамыңды жаз.',
      drawPick: 'Нені саласың?',
      drawPartnerPicks: 'Екеуің бірге саласыңдар. Сөзді {name} таңдайды',
      drawSoonRule: 'Қазір бастаймыз. Әріп пен сан жазба.',
      drawSoonPair: 'Қазір бастаймыз. Сөз ортақ, әркімнің өз парағы бар.',
      drawRule: 'Әріп пен сан жазба.',
      drawMisses: 'Олардың ойынша: {list}',
      drawWait: 'Тағы бір ойыншыны күтіп тұрмыз',
      drawWaitRule: 'Ешкім оралмаса, қорытындыны көрсетеміз.',
      drawRevealWait: 'Жауап қазір теледидарда ашылады',
      drawRevealed: 'Жасырылған сөз: «{word}»',
      drawRound: '{total} кезектің {round}-кезегі',
      drawOffline: 'Байланыс қалпына келгенде сурет салуды жалғастыра аласың.',
      drawOtherDevice: 'Сурет сенің басқа экраныңда ашық тұр.',
      drawGuessOffline: 'Қайта қосылып жатырмыз. Болжамың өрісте қалады.',
      drawGuessLabel: 'Болжамың',
      drawSend: 'Жіберу',
      drawSending: 'Болжам жіберіліп жатыр',
      drawRetry: 'Жіберілмеді. Қайта көр.',
      drawMiss: 'Дұрыс емес. Қайта болжап көр.',
      drawClose: 'Жақындап қалдың. Көргеніңнің бәрін ата.',
      drawSolved: 'Дұрыс, +{gain}',
      drawPickMiss: 'Ең күлкілі қате болжамды белгіле, ол теледидарда шығады.',
      drawReact: 'Суретшіге ойыңды айт.',
      drawTotal: 'Ұпай {score}',
      drawScore: 'Осы кезекте +{gain}',
      drawGallery: 'Ең ұнаған кезекті белгіле',
      drawGalleryRule: 'Өз кезегіңді белгілеуге болмайды.',
      drawGalleryPair: 'Ойындағы суреттер',
      drawVoted: 'Таңдауың қабылданды, оны өзгертуге болады.',
      drawMine: 'Сенің суретің',
      drawFavorite: 'Ең ұнаған кезек',
      drawFavorites: 'Ең ұнаған кезектер',
      drawFull: 'Парақ толды. Бір сызықты қайтар немесе парақты тазала.',
      drawUndo: 'Қайтару',
      drawClear: 'Тазалау',
      drawPalette: 'Қылқалам түсі',
      drawColors: 'Қара,Қызыл,Сары,Жасыл,Көк,Күлгін,Өшіргіш',
      drawThin: 'Жіңішке',
      drawMedium: 'Орташа',
      drawThick: 'Жуан',
    },
  };
  const t = (locale, key) => hostText[locale][key];
  const quoted = (text, locale) => locale === 'en' ? `“${text}”` : `«${text}»`;
  const joinNames = (names, locale) => locale === 'kk' ? names.join(' және ') : new Intl.ListFormat(locale).format(names);
  const listNames = (boards, locale) => joinNames(boards.map(board => board.name), locale);

  // ---------- drawings, the same on both screens ----------
  const papers = new WeakMap();

  // canvases are rebuilt only when the set of drawings changes
  function showPapers(container, boards, events, label) {
    const shown = papers.get(container) ?? [];
    if (shown.map(paper => paper.id).join() !== boards.map(board => board.id).join()) {
      for (const paper of shown) paper.close();
      container.style.setProperty('--papers', boards.length);
      const next = boards.map(({ id }) => {
        const figure = document.createElement('figure');
        const canvas = document.createElement('canvas');
        const caption = document.createElement('figcaption');
        Object.assign(canvas, { className: 'sketch-board', width: 960, height: 600 });
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', label);
        figure.append(canvas, caption);
        const board = Sketch.board(canvas, events);
        board.select(id);
        return { id, figure, caption, close: board.close };
      });
      papers.set(container, next);
      container.replaceChildren(...next.map(paper => paper.figure));
    }
    for (const [index, { caption }] of (papers.get(container) ?? []).entries()) {
      const text = boards[index].caption ?? '';
      if (caption.textContent !== text) caption.textContent = text;
      caption.hidden = !text;
    }
    container.toggleAttribute('data-captions', boards.some(board => board.caption));
  }

  const loading = new Set();
  // strokes travel once, a screen that missed some asks for the finished drawing
  function loadPages(pages, events, room) {
    const strokes = Sketch.strokes(events);
    for (const { id, size } of pages.flatMap(page => page.boards)) {
      if (strokes.get(id).length === size || loading.has(id)) continue;
      loading.add(id);
      fetch('./api/drawSketch', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ room, board: id }), signal: AbortSignal.timeout(4000),
      }).then(response => response.json()).then(({ segments }) => { if (segments) strokes.put(id, segments); })
        .catch(() => {}).finally(() => loading.delete(id));
    }
  }

  function showPages(container, pages, build, update) {
    const known = new Map([...container.children].map(node => [node.dataset.page, node]));
    for (const page of pages) {
      let node = known.get(page.id);
      if (!node) {
        node = build(page);
        node.dataset.page = page.id;
        container.append(node);
      }
      known.delete(page.id);
      update(node, page);
    }
    for (const node of known.values()) {
      for (const paper of papers.get(node.querySelector('.sketch-papers')) ?? []) paper.close();
      node.remove();
    }
  }

  // ---------- tv ----------
  let host;
  let sketchClock;
  let hostActive = false;
  let sketchInk = '';

  const canAdvance = S => S.phase === 'draw' || S.drawing?.step === 'points' || ['draw-vote', 'draw-favorite'].includes(S.phase);

  function advanceSketch() {
    if (canAdvance(host.state())) host.transition('next');
  }

  function wallTile() {
    const tile = document.createElement('figure');
    tile.className = 'sketch-tile';
    const sheet = document.createElement('div');
    sheet.className = 'sketch-papers';
    const caption = document.createElement('figcaption');
    caption.append(document.createElement('strong'), document.createElement('span'));
    tile.append(sheet, caption);
    return tile;
  }

  function renderHost(S) {
    const { $, t, esc, byId, avatar, locale, events, room } = host;
    hostActive = true;
    const turn = S.drawing;
    const { step } = turn;
    const is = phase => S.phase === 'draw-' + phase;
    const drawing = S.phase === 'draw';
    const names = listNames(turn.boards, locale);
    const pair = turn.boards.length > 1;
    const byline = t(pair ? 'sketchByPair' : 'sketchBy', { name: names });
    const wall = is('vote') ? turn.pages : is('favorite') ? turn.favorites : [];
    const online = S.players.filter(player => player.online).length;
    const points = step === 'points';

    $('s-sketch').dataset.look = is('intro') || is('wait') ? 'words' : wall.length ? 'wall' : is('gallery') ? 'gallery' : pair ? 'pair' : 'solo';
    sketchClock(S.remainingMs);
    $('sketchClock').hidden = !(is('intro') || is('wait') || is('vote') || drawing);
    $('sketchRound').textContent = is('vote') || is('favorite') || is('wait') ? '' : t(is('gallery') ? 'sketchGallery' : 'sketchTurn', { round: S.round, total: S.totalRounds });

    const label = step === 'miss' && turn.miss ? 'sketchMissLabel' : step && step !== 'miss' ? 'sketchAnswer' : '';
    $('sketchLabel').hidden = !label;
    $('sketchLabel').textContent = label && t(label);
    const title = is('wait') ? t('sketchWait')
      : is('vote') ? t('sketchVote')
      : is('favorite') ? t(wall.length > 1 ? 'sketchFavorites' : 'sketchFavorite')
      : is('gallery') ? turn.pages.at(-1).word[locale]
      : step === 'miss' ? (turn.miss ? quoted(turn.miss, locale) : t('sketchSuspense'))
      : step ? turn.word[locale]
      : byline;
    if ($('sketchTitle').textContent !== title) $('sketchTitle').textContent = title;
    $('sketchClue').textContent = drawing ? turn.mask[locale] : '';
    const away = turn.boards.filter(board => !board.gone && !byId(board.artist)?.online);
    const note = is('intro') ? 'sketchRule' : is('wait') ? 'sketchWaitNote' : is('vote') ? 'sketchVoted' : '';
    $('sketchNote').hidden = !note;
    $('sketchNote').textContent = note && t(note, { count: turn.voted, total: online });

    const status = board => !drawing ? '' : away.includes(board) ? t('sketchOffline')
      : !board.size && !sketchInk.includes(board.id) ? t('sketchStarting') : '';
    const shown = drawing || step || is('gallery') ? turn.boards : [];
    $('sketchPapers').hidden = !shown.length;
    showPapers($('sketchPapers'), shown.map(board => ({
      id: board.id,
      caption: pair && points && turn.gained[board.artist] ? `+${turn.gained[board.artist]} ${board.name}`
        : pair || is('gallery') ? board.name : '',
    })), events, t('roundDrawing'));
    $('sketchWall').hidden = !wall.length;
    $('sketchWall').dataset.count = String(wall.length);
    $('sketchWall').classList.toggle('pairs', wall.some(page => page.boards.length > 1));
    loadPages([...turn.pages, ...turn.favorites], events, room);
    showPages($('sketchWall'), wall, wallTile, (tile, page) => {
      showPapers(tile.querySelector('.sketch-papers'), page.boards.map(board => ({ id: board.id })), events, page.word[locale]);
      tile.querySelector('strong').textContent = page.word[locale];
      tile.querySelector('figcaption span').textContent = listNames(page.boards, locale);
    });

    $('sketchRoute').hidden = !drawing && !step;
    const first = turn.solved?.[0];
    $('sketchCount').hidden = step === 'miss';
    $('sketchCount').textContent = drawing ? t('sketchCount', { count: turn.solved.length, total: turn.guessers })
      : step && !points || points && !first ? (first ? t('sketchFirst', first) : t('sketchNobody'))
      : '';
    const artists = pair ? [] : turn.boards.map(board => ({ id: board.artist, name: board.name }));
    const scored = points ? [...artists, ...turn.solved].filter(({ id }) => turn.gained[id]) : drawing ? turn.solved : [];
    const visible = !pair ? 6 : points ? 2 : 3;
    $('sketchSolvers').innerHTML = scored.slice(0, visible).map(({ id, name }) => {
      const player = byId(id);
      return `<span>${player ? avatar(player) : ''}<strong>${esc(name)}</strong>${points ? `<b>+${turn.gained[id]}</b>` : ''}</span>`;
    }).join('') + (scored.length > visible ? `<span>${esc(t('sketchMore', { count: scored.length - visible }))}</span>` : '');
    const reactions = drawing ? turn.reactions.map((count, index) => ({ count, text: REACTIONS[locale][index] })).filter(({ count }) => count) : [];
    $('sketchReactions').innerHTML = reactions.map(({ count, text }) => `<li>${esc(text)}${count > 1 ? ` ×${count}` : ''}</li>`).join('');
    // the news never goes under a canvas, a longer caption would resize the drawing
    const quiet = turn.boards.find(board => away.includes(board)) ?? turn.boards.find(board => status(board));
    $('sketchNext').textContent = drawing ? quiet && (!pair || away.includes(quiet) || !turn.solved.length) ? status(quiet) : '' : !points ? '' : turn.next
      ? t(turn.next.length > 1 ? 'sketchNextPair' : 'sketchNext', { name: joinNames(turn.next, locale) }) : t('sketchToGallery');

    $('sketchAdvance').hidden = !canAdvance(S);
    $('sketchAdvanceLabel').textContent = t(drawing ? 'sketchFinish' : points ? (turn.next ? 'sketchNextTurn' : 'next') : 'sketchToResults');
    $('sketchVoid').hidden = !drawing && !step;
    $('sketchMisses').hidden = turn.missesOff || !(is('intro') || drawing || step === 'miss');
  }

  function leaveHost() {
    if (!hostActive) return;
    hostActive = false;
    sketchInk = '';
    showPapers(host.$('sketchPapers'), [], host.events, '');
    showPages(host.$('sketchWall'), [], wallTile, () => {});
    Sketch.strokes(host.events).clear();
  }

  function finalNote(S) {
    const favorites = S.drawing?.favorites ?? [];
    if (!favorites.length) return '';
    return host.t(favorites.length > 1 ? 'sketchFavoritesNote' : 'sketchFavoriteNote', { turns: favorites.map(({ word, boards }) => `${quoted(word[host.locale], host.locale)}, ${listNames(boards, host.locale)}`).join(' · ') });
  }

  function initHost(options) {
    host = options;
    const { $, events, api } = host;
    Sketch.strokes(events);
    sketchClock = Sketch.clock($('sketchClock'));
    events.addEventListener('ink', event => {
      const { id, segments } = JSON.parse(event.data);
      if (!segments.length || sketchInk.includes(id) || host.state()?.phase !== 'draw') return;
      sketchInk += id;
      renderHost(host.state());
    });
    $('sketchAdvance').onclick = advanceSketch;
    $('sketchMisses').onclick = () => api('drawMisses', { off: true });
    $('sketchVoid').onclick = () => api('drawVoid', { turnId: host.state().drawing.id });
  }

  // ---------- phone ----------
  const WIDTHS = { 5: 'drawThin', 11: 'drawMedium', 23: 'drawThick' };
  let phone;
  let drawCanvas, drawBoard, drawClock;
  let phoneActive = false;
  let inkSession;
  let drawTurn = null;
  let drawSheet = null;
  let drawClockSnapshot = null;
  let drawNeedsInk = false;
  let canDraw = false;
  let drawFull = false;
  let pointer = null;
  let lastPoint = null;
  let color = 0;
  let width = 11;
  let inkQueue = [];
  let inkRequest = null;
  let inkCommand = null;
  let guessPending = null;
  let guessFeedback = '';

  function resetLocalInk() {
    inkRequest?.abort();
    inkRequest = null;
    inkQueue = [];
    inkCommand = null;
    drawFull = false;
    pointer = null;
  }

  function fitGuessKeyboard() {
    const viewport = window.visualViewport;
    const guessing = phoneActive && !phone.$('guessForm').hidden;
    const compact = (viewport?.height ?? innerHeight) < 440 ||
      document.documentElement.clientHeight - (viewport?.height ?? innerHeight) > 100;
    document.documentElement.toggleAttribute('data-draw-keyboard', guessing && compact);
    document.documentElement.style.setProperty('--draw-height', `${Math.round(viewport?.height ?? innerHeight)}px`);
  }

  async function send(action, payload) {
    try {
      await phone.post(action, payload, AbortSignal.timeout(4000));
    } catch {
      phone.$('guessFeedback').textContent = phone.t('drawRetry');
    }
  }

  // answers keep their buttons between snapshots, so a tap never lands on a moved one
  function showAnswers(container, answers) {
    const { $ } = phone;
    $(container).hidden = !answers.length;
    const known = new Map([...$(container).children].map(node => [node.dataset.key, node]));
    for (const { key, text, pressed, action, payload } of answers) {
      let button = known.get(key);
      if (!button) {
        button = document.createElement('button');
        button.type = 'button';
        button.dataset.key = key;
        button.textContent = text;
        button.onclick = () => send(action, payload);
        $(container).append(button);
      }
      known.delete(key);
      if (pressed !== undefined) button.setAttribute('aria-pressed', String(pressed));
    }
    for (const node of known.values()) node.remove();
  }

  function pageButton(page) {
    const button = document.createElement('button');
    button.type = 'button';
    const sheet = document.createElement('div');
    sheet.className = 'sketch-papers';
    button.append(sheet, document.createElement('strong'), document.createElement('span'));
    button.onclick = () => send('drawVote', { target: page.id });
    return button;
  }

  function renderPhone(state, connected) {
    const { $, t, locale, updates, room } = phone;
    phoneActive = true;
    const me = state.players.find(player => player.id === state.selfId);
    const turn = state.drawing;
    const mine = state.drawMine ?? {};
    const is = phase => state.phase === 'draw-' + phase;
    const drawing = state.phase === 'draw';
    const { step } = turn;
    if (drawSheet && inkSession !== mine.inkSession) resetLocalInk();
    inkSession = mine.inkSession;
    if (drawTurn !== turn.id) {
      drawTurn = turn.id;
      resetLocalInk();
      guessPending = null;
      guessFeedback = '';
      $('guessInput').value = '';
    }
    drawSheet = mine.board ?? null;
    if (drawNeedsInk && connected && turn.boards.find(board => board.id === drawSheet)?.size === 0) drawNeedsInk = false;
    drawBoard.select(drawSheet);
    if (drawClockSnapshot !== state) {
      drawClockSnapshot = state;
      drawClock(state.remainingMs);
    }

    const artist = drawing && Boolean(mine.board);
    const solved = drawing && mine.gain !== undefined;
    const guessing = drawing && !artist && !solved;
    const { upcoming } = mine;
    const picks = upcoming?.choices ?? [];
    const pages = is('favorite') ? turn.favorites : turn.pages;
    const voting = is('gallery') || is('vote');
    const canVote = voting && (is('vote') || state.players.filter(player => player.online).length > 2);
    const own = turn.boards.some(board => board.artist === me.id);
    canDraw = artist && connected && !drawNeedsInk && Boolean(mine.inkSession);

    $('drawRound').textContent = pages.length || is('wait') ? '' : t('drawRound', { round: state.round, total: state.totalRounds });
    $('drawTotal').textContent = t('drawTotal', { score: me.score });
    $('drawClock').hidden = !(is('intro') || is('wait') || is('vote') || drawing || upcoming);

    const byline = t(turn.boards.length > 1 ? 'drawByPair' : 'drawBy', { name: listNames(turn.boards, locale) });
    const heading = is('wait') ? t('drawWait')
      : picks.length ? t('drawPick')
      : upcoming ? (upcoming.word ? quoted(upcoming.word[locale], locale) : t('drawPartnerPicks', { name: upcoming.chooser }))
      : is('favorite') ? t(pages.length > 1 ? 'drawFavorites' : 'drawFavorite')
      : voting ? t(canVote ? 'drawGallery' : 'drawGalleryPair')
      : step === 'miss' ? t('drawRevealWait')
      : step ? t('drawRevealed', { word: turn.word[locale] })
      : artist ? quoted(mine.word[locale], locale)
      : solved ? t('drawSolved', { gain: mine.gain })
      : byline;
    if ($('drawHeading').textContent !== heading) $('drawHeading').textContent = heading;
    $('drawClue').hidden = !guessing;
    $('drawClue').textContent = guessing ? turn.mask[locale] : '';
    const misses = mine.misses ?? [];
    const rule = is('wait') ? 'drawWaitRule'
      : upcoming ? (upcoming.chooser ? 'drawSoonPair' : 'drawSoonRule')
      : is('intro') ? 'drawIntroRule'
      : artist ? (!connected ? 'drawOffline' : !mine.inkSession ? 'drawOtherDevice' : drawFull ? 'drawFull' : 'drawRule')
      : solved ? (misses.length ? 'drawPickMiss' : 'drawReact')
      : canVote ? (mine.vote ? 'drawVoted' : 'drawGalleryRule') : '';
    const heard = artist && connected && !drawFull ? recentMisses(misses, locale) : '';
    $('drawRule').hidden = !rule || Boolean(heard);
    $('drawRule').textContent = rule && t(rule);

    showAnswers('drawChoices', picks.map(({ id, text }) => ({ key: upcoming.id + id, text: text[locale], action: 'drawChoose', payload: { turnId: upcoming.id, card: id } })));
    showAnswers('drawAnswers', !solved ? [] : misses.length
      ? misses.map(({ id, text, marked }) => ({ key: id, text, pressed: marked, action: 'drawMark', payload: { turnId: turn.id, miss: id } }))
      : REACTIONS[locale].map((text, index) => ({ key: turn.id + index, text, pressed: mine.reaction === index, action: 'drawReact', payload: { turnId: turn.id, reaction: index } })));

    drawCanvas.hidden = !artist;
    drawCanvas.classList.toggle('editable', canDraw);
    $('drawTools').hidden = !artist;
    renderTools();
    $('drawMisses').hidden = !heard;
    $('drawMisses').textContent = heard && t('drawMisses', { list: heard });
    const watched = guessing || solved || (step && !upcoming) ? turn.boards : [];
    $('drawPapers').hidden = !watched.length;
    showPapers($('drawPapers'), watched.map(board => ({ id: board.id })), updates, t('roundDrawing'));

    loadPages(pages, updates, room);
    $('drawPages').hidden = !pages.length;
    $('drawPages').classList.toggle('pairs', pages.some(page => page.boards.length > 1));
    $('drawPages').classList.toggle('single', is('favorite') && pages.length === 1);
    showPages($('drawPages'), pages, pageButton, (button, page) => {
      const ownPage = page.boards.some(board => board.artist === me.id);
      showPapers(button.querySelector('.sketch-papers'), page.boards.map(board => ({ id: board.id })), updates, page.word[locale]);
      button.querySelector('strong').textContent = page.word[locale];
      button.querySelector('span').textContent = ownPage ? t('drawMine') : listNames(page.boards, locale);
      button.disabled = !canVote || ownPage || !connected;
      if (canVote) button.setAttribute('aria-pressed', String(mine.vote === page.id));
    });

    $('guessForm').hidden = !guessing;
    $('guessButton').disabled = !connected || Boolean(guessPending);
    fitGuessKeyboard();
    const feedback = !connected ? (guessing ? 'drawGuessOffline' : artist ? '' : 'connectionLost')
      : step === 'points' ? (own || turn.gained[me.id] ? 'drawScore' : '')
      : guessing ? (guessPending ? 'drawSending' : guessFeedback)
      : '';
    const status = feedback && t(feedback, { gain: turn.gained?.[me.id] ?? 0 });
    $('guessFeedback').hidden = !guessing && !status;
    if ($('guessFeedback').textContent !== status) $('guessFeedback').textContent = status;
  }

  // the newest go first, two lines above the canvas is all they get, so it never jumps under a finger
  function recentMisses(misses, locale) {
    let line = '';
    for (const miss of [...misses].reverse()) {
      const longer = line ? `${line}, ${quoted(miss, locale)}` : quoted(miss, locale);
      if (line && longer.length > 45) break;
      line = longer;
    }
    return line;
  }

  function renderTools() {
    const { $ } = phone;
    const blocked = !canDraw || Boolean(inkCommand);
    $('drawUndo').disabled = blocked;
    $('drawClear').disabled = blocked;
  }

  function addInk(event) {
    if (inkQueue.length >= 576) return;
    const bounds = drawCanvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(960, Math.round((event.clientX - bounds.left) / bounds.width * 960)));
    const y = Math.max(0, Math.min(600, Math.round((event.clientY - bounds.top) / bounds.height * 600)));
    if (lastPoint?.[0] === x && lastPoint[1] === y) return;
    const segment = [color, color === 6 ? 23 : width, ...(lastPoint ?? [x, y]), x, y];
    lastPoint = [x, y];
    inkQueue.push(segment);
    drawBoard.segment(segment);
  }

  async function sendInk() {
    if (!canDraw || inkRequest || (!inkQueue.length && !inkCommand)) return;
    const segments = inkQueue.splice(0, 96);
    const payload = { turnId: drawTurn, inkSession, ...(segments.length ? { segments } : { [inkCommand]: true }) };
    const request = new AbortController();
    const timeout = window.setTimeout(() => request.abort(), 4000);
    inkRequest = request;
    try {
      const { accepted, full } = await phone.post('ink', payload, request.signal);
      if (inkRequest !== request) return;
      if (!segments.length) {
        if (accepted) inkCommand = null;
      } else if (full) {
        // the canvas goes back to what everyone else sees
        inkQueue = [];
        pointer = null;
        drawFull = true;
        drawBoard.repaint();
        phone.render();
      } else inkQueue.unshift(...segments.slice(accepted));
    } catch {
      if (inkRequest !== request) return;
      resetLocalInk();
      phone.reconnect();
    } finally {
      window.clearTimeout(timeout);
      if (inkRequest === request) inkRequest = null;
      renderTools();
    }
  }

  function commandInk(command) {
    if (!canDraw || inkCommand) return;
    if (command === 'clear') inkQueue = [];
    pointer = null;
    inkCommand = command;
    drawFull = false;
    phone.render();
  }

  async function sendGuess(event) {
    const { $, post, render } = phone;
    event.preventDefault();
    if (!phone.connected() || guessPending || $('guessForm').hidden) return;
    const text = $('guessInput').value.trim();
    if (!text) return;
    const turnId = drawTurn;
    guessPending = turnId;
    render();
    try {
      const result = await post('guess', { turnId, text }, AbortSignal.timeout(4000));
      if (drawTurn !== turnId) return;
      guessFeedback = result.correct ? '' : result.close ? 'drawClose' : 'drawMiss';
      if (!result.correct && document.activeElement === $('guessInput')) $('guessInput').select();
    } catch {
      if (drawTurn === turnId) guessFeedback = 'drawRetry';
    } finally {
      if (guessPending === turnId) {
        guessPending = null;
        render();
      }
    }
  }

  function leavePhone() {
    canDraw = false;
    drawClockSnapshot = null;
    drawNeedsInk = false;
    drawTurn = drawSheet = null;
    drawBoard.select(null);
    if (!phoneActive) return;
    phoneActive = false;
    resetLocalInk();
    fitGuessKeyboard();
    showPapers(phone.$('drawPapers'), [], phone.updates, '');
    showPages(phone.$('drawPages'), [], pageButton, () => {});
    Sketch.strokes(phone.updates).clear();
  }

  function initPhone(options) {
    phone = options;
    const { $, t, updates, render } = phone;
    drawCanvas = $('drawCanvas');
    drawBoard = Sketch.board(drawCanvas, updates);
    drawClock = Sketch.clock($('drawClock'));
    updates.addEventListener('connecting', () => { drawNeedsInk = true; });
    updates.addEventListener('lost', () => {
      drawNeedsInk = true;
      if (drawTurn) resetLocalInk();
    });
    updates.addEventListener('ink', event => {
      if (!drawNeedsInk || !drawSheet) return;
      const ink = JSON.parse(event.data);
      if (ink.id === drawSheet && ink.reset) {
        drawNeedsInk = false;
        render();
      }
    });
    window.visualViewport?.addEventListener('resize', fitGuessKeyboard);
    window.addEventListener('resize', fitGuessKeyboard);
    for (const [index, name] of t('drawColors').split(',').entries()) {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', name);
      button.setAttribute('aria-pressed', String(index === color));
      button.title = name;
      const swatch = document.createElement('span');
      swatch.style.setProperty('--brush', Sketch.colors[index]);
      button.append(swatch);
      button.onclick = () => {
        color = index;
        for (const [i, swatchButton] of [...$('palette').children].entries()) {
          swatchButton.setAttribute('aria-pressed', String(i === index));
        }
      };
      $('palette').append(button);
    }
    $('drawWidth').textContent = t(WIDTHS[width]);
    $('drawWidth').onclick = () => {
      width = width === 11 ? 23 : width === 23 ? 5 : 11;
      $('drawWidth').textContent = t(WIDTHS[width]);
    };

    drawCanvas.onpointerdown = event => {
      if (!canDraw || drawFull || inkCommand || pointer !== null || event.button !== 0) return;
      pointer = event.pointerId;
      lastPoint = null;
      drawCanvas.setPointerCapture(pointer);
      addInk(event);
    };
    drawCanvas.onpointermove = event => {
      if (canDraw && !inkCommand && pointer === event.pointerId) addInk(event);
    };
    drawCanvas.onpointerup = drawCanvas.onpointercancel = drawCanvas.onlostpointercapture = event => {
      if (pointer === event.pointerId) pointer = null;
    };
    $('drawUndo').onclick = () => commandInk('undo');
    $('drawClear').onclick = () => commandInk('clear');
    setInterval(sendInk, 50);
    $('guessForm').onsubmit = sendGuess;
  }

  return {
    tile, hostScreen, phoneScreen,
    t, hostText, phoneText, screen: () => 'sketch', finalNote,
    initHost, renderHost, leaveHost, primary: advanceSketch,
    initPhone, renderPhone, leavePhone,
  };
})();
