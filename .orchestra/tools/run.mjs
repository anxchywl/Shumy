#!/usr/bin/env node
// оркестратор шума для codex: план → сборка → автоплейтест → ревью-панель → правки, пока не пройдёт планку
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const orchestra = path.resolve(here, '..');
const repo = path.resolve(orchestra, '..');
const gameDir = path.join(repo, 'games', 'kto-iz-nas');

const CODEX = process.env.CODEX_BIN || findCodex();
// модели по ролям: планирует и сводит самая сильная, код пишет быстрая, скриншоты смотрит визуальная
const MODEL = {
  plan: process.env.SHUMY_MODEL_PLAN || process.env.SHUMY_MODEL || 'gpt-6.2-sol',
  build: process.env.SHUMY_MODEL_BUILD || process.env.SHUMY_MODEL || 'gpt-6.2-sol',
  review: process.env.SHUMY_MODEL_REVIEW || process.env.SHUMY_MODEL || 'gpt-6.1-terra',
  code: process.env.SHUMY_MODEL_CODE || process.env.SHUMY_MODEL || 'gpt-6.2-sol',
  lead: process.env.SHUMY_MODEL_LEAD || process.env.SHUMY_MODEL || 'gpt-6.2-sol',
};
const EFFORT = {
  plan: process.env.SHUMY_EFFORT_PLAN || 'medium',
  build: process.env.SHUMY_EFFORT_BUILD || 'medium',
  review: process.env.SHUMY_EFFORT_REVIEW || 'low',
  lead: process.env.SHUMY_EFFORT_LEAD || 'medium',
};
const PARALLEL = Number(process.env.SHUMY_PARALLEL) || 3;
const ALL_MODES = ['vote', 'draw', 'dub', 'crowd', 'quiz', 'duel', 'fake', 'telephone', 'dictation', 'show', 'impostor', 'tower', 'monster'];
const SMOKE_MODES = ['vote', 'draw', 'quiz'];
const BOOLEAN_FLAGS = new Set(['commit', 'keep-going', 'flagship']);
const SCORE_KEYS = ['clarity', 'tv', 'phone', 'fun', 'pace', 'polish'];
const TARGETED_CHECKS_INSTRUCTION = 'В конце ответа добавь блок ```targeted-checks с JSON-массивом выполненных в этом раунде прицельных проверок. Для каждой укажи command (точная команда), exitCode (фактический код выхода) и result (краткий вывод с проверенными утверждениями или причиной падения). Если запусков не было, укажи [].';

const [command = 'help', ...rest] = process.argv.slice(2);
const args = parseArgs(rest);
const runId = `${stamp()}-${command}`;
const runDir = path.join(orchestra, 'runs', runId);

const commands = { audit, design, task, next, verify, help };

// ---------- команды ----------

function help() {
  console.log(`Оркестратор Шума для Codex

  node .orchestra/tools/run.mjs audit [--modes all|vote,draw] [--seconds 50]
      прогнать все игры ботами, собрать ревью по каждой и записать приоритетный BACKLOG.md

  node .orchestra/tools/run.mjs design telephone [--players 6]
      геймдизайнер пишет .orchestra/games/<режим>.md по коду и свежему плейтесту

  node .orchestra/tools/run.mjs task "что сделать" [--rounds 2] [--flagship] [--commit]
  node .orchestra/tools/run.mjs task --file путь/к/задаче.md
      план → сборка → проверка → правки до прохождения планки
      --flagship: все шесть оценок не ниже 4 и 4 раунда правок

  node .orchestra/tools/run.mjs next [--count 3] [--commit]
      взять верхние пункты из BACKLOG.md и выполнить их по очереди

  node .orchestra/tools/run.mjs verify [--modes quiz,duel]
      проверить текущие незакоммиченные изменения без сборки

Переменные: CODEX_BIN, SHUMY_MODEL (одна на все роли), SHUMY_MODEL_{PLAN,BUILD,REVIEW,CODE,LEAD}, SHUMY_EFFORT_{PLAN,BUILD,REVIEW,LEAD}, SHUMY_PARALLEL`);
}

async function audit() {
  const modes = pickModes(args.modes || 'all');
  status(`аудит: ${modes.join(', ')}`);
  const playtestDir = path.join(runDir, 'playtest');
  const play = await playtest({ modes, out: playtestDir, site: true });
  const reviews = await reviewPanel({ playtestDir, report: play, modes, site: true, diff: null, plan: null });
  status('лид собирает бэклог');
  const backlog = await codex('lead', {
    schema: 'backlog.json',
    sandbox: 'read-only',
    prompt: [
      read('QUALITY.md'),
      role('lead.md'),
      section('Задача', 'Сведи находки аудита в бэклог. Самое важное для живой вечеринки идёт первым: вход и запуск, затем понятность и темп игр, затем внешний вид. Объединяй дубли, каждая задача должна быть выполнима одним заходом билдера и проверяема плейтестом. Не больше 15 пунктов.'),
      section('Отчёт автоплейтеста', readFile(path.join(playtestDir, 'report.md'))),
      section('Ревью', JSON.stringify(reviews, null, 2)),
      section('Текущий бэклог', readFile(path.join(orchestra, 'BACKLOG.md')) || 'пусто'),
      section('Находки вне рамки прошлых задач', readFile(path.join(orchestra, 'found.json')) || 'нет'),
    ].join('\n\n'),
  });
  writeBacklog(backlog);
  const scoreTable = renderScores(reviews);
  fs.writeFileSync(path.join(runDir, 'REPORT.md'), `# Аудит ${runId}\n\n${backlog.summary}\n\n${scoreTable}\n\nБэклог: .orchestra/BACKLOG.md\nПлейтест: ${rel(path.join(playtestDir, 'report.md'))}\n\n${usageLine()}\n`);
  logLine(`аудит ${modes.length} режимов, ${backlog.items.length} задач в бэклоге`);
  updateStatus(`Последний аудит ${runId}: ${backlog.items.length} задач. ${backlog.summary}\n\n${scoreTable}`);
  status(`готово: ${rel(path.join(runDir, 'REPORT.md'))}`);
}

