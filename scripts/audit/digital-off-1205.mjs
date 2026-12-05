#!/usr/bin/env node
/* ★[DIGITAL_OFF_1205 2026-12-05 CEO 14:57 · 7-0 설계 · 7-8] 신청서 «디지털 참석 = 희망하지 않음» → 디지털 기본 꺼짐 · 부부가 켜면(초안 digitalOn:'Y') 지금처럼.
   진짜 85_invitation.gs · admin.gs 를 불러 예약 시트 · 고객 시트만 흉내 낸다(실제 고객 · 시트 없음).
   ① 신청서 값 비교 — 앞뒤 빈칸을 뺀 «희망하지 않음» 정확히 일치만 · 빈 값 · «희망함» · 띄어쓰기 다른 값 · 못 읽음은 옛 동작
   ② _invCouplesFields live 줄 — 방식(online · both · self+QR · offline · 빈 값) × 신청서(희망함 · 희망하지 않음) × 부부 켬
   ③ 시험 두 쌍(희망함 / 희망하지 않음)의 마이페이지 상태(buildInvitationState) — digital(식순 미리듣기 · 온라인 인사 나레이션 · 콘솔이 읽는 값) · digitalWishOff · 라이브 주소
      · 이 판정 전에 발행된 쌍은 저장된 라이브 주소를 화면에 내지 않음(저장 값은 그대로) · 부부가 켜면 그대로 나감
   ④ 발행 · 미리보기는 구성대로만 Couples 에 적는다(판정은 읽을 때) · _invBaseWish_ 없음
   ⑤ digitalOffImpactCount — 숫자만(이름 · 코드 · 연락처 없음) · 시험 고객 따로 · 시트에 쓰지 않음 · 첫 줄 _requireAdmin · adminCall 에 없음
   ⑥ [DIGITAL_OFF_READ_1205] 읽을 때 판정 — 하객 getCouple 이 판정 전에 Y 로 발행된 쌍을 N 으로 · eventId 캐시 · 못 읽으면 옛 동작 · 캐시 지우기 · 영상 경고
   깨 보기: MUT=nowish(live 줄 없음) → ② ③ · MUT=loose(빈칸을 다 지우고 비교) → ① · MUT=nocouple(부부 켬 무시) → ② ③ · MUT=nostrip(옛 발행 주소 그대로) → ③ · MUT=noread(getCouple 판정 없음) → ⑥ · MUT=nocache → ⑥
   ⑦ [DIGITAL_ON_SET_1205] 켜기 · 끄기 — setDigitalOn(발행된 쌍은 발행 · 아니면 초안 저장) · 자동 저장이 값을 지우지 않음(_invKeepDigitalOn_) · MUT=nokeep → ⑦-1 · MUT=repub(다시 발행) → ⑦-4 · voidcf(확인서 풂) → ⑦-4 ⑦-6 · nofill → ⑦-3 · judgepub(발행에 판정) → ⑦-11 · MUT=nocap → ⑦-9 · MUT=nomask → ⑤-2 ⑤-3 ⑤-5
   종료 코드 0 통과 · 1 실패 */
