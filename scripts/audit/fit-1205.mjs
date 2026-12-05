#!/usr/bin/env node
/* [FIT_1205] «우리 예식 맞추기» 서버 실행 검사(J-1205-06 · 0-S 명세 · 3-0 나눔 · 7-0) — 진짜 .gs 를 vm 에서 돌린다 · 시트 · 잠금 · 세션만 흉내(고객은 가짜 코드)
   ① 스위치 꺼짐(실제 파일) = getMyState fit 없음 · saveFit 거절(S3) · 라이브 판정 그대로
   ② 첫 열림(show) = 제작 단계 · firstOpenAt 없음 · 계약서 서명이 FIT_FROM 이후 — 지금 계약 고객(그 전 서명) · 서명 없음 · FIT_FROM 빔 · 제작 전 단계는 안 뜬다
   ③ 저장: 보낸 열쇠만 씀(«나중에 정할게요» = 그 칸 그대로) · skip = firstOpenAt 만 · 정해진 말 밖은 버림
   ④ 1번: 식순 초안(_v3)이 있으면 rd.mc 도 · 없으면 초안을 만들지 않는다(fit.mc 에만)
   ⑤ 3 · 4번: 청첩장 초안 digitalOn · method · 하객 쪽 판정 캐시를 지운다 · 켜지면 «현장만» = method 와 상관없이 라이브 꺼짐 · «함께해요» = 켜짐
   ⑥ 예식 확인서는 실제로 바뀐 칸이 있을 때만 풀린다 · 다른 고객 것을 못 바꾼다 · 횟수 상한
   ⑦ lockFrom = 예식일 14일 전 · memoDigital = 신청서 값
   깨 보기: MUT=noshowcut(FIT_FROM 비교 뺌) → ②-2 · MUT=mkrd(초안 새로 만듦) → ④-2 · MUT=liveoff(라이브 줄 뺌) → ⑤-3 ⑤-4 · MUT=voidall(늘 확인서 풂) → ⑥-2
   종료 코드 0 통과 · 1 실패 */
