// ★★[MC_MODE_1205 J-1205-03 · 대표님 12/5 13:18 «추천대로» · 0-S 한 장 시안 A · 부장 15:00] 식순 빌더 «진행 방식» — 안내 목소리(기본) / 지인 사회자 (390 · 1280)
//   ⓪ 스위치(ME_MC.ON)가 꺼져 있으면(실제 파일) ② · ④ 에 카드 · 한 줄이 없고 저장 꾸러미에 mc 가 없다(지금 그대로)
//   ① 켜면 ② «예식 흐름» 머리 바로 아래 카드 — 시안 A 글 그대로 «진행 방식» · «지금: 안내 목소리로 진행해요 · 바꾸기» · 작은 글 · 눌린 모양 없음
//   ② «바꾸기» → S.mc = '지인 사회자' · «지금: 지인 사회자와 함께해요 · 바꾸기» · 이름 칸(선택 · 연락처 칸 없음) · «사회 대본 보기» · «링크 복사» · 작은 글 · 누른 단추는 제자리
//   ③ 이름 → S.mcName(20자) · 저장 꾸러미 꼭대기 mc = '지인 사회자'(MC_TWO_1201 두 말 · 부장 15:06 rd.mc) · 요약에 mc · 이름 없음 · 다시 «바꾸기» → '없음'
//   ⑦ [MC_NAME_GONE_1205 CEO 15:38] 이름 칸 바로 아래 «적어 주신 이름은 예식 뒤 30일에 지워지고, …» 작은 글 · 안내 목소리로 돌리면 S.mcName 비움 · 칸을 비우면 빈 값으로 저장
//   ⑧ [MC_RD_KEEP_1205 7-0 18:21] 받은 초안 rd.mc(마이페이지 첫 열림 답) — 꺼짐 = 그대로 돌려보냄(S.mc 안 건드림) · 켬 = S.mc 가 비면 받아 카드 · 꾸러미가 그 값
//   ⑥ 식순 AI 지식(api/_ritual-kb.js) 두 자리 — 꺼짐 = 종전 «사회자(MC) … 옵션은 없다» · 켬 = 2-0 글(부장 15:11) 두 자리 · 옛 글 없음(스위치와 같이 바뀜)
//   ⑤ 마이페이지 _ritDraft — 초안 {_v:3, S, summary} + rd.mc(두 말만 · 없으면 종전 초안 그대로) · 저장 세 곳이 이 함수를 쓴다
//   ④ ④ 완성 맨 아래(«이대로 저장하기» 바로 위) «진행: 안내 목소리 · 바꾸기» / «진행: 지인 사회자 · 바꾸기» · 390 가로 넘침 없음 · 쪽 오류 없음
//   --selftest = 스위치를 켜 두고 · 요약 지킴을 걷고 · 글 한 줄을 바꿔 놓고 빨개지는지 본다(죽은 검사 막기)
//   SHOTS=<폴더> 면 스크린샷(전 = 스위치 꺼짐 · 뒤 = 켬 안내 목소리 · 켬 지인 사회자 · ④ 확인 줄)
//   종료 코드 0 = 통과 · 1 = 실패 · 2 = 재지 못함
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..');
let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
if (!pw) { console.log('못 쟀다 — playwright 없음'); process.exit(2); }
const SELF = process.argv.includes('--selftest'); const SHOTS = process.env.SHOTS || '';
let fail = 0; const ok = (m, c, d) => { if (!SELF) console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || !d ? '' : ' → ' + d}`); if (!c) fail++; };
const MCSRC0 = fs.readFileSync(path.join(ROOT, 'assets/mc-mode.js'), 'utf8');
let HTML = fs.readFileSync(path.join(ROOT, 'order-preview.html'), 'utf8');
const mcSrc0 = SELF ? MCSRC0.replace('var ON = false;', 'var ON = true;') : MCSRC0;
if (SELF) HTML = HTML.replace(' else if(_RDMC) _out.mc=_RDMC;', '').replace('function _mcAdopt(){ var M=window.ME_MC; if(M&&M.ON&&!S.mc&&_RDMC) S.mc=_RDMC; }', 'function _mcAdopt(){}').replace("if(S.mc===M.NARR) S.mcName='';", '').replace('원하시면 지인 사회자와 함께할 수도 있어요.', '원하시면 지인 사회자도 돼요.');
const mcOn = mcSrc0.replace(/var ON = (true|false);/, 'var ON = true;');
// 시안 A 글(0-S 한 장 · 대표님 «추천대로») — 여기 손으로 적은 글과 화면이 한 글자라도 다르면 빨강
const A = { h: '진행 방식', narr: '지금: 안내 목소리로 진행해요 · 바꾸기', note: '사회자를 따로 세우지 않아도 돼요 · 원하시면 지인 사회자와 함께할 수도 있어요.',
  mc: '지금: 지인 사회자와 함께해요 · 바꾸기', nm: '사회자 이름(선택)', ex: '예: 김○○', btn: ['사회 대본 보기', '링크 복사'], note2: '이름만 받아요(연락처는 받지 않아요). 링크는 두 분이 사회자에게 직접 보내 주세요.', gone: '적어 주신 이름은 예식 뒤 30일에 지워지고, 사회 대본 링크도 그날 닫혀요.',
  doneN: '진행: 안내 목소리 · 바꾸기', doneM: '진행: 지인 사회자 · 바꾸기' };
{ const M = (() => { const m = { exports: {} }; new Function('module', 'window', MCSRC0)(m, undefined); return m.exports; })();
  ok('실제 파일 스위치 꺼짐(ON = false) · 두 말 = MC_TWO_1201(«없음» · «지인 사회자»)', M.ON === false && M.NARR === '없음' && M.MC === '지인 사회자', String(M.ON));
  ok('빌더가 mc-mode.js 를 읽는다', /<script src="\/assets\/mc-mode\.js\?v=[^"]+"><\/script>/.test(HTML)); }
{ let MP = fs.readFileSync(path.join(ROOT, 'mypage.html'), 'utf8'); if (SELF) MP = MP.replace("if(dd.mc==='없음'||dd.mc==='지인 사회자') o.mc=dd.mc;", 'o.mc=dd.mc;');
  const m = /function _ritDraft\(dd\)\{[^\n]*\}/.exec(MP), f = m ? new Function(m[0] + '; return _ritDraft;')() : null, S0 = { a: 1 }, sm = { b: 2 };
  const j = (o) => (f ? JSON.stringify(f(o)) : '');
  ok('마이페이지 _ritDraft — mc 없으면 종전 초안 그대로 · 두 말이면 rd.mc · 두 말 밖은 안 싣는다', !!f && j({ S: S0, summary: sm }) === JSON.stringify({ _v: 3, S: S0, summary: sm }) && j({ S: S0 }) === JSON.stringify({ _v: 3, S: S0, summary: {} })
    && f({ S: S0, mc: '지인 사회자' }).mc === '지인 사회자' && f({ S: S0, mc: '없음' }).mc === '없음' && !('mc' in f({ S: S0, mc: '<b>x' })), m ? '' : '함수 없음');
  ok('마이페이지 저장 세 곳이 _ritDraft 로 초안을 짓는다(옛 꼴 남지 않음)', (MP.match(/draft:_ritDraft\(d\.data\), done:(false|true)/g) || []).length === 3 && !/draft:\{_v:3, S:d\.data\.S/.test(MP)); }
{ const Mod = require('node:module'), KBF = path.join(ROOT, 'api/_ritual-kb.js'), MCF = path.join(ROOT, 'assets/mc-mode.js');
  let KSRC = fs.readFileSync(KBF, 'utf8'); if (SELF) KSRC = KSRC.replace("${MC.ON ? MC_KB : '사회자(MC) 옵션은 없다.'}", '사회자(MC) 옵션은 없다.');
  const kb = (on) => { const real = require(MCF), k = require.resolve(MCF), keep = require.cache[k]; require.cache[k] = { id: k, filename: k, loaded: true, exports: Object.assign({}, real, { ON: on }) };
    try { const m = new Mod(KBF); m.filename = KBF; m.paths = Mod._nodeModulePaths(path.dirname(KBF)); m._compile(KSRC, KBF); return m.exports.full + '\n' + m.exports.lite; }   /* 247 = 자세한 판(full · POLICY) · 312 = 계약 전 축약판(lite) */ finally { require.cache[k] = keep; } };
  const NEW = '사회는 기본으로 안내 목소리(나레이션)가 맡고, 원하면 지인 사회자를 추가 요금 없이 세울 수 있다(스튜디오가 섭외하지는 않는다). 지인 사회자 판이면 장내 안내 5묶음만 방송으로 나간다.';
  const cnt = (t, x) => t.split(x).length - 1, off = kb(false), on = kb(true);
  ok('식순 AI 지식(full · lite) — 꺼짐 = 종전 두 자리 · 켬 = 2-0 글 두 자리 · 켜면 «사회자(MC) … 옵션은 없다» 없음', cnt(off, '사회자(MC) 진행 옵션은 없다.') === 1 && cnt(off, '사회자(MC) 옵션은 없다.') === 1 && cnt(off, NEW) === 0
    && cnt(on, NEW) === 2 && !/사회자\(MC\)[^\n]{0,4}옵션은 없다/.test(on), JSON.stringify({ off: [cnt(off, '사회자(MC) 진행 옵션은 없다.'), cnt(off, '사회자(MC) 옵션은 없다.'), cnt(off, NEW)], on: cnt(on, NEW) })); }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
const br = await pw.chromium.launch(); const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const N = (t) => String(t || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
const go = (pg, k) => pg.evaluate((k) => { try { _lsToastOff(); } catch (e) {} courseStarted = true; S.course = 'open'; S.on = { welcome: 1, vow: 1, ring: 1, declare: 1, letter: 1, tribute: 1, toast: 1 };
  CUST = { groom: '모의하늘', bride: '모의바다', weddingDate: '2027-01-06' }; try { opSync(); } catch (e) {} try { buildSteps(); } catch (e) {}
  for (let i = 0; i < STEPS.length; i++) { _seenK[STEPS[i].k] = 1; if (STEPS[i].k === k) { idx = i; render(); } } window.scrollTo(0, 0); }, k);
const look = () => { const N = (t) => String(t || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim(); const c = document.querySelector('#stage .hm'), d = document.querySelector('#stage .hm-done');
  const pg0 = document.querySelector('#stage .mk-intro'), first = pg0 && pg0.querySelector('.mk-h');
  return { card: !!c, after: !!(c && first && first.nextElementSibling === c), h: N(c && (c.querySelector('.hm-h') || {}).textContent), now: N(c && (c.querySelector('.hm-now') || {}).textContent),
    notes: c ? [...c.querySelectorAll('.hm-note')].map((x) => N(x.textContent)) : [], gone: !!(c && c.querySelector('input.hm-nm + .hm-note#hmNmNote') && c.querySelector('input.hm-nm').getAttribute('aria-describedby') === 'hmNmNote'), inp: c && c.querySelector('input') ? { n: c.querySelectorAll('input').length, al: c.querySelector('input').getAttribute('aria-label'), ph: c.querySelector('input').placeholder, type: c.querySelector('input').type } : null,
    btns: c ? [...c.querySelectorAll('.hm-row .rowbtn')].map((x) => N(x.textContent)) : [], pressed: c ? c.querySelectorAll('[aria-pressed="true"],[aria-checked="true"],.on').length : 0,
    done: N(d && d.textContent), doneLast: !!(d && !d.nextElementSibling), mc: S.mc, nm: S.mcName, sum: (() => { try { const p = _ordPayload(false); return { has: 'mc' in p, mc: p.mc, inSum: 'mc' in p.summary, nm: JSON.stringify(p.summary).includes(S.mcName || '\u0000') }; } catch (e) { return { err: e.message }; } })(),
    sw: document.scrollingElement.scrollWidth, cw: document.documentElement.clientWidth }; };
const chgY = (pg, at) => pg.evaluate((at) => { const b = document.querySelector('#stage [data-fk="hmchg:' + at + '"]'); return b ? Math.round(b.getBoundingClientRect().top) : null; }, at);
const shot = async (pg, n, w, full) => { if (!SHOTS) return; await pg.evaluate(() => { document.querySelectorAll('.reveal,section,body').forEach((x) => { x.style.opacity = '1'; x.style.contentVisibility = 'visible'; }); }); await wait(200);
  await pg.screenshot({ path: path.join(SHOTS, `${n}_${w}.png`), fullPage: !!full }); };
try {
  for (const w of [390, 1280]) {
    for (const on of [false, true]) {
      const pg = await br.newPage({ viewport: { width: w, height: 844 }, hasTouch: w < 1000 }); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
      await pg.route('**/*', (rt) => { const u = rt.request().url(); if (u.startsWith('http://127.0.0.1:' + port)) {
        if (/\/order-preview\.html/.test(u)) return rt.fulfill({ status: 200, contentType: 'text/html', body: HTML });
        if (/\/assets\/mc-mode\.js/.test(u)) return rt.fulfill({ status: 200, contentType: 'text/javascript', body: on ? mcOn : mcSrc0 }); return rt.continue(); }
        return rt.fulfill({ status: 200, body: '' }); });
      await pg.goto(`http://127.0.0.1:${port}/order-preview.html`, { waitUntil: 'load' }); await wait(800);
      await go(pg, 'listen'); await wait(300); let L = await pg.evaluate(look);
      if (!on) {
        ok(`${w} 꺼짐 — ② 카드 없음 · 저장 꾸러미에 mc 없음`, !L.card && L.sum && !L.sum.has, JSON.stringify({ card: L.card, sum: L.sum }));
        await shot(pg, '전_꺼짐_예식흐름', w);
        { const r = await pg.evaluate(() => { _RDMC = '지인 사회자'; const p = _ordPayload(false); const o = [p.mc, S.mc, !!document.querySelector('#stage .hm')]; _RDMC = ''; return o; });
          ok(`${w} 꺼짐 — 받은 rd.mc 는 그대로 돌려보냄 · S.mc 안 건드림 · 카드 없음 [MC_RD_KEEP_1205]`, r[0] === '지인 사회자' && !r[1] && !r[2], JSON.stringify(r)); }
        await go(pg, 'done'); await wait(300); L = await pg.evaluate(look); ok(`${w} 꺼짐 — ④ 확인 줄 없음`, !L.done, L.done);
        ok(`${w} 꺼짐 — 쪽 오류 없음`, !errs.length, errs.join(' | ').slice(0, 200)); await pg.close(); continue;
      }
      ok(`${w} 켬 — ② «예식 흐름» 머리 바로 아래 카드`, L.card && L.after, JSON.stringify({ card: L.card, after: L.after }));
      ok(`${w} 켬 — 시안 A 글 그대로(안내 목소리)`, L.h === A.h && L.now === A.narr && L.notes.join('|') === A.note && !L.inp && !L.btns.length, JSON.stringify([L.h, L.now, L.notes]));
      ok(`${w} 켬 — 처음엔 안 고름(S.mc 비어 있음 · 눌린 모양 없음 · 꾸러미 mc 없음)`, !L.mc && !L.pressed && L.sum && !L.sum.has, JSON.stringify({ mc: L.mc, pressed: L.pressed, sum: L.sum }));
      await shot(pg, '뒤_켬_안내목소리', w);
      { const r = await pg.evaluate(() => { _RDMC = '지인 사회자'; S.mc = ''; render(); const c = document.querySelector('#stage .hm .hm-now'), p = _ordPayload(false), o = [S.mc, p.mc, c ? c.textContent.replace(/\s+/g, ' ').trim() : '']; _RDMC = ''; S.mc = ''; render(); return o; });
        ok(`${w} 켬 — S.mc 가 비면 받은 rd.mc 를 받는다(카드 · 꾸러미) [MC_RD_KEEP_1205]`, r[0] === '지인 사회자' && r[1] === '지인 사회자' && r[2] === A.mc, JSON.stringify(r)); }
      const y0 = await chgY(pg, 'top'); await pg.click('#stage [data-fk="hmchg:top"]'); await wait(300); const y1 = await chgY(pg, 'top'); L = await pg.evaluate(look);
      ok(`${w} 바꾸기 → 지인 사회자 · 시안 A 글 그대로`, L.mc === '지인 사회자' && L.now === A.mc && L.notes.join('|') === A.gone + '|' + A.note2 && L.gone && L.btns.join('|') === A.btn.join('|'), JSON.stringify([L.mc, L.now, L.notes, L.btns]));
      ok(`${w} 이름 칸 하나(선택 · 글자 칸 · 연락처 칸 없음)`, L.inp && L.inp.n === 1 && L.inp.type === 'text' && L.inp.al === A.nm && L.inp.ph === A.nm + ' ' + A.ex, JSON.stringify(L.inp));
      ok(`${w} 누른 «바꾸기»는 제자리`, y0 !== null && Math.abs(y1 - y0) <= 1, y0 + '→' + y1);
      await pg.fill('#stage .hm-nm', '모의사회'); await pg.fill('#stage .hm-nm', ''); await wait(100); { const e = await pg.evaluate(() => { const p = _ordPayload(false); return [S.mcName, p.S.mcName]; }); ok(`${w} 이름 칸을 비우면 빈 값으로 저장(지운 이름이 안 남음)`, e[0] === '' && e[1] === '', JSON.stringify(e)); }
      await pg.fill('#stage .hm-nm', '모의사회'); await wait(150); L = await pg.evaluate(look);
      ok(`${w} 이름 → S.mcName · 꾸러미 꼭대기 mc = «지인 사회자»(rd.mc) · 요약에 mc · 이름 없음`, L.nm === '모의사회' && L.sum && L.sum.mc === '지인 사회자' && !L.sum.inSum && !L.sum.nm, JSON.stringify({ nm: L.nm, sum: L.sum }));
      ok(`${w} 가로 넘침 없음`, L.sw <= L.cw, L.sw + '>' + L.cw);
      await shot(pg, '뒤_켬_지인사회자', w);
      await go(pg, 'done'); await wait(300); L = await pg.evaluate(look);
      ok(`${w} ④ 맨 아래 확인 줄 «진행: 지인 사회자 · 바꾸기»`, L.done === A.doneM && L.doneLast, JSON.stringify([L.done, L.doneLast]));
      await pg.evaluate(() => { const d = document.querySelector('#stage .hm-done'); if (d) d.scrollIntoView({ block: 'center' }); }); await shot(pg, '뒤_켬_완성확인줄', w);
      await pg.click('#stage [data-fk="hmchg:done"]'); await wait(300); L = await pg.evaluate(look);
      ok(`${w} ④ 바꾸기 → «진행: 안내 목소리 · 바꾸기» · S.mc = '없음' · 꾸러미 mc = '없음' · 숨은 이름 지움(MC_NAME_GONE_1205)`, L.done === A.doneN && L.mc === '없음' && L.sum && L.sum.mc === '없음' && L.nm === '', JSON.stringify([L.done, L.mc, L.sum]));
      ok(`${w} 켬 — 쪽 오류 없음`, !errs.length, errs.join(' | ').slice(0, 200));
      await pg.close();
    }
  }
} finally { await br.close(); srv.close(); }
if (SELF) { console.log(fail ? `selftest ok — 깨 놓으니 ${fail}칸 빨강` : 'selftest FAIL — 깨도 초록(죽은 검사)'); process.exit(fail ? 0 : 1); }
console.log(fail ? `FAIL ${fail}` : 'PASS mc-mode'); process.exit(fail ? 1 : 0);
