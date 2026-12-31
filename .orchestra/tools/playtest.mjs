#!/usr/bin/env node
// автоплейтест шума: поднимает сервер, открывает тв и несколько телефонов в chrome,
// заходит в комнату как живые игроки, прогоняет режимы и собирает скриншоты и метрики
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..');
const gameDir = path.join(repo, 'games', 'kto-iz-nas');
const siteDir = path.join(repo, 'site');

const axeSource = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

const ALL_MODES = ['vote', 'draw', 'dub', 'crowd', 'quiz', 'duel', 'fake', 'telephone', 'dictation', 'show', 'impostor', 'tower', 'monster'];
const PHONES = [
  { name: 'iphone-390', width: 390, height: 844 },
  { name: 'android-360', width: 360, height: 780 },
  { name: 'small-320', width: 320, height: 640 },
  { name: 'iphone-414', width: 414, height: 896 },
  { name: 'iphone-se-375', width: 375, height: 667 },
  { name: 'android-412', width: 412, height: 915 },
];
// ряд экранов для --screens: ноутбук ведущего, проектор 4:3, широкий и 4k тв, телефоны от самых маленьких, альбомная и планшет
const SCREENS = {
  tv: [[1024, 768], [1280, 720], [1366, 768], [1440, 900], [1920, 1080], [2560, 1080], [3840, 2160]],
  phone: [[320, 568], [360, 640], [375, 667], [390, 844], [430, 932], [844, 390], [768, 1024]],
};
const NAMES = ['Аня', 'Бекзат', 'Вика', 'Гоша', 'Дана', 'Ерлан'];
// предел поля имени 16 знаков, без пробелов переносить негде
const LONG_NAMES = ['Константинополий', 'Нурмухаммедбеков', 'Александрина-Мар', 'Абдрахманкызылай', 'Екатеринославска', 'WWWWWWWWWWWWWWWW'];
const WORDS = ['кот', 'пицца', 'ракета', 'бабушка', 'дракон', 'носок', 'тост', 'зонт', 'кактус', 'банан'];

const args = parseArgs(process.argv.slice(2));
// боты с сидом: одинаковый сид даёт одинаковые нажатия, поэтому прогоны до и после правки сравнимы
let seed = Number(args.seed) || 1;
const random = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const modes = !args.modes || args.modes === 'all' ? ALL_MODES : args.modes.split(',').map(s => s.trim()).filter(Boolean);
const players = Math.min(Math.max(Number(args.players) || 4, 2), PHONES.length);
const seconds = Number(args.seconds) || 50;
const lang = args.lang ? `?lang=${args.lang}` : '';
const theme = args.dark ? 'dark' : 'light';
const sampleEvery = Number(args.sample) || 6;
const out = path.resolve(args.out || path.join(repo, '.orchestra', 'runs', `playtest-${stamp()}`));
const checkSite = args.site !== 'no' && !args['no-site'];
const checkGames = args.games !== 'no' && !args['no-games'];
const basePort = Number(args.port) || 5291;

fs.mkdirSync(out, { recursive: true });
const report = { startedAt: new Date().toISOString(), players, seconds, modes: {}, join: null, site: null, notes: [] };

const browser = await chromium.launch({
  channel: 'chrome',
  headless: args.headed ? false : true,
  args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'],
});

try {
  if (checkSite) report.site = await auditSite();
  if (checkGames) {
    let port = basePort;
    for (const mode of modes) {
      log(`режим ${mode}`);
      try {
        report.modes[mode] = await playMode(mode, port++);
      } catch (error) {
        report.modes[mode] = { mode, crashed: String(error?.stack || error) };
        log(`  ошибка: ${error?.message}`);
      }
    }
  }
} finally {
  await browser.close();
}

report.finishedAt = new Date().toISOString();
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
fs.writeFileSync(path.join(out, 'report.md'), renderMarkdown(report));
log(`готово: ${path.join(out, 'report.md')}`);

// ---------- игровой режим ----------

