/**
 * Moment Edit · 신청서 덜어내기 서버 검증 [CONSULT_PREP_1205] [REFERRAL_TAP_1205] [WEEKDAY_AUTO_1205] — 실서버 코드(gas-lint 샌드박스)로 구동.
 *   (2026-12-05 3-0 · CEO 15:45 승인) 신청서에서 빠진 칸을 서버가 받는 길:
 *   ① 희망 요일 = 날짜 고정이면 서버가 채움(주말 · 공휴일 · 평일 + 요일) · 범위 날짜 · 옛 값은 그대로
 *   ② 마이페이지 «상담 준비» 저장(saveConsultPrep) — 기존 세 열에 덮어쓰기 · 새 열 없음 · 단계 · 취소 · 횟수 · 값 다듬기 · 읽기(consult.prep)
 *   ③ 신청 완료 화면 «알게 된 경로»(saveReferral) — 개인코드 · 신청 1시간 안 · 비었을 때만 · 다섯 갈래 · 기타 글 80자 · 코드당 시간 5번
 *   ④ 내일 상담 · 상담 준비 비어 있음 — 아침 보고(코드 · 시각만) · 스튜디오 브리핑 한 줄
 * 실행: node automation/tests/consult-prep.test.js
 */
import fs from 'node:fs';
import vm from 'node:vm';
import { loadGas } from '../../scripts/audit/gas-lint.mjs';

const { sandbox: sb, errors } = loadGas();
if (errors.length) { console.log('로드 실패', errors); process.exit(1); }

let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ok   ' + m); } else { fail++; console.log('  FAIL ' + m + (d !== undefined ? ('  →  ' + JSON.stringify(d)) : '')); } };
const ymd = (days) => new Date(Date.now() + 9 * 3600e3 + days * 864e5).toISOString().slice(0, 10);

const HEAD = vm.runInContext('HEADERS', sb).slice();
let SH, CUST, CACHE;
const fresh = (o) => {
  o = o || {};
  SH = { H: HEAD.slice(), R: {} };
  const base = { '상태': o.status || '확정', '선택날짜': ymd(3), '선택시간': '14:50', '개인코드': 'C1', '성함(신랑)': '모의', '성함(신부)': '시험', '이메일': 'a@b.c', '토큰': 'tk',
    '분위기·스냅': o.mood != null ? o.mood : '미입력', '중요하게여김': o.prio != null ? o.prio : '미입력', '참고링크': o.links != null ? o.links : '미입력', '경로': o.ref != null ? o.ref : '', '신청일시': o.applied !== undefined ? o.applied : new Date(Date.now() - 5 * 60000) };
  SH.R[2] = SH.H.map((h) => (base[h] !== undefined ? base[h] : ''));
  if (o.dropCol) { const i = SH.H.indexOf(o.dropCol); SH.H.splice(i, 1); SH.R[2].splice(i, 1); }
  CUST = { '개인코드': 'C1', '상품타입': o.product || '시그니처', '현재단계': o.stage || '신청접수' };
  CACHE = {};
};
const sheet = {
  getLastColumn: () => SH.H.length,
  getLastRow: () => Math.max(...Object.keys(SH.R).map(Number)),
  getRange: (r, c, nr, nc) => ({
    getValues: () => (r === 1 ? [SH.H.slice(c - 1, c - 1 + (nc || 1))] : [(SH.R[r] || []).slice(c - 1, c - 1 + (nc || 1))]),
    setValue: (v) => { if (r === 1) SH.H[c - 1] = v; else { SH.R[r] = SH.R[r] || SH.H.map(() => ''); SH.R[r][c - 1] = v; } }
  })
};
sb.getSheet = () => sheet;
const custRow = () => ({ get: (k) => (CUST[k] !== undefined ? CUST[k] : '') });
sb.resolveSession = (t) => (t === 't1' ? { ok: true, row: custRow() } : { ok: false, reason: 'invalid' });
sb._sessionMsg = () => '로그인이 필요해요';
sb.findRowByPersonalCode = () => { const colOf = sb.buildHeaderIndex(sheet); return sb.rowFromValues(colOf, SH.R[2], 2); };
sb.findCustomerByCode = () => custRow();
sb.LockService = { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) };
sb.CacheService = { getScriptCache: () => ({ get: (k) => (k in CACHE ? CACHE[k] : null), put: (k, v) => { CACHE[k] = String(v); }, remove: (k) => { delete CACHE[k]; } }) };
sb.Utilities = Object.assign({}, sb.Utilities, {
  formatDate: (d, tz, f) => { const s = new Date(new Date(d).getTime() + 9 * 3600e3).toISOString(); if (f === 'yyyyMMddHH') return s.slice(0, 13).replace(/[-T]/g, ''); return s.replace('T', ' ').slice(0, f && f.indexOf('HH') > -1 ? 16 : 10); }
});
const cellOf = (h, r) => { const c = SH.H.indexOf(h); return c < 0 ? undefined : ((SH.R[r || 2] || [])[c]); };
const prep = (o) => sb.handleSaveConsultPrep(Object.assign({ token: 't1', mood: '자연광 · 차분하게', prio: ['프라이빗한 분위기', '투명한 단일 가격'], links: ['https://example.com/a', 'http://example.com/b'] }, o || {}));
const ref = (o) => sb.handleSaveReferral(Object.assign({ code: 'ab12cd', pick: 'Instagram' }, o || {}));

