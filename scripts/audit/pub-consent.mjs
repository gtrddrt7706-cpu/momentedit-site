#!/usr/bin/env node
/* ★[PUBCONSENT_1129 2026-11-29 J-1129-43] 사진 공개 동의 — 꺼진 판 · 켠 판 · 서버를 잰다.
 *   A 꺼진 판(PUBCONSENT_ON=false): 결과물 카드 · 내 내역이 «이 파일을 빼고 띄운 판»과 한 글자도 같다 · .pub-row 0
 *   B 켠 판(파일을 가로채 true 로): 1장 칩 셋 세로 · 미리 고른 칩 없음 / 공개 쪽 → 2장 · 저장 요청 0
 *     ★[PUB_SAVE_ONLY] 2장에서 ✕ · 뒤로가기로 닫으면 저장 요청 0 · 예전 답 그대로
 *     한 분만 동의 → 단추 꺼짐 + 점 줄 «두 분 모두…» · 두 분 + 어디에 → 저장 요청 한 번(값 그대로) · «저장했어요»
 *     공개였다가 «쓰지 않아요» → 바로 저장 · «저장했어요 · 이미 올린 사진도 내릴게요» · 관리자 꼬리표 말
 *   C 서버(70_journey): 한 분만 · 어디에 없음 거절 · 기록 줄 · 거둠 메일 · 같은 답은 기록 안 늘림
 *   깨 보기: 1장 «공개» 칩에서 바로 저장하는 꼴 · 서버가 한 분 동의를 받는 꼴이면 빨강.
 *   SHOT=<폴더> 를 주면 390 · 1280 캡처를 남긴다. 종료: 0 통과 · 1 빨강 · 2 재지 못함 */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { launchBrowser, GUARD_TEST_OFF } from './_browser.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), SITE = path.resolve(HERE, '../..');
const SHOT = process.env.SHOT || '';
let fail = 0; const ok = (m, c, d) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 300))); if (!c) fail++; };
const ASSET = fs.readFileSync(path.join(SITE, 'assets/pub-consent.js'), 'utf8');
/* ★[PUBCONSENT_ON_1130 J-1129-189] 스위치를 켰다 — 꺼진 판(A)은 파일을 가로채 false 로 바꿔 잰다(되돌리기 한 줄이 지금 화면과 같은지) */
ok('스위치가 켜져 있다(PUBCONSENT_ON = true) [PUBCONSENT_ON_1130]', /var PUBCONSENT_ON = true;/.test(ASSET));
const ASSET_OFF = ASSET.replace(/var PUBCONSENT_ON = (true|false);/, 'var PUBCONSENT_ON = false;');
ok('꺼진 판을 만들 자리를 찾았다', ASSET_OFF !== ASSET || /var PUBCONSENT_ON = false;/.test(ASSET));

