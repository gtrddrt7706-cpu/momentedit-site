// ★[EX_ROW 2026-10-06 사장님 «스튜디오 나레이션 윗쪽 버튼 그대로 써서 예시 글이 나오게 · 다른 곳도 전부 이 형태 · 예시 표시는 한 곳에»] (390 · 1280)
//   ① AI 하객 맞이 = 위쪽 고르기 묶음에 «참고 예시» 칩 줄(어떻게 준비할까요 바로 아래) · 느낌 이름 넷 · 옛 카드 없음
//     ★[EX_CHIP_ON 2026-10-09 사장님 «담백하게로 셋팅되는데 버튼이 안 눌려 있다» → «자동으로 눌린 채로» · «다른 곳들도 똑같이»] 글이 그 예시면 그 칩이 눌린 모양(«담백하게») ·
//     «아직 고르지 않았어요 · 지금 글은 … 예시예요» 덧줄 없음 · 고쳐 써서 어느 예시와도 다르면 아무것도 안 눌림 · 여섯 자리(AI 하객 맞이 · 입장 · 식전 영상 / 스튜디오 안내 · 입장 · 소개 멘트)
//   ② 칩을 누르면 그 칩이 눌리고 아래 글이 바뀐다 · 안내는 칩 줄 아래가 아니라 아래 알림 «예시를 넣었어요 · 고쳐 써도 돼요»(NOTE_TOAST)
//   ③ 스튜디오 입장 = «어떻게 준비할까요»가 먼저 · «입장 멘트»가 아래 / 스튜디오 하객 맞이 = «안내 멘트» 줄(예시라는 말 · 덧말 없음)
//   ④ 서약 = 두 분 글칸(흐름 차례 줄 · [SAY_INLINE_1123]) 위 «참고 예시» 칩 줄 · 처음엔 안 눌림 · 누르면 칸에 들어가고 눌린 모양
//   종료 코드 0 = 통과 · 1 = 실패 · 2 = 재지 못함
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || !d ? '' : ' → ' + d}`); if (!c) fail++; };
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
const br = await pw.chromium.launch(); const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rows = () => [...document.querySelectorAll('.mk-pick .ls-cg')].map((r) => ({ l: r.getAttribute('aria-label'), c: [...r.querySelectorAll('.op-chip')].map((b) => b.textContent.trim()), on: [...r.querySelectorAll('.op-chip[aria-checked="true"]')].map((b) => b.textContent.trim()), n: (r.querySelector('.ls-gnote') || {}).textContent || '' }));
try {
  for (const w of [390, 1280]) {
    const pg = await br.newPage({ viewport: { width: w, height: 900 }, hasTouch: w < 1000 }); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.route('**/*', (rt) => rt.request().url().startsWith('http://127.0.0.1:' + port) ? rt.continue() : rt.fulfill({ status: 200, body: '' }));
    await pg.goto(`http://127.0.0.1:${port}/order-preview.html`, { waitUntil: 'load' }); await wait(700);
    await pg.evaluate(() => { courseStarted = true; S.on = S.on || {}; ['entry', 'prevideo', 'vow'].forEach((k) => { S.on[k] = 1; }); RitualOpen.FEATURE.upLive = true; RitualOpen.FEATURE.voiceClone = true; S.vsAsked = 1; /* [GUEST_VS_FIRST_1130] 하객 맞이 첫 진입 설명 창은 voice-setup 이 잰다 */ window._vc = () => new Promise(() => {}); VC.st = { groom: { ready: true }, bride: { ready: true } }; VC.loading = false; S.touched = { guestVoice: 1, entryVoice: 1, pvVoice: 1 }; S.guestVoice = 'couple'; S.entryVoice = 'couple'; S.pvVoice = 'couple'; S.vfill = { guest: 'ai', entry: 'ai', prevideo: 'ai' }; buildSteps(); for (let i = 0; i < STEPS.length; i++) if (STEPS[i].k === 'listen') { idx = i; render(); } });
    await wait(300); await pg.evaluate(() => mkGo('guest')); await wait(500);
    const a = await pg.evaluate(rows); const ex = a.find((r) => r.l === '참고 예시'), vi = a.findIndex((r) => r.l === '어떻게 준비할까요');
    const want = await pg.evaluate(() => { const L = GUEST_EX.map((x) => x[0]); return (typeof _toneSort === 'function') ? _toneSort(L.map((x, i) => [i, x])).map((c) => c[1]) : L; });   /* ★[R1_POLISH_1130 #2 TONE_ORDER] 칩은 한 차례 표로 그린다 — 기대도 같은 표로(눌린 칩 = 예시 1 «담백하게» 그대로) */
    ok(`${w} ① 하객 맞이(AI) — «어떻게 준비할까요» 바로 아래 «참고 예시» 칩 줄 · 느낌 이름 넷 · 글이 «${want[0]}» 예시라 그 칩이 눌린 모양 · 칩 줄 아래 덧줄 없음(«아직 고르지 않았어요» · «고르면 아래 글이 바뀌어요» 둘 다 · NOTE_TOAST 는 누를 때 아래 알림) · 옛 카드 없음 [EX_CHIP_ON · NOTE_TOAST]`, ex && a.indexOf(ex) === vi + 1 && ex.c.join('|') === want.join('|') && ex.on.join() === (await pg.evaluate(() => GUEST_EX[0][0])) && ex.n === '' && !(await pg.evaluate(() => !!document.querySelector('.mk-rc,.mk-exs'))), JSON.stringify(a));
    const own = await pg.evaluate(() => { const keep = JSON.stringify(S.vtext || {}), kl = JSON.stringify(S.vlines || {}); S.vtext = S.vtext || {}; S.vtext.g0 = '오늘 와 주셔서 정말 고맙습니다. 저희가 직접 쓴 첫 줄이에요.'; if (S.vlines) delete S.vlines[_slVk('g0')]; render();
      const r = [...document.querySelectorAll('.mk-pick .ls-cg')].find((x) => x.getAttribute('aria-label') === '참고 예시'), o = { cur: _guestExCur(), on: r ? r.querySelectorAll('.op-chip[aria-checked="true"]').length : -1, tab: r ? r.querySelectorAll('.op-chip[tabindex="0"]').length : -1 };
      S.vtext = JSON.parse(keep); S.vlines = JSON.parse(kl); render(); return o; });
    ok(`${w} ① 고쳐 써서 어느 예시와도 다르면 아무 칩도 안 눌림 · 키보드 자리는 첫 칩 하나 [EX_CHIP_ON]`, own.cur === -1 && own.on === 0 && own.tab === 1, JSON.stringify(own));
    await pg.click('[data-fk="mkex:guest:1"]'); await wait(400);
    const b = await pg.evaluate(() => ({ r: [...document.querySelectorAll('.mk-pick .ls-cg')].map((r) => ({ l: r.getAttribute('aria-label'), on: [...r.querySelectorAll('.op-chip[aria-checked="true"]')].map((x) => x.textContent.trim()), n: (r.querySelector('.ls-gnote') || {}).textContent || '' })).find((r) => r.l === '참고 예시'), t: _recNeed('g0'), want: GUEST_EX[1][1][0], toast: ((u) => (u && !u.hidden ? u.textContent : ''))(document.getElementById('lsToast')) }));
    ok(`${w} ② 칩 «다정하게» → 눌린 모양 · 아래 글이 그 예시로 · 칩 줄 아래 덧말 없이 아래 알림 «예시를 넣었어요 · 고쳐 써도 돼요» [NOTE_TOAST]`, b.r && b.r.on.join() === '다정하게' && b.t === b.want && b.r.n === '' && b.toast === '예시를 넣었어요 · 고쳐 써도 돼요', JSON.stringify(b));
    await pg.evaluate(() => { S.vfill = {}; S.entryVoice = 'nar'; S.guestVoice = 'nar'; buildSteps(); mkGo('entry'); }); await wait(400);
    const c = await pg.evaluate(rows);
    const ent = c.find((r) => r.l === '입장 멘트'), entWant = await pg.evaluate(() => ENTRY[S.entry].d);
    ok(`${w} ③ 스튜디오 입장 — «어떻게 준비할까요»가 먼저 · «입장 멘트»가 아래 · 아래 나레이션 멘트(«${entWant}»)가 눌린 모양 [EX_CHIP_ON]`, c.findIndex((r) => r.l === '어떻게 준비할까요') === 0 && c.findIndex((r) => r.l === '입장 멘트') === 1 && ent && ent.on.join() === entWant, JSON.stringify(c));
    await pg.evaluate(() => mkGo('guest')); await wait(400);
    const d = await pg.evaluate(rows); const nar = d.find((r) => r.l === '안내 멘트');
    const narWant = await pg.evaluate(() => GUEST_EX[+S.guestEx || 0][0]);
    ok(`${w} ③ 스튜디오 하객 맞이 — «안내 멘트» 칩 줄 · «참고 예시» 없음 · 덧말 없음 · 고른 멘트(«${narWant}»)가 눌린 모양(입장 멘트와 같게 · EX_CHIP_ON)`, nar && nar.c.length === 4 && !d.some((r) => r.l === '참고 예시') && !/아직 고르지 않았어요/.test(nar.n) && nar.on.join() === narWant, JSON.stringify(d));
    await pg.evaluate(() => { S.tx = {}; mkGo('vow'); }); await wait(400);
    const e = await pg.evaluate(() => { const g = document.querySelector('.mk-ref [role=radiogroup][aria-label="참고 예시"]'), say = document.querySelector('.mk-flowsec .mk-flow li.mk-sayli');   /* ★[SAY_INLINE_1123 2026-11-23] 옛 «두 분이 할 말» 머리(h4) → 흐름 차례 줄(li.mk-sayli) · 칩 줄은 그 위(흐름 위) */ return { has: !!g, chips: g ? g.querySelectorAll('.op-chip').length : 0, on: g ? g.querySelectorAll('.op-chip[aria-checked="true"]').length : -1, below: !!(g && say && (g.compareDocumentPosition(say) & 4)) }; });
    ok(`${w} ④ 서약 — 두 분 글칸(흐름 차례 줄) 위 «참고 예시» 칩 줄 넷 · 처음엔 안 눌림`, e.has && e.chips === 4 && e.on === 0 && e.below, JSON.stringify(e));
    await pg.click('[data-fk="mkrc:vow:1"]'); await wait(400);
    const f = await pg.evaluate(() => ({ on: (document.querySelector('.mk-ref .op-chip[aria-checked="true"]') || {}).dataset?.fk || '', g: String((S.tx || {})['vow.g'] || '').length }));
    ok(`${w} ④ 서약 칩 → 칸에 들어가고 그 칩이 눌린 모양`, f.on === 'mkrc:vow:1' && f.g > 10, JSON.stringify(f));
    const hs = await pg.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    ok(`${w} 가로 넘침 없음 · 화면 오류 없음`, !hs && !errs.length, errs.slice(0, 2).join(' | '));
    await pg.close();
  }
} catch (e) { console.log('FAIL 예외', e && e.message); fail++; }
finally { await br.close(); srv.close(); }
console.log(fail ? `\nEX ROW FAIL ${fail}` : '\nEX ROW OK'); process.exit(fail ? 1 : 0);
