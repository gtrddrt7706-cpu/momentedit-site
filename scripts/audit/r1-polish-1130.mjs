#!/usr/bin/env node
/* ★★[R1_POLISH_1130 2026-11-30 J-1129-198 · 디자인 점검 1라운드 작은 고침] 식순 짓기 화면 — 실렌더로 잰다(390 · 1280)
   ① #2 TONE_ORDER — 멘트 말투 칩(«○○ 멘트» · 참고 예시 · 소개 · 입장 멘트)이 모든 순간에서 같은 차례(order-preview TONE_ORDER 한 표) ·
      눌린 칩(«○○ 멘트» 줄)은 엔진이 정한 기본 그대로(narExOf → 이름 · 정석 하객 맞이 «힘차게» 등) · 칩 이름이 표 밖이면(서는 분 …) 재지 않는다 · 표에 없는 말투 이름이 생기면 빨강
   ② #8 PUB_NOTE_ONCE — 공개 미리보기 «마이페이지에서 들어 볼 수 있어요» · «음악은 마이페이지에서 …»가 모든 순간을 통틀어 한 번(첫 음악 칸 = 하객 맞이)
   ③ #6 ONE_COUNT · #5 LEFT_WORD — 순간을 다 지나 «본식 뒤»에서 위 알약 «남은 n»(옛 «빠뜨린») = 한눈에 보기 «남은 할 일 n가지» = 완성 «남은 할 일 n가지»
   ④ #7 GO_VERB — 한눈에 보기 할 일 단추에 «이동하기» 없음 · «채우기» / «고치기»(+ 부모님께 «글 복사하기»)뿐
   ⑤ #1 SCENE_SHADE — 장면 그림(.lv)에 아래쪽 그라데이션(::after · 누르기 안 막음) · 그림 없는 칸(.lv.none)은 없음
   코스 넷(정석 · 기록 · 가족 · 간결) · R1_ROOT=<다른 사이트 뿌리>(깨 보기 · main 판이면 ②~⑤ 가 빨강) · 종료 코드 0 통과 · 1 실패 · 2 재지 못함 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = process.env.R1_ROOT ? path.resolve(process.env.R1_ROOT) : path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 700)}`); if (!c) fail++; };
let pw = null; for (const p of ['playwright', path.join(process.env.NODE_PATH || '', 'playwright'), '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT)) { r.writeHead(403); r.end(); return; }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((res) => srv.listen(0, '127.0.0.1', res));
const BASE = `http://127.0.0.1:${srv.address().port}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await pw.chromium.launch();
for (const W of [390, 1280]) for (const EX of ['standard', 'record', 'family', 'brief']) {
  const ctx = await b.newContext({ viewport: { width: W, height: W === 390 ? 844 : 900 } }); const pg = await ctx.newPage(); const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route('**/*', (rt) => rt.request().url().startsWith(BASE) ? rt.continue() : rt.fulfill({ status: 200, body: '' }));
  await pg.goto(`${BASE}/order-preview.html`, { waitUntil: 'load' }); await wait(1000);
  await pg.evaluate(async (EX) => { opGoStep('pick'); await new Promise((r) => setTimeout(r, 300)); opEx(EX); await new Promise((r) => setTimeout(r, 300)); opGoStep('listen'); await new Promise((r) => setTimeout(r, 700)); }, EX);
  const ps = await pg.evaluate(() => _mkPages());
  const bad = [], unknown = [], pressBad = [], notes = []; let after = null, shade = null, songSend = null, guestRows = null;
  for (const k of ps) {
    const r = await pg.evaluate(async (k) => { _mkGoNow(k); await new Promise((r) => setTimeout(r, 300));
      const vis = (e) => e && e.offsetParent !== null, q = (s) => [...document.querySelectorAll(s)].filter(vis);
      const ORD = (typeof TONE_ORDER !== 'undefined') ? TONE_ORDER : null, R = RitualOpen;
      const rows = q('.ls-cg[role=radiogroup]').map((g) => ({ l: g.getAttribute('aria-label'), c: [...g.querySelectorAll('.op-chip')].map((x) => ({ t: x.textContent.trim().split(' · ')[0], on: x.getAttribute('aria-checked') === 'true' })) }));
      /* 이 순간에 서는 «○○ 멘트»(NAR_EX) 줄 — 눌린 이름이 엔진 기본(narExOf)과 같은가 */
      const nar = R.NAR_EX ? R.narExKeys().filter((ek) => (R.NAR_EX[ek].at || ek) === k && R.narExList(S, ek).length > 1).map((ek) => ({ l: R.NAR_EX[ek].lab, want: R.narExNames(S, ek)[R.narExOf(S, ek)] })) : [];
      const pillT = ((document.querySelector('#mkStat .mk-left') || {}).textContent || ''), pill = pillT.match(/(\d+)/);
      const lv = q('.lv').filter((e) => !e.classList.contains('none') && !e.classList.contains('mini') && !e.classList.contains('art'))[0], cs = lv ? getComputedStyle(lv, '::after') : null;
      return { k, rows, nar, ord: ORD, notes: q('.bed-note').length + q('.bed-pub').length, pill: pill ? +pill[1] : 0, pillT, todo: _mkTodoN(), send: q('.mk-vsend').map((e) => ({ p: (e.querySelector('p') || {}).textContent || '', b: [...e.querySelectorAll('.rowbtn')].map((x) => x.textContent.trim()) })),
        vb: k === '_sum' ? q('.mk-vb').map((x) => x.textContent.trim()) : null,
        shade: cs ? { bg: cs.backgroundImage, pe: cs.pointerEvents, ct: cs.content } : null }; }, k);
    const TONES = r.ord || [];
    for (const row of r.rows) {
      const names = row.c.map((c) => c.t);
      const allTone = names.length > 1 && names.every((n) => /하게$|게$/.test(n) && n.length <= 6);
      if (!allTone) continue;
      names.forEach((n) => { if (TONES.indexOf(n) < 0) unknown.push(k + ':' + n); });
      const idx = names.map((n) => TONES.indexOf(n));
      if (!idx.every((v, i) => i === 0 || v > idx[i - 1])) bad.push(`${k} ${row.l}: ${names.join('/')}`);
    }
    for (const n of r.nar) { const row = r.rows.find((x) => x.l === n.l); const on = row && row.c.find((c) => c.on); if (!row || !on || on.t !== n.want) pressBad.push(`${k} ${n.l}: 눌림 ${on ? on.t : '-'} · 기본 ${n.want}`); }
    if (r.notes) notes.push(`${k}×${r.notes}`);
    if (k === '_after') after = r; if (k === '_sum') after = Object.assign({}, after, { sumTodo: r.todo, vb: r.vb, sumSend: r.send });
    if (k === 'song') songSend = r.send; if (k === 'guest') guestRows = r.rows;
    if (r.shade && !shade) shade = r.shade;
  }
  const tag = `${W} ${EX}`;
  ok(`${tag} ① #2 멘트 말투 칩이 모든 순간에서 TONE_ORDER 차례`, bad.length === 0 && unknown.length === 0, { bad, unknown });
  ok(`${tag} ① #2 눌린 칩 = 엔진 기본 그대로(차례만 바꿨다)`, pressBad.length === 0, pressBad);
  ok(`${tag} ② #8 «마이페이지에서 들어 볼 수 있어요»는 첫 음악 칸(하객 맞이) 한 곳에 한 번`, notes.length === 1 && notes[0] === 'guest×1', notes);
  const doneN = await pg.evaluate(async () => { opGoStep('done'); await new Promise((r) => setTimeout(r, 700)); const t = [...document.querySelectorAll('.mk-todo-n')].filter((e) => e.offsetParent).map((e) => e.textContent).join(' '); const m = t.match(/남은 할 일 (\d+)가지/); return m ? +m[1] : 0; });
  ok(`${tag} ③ #6 본식 뒤 알약 = 한눈에 보기 남은 할 일 = 완성 남은 할 일(같은 셈)`, after && after.pill >= 1 && after.pill === after.sumTodo && after.sumTodo === doneN, { pill: after && after.pill, sum: after && after.sumTodo, done: doneN });
  ok(`${tag} ④ #7 한눈에 보기 단추 — «이동하기» 없음 · «채우기 / 고치기 / 글 복사하기»뿐`, after && after.vb && after.vb.length >= 2 && after.vb.every((t) => /^(채우기|고치기|글 복사하기)$/.test(t)), after && after.vb);
  ok(`${tag} ⑥ #5 알약 낱말 «남은 n»(«빠뜨린» 없음)`, after && /남은 \d/.test(after.pillT) && !/빠뜨린/.test(after.pillT), after && after.pillT);
  { const g = (guestRows || []).find((x) => x.l === '예식 시작 안내'), on = g && g.c.find((c) => c.on); const want = EX === 'family' ? '격식 있게' : '담백하게';
    ok(`${tag} ⑦ #3 하객 맞이 «예식 시작 안내» 처음 말투 = ${want}(가족은 예시가 정한 값)`, on && on.t === want, g); }
  if (EX === 'standard' || EX === 'family') { const WANT = '반주 파일과 곡 이름 · 부르는 분은 마이페이지 준비할 것에서 올려 주세요 · 예식 3일 전까지',   /* 화면 글은 «» 를 걷어 낸다(집 규칙) · 축가가 담긴 코스만 */ one = (L) => L && L.length === 1 && L[0].p.replace(/\s+/g, ' ') === WANT &&   /* 숫자 붙이기(«예식 3일 전까지» 사이 nbsp)는 집 규칙 */ L[0].b.join('|') === '준비할 것에서 올리기';
    ok(`${tag} ⑧ #10 축가 «보낼 것» — 한 줄 + 단추 하나(카톡 · 메일 없음) · 축가 쪽 · 한눈에 보기 둘 다`, one(songSend) && one(after && after.sumSend), { songSend, sum: after && after.sumSend }); }
  ok(`${tag} ⑤ #1 장면 그림 아래 그라데이션(누르기 안 막음)`, shade && /linear-gradient/.test(shade.bg) && shade.pe === 'none', shade);
  ok(`${tag} pageerror 0`, errs.length === 0, errs);
  await ctx.close();
}
/* ⑦ #3 직접 고르기(예시 없음) — 처음 담백하게 · «힘차게»를 누르면 값을 지워 힘차게 · ⑧ #10 마이페이지 안 · 준비 체크 스위치가 켜지면 «준비 체크» */
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const pg = await ctx.newPage();
  await pg.route('**/*', (rt) => rt.request().url().startsWith(BASE) ? rt.continue() : rt.fulfill({ status: 200, body: '' }));
  await pg.goto(`${BASE}/order-preview.html`, { waitUntil: 'load' }); await wait(1000);
  const r = await pg.evaluate(async () => { opGoStep('pick'); await new Promise((r) => setTimeout(r, 300)); opGoStep('listen'); await new Promise((r) => setTimeout(r, 600)); _mkGoNow('guest'); await new Promise((r) => setTimeout(r, 400));
    const on = () => { const g = [...document.querySelectorAll('.ls-cg[role=radiogroup]')].find((x) => x.getAttribute('aria-label') === '예식 시작 안내'); const c = g && g.querySelector('[aria-checked="true"]'); return c ? c.textContent.trim() : ''; };
    const a = on(); mkNarEx('open', 0); await new Promise((r) => setTimeout(r, 400)); const b = on(), v = (S.narEx || {}).open; return { a, b, v: v === undefined ? 'none' : v }; });
  ok('⑦ #3 직접 고르기 — 처음 «담백하게» · «힘차게»를 누르면 값을 지워 힘차게(엔진 뜻 그대로)', r.a === '담백하게' && r.b === '힘차게' && r.v === 'none', r); await ctx.close(); }
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const pg = await ctx.newPage();
  await pg.route('**/*', (rt) => rt.request().url().startsWith(BASE) ? rt.continue() : rt.fulfill({ status: 200, body: '' }));
  await pg.goto(`${BASE}/order-preview.html?embed=1`, { waitUntil: 'load' }); await wait(1200);
  const r = await pg.evaluate(async () => { if (typeof EMBED === 'undefined' || !EMBED) return { embed: false };
    R0: { opGoStep('pick'); await new Promise((r) => setTimeout(r, 300)); opEx('standard'); await new Promise((r) => setTimeout(r, 300)); opGoStep('listen'); await new Promise((r) => setTimeout(r, 600)); }
    const get = async () => { _mkGoNow('song'); await new Promise((r) => setTimeout(r, 400)); const e = document.querySelector('.mk-vsend'); return e ? { p: e.querySelector('p').textContent, b: e.querySelector('.rowbtn').textContent, tag: e.querySelector('.rowbtn').tagName } : null; };
    const off = await get(); window._pcOn = function () { return true; }; render(); const on = await get(); delete window._pcOn; return { embed: true, off, on }; });
  ok('⑧ #10 마이페이지 안 — 꺼짐 «준비할 것에서 올리기»(단추 · 저장하고 그 화면) · 준비 체크 스위치 켜짐 «준비 체크에서 올리기»', r.embed && r.off && r.off.b === '준비할 것에서 올리기' && r.off.tag === 'BUTTON' && r.on && r.on.b === '준비 체크에서 올리기' && /마이페이지 준비 체크에서/.test(r.on.p), r); await ctx.close(); }
/* ⑤ 그림 없는 칸 — .lv.none 에는 그라데이션이 없다(글 칸) */
{ const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const pg = await ctx.newPage();
  await pg.route('**/*', (rt) => rt.request().url().startsWith(BASE) ? rt.continue() : rt.fulfill({ status: 200, body: '' }));
  await pg.goto(`${BASE}/order-preview.html`, { waitUntil: 'load' }); await wait(800);
  const c = await pg.evaluate(() => { const d = document.createElement('div'); d.className = 'lv none'; document.body.appendChild(d); const s = getComputedStyle(d, '::after'); return { bg: s.backgroundImage, ct: s.content }; });
  ok('⑤ #1 그림 없는 칸(.lv.none)은 그라데이션 없음', !/linear-gradient/.test(c.bg), c); await ctx.close(); }
await b.close(); srv.close();
console.log(fail ? `FAIL ${fail}` : 'ok r1-polish-1130 전부 통과');
process.exit(fail ? 1 : 0);
