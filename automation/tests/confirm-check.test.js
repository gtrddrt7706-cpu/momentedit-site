/**
 * [CONFIRM_CHECK_KEEP_1129] 예식 확인서 — «준비할 것» 체크는 확인서를 풀지 않는다 · 식순 내용 변경은 지금처럼 푼다.
 *   실서버 코드(gas-lint 샌드박스)로 handleSaveProductionTrack(track 'confirm' → 'ritual')을 그대로 돌린다.
 *   마이페이지 «준비할 것»(mypage.html _prhDraftSave)과 같은 꼴의 저장: 식순 초안 S.mkc 한 칸 + S.fAt 고친 시각.
 * 실행: node automation/tests/confirm-check.test.js
 */
import { loadGas } from '../../scripts/audit/gas-lint.mjs';

const { sandbox: sb, errors } = loadGas();
if (errors.length) { console.log('로드 실패', errors); process.exit(1); }

let DB = {}, TOK = {};
const makeRow = (c) => ({ get: (k) => (DB[c] && DB[c][k] !== undefined ? DB[c][k] : ''), num: c });
sb.findCustomerByCode = (c) => (DB[c] ? makeRow(c) : null);
sb._findCustomerBy = (col, val) => { for (const c in DB) { if (String(DB[c][col] || '') === val) return makeRow(c); } return null; };
sb.resolveSession = (t) => (TOK[t] ? { ok: true, row: makeRow(TOK[t]) } : { ok: false, reason: 'x' });
sb._sessionMsg = () => '세션';
sb.getCustomersSheet = () => ({});
sb.buildHeaderIndex = () => ({ '안내공유토큰': 99, '제작_ritual': 10, '제작_dining': 11, '제작_seat': 12, '제작_guideinfo': 13, '제작_snap': 14, '제작_final': 15, '제작_invitation': 16, '제작_meta': 17 });
sb.touchCustomer = (s, co, n, patch) => Object.assign(DB[n], patch);
sb.notifyKakao = () => {}; sb.notifyStudio = () => {}; sb._nfAdminLineEmail = () => {};
sb.Utilities = { getUuid: () => 'abcdef0123456789abcdef0123456789', formatDate: (d) => new Date(d).toISOString().slice(0, 10) };

let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok   ' + m); } else { fail++; console.log('  FAIL ' + m + (d !== undefined ? ('  →  ' + JSON.stringify(d)) : '')); } };
const J = (o) => JSON.parse(JSON.stringify(o));

/* 식순 초안 — 성혼 선언(부탁) · 반지(챙길 것) · 덕담(원고) 을 담은 판 */
const baseS = () => ({ course: 'open', on: { declare: 1, ring: 1, bless: 1 }, declTitle: 'bdad', tx: { 'vow.g': '서약 신랑', 'vow.b': '서약 신부' }, mkc: {}, fAt: {} });
const draftOf = (S) => ({ _v: 3, S, summary: { course: 'open' } });

/* 확정까지: 식순 완료 · 최종 확정 완료 → 확인서 */
const setup = () => {
  DB = { C1: { 개인코드: 'C1', 상품타입: '시그니처', 현재단계: '제작중', 신랑이름: '정희준', 신부이름: '미쿠', 예식일: '2027-05-20', 제작임시저장: '' } };
  TOK = { t1: 'C1' };
  DB.C1.제작임시저장 = JSON.stringify({ tracks: { final: '완료' }, finalDraft: { headcount: 20 } });
  /* 실제 흐름처럼 빌더가 식순을 한 번 저장해 «완료»로 둔다 — 서버가 저장할 때 다듬은 꼴(up · 옛 한 칸 사본)로 남아야 확정 뒤 비교가 실제와 같다 */
  sb.handleSaveProductionTrack({ token: 't1', track: 'ritual', done: true, draft: draftOf(baseS()) });
  const rc =sb.handleSaveProductionTrack({ token: 't1', track: 'confirm', done: true, draft: { snap: [{ k: '식순', v: '정석' }] } });
  return rc;
};
const load = () => sb._prodLoad(makeRow('C1'));
/* 마이페이지 «준비할 것» 체크와 같은 꼴 — 지금 초안을 읽어 한 칸만 바꾸고 고친 시각을 붙여 저장(_prhDraftSave 와 같다) */
const saveRitual = (edit) => {
  const d = load(), rd = J(d.ritualDraft || {}), S = rd.S;
  edit(S);
  return sb.handleSaveProductionTrack({ token: 't1', track: 'ritual', done: false, draft: rd });
};
const confirmed = () => { const d = load(); return !!(d.confirm && d.confirm.at) && d.confirmStale === undefined; };
const voided = () => { const d = load(); return d.confirm === undefined && d.confirmStale === true; };

