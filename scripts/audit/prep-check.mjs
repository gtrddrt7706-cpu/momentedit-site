// ★★[PREPCHK_1129 2026-11-29 준비 체크 단계 1 지시서 9장 ①] assets/prep-check.js(순수 함수) 검사 — node 만(브라우저 없음).
//   글은 빌더 원천(assets/ritual-open.js prepList)이 실제로 짓는 summary.prep 으로 만든다 — 빌더 글 꼴이 바뀌어 질문이 조용히 빠지면 빨강.
//   (a) D-60 넷 다 → 처음 묶음 Q=2(B1 · B2) · B5 는 D-30 부터   (b) D-20 늦은 계약 → D-14 묶음 Q=3   (c) D-5 → 질문 0 · B1 · B2 · B5 는 «지금 남은 것»
//   (d) D-1 → B6 만 · 체크했으면 0   (e) 같은 묶음 «아직» 뒤 → 띠에서 빠지고 줄로 · 숫자 같음   (f) 다음 묶음 → asked 비움 · 다시 묻기
//   (g) 모든 경우 카드 숫자 = 맨 위 = Q + 줄 수 = L.left   (h) 읽는 분 없음 → B1 은 «정하러 가기» 줄   (i) 두 분이 축가 → B2 없음
//   + 돌연변이(깨 보기) — 규칙을 비틀면 빨강이 되는지
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const O = require(path.join(ROOT, 'assets/ritual-open.js'));
const load = (file, name, mut) => { let src = fs.readFileSync(path.join(ROOT, file), 'utf8'); if (mut) src = mut(src); const box = { window: {} }; vm.runInNewContext(src, box); return box.window[name]; };
const SL = load('assets/send-list.js', 'SendList');

let fail = 0, n = 0;
const ok = (c, m, d) => { n++; if (!c) { fail++; console.log('FAIL ' + m + (d ? ' → ' + d : '')); } };
const WED = '2027-04-29', add = (d) => SL._addDays(WED, -d);
const S0 = (x) => Object.assign({ on: { declare: 1, song: 1, candle: 1, ring: 1 }, declTitle: 'bdad', songWho: 'gfr', candleWho: 'mothers', mkc: {} }, x || {});
const mk = (PC, S, dd, raw, store) => {
  const sm = { prep: O.prepList(S) };
  const L = SL.build({ S, summary: sm, wed: WED, today: add(dd) });
  const P = PC.plan({ L, prep: sm.prep, wed: WED, today: add(dd), raw: raw === undefined ? null : raw, store: store !== false });
  return { L, P };
};
const codes = (P) => P.Q.map((q) => q.code).join(',');
const same = (L, P) => P.left === L.left && P.Q.length + P.rowsLeft === L.left && (L.left ? P.sub.indexOf('남은 것 ' + L.left + '개') === 0 : true);

