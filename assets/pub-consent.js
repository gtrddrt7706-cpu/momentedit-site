/* ★★[PUBCONSENT_1129 2026-11-29 J-1129-43 · 계약서 제13조 ③ · 처리방침] 사진 공개 동의 — 마이페이지 «두 장» 창 · 관리자 꼬리표.
 *   설계 정본: momentedit-docs operations/plans/게시동의_1129.md 2-2(3-1 교차 검토 반영본).
 *   ★스위치 PUBCONSENT_ON — 꺼져 있으면 마이페이지 · 관리자 화면에 이 파일이 아무것도 그리지 않는다(지금 화면과 한 글자도 같다).
 *     켜는 것은 대표님 확인 + 교차 검토 뒤 이 한 줄(true)만 바꾸는 PR. 되돌리기 = 다시 false.
 *   1장 = 공개 정도(칩 셋 · 세로 · 미리 고른 칩 없음) · 2장 = 어디에 · 두 분 동의.
 *   ★«저장하기»(2장)를 누르기 전에는 아무것도 저장하지 않는다 — 1장에서 공개 쪽을 골라도 · 2장에서 ✕ · 뒤로가기로 닫으면 예전 답 그대로([PUB_SAVE_ONLY]).
 *   «쓰지 않아요»는 1장에서 바로 저장한다(2장이 없다).
 *   점 줄(.mp-dotln)은 «내 답에 대한 안내»에만 쓴다 · 팁 · 원칙은 설명 문단으로(준비 체크 9판과 같은 규칙). */
