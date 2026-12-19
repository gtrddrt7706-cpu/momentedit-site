// home-a2b2.mjs — 홈 A2(사전 예약 혜택 한 곳) · B2(질문창 FAQ 제목 뒤 · 왼쪽 정렬 · 칩 한 줄) 가 다시 어긋나는 것을 막는다.
//   ★[HOME_A2_1218] [HOME_B2_1218] 대표님 12/18 21:06 · CEO 21:10 승인 · 2-0 명세
//   ★[HOME_CHIPS_ONELINE_1218 대표님 22:28 «2줄 하지 마 한 줄로» · CEO 22:29] 374 이하 2 × 2 예외 취소 — 모든 폭 한 줄 · 넘치면 칩 줄만 가로로 민다
//   320 · 360 · 375 · 390 · 430 · 1280 · 1440 에서 잰다(칩 줄 안 가로 밀림은 허용 · 그 폭 목록을 찍는다):
//     ① #honor-early 0 · 혜택 블록은 #honor 하나(.hx) · 옛 혜택 카드(price-block highlight) 0
//     ② 칩 넷이 한 줄(top 같음 · 모든 폭) · 칩 글자 13px(모든 폭) · 칩 줄 상자는 화면 안(폰은 오른쪽 24px 비켜 앉기 FAQ_ASK_CLEAR) · 칩 오른쪽 끝 ≤ 레일 왼끝(390 은 338 · [RAIL_LOCKED] 레일은 재기만 함)
//     ③ FAQ 제목 줄(sec-label) · 질문창 eyebrow · head · 검색창 · 첫 칩의 왼쪽 끝이 같다(±1)
//     ④ head 18px > 입력 16px · 질문창이 FAQ 목록(.faq-item) 앞
//     ④-2 혜택 줄 «드레스 시착 1벌»은 한 줄(2-0 21:27)
//     ⑤ 칩과 첫 질문 사이 24px 이상 · 가로 넘침 0
//   ★감사 브라우저는 바깥 웹폰트를 막아 대체 서체로 잰다 — 칩 끝이 실제(320)보다 넓게(333) 나오는 가장 나쁜 쪽 값이다.
//   FAQ→RSVP 경계(264/344)는 section-rhythm.mjs 가 잰다.
//   node scripts/audit/home-a2b2.mjs   → 어긋나면 목록 + exit 1
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './_browser.mjs';
import { freePort } from './_freeport.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon', '.json': 'application/json' };
const PORT = await freePort();
const srv = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (fs.existsSync(p) && fs.statSync(p).isFile()) { res.setHeader('content-type', MIME[path.extname(p)] || 'application/octet-stream'); res.end(fs.readFileSync(p)); }
  else { res.statusCode = 404; res.end('nf'); }
});
await new Promise((r, j) => { srv.on('error', j); srv.listen(PORT, r); });
const eng = await launchBrowser();
if (!eng) { console.log('브라우저 없음 — 건너뜀'); srv.close(); process.exit(0); }

