#!/usr/bin/env node
/* ★★[CAL_FLOOR_ONE_1204 2026-12-04 부장 J-1129-181 판정 셋] 고객 예식일 달력 바닥 — 값 한 곳(assets/cal-floor.js) · 네 달력 · 고르기 → 저장까지.
   잰다(playwright · 가짜 서버 · 가명)
     0 값 한 곳 — 세 화면이 assets/cal-floor.js 를 읽고, 화면 코드에 바닥 숫자(new Date(2027 …)가 없다 · 파일 값을 바꾸면 홈 · 마이페이지 · 일정 화면이 함께 바뀐다
     1 홈 상담 신청 «희망 예식일»(inquiry) — 바닥 달에서 열리고 그 앞 달로 못 간다(#1882 그대로)
     2 마이페이지 임시고정 변경(mphe) · 계약 폼 예식일(mpcw) · 예식일 변경 요청(mpchg) · 일정 화면 임시고정(mphd)
        · 바닥 달에서 열림 · 앞 달의 바닥 앞 날은 회색(.floor) · 누르면 «2027년 7월 1일부터 고를 수 있어요» 한 줄 · 값은 안 바뀜
        · 바닥 날 뒤는 고를 수 있음 → 저장하는 칸(hidden)에 그 날짜
        · 저장된 바닥 앞 날짜는 그대로 «고른 날»(그 달에서 열림 · 그 날은 회색 아님)
     3 저장까지 부르는 길 — 임시고정 변경 → changeWeddingHold(date) · 일정 화면 임시고정 → submitSchedule.hold.date 로 고른 날이 간다 ·
        계약 폼 → doRequestContract 가 읽는 칸(mp_ciWed) · 예식일 변경 요청 → 요청이 읽는 칸(mp_chgDate) 에 고른 날
     4 생년월일 달력은 바닥과 무관(그대로) · 360 · 390 · 1280 가로 넘침 0 · 페이지 오류 0
   --shots <폴더> : 390 · 1280(+360) 장면 캡처(배율 2)
   종료 코드 0 통과 · 1 실패 · 2 브라우저 없음 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
import { openWorld, kstAhead, kstAgo } from './_gasworld.mjs';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const SHOTS = (() => { const i = process.argv.indexOf('--shots'); return i > -1 ? process.argv[i + 1] : ''; })();
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 300)}`); if (!c) fail++; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const FLOOR = require(path.join(ROOT, 'assets/cal-floor.js'));
const LABEL = '2027년 7월 1일부터 고를 수 있어요';

// 0 값 한 곳(정적)
ok('0 cal-floor.js 값 2027-07-01 · 알림 글 «2027년 7월 1일부터 고를 수 있어요»', FLOOR.ymd === '2027-07-01' && FLOOR.label() === LABEL, [FLOOR.ymd, FLOOR.label()]);
for (const f of ['inquiry.html', 'mypage.html', 'schedule.html']) {
  const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
  const code = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').split('\n').map((l) => l.replace(/\s\/\/.*$/, '')).join('\n');
  ok(`0 ${f} 가 assets/cal-floor.js 를 읽고 · 코드에 바닥 숫자(new Date(2027, …)가 없다`, /<script src="\/assets\/cal-floor\.js/.test(s) && !/new Date\(\s*2027\s*,/.test(code));
}

let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright', '/opt/npm-tools/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
let br = null; if (pw) { try { br = await pw.chromium.launch(); } catch {} }
if (!br) { console.log('못 쟀다 — 브라우저 없음'); process.exit(2); }

const { G, world } = openWorld();
world({ 신랑이름: '김도현', 신부이름: '정하윤', 상품타입: '시그니처', 개인코드: 'ME-CAL', 이메일: 't@example.com', 연락처: '01012345678', 현재단계: '상담완료', 계약상태: '', 계약서버전: '',
  동의기록: '{}' }, { 상태: '확정', 입금확인: '확인', 선택날짜: kstAgo(240), 선택시간: '14:50', 토큰: 'BKTOK' });   // 가명
const ref = G.findCustomerByCode('ME-CAL'); G.resolveSession = () => ({ ok: true, row: ref });
const ST = JSON.parse(JSON.stringify(G.handleGetMyState({ token: 't' })));

const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
let floorOverride = '';   // 0 단계: 값을 바꿔 세 화면이 함께 바뀌는지
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/assets/cal-floor.js' && floorOverride) { r.writeHead(200, { 'Content-Type': T['.js'] }); r.end(fs.readFileSync(path.join(ROOT, u), 'utf8').replace("var FLOOR = '2027-07-01';", `var FLOOR = '${floorOverride}';`)); return; }
  const p = path.join(ROOT, u); if (!p.startsWith(ROOT)) { r.writeHead(403); r.end(); return; } fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const BASE = 'http://127.0.0.1:' + srv.address().port;
const errs = [];
async function page(url, vw, opt) {
  opt = opt || {};
  const ctx = await br.newContext({ viewport: { width: vw, height: vw < 500 ? 844 : 900 }, deviceScaleFactor: opt.dsf || 1, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
  await ctx.addInitScript(`window.__ME_PREVIEW_GUARD_TEST_OFF = true; try{ localStorage.setItem('me_token','TOK'); localStorage.setItem('me_ledtip_v1','o'); localStorage.setItem('me_drfabtip_v1','o'); }catch(e){}
    window.__posts = []; window.__toasts = [];
    new MutationObserver(function(ms){ ms.forEach(function(m){ [].forEach.call(m.addedNodes, function(n){ if(n.nodeType===1 && n.getAttribute && n.getAttribute('role')==='status' && n.textContent) window.__toasts.push(n.textContent); }); }); }).observe(document, { childList:true, subtree:true });`);
  await ctx.route('**/*', async (rt) => { const u = rt.request().url();
    if (u.includes('script.google.com') || u.includes('script.googleusercontent.com')) { let b = {}; try { b = JSON.parse(rt.request().postData() || '{}'); } catch {}
      let j = { ok: true };
      if (b.action === 'getMyState') j = ST;
      if (b.action === 'getAvailability') j = opt.avail || { ok: true };
      if (b.action === 'weddingAvailability') j = { ok: true, taken: {} };
      return rt.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(j) }).catch(() => {}); }
    if (u.startsWith(BASE)) return rt.continue(); return rt.fulfill({ status: 200, body: '' }).catch(() => {}); });
  const pg = await ctx.newPage(); pg.on('pageerror', (e) => { if (!/ResizeObserver/.test(String(e))) errs.push(url + ' · ' + String(e).slice(0, 160)); });
  pg.on('request', (rq) => { if (rq.url().includes('script.google.com')) { try { pg.__posts = (pg.__posts || []); pg.__posts.push(JSON.parse(rq.postData() || '{}')); } catch {} } });
  pg.setDefaultTimeout(8000);
  await pg.goto(BASE + url, { waitUntil: 'domcontentloaded' });
  if (opt.mypage) await pg.waitForFunction(() => { const v = document.getElementById('mypageView'); return v && v.classList.contains('show'); }, null, { timeout: 20000 });
  await wait(1200);
  return { ctx, pg };
}
const title = (pg, p) => pg.$eval(`#${p}_title`, (e) => e.textContent.trim());
const hid = (pg, id) => pg.$eval('#' + id, (e) => e.value);
/* 달력 하나 — 열기 → 바닥 달인가 → 앞 달 회색 · 누르면 알림 · 값 그대로 → 다음 달 3일 고르기 → 저장 칸 */
async function pickerRun(pg, p, hidId, tag) {
  const out = {};
  await pg.click(`#${p}_trigger`); await wait(450);
  out.open = await title(pg, p);
  await pg.click(`#${p}_prev`); await wait(150);
  out.prev = await title(pg, p);
  out.floorN = await pg.$$eval(`#${p}_grid .dt-day.floor`, (a) => a.length);
  out.floorDis = await pg.$$eval(`#${p}_grid .dt-day.floor`, (a) => a.every((b) => b.getAttribute('aria-disabled') === 'true'));
  const v0 = await hid(pg, hidId); await pg.evaluate(() => { window.__toasts = []; });
  const f = await pg.$(`#${p}_grid .dt-day.floor`); if (f) { await f.click({ force: true }); await wait(300); }   // aria-disabled 는 playwright 가 «못 누름»으로 본다 — 브라우저는 누름을 막지 않는다
  out.toast = await pg.evaluate(() => window.__toasts.slice(-1)[0] || [...document.querySelectorAll('body > [role=status]')].map((e) => e.textContent.trim()).filter(Boolean).pop() || '');   // 상자를 먼저 붙이고 글을 나중에 넣는 알림도 읽는다
  out.keep = (await hid(pg, hidId)) === v0;
  if (SHOTS && tag) { await pg.screenshot({ path: path.join(SHOTS, `${tag}_앞달_회색_알림.png`) }); }
  await pg.click(`#${p}_next`); await wait(150);
  const d3 = await pg.$$(`#${p}_grid .dt-day:not(.empty)`); if (d3[2]) { await d3[2].click(); await wait(300); }
  out.picked = await hid(pg, hidId);
  return out;
}
const good = (o) => o.open === '2027년 7월' && o.prev === '2027년 6월' && o.floorN >= 28 && o.floorDis && o.toast === LABEL && o.keep && o.picked === '2027-07-03';

