#!/usr/bin/env node
/* ★[PREP_MISS_1130 2026-11-30 7부 J-1129-146 ③] 진짜 adminHome · morningBriefData_ · aiMorningReport(미리보기)를 여러 고객 시트 목으로 돌린다.
   잰다:
     ① 자료 빠짐 n · 마감 지남이 고객마다 기대값과 같다(대상 = 시그니처 · 계약완료 ~ 제작중 · 예식 전 · 식순 초안 _v 3)
     ② 대상 밖(상담완료 · 웨딩스냅 · 예식 지남 · 초안 없음 · 다 받음)은 칩이 없다
     ③ 아침 보고 줄 = 마감 3일 안(0 ~ 3일)만 · 코드만(고객 이름 · 연락처 없음)
     ④ 보낸 것: 고객 발송 0 · 시트 쓰기 0 · 스크립트 속성 쓰기 0(읽기만)
   ★이름은 누가 봐도 가짜(모의신랑일 · 모의신부일 … · 1205 «시험»은 홈에서 빠져 «모의»로 · HOME_NO_TEST_1205) — 공개 저장소라 사람 이름처럼 보이는 것을 넣지 않는다(7-0 검토 1130)
   --dump <파일> : adminHome 응답을 JSON 으로 남긴다(화면 캡처용 시험 데이터) · 종료 코드 0 통과 · 1 실패 */
import fs from 'node:fs';
import { openWorld, kstAhead } from './_gasworld.mjs';

const { G, HEADERS } = openWorld();
const COL = {}; HEADERS.forEach((h, i) => { COL[h] = i + 1; });
const RIT = G.PROD_TRACK_COL.ritual;
const draft = (S) => JSON.stringify({ _v: 3, S, summary: {} });
const today = kstAhead(0);
const C = [
  { 개인코드: 'ME-A1', 현재단계: '제작중', 신랑이름: '모의신랑일', 신부이름: '모의신부일', 예식일: kstAhead(2), [RIT]: draft({ on: { song: 1, bless: 1 } }), want: { n: 2, late: true }, due: '' },
  { 개인코드: 'ME-B2', 현재단계: '입금완료', 신랑이름: '모의신랑이', 신부이름: '모의신부이', 예식일: kstAhead(6), [RIT]: draft({ on: { song: 1, bless: 1 }, tx: { 'bless.p': '덕담 원고 글' } }), want: { n: 1, late: false }, due: 'ME-B2 · 예식 D-6 · 축가 반주(' },
  { 개인코드: 'ME-C3', 현재단계: '계약완료', 신랑이름: '모의신랑삼', 신부이름: '모의신부삼', 예식일: kstAhead(40), [RIT]: draft({ on: { song: 1, bless: 1, free: 1 } }), want: { n: 3, late: false }, due: '' },
  { 개인코드: 'ME-D4', 현재단계: '제작중', 신랑이름: '모의신랑사', 신부이름: '모의신부사', 예식일: kstAhead(10), [RIT]: draft({ on: { song: 1, bless: 1 }, mkc: { 'p:bless:0': 'site' } }), prep: { mr: { id: 'F-D4', name: '반주.mp3' } }, want: null, due: '' },
  { 개인코드: 'ME-E5', 현재단계: '제작중', 신랑이름: '모의신랑오', 신부이름: '모의신부오', 예식일: kstAhead(4), [RIT]: draft({ on: { free: 1 } }), want: { n: 1, late: false }, due: 'ME-E5 · 예식 D-4 · 축사 원고(' },
  { 개인코드: 'ME-F6', 현재단계: '상담완료', 신랑이름: '모의신랑육', 신부이름: '모의신부육', 예식일: kstAhead(30), [RIT]: draft({ on: { song: 1 } }), want: null, due: '' },
  { 개인코드: 'ME-G7', 상품타입: '웨딩스냅', 현재단계: '계약완료', 신랑이름: '모의신랑칠', 신부이름: '모의신부칠', 예식일: kstAhead(5), [RIT]: draft({ on: { song: 1 } }), want: null, due: '' },
  { 개인코드: 'ME-H8', 현재단계: '제작중', 신랑이름: '모의신랑팔', 신부이름: '모의신부팔', 예식일: kstAhead(-1), [RIT]: draft({ on: { song: 1 } }), want: null, due: '' },
  { 개인코드: 'ME-I9', 현재단계: '제작중', 신랑이름: '모의신랑구', 신부이름: '모의신부구', 예식일: kstAhead(12), want: null, due: '' },
].map((c) => Object.assign({ 상품타입: '시그니처', 계약상태: '서명완료', 생성일시: kstAhead(-60) }, c));

/* 시트 목 — 여러 행 · 읽기만(쓰기는 기록) */
const ev = [];
const rows = C.map((c) => HEADERS.map((h) => (h in c ? c[h] : '')));
const sheetC = { getLastRow: () => 1 + rows.length, getLastColumn: () => HEADERS.length, getMaxColumns: () => HEADERS.length,
  getRange: (r, c, nr, nc) => ({ getValues: () => rows.slice(r - 2, r - 2 + (nr || 1)).map((rv) => rv.slice(c - 1, c - 1 + (nc || 1))), setValue: (v) => ev.push({ t: 'write', r, c, v }), setValues: (v) => ev.push({ t: 'write', r, c, v }) }) };