(function () {
  var PUBCONSENT_ON = true;   // [PUBCONSENT_1129] 기능 스위치 · ★[PUBCONSENT_ON_1130 J-1129-189 대표님 11/30 13:52 «추천대로 진행»] 켬 — 되돌리기는 false 한 줄(저장된 답은 그대로 남는다)
  var LV = { none: '쓰지 않아요', noface: '얼굴이 안 보이는 사진만', face: '얼굴이 보여도 괜찮아요' };
  var LV_SHORT = { none: '쓰지 않아요', noface: '얼굴 안 보이게', face: '얼굴 보여도' };
  var WH = { insta: '인스타', home: '홈페이지' };
  var WH_FULL = { insta: '인스타그램 @momentedit.kr', home: '홈페이지 momentedit.kr' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function label(pc) {   // 줄의 회색 글 · 관리자 꼬리표와 같은 말
    if (!pc || !LV[pc.level]) return '아직 고르지 않으셨어요 · 그동안은 쓰지 않아요';
    if (pc.level === 'none') return '쓰지 않아요';
    var w = (pc.where || []).filter(function (x) { return WH[x]; }).map(function (x) { return WH[x]; });
    return [LV_SHORT[pc.level]].concat(w).join(' · ');
  }
  function adminTag(pc) { return '공개: ' + ((!pc || !LV[pc.level] || pc.level === 'none') ? '안 함' : label(pc)); }
  /* ★[PUB_SEG_WRAP 2026-11-30 J-1129-189 켜기 전 점검 7 · 9] «·» 로 이은 글은 토막째 줄을 바꾼다 — «·» 가 첫 줄 끝에 홀로 남지 않고 다음 줄 머리로 간다 */
  function segHtml(t) { return String(t || '').split(' · ').map(function (x, i) { return '<span class="pub-seg">' + (i ? '· ' : '') + esc(x) + '</span>'; }).join(' '); }
  function adminTagHtml(pc) { css(); return segHtml(adminTag(pc)); }

  var CSS = ''
    + '.pub-row{display:flex;align-items:center;justify-content:space-between;gap:12px}'
    + '.pub-row .pub-rl{display:flex;flex-direction:column;gap:2px;min-width:0}'
    + '.pub-row .pub-rl b{font-family:var(--serif-ko);font-size:14px;font-weight:600;color:var(--accent)}'
    + '.pub-row .pub-rl span{font-size:12px;line-height:1.5;color:var(--label-soft);word-break:keep-all}'
    + '.pub-seg{white-space:nowrap}'   /* [PUB_SEG_WRAP] */
    + '.dl-row.pub-row .pub-rl b{font-family:inherit;font-size:inherit;font-weight:inherit;color:inherit}'   /* ★[PUB_CARD_NAME 켜기 전 점검 8] 받은 결과물 목록 안에서는 옆 줄(원본 사진 · 보정본)과 같은 글자 */
    + '.pub-row .pub-rl{flex:1 1 auto}.pub-row .pub-go{position:relative;flex:0 0 auto}'
    + '.pub-row .pub-go .pub-new{position:absolute;top:6px;right:6px;width:6px;height:6px;border-radius:999px;background:var(--seal)}'
    + '.pub-layer{position:fixed;inset:0;z-index:960;pointer-events:none}.pub-layer.on{pointer-events:auto}'   /* 닫힌 뒤 빈 덮개가 화면 누름을 막지 않게 */
    + '.pub-layer .pub-scrim{position:fixed;inset:0;background:rgba(28,27,25,.42);opacity:0;transition:opacity .18s ease}'
    + '.pub-layer.on .pub-scrim{opacity:1}'
    + '.pub-sheet{position:fixed;left:50%;bottom:0;display:flex;flex-direction:column;width:100%;max-width:620px;max-height:92vh;overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box;padding:16px 18px calc(18px + env(safe-area-inset-bottom,0px));border-radius:12px 12px 0 0;background:var(--card-white,#fff);opacity:0;transform:translate(-50%,16px);transition:transform .22s ease,opacity .22s ease}'
    + '.pub-layer.on .pub-sheet{opacity:1;transform:translate(-50%,0)}'
    + '@media (prefers-reduced-motion:reduce){.pub-layer .pub-scrim,.pub-sheet{transition:none}}'
    + '.pub-h3{display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;flex:0 0 auto;height:44px;margin:-8px -10px 10px}'
    + '.pub-h3 .dots{justify-content:center;gap:8px;padding:0}'
    + '.pub-prev{width:44px;min-height:44px;padding:0;border:0;background:none;font-family:var(--sans);font-size:12.5px;color:var(--gold-deep);text-decoration:underline;text-decoration-color:rgba(122,95,55,.35);text-underline-offset:3px;cursor:pointer}'
    + '.pub-x{justify-self:end;width:44px;height:44px;border:0;background:none;font-size:16px;color:var(--sub);cursor:pointer}'
    + '.pub-q{margin:0 0 6px;font-family:var(--serif-ko);font-size:20px;font-weight:500;letter-spacing:-.02em;line-height:1.4;color:var(--accent);outline:none;word-break:keep-all;text-wrap:pretty}'
    + '.pub-qs{margin:0;font-family:var(--serif-ko);font-size:13px;line-height:1.7;color:var(--sub);word-break:keep-all;text-wrap:pretty}'
    + '.pub-qs2{margin-top:4px}'
    + '.pub-gap{flex:1 1 auto;min-height:12px}'
    + '.pub-slot{flex:0 0 auto;min-height:24px;margin:4px 0}'
    + '.pub-slot .mp-dotln{margin:0}'
    + '.pub-slot .pub-err{margin:0;font-family:var(--serif-ko);font-size:12px;line-height:1.6;color:var(--seal);text-align:center;word-break:keep-all}'
    + '.pub-chips{display:flex;flex-direction:column;gap:8px}'
    + '.pub-chip{width:100%;min-height:44px;padding:10px 14px;border:1px solid var(--border);border-radius:9px;background:var(--card-white,#fff);font-family:var(--serif-ko);font-size:13px;color:var(--accent);text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent}'
    + '.pub-chip.on{border-color:var(--gold-deep);background:var(--gold-bg);font-weight:600}'   /* [SEL_ONE] · [SEL_THIN] 테 한 겹 */
    + '.pub-ck{display:flex;align-items:flex-start;gap:10px;min-height:44px;box-sizing:border-box;padding:11px 0;line-height:1.5;font-family:var(--serif-ko);font-size:14px;color:var(--accent);cursor:pointer}'
    + '.pub-ck input{width:18px;height:18px;flex-shrink:0;margin:1.5px 0 0;accent-color:var(--seal)}'   /* ★[PUB_CK_FIRST 켜기 전 점검 6] 체크 칸은 첫 줄 옆 · 긴 이름은 이름 안에서 접는다 */
    + '.pub-ck .pub-ckt{min-width:0;word-break:normal;overflow-wrap:anywhere}'
    + '.pub-line{height:0;margin:6px 0;border-top:1px solid var(--hairline)}'
    + '.pub-save{width:100%;min-height:48px;margin:0;border:0;border-radius:12px;background:var(--text);color:#fff;font-family:var(--sans);font-size:14px;font-weight:600;letter-spacing:.02em;cursor:pointer}'
    + '.pub-save[aria-disabled="true"]{opacity:.35;cursor:default}'
    + '.pub-13{display:block;margin:12px auto 0;font-family:var(--sans);font-size:12px;color:var(--gold-deep);text-decoration:underline;text-decoration-color:rgba(122,95,55,.35);text-underline-offset:3px;text-align:center}'
    + '.pub-chip:focus-visible,.pub-save:focus-visible,.pub-x:focus-visible,.pub-prev:focus-visible,.pub-go:focus-visible{outline:2px solid var(--gold-deep);outline-offset:2px}';
  function css() { if (document.getElementById('pubConsentCss')) return; var st = document.createElement('style'); st.id = 'pubConsentCss'; st.textContent = CSS; document.head.appendChild(st); }

  /* 마이페이지 줄 — kind 'trk'(결과물 카드 진행 목록 · 옆 줄 «원본 보기»와 같은 단추) · 'card'(받은 결과물 목록) · 'led'(내 내역 «서류»). 꺼져 있으면 '' */
  function seenKey() { var d = window._mpStateD || {}; return 'me_pub_seen_' + (d.code || 'x'); }
  function rowHtml(kind) {
    if (!PUBCONSENT_ON) return '';
    css();
    var d = window._mpStateD || {}, pc = d.pubConsent || null, seen = false;
    try { seen = localStorage.getItem(seenKey()) === '1'; } catch (e) { seen = true; }
    var btn = '<button type="button" class="' + (kind === 'led' ? 'led-linkbtn' : 'cc-btn-ghost trk-act') + ' pub-go" data-pubopen="1">' + (pc ? '바꾸기' : '정하기')
      + ((!pc && !seen && kind !== 'led') ? '<span class="pub-new" aria-hidden="true"></span>' : '') + '</button>';   // 진사 점 — 결과물 단계가 처음 열릴 때 한 번만
    var left = '<span class="pub-rl"><b>사진 공개 동의</b><span>' + segHtml(label(pc)) + '</span></span>';   // [PUB_SEG_WRAP]
    var cls = kind === 'led' ? 'led-row' : (kind === 'trk' ? 'trk' : 'dl-row');
    return '<div class="' + cls + ' pub-row">' + left + btn + '</div>';
  }

  /* 창 */
  var S = null;   // { page, level, where:{}, groom, bride, busy, bk }
  var OPENER = null;   // [PUB_FOCUS_BACK] 창을 연 단추 — 닫으면 초점을 돌려준다
  function names() { var d = window._mpStateD || {}; return { g: String(d.groom || ''), b: String(d.bride || '') }; }
  function layer() { var el = document.getElementById('mp_pubLayer'); if (!el) { el = document.createElement('div'); el.id = 'mp_pubLayer'; el.className = 'pub-layer'; document.body.appendChild(el); } return el; }
  function slot(html) { var s = document.getElementById('mp_pubSlot'); if (s) s.innerHTML = html || ''; }
  function dot(t) { return '<p class="mp-dotln">' + esc(t) + '</p>'; }
  function canSave() { return !!(S && (S.where.insta || S.where.home) && S.groom && S.bride); }
  function headHtml() {
    return '<div class="pub-h3">' + (S.page === 2 ? '<button type="button" class="pub-prev" data-pubprev="1">이전</button>' : '<span></span>')
      + '<div class="dots" aria-hidden="true"><span class="dot ' + (S.page === 1 ? 'current' : 'done') + '"></span><span class="dot ' + (S.page === 2 ? 'current' : 'future') + '"></span></div>'
      + '<button type="button" class="pub-x" data-pubx="1" aria-label="닫기">✕</button></div>';
  }
  function page2Html(n) {
      return headHtml() + '<h2 class="pub-q" id="mp_pubQ" tabindex="-1">어디에 써도 될까요?</h2>'
        + '<p class="pub-qs">하객분 얼굴은 가리거나, 알아볼 수 없는 사진만 써요.</p>'
        + '<div class="pub-gap"></div>'
        + ['insta', 'home'].map(function (k) { return '<label class="pub-ck"><input type="checkbox" data-pubwh="' + k + '"' + (S.where[k] ? ' checked' : '') + '> <span class="pub-ckt">' + WH_FULL[k] + '</span></label>'; }).join('')
        + '<div class="pub-line"></div>'
        + '<label class="pub-ck"><input type="checkbox" data-pubwho="groom"' + (S.groom ? ' checked' : '') + '> <span class="pub-ckt">신랑 ' + esc(n.g) + ' 님 동의</span></label>'
        + '<label class="pub-ck"><input type="checkbox" data-pubwho="bride"' + (S.bride ? ' checked' : '') + '> <span class="pub-ckt">신부 ' + esc(n.b) + ' 님 동의</span></label>'
        + '<div class="pub-slot" id="mp_pubSlot" aria-live="polite"></div>'
        + '<button type="button" class="pub-save" data-pubsave="1" aria-disabled="' + (!canSave()) + '">저장하기</button>'
        + '<a class="pub-13" href="/contract/v1-1.html#art13" target="_blank" rel="noopener">계약서 제13조 보기</a>';
  }
  function render() {
    var el = layer(), n = names(), h;
    var head = headHtml();
    if (S.page === 1) {
      h = head + '<h2 class="pub-q" id="mp_pubQ" tabindex="-1">두 분 사진을 모먼트에디트 인스타 · 홈페이지에 써도 될까요?</h2>'
        + '<p class="pub-qs">쓰지 않으셔도 결과물과 서비스는 똑같아요.</p><p class="pub-qs pub-qs2">언제든 여기서 바꾸실 수 있어요.</p>'
        + '<div class="pub-gap"></div><div class="pub-slot" id="mp_pubSlot" aria-live="polite"></div>'
        + '<div class="pub-chips" role="group" aria-label="공개 정도">'
        + ['none', 'noface', 'face'].map(function (k) { return '<button type="button" class="pub-chip' + (S.level === k ? ' on' : '') + '" aria-pressed="' + (S.level === k) + '" data-publv="' + k + '">' + LV[k] + '</button>'; }).join('')
        + '</div>';
    } else h = page2Html(n);
    if (S.page === 1 && !S.h2) S.h2 = measure2(el, n);   // ★[PUB_SHEET_H 켜기 전 점검 10] 1장도 2장 높이로 연다 — 장을 넘길 때 창이 늘지 않게(남는 자리는 칩 위가 받는다)
    el.innerHTML = '<div class="pub-scrim" data-pubx="1"></div><div class="pub-sheet" role="dialog" aria-modal="true" aria-labelledby="mp_pubQ"' + (S.h2 ? ' style="min-height:' + S.h2 + 'px"' : '') + '>' + h + '</div>';
    var q = document.getElementById('mp_pubQ'); if (q) try { q.focus({ preventScroll: true }); } catch (e) {}
    if (S.page === 2) hint2();
  }
  /* [PUB_SHEET_H] 2장을 보이지 않게 한 번 그려 높이를 잰다(저장 · 초점 · 글은 건드리지 않는다) */
  function measure2(el, n) {
    try {
      var keep = { page: S.page, level: S.level }; S.page = 2;
      var probe = document.createElement('div'); probe.className = 'pub-layer'; probe.style.visibility = 'hidden'; probe.setAttribute('aria-hidden', 'true');
      var wrap = document.createElement('div'); wrap.innerHTML = page2Html(n); var sh = document.createElement('div'); sh.className = 'pub-sheet'; while (wrap.firstChild) sh.appendChild(wrap.firstChild);
      sh.querySelectorAll('[id]').forEach(function (x) { x.removeAttribute('id'); });
      probe.appendChild(sh); document.body.appendChild(probe);
      var hgt = Math.ceil(sh.getBoundingClientRect().height); probe.remove(); S.page = keep.page; S.level = keep.level;
      return hgt > 0 ? hgt : 0;
    } catch (e) { S.page = 1; return 0; }
  }
  function hint2() { if (S.groom !== S.bride) slot(dot('두 분 모두 동의하셔야 쓸 수 있어요')); else slot(''); var b = document.querySelector('#mp_pubLayer [data-pubsave]'); if (b) b.setAttribute('aria-disabled', String(!canSave())); }
  function open() {
    if (!PUBCONSENT_ON || S) return;
    css();
    var ae = document.activeElement; OPENER = (ae && ae.getAttribute && ae.getAttribute('data-pubopen')) ? ae : null;
    S = { page: 1, level: '', where: {}, groom: false, bride: false, busy: false, bk: null };   // 미리 고른 칩 없음 · 빈 상태로 연다
    try { localStorage.setItem(seenKey(), '1'); } catch (e) {}
    render();
    var el = layer(); requestAnimationFrame(function () { el.classList.add('on'); });
    try { if (typeof window.bkOpen === 'function') S.bk = window.bkOpen(function () { close(true); }, true); } catch (e) {}
    document.addEventListener('keydown', onKey);
  }
  function close(fromBack) {   // ★저장하지 않고 닫는다 — 예전 답 그대로([PUB_SAVE_ONLY])
    if (!S) return;
    var bk = S.bk; S = null;
    document.removeEventListener('keydown', onKey);
    var el = layer(); el.classList.remove('on'); setTimeout(function () { if (!S) el.innerHTML = ''; }, 230);
    if (!fromBack && bk != null) try { if (typeof window.bkDone === 'function') window.bkDone(bk); } catch (e) {}
    focusBack();
  }
  /* [PUB_FOCUS_BACK] 닫으면 초점을 연 단추로(다시 그려져 사라졌으면 보이는 첫 «정하기 / 바꾸기») */
  function focusBack() {
    var b = (OPENER && document.contains(OPENER)) ? OPENER : null;
    if (!b) { var all = document.querySelectorAll('[data-pubopen]'); for (var i = 0; i < all.length; i++) { if (all[i].offsetParent) { b = all[i]; break; } } }
    OPENER = null;
    if (b) try { b.focus({ preventScroll: true }); } catch (e) {}
  }
  /* [PUB_FOCUS_TRAP] 창이 열린 동안 Tab 은 창 안에서만 돈다 */
  function onKey(e) {
    if (e.key === 'Escape') { close(false); return; }
    if (e.key !== 'Tab' || !S) return;
    var sh = document.querySelector('#mp_pubLayer .pub-sheet'); if (!sh) return;
    var f = [].filter.call(sh.querySelectorAll('button, a[href], input, [tabindex="-1"]'), function (x) { return x.offsetParent !== null || x === document.activeElement; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1], a = document.activeElement;
    if (!sh.contains(a)) { e.preventDefault(); first.focus(); return; }
    if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
  }
  /* [PUB_BUSY] 저장하는 동안 단추에 «저장하는 중…» · 끝나면 되돌린다 */
  function busyLook(on) {
    var b = document.querySelector('#mp_pubLayer [data-pubsave]');
    if (b) { b.textContent = on ? '저장하는 중…' : '저장하기'; b.setAttribute('aria-busy', String(!!on)); b.setAttribute('aria-disabled', String(on ? true : !canSave())); }
    [].forEach.call(document.querySelectorAll('#mp_pubLayer [data-publv]'), function (c) { c.setAttribute('aria-disabled', String(!!on)); });
    if (on && !b) slot(dot('저장하는 중…'));   // 단추가 있는 2장은 단추가 말한다(같은 말 두 번 안 함) · 1장 «쓰지 않아요»만 알림 줄
  }
  function save(pub, okText) {
    if (!S || S.busy) return;
    S.busy = true; busyLook(true);
    var prev = ((window._mpStateD || {}).pubConsent) || null;
    var done = function (d) {
      try { if (window._mpStateD) window._mpStateD.pubConsent = (d && d.pubConsent) || null; } catch (e) {}
      /* [PUB_SAVED_CLOSED] 저장 중에 창을 닫았어도 서버가 저장했으면 줄을 새로 그린다(옛 글이 남지 않게) */
      if (!S) { try { if (typeof window.loadMyState === 'function') window.loadMyState(); } catch (e) {} return; }
      var t = okText;
      if (pub.level === 'none' && prev && prev.level !== 'none') t = '저장했어요 · 이미 올린 사진도 내릴게요';   // 거둘 때 글
      slot(dot(t));
      setTimeout(function () { close(false); try { if (typeof window.loadMyState === 'function') window.loadMyState(); } catch (e) {} }, 1400);
    };
    var fail = function (line) { if (!S) return; S.busy = false; busyLook(false); slot('<p class="pub-err">' + esc(line || '저장하지 못했어요 · 잠시 뒤 다시 눌러 주세요') + '</p>'); };
    var p = { action: 'savePubConsent', token: (typeof window.getToken === 'function' ? window.getToken() : ''), pub: pub };
    if (typeof window._act === 'function') {
      window._act({ p: p, L: 'S', base: '잠시 뒤 다시 눌러 주세요',
        done: function (d) { var c = d && d.pubConsent; return !!(c && c.level === pub.level); },
        ok: done, fail: function (line) { fail(line); } });
    } else if (typeof window.api === 'function') {
      window.api(p).then(function (d) { if (d && d.ok) done(d); else fail(d && d.error); }, function () { fail(''); });
    } else fail('');
  }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return;
    if (t.closest('[data-pubopen]')) { e.preventDefault(); open(); return; }
    if (!S || !t.closest('#mp_pubLayer')) return;
    if (t.closest('[data-pubx]')) { close(false); return; }
    if (t.closest('[data-pubprev]')) { S.page = 1; S.level = ''; render(); return; }   // 1장으로 · 미리 고른 칩 없이
    var lv = t.closest('[data-publv]');
    if (lv && !S.busy) {
      S.level = lv.getAttribute('data-publv');
      if (S.level === 'none') { render(); save({ level: 'none', where: [] }, '저장했어요 · 홍보에 쓰지 않아요'); return; }
      S.page = 2; S.where = {}; S.groom = false; S.bride = false; render(); return;   // 2장 · 여기까지 저장한 것 없음
    }
    if (t.closest('[data-pubsave]')) {
      if (!canSave()) { if (S.groom !== S.bride) hint2(); return; }
      save({ level: S.level, where: ['insta', 'home'].filter(function (k) { return S.where[k]; }), groom: true, bride: true }, '저장했어요');
    }
  });
  document.addEventListener('change', function (e) {
    if (!S || !e.target || !e.target.closest || !e.target.closest('#mp_pubLayer')) return;
    if (S.busy) { e.target.checked = !e.target.checked; return; }   // [PUB_BUSY] 저장하는 동안은 고른 것을 바꾸지 않는다
    var w = e.target.getAttribute('data-pubwh'), who = e.target.getAttribute('data-pubwho');
    if (w) S.where[w] = !!e.target.checked;
    if (who) S[who] = !!e.target.checked;
    hint2();
  });

  window.mePub = { on: PUBCONSENT_ON, label: label, adminTag: adminTag, adminTagHtml: adminTagHtml, rowHtml: rowHtml, open: open, close: close, _state: function () { return S; } };
})();