try {
  for (const vw of (SHOTS ? [360, 390, 1280] : [390])) {
    const dsf = SHOTS ? 2 : 1, sd = (n) => SHOTS ? `${n}_${vw}` : '';
    if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
    // 1 홈
    { const { ctx, pg } = await page('/inquiry.html', vw, { dsf });
      await pg.evaluate(() => { const t = document.getElementById('dtTrigger'); t.scrollIntoView({ block: 'center' }); t.click(); }); await wait(450);   // 여러 단계 폼의 접힌 칸 안 — 단추를 스크립트로 누른다
      const h = await pg.evaluate(() => ({ t: document.getElementById('dtCalTitle').textContent.trim(), prev: document.getElementById('dtPrev').disabled }));
      ok(`1 홈 «희망 예식일» 달력 — 2027년 7월에서 열리고 앞 달로 못 감 @${vw}`, h.t === '2027년 7월' && h.prev === true, h);
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `1_홈_희망예식일_${vw}.png`) });
      await ctx.close(); }
    // 2 · 3 마이페이지 — 임시고정 변경(mphe)
    { const { ctx, pg } = await page('/mypage.html', vw, { mypage: true, dsf });
      await pg.evaluate(() => { doHoldEdit({ date: '', slot: '' }); }); await wait(600);
      const o = await pickerRun(pg, 'mphe', 'mp_heDate', sd('2_임시고정변경'));
      ok(`2 임시고정 변경(mphe) — 바닥 달 · 앞 달 회색 · 누르면 «${LABEL}» · 값 그대로 · 7월 3일 고름 @${vw}`, good(o), o);
      await pg.selectOption('#mp_heSlot', '12:20'); pg.__posts = [];
      await pg.click('#mpModalActions .mp-modal-btn-primary, #mpModalActions .mp-modal-btn-seal'); await wait(900);
      const sent = (pg.__posts || []).find((b) => b.action === 'changeWeddingHold');
      ok(`3 임시고정 변경 → 저장(changeWeddingHold) 에 고른 날 2027-07-03 @${vw}`, !!sent && sent.date === '2027-07-03' && sent.slot === '12:20', sent);
      await ctx.close(); }
    { const { ctx, pg } = await page('/mypage.html', vw, { mypage: true, dsf });
      await pg.evaluate(() => { doHoldEdit({ date: '2027-03-15', slot: '12:20' }); }); await wait(600);
      await pg.click('#mphe_trigger'); await wait(450);
      const k = await pg.evaluate(() => { const s = document.querySelector('#mphe_grid .dt-day.selected'); return { t: document.getElementById('mphe_title').textContent.trim(), sel: s ? s.textContent : '', selFloor: s ? s.classList.contains('floor') : null, txt: document.getElementById('mphe_text').textContent, v: document.getElementById('mp_heDate').value }; });
      ok(`2 저장된 바닥 앞 날짜(2027-03-15)는 그대로 «고른 날» · 그 달에서 열림 · 그 날은 회색 아님 · 칸 값 그대로 @${vw}`, k.t === '2027년 3월' && k.sel === '15' && k.selFloor === false && /2027년 3월 15일/.test(k.txt) && k.v === '2027-03-15', k);
      if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `4_저장된_바닥앞_날짜_${vw}.png`) });
      await ctx.close(); }
    // 계약 폼(mpcw)
    { const { ctx, pg } = await page('/mypage.html', vw, { mypage: true });
      await pg.evaluate(() => { const b = document.getElementById('mp_contract'); if (b) b.style.display = 'block'; renderContractReqForm(window._mpStateD || {}); const w = document.getElementById('mpcw_wrap'); if (w) w.scrollIntoView({ block: 'center' }); }); await wait(600);
      const o = await pickerRun(pg, 'mpcw', 'mp_ciWed', '');
      ok(`2 계약 폼 예식일(mpcw) — 같은 규칙 · 7월 3일 → 제출이 읽는 칸 mp_ciWed @${vw}`, good(o), o);
      const src = await pg.evaluate(() => String(doRequestContract));
      ok('3 계약 폼 제출(doRequestContract → requestContract)이 그 칸(mp_ciWed)을 읽는다', /weddingDate:v\('mp_ciWed'\)/.test(src));
      await ctx.close(); }
    // 예식일 변경 요청(mpchg)
    { const { ctx, pg } = await page('/mypage.html', vw, { mypage: true });
      await pg.evaluate(() => { const h = document.createElement('div'); h.id = 'cfHost'; document.body.prepend(h); renderChangeWizard({ contract: { fill: { weddingDate: '' } } }, h); h.scrollIntoView({ block: 'start' }); }); await wait(600);
      const o = await pickerRun(pg, 'mpchg', 'mp_chgDate', '');
      ok(`2 예식일 변경 요청(mpchg) — 같은 규칙 · 7월 3일 → 요청이 읽는 칸 mp_chgDate @${vw}`, good(o), o);
      const src = await pg.evaluate(() => String(renderChangeWizard));
      ok('3 예식일 변경 요청(requestWeddingChange · quoteWeddingChange)이 그 칸(mp_chgDate)을 읽는다', /\$\('mp_chgDate'\)/.test(src) && /requestWeddingChange/.test(src));
      await ctx.close(); }
    // 생년월일(바닥 무관)
    { const { ctx, pg } = await page('/mypage.html', vw, { mypage: true });
      const b = await pg.evaluate(() => { const h = document.createElement('div'); h.innerHTML = dtPickerHtml('cfb', 'cfBirth', '생년월일', { yearSel: true }); document.body.prepend(h);
        initDatePicker({ allowPast: true, floor: true, wrap: 'cfb_wrap', trigger: 'cfb_trigger', text: 'cfb_text', panel: 'cfb_panel', grid: 'cfb_grid', title: 'cfb_title', prev: 'cfb_prev', next: 'cfb_next', hidden: 'cfBirth', yearSel: 'cfb_year' });
        document.getElementById('cfb_trigger').click(); return document.querySelectorAll('#cfb_grid .dt-day.floor').length; });
      ok('4 생년월일 달력(allowPast)은 floor 를 넘겨도 바닥과 무관(회색 바닥 날 0)', b === 0, b);
      await ctx.close(); }
    // 일정 화면 임시고정(mphd)
    { const D0 = new Date(); D0.setHours(0, 0, 0, 0); const dk = (o) => { const d = new Date(D0); d.setDate(d.getDate() + o); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
      const av = []; for (let i = 2; i <= 40; i++) if (i % 3 !== 1) av.push(dk(i));
      const AV = { ok: true, avail: av, full: {}, currentDate: '', holdActive: false, slotsWeekday: ['11:30', '14:50'], slotsWeekend: ['18:20'], duration: 40, names: '정하윤 · 김도현', depositStr: '100,000', account: '기업 000-000-00000', holder: '모먼트에디트' };
      const { ctx, pg } = await page('/schedule.html', vw, { avail: AV, dsf });
      const near = [2, 3, 5, 6].find((i) => i % 3 !== 1);
      await pg.evaluate(() => { const c = document.getElementById('holdChk'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); if (window.__holdApply) window.__holdApply(); });
      const nd = new Date(D0); nd.setDate(nd.getDate() + near);
      const lab = `${nd.getFullYear()}년 ${nd.getMonth() + 1}월 ${nd.getDate()}일`;
      const day = await pg.$(`#calGrid button.day[aria-label^="${lab}"]`); if (day) { await day.click(); await wait(200); }
      const sl = await pg.$('#slots button.slot:not(.full)'); if (sl) { await sl.click(); await wait(200); }
      await pg.evaluate(() => { const w = document.getElementById('mphd_wrap'); if (w) w.scrollIntoView({ block: 'center' }); }); await wait(200);
      const o = await pickerRun(pg, 'mphd', 'holdDate', sd('5_일정화면_임시고정'));
      ok(`2 일정 화면 임시고정(mphd) — 같은 규칙 · 알림 한 줄 · 7월 3일 고름 @${vw}`, good(o), o);
      await pg.evaluate(() => { const s = document.getElementById('holdSlot'); if (s) { s.value = '12:20'; s.dispatchEvent(new Event('change', { bubbles: true })); } });
      await pg.fill('#depPayer', '정하윤'); pg.__posts = [];
      await pg.click('#submitBtn'); await wait(700);
      const sub = (pg.__posts || []).find((b) => b.action === 'submitSchedule');
      ok(`3 일정 화면 신청(submitSchedule) 의 임시고정 날짜 = 고른 날 2027-07-03 @${vw}`, !!sub && sub.hold && sub.hold.date === '2027-07-03', sub && sub.hold);
      const w = await pg.evaluate(() => ({ doc: document.documentElement.scrollWidth, vw: innerWidth }));
      ok(`4 일정 화면 가로 넘침 0 @${vw}`, w.doc <= w.vw, w);
      await ctx.close(); }
  }
  // 0 값을 바꾸면 세 화면이 함께(파일 한 곳)
  floorOverride = '2027-09-01';
  { const { ctx, pg } = await page('/inquiry.html', 390); await pg.evaluate(() => document.getElementById('dtTrigger').click()); await wait(400); const t = await pg.$eval('#dtCalTitle', (e) => e.textContent.trim()); await ctx.close();
    const m = await page('/mypage.html', 390, { mypage: true }); await m.pg.evaluate(() => { doHoldEdit({ date: '', slot: '' }); }); await wait(500); await m.pg.click('#mphe_trigger'); await wait(400); const t2 = await title(m.pg, 'mphe');
    await m.pg.click('#mphe_prev'); await wait(150); await m.pg.evaluate(() => { window.__toasts = []; }); const f = await m.pg.$('#mphe_grid .dt-day.floor'); if (f) await f.click({ force: true }); await wait(300); const ts = await m.pg.evaluate(() => window.__toasts.slice(-1)[0] || [...document.querySelectorAll('body > [role=status]')].map((e) => e.textContent.trim()).filter(Boolean).pop() || ''); await m.ctx.close();
    ok('0 cal-floor.js 값을 2027-09-01 로 바꾸면 홈 · 마이페이지 달력 · 알림 글이 함께 바뀐다(숫자 한 곳)', t === '2027년 9월' && t2 === '2027년 9월' && ts === '2027년 9월 1일부터 고를 수 있어요', [t, t2, ts]); }
  floorOverride = '';
} catch (e) { ok('실행 도중 멈춤 — ' + String((e && e.message) || e).split('\n')[0], false); }
ok('페이지 오류 0', errs.length === 0, errs.slice(0, 3));
await br.close(); srv.close();
console.log(fail ? `\nCAL_FLOOR FAIL ${fail}` : '\nCAL_FLOOR OK'); process.exit(fail ? 1 : 0);