console.log('── 예식 확인서 · 준비할 것 체크 [CONFIRM_CHECK_KEEP_1129] ──');

// 0) 준비 — 확정이 실제로 서야 아래 검사가 뜻이 있다
const r0 = setup();
ok(r0 && r0.ok === true && confirmed(), '0 식순 · 최종 확정 완료 뒤 확인서가 선다', r0);

// 1) 확정 뒤 «준비할 것» 체크(부탁드릴 것 · 성혼 선언) → 확인서 유지
setup();
const r1 = saveRitual((S) => { S.mkc['p:declare:0'] = 1; S.fAt['mkc.p:declare:0'] = Date.now(); });
ok(r1.ok === true && confirmed(), '1 체크 하나 누름 → 확인서 유지(재확인 필요 없음)', r1);
ok((load().ritualDraft.S.mkc || {})['p:declare:0'] === 1, '1b 체크 자체는 저장된다');

// 2) 체크를 풀어도(0 · 빌더 mkChk 와 같은 꼴) 확인서 유지
const r2 = saveRitual((S) => { S.mkc['p:declare:0'] = 0; S.fAt['mkc.p:declare:0'] = Date.now() + 5; });
ok(r2.ok === true && confirmed(), '2 체크 풀기(0) → 확인서 유지', r2);

// 3) 챙길 것(반지 · 당일 가져오기) 체크 + 고친 시각만 다름 → 유지
const r3 = saveRitual((S) => { S.mkc['p:ring:0'] = 1; S.fAt['mkc.p:ring:0'] = Date.now() + 9; });
ok(r3.ok === true && confirmed(), '3 반지 챙기기 체크 → 확인서 유지', r3);

// 4) 앞으로 생길 준비 체크 기록 자리(S.pck) → 유지
const r4 = saveRitual((S) => { S.pck = { A1: { s: 'later', at: '2027-04-20T10:00' } }; });
ok(r4.ok === true && confirmed(), '4 준비 체크 기록 자리(S.pck) 저장 → 확인서 유지', r4);

// 5) 회귀 금지 — 식순 글(서약문) 수정 → 확인서 풀림
const r5 = saveRitual((S) => { S.tx['vow.g'] = '서약 신랑 · 고침'; S.fAt['tx.vow.g'] = Date.now() + 20; });
ok(r5.ok === true && voided(), '5 서약문 글 수정 → 확인서 풀림(재확인 필요)', r5);

// 6) 회귀 금지 — 순간을 하나 뺌(식순 구성) → 풀림
setup();
const r6 = saveRitual((S) => { delete S.on.ring; });
ok(r6.ok === true && voided(), '6 순간 빼기(반지 교환) → 확인서 풀림', r6);

// 7) 회귀 금지 — 칩(성혼 선언 읽는 분) 변경 → 풀림
setup();
const r7 = saveRitual((S) => { S.declTitle = 'gdad'; });
ok(r7.ok === true && voided(), '7 성혼 선언 읽는 분 변경 → 확인서 풀림', r7);

// 8) 회귀 금지 — 덕담 «원고 없이 현장에서 바로»(mkc 글 값 'site')는 식순 내용 → 풀림
setup();
const r8 = saveRitual((S) => { S.mkc['p:bless:0'] = 'site'; S.fAt['mkc.p:bless:0'] = Date.now(); });
ok(r8.ok === true && voided(), "8 덕담 «원고 없이 현장에서»('site') 고름 → 확인서 풀림", r8);

// 9) 체크와 글 수정이 한 번에 오면 → 풀림(글 수정이 이긴다)
setup();
const r9 = saveRitual((S) => { S.mkc['p:declare:0'] = 1; S.tx['vow.b'] = '서약 신부 · 고침'; S.fAt['tx.vow.b'] = Date.now(); });
ok(r9.ok === true && voided(), '9 체크 + 서약문 수정 함께 → 확인서 풀림', r9);

