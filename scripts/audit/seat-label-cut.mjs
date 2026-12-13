// ★[SIDE_VIEW_1130 2026-11-30 부장 J-1129-99 돌려보내기 2회] 하객 좌석 그림 — «잘리거나 흐림에 걸린 이름표 0»을 처음 화면 · 확대 화면 둘 다 잰다.
//   이름표를 펴느라(fitNames · NAME_FIT_1129) 그림이 넓어지자 390 확대 화면 오른쪽 끝 이름표가 화면 가장자리 · 흐림(34px)에 걸려 «김민수…»처럼 흐리게 잘렸다.
//   잰다: 그림 칸([data-gmap])의 실제 mask-image(계산된 값)를 읽어 이름표 왼쪽 끝 ~ 오른쪽 끝의 불투명도를 1px 마다 본다.
//     · 다 보임(불투명 0.98 이상) = 통과 · 다 가려짐(0.02 아래 · 다른 쪽 묶음) = 안 보이는 것이라 통과 · 그 사이 = «흐림에 걸림» · 칸 가장자리를 넘음 = «잘림»
//     · 한눈 그림(smap-ov)의 점(글자 크기 0)은 이름표가 아니다(«누르면 크게 보여요») — 점은 화면 안에 다 들어와야 한다
//   화면: seat 전체 공개(실제 순서 · navigator.webdriver 끔: 처음 한눈 그림 → 좌측 누름 → «우측 테이블 ›» 알약 → 우측 누름 / 검사 브라우저 확대 시작)
//         · seat «내 자리만»(좌 · 우 자리) · guide 전체 공개 · guide «내 자리»(좌 · 우) × 평소 이름 · 최악 이름(긴 이름 · 영문 · 이모지 · 일본어) × 폭 360 · 390 · 1280
//   SLC_ROOT=<다른 폴더> 로 옛 판을 재면 빨강이어야 한다(죽은 검사 확인). 종료 코드 0 = 통과 · 1 = 실패 · 2 = 재지 못함
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = process.env.SLC_ROOT || path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { try { pw = require(path.join(require('node:child_process').execSync('npm root -g').toString().trim(), 'playwright')); } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || !d ? '' : ' → ' + d}`); if (!c) fail++; };
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.ico': 'image/x-icon' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (/^\/g\/[A-Za-z0-9_-]+\/?$/.test(u)) u = '/guide.html';
  const p = path.join(ROOT, u); if (!p.startsWith(ROOT)) { r.writeHead(404); return r.end(); }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const BASE = 'http://127.0.0.1:' + srv.address().port;
const br = await pw.chromium.launch(); const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const COUPLE = { groom: '김도현', bride: '정하윤', date: '2027-10-23' };
const PLAN = [['L', 5], ['L', 3], ['L', 3], ['L', 5], ['R', 4], ['R', 4], ['R', 3], ['R', 3], ['R', 5]];   // assets/seat-plan.js COUNTS 와 한 벌
const NM = {   // 이름은 가명 · 평소 = 세 · 네 글자 35자리
  normal: '김민수 김민수진 이서준 박지민 최유나 한여섯 오일 유이 윤삼 장사 남궁민수 신육 강가 조나 제갈하윤 정다섯 임하늘 박민준 이민호 최서윤 정다은 강민지 조현우 윤서진 장하은 이도윤 박서준 최민서 정하준 한예린 오지후 윤하늘 장서연 이준호 김민지'.split(' '),
};
// 최악 = 2026-11-29 하객 화면 점검(docs operations/점검/하객화면_최악데이터_1129.md)과 같은 판 — 옛 4테이블 꼴 그대로(화면이 확정 배치 9테이블로 옮겨 그린다)
const WORST = [{ name: '', side: 'L', seats: ['김민수', '김민수진', '남궁민수', '제갈크리스티나', '남궁 알렉산드라', 'Bartholomew Fitzgerald'] }, { name: '', side: 'R', seats: ['오일', '유이', '', '', '', ''] },
  { name: '', side: 'L', seats: ['이', 'Jo', '佐藤 花子', '🎉박지민', '', ''] }, { name: '', side: 'R', seats: ['', '', '', '', '', ''] }];
const tablesOf = (k) => { if (k === 'worst') return WORST; let i = 0; const ns = NM[k]; return PLAN.map(([side, n], t) => ({ name: t === 4 ? '신부 대학 동기' : '', side, seats: Array.from({ length: n }, () => ns[(i++) % ns.length]) })); };
const room = PLAN.map(([side, n], i) => ({ no: i + 1, label: '', side, occ: Array(n).fill(1) }));

async function open(url, w, gas, real) {
  const ctx = await br.newContext({ viewport: { width: w, height: 900 } });
  await ctx.addInitScript('window.__ME_PREVIEW_GUARD_TEST_OFF = true;' + (real ? 'Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false });' : ''));
  await ctx.route('**/*', async (rt) => { const u = rt.request().url();
    if (u.includes('script.google.com')) { let b = {}; try { b = JSON.parse(rt.request().postData() || '{}'); } catch {}
      return rt.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' }, body: JSON.stringify(await gas(b.action || '', b)) }); }
    if (u.startsWith(BASE)) return rt.continue();
    return rt.fulfill({ status: 200, body: '' }); });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(BASE + url, { waitUntil: 'load' });
  return { ctx, page, errs };
}

// 보이는 그림 칸마다 — 이름표 하나하나의 «잘림 · 흐림»을 센다
const CUT = `(() => {
  const out = { n: 0, dots: 0, cut: [], fade: [], dotOut: [], maps: 0 };
  const parse = (mi, W) => {   // 계산된 linear-gradient(to right, ...) → [[x, a], ...] · 없으면 null(다 보임)
    if (!mi || mi === 'none') return null;
    const m = mi.match(/linear-gradient\\((.*)\\)\\s*$/); if (!m) return null;
    const parts = []; let d = 0, cur = '';
    for (const ch of m[1]) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { parts.push(cur.trim()); cur = ''; } else cur += ch; } parts.push(cur.trim());
    if (/^to /.test(parts[0])) parts.shift();
    const pos = (s) => { s = (s || '').trim(); let r;
      if ((r = s.match(/^(-?[\\d.]+)px$/))) return +r[1]; if ((r = s.match(/^(-?[\\d.]+)%$/))) return W * r[1] / 100;
      if ((r = s.match(/^calc\\((-?[\\d.]+)% ([-+]) (-?[\\d.]+)px\\)$/))) return W * r[1] / 100 + (r[2] === '-' ? -1 : 1) * r[3]; return NaN; };
    const st = parts.map((p) => { const c = p.match(/^(rgba?\\([^)]*\\)|transparent|#[0-9a-f]+|black)\\s*(.*)$/i); if (!c) return null;
      let a = 1; const cc = c[1].toLowerCase(); if (cc === 'transparent') a = 0; else { const v = cc.match(/rgba\\(([^)]*)\\)/); if (v) a = +v[1].split(',')[3]; }
      return [c[2] ? pos(c[2]) : NaN, a]; }).filter(Boolean);
    st.forEach((s, i) => { if (isNaN(s[0])) s[0] = i === 0 ? 0 : i === st.length - 1 ? W : st[i - 1][0]; if (i && s[0] < st[i - 1][0]) s[0] = st[i - 1][0]; });
    return st;
  };
  const alpha = (st, x) => { if (!st) return 1; if (x <= st[0][0]) return st[0][1]; for (let i = 1; i < st.length; i++) if (x <= st[i][0]) { const [x0, a0] = st[i - 1], [x1, a1] = st[i]; return x1 === x0 ? a1 : a0 + (a1 - a0) * (x - x0) / (x1 - x0); } return st[st.length - 1][1]; };
  const txt = (e) => (e.textContent || '').trim().slice(0, 16);
  document.querySelectorAll('[data-gmap]').forEach((sc) => {
    const r0 = sc.getBoundingClientRect(); if (!r0.width || !sc.querySelector('.smap')) return; out.maps++;
    const cs = getComputedStyle(sc), st = parse(cs.maskImage || cs.webkitMaskImage, r0.width);
    const vl = sc.clientLeft, vr = sc.clientLeft + sc.clientWidth;   // 칸 안 보이는 폭(테두리 안)
    sc.querySelectorAll('.smap-s > .seat, .smap-s > .gr-nm, .smap-s > .gr-me, .smap-s > .gr-dot').forEach((e) => {
      const b = e.getBoundingClientRect(); if (!b.width) return;
      const L = b.left - r0.left, R = b.right - r0.left, dot = parseFloat(getComputedStyle(e).fontSize) === 0;
      if (e.classList.contains('gr-dot')) return;   // guide «내 자리»의 남의 자리 점(이름 없음)은 이름표가 아니다
      if (R <= vl + 0.5 || L >= vr - 0.5) return;   // 칸 밖(밀어야 보이는 쪽) — 보이지 않는다
      let lo = 1, hi = 0; for (let x = Math.max(L, vl); x <= Math.min(R, vr); x += 1) { const a = alpha(st, x); lo = Math.min(lo, a); hi = Math.max(hi, a); }
      if (dot) { out.dots++; if (L < vl - 0.5 || R > vr + 0.5 || lo < 0.98) out.dotOut.push(Math.round(L) + '~' + Math.round(R)); return; }
      if (hi < 0.02) return;   // 다 가려짐(다른 쪽 묶음) — 보이지 않는다
      out.n++;
      if (L < vl - 0.5 || R > vr + 0.5) out.cut.push(txt(e) + ' ' + Math.round(L) + '~' + Math.round(R) + '/' + Math.round(vr));
      else if (lo < 0.98) out.fade.push(txt(e) + ' 흐림 ' + lo.toFixed(2));
    });
  });
  out.pageSW = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  return out;
})()`;
const sum = {}; const add = (k, m, tag) => { const s = sum[k] = sum[k] || { n: 0, dots: 0, bad: 0, ex: '', shots: 0 }; s.shots++; s.n += m.n; s.dots += m.dots;
  const b = m.cut.length + m.fade.length + m.dotOut.length + (m.pageSW > 0 ? 1 : 0) + (m.maps ? 0 : 1); if (b) { s.bad += b; s.ex = s.ex || tag + ' ' + JSON.stringify({ cut: m.cut.slice(0, 3), fade: m.fade.slice(0, 3), dotOut: m.dotOut.slice(0, 2), pageSW: m.pageSW, maps: m.maps }); } };
const settle = async (p) => { await p.evaluate(() => document.fonts && document.fonts.ready); await wait(150); };
const clickMap = async (p, fx, fy) => { const r = await p.evaluate(() => { const m = document.querySelector('[data-gmap] .smap').getBoundingClientRect(); return { x: m.left, y: m.top, w: m.width, h: m.height }; });
  await p.evaluate((y) => window.scrollTo(0, y), 0); const r2 = await p.evaluate(() => { const m = document.querySelector('[data-gmap] .smap'); m.scrollIntoView({ block: 'center' }); const b = m.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; });
  await p.mouse.click(r2.x + r2.w * fx, r2.y + r2.h * fy); await wait(450); await settle(p); return r; };

try {
  for (const k of ['normal', 'worst']) for (const w of [360, 390, 1280]) {
    const tables = tablesOf(k);
    // ── seat 전체 공개 · 실제 순서(처음 한눈 그림 → 누름 → 알약)
    { const s = await open('/seat.html?t=T1234567890ab', w, async (a) => (a === 'seatView' ? { ok: true, seat: { ...COUPLE, tables } } : { ok: true }), true);
      await s.page.waitForSelector('.smap .smap-t', { timeout: 8000 }).catch(() => {}); await settle(s.page);
      add('처음 화면 · seat 전체 공개', await s.page.evaluate(CUT), `${k}@${w}`);
      const ov = await s.page.evaluate(() => document.querySelector('[data-gmap]').classList.contains('smap-ov'));
      if (ov) {
        await clickMap(s.page, 0.25, 0.3); add('확대 화면 · seat 좌측 누름', await s.page.evaluate(CUT), `${k}@${w}`);
        const pill = await s.page.$('.smap-cue.r:not([hidden])');
        if (pill) { await pill.click(); await wait(900); await settle(s.page); add('확대 화면 · seat «우측 테이블 ›»', await s.page.evaluate(CUT), `${k}@${w}`); }
        await s.page.click('.smap-cue.b'); await wait(300); await clickMap(s.page, 0.75, 0.3); add('확대 화면 · seat 우측 누름', await s.page.evaluate(CUT), `${k}@${w}`);
      }
      ok(`pageerror 0 (seat 실제 순서 ${k}@${w})`, !s.errs.length, (s.errs[0] || '').slice(0, 120)); await s.ctx.close(); }
    // ── seat 전체 공개 · 검사 브라우저(확대로 시작)
    { const s = await open('/seat.html?t=T1234567890ab', w, async (a) => (a === 'seatView' ? { ok: true, seat: { ...COUPLE, tables } } : { ok: true }), false);
      await s.page.waitForSelector('.smap .smap-t', { timeout: 8000 }).catch(() => {}); await settle(s.page);
      add('확대 화면 · seat 확대로 시작', await s.page.evaluate(CUT), `${k}@${w}`); await s.ctx.close(); }
    // ── seat «내 자리만» · guide «내 자리» — 좌 · 우 자리
    for (const [pg, url, fn, gas] of [
      ['seat', '/seat.html?t=T1234567890ab', 'mineRoomHtml', async (a, b) => (a === 'seatView' && !b.q ? { ok: false, mineOnly: true, seat: COUPLE } : { ok: true, mineOnly: true, hits: [] })],
      ['guide', '/guide.html?g=t_real_1', 'seatRoomHtml', async (a) => (a === 'guideView' ? { ok: true, guide: { ...COUPLE, seatToken: 'stok', seatFull: false, dining: { on: false }, photoShare: '' } } : { ok: true, mineOnly: true, hits: [] })]]) {
      const s = await open(url, w, gas, true); await s.page.waitForSelector('#fr', { timeout: 8000 }).catch(() => {}); await settle(s.page);
      for (const [ti, si] of [[0, 1], [3, 4], [4, 2], [8, 4]]) for (const nm of (k === 'worst' ? ['Bartholomew Fitzgerald', '제갈크리스티나'] : ['김민수진'])) {
        const hit = { no: ti + 1, label: '테이블 ' + (ti + 1), side: PLAN[ti][0], hti: ti, mi: [si], nm, room };
        await s.page.evaluate(({ fn, hit }) => { const fr = document.getElementById('fr'); fr.innerHTML = window[fn](hit); if (typeof window.mineFit === 'function') window.mineFit(fr); else window.gmapCenter(fr); }, { fn, hit }); await settle(s.page);
        add(`처음 화면 · ${pg} 내 자리`, await s.page.evaluate(CUT), `${k}@${w} 테이블${ti + 1}`);
      }
      ok(`pageerror 0 (${pg} 내 자리 ${k}@${w})`, !s.errs.length, (s.errs[0] || '').slice(0, 120)); await s.ctx.close();
    }
    // ── guide 전체 공개 좌석표
    { const g = await open('/guide.html?g=t_real_1', w, async (a) => (a === 'guideView' ? { ok: true, guide: { ...COUPLE, seatToken: 'stok', seatFull: true, dining: { on: false }, photoShare: '' } } : a === 'seatView' ? { ok: true, seat: { ...COUPLE, tables } } : { ok: true }), true);
      await g.page.waitForSelector('.smap .smap-t', { timeout: 8000 }).catch(() => {}); await settle(g.page);
      add('처음 화면 · guide 전체 공개', await g.page.evaluate(CUT), `${k}@${w}`);
      ok(`pageerror 0 (guide 전체 ${k}@${w})`, !g.errs.length, (g.errs[0] || '').slice(0, 120)); await g.ctx.close(); }
  }
  for (const [k, s] of Object.entries(sum)) ok(`${k} — 360 · 390 · 1280 × 평소 · 최악 ${s.shots}장 · 이름표 ${s.n}개 · 점 ${s.dots}개 — 잘리거나 흐림에 걸린 이름표 0 [SIDE_VIEW_1130]`, (s.n + s.dots) > 0 && s.bad === 0, s.ex);
  ok('확대 화면을 실제로 재었다(한눈 그림 → 누름 · 알약 장면이 있다)', !!sum['확대 화면 · seat 좌측 누름'] && !!sum['확대 화면 · seat «우측 테이블 ›»'] && sum['확대 화면 · seat 좌측 누름'].n > 0, Object.keys(sum).join(' / '));
} catch (e) { console.log('FAIL 예외', e && e.message); fail++; }
finally { await br.close(); srv.close(); }
console.log(fail ? `\nSEAT LABEL CUT FAIL ${fail}` : '\nSEAT LABEL CUT OK'); process.exit(fail ? 1 : 0);
