#!/usr/bin/env node
/* ★★[SCRIPT_PURGE_1130 2026-11-30 부장 J-1129-188 · 기획 docs operations/plans/원고_자동삭제_1130.md 3부 칸 ②] 원고 자동 삭제 — 마이페이지 화면 몫.
   서버(7부)가 주는 production.scriptPurge { due | gone } 하나로 그린다 — 날짜를 화면에서 셈하지 않는다. 글은 기획서 3부 칸 글자 그대로.
   잰다(playwright · 가짜 고객 · _gasworld 판 위에 scriptPurge 만 얹는다 · 실제 삭제 · 알림 없음)
     0 스위치 꺼짐(SCRIPT_PURGE_UI=false) — scriptPurge 가 와도 화면이 한 글자도 안 바뀐다(«준비할 것» 줄 · 전체 화면 · 내 완성물)
     1 7일 전(due) — «준비할 것» 줄 회색 한 줄 «원고는 M월 D일에 지워져요» · 전체 화면 원고 줄 아래 금빛 점 한 줄(한 번) · «복사하기» 단추 없음 · «준비 체크»(PREPCHK)도 같다
     2 지운 뒤(gone) — 덕담 · 축사 줄에 입력 칸 · 단추 대신 «예식 뒤 30일이 지나 원고를 지웠어요» · 아래 한 번 «식순과 다른 자료는 그대로 있어요.» · 지운 줄은 «남은 것»으로 안 센다
     3 결과물 전달 뒤 «내 완성물» — 맨 위 회색 한 줄(같은 글) · 지운 뒤에는 아래 한 번 «그대로 있어요»
     4 최악 — 키 없음 · null · 빈 날짜 · 꼴이 틀린 날짜(2027-13-40 · «내일») → 아무것도 안 그림 · due 와 gone 이 함께 오면 gone · 예식일이 바뀌어 새 due 가 오면 새 날짜 ·
       켜는 날 이미 지난 분(due = 켜는 날 + 7일 · 예식 + 30일이 아님)도 서버 날짜 그대로 · 360 · 390 · 1280 가로 넘침 0
   --selftest : _spOf 를 늘 null 로 바꾼 mypage 로 돌려 빨강이 되는지(죽은 검사가 아닌지)
   --shots <폴더> : 360 · 390 · 1280(배율 2) 장면 캡처
   종료 코드 0 통과 · 1 실패 · 2 브라우저 없음 */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module';