// ── C 서버 ──
{
  const J = fs.readFileSync(path.join(SITE, 'automation/platform/70_journey.gs'), 'utf8');
  const a = J.indexOf('var PUB_LEVELS'), b = J.indexOf('// 현금영수증 발행 원장');
  if (a < 0 || b < a) { console.log('━━ pub-consent — 70_journey 에서 동의 코드를 못 찾았다 · 재지 못함'); process.exit(2); }
  const run = (src) => {
    let rec = { 계약: { docVersion: 'v1.18' } }; const mails = [];
    const ctx = { _gsr_() {}, resolveSession: () => ({ ok: true, row: { get: () => 'ME0001' } }), _sessionMsg: () => '',
      LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }, lockBusySignal() {},
      getCustomersSheet: () => ({}), buildHeaderIndex: () => ({}),
      findCustomerByCode: () => ({ num: 2, get: (k) => k === '동의기록' ? JSON.stringify(rec) : '' }),
      _parseJsonSafe: (v) => { try { return JSON.parse(v) || {}; } catch { return {}; } },
      touchCustomer: (s, c, n, u) => { rec = JSON.parse(u['동의기록']); }, fmtKST: () => '2026-11-29 12:00',
      customerNames: () => '가명 · 가명', _recordHandler() {}, _nfAdminLineEmail: (t) => mails.push(t) };
    vm.createContext(ctx); vm.runInContext(src, ctx);
    return { ctx, rec: () => rec, mails };
  };
  const SRC = J.slice(a, b);
  const t = run(SRC), F = t.ctx.handleSavePubConsent;
  ok('C 한 분만 동의 → 거절 · 저장 0', F({ token: 'x', pub: { level: 'face', where: ['insta'], groom: true, bride: false } }).ok === false && !t.rec().pubConsent);
  ok('C 어디에 없음 → 거절', F({ token: 'x', pub: { level: 'noface', where: [], groom: true, bride: true } }).ok === false);
  ok('C 모르는 값 → 거절', F({ token: 'x', pub: { level: 'all', where: ['insta'], groom: true, bride: true } }).ok === false);
  const r1 = F({ token: 'x', pub: { level: 'face', where: ['home', 'insta', 'zzz'], groom: true, bride: true } });
  ok('C 두 분 + 어디에 → 저장 · 모르는 곳은 버림 · 계약 판 · 기록 한 줄', r1.ok && t.rec().pubConsent.level === 'face' && t.rec().pubConsent.where.join() === 'home,insta' && t.rec().pubConsent.ver === 'v1.18' && t.rec().pubConsentLog.length === 1, t.rec());
  F({ token: 'x', pub: { level: 'face', where: ['insta', 'home'], groom: true, bride: true } });
  ok('C 같은 답 → 기록 안 늘림', t.rec().pubConsentLog.length === 1);
  const r2 = F({ token: 'x', pub: { level: 'none' } });
  ok('C 공개 → 쓰지 않음 = 거둠 · 관리자 메일 한 줄(올린 것 내리기) · 기록 둘', r2.ok && r2.revoked === true && t.mails.length === 1 && /공개 동의 거둠/.test(t.mails[0]) && /내리기/.test(t.mails[0]) && t.rec().pubConsentLog.length === 2, t.mails);
  ok('C 마이페이지 상태는 기록 줄을 안 보낸다', !('pubConsentLog' in (r2.pubConsent || {})) && r2.pubConsent.level === 'none');
  const mut = run(SRC.replace("o.groom !== true || o.bride !== true", 'false'));
  ok('C 깨 보기: 한 분 동의를 받는 꼴이면 위 검사가 빨강', mut.ctx.handleSavePubConsent({ token: 'x', pub: { level: 'face', where: ['insta'], groom: true, bride: false } }).ok === true);
}

