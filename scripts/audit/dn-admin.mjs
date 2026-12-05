#!/usr/bin/env node
/* ★★[DN_ADMIN_1204 2026-12-04 7부 J-1129-201 · 7-8] 성혼 선언 이름판 — 관리 화면 · 콘솔 계약(서버 쪽)을 진짜 GAS 함수로 잰다(가짜 고객 · 만들기는 mock · 실발송 0).
   ① 상태(why): notMade → making/failed → notChecked → okNow · person(가족 · 지인이 읽음) · 옛 초안(declHow 없음) = person
   ② okNow = ✓(그 파일 id) && 만들 때 이름(dn) · 예식일(dn2) = 지금 && 만들 때 안 = 지금 고른 안 — 바뀌면 nameChanged · dateChanged · optChanged(읽는 길은 저장을 안 바꾼다)
   ③ ✓ 는 쓸 수 있는 판에만 · 끄기는 언제나 · 다시 만들면 ✓ 풀림
   ④ 고침(같은 안 · 같은 이름) 최대 3판 · 안/이름/날짜가 바뀌어 다시 만드는 것은 새 첫 판
   ⑤ 스위치 DN_NAME off → 거절 · studio → 시험 예식만 · 4-1 _dnMake_ 없으면 «준비 중»
   ⑥ 들어 보기(adminRitualFileGet 'dn:<id>')는 그 부부 AI 폴더 안 · RFDN_ id 와 같을 때만 — 남의 id 는 거절
   ⑦ adminRitualFiles 꼴 — dn · dn2 = {id, okNow, why, …} · 이름 원문은 싣지 않는다 · 기존 칸 그대로
   ⑧ 30일 정리 — RFPERMKEYS 에 dn · dn2 · RFDN_ 지움 · 고객 «모두 지우기» 길도 RFDN_ 지움(소스)
   ⑨ 비용 — _vcCharLog(n, '이름판') 이 96 비용표에 «이름판»으로
   ⑬ [DECL_FIVE_1204 · DECL_DEF_A_1204 대표님 23:55] 다섯 안(C 뺌) · DN_DEF 'A' — 옛 'C' 초안 · declPick 없음 = 기본 A · 지킴: DN_DEF 가 비거나 안에 없으면 notPicked(만들기 · ✓ 거절 · id 빈칸 · decl.pick '')
   ⑭ [DN_DAY_MAX_1205] 하루 상한 V1 → 관리 화면도 V1 · 기록 · ✓ 그대로(MUT=capv4 → 빨강)
   MUT=nocheck 로 깨 보기(✓ 없이도 okNow) → ② ③ 이 빨강이어야 한다 · MUT=oldc(DN_PICKS 에 C 를 되살림) → ⑬ 빨강. 종료 코드 0 통과 · 1 실패 */