async function playMode(mode, port) {
  const dir = path.join(out, mode);
  fs.mkdirSync(dir, { recursive: true });
  const server = await startGameServer(port);
  const base = `http://127.0.0.1:${port}`;
  const issues = newIssueBag();
  const result = { mode, samples: [], tvStates: 0, longestStuckSec: 0, phoneIdleShare: null, started: false, startHint: null, issues };
  const contexts = [];
  try {
    const tvContext = await browser.newContext({ viewport: { width: 1920, height: 1080 }, locale: 'ru-RU' });
    contexts.push(tvContext);
    await tvContext.addInitScript(value => localStorage.setItem('shumy-theme', value), theme);
    const tv = await tvContext.newPage();
    watch(tv, 'tv', issues);
    await tv.goto(`${base}/tv${lang}`, { waitUntil: 'domcontentloaded' });
    const code = new URL(tv.url()).searchParams.get('room');
    if (!code) throw new Error('тв не получил код комнаты');
    await tv.waitForTimeout(600);

    const phones = [];
    const joinStats = [];
    const enter = async i => {
      const spec = PHONES[i];
      const context = await browser.newContext({
        viewport: { width: spec.width, height: spec.height },
        isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'ru-RU',
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
        permissions: ['microphone'],
      });
      contexts.push(context);
      await context.addInitScript(value => localStorage.setItem('shumy-theme', value), theme);
      const page = await context.newPage();
      watch(page, spec.name, issues);
      const name = args.long ? LONG_NAMES[i] : NAMES[i];
      const stat = i === 0 ? await joinByCode(page, base, code, name, tv) : await joinByLink(page, base, code, name, tv);
      joinStats.push({ phone: spec.name, ...stat });
      phones.push({ page, spec, name, clicks: new Map() });
    };
    // последний гость приходит посреди партии, если остальных хватает на любую игру
    const late = args.screens && players > 4 ? players - 1 : null;
    for (let i = 0; i < (late ?? players); i++) await enter(i);
    result.join = joinStats;
    if (!report.join) report.join = joinStats;

    const tile = tv.locator(`#gameModes [data-mode="${mode}"]`);
    if (!(await tile.count())) throw new Error(`на тв нет плитки режима ${mode}`);
    const collapsed = tv.locator('#gameModes details:not([open])').filter({ has: tv.locator(`[data-mode="${mode}"]`) });
    if (await collapsed.count()) await collapsed.locator('summary').click();
    await tile.click();
    await tv.waitForTimeout(700);
    await sample(result, dir, 'lobby', tv, phones, issues);
    collectAxe(issues, 'tv', 'lobby', await axeFacts(tv).catch(e => { log(`axe: ${e.message.slice(0, 160)}`); return []; }));
    collectAxe(issues, phones[0].spec.name, 'lobby', await axeFacts(phones[0].page).catch(() => []));

    const start = tv.locator('#start');
    if (await start.isEnabled().catch(() => false)) await start.click();
    await tv.waitForTimeout(900);
    result.startHint = (await tv.locator('#startHint').innerText().catch(() => '')).trim() || null;
    result.started = !(await start.isVisible().catch(() => false));

    const tStart = Date.now();
    let lastSampleAt = 0;
    let lastTvText = '';
    let lastTvChange = Date.now();
    let lastSpace = Date.now();
    const seenTv = new Set();
    let idleTicks = 0;
    let phoneTicks = 0;
    let shot = 0;
    let seenPhase = '';
    let phaseSince = Date.now();
    result.phases = {};
    const covered = phase => result.phases[phase] >= Math.ceil(phones.length / 2);
    while (Date.now() - tStart < seconds * 1000) {
      if (late && phones.length === late && Date.now() - tStart > seconds * 200) await enter(late);
      const tvText = await tv.evaluate(() => document.body.innerText.replace(/\d+/g, '#').slice(0, 4000)).catch(() => '');
      if (tvText !== lastTvText) {
        lastTvText = tvText;
        seenTv.add(tvText);
        lastTvChange = Date.now();
      }
      const stuck = (Date.now() - lastTvChange) / 1000;
      result.longestStuckSec = Math.max(result.longestStuckSec, Math.round(stuck));
      if (stuck > 9 && Date.now() - lastSpace > 9000) {
        await tv.keyboard.press('Space').catch(() => {});
        lastSpace = Date.now();
      }
      for (const phone of phones) {
        const play = mode === 'telephone' ? playTelephone : monkey;
        const acted = await play(phone, args.screens && !covered(seenPhase)).catch(() => false);
        phoneTicks++;
        if (!acted) idleTicks++;
      }
      const phase = await phaseOf(tv);
      if (phase !== seenPhase) {
        seenPhase = phase;
        phaseSince = Date.now();
      }
      // пройденную фазу ведущий закрывает сам, иначе прогон не дойдёт до итогов
      if (covered(phase) && Date.now() - phaseSince > 4000 && phones.length === players) {
        const forward = tv.locator('.screen.on .btn:not(.quiet):enabled:visible, .screen.on #dubFinish:enabled:visible').and(tv.locator(':not([id$=Cancel], [id$=Lobby], [id$=Retry])')).first();
        if (await forward.count()) await forward.click({ timeout: 1500 }).catch(() => {});
      }
      const due = Date.now() - lastSampleAt > sampleEvery * 1000;
      if (args.screens ? !covered(phase) : due) {
        lastSampleAt = Date.now();
        await sample(result, dir, `t${String(++shot).padStart(2, '0')}`, tv, phones, issues);
      }
      await tv.waitForTimeout(1100);
    }
    result.tvStates = seenTv.size;
    result.phoneIdleShare = phoneTicks ? Math.round((idleTicks / phoneTicks) * 100) / 100 : null;
    if (args.screens) log(`${mode}: фазы на всём ряду ${JSON.stringify(result.phases)}`);
    result.sheet = await contactSheet(dir, result.samples, mode);
  } finally {
    for (const context of contexts) await context.close().catch(() => {});
    result.serverLog = server.stop();
  }
  return result;
}

