/* ★[FITO_1205] 우리 예식 맞추기 — 결제 뒤 마이페이지 첫 열림 · 요약 카드 · 바꾸기 (J-1205-06 · 대표님 12/05 «전부 진행»)
   명세: docs operations/plans/우리예식맞추기_명세_1205.md · 시안: 2-0 12/05 18:20(폭 390 · PC 는 가운데 한 칸 · 바깥 #F5F3EF)
   - 이 파일은 화면만 그린다. 저장 · 첫 열림 기록(firstOpenAt) · 옮겨 적기(rd.mc · 식순 · digitalOn · 청첩장 방식)는 서버(7-0) 몫이다.
   - mypage.html 의 FITO_ON(기능 스위치)이 꺼져 있으면 아무도 이 파일을 부르지 않는다. 서버가 d.fit 을 안 보내면(옛 GAS) 아무것도 그리지 않는다.
   - 질문은 한 화면에 하나 · 처음엔 아무것도 눌려 있지 않다(추천은 작은 글 «추천»만 · BOSS_WAY 1) ·
     아무것도 안 누르면 «추천대로 할게요» · 하나라도 누르면 «다음»(마지막 «다 골랐어요») · 청첩장은 추천이 없어 고르기 전엔 «다음» 흐림(aria-disabled).
   - «나중에 정할게요» = 그 질문은 저장하지 않는다(null) → 요약 «아직 안 정했어요 · 정하기».
   - 쓰지 않는 말: 작성지 · 설문 · 신청서 · 양식 · 입력 · «AI가 맞춰 드려요» (검사 scripts/audit/fit-ours.mjs) */
