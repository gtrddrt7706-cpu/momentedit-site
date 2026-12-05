// [SCRIPT_PURGE_1130] 붙여 넣은 원고 글 예식 뒤 30일 자동 삭제 — 진짜 70_journey _pgScripts_ · _scriptPurgeState_ 를 샌드박스 여러 줄 시트로 부른다.
//   스위치 꺼짐 = 0 · PG.LIVE 꺼짐 = 세기만 · 30일 지남 = S.tx 두 칸만 비움(다른 식순 값 그대로) · 20일 = 그대로 · 켜는 날 이미 지난 분 = 켜는 날 + 7일 · 원고 없음 = 0 · 다시 안 셈.
//   사용: node scripts/audit/script-purge.mjs  (MUT=all 로 깨 보기 — 다른 식순 값까지 지우면 빨강)
import { openWorld, kstAhead } from './_gasworld.mjs';
let fail = 0; const ok = (c, l, d) => { if (c) console.log('  ✅ ' + l); else { fail++; console.log('  ❌ ' + l + (d ? ' — ' + d : '')); } };
const { G, world, HEADERS } = openWorld(); world({}, {});
const today = kstAhead(0), ago = (n) => kstAhead(-n);
const rd = (tx) => G._prodPack({ ritualDraft: { _v: 3, S: { on: { bless: 1, free: 1 }, songWho: 'gfr', tx: Object.assign({ 'vow.g': '서약 글은 남는다' }, tx) }, summary: {} } }, { full: true }).cols;
const row = (i, wed, tx) => Object.assign({ 개인코드: 'ME-S' + i, 신랑이름: '시험신랑' + i, 신부이름: '시험신부' + i, 현재단계: '결과물전달', 예식일: wed }, rd(tx));
let C;
const reset = () => { C = [row(1, ago(31), { 'bless.p': '덕담 원고 글', 'free.p': '축사 원고 글' }), row(2, ago(20), { 'bless.p': '덕담' }), row(3, ago(60), { 'free.p': '축사' }), row(4, ago(40), {})]; };
const CO = {}; HEADERS.forEach((h, i) => CO[h] = i + 1); const CB = {}; HEADERS.forEach((h, i) => CB[i + 1] = h);
const sh = { getLastRow: () => C.length + 1, getLastColumn: () => HEADERS.length, getRange: (r, c, nr, nc) => ({
  getValues: () => { const o = []; for (let k = 0; k < (nr || 1); k++) { const x = C[r - 2 + k] || {}; o.push(HEADERS.slice((c || 1) - 1, (c || 1) - 1 + (nc || HEADERS.length)).map((h) => (h in x ? x[h] : ''))); } return o; },
  getValue: () => { const x = C[r - 2] || {}; const h = CB[c]; return h in x ? x[h] : ''; },
  setValue: (v) => { const x = C[r - 2]; if (x) x[CB[c]] = v; }, setValues: (vv) => { const x = C[r - 2]; if (x) vv[0].forEach((v, j) => { x[CB[(c || 1) + j]] = v; }); }, setNumberFormat() { return this; } }) };
