/* ★★[PREPCHK_1129 2026-11-29 부장 지시 · 준비 체크 단계 1 지시서] «준비할 것» → «준비 체크» — 시기 묶음 · 질문 넷 · 셈 · 회색 한 줄의 원천.
   순수 함수만 둔다(DOM · 저장 · 서버 호출 없음). SendList.build 가 만든 목록(L)을 읽고, 그 위에 «이번 묶음에 여쭐 것»을 얹는다.
   ★질문은 이미 있는 체크 칸(S.mkc) 넷만 다룬다 — B1 성혼 선언 p:declare:0 · B2 축가 p:song:0 · B5 화촉 p:candle:0 · B6 반지 p:ring:0. 새 서버 저장 없음.
   ★«누가»는 빌더가 지어 둔 summary.prep 의 what 글에서 읽는다(지시서 3장 (가)) — 마이페이지는 ritual-open.js 를 싣지 않는다.
     글 꼴이 바뀌면 질문이 빠지고 «지금 남은 것» 줄로 남는다(틀린 이름으로 묻지 않는다) · scripts/audit/prep-check.mjs 가 빌더 글과 대조한다.
   ★한 숫자 규칙: 카드 회색 줄 = 정리 맨 위 = 띠 Q + 남은 줄 = L.left. */