import fs from 'node:fs'; import vm from 'node:vm';
import { loadGas } from './gas-lint.mjs';
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 500)}`); if (!c) fail++; };
const { sandbox: G, errors } = loadGas();
if (errors.length) { console.log('FAIL GAS 로드 — ' + errors[0].file + ': ' + errors[0].message); process.exit(1); }
const PRD = fs.readFileSync(new URL('../../automation/platform/80_production.gs', import.meta.url), 'utf8');
const INV = fs.readFileSync(new URL('../../automation/platform/85_invitation.gs', import.meta.url), 'utf8');
const fnSrc = (src, name) => { const a = src.indexOf('function ' + name + '('); const b = src.indexOf('\n}\n', a); if (a < 0 || b < 0) throw new Error('함수 없음 ' + name); return src.slice(a, b + 3); };
const mut = (src, name, from, to) => { const f = fnSrc(src, name); if (!f.includes(from)) { console.log('FAIL 깨 보기 자리를 못 찾음 ' + name); process.exit(1); } vm.runInContext(f.replace(from, to), G); };
const MUT = process.env.MUT || '';
if (MUT === 'noshowcut') mut(PRD, '_fitView', ' && signed >= FIT_FROM', '');
if (MUT === 'mkrd') mut(PRD, 'handleSaveFit', 'if (rd && rd._v === 3 && rd.S && rd.mc !== a.mc)', "if (!rd) rd = d.ritualDraft = {}; if (rd.mc !== a.mc)");
if (MUT === 'liveoff') mut(INV, '_invCouplesFields', "if (typeof FIT_ON !== 'undefined' && FIT_ON) { if (_invDigitalOnOf_(draft)) live = 'Y'; else if (draft.digitalOn === 'N') live = 'N'; }", '');
if (MUT === 'voidall') mut(PRD, 'handleSaveFit', 'if (touchR || touchI) { if (_prodStateRev(d) !== rev0) _prodConfirmVoid(d); }', '_prodConfirmVoid(d);');

// ① 실제 파일 그대로(스위치 꺼짐)
ok('①-1 스위치는 꺼진 채 들어간다(FIT_ON = false · FIT_FROM 빔)', /\nvar FIT_ON = false;/.test(PRD) && /\nvar FIT_FROM = '';/.test(PRD));
const stageP = vm.runInContext('PRODUCTION_STAGES[0]', G);
const DB = {}, TOK = {}, BOOK = {}, BUST = [], REC = [];
let CUR = '', NOW = '2026-12-07 10:00', CACHE = {};
const custRow = (code) => ({ num: 7, get: (h) => { const c = DB[code]; if (!c) return ''; if (h === '개인코드') return code; if (h === '현재단계') return c._stage || stageP; if (h === '동의기록') return JSON.stringify(c._signed ? { 계약: { signedAt: c._signed } } : {}); if (h === '예식일') return c._wed || ''; if (h === 'eventId') return c.eventId || ''; return ''; } });
const strip = (c) => { const o = JSON.parse(JSON.stringify(c)); for (const k of Object.keys(o)) if (k.charAt(0) === '_') delete o[k]; return o; };
G.resolveSession = (t) => { if (!TOK[t]) return { ok: false, reason: 'expired' }; CUR = TOK[t]; return { ok: true, row: custRow(TOK[t]) }; };
G.findCustomerByCode = (c) => (DB[c] ? custRow(c) : null);
G.findRowByPersonalCode = (c) => ({ get: (h) => (h === '디지털참석' ? (BOOK[c] || '') : '') });
G.LockService = { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) };
G.CacheService = { getScriptCache: () => ({ get: (k) => CACHE[k] || null, put: (k, v) => { CACHE[k] = v; } }) };
G.getCustomersSheet = () => ({}); G.buildHeaderIndex = () => ({});
G._prodLoad = (r) => strip(DB[r.get('개인코드')]);
G._prodDraftLoadSafe = (cust) => ({ ok: true, d: strip(DB[cust.get('개인코드')]) });
G._prodColsMissingError = () => null; G._prodSizeError = () => null;
let STORED = 0;
G._prodStoreCols = (d, upd) => { STORED++; upd.__d = JSON.parse(JSON.stringify(d)); return upd; };
G.touchCustomer = (sh, col, num, upd) => { if (upd.__d) { const keep = {}; for (const k of Object.keys(DB[CUR])) if (k.charAt(0) === '_') keep[k] = DB[CUR][k]; DB[CUR] = Object.assign(upd.__d, keep); } };
G._ltBustCouple = (id) => BUST.push(id); G._recordHandler = (c, a) => REC.push(c + ' ' + a);
G.fmtKST = () => NOW;
const reset = () => {
  for (const k of Object.keys(DB)) delete DB[k];
  Object.assign(DB, {
    N1: { _signed: '2026-12-06 15:00', _wed: '2027-08-21', eventId: 'n-1', tracks: {}, invitationDraft: { method: 'online' } },               // 켠 뒤 계약 · 식순 초안 없음
    N2: { _signed: '2026-12-06 15:00', _wed: '2027-08-21', ritualDraft: { _v: 3, S: { on: { ring: 1 } }, summary: {} }, invitationDraft: { method: 'both', digitalOn: 'Y' }, confirm: { ok: true } },
    OLD: { _signed: '2026-11-20 10:00', _wed: '2027-07-03', invitationDraft: { method: 'online' } },                                     // 지금 계약 고객(켜기 전 서명)
    NOSIG: { _wed: '2027-07-03' },
    PRE: { _signed: '2026-12-06 15:00', _stage: '계약완료' },
    DONE: { _signed: '2026-12-06 15:00', fit: { firstOpenAt: '2026-12-06 16:00' } },
  });
  Object.assign(TOK, { tN1: 'N1', tN2: 'N2', tOLD: 'OLD', tPRE: 'PRE' });
  Object.assign(BOOK, { N1: '희망하지 않음', N2: '희망함', OLD: '' });
  CACHE = {}; BUST.length = 0; STORED = 0;
};
reset();
ok('①-2 꺼짐 = getMyState fit 없음(null)', G.buildFitState(custRow('N1')) === null);
const off = G.handleSaveFit({ token: 'tN1', fit: { mc: '지인 사회자' } });
ok('①-3 꺼짐 = saveFit 거절 S3 · 아무것도 안 씀', off.ok === false && off.ecode === 'S3' && STORED === 0 && !DB.N1.fit, off);
const liveOf = (draft) => G._invCouplesFields({ digitalWishOff: false }, draft).digitalAttendance;
ok('①-4 꺼짐 = 라이브 판정 그대로(offline + digitalOn Y → N · online + N → Y)', liveOf({ method: 'offline', digitalOn: 'Y' }) === 'N' && liveOf({ method: 'online', digitalOn: 'N' }) === 'Y');

// 켬(시험 안에서만)
vm.runInContext("FIT_ON = true; FIT_FROM = '2026-12-06 00:00';", G);
const view = (c) => G.buildFitState(custRow(c));
ok('②-1 켠 뒤 계약 · 제작 단계 · firstOpenAt 없음 → 첫 열림', view('N1').show === true, view('N1'));
ok('②-2 지금 계약 고객(켜기 전 서명) → 첫 열림 없음 · 요약 카드 값은 내려감', view('OLD').show === false && view('OLD').now.invite === 'online', view('OLD'));
ok('②-3 서명 기록 없음 → 첫 열림 없음', view('NOSIG').show === false);
ok('②-4 이미 끝냄(firstOpenAt) → 첫 열림 없음', view('DONE').show === false && view('DONE').firstOpenAt === '2026-12-06 16:00');
ok('②-5 제작 전 단계(계약완료) → fit 없음', view('PRE') === null);
vm.runInContext("FIT_FROM = '';", G);
ok('②-6 FIT_FROM 빔 → 아무에게도 안 띄움', view('N1').show === false);
vm.runInContext("FIT_FROM = '2026-12-06 00:00';", G);
ok('⑦-1 lockFrom = 예식일 14일 전(2027-08-21 → 2027-08-07)', view('N1').lockFrom === '2027-08-07', view('N1').lockFrom);
ok('⑦-2 memoDigital = 신청서 값(희망하지 않음 N · 희망함 Y · 빈 값 \'\')', view('N1').memoDigital === 'N' && view('N2').memoDigital === 'Y' && view('OLD').memoDigital === '');

// ③ ④ 저장
const r1 = G.handleSaveFit({ token: 'tN1', fit: { mc: '지인 사회자', order: ['declare', 'song', 'xx', 'song'] } });
ok('③-1 보낸 열쇠만 · 정해진 말 밖 · 겹침은 버림(order = declare · song)', r1.ok === true && JSON.stringify(DB.N1.fit.order) === '["declare","song"]' && DB.N1.fit.mc === '지인 사회자' && DB.N1.invitationDraft.method === 'online' && !('digitalOn' in DB.N1.invitationDraft), DB.N1);
ok('③-2 firstOpenAt · changedAt · set 시각 · 응답 fit = 같은 모양(show false)', DB.N1.fit.firstOpenAt === NOW && DB.N1.fit.changedAt === NOW && DB.N1.fit.set.mc === NOW && r1.fit && r1.fit.show === false && r1.fit.now.mc === '지인 사회자', r1);
ok('④-1 식순 초안이 없으면 만들지 않는다(fit.mc 에만)', !('ritualDraft' in DB.N1), DB.N1);
const r2 = G.handleSaveFit({ token: 'tN2', fit: { mc: '없음' } });
ok('④-2 식순 초안(_v3)이 있으면 꼭대기 rd.mc 도 · S 는 그대로', r2.ok && DB.N2.ritualDraft.mc === '없음' && JSON.stringify(DB.N2.ritualDraft.S) === '{"on":{"ring":1}}' && !('order' in DB.N2.fit), DB.N2.ritualDraft);
ok('⑥-1 실제로 바뀐 칸(rd.mc)이 있으면 예식 확인서가 풀린다', !DB.N2.confirm && DB.N2.confirmStale === true, DB.N2);
DB.N2.confirm = { ok: true }; delete DB.N2.confirmStale;
const r3 = G.handleSaveFit({ token: 'tN2', fit: { mc: '없음', digital: 'Y', invite: 'both' } });
ok('⑥-2 같은 값을 다시 보내면 확인서는 그대로(set 시각만)', r3.ok && DB.N2.confirm && DB.N2.confirm.ok === true && DB.N2.fit.set.digital === NOW, DB.N2);

// ⑤ 3 · 4번 · 라이브
BUST.length = 0;
const r4 = G.handleSaveFit({ token: 'tN1', fit: { digital: 'N', invite: 'both' } });
ok('⑤-1 청첩장 초안 digitalOn · method 에 씀 · 1 · 2번 답은 그대로', r4.ok && DB.N1.invitationDraft.digitalOn === 'N' && DB.N1.invitationDraft.method === 'both' && DB.N1.fit.mc === '지인 사회자' && JSON.stringify(DB.N1.fit.order) === '["declare","song"]', DB.N1);
ok('⑤-2 하객 쪽 판정 캐시를 지운다', BUST.indexOf('n-1') !== -1, BUST);
ok('⑤-3 켜짐 · «현장만»(N) = 종이 + 모바일이어도 라이브 꺼짐', liveOf({ method: 'both', digitalOn: 'N' }) === 'N');
ok('⑤-4 켜짐 · «함께해요»(Y) = 종이만이어도 라이브 켜짐 · 열쇠 없으면 옛 판정', liveOf({ method: 'offline', digitalOn: 'Y' }) === 'Y' && liveOf({ method: 'online' }) === 'Y' && liveOf({ method: 'offline' }) === 'N');

// ③ skip · 거름 · 남의 것 · 상한
const before = JSON.stringify(DB.OLD);
const r5 = G.handleSaveFit({ token: 'tOLD', skip: true, fit: { mc: '지인 사회자', invite: 'none' } });
ok('③-3 skip(«나중에 할게요») = firstOpenAt 만 · 답은 안 씀 · changedAt 없음', r5.ok && DB.OLD.fit.firstOpenAt === NOW && !DB.OLD.fit.changedAt && !DB.OLD.fit.mc && DB.OLD.invitationDraft.method === 'online', DB.OLD);
const r6 = G.handleSaveFit({ token: 'tN1', fit: { mc: '<b>', digital: 'yes', invite: 'paper', order: 'declare' } });
ok('③-4 정해진 말 밖은 모두 버림(지금 값 그대로)', r6.ok && DB.N1.fit.mc === '지인 사회자' && DB.N1.invitationDraft.digitalOn === 'N' && DB.N1.invitationDraft.method === 'both', DB.N1);
const n2Before = JSON.stringify(DB.N2);
G.handleSaveFit({ token: 'tN1', code: 'N2', fit: { mc: '지인 사회자' } });
ok('⑥-3 다른 고객 것은 못 바꿈(몸통 code 칸은 안 읽음)', JSON.stringify(DB.N2) === n2Before && fnSrc(PRD, 'handleSaveFit').indexOf('body.code') === -1);
ok('⑥-4 제작 전 단계는 거절', G.handleSaveFit({ token: 'tPRE', fit: { mc: '없음' } }).ok === false);
let capHit = null; for (let i = 0; i < 40; i++) { const x = G.handleSaveFit({ token: 'tOLD', fit: { invite: 'online' } }); if (!x.ok) { capHit = x; break; } }
ok('⑥-5 횟수 상한(FIT_CAP) → S0', !!capHit && capHit.ecode === 'S0', capHit);
ok('⑥-6 저장 입구 · 오류 자리 · getMyState · 관리자에 이어져 있다',
  /case 'saveFit': +return jsonOut\(handleSaveFit\(body\)\);/.test(fs.readFileSync(new URL('../../automation/consultation/consultation-booking.gs', import.meta.url), 'utf8'))
  && /'setDigitalOn', 'saveFit'/.test(fs.readFileSync(new URL('../../automation/platform/95_notify.gs', import.meta.url), 'utf8'))
  && /fit: \(typeof buildFitState === 'function'\) \? buildFitState\(r\) : null/.test(fs.readFileSync(new URL('../../automation/platform/60_mypage.gs', import.meta.url), 'utf8'))
  && /fit: \(typeof buildFitState === 'function'\) \? buildFitState\(cust\) : null/.test(fs.readFileSync(new URL('../../automation/admin/admin.gs', import.meta.url), 'utf8'))
  && /'fit'\]/.test(PRD.match(/var PROD_META_KEYS = [^\n]*/)[0]));
void before;
console.log(fail ? `\n${fail}개 실패` : '\n전부 통과');
process.exit(fail ? 1 : 0);