async function design() {
  const mode = pickModes(args._[0] || '')[0];
  if (!mode) throw new Error('укажи режим: design telephone');
  const playtestDir = path.join(runDir, 'playtest');
  const play = await playtest({ modes: [mode], out: playtestDir, site: false });
  const m = play.modes?.[mode] || {};
  const doc = await codex('plan', {
    tag: `design-${mode}`,
    sandbox: 'read-only',
    images: sheetImages(path.join(playtestDir, mode)),
    prompt: [
      read('QUALITY.md'), role('designer.md'), read('GOAL.md'),
      section('Режим', mode),
      section('Метрики плейтеста', JSON.stringify({ started: m.started, startHint: m.startHint, tvStates: m.tvStates, longestStuckSec: m.longestStuckSec, phoneIdleShare: m.phoneIdleShare, issues: m.issues, crashed: m.crashed }, null, 2)),
      section('Текущий дизайн-документ', readFile(path.join(orchestra, 'games', `${mode}.md`)) || 'нет'),
    ].join('\n\n'),
  });
  fs.mkdirSync(path.join(orchestra, 'games'), { recursive: true });
  const file = path.join(orchestra, 'games', `${mode}.md`);
  fs.writeFileSync(file, doc);
  logLine(`дизайн-документ ${mode}`);
  status(`готово: ${rel(file)}`);
}

async function task() {
  const text = args.file ? readFile(path.resolve(args.file)) : args._.join(' ');
  if (!text.trim()) throw new Error('нужен текст задачи или --file');
  const ok = await runTask(text, runDir);
  process.exitCode = ok ? 0 : 2;
}

async function next() {
  const items = readBacklog();
  const count = Number(args.count) || 1;
  const todo = items.filter(i => i.state !== 'done' && i.state !== 'blocked').slice(0, count);
  if (!todo.length) return status('бэклог пуст: запусти audit');
  for (const item of todo) {
    const dir = path.join(runDir, item.id);
    fs.mkdirSync(dir, { recursive: true });
    const ok = await runTask(`${item.title}\n\n${item.task}\n\nПочему: ${item.why}\nРежимы: ${item.modes.join(', ') || 'нет'}${item.touches_site ? '\nЗатрагивает каталог site/' : ''}`, dir, item);
    setBacklogState(item.id, ok ? 'done' : 'blocked', rel(dir));
    if (!ok && !args['keep-going']) break;
  }
}

async function verify() {
  const changed = changedFiles();
  const modes = args.modes ? pickModes(args.modes) : modesFromFiles(changed);
  const site = changed.some(f => f.startsWith('site/'));
  const result = await checkRound({ dir: runDir, modes, site, plan: null, label: 'verify' });
  fs.writeFileSync(path.join(runDir, 'REPORT.md'), renderRound(result));
  status(result.pass ? 'проверка пройдена' : 'есть что править: ' + rel(path.join(runDir, 'REPORT.md')));
  process.exitCode = result.pass ? 0 : 2;
}

// ---------- цикл задачи ----------

