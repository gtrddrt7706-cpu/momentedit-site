#!/usr/bin/env node
/* ★★[NARR_LEDGER_1205 J-1205-05 ②] 나레이션 생성물을 한 명령으로 — 글 · 소리를 바꾼 PR 은 이것 하나를 돌린다(사람이 기억해서 넣던 생성물 누락을 막는다)
   쓰는 법: node scripts/narr-build.mjs            생성물 전부 + 원장
            node scripts/narr-build.mjs --ledger   원장만(소리 파일만 바꿨을 때 · 몇 초)
   순서(4-1 규칙 · 생성기 한 벌): rec-sec → 나레이션 패드 → 더빙 대본 → 타입캐스트 가져오기 → 성우별 대본 → 실청판 → 코스 이야기 → GAS 표식 도장 → 대본 검토판 → 원장
   원장: 계산 칸은 다시 쓰고, 사람 칸(picked · past · check)은 이어받는다 · 소리가 바뀐 줄은 옛 지문을 past 에 한 줄 남긴다(지우지 않는다)
   ★picked 는 여기서 채우지 않는다 — 대표님 확정은 1-0 이 듣기판 저장값을 읽어 적는다(설계 ④) · narr-check 가 빈 picked 를 막는다 */
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { LEDGER, ROOT0 as ROOT, computeRows, merge, render } from './lib/narr-ledger.mjs';

const ONLY_LEDGER = process.argv.includes('--ledger');
const STEPS = [
  ['node', 'scripts/rec-sec.mjs', '--write'],
  ['python3', 'scripts/build-narration-pad.py'],
  ['node', 'scripts/build-dubbing-script.mjs'],
  ['node', 'scripts/build-typecast-import.mjs', '--write'],
  ['node', 'scripts/build-voice-parts.mjs', '--write'],
  ['node', 'scripts/build-listen-all.mjs', '--out', 'listen-abb5d829.html', '--web'],
  ['node', 'scripts/build-course-story.mjs'],
  ['node', 'scripts/gen-deploy-fns.mjs', '--stamp'],
  ['node', 'scripts/build-script-review.mjs'],
];
if (!ONLY_LEDGER) for (const [cmd, ...a] of STEPS) {
  const t0 = Date.now();
  try { execFileSync(cmd, a, { cwd: ROOT, stdio: ['ignore', 'ignore', 'pipe'] }); }
  catch (e) { console.error(`✗ ${a.join(' ')} — ${String(e.stderr || e.message).trim().split('\n').slice(-3).join(' / ')}`); process.exit(1); }
  console.log(`  ✓ ${a.join(' ')} (${((Date.now() - t0) / 1000).toFixed(1)}초)`);
}
const P = path.join(ROOT, LEDGER);
let old = null;   /* 원장이 깨져 있으면 멈춘다 — 사람 칸(picked · past · check)을 빈 값으로 덮지 않게 */
if (fs.existsSync(P)) { try { old = JSON.parse(fs.readFileSync(P, 'utf8')); } catch (e) { console.error(`✗ ${LEDGER} 를 읽지 못했다(${e.message}) — git checkout -- ${LEDGER} 로 되돌린 뒤 다시`); process.exit(1); } }
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const rows = merge(await computeRows(ROOT), old, today);
fs.mkdirSync(path.dirname(P), { recursive: true }); fs.writeFileSync(P, render(rows));
const moved = rows.filter((r) => r.past.some((p) => p.until === today)).map((r) => r.no);
console.log(`ok 원장 ${rows.length}줄 · picked 빈칸 ${rows.filter((r) => !r.picked).length}` + (moved.length ? ` · 소리 바뀜(옛 지문 past 로) ${moved.join(', ')}` : ''));
