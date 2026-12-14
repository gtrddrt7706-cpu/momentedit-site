// ★★[PARENT_WORD_1214 CEO 13:40 «나머지 진행시켜 전부» · 3-0 13:50 글 · 13:52 꼴] 부모님께 드릴 말 칸 — 장면 질문 · 회색 예시 · 칸 아래 한 줄 · 대본 틀 세 칸
//   ② 하나씩 만들기 «부모님께 인사» 글칸 실화면 390 · 1280 · 새 꼴 없음(.mk-note · placeholder) · 저장 자리 그대로 · 옛 코스 카드(writeCard)도 같은 말
//   종료 코드 0 = 통과 · 1 = 실패 · 2 = 재지 못함 · SHOT=<폴더> 면 스크린샷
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
const ASK = '부모님과 함께한 장면 하나를 떠올려 적어 주세요.', EX = '예: 처음 자전거를 잡아 주시던 날 · 늦은 밤 데리러 오시던 차 안', UNDER = '‹감사합니다›보다 그 장면 한 구절이 더 오래 남아요.';
const FRAME = '이렇게 쓰면 쉬워요 · 그날 부모님이 해 주신 한마디 → 두 분이 드리는 답 → 인사';
try {
  for (const W of [390, 1280]) {
    const pg = await br.newPage({ viewport: { width: W, height: 900 }, hasTouch: W < 1000 }); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.route('**/*', (rt) => rt.request().url().startsWith('http://127.0.0.1:' + port) ? rt.continue() : rt.fulfill({ status: 200, body: '' }));
    await pg.goto(`http://127.0.0.1:${port}/order-preview.html`, { waitUntil: 'load' }); await wait(900);
    // ① 지금 코스 · ② 하나씩 만들기 «부모님께 인사» 글칸(실제로 고객이 적는 칸)
    await pg.evaluate(() => { courseStarted = true; S.course = 'open'; S.on = { welcome: 1, vow: 1, ring: 1, declare: 1, letter: 1, tribute: 1, toast: 1 }; S.tx = {}; S.mkc = {}; S.cueSig = {};
      try { opSync(); } catch (e) {} for (let i = 0; i < STEPS.length; i++) if (STEPS[i].k === 'listen') { idx = i; render(); } mkGo('tribute'); }); await wait(500);
    const r = await pg.evaluate(() => {
      const top = document.querySelector('.mk-saytop'), notes = top ? [...top.querySelectorAll(':scope > .mk-note')] : [];
      const tg = document.getElementById('mkt_tribute_g'), tb = document.getElementById('mkt_tribute_b');
      const und = [...document.querySelectorAll('.mk-tribund')], fr = [...document.querySelectorAll('.mk-tribfr')];
      const cs = (e) => { const c = getComputedStyle(e); return [c.fontSize, c.color, c.fontFamily.split(',')[0], c.lineHeight, c.backgroundColor, c.borderTopWidth].join('|'); };
      const pos = (a, b) => !!(a && b && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING));
      const liB = tb && tb.closest('li');
      const out = { notes: notes.map((x) => x.textContent.trim()), askSame: notes.length > 1 && cs(notes[1]) === cs(notes[0]), ph: [tg && tg.placeholder, tb && tb.placeholder],
        und: und.map((x) => x.textContent.trim()), fr: fr.map((x) => x.textContent.trim()), underSame: und[0] && fr[0] && notes[0] && cs(und[0]) === cs(notes[0]) && cs(fr[0]) === cs(notes[0]),
        order: pos(notes[1], tg) && pos(tb, und[0]) && pos(und[0], fr[0]) && !!(liB && liB.contains(und[0])),
        over: document.scrollingElement.scrollWidth > document.documentElement.clientWidth,
        under: und[0] && tb ? Math.round(und[0].getBoundingClientRect().top - tb.getBoundingClientRect().bottom) : null, frGap: und[0] && fr[0] ? Math.round(fr[0].getBoundingClientRect().top - und[0].getBoundingClientRect().bottom) : null,   /* [TIP_GAP_1214] */
        slots: fr[0] ? [...fr[0].querySelectorAll('span')].map((x) => x.getClientRects().length) : [] };   /* 2-0 14:05 틀 칸 안에서 안 끊김 */
      if (tg) { tg.value = '아빠가 자전거 뒤를 잡아 주시던 날'; tg.dispatchEvent(new Event('input', { bubbles: true })); }
      out.saved = String((S.tx || {})['tribute.g'] || '');
      if (tg) tg.closest('.mk-sayli').scrollIntoView({ block: 'start' });
      return out; });
    ok(`${W} 도움 글: 원래 한 줄 그대로 + 장면 질문(같은 .mk-note 꼴)`, r.notes[0] === '한마디부터 1분쯤까지 · 적어 주시면 큰 글씨 카드로 드려요 · 비워 두셔도 돼요' && r.notes[1] === ASK && r.askSame, JSON.stringify(r.notes));
    ok(`${W} 칸 안 회색 예시(신랑 · 신부 칸)`, r.ph[0] === EX && r.ph[1] === EX, JSON.stringify(r.ph));
    ok(`${W} 칸 아래 한 줄 + 대본 틀 세 칸 · 한 번씩`, r.und.length === 1 && r.und[0] === UNDER && r.fr.length === 1 && r.fr[0] === FRAME, JSON.stringify([r.und, r.fr]));
    ok(`${W} 새 꼴 없음(칸 아래 두 줄 = 도움 글과 같은 글꼴 · 크기 · 색)`, r.underSame);
    ok(`${W} 차례: 질문 → 신랑 칸 → 신부 칸 → 한 줄 → 틀`, r.order);
    ok(`${W} 적은 글은 S.tx 에 저장만`, r.saved === '아빠가 자전거 뒤를 잡아 주시던 날', r.saved);
    ok(`${W} 넘침 없음`, !r.over);
    ok(`${W} [TIP_GAP_1214] 칸 아래 ~ 한 줄 10~14px · 한 줄 ~ 틀 줄 10(.mk-note 그대로) · 잰 값 ${r.under} · ${r.frGap}`, r.under >= 10 && r.under <= 14 && r.frGap === 10, JSON.stringify([r.under, r.frGap]));
    ok(`${W} 틀 세 칸이 칸 안에서 줄이 안 갈림`, r.slots.length === 3 && r.slots.every((n) => n === 1), JSON.stringify(r.slots));
    if (process.env.SHOT) { await pg.evaluate(() => { const t = document.getElementById('mkt_tribute_g'); t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('.mk-saytop').scrollIntoView({ block: 'start' }); window.scrollBy(0, -20); }); await wait(300);
      await pg.screenshot({ path: path.join(process.env.SHOT, `parent-word-${W}.png`) }); }
    // ② 옛 코스 글 카드(writeCard) — 같은 말로 맞춤(COURSE_WIDE)
    const o = await pg.evaluate(() => { const d = document.createElement('div'); d.innerHTML = writeCard('tribute', false); const ta = d.querySelector('textarea');
      return { wds: [...d.querySelectorAll('.wcard > .wd')].map((x) => x.textContent.trim()), ph: ta && ta.placeholder, hints: [...d.querySelectorAll('.prep-hint')].map((x) => x.textContent.trim()) }; });
    ok(`${W} 옛 코스 카드도 같은 말(질문 · 예시 · 한 줄 · 틀) · 옛 틀 없음`, o.wds.includes(ASK) && o.ph === EX && o.hints.join('|') === UNDER + '|' + FRAME, JSON.stringify(o));
    ok(`${W} pageerror 0`, !errs.length, errs.slice(0, 2).join(' | '));
    await pg.close();
  }
  // 나레이션 · 알림톡 · 녹음 나레이션에 새로 넣지 않는다 — 질문 · 틀 글은 화면 파일 한 곳에만
  const hits = ['assets/ritual-open.js', 'assets/ritual-engine.js', 'gas'].flatMap((p) => { const fp = path.join(ROOT, p); if (!fs.existsSync(fp)) return []; const fs2 = fs.statSync(fp).isDirectory() ? fs.readdirSync(fp).map((f) => path.join(fp, f)) : [fp]; return fs2.filter((f) => fs.statSync(f).isFile() && /장면 하나를 떠올려|그날 부모님이 해 주신 한마디/.test(fs.readFileSync(f, 'utf8'))); });
  ok('질문 · 틀 글이 나레이션 · 알림 쪽 파일에 없음', !hits.length, hits.join(','));
} catch (e) { console.log('FAIL 예외', e && e.message); fail++; }
finally { await br.close(); srv.close(); }
console.log(fail ? `\nPARENT WORD FAIL ${fail}` : '\nPARENT WORD OK'); process.exit(fail ? 1 : 0);