async function runTask(text, dir, item) {
  status(`задача: ${text.split('\n')[0].slice(0, 90)}`);
  if (args.commit) ensureBranch();
  const plan = await codex('plan', {
    schema: 'plan.json',
    sandbox: 'read-only',
    dir,
    prompt: [read('QUALITY.md'), role('planner.md'), section('Задача', text), section('Бэклог для контекста', readFile(path.join(orchestra, 'BACKLOG.md')).slice(0, 4000))].join('\n\n'),
  });
  if (args.flagship) plan.targets = SCORE_KEYS;
  fs.writeFileSync(path.join(dir, 'plan.json'), JSON.stringify(plan, null, 2));
  const onlyReport = reportOnly(plan);
  const modes = plan.modes.length || onlyReport ? plan.modes : SMOKE_MODES;
  // правки окупаются 2–3 попытки: раунд 1 сборка, раунд 2 продолжение сессии, раунд 3 свежая сессия со сводкой провалов
  const rounds = Number(args.rounds) || 2;
  let feedback = '';
  let last = null;
  const history = [];
  const targetedChecks = [];
  for (let round = 1; round <= rounds; round++) {
    const roundDir = path.join(dir, `round-${round}`);
    fs.mkdirSync(roundDir, { recursive: true });
    const fresh = round === 1 || round === 3;
    const thread = fresh ? null : lastThread('build');
    status(`раунд ${round}: сборка${thread ? ' (продолжение сессии)' : round > 1 ? ' (свежая сессия)' : ''}`);
    const retest = onlyReport ? 'node --test .orchestra/tools/report.test.mjs' : 'npm test';
    const buildPrompt = thread
      ? [section('Что исправить после проверки', `${feedback}\n\nИсправь только это, ничего сверх. Затем снова запусти ${retest} и node --check на изменённых файлах.`)]
      : [
        read('QUALITY.md'),
        role('builder.md'),
        section('Задача', text),
        section('План', JSON.stringify(plan, null, 2)),
        round > 1 ? section('Прошлые попытки не прошли проверку', `Изменения прошлых раундов уже в рабочей папке. Посмотри git diff, затем исправь:\n\n${feedback}`) : '',
      ];
    const buildOutput = await codex('build', {
      sandbox: 'workspace-write',
      dir: roundDir,
      resume: thread,
      prompt: [...buildPrompt, TARGETED_CHECKS_INSTRUCTION].filter(Boolean).join('\n\n'),
    });
    targetedChecks.push(readTargetedChecks(buildOutput, round));
    status(`раунд ${round}: проверка`);
    last = await checkRound({ dir: roundDir, modes, site: plan.touches_site, plan, label: `round-${round}`, firstRound: round === 1, targetedChecks });
    targetedChecks.at(-1).review = last.reviews.code?.targetedChecks;
    fs.writeFileSync(path.join(roundDir, 'REPORT.md'), renderRound(last));
    if (last.pass) break;
    // стоп, если блокеров не меньше, чем раньше, или те же вернулись: дальше крутить бесполезно, решает модератор
    const keys = blockerKeys(last);
    const previous = history.at(-1);
    history.push(keys);
    if (previous && keys.size >= previous.size && [...keys].some(k => previous.has(k))) {
      status('правки не уменьшают блокеры, останавливаюсь и отдаю модератору');
      last.stalled = true;
      break;
    }
    feedback = last.fixBrief;
  }
  saveFound(last, item);
  const verdict = taskVerdict(last);
  writeTaskReport(dir, `${item?.id ? item.id + ' ' : ''}${text.split('\n')[0]}`, last);
  logLine(`${item?.id ?? 'задача'} «${text.split('\n')[0].slice(0, 60)}»: ${verdict}, ${Math.round(usage.total / 1000)}k токенов без кэша`);
  if (last?.pass && args.commit) commit(text.split('\n')[0]);
  status(`задача ${verdict}: ${rel(path.join(dir, 'REPORT.md'))}`);
  return Boolean(last?.pass);
}

// сначала дешёвые машинные проверки; ии-ревью только когда они чистые
async function checkRound({ dir, modes, site, plan, label, firstRound = true, targetedChecks = [] }) {
  const onlyReport = reportOnly(plan);
  const gates = onlyReport ? { ok: true, failures: [] } : runGates();
  const playtestDir = path.join(dir, 'playtest');
  const play = onlyReport ? {} : await playtest({ modes, out: playtestDir, site });
  const autoBlockers = machineBlockers(play, gates);
  let reviews = {};
  if (gates.ok && !autoBlockers.length) {
    const diff = onlyReport ? null : gitDiff();
    const joinTouched = !onlyReport && changedFiles().some(f => /play\.html|tv\.html|server\.js|theme\.(css|js)|qr\.js/.test(f));
    reviews = await reviewPanel({ playtestDir, report: play, modes, site, diff, plan, onboarding: joinTouched, firstRound, targetedChecks });
  } else {
    status('машинные проверки не прошли, ии-ревью пропускаю');
  }
  const bar = barCheck(reviews, plan);
  const pass = gates.ok && !autoBlockers.length && bar.ok && Object.keys(reviews).length > 0;
  const fixBrief = [
    gates.ok ? '' : `Проверки упали:\n${gates.failures.join('\n')}`,
    autoBlockers.length ? `Машинные блокеры:\n${autoBlockers.map(b => `- ${b}`).join('\n')}` : '',
    ...Object.entries(reviews).map(([who, r]) => r.blockers.length
      ? `Ревьюер ${who}:\n${r.blockers.map(f => `- ${f.title} [${f.where}] ${f.fix}`).join('\n')}`
      : ''),
    bar.reasons.length ? `Ниже планки:\n${bar.reasons.map(r => `- ${r}`).join('\n')}` : '',
  ].filter(Boolean).join('\n\n');
  return { label, pass, gates, autoBlockers, reviews, bar, fixBrief, targetedChecks, playtest: onlyReport ? null : rel(path.join(playtestDir, 'report.md')) };
}

function reportOnly(plan) {
  return plan && !plan.modes.length && !plan.touches_site &&
    plan.files.includes('.orchestra/tools/report.test.mjs') && plan.files.every(file => file.startsWith('.orchestra/'));
}

function blockerKeys(round) {
  const keys = new Set([...round.autoBlockers, ...round.gates.failures.map(f => f.slice(0, 80))]);
  for (const [who, r] of Object.entries(round.reviews)) for (const f of r.blockers) keys.add(`${who}|${f.defect}|${f.where}`.toLowerCase());
  return keys;
}

