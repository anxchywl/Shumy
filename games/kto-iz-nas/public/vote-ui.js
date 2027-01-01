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
<section class="screen" id="s-question">
  <div class="top">
    <span class="lead" id="qround"></span>
    <div class="timer" role="timer">
      <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="none" stroke="var(--edge)" stroke-width="10"/>
        <circle id="ring" cx="50" cy="50" r="44" fill="none" stroke="var(--accent)" stroke-width="10" stroke-linecap="round" stroke-dasharray="276.5"/></svg>
      <div class="num" id="tnum"></div>
    </div>
    <span class="lead" id="qcount"></span>
  </div>
  <div class="qwrap">
    <div class="lead" data-text="voteLead">Кто из нас скорее всего…</div>
    <h1 class="qtext" id="qtext"></h1>
    <p class="lead" id="qrule" data-text="voteRule"></p>
  </div>
  <div class="voters" id="voters"></div>
  <div class="bar"><button class="btn" id="skip" data-text="showAnswers" data-transition>Показать ответы</button></div>
</section>

<section class="screen" id="s-reveal">
  <div class="top"><span class="lead" id="rround"></span><span class="hint"><kbd data-text="spaceKey">Пробел</kbd> <span data-text="next">Дальше</span></span></div>
  <h1 class="rq" id="rq"></h1>
  <div id="voteTally"><div id="voteSpotlight" aria-live="polite"></div><div class="rows" id="rows"></div></div>
  <div class="gains" id="gains"></div>
  <div class="bar"><button class="btn" id="next" data-transition><span id="nextLabel">Дальше</span><svg class="icon" aria-hidden="true"><use href="./icons.svg#arrow"/></svg></button></div>
</section>`;
  const phoneScreen = `
<section id="question" hidden>
  <div class="eyebrow" id="round"></div>
  <p class="muted">Кто из нас скорее всего…</p>
  <h1 id="prompt"></h1>
  <p class="muted" id="voteRule" data-i18n="voteRule"></p>
  <div class="choices" id="choices"></div>
  <div class="card" id="voted" role="status" hidden>
    <strong><svg class="icon" aria-hidden="true"><use href="./icons.svg#check"/></svg>Голос принят</strong>
    <p class="muted">Ждём результаты раунда.</p>
  </div>
</section>

<section id="reveal" hidden>
  <div class="eyebrow" id="resultRound"></div>
  <h1>Результат раунда</h1>
  <p id="winners"></p>
  <div class="card">
    <span class="score" id="gained"></span>
    <p id="roundTotal"></p>
  </div>