async function joinByLink(page, base, code, name, tv) {
  const t0 = Date.now();
  await page.goto(`${base}/?room=${code}${lang.replace('?', '&')}`, { waitUntil: 'domcontentloaded' });
  const nameInput = page.locator('#name');
  await nameInput.waitFor({ state: 'visible', timeout: 8000 });
  const firstScreen = await firstScreenFacts(page, '#name', '#joinButton');
  const msToForm = Date.now() - t0;
  await nameInput.fill(name);
  await page.locator('#joinButton').click();
  const joined = await waitForName(tv, name);
  return { path: 'qr-ссылка', actions: 2, msToForm, msToJoined: Date.now() - t0, joined, ...firstScreen };
}

async function joinByCode(page, base, code, name, tv) {
  const t0 = Date.now();
  await page.goto(`${base}/${lang}`, { waitUntil: 'domcontentloaded' });
  let actions = 0;
  const roomInput = page.locator('#roomInput');
  const hasRoomForm = await roomInput.isVisible({ timeout: 3000 }).catch(() => false);
  const firstScreen = await firstScreenFacts(page, hasRoomForm ? '#roomInput' : '#name', hasRoomForm ? '#roomButton' : '#joinButton');
  if (hasRoomForm) {
    await roomInput.fill(code.toLowerCase());
    await page.locator('#roomButton').click();
    actions += 2;
  }
  await page.locator('#name').waitFor({ state: 'visible', timeout: 8000 });
  await page.locator('#name').fill(name);
  await page.locator('#joinButton').click();
  actions += 2;
  const joined = await waitForName(tv, name);
  return { path: 'ручной код', actions, msToJoined: Date.now() - t0, joined, ...firstScreen };
}

async function firstScreenFacts(page, inputSelector, buttonSelector) {
  await page.waitForTimeout(300);
  return page.evaluate(([inputSelector, buttonSelector]) => {
    const input = document.querySelector(inputSelector);
    const button = document.querySelector(buttonSelector);
    const inView = el => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return r.top >= 0 && r.bottom <= innerHeight && r.width > 0;
    };
    return {
      inputAutofocused: document.activeElement === input,
      inputAboveFold: inView(input),
      buttonAboveFold: inView(button),
      inputFontPx: input ? parseFloat(getComputedStyle(input).fontSize) : null,
    };
  }, [inputSelector, buttonSelector]);
}

async function waitForName(tv, name) {
  try {
    await tv.waitForFunction(n => document.body.innerText.includes(n), name, { timeout: 6000 });
    return true;
  } catch {
    return false;
  }
}

// телефонный игрок: заполняет поля, рисует на холсте и жмёт доступные кнопки
async function monkey(phone) {
  const { page } = phone;
  const target = await page.evaluate(() => {
    const visible = el => {
      if (el.closest('[hidden]') || el.disabled) return false;
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight * 2) return false;
      const s = getComputedStyle(el);
      return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05;
    };
    const skip = el => el.id === 'leaveRoom' || el.closest('header, nav, footer, .lang, .language, [data-lang]');
    const pick = [];
    for (const el of document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=hidden]), textarea')) {
      if (visible(el) && !skip(el) && !el.value) pick.push({ kind: 'text', sel: cssPath(el) });
    }
    for (const el of document.querySelectorAll('canvas')) {
      if (visible(el) && el.getBoundingClientRect().width > 120) pick.push({ kind: 'canvas', sel: cssPath(el) });
    }
    for (const el of document.querySelectorAll('button, [role=button], a.btn, label.choice, input[type=radio]')) {
      if (visible(el) && !skip(el)) pick.push({ kind: 'click', sel: cssPath(el), label: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 40) });
    }
    return pick;
    function cssPath(el) {
      if (el.id) return '#' + CSS.escape(el.id);
      const parts = [];
      while (el && el.nodeType === 1 && parts.length < 6) {
        let part = el.tagName.toLowerCase();
        if (el.id) { parts.unshift('#' + CSS.escape(el.id)); break; }
        const parent = el.parentElement;
        if (parent) {
          const same = [...parent.children].filter(c => c.tagName === el.tagName);
          if (same.length > 1) part += `:nth-of-type(${same.indexOf(el) + 1})`;
        }
        parts.unshift(part);
        el = parent;
      }
      return parts.join(' > ');
    }
  });
  if (!target.length) return false;
  const text = target.find(t => t.kind === 'text');
  if (text) {
    const el = page.locator(text.sel).first();
    await el.fill(WORDS[Math.floor(random() * WORDS.length)]);
    await el.press('Enter');
    return true;
  }
  const canvas = target.find(t => t.kind === 'canvas');
  if (canvas && random() < 0.6) {
    const box = await page.locator(canvas.sel).first().boundingBox();
    if (box) {
      const x = box.x + box.width * (0.2 + random() * 0.2);
      const y = box.y + box.height * (0.2 + random() * 0.2);
      await page.mouse.move(x, y);
      await page.mouse.down();
      for (let s = 1; s <= 8; s++) await page.mouse.move(x + s * box.width * 0.06, y + Math.sin(s) * box.height * 0.15);
      await page.mouse.up();
      return true;
    }
  }
  const clicks = target.filter(t => t.kind === 'click');
  if (!clicks.length) return Boolean(canvas);
  clicks.sort((a, b) => (phone.clicks.get(a.sel) || 0) - (phone.clicks.get(b.sel) || 0));
  const choice = clicks[Math.floor(random() * Math.min(3, clicks.length))];
  phone.clicks.set(choice.sel, (phone.clicks.get(choice.sel) || 0) + 1);
  await page.locator(choice.sel).first().click({ timeout: 1500 });
  return true;
}

