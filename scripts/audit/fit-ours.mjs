#!/usr/bin/env node
/* ★[FITO_1205 2026-12-05 J-1205-06] 우리 예식 맞추기 — 실화면(가짜 서버 · 스위치 끈 판 / 켠 판 window.__FITO_FORCE)
   잰다
     끈 판 — 카드 · 겹 화면 없음(FITO_ON=false 면 한 글자도 안 바뀜)
     켠 판 — 첫 열림(입금완료 · 제작중 · firstOpenAt 없음)에 ⓪ 첫 안내
       질문: 처음엔 아무것도 눌려 있지 않음(BOSS_WAY 1) · 추천 카드엔 «추천» 작은 글 · 안 누르면 «추천대로 할게요» · 누르면 «다음» · 마지막 «다 골랐어요»
       2번 여럿 고르기(checkbox) · 3번 상담 메모 없으면 «추가 비용은 없어요.»만 · 4번 추천 없음 → 고르기 전 «다음» 흐림(aria-disabled) + 눌러도 안 넘어감
       «나중에 정할게요» = 그 칸은 저장 안 함(보낸 answers 에 열쇠 없음) → 요약 «아직 안 정했어요 · 정하기»
       셋팅 줄 = 답한 것만 + «늘» 한 줄 · 저장이 끝나야 ③ · ③ 요약 카드 네 줄
       «나중에 할게요» = skip 저장 · 겹 화면 닫힘 · 마이페이지 «우리 예식 맞추기 · 약 2분» 카드
       PC 1280 — 가운데 한 칸 폭 390 · 바깥 #F5F3EF
     글 — 쓰지 않는 말(작성지 · 설문 · 신청서 · 양식 · 입력 · AI가 맞춰) 0 · 전각 줄표 0
   --shots <폴더> : 장면마다 390 · 1280 캡처
   --selftest : 4번 «다음» 흐림을 빼 버린 판으로 돌려 빨강이 되는지
   종료 코드 0 통과 · 1 실패 · 2 브라우저 없음 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const SELF = process.argv.includes('--selftest');
const SHOTS = (() => { const i = process.argv.indexOf('--shots'); return i > 0 ? process.argv[i + 1] : ''; })();
let fail = 0; const ok = (m, c, d) => { if (!SELF || !c) console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 300)}`); if (!c) fail++; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let FJS = fs.readFileSync(path.join(ROOT, 'assets/fit-ours.js'), 'utf8');
/* 글 검사 — 화면에 나가는 글(따옴표 안)만 */
{ const strs = (FJS.match(/'[^'\n]*'/g) || []).join('\n');
  const bad = ['작성지', '설문', '신청서', '양식', '입력', 'AI가 맞춰'].filter((w) => strs.includes(w));
  ok('쓰지 않는 말 0(작성지 · 설문 · 신청서 · 양식 · 입력 · AI가 맞춰)', bad.length === 0, bad);
  ok('전각 줄표 0', !/—/.test(strs)); }
if (SELF) { const b = FJS.replace("nextBtn.setAttribute('aria-disabled', (none && !hasRec) ? 'true' : 'false');", "nextBtn.setAttribute('aria-disabled', 'false');"); if (b === FJS) { console.log('FAIL selftest — 뺄 줄을 못 찾았다'); process.exit(1); } FJS = b; }

const SIG = ['신청접수', '상담확정', '시착', '상담완료', '계약완료', '입금완료', '제작중', '예식완료', '결과물전달', '후기'];
const stOf = (fit, stage) => ({ ok: true, name: '검사', product: '시그니처', code: 'ME-FITO', stage: stage || '입금완료', stageIndex: 5, stageList: SIG, nextAction: '', contract: { signed: true }, payment: { confirmed: true }, weddingDate: '2027-04-10', result: null, isException: false,
  production: { entered: false, base: {}, tracks: {} }, fit: JSON.parse(JSON.stringify(fit)) });   // 판마다 새 set · now(가짜 서버가 고친다)
const FIT0 = { show: true, firstOpenAt: null, changedAt: null, set: {}, now: {}, memoDigital: '', lockFrom: '' };   // 7-0 서버 모양(getMyState d.fit)

let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright', '/opt/npm-tools/node_modules/playwright', '/opt/node-tools/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
let br = null; if (pw) { for (const o of [{}, { executablePath: '/opt/pw-browsers/chromium' }]) { try { br = await pw.chromium.launch(o); break; } catch {} } }
if (!br) { console.log('못 쟀다 — 브라우저 없음'); process.exit(2); }
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/assets/fit-ours.js') { r.writeHead(200, { 'Content-Type': T['.js'] }); r.end(FJS); return; } const p = path.join(ROOT, u); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const BASE = 'http://127.0.0.1:' + srv.address().port;
const SV = { saves: [], st: null };
async function page(st, vw, on) {
  SV.st = JSON.parse(JSON.stringify(st)); SV.saves = [];
  const ctx = await br.newContext({ viewport: { width: vw, height: vw < 500 ? 844 : 900 }, locale: 'ko-KR', timezoneId: 'Asia/Seoul', reducedMotion: 'no-preference' });
  await ctx.addInitScript("window.__ME_PREVIEW_GUARD_TEST_OFF = true; try{ localStorage.setItem('me_token','TOK'); localStorage.setItem('me_ledtip_v1','o'); }catch(e){}" + (on ? 'window.__FITO_FORCE = true;' : ''));
  await ctx.route('**/*', async (rt) => { const u = rt.request().url();
    if (u.includes('script.google.com') || u.includes('script.googleusercontent.com')) { let p = {}; try { p = JSON.parse(rt.request().postData() || '{}'); } catch {}
      let j = { ok: true };
      if (p.action === 'getMyState') j = SV.st;
      if (p.action === 'saveFit') { SV.saves.push({ fit: p.fit, skip: p.skip }); const f = SV.st.fit; if (!f.firstOpenAt) f.firstOpenAt = '2026-12-05T10:00:00Z'; f.show = false;
        if (!p.skip){ for (const k of Object.keys(p.fit || {})) { f.set[k] = '2026-12-05T10:00:00Z'; f.now[k] = p.fit[k]; } f.changedAt = '2026-12-05T10:00:00Z'; } j = { ok: true, fit: f }; }
      return rt.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(j) }).catch(() => {}); }
    if (u.startsWith(BASE)) return rt.continue(); return rt.fulfill({ status: 200, body: '' }).catch(() => {}); });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => { if (!/ResizeObserver/.test(String(e))) errs.push(String(e).slice(0, 200)); });
  await pg.goto(BASE + '/mypage.html', { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => { const v = document.getElementById('mypageView'); return v && v.classList.contains('show'); }, null, { timeout: 20000 }).catch((e) => { console.log('열리지 않음', errs); throw e; }); await wait(900);
  return { ctx, pg, errs };
}
const scene = (pg) => pg.evaluate(() => { const o = document.querySelector('.fito'); if (!o) return null; const col = o.querySelector('.fito-col'), r = col.getBoundingClientRect(), nb = o.querySelector('[data-go="next"]');
  return { h: (o.querySelector('.fito-h') || {}).textContent || '', help: (o.querySelector('.fito-help') || {}).textContent || '', checked: o.querySelectorAll('.fito-opt[aria-checked="true"]').length, opts: o.querySelectorAll('.fito-opt').length,
    roles: [...o.querySelectorAll('.fito-opt')].map((b) => b.getAttribute('role'))[0] || '', recs: [...o.querySelectorAll('.fito-opt')].filter((b) => b.querySelector('.fito-rec')).map((b) => b.querySelector('.fito-lb').textContent),
    next: nb ? nb.textContent : '', dis: nb ? nb.getAttribute('aria-disabled') : '', rows: [...o.querySelectorAll('.fito-row .t')].map((t) => t.textContent), sum: [...o.querySelectorAll('.fito-li')].map((l) => l.innerText.replace(/\s+/g, ' ')),
    colW: Math.round(r.width), colX: Math.round(r.left), bg: getComputedStyle(o).backgroundColor, over: col.scrollWidth > col.clientWidth + 1,
    /* 마이페이지 공용 클래스(.now 등)와 겹치면 막대 · 셋팅 줄이 상자로 커진다 — 모양을 잰다 */
    barH: Math.max(0, ...[...o.querySelectorAll('.fito-bars i')].map((i) => Math.round(i.getBoundingClientRect().height))), rowBox: [...o.querySelectorAll('.fito-row')].some((l) => parseFloat(getComputedStyle(l).borderTopWidth) > 0 || l.getBoundingClientRect().height > 60) }; });