// улучшения вне рамки задачи не крутят правки, а копятся для следующего аудита
function saveFound(round, item) {
  if (!round) return;
  const file = path.join(orchestra, 'found.json');
  const found = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
  const seen = new Set(found.map(f => f.key));
  for (const [who, r] of Object.entries(round.reviews)) {
    for (const f of r.improvements) {
      const key = `${who}|${f.defect}|${f.title}`.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      found.push({ key, who, from: item?.id ?? runId, ...f });
    }
  }
  fs.writeFileSync(file, JSON.stringify(found.slice(-200), null, 2));
}

// ---------- проверки ----------

function runGates() {
  const failures = [];
  try {
    execFileSync('npm', ['test', '--silent'], { cwd: gameDir, stdio: 'pipe', timeout: 120000 });
  } catch (error) {
    failures.push(`npm test: ${String(error.stdout || '').slice(-1500)}${String(error.stderr || '').slice(-500)}`);
  }
  for (const file of changedFiles().filter(f => /\.(m?js)$/.test(f) && !f.startsWith('.orchestra/'))) {
    const full = path.join(repo, file);
    if (!fs.existsSync(full)) continue;
    try { execFileSync(process.execPath, ['--check', full], { stdio: 'pipe' }); } catch (error) { failures.push(`синтаксис ${file}: ${String(error.stderr).slice(0, 400)}`); }
  }
  return { ok: !failures.length, failures };
}

function machineBlockers(play, gates) {
  const list = [];
  for (const [mode, m] of Object.entries(play.modes || {})) {
    if (m.crashed) { list.push(`${mode}: прогон упал: ${m.crashed.split('\n')[0]}`); continue; }
    if (!m.started) list.push(`${mode}: игра не стартовала (${m.startHint || 'без подсказки'})`);
    for (const issue of m.issues || []) {
      if (/исключение js|http 5\d\d/.test(issue.kind)) list.push(`${mode}: ${issue.kind} у ${issue.who}: ${issue.detail}`);
      if (issue.kind === 'горизонтальная прокрутка') list.push(`${mode}: горизонтальная прокрутка у ${issue.who}`);
    }
  }
  for (const j of play.join || []) {
    if (!j.joined) list.push(`вход: ${j.phone} не попал в комнату (${j.path})`);
    if (j.inputFontPx && j.inputFontPx < 16) list.push(`вход: шрифт поля ${j.inputFontPx}px вызовет зум на iOS`);
  }
  return [...new Set(list)];
}

// планка: нет блокеров, ничего ниже 3, а то, что задача обещала улучшить, не ниже 4
function barCheck(reviews, plan) {
  const reasons = [];
  const floor = Number(process.env.SHUMY_BAR) || 4;
  const targets = new Set(plan?.targets ?? ['clarity', 'tv', 'phone', 'fun', 'pace', 'polish']);
  for (const [who, r] of Object.entries(reviews)) {
    if (r.blockers.length) reasons.push(`${who}: ${r.blockers.length} блокер(ов)`);
    if (who === 'code') continue;
    for (const [k, v] of Object.entries(r.scores || {})) {
      if (who === 'onboarding' && !['clarity', 'phone', 'tv'].includes(k)) continue;
      if (who === 'site' && !['clarity', 'phone', 'polish'].includes(k)) continue;
      if (v < 3) reasons.push(`${who}: ${k} ${v} < 3`);
      else if (targets.has(k) && v < floor) reasons.push(`${who}: ${k} ${v} < ${floor} (цель задачи)`);
    }
  }
  return { ok: !reasons.length, reasons };
}

