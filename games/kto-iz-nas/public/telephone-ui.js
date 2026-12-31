GameModes.telephone = (() => {
  const tile = `
<button class="game-tile" type="button" data-mode="telephone" aria-pressed="false">
  <svg class="game-tile-art" viewBox="0 0 120 90" aria-hidden="true"><rect x="9" y="15" width="40" height="34" rx="5" fill="#7fb59f" stroke="#30342f" stroke-width="3"/><rect x="71" y="41" width="40" height="34" rx="5" fill="#f3be63" stroke="#30342f" stroke-width="3"/><path d="M49 32h23l-7-6m7 6-7 6" fill="none" stroke="#30342f" stroke-width="3"/></svg>
  <span class="game-tile-name" data-telephone="game">Телефон без слов</span>
</button>`;
  const hostScreen = `
<section class="screen duel-screen flagship" id="s-telephone">
  <div class="top"><h1 id="telephoneTitle"></h1><span id="telephoneFrameProgress" class="telephone-progress" hidden></span><span id="telephoneFrameClock" class="telephone-timer" role="timer" hidden></span></div>
  <p id="telephoneHostConnection" role="status" hidden></p>
  <div class="duel-main"><p id="telephoneRule" hidden></p><div id="telephoneStatus"></div><aside id="telephoneExample" hidden></aside><div id="telephoneCards"></div><p id="telephoneReplayHint" role="status" hidden></p></div>
  <div class="bar"><button class="btn" id="telephoneAdvance" data-transition></button><button class="btn" id="telephoneNext" data-transition></button><button class="btn quiet" id="telephoneLobby" data-transition></button></div>
</section>`;
  const phoneScreen = `
<section id="telephone" hidden>
  <p class="eyebrow" id="telephonePhase"></p>
  <h1 id="telephoneLead" tabindex="-1" aria-live="polite"></h1>
  <div class="telephone-phase"><p id="telephoneDetail"></p><p id="telephoneClock" role="timer" hidden></p></div>
  <p id="telephoneAudiencePrompt" hidden></p>
  <div id="telephonePrevious" hidden></div>
  <form id="telephoneForm" hidden><canvas id="telephoneCanvas" class="telephone-canvas" width="600" height="400" aria-label="Поле для рисунка"></canvas>
    <div id="telephoneTextRow"><label id="telephoneTextLabel" for="telephoneText"></label><input id="telephoneText" maxlength="90" autocomplete="off"></div>
    <div class="telephone-actions">
      <button id="telephoneClear" type="button"></button><button id="telephoneSkip" type="button"></button>
      <button id="telephoneSubmit" type="submit"></button>
    </div>
  </form>
  <button id="telephoneReaction" type="button" aria-pressed="false" hidden></button>
  <p id="telephoneFeedback" role="status"></p><div id="telephoneReveal" hidden></div>
</section>`;

  const copy = {
    ru: { intro: 'Сейчас начнём', first: 'Ты рисуешь первым', compare: 'С чего начали и к чему пришли', empty: 'Цепочка осталась без ответов', between: 'Открываем следующую цепочку', historyTitle: 'Посмотри, как менялась цепочка', guessExample: 'Крикни свою подпись к рисунку', exampleAnswer: 'А вот наша подпись', exampleBike: 'Привидение торопится на велопарад', exampleTea: 'Динозавр заваривает чай в лейке',
      game: 'Телефон без слов', description: 'Рисунок становится фразой, фраза — новым рисунком.', lobby: '3–10 игроков на связи. Нарисуй фразу или опиши рисунок предыдущего игрока.', play: 'Цепочки в работе', reveal: 'Открываем цепочки', result: 'Цепочки завершены', prompt: 'Начальная фраза', draw: 'Нарисуй фразу', text: 'Дай рисунку подпись', audience: 'Раунд уже идёт. Смотри на ТВ, сыграешь в следующем.', missing: 'Шаг пропущен', clear: 'Очистить рисунок', skip: 'Пропустить', nextCard: 'Показать следующий шаг', back: 'В лобби', by: 'Автор: {name}', seconds: 'Осталось {count} с', error: 'Не удалось отправить. Проверь связь и попробуй снова.',
      chain: 'Цепочка {number}', turn: 'Ход {done} из {total}', complete: 'Без пропусков', answers: 'Ответили на {done} из {total} ходов', history: 'Показать предыдущие шаги',
      hostPlay: 'Как изменится фраза?', hostRule: 'На телефоне нарисуй фразу или опиши рисунок.',
      drawing: 'Рисует фразу', describing: 'Описывает рисунок', chainDone: 'Цепочка готова',
      givenPhrase: 'Фраза для рисунка', givenDrawing: 'Рисунок для описания', textEntry: 'Твоя фраза',
      inventDrawing: 'Придумай и нарисуй сценку', inventPhrase: 'Придумай сценку одной фразой',
      watchReveal: 'Смотри, как меняется фраза на ТВ.',
      react: 'Аплодировать', reacted: 'Аплодисменты отправлены', reactions: 'Аплодисменты',
      finalCaption: 'Итоговая подпись', noCaption: 'В цепочке нет подписи', previousStep: 'Предыдущий шаг',
      capacity: 'На связи должны быть {min}–{max} игроков',
      turnsDone: 'Готово {done} из {total}',
      waitAfter: 'Твой ход после игрока {name}',
      waitingFor: 'Сейчас ходит {name}.',
      waitingOffline: '{name} потерял связь. Ждём до конца хода.',
      waitingReveal: 'Ждём завершения всех цепочек.',
      joinExample: 'Предложи вслух подпись к рисунку на ТВ.',
      accepted: 'Твой шаг принят',
      expired: 'Время вышло',
      skipped: 'Ты пропустил ход',
      offline: 'Нет связи. Подключаемся снова…',
      replayNeedsPlayers: 'Для повтора нужно хотя бы {min} игрока на связи.',
      submitDraw: 'Отправить рисунок',
      submitText: 'Отправить подпись',
      drawRequired: 'Сначала нарисуй сценку.', captionRequired: 'Сначала напиши подпись.',
      sending: 'Отправляем…' },
    en: { intro: 'Get ready', first: 'You draw first', compare: 'Where we started and where we ended up', empty: 'This chain got no answers', between: 'Opening the next chain', historyTitle: 'See how the chain changed', guessExample: 'Call out your caption for this drawing', exampleAnswer: 'Here’s our caption', exampleBike: 'A ghost rushes to a bike parade', exampleTea: 'A dinosaur makes tea in a watering can',
      game: 'Telephone Without Words', description: 'A drawing becomes a phrase, then a drawing again.', lobby: '3–10 connected players. Draw a phrase or describe the previous player’s drawing.', play: 'Chains in progress', reveal: 'Revealing chains', result: 'Chains complete', prompt: 'Starting phrase', draw: 'Draw the phrase', text: 'Caption the drawing', audience: 'The round has started. Watch the TV and play next round.', missing: 'Step skipped', clear: 'Clear drawing', skip: 'Skip', nextCard: 'Show next step', back: 'Back to lobby', by: 'By {name}', seconds: '{count} s left', error: 'Could not send. Check your connection and try again.',
      chain: 'Chain {number}', turn: 'Turn {done} of {total}', complete: 'Every turn answered', answers: '{done} of {total} turns answered', history: 'Show earlier steps',
      hostPlay: 'How will the phrase change?', hostRule: 'On your phone, draw a phrase or describe a drawing.',
      drawing: 'Is drawing a phrase', describing: 'Is describing a drawing', chainDone: 'Chain complete',
      givenPhrase: 'Phrase to draw', givenDrawing: 'Drawing to describe', textEntry: 'Your phrase',
      inventDrawing: 'Make up a scene and draw it', inventPhrase: 'Make up a scene in one sentence',
      watchReveal: 'Watch the chain unfold on the TV.',
      react: 'Applaud', reacted: 'Applause sent', reactions: 'Applause',
      finalCaption: 'Final caption', noCaption: 'This chain has no caption', previousStep: 'Previous step',
      capacity: '{min}–{max} players must be connected',
      turnsDone: '{done} of {total} turns done',
      waitAfter: 'Your turn is after {name}',
      waitingFor: 'It’s {name}’s turn.',
      waitingOffline: '{name} lost connection. We’ll wait until the turn ends.',
      waitingReveal: 'Waiting for all chains to finish.',
      joinExample: 'Call out a caption for the drawing on TV.',
      accepted: 'Your turn was accepted',
      expired: 'Time’s up',
      skipped: 'You skipped your turn',
      offline: 'Connection lost. Reconnecting…',
      replayNeedsPlayers: 'At least {min} players need to be online to play again.',
      submitDraw: 'Send drawing',
      submitText: 'Send caption',
      drawRequired: 'Draw the scene first.', captionRequired: 'Write a caption first.',
      sending: 'Sending…' },
    kk: { intro: 'Дайындал', first: 'Суретті бірінші болып саласың', compare: 'Неден бастадық, немен аяқтадық', empty: 'Бұл тізбекте жауап болмады', between: 'Келесі тізбекті ашамыз', historyTitle: 'Тізбектің қалай өзгергенін көр', guessExample: 'Суретке ойлап тапқан сипаттамаңды дауыстап айт', exampleAnswer: 'Ал біздің сипаттамамыз мынау', exampleBike: 'Елес велошеруге асығып барады', exampleTea: 'Динозавр суқұйғышқа шай демдеп жатыр',
      game: 'Сөзсіз телефон', description: 'Сурет сөзге, сөз қайта суретке айналады.', lobby: 'Байланыста 3–10 ойыншы керек. Сөйлемді суретке сал немесе алдыңғы ойыншының суретін сипатта.', play: 'Тізбектер жалғасып жатыр', reveal: 'Тізбектер ашылып жатыр', result: 'Тізбектер аяқталды', prompt: 'Бастапқы сөйлем', draw: 'Сөйлемді суретке сал', text: 'Суретке сипаттама жаз', audience: 'Раунд басталып кетті. Теледидардан көр, келесі раундта ойнайсың.', missing: 'Қадам өткізіліп жіберілді', clear: 'Суретті тазалау', skip: 'Өткізу', nextCard: 'Келесі қадамды көрсету', back: 'Бөлмеге оралу', by: 'Автор: {name}', seconds: '{count} с қалды', error: 'Жіберілмеді. Байланысты тексеріп, қайта көр.',
      chain: '{number}-тізбек', turn: '{total}-ден {done}-кезек', complete: 'Барлық қадам орындалды', answers: 'Жауап берілген қадамдар — {done}/{total}', history: 'Алдыңғы қадамдарды көрсету',
      hostPlay: 'Сөйлем қалай өзгереді?', hostRule: 'Телефоныңда сөйлемді суретке сал немесе суретті сипатта.',
      drawing: 'Сөйлемді суретке салып жатыр', describing: 'Суретті сипаттап жатыр', chainDone: 'Тізбек дайын',
      givenPhrase: 'Суретке салатын сөйлем', givenDrawing: 'Сипаттайтын сурет', textEntry: 'Сенің сөйлемің',
      inventDrawing: 'Көрініс ойлап тауып, суретін сал', inventPhrase: 'Көріністі бір сөйлеммен ойлап жаз',
      watchReveal: 'Тізбектің қалай өзгергенін теледидардан көр.',
      react: 'Қол соғу', reacted: 'Қол соқтың', reactions: 'Қошемет',
      finalCaption: 'Соңғы сипаттама', noCaption: 'Тізбекте сипаттама жоқ', previousStep: 'Алдыңғы қадам',
      capacity: 'Байланыста {min}–{max} ойыншы болуы керек',
      turnsDone: 'Орындалды: {done}/{total}',
      waitAfter: '{name} ойнағаннан кейін кезек саған келеді',
      waitingFor: 'Қазір {name} ойнап жатыр.',
      waitingOffline: '{name} байланыстан ажырады. Кезектің аяқталуын күтеміз.',
      waitingReveal: 'Барлық тізбек аяқталғанша күтеміз.',
      joinExample: 'Теледидардағы суретке ойлап тапқан сипаттамаңды дауыстап айт.',
      accepted: 'Қадамың қабылданды',
      expired: 'Уақыт бітті',
      skipped: 'Кезегіңді өткізіп жібердің',
      offline: 'Байланыс жоқ. Қайта қосылып жатырмыз…',
      replayNeedsPlayers: 'Қайта ойнау үшін кемінде {min} ойыншы байланыста болуы керек.',
      submitDraw: 'Суретті жібер',
      submitText: 'Сипаттаманы жібер',
      drawRequired: 'Алдымен сурет сал.', captionRequired: 'Алдымен сипаттама жаз.',
      sending: 'Жіберіліп жатыр…' },
  };
  const t = (locale, key, values = {}) => (copy[locale] ?? copy.ru)[key].replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
  const pick = (value, locale) => typeof value === 'string' ? value : value?.[locale] ?? value?.ru ?? '';
  const exampleDelay = 10000;
  const exampleCaptionDelay = 3000;
  const examples = [
    { caption: 'exampleBike', paths: [
      [[.21,.65],[.14,.72],[.15,.83],[.22,.87],[.29,.82],[.30,.72],[.21,.65]],
      [[.68,.65],[.61,.72],[.62,.83],[.69,.87],[.76,.82],[.77,.72],[.68,.65]],
      [[.22,.76],[.38,.54],[.47,.76],[.22,.76],[.59,.55],[.69,.76]],
      [[.47,.76],[.59,.55],[.56,.47],[.63,.47]], [[.34,.54],[.42,.54]],
      [[.32,.54],[.34,.33],[.41,.20],[.52,.17],[.61,.23],[.65,.34],[.61,.46],[.53,.40],[.46,.52],[.39,.42],[.32,.54]],
      [[.43,.29],[.43,.32]], [[.54,.29],[.54,.32]],
    ] },
    { caption: 'exampleTea', paths: [
      [[.13,.66],[.23,.51],[.27,.31],[.35,.23],[.51,.24],[.56,.32],[.43,.37],[.35,.54],[.44,.69],[.38,.82],[.33,.82],[.34,.73],[.25,.73],[.24,.82],[.18,.82],[.19,.71],[.13,.66],[.06,.61],[.13,.66]],
      [[.39,.29],[.40,.30]], [[.37,.49],[.46,.54],[.53,.49]],
      [[.55,.61],[.73,.61],[.72,.80],[.55,.80],[.55,.61],[.52,.54],[.60,.53],[.64,.61]],
      [[.73,.70],[.84,.52],[.89,.54],[.73,.79]], [[.64,.56],[.62,.49],[.65,.43],[.63,.38]],
    ] },
  ];
  let host, phone;
  function paint(canvas, paths) {
    const context = canvas.getContext('2d');
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = '#30342f'; context.lineWidth = 5; context.lineCap = 'round'; context.lineJoin = 'round';
    for (const path of paths ?? []) {
      context.beginPath();
      path.forEach(([x, y], index) => index ? context.lineTo(x * canvas.width, y * canvas.height) : context.moveTo(x * canvas.width, y * canvas.height));
      context.stroke();
    }
  }
  function contribution(item, locale, label, avatar) {
    const card = document.createElement('div'); card.className = 'duel-card';
    const title = document.createElement('strong');
    title.className = 'telephone-attribution';
    if (avatar && item.author) title.insertAdjacentHTML('afterbegin', avatar(item.author));
    title.append(label);
    card.append(title);
    if (item?.kind === 'draw' && item.content) {
      const canvas = document.createElement('canvas'); canvas.width = 600; canvas.height = 400; canvas.className = 'telephone-canvas'; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', label); card.append(canvas); requestAnimationFrame(() => paint(canvas, item.content));
    } else { const p = document.createElement('p'); p.textContent = item?.content ? pick(item.content, locale) : t(locale, 'missing'); card.append(p); }
    return card;
  }
  function initHost(options) {
    host = { ...options, clocks: [] };
    const { $, transition } = host;
    const progress = $('telephoneFrameProgress');
    const frameMeta = document.createElement('div');
    frameMeta.id = 'telephoneFrameMeta';
    frameMeta.hidden = true;
    progress.before(frameMeta);
    progress.hidden = false;
    const reactions = document.createElement('span');
    reactions.id = 'telephoneReactions';
    reactions.hidden = true;
    reactions.append(t(host.locale, 'reactions'), ' ', document.createElement('strong'));
    frameMeta.append(progress, reactions);
    host.reactions = reactions;
    $('telephoneAdvance').onclick = () => {
      if (!$('telephoneAdvance').hidden) transition('telephoneAdvance');
    };
    $('telephoneNext').onclick = () => transition('telephoneNext');
    $('telephoneLobby').onclick = () => transition('lobby');
    requestAnimationFrame(tickHost);
  }
  function tickHost() {
    const now = performance.now();
    for (const { clock, deadline } of host.clocks) updateClock(clock, host.locale, deadline, now);
    if (host.example) {
      const { start, panel, caption } = host.example;
      panel.hidden = now < start;
      caption.hidden = now < start + exampleCaptionDelay;
    }
    requestAnimationFrame(tickHost);
  }
  function updateClock(clock, locale, deadline, now) {
    const count = Math.ceil(Math.max(0, deadline - now) / 1000);
    const label = t(locale, 'seconds', { count });
    if (clock.textContent !== label) clock.textContent = label;
  }
  function hostClock(clock, remainingMs) {
    clock.textContent = t(host.locale, 'seconds', { count: Math.ceil(remainingMs / 1000) });
    host.clocks.push({ clock, deadline: performance.now() + remainingMs });
  }
  function promptCard(chain, locale) {
    return contribution({ kind: 'text', content: chain.reveal.prompt }, locale, t(locale, 'prompt'));
  }
  function stepCard(step, locale, avatar) {
    return contribution(step, locale, t(locale, 'by', { name: step.by }), avatar);
  }
  function pairedSteps(chain, index, locale) {
    const pair = document.createElement('div');
    pair.className = 'telephone-pair';
    const step = chain.reveal.steps[index];
    const previous = chain.reveal.steps[index - 1];
    const together = step.content && previous?.content;
    if (together) pair.dataset.layout = step.kind === 'draw' ? 'new-drawing' : 'new-caption';
    else if (step.kind === 'text' && step.content) pair.classList.add('telephone-solo-caption');
    if (together) pair.append(stepCard(previous, locale, host.avatar));
    pair.append(stepCard(step, locale, host.avatar));
    return pair;
  }
  function comparison(chain, locale) {
    const group = document.createElement('div');
    group.className = 'telephone-comparison';
    const steps = chain.reveal.steps;
    const last = steps.findLastIndex(step => step.kind === 'text' && step.outcome === 'accepted');
    const ending = contribution({
      kind: 'text',
      content: steps[last]?.content ?? t(locale, steps.some(step => step.content) ? 'noCaption' : 'empty'),
    }, locale, t(locale, 'finalCaption'));
    ending.classList.add('telephone-ending');
    const previous = steps[last - 1];
    group.append(promptCard(chain, locale), ending);
    if (previous?.kind === 'draw' && previous.content) {
      group.append(contribution(previous, locale, t(locale, 'previousStep')));
    }
    return group;
  }
  function setHostConnection(connected) {
    const status = host.$('telephoneHostConnection');
    status.textContent = connected ? '' : t(host.locale, 'offline');
    status.hidden = connected;
  }
  function renderQueue(status, round, locale) {
    status.dataset.chains = round.chains.length;
    status.replaceChildren(...round.chains.map(chain => {
      const panel = document.createElement('section');
      panel.className = 'duel-card';
      const current = round.phase === 'play' && chain.queue[chain.done];
      const title = document.createElement('h2');
      title.textContent = t(locale, 'chain', { number: chain.index + 1 });
      const progress = document.createElement('p');
      progress.className = 'telephone-count';
      progress.textContent = t(locale, 'turnsDone', chain);
      const action = document.createElement('div');
      action.className = 'telephone-current';
      if (round.phase === 'play') {
        const name = document.createElement('strong');
        name.textContent = current ? current.name : t(locale, 'chainDone');
        action.append(name);
      }
      if (current) {
        const task = document.createElement('span');
        task.textContent = t(locale, chain.done % 2 ? 'describing' : 'drawing');
        const clock = document.createElement('span');
        clock.className = 'telephone-timer';
        clock.setAttribute('role', 'timer');
        hostClock(clock, chain.remainingMs);
        action.append(task, clock);
      }
      const queue = document.createElement('ol');
      queue.className = 'telephone-queue';
      chain.queue.forEach((person, position) => {
        const entry = document.createElement('li');
        if (current && position === chain.done) entry.setAttribute('aria-current', 'step');
        if (position < chain.done) entry.classList.add('is-done');
        entry.insertAdjacentHTML('afterbegin', host.avatar(person));
        const label = document.createElement('span');
        label.textContent = person.name;
        entry.append(label);
        queue.append(entry);
      });
      panel.append(title, action, progress, queue);
      return panel;
    }));
  }
  function renderExample(round, locale) {
    const panel = host.$('telephoneExample');
    const index = round.number + round.chains.reduce((sum, chain) => sum + chain.done, 0);
    const example = examples[index % examples.length];
    const card = contribution({ kind: 'draw', content: example.paths }, locale, t(locale, 'guessExample'));
    const caption = contribution({ kind: 'text', content: t(locale, example.caption) }, locale, t(locale, 'exampleAnswer'));
    panel.replaceChildren(card, caption);
    const start = performance.now() + exampleDelay - round.idleMs;
    panel.hidden = round.idleMs < exampleDelay;
    caption.hidden = round.idleMs < exampleDelay + exampleCaptionDelay;
    host.example = { panel, caption, start };
  }
  function renderHost(state) {
    if (!host || !state.telephone) return;
    const { $, locale, finalActions } = host, round = state.telephone;
    const intro = round.phase === 'intro';
    const play = round.phase === 'play';
    const finished = round.phase === 'result';
    const key = `${round.id}:${round.version}`;
    const frame = round.frame;
    host.reactions.hidden = frame?.kind !== 'step';
    if (!host.reactions.hidden) {
      const count = String(frame.reactionCount);
      const counter = host.reactions.lastChild;
      if (counter.textContent !== count) {
        if (host.key === key && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          counter.getAnimations().forEach(animation => animation.cancel());
          counter.animate([{ transform: 'scale(1.24)' }, { transform: 'scale(1)' }], 240);
        }
        counter.textContent = count;
      }
      host.reactions.classList.toggle('has-applause', frame.reactionCount > 0);
    }
    const replayHint = $('telephoneReplayHint');
    replayHint.hidden = !finished || !round.replay.reason;
    if (!replayHint.hidden) replayHint.textContent = round.replay.reason === 'playersNeed'
      ? t(locale, 'replayNeedsPlayers', round.replay) : host.capacityHint(round.replay);
    if (host.key === key) return;
    host.key = key;
    $('telephoneTitle').textContent = t(locale, finished || frame?.kind === 'compare' ? 'compare'
      : frame?.kind === 'between' ? 'between' : 'hostPlay');
    const rule = $('telephoneRule');
    rule.hidden = !intro;
    rule.textContent = t(locale, 'hostRule');
    const status = $('telephoneStatus');
    const cards = $('telephoneCards');
    const clock = $('telephoneFrameClock');
    const progress = $('telephoneFrameProgress');
    status.hidden = !intro && !play;
    cards.hidden = intro || play;
    cards.classList.toggle('is-result', finished);
    clock.hidden = !intro && !frame;
    $('telephoneFrameMeta').hidden = !frame;
    host.clocks = [];
    if (!clock.hidden) hostClock(clock, frame?.remainingMs ?? round.remainingMs);
    host.example = null;
    $('telephoneExample').hidden = true;
    if (intro || play) {
      renderQueue(status, round, locale);
      if (play) renderExample(round, locale);
    } else if (finished) {
      cards.replaceChildren(...round.chains.map(chain => {
        const section = document.createElement('section');
        const heading = document.createElement('h2');
        heading.textContent = t(locale, 'chain', { number: chain.index + 1 });
        section.append(heading, comparison(chain, locale));
        return section;
      }));
    } else {
      const chain = round.chains[frame.chain];
      const label = t(locale, 'chain', { number: chain.index + 1 });
      const turn = t(locale, 'turn', { done: frame.opened, total: chain.total });
      progress.textContent = frame.kind === 'step' ? `${label} · ${turn}` : label;
      const content = frame.kind === 'prompt' ? promptCard(chain, locale)
        : frame.kind === 'step' ? pairedSteps(chain, frame.opened - 1, locale)
        : comparison(chain, locale);
      cards.replaceChildren(content);
    }
    $('telephoneAdvance').hidden = !frame; $('telephoneAdvance').textContent = t(locale, 'nextCard');
    $('telephoneNext').hidden = !finished; $('telephoneNext').textContent = finalActions.again;
    $('telephoneLobby').hidden = !intro && !play && !finished;
    $('telephoneLobby').textContent = finished ? finalActions.lobby : t(locale, 'back');
  }
  function initPhone(options) {
    phone = { ...options, state: null, connected: false, request: null, paths: [], activePath: null, key: '', waitClocks: [] };
    const { $ } = phone, canvas = $('telephoneCanvas');
    canvas.onpointerdown = event => {
      if (!phone.state?.telephoneMine?.turn || phone.request || phone.paths.length >= 24 || phone.paths.reduce((count, path) => count + path.length, 0) > 798) return;
      canvas.setPointerCapture(event.pointerId);
      phone.activePath = [];
      phone.paths.push(phone.activePath);
      point(event);
    };
    canvas.onpointermove = event => { if (phone.activePath) point(event); };
    canvas.onpointerup = () => { if (phone.activePath?.length === 1) phone.activePath.push([...phone.activePath[0]]); phone.activePath = null; paint(canvas, phone.paths); };
    canvas.onpointercancel = canvas.onpointerup;
    $('telephoneClear').onclick = () => { phone.paths = []; paint(canvas, phone.paths); };
    $('telephoneForm').onsubmit = event => { event.preventDefault(); send(false); };
    $('telephoneSkip').onclick = () => send(true);
    $('telephoneAudiencePrompt').textContent = t(phone.locale, 'joinExample');
    $('telephoneReaction').onclick = sendReaction;
    const waiting = document.createElement('ul');
    waiting.className = 'telephone-waiting';
    waiting.hidden = true;
    $('telephoneDetail').parentElement.after(waiting);
    phone.waiting = waiting;
    const viewport = window.visualViewport;
    const main = $('telephone').closest('main');
    const updateViewport = () => {
      main.style.setProperty('--telephone-viewport', `${viewport?.height ?? window.innerHeight}px`);
    };
    updateViewport();
    viewport?.addEventListener('resize', updateViewport);
    requestAnimationFrame(tickPhone);
  }
  function renderReaction() {
    const { $, locale, state, connected } = phone;
    const step = phone.reactionStep;
    const reacted = Boolean(state.telephoneMine?.reacted);
    const button = $('telephoneReaction');
    button.hidden = !step;
    button.setAttribute('aria-disabled', String(!connected || state.selfActive === false || step?.pending || reacted));
    button.setAttribute('aria-pressed', String(reacted));
    const label = t(locale, reacted ? 'reacted' : step?.pending ? 'sending' : 'react');
    if (button.textContent !== label) button.textContent = label;
  }
  async function sendReaction() {
    const { $, room, pid, locale, reactionStep: step } = phone;
    if (!step || $('telephoneReaction').getAttribute('aria-disabled') === 'true') return;
    step.pending = true;
    step.error = '';
    renderPhone(phone.state, phone.connected);
    try {
      const response = await fetch('./api/telephoneReact', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room, pid, round: step.round, v: step.version }),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) step.error = t(locale, response.status === 409 ? 'expired' : 'error');
    } catch {
      step.error = t(locale, 'error');
    }
    step.pending = false;
    if (phone.reactionStep === step) renderPhone(phone.state, phone.connected);
  }
  function tickPhone() {
    const clock = phone.$('telephoneClock');
    const now = performance.now();
    if (!clock.hidden) updateClock(clock, phone.locale, phone.deadline, now);
    if (!phone.waiting.hidden) {
      for (const { clock, deadline } of phone.waitClocks) updateClock(clock, phone.locale, deadline, now);
    }
    const prompt = phone.$('telephoneAudiencePrompt');
    const hidden = now < phone.exampleStart || !phone.canJoinExample;
    if (prompt.hidden !== hidden) prompt.hidden = hidden;
    requestAnimationFrame(tickPhone);
  }
  function renderWaiting(round, show) {
    const { waiting, locale, state, snapshotAt } = phone;
    waiting.hidden = !show;
    if (!show || phone.waitSnapshot === state) return;
    phone.waitSnapshot = state;
    phone.waitClocks = [];
    const onlinePlayers = new Set(state.players.filter(player => player.online).map(player => player.id));
    waiting.replaceChildren(...round.chains.map(chain => {
      const row = document.createElement('li');
      const label = document.createElement('strong');
      label.textContent = t(locale, 'chain', { number: chain.index + 1 });
      const progress = document.createElement('span');
      const current = chain.queue[chain.done];
      progress.textContent = t(locale, current ? 'turnsDone' : 'chainDone', chain);
      row.append(label, progress);
      if (current) {
        const name = document.createElement('span');
        name.textContent = t(locale, onlinePlayers.has(current.id) ? 'waitingFor' : 'waitingOffline', current);
        const clock = document.createElement('span');
        clock.setAttribute('role', 'timer');
        const deadline = snapshotAt + chain.remainingMs;
        updateClock(clock, locale, deadline, performance.now());
        phone.waitClocks.push({ clock, deadline });
        row.append(name, clock);
      }
      return row;
    }));
  }
  function point(event) {
    const canvas = phone.$('telephoneCanvas'), rect = canvas.getBoundingClientRect();
    if (phone.activePath.length >= 90 || phone.paths.reduce((n, path) => n + path.length, 0) >= 800) return;
    phone.activePath.push([Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)), Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height))]);
    paint(canvas, phone.paths);
  }
  async function send(skip) {
    const { $, state, room, pid, locale } = phone;
    const mine = state?.telephoneMine, round = state?.telephone;
    if (!mine?.turn || !phone.connected || phone.request || state.selfActive === false) return;
    const drawing = mine.kind === 'draw';
    const paths = phone.paths.filter(path => path.length >= 2);
    const text = drawing ? '' : $('telephoneText').value.trim();
    if (!skip && (drawing ? !paths.length : !text)) {
      phone.error = t(locale, drawing ? 'drawRequired' : 'captionRequired');
      renderPhone(state, phone.connected);
      return;
    }
    const body = { room, pid, round: round.id, chain: mine.chain, v: mine.v, actionId: crypto.randomUUID(), skip,
      ...(drawing ? { paths } : { text }) };
    const request = { sent: false, skip };
    phone.request = request;
    phone.error = '';
    renderPhone(state, phone.connected);
    try {
      const response = await fetch('./api/telephoneSubmit', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body), signal: AbortSignal.timeout(8000),
      });
      if (phone.request !== request) return;
      if (response.ok) request.sent = true;
      else phone.error = t(locale, response.status === 409 ? 'expired' : 'error');
    } catch {
      if (phone.request !== request) return;
      phone.error = t(locale, 'error');
    }
    if (!request.sent) phone.request = null;
    renderPhone(phone.state, phone.connected);
  }
  function renderPhone(state, connected) {
    if (!phone || !state.telephone) return;
    const { $, locale } = phone, round = state.telephone, mine = state.telephoneMine ?? { audience: true };
    const chain = round.chains.find(item => item.id === mine.chain);
    const play = round.phase === 'play';
    const ownTurn = play && mine.turn && chain && chain.done < chain.total ? chain : null;
    if (state !== phone.state) {
      const now = performance.now();
      phone.snapshotAt = now;
      phone.deadline = now + (ownTurn?.remainingMs ?? 0);
      phone.exampleStart = now + exampleDelay - round.idleMs;
    }
    phone.canJoinExample = play && !mine.turn && connected;
    phone.state = state;
    phone.connected = connected;
    if (round.frame?.kind !== 'step') phone.reactionStep = null;
    else if (phone.reactionStep?.round !== round.id || phone.reactionStep.version !== round.version) {
      phone.reactionStep = { round: round.id, version: round.version };
    }

    const key = mine.turn ? `${round.id}:${mine.chain}:${mine.v}` : '';
    const newTurn = phone.key !== key;
    if (newTurn) {
      phone.key = key;
      phone.request = null;
      phone.paths = [];
      phone.activePath = null;
      phone.error = '';
      $('telephoneText').value = '';
      paint($('telephoneCanvas'), []);
    }
    const hasPrevious = mine.turn && Boolean(mine.previous?.content);
    const previousLabel = mine.step === 0 ? 'prompt' : mine.kind === 'draw' ? 'givenPhrase' : 'givenDrawing';
    const instruction = hasPrevious ? mine.kind : mine.kind === 'draw' ? 'inventDrawing' : 'inventPhrase';
    const outcome = mine.outcome || (phone.request?.sent && (phone.request.skip ? 'skipped' : 'accepted'));
    const lead = round.phase === 'result' ? t(locale, 'historyTitle')
      : round.phase === 'reveal' ? t(locale, 'watchReveal')
      : mine.audience ? t(locale, 'audience')
      : outcome ? t(locale, outcome)
      : mine.turn ? t(locale, instruction)
      : mine.predecessor ? t(locale, 'waitAfter', { name: mine.predecessor }) : t(locale, 'first');
    const detail = play && outcome && round.chains.every(item => item.done === item.total) ? t(locale, 'waitingReveal') : '';
    $('telephonePhase').hidden = round.phase === 'reveal';
    $('telephonePhase').textContent = t(locale, round.phase);
    if ($('telephoneLead').textContent !== lead) $('telephoneLead').textContent = lead;
    if ($('telephoneDetail').textContent !== detail) $('telephoneDetail').textContent = detail;
    $('telephonePrevious').hidden = !hasPrevious || Boolean(outcome);
    if (hasPrevious && newTurn) $('telephonePrevious').replaceChildren(contribution(mine.previous, locale, t(locale, previousLabel)));
    $('telephoneForm').hidden = !mine.turn || Boolean(outcome);
    $('telephone').classList.toggle('is-captioning', mine.kind === 'text' && !outcome);
    $('telephoneCanvas').hidden = mine.kind !== 'draw';
    $('telephoneClear').hidden = mine.kind !== 'draw';
    $('telephoneTextRow').hidden = mine.kind !== 'text';
    $('telephoneTextLabel').textContent = t(locale, 'textEntry');
    $('telephoneClear').textContent = t(locale, 'clear');
    $('telephoneSubmit').textContent = t(locale, mine.kind === 'draw' ? 'submitDraw' : 'submitText');
    $('telephoneSkip').textContent = t(locale, 'skip');
    $('telephoneSubmit').disabled = !connected || Boolean(phone.request) || state.selfActive === false;
    $('telephoneSkip').disabled = $('telephoneSubmit').disabled;
    $('telephoneClock').hidden = !ownTurn || Boolean(outcome);
    renderWaiting(round, play && (!mine.turn || Boolean(outcome)));
    const feedback = !connected ? t(locale, 'offline')
      : (!mine.reacted && phone.reactionStep?.error) || phone.error || (phone.request && !phone.request.sent ? t(locale, 'sending') : '');
    if ($('telephoneFeedback').textContent !== feedback) $('telephoneFeedback').textContent = feedback;
    renderReaction();
    $('telephoneReveal').hidden = round.phase !== 'result';
    if (round.phase === 'result' && phone.historyRound !== round.id) {
      phone.historyRound = round.id;
      $('telephoneReveal').replaceChildren(...round.chains.map(chain => {
        const details = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = t(locale, 'chain', { number: chain.index + 1 });
        details.append(summary, promptCard(chain, locale), ...chain.reveal.steps.map(step => stepCard(step, locale)));
        return details;
      }));
    }

  }
  function primary() {
    const { phase } = host.state().telephone;
    if (phase === 'reveal') host.$('telephoneAdvance').click();
    if (phase === 'result') host.$('telephoneNext').click();
  }

  function renderPending(pending) {
    host.$('telephoneNext').disabled = Boolean(pending || host.state().telephone.replay?.reason);
  }

  return {
    tile, hostScreen, phoneScreen,
    t, versioned: true, requirement: (locale, start) => t(locale, 'capacity', start),
    initHost, renderHost, renderPending, setHostConnection, primary, initPhone, renderPhone,
  };
})();