let fail = 0;
const pushed = [];
for (const W of [320, 360, 375, 390, 430, 1280, 1440]) {
  const { page: pg } = await eng.newPage({ port: PORT, viewport: { width: W, height: 900 } });
  await pg.goto(`http://localhost:${PORT}/index.html`, { waitUntil: 'load' });
  await pg.addStyleTag({ content: '.reveal{opacity:1!important;transform:none!important}section{content-visibility:visible!important}' });
  await pg.evaluate(() => document.fonts.ready); await new Promise((r) => setTimeout(r, 500));
  const R = await pg.evaluate(() => {
    const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
    const box = (s) => { const e = document.querySelector(s); return e ? e.getBoundingClientRect() : null; };
    const chips = [...document.querySelectorAll('#faq .faq-eg')].filter(vis).map((e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: Math.round(b.top), fs: getComputedStyle(e).fontSize }; });
    const row = document.querySelector('#faq .faq-ask-eg'); const rb = row.getBoundingClientRect();
    const rowBox = { r: rb.right, sw: row.scrollWidth, cw: row.clientWidth, wrap: getComputedStyle(row).flexWrap, disp: getComputedStyle(row).display };
    const rail = [...document.querySelectorAll('.me-fab-stack')].filter(vis).map((e) => e.getBoundingClientRect().left);
    const ask = document.querySelector('#faq .faq-ask'), item = document.querySelector('#faq .faq-item');
    return {
      early: document.querySelectorAll('#honor-early').length,
      honor: document.querySelectorAll('#honor').length,
      hx: [...document.querySelectorAll('.hx')].length,
      oldCard: document.querySelectorAll('.price-block.highlight').length,
      chips, rowBox, rail: rail.length ? Math.min(...rail) : null,
      lefts: { label: box('#faq .sec-label')?.left, eyebrow: box('#faq .faq-ask-eyebrow')?.left, head: box('#faq .faq-ask-head')?.left, form: box('#faq .faq-ask-form')?.left, chip: chips[0]?.l },
      headFs: parseFloat(getComputedStyle(document.querySelector('#faq .faq-ask-head')).fontSize),
      inFs: parseFloat(getComputedStyle(document.querySelector('#faqAskInput')).fontSize),
      askFirst: !!(ask && item && (ask.compareDocumentPosition(item) & Node.DOCUMENT_POSITION_FOLLOWING)),
      gap: (() => { const c = [...document.querySelectorAll('#faq .faq-eg')].filter(vis).map((e) => e.getBoundingClientRect().bottom); return item && c.length ? Math.round(item.getBoundingClientRect().top - Math.max(...c)) : null; })(),
      dressLine: (() => { const p = document.querySelector('#honor .hx-line'); if (!p) return null;
        const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); let n, hit = null;
        while ((n = w.nextNode())) { const t = n.textContent; if (t.includes('드레스') && t.includes('1벌')) { hit = n; break; } }
        if (!hit) return null; const t = hit.textContent;
        const top = (i) => { const r = document.createRange(); r.setStart(hit, i); r.setEnd(hit, i + 1); return Math.round(r.getBoundingClientRect().top); };
        return top(t.indexOf('드레스')) === top(t.indexOf('1벌') + 1); })(),
      over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  const say = (m) => { console.log(`✗ ${W}px — ${m}`); fail++; };
  if (R.early) say(`#honor-early 가 남았다(${R.early})`);
  if (R.honor !== 1 || R.hx !== 1) say(`혜택 블록이 한 곳이 아니다(#honor ${R.honor} · .hx ${R.hx})`);
  if (R.oldCard) say(`옛 혜택 카드(price-block highlight)가 남았다(${R.oldCard})`);
  if (R.chips.length !== 4) say(`칩이 넷이 아니다(${R.chips.length})`);
  if (new Set(R.chips.map((c) => c.t)).size > 1) say(`칩이 한 줄이 아니다(top ${[...new Set(R.chips.map((c) => c.t))].join('/')})`);
  if (R.rowBox.disp !== 'flex' || R.rowBox.wrap !== 'nowrap') say(`칩 줄이 flex · nowrap 이 아니다(${R.rowBox.disp} · ${R.rowBox.wrap}) · 2 × 2 가 되살아났나 [HOME_CHIPS_ONELINE_1218]`);
  if (W <= 700 && R.rowBox.r > W - 24 + 0.5) say(`칩 줄 오른쪽 끝(${R.rowBox.r.toFixed(1)})이 화면 - 24(${W - 24})을 넘었다 [FAQ_ASK_CLEAR]`);
  if (R.rowBox.sw > R.rowBox.cw) pushed.push(`${W}(${R.rowBox.sw - R.rowBox.cw}px)`);
  if (R.chips.some((c) => c.fs !== '13px')) say(`칩 글자가 13px 아니다(${[...new Set(R.chips.map((c) => c.fs))].join('/')})`);
  const chipR = Math.max(...R.chips.map((c) => c.r));
  // 390 은 명세 338(레일 왼끝) 상한 · PC 는 레일 왼끝 · 그 밖 폰 폭은 칩 줄이 가로로 밀리므로 위 «화면 - 24» 로만 잰다(2-0 22:30 명세)
  const cap = W === 390 ? Math.min(338, R.rail ?? 338) : W > 700 ? R.rail : null;
  if (cap != null && chipR > cap) say(`칩 오른쪽 끝(${chipR.toFixed(1)})이 상한(${cap.toFixed(1)})을 넘었다`);
  const L = Object.values(R.lefts);
  if (L.some((x) => x == null)) say(`왼쪽 끝을 잴 요소가 없다 ${JSON.stringify(R.lefts)}`);
  else if (Math.max(...L) - Math.min(...L) > 1) say(`왼쪽 끝이 다르다 ${JSON.stringify(Object.fromEntries(Object.entries(R.lefts).map(([k, v]) => [k, Math.round(v)])))}`);
  if (!(R.headFs > R.inFs) || R.headFs !== 18 || R.inFs !== 16) say(`제목 ${R.headFs} > 입력 ${R.inFs} (18 > 16) 이 아니다`);
  if (!R.askFirst) say('질문창이 FAQ 목록 앞이 아니다');
  if (R.gap == null || R.gap < 24) say(`칩과 첫 질문 사이가 24px 보다 좁다(${R.gap}) · 폰 옛 margin(36 auto 0)이 되살아났나`);
  if (R.dressLine !== true) say(`혜택 줄 «드레스 시착 1벌»이 한 줄에 있지 않다(${R.dressLine}) · &nbsp; 묶음이 풀렸나 [HOME_A2_1218 2-0 21:27]`);
  if (R.over > 0) say(`가로 넘침 ${R.over}px`);
  if (!fail) console.log(`✓ ${W}px  혜택 한 곳 · 칩 넷 한 줄 ${R.chips[0].fs} · 칩 ${Math.round(R.chips[0].l)}~${Math.round(chipR)} · 레일 ${R.rail == null ? '없음' : Math.round(R.rail)} · 왼쪽 끝 ${Math.round(L[0])} · 제목 ${R.headFs} > 입력 ${R.inFs} · 칩→질문 ${R.gap} · 넘침 0`);
  await pg.close();
}
await eng.close(); srv.close();
console.log(`칩 줄 안 가로 밀림(허용): ${pushed.length ? pushed.join(' · ') : '없음'}`);
if (fail) { console.log(`\n총 ${fail}건 [HOME_A2_1218] [HOME_B2_1218]`); process.exit(1); }
console.log('✓ home-a2b2 정상');