import { openWorld, kstAhead, kstAgo } from './_gasworld.mjs';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const SELF = process.argv.includes('--selftest'); const SHOTS = (() => { const i = process.argv.indexOf('--shots'); return i > -1 ? process.argv[i + 1] : ''; })();
let fail = 0; const ok = (m, c, d) => { if (!SELF || !c) console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 400)}`); if (!c) fail++; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const O = require(path.join(ROOT, 'assets/ritual-open.js'));
const TXT = { soon: (d) => `원고는 ${d}에 지워져요`, note: (d) => `${d}에 원고를 지워요. 필요하시면 그 전에 복사해 두세요.`, gone: '예식 뒤 30일이 지나 원고를 지웠어요', fgone: '예식 뒤 30일이 지나 파일을 지웠어요', keep: '식순과 다른 자료는 그대로 있어요.' };   // 기획서 3부 칸 ② 글자 그대로

const { G, world } = openWorld();
world({ 신랑이름: '김희준', 신부이름: '이미쿠', 상품타입: '시그니처', 개인코드: 'ME-TEST', 이메일: 't@example.com', 연락처: '01012345678', 현재단계: '제작중', 계약상태: '서명완료', 계약서버전: 'v1',
  동의기록: JSON.stringify({ 계약정보: { weddingDate: kstAhead(-25), weddingTime: '12:20', requestedAt: kstAgo(120) } }) }, { 상태: '확정', 입금확인: '확인', 선택날짜: kstAgo(150), 선택시간: '14:50', 토큰: 'BKTOK' });   // 가짜 고객 · 예식 뒤 25일
const ref = G.findCustomerByCode('ME-TEST'); G.resolveSession = () => ({ ok: true, row: ref });
const BASE_ST = JSON.parse(JSON.stringify(G.handleGetMyState({ token: 't' })));
BASE_ST.production.base = Object.assign({}, BASE_ST.production.base, { weddingDate: kstAhead(-25), weddingTime: '12:20' });   // 화면이 읽는 예식일 — 예식 뒤 25일(올리기 칸은 예식 날부터 닫힌다)
const S_TX = { on: { song: 1, bless: 1, free: 1, ring: 1 }, songWho: 'gfr', guestVoice: 'narr', tx: { 'bless.p': '사랑하는 두 사람에게.\n늘 서로를 아껴 주렴.', 'free.p': '두 사람의 앞날을 축하하며 짧게 한마디 하겠습니다.' } };
const S_GONE = Object.assign({}, S_TX, { tx: {} });   // 지운 뒤 — 서버가 두 칸을 비웠다
const PF = { mr: { id: 'F1xxxxxxxxx', name: '너의의미_MR.mp3', at: '2026-11-20 21:10', kb: 4210, t: '너의 의미', w: '신랑 친구', st: '' } };
const stOf = (S, sp, extra) => { const st = JSON.parse(JSON.stringify(BASE_ST)); const P = st.production; P.ritualDraft = { _v: 3, S, summary: { prep: O.prepList(S) } }; P.prepFiles = (sp && sp.gone) ? {} : PF; /* 지운 뒤 = 같은 날 30일 파일 정리가 받은 파일 기록(RFPREP)도 지운 상태(70_journey _pgVoiceFiles_) */ if (sp !== undefined) P.scriptPurge = sp; Object.assign(st, extra || {}); return st; };
const works = (S, sp) => { const st = stOf(S, sp, { stage: '결과물전달' }); st.production.tracks = Object.assign({}, st.production.tracks || {}, { ritual: '완료', seat: '완료' }); return st; };

let pw = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright', '/opt/npm-tools/node_modules/playwright']) { try { pw = require(p); break; } catch {} }
let br = null; if (pw) { for (const o of [{}, { executablePath: '/usr/bin/google-chrome' }]) { try { br = await pw.chromium.launch(o); break; } catch {} } }
if (!br) { console.log('못 쟀다 — 브라우저 없음'); process.exit(2); }
let MY = fs.readFileSync(path.join(ROOT, 'mypage.html'), 'utf8');
if (SELF) { const b = MY.replace('function _spOf(p){', 'function _spOf(p){ return null;'); if (b === MY) { console.log('FAIL selftest — 바꿀 줄을 못 찾았다'); process.exit(1); } MY = b; }
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/mypage.html') { r.writeHead(200, { 'Content-Type': T['.html'] }); r.end(MY); return; }
  const p = path.join(ROOT, u); if (!p.startsWith(ROOT)) { r.writeHead(403); r.end(); return; } fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const BASE = 'http://127.0.0.1:' + srv.address().port;
const errs = [];
async function page(st, vw, opt) {
  opt = opt || {};
  const ctx = await br.newContext({ viewport: { width: vw, height: vw < 500 ? 844 : 900 }, deviceScaleFactor: opt.dsf || 1, locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
  await ctx.addInitScript("window.__ME_PREVIEW_GUARD_TEST_OFF = true; try{ localStorage.setItem('me_token','TOK'); localStorage.setItem('me_ledtip_v1','o'); }catch(e){}"
    + (opt.on === false ? '' : 'window.__SCRIPT_PURGE_FORCE = true;') + (opt.pc ? 'window.__PREPCHK_FORCE = true;' : ''));
  await ctx.route('**/*', async (rt) => { const u = rt.request().url();
    if (u.includes('script.google.com') || u.includes('script.googleusercontent.com')) { let p = {}; try { p = JSON.parse(rt.request().postData() || '{}'); } catch {}
      const j = p.action === 'getMyState' ? st : { ok: true };
      return rt.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(j) }).catch(() => {}); }
    if (u.startsWith(BASE)) return rt.continue(); return rt.fulfill({ status: 200, body: '' }).catch(() => {}); });
  const pg = await ctx.newPage(); pg.on('pageerror', (e) => { if (!/ResizeObserver/.test(String(e))) errs.push(String(e).slice(0, 200)); });
  await pg.goto(BASE + '/mypage.html', { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => { const v = document.getElementById('mypageView'); return v && v.classList.contains('show') && document.getElementById('mp_production'); }, null, { timeout: 20000 }); await wait(1200);
  /* [POST_WED_READONLY](#1902) 예식 다음 날부터 준비 카드 대신 «내 완성물» — 실제 길은 «내 완성물»(아래 3-1 · 3-2).
     «준비할 것» 쪽 코드(줄 · 화면 · 원고 보기)는 그 카드가 다시 서는 판을 흉내 내 잰다: 예식 D-day 셈만 «예식 전»으로 바꿔 다시 그린다(나머지 판정 · 예식일은 그대로) */
  if (opt.hub !== false && st.stage !== '결과물전달') { await pg.evaluate(() => { if (typeof _kstDdayOf === 'function') { window._kstDdayOf = function () { return 3; }; const s2 = window._mpStateD; renderProduction(s2.production, s2.invitation || {}); } }); await wait(300); }
  return { ctx, pg };
}
const look = (pg) => pg.evaluate(() => {
  const q = (s) => [...document.querySelectorAll(s)].map((e) => e.textContent.trim());
  const ov = document.getElementById('mp_prepInner');
  return { sub: (document.getElementById('mp_prepSub') || {}).textContent || null, spAny: q('.sp-note,.sp-gone,.sp-keep,.sp-top'),
    note: q('#mp_prepInner .sp-note'), gone: q('#mp_prepInner .sp-gone'), keep: q('#mp_prepInner .sp-keep'), top: q('#mp_production .sp-top'),
    noteAfter: (() => { const n = document.querySelector('#mp_prepInner .sp-note'); const pv = n && n.previousElementSibling; return pv ? pv.id : ''; })(),
    copyBtn: [...document.querySelectorAll('#mp_prepInner button')].filter((b) => /복사/.test(b.textContent)).length,   // 원고 화면 안(대시보드의 링크 · 계좌 «복사»는 다른 기능)
    blAct: !!document.querySelector('#prh_r_bl .prh-act:not([data-prh="spview"])'), spAct: !!document.querySelector('#prh_r_sp .prh-act:not([data-prh="spview"])'),
    view: [...document.querySelectorAll('[data-prh="spview"]')].map((b) => b.closest('.prh-row').id + ':' + b.textContent.trim()),   // [SCRIPT_VIEW_1130]
    mwBtn: [...document.querySelectorAll('#mp_production [data-spview]')].map((b) => b.textContent.trim()),
    works: !!document.querySelector('#mp_production .cc-title') && /내 완성물/.test(document.querySelector('#mp_production .cc-title').textContent),
    rows: ov ? [...ov.querySelectorAll('.prh-row')].map((r) => r.id) : [] };
});
const open = async (pg) => { await pg.evaluate(() => { for (const id of ['mp_pmMore', 'mp_pmDone']) { const f = document.getElementById(id); if (f && f.getAttribute('aria-expanded') !== 'true') f.click(); } }); await pg.click('#mp_prepHub'); await wait(500); };   // ★[PREP_MAP_B_1213] 줄이 «나머지» 안에 있어도 편 뒤 누른다
const wide = (pg) => pg.evaluate(() => ({ doc: document.documentElement.scrollWidth, vw: innerWidth, b: (() => { const b = document.getElementById('mp_prepBody'); return b ? b.scrollWidth - b.clientWidth : 0; })() }));
const D = (o) => Object.assign({ due: '', gone: '', files: null }, o);   // 7-0 확정 꼴(11/30) — scriptPurge = null | { due, gone:'', files } | { due:'', gone, files } · files = { gone, keys } | null(live 는 관리 쪽에만)
const MD = (y) => `${+y.slice(5, 7)}월 ${+y.slice(8, 10)}일`;
const DUE = kstAhead(5), DUE_MD = MD(DUE), DUE2 = kstAhead(6), DUE_FAR = kstAhead(20);   // 7일 안 · 밖

{ // 0 스위치 꺼짐 — 한 글자도 안 바뀜
  const a = await page(stOf(S_TX), 1280, { on: false }); const A0 = await look(a.pg); await open(a.pg); const A1 = await look(a.pg); await a.ctx.close();
  const b = await page(stOf(S_TX, D({ due: DUE })), 1280, { on: false }); const B0 = await look(b.pg); await open(b.pg); const B1 = await look(b.pg); await b.ctx.close();
  ok('0 스위치 꺼짐 — scriptPurge 가 와도 «준비할 것» 줄 · 전체 화면이 그대로(안내 줄 0)', !SELF ? (A0.sub === B0.sub && JSON.stringify(A1) === JSON.stringify(B1) && !B1.spAny.length) : true, { A0: A0.sub, B0: B0.sub, sp: B1.spAny });
  const w = await page(works(S_TX, D({ due: DUE })), 1280, { on: false }); const W = await look(w.pg); await w.ctx.close();
  ok('0 스위치 꺼짐 — «내 완성물»에도 안내 줄 0', W.works && !W.top.length, W);
}
for (const pc of [false, true]) { // 1 7일 전 — 준비할 것 / 준비 체크
  const nm = pc ? '«준비 체크»' : '«준비할 것»';
  const { ctx, pg } = await page(stOf(S_TX, D({ due: DUE })), 1280, { pc }); const L0 = await look(pg);
  ok(`1 7일 전 · ${nm} 줄 회색 한 줄 = «${TXT.soon(DUE_MD)}»`, L0.sub === TXT.soon(DUE_MD), L0.sub);
  await open(pg); const L1 = await look(pg);
  ok(`1 7일 전 · ${nm} 화면 원고 줄 아래 점 줄 한 번 = «${TXT.note(DUE_MD)}» · 덕담 · 축사 원고 줄 뒤`, L1.note.length === 1 && L1.note[0] === TXT.note(DUE_MD) && /^prh_r_(bl|sp)$/.test(L1.noteAfter), L1);
  ok(`1 7일 전 · ${nm} «복사하기» 단추 없음(예식 뒤라 원고 줄 올리기 단추도 닫혀 있다 · 예식 날부터 닫힘 그대로)`, L1.copyBtn === 0 && !L1.blAct && !L1.spAct, L1);
  ok(`1 7일 전 · ${nm} 화면을 다시 그려도 카드 줄 한 줄은 같은 글`, L1.sub === TXT.soon(DUE_MD), L1.sub);
  ok(`1 7일 전 · ${nm} 받은 글이 있는 덕담 · 축사 원고 줄에 «원고 보기» 하나씩 [SCRIPT_VIEW_1130]`, JSON.stringify(L1.view) === JSON.stringify(['prh_r_bl:원고 보기', 'prh_r_sp:원고 보기']) || JSON.stringify(L1.view.slice().sort()) === JSON.stringify(['prh_r_bl:원고 보기', 'prh_r_sp:원고 보기']), L1.view);
  if (await pg.$('#prh_r_bl [data-prh="spview"]')) { await pg.click('#prh_r_bl [data-prh="spview"]'); await wait(600); }   // 없으면 아래 ok 가 빨강으로 센다(selftest)
  const V = await pg.evaluate(() => { const m = document.getElementById('mpModal'); const b = document.querySelector('#mpModalBody .sp-view'); return { open: !!(m && m.classList.contains('open')), title: (document.getElementById('mpModalTitle') || {}).textContent, text: b ? b.textContent : null, vnote: (document.querySelector('#mpModalBody .sp-vnote') || {}).textContent || '', btns: [...document.querySelectorAll('#mpModalActions button')].map((x) => x.textContent.trim()), inputs: document.querySelectorAll('#mpModalBody textarea, #mpModalBody input').length, sel: b ? getComputedStyle(b).userSelect || getComputedStyle(b).webkitUserSelect : '' }; });
  ok(`1 7일 전 · ${nm} «원고 보기» = 받은 글 그대로(줄바꿈까지) · 제목 «덕담 원고» · 단추는 «닫기» 하나(고치기 · 복사 없음) · 입력 칸 0 · 글 고르기 됨`, V.open && V.title === '덕담 원고' && V.text === S_TX.tx['bless.p'] && V.vnote === `${DUE_MD}에 지워져요 · 글을 골라 복사하실 수 있어요` && JSON.stringify(V.btns) === '["닫기"]' && V.inputs === 0 && V.sel !== 'none', V);
  if (V.open) { await pg.click('#mpModalActions button'); await wait(400); }
  ok(`1 7일 전 · ${nm} «닫기» 뒤 원고 화면은 그대로 열려 있다`, await pg.evaluate(() => !!document.getElementById('mp_prepOverlay') && !document.getElementById('mpModal').classList.contains('open')));
  await ctx.close();
}
{ // 2 지운 뒤
  const { ctx, pg } = await page(stOf(S_GONE, D({ gone: DUE })), 1280); const L0 = await look(pg); await open(pg); const L1 = await look(pg);
  ok(`2 지운 뒤 · 덕담 · 축사 줄 = «${TXT.gone}» 두 줄 · 입력 단추 없음`, L1.gone.length === 2 && L1.gone.every((t) => t === TXT.gone) && !L1.blAct && !L1.spAct, L1);
  ok('2 지운 뒤 · 지운 줄은 받은 줄 아래(끝난 것은 아래로)', L1.rows.slice(-2).join() === 'prh_r_bl,prh_r_sp' || L1.rows.filter((x) => /^prh_r_/.test(x)).slice(-2).join() === 'prh_r_bl,prh_r_sp' || (() => { const r = L1.rows.filter((x) => /^prh_r_(pv|mr|bl|sp|fx|mu|vg|ve)$/.test(x)); return r.slice(-2).join() === 'prh_r_bl,prh_r_sp'; })(), L1.rows);
  ok('2 지운 뒤 · «원고 보기» 없음(지운 글은 없다) [SCRIPT_VIEW_1130]', L1.view.length === 0, L1.view);
  ok(`2 지운 뒤 · 아래 한 번 «${TXT.keep}»`, L1.keep.length === 1 && L1.keep[0] === TXT.keep, L1.keep);
  ok('2 지운 뒤 · 준비 체크 줄 아래 «지워져요» 알림 없음(줄 밑 셈 줄은 PREP_MAP_B_1213 에서 걷음)', !/원고/.test(L0.sub || '') && L0.sub === null && L1.note.length === 0, L0.sub);   // ★[PREP_MAP_B_1213] 줄 밑 회색 셈 줄은 걷었다 — 알림(«원고는 … 지워져요»)이 없으면 줄 아래는 빈칸
  const n0 = await page(stOf(S_GONE), 1280); await open(n0.pg); const N = await look(n0.pg); await n0.ctx.close();
  ok('2 대조 · 같은 원고 없는 판에 gone 이 없으면 «지웠어요» 줄이 없다(= gone 이 그린 것)', N.gone.length === 0 && N.keep.length === 0 && N.rows.includes('prh_r_bl'), N);
  await ctx.close();
}
{ // 2-1 받은 파일도 지운 뒤(scriptPurge.files { gone, keys } · 부장 #1897 확인 — 축가 반주가 «받음»으로 남지 않게)
  const look2 = (pg) => pg.evaluate(() => { const t = (id) => { const r = document.getElementById(id); return r ? (r.querySelector('.prh-due') || {}).textContent || '' : null; }; return { mr: t('prh_r_mr'), bl: t('prh_r_bl'), sp: t('prh_r_sp'), mrAct: !!document.querySelector('#prh_r_mr .prh-act'), keep: [...document.querySelectorAll('#mp_prepInner .sp-keep')].length, sub: (document.getElementById('mp_prepSub') || {}).textContent }; });
  const { ctx, pg } = await page(stOf(S_GONE, D({ gone: DUE, files: { gone: DUE, keys: ['mr', 'bl'] } })), 1280); await open(pg); const L = await look2(pg); await ctx.close();
  ok(`2-1 파일도 지운 뒤 · 축가 반주 줄 = «${TXT.fgone}» · 단추 없음 · 원고 줄은 «원고를 지웠어요» 그대로 · «그대로 있어요» 한 번`, L.mr === TXT.fgone && !L.mrAct && L.bl === TXT.gone && L.sp === TXT.gone && L.keep === 1, L);
  { const b = await page(stOf(S_TX, D({ files: { gone: DUE, keys: ['mr'] } })), 1280); await open(b.pg); const X = await look2(b.pg); await b.ctx.close();
    ok('2-1 원고는 남고 파일만 지운 분({ due:"", gone:"", files }) · 축가 반주 줄만 «파일을 지웠어요» · 원고 줄은 그대로', X.mr === TXT.fgone && X.bl !== TXT.gone && X.keep === 1, X); }
  const r = [];
  for (const [nm, f] of [['keys 빈 배열', { gone: DUE, keys: [] }], ['날짜 꼴 틀림', { gone: '내일', keys: ['mr'] }], ['keys 없음', { gone: DUE }], ['문자열', 'mr']]) {
    const b = await page(stOf(S_GONE, D({ gone: DUE, files: f })), 1280); await open(b.pg); const X = await look2(b.pg); r.push([nm, X.mr]); await b.ctx.close(); }
  ok('2-1 최악 · files 가 비었거나 꼴이 틀리면 축가 반주 줄은 평소 그대로(«파일을 지웠어요» 0)', r.every((x) => x[1] !== TXT.fgone), r);
}
{ // 3 내 완성물
  const a = await page(works(S_TX, D({ due: DUE })), 1280); const A = await look(a.pg); await a.ctx.close();
  ok(`3 결과물 전달 뒤 «내 완성물» 맨 위 회색 한 줄 = «${TXT.soon(DUE_MD)}»`, A.works && A.top.length === 1 && A.top[0] === TXT.soon(DUE_MD), A);
  const b = await page(works(S_GONE, D({ gone: DUE })), 1280); const B = await look(b.pg); await b.ctx.close();
  ok(`3 «내 완성물» 지운 뒤 = 맨 위 «${TXT.gone}» · 아래 «${TXT.keep}»`, B.works && JSON.stringify(B.top) === JSON.stringify([TXT.gone, TXT.keep]), B.top);
}
{ // 3-1 실제 길(#1902 POST_WED_READONLY) — 예식 뒤 23일 · 결과물 전달 전 «제작중»도 «내 완성물» · 회색 줄 바로 아래 받은 원고마다 글 단추 [SCRIPT_VIEW_1130]
  const st = stOf(S_TX, D({ due: DUE })); st.production.tracks = Object.assign({}, st.production.tracks || {}, { ritual: '완료' });
  const { ctx, pg } = await page(st, 390, { hub: false }); const A = await look(pg);
  ok(`3-1 예식 뒤 «내 완성물» 맨 위 «${TXT.soon(DUE_MD)}» 바로 아래 «덕담 원고 보기» · «축사 원고 보기»`, A.works && A.top[0] === TXT.soon(DUE_MD) && JSON.stringify(A.mwBtn) === '["덕담 원고 보기","축사 원고 보기"]'
    && await pg.evaluate(() => { const t = document.querySelector('#mp_production .sp-top'); return !!(t && t.nextElementSibling && t.nextElementSibling.classList.contains('sp-views')); }), A);
  if (await pg.$('#mp_production [data-spview="sp"]')) { await pg.click('#mp_production [data-spview="sp"]'); await wait(600); }
  const V = await pg.evaluate(() => ({ open: document.getElementById('mpModal').classList.contains('open'), title: (document.getElementById('mpModalTitle') || {}).textContent, text: (document.querySelector('#mpModalBody .sp-view') || {}).textContent, vnote: (document.querySelector('#mpModalBody .sp-vnote') || {}).textContent, btns: [...document.querySelectorAll('#mpModalActions button')].map((x) => x.textContent.trim()) }));
  ok(`3-1 «축사 원고 보기» → 받은 글 그대로 · 아래 회색 «${DUE_MD}에 지워져요 · 글을 골라 복사하실 수 있어요» · 단추 «닫기» 하나`, V.open && V.title === '축사 원고' && V.text === S_TX.tx['free.p'] && V.vnote === `${DUE_MD}에 지워져요 · 글을 골라 복사하실 수 있어요` && JSON.stringify(V.btns) === '["닫기"]', V);
  await ctx.close();
  const st2 = stOf(S_TX, D({ due: DUE })); st2.production.tracks = {}; st2.production.guideToken = '';
  const b = await page(st2, 390, { hub: false }); const B = await look(b.pg); await b.ctx.close();
  ok('3-2 끝난 것 · 내려받을 것이 없어도 원고 안내가 있으면 «내 완성물» 카드가 선다(부장 판정)', B.works && B.top[0] === TXT.soon(DUE_MD) && B.mwBtn.length === 2, B);
  const st3 = stOf(S_TX); st3.production.tracks = {}; st3.production.guideToken = '';
  const c = await page(st3, 390, { hub: false }); const C = await look(c.pg); await c.ctx.close();
  ok('3-2 대조 · 원고 안내도 없으면 글 단추 0 · 안내 줄 0', C.mwBtn.length === 0 && C.top.length === 0, C);
}
{ // 4 최악
  const bad = [['키 없음', undefined], ['null', null], ['빈 날짜', { due: '', gone: '' }], ['꼴이 틀린 날짜 2027-13-40', { due: '2027-13-40' }], ['«내일»', { due: '내일' }], ['숫자', { due: 20261229 }], ['배열', ['2026-12-29']]];
  const res = [];
  for (const [nm, sp] of bad) { const { ctx, pg } = await page(stOf(S_TX, sp), 1280); const L0 = await look(pg); await open(pg); const L1 = await look(pg); res.push([nm, L0.sub, L1.spAny.length]); await ctx.close(); }
  ok('4 최악 · 키 없음 · null · 빈 날짜 · 꼴이 틀린 날짜 · «내일» · 숫자 · 배열 → 안내 줄 0 · 줄 아래 알림 0', res.every((x) => x[2] === 0 && x[1] === null), res);   // [PREP_MAP_B_1213] 알림 줄 없음 = 줄 아래 빈칸
  { const { ctx, pg } = await page(stOf(S_GONE, D({ due: DUE, gone: kstAhead(0) })), 1280); await open(pg); const L = await look(pg); await ctx.close();
    ok('4 최악 · due 와 gone 이 함께 오면 gone(지운 뒤)', L.gone.length === 2 && L.note.length === 0, L); }
  { const { ctx, pg } = await page(stOf(S_TX, D({ due: DUE })), 1280); const L0 = await look(pg);
    await pg.evaluate((d) => { const st = window._mpStateD; st.production.scriptPurge = { due: d, gone: '', files: null }; renderProduction(st.production, st.invitation || {}); }, DUE2); await wait(300); const L1 = await look(pg); await ctx.close();
    ok('4 최악 · 예식일이 바뀌어 서버가 새 due 를 주면 새 날짜로(서버 날짜 그대로)', L0.sub === TXT.soon(DUE_MD) && L1.sub === TXT.soon(MD(DUE2)), [L0.sub, L1.sub]); }
  { const d = kstAhead(2); const { ctx, pg } = await page(stOf(S_TX, D({ due: d })), 1280); const L = await look(pg); await ctx.close();
    ok(`4 최악 · 켜는 날 이미 지난 분(due = 켜는 날 + 7일 · 예식 + 30일과 다름)도 서버 날짜 그대로 «${MD(d)}»`, L.sub === TXT.soon(MD(d)), L.sub); }
  { const r = [];
    for (const [nm, sp] of [['live:false 가 실려 옴(PG.LIVE 꺼짐 · 실제로 안 지워짐)', { due: DUE, gone: '', live: false }], ['7일보다 이름(due − 7 > 오늘)', D({ due: DUE_FAR })]]) {
      const { ctx, pg } = await page(stOf(S_TX, sp), 1280); const L0 = await look(pg); await open(pg); const L1 = await look(pg); r.push([nm, L0.sub, L1.spAny.length]); await ctx.close(); }
    ok('4 최악 · live:false 가 실려 옴 · 7일보다 이름 → «지워져요» 안내 0(서버가 거르는 것을 화면도 한 번 더)', r.every((x) => x[2] === 0 && !/지워/.test(x[1] || '')), r); }
  { const { ctx, pg } = await page(stOf(S_GONE, { due: '', gone: DUE, live: false }), 1280); await open(pg); const L = await look(pg); await ctx.close();
    ok('4 최악 · 지운 날(gone)이 오면 live:false 여도 «지웠어요»(이미 지운 사실)', L.gone.length === 2, L); }
}
{ // 5 폭 · 캡처
  const scenes = [['1_준비할것_줄_7일전', stOf(S_TX, D({ due: DUE })), false, 'card'], ['2_준비할것_화면_7일전', stOf(S_TX, D({ due: DUE })), false, 'hub'], ['3_준비체크_화면_7일전', stOf(S_TX, D({ due: DUE })), true, 'hub'],
    ['4_준비할것_화면_지운뒤', stOf(S_GONE, D({ gone: DUE, files: { gone: DUE, keys: ['mr'] } })), false, 'hub'], ['5_내완성물_7일전', works(S_TX, D({ due: DUE })), false, 'card'], ['6_내완성물_지운뒤', works(S_GONE, D({ gone: DUE })), false, 'card'], ['7_원고보기_창_7일전', stOf(S_TX, D({ due: DUE })), false, 'view'], ['8_내완성물_원고보기_7일전', (() => { const x = stOf(S_TX, D({ due: DUE })); x.production.tracks = Object.assign({}, x.production.tracks || {}, { ritual: '완료' }); return x; })(), false, 'mwcard'], ['9_내완성물_원고보기_창', (() => { const x = stOf(S_TX, D({ due: DUE })); x.production.tracks = Object.assign({}, x.production.tracks || {}, { ritual: '완료' }); return x; })(), false, 'mwview']];
  const over = [];
  for (const vw of [360, 390, 1280]) for (const [nm, st, pc, kind] of scenes) {
    const { ctx, pg } = await page(st, vw, { pc, dsf: SHOTS ? 2 : 1, hub: !/^mw/.test(kind) });
    if (kind === 'mwview') { const vb = await pg.$('#mp_production [data-spview="bl"]'); if (vb) { await vb.click(); await wait(700); } }
    if (kind === 'view') { await open(pg); const vb = await pg.$('#prh_r_bl [data-prh="spview"]'); if (vb) { await vb.click(); await wait(700); } }   // [SCRIPT_VIEW_1130]
    if (kind === 'hub') { await open(pg); if (pc) { await pg.evaluate(() => { const s = document.querySelector('.pc-layer, #pc_sheet'); const x = document.querySelector('[data-pc="x"]'); if (x) x.click(); }); await wait(300); } }
    const w = await wide(pg); if (w.doc > w.vw || w.b > 0) over.push([nm, vw, w]);
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true });
      if (kind === 'card' || kind === 'mwcard') { await wait(4500); await pg.evaluate(() => document.querySelectorAll('canvas, [class*=confetti], [id*=confetti], [class*=petal]').forEach((e) => { e.style.display = 'none'; })); const el = await pg.$('#mp_production .consult-card'); if (el) { await el.scrollIntoViewIfNeeded(); await el.screenshot({ path: path.join(SHOTS, `${nm}_${vw}.png`) }); } }
      else if (kind === 'view' || kind === 'mwview') { await pg.screenshot({ path: path.join(SHOTS, `${nm}_${vw}.png`) }); }
      else { await pg.evaluate(() => { const t = document.querySelector('#mp_prepInner .sp-note, #mp_prepInner .sp-gone'); if (t) t.scrollIntoView({ block: 'center' }); }); await wait(200); await pg.screenshot({ path: path.join(SHOTS, `${nm}_${vw}.png`) }); } }
    await ctx.close();
  }
  ok('5 360 · 390 · 1280 × 장면 아홉 — 가로 넘침 0', over.length === 0, over);
}
ok('페이지 오류 0', errs.length === 0, errs.slice(0, 3));
await br.close(); srv.close();
if (SELF) { console.log(fail ? `ok   selftest — 안내를 끈 mypage 는 빨강(${fail}건)` : 'FAIL selftest — 안내를 껐는데 통과했다(죽은 검사)'); process.exit(fail ? 0 : 1); }
console.log(fail ? `\nSCRIPT_PURGE_UI FAIL ${fail}` : '\nSCRIPT_PURGE_UI OK'); process.exit(fail ? 1 : 0);