// порядок частей промпта: сначала общее и неизменное (планка, роль), потом данные прогона, чтобы префикс кэшировался
async function reviewPanel({ playtestDir, report, modes, site, diff, plan, onboarding = true, firstRound = true, targetedChecks = [] }) {
  const jobs = [];
  const quality = read('QUALITY.md');
  const planText = [
    plan ? section('План и критерии приёмки', JSON.stringify(plan, null, 2)) : '',
    renderTargetedChecks(targetedChecks),
  ].filter(Boolean).join('\n\n');
  const scope = !plan
    ? 'Это аудит: оцени всё, что видишь.'
    : firstRound
      ? 'Блокером считай только нарушение критериев приёмки этого плана или регресс. Остальное клади в improvements.'
      : 'Это повторная проверка после правок. Блокер — только невыполненный критерий приёмки, регресс или поломка (G1, G2). Новые замечания по вкусу клади в improvements, не в blockers.';
  if (onboarding) {
    jobs.push(['onboarding', () => codex('review', {
      tag: 'onboarding', schema: 'review.json', sandbox: 'read-only', noShell: true,
      images: lobbyShots(playtestDir, modes[0]),
      prompt: [quality, role('reviewer-onboarding.md'), section('Рамка', scope), planText, section('Вход с телефона', JSON.stringify(report.join, null, 2)), section('Лобби: текст экранов', lobbyText(report, modes[0]))].join('\n\n'),
    })]);
  }
  for (const mode of modes) {
    const m = report.modes?.[mode];
    if (!m || m.crashed) continue;
    jobs.push([mode, () => codex('review', {
      tag: mode, schema: 'review.json', sandbox: 'read-only', noShell: true,
      images: sheetImages(path.join(playtestDir, mode)),
      prompt: [
        quality, role('reviewer-game.md'), section('Рамка', scope), planText,
        section('Режим', modeBrief(mode)),
        section('Метрики прогона', JSON.stringify({ started: m.started, startHint: m.startHint, tvStates: m.tvStates, longestStuckSec: m.longestStuckSec, phoneIdleShare: m.phoneIdleShare, issues: m.issues, samples: m.samples.map(x => ({ label: x.label, tv: x.tvText.slice(0, 240), phones: x.phones.map(p => p.text.slice(0, 120)) })) })),
      ].join('\n\n'),
    })]);
  }
  if (site && report.site) {
    jobs.push(['site', () => codex('review', {
      tag: 'site', schema: 'review.json', sandbox: 'read-only', noShell: true,
      images: report.site.shots.filter(x => x.first || x.noJs).map(x => path.join(playtestDir, 'site', x.first || x.full)),
      prompt: [quality, role('reviewer-site.md'), section('Рамка', scope), planText, section('Правила каталога из AGENTS.md', agentsSection('Каталог')), section('Находки автоплейтеста по каталогу', JSON.stringify(report.site.issues))].join('\n\n'),
    })]);
  }
  const reviewReport = plan?.files.includes('.orchestra/tools/report.test.mjs');
  if (reviewReport || diff || targetedChecks.some(round => round.checks.length)) {
    jobs.push(['code', () => codex('review', {
      tag: 'code', schema: 'review.json', sandbox: 'read-only', noShell: !reviewReport,
      prompt: [role('reviewer-code.md'), section('Рамка', scope), planText, reviewReport
        ? section('Проверка генератора отчёта', 'Доступна оболочка в режиме чтения. Проверь файлы генератора из плана и архивные свидетельства. Самостоятельно выполни `node --test .orchestra/tools/report.test.mjs` и заполни `targetedChecks`.')
        : section('Дифф', (diff || '').slice(0, 60000))].join('\n\n'),
    })]);
  }
  status(`ревью-панель: ${jobs.map(j => j[0]).join(', ')}`);
  const results = await pool(jobs.map(([, job]) => job), PARALLEL);
  const reviews = {};
  jobs.forEach(([name], i) => { reviews[name] = results[i]; });
  return reviews;
}

// выжимка о режиме вместо того, чтобы ревьюер сам читал код: контракт из архитектуры и начало ui-файла с правилами
function modeBrief(mode) {
  const architecture = readFile(path.join(repo, 'docs', 'ARCHITECTURE.md'));
  const row = architecture.split('\n').find(line => line.startsWith(`| \`${mode}\` |`)) || '';
  const header = row ? architecture.split('\n').find(line => line.startsWith('| ID |')) || '' : '';
  const readme = readFile(path.join(gameDir, 'README.md'));
  const titles = { vote: 'Как играть', draw: 'Рисуй и угадывай', dictation: 'Рисуй по словам', dub: 'Новые мини-игры' };
  const part = titles[mode] ? (readme.split('\n## ').find(chunk => chunk.startsWith(titles[mode])) || '').slice(0, 1800) : '';
  return [`Режим ${mode}.`, header && row ? `Контракт:\n${header}\n${row}` : '', part ? `Из README игры:\n${part}` : ''].filter(Boolean).join('\n\n');
}

function lobbyText(report, mode) {
  const lobby = report.modes?.[mode]?.samples?.find(x => x.label === 'lobby');
  if (!lobby) return 'нет';
  return `ТВ: ${lobby.tvText}\n${lobby.phones.map(p => `${p.phone}: ${p.text}`).join('\n')}`;
}

function agentsSection(title) {
  const text = readFile(path.join(repo, 'AGENTS.md'));
  return (text.split('\n## ').find(chunk => chunk.startsWith(title)) || '').trim();
}

function sheetImages(folder) {
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder).filter(f => /^sheet-\d+\.png$/.test(f)).sort().map(f => path.join(folder, f));
}

function lobbyShots(dir, mode) {
  if (!mode) return [];
  const folder = path.join(dir, mode);
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder).filter(f => f.startsWith('lobby-')).map(f => path.join(folder, f));
}

// ---------- codex ----------

// личный конфиг, плагины, память и браузер добавляют около 13 тыс. токенов к каждому вызову и не нужны ролям
const LEAN_FLAGS = ['--ignore-user-config', ...['memories', 'apps', 'plugins', 'browser_use', 'computer_use', 'image_generation', 'in_app_browser'].flatMap(f => ['--disable', f])];

