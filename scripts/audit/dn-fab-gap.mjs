// ★[DN_FAB_GAP_1205 부장 12/5 13:02 · R1-1 · #1942 와 같은 뿌리] 성혼 선언 «문구 고르기» 다섯 줄이 떠 있는 상담 단추 자리를 피한다
//   휴대폰(390 · 360)에서 줄(.dn-opt)과 «▶ 들어 보기»(.dn-pl) 오른끝이 오른쪽 아이콘 줄(.me-fab-stack) 탭 상자 왼끝보다 왼쪽에 있다 · 다섯 줄 높이가 같다 · 가로 넘침 없음
//   1280 은 종전 폭 그대로(줄 오른끝 = 글 칸 오른끝) · 레일 자체는 그대로(오른쪽 6px · 46px — [RAIL_LOCKED] 이 검사는 레일을 재기만 한다)
//   스위치(ME_DECL_NAR.ON)가 꺼져 있어도 켠 판으로 잰다(decl-nar.js 를 길에서 켬으로 바꿔 줌)
//   --selftest = 여백 줄(DN_FAB_GAP_1205 의 @media)을 걷어 놓고 이 검사가 빨개지는지 본다(죽은 검사 막기)
//   종료 코드 0 = 통과 · 1 = 실패 · 2 = 재지 못함
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
const SELF = process.argv.includes('--selftest');
const GAP = '@media (max-width:680px){ .dn-opts{padding-right:36px} }';
let HTML = fs.readFileSync(path.join(ROOT, 'order-preview.html'), 'utf8');
if (!HTML.includes(GAP)) { console.log('FAIL 여백 줄이 order-preview.html 에 없다 — ' + GAP); process.exit(1); }
if (SELF) HTML = HTML.replace(GAP, '');
const DN = fs.readFileSync(path.join(ROOT, 'assets/decl-nar.js'), 'utf8').replace(/var ON = (true|false);/, 'var ON = true;');
let fail = 0; const ok = (m, c, d) => { if (!SELF) console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || !d ? '' : ' → ' + d}`); if (!c) fail++; };
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
const br = await pw.chromium.launch(); const wait = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  for (const w of [390, 360, 1280]) {
    const pg = await br.newPage({ viewport: { width: w, height: 844 }, hasTouch: w < 1000 }); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.route('**/*', (rt) => { const u = rt.request().url(); if (u.startsWith('http://127.0.0.1:' + port)) {
      if (/\/order-preview\.html/.test(u)) return rt.fulfill({ status: 200, contentType: 'text/html', body: HTML });
      if (/\/assets\/decl-nar\.js/.test(u)) return rt.fulfill({ status: 200, contentType: 'text/javascript', body: DN }); return rt.continue(); }
      return rt.fulfill({ status: 200, body: '' }); });
    await pg.goto(`http://127.0.0.1:${port}/order-preview.html`, { waitUntil: 'load' }); await wait(800);
    await pg.evaluate(() => { try { _lsToastOff(); } catch (e) {} courseStarted = true; S.course = 'open'; S.on = { welcome: 1, vow: 1, ring: 1, declare: 1, letter: 1, tribute: 1, toast: 1 };
      delete S.declTitle; S.declareWho = ''; S.declHow = 'narr'; S.declPick = 'A'; S.touched = {}; S.tx = {}; S.mkc = {}; S.cueSig = {}; LS.refOpen = {};
      CUST = { groom: '모의하늘', bride: '모의바다', weddingDate: '2027-01-06' }; try { opSync(); } catch (e) {} try { buildSteps(); } catch (e) {}
      for (let i = 0; i < STEPS.length; i++) if (STEPS[i].k === 'listen') { idx = i; render(); } mkGo('declare'); });
    await wait(400);
    const m = await pg.evaluate(() => { const R = (x) => x.getBoundingClientRect(); const st = document.querySelector('.me-fab-stack'), ico = st && st.querySelector('.me-fab-ico');
      const opts = [...document.querySelectorAll('.mk-pg .dn-opt')], box = document.querySelector('.mk-pg .dn-txt');
      return { rail: st ? { l: R(st).left, r: innerWidth - R(st).right, iw: ico ? R(ico).width : 0 } : null, txtR: box ? R(box).right : 0,
        rows: opts.map((o) => ({ r: R(o).right, h: Math.round(R(o).height), pl: R(o.querySelector('.dn-pl')).right })), sw: document.scrollingElement.scrollWidth, cw: document.documentElement.clientWidth }; });
    ok(`${w} 줄 다섯`, m.rows.length === 5, String(m.rows.length));
    ok(`${w} 레일 그대로(오른쪽 ${w < 681 ? 6 : 22}px · 아이콘 ${w < 681 ? 46 : 50}px)`, !!m.rail && Math.round(m.rail.r) === (w < 681 ? 6 : 22) && Math.round(m.rail.iw) === (w < 681 ? 46 : 50), JSON.stringify(m.rail));
    if (!m.rail || m.rows.length !== 5) continue;
    ok(`${w} 다섯 줄 오른끝 ≤ 레일 왼끝(${Math.round(m.rail.l)}) · «▶ 들어 보기» 도`, m.rows.every((x) => x.r <= m.rail.l && x.pl <= m.rail.l), m.rows.map((x) => Math.round(x.r) + '/' + Math.round(x.pl)).join(' '));
    ok(`${w} 다섯 줄 높이 같음(이름 한 줄 · 흔들림 없음)`, new Set(m.rows.map((x) => x.h)).size === 1, m.rows.map((x) => x.h).join(' '));
    if (w > 680) ok(`${w} 줄 폭 종전 그대로(줄 오른끝 = 글 칸 오른끝)`, m.rows.every((x) => Math.abs(x.r - m.txtR) < 1), m.rows[0].r + ' vs ' + m.txtR);
    ok(`${w} 가로 넘침 없음`, m.sw <= m.cw, m.sw + '>' + m.cw);
    ok(`${w} 쪽 오류 없음`, !errs.length, errs.join(' | ').slice(0, 200));
    await pg.close();
  }
} finally { await br.close(); srv.close(); }
if (SELF) { console.log(fail ? `selftest ok — 여백을 걷으니 ${fail}칸 빨강` : 'selftest FAIL — 여백을 걷어도 초록(죽은 검사)'); process.exit(fail ? 0 : 1); }
console.log(fail ? `FAIL ${fail}` : 'PASS dn-fab-gap'); process.exit(fail ? 1 : 0);
