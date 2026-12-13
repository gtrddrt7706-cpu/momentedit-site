// ★[CARET_FAB_GAP_1213 2026-12-13 J-1205-07 · CEO 16:13 대표님 «너가 직접 테스트해 봐»] 폰 입력칸 글 자리 ↔ 오른쪽 떠 있는 단추 줄
//   폰(390)에서 떠 있는 단추 줄(.me-fab-stack · 46px · 오른쪽 6px)이 입력칸 오른쪽 끝을 덮어, 글이 길면 커서 · 끝 글자가 단추 밑으로 들어갔다.
//   단추 줄은 [RAIL_LOCKED] 라 손대지 않는다 — 칸의 «글이 놓이는 자리»(오른쪽 여백 안쪽)가 단추 줄 왼쪽 끝보다 4px 이상 앞에서 끝나는지만 잰다.
//   ★세로 자리는 보지 않는다 — 단추 줄은 화면에 붙어 있고 칸은 쓸어 올리면 어디든 그 밑을 지난다(가로가 겹치면 언젠가 덮인다).
//   실행: node scripts/audit/caret-fab-gap.mjs   · 종료 0 = 겹침 없음 · 1 = 겹침 · 2 = 재지 못함(브라우저 없음 · 단추 줄 못 찾음)
//   깨 보기: node scripts/audit/caret-fab-gap.mjs --selftest  → 여백을 걷은 판에서 빨강이 나와야 통과
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './_browser.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SELFTEST = process.argv.includes('--selftest');
const PAGES = [
  ['inquiry.html', null],
  ['mypage.html', 'loginView'],
  ['mypage.html', 'resetView'],
];
const WIDTHS = [390, 430];

const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  const ty = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }[path.extname(f)] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': ty }); fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const PORT = server.address().port;

const eng = await launchBrowser();
if (!eng || eng.kind !== 'playwright') { console.log('SKIP — 브라우저(playwright)가 없어 재지 못했습니다'); server.close(); process.exit(2); }

let bad = 0, cant = 0, seen = 0;
for (const w of WIDTHS) {
  for (const [pg, view] of PAGES) {
    const { page } = await eng.newPage({ port: PORT, gasBody: '{"ok":false}', viewport: { width: w, height: 844 } });
    await page.goto(`http://localhost:${PORT}/${pg}`, { waitUntil: 'networkidle' }).catch(() => {});
    await page.waitForTimeout(900);
    if (SELFTEST) await page.addStyleTag({ content: '.field input,.story-textarea{padding-right:0!important}' });
    if (view) {   // 마이페이지는 화면 하나만 보이게 한다(3-0 조사 caret.cjs 와 같은 길) · 단추 줄 숨김(advisor hideOn)이 따라올 틈을 준다
      await page.evaluate((view) => {
        document.querySelectorAll('.view').forEach((x) => x.classList.remove('show'));
        const v = document.getElementById(view); if (v) { v.classList.add('show'); v.hidden = false; v.style.display = ''; }
        window.dispatchEvent(new Event('scroll')); window.dispatchEvent(new Event('resize'));
      }, view);
      await page.waitForTimeout(1500);
    }
    const r = await page.evaluate(() => {
      const rail = document.querySelector('.me-fab-stack');
      const rr = rail && rail.getBoundingClientRect();
      if (rail && getComputedStyle(rail).display === 'none') return { railHidden: true };   // 마이페이지 로그인 화면은 단추 줄을 숨긴다(hideOn) = 겹칠 일 없음
      if (!rr || rr.width <= 0) return { noRail: true };
      const out = [];
      const sel = '.field input:not([type=checkbox]):not([type=radio]):not([type=date]):not([type=hidden]), textarea.story-textarea';   // [CARET_FAB_GAP_TA_1213] 문의 칸도 잰다
      for (const e of document.querySelectorAll(sel)) {
        const q = e.getBoundingClientRect(); const cs = getComputedStyle(e);
        if (q.width < 40 || q.height < 16 || cs.visibility === 'hidden' || e.offsetParent === null || e.getAttribute('aria-hidden') === 'true') continue;
        const textRight = q.right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth);
        out.push({ id: e.id || e.name || '(이름 없음)', textRight: Math.round(textRight), railLeft: Math.round(rr.left), pr: cs.paddingRight });
      }
      return { out };
    });
    await page.close();
    const tag = `${w} ${pg}${view ? '#' + view : ''}`;
    if (r.railHidden) { console.log(`ok   ${tag}: 이 화면은 단추 줄을 숨깁니다(겹칠 일 없음)`); continue; }
    if (r.noRail) { console.log(`?    ${tag}: 단추 줄(.me-fab-stack)을 못 찾았습니다(재지 못함)`); cant = 1; continue; }
    if (!r.out.length) { console.log(`?    ${tag}: 잴 입력칸이 없습니다(재지 못함)`); cant = 1; continue; }
    for (const x of r.out) {
      seen++;
      const ok = x.textRight <= x.railLeft - 4;
      if (!ok) bad = 1;
      if (!ok || SELFTEST) console.log(`${ok ? 'ok  ' : 'FAIL'} ${tag} #${x.id}: 글 자리 끝 ${x.textRight} · 단추 줄 왼쪽 ${x.railLeft} · 오른쪽 여백 ${x.pr}`);
    }
  }
}
await eng.close(); server.close();
if (SELFTEST) {
  if (bad) { console.log(`ok   selftest: 여백을 걷은 판에서 겹침을 잡았습니다(${seen}칸)`); process.exit(0); }
  console.log('FAIL selftest: 여백을 걷었는데도 겹침을 못 잡았습니다 — 검사가 죽었습니다'); process.exit(1);
}
if (bad) { console.log('FAIL caret-fab-gap: 폰 입력칸 글 자리가 떠 있는 단추 줄 밑으로 들어갑니다'); process.exit(1); }
if (cant) { console.log('재지 못한 자리가 있습니다'); process.exit(2); }
console.log(`ok   caret-fab-gap: ${seen}칸 모두 글 자리가 단추 줄 앞에서 끝납니다(폰 390 · 430)`);
process.exit(0);
