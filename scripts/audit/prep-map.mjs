// ★★[PREP_MAP_1213 2026-12-13 대표님 승인 · J-1213-03 «준비 지도»] 마이페이지 «예식 준비» 목록 날짜 줄 · NOW «지금 할 일» — 실제 화면(390 · 1280)으로 잰다.
//   ① 목록: 마감 순(청첩장 맨 위) · 줄마다 «M월 D일(요)까지 · D-n» · 마감 당일 «오늘까지» · 지나면 «지났어요 · 스튜디오에 문의해 주세요»
//      식전 영상이 지나면 «영상 없이 진행돼요 · 바꾸시려면 스튜디오에 문의해 주세요» · 예식 후 식사 · 가족 · 친구 스냅은 날짜 대신 정해진 한 줄
//   ② 경계 날: 식순 순서(D-14) D-15/14/13 · 좌석 · 음료(D-9) D-10/9/8 · 영상(D-7) D-8/7/6 · 축가 반주(D-3) D-4/3/2
//   ③ NOW: 7일 안 마감 → 그것 · 청첩장 남음 → «청첩장부터 만들어 두면 좋아요» · 그 밖 가장 가까운 마감 · 이름표 «지금 할 일»
//   ④ 가로 넘침 0 · 쪽 오류 0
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
ok('글: 지난 줄 문구', MP.indexOf("var PM_PAST='지났어요 · 스튜디오에 문의해 주세요';") > -1);
ok('글: 청첩장 안심 말', MP.indexOf("_pmC('예식 끝날 때까지 몇 번이든 고칠 수 있어요.')") > -1);
ok('글: 식순 안심 말', MP.indexOf("까지는 몇 번이든 고칠 수 있어요.')+_pmC('그 뒤엔 스튜디오와 상의해 가능한 만큼 바꿔 드려요.')") > -1);
ok('글: NOW 청첩장', MP.indexOf("head = '청첩장부터 만들어 두면 좋아요'; sub = '하객께 미리 보내야 해서요.';") > -1);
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
const dueOf = (wed, n, D) => { const l = D - n; return l < 0 ? '지났어요 · 스튜디오에 문의해 주세요' : l === 0 ? '오늘까지' : md(plus(wed, -n)) + '까지 · D-' + l; };
let CUR = null;
function setWorld(c) {
  world(Object.assign({}, BASE, { 예식일: c.wed }), { 상태: '확정', 입금확인: '확인', 선택날짜: c.wed, 선택시간: '14:00', 토큰: 'BT1' });
  const ref = G.findCustomerByCode('ME-TEST'); G.resolveSession = () => ({ ok: true, row: ref });
  const d = G.handleGetMyState({ token: 't' });
  G.handleSaveProductionTrack({ token: 't', track: 'ritual', draft: c.mid ? RIT_MID : RIT, done: false, rev: (d.production.trackRevs || {}).ritual || d.production.rev });
}
function patch(out, c) { const p = out && out.production; if (!p) return out;
  p.prevideo = { up: true, kind: 'pre', st: '', d: null, consent: true, conf: null, due: plus(c.wed, -7), wed: c.wed };
  p.midvideo = c.mid ? { up: true, kind: 'mid', st: '', d: null, consent: true, conf: null, on: true, len: 4, due: plus(c.wed, -7), wed: c.wed } : { up: true, kind: 'mid', st: '', on: false, len: 0, due: plus(c.wed, -7), wed: c.wed };
  if (c.pvDone) p.prevideo.st = 'done';
  if (c.inv) { p.tracks = Object.assign({}, p.tracks, { invitation: '완료' }); p.invitation = Object.assign({}, p.invitation, { status: '완료' }); }
  return out; }
