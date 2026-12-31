import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { readTargetedChecks, renderTaskReport, writeTaskReport } from './run.mjs';

const savedChecks = [
  {
    command: "node --test --test-name-pattern='^telephone host advances once per snapshot, including the transition to reveal$' games/kto-iz-nas/test/final-and-join.test.js",
    exitCode: 0,
    result: 'TAP ok 1, pass 1, fail 0. Шаги [0, 0] → [1, 1] → [1, 1]. Повтор с тем же токеном вернул 409 и сохранил шаг.',
  },
  {
    command: "node --test --test-name-pattern='^join recovers when SSE breaks after a POST timeout \\(first POST accepted\\)$' games/kto-iz-nas/test/final-and-join.test.js",
    exitCode: 0,
    result: 'TAP ok 1, pass 1, fail 0. После принятого POST, потери ответа, таймаута и обрыва SSE повтор сохранил ID и одну запись. Новая подписка вернула телефон в лобби со статусом «На связи».',
  },
];

function builderOutput(checks) {
  return `Ответ билдера\n\n\`\`\`targeted-checks\n${JSON.stringify(checks)}\n\`\`\`\n`;
}

function lastRound(firstOutput, secondOutput, firstCodeReview) {
  return {
    label: 'round-2', pass: true, gates: { ok: true }, autoBlockers: [],
    reviews: {}, bar: { reasons: [] }, playtest: null,
    targetedChecks: [
      { ...readTargetedChecks(firstOutput, 1), review: firstCodeReview?.targetedChecks },
      readTargetedChecks(secondOutput, 2),
    ],
  };
}

function reportStart(round) {
  return renderTaskReport('Проверка генератора отчёта', round).split('\n').slice(0, 40);
}

function assertCheck(lines, commandLine, resultLine) {
  const index = lines.indexOf(commandLine);
  assert.notEqual(index, -1, commandLine);
  assert.equal(lines[index + 1], resultLine);
}

test('итоговый отчёт сохраняет обе проверки первого раунда после раунда без запусков', () => {
  const lines = reportStart(lastRound(builderOutput(savedChecks), builderOutput([])));
  for (const { command, exitCode, result } of savedChecks) {
    assertCheck(lines, `- Раунд 1 · прошла · код выхода \`${exitCode}\` · \`${command}\``, `  ${result}`);
  }
  assert.ok(lines.includes('- Раунд 2: нет подтверждённых запусков'));
});

test('итоговый отчёт различает падение команды и повреждённый блок', () => {
  const check = { command: 'node --test failing-fixture.test.mjs', exitCode: 1, result: 'TAP not ok 1. AssertionError: expected one player, got two.' };
  const lines = reportStart(lastRound(builderOutput([check]), '```targeted-checks\n[\n```'));
  assertCheck(lines, `- Раунд 1 · упала · код выхода \`1\` · \`${check.command}\``, `  ${check.result}`);
  assert.ok(lines.includes('- Раунд 2: нет подтверждённых запусков'));
});

test('JSON-вердикт первого раунда даёт причину и команду в начале отчёта после раунда без ревью', () => {
  const code = JSON.parse(`{
    "verdict": "pass", "scores": {}, "blockers": [], "improvements": [], "summary": "Ревью завершено.",
    "targetedChecks": {
      "reason": "Причина из архива [снимок runTask](archive.events.jsonl).",
      "check": { "command": "node --test report.test.mjs", "exitCode": 0, "result": "Проверены оба раунда." }
    }
  }`);
  const lines = reportStart(lastRound(builderOutput(savedChecks), builderOutput([]), code));
  const heading = lines.indexOf('## Прицельные проверки ревьюера кода');
  assert.notEqual(heading, -1);
  assert.equal(lines[heading + 2], `- ${code.targetedChecks.reason}`);
  assert.equal(lines[heading + 3], '- `node --test report.test.mjs` · код выхода `0` · Проверены оба раунда.');
});

const reviewFile = process.env.SHUMY_REPORT_REVIEW_FILE;
if (reviewFile) {
  test('штатная запись REPORT.md сохраняет полученный вердикт и обе архивные проверки', () => {
    const code = JSON.parse(fs.readFileSync(reviewFile, 'utf8'));
    const dir = path.dirname(reviewFile);
    const round = lastRound(builderOutput(savedChecks), builderOutput([]), code);
    round.pass = code.verdict === 'pass';
    writeTaskReport(dir, 'Изолированная проверка генератора отчёта', round);
    const lines = fs.readFileSync(path.join(dir, 'REPORT.md'), 'utf8').split('\n').slice(0, 40);
    const { reason, check: { command, exitCode, result } } = code.targetedChecks;
    assertCheck(lines, `- ${reason}`, `- \`${command}\` · код выхода \`${exitCode}\` · ${result}`);
    for (const check of savedChecks) {
      assertCheck(lines, `- Раунд 1 · прошла · код выхода \`0\` · \`${check.command}\``, `  ${check.result}`);
    }
    assert.ok(lines.includes('- Раунд 2: нет подтверждённых запусков'));
    assert.ok(!lines.some(line => line.startsWith('Плейтест:')));
  });
}