// «Телефон без слов»: рисует или подписывает, «Готово» жмёт, когда экран фазы уже снят
async function playTelephone(phone, hold) {
  const { page } = phone;
  const form = await page.evaluate(() => {
    const shown = id => document.getElementById(id)?.checkVisibility();
    return shown('telephoneForm') && { draw: shown('telephoneCanvas'), flag: shown('telephoneFlag'), text: document.getElementById('telephoneText').value };
  });
  if (!form) {
    if (hold && await page.locator('#telephoneBody [data-action=telephoneVote]').count()) return true;
    // жалобы и возврат к шагу оставляем людям, иначе показывать будет нечего
    const choices = page.locator('#telephoneBody button:visible:not([aria-disabled=true], [aria-pressed=true], .is-quiet)');
    const count = await choices.count();
    if (count) await choices.nth(Math.floor(random() * count)).click({ timeout: 1500 });
    return count > 0;
  }
  if (form.flag && random() < 0.03) {
    await page.locator('#telephoneFlag').click({ timeout: 1500 });
    return true;
  }
  if (form.draw) {
    const box = await page.locator('#telephoneCanvas').boundingBox();
    const x = box.x + box.width * (0.1 + random() * 0.3);
    const y = box.y + box.height * (0.3 + random() * 0.4);
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let s = 1; s <= 8; s++) await page.mouse.move(x + s * box.width * 0.06, y + Math.sin(s) * box.height * 0.2);
    await page.mouse.up();
  } else if (!form.text) {
    const word = () => WORDS[Math.floor(random() * WORDS.length)];
    await page.locator('#telephoneText').fill(args.long ? 'Как моя бабушка однажды перепутала космонавта с холодильником'.slice(0, 60) : `${word()} и ${word()}`);
  }
  if (!hold && random() < 0.6) await page.locator('#telephoneSubmit').click({ timeout: 1500 });
  return true;
}

async function sample(result, dir, label, tv, phones, issues) {
  const entry = { label, at: new Date().toISOString(), tv: null, phones: [] };
  entry.tv = `${label}-tv.png`;
  await tv.screenshot({ path: path.join(dir, entry.tv) }).catch(() => {});
  const tvLayout = await layoutFacts(tv, 'tv').catch(() => null);
  if (tvLayout) collectLayout(issues, 'tv', tvLayout, label);
  entry.tvText = await tv.evaluate(() => document.body.innerText.slice(0, 600)).catch(() => '');
  for (const phone of phones) {
    const file = `${label}-${phone.spec.name}.png`;
    await phone.page.screenshot({ path: path.join(dir, file) }).catch(() => {});
    const layout = await layoutFacts(phone.page, 'phone').catch(() => null);
    if (layout) collectLayout(issues, phone.spec.name, layout, label);
    entry.phones.push({ phone: phone.spec.name, file, text: await phone.page.evaluate(() => document.body.innerText.slice(0, 300)).catch(() => '') });
  }
  result.samples.push(entry);
  if (args.screens) {
    const before = await phaseOf(tv);
    const seen = result.phases?.[before] || 0;
    if (!seen) await checkScreens(tv, 'tv', { width: 1920, height: 1080 }, dir, label, issues);
    // за кадр обходим два телефона, фаза пройдена, когда проверены все: роли у гостей разные
    const first = seen * 2 % phones.length;
    for (const phone of [phones[first], phones[(first + 1) % phones.length]]) await checkScreens(phone.page, 'phone', phone.spec, dir, label, issues);
    if (before && result.phases) result.phases[before] = (result.phases[before] || 0) + (before === await phaseOf(tv) ? 1 : 0);
  }
}

