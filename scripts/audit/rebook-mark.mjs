// [REBOOK_MARK_1130] 관리자 취소 창 «마이페이지에서 다시 예약 허용» 체크 → REBOOK_OK_<코드> 세움 · 안 하면 지움 · 스위치 꺼짐이면 손대지 않음.
//   진짜 admin.gs · consultation-booking.gs 함수를 _gasworld 샌드박스에서 부르고, admin.html 취소 창은 함수 글을 떼어 목 위에서 돌린다.
//   사용: node scripts/audit/rebook-mark.mjs  (MUT=always 로 깨 보기 · 꺼짐에도 세우게)
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
import { openWorld } from './_gasworld.mjs';
let fail = 0; const ok = (c, l, d) => { if (c) console.log('  ✅ ' + l); else { fail++; console.log('  ❌ ' + l + (d ? ' — ' + d : '')); } };
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const { G, world } = openWorld(); world({}, {});
const P = G.PropertiesService.getScriptProperties();
const K = 'REBOOK_OK_ME-RB1';
if (process.env.MUT === 'always') G._rebookMark_ = (c, on) => { P.setProperty('REBOOK_OK_' + String(c).toUpperCase(), 'x'); return true; };
console.log('[REBOOK_MARK_1130]');
// ① 꺼짐: 세우지도 지우지도 않는다
G.REBOOK_ON = false; P.deleteProperty(K);
ok(G._rebookMark_('me-rb1', true) === false && !P.getProperty(K), '① 스위치 꺼짐 · 체크해도 표시 안 세움');
P.setProperty(K, '옛 표시'); G._rebookMark_('ME-RB1', false);
ok(P.getProperty(K) === '옛 표시', '② 스위치 꺼짐 · 체크 안 해도 지우지 않음(지금 그대로)');
// ③ 켜짐: 체크 = 세움(값은 시각) · 안 함 = 지움
G.REBOOK_ON = true; P.deleteProperty(K);
ok(G._rebookMark_('me-rb1', true) === true && /\d/.test(String(P.getProperty(K) || '')), '③ 켜짐 · 체크 → REBOOK_OK_<코드> = 허용 시각', String(P.getProperty(K)));
ok(G._rebookOk_('ME-RB1') === true, '④ 고객 길(_rebookOk_)이 그 표시를 읽는다');
G._rebookMark_('ME-RB1', false);
ok(!P.getProperty(K) && G._rebookOk_('ME-RB1') === false, '⑤ 켜짐 · 체크 안 함 → 지움(미리 허용 안 됨)');
// ⑥ adminCancel 이 넷째 값을 넘기고 처리 이력에 남긴다
const hist = []; let cancelled = 0;
G.getSheet = () => ({}); G.buildHeaderIndex = () => ({});
G.findRowByPersonalCode = () => ({ num: 2 });
G.row = () => ({ get: (h) => (h === '상태' ? '확정' : '') });
G.doAdminCancel = () => { cancelled++; };
G._recordHandler = (c, t) => hist.push(t);
const r1 = G.adminCancel('ME-RB1', '고객 요청', true);
ok(r1.ok && cancelled === 1 && !!P.getProperty(K) && /다시 예약 허용/.test(hist[0] || ''), '⑥ 취소 + 체크 → 표시 세움 · 이력 «다시 예약 허용»', JSON.stringify(hist));
const r2 = G.adminCancel('ME-RB1', '고객 요청');
ok(r2.ok && !P.getProperty(K) && !/다시 예약 허용/.test(hist[1] || ''), '⑦ 취소만(체크 없음) → 표시 지움 · 이력엔 사유만', JSON.stringify(hist));
// ⑧ 관리 화면 취소 창: 켜졌을 때만 체크(기본 꺼짐) · 꺼짐은 지금 창 그대로 · 넷째 값은 켜졌을 때만
const html = fs.readFileSync(path.join(ROOT, 'admin.html'), 'utf8');
const src = html.match(/function doCancel\(code,names,d\)\{[\s\S]*?\n\s*openModal\([\s\S]*?\} \}\); \}/);
ok(!!src, '⑧-0 admin.html doCancel 을 찾음');
if (src) {
  const run = (d, checked) => { const box = { m: null, a: null }; const ctx = { b: (x) => x, li: (x) => '·' + x, openModal: (o) => { box.m = o; }, runAct: (a) => { box.a = a; },
    $: (id) => (id === 'cxR' ? { value: '고객 요청' } : id === 'cxRb' ? (box.m && /id="cxRb"/.test(box.m.extra) ? { checked } : null) : null) };
    vm.createContext(ctx); vm.runInContext(src[0] + '; doCancel("ME-RB1","가 · 나", D);', Object.assign(ctx, { D: d })); box.m.onYes(); return box; };
  const off = run({ rebookOn: false }, true), on = run({ rebookOn: true }, false), onY = run({ rebookOn: true }, true);
  ok(!/cxRb/.test(off.m.extra) && off.a.length === 3, '⑧ 꺼짐 · 체크 없음 · 서버엔 지금처럼 셋만', JSON.stringify(off.a));
  ok(/<input type="checkbox" id="cxRb">/.test(on.m.extra) && !/checked/.test(on.m.extra), '⑨ 켜짐 · 체크가 보이고 기본은 꺼짐');
  ok(on.a[3] === false && onY.a[3] === true, '⑩ 켜짐 · 체크 값이 그대로 서버로', JSON.stringify([on.a, onY.a]));
  ok(/되돌릴 수 없어요/.test(on.m.text) && /자동으로 가지 않아요/.test(on.m.text), '⑪ 창의 사실 줄은 그대로(되돌릴 수 없음 · 알림 안 감)');
}
const gs = fs.readFileSync(path.join(ROOT, 'automation/admin/admin.gs'), 'utf8');
ok(/d\.rebookOn = \(typeof REBOOK_ON !== 'undefined' && REBOOK_ON === true\);/.test(gs), '⑫ adminDetail 이 rebookOn 을 준다(스위치 그대로)');
// ⑬~⑳ [REBOOK_OK_BTN_1130 J-1129-174 B] 이미 취소된 고객 «다시 예약 허용» 켜기 · 끄기(상세 단추 · adminRebookOk)
//   MUT=anystage 로 깨 보기(취소가 아닌 고객에게도 세우게) → ⑯ 이 빨강이어야 한다
if (process.env.MUT === 'anystage') G.adminRebookOk = (c, on) => { G._rebookMark_(c, on === true); return { ok: true, on: !!P.getProperty('REBOOK_OK_' + String(c).toUpperCase()) }; };
console.log('[REBOOK_OK_BTN_1130]');
const K2 = 'REBOOK_OK_ME-RB2'; let stg = '취소';
G.findCustomerByCode = () => ({ get: (h) => (h === '현재단계' ? stg : '') });
G.REBOOK_ON = false; P.deleteProperty(K2);
let r = G.adminRebookOk('me-rb2', true);
ok(r.ok === false && !P.getProperty(K2), '⑬ 스위치 꺼짐 · 허용 켜기 거절 · 표시 안 세움', JSON.stringify(r));
G.REBOOK_ON = true; hist.length = 0;
r = G.adminRebookOk('me-rb2', true);
ok(r.ok && r.on === true && !!P.getProperty(K2) && G._rebookOk_('ME-RB2') === true && /다시 예약 허용/.test(hist[0] || ''), '⑭ 켜짐 · 취소 고객 · 허용 켜기 → 표시 세움 · 고객 길이 읽음 · 이력', JSON.stringify([r, hist]));
r = G.adminRebookOk('ME-RB2', false);
ok(r.ok && r.on === false && !P.getProperty(K2) && /허용 끔/.test(hist[1] || ''), '⑮ 허용 끄기 → 표시 지움 · 이력', JSON.stringify([r, hist]));
stg = '상담확정';
r = G.adminRebookOk('ME-RB2', true);
ok(r.ok === false && !P.getProperty(K2), '⑯ 취소가 아닌 고객은 거절(표시 안 세움)', JSON.stringify(r));
ok(/adminRebookOk: adminRebookOk,/.test(gs), '⑰ adminCall 화이트리스트(FNS)에 있다');
ok(/d\.rebookOk = d\.rebookOn \?/.test(gs), '⑱ adminDetail 이 지금 허용 시각(rebookOk)을 준다 · 꺼짐이면 빈칸');
const blk = (html.match(/if\(d\.stage==='취소'\)\{\n[^\n]*\n/) || [''])[0];
ok(/if\(d\.rebookOn\)\{[^\n]*ab\('rebookOk', d\.rebookOk\?'다시 예약 허용 끄기':'다시 예약 허용 켜기'/.test(blk), '⑲ 단추는 취소 단계 블록 안 · d.rebookOn 일 때만 · 허용 중이면 «끄기»');
const fx = html.match(/function doRebookOk\(d\)\{[\s\S]*?\} \}\); \}/);
if (fx) { const box = {}; const ctx = { b: (x) => x, li: (x) => '·' + x, openModal: (o) => { box.m = o; }, runAct: (a) => { box.a = a; } }; vm.createContext(ctx);
  vm.runInContext(fx[0] + '; doRebookOk({code:"ME-RB2",names:"가 · 나",rebookOk:""}); var A1 = box; ', Object.assign(ctx, { box })); box.m.onYes(); const a1 = box.a;
  vm.runInContext('doRebookOk({code:"ME-RB2",names:"가 · 나",rebookOk:"2026-11-30 10:00"});', ctx); box.m.onYes();
  ok(a1[0] === 'adminRebookOk' && a1[2] === true && box.a[2] === false && /자동으로 가지 않아요/.test(box.m.text), '⑳ 창 «확인» → adminRebookOk(켜기/끄기) · 알림 안 감 줄', JSON.stringify([a1, box.a])); }
else ok(false, '⑳ admin.html doRebookOk 를 찾음');
console.log(fail ? `REBOOK_MARK 실패 ${fail}건` : 'REBOOK_MARK OK');
process.exit(fail ? 1 : 0);
