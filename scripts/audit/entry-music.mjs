#!/usr/bin/env node
/* [PICK_LISTEN_1129] 직접 적기는 «직접 고르기» 창 안 «숫자로 적기»로 옮겼다 — 창을 열고 적는다 · ★★[ENTRY_MUSIC_1012 2026-10-12 사장님 «마이페이지 식순 입장 부분에 올려 보자 · 일단 전부 올려 · 지금 오픈 전이니깐»]
   진짜 식순 화면(order-preview.html) ② 입장 쪽 «입장 음악» 줄 — 1단계(두 분이 고른 곡 올리기 · 크게 올라오는 자리 · 직접 적기 · 안내 창)를 390 · 1280 에서 손가락처럼 누른다.
   1 줄 — 고르기 칸 맨 아래 · 이름표 «입장 음악» · 칩 둘 «두 분이 고른 곡 · 추천 곡»(처음엔 안 눌린 모양 · ★[REC_SONG_1012] MU_SRC) · 아래 카드 없음
   2 «두 분이 고른 곡» → 안내 창(빌더 창 #mkRecDlg · 단계 넷 · 아래 단추 «알겠어요» 하나 [GUIDE_OK] · [UP_GUIDE_CHIP]) · 파일 창 없음 · «알겠어요» → 닫히고 칩으로 초점 · 아래 빈 카드(설명 · «곡 파일 올리기» · MP3 · M4A) · 줄 끝 «올리기 안내 보기» · «곡 파일 올리기» → 바로 파일 창
   3 올리기(시험 곡 · 150초 · 40초부터 크게) → 후보에 0:40 «추천» · 고름 · S.mu 저장(곡 · 자리) · 링크 한 줄 «직접 고르기 · 다른 곡 올리기 · 빼기» [UP_LINKS_ONE · PICK_LISTEN_1129]
   4 자리 ▶ = 앞뒤 들어 보기(■ 로 바뀜 · 다시 누르면 멈춤 · aria-pressed true/false [PRESSED_BOOL])
   5 직접 적기 «105» → 1:05 · 맨 아래 줄 · 고름 · S.mu.typed 65 [HOOK_TYPE]
   6 적는 칸 = ▶ 알약과 같은 크기 · 같은 금빛 테 [OWN_PILL_SAME] · 가로 넘침 없음
   7 새로고침 → 이 기기에 둔 곡으로 다시 풀고 고른 자리(1:05) 그대로
   8 빼기 → S.mu 없음 · 빈 카드
   9 안내 창이 «이 순간 전체 듣기 · 음악과 함께»를 말한다(나레이션 판 = «멘트부터 입장까지») · 쪽 오류 없음
   ★★[ENTRY_SCENE_1012] 2단계 «음악과 함께 듣기»
   10 올리면 고르기 칸 바로 아래 장면 칸(16px) · 그래프 그림 · 알약 «이 순간 전체 듣기 · 음악과 함께» · 계획 = 목소리 끝 + 0.3초가 고른 자리(곡은 그만큼 앞에서 · 목소리보다 10초 먼저 [ENTRY_BGM_1019])
   11 누르면 그 자리에서 목소리 · 곡이 함께 · «멈춤» · aria-pressed true · 장면 줄 «대기»가 진하게
   4c [PREV_12_60_1013] 곡 줄 ▶(음악만 듣기) = 문이 열리는 자리 12초 앞부터 1분 — 추천 곡 카드 ▶ 와 같은 값
   11b [ENTRY_CALL_PAUSE_1013] 나레이션이면 목소리를 «입장!» 앞에서 둘로 끊어 건다 — «…감사하겠습니다» 말끝 → «신랑» 말머리 1.8초(엔진 SP.call · 당일 콘솔과 같은 엔진)
   12 다시 누르면 그 자리에 멈춤 «이어 듣기»(초점 그대로) → 누르면 멈춘 자리부터
   13 그래프를 누르면 그 자리부터(문이 열린 뒤 = «입장» 칸)
   14 소리 하나 — 자리 ▶ 를 누르면 장면은 멈추고(이어 듣기) · 빌더가 제 소리를 틀어도(_stopMk) 멈춘다
   15 자리를 바꾸면(직접 적기 1:05) 멈춘 자리를 걷고 새 자리로 다시 짠다
   16 새로고침 뒤에도 장면 칸이 다시 선다(이 기기에 둔 곡)
   17 두 분 AI 목소리를 아직 안 만들었으면 — 그래프 없이 흐린 알약(aria-disabled) · 눌러도 틀지 않고 빌더 알림
   18 빼기 → 장면 칸도 없어진다
   ★★[ENTRY_BIG_1012] 2단계-나 크게 보기
   19 알약 옆 작은 단추(알약과 같은 높이 · 네모) · 목소리가 없으면 함께 흐림
   20 누르면 크게 보기(빌더 크게 보기 틀 · 뒤는 잠김 · 뒤로 가기 한 칸) · 듣던 자리에서 이어서 · 자막 «음악이 작게 흐르기 시작해요» · 첫 칸 · ▶ 에 초점 · 그래프 그림(장면 줄은 숨김) · 머리 표 둘(«나레이션» · «입장 음악 · 곡»)이 한 줄 가운데([VK_ROW_MID] · 1px 안)
   21 ⏸ = 그 자리에 멈춤(이어 듣기) · ▶ = 이어서
   22 마지막 줄 → 자막이 그 줄(나레이션 «신랑 신부, 입장!») → 음악이 크게 올라오면 «음악이 크게 올라와요» · 장면 영상이 그 자리부터 · › 는 마지막 칸에서 꺼진다
   23 ⌄ · Esc · 뒤로 가기로 닫힌다 — 잠금이 풀리고 초점은 연 단추로 · 페이지는 그대로
   ★★[ONE_PLAY_1013] 알약 하나(사장님 10/13 «플레이 위아래 두 개 · 디자인적으로 별로» → 시안 «a»)
   24 장면이 서면 «이 순간 전체 듣기»는 장면 알약 하나 — 빌더 알약(n줄 이어서)은 그리지 않는다
   25 장면이 끝나면(음악이 잦아든 뒤) 그 순간 다음 줄부터 이어서 · 그동안 알약 «멈춤» · 누르면 멈춘다
   26 빌더가 이 순간 줄을 만드는 동안(LS_MAKE_ALL) 알약 «만드는 중»(차오름 · 잠김) · 끝나면 제 이름
   시험 곡은 여기서 만든다(저작권 없는 합성음 · 저장소에 음원을 두지 않는다).  종료 코드 0 통과 · 1 실패 · 2 재지 못함
   EM_OP · EM_MOD = 돌연변이 확인용 — 그 판의 order-preview · entry-music.js 로 잰다 */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const OP = process.env.EM_OP || '', MOD = process.env.EM_MOD || '';   // 돌연변이 확인용 — 그 판의 order-preview · entry-music.js 로 잰다
