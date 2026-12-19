#!/usr/bin/env node
/* ★★[DAY_FIRST_1219 콘솔 급함 A1 · A2 · A3 · CEO 12/19 21:24 · 6-0 배정] 당일 첫 화면 한 장 — 실행 검사(실제 크롬)
   ① 관리 화면 «당일 콘솔»(rf)로 열면 첫 화면 한 장(이름 · 꼭 필요한 것 · 시험 소리 · 큰 «시작» 104px 이상) · rf 없음 · ?day=0 · 고객 미리 듣기는 종전 그대로
   ② ★0-E ① «시작»은 늘 있다 · 꼭 ✗ 이면 «시작» 위 빨간 한 줄 + 누르면 «그래도 시작할까요?» 한 번 더(닫기 = 시작 안 함 · 그래도 시작 = 진행 화면)
   ③ 다 ✓ 이면 «시작» 한 번에 진행 화면(첫 화면 닫힘)
   ④ A3 시험 소리 → «들렸어요 / 안 들려요» · 안 들려요 = 빨간 한 줄(앰프) · 맥 출력 한 줄
   ⑤ 전날(예식 날 아님) «준비 끝 저장» → 이 기기 기록 · ★0-E ② 예식 날 다시 열면 «… 준비 끝» + «오늘 HH:MM 다시 확인» 두 줄
   ⑥ A1 «식순 고치기» — 예식 날이면 한 번 묻는다 · 바꾸고 돌아오면 «식순 바뀜 · 되돌리기» · 되돌리면 원래 식순
   시험 식순만(실제 고객 이름 없음) · CD_CON=<console.html>(깨 보기) · CD_SHOT=<폴더>(390 · 820 · 1280 실렌더) · 종료 0 통과 · 1 실패 · 2 재지 못함 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const CON = process.env.CD_CON ? path.resolve(process.env.CD_CON) : '';
const SHOT = process.env.CD_SHOT ? path.resolve(process.env.CD_SHOT) : '';
let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 700)}`); if (!c) fail++; };
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (/\.(mp3|m4a|wav)$/.test(u)) { setTimeout(() => { r.writeHead(404); r.end(); }, 1500); return; }   /* 늦게 «없음» — 팩 받기가 잠시 «받는 중»에 머문다(⑦) */
  const p = (CON && u === '/console.html') ? CON : path.join(ROOT, u);
  if (!p.startsWith(ROOT) && p !== CON) { r.writeHead(403); r.end(); return; }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((res) => srv.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${srv.address().port}`;
const O = require(path.join(ROOT, 'assets/ritual-open.js'));
const S0 = { course: 'open', digital: false }; O.applyExample(S0, 'standard'); S0.names = { groom: '시험신랑', bride: '시험신부' };   /* 시험 식순(실제 고객 이름 없음) */
const SQ = (S) => encodeURIComponent(Buffer.from(unescape(encodeURIComponent(JSON.stringify(S))), 'binary').toString('base64'));
const ymd = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
let br; try { br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); } catch (e) { console.log('못 쟀다 — 브라우저 ' + e.message); srv.close(); process.exit(2); }
async function open(w, qs, o = {}) {
  const mob = w <= 430; const ctx = o.ctx || await br.newContext(mob ? { viewport: { width: w, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: SHOT ? 2 : 1 } : { viewport: { width: w, height: w >= 1200 ? 800 : 1180 }, deviceScaleFactor: SHOT ? 2 : 1 });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const wed = o.wed || '';
  await p.route(/script\.google\.com/, async (rt) => { if (o.gasMs) await new Promise((r) => setTimeout(r, o.gasMs)); return rt.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' }, body: JSON.stringify({ result: { ok: true, wedding: wed, okMap: {} } }) }).catch(() => {}); });
  if (!o.ctx || o.tok) await ctx.addInitScript((t) => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; try { if (t) localStorage.setItem('me_admin_token', t); } catch (e) {} }, o.tok ? 'TEST' : '');
  const sq = o.rawS != null ? o.rawS : SQ(o.S || S0);
  await p.goto(`${BASE}/console.html?${qs}&S=${sq}`, { waitUntil: 'load' }); await p.waitForTimeout(o.wait || 1400);
  return { ctx, p, errs };
}
const shot = async (p, n) => { if (!SHOT) return; fs.mkdirSync(SHOT, { recursive: true }); await p.screenshot({ path: path.join(SHOT, n + '.png') }).catch(() => {}); };
const st = (p) => p.evaluate(() => { const d = document.querySelector('#day'), g = document.querySelector('#dayGo'), r = g ? g.getBoundingClientRect() : null, sr = document.querySelector('#dayStrip'), sh = document.querySelector('#daySheet');
  return { day: !!d && !d.hidden, x: window.__day ? window.__day() : null, h1: (document.querySelector('#dayH') || {}).textContent, kind: (document.querySelector('#dayKind') || {}).textContent, goH: r ? Math.round(r.height) : 0, goVis: !!(r && r.height && r.bottom <= innerHeight + 1),
    strip: sr && !sr.hidden ? sr.textContent : '', ver: (document.querySelector('#dayVer') || {}).textContent, go1: (document.querySelector('#dayGo1') || {}).textContent, stripBg: sr ? getComputedStyle(sr).backgroundColor : '', goBg: g ? getComputedStyle(g).backgroundColor : '', sheet: sh && !sh.hidden ? (document.querySelector('#daySheetH').textContent) : '', run: document.querySelector('#run').classList.contains('on'), stamp: [].map.call(document.querySelectorAll('#dayStamp .dln'), (e) => e.getAttribute('data-st') + ':' + e.textContent), back: !!document.querySelector('#dayBack') && !document.querySelector('#dayBack').hidden,
    chg: !document.querySelector('#dayChg') || !document.querySelector('#dayChg').hidden, note: [].some.call(document.querySelectorAll('#day .dnote'), (e) => /맥 위쪽 소리 표시/.test(e.textContent) && e.offsetParent), small: [].filter.call(document.querySelectorAll('#day button:not([hidden])'), (b) => b.offsetParent && b.getBoundingClientRect().height < 44).map((b) => b.id || b.textContent) }; });

try {
  /* ① 첫 화면 · 꺼지는 자리 */
  { const c = await open(390, 'mode=console&rf=TD1&rpk=0'); const s = await st(c.p);
    ok('① rf 로 열면 첫 화면 한 장 — 두 분 이름 · 꼭 필요한 것(식순 판) · «시작» 104px 이상 · 화면 안 · 단추 모두 44px 이상', s.day && s.x && s.x.on && /시험신랑 · 시험신부 님/.test(s.h1) && s.x.rows.some((r) => r.k === 'rit' && r.must) && s.goH >= 104 && s.goVis && !s.small.length, s);
    ok('① 맥 출력 한 줄(A3) · 화면 오류 0', s.note && !c.errs.length, c.errs.slice(0, 3)); await shot(c.p, 'day_390'); await c.ctx.close(); }
  for (const [lab, qs] of [['rf 없음', 'mode=console&rpk=0'], ['?day=0', 'mode=console&rf=TD1&rpk=0&day=0'], ['고객 미리 듣기', 'mode=preview&embed=1&rf=TD1']]) {
    const c = await open(390, qs); const s = await st(c.p); ok(`① ${lab} — 첫 화면 없음(종전 그대로)`, !s.day && !(s.x && s.x.on), s); await c.ctx.close(); }
  /* ③ 다 ✓ → 시작 한 번 · ④ 시험 소리 */
  { const c = await open(1280, 'mode=console&rf=TD2&rpk=0'); let s = await st(c.p);
    ok('③ 꼭 필요한 것이 다 ✓ — 빨간 줄 없음 · «시작» 위 물음 없음', s.day && !s.strip && s.x.rows.filter((r) => r.must).every((r) => r.ok === true), s);
    await c.p.click('#dayTone'); await c.p.waitForTimeout(200); s = await st(c.p); ok('④ 시험 소리 내기 → 한 번 울림 · «들렸나요» 차례', s.x.tones === 1 && s.x.spk === 'ask', s.x);
    await c.p.click('#dayNot'); await c.p.waitForTimeout(150); s = await st(c.p); ok('④ 안 들려요 → «시작» 위 빨간 한 줄(앰프) · 그래도 «시작»은 그대로', s.x.spk === 'no' && /앰프에서 안 들렸어요/.test(s.strip) && s.goH >= 104, s);
    await shot(c.p, 'day_spk_no_1280');
    await c.p.click('#dayHeard'); await c.p.waitForTimeout(150); s = await st(c.p); ok('④ 들렸어요 → 빨간 줄 사라짐', s.x.spk === 'yes' && !s.strip, s);
    await c.p.click('#dayGo'); for (let i = 0; i < 20; i++) { const z = await st(c.p); if (z.run && !z.day) break; await c.p.waitForTimeout(250); } s = await st(c.p);
    ok('③ «시작» 한 번 → 진행 화면 · 첫 화면 닫힘 · 물음 없음', s.run && !s.day && !s.sheet, s); ok('③ 화면 오류 0', !c.errs.length, c.errs.slice(0, 3)); await c.ctx.close(); }
  /* ② 꼭 ✗ → 빨간 줄 · 그래도 시작 */
  { const c = await open(390, 'mode=console&rf=TD3&rpk=0', { rawS: '%25%25bad' }); let s = await st(c.p);
    ok('② 꼭 필요한 것 ✗(식순 판) — «시작» 위 빨간 한 줄 · «시작»은 늘 있음', s.day && /꼭 필요한 것 1개가 안 됐어요/.test(s.strip) && s.goH >= 104 && s.x.rows.some((r) => r.k === 'rit' && r.ok === false), s);
    ok('② [DAY_POLISH_1219] 빨간 줄은 테두리형(«시작»과 다른 바탕) · 이름 없고 예식 날 아니면 큰 제목 «예식 준비» · 머리에 기계 코드 없음', s.stripBg !== s.goBg && s.h1 === '예식 준비' && !/식순 판 [a-z0-9]{4}$/.test(s.ver || ''), { bg: [s.stripBg, s.goBg], h1: s.h1, ver: s.ver });
    await shot(c.p, 'day_must_390');
    await c.p.click('#dayGo'); await c.p.waitForTimeout(200); s = await st(c.p); ok('② 누르면 «그래도 시작할까요?» 한 번 더 · 아직 진행 화면 아님', s.sheet === '그래도 시작할까요?' && !s.run, s);
    await shot(c.p, 'day_sheet_390');
    await c.p.click('#daySheetN'); await c.p.waitForTimeout(200); s = await st(c.p); ok('② 닫기 → 시작 안 함 · 첫 화면 그대로', !s.sheet && !s.run && s.day, s);
    await c.p.click('#dayGo'); await c.p.waitForTimeout(150); await c.p.click('#daySheetY'); for (let i = 0; i < 20; i++) { const z = await st(c.p); if (z.run && !z.day) break; await c.p.waitForTimeout(250); } s = await st(c.p);
    ok('② 그래도 시작 → 진행 화면', s.run && !s.day, s); await c.ctx.close(); }
  /* ⑤ 전날 저장 → 예식 날 두 줄 · ⑥ 식순 고치기 */
  { const ctx = await br.newContext({ viewport: { width: 820, height: 1180 }, deviceScaleFactor: SHOT ? 2 : 1 });
    const tm = new Date(Date.now() + 86400000);
    let c = await open(820, 'mode=console&rf=TD4&rpk=0', { ctx, tok: 1, wed: ymd(tm), wait: 2200 }); let s = await st(c.p);
    ok('⑤ 예식 날이 아니면 «전날 세팅» · «준비 끝 저장» 보임 · 기록 없음 줄', /전날 세팅/.test(s.kind) && s.x && !s.x.today && s.stamp.some((x) => /준비 끝 기록 없음/.test(x)), s);
    await shot(c.p, 'day_prep_820');
    await c.p.click('#daySave'); await c.p.waitForTimeout(300); s = await st(c.p); ok('⑤ 준비 끝 저장 → 이 기기 기록 · «오늘 HH:MM 준비 끝 ✓»', !!(s.x.stamp && s.x.stamp.at) && s.stamp.some((x) => /^ok:.*오늘 \d\d:\d\d 준비 끝/.test(x)), s);
    await c.p.close();
    c = await open(820, 'mode=console&rf=TD4&rpk=0', { ctx, tok: 1, wed: ymd(new Date()), wait: 2600 }); s = await st(c.p);
    ok('⑤ 예식 날 다시 열면 두 줄 — «… 준비 끝 ✓» + «오늘 HH:MM 다시 확인 ✓»', s.x.today && /오늘 예식/.test(s.kind) && s.stamp.length === 2 && /^ok:.*준비 끝/.test(s.stamp[0]) && /^ok:✓?오늘 \d\d:\d\d 다시 확인/.test(s.stamp[1]), s);
    await shot(c.p, 'day_today_820');
    await c.p.click('#dayEdit'); await c.p.waitForTimeout(200); s = await st(c.p); ok('⑥ 예식 날 «식순 고치기» → «예식 중엔 바꾸지 마세요» 한 번', s.sheet === '예식 중엔 바꾸지 마세요' && s.day, s);
    await c.p.click('#daySheetY'); await c.p.waitForTimeout(200); s = await st(c.p); ok('⑥ 그래도 열기 → 설정 화면 · «← 첫 화면으로»', !s.day && s.back, s);
    const before = await c.p.evaluate(() => document.querySelector('#rCourse .chip[aria-pressed="true"]') && document.querySelector('#rCourse .chip[aria-pressed="true"]').dataset.v);
    await c.p.evaluate(() => { const b = [].find.call(document.querySelectorAll('#rCourse .chip'), (x) => x.getAttribute('aria-pressed') !== 'true'); b.click(); });
    await c.p.click('#dayBack'); await c.p.waitForTimeout(300); s = await st(c.p); ok('⑥ 바꾸고 돌아오면 «식순 바뀜 · 되돌리기»', s.day && s.chg && s.x.chg, s);
    await shot(c.p, 'day_chg_820');
    await c.p.click('#dayUndo'); await c.p.waitForTimeout(300); s = await st(c.p);
    const after = await c.p.evaluate(() => document.querySelector('#rCourse .chip[aria-pressed="true"]') && document.querySelector('#rCourse .chip[aria-pressed="true"]').dataset.v);
    ok('⑥ 되돌리기 → 원래 코스 · 줄 사라짐', !s.chg && before && after === before, { before, after, s });
    await c.p.click('#dayEdit'); await c.p.waitForTimeout(200); s = await st(c.p); ok('⑥ 두 번째 «식순 고치기»는 묻지 않음', !s.sheet && !s.day && s.back, s);
    ok('⑤ ⑥ 화면 오류 0', !c.errs.length, c.errs.slice(0, 3)); await ctx.close(); }
  /* ⑦ [DAY_READY_1219] 예식 팩이 켜진 판 — 줄은 RitePack.ready 한 곳(팩 · 인터넷 없이 열리는지 = 꼭) */
  { const c = await open(390, 'mode=console&rf=TD7&rpk=1', { wait: 2500 }); const s = await st(c.p); const ks = s.x ? s.x.rows.map((r) => r.k + (r.must ? '!' : '')) : [];
    ok('⑦ 팩 켜짐 — RitePack.ready 줄: 식순 판 · 예식 팩 · 인터넷 없이 열리는지 · 비상 곡(있으면 좋음 · [SHELL_NICE_1219]) · 팩 안 받음 = 빨간 줄 + «예식 팩 받기» 단추', s.x && s.x.ready && ks[0] === 'rit!' && ks.includes('pack!') && ks.includes('shell') && !ks.includes('shell!') && ks.includes('emg') && s.x.rows.some((r) => r.k === 'pack' && r.ok === false) && /꼭 필요한 것/.test(s.strip) && await c.p.evaluate(() => [].some.call(document.querySelectorAll('#dayMust button'), (b) => b.textContent === '예식 팩 받기')), { ks, strip: s.strip });
    await shot(c.p, 'day_rpk_390');
    await c.p.evaluate(() => { const b = [].find.call(document.querySelectorAll('#dayMust button'), (x) => x.textContent === '예식 팩 받기'); b.click(); }); await c.p.waitForTimeout(500);
    const s2 = await st(c.p); const pk = s2.x.rows.find((r) => r.k === 'pack');
    ok('⑦ 팩 받는 중 — 예식 팩 줄은 ✗ 가 아니라 «받는 중»(기다림) · 그 줄 때문에 «그래도 시작»을 묻지 않음', pk && pk.ok === null && pk.n === '받는 중' && !/예식 팩/.test(s2.strip), { pk, strip: s2.strip });
    ok('⑦ 화면 오류 0', !c.errs.length, c.errs.slice(0, 3)); await c.ctx.close(); }
  /* ⑧ [DAY_WAIT_BIG_1219] 소리 받는 중 — 큰 글 «소리 받는 중 · 곧 시작해요» · 다시 눌러도 한 번만 시작 */
  { const S8 = JSON.parse(JSON.stringify(S0)); S8.guestVoice = 'couple';
    const c = await open(390, 'mode=console&rf=TD8&rpk=0', { S: S8, tok: 1, gasMs: 4000, wait: 600 });
    await c.p.evaluate(() => { window.__goN = 0; document.querySelector('#go').addEventListener('click', () => { window.__goN++; }, true); window.__runN = 0; new MutationObserver(() => { if (document.querySelector('#run').classList.contains('on')) window.__runN = 1; }).observe(document.querySelector('#run'), { attributes: true }); });
    await c.p.click('#dayGo'); await c.p.waitForTimeout(250); let s = await st(c.p);
    ok('⑧ 받는 중에 «시작» — 물음 없음 · 단추 큰 글 «소리 받는 중 · 곧 시작해요»', s.x.wt && !s.sheet && s.go1 === '소리 받는 중 · 곧 시작해요' && !s.run, s);
    await shot(c.p, 'day_wait_390');
    { const tw = await c.p.evaluate(() => { const t = document.querySelector('#toast'); return t && t.classList.contains('on') ? t.textContent : ''; }); ok('⑧ [DAY_WAIT_NO_TOAST_1219] 받는 중 — 아래 알림(«새 소리를 받는 중이에요»)이 «식순 고치기» 위를 덮지 않는다', !/받는 중|확인 중/.test(tw), tw); }
    await c.p.click('#dayGo'); await c.p.click('#dayGo'); await c.p.waitForTimeout(200);
    const n1 = await c.p.evaluate(() => window.__goN);
    for (let i = 0; i < 60; i++) { const z = await st(c.p); if (z.run && !z.day) break; await c.p.waitForTimeout(250); } s = await st(c.p);
    const n2 = await c.p.evaluate(() => window.__goN);
    ok('⑧ 기다리는 중 두 번 더 눌러도 #go 는 한 번 · 받은 뒤 진행 화면 한 번', n1 === 1 && s.run && !s.day && n2 === 1, { n1, n2, run: s.run, day: s.day });
    ok('⑧ 화면 오류 0', !c.errs.length, c.errs.slice(0, 3)); await c.ctx.close(); }
} catch (e) { ok('실행 ' + e.message, false); }
await br.close(); srv.close();
console.log(fail ? `빨강 ${fail}` : '모두 초록'); process.exit(fail ? 1 : 0);