// фаза игры с точки зрения страницы, S объявлена в tv.js
async function phaseOf(tv) {
  return tv.evaluate(() => S && `${S.phase}/${S[S.mode]?.phase ?? ''}`).catch(() => '');
}

// меняет размер окна прямо в партии, фазы, сменившиеся посреди обхода, видны в отчёте
async function checkScreens(page, kind, { width, height }, dir, label, issues) {
  for (const [w, h] of SCREENS[kind] ?? [...SCREENS.tv, ...SCREENS.phone]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(120);
    let faults = await screenFaults(page, kind);
    // экран мог ещё въезжать, поэтому замечание подтверждаем после анимации
    if (faults.length) {
      await page.waitForTimeout(500);
      faults = await screenFaults(page, kind);
    }
    for (const fault of faults) issues.add('экран', `${kind} ${w}x${h}`, label, fault);
    if (faults.length || args.screens === 'all') await page.screenshot({ path: path.join(dir, `screen-${kind}-${w}x${h}-${label}.png`) }).catch(() => {});
  }
  await page.setViewportSize({ width, height });
}

async function screenFaults(page, kind) {
  return page.evaluate(([kind, longNames]) => {
    const faults = [];
    const name = el => (el.id ? '#' + el.id : el.className ? '.' + String(el.className.baseVal ?? el.className).split(' ')[0] : el.tagName.toLowerCase());
    const shown = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !el.closest('.sr-only, .visually-hidden, [aria-hidden=true]');
    const root = document.documentElement;
    if (root.scrollWidth > innerWidth + 1) faults.push(`горизонтальная прокрутка ${root.scrollWidth}px`);
    if (kind === 'tv' && root.scrollHeight > innerHeight + 4) faults.push(`не помещается по высоте: ${root.scrollHeight}px`);
    for (const el of document.querySelectorAll('h1, h2, h3, p, li, button, input, select, canvas, span, strong')) {
      if (!shown(el) || (!el.matches('canvas, input, select') && !el.innerText?.trim())) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      if (r.left < -1 || r.right > innerWidth + 1) faults.push(`${name(el)} уходит за край`);
      const s = getComputedStyle(el);
      if (s.overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 2 && !el.matches('input, select')) faults.push(`${name(el)} обрезан по ширине`);
      if (s.overflowY === 'hidden' && el.scrollHeight > el.clientHeight + 4 && el.clientHeight) faults.push(`${name(el)} обрезан по высоте`);
      if (!el.matches('button, input, select') || el.disabled || r.top < 0 || r.bottom > innerHeight) continue;
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (top && top !== el && !el.contains(top) && !top.contains(el) && !top.closest('label')) faults.push(`${name(el)} перекрыт ${name(top)}`);
    }
    if (kind === 'tv') for (const el of document.querySelectorAll('.screen.on *')) {
      // список игроков может прокручиваться: в полной комнате их больше, чем строк, а число видно в заголовке
      if (!el.matches('.players') && /auto|scroll/.test(getComputedStyle(el).overflowY) && shown(el) && el.scrollHeight > el.clientHeight + 4) faults.push(`${name(el)} прячет ${Math.round((1 - el.clientHeight / el.scrollHeight) * 100)}% под прокруткой`);
    }
    for (const el of document.querySelectorAll('div, section, main, aside, ul, ol, form, fieldset')) {
      if (!shown(el) || el.clientHeight < 2 || !el.innerText?.trim()) continue;
      const s = getComputedStyle(el);
      if (/hidden|clip/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 4) faults.push(`${name(el)} режет содержимое по высоте`);
      if (/hidden|clip/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 4) faults.push(`${name(el)} режет содержимое по ширине`);
    }
    if (kind === 'phone' && [root, document.body].some(el => /hidden|clip/.test(getComputedStyle(el).overflowY)) && Math.max(root.scrollHeight, document.body.scrollHeight) > innerHeight + 4) faults.push('низ страницы недостижим');
    const lines = [];
    const words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (words.nextNode()) {
      const node = words.currentNode;
      if (!node.parentElement || !node.data.trim() || node.parentElement.closest('script, style, svg') || !shown(node.parentElement)) continue;
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) {
        // видимая часть строки: прокрученное за край контейнера текстом поверх текста не считается
        let box = { l: rect.left, t: rect.top + rect.height * 0.15, r: rect.right, b: rect.bottom - rect.height * 0.15 };
        for (let up = node.parentElement; up && up !== document.body; up = up.parentElement) {
          if (getComputedStyle(up).overflowY === 'visible') continue;
          const clip = up.getBoundingClientRect();
          box = { l: Math.max(box.l, clip.left), t: Math.max(box.t, clip.top), r: Math.min(box.r, clip.right), b: Math.min(box.b, clip.bottom) };
        }
        if (box.r - box.l > 2 && box.b - box.t > 2) lines.push({ ...box, node, text: node.data.trim().slice(0, 20) });
      }
      for (const { 0: word, index } of node.data.matchAll(/\p{L}{4,}/gu)) {
        // имя без пробелов длиннее карточки обязано переноситься
        if (longNames.includes(word)) continue;
        range.setStart(node, index);
        range.setEnd(node, index + word.length);
        if (new Set([...range.getClientRects()].map(rect => Math.round(rect.top))).size > 1) faults.push(`слово «${word}» разорвано`);
      }
    }
    for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) {
      const a = lines[i], b = lines[j];
      const w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
      if (a.node !== b.node && w > 3 && h > 3) faults.push(`текст «${a.text}» поверх «${b.text}»`);
    }
    return [...new Set(faults)].slice(0, 8);
  }, [kind, args.long ? LONG_NAMES.join(' ') : '']);
}