function run(PC, tag) {
  const out = [];
  const t = (c, m, d) => out.push([c, m, d]);
  // 빌더 글 꼴 — 넷 다 질문으로 읽혀야 한다
  { const { P } = mk(PC, S0(), 60); const names = P.qs.map((q) => q.code + ':' + (q.q || q.setup)).join(' | ');
    t(P.qs.length === 4 && P.qs.every((q) => q.q), '빌더 글(prepList) 넷 다 질문으로 읽힌다', names);
    const b1 = P.qs.find((q) => q.code === 'B1'), b2 = P.qs.find((q) => q.code === 'B2'), b5 = P.qs.find((q) => q.code === 'B5'), b6 = P.qs.find((q) => q.code === 'B6');
    t(b1 && b1.q === '성혼 선언, 신부 아버님께 부탁드렸어요?', 'B1 질문 글', b1 && b1.q);
    t(b2 && b2.q === '축가, 신랑 친구분께 부탁드렸어요?', 'B2 질문 글', b2 && b2.q);
    t(b5 && b5.q === '양가 어머님께 화촉 순서를 말씀드렸어요?' && b5.yes === '말씀드렸어요', 'B5 부모님 질문 글 · 칩 «말씀드렸어요»', b5 && b5.q);
    t(b6 && b6.q === '내일 쓸 반지 두 개, 챙겨 두셨어요?' && b6.yes === '챙겼어요', 'B6 질문 글 · 칩', b6 && b6.q);
    t(b1 && b1.sub === '미리 말씀드려 두세요' && b6 && b6.sub === '', '설명 = 빌더 note(NOTE_ASK) · 없으면 빈 줄 없음', JSON.stringify([b1 && b1.sub, b6 && b6.sub])); }
  // (옛 초안 «어머님과 아버님»(parents)은 빌더가 어머님으로 읽는다 — candleWhoOf · 새 초안엔 없는 선택지)
  { const { P } = mk(PC, S0({ candleWho: 'fathers' }), 60); const b5 = P.qs.find((q) => q.code === 'B5'); t(b5 && b5.q === '양가 아버님께 화촉 순서를 말씀드렸어요?', 'B5 아버님', b5 && b5.q); }
  { const { P } = mk(PC, S0({ candleWho: 'others' }), 60); const b5 = P.qs.find((q) => q.code === 'B5'); t(b5 && b5.q === '화촉을 밝혀 주실 두 분께 부탁드렸어요?' && b5.yes === '부탁드렸어요', 'B5 다른 두 분', b5 && b5.q); }
  // (a)
  { const { L, P } = mk(PC, S0(), 60); t(P.win.n === '처음' && codes(P) === 'B1,B2', '(a) D-60 → 처음 묶음 Q=2(B1 · B2)', P.win.n + ' ' + codes(P)); t(same(L, P), '(a) 숫자 같음', JSON.stringify([L.left, P.Q.length, P.rowsLeft, P.sub])); }
  { const { P } = mk(PC, S0(), 30); t(P.win.n === 'D-30' && codes(P) === 'B1,B2,B5', '(a) B5 는 D-30 부터', codes(P)); }
  // (b)
  { const { L, P } = mk(PC, S0(), 14); t(P.win.n === 'D-14' && P.Q.length === 3, '(b) D-20 늦은 계약 → D-14 묶음 Q=3', P.win.n + ' ' + codes(P)); t(same(L, P), '(b) 숫자 같음'); }
  // (c)
  { const { L, P } = mk(PC, S0(), 5); const rk = P.rows.map((x) => x.r.k);
    t(P.Q.length === 0 && ['declare', 'song', 'candle'].every((k) => rk.indexOf(k) > -1), '(c) D-5 → 질문 0 · B1 · B2 · B5 는 «지금 남은 것»', P.win.n + ' ' + rk.join(','));
    t(same(L, P), '(c) 숫자 같음'); }
  // (d)
  { const { L, P } = mk(PC, S0(), 1); t(P.win.n === '전날' && codes(P) === 'B6', '(d) D-1 → B6 만', codes(P)); t(same(L, P), '(d) 숫자 같음'); }
  { const { L, P } = mk(PC, S0({ mkc: { 'p:ring:0': 1 } }), 1); t(P.Q.length === 0 && same(L, P), '(d) 반지 체크했으면 Q=0', codes(P)); }
  // (e)
  { const first = mk(PC, S0(), 30); const rec = PC.recAuto(PC.recAsk(first.P.rec, 'p:song:0'));
    const { L, P } = mk(PC, S0(), 30, rec);
    t(codes(P) === 'B1,B5' && P.rows.some((x) => x.r.id === 'p:song:0'), '(e) «아직» 뒤 같은 묶음 → 띠에서 빠지고 줄로', codes(P));
    t(same(L, P) && P.left === first.P.left, '(e) 숫자 같음(띠 − 1 · 줄 + 1)', JSON.stringify([first.P.Q.length, first.P.rowsLeft, P.Q.length, P.rowsLeft]));
    t(!P.isNew && !P.autoOpen, '(e) 같은 묶음 · 이미 자동으로 열지 않았어도 isNew 아님', JSON.stringify([P.isNew])); }
  // (f)
  { const rec = { b: 'D-30', asked: ['p:song:0'], auto: 1 }; const { P } = mk(PC, S0(), 14, rec);
    t(P.isNew && P.rec.asked.length === 0 && codes(P) === 'B1,B2,B5' && P.autoOpen, '(f) 다음 묶음 → asked 비움 · 다시 묻기 · 자동 열기 한 번', codes(P) + ' ' + JSON.stringify(P.rec)); }
  { const rec = { b: 'D-14', asked: [], auto: 1 }; const { P } = mk(PC, S0(), 14, rec); t(!P.autoOpen, '(f) 같은 묶음에서 자동 열기는 한 번만', String(P.autoOpen)); }
  { const { P } = mk(PC, S0(), 14, null, false); t(!P.autoOpen && P.Q.length === 3, '저장소를 못 쓰면 자동 열기 없음 · 띠는 늘 질문', String(P.autoOpen)); }
  // (g) 전 구간 · 여러 판
  { let bad = []; const vars = [S0(), S0({ candleWho: 'others' }), S0({ songBy: 'self' }), S0({ declTitle: '' }), S0({ mkc: { 'p:declare:0': 1 } }), S0({ on: { declare: 1, song: 1, candle: 1, ring: 1, bless: 1 } }), S0({ on: { ring: 1 } })];
    vars.forEach((S, vi) => { for (let dd = 90; dd >= -2; dd--) { const { L, P } = mk(PC, S, dd); if (!same(L, P)) bad.push(vi + '@' + dd + ' ' + JSON.stringify([L.left, P.Q.length, P.rowsLeft, P.sub])); } });
    t(bad.length === 0, '(g) 모든 경우 카드 숫자 = 맨 위 = Q + 줄 수 = L.left', bad.slice(0, 3).join(' | ')); }
  // (h)
  { const { P } = mk(PC, S0({ declTitle: '' }), 30); const b1 = P.qs.find((q) => q.code === 'B1');
    t(b1 && b1.setup === 'ritual:declare' && codes(P).indexOf('B1') < 0 && P.rows.some((x) => x.q && x.q.setup === 'ritual:declare'), '(h) 읽는 분 없음 → B1 은 질문이 아니고 «정하러 가기» 줄', codes(P)); }
  { const { P } = mk(PC, S0({ songWho: '' }), 30); const b2 = P.qs.find((q) => q.code === 'B2'); t(b2 && b2.setup === 'ritual:song' && codes(P).indexOf('B2') < 0, '(h) 부르는 분 없음 → B2 «정하러 가기»', codes(P)); }
  // (i)
  { const { P } = mk(PC, S0({ songBy: 'self', songSelf: 'groom' }), 30); t(!P.qs.some((q) => q.code === 'B2'), '(i) 두 분이 축가 → B2 없음', P.qs.map((q) => q.code).join(',')); }
  // 회색 줄 · 다음 마감 · 아직 한 줄
  { const { P } = mk(PC, S0(), 30); t(P.sub === '남은 것 5개 · 다음 마감 4월 15일', '회색 줄 «남은 것 n개 · 다음 마감 M월 D일»(질문 넷 + 축가 반주 · B1 · B2 · B5 = D-14 시작일이 반주 4월 26일보다 가깝다)', P.sub);
    const b2 = P.Q.find((q) => q.code === 'B2'); t(PC.laterLine(b2, P, WED) === '괜찮아요 · 4월 15일에 한 번 더 여쭤볼게요', '«아직이에요» 줄 = 다음 묻는 날', PC.laterLine(b2, P, WED)); }
  { const { P } = mk(PC, S0(), 14); const b2 = P.Q.find((q) => q.code === 'B2'); t(PC.laterLine(b2, P, WED) === '괜찮아요 · 준비 체크에 남겨 둘게요', '마지막 묻는 묶음이면 «남겨 둘게요»', PC.laterLine(b2, P, WED)); }
  { const S = S0({ on: { declare: 1, candle: 1, ring: 1 }, mkc: { 'p:declare:0': 1, 'p:candle:0': 1, 'p:ring:0': 1 } }); const { L, P } = mk(PC, S, 30);
    t(L.left === 0 && P.sub === '모두 챙기셨어요', '다 했으면 «모두 챙기셨어요»', P.sub + ' · ' + L.left); }
  // ★[PC_LATE_ORDER_1129 부장 J-1129-99 ④] D-1 — ① 마감 지남 → ② 오늘 → ③ 날짜 → ④ 없음 · 지난 질문 줄은 late · 맨 위 줄이 오늘이면 «오늘 마감 n개»
  { const { P } = mk(PC, S0(), 1); const ks = P.rows.map((x) => (x.late ? 'L' : x.today ? 'T' : x.due ? 'D' : 'N'));
    t(ks.join('') === ks.slice().sort((a, b) => 'LTDN'.indexOf(a) - 'LTDN'.indexOf(b)).join(''), '④ 차례 = 마감 지남 → 오늘 → 날짜 → 없음', ks.join(''));
    t(P.rows.filter((x) => x.q && x.q.q && ['B1', 'B2', 'B5'].indexOf(x.q.code) > -1).every((x) => x.late), '④ D-1 B1 · B2 · B5 줄은 마감 지남', JSON.stringify(P.rows.map((x) => [x.q && x.q.code, x.due, x.late])));
    t(/ · 오늘 마감 \d+개$/.test(P.sub) && P.sub.indexOf('다음 마감') < 0, '④ 가장 가까운 마감이 오늘 → «오늘 마감 n개»', P.sub); }
  { const { P } = mk(PC, S0(), 20); t(!P.rows.some((x) => x.late) && P.sub.indexOf('다음 마감') > 0, '④ D-20 은 지난 줄 없음 · «다음 마감»', P.sub); }
  return out;
}