(function(){
  'use strict';

  var Q = [
    { id:'mc', q1:'예식 진행은', q2:'어떻게 할까요?', help:'고르신 대로 식순과 준비할 일을 맞춰 둘게요.', multi:false, opts:[
      { id:'voice', label:'모먼트 에디트 안내 목소리', sub:'차분한 목소리가 순서마다 안내해요.\n따로 준비하실 건 없어요.' },   // ★[FITO_VOICE_LINE_1213 2-0 17:58] 문장마다 줄 나누기(\n → 줄바꿈)
      { id:'friend', label:'지인 사회자와 함께', sub:'두 분 식순에 맞춘 사회 대본을 드려요. 추가 요금은 없어요.' } ] },
    { id:'order', q1:'꼭 넣고 싶은 순서를', q2:'골라 주세요', help:'여럿 고르실 수 있어요. 기본 식순에 있는 순서에 «추천»을 달아 두었어요.', multi:true, opts:[
      { id:'vow', label:'성혼 선언', sub:'기본 식순에 있어요', short:'성혼 선언' },
      { id:'candle', label:'화촉 점화', sub:'기본 식순에 있어요', short:'화촉' },
      { id:'song', label:'축가', short:'축가' },
      { id:'speech', label:'축사', short:'축사' },
      { id:'letter', label:'부모님께 드리는 편지', short:'부모님께 드리는 편지' } ] },
    { id:'live', q1:'멀리 계신 분도', q2:'화면으로 함께할까요?', help:'추가 비용은 없어요.', helpMemo:'추가 비용은 없어요. 상담 때 말씀하신 쪽에 «추천»을 달아 두었어요.', multi:false, opts:[
      { id:'yes', label:'함께해요', sub:'오시기 어려운 분도 라이브로 예식을 함께 봐요.' },
      { id:'no', label:'현장만', sub:'화면 참석 안내 없이 현장에 집중해요.' } ] },
    { id:'card', q1:'청첩장은', q2:'어떻게 전하세요?', help:'고르신 방식에 맞춰 만들고 보내는 할 일을 놓아 둘게요.', multi:false, opts:[
      { id:'mobile', label:'모바일만' },
      { id:'paper', label:'종이만' },
      { id:'both', label:'종이 + 모바일' },
      { id:'diy', label:'직접 만들기', sub:'두 분이 따로 준비하세요.' },
      { id:'none', label:'청첩장 없이' } ] }
  ];
  /* 추천 — 1번 안내 목소리 · 2번 기본 식순에 있는 것(★1-0 확인 전 임시 성혼 선언 · 화촉) · 3번 상담 메모 값(없으면 함께해요) · 4번 없음 */
  var REC_ORDER = ['vow', 'candle'];
  function recOf(qid, fit){
    if (qid === 'mc') return ['voice'];
    if (qid === 'order') return REC_ORDER.slice();
    if (qid === 'live') return [(fit && (fit.liveMemo === 'no' || fit.liveMemo === 'yes')) ? fit.liveMemo : 'yes'];
    return [];
  }
  var ROW_NAME = { mc:'예식 진행', order:'꼭 넣을 순서', live:'화면 참석', card:'청첩장' };
  var VAL_NAME = { voice:'안내 목소리', friend:'지인 사회자', yes:'함께해요', no:'현장만',
    mobile:'모바일만', paper:'종이만', both:'종이 + 모바일', diy:'직접 만들기', none:'청첩장 없이' };
  function qOf(id){ for (var i = 0; i < Q.length; i++) if (Q[i].id === id) return Q[i]; return null; }
  function optOf(q, id){ for (var i = 0; i < q.opts.length; i++) if (q.opts[i].id === id) return q.opts[i]; return null; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  function has(v){ return v != null && !(Object.prototype.toString.call(v) === '[object Array]' && !v.length); }
  function valText(qid, v){
    if (!has(v)) return '';
    if (qid === 'order'){ var q = qOf('order'), out = []; for (var i = 0; i < v.length; i++){ var o = optOf(q, v[i]); if (o) out.push(o.label); } return out.join(' · '); }
    return VAL_NAME[v] || '';
  }
  function reduceMotion(){ try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }

  /* 셋팅 줄 — 답에 따라 실제로 켜고 끈 것만(안 정한 질문은 줄 없음) + «늘» 한 줄 */
  function settingLines(a){
    var L = [];
    if (a.mc === 'voice') L.push(['안내 목소리로 흐르는 식순을 맞추는 중', '안내 목소리로 흐르는 식순을 맞췄어요']);
    if (a.mc === 'friend') L.push(['지인 사회자용 대본을 두 분 식순에 맞추는 중', '지인 사회자용 대본을 두 분 식순에 맞췄어요']);
    if (has(a.order)){
      var q = qOf('order'), nm = [];
      for (var i = 0; i < a.order.length; i++){ var o = optOf(q, a.order[i]); if (o) nm.push(o.short || o.label); }
      if (nm.length) L.push([nm.join(' · ') + ' 순서를 식순에 넣는 중', nm.join(' · ') + ' 순서를 식순에 넣었어요']);
    }
    if (a.live === 'yes') L.push(['멀리 계신 분을 위한 화면 참석을 준비하는 중', '멀리 계신 분을 위한 화면 참석을 준비했어요']);
    if (a.live === 'no') L.push(['디지털 참석 없이 현장에 집중하도록 정리하는 중', '디지털 참석 없이 현장에 집중하도록 정리했어요']);
    L.push(['예식 2주 전까지 할 일을 순서대로 놓는 중', '예식 2주 전까지 할 일을 순서대로 놓았어요']);
    return L;
  }

  /* 날짜 «12월 5일» */
  function dateKo(s){ if (!s) return ''; var d = new Date(s); if (isNaN(d.getTime())) return ''; return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; }

  var CSS = [
    '.fito{position:fixed;inset:0;z-index:9000;background:#F5F3EF;display:flex;justify-content:center;overflow:hidden}',
    '.fito-col{position:relative;width:100%;max-width:390px;height:100%;background:#FAFAF8;color:#1C1B19;font-family:"Noto Sans KR",system-ui,sans-serif;font-weight:400;word-break:keep-all;overflow-y:auto;-webkit-overflow-scrolling:touch}',
    '@media(min-width:600px){.fito-col{border-left:1px solid #DDD8D1;border-right:1px solid #DDD8D1}}',
    '.fito-sc{min-height:100%;box-sizing:border-box;display:flex;flex-direction:column;padding:56px 28px 36px}',
    '.fito-sc:focus{outline:none}',
    '.fito-top{display:flex;align-items:center;justify-content:space-between;font-size:13px;color:#5A554C;letter-spacing:.02em;line-height:1.5}',
    '.fito-bars{display:flex;gap:6px;margin-top:14px}.fito-bars i{flex:1;height:2px;background:#E4DFD6}.fito-bars i.fito-past{background:#CDBBA0}.fito-bars i.fito-now{background:#B89A75}',
    '.fito-rule{width:40px;height:1px;background:#B89A75}',
    '.fito-h{margin:28px 0 0;font-family:"Noto Serif KR",serif;font-weight:500;font-size:26px;line-height:1.45;letter-spacing:-.01em;color:#1C1B19}',
    '.fito-q .fito-h{margin-top:48px}',
    '.fito-p{margin:16px 0 0;font-size:15px;line-height:1.75;color:#5A554C}',
    '.fito-help{margin:12px 0 0;font-size:14px;line-height:1.7;color:#5A554C}',
    '.fito-opts{display:flex;flex-direction:column;gap:10px;margin-top:28px}',
    '.fito-opt{display:flex;align-items:center;gap:14px;min-height:68px;padding:14px 16px;box-sizing:border-box;border-radius:12px;background:#FFFFFF;border:1px solid #E4DFD6;font-family:inherit;text-align:left;cursor:pointer;color:#1C1B19;-webkit-tap-highlight-color:transparent}',
    '.fito-opts.many .fito-opt{min-height:54px;padding:10px 16px}',
    '.fito-opt[aria-checked="true"]{border:1.5px solid #1C1B19;padding-left:15.5px;padding-right:15.5px}',
    '.fito-mk{flex:none;width:20px;height:20px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;border-radius:50%;border:1px solid #B89A75}',
    '.fito-opts.multi .fito-mk{border-radius:5px}',
    '.fito-opt[aria-checked="true"] .fito-mk{border:0;background:#6B2A24}',
    '.fito-mk svg{display:none}.fito-opt[aria-checked="true"] .fito-mk svg{display:block}',
    '.fito-tx{flex:1;display:flex;flex-direction:column;gap:3px}',
    '.fito-lb{font-size:16px;font-weight:500;line-height:1.45;color:#1C1B19}',
    '.fito-sub{font-size:13px;line-height:1.55;color:#5A554C;word-break:keep-all;text-wrap:balance}',   // ★[FITO_SUB_BALANCE_1213 2-0 17:48] 두 줄이면 고르게 나눠 «추가 / 요금»처럼 낱말 묶음이 갈리지 않게
    '.fito-rec{flex:none;font-size:12px;line-height:1.4;color:#7A5F37;border:1px solid #B89A75;border-radius:999px;padding:3px 10px;white-space:nowrap}',
    '.fito-link{align-self:flex-start;margin-top:6px;padding:12px 4px;border:0;background:none;font-family:inherit;font-size:14px;color:#7A5F37;text-decoration:underline;text-underline-offset:3px;cursor:pointer}',
    '.fito-link.mid{align-self:center;margin-top:8px;padding:12px 8px;text-decoration:none}',
    '.fito-grow{flex:1;min-height:24px}.fito-grow2{flex:1.3;min-height:24px}',
    '.fito-foot{margin:0 0 14px;font-size:13px;line-height:1.6;color:#5A554C;text-align:center}',
    '.fito-btns{display:flex;gap:10px}',
    '.fito-btn{flex:1;height:52px;border:0;border-radius:10px;background:#1C1B19;color:#FAFAF8;font-family:inherit;font-size:16px;font-weight:500;cursor:pointer}',
    '.fito-btn[aria-disabled="true"]{background:#E4DFD6;color:#5A554C;cursor:default}',
    '.fito-back{flex:none;width:88px;height:52px;border:1px solid #E4DFD6;border-radius:10px;background:#FFFFFF;color:#1C1B19;font-family:inherit;font-size:15px;cursor:pointer}',
    '.fito button:focus-visible{outline:2px solid #7A5F37;outline-offset:2px}',
    '.fito-set{justify-content:center;padding:0 32px}',
    '.fito-rows{list-style:none;margin:44px 0 0;padding:0;display:flex;flex-direction:column;gap:18px}',
    '.fito-row{display:flex;align-items:flex-start;gap:14px;opacity:.35;transition:opacity .5s ease}.fito-row.fito-now,.fito-row.fito-done{opacity:1}',
    '.fito-row .fito-mk{margin-top:2px}.fito-row.fito-done .fito-mk{border:0;background:#6B2A24}.fito-row .fito-mk svg{display:none}.fito-row.fito-done .fito-mk svg{display:block}',
    '.fito-row span.t{font-size:15px;line-height:1.6}',
    '@media(prefers-reduced-motion:reduce){.fito-row{transition:none}}',
    '.fito-open{padding:72px 24px 36px}',
    '.fito-dot{width:10px;height:10px;border-radius:50%;background:#6B2A24}',
    '.fito-open .fito-h{margin-top:24px}',
    '.fito-err{margin:14px 0 0;font-size:14px;line-height:1.6;color:#6B2A24}',
    /* 요약 카드 — 마이페이지 안(첫 열림 «③ 열림» 화면과 같은 카드) */
    '.fito-sum{background:#FFFFFF;border:1px solid #E4DFD6;border-radius:14px;padding:20px 20px 6px;color:#1C1B19;font-family:"Noto Sans KR",system-ui,sans-serif;font-weight:400}',
    '.fito-open .fito-sum{margin-top:36px}',
    '.fito-sum h2{margin:0 0 6px;font-size:14px;font-weight:500;color:#5A554C;font-family:inherit;letter-spacing:0}',
    '.fito-li{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:52px;border-top:1px solid #EFEBE4}',
    '.fito-li .k{display:flex;flex-direction:column;gap:2px}.fito-li .k small{font-size:12px;line-height:1.5;color:#5A554C}.fito-li .k b{font-size:15px;font-weight:400;line-height:1.5}',
    '.fito-li .k b.none{color:#5A554C}',
    '.fito-ed{flex:none;padding:12px 4px;border:0;background:none;font-family:inherit;font-size:14px;color:#7A5F37;text-decoration:underline;text-underline-offset:3px;cursor:pointer;white-space:nowrap}',
    '.fito-ed.go{font-weight:500}',
    '.fito-last{margin:10px 0 14px;font-size:13px;line-height:1.7;color:#5A554C}',
    '.fito-start{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;box-sizing:border-box;min-height:64px;padding:16px 20px;background:#FFFFFF;border:1px solid #E4DFD6;border-radius:14px;font-family:"Noto Sans KR",system-ui,sans-serif;font-size:15px;font-weight:500;color:#1C1B19;text-align:left;cursor:pointer}',
    '.fito-start small{font-size:13px;font-weight:400;color:#5A554C}'
  ].join('\n');
  function css(){ if (document.getElementById('fito-css')) return; var s = document.createElement('style'); s.id = 'fito-css'; s.textContent = CSS; document.head.appendChild(s); }
  var CHECK = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#FAFAF8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6.2l2.3 2.3 4.7-5"></path></svg>';

  /* ── 겹 화면(첫 열림 · 하나만 바꾸기) ── */
  var ov = null, lastFocus = null, cfg = {};
  function openLayer(){
    css();
    if (ov) return ov.querySelector('.fito-col');
    lastFocus = document.activeElement;
    ov = document.createElement('div');
    ov.className = 'fito'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', '우리 예식 맞추기');
    ov.innerHTML = '<div class="fito-col"></div>';
    document.body.appendChild(ov);
    try { document.documentElement.style.overflow = 'hidden'; } catch (e) {}
    return ov.querySelector('.fito-col');
  }
  function closeLayer(){
    if (!ov) return;
    if (ov.parentNode) ov.parentNode.removeChild(ov);
    ov = null;
    try { document.documentElement.style.overflow = ''; } catch (e) {}
    try { if (lastFocus && lastFocus.focus) lastFocus.focus(); } catch (e) {}
  }
  function paint(html){
    var col = openLayer(); col.innerHTML = html; col.scrollTop = 0;
    var sc = col.querySelector('.fito-sc'); if (sc){ sc.setAttribute('tabindex', '-1'); try { sc.focus({ preventScroll:true }); } catch (e) { sc.focus(); } }
    return col;
  }

  /* ⓪ 첫 안내 */
  function sceneIntro(st){
    var col = paint('<div class="fito-sc">' +
      '<span class="fito-top">우리 예식 맞추기 · 네 가지 · 약 2분</span>' +
      '<div class="fito-grow"></div><div class="fito-rule"></div>' +
      '<h1 class="fito-h">두 분 예식에 맞춰<br>마이페이지를<br>준비할게요</h1>' +
      '<p class="fito-p">네 가지만 여쭐게요 · 약 2분이면 돼요.<br>고르신 건 언제든 바꾸실 수 있어요.<br>두 분이 함께 보시면 좋아요.</p>' +
      '<div class="fito-grow2"></div>' +
      '<button type="button" class="fito-btn" data-go="start">시작할게요</button>' +
      '<button type="button" class="fito-link mid" data-go="skip">나중에 할게요</button></div>');
    col.querySelector('[data-go="start"]').onclick = function(){ st.i = 0; sceneQ(st); };
    col.querySelector('[data-go="skip"]').onclick = function(){ saveThen(st, true, function(){ closeLayer(); }); };
  }

  /* ① 질문 — st.mode 'first'(넷 차례로) | 'one'(요약 카드에서 하나만) */
  function sceneQ(st){
    var q = Q[st.i], cur = (st.pick[q.id] || []).slice(), rec = recOf(q.id, st.fit), hasRec = rec.length > 0;
    var first = st.mode === 'first', last = !first || st.i === Q.length - 1;
    var bars = ''; if (first) for (var k = 0; k < Q.length; k++) bars += '<i class="' + (k === st.i ? 'fito-now' : (k < st.i ? 'fito-past' : '')) + '"></i>';
    var help = (q.id === 'live' && st.fit && (st.fit.liveMemo === 'yes' || st.fit.liveMemo === 'no')) ? q.helpMemo : q.help;
    var opts = '';
    for (var j = 0; j < q.opts.length; j++){
      var o = q.opts[j], on = cur.indexOf(o.id) >= 0, isRec = rec.indexOf(o.id) >= 0;
      opts += '<button type="button" class="fito-opt" role="' + (q.multi ? 'checkbox' : 'radio') + '" aria-checked="' + (on ? 'true' : 'false') + '" data-o="' + esc(o.id) + '">' +
        '<span class="fito-mk">' + CHECK + '</span>' +
        '<span class="fito-tx"><span class="fito-lb">' + esc(o.label) + '</span>' + (o.sub ? '<span class="fito-sub">' + esc(o.sub).replace(/\n/g, '<br>') + '</span>' : '') + '</span>' +
        (isRec ? '<span class="fito-rec">추천</span>' : '') + '</button>';
    }
    var col = paint('<div class="fito-sc fito-q">' +
      '<div class="fito-top"><span>우리 예식 맞추기</span><span>' + (first ? (st.i + 1) + ' / ' + Q.length : '') + '</span></div>' +
      (first ? '<div class="fito-bars" aria-hidden="true">' + bars + '</div>' : '') +
      '<h1 class="fito-h">' + esc(q.q1) + '<br>' + esc(q.q2) + '</h1>' +
      '<p class="fito-help">' + esc(help) + '</p>' +
      '<div class="fito-opts' + (q.multi ? ' multi' : '') + (q.opts.length > 3 ? ' many' : '') + '" role="' + (q.multi ? 'group' : 'radiogroup') + '" aria-label="' + esc(q.q1 + ' ' + q.q2) + '">' + opts + '</div>' +
      '<button type="button" class="fito-link" data-go="later">나중에 정할게요</button>' +
      '<div class="fito-grow"></div>' +
      '<p class="fito-foot">언제든 바꾸실 수 있어요</p>' +
      '<div class="fito-btns">' + ((first && st.i > 0) ? '<button type="button" class="fito-back" data-go="back">이전</button>' : '') +
      '<button type="button" class="fito-btn" data-go="next"></button></div></div>');
    var nextBtn = col.querySelector('[data-go="next"]');
    function sync(){
      var none = cur.length === 0;
      nextBtn.textContent = none ? (hasRec ? '추천대로 할게요' : '다음') : (last ? '다 골랐어요' : '다음');   // 추천 없는 칸은 고르기 전 흐린 «다음»
      nextBtn.setAttribute('aria-disabled', (none && !hasRec) ? 'true' : 'false');
      var bs = col.querySelectorAll('.fito-opt');
      for (var b = 0; b < bs.length; b++) bs[b].setAttribute('aria-checked', cur.indexOf(bs[b].getAttribute('data-o')) >= 0 ? 'true' : 'false');
    }
    var ob = col.querySelectorAll('.fito-opt');
    for (var n = 0; n < ob.length; n++) ob[n].onclick = function(){
      var id = this.getAttribute('data-o');
      if (q.multi){ var at = cur.indexOf(id); if (at >= 0) cur.splice(at, 1); else cur.push(id); } else cur = [id];
      sync();
    };
    sync();
    function done(val){   // val: 배열(고른 것) 또는 null(나중에 정할게요)
      st.pick[q.id] = val ? val.slice() : [];
      st.ans[q.id] = val ? (q.multi ? val.slice() : val[0]) : null;
      if (!first){ if (val) saveThen(st, false, function(){ closeLayer(); if (cfg.changed) cfg.changed(); }); else closeLayer(); return; }
      if (st.i < Q.length - 1){ st.i++; sceneQ(st); } else sceneSetting(st);
    }
    nextBtn.onclick = function(){
      if (nextBtn.getAttribute('aria-disabled') === 'true') return;
      if (!cur.length && hasRec){ cur = rec.slice(); }
      done(cur);
    };
    col.querySelector('[data-go="later"]').onclick = function(){ done(null); };
    var bk = col.querySelector('[data-go="back"]'); if (bk) bk.onclick = function(){ st.i--; sceneQ(st); };
  }

  /* ② 준비하고 있어요 — 줄마다 0.9초 · 동작 줄이기면 처음부터 다 체크 · 저장이 끝나야 ③ 으로 */
  function sceneSetting(st){
    var L = settingLines(st.ans), rows = '';
    for (var i = 0; i < L.length; i++) rows += '<li class="fito-row"><span class="fito-mk" aria-hidden="true">' + CHECK + '</span><span class="t">' + esc(L[i][0]) + '</span></li>';
    var col = paint('<div class="fito-sc fito-set"><div class="fito-rule"></div>' +
      '<h1 class="fito-h">두 분의 예식을<br>준비하고 있어요</h1>' +
      '<ul class="fito-rows" aria-live="polite">' + rows + '</ul></div>');
    var li = col.querySelectorAll('.fito-row'), n = reduceMotion() ? L.length : 0, saved = null, t = null;
    function draw(){ for (var k = 0; k < li.length; k++){ li[k].className = 'fito-row' + (k < n ? ' fito-done' : (k === n ? ' fito-now' : '')); li[k].querySelector('.t').textContent = k < n ? L[k][1] : L[k][0]; } }
    function maybeOpen(){ if (n >= L.length && saved){ if (t) clearInterval(t); setTimeout(function(){ sceneOpen(st, saved); }, reduceMotion() ? 0 : 500); } }
    draw();
    if (n < L.length) t = setInterval(function(){ if (!ov){ clearInterval(t); return; } n++; draw(); if (n >= L.length){ clearInterval(t); t = null; maybeOpen(); } }, 900);
    save(st, false).then(function(r){ saved = r; maybeOpen(); });
  }

  /* ③ 준비됐어요 + 이렇게 맞췄어요 */
  function sceneOpen(st, r){
    var fit = (r && r.ok && r.fit) ? r.fit : mergeFit(st.fit, st.ans);
    var col = paint('<div class="fito-sc fito-open"><div class="fito-dot" aria-hidden="true"></div>' +
      '<h1 class="fito-h">준비됐어요.<br>두 분만을 위한<br>마이페이지예요.</h1>' +
      (r && r.ok ? '' : '<p class="fito-err" role="alert">' + esc((r && r.error) || '저장이 안 됐어요 · 다시 눌러 주세요') + '</p>') +
      summaryHtml(fit, { inLayer:true }) +
      '<div class="fito-grow"></div>' +
      '<p class="fito-foot">' + (fit.changedAt ? '마지막 바꿈: ' + esc(dateKo(fit.changedAt)) + ' · ' : '') + '고르신 건 언제든 바꾸실 수 있어요</p>' +
      (r && r.ok ? '<button type="button" class="fito-btn" data-go="close">마이페이지 열기</button>'
                 : '<button type="button" class="fito-btn" data-go="retry">다시 저장하기</button>') + '</div>');
    var c = col.querySelector('[data-go="close"]'); if (c) c.onclick = function(){ closeLayer(); if (cfg.changed) cfg.changed(); };
    var rt = col.querySelector('[data-go="retry"]'); if (rt) rt.onclick = function(){ rt.setAttribute('aria-disabled', 'true'); save(st, false).then(function(r2){ sceneOpen(st, r2); }); };
    bindRows(col, fit);
  }

  function mergeFit(fit, ans){
    var f = {}; fit = fit || {};
    for (var k in fit) if (Object.prototype.hasOwnProperty.call(fit, k)) f[k] = fit[k];
    for (var i = 0; i < Q.length; i++){ var id = Q[i].id; if (ans && has(ans[id])) f[id] = ans[id]; }
    return f;
  }

  /* 저장 — 안 정한 칸(null)은 보내지 않는다 · 통째로 건너뜀(skipAll)이면 답은 보내지 않는다 */
  function save(st, skipAll){
    var ans = {};
    if (!skipAll) for (var i = 0; i < Q.length; i++){ var id = Q[i].id; if (has(st.ans[id])) ans[id] = st.ans[id]; }
    if (!cfg.save) return Promise.resolve({ ok:false, error:'저장이 안 됐어요 · 다시 눌러 주세요' });
    return Promise.resolve().then(function(){ return cfg.save({ answers:ans, skipAll:!!skipAll }); })
      .then(function(r){ return r || { ok:false }; }, function(e){ return { ok:false, error:(e && e.error) || '' }; });
  }
  function saveThen(st, skipAll, after){
    save(st, skipAll).then(function(r){
      if (r && r.ok){ after(r); if (skipAll && cfg.changed) cfg.changed(); return; }
      if (cfg.fail) cfg.fail((r && r.error) || '저장이 안 됐어요 · 다시 눌러 주세요');
      if (skipAll) closeLayer();   // 건너뛰기 저장이 안 됐으면 다음에 다시 뜬다(firstOpenAt 이 안 남았다) — 화면은 닫는다
    });
  }

  /* ── 요약 카드 ── */
  function anyAnswered(fit){ for (var i = 0; i < Q.length; i++) if (has(fit && fit[Q[i].id])) return true; return false; }
  function summaryHtml(fit, o){
    fit = fit || {}; o = o || {};
    var lock = !!fit.locked, rows = '';
    for (var i = 0; i < Q.length; i++){
      var id = Q[i].id, v = fit[id], set = has(v);
      rows += '<div class="fito-li"><span class="k"><small>' + esc(ROW_NAME[id]) + '</small>' +
        (set ? '<b>' + esc(valText(id, v)) + '</b>' : '<b class="none">아직 안 정했어요</b>') + '</span>' +
        (lock ? '' : '<button type="button" class="fito-ed' + (set ? '' : ' go') + '" data-q="' + id + '" aria-label="' + esc(ROW_NAME[id] + (set ? ' 바꾸기' : ' 정하기')) + '">' + (set ? '바꾸기' : '정하기') + '</button>') + '</div>';
    }
    return '<section class="fito-sum" aria-label="이렇게 맞췄어요"><h2>이렇게 맞췄어요</h2>' + rows + '</section>' +
      (o.inLayer ? '' : '<p class="fito-last">' + (lock ? '예식 2주 전부터는 스튜디오에 문의해 주세요' : (fit.changedAt ? '마지막 바꿈: ' + esc(dateKo(fit.changedAt)) : '')) + '</p>');
  }
  function bindRows(root, fit){
    var b = root.querySelectorAll('.fito-ed');
    for (var i = 0; i < b.length; i++) b[i].onclick = function(){ editOne(this.getAttribute('data-q'), fit); };
  }
  /* 하나만 바꾸기 — 정한 것을 바꿀 때만 확인 한 번(«정하기»는 묻지 않는다) */
  function editOne(qid, fit){
    var ix = -1; for (var i = 0; i < Q.length; i++) if (Q[i].id === qid) ix = i; if (ix < 0) return;
    var cur = fit && fit[qid], set = has(cur);
    var go = function(){
      var st = { mode:'one', i:ix, fit:fit, pick:{}, ans:{} };
      st.pick[qid] = set ? (Q[ix].multi ? cur.slice() : [cur]) : [];
      if (ov) closeLayer();
      sceneQ(st);
    };
    if (!set) return go();
    var ask = cfg.confirm ? cfg.confirm('바꾸면 식순 · 할 일 · 알림이 함께 바뀌어요. 바꿀까요?') : Promise.resolve(window.confirm('바꾸면 식순 · 할 일 · 알림이 함께 바뀌어요. 바꿀까요?'));
    Promise.resolve(ask).then(function(ok){ if (ok) go(); });
  }

  /* 마이페이지 카드 — 다 건너뛴 고객은 «우리 예식 맞추기 · 약 2분» 시작 카드 · 하나라도 정했으면 요약 카드 */
  function renderCard(box, fit){
    if (!box) return;
    css();
    if (!anyAnswered(fit)){
      box.innerHTML = '<button type="button" class="fito-start" data-go="first"><span>우리 예식 맞추기</span><small>약 2분</small></button>';
      box.querySelector('[data-go="first"]').onclick = function(){ startFirst(fit); };
    } else {
      box.innerHTML = summaryHtml(fit);
      bindRows(box, fit);
    }
    box.style.display = '';
  }
  function startFirst(fit){ sceneIntro({ mode:'first', i:0, fit:fit || {}, pick:{}, ans:{} }); }

  /* 첫 열림 조건 — 서버가 d.fit 을 보내고 · firstOpenAt 이 비고 · 시그니처의 입금완료 · 제작중일 때만 */
  function shouldOpen(d){
    if (!d || !d.fit || d.fit.firstOpenAt) return false;
    if (d.product === '웨딩스냅') return false;
    return d.stage === '입금완료' || d.stage === '제작중';
  }
  var seenThisTab = false;
  /* mypage.html 이 렌더 끝에서 부른다: FitOurs.mount(d, {box, save, confirm, fail, changed}) */
  function mount(d, o){
    cfg = o || {};
    if (!d || !d.fit || d.product === '웨딩스냅' || !(d.stage === '입금완료' || d.stage === '제작중')){ if (cfg.box){ cfg.box.style.display = 'none'; cfg.box.innerHTML = ''; } return; }
    renderCard(cfg.box, d.fit);
    if (shouldOpen(d) && !seenThisTab && !ov){ seenThisTab = true; startFirst(d.fit); }
  }

  window.FitOurs = { mount:mount, shouldOpen:shouldOpen, settingLines:settingLines, summaryHtml:summaryHtml, recOf:recOf, Q:Q, _close:closeLayer };
})();