async function axeFacts(page) {
  await page.addScriptTag({ content: axeSource });
  return page.evaluate(async () => {
    const result = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] }, resultTypes: ['violations'] });
    return result.violations.filter(v => ['moderate', 'serious', 'critical'].includes(v.impact)).map(v => ({ id: v.id, impact: v.impact, count: v.nodes.length, sample: v.nodes[0]?.target?.join(' ') }));
  });
}

function collectAxe(issues, who, label, violations) {
  for (const v of violations) issues.add(`доступность: ${v.id}`, who, label, `${v.impact}, ${v.count} эл., ${v.sample}`);
}

async function layoutFacts(page, kind) {
  return page.evaluate(kind => {
    const visible = el => {
      if (el.closest('[hidden]')) return false;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1 || r.bottom < 0 || r.top > innerHeight) return false;
      const s = getComputedStyle(el);
      return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05;
    };
    const overflowX = document.documentElement.scrollWidth > innerWidth + 1;
    const smallTargets = [];
    for (const el of document.querySelectorAll('button, a[href], input:not([type=hidden]), select, [role=button]')) {
      if (!visible(el)) continue;
      const r = el.getBoundingClientRect();
      if (Math.min(r.width, r.height) < 44) smallTargets.push(`${(el.innerText || el.getAttribute('aria-label') || el.id || el.tagName).trim().slice(0, 30)} ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    let minFont = Infinity;
    let minFontText = '';
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.textContent.trim() || !node.parentElement || !visible(node.parentElement)) continue;
      const size = parseFloat(getComputedStyle(node.parentElement).fontSize);
      if (size < minFont) { minFont = size; minFontText = node.textContent.trim().slice(0, 40); }
    }
    const clipped = [];
    for (const el of document.querySelectorAll('h1, h2, h3, p, button, li, span, strong')) {
      if (!visible(el) || !el.innerText?.trim() || el.closest('.sr-only, .visually-hidden')) continue;
      const s = getComputedStyle(el);
      if (s.clip !== 'auto' || s.clipPath !== 'none' || el.getBoundingClientRect().width <= 2) continue;
      if ((s.overflow === 'hidden' || s.textOverflow === 'ellipsis') && el.scrollWidth > el.clientWidth + 2) clipped.push(el.innerText.trim().slice(0, 30));
    }
    const scrollNeeded = document.documentElement.scrollHeight > innerHeight + 4;
    return { kind, overflowX, smallTargets: smallTargets.slice(0, 8), smallTargetCount: smallTargets.length, minFont: minFont === Infinity ? null : minFont, minFontText, clipped: clipped.slice(0, 5), scrollNeeded };
  }, kind);
}

function collectLayout(issues, who, facts, label) {
  if (facts.overflowX) issues.add('горизонтальная прокрутка', who, label);
  if (facts.smallTargetCount) issues.add('цели нажатия меньше 44 px', who, label, facts.smallTargets.join('; '));
  const floor = facts.kind === 'tv' ? 22 : 13;
  if (facts.minFont && facts.minFont < floor) issues.add(`текст мельче ${floor}px`, who, label, `${facts.minFont}px «${facts.minFontText}»`);
  if (facts.clipped.length) issues.add('обрезанный текст', who, label, facts.clipped.join('; '));
  if (facts.kind === 'tv' && facts.scrollNeeded) issues.add('тв требует прокрутки', who, label);
}

function watch(page, who, issues) {
  page.on('console', msg => { if (msg.type() === 'error') issues.add('ошибка в консоли', who, '', msg.text().slice(0, 200)); });
  page.on('pageerror', error => {
    // chrome сам отклоняет переход между страницами, если анимация не успела включиться, страница при этом открыта
    if (String(error).includes('ViewTransition opt-in disabled')) return;
    issues.add('исключение js', who, '', String(error).slice(0, 200));
  });
  page.on('response', response => {
    const status = response.status();
    if (status >= 400 && !response.url().includes('favicon')) issues.add(`http ${status}`, who, '', response.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 120));
  });
}

function newIssueBag() {
  const map = new Map();
  return {
    add(kind, who, label, detail = '') {
      const key = `${kind}|${who}|${detail}`;
      const item = map.get(key) || { kind, who, detail, at: [] };
      if (label && item.at.length < 6) item.at.push(label);
      map.set(key, item);
    },
    toJSON() { return [...map.values()]; },
  };
}

// листы не больше 1280 px по каждой стороне: крупнее codex ужимает картинку и мелкий текст пропадает
// лист 1 — шесть кадров тв сеткой 2×3, лист 2 — те же моменты на телефонах
function pickRows(samples, max = 6) {
  if (samples.length <= max) return samples;
  const step = (samples.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => samples[Math.round(i * step)]);
}

async function contactSheet(dir, samples, title) {
  const rows = pickRows(samples);
  const css = `body{margin:0;padding:10px;background:#222;color:#eee;font:13px system-ui;width:1260px;box-sizing:border-box}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
    figure{margin:0}figcaption{font-size:12px;color:#bbb;margin:2px 0}
    .tv{width:100%;display:block;border:1px solid #555}
    .phones{display:flex;gap:4px}.phones img{height:300px;border:1px solid #555;display:block}`;
  const tvHtml = `<style>${css}</style><div class="grid">${rows.map(r => `<figure><figcaption>${title} · ${r.label} · ТВ</figcaption><img class="tv" src="${r.tv}"></figure>`).join('')}</div>`;
  const phoneHtml = `<style>${css}</style><div class="grid">${rows.map(r => `<figure><figcaption>${title} · ${r.label} · ${r.phones.map(p => p.phone).join(', ')}</figcaption><div class="phones">${r.phones.map(p => `<img src="${p.file}">`).join('')}</div></figure>`).join('')}</div>`;
  const files = [];
  for (const [index, html] of [tvHtml, phoneHtml].entries()) {
    const file = path.join(dir, `sheet-${index + 1}.html`);
    fs.writeFileSync(file, `<!doctype html><meta charset="utf-8">${html}`);
    const context = await browser.newContext({ viewport: { width: 1260, height: 800 } });
    const page = await context.newPage();
    await page.goto('file://' + file);
    await page.waitForTimeout(300);
    const png = path.join(dir, `sheet-${index + 1}.png`);
    await page.screenshot({ path: png, fullPage: true });
    await context.close();
    files.push(path.relative(out, png));
  }
  return files.join(', ');
}

// ---------- каталог ----------

async function auditSite() {
  log('каталог site/');
  const dir = path.join(out, 'site');
  fs.mkdirSync(dir, { recursive: true });
  const { url, close } = await serveStatic(siteDir);
  const issues = newIssueBag();
  const shots = [];
  try {
    for (const width of [1440, 810, 390, 320]) {
      const context = await browser.newContext({ viewport: { width, height: width > 800 ? 900 : 760 }, isMobile: width < 800, hasTouch: width < 800, locale: 'ru-RU' });
      const page = await context.newPage();
      watch(page, `site-${width}`, issues);
      await page.goto(url, { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);
      const facts = await layoutFacts(page, 'phone');
      collectLayout(issues, `site-${width}`, { ...facts, kind: 'site' }, String(width));
      if (args.screens && width === 1440) await checkScreens(page, 'page', { width, height: 900 }, dir, 'каталог', issues);
      if (width === 390 || width === 1440) collectAxe(issues, `site-${width}`, String(width), await axeFacts(page).catch(e => { log(`axe: ${e.message.slice(0, 160)}`); return []; }));
      const first = `site-${width}-first.png`;
      const full = `site-${width}-full.png`;
      await page.screenshot({ path: path.join(dir, first) });
      await page.screenshot({ path: path.join(dir, full), fullPage: true });
      shots.push({ width, first, full });
      await context.close();
    }
    const context = await browser.newContext({ viewport: { width: 390, height: 760 }, javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(url);
    await page.screenshot({ path: path.join(dir, 'site-390-no-js.png'), fullPage: true });
    shots.push({ width: 390, full: 'site-390-no-js.png', noJs: true });
    await context.close();
  } finally {
    close();
  }
  return { shots, issues };
}

function serveStatic(root) {
  const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
  const server = http.createServer((req, res) => {
    const clean = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = path.join(root, clean);
    if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() })));
}

// ---------- сервер игры ----------

async function startGameServer(port) {
  if (!fs.existsSync(path.join(gameDir, 'node_modules'))) throw new Error('нет node_modules в games/kto-iz-nas: запусти npm ci');
  const child = spawn(process.execPath, ['server.js'], {
    cwd: gameDir,
    env: { ...process.env, PORT: String(port), HOST_IP: '127.0.0.1', VOTE_SECONDS: args['vote-seconds'] || '10', DRAW_SECONDS: args['draw-seconds'] || '25' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let logText = '';
  child.stdout.on('data', d => { logText += d; });
  child.stderr.on('data', d => { logText += d; });
  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`сервер упал при старте:\n${logText}`);
    const ok = await fetch(`http://127.0.0.1:${port}/`).then(r => r.ok).catch(() => false);
    if (ok) break;
    await new Promise(r => setTimeout(r, 150));
  }
  return {
    stop() {
      child.kill('SIGTERM');
      return logText.split('\n').filter(line => /error|ошибк|exception|warn/i.test(line)).slice(0, 20);
    },
  };
}

// ---------- отчёт ----------

function renderMarkdown(r) {
  const lines = [`# Автоплейтест ${r.startedAt}`, '', `Игроков: ${r.players}, секунд на режим: ${r.seconds}. Скриншоты и листы в папках режимов.`, ''];
  if (r.join) {
    lines.push('## Вход с телефона', '', '| Телефон | Путь | Действий | До входа, мс | Попал в комнату | Автофокус | Поле над сгибом | Кнопка над сгибом | Шрифт поля |', '|---|---|---|---|---|---|---|---|---|');
    for (const j of r.join) lines.push(`| ${j.phone} | ${j.path} | ${j.actions} | ${j.msToJoined} | ${yes(j.joined)} | ${yes(j.inputAutofocused)} | ${yes(j.inputAboveFold)} | ${yes(j.buttonAboveFold)} | ${j.inputFontPx ?? ''} |`);
    lines.push('', 'Шрифт поля меньше 16px заставляет iOS зумить страницу при фокусе.', '');
  }
  const modeRows = Object.values(r.modes);
  if (modeRows.length) {
    lines.push('## Режимы', '', '| Режим | Старт | Подсказка старта | Состояний ТВ | Дольше всего без изменений, с | Телефоны без действия | Проблем | Лист |', '|---|---|---|---|---|---|---|---|');
    for (const m of modeRows) {
      if (m.crashed) { lines.push(`| ${m.mode} | сбой | ${m.crashed.split('\n')[0]} | | | | | |`); continue; }
      const issues = m.issues.toJSON ? m.issues.toJSON() : m.issues;
      lines.push(`| ${m.mode} | ${yes(m.started)} | ${m.startHint ?? ''} | ${m.tvStates} | ${m.longestStuckSec} | ${pct(m.phoneIdleShare)} | ${issues.length} | ${m.sheet ?? ''} |`);
    }
    lines.push('');
    for (const m of modeRows) {
      const issues = m.crashed ? [] : (m.issues.toJSON ? m.issues.toJSON() : m.issues);
      const phases = Object.entries(m.phases ?? {}).map(([phase, count]) => `${phase} ${count >= Math.ceil(r.players / 2) ? 'весь ряд' : count ? 'не все телефоны' : 'не успел'}`);
      if (!issues.length && !m.serverLog?.length && !phases.length) continue;
      lines.push(`### ${m.mode}`, '');
      if (phases.length) lines.push(`Фазы на всех экранах: ${phases.join(', ')}`, '');
      for (const i of issues) lines.push(`- ${i.kind} · ${i.who}${i.detail ? ` · ${i.detail}` : ''}${i.at.length ? ` · ${i.at.join(', ')}` : ''}`);
      for (const line of m.serverLog || []) lines.push(`- сервер: ${line.slice(0, 160)}`);
      lines.push('');
    }
  }
  if (r.site) {
    const issues = r.site.issues.toJSON ? r.site.issues.toJSON() : r.site.issues;
    lines.push('## Каталог site/', '', `Скриншоты: ${r.site.shots.map(s => `site/${s.full}`).join(', ')}`, '');
    for (const i of issues) lines.push(`- ${i.kind} · ${i.who}${i.detail ? ` · ${i.detail}` : ''}`);
    lines.push('');
  }
  lines.push('## Границы проверки', '', 'Это машинный прогон в headless Chrome на одном компьютере: реальные телефоны, Safari, слабый Wi-Fi, звук и веселье живых людей он не проверяет. Игроки-боты жмут случайные доступные кнопки, поэтому «застревание» может означать как баг, так и ожидание действия ведущего.');
  return lines.join('\n') + '\n';
}

function yes(v) { return v === true ? 'да' : v === false ? 'нет' : ''; }
function pct(v) { return v == null ? '' : `${Math.round(v * 100)}%`; }
function stamp() { return new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19); }
function log(text) { process.stderr.write(`[playtest] ${text}\n`); }

function parseArgs(list) {
  const result = {};
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    if (!item.startsWith('--')) continue;
    const [key, inline] = item.slice(2).split('=');
    if (inline !== undefined) result[key] = inline;
    else if (list[i + 1] && !list[i + 1].startsWith('--')) result[key] = list[++i];
    else result[key] = true;
  }
  return result;
}