console.log('── ① 희망 요일 = 날짜로 [WEEKDAY_AUTO_1205] ──');
ok(sb._weekdayOfDetail_('날짜 고정 · 2027-10-16') === '주말 토요일', '1-1 토요일 = «주말 토요일»', sb._weekdayOfDetail_('날짜 고정 · 2027-10-16'));
ok(sb._weekdayOfDetail_('날짜 고정 · 2027-11-16') === '평일 화요일', '1-2 화요일 = «평일 화요일»', sb._weekdayOfDetail_('날짜 고정 · 2027-11-16'));
ok(sb._weekdayOfDetail_('날짜 고정 · 2027-03-01') === '공휴일 월요일', '1-3 삼일절(월) = «공휴일 월요일»(관리자 총액 제안과 같은 말)', sb._weekdayOfDetail_('날짜 고정 · 2027-03-01'));
ok(sb._weekdayOfDetail_('월·주 범위 · 2027년 가을') === '' && sb._weekdayOfDetail_('미입력') === '' && sb._weekdayOfDetail_('') === '' && sb._weekdayOfDetail_('날짜 고정 · 2027-02-30') === '', '1-4 범위 · 미입력 · 빈 값 · 없는 날짜 = 빈칸');
const subSrc = String(sb.submitApplication);
ok(/if \(!_prepCell_\(parsed\['요일'\]\)\) \{ var _wa = _weekdayOfDetail_\(parsed\['예식일자'\]\); if \(_wa\) parsed\['요일'\] = _wa; \}/.test(subSrc)
  && subSrc.indexOf("_weekdayOfDetail_(parsed['예식일자'])") < subSrc.indexOf('Object.keys(parsed).forEach'), '1-5 submitApplication 이 쓰기 전에 요일을 채운다(옛 화면이 보낸 요일은 그대로 · «미입력»이면 채움)');