async function codex(kind, { prompt, schema, sandbox, images = [], dir = runDir, tag = kind, noShell = false, resume = null }) {
  if (BUDGET && usage.total >= BUDGET) throw new Error(`бюджет прогона исчерпан: ${usage.total} из ${BUDGET} токенов`);
  const base = path.join(dir, `${tag}-${Date.now().toString(36)}`);
  fs.writeFileSync(`${base}.prompt.md`, prompt);
  const model = tag === 'code' ? MODEL.code : MODEL[kind];
  const head = resume ? ['exec', 'resume', resume] : ['exec', '-C', repo, '-s', sandbox];
  const argv = [...head, '-o', `${base}.out.md`, '--json', ...LEAN_FLAGS, '-c', 'approval_policy="never"', '-c', `model_reasoning_effort=${EFFORT[kind] || 'medium'}`, '-c', `sandbox_mode="${sandbox}"`];
  argv.push('-c', 'web_search="disabled"', '-c', 'model_reasoning_summary="none"', '-c', 'model_verbosity="low"');
  // только билдер возвращается к своей сессии, остальным история на диске не нужна
  if (kind !== 'build') argv.push('--ephemeral', '-c', 'tool_output_token_limit=3000');
  else argv.push('-c', 'model_auto_compact_token_limit=90000');
  if (noShell) argv.push('--disable', 'shell_tool');
  if (model) argv.push('-m', model);
  if (schema) argv.push('--output-schema', path.join(orchestra, 'schemas', schema));
  for (const image of images) argv.push('-i', image);
  argv.push('-');
  const started = Date.now();
  await new Promise((resolve, reject) => {
    const child = spawn(CODEX, argv, { cwd: repo, stdio: ['pipe', 'pipe', 'pipe'] });
    const events = fs.createWriteStream(`${base}.events.jsonl`);
    child.stdout.pipe(events);
    let err = '';
    child.stderr.on('data', d => { err += d; });
    child.stdin.end(prompt);
    child.on('close', code => {
      fs.writeFileSync(`${base}.stderr.log`, err);
      code === 0 ? resolve() : reject(new Error(`codex ${tag} вышел с кодом ${code}: ${err.slice(-600)}`));
    });
  });
  const text = readFile(`${base}.out.md`);
  const spent = recordUsage(tag, `${base}.events.jsonl`);
  status(`  ${tag} готов за ${Math.round((Date.now() - started) / 1000)} с, ${Math.round(spent.input / 1000)}k вход (${Math.round(spent.cached / 1000)}k из кэша), ${Math.round(spent.output / 1000)}k выход`);
  if (!schema) return text;
  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
    throw new Error(`codex ${tag} вернул не json: ${text.slice(0, 300)}`);
  }
}

// учёт токенов: каждая сессия пишет usage в events, суммы идут в runs/<id>/usage.json и в отчёт
// лимит на прогон в токенах без кэша (вход минус кэш плюс выход), при превышении новые вызовы codex не стартуют
const BUDGET = Number(process.env.SHUMY_BUDGET_TOKENS) || 700_000;
const usage = { total: 0, input: 0, cached: 0, output: 0, calls: [] };

function recordUsage(tag, eventsFile) {
  let last = null;
  let threadId = null;
  for (const line of readFile(eventsFile).split('\n')) {
    if (!line.trim()) continue;
    try {
      const event = JSON.parse(line);
      if (event.type === 'thread.started') threadId = event.thread_id;
      if (event.usage) last = event.usage;
    } catch {}
  }
  const spent = { tag, threadId, input: last?.input_tokens ?? 0, cached: last?.cached_input_tokens ?? 0, output: (last?.output_tokens ?? 0) };
  usage.input += spent.input;
  usage.cached += spent.cached;
  usage.output += spent.output;
  usage.total += spent.input - spent.cached + spent.output;
  usage.calls.push(spent);
  fs.writeFileSync(path.join(runDir, 'usage.json'), JSON.stringify(usage, null, 2));
  return spent;
}

function lastThread(tag) {
  return [...usage.calls].reverse().find(c => c.tag === tag && c.threadId)?.threadId ?? null;
}

function usageLine() {
  return `Токены прогона: ${Math.round(usage.input / 1000)}k вход, из них ${Math.round(usage.cached / 1000)}k из кэша, ${Math.round(usage.output / 1000)}k выход, ${usage.calls.length} вызовов Codex.`;
}

function playtest({ modes, out, site }) {
  const argv = [path.join(here, 'playtest.mjs'), '--out', out, '--seconds', String(args.seconds || 50), '--players', String(args.players || 4)];
  if (modes.length) argv.push('--modes', modes.join(',')); else argv.push('--no-games');
  if (!site) argv.push('--no-site');
  status(`плейтест: ${modes.join(', ') || 'без игр'}${site ? ' + каталог' : ''}`);
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, argv, { stdio: ['ignore', 'inherit', 'inherit'] });
    child.on('close', code => code === 0 ? resolve(JSON.parse(readFile(path.join(out, 'report.json')))) : reject(new Error(`плейтест упал с кодом ${code}`)));
  });
}

// ---------- бэклог и статус ----------

function writeBacklog(backlog) {
  const old = new Map(readBacklog().map(i => [i.id, i]));
  const items = backlog.items.map(i => ({ ...i, state: old.get(i.id)?.state ?? 'todo' }));
  fs.writeFileSync(path.join(orchestra, 'backlog.json'), JSON.stringify(items, null, 2));
  renderBacklog(items, backlog.summary);
}

function readBacklog() {
  const file = path.join(orchestra, 'backlog.json');
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
}

function setBacklogState(id, state, where) {
  const items = readBacklog().map(i => i.id === id ? { ...i, state, run: where } : i);
  fs.writeFileSync(path.join(orchestra, 'backlog.json'), JSON.stringify(items, null, 2));
  renderBacklog(items);
}

