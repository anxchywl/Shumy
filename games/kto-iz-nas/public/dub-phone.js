// запись с микрофона, включается настройкой dubMic
const DubVoicePhone = (() => {
  const phoneScreen = `
<section id="dub" hidden>
  <div class="sketch-top"><span class="eyebrow" id="dubEyebrow"></span><span id="dubClock"></span></div>
  <h1 id="dubHeading" tabindex="-1"></h1>
  <p class="muted" id="dubLead" role="status"></p>
  <div id="dubStage" hidden></div>
  <div class="dub-sound" id="dubSound" hidden>
    <label class="dub-check"><input type="checkbox" id="dubPhoneSound"> <span data-dub="phoneSound">Звук на этом телефоне</span></label>
    <label class="dub-check" id="dubMuteMineRow" hidden><input type="checkbox" id="dubMuteMine"> <span data-dub="muteMine">Без моей реплики</span></label>
  </div>
  <div class="dub-cue" id="dubCue" hidden>
    <strong id="dubRole"></strong><p class="dub-cue-text" id="dubCueText"></p><p class="muted" id="dubSuggested"></p><p id="dubLimit"></p>
  </div>
  <div class="dub-panel" id="dubIdle" hidden>
    <p class="dub-small" data-dub="micNote"></p>
    <button type="button" id="dubRecord" data-dub="record">Записать</button>
    <div class="dub-row"><button type="button" class="dub-to-text dub-quiet" data-dub="useText">Написать текстом</button><button type="button" class="dub-do-skip dub-quiet" data-dub="skip">Пропустить</button></div>
  </div>
  <div class="dub-panel" id="dubRecording" hidden>
    <p class="dub-live"><span class="dub-live-mark" aria-hidden="true"></span><strong data-dub="recording">Идёт запись</strong></p>
    <p id="dubRecordingLeft" role="timer"></p><div class="dub-meter" aria-hidden="true"><span id="dubMeter"></span></div>
    <button type="button" id="dubStop" data-dub="stop">Остановить</button>
  </div>
  <div class="dub-panel" id="dubPreview" hidden>
    <strong data-dub="previewTitle">Послушай дубль</strong><p class="muted" data-dub="previewNote">Его пока слышишь только ты.</p>
    <audio controls id="dubAudio"></audio><button type="button" id="dubSubmit" data-dub="submit">Отправить</button>
    <button type="button" class="dub-quiet" id="dubAgain" data-dub="again">Записать заново</button>
  </div>
  <form class="dub-panel" id="dubTextForm" hidden>
    <label for="dubTextInput" data-dub="textLabel">Твоя реплика текстом</label><p class="muted" data-dub="textNote">До 80 знаков.</p>
    <input id="dubTextInput" maxlength="80" autocomplete="off" required><button type="submit" data-dub="sendText">Отправить текст</button>
    <button type="button" class="dub-quiet" id="dubBackToVoice" data-dub="backToVoice">Назад к записи</button>
    <button type="button" class="dub-do-skip dub-quiet" data-dub="skip">Пропустить</button>
  </form>
  <div class="dub-panel" id="dubProblem" hidden><p id="dubProblemText" role="alert"></p>
    <button type="button" id="dubRetryMic" data-dub="tryAgain">Попробовать ещё раз</button>
    <button type="button" class="dub-to-text dub-quiet" data-dub="useText">Написать текстом</button><button type="button" class="dub-do-skip dub-quiet" data-dub="skip">Пропустить</button>
  </div>
  <p id="dubLocalError" role="alert"></p><p class="dub-busy" id="dubBusy" role="status" hidden></p>
  <div class="card" id="dubDone" role="status" hidden><strong id="dubDoneTitle"></strong><p id="dubDoneLead"></p><button type="button" id="dubRetake" data-dub="retake">Перезаписать</button></div>
  <div class="choices" id="dubVotes" hidden></div><ul class="dub-results" id="dubResult" hidden></ul>
</section>`;

  let $, room, pid, locale, t, stage, sound;
  const clock = Dub.playClock();
  let state = null;
  let connected = false;
  let local = fresh('');
  let deadlineAt = 0;
  let pending = '';
  let shownLayout = '';
  let votesKey = '';
  let phoneSound = false;

  function fresh(key) {
    return { key, mode: 'idle', problem: '', error: '', blob: null, url: '', actionId: '', stream: null, recorder: null, startedAt: 0, limitMs: 0, stopTimer: 0, textMode: false };
  }
  const uuid = () => crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
  const draft = {
    get: () => { try { return sessionStorage.getItem('dub.draft'); } catch { return null; } },
    set: key => { try { key ? sessionStorage.setItem('dub.draft', key) : sessionStorage.removeItem('dub.draft'); } catch {} },
  };

  function release(session) {
    clearTimeout(session.stopTimer);
    if (session.recorder) {
      session.recorder.onstop = null;
      try { session.recorder.stop(); } catch {}
    }
    session.stream?.getTracks().forEach(track => track.stop());
    if (session.url) URL.revokeObjectURL(session.url);
    draft.set('');
  }

  async function act(action, body) {
    try {
      const response = await fetch('./api/' + action, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(8000),
        body: JSON.stringify({ room, pid, round: state.dub.id, v: state.dub.version, ...body }),
      });
      const result = await response.json();
      return response.ok ? result : { error: result.error || t('sendFailed'), stale: result.stale };
    } catch {
      return { error: t('sendFailed'), offline: true };
    }
  }

  function fail(session, problem) {
    if (local !== session) return;
    session.mode = 'problem';
    session.problem = problem;
    paint();
  }

  async function startRecording() {
    const session = local;
    const limitMs = state.dubMine.limitMs;
    session.error = '';
    if (!window.isSecureContext) return fail(session, 'insecure');
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return fail(session, 'unsupported');
    session.mode = 'asking';
    paint();
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
      const problem = ['NotAllowedError', 'SecurityError'].includes(error.name) ? 'denied'
        : ['NotFoundError', 'OverconstrainedError'].includes(error.name) ? 'nomic'
        : ['NotReadableError', 'AbortError'].includes(error.name) ? 'busy' : 'micFailed';
      return fail(session, problem);
    }
    if (local !== session || session.mode !== 'asking') return stream.getTracks().forEach(track => track.stop());
    let recorder;
    try {
      recorder = new MediaRecorder(stream);
    } catch {
      stream.getTracks().forEach(track => track.stop());
      return fail(session, 'unsupported');
    }
    const chunks = [];
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    recorder.onstop = () => finalize(session, chunks, recorder.mimeType);
    // a revoked permission ends the track, what was captured so far is still finalized
    stream.getAudioTracks()[0].onended = () => { if (recorder.state === 'recording') recorder.stop(); };
    Object.assign(session, { stream, recorder, limitMs, startedAt: performance.now(), mode: 'recording' });
    recorder.start();
    session.stopTimer = setTimeout(stopRecording, limitMs);
    paint();
  }

  function stopRecording() {
    if (local.recorder?.state !== 'recording') return;
    local.mode = 'processing';
    local.recorder.stop();
    paint();
  }

  async function finalize(session, chunks, type) {
    clearTimeout(session.stopTimer);
    session.stream?.getTracks().forEach(track => track.stop());
    session.stream = session.recorder = null;
    if (local !== session) return;
    session.mode = 'processing';
    paint();
    try {
      const recorded = new Blob(chunks, { type });
      if (!recorded.size) throw new Error('empty');
      const wav = Dub.encodeWav(await sound.decode(await recorded.arrayBuffer()), session.limitMs);
      if (wav.size < 44 + 16000 * 2 * .2) throw new Error('empty');
      if (local !== session) return;
      Object.assign(session, { blob: wav, url: URL.createObjectURL(wav), mode: 'preview', actionId: '' });
      draft.set(session.key);
    } catch {
      return fail(session, 'notSaved');
    }
    paint();
  }

  function discardTake() {
    if (local.url) URL.revokeObjectURL(local.url);
    Object.assign(local, { blob: null, url: '', mode: 'idle', error: '' });
    draft.set('');
    paint();
  }

  // the same actionId goes with every retry, so the server records the take once
  async function submitTake() {
    const session = local;
    if (session.mode !== 'preview' || !connected) return;
    session.mode = 'sending';
    session.error = '';
    session.actionId ||= uuid();
    paint();
    const query = new URLSearchParams({ room, slot: state.dubMine.slot, round: state.dub.id, v: state.dub.version, actionId: session.actionId });
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const response = await fetch('./api/dubTake?' + query, {
          method: 'POST', headers: { 'Content-Type': 'audio/wav', 'X-Shumy-Pid': pid }, body: session.blob, signal: AbortSignal.timeout(15000),
        });
        const result = await response.json();
        if (local !== session) return;
        if (response.ok) {
          session.mode = 'sent';
          draft.set('');
        } else {
          session.actionId = '';
          session.error = result.error || t('sendFailed');
          if (result.retry) return discardAfterReject(session);
          session.mode = 'preview';
        }
        return paint();
      } catch {
        if (local !== session) return;
        await new Promise(resolve => setTimeout(resolve, 800 * (attempt + 1)));
        if (local !== session) return;
      }
    }
    session.mode = 'preview';
    session.error = t('sendFailed');
    paint();
  }

  function discardAfterReject(session) {
    const { error } = session;
    discardTake();
    local.error = error;
    paint();
  }

  async function sendText(event) {
    event.preventDefault();
    const session = local;
    const value = $('dubTextInput').value.trim();
    if (!value || pending || !connected) return;
    session.actionId ||= uuid();
    pending = 'text';
    session.error = '';
    paint();
    const result = await act('dubText', { slot: state.dubMine.slot, text: value, actionId: session.actionId });
    pending = '';
    if (local !== session) return paint();
    if (result.ok) session.mode = 'sent';
    else {
      if (!result.offline) session.actionId = '';
      session.error = result.error;
    }
    paint();
  }

  async function skip() {
    const session = local;
    if (pending || !connected) return;
    release(session);
    Object.assign(session, { blob: null, url: '', stream: null, recorder: null, mode: 'idle' });
    session.actionId ||= uuid();
    pending = 'skip';
    paint();
    const result = await act('dubSkip', { slot: state.dubMine.slot, actionId: session.actionId });
    pending = '';
    if (local === session && !result.ok) {
      if (!result.offline) session.actionId = '';
      session.error = result.error;
    }
    paint();
  }

  async function retake() {
    if (pending || !connected) return;
    pending = 'retake';
    paint();
    const result = await act('dubRetake', {});
    pending = '';
    if (!result.ok) $('error').textContent = result.error;
    paint();
  }

  let voteAction = '';
  async function vote(target) {
    if (pending || !connected) return;
    pending = 'vote';
    voteAction = uuid();
    $('error').textContent = '';
    paint();
    const result = await act('dubVote', { target, actionId: voteAction });
    pending = '';
    if (!result.ok) $('error').textContent = result.error;
    paint();
  }

  function paint() {
    if (!state?.dub) return;
    const dub = state.dub;
    const mine = state.dubMine ?? { audience: true };
    const scene = dub.scene;
    const role = mine.slot ? Dub.pick(scene.slots[mine.index].role, locale) : '';
    const current = dub.slots[dub.active];
    const show = { clock: false, stage: false, sound: false, cue: false, panel: '', busy: '', done: null, votes: false, result: false };
    let heading = Dub.pick(scene.title, locale);
    let lead = '';

    if (state.selfActive === false) {
      heading = t('otherDevice');
      lead = t('otherDeviceLead');
    } else if (dub.phase === 'intro') {
      lead = mine.audience ? t('audienceIntro') : `${t('yourRole', { role })}. ${t('roleLead')}`;
      show.busy = t('waitingStart');
    } else if (dub.phase === 'record') {
      const done = dub.slots.filter(slot => slot.status === 'ready' || slot.status === 'skipped').length;
      const voiced = dub.slots.filter(slot => slot.status !== 'caption').length;
      const waiting = dub.handoff || !current ? t('queueSoon')
        : mine.ahead > 1 ? t('queueLead', { name: current.ownerName, ahead: mine.ahead })
        : t('queueNext', { name: current.ownerName });
      if (mine.audience) {
        heading = t('audienceTitle');
        lead = `${t('audienceLead')} ${current && !dub.handoff ? t('recordingNow', { name: current.ownerName }) + '. ' : ''}${t('recordProgress', { done, total: voiced })}`;
      } else if (mine.status === 'pending') {
        heading = t('waitingStart');
        lead = waiting;
      } else if (mine.status === 'open') {
        heading = t('yourTurn');
        show.cue = show.clock = true;
        if (local.mode === 'asking') show.busy = t('asking');
        else if (local.mode === 'processing') show.busy = t('processing');
        else if (local.mode === 'sending' || pending === 'skip' || pending === 'text') show.busy = t('sending');
        else if (local.mode === 'sent') show.done = mine.accepted === 'text' || local.textMode ? 'text' : 'voice';
        else show.panel = local.textMode && local.mode !== 'recording' && local.mode !== 'preview' ? 'text' : local.mode;
      } else {
        show.done = mine.status === 'skipped' ? 'skip' : mine.accepted;
        heading = role;
        lead = current && !dub.handoff && current.id !== mine.slot ? `${t('recordingNow', { name: current.ownerName })}. ${t('recordProgress', { done, total: voiced })}` : t('recordProgress', { done, total: voiced });
      }
    } else if (dub.phase === 'review') {
      heading = t('reviewPhone');
      lead = t('reviewPhoneLead');
    } else {
      show.stage = show.sound = true;
      if (dub.phase === 'play') {
        heading = t('watchPhone');
        lead = t('watchLead');
      } else if (dub.phase === 'vote') {
        heading = t('votePhone');
        lead = mine.vote === undefined ? t('votePhoneLead') : mine.vote === null ? t('abstainSent') : `${t('voteSent')}. ${t('votePhoneLead')}`;
        show.votes = show.clock = true;
      } else {
        heading = t('resultPhone');
        lead = t('resultLead');
        show.result = true;
      }
    }

    $('dubEyebrow').textContent = `${t('game')} · ${Dub.pick(scene.title, locale)}`;
    $('dubHeading').textContent = heading;
    $('dubLead').textContent = lead;
    $('dubLead').hidden = !lead;
    $('dubClock').hidden = !show.clock;
    $('dubStage').hidden = !show.stage;
    $('dubSound').hidden = !show.sound;
    const myLine = dub.lines?.find(line => line.slot === mine.slot);
    $('dubMuteMineRow').hidden = !phoneSound || myLine?.kind !== 'voice';

    $('dubCue').hidden = !show.cue;
    if (show.cue) {
      $('dubRole').textContent = role;
      $('dubCueText').textContent = Dub.pick(mine.cue, locale);
      $('dubSuggested').textContent = mine.line ? t('suggested', { line: Dub.pick(mine.line, locale) }) : '';
      $('dubLimit').textContent = t('limit', { seconds: (mine.limitMs / 1000).toFixed(1).replace('.0', '') });
    }

    const panels = { idle: 'dubIdle', recording: 'dubRecording', preview: 'dubPreview', text: 'dubTextForm', problem: 'dubProblem' };
    for (const [name, id] of Object.entries(panels)) $(id).hidden = show.panel !== name;
    const retaking = Boolean(mine.accepted);
    for (const button of document.querySelectorAll('.dub-do-skip')) button.textContent = retaking ? t('keepTake') : t('skip');
    for (const button of document.querySelectorAll('#dub button')) button.disabled = !connected || Boolean(pending);
    if (show.panel === 'idle') $('dubRecord').hidden = (mine.attemptsLeft ?? 1) <= 0;
    if (show.panel === 'preview' && $('dubAudio').dataset.url !== local.url) {
      $('dubAudio').dataset.url = local.url;
      $('dubAudio').src = local.url;
    }
    if (show.panel === 'problem') {
      $('dubProblemText').textContent = t(local.problem);
      $('dubRetryMic').hidden = !['busy', 'micFailed', 'notSaved', 'draftLost'].includes(local.problem);
    }
    $('dubLocalError').textContent = show.panel ? local.error : '';
    $('dubBusy').hidden = !show.busy;
    $('dubBusy').textContent = show.busy;

    $('dubDone').hidden = !show.done;
    if (show.done) {
      $('dubDoneTitle').textContent = t({ voice: 'acceptedVoice', text: 'acceptedText', skip: 'acceptedSkip' }[show.done]);
      $('dubDoneLead').textContent = show.done === 'skip' ? t('skippedLead') : mine.canRetake ? t('retakeNote') : t('acceptedLead');
      $('dubRetake').hidden = !mine.canRetake;
    }

    $('dubVotes').hidden = !show.votes;
    if (show.votes) paintVotes(dub, mine);
    $('dubResult').hidden = !show.result;
    if (show.result) paintResult(dub);

    // focus must not stay on a control that has just been hidden
    const layout = `${dub.id}:${dub.phase}:${show.panel}:${show.busy}:${show.done}`;
    if (layout !== shownLayout) {
      shownLayout = layout;
      const active = document.activeElement;
      if (active && active !== document.body && $('dub').contains(active) && active.offsetParent === null) {
        (show.panel === 'recording' ? $('dubStop') : show.panel === 'text' ? $('dubTextInput') : $('dubHeading')).focus();
      }
    }
  }

  function lineLabel(dub, line) {
    const role = Dub.pick(dub.scene.slots.find(slot => slot.id === line.slot).role, locale);
    return t('playerLine', { role, name: line.by });
  }

  function paintVotes(dub, mine) {
    const key = JSON.stringify([dub.id, dub.votable, dub.lines.map(line => [line.kind, line.text]), mine.vote ?? 'none', mine.slot]);
    if (key !== votesKey) {
      votesKey = key;
      const options = dub.lines.filter(line => dub.votable.includes(line.slot)).map(line => {
        const button = document.createElement('button');
        const own = line.slot === mine.slot;
        button.type = 'button';
        button.dataset.vote = line.slot;
        button.dataset.own = own;
        button.setAttribute('aria-pressed', String(mine.vote === line.slot));
        const label = document.createElement('span');
        label.textContent = lineLabel(dub, line) + (line.kind === 'text' ? `: «${line.text}»` : '');
        button.append(label);
        if (own) {
          const tag = document.createElement('small');
          tag.textContent = t('voteOwn');
          button.append(' ', tag);
        }
        return button;
      });
      const none = document.createElement('button');
      none.type = 'button';
      none.className = 'dub-quiet';
      none.dataset.vote = '';
      none.setAttribute('aria-pressed', String(mine.vote === null));
      none.textContent = t('noVote');
      $('dubVotes').replaceChildren(...options, none);
    }
    for (const button of $('dubVotes').children) button.disabled = !connected || Boolean(pending) || button.dataset.own === 'true';
  }

  function paintResult(dub) {
    const { result } = dub;
    const items = [];
    const add = (title, body) => {
      const item = document.createElement('li');
      const strong = document.createElement('strong');
      strong.textContent = title;
      item.append(strong, body ? ' ' + body : '');
      items.push(item);
    };
    if (!dub.votable.length || dub.votable.length < 2) add(t('resultNoVote'));
    else if (!result.winners.length) add(t('resultNone'));
    else {
      const names = result.winners.map(id => dub.lines.find(line => line.slot === id)).filter(Boolean).map(line => lineLabel(dub, line));
      add(`${t(result.winners.length > 1 ? 'resultTie' : 'resultWinner')}:`, `${names.join(', ')} (${t('votes', { count: result.counts[result.winners[0]] })})`);
    }
    $('dubResult').replaceChildren(...items);
  }

  async function syncSound(restart) {
    const dub = state?.dub;
    if (!phoneSound || !dub?.lines) return sound.stop();
    await Promise.all(dub.lines.filter(line => line.kind === 'voice').map(line => sound.load(line.take)));
    const position = clock.position();
    if (state?.dub !== dub || position === null || position > dub.scene.durationMs) return;
    if (restart) sound.schedule(dub.scene, dub.lines, position, $('dubMuteMine').checked ? state.dubMine?.slot : null);
  }

  function tick() {
    const dub = state?.dub;
    if (dub) {
      const left = Math.max(0, deadlineAt - performance.now());
      if (!$('dubClock').hidden) $('dubClock').textContent = t('timeLeft', { time: Dub.clockText(left) });
      if (local.mode === 'recording') {
        const elapsed = performance.now() - local.startedAt;
        $('dubRecordingLeft').textContent = t('recordingLeft', { seconds: Math.max(0, Math.ceil((local.limitMs - elapsed) / 1000)) });
        $('dubMeter').style.width = `${Math.min(100, elapsed / local.limitMs * 100)}%`;
      }
      if (dub.lines) {
        const position = clock.position();
        if (position !== null && position >= 0 && position <= dub.scene.durationMs) stage.play(position, dub.lines);
        else {
          stage.rest();
          stage.showAt(position !== null && position > dub.scene.durationMs ? dub.scene.durationMs : 0);
        }
      }
    }
    requestAnimationFrame(tick);
  }

  function render(nextState, isConnected) {
    state = nextState;
    connected = isConnected;
    const dub = state.dub;
    if (!dub) return;
    const mine = state.dubMine;
    deadlineAt = performance.now() + dub.deadlineInMs;
    const key = `${dub.id}:${mine?.slot ?? ''}`;
    const open = dub.phase === 'record' && mine?.status === 'open' && state.selfActive !== false;
    if (local.key !== key || !open) {
      const lostDraft = open && draft.get() === key;
      release(local);
      local = fresh(key);
      $('dubTextInput').value = '';
      if (lostDraft) Object.assign(local, { mode: 'problem', problem: 'draftLost' });
    }
    stage.setScene(dub.scene);
    if (clock.sync(dub.playback)) syncSound(true);
    paint();
  }

  function init(options) {
    ({ $, room, pid, locale } = options);
    t = Dub.strings(locale);
    stage = Dub.stage($('dubStage'), locale);
    sound = Dub.audio(room, pid);
    for (const element of document.querySelectorAll('[data-dub]')) element.textContent = t(element.dataset.dub);
    $('dubRecord').onclick = startRecording;
    $('dubRetryMic').onclick = () => { local.mode = 'idle'; local.textMode = false; startRecording(); };
    $('dubStop').onclick = stopRecording;
    $('dubAgain').onclick = discardTake;
    $('dubSubmit').onclick = submitTake;
    $('dubTextForm').onsubmit = sendText;
    $('dubBackToVoice').onclick = () => { local.textMode = false; local.mode = 'idle'; local.error = ''; paint(); $('dubRecord').focus(); };
    $('dubRetake').onclick = retake;
    $('dub').addEventListener('click', event => {
      if (event.target.closest('.dub-to-text')) {
        local.textMode = true;
        local.mode = 'idle';
        local.error = '';
        paint();
        $('dubTextInput').focus();
      } else if (event.target.closest('.dub-do-skip')) skip();
      const choice = event.target.closest('[data-vote]');
      if (choice) vote(choice.dataset.vote || null);
    });
    $('dubPhoneSound').onchange = async event => {
      phoneSound = event.target.checked;
      $('error').textContent = '';
      if (phoneSound && !await sound.unlock()) {
        phoneSound = event.target.checked = false;
        $('error').textContent = t('phoneSoundBlocked');
      }
      paint();
      syncSound(true);
    };
    $('dubMuteMine').onchange = () => syncSound(true);
    requestAnimationFrame(tick);
  }

  return { phoneScreen, t: (language, key) => Dub.strings(language)(key), initPhone: init, renderPhone: render, leavePhone: () => { release(local); local = fresh(''); sound?.stop(); } };
})();

