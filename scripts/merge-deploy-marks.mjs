#!/usr/bin/env node
// ★[GEN_NO_CONFLICT_1205 2026-12-05 0-E «생성물 충돌을 모든 방이 PR 마다 되풀이한다»] deploy-marks.json 충돌을 명령 하나로 푼다.
//   `git merge origin/main` 이 deploy-marks.json 에서 멈추면(다른 .gs 충돌은 먼저 손으로 푼 뒤):
//     node scripts/merge-deploy-marks.mjs        → 손으로 쓰는 칸(marks · newfn · files · contracts …)은 두 쪽 더한 것을 합치고
//                                                  (한쪽이 지운 줄은 지움) · 생성 칸(fns · vars …)은 생성기가 다시 만든 뒤 git add
//   --dry : 쓰지 않고 몇 줄이 합쳐지는지만 · --base/--ours/--theirs <파일> : 시험용(git 색인 대신 파일)
//   ★손으로 «<<<<<<<» 를 고르지 않는다 — 한쪽 표식이 조용히 빠지면 deployCheck 가 그 함수를 영영 안 본다.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const F = 'deploy-marks.json';
const GEN = ['fns', 'vars', 'triggers', 'columns', 'html', 'props', 'projects', '_생성', '_표식서명'];
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const dry = process.argv.includes('--dry');

function stage(n, file) {
  if (file) return JSON.parse(fs.readFileSync(file, 'utf8'));
  try { return JSON.parse(execFileSync('git', ['show', `:${n}:${F}`], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] }).toString()); }
  catch (e) { return null; }
}
const base = stage(1, arg('--base')) || {};
const ours = stage(2, arg('--ours'));
const theirs = stage(3, arg('--theirs'));
if (!ours || !theirs) {
  console.error(`★${F} 가 지금 충돌 중이 아니다(git 색인 2 · 3 단계가 없다) — git merge 가 멈춘 상태에서 돌린다.`);
  process.exit(2);
}

const key = (x) => JSON.stringify(x);
/* 배열: 우리 순서를 그대로 두고 저쪽이 더한 줄을 뒤에 붙인다 · 어느 한쪽이 지운 줄(바탕에는 있었는데)은 뺀다. */
function unionArr(b, o, t) {
  const B = new Set((b || []).map(key)), O = new Set((o || []).map(key)), T = new Set((t || []).map(key));
  const out = []; const seen = new Set();
  for (const x of o || []) { const k = key(x); if (B.has(k) && !T.has(k)) continue; if (!seen.has(k)) { seen.add(k); out.push(x); } }
  for (const x of t || []) { const k = key(x); if (B.has(k) && !O.has(k)) continue; if (!seen.has(k)) { seen.add(k); out.push(x); } }
  return out;
}
const merged = {}; const notes = [];
for (const k of new Set([...Object.keys(ours), ...Object.keys(theirs)])) {
  if (GEN.includes(k)) { if (k in theirs) merged[k] = theirs[k]; else if (k in ours) merged[k] = ours[k]; continue; }   // 생성기가 다시 만든다
  const b = base[k], o = ours[k], t = theirs[k];
  if (key(o) === key(t)) { if (o !== undefined) merged[k] = o; continue; }
  if (key(o) === key(b)) { if (t !== undefined) merged[k] = t; continue; }
  if (key(t) === key(b)) { if (o !== undefined) merged[k] = o; continue; }
  if (Array.isArray(o) && Array.isArray(t)) {
    merged[k] = unionArr(b, o, t);
    notes.push(`${k}: 우리 ${o.length} · 저쪽 ${t.length} → ${merged[k].length}`);
    continue;
  }
  merged[k] = t; notes.push(`★${k}: 두 쪽이 다르게 고침 — 저쪽(main) 값을 씀 · 눈으로 확인`);
}
console.log(notes.length ? notes.join('\n') : '손으로 쓰는 칸은 한쪽만 바뀜');
if (dry) { console.log(`(dry) marks ${(merged.marks || []).length}줄`); process.exit(0); }

/* 충돌 표식이 남은 .gs 가 있으면 생성기가 엉뚱한 목록을 만든다 — 먼저 멈춘다. */
const left = execFileSync('git', ['diff', '--name-only', '--diff-filter=U'], { cwd: ROOT }).toString().split('\n').filter((x) => x && x !== F);
if (left.length && !arg('--ours')) { console.error('★아직 충돌인 파일이 있다 — 먼저 풀고 다시 돌린다:\n  ' + left.join('\n  ')); process.exit(2); }
fs.writeFileSync(path.join(ROOT, F), JSON.stringify(merged, null, 1) + '\n');
execFileSync('node', ['scripts/gen-deploy-fns.mjs'], { cwd: ROOT, stdio: 'inherit' });
if (!arg('--ours')) execFileSync('git', ['add', F], { cwd: ROOT });
console.log(`✅ ${F} 합침 — marks ${(merged.marks || []).length}줄 · 생성 칸 다시 만듦${arg('--ours') ? '' : ' · git add 끝'}`);
