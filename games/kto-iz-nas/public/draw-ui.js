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
  <div class="sketch-layout">
    <div class="sketch-stage">
      <div class="sketch-heading">
        <small id="sketchAnswerLabel" data-text="sketchAnswer" hidden>Было загадано</small>
        <h1 id="sketchTitle" aria-live="polite"></h1>
        <span class="sketch-mask" id="sketchClue"></span>
      </div>
      <p id="sketchIntroRule" data-text="sketchRule" hidden></p>
      <div class="tv-paper" id="sketchPaper">
        <canvas class="sketch-board" id="sketchCanvas" width="960" height="600" aria-label="Рисунок раунда" data-label="roundDrawing"></canvas>
        <p id="sketchPaperStatus" hidden></p>
      </div>
    </div>
    <aside class="sketch-route">
      <p id="sketchRule"></p>
      <ul class="sketch-teasers" id="sketchTeasers"></ul>
      <div id="sketchFirst"></div>
      <p id="sketchCount"></p>
      <div class="sketch-solvers" id="sketchSolvers"></div>
      <p id="sketchNext"></p>
    </aside>
  </div>
  <div class="bar"><button class="btn" id="sketchAdvance" data-transition><span id="sketchAdvanceLabel"></span><svg class="icon" aria-hidden="true"><use href="./icons.svg#arrow"/></svg></button></div>
</section>`;
  const phoneScreen = `
<section id="sketch" hidden>
  <div class="sketch-top"><span class="sketch-kicker" id="drawRound"></span><span id="drawTotal"></span><span class="sketch-clock" id="drawClock"></span></div>
  <h1 class="sketch-title" id="drawHeading"></h1>
  <div id="drawClue"></div>
  <p class="muted" id="drawRule"></p>
  <canvas class="sketch-board" id="drawCanvas" width="960" height="600" aria-label="Рисунок раунда"></canvas>
  <div id="drawTools" hidden>
    <div class="brush-tools palette" id="palette" aria-label="Цвет кисти"></div>
    <div class="brush-tools" style="margin-top:.5rem">
      <button type="button" id="drawWidth">Средняя кисть</button>
      <button type="button" id="drawClear">Очистить</button>
    </div>
  </div>
  <form class="draw-form" id="guessForm" hidden>
    <label for="guessInput" data-i18n="drawGuessLabel">Твоя догадка</label>
    <input id="guessInput" maxlength="80" autocomplete="off" autocapitalize="off" enterkeyhint="send" aria-describedby="guessFeedback" required>
    <button id="guessButton" data-i18n="drawSend">Отправить</button>
  </form>
  <p class="muted" id="guessFeedback" role="status"></p>
