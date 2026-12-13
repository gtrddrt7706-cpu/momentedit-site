// ★★[PREP_MAP_1213 · PREP_MAP_B_1213 2026-12-13 CEO 22:41 B 확정] 마이페이지 «예식 준비» 목록 · NOW «지금 할 일» — 실제 화면(390 · 1280)으로 잰다.
//   ① 목록 셋: 보이는 줄(7일 안 마감 + 끝내지 않고 지난 줄 · 다가오는 날짜 순 다음 지난 줄) / «나머지 n개 보기» 안 / «끝난 일 n개 보기» 안
//      줄 = 이름 + 날짜만(«12월 19일(토)» · D-n · «까지» 없음) + 꼬리 한 칸(지남 = 진사 점 + «지남» · 식순 D-14 뒤 금빛 «순서 마감 지남» · 준비 체크 = 다음 마감 이름)
//      단추 없음(줄 전체가 <button>) · 축가 반주 음원 줄 없음(준비 체크 안) · 줄 밑 설명 없음
//   ② 모양: 날짜 x 한 자리 · 이름 칸 7.5em · 줄 높이 48 이상 · 사이 8 · 접기 단추 44 · 가로 넘침 0
//   ③ 경계 날: 식순 순서(D-14) D-15/14/13 · 좌석 · 음료(D-9) D-10/9/8 · 영상(D-7) D-8/7/6 · 축가 반주(D-3) D-4/3/2
//   ④ NOW: 7일 안 마감 → 그것 + 날짜만 · 청첩장 남음(D-7 밖) → «청첩장부터 만들어 두면 좋아요» · 그 밖 가장 가까운 마감 · 스냅 기획 꼬리 줄 없음
// 쓰는 법: node scripts/audit/prep-map.mjs [--shots <폴더>]  (D-150 · 90 · 20 · 8 · 5 · 1 을 390 · 1280 으로 찍는다)
// 종료 0 = 통과 · 1 = 실패 · 2 = 재지 못함(브라우저 없음)
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
let fail = 0; const ok = (name, cond, info) => { console.log((cond ? 'ok   ' : 'FAIL ') + name + (cond || info == null ? '' : ' — ' + info)); if (!cond) fail = 1; };
const MP = fs.readFileSync(path.join(ROOT, 'mypage.html'), 'utf8');
ok('글: 지난 줄 문구(안쪽 첫 줄)', MP.indexOf("var PM_PAST='지났어요 · 스튜디오에 문의해 주세요';") > -1);
ok('글: NOW 청첩장', MP.indexOf("head = '청첩장부터 만들어 두면 좋아요'; sub = '하객께 미리 보내야 해서요.';") > -1);
ok('글: 줄 밑 설명 → 안쪽 첫 줄(청첩장 · 예식 후 식사 · 가족 · 친구 스냅)', MP.indexOf("'먼저 하면 좋아요 · 예식 끝날 때까지 몇 번이든 고칠 수 있어요.'") > -1 && MP.indexOf("_pmLeadH('식당 예약 마감은 식당 안내를 따라요')+body") > -1 && MP.indexOf("h+=_pmLeadH('단체 사진 구도 · 언제든 고르셔도 돼요');") > -1);
ok('글: 목록에 옛 줄 밑 말 · 반주 줄 없음', MP.indexOf("_pmC('") < 0 && MP.indexOf("row('축가 반주 음원'") < 0 && MP.indexOf("'mp_mrStart'") < 0);
const SL = fs.readFileSync(path.join(ROOT, 'assets/send-list.js'), 'utf8');
ok('글: 준비 체크 안 이름 «축가 반주 음원» · 단추 «올리기»', SL.indexOf("fileRow('mr', 'mr', '축가 반주 음원',") > -1 && SL.indexOf('축가 반주(MR)') < 0 && MP.indexOf("return r.got?'다시 올리기':'올리기';") > -1);
const SHOTS = (() => { const i = process.argv.indexOf('--shots'); return i > -1 ? process.argv[i + 1] : ''; })();
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('재지 못했습니다 — playwright 없음'); process.exit(fail ? 1 : 2); }
const { openWorld } = await import(path.join(ROOT, 'scripts/audit/_gasworld.mjs'));
const { G, world } = openWorld();
G.jsonOut = (o) => ({ __out: o });
const BASE = { 신랑이름: '김하늘', 신부이름: '이바다', 상품타입: '시그니처', 개인코드: 'ME-TEST', 동의기록: '{}', 계약상태: '서명완료', 계약서명일시: '2026-10-14 10:00', 계약총액: 3300000, 현재단계: '제작중', 입금상태: '확인', 중도금상태: '확인' };
const RIT = { _v: 3, summary: { course: '담백', count: 7, min: '약 21분', flow: [] }, S: { course: 'open', on: { prevideo: 1, vow: 1, song: 1 } } };
const RIT_MID = { _v: 3, summary: RIT.summary, S: { course: 'open', on: { prevideo: 1, vow: 1, song: 1, midvid: 1 }, midLen: '4' } };   // [PREP_MAP_MID_PAST_1213] 식중 영상을 담은 분
const plus = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const W7 = '일월화수목금토';
const md = (y) => { const d = new Date(y + 'T00:00:00Z'); return (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일(' + W7[d.getUTCDay()] + ')'; };
let CUR = null;
function setWorld(c) {
  world(Object.assign({}, BASE, { 예식일: c.wed }), { 상태: '확정', 입금확인: '확인', 선택날짜: c.wed, 선택시간: '14:00', 토큰: 'BT1' });
  const ref = G.findCustomerByCode('ME-TEST'); G.resolveSession = () => ({ ok: true, row: ref });
  const d = G.handleGetMyState({ token: 't' });
  if (!c.noRit) G.handleSaveProductionTrack({ token: 't', track: 'ritual', draft: c.mid ? RIT_MID : RIT, done: false, rev: (d.production.trackRevs || {}).ritual || d.production.rev });
}
function patch(out, c) { const p = out && out.production; if (!p) return out;
  p.prevideo = { up: true, kind: 'pre', st: '', d: null, consent: true, conf: null, due: plus(c.wed, -7), wed: c.wed };
  p.midvideo = c.mid ? { up: true, kind: 'mid', st: '', d: null, consent: true, conf: null, on: true, len: 4, due: plus(c.wed, -7), wed: c.wed } : { up: true, kind: 'mid', st: '', on: false, len: 0, due: plus(c.wed, -7), wed: c.wed };
  if (c.pvDone) p.prevideo.st = 'done';
  if (c.tag === 'review') p.prevideo.st = 'review';   // [PREP_MAP_LINE_1214 3-0 (가)] 영상 확인이 손님 차례
  if (c.tag === 'stale') { p.confirmStale = true; p.confirm = Object.assign({ at: '2026-12-01 10:00' }, p.confirm || {}); }   // 다시 확정
  if (c.inv) { p.tracks = Object.assign({}, p.tracks, { invitation: '완료' }); p.invitation = Object.assign({}, p.invitation, { status: '완료' }); out.invitation = Object.assign({}, out.invitation, { status: '완료' }); }
  return out; }
const CASES = [];
for (const D of [150, 90, 20, 8, 5, 1]) CASES.push({ D, inv: false, shot: true });
CASES.push({ D: 2, inv: false });   // [PREP_MAP_INV_LATE_1213] 마감이 다 지난 예식 이틀 전
CASES.push({ D: 5, inv: true, mid: true, pvDone: true, tag: 'midpast' });   // [PREP_MAP_MID_PAST_1213] 식전 확정 · 식중 지남 → 묶음 머리 «지났어요 …»
CASES.push({ D: 10, inv: true, mid: true, pvDone: true, tag: 'midopen' });   // 짝: 식중 기한 전 → 날짜 줄
for (const D of [15, 14, 13, 10, 9, 8, 7, 6, 4, 3, 2]) CASES.push({ D, inv: true });
CASES.push({ D: 8, inv: true, noRit: true, tag: 'norit' });
for (const t of ['stale', 'review', 'plain']) CASES.push({ D: 20, inv: true, tag: t });   // [PREP_MAP_LINE_1214 3-1 01:47 · 3-0 (가)] 손님 할 일 신호 둘 · plain = 짝(신호 없음)   // [PREP_MAP_LINE_1214 3-0 00:45] 순서를 하나도 저장 안 한 분 D-8 → «순서 지남»
for (const c of CASES) c.wed = plus(today, c.D);
const PORT = 8600 + Math.floor(Math.random() * 90);
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', ROOT], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 1200));
let b; try { b = await chromium.launch(); } catch (e) { srv.kill(); console.log('재지 못했습니다 — 브라우저를 열지 못함'); process.exit(fail ? 1 : 2); }
const OUT = [];
try {
  for (const c of CASES) for (const W of (c.shot ? [390, 1280] : [390])) {
    CUR = c; setWorld(c);
    const ctx = await b.newContext({ viewport: { width: W, height: 900 }, locale: 'ko-KR', timezoneId: 'Asia/Seoul', deviceScaleFactor: 1 });
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(String(e.message || e)));
    await page.route('**/script.google.com/**', async (r) => { const res = G.doPost({ postData: { contents: r.request().postData() || '{}' }, parameter: {} }); await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(patch(res.__out, CUR)) }); });
    await page.route(/googleusercontent|tosspayments|naver|feelmaker|kakao/, (r) => r.abort());
    await page.addInitScript(() => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; try { localStorage.setItem('me_token', 't'); localStorage.setItem('me_ledtip_v1', 'o'); } catch (e) {} });
    await page.goto(`http://localhost:${PORT}/mypage.html`, { waitUntil: 'load' });
    await page.waitForFunction(() => window._curView === 'mypageView', null, { timeout: 25000 }).catch(() => {});
    await page.waitForTimeout(1200);
    const R = await page.evaluate(() => {
      const t = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : '');
      const list = document.querySelector('#mp_production .trk-list') || document.querySelector('.trk-list');
      const rw = (e) => { const g = (q) => { const x = e.querySelector(q); return x ? x.textContent.replace(/\s+/g, ' ').trim() : ''; }; const r = e.getBoundingClientRect(), d = e.querySelector('.pm-dt'), dr = d && d.textContent ? d.getBoundingClientRect() : null, n = e.querySelector('.pm-nm'); return { nm: n ? (n.getAttribute('data-nm') || '') : '', dt: g('.pm-dt'), tl: g('.pm-tl'), late: e.classList.contains('pm-late'), dot: !!e.querySelector('.pm-dot, .prh-dot'), tlC: (e.querySelector('.pm-tl') ? getComputedStyle(e.querySelector('.pm-tl')).color : ''), tlW: (e.querySelector('.pm-tl') ? getComputedStyle(e.querySelector('.pm-tl')).fontWeight : ''), id: e.id, tag: e.tagName, top: r.top, h: r.height, bot: r.bottom, dx: dr ? Math.round(dr.right - r.left) : null, btns: e.querySelectorAll('button').length, ai: getComputedStyle(e).alignItems }; };
      const rows = [], rest = [], done = [], folds = []; let extra = 0;
      if (list) for (const e of list.children) { if (e.classList.contains('trk-sep')) break; if (e.classList.contains('pm-row')) rows.push(rw(e)); else if (e.classList.contains('pm-fold')) folds.push({ id: e.id, txt: e.textContent.trim(), h: Math.round(e.getBoundingClientRect().height), exp: e.getAttribute('aria-expanded') }); else if (e.id === 'mp_pmMoreBox') { for (const x of e.querySelectorAll(':scope > .pm-row')) rest.push(rw(x)); } else if (e.id === 'mp_pmDoneBox') { for (const x of e.querySelectorAll(':scope > .pm-row')) done.push(rw(x)); } else if (!e.classList.contains('vu-fold') && !e.classList.contains('pm-alert')) extra++; }
      const restHidden = !!(document.getElementById('mp_pmMoreBox') || {}).hidden;
      const lb = document.querySelector('.now .now-label');
      return { rows, rest, done, folds, extra, restHidden, seatLead: (() => { try { return _seatLeadNote(); } catch (e) { return 'err'; } })(), subs: list ? (() => { let n = 0; for (const e of list.children) { if (e.classList.contains('trk-sep')) break; if (e.classList.contains('trk-sub') && !e.classList.contains('pm-alert')) n++; } return n; })() : -1, lb: t(lb), head: t(document.getElementById('mp_nowHead')), sub: t((document.getElementById('mp_nowSub') || document).querySelector('.ln-bal') || document.getElementById('mp_nowSub')).replace(/\u2060/g, ''), over: document.documentElement.scrollWidth - document.documentElement.clientWidth, seatHint: /좌석·음료 먼저 하기|좌석·음료를 먼저 마치면|지금 결제하셔도 돼요\. 인원이 늘어도/.test(document.body.innerText), balCard: /잔금 · [0-9,]+원/.test(document.body.innerText), mrHub: (() => { try { const L = _prhList(window._mpStateD.production, false), r = ((L && L.send) || []).find((x) => x.id === 'mr'); return r ? { dw: r.dueWord, act: _prhAct(r) } : null; } catch (e) { return { err: e.message }; } })(), nowFull: ((document.getElementById('mp_nowSub') || {}).textContent || '').replace(/\u2060/g, '').replace(/\u00a0/g, ' '), nowSnap: /스냅 기획/.test((document.getElementById('mp_nowSub') || {}).textContent || ''), seatDoneHint: (() => { try { const d = window._mpStateD, pr = d && d.production; if (!pr || typeof _finalGateHtml !== 'function') return 'none'; const keep = pr.tracks; pr.tracks = Object.assign({}, keep, { seat: '완료' }); const h = _finalGateHtml(false); pr.tracks = keep; return /좌석·음료 먼저 하기/.test(h) && /지금 결제하셔도 돼요/.test(h); } catch (e) { return 'err ' + e.message; } })() };
    });
    R.D = c.D; R.W = W; R.inv = c.inv; R.tag = c.tag || ''; R.errs = errs; OUT.push(R);
    if (SHOTS && c.shot) { fs.mkdirSync(SHOTS, { recursive: true });
      await page.evaluate(() => { const s = document.createElement('style'); s.textContent = 'body,section,.reveal{opacity:1!important;content-visibility:visible!important}'; document.head.appendChild(s); const n = document.querySelector('.now'); if (n) n.scrollIntoView({ block: 'start' }); });
      const el = await page.$('#mp_production'); const now = await page.$('.now');
      if (now) await now.screenshot({ path: path.join(SHOTS, `now-D${c.D}-${W}.png`) });
      if (el) await el.screenshot({ path: path.join(SHOTS, `list-D${c.D}-${W}.png`) }); }   // 처음 보는 모양(접힌 채)
    await page.evaluate(() => { for (const id of ['mp_pmMore', 'mp_pmDone']) { const b = document.getElementById(id); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); } }); await page.waitForTimeout(450);   // 꺾쇠가 다 돈 뒤에 잰다 · 찍는다
    R.geo = await page.evaluate(() => { const L = [...document.querySelectorAll('#mp_production .trk-list .pm-row:not(.pm-sub)')].filter((e) => e.offsetParent); const dx = L.map((e) => { const d = e.querySelector('.pm-dt'); return d && d.textContent ? Math.round(d.getBoundingClientRect().right) : null; }).filter((x) => x != null); const nr = L.map((e) => Math.round(e.querySelector('.pm-nm').getBoundingClientRect().left)); const lt = L.map((e) => { const n = e.querySelector('.pm-nm'), cs = getComputedStyle(n); return { nm: n.getAttribute('data-nm'), txt: n.textContent, kids: n.children.length, ta: cs.textAlign, disp: cs.display, over: n.scrollWidth > n.clientWidth + 1 }; }); const hh = L.map((e) => ({ nm: e.querySelector('.pm-nm').getAttribute('data-nm'), h: Math.round(e.getBoundingClientRect().height), ai: getComputedStyle(e).alignItems, tl: e.querySelector('.pm-tl').textContent, tlR: Math.round(e.querySelector('.pm-tl').getBoundingClientRect().right), dtL: Math.round(e.querySelector('.pm-dt').getBoundingClientRect().left), dt: e.querySelector('.pm-dt').textContent, tlTop: Math.round(e.querySelector('.pm-tl').getBoundingClientRect().top), dtTop: Math.round(e.querySelector('.pm-dt').getBoundingClientRect().top) })); const lw = (() => { const x = document.querySelector('#mp_production .pm-list'); if (!x) return null; const r = x.getBoundingClientRect(), c = x.parentElement.getBoundingClientRect(); return { w: Math.round(r.width), l: Math.round(r.left - c.left), rr: Math.round(c.right - r.right) }; })(); const dots = document.querySelectorAll('#mp_production .pm-dot, #mp_production .prh-dot').length; const opened = ['mp_pmMoreBox', 'mp_pmDoneBox'].every((id) => { const x = document.getElementById(id); return !x || !x.hidden; }); const fl = ['mp_pmMore', 'mp_pmDone'].map((id) => { const b = document.getElementById(id); if (!b) return null; const a = b.querySelector('.pt-ar'); return { id, t: b.textContent.trim(), rot: a ? getComputedStyle(a).transform : '' }; }).filter(Boolean); return { dx: [...new Set(dx)], nr: [...new Set(nr)], lt, hh, lw, dots, opened, fl, sep: document.querySelectorAll('#mp_production .trk-sep').length, dtW: [...new Set(L.map((e) => { const d = e.querySelector('.pm-dt'); return d && d.textContent ? getComputedStyle(d).fontWeight + '/' + getComputedStyle(d).color : null; }).filter(Boolean))], over: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
    if (SHOTS && c.shot) { const el = await page.$('#mp_production'); if (el) await el.screenshot({ path: path.join(SHOTS, `list-D${c.D}-${W}-open.png`) }); }   // 접기 둘을 편 모양
    await ctx.close();
  }
} finally { await b.close(); srv.kill(); }
const ALL = (R) => R.rows.concat(R.rest, R.done);
const find = (R, nm) => ALL(R).find((x) => x.nm === nm);
// 기대 목록(화면 코드와 따로 짠다) — 이름 · 날짜(일 수) · 꼬리 · 지남 · 끝남
function expect(R) {
  const D = R.D, wed = plus(today, D), E = [];
  const it = (nm, n, o) => E.push(Object.assign({ nm, n, ymd: n == null ? '' : plus(wed, -n), tail: '', late: false, done: false }, o || {}));
  it('청첩장', null, { done: !!R.inv, k: '0000' });
  it('좌석 · 음료', 9, D < 9 ? { late: true, tail: '지남' } : {});
  it('예식 후 식사', null, { k: '9998' });
  if (D >= 14) it('식순', 14, { tail: '순서 마감' }); else if (D < 7) it('식순', 7, { late: true, tail: '지남' }); else if (R.tag === 'norit') it('식순', 7, { late: true, tail: '순서 지남' }); else it('식순', 7, { tail: '글 마감' });   // [PREP_MAP_LINE_1214 3-0 00:43 · 00:45] 식순 줄 하나 · 가까운 단계 하나(저장한 순서가 있으면 D-14 뒤 «글 마감»)
  if (R.tag === 'midpast') it('상영 영상', 7, { late: true, tail: '지남' });
  else if (R.tag === 'midopen') it('상영 영상', 7);
  else if (D < 7) it('상영 영상', null, { done: true, doneTail: '영상 없음' });
  else it('상영 영상', 7);
  it('사진 구도', null, { k: '9998' });
  if (D >= 3) it('준비 체크', 3, { tail: '반주 음원' }); else it('준비 체크', null, { k: 'zzzz' });
  E.forEach((x, i) => { x.i = i; x.key = x.k || x.ymd; x.left = x.n == null ? null : D - x.n; });
  const byKey = (a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : a.i - b.i);
  const vis = E.filter((x) => !x.done && (x.late || (x.left != null && x.left <= 7)));
  const past = (x) => x.left != null && x.left < 0;   // 3-0 23:25 ① 차례는 그 줄 날짜로 — 날짜가 지난 줄만 맨 아래(«순서 지남» 식순 글은 글 마감이 남아 위쪽)
  const V = vis.filter((x) => !past(x)).sort(byKey).concat(vis.filter(past).sort(byKey));
  const rest = E.filter((x) => !x.done && vis.indexOf(x) < 0).sort(byKey);
  const done = E.filter((x) => x.done);
  const CF = [{ nm: '하객 안내', ymd: '', tail: '', late: false }, { nm: '예식 확인서', ymd: '', tail: '', late: false }];   // ④ (가) 확인 · 전달은 «나머지» 맨 끝
  if (!V.length) { const nx = rest.filter((x) => x.ymd).sort((a, b) => (a.ymd < b.ymd ? -1 : a.ymd > b.ymd ? 1 : a.i - b.i))[0]; if (nx) { V.push(nx); rest.splice(rest.indexOf(nx), 1); } }   // 3-0 22:53 ① 먼 날 = 가장 가까운 마감 줄 하나
  return { V, rest: rest.concat(CF), done };
}
const TEXT = 'rgb(28, 27, 25)', GOLD = 'rgb(184, 154, 117)', SEAL = 'rgb(107, 42, 36)', LIGHT = 'rgb(110, 105, 89)';   // --gold · --seal · --light
const same = (got, exp) => got.length === exp.length && exp.every((x, i) => got[i].nm === x.nm);
for (const R of OUT) {
  const tag = `D-${R.D} ${R.W}${R.tag ? ' ' + R.tag : ''}${R.inv ? ' 청첩장 끝' : ''}`;
  ok(`⑤ ${tag} 가로 넘침 0 · 쪽 오류 0`, R.over <= 0 && R.geo.over <= 0 && !R.errs.length, R.over + ' ' + R.geo.over + ' ' + R.errs.join(' | '));
  const X = expect(R);
  if (['stale', 'review', 'plain'].indexOf(R.tag) > -1) { const cf = find(R, '예식 확인서'), vu = find(R, '상영 영상'), inV = (nm) => R.rows.some((x) => x.nm === nm);
    if (R.tag === 'stale') ok(`⑦ ${tag} 다시 확정 → 예식 확인서 줄이 접힘 밖 보이는 줄 · 코멘트 «다시 확정» 먹빛 400(하실 일) · «나머지»엔 없음 (3-0 (가) ②③ · 01:48)`, inV('예식 확인서') && cf && cf.tl === '다시 확정' && cf.tlC === TEXT && cf.tlW === '400' && !R.rest.some((x) => x.nm === '예식 확인서') && R.restHidden, JSON.stringify({ rows: R.rows.map((x) => x.nm), cf, hid: R.restHidden }));
    if (R.tag === 'review') ok(`⑦ ${tag} 영상 확인 필요 → 상영 영상 줄이 보이는 줄 · 코멘트 «확인 필요» 먹빛 400(하실 일) (3-0 (가) ②③ · 01:48)`, inV('상영 영상') && vu && vu.tl === '확인 필요' && vu.tlC === TEXT && vu.tlW === '400', JSON.stringify({ rows: R.rows.map((x) => x.nm), vu }));
    if (R.tag === 'plain') ok(`⑦ ${tag} 짝: 신호 없으면 확인서 · 영상 줄은 «나머지» 안 · 코멘트 없음`, !inV('예식 확인서') && !inV('상영 영상') && cf && cf.tl === '' && vu && vu.tl === '', JSON.stringify({ rows: R.rows.map((x) => x.nm), cf, vu }));
    continue; }
  if (R.tag === 'norit') { const g = find(R, '식순'); ok(`⑥ ${tag} 순서를 저장 안 한 분 D-8 식순 줄 하나 = «순서 지남» 진사 · 날짜 글 마감(D-7) (3-0 00:43 ③ · 계약 5조 ①)`, ALL(R).filter((x) => x.nm === '식순').length === 1 && g && g.tl === '순서 지남' && g.tlC === SEAL && g.dt === md(plus(plus(today, R.D), -7)), JSON.stringify(g)); continue; }
  ok(`① ${tag} 보이는 줄 = ${X.V.map((x) => x.nm).join(' · ') || '(없음)'}`, same(R.rows, X.V), JSON.stringify(R.rows.map((x) => x.nm)));
  ok(`① ${tag} 나머지 = ${X.rest.map((x) => x.nm).join(' · ')}`, same(R.rest, X.rest), JSON.stringify(R.rest.map((x) => x.nm)));
  ok(`① ${tag} 끝난 일 = ${X.done.map((x) => x.nm).join(' · ') || '(없음)'}`, same(R.done, X.done), JSON.stringify(R.done.map((x) => x.nm)));
  const fM = R.folds.find((f) => f.id === 'mp_pmMore'), fD = R.folds.find((f) => f.id === 'mp_pmDone');
  if (X.V.length && X.rest.length) ok(`① ${tag} «나머지 ${X.rest.length}개 보기» 접힘 · 44px`, !!fM && fM.txt === `나머지 ${X.rest.length}개 보기` && fM.exp === 'false' && R.restHidden && fM.h >= 44, JSON.stringify(fM));
  if (!X.V.length) ok(`① ${tag} 마감 줄이 하나도 없는 날만 나머지를 펼친 채(접기 단추 없음)`, !fM && !R.restHidden, JSON.stringify(fM));
  if (X.done.length) ok(`① ${tag} «끝난 일 ${X.done.length}개 보기» 접힘 · 44px (3-0 23:47 ②)`, !!fD && fD.txt === `끝난 일 ${X.done.length}개 보기` && fD.exp === 'false' && fD.h >= 44, JSON.stringify(fD));
  else ok(`① ${tag} 끝난 일 없으면 접기 단추 없음`, !fD, JSON.stringify(fD));
  ok(`① ${tag} 줄 밑 설명 0 · 반주 줄 0 · 다른 덩이 0`, R.subs === 0 && !find(R, '축가 반주 음원') && R.extra === 0, `subs=${R.subs} extra=${R.extra}`);
  for (const x of X.V.concat(X.rest)) { const g = find(R, x.nm); if (!g) continue;
    ok(`② ${tag} ${x.nm} 날짜 «${x.ymd ? md(x.ymd) : ''}» · 꼬리 «${x.tail}»${/지남$/.test(x.tail) ? ' · 진사 글자' : ''} · 점 없음`, g.dt === (x.ymd ? md(x.ymd) : '') && g.tl === x.tail && g.late === !!x.late && !g.dot, JSON.stringify({ dt: g.dt, tl: g.tl, late: g.late, dot: g.dot }));
    if (x.tail) { const lv = /지남$/.test(x.tail) ? ['지남 · 진사 500', SEAL, '500'] : (/^(확인 필요|다시 확정)$/.test(x.tail) ? ['하실 일 · 먹빛 400', TEXT, '400'] : ['알아 두기 · 옅은 400', LIGHT, '400']); ok(`② ${tag} ${x.nm} 코멘트 색 세 단계 = ${lv[0]} (3-0 00:43 ③ · 01:48)`, g.tlC === lv[1] && g.tlW === lv[2], JSON.stringify({ tlC: g.tlC, tlW: g.tlW })); } }
  for (const x of X.done) { const g = find(R, x.nm); if (g) ok(`② ${tag} 끝난 ${x.nm} 꼬리 «${x.doneTail || ''}» · 날짜 없음`, g.dt === '' && g.tl === (x.doneTail || ''), JSON.stringify(g)); }
  for (const g of ALL(R)) if (!/D-\d|까지|남음/.test(g.dt + g.tl)) {} else ok(`② ${tag} ${g.nm} D-n · «까지» · «남음» 없음`, false, g.dt + ' ' + g.tl);
  for (const g of R.rows) ok(`③ ${tag} ${g.nm} 줄 = 단추 하나(안에 단추 0)`, g.tag === 'BUTTON' && g.btns === 0, JSON.stringify({ tag: g.tag, b: g.btns }));
  // ★[PREP_MAP_LINE_1214 CEO 00:21 · 3-0 00:29 ⑥] 정렬 — 나머지 · 끝난 일 펼친 뒤 전부
  ok(`⑥ ${tag} 이름 왼쪽 끝 한 자리(CEO 01:10 · 3-0 01:13 세로선)`, R.geo.opened && R.geo.nr.length === 1, JSON.stringify(R.geo.nr));
  ok(`⑥ ${tag} 날짜 오른쪽 끝 한 자리`, R.geo.opened && R.geo.dx.length <= 1, JSON.stringify(R.geo.dx));
  for (const t of R.geo.lt) ok(`⑥ ${tag} ${t.nm} 이름 = 원래 띄어쓰기 그대로 · 왼쪽 정렬 · 글자 칸 없음 · 넘침 없음 (CEO 01:10)`, t.txt === t.nm && t.kids === 0 && /^(left|start)$/.test(t.ta) && t.disp !== 'flex' && !t.over, JSON.stringify(t));
  const TL1 = ['', '순서 마감', '글 마감', '순서 지남', '반주 음원', '영상 없음', '확인 필요', '다시 확정', '지남'];
  for (const r of R.geo.hh) ok(`⑥ ${tag} ${r.nm} 한 줄 · 줄 높이 56 · 세로 가운데 · 코멘트 «${r.tl}» 한 벌 안 · 날짜 바로 왼쪽 (3-0 00:43 ①③)`, r.h === 56 && r.ai === 'center' && TL1.indexOf(r.tl) > -1 && (!r.tl || !r.dt || (r.tlR <= r.dtL && r.dtL - r.tlR <= 9 && Math.abs(r.tlTop - r.dtTop) <= 2)), JSON.stringify(r));
  const ritN = ALL(R).filter((g) => g.nm === '식순').length;
  if ([20, 8, 5].indexOf(R.D) > -1) ok(`⑥ ${tag} 식순 줄 하나 · 코멘트 단계 «${(X.V.concat(X.rest).find((x) => x.nm === '식순') || {}).tail || '(끝남)'}» (3-0 00:45)`, ritN === 1 && (find(R, '식순') || {}).tl === ((X.V.concat(X.rest).find((x) => x.nm === '식순') || {}).tail || ''), ritN + ' ' + JSON.stringify(find(R, '식순')));
  if (R.D === 8) ok(`⑥ ${tag} D-8 «영상 없음» 0 (계약 3조 ② · D-7 지난 뒤에만)`, !ALL(R).some((g) => g.tl === '영상 없음'), JSON.stringify(ALL(R).map((g) => g.tl)));
  for (const r of R.geo.hh) if (r.tl && !r.dt) ok(`⑥ ${tag} ${r.nm} 날짜 없는 줄 코멘트 «${r.tl}» 오른쪽 끝 = 날짜 끝선 (3-0 01:31)`, R.geo.dx.length === 1 && Math.abs(r.tlR - R.geo.dx[0]) <= 1, r.tlR + ' vs ' + JSON.stringify(R.geo.dx));
  ok(`⑥ ${tag} 점(.pm-dot · .prh-dot) 0개`, R.geo.dots === 0, String(R.geo.dots));
  if (R.W >= 1000) ok(`⑥ ${tag} PC 목록 최대 560 · 가운데`, R.geo.lw && R.geo.lw.w === 560 && Math.abs(R.geo.lw.l - R.geo.lw.rr) <= 1, JSON.stringify(R.geo.lw));
  ok(`③ ${tag} 날짜는 모든 줄 같은 굵기 · 같은 색(지남 구분은 꼬리만 · 3-0 23:25 ②)`, R.geo.dtW.length <= 1, JSON.stringify(R.geo.dtW));
  ok(`③ ${tag} 펼친 접기 단추 = «나머지 접기» / «끝난 일 접기» + 위 꺾쇠(.pt-ar −135°) (3-0 23:25 ③ · 23:47 ②)`, R.geo.fl.every((f) => f.t === ({ mp_pmMore: '나머지 접기', mp_pmDone: '끝난 일 접기' })[f.id] && /^matrix\(-0\.7071/.test(f.rot)), JSON.stringify(R.geo.fl));
  ok(`① ${tag} 확인 · 전달 옛 구분선 없음 · 두 줄은 «나머지» 맨 끝(3-0 23:25 ④ 가)`, R.geo.sep === 0 && R.rest.slice(-2).map((x) => x.nm).join('|') === '하객 안내|예식 확인서', R.geo.sep + ' ' + JSON.stringify(R.rest.map((x) => x.nm)));
  // 잔금 카드 · 좌석 화면 첫 줄
  const wed = plus(today, R.D);
  if (R.D < 9 && !R.tag) ok(`④ ${tag} 좌석 · 음료 마감 뒤 잔금 카드 «좌석·음료 먼저» 줄 · 단추 없음 [PREP_MAP_SEAT_PAST_1213]`, !R.seatHint && (R.D !== 8 || R.balCard), 'seatHint=' + R.seatHint + ' balCard=' + R.balCard);
  if (R.D === 8 && !R.tag) ok(`④ ${tag} 좌석 · 음료를 마친 분은 잔금 카드 안내 그대로(짝)`, R.seatDoneHint === true, String(R.seatDoneHint));
  if (!R.tag) ok(`④ ${tag} 좌석 화면 첫 줄 «지났어요 · 스튜디오에 문의해 주세요»는 마감(D-9) 뒤에만`, (R.D < 9) === /^지났어요 · 스튜디오에 문의해 주세요/.test(R.seatLead), R.seatLead.slice(0, 40));
  // 준비 체크 안 반주
  if (!R.tag && R.mrHub && R.D < 3) ok(`④ ${tag} 준비 체크 반주 = «지났어요 · 스튜디오에 문의해 주세요» · 올리기 단추 0 [PREP_MAP_MR_PAST_1213]`, R.mrHub.dw === '지났어요 · 스튜디오에 문의해 주세요' && R.mrHub.act === '', JSON.stringify(R.mrHub));
  if (!R.tag && R.mrHub && R.D >= 3 && R.D <= 5) ok(`④ ${tag} 반주 마감 전 · 당일은 단추 «올리기»(짝)`, R.mrHub.act === '올리기', JSON.stringify(R.mrHub));
  // NOW
  if (R.tag) continue;
  if (R.D <= 1) { ok(`⑥ ${tag} 내일 · 오늘은 옛 머리 그대로(이름표 NOW)`, R.lb === 'NOW' && R.head === '내일 뵈어요', `${R.lb} / ${R.head} / ${R.sub}`); continue; }
  const C = []; const add = (nm, n) => { if (R.D - n >= 0) C.push({ nm, l: R.D - n, n }); };
  if (R.D >= 14) add('식순 순서 정하기', 14); else add('식순 글 보내기', 7);   // [PREP_MAP_LINE_1214 3-0 02:08] NOW 는 동사 그대로 · 이름 «식순»
  add('좌석 · 음료 정하기', 9); add('식전 영상 보내기', 7); add('축가 반주 음원 올리기', 3);
  C.sort((a, b) => a.l - b.l); const near = C[0];
  if (near && near.l <= 7) ok(`⑥ ${tag} NOW = 7일 안 마감 «${near.nm}» + 날짜만 «${md(plus(wed, -near.n))}»`, R.lb === '지금 할 일' && ((R.head === near.nm && R.sub === md(plus(wed, -near.n))) || (R.head === '잔금' && /\d+월 \d+일\(.\)$/.test(R.sub))), `${R.lb} / ${R.head} / ${R.sub}`);
  else if (!R.inv && R.D <= 7) ok(`⑥ ${tag} 예식 7일 안 · 7일 안 마감 없음 → 옛 머리(이름표 NOW) [PREP_MAP_INV_LATE_1213]`, R.lb === 'NOW' && R.head !== '청첩장부터 만들어 두면 좋아요', `${R.lb} / ${R.head} / ${R.sub}`);
  else if (!R.inv) ok(`⑥ ${tag} NOW = 청첩장`, R.lb === '지금 할 일' && R.head === '청첩장부터 만들어 두면 좋아요' && R.sub === '하객께 미리 보내야 해서요.', `${R.lb} / ${R.head} / ${R.sub}`);
  if (R.lb === '지금 할 일') ok(`⑥ ${tag} «지금 할 일» 카드에 스냅 기획 꼬리 줄 없음 [PREP_MAP_B_1213]`, !R.nowSnap && !/\n/.test(R.nowFull.trim()), R.nowFull);
}
if (process.argv.includes('--dump')) console.log(JSON.stringify(OUT.map((r) => ({ D: r.D, W: r.W, lb: r.lb, head: r.head, sub: r.sub, rows: r.rows.map((x) => x.nm + '|' + x.dt + '|' + x.tl), rest: r.rest.map((x) => x.nm + '|' + x.dt + '|' + x.tl), done: r.done.map((x) => x.nm + '|' + x.tl) }))));
process.exit(fail);
