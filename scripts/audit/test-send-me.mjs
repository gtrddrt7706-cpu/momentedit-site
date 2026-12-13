#!/usr/bin/env node
/* ★[TEST_SEND_ME_1204 부장 · 4-1] 편집기용 인자 없는 시험 입구 testPrepCheckSendMe · testEveReminderSendMe(70_journey)
   ① 관리자 · 편집기 소유자가 아니면 멈춘다(던짐) ② 스크립트 속성 TEST_SEND_CODE 가 비고 시험 고객 후보가 하나가 아니면 «시험 고객 후보 n개»로 멈춘다([TEST_PICK_1204] · 옛 «TEST_SEND_CODE 비어 있음»을 바꿈)
   ③ 채워져 있으면 그 코드로 testPrepCheckSend · testEveReminderSend 를 부르고 돌려준 값을 그대로 돌려주며 실행 로그에 남긴다
   본문 함수가 없는 판(main · #1933 앞)에서도 재도록 본문은 가짜로 둔다 · 종료 0 통과 · 1 실패 */
import { makeSandbox, loadGas, asOwner } from './gas-lint.mjs';
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 200)}`); if (!c) fail++; };
const errOf = (f) => { try { f(); return null; } catch (e) { return String(e && e.message || e); } };
const PAIRS = [['testPrepCheckSendMe', 'testPrepCheckSend'], ['testEveReminderSendMe', 'testEveReminderSend']];
for (const [me, body] of PAIRS) {
  { const { sandbox: G } = loadGas(makeSandbox(), { srv: false }); let called = 0; G[body] = () => { called++; return { ok: true }; };
    G.PropertiesService.getScriptProperties().setProperty('TEST_SEND_CODE', 'ME-TEST');
    const e = typeof G[me] === 'function' ? errOf(() => G[me]()) : 'no-fn';
    ok(`① ${me} — 관리자 아니면 멈춘다 · 본문을 부르지 않는다`, e && e !== 'no-fn' && called === 0, { e, called }); }
  { const { sandbox: G } = loadGas(asOwner(makeSandbox())); asOwner(G); let called = 0; G[body] = () => { called++; return { ok: true }; };
    G.PropertiesService.getScriptProperties().deleteProperty('TEST_SEND_CODE');   // 속성 저장소는 모의 판끼리 같이 쓴다
    const e = typeof G[me] === 'function' ? errOf(() => G[me]()) : 'no-fn';
    ok(`② ${me} — TEST_SEND_CODE 비고 후보 0 이면 «시험 고객 후보 0개»로 멈춘다 [TEST_PICK_1204]`, /^시험 고객 후보 0개/.test(String(e)) && called === 0, { e, called });
    G.PropertiesService.getScriptProperties().setProperty('TEST_SEND_CODE', '   ');
    const e2 = errOf(() => G[me]()); ok(`② ${me} — 빈칸뿐이어도 멈춘다`, /^시험 고객 후보 0개/.test(String(e2)) && called === 0, { e2, called }); }
  { const { sandbox: G } = loadGas(asOwner(makeSandbox())); asOwner(G); const got = []; const logs = []; const R = { ok: true, ret: 'held', items: ['반지'] };
    G[body] = (c) => { got.push(c); return R; }; G.Logger = { log: (s) => logs.push(String(s)) };
    G.PropertiesService.getScriptProperties().setProperty('TEST_SEND_CODE', ' ME-TEST ');
    let r = null; const e = errOf(() => { r = G[me](); });
    ok(`③ ${me} — 그 코드로 ${body} 한 번 · 돌려준 값 그대로 · 로그에 남김`, !e && got.length === 1 && got[0] === 'ME-TEST' && r === R && logs.some((l) => l === JSON.stringify(R)), { e, got, logs }); }
}
console.log(fail ? `━━ TEST_SEND_ME 실패 ${fail}` : '━━ TEST_SEND_ME OK [TEST_SEND_ME_1204]'); process.exit(fail ? 1 : 0);