import fs from 'node:fs'; import vm from 'node:vm';
import { loadGas } from './gas-lint.mjs';
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 500)}`); if (!c) fail++; };
const { sandbox: G, errors } = loadGas();
if (errors.length) { console.log('FAIL GAS 로드 — ' + errors[0].file + ': ' + errors[0].message); process.exit(1); }
const INV = fs.readFileSync(new URL('../../automation/platform/85_invitation.gs', import.meta.url), 'utf8');
const ADM = fs.readFileSync(new URL('../../automation/admin/admin.gs', import.meta.url), 'utf8');
const LTR = fs.readFileSync(new URL('../../automation/platform/87_letter.gs', import.meta.url), 'utf8');
const fnSrc = (src, name) => { const a = src.indexOf('function ' + name + '('); const b = src.indexOf('\n}\n', a); if (a < 0 || b < 0) throw new Error('함수 없음 ' + name); return src.slice(a, b + 3); };
const mut = (src, name, from, to) => { const f = fnSrc(src, name); if (!f.includes(from)) { console.log('FAIL 깨 보기 자리를 못 찾음 ' + name); process.exit(1); } vm.runInContext(f.replace(from, to), G); };
const MUT = process.env.MUT || '';
if (MUT === 'nowish') mut(INV, '_invCouplesFields', "if (live === 'Y' && base.digitalWishOff === true && !_invDigitalOnOf_(draft)) live = 'N';", '');
if (MUT === 'loose') mut(INV, '_invWishOffOf_', ".trim() === DIGITAL_WISH_OFF", ".replace(/\\s/g, '') === DIGITAL_WISH_OFF.replace(/\\s/g, '')");
if (MUT === 'nocouple') mut(INV, '_invCouplesFields', " && !_invDigitalOnOf_(draft)) live = 'N';", ") live = 'N';");
if (MUT === 'noread') mut(LTR, '_ltCoupleFull', "if (String(couple.digitalAttendance || '').trim().toUpperCase() === 'Y' && _invDigitalOffByEvent_(eventId)) couple.digitalAttendance = 'N';", '');
if (MUT === 'nocache') mut(INV, '_invDigitalOffByEvent_', "if (hit === '1') return true; if (hit === '0') return false;", '');
if (MUT === 'nokeep') mut(INV, '_invKeepDigitalOn_', "nd.digitalOn = od.digitalOn;", 'void 0;');
if (MUT === 'nocap') mut(INV, 'handleSetDigitalOn', "if (cn >= DIGITAL_ON_CAP)", "if (false)");
if (MUT === 'nomask') mut(ADM, '_dgMask_', "return (t ? t.charAt(0) : '') + '○○';", "return t;");
if (MUT === 'repub') mut(INV, 'handleSetDigitalOn', "    var eid = d.eventId", "    handlePublishInvitation({ token: body.token });\n    var eid = d.eventId");
if (MUT === 'voidcf') mut(INV, 'handleSetDigitalOn', "d.invitationDraft.digitalOn = on ? 'Y' : 'N';", "d.invitationDraft.digitalOn = on ? 'Y' : 'N'; _prodConfirmVoid(d);");
if (MUT === 'nofill') mut(INV, 'buildInvitationState', "} else if (_dOn && _pu && _pu.live", "} else if (false && _pu && _pu.live");
if (MUT === 'judgepub') mut(INV, 'handlePublishInvitation', "var fields = _invCouplesFields(base, draft);", "var fields = _invCouplesFields({ digitalWishOff: _invDigitalWishOff_(code) }, draft);");
if (MUT === 'nostrip') mut(INV, 'buildInvitationState', 'if (_wOff && !_dOn) {', 'if (false) {');

let LOGS = []; G.Logger = { log: (...a) => LOGS.push(a.join(' ')) };
G._isOwnerRun_ = () => true; G._invConfigured = () => true;
/* 예약 시트 흉내 — 개인코드 → «디지털참석» */
let BOOK = {}; let BOOK_THROW = false;
G.findRowByPersonalCode = (code) => { if (BOOK_THROW) throw new Error('시트 못 읽음'); const k = String(code || '').trim().toUpperCase(); return (k in BOOK) ? { get: (h) => (h === '디지털참석' ? BOOK[k] : '') } : null; };

try {
  // ①
  const W = (v) => G._invWishOffOf_(v);
  ok('① «희망하지 않음» · 앞뒤 빈칸 있어도 꺼짐 · «희망함» · 빈 값 · null · «희망하지않음»(띄어쓰기 다름) · 다른 값은 옛 동작',
    W('희망하지 않음') && W('  희망하지 않음 ') && !W('희망함') && !W('') && !W(null) && !W(undefined) && !W('희망하지않음') && !W('희망 하지 않음') && !W('희망하지 않음(가족만)'),
    ['희망하지 않음', '  희망하지 않음 ', '희망함', '', null, '희망하지않음', '희망 하지 않음', '희망하지 않음(가족만)'].map(W));
  BOOK = { OFF01: '희망하지 않음', ON01: '희망함', SP01: ' 희망하지 않음  ' };
  BOOK_THROW = false; const w1 = [G._invDigitalWishOff_('off01'), G._invDigitalWishOff_('ON01'), G._invDigitalWishOff_('SP01'), G._invDigitalWishOff_('NONE'), G._invDigitalWishOff_('')];
  BOOK_THROW = true; const w2 = G._invDigitalWishOff_('OFF01'); BOOK_THROW = false;
  ok('①-2 _invDigitalWishOff_ — 예약 시트 값 읽기 · 없는 코드 · 빈 코드 · 시트 못 읽음은 false(옛 동작)', JSON.stringify(w1) === '[true,false,true,false,false]' && w2 === false, { w1, w2 });

  // ②
  const L = (method, extra, off) => G._invCouplesFields({ digitalWishOff: off }, Object.assign({ method }, extra || {})).digitalAttendance;
  const tab = {
    online: [L('online', {}, false), L('online', {}, true), L('online', { digitalOn: 'Y' }, true)],
    both: [L('both', {}, false), L('both', {}, true), L('both', { digitalOn: 'Y' }, true)],
    selfQR: [L('self', { selfQR: true }, false), L('self', { selfQR: true }, true), L('self', { selfQR: true, digitalOn: 'Y' }, true)],
    offline: [L('offline', {}, false), L('offline', {}, true), L('offline', { digitalOn: 'Y' }, true)],
    none: [L('', {}, false), L('', {}, true), L('', { digitalOn: 'Y' }, true)],
  };
  ok('② live 줄 — 희망함은 옛 동작(online · both · self+QR = Y) · 희망하지 않음은 N · 부부가 켜면 Y · offline · 방식 없음은 켜도 N(옛 규칙 그대로)',
    JSON.stringify(tab) === JSON.stringify({ online: ['Y', 'N', 'Y'], both: ['Y', 'N', 'Y'], selfQR: ['Y', 'N', 'Y'], offline: ['N', 'N', 'N'], none: ['N', 'N', 'N'] }), tab);
  ok('②-2 base 에 digitalWishOff 가 없으면(옛 호출) 옛 동작 · digitalOn 이 «Y» 가 아니면(true · «y») 켬이 아님',
    G._invCouplesFields({}, { method: 'online' }).digitalAttendance === 'Y' && L('online', { digitalOn: true }, true) === 'N' && L('online', { digitalOn: 'y' }, true) === 'N');
  ok('②-3 _invDigital(draft, wishOff) — 식순 미리듣기 값', G._invDigital({ method: 'both' }) === true && G._invDigital({ method: 'both' }, true) === false && G._invDigital({ method: 'both', digitalOn: 'Y' }, true) === true && G._invDigital(null, true) === false);

  // ③ 시험 두 쌍
  const stage = vm.runInContext('PRODUCTION_STAGES[0]', G);
  const DATA = {};
  G._prodLoad = (r) => JSON.parse(JSON.stringify(DATA[r.get('개인코드')]));
  const R = (code) => ({ get: (h) => (h === '개인코드' ? code : h === '현재단계' ? stage : h === 'eventId' ? '' : '') });
  const pubLive = { online: 'https://x/i/cover-01.html?e=ev', family: '', live: 'https://x/live.html?e=ev' };
  BOOK = { WISHON: '희망함', WISHOFF: '희망하지 않음', OFFPUB: '희망하지 않음', OFFKEEP: '희망하지 않음' };
  DATA.WISHON = { eventId: 'a-b-1205', invitationDraft: { method: 'both' }, invitationUrls: pubLive };
  DATA.WISHOFF = { invitationDraft: { method: 'both' } };
  DATA.OFFPUB = { eventId: 'c-d-1205', invitationDraft: { method: 'online', invitationUrls: pubLive }, invitationUrls: pubLive };
  DATA.OFFKEEP = { eventId: 'e-f-1205', invitationDraft: { method: 'online', digitalOn: 'Y' }, invitationUrls: pubLive };
  const S = {}; for (const k of Object.keys(DATA)) S[k] = G.buildInvitationState(R(k));
  ok('③-1 희망함 쌍 — digital true · digitalWishOff false · 라이브 주소 그대로(옛 동작)', S.WISHON.digital === true && S.WISHON.digitalWishOff === false && S.WISHON.published.urls.live === pubLive.live, S.WISHON);
  ok('③-2 희망하지 않음 쌍(발행 전) — digital false(온라인 인사 나레이션 · 콘솔 «안 함») · digitalWishOff true · 발행 전이라 published 없음', S.WISHOFF.digital === false && S.WISHOFF.digitalWishOff === true && S.WISHOFF.published === null, S.WISHOFF);
  ok('③-3 희망하지 않음 + 이 판정 전에 발행 — 화면에 라이브 주소 없음(published · 초안 사본 둘 다 · QR 숨김) · 청첩장 주소는 그대로 · 저장 값은 안 바뀜',
    S.OFFPUB.digital === false && S.OFFPUB.published.urls.live === '' && S.OFFPUB.published.urls.online === pubLive.online && S.OFFPUB.draft.invitationUrls.live === '' && S.OFFPUB.draft.invitationUrls.online === pubLive.online && S.OFFPUB.draft.method === 'online' && DATA.OFFPUB.invitationUrls.live === pubLive.live && DATA.OFFPUB.invitationDraft.invitationUrls.live === pubLive.live, S.OFFPUB);
  ok('③-4 희망하지 않음 + 부부가 켬(digitalOn:Y) — 지금처럼 digital true · 라이브 주소 그대로', S.OFFKEEP.digital === true && S.OFFKEEP.digitalWishOff === true && S.OFFKEEP.published.urls.live === pubLive.live, S.OFFKEEP);
  BOOK_THROW = true; const sT = G.buildInvitationState(R('OFFPUB')); BOOK_THROW = false;
  ok('③-5 예약 시트를 못 읽으면 옛 동작(라이브 그대로 · 화면이 깨지지 않음)', sT.digital === true && sT.digitalWishOff === false && sT.published.urls.live === pubLive.live, sT);
  const f36 = G._invCouplesFields({}, { method: 'online' }); const urls = G._invUrls('c-d-1205', '01', '', f36.digitalAttendance);
  ok('③-6 다시 발행해도 Couples 는 구성대로(Y · 라이브 주소 있음) — «희망하지 않음»은 읽을 때 판정이 뺀다(③-3 · ⑥ · ⑦-10)', f36.digitalAttendance === 'Y' && /live\.html/.test(urls.live) && /cover-01/.test(urls.online), urls);

  // ④
  const pub = fnSrc(INV, 'handlePublishInvitation'), prev = fnSrc(INV, 'saveInvitationPreview');
  ok('④-1 발행 · 미리보기 두 자리 모두 _invCouplesFields(base, draft)(구성대로) · 판정 사본(_invBaseWish_) 0 · 함수도 없음',
    /var fields = _invCouplesFields\(base, draft\);/.test(pub) && /var fields = _invCouplesFields\(base, draft\);/.test(prev) && !/function _invBaseWish_|_invBaseWish_\(base/.test(INV) && typeof G._invBaseWish_ === 'undefined');

  // ⑤ digitalOffImpactCount
  const CH = ['개인코드', '신랑이름', '신부이름', '__d', '예식일'], BH = ['개인코드', '디지털참석'];
  const custRows = [
    ['T1', '시험신랑일', '시험신부일', JSON.stringify({ invitationDraft: { method: 'online' } })],              // 시험 고객
    ['C1', '갑돌일', '을순일', JSON.stringify({ invitationDraft: { method: 'online' }, invitationUrls: pubLive }), vm.runInContext('new Date(2027, 4, 1, 12)', G)],     // 꺼짐 · 발행됨
    ['C2', '갑돌이', '을순이', JSON.stringify({ invitationDraft: { method: 'both' } }), '2027. 6. 9'],                               // 꺼짐 · 발행 전
    ['C3', '갑돌삼', '을순삼', JSON.stringify({ invitationDraft: { method: 'online', digitalOn: 'Y' } })],              // 부부가 켬
    ['C4', '갑돌사', '을순사', JSON.stringify({ invitationDraft: { method: 'offline' } })],                            // 원래 꺼짐
    ['C5', '갑돌오', '을순오', JSON.stringify({ invitationDraft: { method: 'online' } })],                             // 희망함
    ['C6', '갑돌육', '을순육', '{깨짐'],                                                                                // 못 읽음
    ['', '', '', ''],
  ];
  const bookRows = [['C1', '희망함'], ['C1', '희망하지 않음'], ['C2', ' 희망하지 않음'], ['C3', '희망하지 않음'], ['C4', '희망하지 않음'], ['C5', '희망함'], ['C6', '희망하지 않음'], ['T1', '희망하지 않음']];
  let WRITES = 0; const PDS = vm.runInContext('P.DATA_START_ROW', G), SDS = vm.runInContext('SYS.DATA_START_ROW', G);
  const mk = (H, rows) => ({ getLastRow: () => PDS - 1 + rows.length, getLastColumn: () => H.length,
    getRange: (r, c, nr, nc) => ({ getValues: () => rows.slice(0, nr).map((x) => x.slice(c - 1, c - 1 + nc)), setValue: () => { WRITES++; }, setValues: () => { WRITES++; } }), _H: H });
  const mkB = (H, rows) => Object.assign(mk(H, rows), { getLastRow: () => SDS - 1 + rows.length });
  const cs = mk(CH, custRows), bs = mkB(BH, bookRows);
  G.getCustomersSheet = () => cs; G.getSheet = () => bs;
  G.buildHeaderIndex = (sh) => { const o = {}; sh._H.forEach((h, i) => { o[h] = i + 1; }); return o; };
  G._prodLoadRaw = (get, rv) => JSON.parse(get(rv, '__d') || '{}');
  LOGS = []; const out = G.digitalOffImpactCount(), dump = JSON.stringify(out) + LOGS.join('\n');
  ok('⑤-1 숫자 — 고객 6(시험 1 뺌) · 희망하지 않음 5(C1 은 아래 행이 이김) · 꺼지는 쌍 2 · 그중 발행 1 · 부부가 켜 둠 1 · 못 읽음 1',
    out.customers === 6 && out.test === 1 && out.wishOff === 5 && out.turnsOff === 2 && out.publishedLiveOff === 1 && out.keptByCouple === 1 && out.unreadable === 1, out);
  ok('⑤-2 로그 · 반환에 코드 · 이름 없음 · 시트에 쓰지 않음', !/C[1-6]|T1|시험신|갑돌|을순/.test(dump) && WRITES === 0 && /\[DIGITAL_OFF_1205\]/.test(LOGS.join('')), { dump, WRITES });
  const LL = LOGS.filter((x) => x.indexOf('[DIGITAL_OFF_LIST_1205]') === 0);
  ok('⑤-3 [DIGITAL_OFF_LIST_1205] 가린 목록 — 꺼지는 쌍마다 «예식일 MM/DD · 성 첫 글자 + ○○ · 발행 라이브 있음/없음» · 로그에만(반환에 없음) · 시험 고객 뺌',
    LL.length === 3 && LL[0] === '[DIGITAL_OFF_LIST_1205] 꺼지는 쌍(가림) 2쌍' && LL[1] === '[DIGITAL_OFF_LIST_1205] 예식일 05/01 · 신랑 갑○○ · 신부 을○○ · 발행 라이브 있음'
    && LL[2] === '[DIGITAL_OFF_LIST_1205] 예식일 06/09 · 신랑 갑○○ · 신부 을○○ · 발행 라이브 없음' && !/○○|05\/01/.test(JSON.stringify(out)), { LL, out });
  const _bk = bookRows.map((x) => x[1]); bookRows.forEach((x) => { x[1] = '희망함'; });
  LOGS = []; G.digitalOffImpactCount(); const LL0 = LOGS.filter((x) => x.indexOf('[DIGITAL_OFF_LIST_1205]') === 0);
  bookRows.forEach((x, i) => { x[1] = _bk[i]; });
  ok('⑤-4 꺼지는 쌍이 없으면 «0» 한 줄만', LL0.length === 1 && LL0[0] === '[DIGITAL_OFF_LIST_1205] 꺼지는 쌍(가림) 0', LL0);
  ok('⑤-5 이름 가림 · 날짜 꼴 — 빈 이름 «○○» · 못 읽는 날짜 «미정» · 연도 · 시간 없음', G._dgMask_('') === '○○' && G._dgMask_(' 홍길동 ') === '홍○○' && G._dgMd_('') === '미정' && G._dgMd_('2027-12-05 14:00') === '12/05' && G._dgMd_('2027년 1월 2일') === '01/02');
  const fd = fnSrc(ADM, 'digitalOffImpactCount');
  ok('⑤-6 첫 줄 _requireAdmin · adminCall 목록에 없음(편집기 전용)', /^function digitalOffImpactCount\(\) \{ _requireAdmin\(\);/.test(fd) && !/digitalOffImpactCount\s*:/.test(ADM));

  // ⑥ [DIGITAL_OFF_READ_1205] 읽을 때 판정 — 하객 getCouple · 캐시 · 쓰기 0
  const STORE = {}; let CGET = 0;
  G.CacheService = { getScriptCache: () => ({ get: (k) => { CGET++; return (k in STORE) ? STORE[k] : null; }, put: (k, v) => { STORE[k] = String(v); }, remove: (k) => { delete STORE[k]; }, removeAll: (ks) => ks.forEach((k) => delete STORE[k]) }) };
  const CH6 = ['개인코드', 'eventId', '__d'];
  const cust6 = [['K1', 'ev-off', JSON.stringify({ invitationDraft: { method: 'online' } })], ['K2', 'ev-on', JSON.stringify({ invitationDraft: { method: 'online', digitalOn: 'Y' } })], ['K3', 'ev-wish', JSON.stringify({ invitationDraft: { method: 'online' } })]];
  let CREADS = 0, CTHROW = false;
  const cs6 = { _H: CH6, getLastRow: () => PDS - 1 + cust6.length, getLastColumn: () => CH6.length,
    getRange: (r, c, nr, nc) => { CREADS++; if (CTHROW) throw new Error('시트 못 읽음'); return {
      createTextFinder: (q) => ({ matchEntireCell: () => ({ findNext: () => { const i = cust6.findIndex((x) => x[1] === q); return i < 0 ? null : { getRow: () => PDS + i }; } }) }),
      getValues: () => [cust6[r - PDS].slice(0, nc)], setValue: () => { WRITES++; }, setValues: () => { WRITES++; } }; } };
  G.getCustomersSheet = () => cs6; BOOK = { K1: '희망하지 않음', K2: '희망하지 않음', K3: '희망함' };
  const o1 = G._invDigitalOffByEvent_('ev-off'), r1 = CREADS, o1b = G._invDigitalOffByEvent_('ev-off'), r1b = CREADS;
  const o2 = G._invDigitalOffByEvent_('ev-on'), o3 = G._invDigitalOffByEvent_('ev-wish'), o4 = G._invDigitalOffByEvent_('ev-none'), o5 = G._invDigitalOffByEvent_('');
  ok('⑥-1 꺼짐 = 희망하지 않음 + 부부가 안 켬 · 켬 · 희망함 · 없는 예식 · 빈 값은 false', o1 === true && o2 === false && o3 === false && o4 === false && o5 === false, { o1, o2, o3, o4, o5 });
  ok('⑥-2 캐시 — 두 번째는 시트를 안 읽음(dgoff_ 6시간)', r1 > 0 && r1b === r1 && STORE['dgoff_ev-off'] === '1' && STORE['dgoff_ev-on'] === '0', { r1, r1b, STORE });
  CTHROW = true; const o6 = G._invDigitalOffByEvent_('ev-x'); CTHROW = false;
  ok('⑥-3 못 읽으면 false(옛 동작) · 캐시에 안 남김', o6 === false && !('dgoff_ev-x' in STORE), STORE);
  // getCouple(_ltCoupleFull) — Couples 3행 헤더 흉내
  const LTH = vm.runInContext('LT.HEADER_ROW', G), LTD = vm.runInContext('LT.DATA_START_ROW', G);
  const CPH = ['eventId', 'groomName', 'digitalAttendance', 'vimeoId'];
  const cpRows = [['ev-off', '시험신랑일', 'Y', ''], ['ev-wish', '시험신랑이', 'Y', ''], ['ev-on', '시험신랑삼', 'Y', ''], ['ev-n', '시험신랑사', 'N', '']];
  const grid = []; for (let i = 0; i < LTD - 1; i++) grid.push(i === LTH - 1 ? CPH : CPH.map(() => '')); cpRows.forEach((x) => grid.push(x));
  G._ltSheet = () => ({ getDataRange: () => ({ getValues: () => grid }), getParent: () => ({ getSpreadsheetTimeZone: () => 'Asia/Seoul' }) });
  for (const k of Object.keys(STORE)) delete STORE[k];
  const gc = (id) => G._ltCoupleFull(id, 'online');
  const before = CREADS; const cN = gc('ev-n'), readsN = CREADS - before;
  const cOff = gc('ev-off'), cWish = gc('ev-wish'), cOn = gc('ev-on');
  ok('⑥-4 하객 getCouple — 판정 전에 Y 로 발행된 «희망하지 않음» 쌍은 N · 희망함 · 부부가 켬은 Y · 원래 N 은 판정을 안 부름(시트 0)',
    cOff.digitalAttendance === 'N' && cWish.digitalAttendance === 'Y' && cOn.digitalAttendance === 'Y' && cN.digitalAttendance === 'N' && readsN === 0 && WRITES === 0, { cOff, cWish, cOn, readsN, WRITES });
  G._ltBustCouple('ev-off');
  ok('⑥-5 발행 · 미리보기의 캐시 지우기(_ltBustCouple)가 판정 캐시도 지움', !('dgoff_ev-off' in STORE) && ('dgoff_ev-on' in STORE), Object.keys(STORE));
  const vg = fnSrc(LTR, 'vimeoGuardDaily');
  ok('⑥-6 영상 경고도 같은 판정(못 읽으면 보낸다) · vimeoId 확인 뒤에만 부름', /if \(String\(g\(row, 'vimeoId'\)\)\.trim\(\)\) return;[^\n]*\n\s*if \(_invDigitalOffByEvent_\(id\)\) return;/.test(vg));
  // ⑦ [DIGITAL_ON_SET_1205] 켜기 · 끄기 — 쓰기 한 길(setDigitalOn) · 읽기 한 함수 · 자동 저장이 값을 지우지 않음
  const K = (nd, od) => G._invKeepDigitalOn_(nd, od);
  ok('⑦-1 열쇠 없는 새 초안은 옛 Y · N 을 이어받음 · 새 초안에 열쇠가 있으면 그 값 · 옛 값도 없으면 열쇠 없음',
    K({ m: 1 }, { digitalOn: 'Y' }).digitalOn === 'Y' && K({}, { digitalOn: 'N' }).digitalOn === 'N' && K({ digitalOn: 'N' }, { digitalOn: 'Y' }).digitalOn === 'N'
    && !('digitalOn' in K({}, {})) && !('digitalOn' in K({}, null)) && !('digitalOn' in K({}, { digitalOn: 'x' })));
  const keepUse = (INV.match(/_invKeepDigitalOn_\(\(body && body\.draft\)/g) || []).length;
  const readOne = (INV.match(/(?<!\bod)\.digitalOn [!=]== 'Y'/g) || []).length;   // 이어받기(od.)는 읽기가 아님
  ok('⑦-2 초안 저장 · 발행 · 미리보기 세 자리가 이어받기를 거침 · 켬 읽기는 _invDigitalOnOf_ 한 곳', keepUse === 3 && readOne === 1 && /function _invDigitalOnOf_\(draft\) \{ _gsr_\(\);[^\n]*\n  return !!draft && draft\.digitalOn === 'Y';\n\}/.test(INV), { keepUse, readOne });
  // ⑦-3 ~ ⑦-11 진짜 켜기 · 끄기 · 초안 저장 · 발행 · 마이페이지 상태(handleSetDigitalOn · handleSaveInvitationDraft · handlePublishInvitation · buildInvitationState) — 시트 · 잠금 · 세션만 흉내
  const stage7 = vm.runInContext('PRODUCTION_STAGES[0]', G);
  const LIVE_A = 'https://x/live.html?e=kim-lee-0501', ON_A = 'https://x/i/cover-01.html?e=kim-lee-0501';
  const DB = {   // 개인코드 → 제작 데이터(고객 시트 __d 칸 흉내)
    // A1: 발행됨(발행본엔 구성대로 라이브 주소) · 꺼져 있던 동안 화면이 라이브를 뺀 사본을 초안에 저장 · 반영 안 한 새 글 · 예식 확인서 확인됨
    A1: { eventId: 'kim-lee-0501', tracks: { invitation: '완료' }, confirm: { ok: true, at: '2026-12-01' },
      invitationDraft: { method: 'online', designOnline: '01', invitationText: '반영 안 한 새 글', invitationUrls: { online: ON_A, family: '', live: '' } },
      invitationUrls: { online: ON_A, family: '', live: LIVE_A } },
    B1: { eventId: 'park-choi-0601', tracks: { invitation: '완료' }, invitationDraft: { method: 'online' }, invitationUrls: { online: 'https://x/i/cover-01.html?e=park-choi-0601', family: '', live: '' } },
    D1: { tracks: { invitation: '진행중' }, invitationDraft: { method: 'both' } },
  };
  const TOK = { tokA: 'A1', tokB: 'B1', tokD: 'D1' };
  const COUP = {}; const CPCOL = { eventId: 1, digitalAttendance: 2, designOnline: 3, designFamily: 4, invitationText: 5 }; let CWR = 0; const BUST = [];
  const custRow = (code) => ({ num: 7, get: (h) => (h === '개인코드' ? code : h === '현재단계' ? stage7 : h === 'eventId' ? (DB[code].eventId || '') : '') });
  let CUR = '';   // 지금 처리 중인 고객(touchCustomer 가 어느 칸에 쓰는지)
  G.resolveSession = (t) => { if (!TOK[t]) return { ok: false, reason: 'expired' }; CUR = TOK[t]; return { ok: true, row: custRow(TOK[t]) }; };
  G.findCustomerByCode = (c) => (DB[c] ? custRow(c) : null);
  G.LockService = { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) };
  G.getCustomersSheet = () => ({}); G.buildHeaderIndex = () => ({});
  G._prodLoad = (r) => JSON.parse(JSON.stringify(DB[r.get('개인코드')]));
  G._prodDraftLoadSafe = (cust) => ({ ok: true, d: JSON.parse(JSON.stringify(DB[cust.get('개인코드')])) });
  G._prodColsMissingError = () => null; G._prodSizeError = () => null; G._prodConfirmVoid = (d) => { d.confirm = null; };
  G._prodStoreCols = (d, extra) => Object.assign({ __d: JSON.parse(JSON.stringify(d)) }, extra || {});
  G.touchCustomer = (sh, col, num, upd) => { if (upd.__d) DB[CUR] = upd.__d; };
  G.setCustomerStage = () => {}; G._ltBustCouple = (id) => BUST.push(id); G._invConfigured = () => true;
  G._ensureProductionBase = () => ({ groomEn: 'kim', brideEn: 'lee', groomKo: '', brideKo: '', weddingDate: '2027-05-01' });
  G._invMakeEventId = () => 'kim-lee-0501';
  G._invResolveEventId = (sh, colOf, eid) => ({ eventId: eid, rowNum: 4 });
  G._couplesSheet = () => ({ getLastColumn: () => 5, getRange: (r, c) => ({ setValue: (v) => { CWR++; COUP[Object.keys(CPCOL).find((k) => CPCOL[k] === c)] = v; }, getValues: () => [[]], setValues: () => {} }) });
  G._couplesColOf = () => CPCOL;
  BOOK = { A1: '희망하지 않음', B1: '희망함', D1: '희망하지 않음' };
  const st = (c) => G.buildInvitationState(custRow(c));
  const rest = (dr) => { const c = JSON.parse(JSON.stringify(dr)); delete c.digitalOn; return JSON.stringify(c); };
  const s0 = st('A1'), dr0 = rest(DB.A1.invitationDraft), cf0 = JSON.stringify(DB.A1.confirm), pu0 = JSON.stringify(DB.A1.invitationUrls);
  const p1 = G.handleSetDigitalOn({ token: 'tokA', on: true }); const s1 = st('A1');
  ok('⑦-3 희망하지 않음 · 발행된 쌍 켬 → 마이페이지에 라이브 주소 · QR(꺼져 있던 동안 저장된 사본에도 발행본 주소를 다시 채움) · 초안 digitalOn Y · 판정 캐시 지움',
    s0.digital === false && s0.published.urls.live === '' && p1.ok === true && p1.digital === true && p1.urls.live === LIVE_A && s1.digital === true && s1.published.urls.live === LIVE_A && s1.draft.invitationUrls.live === LIVE_A
    && DB.A1.invitationDraft.digitalOn === 'Y' && BUST.includes('kim-lee-0501'), { s0: s0.published, p1, s1: [s1.published, s1.draft && s1.draft.invitationUrls], dr: DB.A1.invitationDraft });
  ok('⑦-4 [7-0 좁게] 켜도 반영 안 한 고침은 하객 쪽에 안 나감(Couples 쓰기 0) · 예식 확인서 그대로 · 초안의 나머지 · 발행본 주소 그대로',
    CWR === 0 && !('invitationText' in COUP) && JSON.stringify(DB.A1.confirm) === cf0 && rest(DB.A1.invitationDraft) === dr0 && JSON.stringify(DB.A1.invitationUrls) === pu0 && DB.A1.invitationDraft.invitationText === '반영 안 한 새 글',
    { CWR, COUP, confirm: DB.A1.confirm, dr: DB.A1.invitationDraft });
  const sv = G.handleSaveInvitationDraft({ token: 'tokA', draft: Object.assign(JSON.parse(rest(DB.A1.invitationDraft)), { memo: '자동 저장' }) });
  ok('⑦-5 화면 자동 저장(digitalOn 열쇠 없는 초안)이 켬을 지우지 않음', sv.ok === true && DB.A1.invitationDraft.digitalOn === 'Y' && DB.A1.invitationDraft.memo === '자동 저장' && st('A1').digital === true, { sv, dr: DB.A1.invitationDraft });
  DB.A1.confirm = { ok: true, at: '2026-12-01' }; const cf1 = JSON.stringify(DB.A1.confirm);
  const p2 = G.handleSetDigitalOn({ token: 'tokA', on: false }); const s2 = st('A1');
  ok('⑦-6 끔 → 마이페이지 라이브 주소 · QR 빠짐 · 다시 «안 해요» · Couples 쓰기 0 · 확인서 그대로 · 발행본 주소는 저장 값 그대로(다시 켜면 다시 나옴)',
    p2.ok === true && p2.digital === false && p2.urls.live === '' && s2.digital === false && s2.published.urls.live === '' && (s2.draft.invitationUrls.live || '') === '' && DB.A1.invitationDraft.digitalOn === 'N'
    && /cover-01/.test(s2.published.urls.online) && CWR === 0 && JSON.stringify(DB.A1.confirm) === cf1 && DB.A1.invitationUrls.live === LIVE_A, { p2, s2: s2.published, CWR });
  const aBefore = JSON.stringify(DB.A1);
  const p3 = G.handleSetDigitalOn({ token: 'nope', on: true });
  ok('⑦-7 로그인 풀림 · 없는 토큰 → 거절 · 쓰기 0', p3.ok === false && p3.reason === 'expired' && CWR === 0 && JSON.stringify(DB.A1) === aBefore, p3);
  const p4 = G.handleSetDigitalOn({ token: 'tokB', on: false, code: 'A1' });
  ok('⑦-8 다른 고객 토큰은 그 고객 것만 바꿈(A1 그대로) · 몸통의 code 칸은 안 읽음', p4.ok === true && JSON.stringify(DB.A1) === aBefore && DB.B1.invitationDraft.digitalOn === 'N' && fnSrc(INV, 'handleSetDigitalOn').indexOf('body.code') === -1, { p4 });
  const p5 = G.handleSetDigitalOn({ token: 'tokD', on: true }); const s5 = st('D1');
  ok('⑦-9 발행 전 쌍 → 초안 열쇠만(다른 칸 그대로) · 마이페이지 digital true · 주소 없음', p5.ok === true && p5.urls === null && CWR === 0 && p5.digital === true && DB.D1.invitationDraft.digitalOn === 'Y' && DB.D1.invitationDraft.method === 'both' && s5.digital === true, { p5, dr: DB.D1.invitationDraft });
  const capN = vm.runInContext('DIGITAL_ON_CAP', G); let lastOk = null, capRes = null, wCap = '';
  for (let i = 0; i < capN + 2; i++) { const r = G.handleSetDigitalOn({ token: 'tokD', on: i % 2 === 0 }); if (r.ok) lastOk = i; else if (!capRes) { capRes = r; wCap = JSON.stringify(DB.D1); } }
  ok('⑦-10 횟수 상한 — 한 고객 ' + capN + '번(앞 ⑦-9 포함) 뒤 거절(S0 · «잠시 뒤 다시 눌러 주세요») · 거절 뒤 쓰기 0', capRes && capRes.ok === false && capRes.ecode === 'S0' && lastOk === capN - 2 && JSON.stringify(DB.D1) === wCap,
    { capRes, lastOk, capN });
  const pb = G.handlePublishInvitation({ token: 'tokA' }); const sb = st('A1');
  ok('⑦-11 꺼진 쌍이 다시 발행해도 Couples · 발행본은 구성대로(Y · 라이브 주소) — 마이페이지는 판정대로 라이브를 뺌 · 켜면 바로 쓸 주소가 남는다',
    pb.ok === true && COUP.digitalAttendance === 'Y' && /live\.html/.test(pb.urls.live) && DB.A1.invitationUrls.live === pb.urls.live && sb.digital === false && sb.published.urls.live === '', { pb, COUP, sb: sb.published });
  const rt = fs.readFileSync(new URL('../../automation/consultation/consultation-booking.gs', import.meta.url), 'utf8');
  const nt = fs.readFileSync(new URL('../../automation/platform/95_notify.gs', import.meta.url), 'utf8');
  ok('⑦-12 입구 setDigitalOn 이 handleSetDigitalOn 으로 · 실패 코드 자리 S(저장)', /case 'setDigitalOn':\s*return jsonOut\(handleSetDigitalOn\(body\)\);/.test(rt) && /'publishInvitation', 'setDigitalOn'/.test(nt));
} catch (e) { ok('예외 없이 끝', false, String(e && e.stack || e)); }

console.log(fail ? `✗ digital-off-1205 ${fail}칸 실패` : '✓ digital-off-1205 전부 통과');
process.exit(fail ? 1 : 0);