const sheetB = { _isBooking: true, getLastRow: () => 1, getLastColumn: () => 5, getMaxColumns: () => 5, getRange: () => ({ getValues: () => [], setValue: (v) => ev.push({ t: 'writeB', v }) }) };
G.getCustomersSheet = () => sheetC; G.getSheet = () => sheetB; G.buildHeaderIndex = (sh) => (sh && sh._isBooking ? {} : COL);
const props = new Map(); C.forEach((c) => { if (c.prep) props.set('RFPREP_' + c.개인코드, JSON.stringify(c.prep)); });
G.PropertiesService = { getScriptProperties: () => ({ getProperty: (k) => props.get(k) ?? null, getProperties: () => Object.fromEntries(props), setProperty: (k, v) => ev.push({ t: 'prop', k, v }), deleteProperty: (k) => ev.push({ t: 'propDel', k }) }) };
/* 보내는 길 — 전부 가로챈다 */
const mails = [];
G._nfAdminEmail = (subject, inner) => { mails.push({ to: 'admin', subject, inner }); return true; };
G._nfAdminLineEmail = (t) => { mails.push({ to: 'admin', subject: t }); return true; };
['notifyKakao', 'sendAlimtalk', '_nfCustomer', 'notifyCustomer', 'sendCustomerEmail'].forEach((k) => { G[k] = () => { ev.push({ t: 'customerSend', k }); }; });
G.GmailApp = { sendEmail: () => ev.push({ t: 'gmail' }) }; G.MailApp = { sendEmail: () => ev.push({ t: 'mail' }) };
/* 아침 보고의 다른 줄(AI · 잔액 · 안전점검)은 이 점검과 무관 — 조용한 값으로 */
Object.assign(G, { aiDailyDigest: () => ({ text: '' }), aiDailySafetyCheck: () => ({ pass: 1, total: 1 }), aiHandoffStatus: () => ({ pending: 0, overdue: 0 }), notifyFailYesterday: () => 0, _solapiBalance: () => 99999, monthBusinessData_: () => null, vcStudioCheckDue_: () => [], aiCostSummary24h_: () => ({}) });

let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 400)}`); if (!c) fail++; };
G._AUTHED = true; G._CURRENT_ADMIN = '점검';
const d = G.adminHome();
ok('adminHome 이 돈다', d && d.ok, d);
const pm = (d && d.prepMiss) || {};
C.forEach((c) => {
  const got = pm[c.개인코드] || null;
  ok(`① ② ${c.개인코드} ${c.현재단계}${c.상품타입 === '웨딩스냅' ? '(스냅)' : ''} · 예식 ${c.예식일} → ${got ? '자료 빠짐 ' + got.n + (got.late ? ' · 마감 지남' : '') : '칩 없음'}`, JSON.stringify(got) === JSON.stringify(c.want), { want: c.want, got });
});
const brief = G.morningBriefData_();
const pd = (brief && brief.prepDue) || [];
const wantDue = C.filter((c) => c.due).sort((a, b) => (a.예식일 < b.예식일 ? -1 : 1)).map((c) => c.due);   // 예식 가까운 순
ok(`③ 아침 보고 줄 = 마감 3일 안 ${wantDue.length}건`, pd.length === wantDue.length && wantDue.every((w, i) => String(pd[i] || '').indexOf(w) === 0), pd);
const names = C.flatMap((c) => [c.신랑이름, c.신부이름]);
ok('③ 아침 보고 줄에 고객 이름이 없다(코드만)', !pd.some((l) => names.some((n) => l.indexOf(n) > -1)), pd);
const r = G.aiMorningReport(true);
const m = mails.find((x) => /아침 운영 보고/.test(x.subject || ''));
ok('③ 아침 보고 메일(미리보기)에 «준비 파일 마감 3일 안 (2건)» 줄', !!m && m.inner.indexOf('준비 파일 마감 3일 안 (2건)') > -1, m && m.inner.slice(0, 300));
ok('④ 고객 발송 0 · 시트 쓰기 0 · 속성 쓰기 0', !ev.length, ev);
ok('④ 메일은 관리자에게만(아침 보고 1통)', mails.length === 1 && mails[0].to === 'admin', mails.map((x) => x.subject));
if (m) console.log('\n— 아침 보고 그 줄 —\n' + pd.join('\n'));
const di = process.argv.indexOf('--dump');
if (di > -1) { fs.writeFileSync(process.argv[di + 1], JSON.stringify(d)); console.log('dump → ' + process.argv[di + 1]); }
console.log(fail ? `\nPREP_MISS_HOME FAIL ${fail}` : '\nPREP_MISS_HOME OK'); process.exit(fail ? 1 : 0);
