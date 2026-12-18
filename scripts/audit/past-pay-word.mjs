// ★★[PAST_PAY_WORD_1214 · PAST_PAY_DATE_1218 잔금 지남도 날짜 줄] J-1213-05 · 2-0 22:24 · 3-0 22:24] 마이페이지 결제 기한이 지난 카드 셋(중도금 · 잔금 · 잔금+중도금)에 «지금 바로» 0 · PAST_PAY 한 문장
//   기한 전 · 당일 · 임박 계약(_mWith) 문구는 그대로 · 390 · 1280 실화면 · 종료 코드 0 = 통과 · 1 = 실패 · 2 = 재지 못함 · SHOT=<폴더> 면 스크린샷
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
const PAST = '결제해 주시면 바로 이어서 준비해요.';
try {
  for (const W of [390, 1280]) {
    const pg = await br.newPage({ viewport: { width: W, height: 900 } }); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.route('**/*', (rt) => rt.request().url().startsWith('http://127.0.0.1:' + port) ? rt.continue() : rt.fulfill({ status: 200, body: '' }));
    await pg.goto(`http://127.0.0.1:${port}/mypage.html`, { waitUntil: 'load' }); await wait(900);
    const r = await pg.evaluate(() => {
      const kd = (n) => { const t = new Date(Date.now() + 9 * 3600e3 + n * 864e5); return t.toISOString().slice(0, 10); };   // 한국 날짜 기준 n일 뒤
      const note = (id) => { const b = document.getElementById(id); b.style.display = ''; const n = b.querySelector('.cc-note'); return n ? { t: n.textContent.replace(/ /g, ' ').trim(), parts: [...n.querySelectorAll('.ln-bal')].map((x) => x.textContent.replace(/ /g, ' ').trim()), b: [...n.querySelectorAll('b')].map((x) => x.textContent) } : null; };
      const base = { status: '대기', due: true, amount: 1000000, account: '000', holder: 'x' };
      const out = {};
      renderMid(Object.assign({}, base, { dday: 40, dueDate: kd(-3) }), null); out.mPast = note('mp_midpayment');
      renderBalance(Object.assign({}, base, { dday: 5, dueDate: kd(-2) }), null); out.bPast = note('mp_balance');
      renderBalance(Object.assign({}, base, { due: false, dday: 5, dueDate: kd(-2) }), null); out.bPast4 = note('mp_balance');   /* [PAST_PAY_DATE_1218] ④ p.due 아님 */
      out.fmt = fmtWedKo(kd(-2)); out.two = _pastTwo(''); 
      renderMid(Object.assign({}, base, { dday: 5, dueDate: kd(-6) }), Object.assign({}, base, { dday: 5, dueDate: kd(-2) })); out.combo = note('mp_midpayment');
      renderMid(Object.assign({}, base, { dday: 40, dueDate: kd(5) }), null); out.mFut = note('mp_midpayment');
      renderBalance(Object.assign({}, base, { dday: 12, dueDate: kd(3) }), null); out.bFut = note('mp_balance');
      renderMid(Object.assign({}, base, { dday: 40, dueDate: '', dueLabel: '계약 시 함께 납부' }), null); out.mWith = note('mp_midpayment');
      out.over = document.scrollingElement.scrollWidth > document.documentElement.clientWidth;
      return out; });
    ok(`${W} ① 중도금 지남 = «(날짜) 기한이 지났어요.» + PAST_PAY · 두 덩어리`, r.mPast && r.mPast.parts.length === 2 && /기한이 지났어요\.$/.test(r.mPast.parts[0]) && r.mPast.parts[1] === PAST, JSON.stringify(r.mPast));
    ok(`${W} [PAST_PAY_DATE_1218] ② 잔금 지남(p.due) = «(날짜) 기한이 지났어요.» + PAST_PAY 두 덩어리 · 날짜 굵게`, r.bPast && r.bPast.parts.join('|') === r.fmt + ' 기한이 지났어요.|' + PAST && r.bPast.b.join() === r.fmt, JSON.stringify(r.bPast));
    ok(`${W} [PAST_PAY_DATE_1218] ④ 잔금 지남(p.due 아님)도 같은 두 덩어리`, r.bPast4 && r.bPast4.parts.join('|') === r.fmt + ' 기한이 지났어요.|' + PAST, JSON.stringify(r.bPast4));
    ok(`${W} [PAST_PAY_DATE_1218] 날짜를 못 만들면 «기한이 지났어요.»만 + PAST_PAY`, r.two === '<span class="ln-bal">기한이 지났어요.</span><span class="ln-bal">' + PAST + '</span>', r.two);
    ok(`${W} ③ 잔금+중도금 지남 = «예식이 가까워 함께 받아요.» + PAST_PAY`, r.combo && r.combo.parts.join('|') === '예식이 가까워 함께 받아요.|' + PAST, JSON.stringify(r.combo));
    ok(`${W} 지남 카드 셋에 «지금 바로» 0`, [r.mPast, r.bPast, r.bPast4, r.combo].every((x) => x && !/지금 바로/.test(x.t)));
    ok(`${W} 기한 전 문구 그대로(… 까지 결제 부탁드려요)`, r.mFut && /까지 결제 부탁드려요/.test(r.mFut.t) && r.bFut && /까지 결제 부탁드려요/.test(r.bFut.t), JSON.stringify([r.mFut, r.bFut]));
    ok(`${W} 임박 계약(_mWith) «지금 바로 결제 부탁드려요» 그대로`, r.mWith && r.mWith.t === '지금 바로 결제 부탁드려요', JSON.stringify(r.mWith));
    ok(`${W} 넘침 없음`, !r.over);
    if (process.env.SHOT) { await pg.evaluate(() => { const kd = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10), base = { status: '대기', due: true, amount: 1000000, account: '000', holder: 'x' };
        renderMid(Object.assign({}, base, { dday: 40, dueDate: kd(-3) }), null); renderBalance(Object.assign({}, base, { dday: 5, dueDate: kd(-2) }), null);
        renderMid(Object.assign({}, base, { dday: 5, dueDate: kd(-6) }), Object.assign({}, base, { dday: 5, dueDate: kd(-2) }));   /* 셋째 판은 따로 그린다 */
        const host = document.createElement('div'); host.id = 'ppShot'; host.style.cssText = 'position:relative;z-index:99999;background:var(--bg,#FAF8F4);padding:16px;max-width:560px;margin:0 auto';
        let a = document.getElementById('mp_balance'); let pa = a.parentElement; while (pa && pa !== document.body) { pa.style.display = pa.style.display === 'none' ? '' : pa.style.display; pa = pa.parentElement; }
        { const bb = [...document.querySelectorAll('#mp_balance button')].find((x) => /보기/.test(x.textContent)); if (bb) bb.click(); }   /* 접힌 잔금 카드 펼침 */
        ['mp_balance', 'mp_midpayment'].forEach((id) => { const e = document.getElementById(id); e.style.display = ''; host.appendChild(e.cloneNode(true)); });
        renderMid(Object.assign({}, base, { dday: 40, dueDate: kd(-3) }), null); const m = document.getElementById('mp_midpayment').cloneNode(true); m.style.display = ''; host.appendChild(m);
        document.body.prepend(host); window.scrollTo(0, 0); }); await wait(300);
      await pg.locator('#ppShot').screenshot({ path: path.join(process.env.SHOT, `past-pay-${process.env.TAG || 'after'}-${W}.png`) }); }
    ok(`${W} pageerror 0`, !errs.length, errs.slice(0, 2).join(' | '));
    await pg.close();
  }
} catch (e) { console.log('FAIL 예외', e && e.message); fail++; }
finally { await br.close(); srv.close(); }
console.log(fail ? `\nPAST PAY FAIL ${fail}` : '\nPAST PAY OK'); process.exit(fail ? 1 : 0);