import fs from 'node:fs'; import path from 'node:path';
import { openWorld } from './_gasworld.mjs';
import { createRequire } from 'node:module';
const require_ = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
let fail = 0; const ok = (c, m, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 400)}`); if (!c) fail++; };
const { G, world } = openWorld();
const CODE = 'ME-TEST';
const draft = (S) => JSON.stringify({ _v: 3, S, summary: {} });
const w = world({ 개인코드: CODE, 신랑이름: '시험신랑', 신부이름: '시험신부', 예식일: '2027-05-15', [G.PROD_TRACK_COL.ritual]: draft({ on: { declare: 1 }, declHow: 'narr', declPick: 'A' }) }, { 상태: '확정' });
const P = G.PropertiesService.getScriptProperties();
['RFDN_', 'RFOK_', 'RFGONE_'].forEach((k) => P.deleteProperty(k + CODE));
/* AI 폴더 가짜 — 만들기 mock 이 여기에 파일을 둔다 */
const files = {}; let seq = 0;
const iter = (a) => { let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; };
const ai = { ids: [], getFiles: () => iter(ai.ids.map((x) => files[x])), getId: () => 'AI1' };
G._vcAiFolder = () => ai;
const mkFile = (name) => { const id = 'DN' + (++seq); files[id] = { getId: () => id, getName: () => name, isTrashed: () => false, getBlob: () => ({ getContentType: () => 'audio/mpeg', getBytes: () => [1, 2, 3] }) }; ai.ids.push(id); return id; };
const made = [];
G._dnMake_ = (code, o) => { made.push(o); if (o.groom === '실패') return { ok: false, error: '시험 실패' }; const id = mkFile('이름판 · ' + o.key + ' · ' + o.pick + '.mp3'); return { ok: true, id, name: '이름판 ' + o.key }; };
if (process.env.MUT === 'nocheck') G._rfOkIs_ = () => true;
if (process.env.MUT === 'busy0') G.DN_BUSY_MS = 0;
if (process.env.MUT === 'oldc') { G.DN_PICKS = G.DN_PICKS.concat('C'); G.DN_DEF = 'C'; }   // 깨 보기 — C 가 되살아나면 옛 'C' 초안이 «고른 안»으로 읽혀 ⑬ 빨강
if (process.env.MUT === 'splitall') G.DN_SPLIT = { A: 1, B: 1, D: 1, E: 1, F: 1 };   // 깨 보기 — 나뉜 안 목록이 decl-nar.js 와 다르면 ⑫ 빨강   // 깨 보기 — «만드는 중» 창이 없으면 두 번 누름이 지나간다(⑪ 빨강)
// ★[DECL_FIVE_1204] 실제 DN_SPLIT = {}(나뉜 안 없음 · 나뉘던 옛 C 는 빠졌다). 날짜 토막(dn2) 길은 GAS 에 남아 있어
//   ①~⑪ 은 «나뉜 안 하나(A)»를 흉내 내 그 길을 계속 잰다 · ⑫ 는 실제 값(DN_SPLIT_REAL)을 decl-nar.js 와 맞대 본다
const DN_SPLIT_REAL = G.DN_SPLIT; if (process.env.MUT !== 'splitall') G.DN_SPLIT = { A: 1 };
const setS = (S) => { w.C[G.PROD_TRACK_COL.ritual] = draft(S); };
const files0 = () => G.adminRitualFiles(CODE);
const st = (k) => { const r = files0()[k]; return r ? r.why + (r.okNow ? '+ok' : '') : 'none'; };

// ⑤ 스위치
P.deleteProperty('DN_NAME');
let r = G.adminDnMake(CODE, 'dn');
ok(r.ok === false && /꺼져/.test(r.error) && !made.length, '⑤ DN_NAME 없음(off) → 만들기 거절', r);
P.setProperty('DN_NAME', 'studio'); P.deleteProperty('VOICE_STUDIO_CODES');
r = G.adminDnMake(CODE, 'dn');
ok(r.ok === false && !made.length, '⑤ studio · 시험 예식 아님 → 거절', r);
P.setProperty('VOICE_STUDIO_CODES', CODE);
const realMake = G._dnMake_; G._dnMake_ = undefined;
r = G.adminDnMake(CODE, 'dn');
ok(r.ok === false && /준비 중/.test(r.error), '⑤ 4-1 _dnMake_ 없음 → «준비 중»', r); G._dnMake_ = realMake;

// ① 상태
ok(st('dn') === 'notMade' && st('dn2') === 'notMade', '① 처음 → notMade', [st('dn'), st('dn2')]);
setS({ on: { declare: 1 }, declPick: 'A' });
ok(st('dn') === 'person', '① 옛 초안(declHow 없음) → person', st('dn'));
setS({ on: { declare: 1 }, declHow: 'narr', declPick: 'A' });
r = G.adminDnMake(CODE, 'dn');
ok(r.ok && made.length === 1 && made[0].groom === '시험신랑' && made[0].pick === 'A' && st('dn') === 'notChecked', '① 만들기 → notChecked(확인 전) · mock 에 이름 · 안이 갔다', [r, made[0]]);
r = G.adminDnMake(CODE, 'dn2');
ok(r.ok && made[1].date === '2027-05-15' && st('dn2') === 'notChecked', '① 날짜 토막 만들기 → notChecked · 예식일이 갔다', made[1]);

// ③ ✓
r = G.adminRitualFileOk(CODE, 'dn', true, '');
ok(r.ok && st('dn') === '+ok', '③ ✓ → okNow(why 빈칸)', st('dn'));
G.adminRitualFileOk(CODE, 'dn2', true, '');
const F = files0();
ok(F.dn.okNow === true && F.dn2.okNow === true && typeof F.dn.id === 'string' && F.dn.id && 'why' in F.dn, '⑦ 콘솔 계약 dn · dn2 = {id, okNow, why}', F.dn);
ok(!/시험신랑|시험신부/.test(JSON.stringify(F.dn) + JSON.stringify(F.dn2) + JSON.stringify(F.decl)) && F.decl.how === 'narr' && F.decl.pick === 'A', '⑦ 이름 원문은 싣지 않는다 · decl{how, pick}', F.decl);
ok(Array.isArray(F.files) && 'okMap' in F && 'prep' in F, '⑦ 기존 칸(files · okMap · prep)은 그대로');

// ② 바뀜 — 읽는 길은 저장을 안 바꾼다
const okBefore = P.getProperty('RFOK_' + CODE);
w.C.신랑이름 = '시험신랑이';
ok(st('dn') === 'nameChanged' && st('dn2') === '+ok', '② 이름 바뀜 → dn nameChanged · dn2 는 그대로 ok', [st('dn'), st('dn2')]);
ok(P.getProperty('RFOK_' + CODE) === okBefore, '② 읽는 길(adminRitualFiles)은 저장된 ✓ 를 바꾸지 않는다');
r = G.adminRitualFileOk(CODE, 'dn', true, '');
ok(r.ok === false && /이름이 바뀌었어요/.test(r.error), '③ 이름 바뀐 판에는 ✓ 를 못 단다', r);
ok(G._dnOkNow_(CODE, 'dn') === false && G._dnOkNow_(CODE, 'dn2') === true, '② _dnOkNow_ 한 곳 = 콘솔 · 들어 보기 값');
w.C.신랑이름 = '시험신랑';
ok(st('dn') === '+ok', '② 이름을 되돌리면 다시 ok(같은 판 · ✓ 그대로)');
w.C.예식일 = '2027-06-20';
ok(st('dn2') === 'dateChanged' && st('dn') === '+ok', '② 예식일 바뀜 → dn2 dateChanged', st('dn2'));
w.C.예식일 = '2027-05-15';
setS({ on: { declare: 1 }, declHow: 'narr', declPick: 'E' });
ok(st('dn') === 'optChanged' && st('dn2') === 'notNeeded' && files0().dn.opt === 'A' && files0().dn2.id === '', '② 안 바뀜(A → E) → dn optChanged · E 는 나뉘지 않은 안이라 dn2 notNeeded(id 빈칸)', [files0().dn, files0().dn2]);

// ④ 고침 셈 · 안 바뀜은 새 첫 판
r = G.adminDnMake(CODE, 'dn');
ok(r.ok && files0().dn.n === 1 && st('dn') === 'notChecked' && !JSON.parse(P.getProperty('RFOK_' + CODE) || '{}').dn, '④ 안이 바뀌어 다시 만듦 → 새 첫 판(n 1) · ✓ 풀림', files0().dn);
G.adminDnMake(CODE, 'dn'); G.adminDnMake(CODE, 'dn');
ok(files0().dn.n === 3, '④ 같은 안 · 같은 이름으로 고침 → 2 · 3판', files0().dn.n);
r = G.adminDnMake(CODE, 'dn');
ok(r.ok === false && /3판/.test(r.error) && files0().dn.n === 3, '④ 4판째는 거절', r);
w.C.신랑이름 = '실패';
r = G.adminDnMake(CODE, 'dn');
ok(r.ok === false && r.ecode === 'V4' && st('dn') === 'failed', '① 만들기 실패 → failed · V4', [r, st('dn')]);
w.C.신랑이름 = '시험신랑';

// ⑩ [7-0 검토 ①] 이름 — 빈 이름만 막고 외국 · 띄어 쓴 · 4자 넘는 이름은 만든다(스튜디오가 귀로 확인)
w.C.신랑이름 = 'Daniel  Choi'; w.C.신부이름 = '응우옌 반 안';
r = G.adminDnMake(CODE, 'dn');
ok(r.ok && made[made.length - 1].groom === 'Daniel Choi' && made[made.length - 1].bride === '응우옌 반 안', '⑩ 한글 아닌 이름 · 띄어 쓴 다섯 자 → 만들기 지남(띄어쓰기 그대로 · 두 칸은 한 칸)', [r.error, made[made.length - 1]]);
w.C.신랑이름 = ''; r = G.adminDnMake(CODE, 'dn');
ok(r.ok === false && /비었거나/.test(r.error), '⑩ 빈 이름 → 거절', r);
w.C.신랑이름 = '가나\n다라'; r = G.adminDnMake(CODE, 'dn');
ok(r.ok === false, '⑩ 줄바꿈 든 이름 → 거절', r);
w.C.신랑이름 = '가'.repeat(21); r = G.adminDnMake(CODE, 'dn');
ok(r.ok === false, '⑩ 21자 → 거절', r);
w.C.신랑이름 = '시험신랑'; w.C.신부이름 = '시험신부';
// ⑪ [7-0 검토 ②] 두 번 누름 · 멈춘 «만드는 중» — 잠금 없이 6분 창
{ const rec = JSON.parse(P.getProperty('RFDN_' + CODE) || '{}'); rec.dn = Object.assign({}, rec.dn, { st: 'making', t: Date.now() - 60 * 1000 }); P.setProperty('RFDN_' + CODE, JSON.stringify(rec));
  const n0 = made.length; r = G.adminDnMake(CODE, 'dn');
  ok(r.ok === false && /만드는 중이에요/.test(r.error) && made.length === n0, '⑪ 만드는 중(1분 전 시작) → 다시 누름 거절 · 만들기 안 부름', r);
  ok(st('dn') === 'making', '⑪ 6분 안 = making', st('dn'));
  rec.dn.t = Date.now() - 7 * 60 * 1000; P.setProperty('RFDN_' + CODE, JSON.stringify(rec));
  ok(st('dn') === 'failed' && files0().dn.stalled === true, '⑪ 6분 지난 making → failed(stalled) · 읽기만', files0().dn);
  r = G.adminDnMake(CODE, 'dn');
  ok(r.ok && made.length === n0 + 1 && st('dn') === 'notChecked', '⑪ 멈춘 판은 다시 만들 수 있다', r); }
// ⑫ [DN_SPLIT_SYNC · 7-0 J-200 C 바뀜] 날짜 토막 판(dn2)은 콘솔 큐로 나뉜 안에만 — 원천 decl-nar.js(본문 [큐] 표시 2개 이상)와 GAS DN_SPLIT 이 같은가
if (process.env.MUT !== 'splitall') G.DN_SPLIT = DN_SPLIT_REAL;   // [DECL_FIVE_1204] ⑫ 부터는 실제 값
{ const D = require_(path.join(ROOT, 'assets/decl-nar.js'));
  const want = D.ORDER.filter((v) => ((D.PICKS[v].body || '').match(/\[[^\]]+\]/g) || []).length > 1).sort();
  ok(JSON.stringify(Object.keys(G.DN_SPLIT).sort()) === JSON.stringify(want), '⑫ GAS DN_SPLIT = decl-nar.js 의 나뉜 안', [Object.keys(G.DN_SPLIT), want]);
  const wantD = D.ORDER.filter((v) => /\{close\}/.test(D.PICKS[v].body || '')).sort();
  ok(JSON.stringify(Object.keys(G.DN_HAS_DATE).sort()) === JSON.stringify(wantD), '⑫ GAS DN_HAS_DATE = decl-nar.js 본문에 날짜 자리({close})가 있는 안 [DN_HAS_DATE_SYNC]', [Object.keys(G.DN_HAS_DATE), wantD]); }
// 나뉘지 않은 안(E · 지금 고른 안) — 이름판 한 판에 날짜까지 · dn2 는 만들지 않는다
r = G.adminDnMake(CODE, 'dn2');
ok(r.ok === false && /날짜 토막이 따로 없어요/.test(r.error), '⑫ 나뉘지 않은 안에서 dn2 만들기 → 거절', r);
ok(files0().dn.why !== 'dateChanged', '⑫ (앞) 지금 예식일로 만든 판');
{ const wy = w.C.예식일; w.C.예식일 = '2027-07-01';
  ok(st('dn') === 'dateChanged' && st('dn2') === 'notNeeded', '⑫ 나뉘지 않은 안 · 예식일 바뀜 → dn dateChanged(날짜가 이 한 판에)', [st('dn'), st('dn2')]);
  w.C.예식일 = wy; }
// 날짜 자리가 없는 안(D · [DECL_FIVE_1204] «…선언합니다.»에서 끝) — 예식일이 바뀌어도 이름판은 그대로(헛걸림 없음) [DN_HAS_DATE_SYNC] · 실제 값으로 잰다
{ const keepD = G.DN_HAS_DATE; if (process.env.MUT === 'datealways') G.DN_HAS_DATE = Object.assign({}, keepD, { D: 1 });   // 깨 보기 datealways — D 도 날짜를 묶으면 헛걸림이 나 빨강
  setS({ on: { declare: 1 }, declHow: 'narr', declPick: 'D' });
  r = G.adminDnMake(CODE, 'dn'); const mD = made[made.length - 1];
  ok(r.ok && mD.pick === 'D' && mD.hasDate === false && mD.split === false, '⑫ D 만들기 → 날짜 없는 한 판(hasDate false)', [r.error, mD]);
  G.adminRitualFileOk(CODE, 'dn', true, '');
  const wy = w.C.예식일; w.C.예식일 = '2027-07-01';
  ok(st('dn') === '+ok' && st('dn2') === 'notNeeded', '⑫ D 날짜 없음 → 예식일 바뀌어도 이름판 안 풀림', [st('dn'), st('dn2')]);
  w.C.예식일 = wy; G.DN_HAS_DATE = keepD; }
// ⑬ [DECL_DEF_A_1204 대표님 23:55] 기본값 A — 옛 'C' 초안 · declPick 없음 = 기본 A(빌더 A 눌림과 같은 뜻)
for (const [lab, S] of [['옛 C 초안', { on: { declare: 1 }, declHow: 'narr', declPick: 'C' }], ['declPick 없음', { on: { declare: 1 }, declHow: 'narr' }]]) {
  setS(S); const F2 = files0();
  ok(F2.decl.pick === 'A' && F2.decl.how === 'narr' && st('dn') !== 'notPicked', `⑬ ${lab} → 기본 A(decl.pick 'A' · notPicked 아님)`, [F2.decl, st('dn')]);
}
// ⑬ [DECL_FIVE_1204 · 7-0 안] 지킴 — DN_DEF 가 비거나 안에 없는 값이면 안 고름(notPicked · 만들기 · ✓ 거절 · id 빈칸 · decl.pick '')
for (const def of ['', 'C']) { const keepDef = G.DN_DEF; G.DN_DEF = def;
  for (const [lab, S] of [['옛 C 초안', { on: { declare: 1 }, declHow: 'narr', declPick: 'C' }], ['declPick 없음', { on: { declare: 1 }, declHow: 'narr' }]]) {
    if (process.env.MUT === 'oldc' && lab === '옛 C 초안') continue;   // oldc 는 C 를 되살린 판 — 위 «기본 A» 칸이 빨강이면 된다
    setS(S); const F2 = files0(), tag = `DN_DEF '${def}' · ${lab}`;
    ok(st('dn') === 'notPicked' && st('dn2') === 'notPicked' && F2.dn.id === '' && F2.dn2.id === '' && F2.decl.pick === '' && F2.decl.how === 'narr', `⑬ ${tag} → notPicked · id 빈칸 · decl.pick ''`, [F2.dn, F2.decl]);
    const n0 = made.length; r = G.adminDnMake(CODE, 'dn');
    ok(r.ok === false && /고르지 않았어요/.test(r.error) && made.length === n0, `⑬ ${tag} → 만들기 거절`, r);
    r = G.adminRitualFileOk(CODE, 'dn', true, '');
    ok(r.ok === false && /고르지 않았어요/.test(r.error), `⑬ ${tag} → ✓ 거절`, r);
    ok(G._dnOkNow_(CODE, 'dn') === false, `⑬ ${tag} → 콘솔 okNow 거짓`);
  }
  G.DN_DEF = keepDef; }
ok(JSON.stringify(G.DN_PICKS) === JSON.stringify(require_(path.join(ROOT, 'assets/decl-nar.js')).ORDER) && G.DN_DEF === require_(path.join(ROOT, 'assets/decl-nar.js')).DEF, '⑬ GAS DN_PICKS · DN_DEF = decl-nar.js ORDER · DEF', [G.DN_PICKS, G.DN_DEF]);
setS({ on: { declare: 1 }, declHow: 'narr', declPick: 'E' });
// ⑥ 들어 보기
const idNow = files0().dn.id;
r = G.adminRitualFileGet(CODE, 'dn:' + idNow);
ok(r.ok && r.data && r.key === 'dn', '⑥ 이름판 들어 보기 → base64', r.key);
const other = mkFile('남의 파일');
r = G.adminRitualFileGet(CODE, 'dn:' + other);
ok(r.ok === false, '⑥ RFDN_ id 가 아닌 파일 id → 거절(같은 폴더 안이어도)', r);
ai.ids = ai.ids.filter((x) => x !== idNow);
r = G.adminRitualFileGet(CODE, 'dn:' + idNow);
ok(r.ok === false, '⑥ AI 폴더에 없는 파일 → 거절');

// ⑧ 30일 정리
const today = G._kstYmd(new Date());
P.setProperty('RF_' + CODE, 'FOLD'); ['RFPERM_', 'RFPERMKEYS_', 'RFPREP_'].forEach((k) => P.deleteProperty(k + CODE));
const wy0 = w.C.예식일; w.C.예식일 = G._pgAddDays_(today, -40);
G.DriveApp = { getFolderById: () => ({ getFiles: () => iter([]), getFolders: () => iter([]) }) }; G._vcPurge = () => {};
G._pgVoiceFiles_(true, today);
const keys = P.getProperty('RFPERMKEYS_' + CODE) || '';
ok(/"dn"/.test(keys) && /"dn2"/.test(keys) && !P.getProperty('RFDN_' + CODE) && !/시험신랑/.test(keys), '⑧ 30일 정리 → 열쇠에 dn · dn2 · RFDN_ 지움(이름 원문 없음)', keys);
w.C.예식일 = wy0;
const g80 = fs.readFileSync(path.join(ROOT, 'automation/platform/80_production.gs'), 'utf8');
ok(/props\.deleteProperty\('RFPREP_' \+ code\); \} catch \(e\) \{\} try \{ props\.deleteProperty\('RFDN_' \+ code\); \} catch \(e\) \{\}/.test(g80), '⑧ 고객 «모두 지우기» 길도 RFDN_ 를 지운다(소스)');
const g70 = fs.readFileSync(path.join(ROOT, 'automation/platform/70_journey.gs'), 'utf8');
ok(/\/\^\(mr\|fx\|bl\|sp\|dn\|dn2\)\$\//.test(g70), '⑧ 두 분 화면 «지운 파일» 열쇠 목록에 dn · dn2');

// ⑨ 비용
const cost = []; const realLog = G.handleAiCostLog; G.handleAiCostLog = (b) => { cost.push(b); return { ok: true }; };
G._vcCharLog(25, '이름판'); G._vcCharLog(10);
ok(cost[0] && cost[0].surface === '이름판' && cost[0].in === 25 && cost[1].surface === '목소리', '⑨ _vcCharLog(n, «이름판») → 비용표 «이름판» · 기본은 «목소리»', cost);
G.handleAiCostLog = realLog;
// ⑭ [DN_DAY_MAX_1205] 하루 상한(4-1 _dnMake_ 가 V1) — 관리 화면도 V1 · 판 · 고침 셈 · ✓ 그대로
{ setS({ on: { declare: 1 }, declHow: 'narr', declPick: 'E' }); P.setProperty('DN_NAME', 'on');
  const before = P.getProperty('RFDN_' + CODE), okBefore = P.getProperty('RFOK_' + CODE), realMake2 = G._dnMake_;
  G._dnMake_ = (code, o) => (process.env.MUT === 'capv4' ? { ok: false, error: '상한' } : { ok: false, ecode: 'V1', error: '오늘 이름판 만들기 상한(40번)을 넘었어요' });
  const rr = G.adminDnMake(CODE, 'dn'); G._dnMake_ = realMake2;
  ok(rr.ok === false && rr.ecode === 'V1' && /상한/.test(rr.error) && JSON.stringify(JSON.parse(P.getProperty('RFDN_' + CODE) || '{}')) === JSON.stringify(JSON.parse(before || '{}')) && P.getProperty('RFOK_' + CODE) === okBefore, '⑭ 상한 V1 → 관리 화면도 V1 · 이름판 기록 · ✓ 그대로(고침 한 판 안 먹음)', { rr, before, after: P.getProperty('RFDN_' + CODE), okBefore, okAfter: P.getProperty('RFOK_' + CODE) }); }
console.log(fail ? `\nDN_ADMIN FAIL ${fail}` : '\nDN_ADMIN OK'); process.exit(fail ? 1 : 0);