// дубляж текстом: телефон пишет реплику, выбирает за команду и голосует
const DubTextPhone = (() => {
  const phoneScreen = `
<section id="dubline" hidden>
  <p class="dubline-head"><span id="dublineStep"></span><span id="dublineClock" role="timer"></span></p>
  <h1 id="dublineHeading"></h1>
  <p id="dublineLead"></p>
  <form id="dublineForm" hidden novalidate>
    <textarea id="dublineText" maxlength="60" rows="2" autocomplete="off" enterkeyhint="done" aria-describedby="dublineCount"></textarea>
    <p class="dubline-row"><span id="dublineNote" role="alert"></span><span id="dublineCount"></span></p>
    <div class="dubline-actions"><button type="button" class="dubline-quiet" id="dublineHint"></button><button id="dublineReady"></button></div>
  </form>
  <div id="dublineGuess" role="group" hidden></div>
  <div id="dublineOptions" hidden></div>
  <div id="dublineTone" role="group" hidden></div>
  <button type="button" id="dublineMark" hidden></button>
  <p id="dublineTrouble" role="alert"></p>
  <div id="dublineFace" aria-hidden="true" hidden></div>
</section>`;

  const copy = {
    ru: {
      scene: 'Сцена {number} из {total}', team: 'Команда {number}', asks: '{role}: «{line}»', field: 'Твоя реплика', hint: 'Подсказка', ready: 'Готово', edit: 'Исправить',
      sent: 'Принято. Ждём остальных', sending: 'Отправляем…', finishIt: 'Допиши фразу, иначе она не пойдёт на ТВ', start: 'Можно начать так: «{text}»', guess: 'Сколько голосов соберёт твоя версия?', guessTeam: 'Сколько голосов соберёт версия команды?', guessed: 'Прогноз: {value}',  saved: 'Успеешь исправить до конца времени',
      pick: 'Выбери реплику команды', block: 'Не для ТВ', blockSure: 'Убрать?', tone: 'Каким голосом читать?', important: 'Важным', sleepy: 'Сонным', noPick: 'Команды выбирают', noPickLead: 'Тебе выбирать не из чего. Скоро премьера на ТВ.',
      version: 'Версия {number} из {total}', watch: 'Смотри и слушай ТВ', remember: 'Запомнить', remembered: 'Отмечено', rememberNote: 'Отметка видна только тебе',
      vote: 'Какая лучше?', own: 'твоя', ownTeam: 'вашей команды', marked: 'отметка', replay: 'Победитель на ТВ', replayLead: 'Смотрим ещё раз',
      quote: '«{text}»', wonTitle: 'Твоя версия победила', lineTitle: 'Твоя версия', wonTeam: 'Победила версия команды', lineTeam: 'Версия команды', noLineTeam: 'Версии команды не было', tie: 'Ничья, победа общая', noLine: 'Твоей версии не было', watched: 'Автор на ТВ', gone: 'Реплика скрыта',
      place: '{place}-е место', noPlace: 'Без очков', guest: 'Сыграешь в следующей партии', chorus: 'Читай вслух', inBest: 'Это твоя реплика', endLead: 'Ведущий решает, что дальше',
      seat: 'Места заняты, ты голосуешь', seatLead: 'Скоро премьера на ТВ', paused: 'ТВ отключился', pausedLead: 'Продолжим, когда экран вернётся. Твой текст сохранён.',
      other: 'Игра открыта в другом месте', otherLead: 'Продолжай там или обнови эту страницу', offline: 'Нет связи, пробуем ещё раз',
      rude: 'Эту не покажем, напиши другую', empty: 'Напиши реплику', late: 'Этот шаг уже закончился', failed: 'Не получилось, попробуй ещё раз',
      votes: { one: '{count} голос', few: '{count} голоса', many: '{count} голосов' }, points: { one: 'Всего {count} очко', few: 'Всего {count} очка', many: 'Всего {count} очков' },
    },
    en: {
      scene: 'Scene {number} of {total}', team: 'Team {number}', asks: '{role}: “{line}”', field: 'Your line', hint: 'Hint', ready: 'Done', edit: 'Edit',
      sent: 'Got it. Waiting for the others', sending: 'Sending…', finishIt: 'Finish the line or it won’t be on TV', start: 'You could start with “{text}”', guess: 'How many votes will your version get?', guessTeam: 'How many votes will your team’s version get?', guessed: 'Your guess: {value}',  saved: 'You can still change it until time is up',
      pick: 'Pick your team’s line', block: 'Not for TV', blockSure: 'Remove?', tone: 'Which voice reads it?', important: 'Important', sleepy: 'Sleepy', noPick: 'Teams are choosing', noPickLead: 'Nothing for you to pick. The premiere is coming up on TV.',
      version: 'Version {number} of {total}', watch: 'Watch and listen to the TV', remember: 'Remember this', remembered: 'Remembered', rememberNote: 'Only you can see this mark',
      vote: 'Which is best?', own: 'yours', ownTeam: 'your team’s', marked: 'marked', replay: 'The winner is on TV', replayLead: 'Watching it again',
      quote: '“{text}”', wonTitle: 'Your version wins', lineTitle: 'Your version', wonTeam: 'Your team’s version wins', lineTeam: 'Your team’s version', noLineTeam: 'Your team had no version', tie: 'A tie, a shared win', noLine: 'You had no version', watched: 'The author is on TV', gone: 'The line is hidden',
      place: 'Place {place}', noPlace: 'No points', guest: 'You play in the next game', chorus: 'Read it aloud', inBest: 'This line is yours', endLead: 'The host decides what’s next',
      seat: 'Seats are taken, you vote', seatLead: 'The premiere is coming up on TV', paused: 'The TV went offline', pausedLead: 'We continue when the screen is back. Your text is saved.',
      other: 'The game is open elsewhere', otherLead: 'Continue there or reload this page', offline: 'No connection, trying again',
      rude: 'We won’t show this one, write another', empty: 'Write a line', late: 'This step is already over', failed: 'That didn’t work, try again',
      votes: { one: '{count} vote', other: '{count} votes' }, points: { one: '{count} point in total', other: '{count} points in total' },
    },
    kk: {
      scene: '{number}-көрініс, барлығы {total}', team: '{number}-команда', asks: '{role}: «{line}»', field: 'Сенің репликаң', hint: 'Көмек', ready: 'Дайын', edit: 'Түзету',
      sent: 'Қабылданды. Қалғандарды күтеміз', sending: 'Жіберіп жатырмыз…', finishIt: 'Сөйлемді аяқта, әйтпесе экранға шықпайды', start: 'Былай бастауға болады: «{text}»', guess: 'Сенің нұсқаң неше дауыс жинайды?', guessTeam: 'Команда нұсқасы неше дауыс жинайды?', guessed: 'Болжамың: {value}',  saved: 'Уақыт біткенше түзетуге болады',
      pick: 'Команда репликасын таңда', block: 'Жасыру', blockSure: 'Алып тастау?', tone: 'Қандай дауыспен оқимыз?', important: 'Салтанатты', sleepy: 'Ұйқылы', noPick: 'Командалар таңдап жатыр', noPickLead: 'Саған таңдайтын реплика жоқ. Премьера жақында ТВ-да.',
      version: '{number}-нұсқа, барлығы {total}', watch: 'ТВ-ны көріп, тыңда', remember: 'Есте сақтау', remembered: 'Есте сақталды', rememberNote: 'Белгіні тек сен көресің',
      vote: 'Қайсысы жақсы?', own: 'сенікі', ownTeam: 'командаңыздікі', marked: 'белгі', replay: 'Жеңімпаз ТВ-да', replayLead: 'Тағы бір рет көреміз',
      quote: '«{text}»', wonTitle: 'Сенің нұсқаң жеңді', lineTitle: 'Сенің нұсқаң', wonTeam: 'Команда нұсқасы жеңді', lineTeam: 'Команда нұсқасы', noLineTeam: 'Команда нұсқасы болмады', tie: 'Тең түсті, жеңіс ортақ', noLine: 'Сенің нұсқаң болмады', watched: 'Авторы ТВ-да', gone: 'Реплика жасырылды',
      place: '{place}-орын', noPlace: 'Ұпайсыз', guest: 'Келесі ойында ойнайсың', chorus: 'Дауыстап оқы', inBest: 'Бұл сенің репликаң', endLead: 'Әрі қарай не болатынын жүргізуші шешеді',
      seat: 'Орын толды, сен дауыс бересің', seatLead: 'Премьера жақында ТВ-да', paused: 'ТВ өшіп қалды', pausedLead: 'Экран оралғанда жалғастырамыз. Мәтінің сақталды.',
      other: 'Ойын басқа жерде ашық', otherLead: 'Сонда жалғастыр немесе бетті жаңарт', offline: 'Байланыс жоқ, қайта көреміз',
      rude: 'Мұны көрсетпейміз, басқасын жаз', empty: 'Реплика жаз', late: 'Бұл қадам аяқталды', failed: 'Болмады, қайтадан көр',
      votes: { other: '{count} дауыс' }, points: { other: 'Барлығы {count} ұпай' },
    },
  };

  const LINE_MAX = 60;
  const TAP_GUARD_MS = 400;
  const DRAFT_MS = 350;
  let $, room, pid, locale;
  let state = null;
  let connected = false;
  let view = ''; // экран, на котором уже можно нажимать
  let guard = 0;
  let deadline = 0;
  let scene = '';
  let draft = null; // { text, ready } как видит человек, acked как видит сервер
  let acked = null;
  let sending = false;
  let timer = 0;
  let hintIndex = 0;
  let note = null; // { text, loud } под полем ввода
  let guess = null; // личный прогноз, серверу не уходит
  let local = {}; // нажатое, но ещё не подтверждённое снимком
  let sure = '';
  let sureTimer = 0;

  const t = (name, values = {}) => {
    const entry = copy[locale][name];
    const text = typeof entry === 'object' ? entry[new Intl.PluralRules(locale).select(values.count)] ?? entry.other : entry;
    return text.replace(/\{(\w+)\}/g, (_, field) => values[field]);
  };
  const say = value => value?.[locale] ?? value?.ru ?? '';
  const put = (element, text) => { if (element.textContent !== text) element.textContent = text; };
  const show = (element, text) => { element.hidden = !text; put(element, text ?? ''); };
  const writing = () => state?.dubMine?.seated && ['scene', 'write'].includes(state.dub?.phase);
  const plain = text => text.normalize('NFKC').toLowerCase().replaceAll('ё', 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const empty = text => !/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(text) || (state.dubMine.hints ?? []).some(hint => plain(say(hint)) === plain(text) && plain(text));

  async function act(action, body) {
    const { id: round, version: v } = state.dub;
    try {
      const response = await fetch('./api/' + action, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(6000),
        body: JSON.stringify({ room, pid, round, v, ...body }),
      });
      return await response.json();
    } catch {
      return { error: 'offline', code: 'offline' };
    }
  }

  // ---------- черновик ----------
  // один запрос за раз, следующий уносит самое свежее: старый текст не перезапишет новый
  async function sync() {
    clearTimeout(timer);
    timer = 0;
    if (sending || !writing() || !draft || (draft.text === acked.text && draft.ready === acked.ready)) return;
    const sent = { ...draft };
    const mine = scene;
    sending = true;
    const result = await act('dubWrite', sent);
    sending = false;
    if (scene !== mine || !draft) return sync();
    if (result.ok) {
      acked = sent;
      trouble('');
    } else if (['rude', 'empty'].includes(result.code)) {
      acked = { text: sent.text, ready: false };
      if (draft.text === sent.text) {
        draft.ready = false;
        note = { text: t(result.code), loud: true };
      }
      paint();
      $('dublineText').focus();
    } else {
      if (result.code === 'offline') trouble('offline');
      timer = setTimeout(sync, 1000);
      return;
    }
    paint();
    if (!timer) sync();
  }
  function typed() {
    draft.text = $('dublineText').value.replace(/\s*\n\s*/g, ' ');
    note = null;
    paint();
    clearTimeout(timer);
    timer = setTimeout(sync, DRAFT_MS);
  }
  function ready(event) {
    event.preventDefault();
    if (guard || !writing() || !draft) return;
    if (!draft.ready && empty(draft.text)) {
      note = { text: t(plain(draft.text) ? 'finishIt' : 'empty'), loud: true };
      paint();
      return $('dublineText').focus();
    }
    draft.ready = !draft.ready;
    note = null;
    paint();
    if (!draft.ready) $('dublineText').focus();
    else $('dublineText').blur();
    // двойное касание не должно тут же вернуть правку
    settle();
    sync();
  }
  function useHint() {
    if (guard || !draft || draft.ready) return;
    const { hints } = state.dubMine;
    const hint = say(hints[hintIndex++ % hints.length]);
    // свой текст не трогаем, подсказку показываем рядом
    if (draft.text.trim() && !empty(draft.text)) {
      note = { text: t('start', { text: hint }) };
      paint();
    } else {
      $('dublineText').value = hint.replace(/…$/, ' ').slice(0, LINE_MAX);
      typed();
    }
    $('dublineText').focus();
  }

  // ---------- касания ----------
  function trouble(name) { put($('dublineTrouble'), name && t(name)); }
  const accepted = () => acked.ready && acked.text === draft.text;
  function settle() {
    clearTimeout(guard);
    guard = setTimeout(() => { guard = 0; paint(); }, TAP_GUARD_MS);
  }
  async function tap(field, value, action, body) {
    if (guard || !connected) return;
    const at = view;
    const before = local[field];
    local[field] = value;
    trouble('');
    paint();
    const result = await act(action, body);
    if (view !== at || result.ok) return;
    if (local[field] === value) local[field] = before;
    trouble(copy[locale][result.code] && result.code !== 'choice' ? result.code : 'failed');
    paint();
  }
  function choose(event) {
    const button = event.target.closest('button');
    if (!button || guard || button.disabled) return;
    const { pick, block, tone, version } = button.dataset;
    if (pick) tap('choice', pick, 'dubPick', { line: pick });
    else if (tone) tap('tone', tone, 'dubPick', { tone });
    else if (version) tap('vote', version, 'dubChoose', { version });
    else if (block && sure !== block) {
      sure = block;
      clearTimeout(sureTimer);
      sureTimer = setTimeout(() => { sure = ''; paint(); }, 3000);
      settle();
      paint();
    } else if (block) {
      sure = '';
      tap('blocked', block, 'dubPick', { block });
    }
  }
  function predict(event) {
    const value = event.target.closest('button')?.dataset.guess;
    if (!value || guard || !draft?.ready) return;
    guess = { scene, value };
    paint();
  }
  function remember() {
    if (guard || state?.dub?.phase !== 'premiere') return;
    const on = !(local.mark ?? state.dubMine.remembered);
    tap('mark', on, 'dubRemember', { version: state.dub.show.id, on });
    settle();
  }

  // ---------- экран ----------
  function button(text, data, { pressed, disabled, note, number, quiet } = {}) {
    const element = document.createElement('button');
    element.type = 'button';
    Object.assign(element.dataset, data);
    if (pressed !== undefined) element.setAttribute('aria-pressed', String(pressed));
    element.disabled = Boolean(disabled || guard || !connected);
    if (quiet) element.className = 'dubline-quiet';
    if (number) element.append(Object.assign(document.createElement('b'), { textContent: number }));
    const label = Object.assign(document.createElement('span'), { textContent: text });
    if (note) label.append(' ', Object.assign(document.createElement('small'), { textContent: note }));
    element.append(label);
    return element;
  }
  function list(element, items) {
    const active = element.contains(document.activeElement) ? [...element.querySelectorAll('button')].indexOf(document.activeElement) : -1;
    const shape = items.map(item => item.outerHTML).join('');
    if (element.dataset.shape === shape) return;
    element.dataset.shape = shape;
    element.replaceChildren(...items);
    if (active >= 0) element.querySelectorAll('button')[active]?.focus();
  }

  function screen() {
    const { dub, dubMine: mine } = state;
    const { phase } = dub;
    if (state.selfActive === false) return { name: 'other', heading: t('other'), lead: t('otherLead') };
    if (dub.paused) return { name: 'paused', heading: t('paused'), lead: t('pausedLead') };
    if (['scene', 'write'].includes(phase)) {
      if (!mine.seated) return { name: 'seat', heading: t('seat'), lead: t('seatLead') };
      return { name: 'write', form: true, heading: say(dub.scene.gap.task), lead: draft?.ready ? t(accepted() ? 'sent' : 'sending') : t('asks', { role: say(dub.scene.line.role), line: say(dub.scene.line.text) }) };
    }
    if (phase === 'pick') return mine.options.length ? { name: 'pick', heading: t('pick') } : { name: 'nopick', heading: t('noPick'), lead: t('noPickLead') };
    if (phase === 'premiere') return { name: 'premiere', heading: t('version', dub.show), lead: t('watch'), mark: true };
    if (phase === 'vote') return { name: 'vote', heading: t('vote') };
    if (phase === 'replay') return { name: 'replay', heading: t(dub.show.tie ? 'tie' : 'replay'), lead: t('replayLead') };
    if (phase === 'author') {
      if (!mine.seated) return { name: 'author', heading: t('watched') };
      const voted = mine.line === null ? '' : `${t('quote', { text: mine.line })}\n${t('votes', { count: mine.votes })}. `;
      const hoped = mine.line !== null && guess?.scene === `${dub.id}:${dub.number}` ? `\n${t('guessed', guess)}` : '';
      const shared = mine.won && dub.result.winners.length > 1;
      const title = mine.dropped ? 'gone' : mine.line === null ? 'noLine' : mine.won ? 'wonTitle' : 'lineTitle';
      const team = { noLine: 'noLineTeam', wonTitle: 'wonTeam', lineTitle: 'lineTeam', gone: 'gone' }[title];
      return { name: 'author', heading: t(shared ? 'tie' : mine.team && !mine.mine ? team : title), lead: voted + t('points', { count: mine.points }) + hoped };
    }
    if (phase === 'chorus') return { name: 'chorus', big: true, heading: dub.final.best?.text ?? '', lead: t(mine.inBest ? 'inBest' : 'chorus') };
    return { name: 'final', heading: mine.place ? t('place', mine) : t(mine.seated ? 'noPlace' : 'guest'), lead: `${mine.place ? `${t('points', { count: mine.points })}. ` : ''}${t('endLead')}` };
  }

  function paint() {
    if (!state?.dub || !state.dubMine) return;
    const { dub, dubMine: mine } = state;
    const now = screen();
    const nextView = `${dub.id}:${dub.number}:${now.name}:${['write', 'paused'].includes(now.name) ? '' : dub.version}`;
    if (view !== nextView) {
      view = nextView;
      local = {};
      sure = '';
      trouble('');
      settle();
      scrollTo(0, 0);
    }
    const section = $('dubline');
    section.dataset.view = now.name;
    const me = state.players.find(({ id }) => id === state.selfId);
    $('dublineFace').hidden = !me || !['seat', 'nopick', 'replay', 'author', 'final', 'paused', 'other'].includes(now.name);
    if (me && $('dublineFace').dataset.owner !== me.id) {
      $('dublineFace').dataset.owner = me.id;
      $('dublineFace').innerHTML = AvatarArt.avatarSvg(me.avatar);
    }
    put($('dublineStep'), ['final', 'chorus'].includes(now.name) ? '' : mine.team ? `${t('scene', dub)} · ${t('team', mine.team)}` : t('scene', dub));
    put($('dublineHeading'), now.heading);
    show($('dublineLead'), now.lead);

    $('dublineForm').hidden = !now.form;
    if (now.form) {
      const field = $('dublineText');
      field.setAttribute('aria-label', t('field'));
      if (field.value !== draft.text) field.value = draft.text;
      field.readOnly = draft.ready;
      const bare = plain(draft.text) && empty(draft.text);
      const below = draft.ready ? { text: accepted() ? t('saved') : '' } : note ?? { text: bare ? t('finishIt') : '' };
      put($('dublineNote'), below.text);
      $('dublineNote').classList.toggle('is-calm', !below.loud);
      put($('dublineCount'), draft.ready ? '' : `${draft.text.length}/${LINE_MAX}`);
      put($('dublineHint'), t('hint'));
      $('dublineHint').hidden = draft.ready;
      put($('dublineReady'), t(draft.ready ? 'edit' : 'ready'));
      $('dublineReady').classList.toggle('dubline-quiet', draft.ready);
      // серая кнопка нажимается и объясняет, чего не хватает
      $('dublineReady').disabled = Boolean(guard);
      $('dublineReady').setAttribute('aria-disabled', String(!draft.ready && empty(draft.text)));
    }
    $('dublineGuess').hidden = !now.form || !draft.ready;
    if (!$('dublineGuess').hidden) {
      const value = guess?.scene === scene ? guess.value : null;
      const label = Object.assign(document.createElement('p'), { textContent: t(mine.team ? 'guessTeam' : 'guess') });
      $('dublineGuess').setAttribute('aria-label', label.textContent);
      list($('dublineGuess'), [label, ...['0', '1', '2', '3+'].map(option => button(option, { guess: option }, { pressed: value === option }))]);
    }

    const picking = now.name === 'pick';
    $('dublineOptions').hidden = !picking && now.name !== 'vote';
    if (picking) {
      const choice = local.choice ?? mine.choice;
      list($('dublineOptions'), mine.options.filter(({ id }) => id !== local.blocked).map(({ id, text }) => {
        const row = document.createElement('div');
        row.append(button(text, { pick: id }, { pressed: choice === id }), button(t(sure === id ? 'blockSure' : 'block'), { block: id }, { quiet: true }));
        return row;
      }));
    } else if (now.name === 'vote') {
      const vote = local.vote ?? mine.vote;
      $('dublineOptions').dataset.count = dub.versions.length;
      list($('dublineOptions'), dub.versions.map(({ id, number, text }) => {
        const own = mine.closed.includes(id);
        const marked = mine.marks.includes(id);
        const item = button(text, { version: id }, { number, pressed: vote === id, disabled: own, note: own ? t(mine.team && mine.mine !== id ? 'ownTeam' : 'own') : marked ? t('marked') : '' });
        item.classList.toggle('is-marked', marked);
        return item;
      }));
    }
    $('dublineTone').hidden = !picking;
    if (picking) {
      const tone = local.tone ?? mine.tone;
      const label = Object.assign(document.createElement('p'), { textContent: t('tone') });
      $('dublineTone').setAttribute('aria-label', t('tone'));
      list($('dublineTone'), [label, ...['important', 'sleepy'].map(name => button(t(name), { tone: name }, { pressed: tone === name }))]);
    }
    $('dublineMark').hidden = !now.mark;
    if (now.mark) {
      const on = local.mark ?? mine.remembered;
      put($('dublineMark'), t(on ? 'remembered' : 'remember'));
      $('dublineMark').setAttribute('aria-pressed', String(on));
      $('dublineMark').disabled = Boolean(guard) || !connected;
      if (!$('dublineTrouble').textContent) put($('dublineTrouble'), t('rememberNote'));
    }
    $('dublineTrouble').classList.toggle('is-calm', Boolean(now.mark) && $('dublineTrouble').textContent === t('rememberNote'));
  }

  function renderPhone(next, isConnected) {
    state = next;
    connected = isConnected;
    const { dub, dubMine: mine } = state;
    if (!dub || !mine) return;
    deadline = performance.now() + dub.deadlineInMs;
    const nextScene = `${dub.id}:${dub.number}`;
    if (writing() && (scene !== nextScene || !draft)) {
      scene = nextScene;
      hintIndex = 0;
      draft = { text: mine.text, ready: mine.ready };
      note = null;
      acked = { ...draft };
    } else if (!writing()) draft = null;
    else if (!sending && !timer) {
      acked = { text: mine.text, ready: mine.ready };
      if (connected) sync();
    }
    paint();
  }

  function tick() {
    const dub = state?.dub;
    if (!dub) return;
    put($('dublineClock'), dub.deadlineInMs && dub.phase !== 'premiere' ? String(Math.max(0, Math.ceil((deadline - performance.now()) / 1000))) : '');
  }

  function leavePhone() {
    clearTimeout(timer);
    clearTimeout(guard);
    clearTimeout(sureTimer);
    timer = guard = 0;
    state = null;
    draft = note = guess = null;
    scene = view = sure = '';
  }

  function initPhone(options) {
    ({ $, room, pid, locale } = options);
    if (!copy[locale]) locale = 'ru';
    $('dublineForm').onsubmit = ready;
    $('dublineText').oninput = typed;
    $('dublineText').onkeydown = event => {
      if (event.key !== 'Enter' || event.isComposing) return;
      event.preventDefault();
      if (!draft?.ready) ready(event);
    };
    // экранные клавиатуры android не всегда называют enter по имени
    $('dublineText').onbeforeinput = event => {
      if (!['insertLineBreak', 'insertParagraph'].includes(event.inputType)) return;
      event.preventDefault();
      if (!draft?.ready) ready(event);
    };
    $('dublineGuess').onclick = predict;
    // в safari клавиатура меняет только видимую часть, media query её не замечает
    const fit = () => {
      const { height, scale } = window.visualViewport ?? { height: innerHeight, scale: 1 };
      document.documentElement.toggleAttribute('data-dubline-short', height * scale < 380);
    };
    (window.visualViewport ?? window).addEventListener('resize', fit);
    fit();
    $('dublineHint').onclick = useHint;
    $('dublineOptions').onclick = $('dublineTone').onclick = choose;
    $('dublineMark').onclick = remember;
    setInterval(tick, 250);
  }

  return { phoneScreen, initPhone, renderPhone, leavePhone };
})();

GameModes.dub = {
  phoneScreen: DubVoicePhone.phoneScreen + DubTextPhone.phoneScreen,
  t: DubVoicePhone.t,
  screen: state => state.dub?.kind === 'text' ? 'dubline' : 'dub',
  initPhone(options) {
    DubVoicePhone.initPhone(options);
    DubTextPhone.initPhone(options);
  },
  renderPhone(state, connected) {
    if (state.dub?.kind === 'text') return DubTextPhone.renderPhone(state, connected);
    DubVoicePhone.renderPhone(state, connected);
  },
  leavePhone() {
    DubVoicePhone.leavePhone();
    DubTextPhone.leavePhone();
  },
};