const real = load('assets/prep-check.js', 'PrepCheck');
run(real, 'real').forEach(([c, m, d]) => ok(c, m, d));
// 깨 보기 — 규칙을 비틀면 위 검사 중 하나는 빨강이어야 한다
const MUT = [
  ['B5 를 처음부터 묻는다', (s) => s.replace("candle: ['d30', 'd14']", "candle: ['first', 'd30', 'd14']")],
  ['«아직»을 띠에서 빼지 않는다', (s) => s.replace('&& asked.indexOf(q.id) < 0', '')],
  ['띠 질문을 줄에서 빼지 않는다(두 번 셈)', (s) => s.replace('return !r.got && !inQ[r.id];', 'return !r.got;').replace('return !inQ[r.id]; }).length', 'return true; }).length')],
  ['새 묶음에 asked 를 비우지 않는다', (s) => s.replace("if (!r || r.b !== cur.n) return { b: cur.n, asked: [], auto: 0, isNew: true, ok: !!r };", "if (!r) return { b: cur.n, asked: [], auto: 0, isNew: true, ok: false };")],
  ['읽는 분 없음도 질문으로', (s) => s.replace("if (w === SETUP.declare) return { id: r.id, k: k, code: 'B1', setup: 'ritual:declare', row: r };", '')],
  ['지난 줄에 «마감 지남»을 안 붙인다', (s) => s.replace('late: !!(d && today && d < today)', 'late: false')],
  ['오늘 마감을 «다음 마감»으로', (s) => s.replace("(nToday ? ' · 오늘 마감 ' + nToday + '개' : nd ?", "(nd ?")],
  ['«분» 덧붙이기를 뺀다', (s) => s.replace("var who = /분$/.test(m[1]) ? m[1] : m[1] + '분';", 'var who = m[1];')],
];
MUT.forEach(([name, f]) => { let PC; try { PC = load('assets/prep-check.js', 'PrepCheck', f); } catch (e) { return; } const red = run(PC, name).some(([c]) => !c); ok(red, '깨 보기 «' + name + '» → 빨강이어야 한다'); });

if (fail) { console.log('━━ prep-check FAIL ' + fail + ' / ' + n); process.exit(1); }
console.log('━━ prep-check OK — ' + n + '항목 · 묶음 · 질문 넷 · 한 숫자 · 기기 기록 · 깨 보기 ' + MUT.length + ' [PREPCHK_1129]');
