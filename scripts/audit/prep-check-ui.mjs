#!/usr/bin/env node
/* ★★[PREPCHK_1129 2026-11-29 준비 체크 단계 1 지시서 9장 ② ③] 실화면 — 스위치를 켠 판(window.__PREPCHK_FORCE · addInitScript)과 끈 판.
   잰다(가짜 서버 · 예식 30일 뒤 = D-30 묶음 · 질문 B1 · B2 · B5)
     끈 판 — 줄 이름 «준비할 것» · 질문 창 · 띠 없음(«한 글자도 안 바뀜»의 나머지는 prep-hub.mjs 가 그대로 잰다)
     켠 판 — 줄 «준비 체크 · 열기» + 회색 줄 + 점 · 첫 «열기»에 질문 창이 바로(새 묶음 한 번) · 정리 화면은 inert
       폰 390(아이폰 안전 영역 34 흉내): 칩 윗줄 y748 · 칩 아래 52 · 창 높이 ≤ 50% · 넘침 0 / PC 1280: 칩 아래 18 · 창 폭 620
       «했어요» = S.mkc 'p:declare:0' 1 저장 → 다음 · 저장 실패 = 넘어가지 않음 + 코드 S 줄 · 고른 표시 풀림
       «아직이에요» = 서버 저장 없음 · 점 줄 «괜찮아요 · … 여쭤볼게요» · 다음 열 때 띠에서 빠지고 «지금 남은 것» 줄로
       끝 화면 «확인했어요» → 정리 화면 · 카드 회색 줄 = 맨 위 = 띠 + 줄(L.left) · 뒤로가기 한 번 = 질문 창만
       «답하기» = 그 질문 하나 · 답하면 끝 화면 없이 닫힘 · 읽는 분이 없으면 «정하러 가기» 줄(질문 아님)
   --selftest : 켠 판 화면을 빼 버린 mypage 로 돌려 빨강이 되는지(죽은 검사가 아닌지)
   종료 코드 0 통과 · 1 실패 · 2 브라우저 없음 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const SELF = process.argv.includes('--selftest');
const O = require(path.join(ROOT, 'assets/ritual-open.js'));
let fail = 0; const ok = (m, c, d) => { if (!SELF || !c) console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 300)}`); if (!c) fail++; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const kst = (n) => { const d = new Date(Date.now() + 9 * 3600e3); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const WED = kst(30);
const stOf = (extra) => { const S = Object.assign({ on: { declare: 1, song: 1, candle: 1, ring: 1 }, declTitle: 'bdad', songWho: 'gfr', candleWho: 'mothers', mkc: {}, fAt: {} }, extra || {});
  const SIG = ['신청접수', '상담확정', '시착', '상담완료', '계약완료', '입금완료', '제작중', '예식완료', '결과물전달', '후기'];
  return { ok: true, name: '검사', product: '시그니처', code: 'ME-PCUI', stage: '제작중', stageIndex: 6, stageList: SIG, nextAction: '', contract: { signed: true }, payment: { confirmed: true }, weddingDate: WED, result: null, isException: false,
    invitation: { status: '완료', draft: { method: 'both' }, published: { eventId: 'e', urls: {} } },
    production: { entered: true, base: { groomKo: '지훈', brideKo: '서연', weddingDate: WED, weddingTime: '10:00' }, tracks: { invitation: '완료', dining: '완료', ritual: '완료', final: '', seat: '' },
      ritualDraft: { _v: 3, summary: { course: '담백', count: 9, min: '약 25분', flow: [], prep: O.prepList(S) }, S }, diningDraft: {}, finalDraft: {}, seatDraft: {}, guideinfoDraft: {}, guideToken: 'tok', confirm: null, rev: 'r', trackRevs: {}, prepFiles: {}, voice: {} } }; };

let MY = fs.readFileSync(path.join(ROOT, 'mypage.html'), 'utf8');
if (SELF) { const b = MY.replace("  if(_pcOn()){ _pcRender(inner, L); return; }", ''); if (b === MY) { console.log('FAIL selftest — 뺄 줄을 못 찾았다'); process.exit(1); } MY = b; }
let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright', '/opt/npm-tools/node_modules/playwright', '/opt/node-tools/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
let br = null; if (pw) { for (const o of [{}, { executablePath: '/usr/bin/google-chrome' }]) { try { br = await pw.chromium.launch(o); break; } catch {} } }
if (!br) { console.log('못 쟀다 — 브라우저 없음'); process.exit(2); }
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/mypage.html') { r.writeHead(200, { 'Content-Type': T['.html'] }); r.end(MY); return; } const p = path.join(ROOT, u); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const BASE = 'http://127.0.0.1:' + srv.address().port;
const SV = { fail: false, saves: [], st: null };
async function page(st, vw, on) {
  SV.st = JSON.parse(JSON.stringify(st)); SV.saves = []; SV.fail = false;
  const ctx = await br.newContext({ viewport: { width: vw, height: vw < 500 ? 844 : 820 }, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
  await ctx.addInitScript("window.__ME_PREVIEW_GUARD_TEST_OFF = true; try{ localStorage.setItem('me_token','TOK'); localStorage.setItem('me_ledtip_v1','o'); }catch(e){}" + (on ? 'window.__PREPCHK_FORCE = true;' : 'window.__PREPCHK_FORCE = false;'));
  await ctx.route('**/*', async (rt) => { const u = rt.request().url();
    if (u.includes('script.google.com') || u.includes('script.googleusercontent.com')) { let p = {}; try { p = JSON.parse(rt.request().postData() || '{}'); } catch {}
      let j = { ok: true };
      if (p.action === 'getMyState') j = SV.st;
      if (p.action === 'saveProductionTrack') { const m = (p.draft && p.draft.S && p.draft.S.mkc) || {}; SV.saves.push(m); if (SV.fail) j = { ok: false, ecode: 'S4', error: '' }; else { j = { ok: true, rev: 'r2', draft: p.draft }; SV.st.production.ritualDraft = p.draft; } }
      return rt.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(j) }).catch(() => {}); }
    if (u.startsWith(BASE)) return rt.continue(); return rt.fulfill({ status: 200, body: '' }).catch(() => {}); });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => { if (!/ResizeObserver/.test(String(e))) errs.push(String(e).slice(0, 200)); });
  await pg.goto(BASE + '/mypage.html', { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => { const v = document.getElementById('mypageView'); return v && v.classList.contains('show') && document.getElementById('mp_production'); }, null, { timeout: 20000 }); await wait(900);
  return { ctx, pg, errs };
}
const rowOf = (pg) => pg.evaluate(() => { for (const id of ['mp_pmMore', 'mp_pmDone']) { const f = document.getElementById(id); if (f && f.getAttribute('aria-expanded') !== 'true') f.click(); } const b = document.getElementById('mp_prepHub'); if (!b) return null; const g = (q) => (b.querySelector(q) || {}).textContent || ''; return { nm: b.querySelector('.pm-nm').firstChild.textContent.trim(), dt: g('.pm-dt'), tl: g('.pm-tl'), sub: (document.getElementById('mp_prepSub') || {}).textContent || '', dot: !!b.querySelector('.prh-dot'), inBtn: b.querySelectorAll('button').length, h: b.offsetHeight, tag: b.tagName }; });   // ★[PREP_MAP_B_1213] 줄 전체가 단추 · 날짜 + 꼬리(다음 마감 이름) · 줄 밑 회색 줄 없음
const sheet = (pg) => pg.evaluate(() => { const sh = document.getElementById('pc_sheet'); if (!sh) return null; const r = sh.getBoundingClientRect(), ch = sh.querySelector('.pc-chips'), c = ch ? ch.getBoundingClientRect() : null;
  return { q: (sh.querySelector('.pc-q') || {}).textContent || '', h: Math.round(r.height), w: Math.round(r.width), pct: Math.round(r.height / innerHeight * 100), chipTop: c ? Math.round(c.top) : null, chipBelow: c ? Math.round(r.bottom - c.bottom) : null, over: sh.scrollWidth > sh.clientWidth + 1, slot: (document.getElementById('pc_slot') || {}).textContent || '', sel: !!sh.querySelector('.pc-chip.on'), end: !!sh.querySelector('.pc-ok'), prevHidden: sh.querySelector('.pc-prev') ? getComputedStyle(sh.querySelector('.pc-prev')).visibility === 'hidden' : null, inert: (document.getElementById('mp_prepOverlay') || {}).inert === true, focus: (document.activeElement || {}).id || '' }; });
