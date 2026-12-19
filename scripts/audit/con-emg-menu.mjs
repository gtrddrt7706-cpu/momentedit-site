#!/usr/bin/env node
/* ★★[EMG_MENU_1219 · BACK_HOLD_1219 · EXIT_HOLD_1219 · SHEET_SILENT_1219 · RESUME_DAY_1219 콘솔 묶음 ② B3 ~ B7 · 6-0 배정 · 2-0 시안] 실행 검사(실제 크롬)
   ① 진행 화면 머리 — «위급» 48px 이상 · ≡ 큐 목록 · 나가기 44px 이상 · 둘 사이 띄움 · 뒤로는 아래 작은 줄(넷째 칸이 아니다) · 큰 «다음» 그대로
   ② 위급을 열기만 하면 아무것도 안 바뀐다(순서 · 상태 · 멈춤) · 닫기
   ③ 잘못 눌렀어요 = 소리 없이 앞 자리 · 큰 단추 «다시 내보내기 · 이름» · 화면 한 줄 «소리 없이 섰어요»
   ④ 뒤로 · 나가기는 짧게 누르면 안 움직인다(아래 알림 한 줄) · 2초 길게 = 움직임 · 나가기는 확인 창 없음
   ⑤ 큐 목록 — 머리 «큐 목록 · N / 전체» · 누르면 조용히 그 자리(나가지 않음 · «내보내기») · «순서 번호로 가기»
   ⑥ 다른 순서로 — 번호 목록 · 고르면 조용히 · 그다음 «다음» 한 번에 그 순서가 나간다
   ⑦ 잠시 멈춤 — 멈춘 상태 화면 · 닫기 없음(Esc 도 안 닫힘) · 이어서 = 같은 자리(다음으로 넘어가지 않음)
   ⑧ 소리가 안 나요 — 이 순서 글 · «다음 순서로» · 비상 곡 스위치 꺼짐이면 비상 곡 안내 없음
   ⑨ 첫 화면 «이어서» — 오늘 · 같은 판 · 12시간 안에만 · 누르면 그 자리에 조용히 · 어제 기록 · 다른 판은 안 뜸 · 나가기 = 기록 지움
   ⑩ 고객 미리 듣기 — 위급 · 뒤로 줄 없음
   시험 식순만(실제 고객 이름 없음) · EM_CON=<console.html>(깨 보기) · EM_SHOT=<폴더>(390 · 1280 실렌더) · 종료 0 통과 · 1 실패 · 2 재지 못함 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const CON = process.env.EM_CON ? path.resolve(process.env.EM_CON) : '';
const SHOT = process.env.EM_SHOT ? path.resolve(process.env.EM_SHOT) : '';
let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 700)}`); if (!c) fail++; };
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (/\.(mp3|m4a|wav)$/.test(u)) { r.writeHead(404); r.end(); return; }   /* 소리 파일 없음 — 글 카드로 흐른다(순서 · 상태만 잰다) */
  const p = (CON && u === '/console.html') ? CON : path.join(ROOT, u);
  if (!p.startsWith(ROOT) && p !== CON) { r.writeHead(403); r.end(); return; }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((res) => srv.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${srv.address().port}`;
const O = require(path.join(ROOT, 'assets/ritual-open.js'));
const S0 = { course: 'open', digital: false }; O.applyExample(S0, 'standard'); S0.names = { groom: '시험신랑', bride: '시험신부' };   /* 시험 식순(실제 고객 이름 없음) */
const SQ = (S) => encodeURIComponent(Buffer.from(unescape(encodeURIComponent(JSON.stringify(S))), 'binary').toString('base64'));
let br; try { br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); } catch (e) { console.log('못 쟀다 — 브라우저 ' + e.message); srv.close(); process.exit(2); }
async function open(w, qs, o = {}) {
  const mob = w <= 430; const ctx = o.ctx || await br.newContext(mob ? { viewport: { width: w, height: 844 }, hasTouch: true, deviceScaleFactor: SHOT ? 2 : 1 } : { viewport: { width: w, height: 800 }, deviceScaleFactor: SHOT ? 2 : 1 });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.__dlg = 0; p.on('dialog', (d) => { if (d.type() === 'beforeunload') { d.accept().catch(() => {}); return; } p.__dlg++; d.dismiss().catch(() => {}); });   /* 다시 열기(기기 꺼짐 흉내)는 떠나기 물음을 받아 준다 */
  await p.route(/script\.google\.com/, (rt) => rt.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' }, body: JSON.stringify({ result: { ok: true, wedding: '', okMap: {} } }) }).catch(() => {}));
  if (!o.ctx) await ctx.addInitScript(() => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; });
  await p.goto(`${BASE}/console.html?${qs}&S=${SQ(o.S || S0)}`, { waitUntil: 'load' }); await p.waitForTimeout(o.wait || 1200);
  return { ctx, p, errs };
}
const shot = async (p, n) => { if (!SHOT) return; fs.mkdirSync(SHOT, { recursive: true }); await p.screenshot({ path: path.join(SHOT, n + '.png') }).catch(() => {}); };
const E = (p) => p.evaluate(() => { const x = window.__emg2 ? window.__emg2() : null, m = document.querySelector('#mBtn'), h = document.querySelector('#nHint'), xo = document.querySelector('#xo'), r = document.querySelector('#run');
  return Object.assign({}, x, { run: !!r && r.classList.contains('on'), main: m ? m.textContent.replace(/\s+/g, ' ').trim() : '', hint: h && !h.hidden ? h.textContent : '', xoOpen: !!xo && !xo.hidden, sheet: document.querySelector('#sheet').classList.contains('on'), toast: (document.querySelector('#toast') || {}).textContent || '' }); });
const until = async (p, f, n = 40) => { for (let i = 0; i < n; i++) { if (await p.evaluate(f)) return true; await p.waitForTimeout(250); } return false; };
const start = async (p) => { await p.click('#go'); return until(p, () => document.querySelector('#run').classList.contains('on')); };
const go = async (p) => { await p.click('#mBtn'); await p.waitForTimeout(1650); };   /* [DOUBLE_GO] 1.5초 */
const hold = async (p, sel, ms) => { const b = await p.$(sel); const r = await b.boundingBox(); await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); await p.waitForTimeout(ms); await p.mouse.up(); await p.waitForTimeout(200); };

try {
  /* ① ~ ⑧ 진행 화면 */
  for (const w of [390, 1280]) {
    const c = await open(w, 'mode=console&rf=TE1&rpk=0&day=0'); ok(`① ${w} 시작 → 진행 화면`, await start(c.p));
    const L = await c.p.evaluate(() => { const R = (s) => { const e = document.querySelector(s); if (!e || !e.offsetParent) return null; const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, r: b.right }; };
      return { emg: R('#bEmg'), sh: R('#bSheet'), ex: R('#bExit'), bk: R('#bBack'), main: R('#mBtn'), inSub3: !!document.querySelector('.sub3 #bBack'), sub3n: document.querySelectorAll('.sub3 > button').length, docW: document.documentElement.scrollWidth, vw: innerWidth }; });
    ok(`① ${w} 머리 — 위급 48px · 큐 목록 · 나가기 44px 이상 · 나가기와 큐 목록 사이 8px 이상 · 가로 넘침 없음`, L.emg && L.emg.h >= 48 && L.sh && L.sh.h >= 44 && L.ex && L.ex.h >= 44 && L.ex.x - L.sh.r >= 8 && L.docW <= L.vw, L);
    ok(`① ${w} 뒤로 = 아래 작은 줄(넷째 칸 아님) · 아랫줄 셋 · 큰 «다음» 그대로 선다`, L.bk && !L.inSub3 && L.sub3n === 3 && L.bk.h >= 44 && L.main && L.main.h >= 56 && L.bk.h < L.main.h, L);
    if (w === 390) await shot(c.p, 'run_390'); else await shot(c.p, 'run_1280');
    if (w === 1280) { ok('① 화면 오류 0', !c.errs.length, c.errs.slice(0, 3)); await c.ctx.close(); continue; }
    await go(c.p); await go(c.p); await go(c.p); let s = await E(c.p); const s0 = s;
    ok('② 세 번 GO → 셋째 순서(2)', s.cur === 2, s);
    await c.p.click('#bEmg'); await c.p.waitForTimeout(250); s = await E(c.p);
    ok('② 위급 열기 → 목록 · 순서 · 상태 · 멈춤 그대로(«아직 아무것도 바뀌지 않았어요»)', s.xoOpen && s.xo === 'L' && s.cur === s0.cur && s.phase === s0.phase && !s.paused, s);
    await shot(c.p, 'emg_390');
    await c.p.click('#xoClose'); await c.p.waitForTimeout(150); s = await E(c.p); ok('② 닫기 → 진행 화면 그대로', !s.xoOpen && s.cur === s0.cur, s);
    /* ③ 잘못 눌렀어요 */
    await c.p.click('#bEmg'); await c.p.click('#xoBk'); await c.p.waitForTimeout(250); s = await E(c.p);
    ok('③ 잘못 눌렀어요 → 소리 없이 앞 자리(1 끝남) · 큰 단추 «다시 내보내기» · «소리 없이 섰어요»', !s.xoOpen && s.cur === 1 && s.phase === 'done' && s.arrive === 2 && s.hold && /^다시 내보내기/.test(s.main) && /소리 없이 섰어요/.test(s.hint), s);
    await shot(c.p, 'arrive_390');
    await go(c.p); s = await E(c.p); ok('③ 그다음 GO → 그 순서(2)가 다시 나감 · 조용히 선 표시 사라짐', s.cur === 2 && s.arrive === -1 && !/다시 내보내기/.test(s.main), s);
    /* ④ 뒤로 · 길게 */
    await c.p.click('#bBack'); await c.p.waitForTimeout(250); s = await E(c.p); ok('④ 뒤로 짧게 → 안 움직임 · 아래 알림 «2초 길게 누르면 되돌려요»', s.cur === 2 && /2초 길게 누르면 되돌려요/.test(s.toast), s);
    await hold(c.p, '#bBack', 2300); s = await E(c.p); ok('④ 뒤로 2초 길게 → 소리 없이 한 칸(1 끝남 · «다시 내보내기»)', s.cur === 1 && s.arrive === 2 && /^다시 내보내기/.test(s.main), s);
    /* ⑤ 큐 목록 */
    await c.p.click('#bSheet'); await c.p.waitForTimeout(200);
    const hd = await c.p.evaluate(() => document.querySelector('#sheet header h3').textContent); const N = await c.p.evaluate(() => document.querySelectorAll('#shList .qi').length);
    ok('⑤ 큐 목록 머리 «큐 목록 · N / 전체» · 번호로 가기 칸', /^큐 목록 · 2 \/ \d+/.test(hd) && N > 8 && await c.p.evaluate(() => !!document.querySelector('#shNo')), { hd, N });
    await shot(c.p, 'sheet_390');
    await c.p.evaluate(() => document.querySelectorAll('#shList .qi')[5].click()); await c.p.waitForTimeout(250); s = await E(c.p);
    ok('⑤ 여섯째 줄 누름 → 시트 닫힘 · 조용히 그 앞(4 끝남) · 아직 안 나감 «내보내기»', !s.sheet && s.cur === 4 && s.phase === 'done' && s.arrive === 5 && /^내보내기/.test(s.main), s);
    await c.p.click('#bSheet'); await c.p.fill('#shNo', '8'); await c.p.click('#shNoGo'); await c.p.waitForTimeout(250); s = await E(c.p);
    ok('⑤ 번호 8 → 조용히 8번 자리(7 대기)', !s.sheet && s.cur === 6 && s.arrive === 7, s);
    /* ⑥ 다른 순서로 */
    await c.p.click('#bEmg'); await c.p.click('#xoGo'); await c.p.waitForTimeout(200);
    const gn = await c.p.evaluate(() => document.querySelectorAll('#xoGL .num').length); ok('⑥ 다른 순서로 — 번호 목록 전체', gn === N, { gn, N });
    await shot(c.p, 'goto_390');
    await c.p.evaluate(() => document.querySelectorAll('#xoGL .num')[3].click()); await c.p.waitForTimeout(250); s = await E(c.p);
    ok('⑥ 4번 고름 → 조용히(3 대기 · 2 끝남)', !s.xoOpen && s.cur === 2 && s.arrive === 3, s);
    await go(c.p); s = await E(c.p); ok('⑥ «다음» 한 번 → 4번(3)이 나감', s.cur === 3 && s.arrive === -1, s);
    /* ⑦ 잠시 멈춤 */
    const before = s; await c.p.click('#bEmg'); await c.p.click('#xoPz'); await c.p.waitForTimeout(300); s = await E(c.p);
    const cl = await c.p.evaluate(() => !document.querySelector('#xoClose').hidden);
    ok('⑦ 잠시 멈춤 → «멈춘 상태예요» · 멈춤 · 닫기 없음', s.xo === 'P' && s.paused && !cl, { s, cl });
    await shot(c.p, 'pause_390');
    await c.p.keyboard.press('Escape'); await c.p.waitForTimeout(150); s = await E(c.p); ok('⑦ Esc 로 안 닫힘', s.xoOpen && s.paused, s);
    await c.p.waitForTimeout(1200); await c.p.click('#xoPGo'); await c.p.waitForTimeout(400); s = await E(c.p);
    ok('⑦ 이어서 → 멈춤 풀림 · 같은 자리(다음으로 안 넘어감)', !s.xoOpen && !s.paused && s.cur === before.cur, { s, before: before.cur });
    /* ⑦-2 조용히 선 자리에서 멈춤 → 이어서 = 그대로 선다(저절로 다음을 내지 않는다 · 고객 미리 듣기와 다름) */
    await c.p.evaluate(() => window.__conGoto(6)); await c.p.waitForTimeout(200); await c.p.click('#bEmg'); await c.p.click('#xoPz'); await c.p.waitForTimeout(300); await c.p.click('#xoPGo'); await c.p.waitForTimeout(600); s = await E(c.p);
    ok('⑦ 조용히 선 자리(6 대기)에서 멈춤 → 이어서 — 여전히 조용히(5 끝남 · 6 대기 · 안 나감) · 아래 알림 «이어서 · 다음은 GO 로»([UNPAUSE_GO_TOAST_1219])', !s.paused && s.cur === 5 && s.arrive === 6 && s.phase === 'done' && /이어서 · 다음은 GO 로/.test(s.toast), s);
    /* ⑧ 소리가 안 나요 */
    await c.p.click('#bEmg'); await c.p.click('#xoSnd'); await c.p.waitForTimeout(200);
    const sv = await c.p.evaluate(() => ({ t: document.querySelector('#xoSTxt').textContent, emg: !document.querySelector('#xoSEmg').hidden, n2: document.querySelector('#xoSNext2').textContent, sub: document.querySelector('#xoSndT').textContent }));
    ok('⑧ 소리가 안 나요 → 이 순서 글 · 다음 이름 · 비상 곡 스위치 꺼짐 = 비상 곡 안내 없음', sv.t.length > 0 && sv.n2.length > 0 && !sv.emg && !/비상 곡/.test(sv.sub), sv);
    await shot(c.p, 'sound_390');
    s = await E(c.p); const cs = s.cur; await c.p.click('#xoSNext'); await c.p.waitForTimeout(300); s = await E(c.p); ok('⑧ «다음 순서로» → 한 칸 나감', !s.xoOpen && s.cur === cs + 1, s);
    /* ④ 나가기 */
    await c.p.waitForTimeout(1600); await c.p.click('#bExit'); await c.p.waitForTimeout(250); s = await E(c.p); ok('④ 나가기 짧게 → 그대로 진행 · «2초 길게 누르면 나가요»', s.run && /2초 길게 누르면 나가요/.test(s.toast), s);
    await hold(c.p, '#bExit', 2300); s = await E(c.p); ok('④ 나가기 2초 길게 → 설정 화면 · 확인 창 없음', !s.run && c.p.__dlg === 0, { run: s.run, dlg: c.p.__dlg });
    ok('①~⑧ 화면 오류 0', !c.errs.length, c.errs.slice(0, 3)); await c.ctx.close(); }
  /* ⑨ 첫 화면 «이어서» */
  { const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: SHOT ? 2 : 1 });
    let c = await open(390, 'mode=console&rf=TE9&rpk=0', { ctx }); await ctx.addInitScript(() => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; });
    await c.p.reload({ waitUntil: 'load' }); await c.p.waitForTimeout(1200);
    let r = await c.p.evaluate(() => !document.querySelector('#dayRes').hidden); ok('⑨ 기록 없음 → «이어서» 칸 없음', !r);
    await c.p.click('#dayGo'); await until(c.p, () => document.querySelector('#run').classList.contains('on') && document.querySelector('#day').hidden);
    await c.p.evaluate(() => window.__conGoto(4)); await go(c.p); let s = await E(c.p); ok('⑨ 5번 내보냄 → 이 기기 기록(오늘 · 판)', s.cur === 4 && s.pos && s.pos.i === 4, s);
    await c.p.reload({ waitUntil: 'load' }); await c.p.waitForTimeout(1400);
    const d = await c.p.evaluate(() => ({ on: !document.querySelector('#dayRes').hidden, n: document.querySelector('#dayResN').textContent, g: document.querySelector('#dayResGo1').textContent, g1: document.querySelector('#dayGo1').textContent, t: document.querySelector('#dayResT').textContent }));
    ok('⑨ 다시 열면 «진행하다 멈춘 자리 5 / 전체» · «이어서 · 5번 이름» · 아래는 «처음부터 시작»', d.on && /^5 \/ \d+ · /.test(d.n) && /^이어서 · 5번 /.test(d.g) && d.g1 === '처음부터 시작' && /^오늘 \d\d:\d\d에 멈춤 · 같은 식순 판/.test(d.t), d);
    await shot(c.p, 'resume_390');
    await c.p.click('#dayResGo'); await until(c.p, () => document.querySelector('#run').classList.contains('on') && document.querySelector('#day').hidden); await c.p.waitForTimeout(300); s = await E(c.p);
    ok('⑨ 이어서 → 진행 화면 · 5번 자리에 조용히(4 끝남 · 큰 단추 «내보내기 · 5번 이름»)', s.run && s.cur === 3 && s.arrive === 4 && /^내보내기/.test(s.main), s);
    ok('⑨ 이어서 도착 = 소리 없음(«다음»을 누르기 전엔 5번이 나가지 않음)', s.cur === 3 && s.phase === 'done' && s.hold, s);
    /* 어제 기록 · 다른 판 */
    await c.p.evaluate(() => { const k = window.__emg2().key, m = JSON.parse(localStorage.getItem(k)); m.d = '2000-01-01'; localStorage.setItem(k, JSON.stringify(m)); });
    await c.p.reload({ waitUntil: 'load' }); await c.p.waitForTimeout(1200); r = await c.p.evaluate(() => !document.querySelector('#dayRes').hidden); ok('⑨ 어제(다른 날) 기록 → 안 뜸', !r);
    await c.p.evaluate(() => { const k = window.__emg2().key, m = JSON.parse(localStorage.getItem(k)); const t = new Date(); m.d = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); m.h = 'other'; localStorage.setItem(k, JSON.stringify(m)); });
    await c.p.reload({ waitUntil: 'load' }); await c.p.waitForTimeout(1200); r = await c.p.evaluate(() => !document.querySelector('#dayRes').hidden); ok('⑨ 다른 식순 판 기록 → 안 뜸', !r);
    /* 나가기 = 지움 */
    await c.p.click('#dayGo'); await until(c.p, () => document.querySelector('#run').classList.contains('on') && document.querySelector('#day').hidden); await go(c.p);
    s = await E(c.p); const had = !!s.pos; await hold(c.p, '#bExit', 2300); s = await E(c.p); ok('⑨ 나가기 → 이어서 기록 지움', had && !s.pos && !s.run, { had, s });
    ok('⑨ 화면 오류 0', !c.errs.length, c.errs.slice(0, 3)); await ctx.close(); }
  /* ⑩ 고객 미리 듣기 */
  { const c = await open(390, 'mode=preview&embed=1&rf=TE10'); const g = await c.p.evaluate(() => ({ e: !!(document.querySelector('#bEmg') || {}).offsetParent, b: !!(document.querySelector('#bBack') || {}).offsetParent, k: window.__emg2().key }));
    ok('⑩ 고객 미리 듣기 — 위급 · 뒤로 줄 없음 · 이어서 기록 없음', !g.e && !g.b && !g.k, g); await c.ctx.close(); }
} catch (e) { ok('실행 ' + e.message, false); }
await br.close(); srv.close();
console.log(fail ? `빨강 ${fail}` : '모두 초록'); process.exit(fail ? 1 : 0);