G.getCustomersSheet = () => sh; G.buildHeaderIndex = () => CO;
G.findCustomerByCode = (code) => { const i = C.findIndex((x) => x.개인코드 === String(code).toUpperCase()); return i < 0 ? null : { num: i + 2, get: (h) => (h in C[i] ? C[i][h] : '') }; };
const P = G.PropertiesService.getScriptProperties();
const txOf = (i) => (((G._prodLoad(G.findCustomerByCode('ME-S' + i)) || {}).ritualDraft || {}).S || {}).tx || {};
const clean = () => ['SCRIPT_PURGE_FROM', 'PURGE_LIVE', 'SCRIPT_GONE_ME-S1', 'SCRIPT_GONE_ME-S2', 'SCRIPT_GONE_ME-S3', 'SCRIPT_GONE_ME-S4'].forEach((k) => P.deleteProperty(k));
console.log('[SCRIPT_PURGE_1130]');
// ⓪ 스위치 꺼짐
reset(); clean(); G.SCRIPT_PURGE_ON = false;
let o = G._pgScripts_(true, today);
ok(o.target === 0 && txOf(1)['bless.p'] === '덕담 원고 글' && !P.getProperty('SCRIPT_PURGE_FROM'), '⓪ 기능 스위치 꺼짐 → 세지도 지우지도 않음 · 켜는 날도 안 적음', JSON.stringify(o));
ok(G._scriptPurgeState_('ME-S1', ago(31), (G._prodLoad(G.findCustomerByCode('ME-S1')) || {}).ritualDraft) === null, '⓪ 꺼짐이면 두 분 · 관리 화면 값 null');
G.SCRIPT_PURGE_ON = true;
// ① 켜는 첫날 · PG.LIVE 꺼짐 → 세기만 · 켜는 날 적음 · 이미 지난 분들은 켜는 날 + 7일이라 오늘은 0
reset(); clean();
o = G._pgScripts_(false, today);
ok(P.getProperty('SCRIPT_PURGE_FROM') === today && o.target === 0, '① 켜는 날 적음 · 이미 지난 분(31 · 60일)은 켜는 날 + 7일 → 오늘 대상 0', JSON.stringify(o) + ' from=' + P.getProperty('SCRIPT_PURGE_FROM'));
// ② 켜는 날을 10일 전으로(안내 7일이 지남) · LIVE 꺼짐 → 세기만
P.setProperty('SCRIPT_PURGE_FROM', ago(10));
o = G._pgScripts_(false, today);
ok(o.target === 2 && txOf(1)['bless.p'] === '덕담 원고 글', '② PG.LIVE 꺼짐 → 대상 2(31 · 60일 · 원고 있음)만 세고 안 지움', JSON.stringify(o));
// ③ LIVE 켜짐 → 지움
if (process.env.MUT === 'all') { const orig = G._pgScripts_; G._pgScripts_ = (lv, t) => { const r = orig(lv, t); C.forEach((x) => { x[G.PROD_TRACK_COL.ritual] = ''; }); return r; }; }
o = G._pgScripts_(true, today);
const t1 = txOf(1), t3 = txOf(3), t2 = txOf(2);
ok(o.done === 2 && t1['bless.p'] === '' && t1['free.p'] === '' && t3['free.p'] === '', '③ 실제 삭제 → 원고 두 칸 비움(31 · 60일)', JSON.stringify(o));
ok(t1['vow.g'] === '서약 글은 남는다' && (((G._prodLoad(G.findCustomerByCode('ME-S1')) || {}).ritualDraft || {}).S || {}).songWho === 'gfr', '④ 다른 식순 값(서약 글 · 부르는 분 역할)은 그대로');
ok(t2['bless.p'] === '덕담', '⑤ 예식 뒤 20일 → 그대로');
ok(P.getProperty('SCRIPT_GONE_ME-S1') === today && !P.getProperty('SCRIPT_GONE_ME-S4'), '⑥ 지운 날 기록 · 원고 없는 분은 기록 없음');
o = G._pgScripts_(true, today);
ok(o.target === 0, '⑦ 이미 지운 분은 다시 안 셈', JSON.stringify(o));
// ⑧ 화면 값 — 3-9 협의 시험 여섯(두 분 화면) + 관리 화면 [SCRIPT_PURGE_UI_RULE]
const RD = (tx) => ({ _v: 3, S: { tx: tx } }), two = { 'bless.p': '가', 'free.p': '나' };
const st = (code, wed, rd, o) => G._scriptPurgeState_(code, wed, rd, o);
P.setProperty('SCRIPT_PURGE_FROM', ago(100)); P.deleteProperty('PURGE_LIVE');
ok(st('ME-X1', ago(25), RD(two)) === null && JSON.stringify(st('ME-X1', ago(25), RD(two), { admin: true })) === JSON.stringify({ due: G._pgAddDays_(ago(25), 30), gone: '', files: null, live: false }), '⑧-0 실제 삭제 꺼짐 → 두 분 화면 null(거짓 약속 없음) · 관리 화면은 due + 시험 모드');
P.setProperty('PURGE_LIVE', 'Y');
ok(JSON.stringify(st('ME-X1', ago(25), RD(two))) === JSON.stringify({ due: G._pgAddDays_(ago(25), 30), gone: '', files: null }), '⑧-1 예식 뒤 25일 · 원고 둘 → { due: 예식 + 30 }', JSON.stringify(st('ME-X1', ago(25), RD(two))));
ok(st('ME-X2', ago(20), RD(two)) === null, '⑧-2 예식 뒤 20일 → 없음(7일 전보다 이름)');
P.setProperty('SCRIPT_PURGE_FROM', today);
ok(JSON.stringify(st('ME-X3', ago(60), RD({ 'free.p': '다' }))) === JSON.stringify({ due: G._pgAddDays_(today, 7), gone: '', files: null }), '⑧-3 켜는 날 이미 60일 → { due: 켜는 날 + 7 }(켜는 날부터)');
ok(st('ME-X4', ago(25), RD({})) === null, '⑧-4 원고 없음 → 없음');
ok(JSON.stringify(st('ME-S1', ago(31), null)) === JSON.stringify({ due: '', gone: today, files: null }), '⑧-5 지운 뒤 → { gone: 지운 날 }(다음 날에도 — 속성 기록)');
P.setProperty('SCRIPT_PURGE_FROM', ago(100));
ok(JSON.stringify(st('ME-X6', ago(24), RD(two))) === JSON.stringify({ due: G._pgAddDays_(ago(24), 30), gone: '', files: null }), '⑧-6 예식일이 바뀌면 새 due 로');
P.setProperty('RFPERM_ME-X7', ago(1)); P.setProperty('RFPERMKEYS_ME-X7', JSON.stringify(['mr', 'bl'])); P.setProperty('RFGONE_ME-X8', ago(1));
ok(JSON.stringify(st('ME-X7', ago(31), RD({}))) === JSON.stringify({ due: '', gone: '', files: { gone: ago(1), keys: ['mr', 'bl'] } }), '⑧-7 파일만 30일 정리로 지운 분 → { files: { gone, keys } }(원고 없어도 · 받았던 줄만)');
ok(st('ME-X8', ago(10), RD({})) === null, '⑧-8 고객이 일찍 «모두 지우기»(RFGONE)만 → files 없음(«30일이 지나» 근거 아님)');
// ⑨ 30일 파일 정리가 지우기 직전에 «받았던 열쇠»만 남긴다(이름 · 곡 · 성함 없이)
{ const code = 'ME-S1'; P.setProperty('RF_' + code, 'FOLDER1'); P.setProperty('RFPREP_' + code, JSON.stringify({ mr: { id: 'F1', t: '곡 이름', w: '부르는 분' }, sp: { id: 'F2' }, zz: { id: 'X' } }));
  ['RFGONE_', 'RFPERM_', 'RFPERMKEYS_'].forEach((k) => P.deleteProperty(k + code));
  G.DriveApp = { getFolderById: () => ({ getFiles: () => ({ hasNext: () => false }), getFolders: () => ({ hasNext: () => false }) }) }; G._vcPurge = () => {};
  G._pgVoiceFiles_(true, today);
  const keys = P.getProperty('RFPERMKEYS_' + code) || '';
  ok(keys === JSON.stringify(['mr', 'sp']) && !P.getProperty('RFPREP_' + code) && P.getProperty('RFPERM_' + code) === today && !/곡 이름|부르는 분/.test(keys), '⑨ 파일 정리 → 받았던 열쇠 [mr, sp]만 남김 · 받은 기록 지움 · 이름 · 곡 없음', keys); }
