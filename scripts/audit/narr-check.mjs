#!/usr/bin/env node
/* ★★[NARR_LEDGER_1205 J-1205-05 ③] 나레이션 원장 대조 — 가벼운 CI(1분 안 · 브라우저 없음) · 소리 파일만 바꾼 PR 에도 돈다
   막는 것(설계 ② · ④ · ⑤):
   ① 지문   원장 sha256 = 실제 소리 파일(소리를 바꾸고 원장을 안 고치면 빨강)
   ② 원장   계산 칸(글 · 장면 · 조건 · 원본 자리 · 줄 목록) = 지금 저장소로 계산한 값 → 아니면 «node scripts/narr-build.mjs»
   ③ 글     엔진이 그 줄을 내는 자리의 글 = 원장 글(= 녹음 대본) · 알려진 숙제(check 칸)만 예외
   ④ 확정   base 원장에 없던 줄 · 소리나 글이 바뀐 줄은 picked 가 base 와 달라야(새로 적혀야) 한다 · base 에 원장이 없으면(첫 판) 빈 picked 수만 알린다
            소리가 바뀐 줄 · 새 줄은 picked = «P번호 · 지문 12자»(docs 번호원장) · 12자 ≠ 올린 소리면 빨강 [LEDGER_P_SHA_1206]
   ⑤ 다른 눈 PR 이 원장 · 나레이션 소리를 바꾸면 PR 본문에 «0-D 확인: <링크>» 한 줄(로컬에서는 건너뜀)
   ⑥ 생성물 gen-fresh(녹음 대본 생성물) · rec-sec(소리 길이 표) — 소리만 바꾼 PR 에서 길이 표가 낡는 것을 막는다
   쓰는 법: node scripts/audit/narr-check.mjs [--base <git 참조>] · --selftest(깨 보기) · 종료 코드 1 = 빨강 */
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { LEDGER, HUMAN, ROOT0 as ROOT, computeRows, keyOf } from '../lib/narr-ledger.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; };
const CALC = ['scene', 'cond', 'cond_src', 'order', 'text', 'file', 'sha256', 'src', 'voice', 'tempo', 'layer', 'status'];
const same = (a, b) => JSON.stringify(a == null ? null : a) === JSON.stringify(b == null ? null : b);

export function judge({ led, rows, base, pr }) {
  const red = [], note = [];
  const L = {}; (led.rows || []).forEach((r) => { L[keyOf(r)] = r; });
  const C = {}; rows.forEach((r) => { C[keyOf(r)] = r; });
  const B = base ? Object.fromEntries((base.rows || []).map((r) => [keyOf(r), r])) : null;
  for (const k of Object.keys(C)) if (!L[k]) red.push(`② 원장에 없는 줄 ${k} — node scripts/narr-build.mjs --ledger`);
  for (const k of Object.keys(L)) if (!C[k]) red.push(`② 원장에만 있는 줄 ${k}(실청 기준에서 빠졌거나 파일 없음) — node scripts/narr-build.mjs --ledger`);
  for (const [k, c] of Object.entries(C)) { const l = L[k]; if (!l) continue;
    if (l.sha256 !== c.sha256) red.push(`① 지문 다름 ${k} — 소리 파일이 원장과 다르다(${String(l.sha256).slice(0, 12)} → ${c.sha256.slice(0, 12)}) · node scripts/narr-build.mjs 뒤 picked 를 적을 것`);
    const diff = CALC.filter((f) => f !== 'sha256' && !same(l[f], c[f]));
    if (diff.length) red.push(`② 계산 칸 다름 ${k}: ${diff.join(' · ')} — node scripts/narr-build.mjs --ledger`);
    if (c.engine_text != null && c.engine_text !== c.text && !l.check) red.push(`③ 엔진 글 ≠ 녹음 대본 ${k}: «${c.engine_text.slice(0, 40)}» / «${c.text.slice(0, 40)}»`);
    for (const f of HUMAN) if (f === 'past' && l[f] != null && !Array.isArray(l[f])) red.push(`② past 는 목록이어야 ${k}`);
    if (B) { const b = B[k];
      if (!b && !l.picked) red.push(`④ 새 줄인데 picked 없음 ${k} — 대표님 확정(듣기판 저장값)을 1-0 이 적은 뒤 반영`);
      else if (b && (b.sha256 !== l.sha256 || b.text !== l.text) && (l.picked || '') === (b.picked || '')) red.push(`④ 소리나 글이 바뀌었는데 picked 가 그대로 ${k} — 새 확정 기록을 적을 것`);
      /* ★[LEDGER_P_SHA_1206 CEO 12/06 09:27 «사이트 소리 지문 = 원장 지문 · 한 줄이라도 다르면 병합 막힘»] 새 줄 · 소리가 바뀐 줄의 picked 는 docs «듣기표_고른기록_번호원장» 번호 + 사이트 소리 지문 앞 12자 — «P0015 · 3ae166ffd28e …» · 그 12자가 지금 소리 파일과 다르면 빨강(원장에 적은 소리와 올린 소리가 다르다) */
      if (!b || b.sha256 !== l.sha256) { const m = /^(P\d{4})\s*·\s*([0-9a-f]{12})\b/.exec(l.picked || '');
        if (!m) red.push(`④ 소리가 바뀐 줄 ${k} — picked 가 «P번호 · 지문 12자» 꼴이 아니다(«${String(l.picked || '').slice(0, 30)}») · docs 번호원장의 번호와 이 소리 지문 ${String(c.sha256).slice(0, 12)} 을 적을 것`);
        else if (m[2] !== String(c.sha256).slice(0, 12)) red.push(`④ 원장 지문 ≠ 사이트 소리 ${k} — ${m[1]} 에 적은 ${m[2]} · 올린 소리 ${String(c.sha256).slice(0, 12)}`); } } }
  if (!B) note.push(`첫 판(base 에 원장 없음) — picked 빈칸 ${(led.rows || []).filter((r) => !r.picked).length}/${(led.rows || []).length} · 1-0 이 채운다`);
  if (pr && pr.touched && !/0-D\s*확인\s*[:：]\s*\S+/.test(pr.body || '')) red.push('⑤ PR 본문에 «0-D 확인: <링크>» 줄이 없다 — 원장 · 나레이션 소리를 바꾼 PR 은 0-D 가 맞춰 본 뒤 병합');
  return { red, note };
}