// 실제 신청 한 번 — 옛 화면처럼 요일을 보내지 않는 새 신청서
fresh();
vm.runInContext('_IN_POST = true', sb);
let sr;
try { sr = sb.submitApplication({ groom: '모의', bride: '시험', phone: '01000000000', email: 'a@b.c', memo: '', detail: '희망 예식 일자: 날짜 고정 · 2027-10-16\n예상 하객 인원: 30명\n개인정보 동의: 동의', hp: '' }, 'C9'); } catch (e) { sr = { err: String(e && e.message || e) }; }
vm.runInContext('_IN_POST = false', sb);
ok(sr && sr.ok === true && cellOf('요일', 3) === '주말 토요일' && cellOf('예식일자', 3) === '날짜 고정 · 2027-10-16', '1-6 빠진 칸(디지털 참석 · 분위기 · 경로 …) 없이 와도 통과 · 요일은 날짜로 채움', { sr, 요일: cellOf('요일', 3) });
ok(cellOf('디지털참석', 3) === '' && cellOf('분위기·스냅', 3) === '' && SH.H.length === HEAD.length, '1-7 빠진 칸은 빈칸 · 열은 그대로(새 열 0)');

console.log('── ② 상담 준비 저장 [CONSULT_PREP_1205] ──');
fresh();
let r = prep();
ok(r.ok === true && cellOf('분위기·스냅') === '자연광 · 차분하게' && cellOf('중요하게여김') === '프라이빗한 분위기, 투명한 단일 가격' && cellOf('참고링크') === 'https://example.com/a / http://example.com/b', '2-1 세 칸을 신청서가 적던 모양 그대로 기존 열에 씀(«, » · « / »)', r);
ok(SH.H.length === HEAD.length, '2-2 새 열을 붙이지 않는다(시트 스키마 변경 없음)');
ok(JSON.stringify(sb._consultPrepState_(sb.findRowByPersonalCode('C1'))) === JSON.stringify({ mood: '자연광 · 차분하게', prio: ['프라이빗한 분위기', '투명한 단일 가격'], links: ['https://example.com/a', 'http://example.com/b'] }), '2-3 읽기 = 저장한 그대로(consult.prep)');
r = prep({ mood: '', prio: [], links: [] });
ok(r.ok && cellOf('분위기·스냅') === '' && cellOf('중요하게여김') === '' && cellOf('참고링크') === '', '2-4 빈 값 = 비우기');
fresh();
r = prep({ mood: 'x'.repeat(400) + '\u0001', prio: ['투명한 단일 가격', '투명한 단일 가격', '아무 말', 7], links: ['javascript:alert(1)', 'https://a.example/x"y', 'ftp://a', 'https://ok.example/1', 'https://ok.example/1', 'https://ok.example/2', 'https://ok.example/3', 'https://' + 'a'.repeat(300)] });
ok(cellOf('분위기·스냅').length === 300 && !/\u0001/.test(cellOf('분위기·스냅')), '2-5 분위기 300자 · 제어 문자 걷음', cellOf('분위기·스냅').length);
ok(cellOf('중요하게여김') === '투명한 단일 가격', '2-6 중요하게 생각하는 것 = 신청서 여덟 글자만 · 겹치면 하나', cellOf('중요하게여김'));
ok(cellOf('참고링크') === 'https://ok.example/1 / https://ok.example/2', '2-7 링크 = http(s) · 따옴표 · 300자 넘음 빼고 두 개까지 · 겹치면 하나', cellOf('참고링크'));
ok(vm.runInContext('CONSULT_PREP.prio', sb).length === 8 && vm.runInContext('CONSULT_PREP.prio', sb).every((p) => (fs.readFileSync(new URL('../../mypage.html', import.meta.url), 'utf8').indexOf("'" + p + "'") > -1))   /* [INQ_TRIM_1205 · 4-1 묶음] 고르는 자리가 신청서 → 마이페이지 상담 준비 카드(PREP_PRIO)로 옮겨 감 */, '2-8 여덟 글자 = 마이페이지 상담 준비 카드(PREP_PRIO) 값과 한 글자도 같다');
fresh({ stage: '상담확정' });
ok(prep().ok === true, '2-9 상담확정 단계도 받는다');
fresh({ stage: '제작중' });
r = prep();
ok(r.ok === false && r.error === '지금은 바꿀 수 없어요' && cellOf('분위기·스냅') === '미입력', '2-10 계약 뒤(제작중)는 받지 않는다(시착 준비와 같은 때)', r);
fresh({ status: '취소' });
ok(prep().ok === false && cellOf('분위기·스냅') === '미입력', '2-11 상담 예약이 취소면 거절');
fresh();
r = sb.handleSaveConsultPrep({ token: 'bad', mood: 'x' });
ok(r.ok === false && r.reason === 'invalid', '2-12 세션이 없으면 거절(reason 그대로)', r);
fresh({ dropCol: '참고링크' });
r = prep();
ok(r.ok === false && r._why === 'no column' && cellOf('분위기·스냅') === '미입력', '2-13 열이 하나라도 없으면 아무것도 쓰지 않고 실패(«됐다»고 말하지 않는다 · 열을 새로 붙이지 않는다)', r);
fresh();
for (let i = 0; i < 30; i++) prep();
r = prep();
ok(r.ok === false && r.error === '잠시 후 다시 시도해 주세요.', '2-14 한 사람 한 시간 30번까지', r);
fresh();
ok(JSON.stringify(sb._consultPrepState_(sb.findRowByPersonalCode('C1'))) === JSON.stringify({ mood: '', prio: [], links: [] }) && sb._consultPrepEmpty_(sb.findRowByPersonalCode('C1')) === true, '2-15 옛 신청서 «미입력» = 빈 값 · 비어 있음');
fresh({ prio: '하나로 통합된 준비' });
ok(sb._consultPrepEmpty_(sb.findRowByPersonalCode('C1')) === false, '2-16 한 칸이라도 있으면 비어 있지 않음');
const gms = fs.readFileSync(new URL('../platform/60_mypage.gs', import.meta.url), 'utf8');
ok(/prep: \(typeof _consultPrepState_ === 'function'\) \? _consultPrepState_\(cr\) : null/.test(gms), '2-17 getMyState(buildConsultState)가 같은 상담 행(cr)으로 싣는다(다시 찾지 않는다 · GMS_MEMO)');
const router = fs.readFileSync(new URL('../consultation/consultation-booking.gs', import.meta.url), 'utf8');
ok(/case 'saveConsultPrep':\s+return jsonOut\(handleSaveConsultPrep\(body\)\);/.test(router) && /case 'saveReferral':\s+return jsonOut\(handleSaveReferral\(body\)\);/.test(router), '2-18 입구 두 줄(saveConsultPrep · saveReferral)');

