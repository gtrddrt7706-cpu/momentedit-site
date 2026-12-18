#!/usr/bin/env node
/* ★[DIR_TXT_PLAIN_1215 0-D 12/14 23:09 리허설 시뮬 화면 목록] 디렉터 콘솔 화면 여섯 건을 실제 콘솔로 잰다.
   ① 안쪽 표식([TAG] · (TAG) · 자료 번호 · § · 구호(145) · ★)이 디렉터 화면 글(지금 카드 · 누를 때 · 메모)에 안 비친다
      — ritual-cue.js 의 note · hint · fallback 글을 모두 dirTxt 에 넣어 보고(정적 전수) · 예시 넷 + MC 날을 GO 로 끝까지 눌러 화면 글을 잰다(실화면)
   ② [ORD_SNAP_1215] 전체 순서 맨 위 줄이 머리 줄 밑에 잘리지 않는다(줄 머리에 맞춤 · 매 단계)
   ③④ [ORD_TIDY_1215] 전체 순서에 같은 이름이 두 번 안 나온다 · 새 코스는 «부모님께 인사»(카드 제목과 같은 말)
   ⑤ [MC_READ_BODY_1215] MC 날 «사회자 ○○ 님이 읽음» 카드 본문에 읽을 글이 있다
   ⑥ [TITLE_LONG_1215] 1280 에서 제목이 세 줄을 넘지 않는다
   깨 보기: --break 면 dirTxt 를 그대로 돌려주는 판으로 바꿔 ①이 빨강이 되는지 본다.
   쓰기: node scripts/audit/dir-txt-plain.mjs [--break]   종료 0 = 통과 · 1 = 실패 · 2 = 재지 못함 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const BREAK = process.argv.includes('--break');
let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
const O = require(path.join(ROOT, 'assets/ritual-open.js'));
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 600)}`); if (!c) fail++; };
const LEAK = /\[[A-Z][A-Z0-9_]{2,}|\([A-Z][A-Z0-9_]{2,}\)|자료 [A-Z]{1,3}\b|§\s?\d|구호\(\d+\)|★|\(\s+|\(\)|\s\)|·\s*·/;
let HTML = fs.readFileSync(path.join(ROOT, 'console.html'), 'utf8');
ok('console.html 에 dirTxt 한 곳 · hintOf · 사람 구간 메모 · 막히면 · 카드 메모가 거친다', /function dirTxt\(s\)/.test(HTML) && /return dirTxt\(c\.hint\);/.test(HTML) && /dirTxt\(c\.live\.fallback\)/.test(HTML) && /dirTxt\(c\.live\.note\)/.test(HTML) && /var htxt = \(phase === 'live'\) \? dirTxt\(c\.note\)/.test(HTML));
if (BREAK) HTML = HTML.replace('function dirTxt(s){ if (!s) return \'\';', 'function dirTxt(s){ return s || \'\'; if (!s) return \'\';');
const SRC = fs.readFileSync(path.join(ROOT, 'assets/ritual-cue.js'), 'utf8'), lits = [];
for (const m of SRC.matchAll(/\b(?:note|hint|fallback|hintNext)\s*:\s*'((?:[^'\\\n]|\\.)*)'/g)) lits.push(m[1].replace(/\\'/g, "'"));
function wav(sec, sr = 16000) { const n = Math.round(sr * sec), b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); return b; }
const SHORT = wav(0.4);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), p = path.join(ROOT, u);
  if (u === '/console.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(HTML); return; }
  if (/^\/assets\/audio\/narration\/.+\.mp3$/.test(u)) { r.writeHead(200, { 'Content-Type': 'audio/wav' }); r.end(SHORT); return; }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
let br; try { br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); } catch (e) { console.log('못 쟀다 — 브라우저 ' + e.message); srv.close(); process.exit(2); }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const COURSES = [['standard'], ['record'], ['family'], ['brief'], ['mc', { mc: '지인', mcName: '김하늘' }]];
try {
  for (const [ex, extra] of COURSES) {
    const S0 = O.applyExample({ course: 'open' }, ex === 'mc' ? 'standard' : ex); S0.course = 'open'; Object.assign(S0, extra || {});
    const pg = await br.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
    pg.on('pageerror', (e) => errs.push(e.message)); pg.on('dialog', (d) => d.accept().catch(() => {}));
    await pg.addInitScript(() => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; });
    await pg.route('**/*', (rt) => (rt.request().url().startsWith('http://127.0.0.1:' + port) ? rt.continue() : rt.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' }, body: '{"ok":true}' })));
    await pg.goto(`http://127.0.0.1:${port}/console.html?S=${encodeURIComponent(Buffer.from(JSON.stringify(S0)).toString('base64'))}`); await wait(1200);
    if (ex === 'standard') {
      const bad = await pg.evaluate((L) => L.map((s) => [s, window.__dirTxt(s)]), lits);
      const leak = bad.filter(([, o]) => new RegExp(LEAK.source).test(o)), tagged = bad.filter(([s]) => new RegExp(LEAK.source).test(s)).length;
      ok(`① 정적 전수 — ritual-cue.js note · hint · fallback 글 ${lits.length}개(표식 든 것 ${tagged}개)를 dirTxt 에 넣으면 표식 0`, tagged > 10 && leak.length === 0, leak.slice(0, 4).map(([, o]) => o));
      const keep = await pg.evaluate(() => [window.__dirTxt('영상이 안 나오면 [재생 안 됨] · [다음]'), window.__dirTxt('3분 안 · D-7 까지 · GO')]);
      ok('① 걷지 말 것은 그대로 — [재생 안 됨] · [다음] · D-7 · GO', keep[0] === '영상이 안 나오면 [재생 안 됨] · [다음]' && keep[1] === '3분 안 · D-7 까지 · GO', keep);
    }
    await pg.evaluate(() => document.getElementById('go') && document.getElementById('go').click()); await wait(500);
    const leaks = [], clip = [], tall = [], mcEmpty = []; let ord = [], lastK = '', end = false;
    for (let n = 0; n < 600; n++) {
      const s = await pg.evaluate(() => { const g = (id) => { const e = document.getElementById(id); return e && !e.hidden && e.offsetParent ? e.textContent : ''; };
        const nm = document.getElementById('nName'), lh = parseFloat(getComputedStyle(nm).lineHeight) || 1, L = document.getElementById('ordL'), b = window.__bgmSt();
        let top = null; if (L && L.offsetParent) { const st = L.scrollTop; for (const e of L.children) { const t = e.offsetTop - L.offsetTop; if (t + e.offsetHeight > st + 1) { top = { cut: st - t, name: e.textContent }; break; } } }
        return { k: b.cur + b.phase, phase: b.phase, name: g('nName'), lines: Math.round(nm.getBoundingClientRect().height / lh), txt: g('nTxt'), hint: g('nHint'), u1h: g('u1Hn'), top, ord: L ? [...L.children].map((e) => e.firstChild.textContent) : [] }; });
      if (s.k !== lastK) { lastK = s.k;
        for (const f of ['name', 'txt', 'hint', 'u1h']) if (LEAK.test(s[f] || '')) leaks.push(f + ': ' + s[f].replace(/\s+/g, ' ').slice(0, 90));
        if (s.top && s.top.cut > 1) clip.push(s.top);
        if (s.lines > 3) tall.push(s.lines + ' ' + s.name);
        if (/님이 읽음$/.test(s.name) && !s.txt.trim()) mcEmpty.push(s.k);
        ord = s.ord; }
      if (s.phase === 'end') { end = true; break; }
      await pg.evaluate(() => window.__bgmGo.tap()); await wait(s.phase === 'clip' ? 450 : 160);
    }
    ok(`${ex} — 끝까지 · 쪽 오류 0`, end && errs.length === 0, errs.slice(0, 3));
    ok(`${ex} ① 화면 글(제목 · 본문 · 누를 때 · 메모)에 표식 0`, leaks.length === 0, [...new Set(leaks)].slice(0, 5));
    ok(`${ex} ② 전체 순서 맨 위 줄이 잘리지 않음(매 단계)`, clip.length === 0, clip.slice(0, 3));
    ok(`${ex} ③ 전체 순서에 같은 이름 두 번 없음 — ${ord.join(' / ')}`, ord.length > 5 && new Set(ord).size === ord.length, ord);
    ok(`${ex} ④ 부모님 순서 이름 = «부모님께 인사»(옛 말 «부모님 헌정» 없음)`, ord.includes('부모님께 인사') && !ord.includes('부모님 헌정'), ord);
    if (ex === 'mc') ok('mc ⑤ «사회자 김하늘 님이 읽음» 카드 본문에 읽을 글', mcEmpty.length === 0, mcEmpty);
    ok(`${ex} ⑥ 1280 제목 세 줄 안`, tall.length === 0, tall.slice(0, 3));
    await pg.close();
  }
} finally { await br.close(); srv.close(); }
console.log(fail ? `DIR TXT PLAIN FAIL ${fail}` : 'dir-txt-plain: ok');
process.exit(fail ? 1 : 0);
