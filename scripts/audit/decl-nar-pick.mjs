// ★★[DECL_NAR_PICK_1204 J-1129-200/201 · 대표님 11/30 23:13 · 12/4 12:39 · 12:41 · 부장 12/4 12:35 판정 다섯] 성혼 선언 «나레이션으로» · «문구 고르기» 여섯 (390 · 1280)
//   ⓪ 스위치(ME_DECL_NAR.ON)가 꺼져 있으면 종전 판 그대로 — 읽는 길 칩 없음 · «읽어 주실 분» 호칭 칩 있음
//   ① 켜면 읽는 길 칩 둘(«나레이션으로» · «가족 · 지인이 직접 읽음» · «빼기» 없음) · 처음엔 둘 다 안 눌림 + «고르지 않으시면 …» 한 줄
//   ② «나레이션으로» → 문구 6줄(A~F · 짧은 이름 · 약 N초 = 설계서 표 값) · 처음 C(기본 표 · 작은 글) · 호칭 칩 · 사람 판 흐름 없음
//   ③ «이렇게 읽어요» = decl-nar.js 글 그대로 · 이름(고객 시트) · 날짜(예식일 · 숫자) 자동 · 맺음은 여섯 안 모두 끝
//   ④ D 를 누르면 글이 D 로 · S.declPick = 'D' · 이름 없으면 «신랑 신부 두 사람은,» … «오늘, …»
//   ⑤ «▶ 들어 보기» — 소리가 없으면 흐림(aria-disabled) + 아래 알림 «아직 들어 볼 소리를 준비 중이에요» · 있으면 재생(■ 멈추기)
//   ⑥ «가족 · 지인이 직접 읽음» → 호칭 칩 돌아옴 · 지금 선언문 첫머리만 «신랑 ○○○ 군, 신부 ○○○ 양은,» · 390 가로 넘침 없음
//   ★[DECL_NAR_TEXT3_1204 부장 12:52 · 1-0 ae3a734] 나레이션 길 글 셋 — ⑦ 순간 머리 설명 · 길이 ⑧ 부탁드릴 것: «읽어 주실 분 정하기» 없음 ·
//      «이 역할 전달하기» 선언 카드 없음 ⑨ 흐름 보기(④ 순간 아래 줄) «나레이션(…) · 약 N초» · 가족 · 지인 길은 지금 글 그대로
//   ★[DECL_C_FORMAL_1204 1-0 22:52 · 부장 22:54] C = 새 안(격식) — 옛 C 의 큐 «(박수)» «(하객 한마디)» · C 안내 줄 · 외칠 말 굵게 · 50초(사람 구간)는 없다 ·
//      C 도 길이 = sec · 흐름 «나레이션(격식) · 약 N초» · 소리 narr-C.mp3 한 파일 · 기본은 C 그대로. C 값은 decl-nar.js 에서 읽는다 · 글은 1-0 이 준 두 판(이름판 · 이름 없는 판)과 글자 대조
//   --selftest = C 길이를 바꾸고 · 맺음 날짜를 빼고 · 옛 C 의 사람 구간 덧셈을 되살리고 · D 만 다른 맺음을 지워 놓고 이 검사가 빨개지는지 본다(죽은 검사 막기)
//   SHOTS=<폴더> 면 스크린샷(전 = 스위치 꺼짐 판 · 뒤 = 켜짐 판)
//   종료 코드 0 = 통과 · 1 = 실패 · 2 = 재지 못함
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
const SELF = process.argv.includes('--selftest'); const SHOTS = process.env.SHOTS || '';
const D = require(path.join(ROOT, 'assets/decl-nar.js'));
// 설계서(docs #216 7752483 «문구 고르기 화면용 표») 길이 · 이름 — 여기 손으로 적은 값과 decl-nar.js 가 어긋나면 빨강
const WANT = { A: ['담백', 27], B: ['따뜻', 32], C: ['격식', 23], D: ['짧고 굵게', 20], E: ['시적인 한 줄', 27], F: ['웃음 살짝', 28] };   // [DECL_C_FORMAL_1204] C = 격식 23초(1-0 · 부장 12/4 22:57)
const PC = D.PICKS.C, CSMALL = '약 ' + PC.sec + '초' + (PC.note ? ' · ' + PC.note : '');
let fail = 0; const ok = (m, c, d) => { if (!SELF || !c) console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || !d ? '' : ' → ' + d}`); if (!c) fail++; };
// ★[DECL_D_CLOSE_1204 · DECL_C_FORMAL_1204] 1-0 글(부장 12/4 22:57 · 22:59) 글자 대조 — 이름판 · 이름 없는 판 · 맺음(D 만 다르고 다섯은 공용 그대로)
{ const NM = { groom: '김하늘', bride: '이바다', date: '2027-01-06' }, CB = '서로를 평생의 반려로 맞기로 하고 이 자리에서 그 뜻을 밝혔습니다. 두 사람의 뜻이 하나임을 확인하였기에, 여기 함께하신 모든 분 앞에서, 두 사람이 부부가 되었음을 선언합니다. ', DB = '오늘 여러분 앞에서 서로의 평생이 되기로 약속했습니다. 이 약속으로, 두 사람이 부부가 되었음을 선언합니다. ', DC = '이 선언을 모먼트 에디트가 하객 여러분과 함께 기록합니다.';
  const txt = (v, o) => D.textOf(v, o);
  ok('글 C 이름판 = 1-0 글', txt('C', NM) === '신랑 김하늘 군, 신부 이바다 양은, ' + CB + '2027년 1월 6일, 모먼트 에디트가 하객 여러분과 함께.', txt('C', NM));
  ok('글 C 이름 없는 판 = 1-0 글', txt('C', {}) === '신랑 신부 두 사람은, ' + CB + '오늘, 모먼트 에디트가 하객 여러분과 함께.', txt('C', {}));
  ok('글 D 이름판 = 1-0 글(D 만 다른 맺음)', txt('D', NM) === '신랑 김하늘 군, 신부 이바다 양은, ' + DB + '2027년 1월 6일, ' + DC, txt('D', NM));
  ok('글 D 이름 없는 판 = 1-0 글', txt('D', {}) === '신랑 신부 두 사람은, ' + DB + '오늘, ' + DC, txt('D', {}));
  ok('다른 다섯 안 맺음은 공용 글자 그대로 «…, 모먼트 에디트가 하객 여러분과 함께.»', D.CLOSE === ', 모먼트 에디트가 하객 여러분과 함께.' && ['A', 'B', 'C', 'E', 'F'].every((v) => !D.PICKS[v].close && txt(v, NM).endsWith('2027년 1월 6일, 모먼트 에디트가 하객 여러분과 함께.')), ['A', 'B', 'C', 'E', 'F'].map((v) => txt(v, NM).slice(-30)).join(' | '));
  ok('길이 범위 = 20~32초(C 23 · D 20)', Math.min(...D.ORDER.map(D.spanOf)) === 20 && Math.max(...D.ORDER.map(D.spanOf)) === 32, D.ORDER.map((v) => v + D.spanOf(v)).join(' ')); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const p = path.join(ROOT, u); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
const br = await pw.chromium.launch(); const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const SRC = fs.readFileSync(path.join(ROOT, 'assets/decl-nar.js'), 'utf8');
const dnSrc = (on, ready) => { let s = SRC.replace('var ON = false;', on ? 'var ON = true;' : 'var ON = false;'); if (ready) s = s.replace('var READY = {};', 'var READY = ' + JSON.stringify(ready) + ';');
  if (SELF) s = s.replace("C: { nm: '격식', sec: " + PC.sec + ",", "C: { nm: '격식', sec: " + (PC.sec - 2) + ",").replace("if (dt) out.push({ dt: dt }); else out.push({ t: '오늘' });", "out.push({ t: '오늘' });").replace("return PICKS[pickOf(v)].sec; }", "return PICKS[pickOf(v)].sec + (pickOf(v) === 'C' ? 14 : 0); }").replace("out.push({ t: p.close || CLOSE });", "out.push({ t: CLOSE });"); return s; };   // [DECL_D_CLOSE_1204] D 만 다른 맺음을 지워 본다
const CU = { groom: '김하늘', bride: '이바다', weddingDate: '2027-01-06' };
const setup = (o) => { try { _lsToastOff(); } catch (e) {} courseStarted = true; S.course = 'open'; S.on = { welcome: 1, vow: 1, ring: 1, declare: 1, letter: 1, tribute: 1, toast: 1 };
  delete S.declTitle; S.declareWho = ''; S.declHow = o.how || ''; S.declPick = o.pick || ''; S.touched = {}; S.tx = {}; S.mkc = {}; S.cueSig = {}; LS.refOpen = {};
  CUST = o.cust || null; try { opSync(); } catch (e) {} try { buildSteps(); } catch (e) {}
  for (let i = 0; i < STEPS.length; i++) if (STEPS[i].k === 'listen') { idx = i; render(); } mkGo('declare'); };
const look = () => { const N = (t) => String(t || '').replace(/\u00a0/g, ' ');   // 화면이 숫자 · 단위 사이를 붙임 칸(nbsp)으로 바꾼다 — 보이는 글은 같다
 const pg0 = document.querySelector('.mk-pg'), rg = (l) => pg0 && pg0.querySelector('[role=radiogroup][aria-label="' + l + '"]');
  const how = rg('읽는 길'), howRow = how && how.closest('.ls-cg');
  return { how: how ? [...how.querySelectorAll('[role=radio]')].map((b) => [b.textContent.trim(), b.getAttribute('aria-checked')]) : null,
    howNote: howRow ? ((howRow.querySelector('.ls-gnote') || {}).textContent || '') : '',
    title: !!rg('읽어 주실 분'), nex: !!rg('선언 멘트'), flow: !!(pg0 && pg0.querySelector('.mk-flowsec')),
    opts: [...document.querySelectorAll('.mk-pg .dn-opt')].map((x) => ({ nm: N((x.querySelector('.dn-nm').firstChild || {}).textContent), small: N((x.querySelector('.dn-nm small') || {}).textContent), tag: !!x.querySelector('.dn-tag'), on: x.querySelector('.dn-pick').getAttribute('aria-checked'), pl: x.querySelector('.dn-pl').textContent, dis: x.querySelector('.dn-pl').getAttribute('aria-disabled') })),
    head: N((document.querySelector('.mk-pg .mk-one') || {}).textContent), dnNote: N((document.querySelector('.mk-pg .mk-dnnote') || {}).textContent), askDecl: /성혼 선언문 읽어 주실 분 정하기|성혼 선언문 낭독 · /.test(document.querySelector('.mk-pg') ? document.querySelector('.mk-pg').textContent : ''),
    shout: [...document.querySelectorAll('.mk-pg .dn-v .q-say, .mk-pg .dn-v .q-nm')].map((x) => +getComputedStyle(x).fontWeight),
    txt: N((document.querySelector('.mk-pg .dn-v') || {}).textContent), ems: [...document.querySelectorAll('.mk-pg .dn-v em')].map((x) => N(x.textContent)), cues: [...document.querySelectorAll('.mk-pg .dn-v .dn-cue')].map((x) => x.textContent),
    ref: N((document.querySelector('.mk-pg .mk-rbody .mk-rw') || {}).textContent), pick: S.declPick, hw: S.declHow,
    sw: document.scrollingElement.scrollWidth, cw: document.documentElement.clientWidth }; };
const toastTxt = () => [...document.querySelectorAll('#lsToast,[role=status]')].map((x) => x.textContent).join(' | ');
const nameless = (v) => D.textOf(v, {});
try {
  for (const w of [390, 1280]) {
    for (const on of [false, true]) {
      const pg = await br.newPage({ viewport: { width: w, height: 1100 }, hasTouch: w < 1000 }); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
      await pg.route('**/*', (rt) => { const u = rt.request().url(); if (u.startsWith('http://127.0.0.1:' + port)) { if (/\/assets\/decl-nar\.js/.test(u)) return rt.fulfill({ status: 200, contentType: 'text/javascript', body: dnSrc(on) }); return rt.continue(); }
        if (/script\.google\.com/.test(u)) return rt.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); return rt.fulfill({ status: 200, body: '' }); });
      await pg.goto(`http://127.0.0.1:${port}/order-preview.html`, { waitUntil: 'load' }); await wait(800);
      const shot = async (n) => { if (!SHOTS) return; await pg.evaluate(() => { document.querySelectorAll('.reveal,section,body').forEach((x) => { x.style.opacity = '1'; x.style.contentVisibility = 'visible'; }); });
        const el = await pg.$('.mk-pg'); await wait(200); if (el) await el.screenshot({ path: path.join(SHOTS, `${n}_${w}.png`) }); };   // 순간 쪽 한 장(머리 · 고르기 · 글)
      await pg.evaluate(setup, { cust: CU }); await wait(500);
      let a = await pg.evaluate(look);
      if (!on) {
        ok(`${w} ⓪ 스위치 꺼짐 = 읽는 길 칩 없음 · 호칭 칩 그대로`, a.how === null && a.title && a.opts.length === 0, JSON.stringify(a.how));
        await shot('꺼짐_성혼선언'); await pg.close(); continue;   // 전(main) 캡처는 따로 찍는다 — 덮어쓰지 않게
      }
      ok(`${w} ① 읽는 길 칩 둘 · 빼기 없음 · 둘 다 안 눌림`, JSON.stringify(a.how) === JSON.stringify([['나레이션으로', 'false'], ['가족 · 지인이 직접 읽음', 'false']]), JSON.stringify(a.how));
      ok(`${w} ① 안 고른 한 줄`, a.howNote === '고르지 않으시면 가족 · 지인이 직접 읽어요', a.howNote);
      await pg.click('[data-fk="lsc:declHow:narr"]'); await wait(400); a = await pg.evaluate(look);
      ok(`${w} ② 문구 6줄 · 이름 · 길이 = 설계서 표`, a.opts.length === 6 && D.ORDER.every((v, i) => a.opts[i].nm.trim() === v + ' ' + WANT[v][0] && a.opts[i].small.startsWith('약 ' + WANT[v][1] + '초')), JSON.stringify(a.opts.map((x) => x.nm + '/' + x.small)));
      ok(`${w} ② 처음 C 눌림 · 기본 표 C 하나 · C 작은 글 = decl-nar.js 값`, a.opts.map((x) => x.on).join() === 'false,false,true,false,false,false' && a.opts.filter((x) => x.tag).length === 1 && a.opts[2].tag && a.opts[2].small === CSMALL, JSON.stringify(a.opts.map((x) => [x.on, x.tag, x.small])));
      ok(`${w} ② 나레이션 길 = 호칭 칩 · 선언 멘트 · 사람 판 흐름 없음`, !a.title && !a.flow && !a.nex, JSON.stringify({ t: a.title, f: a.flow }));
      const wantC = D.textOf('C', { groom: CU.groom, bride: CU.bride, date: CU.weddingDate }).replace(/[«»]/g, '');   // [GUIL_OFF] 화면은 «»를 글꼴(명조 · 굵게)로 바꿔 그린다 — 따옴표만 빼고 같은 글
      ok(`${w} ③ 이렇게 읽어요 = C 글(이름 · 날짜 자동)`, a.txt === wantC && a.txt.startsWith('신랑 김하늘 군, 신부 이바다 양은, '), (() => { const x = a.txt; let i = 0; while (i < x.length && x[i] === wantC[i]) i++; return `${i}자째부터 다름 · 화면 «${x.slice(i - 10, i + 20)}» · 글 «${wantC.slice(i - 10, i + 20)}»`; })());
      ok(`${w} ③ 맺음 = 글 끝 · 날짜 숫자`, a.txt.endsWith('2027년 1월 6일, 모먼트 에디트가 하객 여러분과 함께.'), a.txt.slice(-60));
      ok(`${w} ③ 굵게 = 이름 둘 · 날짜 · 큐 없음 · 외칠 말 굵게 없음 [DECL_C_FORMAL_1204]`, JSON.stringify(a.ems) === JSON.stringify(['김하늘', '이바다', '2027년 1월 6일']) && a.cues.length === 0 && a.shout.every((x) => x < 600), JSON.stringify([a.ems, a.cues, a.shout]));
      ok(`${w} ⑦ 머리 설명 · 길이 = C 값(sec · 사람 구간 없음)`, a.head === D.headOf('C') + '. 약 ' + PC.sec + '초' && D.ORDER.every((v) => D.spanOf(v) === D.PICKS[v].sec), a.head);
      ok(`${w} ⑧ 부탁 줄 없음 · C 안내 줄 없음`, !a.askDecl && !a.dnNote, JSON.stringify([a.askDecl, a.dnNote]));
      { const f = await pg.evaluate(async () => { const sl = (ms) => new Promise((r) => setTimeout(r, ms)); for (let i = 0; i < STEPS.length; i++) if (STEPS[i].k === 'done') { idx = i; render(); } await sl(300); const t = (document.getElementById('stage') || document.body).innerText.replace(/\u00a0/g, ' ');
          for (let i = 0; i < STEPS.length; i++) if (STEPS[i].k === 'listen') { idx = i; render(); } mkGo('declare'); await sl(200); return t; });
        ok(`${w} ⑨ 흐름 보기 = 나레이션(격식) · 약 ${PC.sec}초 · 박수 · 한마디 없음 · 선언 역할 카드 없음`, f.includes('나레이션(격식) · 약 ' + PC.sec + '초') && !/하객 한마디/.test(f) && !/성혼 선언문을 읽어요|성혼 선언을 읽어 주실 분/.test(f), (f.match(/성혼 선언[^\n]*\n[^\n]*/) || [''])[0]); }
      await shot('뒤_성혼선언_나레이션C격식');
      await pg.click('[data-fk="dnp:D"]'); await wait(400); a = await pg.evaluate(look);
      ok(`${w} ④ D 를 누르면 글 · 값이 D`, a.pick === 'D' && a.opts[3].on === 'true' && a.txt === D.textOf('D', { groom: CU.groom, bride: CU.bride, date: CU.weddingDate }), a.txt);
      ok(`${w} ⑦ D 머리 설명 · 길이 ${D.PICKS.D.sec}초 · 안내 줄 없음`, a.head === '나레이션이 두 분의 이름과 예식일을 넣어 성혼을 선언해요. 약 ' + D.PICKS.D.sec + '초' && !a.dnNote && !a.askDecl, JSON.stringify([a.head, a.dnNote, a.askDecl]));
      ok(`${w} ⑤ 소리 없음 = 흐림`, a.opts.every((x) => x.dis === 'true' && x.pl === '▶ 들어 보기'), JSON.stringify(a.opts.map((x) => x.dis)));
      await pg.click('[data-fk="dnpl:D"]', { force: true }); await wait(300); const tt = await pg.evaluate(toastTxt);
      ok(`${w} ⑤ 흐린 ▶ = 아래 알림 한 줄`, tt.includes('아직 들어 볼 소리를 준비 중이에요'), tt);
      await shot('뒤_성혼선언_나레이션D');
      await pg.evaluate(setup, { how: 'narr', pick: 'E' }); await wait(400); a = await pg.evaluate(look);
      ok(`${w} ④ 이름 · 날짜 없으면 이름 없는 판`, a.txt === nameless('E') && a.txt.startsWith('신랑 신부 두 사람은,') && a.txt.endsWith('오늘, 모먼트 에디트가 하객 여러분과 함께.'), a.txt);
      await pg.evaluate(setup, { cust: CU, how: 'person' }); await wait(400); a = await pg.evaluate(look);
      ok(`${w} ⑥ 가족 · 지인 = 호칭 칩 · 선언 멘트 · 흐름 · 문구 고르기 없음`, a.title && a.nex && a.flow && a.opts.length === 0 && a.how && a.how[1][1] === 'true', JSON.stringify({ t: a.title, f: a.flow, o: a.opts.length, h: a.how }));
      ok(`${w} ⑦⑧ 가족 · 지인 = 지금 머리 설명 · 부탁 줄 그대로`, /^두 분이 정하신 한 분이 성혼 선언문을 읽어/.test(a.head) && a.askDecl && !a.dnNote, JSON.stringify([a.head.slice(0, 30), a.askDecl, a.dnNote]));
      ok(`${w} ⑥ 선언문 첫머리 이름`, a.ref.startsWith('이제 신랑 김하늘 군, 신부 이바다 양은, 오늘 함께해 주신'), a.ref.slice(0, 50));
      await shot('뒤_성혼선언_가족지인');
      ok(`${w} 가로 넘침 없음`, a.sw <= a.cw, `${a.sw} > ${a.cw}`);
      ok(`${w} 페이지 오류 0`, errs.length === 0, errs.join(' / '));
      await pg.close();
    }
  }
  // ⑤ 소리가 있으면 재생(■ 멈추기) — 한 폭만
  { const pg = await br.newPage({ viewport: { width: 390, height: 1000 }, hasTouch: true });
    await pg.route('**/*', (rt) => { const u = rt.request().url(); if (/\/assets\/decl-nar\.js/.test(u)) return rt.fulfill({ status: 200, contentType: 'text/javascript', body: dnSrc(true, { C: 1 }) });
      if (/\/assets\/audio\/declare\/narr-C\.mp3/.test(u)) return rt.fulfill({ status: 200, contentType: 'audio/mpeg', body: Buffer.alloc(0) }); if (u.startsWith('http://127.0.0.1:' + port)) return rt.continue(); return rt.fulfill({ status: 200, body: '' }); });
    await pg.addInitScript(() => { window.Audio = function (u) { this.src = new URL(u, location.href).href; this.pause = function () { this.__paused = 1; }; this.play = function () { window.__dnSrc = this.src; return Promise.resolve(); }; }; });   // 머리 없는 브라우저는 소리를 못 낸다 — 재생 요청만 잰다
    await pg.goto(`http://127.0.0.1:${port}/order-preview.html`, { waitUntil: 'load' }); await wait(800);
    await pg.evaluate(setup, { cust: CU, how: 'narr' }); await wait(400);
    await pg.click('[data-fk="dnpl:C"]'); await wait(300);
    const r = await pg.evaluate(() => ({ src: window.__dnSrc || '', pl: (document.querySelector('[data-fk="dnpl:C"]') || {}).textContent, dis: document.querySelector('[data-fk="dnpl:C"]').getAttribute('aria-disabled'), other: document.querySelector('[data-fk="dnpl:A"]').getAttribute('aria-disabled') }));
    ok('⑤ 소리 있음 = narr-C.mp3 재생 · ■ 멈추기 · 다른 안은 흐림', /\/assets\/audio\/declare\/narr-C\.mp3$/.test(r.src) && r.pl === '■ 멈추기' && r.dis === 'false' && r.other === 'true', JSON.stringify(r));
    await pg.click('[data-fk="dnpl:C"]'); await wait(200);
    ok('⑤ 다시 누르면 멈춤', (await pg.evaluate(() => document.querySelector('[data-fk="dnpl:C"]').textContent)) === '▶ 들어 보기');
    await pg.close(); }
} finally { await br.close(); srv.close(); }
if (SELF) { console.log(fail ? `selftest ok — 깨 놓은 판에서 ${fail}건 빨강` : 'selftest FAIL — 깨 놓은 판을 못 잡았다'); process.exit(fail ? 0 : 1); }
console.log(fail ? `FAIL ${fail}` : 'ALL OK'); process.exit(fail ? 1 : 0);
