#!/usr/bin/env node
/* ★[FAB_TIP_NO_COVER 2026-12-04 부장 · 0-D 확인 B] 오른쪽 아이콘 옆 1회 말풍선(드레스 «드레스·소품·부케 …» · 내 내역)이 본문 줄 단추를 덮지 않는다.
   잰다(가짜 서버 · 제작중 · 드레스 아이콘 켬 · 말풍선 본 적 없음)
     ① 폰 390 — 처음 자리에서 말풍선이 떠 있다면 어떤 단추 · 링크 · 입력칸과도 안 겹친다(옛 판은 «가족 · 친구 스냅» 줄 단추를 덮었다)
     ② PC 1280 — 말풍선이 뜬다(빈 자리) · 안 겹친다
     ③ 떠 있는 동안 단추가 밑으로 오면(스크롤) 바로 걷힌다
     ④ 글은 그대로 «드레스·소품·부케 / 여기서 언제든 다시 살펴보세요»
     ⑤ [FAB_TIP_SEEN_15] «봤음»은 1.5초 넘게 떠 있었을 때만 · 그 전에 단추가 밑에 와 걷히면 그 방문 안에서 다시 뜬다
     ⑥ «내 내역» 첫 안내도 — 390 준비 줄 근처에선 덮지 않고 기다렸다가, 빈 자리로 가면 뜬다 · 1.5초 뒤 «봤음»
     ⑦ [FAB_TIP_NOW_TEXT_1205 R3-1] 입금완료 첫 화면 390 — 말풍선이 NOW 카드 글(제목 · 본문 줄)도 덮지 않는다 · 글이 나중에 채워져도 걷힌다
   MYPAGE=<파일> 로 다른 판(옛 판 깨 보기)을 잴 수 있다 · 종료 0 통과 · 1 실패 · 2 브라우저 없음 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const SELF = false;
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

let MY = fs.readFileSync(process.env.MYPAGE || path.join(ROOT, 'mypage.html'), 'utf8');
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
  await ctx.addInitScript("window.__ME_PREVIEW_GUARD_TEST_OFF = true; try{ localStorage.setItem('me_token','TOK'); " + (on ? '' : "localStorage.removeItem('me_drfabtip_v1');") + " }catch(e){}" + (on ? "try{ localStorage.removeItem('me_ledtip_v1'); localStorage.setItem('me_drfabtip_v1','o'); }catch(e){}" : "try{ localStorage.setItem('me_ledtip_v1','o'); }catch(e){}"));   // on = «내 내역» 첫 안내도 본 적 없음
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
const rowOf = (pg) => pg.evaluate(() => { const b = document.getElementById('mp_prepHub'); if (!b) return null; const t = b.closest('.trk'); return { nm: t.querySelector('.trk-nm').firstChild.textContent.trim(), sub: (document.getElementById('mp_prepSub') || {}).textContent || '', dot: !!t.querySelector('.prh-dot'), w: b.offsetWidth, h: b.offsetHeight, label: b.textContent }; });
const sheet = (pg) => pg.evaluate(() => { const sh = document.getElementById('pc_sheet'); if (!sh) return null; const r = sh.getBoundingClientRect(), ch = sh.querySelector('.pc-chips'), c = ch ? ch.getBoundingClientRect() : null;
  return { q: (sh.querySelector('.pc-q') || {}).textContent || '', h: Math.round(r.height), w: Math.round(r.width), pct: Math.round(r.height / innerHeight * 100), chipTop: c ? Math.round(c.top) : null, chipBelow: c ? Math.round(r.bottom - c.bottom) : null, over: sh.scrollWidth > sh.clientWidth + 1, slot: (document.getElementById('pc_slot') || {}).textContent || '', sel: !!sh.querySelector('.pc-chip.on'), end: !!sh.querySelector('.pc-ok'), prevHidden: sh.querySelector('.pc-prev') ? getComputedStyle(sh.querySelector('.pc-prev')).visibility === 'hidden' : null, inert: (document.getElementById('mp_prepOverlay') || {}).inert === true, focus: (document.activeElement || {}).id || '' }; });
const hub = (pg) => pg.evaluate(() => { const inn = document.getElementById('mp_prepInner'); if (!inn) return null; const bt = inn.querySelector('.pc-bt');
  return { title: (document.getElementById('prh_h') || {}).textContent, top: (document.getElementById('pc_top') || {}).textContent || '', bandN: bt ? +(bt.firstChild.textContent.match(/\d+/) || [0])[0] : 0, secs: [...inn.querySelectorAll('.prh-sec')].map((s) => [(s.querySelector('.prh-st') || {}).textContent, s.querySelectorAll('.prh-row').length]), card: (document.getElementById('mp_prepSub') || {}).textContent || '', rowsLeftText: [...inn.querySelectorAll('.prh-sec')].filter((s) => /지금 남은 것/.test(s.textContent)).map((s) => s.innerText.replace(/\s+/g, ' '))[0] || '', layer: !!document.getElementById('mp_pcLayer') }; });
const click = (pg, sel) => pg.evaluate((s) => { const e = document.querySelector(s); if (e) e.click(); return !!e; }, sel);

const cover = (pg) => pg.evaluate(() => { const t = document.querySelector('.me-fab-tip2'); if (!t || getComputedStyle(t).visibility === 'hidden') return { tip: false };
  const r = t.getBoundingClientRect(), st = t.parentNode, hit = [];
  document.querySelectorAll('button,a[href],[role="button"],input,select,textarea,summary,label').forEach((e) => { if (st.contains(e)) return; const q = e.getBoundingClientRect(); if (!q.width || !q.height) return;
    if (q.right <= r.left || q.left >= r.right || q.bottom <= r.top || q.top >= r.bottom) return; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity < 0.05) return; hit.push((e.textContent || e.id || e.tagName).trim().slice(0, 20)); });
  return { tip: true, text: t.innerText.replace(/\s+/g, ' ').trim(), hit }; });
try {
{ const { ctx, pg, errs } = await page(stOf(), 390, false); let seen = false, bad = null;
  await pg.evaluate(() => { const b = document.getElementById('mp_prepHub'); if (b) b.scrollIntoView({ block: 'center' }); });   // 실측 사진 자리 — 준비 줄 · «가족 · 친구 스냅» 줄이 말풍선 높이에
  for (let k = 0; k < 12; k++) { const c = await cover(pg); if (c.tip) { seen = true; if (c.hit.length) bad = c; } await wait(250); }
  ok('① 폰 390 — 줄 단추가 많은 자리(준비 줄 근처)에서 말풍선이 단추를 덮지 않는다', !bad, bad);
  ok('① 폰 390 — 페이지 오류 0', errs.length === 0, errs); console.log('     (390 처음 자리 말풍선 ' + (seen ? '뜸' : '기다림') + ')'); await ctx.close(); }
{ const { ctx, pg, errs } = await page(stOf(), 1280, false); let c = { tip: false };
  for (let k = 0; k < 20 && !c.tip; k++) { await wait(250); c = await cover(pg); }
  ok('② PC 1280 — 말풍선이 뜬다 · 안 겹친다', c.tip && c.hit.length === 0, c);
  ok('④ 글 그대로', c.text === '드레스·소품·부케 여기서 언제든 다시 살펴보세요', c.text);
  const gone = await pg.evaluate(async () => { const t = document.querySelector('.me-fab-tip2'); if (!t) return 'no-tip'; const r = t.getBoundingClientRect();
    const b = document.createElement('button'); b.textContent = '시험'; b.style.cssText = `position:fixed;left:${r.left + 4}px;top:${r.top + 4}px;width:40px;height:20px;z-index:1`; document.body.appendChild(b);
    window.dispatchEvent(new Event('scroll')); await new Promise((z) => setTimeout(z, 50)); const g = !document.querySelector('.me-fab-tip2'); b.remove(); return g; });
  ok('③ 떠 있는 동안 단추가 밑으로 오면 걷힌다', gone === true, gone);
  ok('② PC 1280 — 페이지 오류 0', errs.length === 0, errs); await ctx.close(); }
{ const { ctx, pg, errs } = await page(stOf(), 1280, false); let c = { tip: false };
  for (let k = 0; k < 20 && !c.tip; k++) { await wait(100); c = await cover(pg); }
  const early = await pg.evaluate(() => localStorage.getItem('me_drfabtip_v1'));
  const r = await pg.evaluate(async () => { const t = document.querySelector('.me-fab-tip2'); if (!t) return 'no-tip'; const q = t.getBoundingClientRect();
    const b = document.createElement('button'); b.id = '__ftc'; b.textContent = '시험'; b.style.cssText = `position:fixed;left:${q.left + 4}px;top:${q.top + 4}px;width:40px;height:20px;z-index:1`; document.body.appendChild(b);
    window.dispatchEvent(new Event('scroll')); await new Promise((z) => setTimeout(z, 1700)); const seen = localStorage.getItem('me_drfabtip_v1'); const gone = !document.querySelector('.me-fab-tip2'); b.remove(); return { seen, gone }; });
  let back = false; for (let k = 0; k < 20 && !back; k++) { await wait(200); back = !!(await pg.$('.me-fab-tip2')); }
  await wait(1700); const late = await pg.evaluate(() => localStorage.getItem('me_drfabtip_v1'));
  ok('⑤ 1.5초 전엔 «봤음» 없음 · 일찍 걷히면 «봤음» 안 적고 다시 뜬다 · 1.5초 넘게 뜨면 적는다 [FAB_TIP_SEEN_15]', c.tip && early === null && r && r.gone && r.seen === null && back && late === 'o', { early, r, back, late });
  ok('⑤ 페이지 오류 0', errs.length === 0, errs); await ctx.close(); }
{ const { ctx, pg, errs } = await page(Object.assign(stOf(), { ledger: { documents: [], payments: [] } }), 390, true); const led = () => pg.evaluate(() => { const t = [...document.querySelectorAll('.me-fab-tip')].find((x) => !x.classList.contains('me-fab-tip2')); if (!t || getComputedStyle(t).visibility === 'hidden') return { tip: false };
    const r = t.getBoundingClientRect(), hit = []; document.querySelectorAll('button,a[href],[role="button"],input,select,textarea,summary,label').forEach((e) => { if (t.parentNode.contains(e)) return; const q = e.getBoundingClientRect(); if (!q.width || !q.height || q.right <= r.left || q.left >= r.right || q.bottom <= r.top || q.top >= r.bottom) return; hit.push((e.textContent || '').trim().slice(0, 16)); }); return { tip: true, hit }; });
  await pg.evaluate(() => { const b = document.getElementById('mp_prepHub'); if (b) b.scrollIntoView({ block: 'center' }); });
  let bad = null; for (let k = 0; k < 8; k++) { const c = await led(); if (c.tip && c.hit.length) bad = c; await wait(250); }
  await pg.evaluate(() => { const t = document.querySelector('.me-fab-tip2'); if (t) t.remove(); window.scrollTo(0, 0); });
  let c = { tip: false }; for (const y of [0, 120, 200, 280, 360]) { await pg.evaluate((yy) => window.scrollTo(0, yy), y); for (let k = 0; k < 12 && !c.tip; k++) { await wait(250); c = await led(); } if (c.tip) break; }   // [FAB_TIP_NOW_TEXT_1205] 맨 위는 NOW 카드 글 자리라 기다릴 수 있다 · 조금 내려 빈 자리
  await wait(1700); const seen = await pg.evaluate(() => localStorage.getItem('me_ledtip_v1'));
  ok('⑥ «내 내역» 첫 안내 — 줄 단추를 안 덮고 기다렸다가 빈 자리에서 뜬다 · 1.5초 뒤 «봤음»', !bad && c.tip && c.hit.length === 0 && seen === 'o', { bad, c, seen });
  ok('⑥ 페이지 오류 0', errs.length === 0, errs); await ctx.close(); }
{ /* ⑦ [FAB_TIP_NOW_TEXT_1205 R3-1] 입금완료 첫 화면 390 — 말풍선이 NOW 카드 글(제목 · 본문 줄)을 덮지 않는다(실사이트 S9: «아래 «예식 준비»…» · «청첩장…» 두 줄을 5초 덮었다) */
  const { ctx, pg, errs } = await page(Object.assign(stOf(), { stage: '입금완료', stageIndex: 5, production: Object.assign(stOf().production, { entered: false }) }), 390, false);
  const nowHit = () => pg.evaluate(() => { const t = document.querySelector('.me-fab-tip2'); const sub = document.getElementById('mp_nowSub'), head = document.getElementById('mp_nowHead');
    const txt = [head, sub].filter((e) => e && e.offsetParent).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).join(' / ');
    if (!t || getComputedStyle(t).visibility === 'hidden') return { tip: false, txt };
    const r = t.getBoundingClientRect(), rg = document.createRange(), hit = [];
    [head, sub].forEach((e) => { if (!e || !e.offsetParent) return; rg.selectNodeContents(e); [...rg.getClientRects()].forEach((q) => { if (!q.width || !q.height) return; if (q.right <= r.left || q.left >= r.right || q.bottom <= r.top || q.top >= r.bottom) return; hit.push(e.id); }); });
    return { tip: true, txt, hit }; });
  let bad = null, c = null; for (let k = 0; k < 24; k++) { c = await nowHit(); if (c.tip && c.hit.length) bad = c; await wait(250); }
  console.log('     (⑦ NOW 글 «' + (c && c.txt || '').slice(0, 60) + '»)');
  ok('⑦ 입금완료 첫 화면 390 — 말풍선이 NOW 카드 글을 덮지 않는다 [FAB_TIP_NOW_TEXT_1205]', !bad && !!(c && c.txt), bad || c);
  ok('⑦ 페이지 오류 0', errs.length === 0, errs); await ctx.close(); }
} catch (e) { ok('예외 없이 끝까지', false, String(e).slice(0, 200)); }
await br.close(); srv.close();
console.log(fail ? `━━ FAB_TIP_COVER 실패 ${fail}` : '━━ FAB_TIP_COVER OK [FAB_TIP_NO_COVER]'); process.exit(fail ? 1 : 0);