console.log('── ③ 알게 된 경로 한 번 누르기 [REFERRAL_TAP_1205] ──');
fresh({ ref: '' });
r = ref();
ok(r.ok === true && cellOf('경로') === 'Instagram', '3-1 비어 있으면 쓴다', r);
r = ref({ pick: '지인 추천' });
ok(r.ok === true && r.kept === true && cellOf('경로') === 'Instagram', '3-2 이미 있으면 덮지 않는다(kept)', r);
fresh({ ref: '미입력' });
r = ref({ pick: '기타', text: '  친구 <b>결혼식</b>\n에서 ' + 'y'.repeat(100) });
ok(r.ok && /^기타 · 친구 b결혼식\/b 에서 y+$/.test(cellOf('경로')) && cellOf('경로').length === '기타 · '.length + 80, '3-3 옛 «미입력»은 빈 값 · 기타 글 = 꺾쇠 · 줄바꿈 걷고 80자 · «기타 · 글» 꼴', cellOf('경로'));
fresh({ ref: '' });
ref({ pick: 'Instagram', text: '무시될 글' });
ok(cellOf('경로') === 'Instagram', '3-4 글은 기타 · 웨딩 플랫폼일 때만');
fresh({ ref: '' });
ok(ref({ pick: '웨딩 플랫폼', text: '모의 플랫폼' }).ok && cellOf('경로') === '웨딩 플랫폼 · 모의 플랫폼', '3-5 웨딩 플랫폼 · 글');
fresh({ ref: '' });
r = ref({ pick: '유튜브' });
ok(r.ok === false && cellOf('경로') === '', '3-6 다섯 갈래 밖은 거절', r);
ok(vm.runInContext('REFERRAL_PICKS', sb).every((p) => fs.readFileSync(new URL('../../inquiry.html', import.meta.url), 'utf8').indexOf('data-ref="' + p + '"') > -1)   /* [INQ_TRIM_1205 · 4-1 묶음] 경로는 한 번 누르는 단추(data-ref)로 바뀜 */, '3-7 다섯 갈래 = 신청서(inquiry.html) 경로 단추(data-ref) 값과 같다');
fresh({ ref: '', applied: new Date(Date.now() - 61 * 60000) });
r = ref();
ok(r.ok === false && cellOf('경로') === '', '3-8 신청한 지 1시간이 지나면 거절(완료 화면에는 로그인이 없어 개인코드로 받는다 · 문을 좁힌다)', r);
fresh({ ref: '', applied: '날짜 아님' });
ok(ref().ok === false && cellOf('경로') === '', '3-9 신청 시각을 못 읽으면 거절');
fresh({ ref: '' });
const _fr = sb.findRowByPersonalCode; sb.findRowByPersonalCode = () => null;
const r404 = ref(); sb.findRowByPersonalCode = _fr;
const rBad = ref({ code: '<x>' });
ok(r404.ok === false && rBad.ok === false && r404.error === rBad.error && cellOf('경로') === '', '3-10 없는 코드 · 이상한 코드 = 같은 한 줄로 거절', [r404, rBad]);
fresh({ ref: '' });
for (let i = 0; i < 5; i++) ref();
r = ref();
ok(r.ok === false && r.error === '잠시 후 다시 시도해 주세요.', '3-11 코드 하나 한 시간 5번까지', r);