const hub = (pg) => pg.evaluate(() => { const inn = document.getElementById('mp_prepInner'); if (!inn) return null; const bt = inn.querySelector('.pc-bt');
  return { title: (document.getElementById('prh_h') || {}).textContent, top: (document.getElementById('pc_top') || {}).textContent || '', bandN: bt ? +(bt.firstChild.textContent.match(/\d+/) || [0])[0] : 0, secs: [...inn.querySelectorAll('.prh-sec')].map((s) => [(s.querySelector('.prh-st') || {}).textContent, s.querySelectorAll('.prh-row').length]), card: (document.getElementById('mp_prepSub') || {}).textContent || '', rowsLeftText: [...inn.querySelectorAll('.prh-sec')].filter((s) => /지금 남은 것/.test(s.textContent)).map((s) => s.innerText.replace(/\s+/g, ' '))[0] || '', layer: !!document.getElementById('mp_pcLayer') }; });
const click = (pg, sel) => pg.evaluate((s) => { const e = document.querySelector(s); if (e) e.click(); return !!e; }, sel);

try {
/* 끈 판 */
{ const { ctx, pg, errs } = await page(stOf(), 390, false); const r = await rowOf(pg);
  ok('끈 판 — 줄 이름 «준비할 것» · 날짜 + 다음 마감 이름 · 줄 밑 회색 줄 없음 [PREP_MAP_B_1213]', r && r.nm === '준비할 것' && /^\d+월 \d+일\(.\)$/.test(r.dt) && !!r.tl && !r.sub, r);
  await click(pg, '#mp_prepHub'); await wait(500); const h = await hub(pg);
  ok('끈 판 — 정리 화면 «준비할 것» · 질문 창 · 띠 없음', h && h.title === '준비할 것' && !h.layer && !h.bandN, h);
  ok('끈 판 — 페이지 오류 0', errs.length === 0, errs); await ctx.close(); }

/* 켠 판 · 폰 390 */
{ const { ctx, pg, errs } = await page(stOf(), 390, true); const r = await rowOf(pg);
  ok('켠 판 — 줄 «준비 체크» = 줄 전체 단추(높이 48 이상 · 안에 단추 0) + 날짜 + 다음 마감 이름 · 점 없음 [PREP_MAP_B_1213 · PREP_MAP_ALIGN_1214 CEO 00:21 ③]', r && r.nm === '준비 체크' && r.tag === 'BUTTON' && r.inBtn === 0 && r.h >= 56 && /^\d+월 \d+일\(.\)$/.test(r.dt) && !!r.tl && !r.sub && !r.dot, r);
  await click(pg, '#mp_prepHub'); await wait(600);
  let s = await sheet(pg);
  const bt = await pg.evaluate(() => { const b = document.querySelector('#mp_prepInner .pc-bt'); if (!b) return null; const r = b.firstChild.getBoundingClientRect ? null : document.createRange(); if (r) r.selectNodeContents(b.firstChild);
    return { head: b.firstChild.textContent, small: (b.querySelector('small') || {}).textContent || '', lines: r ? r.getClientRects().length : 0 }; });
  ok('띠 굵은 줄은 «지금 확인할 것 n개»만 · 마감은 회색 줄 앞(«…까지 · 이번엔 …») · 굵은 줄 한 줄 [PC_BAND_DUE_LINE]', bt && /^지금 확인할 것 \d+개$/.test(bt.head) && /^(오늘까지|\d+월 \d+일까지) · 이번엔 /.test(bt.small) && bt.lines === 1, bt);
  ok('새 묶음 첫 «열기» — 질문 창이 바로 · 첫 질문 B1 · «이전»은 자리만 · 정리 화면 inert · 초점은 질문 글', s && s.q === '성혼 선언, 신부 아버님께 부탁드렸어요?' && s.prevHidden && s.inert && s.focus === 'pc_q', s);
  const sa = await pg.evaluate(() => { const st = document.createElement('style'); st.textContent = '.pc-layer .pc-sheet{padding-bottom:52px!important}'; document.head.appendChild(st); const sh = document.getElementById('pc_sheet'), r = sh.getBoundingClientRect(), c = sh.querySelector('.pc-chips').getBoundingClientRect(); const o = { chipTop: Math.round(c.top), chipBelow: Math.round(r.bottom - c.bottom), pct: Math.round(r.height / innerHeight * 100) }; st.remove(); return o; });
  ok('폰 390(안전 영역 34) — 칩 윗줄 y748 · 칩 아래 52 · 창 높이 ≤ 50% · 넘침 0', sa.chipTop === 748 && sa.chipBelow === 52 && sa.pct <= 50 && !s.over, Object.assign(sa, { over: s.over }));
  const h0 = s.h;
  await click(pg, '#pc_sheet .pc-chip[data-v="y"]'); await wait(700); s = await sheet(pg);
  ok('«부탁드렸어요» = S.mkc p:declare:0 1 저장 → 다음(B2) · 창 높이 그대로', SV.saves.length === 1 && SV.saves[0]['p:declare:0'] === 1 && s.q === '축가, 신랑 친구분께 부탁드렸어요?' && s.h === h0, { saves: SV.saves, q: s.q, h: [h0, s.h] });
  await click(pg, '#pc_sheet .pc-chip[data-v="n"]'); await wait(300); s = await sheet(pg);
  ok('«아직이에요» — 서버 저장 없음 · 점 줄 «괜찮아요 · … 한 번 더 여쭤볼게요»', SV.saves.length === 1 && /^괜찮아요 · \d+월 \d+일에 한 번 더 여쭤볼게요$/.test(s.slot), { saves: SV.saves.length, slot: s.slot });
  await wait(1500); SV.fail = true;
  await click(pg, '#pc_sheet .pc-chip[data-v="y"]'); await wait(600); s = await sheet(pg);
  ok('저장 실패 — 넘어가지 않음 · 코드 S 줄 · 고른 표시 풀림', s.q === '양가 어머님께 화촉 순서를 말씀드렸어요?' && /\(코드 S\d/.test(s.slot) && !s.sel, s);
  { const a = await pg.evaluate(() => { const sh = document.getElementById('pc_sheet'), e = sh.querySelector('.pc-err'), c = [...sh.querySelectorAll('.pc-chip')];
      return { radio: sh.querySelectorAll('[role=radio],[role=radiogroup],[aria-checked]').length, pressed: c.map((x) => x.getAttribute('aria-pressed')).join(','), alert: sh.querySelectorAll('[role=alert]').length, live: sh.querySelector('#pc_slot').getAttribute('aria-live'), align: e && getComputedStyle(e).textAlign }; });
    ok('[PC_CHIP_BTN_1129 ①] 칩은 보통 단추 · aria-pressed · [②] 오류 줄 role alert 없음(칸 polite 하나) · [⑥] 오류 줄 왼쪽 정렬', a.radio === 0 && a.pressed === 'false,false' && a.alert === 0 && a.live === 'polite' && a.align === 'left', a); }
  SV.fail = false;
  { const g = await pg.evaluate(() => new Promise((res) => { const sh = document.getElementById('pc_sheet'), h0 = sh.offsetHeight, hs = []; document.querySelector('#pc_sheet .pc-chip[data-v="y"]').click();
      const t0 = performance.now(); (function f() { hs.push(Math.round(sh.offsetHeight)); if (performance.now() - t0 < 900) requestAnimationFrame(f); else res({ h0, hs, end: !!sh.querySelector('.pc-ok'), h1: sh.offsetHeight, tr: sh.style.transition }); })(); }));
    const mid = g.hs.filter((h) => h > g.h0 + 2 && h < g.h1 - 2).length;
    ok('[PC_END_GROW_1129 ③] 끝 화면으로 바뀔 때 높이가 .22s 로 늘어남(중간 높이 프레임 있음 · 끝나면 인라인 높이 풀림)', g.end && g.h1 > g.h0 && mid >= 2 && !g.tr, { h0: g.h0, h1: g.h1, mid, tr: g.tr }); }
  s = await sheet(pg);
  ok('끝 화면 «이번에 여쭐 것은 여기까지예요» · «확인했어요» 하나', s && s.q === '이번에 여쭐 것은 여기까지예요' && s.end, s);
  await click(pg, '#pc_sheet .pc-ok'); await wait(500); let h = await hub(pg);
  const left = h.top.match(/남은 것 (\d+)개/); const rowsN = h.secs.filter((x) => /지금 남은 것|스튜디오에 보낼 것/.test(x[0])).reduce((a, x) => a + x[1], 0);
  ok('끝 뒤 정리 화면 — 띠 없음 · 맨 위 = 띠 + 줄 · «아직» 질문은 «지금 남은 것» 줄로(카드 줄 밑 회색 줄은 PREP_MAP_B_1213 에서 걷음)', !h.layer && !h.card && left && +left[1] === h.bandN + rowsN && /축가 · 신랑 친구분/.test(h.rowsLeftText), h);
  // 다음 열 때 — 같은 묶음이면 자동으로 열지 않고 «아직» 질문은 띠에서 빠진다
  await click(pg, '[data-prh="close"]'); await wait(500); await click(pg, '#mp_prepHub'); await wait(600); h = await hub(pg);
  ok('같은 묶음 다시 열기 — 질문 창 자동 없음 · 띠 0(«아직»은 줄로)', !h.layer && h.bandN === 0, h);
  // «답하기» — 그 질문 하나 · 끝 화면 없이 닫힘
  await click(pg, '#mp_prepInner [data-prh="pcone"][data-id="p:song:0"]'); await wait(400); s = await sheet(pg);
  ok('«답하기» — 그 질문 하나(점 하나)', s && s.q === '축가, 신랑 친구분께 부탁드렸어요?', s);
  await click(pg, '#pc_sheet .pc-chip[data-v="y"]'); await wait(700); h = await hub(pg);
  ok('«답하기»로 답하면 끝 화면 없이 닫힘 · 챙긴 것으로', !h.layer && h.secs.some((x) => x[0] === '챙긴 것' && x[1] === 3), h);
  // 뒤로가기 한 번 = 질문 창만
  await pg.evaluate(() => { localStorage.removeItem('me_prepchk_ME-PCUI'); }); await click(pg, '[data-prh="close"]'); await wait(500);
  ok('켠 판 — 페이지 오류 0', errs.length === 0, errs); await ctx.close(); }

/* 켠 판 · 뒤로가기 · Esc · PC 1280 */
{ const { ctx, pg, errs } = await page(stOf(), 1280, true);
  await click(pg, '#mp_prepHub'); await wait(600); let s = await sheet(pg);
  ok('PC 1280 — 창 폭 620 · 칩 아래 18 · 넘침 0', s && s.w === 620 && s.chipBelow === 18 && !s.over, s);
  await pg.keyboard.press('1'); await wait(700); s = await sheet(pg);
  ok('키 1 = 첫 칩(B1 → B2)', s && s.q === '축가, 신랑 친구분께 부탁드렸어요?', s);
  await pg.goBack().catch(() => {}); await wait(500); let h = await hub(pg);
  ok('뒤로가기 한 번 = 질문 창만 닫힘(정리 화면은 그대로)', h && !h.layer, h);
  await click(pg, '[data-prh="pcband"]'); await wait(900); s = await sheet(pg);
  await pg.keyboard.press('Escape'); await wait(400); h = await hub(pg);
  ok('띠 «하나씩 보기» → 질문 창 · Esc = 맨 위 한 겹', !!s && h && !h.layer, { s: !!s, h });
  ok('PC — 페이지 오류 0', errs.length === 0, errs); await ctx.close(); }

/* 읽는 분이 없을 때 — 질문 아님 · «정하러 가기» */
{ const { ctx, pg } = await page(stOf({ declTitle: '' }), 390, true);
  await click(pg, '#mp_prepHub'); await wait(600); await pg.keyboard.press('Escape'); await wait(300);
  const t = await pg.evaluate(() => [...document.querySelectorAll('#mp_prepInner [data-go="ritual:declare"]')].map((b) => b.textContent));
  const s = await pg.evaluate(() => [...document.querySelectorAll('#mp_prepInner .pc-bt')].map((b) => b.textContent));
  ok('읽는 분이 없으면 B1 은 «정하러 가기» 줄(질문 아님)', t.indexOf('정하러 가기') > -1 && !/세 가지/.test(s.join('')), { t, s }); await ctx.close(); }

} catch (e) { ok('예외 없이 끝까지', false, String(e).slice(0, 200)); }
await br.close(); srv.close();
if (SELF) { console.log(fail ? `ok   selftest — 켠 판 화면을 뺀 mypage 는 빨강(${fail}건)` : 'FAIL selftest — 켠 판 화면을 빼도 초록(죽은 검사)'); process.exit(fail ? 0 : 1); }
console.log(fail ? `\nPREP_CHECK_UI FAIL ${fail}` : '\nPREP_CHECK_UI OK');
process.exit(fail ? 1 : 0);