let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 400)}`); if (!c) fail++; };
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const p = (OP && u === '/order-preview.html') ? OP : (MOD && u === '/assets/entry-music.js') ? MOD : path.join(ROOT, u); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
let br; try { br = await pw.chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); } catch (e) { console.log('못 쟀다 — 브라우저 ' + e.message); srv.close(); process.exit(2); }
/* 시험 곡 — 150초 · 0~40초 작게 · 40초부터 크게(0.5초 박) · WAV 16bit 22050Hz 모노 */
function testSong() { const sr = 22050, n = sr * 150, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; };
  for (let i = 0; i < n; i++) { const t = i / sr, a = t >= 40 ? 0.45 * ((t % 0.5) < 0.06 ? 1 : 0.35) : 0.05; const v = a * (Math.sin(2 * Math.PI * 220 * t) * 0.6 + Math.sin(2 * Math.PI * 330 * t) * 0.3 + rnd() * 0.2); b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(v * 32767))), 44 + i * 2); }
  const f = path.join(os.tmpdir(), 'entry-music-test-song.wav'); fs.writeFileSync(f, b); return f; }
const SONG = testSong();
const clickNext = async (p) => { if (await p.isVisible('#next')) await p.click('#next'); else await p.click('.pk-go'); };
try {
  for (const W of [390, 1280]) {
    const ctx = await br.newContext({ viewport: { width: W, height: 900 }, hasTouch: W < 1000 }); const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', (e) => errs.push(e.message));
    await pg.route('**/*', (rt) => { const u = rt.request().url(); if (u.startsWith('http://127.0.0.1:' + port)) return rt.continue(); return rt.fulfill({ status: 200, body: '' }); });
    let fileWins = 0; pg.on('filechooser', () => { fileWins++; });
    await pg.goto(`http://127.0.0.1:${port}/order-preview.html`, { waitUntil: 'load' }); await pg.waitForTimeout(700);
    await clickNext(pg); await pg.waitForTimeout(400); await clickNext(pg); await pg.waitForTimeout(500); await clickNext(pg); await pg.waitForTimeout(1500);
    await pg.evaluate(() => mkGo('entry')); await pg.waitForTimeout(800);
    const vp = await pg.evaluate(() => !!document.querySelector('[data-fk="lsc:entryVoice:nar"]'));
    if (vp) { await pg.click('[data-fk="lsc:entryVoice:nar"]'); await pg.waitForTimeout(600); }
    /* ★[PEND_ENTRY_1014] 녹음 대기 판(글 먼저 · 소리 없음)은 그래프를 그리지 않는다(GRAPH_MIN) — 장면 시험은 소리가 있는 입장 멘트 판으로 고른다(다시 받으면 기본 판 그대로) */
    const pickE = await pg.evaluate(() => { const has = (e) => { S.entry = e; try { opSync(); } catch (x) {} const st = _lSteps(ENG, ['entry']).filter((x) => /^entry-/.test(x.slug || ''))[0]; return !!(st && st.src); }; const e0 = S.entry; if (has(e0)) return e0; for (const e of ['A', 'B', 'C', 'D', 'E', 'F']) if (has(e)) { render(); return e; } S.entry = e0; return ''; });
    if (!pickE) console.log('note entry-music: 소리가 있는 입장 멘트 판이 없다(전부 녹음 대기) — 시험용 소리(옛 입장 녹음)를 걸어 장면 기계만 잰다');
    /* ★[SOURCE_FIRST_1016] 입장 멘트 여섯 판이 모두 자료 글로 바뀌어 다시 받는 중이면 소리 있는 판이 없다 — 그 줄에 시험용 소리(옛 입장 녹음 05_entry-A)를 걸어
       장면 기계(계획 · 그래프 · 이어 듣기 · 크게 보기)를 잰다. 화면은 녹음 대기 줄에 그래프를 안 그린다(GRAPH_MIN · 설계) — 받으면 위 고르기가 그 판을 바로 쓴다 */
    const stand = async () => { if (!pickE) await pg.evaluate(() => { if (window.__emStand) return; window.__emStand = 1; const L0 = window._lSteps; window._lSteps = function (e, ks) { const a = L0.apply(this, arguments); if (ks && ks.length === 1 && ks[0] === 'entry') a.forEach((x) => { if (/^entry-[A-F]$/.test(x.slug || '') && !x.src) { x.src = '/assets/audio/narration/05_entry-A.mp3'; x.pending = false; } }); return a; }; try { render(); } catch (e) {} }); };
    await stand();
    // 1 — ★[REC_SONG_1012 · MU_SRC] 칩 둘 «두 분이 고른 곡 · 추천 곡» · 처음엔 안 눌린 모양 · 카드 없음
    const R1 = await pg.evaluate(() => { const r = document.querySelector('.mk-pick .ls-vars > .ls-mu'), last = r && r === r.parentElement.lastElementChild, ch = r ? [...r.querySelectorAll('.mu-src [role="radio"]')] : [];
      return { row: !!r, last, gl: r && (r.querySelector('.gl') || {}).textContent, chips: ch.map((c) => c.textContent + ':' + c.getAttribute('aria-checked')).join('|'), tab: ch.map((c) => c.getAttribute('tabindex')).join(','), box: r ? r.querySelector('.mu-box').innerHTML.length : -1, link: !!(r && r.querySelector('[data-fk="muguide"]')), input: document.querySelectorAll('body > #muUpFile').length, acc: (document.getElementById('muUpFile') || {}).accept }; });
    ok(`${W} 1 입장 음악 줄 — 고르기 칸 맨 아래 · 이름표 · 칩 둘(처음엔 안 눌린 모양 [MU_SRC]) · 아래 카드 · 링크 없음 · 파일 칸은 화면 밖 하나(확장자만)`, R1.row && R1.last && R1.gl === '입장 음악' && R1.chips === '두 분이 고른 곡:false|스튜디오가 고른 곡:false' && R1.tab === '0,-1' && R1.box === 0 && !R1.link && R1.input === 1 && R1.acc === '.mp3,.m4a,.aac,.wav,.flac', R1);
    // 2 — 칩 «두 분이 고른 곡» → 아직 올린 곡이 없으면 안내 창 [UP_GUIDE_CHIP]
    await pg.click('[data-fk="musrc:up"]'); await pg.waitForTimeout(500);
    const R2 = await pg.evaluate(() => { const d = document.getElementById('mkRecDlg'); return { open: !!d, t: d && (d.querySelector('#mkDlgT') || {}).textContent, steps: d ? [...d.querySelectorAll('.mk-rd-steps p > b')].map((b) => b.textContent).join('|') : '', btns: d ? [...d.querySelectorAll('.mk-dlg-go')].map((b) => b.textContent).join('|') : '', focus: document.activeElement && document.activeElement.getAttribute('data-fk'), scene: !!(d && /이 순간 전체 듣기/.test(d.textContent) && /음악과 함께/.test(d.textContent)), nar: !!(d && /멘트부터 입장까지/.test(d.textContent) && /입장!»?이 끝나는 순간/.test(d.textContent)), seen: (S.tipSeen || {}).mu }; });
    ok(`${W} 2 «두 분이 고른 곡» 칩 → 안내 창(빌더 창 · 단계 넷 · 아래 단추 «알겠어요» 하나 [GUIDE_OK] · [UP_GUIDE_CHIP]) · 파일 창 없음`, R2.open && R2.t === '내 곡을 올리면 이렇게 돼요' && R2.steps === '곡 파일을 올려요|곡이 커지는 자리를 찾아 드려요|들어 보고 골라요|원하는 자리가 없으면 직접 골라요' && R2.btns === '알겠어요' && R2.focus === 'muguideok' && R2.seen === 1 && fileWins === 0, { ...R2, fileWins });
    ok(`${W} 9 안내 창이 «이 순간 전체 듣기 · 음악과 함께»를 말한다 · 나레이션 판은 «멘트부터 입장까지» [ONE_PLAY_1013]`, R2.scene === true && R2.nar === true, R2);
    await pg.click('#mkRecDlg .mk-dlg-go'); await pg.waitForTimeout(400);
    const R2b = await pg.evaluate(() => { const r = document.querySelector('.ls-mu'); return { open: !!document.getElementById('mkRecDlg'), focus: document.activeElement && document.activeElement.getAttribute('data-fk'), chip: r.querySelector('[data-fk="musrc:up"]').getAttribute('aria-checked'), link: (r.querySelector('.cg-links [data-fk="muguide"]') || {}).textContent, cs: (r.querySelector('.mu-cs') || {}).textContent, go: (r.querySelector('[data-fk="muupopen"]') || {}).textContent, hint: (r.querySelector('.mu-uphint') || {}).textContent }; });
    ok(`${W} 2b «알겠어요» → 창만 닫힘 · 칩이 눌린 모양 · 아래 빈 카드(설명 · «곡 파일 올리기» · MP3 · M4A) · 줄 끝 «올리기 안내 보기» · 초점은 칩 · 파일 창 없음`, !R2b.open && R2b.chip === 'true' && R2b.link === '올리기 안내 보기' && /곡이 커지는 자리를 찾아/.test(R2b.cs || '') && /곡 파일 올리기/.test(R2b.go || '') && R2b.hint === 'MP3 · M4A' && R2b.focus === 'musrc:up' && fileWins === 0, { ...R2b, fileWins });
    const fc = pg.waitForEvent('filechooser', { timeout: 5000 }).catch(() => null); await pg.click('[data-fk="muupopen"]'); const ch = await fc;
    ok(`${W} 2c «곡 파일 올리기» → 바로 파일 창(안내는 칩에서 이미 봤다)`, !!ch, { ch: !!ch });
    // 3
    if (ch) await ch.setFiles(SONG); else await pg.setInputFiles('#muUpFile', SONG);
    await pg.waitForFunction(() => { const u = EntryMusic._t.ups(); return u && u.Sg && !u.busy; }, null, { timeout: 60000 }); await pg.waitForTimeout(300);
    const R3 = await pg.evaluate(() => { const u = EntryMusic._t.ups(); return { rec: u.cands.filter((c) => c.rec).map((c) => c.t), pick: u.pick, mu: S.mu, on: [...document.querySelectorAll('.ls-mu .mu-hks .mu-row.on .mu-t')].map((x) => x.textContent).join(), note: (document.querySelector('.ls-mu .mu-hks .mu-row.on .mu-a') || {}).textContent, links: [...document.querySelectorAll('.ls-mu .mu-upft button')].map((b) => b.textContent).join('|'), ly: (() => { const bs = [...document.querySelectorAll('.ls-mu .mu-upft button')].map((b) => Math.round(b.getBoundingClientRect().top)); return Math.max(...bs) - Math.min(...bs); })() }; });
    ok(`${W} 3 올리기 → 0:40 «추천» 고름 · S.mu(곡 · 자리) · 링크 한 줄 «직접 고르기 · 다른 곡 올리기 · 빼기» [UP_LINKS_ONE · PICK_LISTEN_1129]`, R3.rec.length === 1 && Math.abs(R3.rec[0] - 40) < 0.3 && R3.on === '0:40' && /^추천 · /.test(R3.note || '') && R3.mu && R3.mu.src === 'up' && Math.abs(R3.mu.hook - 40) < 0.3 && R3.mu.dur === 150 && R3.links === '직접 고르기|다른 곡 올리기|빼기' && R3.ly <= 1, R3);
    // 10 — 음악과 함께 듣기
    await pg.waitForFunction(() => EntryMusic._t.scene().plan, null, { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(300);
    const scene = () => pg.evaluate(() => { const b = document.querySelector('.em-scene [data-fk="emscene"]'), s = EntryMusic._t.scene(); return Object.assign(s, { pill: b ? b.textContent.replace(/\s+/g, ' ').trim() : null, pressed: b && b.getAttribute('aria-pressed'), off: !!(b && b.classList.contains('off')), dis: b && b.getAttribute('aria-disabled'), at: (s.x == null || !s.plan || s.x >= s.plan.tend - 0.05) ? '' : s.x < s.plan.th ? 'greet' : 'walk' /* [ENTRY_OPEN_1023] 장면 줄은 걷었다 — 지금 칸 = open 선 앞(대기) · 뒤(입장) */, focus: document.activeElement && document.activeElement.getAttribute('data-fk'), graph: !!document.querySelector('.em-scene .em-graph'), has: !!document.querySelector('.em-scene') }); });
    const S10 = await pg.evaluate(() => { const sc = document.querySelector('.em-scene'), mu = document.querySelector('.ls-mu'), pick = mu && mu.closest('.mk-pick'), cv = sc && sc.querySelector('.em-graph canvas'); let ink = 0; if (cv) { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) ink++; }
      const b = sc && sc.querySelector('[data-fk="emscene"]'), s = EntryMusic._t.scene(); return { after: !!(sc && pick && pick.nextElementSibling === sc), gap: sc && mu ? Math.round(sc.getBoundingClientRect().top - mu.getBoundingClientRect().bottom) : null, ink, pill: b && b.textContent.replace(/\s+/g, ' ').trim(), pressed: b && b.getAttribute('aria-pressed'), plan: s.plan, pieces: s.pieces, scn: (sc && sc.querySelector('.lg-scene')) ? 'scene' : (sc && sc.querySelector('.lg-open:not([hidden]) .lgo-t') || {}).textContent || '', lbl: (sc && sc.querySelector('.em-graph').getAttribute('aria-label')) || '', over: document.documentElement.scrollWidth > innerWidth }; });
    const P = S10.plan || {};
    ok(`${W} 10 올리면 고르기 칸 바로 아래 장면(16px) · 그래프 · 알약 «이 순간 전체 듣기 · 음악과 함께» · 목소리 끝 + 0.3초 = 고른 자리 · 곡이 목소리보다 10초 먼저 [ENTRY_BGM_1019]`, S10.after && S10.gap === 16 && S10.ink > 500 && S10.pressed === 'false' && S10.pill === '이 순간 전체 듣기 · 음악과 함께' && S10.plan && Math.abs(P.th - (P.tv + P.V + 0.3)) < 0.01 && Math.abs(P.H - 40) < 0.3 && P.tm === 0 && Math.abs(P.tv - Math.min(10, P.H - P.V - 0.3)) < 0.01 && Math.abs(P.off - Math.max(0, P.H - P.V - 0.3 - 10)) < 0.01 /* ★[RETAKE_168_1030] 곡은 목소리보다 10초 먼저 — 목소리가 길어 그 앞이 10초가 안 되면 곡 처음부터(다시 받을 글은 글 길이로 재서 길어질 수 있다) */ && S10.pieces >= 3 && S10.scn === 'open' /* [ENTRY_OPEN_1023] 장면 줄 없음 · open 세로선(자리 · 모양은 scene-words.mjs) · 종전 [PEND_ENTRY_1014] 짧은 판 접기는 장면 줄이 없어 필요 없다 */ && /«입장!»이 끝나면/.test(S10.lbl) && !S10.over, S10);
    // 24 — ★[ONE_PLAY_1013] 알약 하나 — 장면이 서면 빌더 «이 순간 전체 듣기 · n줄 이어서» 알약은 그리지 않는다(사장님 10/13 «플레이 위아래 두 개» → «a»)
    const S24 = await pg.evaluate(() => ({ mp: [...document.querySelectorAll('.mk-hbtn[data-mp="entry"]')].filter((b) => b.offsetParent).length, scp: document.querySelectorAll('.em-scene [data-fk="emscene"]').length, all: [...document.querySelectorAll('button')].filter((b) => b.offsetParent && /이 순간 전체 듣기/.test(b.textContent)).length }));
    ok(`${W} 24 [ONE_PLAY_1013] 알약 하나 — 장면 알약만 «이 순간 전체 듣기» · 빌더 알약(n줄 이어서)은 없다`, S24.mp === 0 && S24.scp === 1 && S24.all === 1, S24);
    // 11
    await pg.click('[data-fk="emscene"]'); await pg.waitForTimeout(1800);
    const S11 = await scene();
    ok(`${W} 11 누르면 그 자리에서 목소리 · 곡이 함께 · «멈춤» · aria-pressed true · open 선 앞(대기) 칸`, S11.run && S11.x > 0.8 && S11.pill === '멈춤' && S11.pressed === 'true' && S11.at === 'greet', S11);
    const CALL11 = await pg.evaluate(() => EntryScene.SP.call);
    ok(`${W} 11b [ENTRY_CALL_PAUSE_1013] 나레이션 «입장!» 앞 쉼 — ${S11.cut ? '녹음 ' + S11.cut.was.toFixed(2) + '초 → ' + CALL11 + '초로 늘림(마디 ' + S11.vsn + ')' : '녹음 쉼이 ' + CALL11 + '초 이상이라 끊지 않음(마디 ' + S11.vsn + ' · 쉼 = 녹음 값)'}(엔진 SP.call · 당일 콘솔과 같은 엔진)`,
      CALL11 === 1.8 && ((S11.vsn === 2 && !!S11.cut && Math.abs(S11.cut.was + S11.cut.add - CALL11) < 0.01 && S11.cut.add > 0) || (S11.vsn === 1 && !S11.cut && S11.pieces >= 2)),   /* ★[GAP_ENTRY_1106] 녹음 «입장!» 앞 쉼이 SP.call 이상이면 엔진이 끊지 않는다(마디 1 · 쉼 = 녹음 값 · A · C · D · E 2.3초) · 짧으면 1.8 로 늘려 마디 2(B · F) — «입장!» 자리를 짚었는지(녹음 쉼 값)는 entry-call-pause 나(실제 녹음 여섯)가 잰다 */   /* ★[DETAIL_R5_1101 entry-music 11b] 녹음 쉼이 이제 1.77초라 늘리는 몫은 0.03초 — «1.8초로 맞춘다»만 본다(옛 «0.2초 넘게 늘린다»는 1.0초 녹음 때 기준) */ { vsn: S11.vsn, cut: S11.cut, CALL11 });
    // 12
    await pg.click('[data-fk="emscene"]'); await pg.waitForTimeout(300); const S12a = await scene();
    await pg.click('[data-fk="emscene"]'); await pg.waitForTimeout(600); const S12b = await scene();
    ok(`${W} 12 다시 누르면 그 자리에 멈춤 «이어 듣기»(초점 그대로) → 누르면 멈춘 자리부터 · 멘트 앞(음악만)에서 멈췄으면 멘트 자리(tv)부터(★[RESUME_TALK_NOW_1106] 옛 «멈춘 자리 그대로»)`, !S12a.run && S12a.pause > 0.8 && S12a.pill === '이어 듣기' && S12a.focus === 'emscene' && S12b.run && (S12a.pause < S12a.plan.tv ? (S12b.x >= S12a.plan.tv - 0.05 && S12b.x < S12a.plan.tv + 1.5) : (S12b.x >= S12a.pause - 0.05 && S12b.x < S12a.pause + 1.5)), { S12a, S12b });
    // 13
    const gbox = await pg.evaluate(() => { const r = document.querySelector('.em-graph canvas').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    await pg.mouse.click(gbox.x + gbox.w * ((P.th + 1) / P.tend), gbox.y + gbox.h / 2); await pg.waitForTimeout(500); const S13 = await scene();
    ok(`${W} 13 그래프를 누르면 그 자리부터 — 문이 열린 뒤 = «입장» 칸`, S13.run && Math.abs(S13.x - (P.th + 1)) < 1.2 && S13.at === 'walk', S13);
    // 14
    await pg.click('[data-fk="muhkp:0"]'); await pg.waitForTimeout(250); const S14a = Object.assign(await scene(), { prev: await pg.evaluate(() => EntryMusic._t.prev()) });
    await pg.click('[data-fk="muhkp:0"]'); await pg.waitForTimeout(150); await pg.click('[data-fk="emscene"]'); await pg.waitForTimeout(500);
    await pg.evaluate(() => _stopMk()); await pg.waitForTimeout(150); const S14b = await scene();
    ok(`${W} 14 소리 하나 — 자리 ▶ 를 누르면 장면은 멈추고(이어 듣기) · 빌더가 제 소리를 틀어도(_stopMk) 멈춘다`, S14a.prev === 'up#0' && !S14a.run && S14a.pause > 0 && S14a.pill === '이어 듣기' && !S14b.run && S14b.pause > 0 && S14b.pill === '이어 듣기', { S14a, S14b });
    // 19 ~ 23 — 크게 보기
    const big = () => pg.evaluate(() => { const f = document.getElementById('emFull'), cv = f && f.querySelector('.em-graph canvas'); let ink = 0; if (cv && cv.width) { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) ink++; }
      const t = f && f.querySelector('[data-fk="embtog"]'), fw = f && f.querySelector('[data-fk="embfwd"]'), v = f && f.querySelector('.lv video'), sc = f && f.querySelector('.lg-scene, .lgs-walk'), vk = f && f.querySelector('.lf-vk'), vkc = vk ? [...vk.children].map((el) => { const r = el.getBoundingClientRect(); return (r.top + r.bottom) / 2; }) : [];   // [VK_ROW_MID] 머리 표 둘의 세로 가운데
      return { open: !!(f && !f.hidden), role: f && f.getAttribute('role'), modal: f && f.getAttribute('aria-modal'), inert: document.querySelector('.wrap').hasAttribute('inert'), hist: !!(history.state && history.state.em), lab: (document.getElementById('emBigLab') || {}).textContent, cap: (document.getElementById('emBigTxt') || {}).textContent, seg: f ? [...f.querySelectorAll('.lf-seg span')].map((x) => x.className || '-').join(',') : '', tog: t && t.getAttribute('aria-label'), fwdOff: !!(fw && fw.disabled), focus: document.activeElement && document.activeElement.getAttribute('data-fk'), vid: v ? Math.round(v.currentTime * 10) / 10 : null, ink, sceneHidden: !sc /* [ENTRY_OPEN_1023] 장면 줄은 어디에도 없다 */, vkn: vkc.length, vkd: vkc.length ? Math.round((Math.max(...vkc) - Math.min(...vkc)) * 10) / 10 : null, s: EntryMusic._t.scene() }; });
    const B19 = await pg.evaluate(() => { const p = document.querySelector('.em-scene [data-fk="emscene"]').getBoundingClientRect(), b = document.querySelector('.em-scene [data-fk="embig"]'), r = b.getBoundingClientRect(); return { ph: Math.round(p.height), bh: Math.round(r.height), bw: Math.round(r.width), top: Math.round(r.top - p.top), off: b.classList.contains('off'), lbl: b.getAttribute('aria-label'), over: document.documentElement.scrollWidth > innerWidth }; });
    ok(`${W} 19 크게 보기 단추 — 알약 옆 같은 높이 네모 · «크게 보며 듣기»`, B19.bh === B19.ph && B19.bw === B19.bh && B19.top === 0 && !B19.off && B19.lbl === '크게 보며 듣기' && !B19.over, B19);
    await pg.click('[data-fk="embig"]'); await pg.waitForTimeout(1200); const B20 = await big();
    const capAtX = (x) => x < P.tv ? '음악이 작게 흐르기 시작해요' : x < P.th ? null : x < P.th + 1.4 ? '음악이 크게 올라와요' : x < P.th + 3.2 ? '문이 열려요' : '두 분이 함께 걸어 들어와요';   // 시험실 STEP_AT · STEP_TXT
    ok(`${W} 20 누르면 크게 보기(뒤는 잠김 · 뒤로 가기 한 칸) · 멈춘 자리에서 이어서 · 그 자리 자막 · ▶ 에 초점 · 그래프(장면 줄 없음) · 머리 표(입장 음악 · 곡)가 한 줄 가운데([VK_ROW_MID] · 나레이션 표는 TAG_OFF_1101 로 걷음)`, B20.open && B20.role === 'dialog' && B20.modal === 'true' && B20.inert && B20.hist && B20.s.run && B20.s.x >= S14b.pause - 0.05 && (capAtX(B20.s.x) === null || B20.cap === capAtX(B20.s.x)) && B20.tog === '멈추기' && B20.focus === 'embtog' && B20.ink > 300 && B20.sceneHidden && B20.vkn >= 1 && B20.vkd <= 1, B20);   /* ★[DETAIL_R5_1101 entry-music 20 · TAG_OFF_1101] «나레이션» 표는 10/31 사장님 지시로 걷었다 — 머리 표는 «입장 음악 · 곡» 하나 · 이어서 재생(run · «멈추기»)이 맞는 동작 */
    await pg.click('#emFull [data-fk="embtog"]'); await pg.waitForTimeout(300); const B21a = await big(); await pg.click('#emFull [data-fk="embtog"]'); await pg.waitForTimeout(500); const B21b = await big();
    ok(`${W} 21 ⏸ = 그 자리에 멈춤(이어 듣기) · ▶ = 이어서`, !B21a.s.run && B21a.s.pause > 0 && B21a.tog === '이어 듣기' && B21b.s.run && B21b.s.x >= B21a.s.pause - 0.05 && B21b.tog === '멈추기', { B21a, B21b });
    await pg.click('#emFull [data-fk="emblast"]'); await pg.waitForTimeout(900); const B22a = await big();
    await pg.waitForTimeout(Math.max(0, (P.th + 0.9 - B22a.s.x) * 1000)); const B22b = await big();
    await pg.click('#emFull [data-fk="embfwd"]'); await pg.waitForTimeout(800); const B22c = await big();   // › = 다음 연출 칸 0.2초 앞부터(시험실 STEP_NAV) · 재생은 0.15초 뒤에 시작한다
    await pg.click('#emFull [data-fk="embfwd"]'); await pg.waitForTimeout(800); const B22d = await big();
    if (process.env.EM_DEBUG) console.log(JSON.stringify({ B22a, B22b, B22c, B22d }));
    ok(`${W} 22 마지막 줄 → 그 줄 자막 → 크게 올라오면 «음악이 크게 올라와요»(셋째 칸) → › «문이 열려요» → › «걸어 들어와요» · 영상이 그 자리부터 · › 는 마지막 칸에서 꺼짐`, B22a.lab === '나레이션' && B22a.cap === '신랑 신부, 입장!' && /^done,on,/.test(B22a.seg) && B22b.cap === '음악이 크게 올라와요' && /^done,done,on,/.test(B22b.seg) && B22b.vid != null && B22c.cap === '문이 열려요' && /^done,done,done,on,/.test(B22c.seg) && !B22c.fwdOff && B22d.cap === '두 분이 함께 걸어 들어와요' && /^done,done,done,done,on$/.test(B22d.seg) && B22d.fwdOff && B22d.vid > 0.5, { B22a, B22b, B22c, B22d });
    await pg.click('#emFull [data-fk="embigmin"]'); await pg.waitForTimeout(500); const B23a = await big();
    await pg.click('[data-fk="embig"]'); await pg.waitForTimeout(500); await pg.keyboard.press('Escape'); await pg.waitForTimeout(400); const B23b = await big();
    const u0 = pg.url(); await pg.click('[data-fk="embig"]'); await pg.waitForTimeout(500); await pg.goBack(); await pg.waitForTimeout(600); const B23c = Object.assign(await big(), { same: pg.url() === u0, page: await pg.evaluate(() => _mkState().at) });
    ok(`${W} 23 ⌄ · Esc · 뒤로 가기로 닫힌다 — 잠금이 풀리고 초점은 연 단추 · 페이지는 그대로(② 입장)`, !B23a.open && !B23a.inert && !B23a.hist && B23a.focus === 'embig' && !B23b.open && !B23b.inert && B23b.focus === 'embig' && !B23c.open && !B23c.inert && B23c.same && B23c.page === 'entry', { B23a, B23b, B23c });
    // 25 — ★[ONE_PLAY_1013] 장면이 끝나면(음악이 잦아든 뒤) 그 순간 다음 줄부터 빌더가 이어서 · 그동안 알약은 «멈춤» · 누르면 멈춘다
    const rest = await pg.evaluate(() => { const a = _lSteps(ENG, ['entry']).filter((x) => !x.quiet), j = a.findIndex((x) => (x.own && x.up === 'entry') || /^entry-[A-F]$/.test(x.slug || '')); return { n: a.length, j, next: j > -1 && a[j + 1] ? (a[j + 1].slug || a[j + 1].lab || '?') : '' }; });
    const g25 = await pg.evaluate(() => { const r = document.querySelector('.em-scene .em-graph canvas').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }), P25 = (await scene()).plan;
    await pg.mouse.click(g25.x + g25.w * Math.max(0, (P25.tend - 1.2) / P25.tend), g25.y + g25.h / 2);
    /* ★[MATJEOL_SPLIT_1013 2026-10-13] 맞절이 입장 바로 뒤의 따로 순간이 되어 새 코스 입장 순간의 줄은 장면 하나다(다음 줄 없음) —
       그때는 장면이 끝나면 이어 틀 줄 없이 멈추고 알약이 제 이름으로 돌아오는지 잰다. 입장에 줄이 다시 생기면(3단계 원고 7장 «입장 받는 말») 아래 이어 듣기 검사가 저절로 돈다 */
    if (!rest.next) {
      await pg.waitForFunction(() => { const s = EntryMusic._t.scene(); return s.ended && !s.run; }, null, { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(600);
      const S25n = Object.assign(await scene(), { lp: await pg.evaluate(() => ({ n: LP.q.length, on: _mpOn('entry') })) });
      ok(`${W} 25 [ONE_PLAY_1013 · MATJEOL_SPLIT_1013] 입장 순간 줄은 장면 하나 — 장면이 끝나면 이어 틀 줄 없이 멈추고 알약은 «이 순간 전체 듣기 · 음악과 함께»(맞절은 다음 순간 쪽)`, rest.j > -1 && rest.n === 1 && S25n.ended && !S25n.run && S25n.lp.n === 0 && !S25n.lp.on && S25n.pill === '이 순간 전체 듣기 · 음악과 함께' && S25n.pressed === 'false', { rest, S25n });
    } else {
    await pg.waitForFunction(() => typeof LP !== 'undefined' && LP.q.length > 0 && _mpOn('entry'), null, { timeout: 12000 }).catch(() => {}); await pg.waitForTimeout(200);
    const S25a = Object.assign(await scene(), { lp: await pg.evaluate(() => { const st = LP.q[LP.i]; return { n: LP.q.length, i: LP.i, k: st && st.k, own: !!(st && st.own), slug: (st && st.slug) || '', on: _mpOn('entry') }; }) });
    await pg.click('[data-fk="emscene"]'); await pg.waitForTimeout(400);
    const S25b = Object.assign(await scene(), { lp: await pg.evaluate(() => LP.q.length) });
    ok(`${W} 25 [ONE_PLAY_1013] 장면이 끝나면(★[ENTRY_UNDER_1101] 도착에서 잦아들기 시작하면 넘긴다) 다음 줄(${rest.next || '없음'})부터 이어서 · 그동안 알약 «멈춤» · 누르면 멈추고 «이 순간 전체 듣기 · 음악과 함께»`, rest.j > -1 && !!rest.next && ((S25a.ended && !S25a.run) || S25a.hand) && S25a.lp.on && S25a.lp.k === 'entry' && !S25a.lp.own && !/^entry-[A-F]$/.test(S25a.lp.slug) && S25a.pill === '멈춤' && S25a.pressed === 'true' && S25b.lp === 0 && S25b.pill === '이 순간 전체 듣기 · 음악과 함께' && S25b.pressed === 'false', { rest, S25a, S25b });
    }   // [MATJEOL_SPLIT_1013] 이어 듣기 갈래 끝
    // 26 — ★[ONE_PLAY_1013 · LS_MAKE_ALL] 빌더가 이 순간 줄을 만드는 동안 알약은 «만드는 중»(차오름 · 눌러도 틀지 않는다) · 다 되면 제 이름으로
    const pill26 = () => pg.evaluate(() => { const b = document.querySelector('.em-scene [data-fk="emscene"]'), s = EntryMusic._t.scene(); return { t: b && b.textContent.replace(/\s+/g, ' ').trim(), dis: !!(b && b.disabled), busy: b && b.getAttribute('aria-busy'), fill: !!(b && b.classList.contains('wfill')), run: s.run, pend: s.pend, lp: LP.q.length }; });
    await pg.evaluate(() => { MK.lsMake = MK.lsMake || {}; MK.lsMake.entry = { at: Date.now(), d: 5 }; EntryMusic.paint(); }); const S26a = await pill26();
    await pg.click('[data-fk="emscene"]', { force: true }); await pg.waitForTimeout(400); const S26b = await pill26();
    await pg.evaluate(() => { delete MK.lsMake.entry; EntryMusic.paint(); }); await pg.waitForTimeout(800); const S26c = await pill26();
    ok(`${W} 26 [ONE_PLAY_1013 · LS_MAKE_ALL] 만드는 동안 알약 «만드는 중»(차오름 · 잠김) · 눌러도 틀지 않음 · 끝나면 «이 순간 전체 듣기 · 음악과 함께»`, S26a.t === '만드는 중' && S26a.dis && S26a.busy === 'true' && S26a.fill && !S26b.run && !S26b.pend && S26b.lp === 0 && S26c.t === '이 순간 전체 듣기 · 음악과 함께' && !S26c.dis && !S26c.run, { S26a, S26b, S26c });
    await pg.evaluate(() => _stopMk()); await pg.waitForTimeout(150);
    // 4
    await pg.click('[data-fk="muhkp:0"]'); await pg.waitForTimeout(250);
    const R4a = await pg.evaluate(() => ({ prev: EntryMusic._t.prev(), p: document.querySelector('[data-fk="muhkp:0"]').getAttribute('aria-pressed'), song: document.querySelector('[data-fk="muprev"]').getAttribute('aria-pressed') }));
    await pg.click('[data-fk="muhkp:0"]'); await pg.waitForTimeout(200);
    const R4b = await pg.evaluate(() => ({ prev: EntryMusic._t.prev(), p: document.querySelector('[data-fk="muhkp:0"]').getAttribute('aria-pressed') }));
    ok(`${W} 4 자리 ▶ = 앞뒤 들어 보기 → ■ · 다시 누르면 멈춤 · aria-pressed true/false [PRESSED_BOOL]`, R4a.prev === 'up#0' && R4a.p === 'true' && R4a.song === 'false' && R4b.prev === null && R4b.p === 'false', { R4a, R4b });
    // 4c ★[PREV_12_60_1013] 곡 줄 ▶(음악만 듣기) = 문이 열리는 자리 12초 앞부터 1분 — 추천 곡 카드 ▶ 와 같은 값(CAR_PRE · CAR_LEN)
    await pg.click('[data-fk="muprev"]'); await pg.waitForTimeout(250);
    const R4c = await pg.evaluate(() => ({ pv: EntryMusic._t.pv(), car: EntryMusic._t.car(), p: document.querySelector('[data-fk="muprev"]').getAttribute('aria-pressed') }));
    await pg.click('[data-fk="muprev"]'); await pg.waitForTimeout(200);
    ok(`${W} 4c [PREV_12_60_1013] 곡 줄 ▶ = 문이 열리는 자리 12초 앞부터 1분(${R4c.pv ? R4c.pv.x0.toFixed(2) + '초부터 ' + R4c.pv.d.toFixed(2) + '초' : '?'}) · 추천 곡 카드와 같은 값`,
      R4c.car.pre === 12 && R4c.car.len === 60 && R4c.p === 'true' && !!R4c.pv && R4c.pv.key === 'up' && Math.abs(R4c.pv.x0 - (R4c.pv.H - 12)) < 0.01 && Math.abs(R4c.pv.d - 60) < 0.01, R4c);
    // 5
    await pg.click('[data-fk="mupick"]'); await pg.waitForTimeout(300); await pg.click('[data-fk="mupknum"]'); await pg.waitForTimeout(200); await pg.fill('#muOwn', '105'); await pg.click('[data-fk="muownset"]'); await pg.waitForTimeout(250); await pg.click('[data-fk="mupkok"]');   /* [PICK_NUM_MSG_1129] 숫자로 맞추기 = 고른 자리만(창 안 한 줄) · 넣는 것은 «이 자리로» */ await pg.waitForTimeout(400);
    const R5 = await pg.evaluate(() => { const rows = [...document.querySelectorAll('.ls-mu .mu-hks .mu-row')]; return { last: rows.length && rows[rows.length - 1].querySelector('.mu-t').textContent, on: [...document.querySelectorAll('.ls-mu .mu-hks .mu-row.on .mu-t')].map((x) => x.textContent).join(), mu: S.mu, val: EntryMusic._t.ups().ownTxt, dlg: !!document.querySelector('#mkRecDlg .mu-pkn') }; });   /* [PICK_LISTEN_1129] 맞추면 창이 닫힌다 · 적은 글은 ownTxt */
    ok(`${W} 5 직접 적기 105 → 1:05 · 맨 아래 줄 · 고름 · S.mu.typed 65 [HOOK_TYPE]`, R5.last === '1:05' && R5.on === '1:05' && R5.mu.typed === 65 && R5.mu.hook >= 64.75 && R5.mu.hook <= 66 && R5.val === '1:05' && !R5.dlg, R5);
    const S15 = await scene();
    ok(`${W} 15 자리를 바꾸면(1:05) 멈춘 자리를 걷고 새 자리로 다시 짠다 — «이 순간 전체 듣기 · 음악과 함께»`, !S15.run && S15.pause === null && S15.plan && Math.abs(S15.plan.H - R5.mu.hook) < 0.01 && S15.pill === '이 순간 전체 듣기 · 음악과 함께', S15);
    // 6
    /* [PICK_LISTEN_1129] 옛 6(카드 적는 칸 = ▶ 알약 크기 · OWN_PILL_SAME)은 은퇴 — 카드에 숫자 칸이 없다(처음부터 시키지 않음 · 숫자는 «직접 고르기» 창 안 작은 칸 · pick-listen.mjs 가 잰다) */
    const R6 = await pg.evaluate(() => ({ own: !!document.querySelector('.ls-mu #muOwn'), row: !!document.querySelector('.ls-mu .mu-own'), over: document.documentElement.scrollWidth > innerWidth }));
    ok(`${W} 6 카드엔 숫자 칸 없음(직접 고르기 창으로) · 가로 넘침 없음 [PICK_LISTEN_1129]`, !R6.own && !R6.row && !R6.over, R6);
    // 7
    await pg.reload({ waitUntil: 'load' }); await pg.waitForTimeout(1200); await stand();   /* [SOURCE_FIRST_1016] 새로고침하면 시험용 소리를 다시 건다 */
    const at = await pg.evaluate(() => _mkState().at); if (at !== 'entry') { await pg.evaluate(() => { for (let i = 0; i < STEPS.length; i++) if (STEPS[i].k === 'listen') idx = i; mkGo('entry'); }); await pg.waitForTimeout(800); }
    await pg.waitForFunction(() => window.EntryMusic && EntryMusic._t.restore() === 2, null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(500);
    const R7 = await pg.evaluate(() => { const u = EntryMusic._t.ups(); return { ok: !!(u && u.Sg), on: [...document.querySelectorAll('.ls-mu .mu-hks .mu-row.on .mu-t')].map((x) => x.textContent).join(), val: EntryMusic._t.ups().ownTxt, mu: S.mu }; });   /* [PICK_LISTEN_1129] 숫자 칸은 창 안 — 되살린 글은 ownTxt 로 */
    ok(`${W} 7 새로고침 → 이 기기에 둔 곡으로 다시 풀고 고른 자리(1:05) 그대로`, R7.ok && R7.on === '1:05' && R7.val === '1:05' && R7.mu && R7.mu.typed === 65, R7);
    await pg.waitForFunction(() => EntryMusic._t.scene().plan, null, { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(300); const S16 = await scene();
    ok(`${W} 16 새로고침 뒤에도 장면 칸이 다시 선다(이 기기에 둔 곡 · 1:05)`, S16.has && S16.graph && S16.plan && Math.abs(S16.plan.H - R7.mu.hook) < 0.06 && S16.pill === '이 순간 전체 듣기 · 음악과 함께', S16);
    // 17 — 두 분 AI 목소리를 아직 안 만들었을 때
    await pg.evaluate(() => { RitualOpen.FEATURE = RitualOpen.FEATURE || {}; RitualOpen.FEATURE.voiceClone = true; render(); }); await pg.waitForTimeout(400);
    const aiChip = await pg.evaluate(() => !!document.querySelector('[data-fk="lsc:entryVoice:ai"]'));
    if (aiChip) { await pg.click('[data-fk="lsc:entryVoice:ai"]'); await pg.waitForTimeout(700); for (let i = 0; i < 3; i++) { if (await pg.evaluate(() => !!document.getElementById('mkRecDlg'))) { await pg.evaluate(() => mkDlgClose()); await pg.waitForTimeout(400); } } }
    const S17a = await scene(); await pg.click('[data-fk="emscene"]', { force: true }); await pg.waitForTimeout(500);
    const S17b = Object.assign(await scene(), { toast: await pg.evaluate(() => { const t = document.getElementById('lsToast'); return t && !t.hidden ? t.textContent : ''; }) });
    const S17c = await pg.evaluate(() => { const b = document.querySelector('.em-scene [data-fk="embig"]'); return { off: !!(b && b.classList.contains('off')), dis: b && b.getAttribute('aria-disabled') }; });
    ok(`${W} 17 두 분 AI 목소리를 아직 안 만들었으면 — 그래프 없이 흐린 알약(크게 보기 단추도) · 눌러도 틀지 않고 빌더 알림`, aiChip && S17a.has && !S17a.graph && S17a.off && S17a.dis === 'true' && S17c.off && S17c.dis === 'true' && !S17b.run && !S17b.pend && !!S17b.toast, { aiChip, S17a, S17b, S17c });
    // 8
    await pg.click('[data-fk="muupdel"]'); await pg.waitForTimeout(400);
    const R8 = await pg.evaluate(() => ({ mu: S.mu || null, empty: !!document.querySelector('.ls-mu [data-fk="muupopen"]'), rows: document.querySelectorAll('.ls-mu .mu-row').length }));
    ok(`${W} 8 빼기 → S.mu 없음 · 빈 카드`, R8.mu === null && R8.empty && R8.rows === 0, R8);
    const S18 = await pg.evaluate(() => ({ sc: !!document.querySelector('.em-scene'), mp: [...document.querySelectorAll('.mk-hbtn[data-mp="entry"]')].filter((x) => x.offsetParent).length, n: _lSteps(ENG, ['entry']).filter((x) => !x.quiet).length }));
    /* ★[MATJEOL_SPLIT_1013 2026-10-13] 맞절이 따로 순간이 되어 새 코스 입장 줄은 하나다 — 줄 하나면 «이 순간 전체 듣기» 알약이 없다(PLAY_ONE · 줄의 ▶ 가 그 자리).
       입장에 줄이 둘 이상이면(3단계 원고 7장 «입장 받는 말») 종전대로 빌더 알약이 하나 돌아온다 */
    ok(`${W} 18 빼기 → 장면 칸도 없어진다 · 빌더 알약은 줄이 둘 이상일 때만 하나(알약은 늘 하나 이하 [ONE_PLAY_1013 · PLAY_ONE · MATJEOL_SPLIT_1013])`, !S18.sc && S18.mp === (S18.n >= 2 ? 1 : 0) && S18.n >= 1, S18);
    ok(`${W} 9b 쪽 오류 없음`, errs.length === 0, errs.slice(0, 3));
    await ctx.close();
  }
} catch (e) { console.log('FAIL 잴 수 없었다 — ' + (e && e.message)); fail++; }
await br.close(); srv.close();
console.log(fail ? `entry-music: FAIL ${fail}` : 'entry-music: ok'); process.exit(fail ? 1 : 0);