function renderBacklog(items, summary) {
  const prev = readFile(path.join(orchestra, 'BACKLOG.md'));
  const head = summary ?? (prev.split('\n## ')[0].split('\n').slice(2).join('\n').trim() || '');
  const lines = ['# Бэклог', '', head, '', '| Id | Приоритет | Размер | Состояние | Задача | Режимы |', '|---|---|---|---|---|---|'];
  for (const i of items) lines.push(`| ${i.id} | ${i.priority} | ${i.size} | ${i.state}${i.run ? ` (${i.run})` : ''} | ${i.title} | ${i.modes.join(', ')}${i.touches_site ? ' site' : ''} |`);
  lines.push('', '## Подробно', '');
  for (const i of items) lines.push(`### ${i.id} ${i.title}`, '', `Почему: ${i.why}`, '', i.task, '');
  fs.writeFileSync(path.join(orchestra, 'BACKLOG.md'), lines.join('\n'));
}

function updateStatus(text) {
  const file = path.join(orchestra, 'STATUS.md');
  const body = readFile(file);
  const marker = '<!-- auto -->';
  const auto = `${marker}\n## Последний прогон\n\n${new Date().toLocaleString('ru-RU')}\n\n${text}\n`;
  fs.writeFileSync(file, body.includes(marker) ? body.slice(0, body.indexOf(marker)) + auto : `${body.trim()}\n\n${auto}`);
}

function logLine(text) {
  fs.appendFileSync(path.join(orchestra, 'LOG.md'), `- ${new Date().toLocaleString('ru-RU')} ${text} (runs/${runId})\n`);
}

function renderScores(reviews) {
  const lines = ['| Что | Итог | Понятность | ТВ | Телефон | Веселье | Темп | Аккуратность | Блокеров |', '|---|---|---|---|---|---|---|---|---|'];
  for (const [who, r] of Object.entries(reviews)) {
    const s = r.scores || {};
    lines.push(`| ${who} | ${r.verdict} | ${s.clarity} | ${s.tv} | ${s.phone} | ${s.fun} | ${s.pace} | ${s.polish} | ${r.blockers.length} |`);
  }
  return lines.join('\n');
}

function readTargetedChecks(output, round) {
  const block = [...output.matchAll(/^```targeted-checks\r?\n([\s\S]*?)^```[ \t]*\r?$/gm)].at(-1);
  let checks = [];
  if (block) {
    try {
      const parsed = JSON.parse(block[1]);
      if (Array.isArray(parsed)) {
        checks = parsed.filter(check => check && Number.isInteger(check.exitCode) && check.exitCode >= 0 &&
          typeof check.command === 'string' && check.command.trim() &&
          typeof check.result === 'string' && check.result.trim());
      }
    } catch {
      // повреждённый блок не подтверждает выполнение проверок
    }
  }
  return { round, checks };
}

function renderTargetedChecks(rounds) {
  if (!rounds.length) return '';
  const lines = rounds.flatMap(({ round, checks }) => checks.length ? checks.flatMap(({ command, exitCode, result }) => [
    `- Раунд ${round} · ${exitCode === 0 ? 'прошла' : 'упала'} · код выхода \`${exitCode}\` · \`${command.trim().replace(/\r?\n\s*/g, ' ')}\``,
    `  ${result.trim().replace(/\s+/g, ' ')}`,
  ]) : [`- Раунд ${round}: нет подтверждённых запусков`]);
  return section('Прицельные проверки', lines.join('\n'));
}

function taskVerdict(last) {
  return last?.pass ? 'прошла' : last?.stalled ? 'застряла, нужен модератор' : 'не прошла планку';
}

function renderTaskReport(title, last) {
  return `# ${title}\n\nИтог: ${taskVerdict(last)}.\n\n${usageLine()}\n\n${last ? renderRound(last) : ''}`;
}

function writeTaskReport(dir, title, last) {
  fs.writeFileSync(path.join(dir, 'REPORT.md'), renderTaskReport(title, last));
}

function renderRound(r) {
  const parts = [`## Проверка ${r.label}: ${r.pass ? 'пройдена' : 'не пройдена'}`, ''];
  const reviewChecks = (r.targetedChecks.findLast(round => round.review?.check) ??
    r.targetedChecks.findLast(round => round.review))?.review;
  if (reviewChecks) {
    const { reason, check } = reviewChecks;
    const lines = [`- ${reason.trim().replace(/\s+/g, ' ')}`];
    if (check) {
      const { command, exitCode, result } = check;
      lines.push(`- \`${command.trim().replace(/\r?\n\s*/g, ' ')}\` · код выхода \`${exitCode}\` · ${result.trim().replace(/\s+/g, ' ')}`);
    }
    parts.push(section('Прицельные проверки ревьюера кода', lines.join('\n')), '');
  }
  const targeted = renderTargetedChecks(r.targetedChecks);
  if (targeted) parts.push(targeted, '');
  parts.push(renderScores(r.reviews), '');
  if (!r.gates.ok) parts.push('### Упавшие проверки', '', ...r.gates.failures.map(f => `- ${f.slice(0, 400)}`), '');
  if (r.autoBlockers.length) parts.push('### Машинные блокеры', '', ...r.autoBlockers.map(b => `- ${b}`), '');
  if (r.bar.reasons.length) parts.push('### Ниже планки', '', ...r.bar.reasons.map(b => `- ${b}`), '');
  for (const [who, rev] of Object.entries(r.reviews)) {
    parts.push(`### ${who}`, '', rev.summary, '');
    for (const f of rev.blockers) parts.push(`- блокер: ${f.title} [${f.where}] ${f.evidence} → ${f.fix}`);
    for (const f of rev.improvements) parts.push(`- улучшить: ${f.title} [${f.where}] → ${f.fix}`);
    parts.push('');
  }
  if (r.playtest) parts.push(`Плейтест: ${r.playtest}`);
  return parts.join('\n');
}