// ── A · B 화면 ──
const PORT = 8261;
const RESULT = { status: '컨펌완료', 원본: 'https://example.com/o', 보정본: 'https://example.com/r', 선택수: 30, 포함컷: 30, isSnap: false, extra: {}, survey: null };
const STATE = {
  ok: true, name: '가명 · 가명', groom: '하늘', bride: '바다', product: '시그니처', stage: '결과물전달',
  stageList: ['신청접수', '상담확정', '시착', '상담완료', '계약완료', '입금완료', '제작중', '예식완료', '결과물전달', '후기'], stageIndex: 8, isException: false,
  nextAction: '', code: 'PUB001', kakao: '', consult: null, fitting: { status: '동의완료' }, contractInfo: null,
  contract: { signed: true, expired: false, link: 'https://example.com/c', fill: { weddingDate: '2026-10-26' } },
  payment: { confirmed: true, midConfirmed: true, balConfirmed: true, bundle: [] }, midpayment: null, balance: null,
  production: null, invitation: null, result: RESULT, coupon: null, pubConsent: null,
  ledger: { payments: [], receipts: [], documents: [{ label: '계약서', status: '서명 완료', at: '2026-06-20' }] },
  refund: null, change: null, hold: null, refundBank: null, payPolicy: { balanceDays: 9, midDays: 149 }, waiting: '',
};
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', SITE], { stdio: 'ignore' });
process.on('exit', () => { try { server.kill(); } catch {} });
await new Promise((r) => setTimeout(r, 1300));
const eng = await launchBrowser();
if (!eng) { console.log('━━ pub-consent — 브라우저 없음 · 재지 못함'); process.exit(2); }
async function open(mode, w, state, assetSrc, delayMs) {
  const { page, errors } = await eng.newPage({ port: PORT, viewport: { width: w, height: w < 600 ? 844 : 900 } });
  const saves = [];
  await page.addInitScript(GUARD_TEST_OFF);
  await page.route('**/assets/pub-consent.js*', async (route) => {
    if (mode === 'none') return route.fulfill({ status: 200, contentType: 'text/javascript', body: '' });
    const body = mode === 'on' ? (assetSrc || ASSET).replace(/var PUBCONSENT_ON = (true|false);/, 'var PUBCONSENT_ON = true;') : ASSET_OFF;
    return route.fulfill({ status: 200, contentType: 'text/javascript', body });
  });
  const st = JSON.parse(JSON.stringify(state || STATE));
  await page.route('**script.google.com**', async (route) => {
    let b = {}; try { b = JSON.parse(route.request().postData() || '{}'); } catch {}
    let body = { ok: true };
    if (b.action === 'getMyState') body = st;
    else if (b.action === 'autologin') body = { ok: true, token: 'SHOT' };
    else if (b.action === 'savePubConsent') { saves.push(b.pub); if (delayMs) await new Promise((r) => setTimeout(r, delayMs)); st.pubConsent = { level: b.pub.level, where: b.pub.where || [], at: '2026-11-29 12:00' }; body = { ok: true, pubConsent: st.pubConsent }; }
    await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(body) });
  });
  await page.goto(`http://localhost:${PORT}/mypage.html?token=SHOT`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  await page.evaluate(() => { document.querySelectorAll('#meAdvStack,#meAdvPanel,#meAdvBackdrop,.me-fab-stack,.me-adv-panel,.me-adv-backdrop,.me-fab').forEach((e) => e.remove()); }).catch(() => {});
  return { page, errors, saves };
}
const snap = async (page) => page.evaluate(() => {
  const r = document.getElementById('mp_result'); let led = '';
  try { window.openLedModal(); const l = document.getElementById('mp_ledger'); led = l ? l.innerHTML : ''; window.closeLedModal && window.closeLedModal(); } catch (e) { led = 'ERR ' + e.message; }
  return { res: r ? r.innerHTML : null, led, rows: document.querySelectorAll('.pub-row').length };
});
const shot = async (page, name) => { if (!SHOT) return; fs.mkdirSync(SHOT, { recursive: true }); await page.screenshot({ path: path.join(SHOT, name + '.png'), deviceScaleFactor: 2 }); };
const shotSheet = async (page, name) => { if (!SHOT) return; await page.waitForTimeout(320); await shot(page, name); };
const resultTop = async (page) => page.evaluate(() => { const r = document.getElementById('mp_result'); if (r) r.scrollIntoView({ block: 'start' }); });

// A 꺼진 판
for (const w of [390, 1280]) {
  const off = await open('off', w), none = await open('none', w);
  const so = await snap(off.page), sn = await snap(none.page);
  ok(`A ${w} 꺼진 판 결과물 카드 = 파일을 뺀 판(한 글자도 같다)`, so.res !== null && so.res === sn.res);
  ok(`A ${w} 꺼진 판 내 내역 = 파일을 뺀 판 · 동의 줄 0`, so.led === sn.led && !/ERR /.test(so.led) && so.rows === 0, so.led.slice(0, 80));
  if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await off.page.locator('#mp_result').screenshot({ path: path.join(SHOT, `off_${w}.png`) }); }
  await off.page.close(); await none.page.close();
}