/* ★[PR_BODY_FRESH_1206] 이벤트 파일의 본문은 PR 을 연 때(또는 마지막 푸시 때) 것이다 — 0-D 가 확인 링크를 본문에 적은 뒤 «다시 돌리기»로 받게, 토큰이 있으면 지금 본문을 API 로 읽는다(못 읽으면 이벤트 본문) */
async function freshBody(e) {
  const tok = process.env.GH_TOKEN || process.env.GITHUB_TOKEN, repo = process.env.GITHUB_REPOSITORY;
  if (!tok || !repo || !e.pull_request.number || typeof fetch !== 'function') return null;
  try { const r = await fetch(`https://api.github.com/repos/${repo}/pulls/${e.pull_request.number}`, { headers: { authorization: `Bearer ${tok}`, accept: 'application/vnd.github+json' } }); if (!r.ok) return null; const j = await r.json(); return typeof j.body === 'string' ? j.body : null; } catch { return null; }
}
async function prInfo(baseRef) {
  const ev = process.env.GITHUB_EVENT_PATH; if (!ev || !fs.existsSync(ev)) return null;
  let e; try { e = JSON.parse(fs.readFileSync(ev, 'utf8')); } catch { return null; }
  if (!e.pull_request) return null;
  let names = []; try { names = execFileSync('git', ['diff', '--name-only', `${e.pull_request.base.sha}...${e.pull_request.head.sha}`], { cwd: ROOT, encoding: 'utf8' }).split('\n'); } catch {}
  const touched = names.some((n) => n === LEDGER || /^assets\/audio\/(narration\/\d+_.*\.mp3|narration\/_recorded\.json|declare\/narr-.*\.mp3)$/.test(n));
  const fb = touched ? await freshBody(e) : null;
  return { body: fb != null ? fb : (e.pull_request.body || ''), touched };
}
function baseLedger(ref) {
  try { return JSON.parse(execFileSync('git', ['show', `${ref}:${LEDGER}`], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); } catch { return null; }
}

if (process.argv.includes('--selftest')) {
  const rows = await computeRows(ROOT); const mk = () => ({ rows: rows.map(({ engine_text, ...r }) => Object.assign({}, r, { picked: '20261205_test', past: [] })) });
  const base = mk(); let ok = 0, n = 0; const t = (name, want, got) => { n++; if (want === got) ok++; else console.log('✗ 깨 보기', name, '— 기대', want, '받음', got); };
  t('그대로 = 초록', 0, judge({ led: mk(), rows, base }).red.length);
  { const l = mk(); l.rows[3].sha256 = 'f'.repeat(64); t('① 지문 바꿈 = 빨강', true, judge({ led: l, rows, base }).red.some((x) => x.startsWith('①'))); }
  { const l = mk(); l.rows[5].text += ' 덧말'; t('② 글 바꿈 = 빨강', true, judge({ led: l, rows, base }).red.some((x) => x.startsWith('②'))); }
  { const l = mk(); l.rows.pop(); t('② 줄 빠짐 = 빨강', true, judge({ led: l, rows, base }).red.some((x) => x.includes('원장에 없는 줄'))); }
  { const b = mk(); b.rows.pop(); const l = mk(); l.rows[l.rows.length - 1].picked = ''; t('④ 새 줄 picked 없음 = 빨강', true, judge({ led: l, rows, base: b }).red.some((x) => x.startsWith('④'))); }
  { const b = mk(); b.rows[7].sha256 = '0'.repeat(64); t('④ 소리 바뀜 · picked 그대로 = 빨강', true, judge({ led: mk(), rows, base: b }).red.some((x) => x.startsWith('④'))); }
  { const b = mk(); b.rows[7].sha256 = '0'.repeat(64); const l = mk(); l.rows[7].picked = '20261206_new'; t('④ 소리 바뀜 · picked 새로(P번호 없음) = 빨강', true, judge({ led: l, rows, base: b }).red.some((x) => x.includes('P번호'))); }
  { const r2 = rows.map((r) => Object.assign({}, r)); const i = r2.findIndex((r) => r.engine_text != null); r2[i].engine_text = r2[i].text + '!'; t('③ 엔진 글 다름 = 빨강', true, judge({ led: mk(), rows: r2, base }).red.some((x) => x.startsWith('③'))); }
  { const b = mk(); b.rows[7].sha256 = '0'.repeat(64); const l = mk(); l.rows[7].picked = 'P0015 · ' + rows[7].sha256.slice(0, 12) + ' · 11/30 고름'; t('④ P번호 · 지문 맞음 = 초록', 0, judge({ led: l, rows, base: b }).red.length); }
  { const b = mk(); b.rows[7].sha256 = '0'.repeat(64); const l = mk(); l.rows[7].picked = 'P0015 · ' + 'a'.repeat(12); t('④ P번호 지문 ≠ 소리 = 빨강', true, judge({ led: l, rows, base: b }).red.some((x) => x.includes('원장 지문'))); }
  { const b = mk(); b.rows.pop(); const l = mk(); l.rows[l.rows.length - 1].picked = '20261206_free'; t('④ 새 줄 · P번호 없음 = 빨강', true, judge({ led: l, rows, base: b }).red.some((x) => x.includes('P번호'))); }
  t('⑤ 0-D 줄 없음 = 빨강', true, judge({ led: mk(), rows, base, pr: { touched: true, body: '본문' } }).red.some((x) => x.startsWith('⑤')));
  t('⑤ 0-D 줄 있음 = 초록', 0, judge({ led: mk(), rows, base, pr: { touched: true, body: '0-D 확인: https://x/1' } }).red.length);
  console.log(ok === n ? `ok narr-check 깨 보기 ${n}개 맞음` : `narr-check 깨 보기 빨강 ${n - ok}/${n}`); process.exit(ok === n ? 0 : 1);
}

const t0 = Date.now();
const P = path.join(ROOT, LEDGER);
if (!fs.existsSync(P)) { console.log(`✗ [NARR_LEDGER_1205] ${LEDGER} 없음 — node scripts/narr-build.mjs`); process.exit(1); }
const led = JSON.parse(fs.readFileSync(P, 'utf8'));
const rows = await computeRows(ROOT);
const baseRef = arg('--base', process.env.GITHUB_BASE_REF ? 'origin/' + process.env.GITHUB_BASE_REF : 'origin/main');
const { red, note } = judge({ led, rows, base: baseLedger(baseRef), pr: await prInfo(baseRef) });
for (const [s, why] of [['scripts/audit/gen-fresh.mjs', '⑥ 녹음 대본 생성물'], ['scripts/audit/rec-sec.mjs', '⑥ 소리 길이 표(REC_SEC)']]) {
  try { execFileSync('node', [s], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { red.push(`${why} 낡음 — node scripts/narr-build.mjs · ${String(e.stdout || '').trim().split('\n').slice(-1)[0] || ''}`); } }
red.slice(0, 40).forEach((x) => console.log('✗', x)); note.forEach((x) => console.log('·', x));
const sec = ((Date.now() - t0) / 1000).toFixed(1);
console.log(red.length ? `NARR_LEDGER_1205 빨강 ${red.length} (${sec}초)` : `NARR_LEDGER_1205 OK — 원장 ${led.rows.length}줄 · 지문 · 글 · 생성물 맞음 (${sec}초)`);
process.exit(red.length ? 1 : 0);