const click = (pg, sel) => pg.evaluate((s) => { const e = document.querySelector(s); if (e) e.click(); return !!e; }, sel);
const shot = async (pg, name) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, name + '.png') }); };
const optSel = (id) => `.fito-opt[data-o="${id}"]`;

try {
/* 끈 판 */
{ const { ctx, pg, errs } = await page(stOf(Object.assign({}, FIT0)), 390, false);
  const o = await pg.evaluate(() => ({ ov: !!document.querySelector('.fito'), box: (document.getElementById('mp_fitOurs') || {}).style.display, inner: (document.getElementById('mp_fitOurs') || {}).innerHTML }));
  ok('끈 판 — 겹 화면 없음 · 카드 숨김', o && !o.ov && o.box === 'none' && !o.inner, o);
  ok('끈 판 — 페이지 오류 0', errs.length === 0, errs); await ctx.close(); }

for (const vw of [390, 1280]) {
  const { ctx, pg, errs } = await page(stOf(Object.assign({}, FIT0)), vw, true); const tag = vw === 390 ? '폰 390' : 'PC 1280';
  let s = await scene(pg);
  ok(`${tag} 첫 열림 — ⓪ 첫 안내`, s && /두 분 예식에 맞춰/.test(s.h), s);
  if (vw === 1280) ok('PC 1280 — 가운데 한 칸 폭 390 · 바깥 #F5F3EF', s && s.colW === 390 && s.colX === 445 && s.bg === 'rgb(245, 243, 239)', s);
  await shot(pg, `${vw}-0-intro`);
  await click(pg, '[data-go="start"]'); await wait(150); s = await scene(pg);
  ok(`${tag} 1번 — 눌린 것 0 · «추천» = 안내 목소리 · 단추 «추천대로 할게요» · radio`, s && s.checked === 0 && s.recs.join() === '모먼트 에디트 안내 목소리' && s.next === '추천대로 할게요' && s.roles === 'radio' && !s.over, s);
  await shot(pg, `${vw}-1-q1`);
  await click(pg, '[data-go="next"]'); await wait(150); s = await scene(pg);
  ok(`${tag} 2번 — 여럿 고르기(checkbox) · 눌린 것 0 · «추천» 둘`, s && s.roles === 'checkbox' && s.checked === 0 && s.recs.length === 2 && s.next === '추천대로 할게요', s);
  await click(pg, optSel('song')); await wait(80); await click(pg, optSel('speech')); await wait(80); s = await scene(pg);
  ok(`${tag} 2번 — 둘 누르면 둘 다 눌림 · 단추 «다음»`, s && s.checked === 2 && s.next === '다음', s);
  ok(`${tag} 진행 막대 높이 2px(공용 클래스 겹침 없음)`, s && s.barH === 2, s);
  await shot(pg, `${vw}-2-q2`);
  await click(pg, '[data-go="next"]'); await wait(150); s = await scene(pg);
  ok(`${tag} 3번 — 상담 메모 없음 → 설명 «추가 비용은 없어요.»만 · «추천» = 함께해요`, s && s.help === '추가 비용은 없어요.' && s.recs.join() === '함께해요', s);
  await click(pg, '[data-go="later"]'); await wait(150); s = await scene(pg);
  ok(`${tag} 4번 — 추천 없음 · 고르기 전 «다음» 흐림`, s && s.recs.length === 0 && s.next === '다음' && s.dis === 'true', s);
  await click(pg, '[data-go="next"]'); await wait(150); s = await scene(pg);
  ok(`${tag} 4번 — 흐린 «다음»은 눌러도 안 넘어감`, s && /청첩장은/.test(s.h), s);
  await click(pg, optSel('paper')); await wait(80); s = await scene(pg);
  ok(`${tag} 4번 — 고르면 «다 골랐어요»`, s && s.next === '다 골랐어요' && s.dis === 'false', s);
  await shot(pg, `${vw}-3-q4`);
  await click(pg, '[data-go="next"]'); await wait(200); s = await scene(pg);
  ok(`${tag} ② 셋팅 줄 = 답한 것만 + 늘(3줄 · 화면 참석 줄 없음)`, s && s.rows.length === 3 && !s.rowBox && /안내 목소리/.test(s.rows[0]) && /축가 · 축사 순서/.test(s.rows[1]) && /2주 전까지/.test(s.rows[2]), s);
  await wait(1000); await shot(pg, `${vw}-4-setting`);
  await pg.waitForFunction(() => /준비됐어요/.test((document.querySelector('.fito-h') || {}).textContent || ''), null, { timeout: 8000 }).catch(() => {}); s = await scene(pg);
  ok(`${tag} 저장 — 안 정한 칸(화면 참석)은 열쇠 없음`, SV.saves.length === 1 && JSON.stringify(SV.saves[0]) === JSON.stringify({ fit: { mc: '없음', order: ['song', 'free'], invite: 'offline' } }), SV.saves);
  ok(`${tag} ③ 요약 네 줄 · 화면 참석 «아직 안 정했어요 · 정하기»`, s && s.sum.length === 4 && /화면 참석 아직 안 정했어요 정하기/.test(s.sum[2]) && /예식 진행 안내 목소리 바꾸기/.test(s.sum[0]) && /축가 · 축사/.test(s.sum[1]) && /종이만/.test(s.sum[3]), s);
  await shot(pg, `${vw}-5-open`);
  await click(pg, '[data-go="close"]'); await wait(1500);
  const card = await pg.evaluate(() => { const b = document.getElementById('mp_fitOurs'); return b ? { show: b.style.display !== 'none', rows: b.querySelectorAll('.fito-li').length, last: (b.querySelector('.fito-last') || {}).textContent || '', ov: !!document.querySelector('.fito') } : null; });
  ok(`${tag} 마이페이지 요약 카드 네 줄 · «마지막 바꿈: 12월 5일» · 겹 화면 닫힘`, card && card.show && card.rows === 4 && card.last === '마지막 바꿈: 12월 5일' && !card.ov, card);
  if (vw === 390) { await pg.evaluate(() => { const b = document.getElementById('mp_fitOurs'); if (b) b.scrollIntoView({ block: 'center' }); }); await wait(200); await shot(pg, `${vw}-6-card`); }
  ok(`${tag} 페이지 오류 0`, errs.length === 0, errs); await ctx.close();
}

/* 통째로 건너뛰기 */
{ const { ctx, pg, errs } = await page(stOf(Object.assign({}, FIT0), '제작중'), 390, true);
  await click(pg, '[data-go="skip"]'); await wait(1500);
  const o = await pg.evaluate(() => ({ ov: !!document.querySelector('.fito'), start: ((document.querySelector('#mp_fitOurs .fito-start') || {}).textContent || '').replace(/\s+/g, ' ') }));
  ok('«나중에 할게요» — skip 저장 · 겹 화면 닫힘 · «우리 예식 맞추기 · 약 2분» 카드', SV.saves.length === 1 && SV.saves[0].skip === true && JSON.stringify(SV.saves[0].fit) === '{}' && !o.ov && /우리 예식 맞추기\s*약 2분/.test(o.start), { saves: SV.saves, o });
  ok('건너뛰기 — 페이지 오류 0', errs.length === 0, errs); await ctx.close(); }

/* 첫 열림 없음 — 이미 열었던 고객 · 상담 전 고객 */
{ const { ctx, pg } = await page(stOf(Object.assign({}, FIT0, { show: false, firstOpenAt: '2026-12-01T00:00:00Z' })), 390, true);
  ok('firstOpenAt 있음 — 첫 열림 없음', !(await scene(pg))); await ctx.close(); }
{ const { ctx, pg } = await page(stOf(Object.assign({}, FIT0), '상담완료'), 390, true);
  const o = await pg.evaluate(() => ({ ov: !!document.querySelector('.fito'), box: (document.getElementById('mp_fitOurs') || {}).style.display }));
  ok('상담 전(상담완료) — 첫 열림 · 카드 없음', !o.ov && o.box === 'none', o); await ctx.close(); }
{ const st = stOf(Object.assign({}, FIT0)); delete st.fit; const { ctx, pg } = await page(st, 390, true);
  ok('옛 서버(d.fit 없음) — 아무것도 안 그림', !(await scene(pg))); await ctx.close(); }
} finally { await br.close(); srv.close(); }
if (SELF) { console.log(fail ? `selftest 통과 — 깨 본 판에서 ${fail}건 빨강` : 'FAIL selftest — 깨 본 판인데 초록(죽은 검사)'); process.exit(fail ? 0 : 1); }
console.log(fail ? `빨강 ${fail}` : '모두 통과'); process.exit(fail ? 1 : 0);