(function (root) {
  'use strict';
  /* 시기 묶음 — 예식까지 남은 날(dd) · 한국 날짜는 부르는 쪽이 넣는다(_prhToday) */
  var WINS = [
    { k: 'first', n: '처음', min: 31, max: Infinity },
    { k: 'd30', n: 'D-30', min: 15, max: 30 },
    { k: 'd14', n: 'D-14', min: 8, max: 14 },
    { k: 'd7', n: 'D-7', min: 4, max: 7 },
    { k: 'd3', n: 'D-3', min: 2, max: 3 },
    { k: 'eve', n: '전날', min: 1, max: 1 },
    { k: 'day', n: '당일', min: -Infinity, max: 0 }
  ];
  var ORDER = WINS.map(function (w) { return w.k; });
  /* 질문 넷 — 묻는 묶음 · 마지막으로 묻는 날(예식 며칠 전 · 회색 줄 «다음 마감») */
  var ASK = { declare: ['first', 'd30', 'd14'], song: ['first', 'd30', 'd14'], candle: ['d30', 'd14'], ring: ['eve'] };
  var LAST = { declare: 14, song: 14, candle: 14, ring: 1 };
  var CODE = { declare: 'B1', song: 'B2', candle: 'B5', ring: 'B6' };
  var SETUP = { declare: '성혼 선언문 읽어 주실 분 정하기', song: '축가 부르실 분 정하기' };   // 빌더 prepOf 의 «정하기» 글 그대로

  function ymdOf(v) { var m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[1] + '-' + m[2] + '-' + m[3] : ''; }
  function addDays(ymd, n) { var m = String(ymd || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) return ''; var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + n)); return d.toISOString().slice(0, 10); }
  function diffDays(a, b) { var x = Date.parse(a + 'T00:00:00Z'), y = Date.parse(b + 'T00:00:00Z'); return (isNaN(x) || isNaN(y)) ? null : Math.round((x - y) / 864e5); }
  function md(ymd) { var m = String(ymd || '').match(/^\d{4}-(\d{2})-(\d{2})$/); return m ? (+m[1]) + '월 ' + (+m[2]) + '일' : ''; }

  /* 지금 묶음 — 예식일 · 오늘을 모르면 null(질문 없음 · 정리 화면만) */
  function winOf(wed, today) {
    wed = ymdOf(wed); today = ymdOf(today); if (!wed || !today) return null;
    var dd = diffDays(wed, today); if (dd == null) return null;
    for (var i = 0; i < WINS.length; i++) if (dd >= WINS[i].min && dd <= WINS[i].max) return { k: WINS[i].k, n: WINS[i].n, dd: dd, i: i };
    return null;
  }
  /* 묶음이 시작하는 날(예식 − max) · 처음은 시작일이 없다 */
  function winStart(k, wed) { var w = WINS[ORDER.indexOf(k)]; return (w && isFinite(w.max)) ? addDays(ymdOf(wed), -w.max) : ''; }
  /* 이 항목을 다음에 묻는 날 — 지금 묶음 뒤에 오는 그 항목의 묻는 묶음 시작일(없으면 '') */
  function nextAskOf(k, cur, wed) {
    var a = ASK[k] || [], ci = cur ? ORDER.indexOf(cur) : -1;
    for (var i = 0; i < a.length; i++) if (ORDER.indexOf(a[i]) > ci) return winStart(a[i], wed);
    return '';
  }

  /* summary.prep 의 note(설명 한 줄) — SendList 와 같은 순번(j) */
  function noteOf(prep, id) {
    var jOf = {}, out = '';
    (Array.isArray(prep) ? prep : []).forEach(function (q) {
      if (!q || !q.k) return; var j = jOf[q.k] = (jOf[q.k] == null ? 0 : jOf[q.k] + 1);
      if ('p:' + q.k + ':' + j === id) out = String(q.note || '');
    });
    return out;
  }

  /* 두 분이 준비할 것 한 줄(SendList two) → 질문 하나 · 질문이 아니면 null · 읽는 분 · 부르는 분이 없으면 {setup} */
  function qOf(r, prep) {
    if (!r || !r.id) return null;
    var k = r.k, w = String(r.what || ''), m;
    if (!CODE[k] || r.id !== 'p:' + k + ':0') return null;
    var base = { id: r.id, mk: r.mk || r.id, k: k, code: CODE[k], got: !!r.got, row: r, sub: noteOf(prep, r.id) };
    if (k === 'declare') {
      if (w === SETUP.declare) return { id: r.id, k: k, code: 'B1', setup: 'ritual:declare', row: r };
      m = w.match(/^성혼 선언문 낭독 · (.+)께 부탁드리기$/); if (!m) return null;
      return assign(base, { q: '성혼 선언, ' + m[1] + '께 부탁드렸어요?', yes: '부탁드렸어요', what: '성혼 선언 · ' + m[1] + '께 부탁드렸어요', label: '성혼 선언 · ' + m[1] });
    }
    if (k === 'song') {
      if (w === SETUP.song) return { id: r.id, k: k, code: 'B2', setup: 'ritual:song', row: r };
      m = w.match(/^(.+)께 축가 부탁드리기$/); if (!m) return null;
      var who = /분$/.test(m[1]) ? m[1] : m[1] + '분';   // «신랑 친구» → «신랑 친구분» · «부르실 분»은 그대로
      return assign(base, { q: '축가, ' + who + '께 부탁드렸어요?', yes: '부탁드렸어요', what: '축가 · ' + who + '께 부탁드렸어요', label: '축가 · ' + who });
    }
    if (k === 'candle') {
      if (r.who === 'parents') {
        m = w.match(/^화촉 · (.+?)께서 /); if (!m) return null;
        return assign(base, { q: m[1] + '께 화촉 순서를 말씀드렸어요?', yes: '말씀드렸어요', what: '화촉 · ' + m[1] + '께 말씀드렸어요', label: '화촉 · ' + m[1] });
      }
      if (w !== '화촉을 밝혀 주실 두 분께 부탁드리기') return null;
      return assign(base, { q: '화촉을 밝혀 주실 두 분께 부탁드렸어요?', yes: '부탁드렸어요', what: '화촉 · 두 분께 부탁드렸어요', label: '화촉 · 밝혀 주실 두 분' });
    }
    if (k === 'ring') {
      if (!/^반지 두 개/.test(w)) return null;
      return assign(base, { q: '내일 쓸 반지 두 개, 챙겨 두셨어요?', yes: '챙겼어요', what: '반지 두 개 챙겼어요', label: '반지 두 개' });
    }
    return null;
  }
  function assign(a, b) { for (var x in b) if (Object.prototype.hasOwnProperty.call(b, x)) a[x] = b[x]; a.later = '아직이에요'; return a; }

  /* 기기 기록 정리 — 묶음이 바뀌었으면 새 묶음(asked 비움 · auto 지움) */
  function recOf(raw, cur) {
    var r = (raw && typeof raw === 'object') ? raw : null;
    if (!cur) return { b: '', asked: [], auto: 0, isNew: false, ok: !!r };
    if (!r || r.b !== cur.n) return { b: cur.n, asked: [], auto: 0, isNew: true, ok: !!r };
    return { b: r.b, asked: Array.isArray(r.asked) ? r.asked.slice() : [], auto: r.auto ? 1 : 0, isNew: false, ok: true };
  }

  /* 한 판 — L(SendList.build) · prep(summary.prep) · wed · today · raw(이 기기 기록 · 저장소를 못 쓰면 null) · store(저장소를 쓸 수 있나)
     돌려주는 것: Q(이번 묶음 띠 질문) · rows(지금 남은 것 · 띠 밖) · done(챙긴 것) · qs(질문 전부) · left · sub · nextDue · nextAsk */
  function plan(o) {
    o = o || {};
    var L = o.L || { send: [], two: [], opt: [], left: 0, nextDue: '' }, wed = ymdOf(o.wed), today = ymdOf(o.today);
    var cur = winOf(wed, today), store = o.store !== false, rec = recOf(store ? o.raw : null, cur);
    var asked = store ? rec.asked : [];   // 저장소를 못 쓰면 띠가 늘 질문을 보인다(지시서 5장)
    var qs = [], byId = {};
    (L.two || []).forEach(function (r) { var q = qOf(r, o.prep); if (q) { qs.push(q); byId[r.id] = q; } });
    var ask = function (q) { return !q.setup && !q.got && cur && (ASK[q.k] || []).indexOf(cur.k) > -1; };
    var Q = qs.filter(function (q) { return ask(q) && asked.indexOf(q.id) < 0; });
    Q.sort(function (a, b) { return a.code < b.code ? -1 : a.code > b.code ? 1 : 0; });   // 묻는 차례 = B1 · B2 · B5 · B6(지시서 4장 표)
    var inQ = {}; Q.forEach(function (q) { inQ[q.id] = 1; });
    /* 지금 남은 것 — 체크 안 한 준비할 것 중 띠에 없는 것 · 마감이 가까운 것부터(질문의 마지막 묻는 날 · 없으면 뒤) */
    var lastOf = function (r) { var q = byId[r.id]; return (q && !q.setup && wed) ? addDays(wed, -LAST[q.k]) : ''; };
    /* ★[PC_LATE_ORDER_1129 부장 J-1129-99 ④] 차례 = ① 마감 지남(알약 «마감 지남» · 축가 반주 줄과 같은 말) → ② 오늘(«오늘까지») → ③ 날짜 가까운 순 → ④ 날짜 없음.
         종전엔 날짜만 견줘 지난 줄이 날짜 없이 맨 위에 서고, 오늘 마감 줄이 그 아래로 밀렸다(D-1 실측) */
    var rows = (L.two || []).filter(function (r) { return !r.got && !inQ[r.id]; }).map(function (r, i) { var d = lastOf(r); return { r: r, q: byId[r.id] || null, due: d, late: !!(d && today && d < today), today: !!(d && today && d === today), i: i }; });
    var rank = function (x) { return x.late ? 0 : x.today ? 1 : x.due ? 2 : 3; };
    rows.sort(function (a, b) { var ra = rank(a), rb = rank(b); if (ra !== rb) return ra - rb; var x = a.due || '9999', y = b.due || '9999'; return x < y ? -1 : x > y ? 1 : a.i - b.i; });
    var done = (L.two || []).filter(function (r) { return r.got; }).map(function (r) { return { r: r, q: byId[r.id] || null }; });
    /* 셈 — L.left 그대로 · 띠 Q 는 그 안에 든다 */
    var pend = (L.send || []).concat(L.two || []).filter(function (r) { return r.req && !r.got && !r.closed && r.status !== 'part'; });
    var rowsLeft = pend.filter(function (r) { return !inQ[r.id]; }).length;
    /* 다음 마감 — 보낼 것 nextDue 와 아직 안 한 질문의 마지막 묻는 날(오늘 이후) 중 가까운 것 */
    var nd = L.nextDue || '';
    qs.forEach(function (q) { if (q.setup || q.got || !wed) return; var d = addDays(wed, -LAST[q.k]); if (today && d < today) return; if (!nd || d < nd) nd = d; });
    /* 다음 확인 — 지금 묶음 뒤 아직 안 한 질문을 다시 묻는 날 */
    var na = ''; qs.forEach(function (q) { if (q.setup || q.got || !wed) return; var d = nextAskOf(q.k, cur ? cur.k : '', wed); if (d && (!today || d > today) && (!na || d < na)) na = d; });
    var left = L.left || 0;
    /* ★[PC_BAND_DUE 2026-11-30 J-1129-198 디자인 R1 #21] «지금 확인할 것» 띠의 마감 — 띠에 든 질문 중 마지막으로 묻는 날이 가장 가까운 것(오늘 이후 · 지난 것은 뺀다).
         맨 위 «다음 마감 M월 D일»이 질문에서 왔으면 창 안 어느 항목에도 그 날짜가 안 보였다 · 띠가 그 날을 말한다 */
    var qDue = ''; Q.forEach(function (q) { if (q.setup || !wed) return; var d = addDays(wed, -LAST[q.k]); if (!d || (today && d < today)) return; if (!qDue || d < qDue) qDue = d; });
    /* [PC_LATE_ORDER_1129 ④] 가장 가까운 마감이 오늘이면 «다음 마감 M월 D일» 대신 «오늘 마감 n개»(보낼 것 + 질문 중 오늘이 마감인 것) */
    var nToday = 0;
    if (nd && today && nd === today) {
      (L.send || []).forEach(function (r) { if (r.req && !r.got && !r.closed && r.dueYmd === today) nToday++; });
      qs.forEach(function (q) { if (!q.setup && !q.got && wed && addDays(wed, -LAST[q.k]) === today) nToday++; });
    }
    var sub = left ? ('남은 것 ' + left + '개' + (nToday ? ' · 오늘 마감 ' + nToday + '개' : nd ? ' · 다음 마감 ' + md(nd) : '')) : (na ? '다음 확인은 ' + md(na) : '모두 챙기셨어요');
    return { win: cur, rec: rec, store: store, Q: Q, qs: qs, rows: rows, done: done, left: left, rowsLeft: rowsLeft, nextDue: nd, nextAsk: na, qDue: qDue, sub: sub,
      isNew: !!(store && rec.isNew), autoOpen: !!(store && !rec.auto && Q.length > 0) };   // 자동 열기는 저장소를 쓰는 기기에서 그 묶음 첫 «열기» 한 번
  }
  /* 카드 줄 · 정리 화면 맨 위 회색 한 줄 — 늘 plan().sub 한 곳 */
  function subOf(P) { return P ? P.sub : ''; }
  /* «아직이에요» 뒤 한 줄 — 다음 묻는 날이 있으면 그날 · 없으면 남겨 둔다 */
  function laterLine(q, P, wed) { var d = nextAskOf(q.k, P && P.win ? P.win.k : '', wed); return d ? '괜찮아요 · ' + md(d) + '에 한 번 더 여쭤볼게요' : '괜찮아요 · 준비 체크에 남겨 둘게요'; }
  /* 기기 기록 — «아직이에요»를 넣은 판 · 자동 열기를 한 판 */
  function recAsk(rec, id) { var r = { b: rec.b, asked: (rec.asked || []).slice(), auto: rec.auto ? 1 : 0 }; if (r.asked.indexOf(id) < 0) r.asked.push(id); return r; }
  function recUnask(rec, id) { var r = { b: rec.b, asked: (rec.asked || []).filter(function (x) { return x !== id; }), auto: rec.auto ? 1 : 0 }; return r; }
  function recAuto(rec) { return { b: rec.b, asked: (rec.asked || []).slice(), auto: 1 }; }

  var API = { WINS: WINS, ASK: ASK, LAST: LAST, CODE: CODE, SETUP: SETUP, winOf: winOf, winStart: winStart, nextAskOf: nextAskOf, qOf: qOf, recOf: recOf, plan: plan, subOf: subOf, laterLine: laterLine, recAsk: recAsk, recUnask: recUnask, recAuto: recAuto, md: md, _addDays: addDays };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.PrepCheck = API;
})(typeof window !== 'undefined' ? window : this);