// ⑩ [DN_ADMIN_1204 J-1129-201] 성혼 선언 이름판(dn · dn2)도 «받았던 열쇠»에 · 기록 RFDN_(만들 때 이름 원문)은 지운다 · 두 분 화면 열쇠 목록에도 dn · dn2
{ const code = 'ME-S3'; P.setProperty('RF_' + code, 'FOLDER3'); P.setProperty('RFPREP_' + code, JSON.stringify({ bl: { id: 'F3' } }));   // 예식 60일 전 — 30일 정리 대상
  P.setProperty('RFDN_' + code, JSON.stringify({ dn: { id: 'D1', made: { g: '가나', b: '다라' } }, dn2: { id: 'D2', made: { date: '2026-01-01' } } }));
  ['RFGONE_', 'RFPERM_', 'RFPERMKEYS_'].forEach((k) => P.deleteProperty(k + code));
  G._pgVoiceFiles_(true, today);
  const keys = P.getProperty('RFPERMKEYS_' + code) || '';
  ok(keys === JSON.stringify(['bl', 'dn', 'dn2']) && !P.getProperty('RFDN_' + code) && !/가나|다라/.test(keys), '⑩ 이름판 dn · dn2 도 받았던 열쇠 · RFDN_ 지움(이름 원문 없음)', [keys, P.getProperty('RFDN_' + code), P.getProperty('RFPERM_' + code), P.getProperty('RFGONE_' + code)]);
  P.setProperty('RFPERM_ME-X9', ago(1)); P.setProperty('RFPERMKEYS_ME-X9', JSON.stringify(['mr', 'dn', 'dn2', 'zz']));
  ok(JSON.stringify((st('ME-X9', ago(31), RD({})) || {}).files) === JSON.stringify({ gone: ago(1), keys: ['mr', 'dn', 'dn2'] }), '⑩ 두 분 화면 files.keys 에 dn · dn2(모르는 열쇠는 뺌)'); }
console.log(fail ? `SCRIPT_PURGE 실패 ${fail}건` : 'SCRIPT_PURGE OK');
process.exit(fail ? 1 : 0);