// ---------- git ----------

function changedFiles() {
  try {
    const out = execFileSync('git', ['status', '--porcelain', '-uall'], { cwd: repo, encoding: 'utf8' });
    return out.split('\n').filter(Boolean).map(l => l.slice(3).trim().replace(/^"|"$/g, '')).filter(f => !f.startsWith('.orchestra/'));
  } catch { return []; }
}

function gitDiff() {
  try {
    const diff = execFileSync('git', ['diff', 'HEAD', '--', '.', ':(exclude).orchestra'], { cwd: repo, encoding: 'utf8', maxBuffer: 20e6 });
    const untracked = changedFiles().filter(f => !diff.includes(`b/${f}`)).filter(f => fs.existsSync(path.join(repo, f)) && fs.statSync(path.join(repo, f)).size < 60000 && !/\.(png|jpe?g|mp4|webp)$/.test(f));
    return diff + untracked.map(f => `\n--- новый файл ${f}\n${fs.readFileSync(path.join(repo, f), 'utf8')}`).join('');
  } catch { return ''; }
}

function modesFromFiles(files) {
  const map = { vote: /questions\.js/, draw: /drawing/, dub: /\bdub/, crowd: /crowd/, quiz: /quiz/, duel: /duel/, fake: /fake/, telephone: /telephone/, dictation: /dictation/, show: /show/, impostor: /impostor/, tower: /tower/, monster: /monster|avatar/ };
  const hit = ALL_MODES.filter(m => files.some(f => map[m].test(f)));
  const shared = files.some(f => /server\.js|tv\.html|play\.html|theme\.(css|js)|icons\.svg/.test(f));
  return [...new Set([...hit, ...(shared ? SMOKE_MODES : [])])];
}

function ensureBranch() {
  const branch = execFileSync('git', ['branch', '--show-current'], { cwd: repo, encoding: 'utf8' }).trim();
  if (branch === 'main' || branch === 'master') {
    const name = `orchestra/${stamp().slice(0, 10)}`;
    execFileSync('git', ['switch', '-c', name], { cwd: repo });
    status(`создана ветка ${name}`);
  }
}

function commit(title) {
  const files = changedFiles();
  if (!files.length) return;
  execFileSync('git', ['add', '--', ...files], { cwd: repo });
  execFileSync('git', ['commit', '-m', title.slice(0, 72)], { cwd: repo });
  status(`коммит: ${title.slice(0, 72)}`);
}

// ---------- мелочи ----------

function pickModes(value) {
  if (value === 'all' || value === true) return ALL_MODES;
  const list = String(value).split(',').map(s => s.trim()).filter(Boolean);
  const bad = list.filter(m => !ALL_MODES.includes(m));
  if (bad.length) throw new Error(`нет таких режимов: ${bad.join(', ')}`);
  return list;
}

async function pool(jobs, size) {
  const results = new Array(jobs.length);
  let index = 0;
  async function worker() {
    while (index < jobs.length) {
      const i = index++;
      try { results[i] = await jobs[i](); } catch (error) { results[i] = failedReview(error); }
    }
  }
  await Promise.all(Array.from({ length: Math.min(size, jobs.length) }, worker));
  return results;
}

function failedReview(error) {
  const finding = { title: 'ревьюер не отработал', where: 'оркестратор', evidence: String(error.message).slice(0, 300), fix: 'перезапусти проверку', defect: 'O1' };
  return { verdict: 'fix', scores: { clarity: 1, tv: 1, phone: 1, fun: 1, pace: 1, polish: 1 }, blockers: [finding], improvements: [], summary: 'ревьюер упал' };
}

function role(name) { return read(path.join('roles', name)); }
function read(name) { return readFile(path.join(orchestra, name)); }
function readFile(file) { try { return fs.readFileSync(file, 'utf8'); } catch { return ''; } }
function section(title, body) { return `## ${title}\n\n${body}`; }
function rel(file) { return path.relative(repo, file); }
function stamp() { return new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19); }
function status(text) { process.stderr.write(`[orchestra] ${text}\n`); }

function findCodex() {
  for (const candidate of ['/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex', '/Applications/Codex.app/Contents/Resources/codex', '/opt/homebrew/bin/codex', '/usr/local/bin/codex']) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return 'codex';
}

function parseArgs(list) {
  const result = { _: [] };
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    if (!item.startsWith('--')) { result._.push(item); continue; }
    const [key, inline] = item.slice(2).split('=');
    if (inline !== undefined) result[key] = inline;
    else if (BOOLEAN_FLAGS.has(key) || !list[i + 1] || list[i + 1].startsWith('--')) result[key] = true;
    else result[key] = list[++i];
  }
  return result;
}

// запуск в конце файла, чтобы все константы модуля уже были объявлены
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!commands[command]) { help(); process.exit(1); }
  fs.mkdirSync(runDir, { recursive: true });
  await commands[command]();
}

export { barCheck, readTargetedChecks, renderTaskReport, writeTaskReport };