</section>`;
  const hostText = {
    ru: {
      game: 'Кто из нас?',
      voteLead: 'Кто из нас скорее всего…',
      voteRule: 'Угадай, кого выберут чаще. Нажми имя на телефоне.',
      votes: 'Голосов: {votes} / {players}',
      noVotes: 'Никто не проголосовал',
      votedBy: 'голосовали: {names}',
      majority: 'Угадали большинство:',
      noMajority: 'Никто не угадал большинство',
      voteSuspense: 'Кого выбрала компания?',
      voteWinner: 'Выбор компании',
      voteTie: 'Голоса разделились',
      showPoints: 'Показать очки',
      showAnswers: 'Показать ответы',
      mostPicked: 'Чаще всего выбирали {names} · {count}',
      round: 'Раунд {round} / {total}',
    },
    en: {
      game: 'Who’s most likely?',
      voteLead: 'Who’s most likely to…',
      voteRule: 'Guess who will get the most votes. Tap a name on your phone.',
      votes: 'Votes: {votes} / {players}',
      noVotes: 'No one voted',
      votedBy: 'voted for: {names}',
      majority: 'Guessed the majority:',
      noMajority: 'No one guessed the majority',
      voteSuspense: 'Who did the group pick?',
      voteWinner: 'The group’s pick',
      voteTie: 'It’s a tie',
      showPoints: 'Show points',
      showAnswers: 'Show answers',
      mostPicked: 'Most often picked — {names} · {count}',
      round: 'Round {round} / {total}',
    },
    kk: {
      game: 'Кім көбірек?',
      voteLead: 'Кім көбірек…',
      voteRule: 'Кім ең көп дауыс алатынын тап. Телефоныңнан есімді таңда.',
      votes: 'Дауыс: {votes} / {players}',
      noVotes: 'Ешкім дауыс бермеді',
      votedBy: 'дауыс берді: {names}',
      majority: 'Көпшілікті тапты:',
      noMajority: 'Көпшілікті ешкім таппады',
      voteSuspense: 'Көпшілік кімді таңдады?',
      voteWinner: 'Көпшіліктің таңдауы',
      voteTie: 'Дауыс тең түсті',
      showPoints: 'Ұпайды көрсету',
      showAnswers: 'Жауаптарды көрсету',
      mostPicked: 'Ең жиі таңдалғандар — {names} · {count}',
      round: 'Раунд {round} / {total}',
    },
  };
  const phoneText = {
    ru: {
      voteRule: 'Нажми имя того, кого, по-твоему, выберут чаще. За быстрый верный выбор больше очков.',
    },
    en: {
      voteRule: 'Tap the name you think will get the most votes. Fast, correct picks score more.',
    },
    kk: {
      voteRule: 'Ең көп дауыс алады деп ойлаған адамды таңда. Тез әрі дұрыс таңдасаң, көбірек ұпай аласың.',
    },
  };
  const t = (locale, key) => hostText[locale][key];
  let host, phone;
  let deadline = 0;
  let voteRevealKey = '';
  let voteRevealStep = 0;

  function revealVoteStep(key, step) {
    const S = host.state();
    if (S.phase !== 'reveal' || host.transitionKey(S) !== key || voteRevealStep >= step) return;
    voteRevealStep = step;
    renderVoteReveal();
    if (step === 1) setTimeout(() => revealVoteStep(key, 2), 2000);
  }

  function advanceVote() {
    if (voteRevealStep < 2) revealVoteStep(voteRevealKey, voteRevealStep + 1);
    else host.transition('next');
  }

  function renderVoteReveal() {
    const { $, t, esc, byId, pill, avatar, state, transitionKey } = host;
    const S = state();
    const result = S.results;
    const key = transitionKey(S);
    if (voteRevealKey !== key) {
      voteRevealKey = key;
      voteRevealStep = result.totalVotes ? 0 : 2;
      if (result.totalVotes) setTimeout(() => revealVoteStep(key, 1), 1600);
    }
    const winner = result.winners.length === 1 ? byId(result.winners[0]) ?? { name: t('nobody'), color: 'var(--muted)' } : null;
    const spotlight = !result.totalVotes ? 'noVotes' : voteRevealStep === 0 ? 'voteSuspense' : winner ? 'voteWinner' : 'voteTie';
    $('voteSpotlight').innerHTML = winner && voteRevealStep > 0
      ? `${avatar(winner)}<small>${t(spotlight)}</small><strong>${esc(winner.name)}</strong>`
      : `<strong>${t(spotlight)}</strong>`;
    const max = result.bars[0]?.count ?? 1;
    $('rows').innerHTML = result.bars.map(bar => {
      const player = byId(bar.id);
      const voters = voteRevealStep > 0 ? bar.voters.map(id => byId(id)?.name).filter(Boolean) : [];
      const won = voteRevealStep > 0 && result.winners.includes(bar.id);
      return `<div class="row${won ? ' win' : ''}">
        <div class="nm">${player ? avatar(player) : ''}<span>${esc(player?.name ?? t('nobody'))}</span></div>
        <span class="vote-number">${bar.count}</span>
        <div class="track" aria-hidden="true"><div class="fill" style="width:${100 * bar.count / max}%"></div></div>
        ${voters.length ? `<p class="who">${t('votedBy', { names: esc(voters.join(', ')) })}</p>` : ''}
      </div>`;
    }).join('');
    const gains = Object.entries(result.gained).sort((a, b) => b[1] - a[1]);
    $('gains').hidden = voteRevealStep < 2 || !result.totalVotes;
    $('gains').innerHTML = gains.length ? `<strong>${t('majority')}</strong>` + gains.map(([id, points]) => {
      const player = byId(id);
      return player ? pill(player, `${player.name} +${points}`) : '';
    }).join('') : `<strong>${t('noMajority')}</strong>`;
    $('nextLabel').textContent = t(voteRevealStep === 0 ? 'showAnswers' : voteRevealStep === 1 ? 'showPoints'
      : S.round >= S.totalRounds ? 'results' : 'next');
  }

  function renderHost(S) {
    const { $, t, pill } = host;
    deadline = Date.now() + S.remainingMs;
    if (S.phase === 'question') {
      $('qround').textContent = t('round', { round: S.round, total: S.totalRounds });
      $('qtext').textContent = S.question + '?';
      $('qrule').hidden = S.round !== 1;
      const eligible = S.players.filter(p => p.online || p.voted);
      $('qcount').textContent = t('votes', { votes: eligible.filter(p => p.voted).length, players: eligible.length });
      $('voters').innerHTML = eligible.map(p => pill(p, p.voted ? '✓ ' + p.name : p.name, p.voted ? '' : 'off')).join('');
    } else {
      $('rround').textContent = t('round', { round: S.round, total: S.totalRounds });
      $('rq').textContent = `${t('voteLead').replace('…', '')} ${S.question}?`;
      renderVoteReveal();
    }
  }

  function tick() {
    const S = host.state();
    if (S?.phase === 'question') {
      const left = Math.max(0, deadline - Date.now());
      host.$('tnum').textContent = Math.ceil(left / 1000);
      host.$('ring').style.strokeDashoffset = 276.5 * (1 - left / S.durationMs);
    }
    requestAnimationFrame(tick);
  }

  function primary() {
    if (host.state().phase === 'question') host.transition('next');
    else advanceVote();
  }

  function initHost(options) {
    host = options;
    const { $, transition } = host;
    document.querySelector('.qtext').setAttribute('aria-label', host.t('voteLead'));
    $('skip').onclick = () => transition('next');
    $('next').onclick = advanceVote;
    tick();
  }

  function finalNote({ players }) {
    const count = Math.max(0, ...players.map(player => player.timesPicked));
    const names = players.filter(player => player.timesPicked === count).map(player => player.name).join(', ');
    return count ? host.t('mostPicked', { names, count }) : '';
  }

  let pendingVote = null;
  let optionsKey = '';

  function playerDot(color) {
    const dot = document.createElement('span');
    dot.className = 'dot';
    dot.style.setProperty('--player', color);
    return dot;
  }

  function renderPhone(state, connected) {
    const { $ } = phone;
    const me = state.players.find(player => player.id === state.selfId);
    if (pendingVote && (state.phase !== 'question' || pendingVote.round !== state.round || me.voted)) pendingVote = null;
    if (state.phase === 'question') {
      $('round').textContent = `Раунд ${state.round} / ${state.totalRounds}`;
      $('prompt').textContent = state.question + '?';
      const options = JSON.stringify(state.players.map(({ id, name, color }) => [id, name, color]));
      if (options !== optionsKey) {
        optionsKey = options;
        $('choices').replaceChildren(...state.players.map(player => {
          const button = document.createElement('button');
          button.append(playerDot(player.color), player.name);
          button.dataset.target = player.id;
          button.style.setProperty('--player', player.color);
          if (player.id === me.id) {
            const tag = document.createElement('small');
            tag.textContent = 'ты';
            button.append(' ', tag);
          }
          return button;
        }));
      }
      $('voted').hidden = !me.voted;
      $('voteRule').hidden = me.voted || state.round !== 1;
      $('choices').hidden = me.voted;
      for (const button of $('choices').children) button.disabled = !connected || !!pendingVote;
    } else {
      $('resultRound').textContent = `Раунд ${state.round} / ${state.totalRounds}`;
      const names = state.results.winners.map(id => state.players.find(player => player.id === id)?.name || 'Игрок вышел');
      $('winners').textContent = names.length ? `Больше всего голосов: ${names.join(', ')}` : 'Никто не проголосовал';
      $('gained').textContent = '+' + (state.results.gained[me.id] ?? 0);
      $('roundTotal').textContent = `Всего очков: ${me.score}`;
    }
  }

  function leavePhone() { pendingVote = null; }

  async function vote(event) {
    const { $, post, render } = phone;
    const target = event.target.closest('button')?.dataset.target;
    const state = phone.state();
    if (!target || !phone.connected() || pendingVote || state?.phase !== 'question') return;
    const choice = { target, round:state.round };
    pendingVote = choice;
    $('error').textContent = '';
    render();
    try {
      await post('vote', choice);
    } catch (error) {
      if (pendingVote !== choice) return;
      pendingVote = null;
      $('error').textContent = error instanceof TypeError ? 'Нет связи с сервером. Попробуй ещё раз.' : error.message;
      render();
    }
  }

  function initPhone(options) {
    phone = options;
    phone.$('choices').onclick = vote;
  }

  return { tile, hostScreen, phoneScreen, t, hostText, phoneText, screen: state => state.phase, initHost, renderHost, primary, finalNote, initPhone, renderPhone, leavePhone };
})();