console.log('── ④ 내일 상담 · 상담 준비 비어 있음 ──');
const _ah = sb.adminHome;
sb.adminHome = () => ({ ok: true, todayConsults: [], queue: { urgent: [], normal: [] }, counts: { total: 0, urgent: 0 }, dressUpcoming: [],
  prepEmptyUpcoming: [{ code: 'C2', ymd: ymd(1), time: '18:10' }, { code: 'C1', ymd: ymd(1), time: '11:30' }, { code: 'C3', ymd: ymd(2), time: '11:30' }] });
const brief = sb.morningBriefData_();
sb.adminHome = _ah;
ok(brief && JSON.stringify(brief.tomorrowPrepEmpty) === JSON.stringify(['11:30 C1', '18:10 C2']), '4-1 내일 상담만 · 시간순 · 코드 · 시각만(이름 · 연락처 없음)', brief && brief.tomorrowPrepEmpty);
const rep = fs.readFileSync(new URL('../platform/96_ai_cost.gs', import.meta.url), 'utf8');
ok(/if \(brief\.tomorrowPrepEmpty && brief\.tomorrowPrepEmpty\.length\) rows\.push\(\['내일 상담 · 상담 준비 비어 있음/.test(rep), '4-2 아침 보고 메일이 그 줄을 싣는다(있을 때만)');
const adm = fs.readFileSync(new URL('../admin/admin.gs', import.meta.url), 'utf8');
ok(/prepEmptyUpcoming: prepEmptyRows/.test(adm) && /_consultPrepEmpty_\(\{ get: function \(h\) \{ return bget\(rv, h\); \} \}\)\) prepEmptyRows\.push/.test(adm), '4-3 adminHome 이 같은 순회(bookRows)에서 모은다 · 시트 읽기 늘지 않음');
ok(/if \(_consultPrepEmpty_\(row\)\) detailRows \+= infoRow\('상담 준비', '비어 있음/.test(String(sb.sendReminderStudio)), '4-4 내일 상담 브리핑(스튜디오 메일)에 «상담 준비 · 비어 있음» 한 줄 · 고객 알림은 없음');

console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