const CASES = [];
for (const D of [150, 90, 20, 8, 5, 1]) CASES.push({ D, inv: false, shot: true });
CASES.push({ D: 2, inv: false });   // [PREP_MAP_INV_LATE_1213] 마감이 다 지난 예식 이틀 전
CASES.push({ D: 5, inv: true, mid: true, pvDone: true, tag: 'midpast' });   // [PREP_MAP_MID_PAST_1213] 식전 확정 · 식중 지남 → 묶음 머리 «지났어요 …»
CASES.push({ D: 10, inv: true, mid: true, pvDone: true, tag: 'midopen' });   // 짝: 식중 기한 전 → 날짜 줄
for (const D of [15, 14, 13, 10, 9, 8, 7, 6, 4, 3, 2]) CASES.push({ D, inv: true });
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
      const rows = []; if (list) for (const e of list.children) { if (e.classList.contains('trk-sep')) break; if (e.classList.contains('trk')) { const nm = e.querySelector('.trk-nm'); rows.push({ nm: nm ? [...nm.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim() : '', sub: '' }); } else if (e.classList.contains('trk-sub') && rows.length) rows[rows.length - 1].sub = [...e.querySelectorAll('.pm-ln')].map(t).join(' / '); }
      const lb = document.querySelector('.now .now-label');
      return { rows, lb: t(lb), head: t(document.getElementById('mp_nowHead')), sub: t((document.getElementById('mp_nowSub') || document).querySelector('.ln-bal') || document.getElementById('mp_nowSub')).replace(/\u2060/g, ''), over: document.documentElement.scrollWidth - document.documentElement.clientWidth, seatHint: /좌석·음료 먼저 하기|좌석·음료를 먼저 마치면|지금 결제하셔도 돼요\. 인원이 늘어도/.test(document.body.innerText), balCard: /잔금 · [0-9,]+원/.test(document.body.innerText), mrHub: (() => { try { const L = _prhList(window._mpStateD.production, false), r = ((L && L.send) || []).find((x) => x.id === 'mr'); return r ? { dw: r.dueWord, act: _prhAct(r) } : null; } catch (e) { return { err: e.message }; } })(), nowFull: ((document.getElementById('mp_nowSub') || {}).textContent || '').replace(/\u2060/g, '').replace(/\u00a0/g, ' '), nowSnap: /스냅 기획/.test((document.getElementById('mp_nowSub') || {}).textContent || ''), seatDoneHint: (() => { try { const d = window._mpStateD, pr = d && d.production; if (!pr || typeof _finalGateHtml !== 'function') return 'none'; const keep = pr.tracks; pr.tracks = Object.assign({}, keep, { seat: '완료' }); const h = _finalGateHtml(false); pr.tracks = keep; return /좌석·음료 먼저 하기/.test(h) && /지금 결제하셔도 돼요/.test(h); } catch (e) { return 'err ' + e.message; } })() };
    });
    R.D = c.D; R.W = W; R.inv = c.inv; R.tag = c.tag || ''; R.errs = errs; OUT.push(R);
    if (SHOTS && c.shot) { fs.mkdirSync(SHOTS, { recursive: true });
      await page.evaluate(() => { const s = document.createElement('style'); s.textContent = 'body,section,.reveal{opacity:1!important;content-visibility:visible!important}'; document.head.appendChild(s); const n = document.querySelector('.now'); if (n) n.scrollIntoView({ block: 'start' }); });
      const el = await page.$('#mp_production'); const now = await page.$('.now');
      if (now) await now.screenshot({ path: path.join(SHOTS, `now-D${c.D}-${W}.png`) });
      if (el) await el.screenshot({ path: path.join(SHOTS, `list-D${c.D}-${W}.png`) }); }
    await ctx.close();
  }
} finally { await b.close(); srv.kill(); }
const at = (D, W = 390) => OUT.find((r) => r.D === D && r.W === W && (D >= 20 || D === 8 || D === 5 || D === 1 ? true : true));
const row = (R, nm) => (R.rows.find((x) => x.nm.indexOf(nm) === 0) || {}).sub;
for (const R of OUT) {
  if (R.D === 8 && !R.inv && !R.tag) ok(`B D-8 ${R.W} NOW 꼬리 줄 «스냅 기획(작가와 촬영 계획)은 …» [PREP_MAP_SNAP_WORD_1213]`, /스냅 기획\(작가와 촬영 계획\)은 \d+월 \d+일\(.\)까지 (고르실 수 있어요|골라 주세요)\./.test(R.nowFull) && !/스냅 기획은/.test(R.nowFull), R.nowFull);
  if (!R.tag && R.mrHub && R.D < 3) ok(`A D-${R.D} ${R.W} 준비 체크 반주 칸 = «지났어요 · 스튜디오에 문의해 주세요» · 올리기 단추 0 [PREP_MAP_MR_PAST_1213]`, R.mrHub.dw === '지났어요 · 스튜디오에 문의해 주세요' && R.mrHub.act === '', JSON.stringify(R.mrHub));
  if (!R.tag && R.mrHub && R.D >= 3 && R.D <= 5) ok(`A D-${R.D} ${R.W} 반주 마감 전 · 당일은 올리기 단추 그대로(짝)`, R.mrHub.act === '파일 올리기', JSON.stringify(R.mrHub));
  if (R.tag === 'midpast') { ok(`② D-5 식중 영상 지남(식전 확정) → 상영 영상 «지났어요 · 스튜디오에 문의해 주세요» [PREP_MAP_MID_PAST_1213]`, row(R, '상영 영상') === '지났어요 · 스튜디오에 문의해 주세요', row(R, '상영 영상')); continue; }
  if (R.tag === 'midopen') { ok(`② D-10 식중 영상 기한 전 → 상영 영상 날짜 줄(짝)`, row(R, '상영 영상') === dueOf(plus(today, 10), 7, 10), row(R, '상영 영상')); continue; }
  if (R.D <= 1) ok(`③ D-${R.D} ${R.W} 내일 · 오늘은 옛 머리 그대로(이름표 NOW)`, R.lb === 'NOW' && R.head === '내일 뵈어요', `${R.lb} / ${R.head} / ${R.sub}`);
  const tag = `D-${R.D} ${R.W}`;
  ok(`④ ${tag} 가로 넘침 0 · 쪽 오류 0`, R.over <= 0 && !R.errs.length, R.over + ' ' + R.errs.join(' | '));
  ok(`① ${tag} 청첩장 맨 위`, (R.rows[0] || {}).nm === '청첩장', JSON.stringify(R.rows.map((x) => x.nm)));
  const nms = R.rows.map((x) => x.nm), ix = (n) => nms.indexOf(n);
  ok(`① ${tag} 마감 순(식순 › 좌석 · 음료 › 상영 영상 › 축가 반주 음원 › 예식 후 식사 › 가족 · 친구 스냅)`, ix('식순') > 0 && ix('식순') < ix('좌석 · 음료') && ix('좌석 · 음료') < ix('상영 영상') && ix('상영 영상') < ix('축가 반주 음원') && ix('축가 반주 음원') < ix('예식 후 식사') && ix('예식 후 식사') < ix('가족 · 친구 스냅'), JSON.stringify(nms));
  ok(`① ${tag} 예식 후 식사 · 스냅 한 줄`, row(R, '예식 후 식사') === '식당 예약 마감은 식당 안내를 따라요' && row(R, '가족 · 친구 스냅') === '단체 사진 구도 · 언제든 고르셔도 돼요', row(R, '예식 후 식사') + ' / ' + row(R, '가족 · 친구 스냅'));
  const wed = plus(today, R.D);
  if (R.D < 9) ok(`① ${tag} 좌석 · 음료 마감 뒤 잔금 카드에 «좌석·음료 먼저» 줄 · «지금 결제하셔도» 줄 · 단추 없음 [PREP_MAP_SEAT_PAST_1213]`, !R.seatHint && (R.D !== 8 || R.balCard), 'seatHint=' + R.seatHint + ' balCard=' + R.balCard);   // D-8 은 잔금 카드가 떠 있는 때(3-0 19:28) — 빈 화면에서 통과하지 않게
  if (R.D === 8) ok(`① ${tag} 좌석 · 음료를 이미 마친 분은 잔금 카드 안내 그대로(깨 보기 짝 · 같은 화면에서 좌석만 완료로)`, R.seatDoneHint === true, String(R.seatDoneHint));
  ok(`② ${tag} 좌석 · 음료 날짜 줄`, row(R, '좌석 · 음료') === dueOf(wed, 9, R.D), row(R, '좌석 · 음료'));
  ok(`② ${tag} 축가 반주 음원 날짜 줄`, row(R, '축가 반주 음원') === dueOf(wed, 3, R.D), row(R, '축가 반주 음원'));
  const pv = R.D - 7 < 0 ? '영상 없이 진행돼요 · 바꾸시려면 스튜디오에 문의해 주세요' : dueOf(wed, 7, R.D);
  ok(`② ${tag} 상영 영상 날짜 줄`, row(R, '상영 영상') === pv, row(R, '상영 영상'));
  const rit = R.D >= 14 ? '순서 ' + dueOf(wed, 14, R.D) : R.D >= 7 ? '글 ' + dueOf(wed, 7, R.D) : '지났어요 · 스튜디오에 문의해 주세요';
  ok(`② ${tag} 식순 날짜 줄`, row(R, '식순') === rit, row(R, '식순'));
  // ③ NOW — 후보(남은 날 0 이상): 식순(순서 D-14 · 지나면 글 D-7) · 좌석 D-9 · 영상 D-7 · 반주 D-3 (잔금은 서버 상태에 따름 · 아래는 준비 줄만 본다)
  const C = []; const add = (nm, n) => { if (R.D - n >= 0) C.push({ nm, l: R.D - n, n }); };
  if (R.D >= 14) add('식순 순서 정하기', 14); else add('식순 글 보내기', 7);
  add('좌석 · 음료 정하기', 9); add('식전 영상 보내기', 7); add('축가 반주 음원 보내기', 3);
  C.sort((a, b) => a.l - b.l); const near = C[0];
  if (near && near.l <= 7) ok(`③ ${tag} NOW = 7일 안 마감 «${near.nm}»`, R.lb === '지금 할 일' && (R.head === near.nm || (R.head === '잔금' && /D-|오늘/.test(R.sub))) && (R.head !== near.nm || R.sub === dueOf(wed, near.n, R.D).replace('지났어요 · 스튜디오에 문의해 주세요', '지났어요')), `${R.lb} / ${R.head} / ${R.sub}`);
  else if (!R.inv && R.D <= 7 && R.D > 1) ok(`③ ${tag} 예식 7일 안 · 7일 안 마감 없음 → «청첩장부터» 아님 · 옛 머리(이름표 NOW) [PREP_MAP_INV_LATE_1213]`, R.lb === 'NOW' && R.head !== '청첩장부터 만들어 두면 좋아요', `${R.lb} / ${R.head} / ${R.sub}`);
  else if (!R.inv && R.D > 1) ok(`③ ${tag} NOW = 청첩장`, R.lb === '지금 할 일' && R.head === '청첩장부터 만들어 두면 좋아요' && R.sub === '하객께 미리 보내야 해서요.', `${R.lb} / ${R.head} / ${R.sub}`);
}
console.log(JSON.stringify(OUT.map((r) => ({ D: r.D, W: r.W, lb: r.lb, head: r.head, sub: r.sub, rows: r.rows })), null, 0).slice(0, 200000));
process.exit(fail);