// B 켠 판
for (const w of [390, 1280]) {
  const { page, errors, saves } = await open('on', w);
  const row = await page.evaluate(() => { const r = document.querySelector('#mp_result .pub-row'); return r ? r.textContent.replace(/\s+/g, ' ').trim() : ''; });
  ok(`B ${w} 결과물 카드 줄 «사진 공개 동의 · 아직 고르지 않으셨어요 · 그동안은 쓰지 않아요 · 정하기»`, /사진 공개 동의/.test(row) && /아직 고르지 않으셨어요 · 그동안은 쓰지 않아요/.test(row) && /정하기/.test(row), row);
  if (SHOT) await page.locator('#mp_result').screenshot({ path: path.join(SHOT, `on_row_${w}.png`) });
  await page.click('#mp_result [data-pubopen]'); await page.waitForTimeout(350);
  const p1 = await page.evaluate(() => { const c = [...document.querySelectorAll('#mp_pubLayer .pub-chip')]; const rs = c.map((x) => x.getBoundingClientRect()); const sh = document.querySelector('#mp_pubLayer .pub-sheet').getBoundingClientRect();
    return { n: c.length, on: c.filter((x) => x.classList.contains('on')).length, txt: c.map((x) => x.textContent), vert: rs.every((r, i) => i === 0 || r.top > rs[i - 1].bottom - 1), full: rs.every((r) => r.width > sh.width - 40), h: rs.map((r) => Math.round(r.height)), q: document.getElementById('mp_pubQ').textContent, bottom: Math.round(innerHeight - sh.bottom), sw: Math.round(sh.width) }; });
  ok(`B ${w} 1장 칩 셋 · 세로 · 폭 가득 · 44 이상 · 미리 고른 칩 없음`, p1.n === 3 && p1.on === 0 && p1.vert && p1.full && p1.h.every((h) => h >= 44) && p1.txt.join('|') === '쓰지 않아요|얼굴이 안 보이는 사진만|얼굴이 보여도 괜찮아요', p1);
  ok(`B ${w} 1장 질문 · 창은 아래에 붙음(PC 폭 620 안)`, p1.q === '두 분 사진을 모먼트에디트 인스타 · 홈페이지에 써도 될까요?' && p1.bottom === 0 && p1.sw <= 620, p1);
  await shotSheet(page, `on_p1_${w}`);
  await page.click('#mp_pubLayer [data-publv="face"]'); await page.waitForTimeout(250);
  const p2 = await page.evaluate(() => ({ q: document.getElementById('mp_pubQ').textContent, d: document.querySelector('#mp_pubLayer .pub-save').getAttribute('aria-disabled'), n: (document.querySelector('#mp_pubLayer').textContent.match(/신랑 하늘 님 동의|신부 바다 님 동의/g) || []).length }));
  ok(`B ${w} 공개 쪽 → 2장 · 저장 요청 0 · 두 분 이름 칸 · 단추 꺼짐`, p2.q === '어디에 써도 될까요?' && saves.length === 0 && p2.n === 2 && p2.d === 'true', p2);
  await page.click('#mp_pubLayer .pub-x'); await page.waitForTimeout(300);
  ok(`B ${w} ★2장에서 ✕ → 닫힘 · 저장 요청 0 · 예전 답 그대로 [PUB_SAVE_ONLY]`, saves.length === 0 && await page.evaluate(() => !document.querySelector('#mp_pubLayer .pub-sheet') && !(window._mpStateD || {}).pubConsent));
  await page.click('#mp_result [data-pubopen]'); await page.waitForTimeout(300);
  ok(`B ${w} 다시 열면 1장 · 고른 칩 없음`, await page.evaluate(() => document.querySelectorAll('#mp_pubLayer .pub-chip.on').length === 0 && !!document.querySelector('#mp_pubLayer [data-publv]')));
  await page.click('#mp_pubLayer [data-publv="noface"]'); await page.waitForTimeout(200);
  await page.evaluate(() => history.back()); await page.waitForTimeout(400);
  ok(`B ${w} ★2장에서 뒤로가기 → 닫힘 · 저장 요청 0 [PUB_SAVE_ONLY]`, saves.length === 0 && await page.evaluate(() => !document.querySelector('#mp_pubLayer .pub-sheet')));
  await page.click('#mp_result [data-pubopen]'); await page.waitForTimeout(300);
  await page.click('#mp_pubLayer [data-publv="noface"]'); await page.waitForTimeout(200);
  await page.click('#mp_pubLayer [data-pubwh="insta"]'); await page.click('#mp_pubLayer [data-pubwho="groom"]'); await page.waitForTimeout(100);
  const one = await page.evaluate(() => ({ d: document.querySelector('#mp_pubLayer .pub-save').getAttribute('aria-disabled'), s: document.getElementById('mp_pubSlot').textContent }));
  ok(`B ${w} 한 분만 → 단추 꺼짐 · 점 줄 «두 분 모두 동의하셔야 쓸 수 있어요»`, one.d === 'true' && one.s === '두 분 모두 동의하셔야 쓸 수 있어요', one);
  await page.click('#mp_pubLayer [data-pubsave]', { force: true }); await page.waitForTimeout(150);
  ok(`B ${w} 꺼진 단추를 눌러도 저장 요청 0`, saves.length === 0);
  await page.click('#mp_pubLayer [data-pubwho="bride"]'); await page.waitForTimeout(100);
  await shotSheet(page, `on_p2_${w}`);
  await page.click('#mp_pubLayer [data-pubsave]'); await page.waitForTimeout(600);
  const sv = await page.evaluate(() => (document.getElementById('mp_pubSlot') || {}).textContent || '');
  ok(`B ${w} 두 분 + 인스타 → 저장 요청 한 번(값 그대로) · «저장했어요»`, saves.length === 1 && JSON.stringify(saves[0]) === JSON.stringify({ level: 'noface', where: ['insta'], groom: true, bride: true }) && sv === '저장했어요', { saves, sv });
  await shot(page, `on_saved_${w}`);
  await page.waitForTimeout(1500 + 1200);
  const row2 = await page.evaluate(() => { const r = document.querySelector('#mp_result .pub-row'); return r ? r.textContent.replace(/\s+/g, ' ').trim() : ''; });
  ok(`B ${w} 저장 뒤 줄 «얼굴 안 보이게 · 인스타 · 바꾸기»`, /얼굴 안 보이게 · 인스타/.test(row2) && /바꾸기/.test(row2), row2);
  if (SHOT) await page.locator('#mp_result').screenshot({ path: path.join(SHOT, `on_after_${w}.png`) });
  await page.click('#mp_result [data-pubopen]'); await page.waitForTimeout(300);
  await page.click('#mp_pubLayer [data-publv="none"]'); await page.waitForTimeout(500);
  const rv = await page.evaluate(() => (document.getElementById('mp_pubSlot') || {}).textContent || '');
  ok(`B ${w} 공개였다가 «쓰지 않아요» → 바로 저장 · «저장했어요 · 이미 올린 사진도 내릴게요»`, saves.length === 2 && saves[1].level === 'none' && rv === '저장했어요 · 이미 올린 사진도 내릴게요', { saves, rv });
  const tag = await page.evaluate(() => [window.mePub.adminTag(null), window.mePub.adminTag({ level: 'face', where: ['insta', 'home'] })]);
  ok(`B ${w} 관리자 꼬리표 말`, tag[0] === '공개: 안 함' && tag[1] === '공개: 얼굴 보여도 · 인스타 · 홈페이지', tag);
  ok(`B ${w} 쪽 오류 0`, errors.length === 0, errors);
  await page.close();
}
{ // D 고친 상 · 중(J-1129-154) — [PUB_SAVED_CLOSED] · [PUB_BUSY] · [PUB_FOCUS_TRAP] · [PUB_FOCUS_BACK]
  const { page, errors, saves } = await open('on', 390, null, null, 2500);
  const fill = async () => { for (const s of ['[data-pubwh="insta"]', '[data-pubwho="groom"]', '[data-pubwho="bride"]']) await page.click('#mp_pubLayer ' + s); };
  await page.focus('#mp_result [data-pubopen]'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  for (let i = 0; i < 12; i++) await page.keyboard.press('Tab');
  ok('D Tab 12번 뒤에도 초점이 창 안 [PUB_FOCUS_TRAP]', await page.evaluate(() => !!(document.activeElement && document.activeElement.closest('#mp_pubLayer'))));
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  ok('D Esc 로 닫으면 초점이 연 단추로 [PUB_FOCUS_BACK]', await page.evaluate(() => !!(document.activeElement && document.activeElement.getAttribute('data-pubopen'))));
  await page.click('#mp_result [data-pubopen]'); await page.waitForTimeout(300); await page.click('#mp_pubLayer [data-publv="face"]'); await page.waitForTimeout(150); await fill();
  await page.click('#mp_pubLayer [data-pubsave]'); await page.waitForTimeout(200);
  const busy = await page.evaluate(() => { const b = document.querySelector('#mp_pubLayer [data-pubsave]'); return { t: b.textContent, ab: b.getAttribute('aria-busy'), ad: b.getAttribute('aria-disabled') }; });
  ok('D 저장하는 동안 «저장하는 중…» · aria-busy [PUB_BUSY]', busy.t === '저장하는 중…' && busy.ab === 'true' && busy.ad === 'true', busy);
  await page.click('#mp_pubLayer .pub-x'); await page.waitForTimeout(3500);
  const row = await page.evaluate(() => (document.querySelector('#mp_result .pub-row .pub-rl span') || {}).textContent || '');
  ok('D ★저장 중에 ✕ → 서버 저장 뒤 줄이 새 답으로 [PUB_SAVED_CLOSED]', saves.length === 1 && /얼굴 보여도 · 인스타/.test(row), { saves: saves.length, row });
  ok('D 쪽 오류 0', errors.length === 0, errors);
  await page.close();
}
{ // E 켜기 전 점검 6 ~ 11(J-1129-154 하 6 · J-1129-189 켜는 PR 에서 정리)
  const LONG = { groom: '가나다라마바사아자차카타파하가나다라마바', bride: '하파타카차자아사바마라다나가하파타카차자' };
  for (const w of [360, 390, 1280]) {
    const st = Object.assign(JSON.parse(JSON.stringify(STATE)), LONG); st.result.status = '전달완료';   // 받은 결과물 목록(card 줄)이 보이는 판
    const { page, errors } = await open('on', w, st);
    // 7 · 8 결과물 카드 줄
    const r7 = await page.evaluate(() => {
      const out = {}; const segs = [...document.querySelectorAll('#mp_result .pub-row .pub-seg')];
      out.segs = segs.length; out.split = segs.filter((x) => x.getClientRects().length > 1).length;
      const lines = {}; segs.forEach((x) => { const t = Math.round(x.getBoundingClientRect().top); (lines[t] = lines[t] || []).push(x.textContent); });
      out.dotEnd = Object.values(lines).some((l) => /·\s*$/.test(l[l.length - 1]) || l[l.length - 1] === '·');
      const card = document.querySelector('#mp_result .dl-row.pub-row .pub-rl b'), nb = [...document.querySelectorAll('#mp_result .dl-row:not(.pub-row) > span:first-child')][0];
      if (card && nb) { const a = getComputedStyle(card), b = getComputedStyle(nb); out.card = [a.fontSize, a.fontWeight, a.fontFamily === b.fontFamily]; out.nb = [b.fontSize, b.fontWeight]; }
      return out;
    });
    ok(`E ${w} 7 회색 글은 토막째 줄을 바꾼다 · «·» 가 줄 끝에 홀로 남지 않는다 [PUB_SEG_WRAP]`, r7.segs >= 2 && r7.split === 0 && !r7.dotEnd, r7);
    ok(`E ${w} 8 받은 결과물 목록 안 동의 줄 이름 = 옆 줄 글자(크기 · 굵기 · 글꼴) [PUB_CARD_NAME]`, !!r7.card && r7.card[0] === r7.nb[0] && r7.card[1] === r7.nb[1] && r7.card[2] === true, r7);
    if (SHOT) await page.locator('#mp_result').screenshot({ path: path.join(SHOT, `chk_row_${w}.png`) });
    // 10 · 11 창
    await page.click('#mp_result [data-pubopen]'); await page.waitForTimeout(400);
    const h1 = await page.evaluate(() => { const sh = document.querySelector('#mp_pubLayer .pub-sheet'); return { h: Math.round(sh.getBoundingClientRect().height), ob: getComputedStyle(sh).overscrollBehaviorY }; });
    await shotSheet(page, `chk_p1_${w}`);
    await page.click('#mp_pubLayer [data-publv="face"]'); await page.waitForTimeout(400);
    const h2 = await page.evaluate(() => Math.round(document.querySelector('#mp_pubLayer .pub-sheet').getBoundingClientRect().height));
    ok(`E ${w} 10 1장 → 2장 창 높이가 같다 [PUB_SHEET_H]`, Math.abs(h1.h - h2) <= 1, { p1: h1.h, p2: h2 });
    ok(`E ${w} 11 창 안 스크롤이 뒤 쪽으로 새지 않는다(overscroll contain) [PUB_OVERSCROLL]`, h1.ob === 'contain', h1);
    // 6 긴 이름 · 체크 칸은 첫 줄 옆 · 첫 줄이 «신랑» 한 단어만이 아니다
    const r6 = await page.evaluate(() => [...document.querySelectorAll('#mp_pubLayer [data-pubwho]')].map((inp) => {
      const t = inp.parentElement.querySelector('.pub-ckt'); const tn = t.firstChild; const rg = document.createRange();
      const yAt = (i) => { rg.setStart(tn, i); rg.setEnd(tn, i + 1); return Math.round(rg.getBoundingClientRect().top); };
      const lines = t.getClientRects().length; const ir = inp.getBoundingClientRect(), tr = t.getClientRects()[0];
      const lh = parseFloat(getComputedStyle(t).lineHeight);
      return { firstLineHasName: yAt(0) === yAt(4), inputOnFirst: Math.abs((ir.top + ir.height / 2) - (tr.top + lh / 2)) <= 3, lines, overflow: t.scrollWidth > t.clientWidth + 1 };
    }));
    ok(`E ${w} 6 긴 이름 — 첫 줄에 «신랑 · 신부» 뒤 이름이 같이 · 체크 칸은 첫 줄 옆 · 칸 밖으로 안 넘침 [PUB_CK_FIRST]`, r6.length === 2 && r6.every((x) => x.firstLineHasName && x.inputOnFirst && !x.overflow), r6);
    for (const s of ['[data-pubwh="insta"]', '[data-pubwho="groom"]', '[data-pubwho="bride"]']) await page.click('#mp_pubLayer ' + s);
    await shotSheet(page, `chk_p2_${w}`);
    // 9 관리자 꼬리표 — 좁은 칸에 그려 토막째 접히는지
    const r9 = await page.evaluate(() => { const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:0;top:0;width:150px;font-size:12px'; box.innerHTML = '<span class="pchip">' + window.mePub.adminTagHtml({ level: 'face', where: ['insta', 'home'] }) + '</span>'; document.body.appendChild(box);
      const segs = [...box.querySelectorAll('.pub-seg')]; const r = { n: segs.length, split: segs.filter((x) => x.getClientRects().length > 1).length, txt: box.textContent }; box.remove(); return r; });
    ok(`E ${w} 9 관리자 꼬리표 «공개: 얼굴 보여도 · 인스타 · 홈페이지» 토막째 접힘 [PUB_SEG_WRAP]`, r9.n === 3 && r9.split === 0 && r9.txt === '공개: 얼굴 보여도 · 인스타 · 홈페이지', r9);
    ok(`E ${w} 쪽 오류 0`, errors.length === 0, errors);
    await page.close();
  }
}
{ // 깨 보기 — 1장 공개 칩에서 바로 저장하는 꼴
  const mutAsset = ASSET.replace("S.page = 2; S.where = {}; S.groom = false; S.bride = false; render(); return;", "save({ level: S.level, where: ['insta'], groom: true, bride: true }, '저장했어요'); return;");
  ok('깨 보기 자리를 찾았다', mutAsset !== ASSET);
  const { page, saves } = await open('on', 390, null, mutAsset);
  await page.click('#mp_result [data-pubopen]'); await page.waitForTimeout(300);
  await page.click('#mp_pubLayer [data-publv="face"]'); await page.waitForTimeout(300);
  ok('깨 보기: 1장에서 바로 저장하는 꼴이면 저장 요청이 생긴다(위 검사가 빨강)', saves.length >= 1);
  await page.close();
}
await eng.close();
console.log(fail ? `━━ pub-consent — 빨강 ${fail}건 [PUBCONSENT_1129]` : '━━ pub-consent — 통과 · 꺼진 판 = 지금 화면 · 두 장 · 저장하기 전엔 저장 0 · 서버 두 분 동의 · 거둠 메일 · 깨 보기 둘 [PUBCONSENT_1129]');
process.exit(fail ? 1 : 0);