// 10) 비교 함수 단위 — 체크만 다른 두 초안은 같은 문자열 · 'site' 는 남는다
const a = JSON.stringify(draftOf(Object.assign(baseS(), { mkc: { 'p:declare:0': 1, 'p:bless:0': 'site' }, fAt: { x: 1 } })));
const b = JSON.stringify(draftOf(Object.assign(baseS(), { mkc: { 'p:declare:0': 0, 'p:bless:0': 'site' }, fAt: { x: 2 } })));
const c = JSON.stringify(draftOf(Object.assign(baseS(), { mkc: { 'p:declare:0': 1 }, fAt: { x: 1 } })));
ok(sb._prodUiStrip(a, 'ritual') === sb._prodUiStrip(b, 'ritual'), '10a 체크 값 · 고친 시각만 다르면 같다');
ok(sb._prodUiStrip(a, 'ritual') !== sb._prodUiStrip(c, 'ritual'), "10b 'site' 유무가 다르면 다르다");
ok(sb._prodUiStrip(a, 'dining') !== sb._prodUiStrip(b, 'dining'), '10c 식순 밖 트랙에는 이 규칙을 쓰지 않는다');

// 11) 빌더가 만든 새 판 꼴(up:{} · 옛 한 칸 사본 vowText 를 이미 가짐)에서도 체크 → 유지 · 글 수정 → 풀림
const builderS = () => Object.assign(baseS(), { up: {}, vowText: '신랑 · 서약 신랑\n\n신부 · 서약 신부' });
const setupB = () => {
  DB = { C1: { 개인코드: 'C1', 상품타입: '시그니처', 현재단계: '제작중', 신랑이름: '정희준', 신부이름: '미쿠', 예식일: '2027-05-20', 제작임시저장: JSON.stringify({ tracks: { final: '완료' }, finalDraft: { headcount: 20 } }) } };
  TOK = { t1: 'C1' };
  sb.handleSaveProductionTrack({ token: 't1', track: 'ritual', done: true, draft: draftOf(builderS()) });
  return sb.handleSaveProductionTrack({ token: 't1', track: 'confirm', done: true, draft: { snap: [{ k: '식순', v: '정석' }] } });
};
ok(setupB().ok === true && confirmed(), '11a 빌더 꼴 초안 · 확정');
const r11 = saveRitual((S) => { S.mkc['p:declare:0'] = 1; S.fAt['mkc.p:declare:0'] = Date.now(); });
ok(r11.ok === true && confirmed(), '11b 빌더 꼴 · 체크 → 확인서 유지', r11);
const r11c = saveRitual((S) => { S.tx['vow.b'] = '서약 신부 · 고침'; S.vowText = '신랑 · 서약 신랑\n\n신부 · 서약 신부 · 고침'; S.fAt['tx.vow.b'] = Date.now() + 30; });
ok(r11c.ok === true && voided(), '11c 빌더 꼴 · 서약문 수정 → 확인서 풀림', r11c);

// 12) S.tx 가 없는 옛 코스 초안 — 옛 한 칸(vowText)만 있는 판은 그 글이 바뀌면 풀린다(사본 빼기는 S.tx 가 있을 때만)
const old1 = JSON.stringify({ _v: 3, S: { course: 'classic', vowText: '옛 서약' }, summary: {} });
const old2 = JSON.stringify({ _v: 3, S: { course: 'classic', vowText: '옛 서약 · 고침' }, summary: {} });
ok(sb._prodUiStrip(old1, 'ritual') !== sb._prodUiStrip(old2, 'ritual'), '12 S.tx 없는 옛 초안의 vowText 수정 → 다르다(풀림)');
// 13) 올린 녹음 표시(S.up)가 생기면 내용 변경 → 다르다
const u1 = JSON.stringify(draftOf(Object.assign(baseS(), { up: {} })));
const u2 = JSON.stringify(draftOf(Object.assign(baseS(), { up: { entry: { id: 'f1' } } })));
ok(sb._prodUiStrip(u1, 'ritual') !== sb._prodUiStrip(u2, 'ritual'), '13 녹음 올림(S.up 채워짐) → 다르다(풀림)');

console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