</section>`;

  const hostText = {
    ru: {
      game: 'Рисуй и угадывай',
      roundDrawing: 'Рисунок раунда',
      sketchRule: 'Один рисует слово. Остальные отправляют догадки с телефонов.',
      sketchIntro: 'Первый ход — {name}',
      sketchSuspense: 'Что на рисунке?',
      sketchFirst: 'Первый верный ответ — {name}',
      sketchNobody: 'Никто не угадал',
      sketchLastGuess: 'Скажи свою догадку вслух!',
      sketchAnswer: 'Было загадано',
      sketchTeasers: 'Версии игроков',
      sketchNext: 'Дальше рисует {name}',
      sketchFinal: 'Дальше — итоги',
      sketchStarting: 'Художник готовится рисовать',
      sketchOffline: 'Художник потерял связь',
      sketchFinish: 'Завершить ход',
      turn: 'Ход {round} из {total}',
      drawBy: 'Рисует {name}',
      solved: 'Угадали: {count} из {total}',
      artistPoints: 'Художнику +{points}',
      nextTurn: 'Следующий ход',
    },
    en: {
      game: 'Draw and guess',
      roundDrawing: 'Round drawing',
      sketchRule: 'One player draws the word. Everyone else sends guesses from their phones.',
      sketchIntro: 'First to draw — {name}',
      sketchSuspense: 'What’s in the drawing?',
      sketchFirst: 'First to guess — {name}',
      sketchNobody: 'Nobody guessed it',
      sketchLastGuess: 'Say your guess out loud!',
      sketchAnswer: 'The word was',
      sketchTeasers: 'Players’ guesses',
      sketchNext: 'Next to draw: {name}',
      sketchFinal: 'Up next: results',
      sketchStarting: 'The artist is getting ready to draw',
      sketchOffline: 'The artist lost connection',
      sketchFinish: 'End turn',
      turn: 'Turn {round} of {total}',
      drawBy: '{name} is drawing',
      solved: 'Guessed: {count} of {total}',
      artistPoints: 'Artist +{points}',
      nextTurn: 'Next turn',
    },
    kk: {
      game: 'Сурет сал да тап',
      roundDrawing: 'Раунд суреті',
      sketchRule: 'Бір ойыншы сөздің суретін салады. Қалғандары болжамын телефоннан жібереді.',
      sketchIntro: 'Алғашқы кезек — {name}',
      sketchSuspense: 'Суретте не бар?',
      sketchFirst: 'Алғашқы дұрыс жауап — {name}',
      sketchNobody: 'Ешкім таппады',
      sketchLastGuess: 'Болжамыңды дауыстап айт!',
      sketchAnswer: 'Жасырылған сөз',
      sketchTeasers: 'Ойыншылардың болжамдары',
      sketchNext: 'Келесі суретші — {name}',
      sketchFinal: 'Келесі — қорытынды',
      sketchStarting: 'Суретші сурет салуға дайындалып жатыр',
      sketchOffline: 'Суретші байланысын жоғалтты',
      sketchFinish: 'Кезекті аяқтау',
      turn: '{total}-ден {round}-кезек',
      drawBy: '{name} сурет салып жатыр',
      solved: 'Тапты: {count}/{total}',
      artistPoints: 'Суретшіге +{points}',
      nextTurn: 'Келесі кезек',
    },
  };
  const phoneText = {
    ru: {
      drawRule: 'Нарисуй слово без букв и цифр, чтобы его угадали.',
      guessRule: 'Смотри на рисунок и отправь догадку.',
      drawGuessPublic: 'Догадки могут появиться на ТВ.',
      drawRevealWait: 'Скоро откроем слово на общем экране',
      drawRevealed: 'Было загадано «{word}»',
      drawPointsWait: 'Скоро покажем очки.',
      drawRound: 'Ход {round} из {total}',
      drawFirst: 'Ты рисуешь первым',
      drawFirstArtist: '{name} рисует первым',
      drawBy: 'Рисует {name}',
      drawSecret: 'Нарисуй «{word}»',
      drawSoon: 'Ход скоро начнётся.',
      drawOffline: 'Ждём связь, затем можно продолжить рисунок.',
      drawGuessOffline: 'Ждём связь. Твой текст останется в поле.',
      drawGuessLabel: 'Твоя догадка',
      drawSend: 'Отправить',
      drawSending: 'Отправляем догадку…',
      drawRetry: 'Не удалось отправить. Попробуй ещё раз.',
      drawMiss: 'Мимо. Попробуй ещё.',
      drawCorrect: 'Ты угадал!',
      drawSolved: 'Ты угадал! +{gain}. Ждём остальных.',
      drawTotal: 'Очки {score}',
      drawScore: 'За ход +{gain}.',
      drawAudience: 'Смотри ход. Сыграешь в следующей партии.',
    },
    en: {
      drawRule: 'Draw the word so others can guess it. Keep letters and numbers off the canvas.',
      guessRule: 'Look at the drawing and send a guess.',
      drawGuessPublic: 'Guesses may appear on the TV.',
      drawRevealWait: 'The shared screen will reveal the word soon',
      drawRevealed: 'The word was “{word}”',
      drawPointsWait: 'Points are coming up.',
      drawRound: 'Turn {round} of {total}',
      drawFirst: 'You draw first',
      drawFirstArtist: '{name} draws first',
      drawBy: '{name} is drawing',
      drawSecret: 'Draw “{word}”',
      drawSoon: 'The turn is about to start.',
      drawOffline: 'Reconnecting so you can keep drawing.',
      drawGuessOffline: 'Reconnecting. Your guess stays in the field.',
      drawGuessLabel: 'Your guess',
      drawSend: 'Send',
      drawSending: 'Sending your guess…',
      drawRetry: 'Your guess couldn’t be sent. Try again.',
      drawMiss: 'Try another guess.',
      drawCorrect: 'You got it!',
      drawSolved: 'You got it! +{gain}. Wait for the others.',
      drawTotal: 'Score {score}',
      drawScore: 'Turn +{gain}.',
      drawAudience: 'Watch this turn. You can play in the next game.',
    },
    kk: {
      drawRule: 'Басқалар табуы үшін сөздің суретін сал. Әріп пен сан қолданба.',
      guessRule: 'Суретке қара да, болжамыңды жібер.',
      drawGuessPublic: 'Болжамдар ортақ экранда көрсетілуі мүмкін.',
      drawRevealWait: 'Жасырылған сөз қазір ортақ экранда ашылады',
      drawRevealed: 'Жасырылған сөз — «{word}»',
      drawPointsWait: 'Ұпайларды қазір көрсетеміз.',
      drawRound: '{total}-ден {round}-кезек',
      drawFirst: 'Алдымен сен сурет саласың',
      drawFirstArtist: '{name} бірінші сурет салады',
      drawBy: '{name} сурет салып жатыр',
      drawSecret: '«{word}» сөзінің суретін сал',
      drawSoon: 'Кезек қазір басталады.',
      drawOffline: 'Байланыс қалпына келгенде сурет салуды жалғастыра аласың.',
      drawGuessOffline: 'Қайта қосылып жатырмыз. Болжамың өрісте қалады.',
      drawGuessLabel: 'Болжамың',
      drawSend: 'Жібер',
      drawSending: 'Болжам жіберіліп жатыр…',
      drawRetry: 'Жіберілмеді. Қайта көр.',
      drawMiss: 'Дұрыс емес. Қайта болжап көр.',
      drawCorrect: 'Сен таптың!',
      drawSolved: 'Сен таптың! +{gain}. Қалғандарын күте тұр.',
      drawTotal: 'Ұпай {score}',
      drawScore: 'Осы кезекте +{gain}.',
      drawAudience: 'Осы кезекті көре тұр. Келесі ойында ойнайсың.',
    },
  };
  const t = (locale, key) => hostText[locale][key];
  let host, phone;
  let sketchBoard, sketchClock;
  let sketchInkId = null;

  function advanceSketch() {
    const S = host.state();
    if (S.phase === 'draw' || S.drawing?.showPoints) host.transition('next');
  }

  function renderSketchPaperStatus() {
    const { $, t, byId } = host;
    const S = host.state();
    const status = $('sketchPaperStatus');
    const online = byId(S.drawing.artist)?.online;
    status.hidden = S.phase !== 'draw' || (online && sketchInkId === S.drawing.id);
    status.textContent = t(online ? 'sketchStarting' : 'sketchOffline');
  }

  function renderHost(S) {
    const { $, t, esc, byId, avatar } = host;
    sketchBoard.select(S.drawing.id);
    const turn = S.drawing;
    const route = S.drawRoute;
    const intro = S.phase === 'draw-intro';
    const revealed = S.phase === 'draw-result';
    const artist = route.find(player => player.id === turn.artist);
    const nextArtist = route.slice(S.round).find(player => byId(player.id)?.online);
    const guessers = route.filter(player => player.id !== artist.id && (turn.solved.includes(player.id) || byId(player.id)?.online));
    const showWord = revealed && Boolean(turn.word);
    const showPoints = turn.showPoints;
    const teasers = revealed && !showWord ? S.drawTeasers ?? [] : [];
    $('s-sketch').classList.toggle('is-intro', intro);
    sketchClock(S.remainingMs);
    $('sketchClock').hidden = revealed;
    $('sketchRound').textContent = t('turn', { round: S.round, total: S.totalRounds });
    const title = revealed ? (showWord ? turn.word : t('sketchSuspense')) : t(intro ? 'sketchIntro' : 'drawBy', { name: artist.name });
    if ($('sketchTitle').textContent !== title) $('sketchTitle').textContent = title;
    $('sketchTitle').classList.toggle('sketch-answer', showWord);
    $('sketchClue').textContent = revealed || intro ? '' : `${turn.category} / ${turn.mask}`;
    $('sketchAnswerLabel').hidden = !showWord;
    $('sketchIntroRule').hidden = !intro;
    $('sketchPaper').hidden = intro;
    renderSketchPaperStatus();
    $('sketchAdvance').hidden = intro || (revealed && !showPoints);
    $('sketchRule').hidden = !revealed || showWord;
    $('sketchRule').textContent = t(teasers.length ? 'sketchTeasers' : 'sketchLastGuess');
    $('sketchTeasers').hidden = !teasers.length;
    $('sketchTeasers').innerHTML = teasers.map(({ id, text }) => {
      const player = byId(id);
      return player ? `<li><q>${esc(text)}</q><span>${avatar(player)}${esc(player.name)}</span></li>` : '';
    }).join('');
    $('sketchCount').hidden = revealed && !showPoints;
    $('sketchCount').textContent = showPoints
      ? t('artistPoints', { points: turn.gained[artist.id] ?? 0 })
      : t('solved', { count: turn.solved.length, total: guessers.length });
    const first = route.find(player => player.id === turn.solved[0]);
    $('sketchFirst').hidden = !showWord || showPoints;
    $('sketchFirst').innerHTML = showWord && first
      ? `${avatar(byId(first.id) ?? first)}<strong>${esc(t('sketchFirst', first))}</strong>`
      : showWord ? esc(t('sketchNobody')) : '';
    $('sketchSolvers').hidden = revealed && !showPoints;
    $('sketchSolvers').innerHTML = turn.solved.map(id => route.find(player => player.id === id)).filter(Boolean)
      .map(player => `<span>${avatar(byId(player.id) ?? player)}<strong>${esc(showPoints ? `${player.name} +${turn.gained[player.id]}` : player.name)}</strong></span>`).join('');
    $('sketchNext').hidden = revealed && !showPoints;
    $('sketchNext').textContent = nextArtist ? t('sketchNext', nextArtist) : t('sketchFinal');
    $('sketchAdvanceLabel').textContent = t(!revealed ? 'sketchFinish' : nextArtist ? 'nextTurn' : 'results');
  }

  function initHost(options) {
    host = options;
    const { $, events } = host;
    sketchBoard = Sketch.board($('sketchCanvas'), events);
    sketchClock = Sketch.clock($('sketchClock'));
    events.addEventListener('ink', event => {
      const { id, reset, segments } = JSON.parse(event.data);
      if (id !== host.state()?.drawing?.id) return;
      if (reset || segments.length) sketchInkId = segments.length ? id : null;
      renderSketchPaperStatus();
    });
    $('sketchAdvance').onclick = advanceSketch;
  }

  let drawCanvas, drawBoard, drawClock;
  let inkSession;
  let drawTurn = null;
  let drawClockSnapshot = null;
  let drawNeedsInk = false;
  let canDraw = false;
  let pointer = null;
  let lastPoint = null;
  let color = 0;
  let width = 11;
  let inkQueue = [];
  let inkRequest = null;
  let clearQueued = false;
  let guessPending = null;
  let guessFeedback = '';

  function resetLocalInk() {
    inkRequest?.abort();
    inkRequest = null;
    inkQueue = [];
    clearQueued = false;
    pointer = null;
  }

  function fitGuessKeyboard() {
    const state = phone.state();
    const viewport = window.visualViewport;
    const guessing = state?.phase === 'draw' && state.drawing.artist !== state.selfId;
    const compact = (viewport?.height ?? innerHeight) < 440 ||
      document.documentElement.clientHeight - (viewport?.height ?? innerHeight) > 100;
    document.documentElement.toggleAttribute('data-draw-keyboard', guessing && compact);
  }

  function renderPhone(state, connected) {
    const { $, t } = phone;
    const me = state.players.find(player => player.id === state.selfId);
    if (drawTurn && inkSession !== state.inkSession) resetLocalInk();
    inkSession = state.inkSession;
    const turn = state.drawing;
    const intro = state.phase === 'draw-intro';
    const revealed = state.phase === 'draw-result';
    if (drawTurn !== turn.id) {
      drawTurn = turn.id;
      resetLocalInk();
      guessPending = null;
      guessFeedback = '';
      $('guessInput').value = '';
    }
    drawBoard.select(turn.id);
    if (drawClockSnapshot !== state) {
      drawClockSnapshot = state;
      drawClock(state.remainingMs);
    }
    const artist = turn.artist === me.id;
    const solved = turn.solved.includes(me.id);
    const playing = state.drawRoute.some(player => player.id === me.id);
    const artistName = state.drawRoute.find(player => player.id === turn.artist).name;
    canDraw = artist && state.phase === 'draw' && connected && !drawNeedsInk && Boolean(state.inkSession);
    $('drawRound').textContent = t('drawRound', { round: state.round, total: state.totalRounds });
    $('drawTotal').textContent = t('drawTotal', { score: me.score });
    $('drawClock').hidden = revealed;
    const title = revealed ? (turn.word ? 'drawRevealed' : 'drawRevealWait')
      : intro ? (artist ? 'drawFirst' : 'drawFirstArtist') : artist ? 'drawSecret' : 'drawBy';
    $('drawHeading').textContent = t(title, { name: artistName, word: revealed ? turn.word : state.secretWord });
    $('drawClue').textContent = !intro && !revealed && !artist ? `${turn.category} / ${turn.mask}` : '';
    $('drawClue').className = 'sketch-mask';
    $('drawRule').hidden = revealed || (!artist && (solved || !playing));
    $('drawRule').textContent = t(artist ? (connected || intro ? 'drawRule' : 'drawOffline') : intro ? 'guessRule' : 'drawGuessPublic');
    drawCanvas.hidden = intro;
    drawCanvas.classList.toggle('editable', canDraw);
    $('drawTools').hidden = !artist || intro || revealed;
    $('drawClear').disabled = !canDraw || clearQueued;
    $('guessForm').hidden = artist || intro || revealed || solved || !playing;
    $('guessButton').disabled = !connected || !!guessPending;
    fitGuessKeyboard();
    const gain = turn.gained[me.id] ?? 0;
    const feedback = !connected ? (intro || revealed || solved || !playing ? 'connectionLost' : artist ? '' : 'drawGuessOffline')
      : revealed ? (turn.showPoints ? 'drawScore' : turn.word ? 'drawPointsWait' : '')
      : !playing ? 'drawAudience'
      : intro ? 'drawSoon'
      : solved ? 'drawSolved'
      : guessPending ? 'drawSending'
      : guessFeedback;
    const status = t(feedback, { gain });
    if ($('guessFeedback').textContent !== status) $('guessFeedback').textContent = status;
  }

  function addInk(event) {
    const bounds = drawCanvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(960, Math.round((event.clientX - bounds.left) / bounds.width * 960)));
    const y = Math.max(0, Math.min(600, Math.round((event.clientY - bounds.top) / bounds.height * 600)));
    if (lastPoint?.[0] === x && lastPoint[1] === y) return;
    const segment = [color, color === 6 ? 23 : width, ...(lastPoint ?? [x, y]), x, y];
    lastPoint = [x, y];
    if (inkQueue.length >= 576) return;
    inkQueue.push(segment);
    drawBoard.segment(segment);
  }

  async function sendInk() {
    if (!canDraw || inkRequest || (!inkQueue.length && !clearQueued)) return;
    const clear = clearQueued;
    const payload = { turnId: drawTurn, inkSession, ...(clear ? { clear } : { segments: inkQueue.splice(0, 96) }) };
    const request = new AbortController();
    const timeout = window.setTimeout(() => request.abort(), 4000);
    inkRequest = request;
    try {
      await phone.post('ink', payload, request.signal);
    } catch {
      if (inkRequest !== request) return;
      resetLocalInk();
      phone.reconnect();
    } finally {
      window.clearTimeout(timeout);
      if (inkRequest === request) {
        inkRequest = null;
        clearQueued = false;
        phone.$('drawClear').disabled = !canDraw;
      }
    }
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
      guessFeedback = result.correct ? 'drawCorrect' : 'drawMiss';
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
    if (drawTurn) resetLocalInk();
    canDraw = false;
    drawTurn = null;
    drawClockSnapshot = null;
    drawNeedsInk = false;
    drawBoard.select(null);
  }

  function initPhone(options) {
    phone = options;
    const { $, updates, render } = phone;
    drawCanvas = $('drawCanvas');
    drawBoard = Sketch.board(drawCanvas, updates);
    drawClock = Sketch.clock($('drawClock'));
    updates.addEventListener('connecting', () => { drawNeedsInk = true; });
    updates.addEventListener('lost', () => {
      drawNeedsInk = true;
      if (drawTurn) resetLocalInk();
    });
    updates.addEventListener('ink', event => {
      if (!drawNeedsInk || !drawTurn) return;
      const ink = JSON.parse(event.data);
      if (ink.id === drawTurn && ink.reset) {
        drawNeedsInk = false;
        render();
      }
    });
    window.visualViewport?.addEventListener('resize', fitGuessKeyboard);
    window.addEventListener('resize', fitGuessKeyboard);
    fitGuessKeyboard();
    const paletteNames = ['Чёрный', 'Красный', 'Жёлтый', 'Зелёный', 'Синий', 'Фиолетовый', 'Ластик'];
    for (const [index, name] of paletteNames.entries()) {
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
    $('drawWidth').onclick = () => {
      width = width === 11 ? 23 : width === 23 ? 5 : 11;
      $('drawWidth').textContent = { 5: 'Тонкая кисть', 11: 'Средняя кисть', 23: 'Толстая кисть' }[width];
    };

    drawCanvas.onpointerdown = event => {
      if (!canDraw || clearQueued || pointer !== null || event.button !== 0) return;
      pointer = event.pointerId;
      lastPoint = null;
      drawCanvas.setPointerCapture(pointer);
      addInk(event);
    };
    drawCanvas.onpointermove = event => {
      if (canDraw && !clearQueued && pointer === event.pointerId) addInk(event);
    };
    drawCanvas.onpointerup = drawCanvas.onpointercancel = drawCanvas.onlostpointercapture = event => {
      if (pointer === event.pointerId) pointer = null;
    };
    $('drawClear').onclick = () => {
      if (!canDraw || clearQueued) return;
      inkQueue = [];
      pointer = null;
      clearQueued = true;
      $('drawClear').disabled = true;
    };
    setInterval(sendInk, 50);
    $('guessForm').onsubmit = sendGuess;
  }

  return {
    tile, hostScreen, phoneScreen,
    t, hostText, phoneText, screen: () => 'sketch',
    initHost, renderHost, leaveHost: () => sketchBoard.select(null), primary: advanceSketch,
    initPhone, renderPhone, leavePhone,
  };
})();
