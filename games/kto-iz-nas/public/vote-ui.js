GameModes.vote = (() => {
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

  return { t, hostText, phoneText, screen: state => state.phase, initHost, renderHost, primary, finalNote, initPhone, renderPhone, leavePhone };
})();
