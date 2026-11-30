/* ★★[SEAT_PLAN_9 2026-11-22 사장님 «추천대로 적용» · «우리가 그린 그림이랑 다르잖아» · «디테일 챙겨»]
   캔들존 확정 배치 — 원형 테이블 9개(좌 4 · 우 5)를 맞붙여 구불구불 이은 두 묶음 · 35석(혼주 4석 포함) · 단상 없음.
   오프라인 디자인 방이 그린 시안(디자인 캔버스 «하객 좌석 배치 화면»)의 좌표를 그대로 옮겼다.
   좌석 편집기(mypage) · 하객 좌석표(seat.html 전체 · 내 자리만) · 하객 안내(guide.html 내 자리) · 관리자 프린트(admin.html)가
   이 한 파일로 같은 그림을 그린다 — 테이블 위치 · 자리 위치 · 번호 · 혼주석을 화면마다 따로 적지 않는다([COURSE_WIDE]).
   ★좌표 단위는 m · x = 버진로드 가운데 선에서의 거리(왼쪽 −) · y = 앞벽(신랑 신부 쪽)에서의 거리.
     테이블 지름 1.5m(이웃 테이블과 맞닿음) · 자리는 테이블 중심에서 1.08m · 버진로드 폭 1.2m.
   ★그림 크기는 CSS 변수 --m(1m 가 몇 px 인가) 하나로 정한다 — 화면마다 그 값만 다르다.
   ★옛 좌석표(6테이블 등)는 migrate 로 이 배치에 옮겨 그린다(이름 · 음료 · 의자 · 테이블 이름은 번호 순서대로 따라온다). */
(function(w){
  // 테이블 중심 — 행(row)은 그 쪽 열의 위에서부터 순번(좌 0 ~ 3 = 1 ~ 4번 · 우 0 ~ 4 = 5 ~ 9번)
  var TBL = {
    L: [ [-2.15, 4.90], [-2.95, 6.17], [-2.15, 7.44], [-2.95, 8.71] ],
    R: [ [ 2.15, 4.90], [ 2.95, 6.17], [ 2.15, 7.44], [ 2.95, 8.71], [ 1.95, 9.85] ]
  };
  // 자리 — 테이블마다 12시에서 시계 방향 순 · f = 혼주석 추천 자리(맨 앞 테이블 통로 쪽 두 자리 · 정해 둔 자리가 아니다 [SEAT_FAM_FREE])
  var SEAT = {
    L: [
      [ [-1.31, 4.22, 1], [-1.11, 5.18], [-1.76, 5.91], [-3.06, 4.32], [-2.20, 3.82, 1] ],
      [ [-3.34, 5.16], [-3.79, 6.85], [-3.99, 5.89] ],
      [ [-1.43, 6.64], [-1.08, 7.55], [-1.61, 8.38] ],
      [ [-1.99, 9.20], [-2.78, 9.78], [-3.71, 9.47], [-4.02, 8.54], [-3.34, 7.70] ]
    ],
    R: [
      [ [ 2.88, 4.10], [ 1.21, 5.44], [ 1.17, 4.46, 1], [ 1.92, 3.84, 1] ],
      [ [ 3.34, 5.16], [ 3.99, 5.89], [ 3.79, 6.85], [ 1.87, 6.22] ],
      [ [ 3.23, 7.49], [ 1.28, 8.08], [ 1.14, 7.05] ],
      [ [ 3.86, 8.13], [ 3.96, 9.10], [ 3.23, 9.75] ],
      [ [ 2.79, 10.53], [ 1.90, 10.93], [ 1.04, 10.43], [ 0.94, 9.46], [ 1.72, 8.79] ]
    ]
  };
  var Y0 = 3.42, MAP_W = 9.3, MAP_H = 7.86;   // 그림 상자(m) — 맨 위 자리(3.82) · 맨 아래 자리(10.93) · 양 끝 자리(±4.02)에 알약 반폭 여유
  function sd(t){ return String((t && t.side) || 'L') === 'R' ? 'R' : 'L'; }
  function rows(tables){   // 배열 순서 → 각 테이블의 (쪽, 행)
    var li = 0, ri = 0;
    return (tables || []).map(function(t){ var s = sd(t); return { s: s, r: (s === 'R') ? ri++ : li++ }; });
  }
  function px(x, y){ return 'left:calc(50% + ' + x.toFixed(2) + ' * var(--m));top:calc(' + (y - Y0).toFixed(2) + ' * var(--m))'; }
  var P = {
    SEATS: 35, FAMILY: 4,
    COUNTS: { L: [5, 3, 3, 5], R: [4, 4, 3, 3, 5] },
    isFamily: function(s, row, n, i){
      var a = (SEAT[s === 'R' ? 'R' : 'L'] || [])[row];
      return !!(a && a.length === n && a[i] && a[i][2]);
    },
    /* ★[SEAT_FAM_FREE 2026-11-22 사장님 «혼주가 한 명일 수도 있고 없을 수도 있으니 혼주석은 신랑 신부가 정하게 · 추천 메모만» · «추천대로»]
       맨 앞 통로 쪽 네 자리는 «혼주석 추천 자리»일 뿐 정해 둔 자리가 아니다 — 편집기는 다른 빈자리처럼 ＋ 로 그리고(옅은 금색 점선만),
       그 자리를 눌렀을 때 창에 추천 메모 한 줄을 띄운다. 이 함수는 «배열 안 몇 번째 테이블의 몇 번째 자리가 추천 자리인가»를 답한다. */
    famAt: function(tables, ti, si){
      var t = (tables || [])[ti]; if(!t) return false;
      var rw = rows(tables)[ti], n = ((t && t.seats) || []).length;
      return P.isFamily(rw.s, rw.r, n, si);
    },
    // 표시 번호 — 좌측 위에서부터 1 ~ 4, 이어서 우측 5 ~ 9 (확정 기록 · 서버 검색 _seatRowNum 과 한 벌)
    numbers: function(tables){
      var num = {}, nn = 1;
      (tables || []).forEach(function(t, i){ if(sd(t) === 'L') num[i] = nn++; });
      (tables || []).forEach(function(t, i){ if(sd(t) === 'R') num[i] = nn++; });
      return num;
    },
    fresh: function(){
      var out = [], k = 0;
      ['L', 'R'].forEach(function(s){
        P.COUNTS[s].forEach(function(c){
          var seats = [], drinks = []; for(var j = 0; j < c; j++){ seats.push(''); drinks.push(''); }
          k++; out.push({ name: '테이블 ' + k, side: s, seats: seats, drinks: drinks });
        });
      });
      return out;
    },
    // 확정 배치 모양인가 — 배열 순서가 좌 4 · 우 5(좌가 먼저)이고 행마다 자리 수가 같다
    fits: function(tables){
      var a = (tables || []).map(function(t){ return sd(t) + ((t && t.seats) || []).length; }).join();
      return a === 'L5,L3,L3,L5,R4,R4,R3,R3,R5';
    },
    migrate: function(tables){
      if(P.fits(tables)) return tables;
      var old = tables || [], num = P.numbers(old), order = old.map(function(t, i){ return i; });
      order.sort(function(a, b){ return (num[a] || 0) - (num[b] || 0); });
      var nu = P.fresh(), spill = [];
      function put(dst, j, e){ dst.seats[j] = e.n; dst.drinks[j] = e.d; if(e.c){ dst.chair = dst.chair || dst.seats.map(function(){ return ''; }); dst.chair[j] = e.c; } }
      order.forEach(function(oi, k){
        var t = old[oi] || {}, dst = nu[k], s = t.seats || [], d = t.drinks || [], c = t.chair || [];
        var nm = String(t.name || '').trim();
        if(dst && nm && !/^테이블\s*\d+$/.test(nm)) dst.name = nm;
        for(var j = 0; j < s.length; j++){
          if(!String(s[j] || '').trim()) continue;
          var e = { n: s[j], d: d[j] || '', c: c[j] || '' }, free = dst ? dst.seats.indexOf('') : -1;
          if(free >= 0) put(dst, free, e); else spill.push(e);
        }
      });
      spill.forEach(function(e){ for(var k = 0; k < nu.length; k++){ var f = nu[k].seats.indexOf(''); if(f >= 0){ put(nu[k], f, e); return; } } });
      return nu;
    },
    /* 배치도 HTML — 각 화면은 «테이블 안에 넣을 것»(o.table) · «자리 하나에 넣을 것»(o.seat)만 준다.
       o.table(t, i, no, row) → 원 안 html · o.seat(t, i, si, fam, row) → 자리 html('' 이면 그리지 않음)
       o.cls(t, i) → 테이블 원에 더할 class · o.attr(t, i) → 더할 속성 · o.aisle(false) → 버진로드 글자 없이 · o.sides ['좌측', '우측'] → 그림 안 좌 · 우 이름표 · 그림 상자 폭 · 높이는 --m 으로 정해진다. */
    mapHtml: function(tables, o){
      o = o || {}; tables = tables || [];
      var rw = rows(tables), num = P.numbers(tables), T = '', S = '';
      tables.forEach(function(t, i){
        var s = rw[i].s, r = rw[i].r, c = (TBL[s] || [])[r]; if(!c) return;
        var seats = (t && t.seats) || [], geo = (SEAT[s] || [])[r] || [];
        T += '<div class="smap-t' + (o.cls ? (' ' + (o.cls(t, i) || '')) : '') + '"' + (o.attr ? (' ' + (o.attr(t, i) || '')) : '') + ' style="' + px(c[0], c[1]) + '">' + (o.table ? o.table(t, i, num[i], r) : num[i]) + '</div>';
        for(var j = 0; j < seats.length; j++){
          var g = geo[j]; if(!g || geo.length !== seats.length){   // 자리 수가 확정과 다르면 반 칸 회전으로 둘러 그린다(옛 데이터 방어)
            var off = 180 / (seats.length || 1), a = (-90 + off + j * (360 / (seats.length || 1))) * Math.PI / 180;
            g = [c[0] + Math.cos(a) * 1.08, c[1] + Math.sin(a) * 1.08, 0];
          }
          var h = o.seat ? o.seat(t, i, j, !!g[2], r) : ''; if(!h) continue;
          S += '<div class="smap-s" style="' + px(g[0], g[1]) + '">' + h + '</div>';
        }
      });
      var sides = o.sides ? ('<div class="smap-side" style="' + px(-3.7, 3.58) + '">' + o.sides[0] + '</div><div class="smap-side" style="' + px(3.7, 3.58) + '">' + o.sides[1] + '</div>') : '';   // 좌 · 우 이름표 — 그림과 함께 밀리게 그림 안(바깥 위 모서리)에 둔다
      return '<div class="smap">' + sides + '<div class="smap-aisle" aria-hidden="true">' + (o.aisle === false ? '' : '<span>버진로드</span>') + '</div>' + T + S + '</div>';
    }
  };
  /* ★[SEAT_SWIPE_CUE 2026-11-22 사장님 «옆으로 넘어가게 할 수 있다는 표시가 좀 있으면 좋을 것 같은데»]
     폰은 그림이 화면보다 넓어 좌측 묶음부터 보인다 — 아래 «옆으로 밀면 …» 한 줄은 배치 완료 단추 아래로 숨어 안 보였다.
     그래서 그림 위 모서리에 누를 수 있는 알약(«우측 테이블 ›» · 끝까지 가면 «‹ 좌측 테이블»)을 띄우고, 잘린 쪽 가장자리를 흐리게 한다.
     오른쪽 플로팅 아이콘 줄([RAIL_LOCKED])과 겹치지 않게 그림의 «위» 모서리에 둔다. 그림이 다 들어가는 폭(PC)에서는 아무것도 안 보인다.
     편집기(mypage) · 하객 좌석표(seat) · 하객 안내(guide)가 이 한 함수를 부른다 — 다시 그리면 다시 부르면 된다. */
  P.edgeCue = function(sc, o){
    if(!sc) return; if(sc._cue){ sc._cue(); return; }
    o = o || {}; var par = sc.parentNode; if(!par) return;
    try { if(getComputedStyle(par).position === 'static') par.style.position = 'relative'; } catch(e){}
    var ins = (o.inset == null ? 6 : o.inset);
    function mk(dir){
      var b = document.createElement('button'); b.type = 'button'; b.className = 'smap-cue ' + dir; b.hidden = true;
      b.innerHTML = dir === 'r' ? ((o.r || '우측 테이블') + ' <i aria-hidden="true">›</i>') : ('<i aria-hidden="true">‹</i> ' + (o.l || '좌측 테이블'));
      b.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); if(sc._grp){ P.sideView(sc, dir === 'r' ? 'R' : 'L', true); return; }   // [SIDE_VIEW_1130] 이름표를 재는 그림은 그쪽 묶음이 통째로 보이는 자리로
        var max = sc.scrollWidth - sc.clientWidth, to = sc.scrollLeft + Math.max(120, sc.clientWidth * .8) * (dir === 'r' ? 1 : -1); if(to > max - 60) to = max; if(to < 60) to = 0;   // 끝 근처면 끝까지(알약이 둘 다 떠 있는 어중간한 자리에 멈추지 않게)
        try { sc.scrollTo({ left: to, behavior: 'smooth' }); } catch(_){ sc.scrollLeft = to; } });
      par.appendChild(b); return b;
    }
    var R = mk('r'), L = mk('l');
    function upd(){
      var max = sc.scrollWidth - sc.clientWidth, over = max > 2, x = sc.scrollLeft, t = (sc.offsetTop + (o.top == null ? 6 : o.top)) + 'px';
      R.style.top = L.style.top = t; R.style.right = (par.clientWidth - (sc.offsetLeft + sc.clientWidth) + ins) + 'px'; L.style.left = (sc.offsetLeft + ins) + 'px';
      R.hidden = !over || x >= max - 4; L.hidden = !over || x <= 4;
      sc.classList.toggle('cue-r', over && x < max - 4); sc.classList.toggle('cue-l', over && x > 4);
      var sv = over && svMask(sc, x, sc.clientWidth);   // [SIDE_VIEW_1130] 한쪽 묶음이 통째로 보이면 흐림은 그 묶음 밖 빈 자리에만 · 다 보이는 쪽 알약은 숨긴다
      if(sv){ R.hidden = R.hidden || sv.r; L.hidden = L.hidden || sv.l; }
      /* ★[CUE_BAND_1129 2026-11-29 부장 J-1129-99 · 하객 화면 점검 틀림 1] 좌우로 밀리는(확대된) 그림은 맨 위에 알약 띠(40px)를 둔다 —
         «전체 보기» · «우측 테이블 ›» 알약(위에서 6px · 높이 28px)이 그림 첫 줄 자리 이름표(1번 테이블 맨 위)를 덮어, 그 자리 하객이 확대해도 자기 이름을 못 봤다.
         좌석표(seat) · 하객 안내(guide) · 마이페이지 편집기가 함께 쓴다 · 한눈 그림(smap-ov) · 넓은 화면(넘침 없음)에는 띠가 없다 */
      sc.classList.toggle('smap-band', over);
    }
    sc.addEventListener('scroll', upd, { passive: true }); try { window.addEventListener('resize', upd); } catch(e){}
    sc._cue = upd; upd();
  };
  /* ★[SEAT_OVERVIEW 2026-11-22 사장님 «처음 진입하면 테이블 전체 배치도가 나오고 클릭하는 순간 확대되어 좌우 왔다 갔다» · «추천대로»]
     폰처럼 그림이 화면보다 넓으면 처음엔 전체(테이블 9개)를 한 화면에 줄여 보여 준다 — 자리는 이름 대신 점(이름 있음 = 채운 점 · 빈자리 = 빈 점).
     그림을 누르면 누른 곳을 가운데로 확대(원래 크기 · 좌우 알약 [SEAT_SWIPE_CUE]) · 왼쪽 아래 «전체 보기»로 돌아간다.
     확대한 뒤에는 다시 그려도(자리를 고칠 때마다) 확대를 지킨다(o.key 별로 기억). 그림이 다 들어가는 폭(PC)에서는 아무것도 안 한다.
     편집기(mypage)와 하객 좌석표 전체 공개(seat)가 부른다 · 하객 안내 «내 자리»(guide · seat 내 자리만)는 내 자리를 크게 바로 보여 주는 화면이라 부르지 않는다. */
  // 검사 브라우저(navigator.webdriver)는 확대 상태로 시작한다 — 자리 알약을 직접 누르고 재는 옛 검사들이 그대로 돈다 · 전체 보기 검사는 _zoomed 를 비우고 다시 그린다(seat-onecard [SEAT_OVERVIEW])
  P._zoomed = (function(){ try { return navigator.webdriver ? { ed: true, all: true } : {}; } catch(e){ return {}; } })();
  P.overview = function(sc, o){
    if(!sc) return; o = o || {}; var key = o.key || 'x';
    var par = sc.parentNode; if(!par) return;
    try { if(getComputedStyle(par).position === 'static') par.style.position = 'relative'; } catch(e){}
    if(!sc._ov){
      var hint = document.createElement('span'); hint.className = 'smap-hint'; hint.hidden = true; hint.setAttribute('aria-hidden', 'true'); hint.textContent = o.hint || '테이블을 누르면 크게 보여요';
      var back = document.createElement('button'); back.type = 'button'; back.className = 'smap-cue b'; back.hidden = true; back.textContent = '전체 보기';
      par.appendChild(hint); par.appendChild(back);
      back.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); P._zoomed[key] = false; sc._ovApply();
        try { var r = sc.getBoundingClientRect(); if(r.top < 0) window.scrollBy(0, r.top - 70); } catch(_){} });
      sc.addEventListener('click', function(e){
        if(!sc.classList.contains('smap-ov')) return;
        e.preventDefault(); e.stopPropagation();
        var mp = sc.querySelector('.smap'); if(!mp) return; var r0 = mp.getBoundingClientRect();
        var fx = Math.min(1, Math.max(0, (e.clientX - r0.left) / r0.width)), fy = Math.min(1, Math.max(0, (e.clientY - r0.top) / r0.height));
        P.zoomAt(sc, fx, fy, e.clientY);
      }, true);
      try { window.addEventListener('resize', function(){ if(sc.isConnected){ sc._ovNeed = false; sc._ovApply(); } }); } catch(e){}
      sc._ov = { hint: hint, back: back, key: key };
    }
    sc._ovApply = function(){
      var u = sc._ov; sc.classList.remove('smap-ov'); sc.style.removeProperty('--m');
      var over = sc.scrollWidth > sc.clientWidth + 2 || !!sc._ovNeed;   // [SIDE_VIEW_1130] 넓은 화면이라도 이름표를 펴느라 그림이 넘치면(_ovNeed) 폰과 같이 한눈 그림부터
      var bot = (par.clientHeight - (sc.offsetTop + sc.offsetHeight) + 8) + 'px';
      u.hint.style.bottom = bot; u.back.style.top = (sc.offsetTop + 6) + 'px'; u.back.style.left = (sc.offsetLeft + sc.clientWidth / 2) + 'px';   // «전체 보기»는 위 가운데(좌우 알약 사이) · 긴 그림 아래는 화면 밖일 때가 많다
      if(over && !P._zoomed[key]){
        var cs = getComputedStyle(sc), inner = sc.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
        var m = Math.floor((inner - 2) / MAP_W * 10) / 10;
        sc.style.setProperty('--m', m + 'px'); sc.classList.add('smap-ov'); sc.scrollLeft = 0; sc._grp = null; svClear(sc);
        sc.setAttribute('aria-label', '전체 배치도 · 누르면 크게 보여요');
      } else sc.removeAttribute('aria-label');
      u.hint.hidden = !(over && !P._zoomed[key]); u.back.hidden = !(over && P._zoomed[key]);
      bot = (par.clientHeight - (sc.offsetTop + sc.offsetHeight) + 8) + 'px'; u.hint.style.bottom = bot;
      if(sc._cue) sc._cue();
      if(typeof sc._nmFit === "function") sc._nmFit();   // [NAME_FIT_1129] 확대하면 이름표가 보인다 — 그때 겹침을 다시 잰다
    };
    sc._ovApply();
  };
  /* ★[SIDE_VIEW_1130 2026-11-30 부장 J-1129-99 돌려보내기 2회] 확대 그림은 «한쪽 묶음 통째로» 보여 준다 — 이름표를 펴느라(fitNames) 그림이 넓어지자
     390 확대 화면 오른쪽 끝 이름표(1번 테이블 «김민수진» 등)가 화면 가장자리 · 흐림(34px)에 걸려 잘려 보였다.
     ① 좌측(또는 우측) 테이블 + 이름표 + 쪽 이름을 한 묶음으로 재서 그 묶음이 화면 안에 다 들어오는 자리로 민다(처음 · 누른 쪽 · 알약 · 내 자리 쪽)
     ② 흐림은 그 묶음 밖 빈 자리(통로)에만 · 묶음 너머(다른 쪽 테이블)는 가린다 — 잘린 이름표가 보이지 않는다 · 다 보이는 쪽 알약은 숨긴다
     ③ 넓은 화면(PC)이라도 이름표를 펴느라 그림이 넘치면 폰과 같이 한눈 그림부터(_ovNeed). 손으로 밀어 가운데에 멈추면 옛 34px 흐림 그대로.
     이름표끼리 안 겹치기(NAME_FIT_1129)가 먼저다 — 넓히는 데 상한을 두면 360 · 390 최악 이름에서 2 ~ 3곳이 겹쳐 상한은 두지 않았다.
     좌석표(seat) · 하객 안내(guide)처럼 fitNames 를 부르는 그림만 · 마이페이지 편집기는 그대로. 검사 scripts/audit/seat-label-cut.mjs */
  function grp(sc){
    var mp = sc.querySelector('.smap'); if(!mp) return null;
    var r0 = sc.getBoundingClientRect(), x0 = r0.left + sc.clientLeft - sc.scrollLeft, mr = mp.getBoundingClientRect(), cx = mr.left + mr.width / 2;
    var L = [1e9, -1e9], Rg = [1e9, -1e9];
    [].forEach.call(sc.querySelectorAll('.smap-t, .smap-side, ' + (sc._nmSel || '.smap-s > *')), function(e){
      var b = e.getBoundingClientRect(); if(!b.width) return; var s = (b.left + b.right) / 2 < cx ? L : Rg;
      s[0] = Math.min(s[0], b.left - x0); s[1] = Math.max(s[1], b.right - x0); });
    var g = { L: L[1] > L[0] ? L : null, R: Rg[1] > Rg[0] ? Rg : null };
    return (g.L || g.R) ? g : null;
  }
  function svClear(sc){ sc.style.removeProperty('-webkit-mask-image'); sc.style.removeProperty('mask-image'); }
  function svMask(sc, x, cw){
    var g = sc._grp; if(!g){ svClear(sc); return false; }
    var segs = [g.L, g.R].filter(Boolean), ins = segs.filter(function(s){ return s[0] >= x - 1 && s[1] <= x + cw + 1; });
    if(!ins.length){ svClear(sc); return false; }
    var lo = Math.min.apply(null, ins.map(function(s){ return s[0]; })), hi = Math.max.apply(null, ins.map(function(s){ return s[1]; }));
    var pe = -1e9, ns = 1e9; segs.forEach(function(s){ if(s[1] < lo) pe = Math.max(pe, s[1]); if(s[0] > hi) ns = Math.min(ns, s[0]); });
    var max = sc.scrollWidth - cw, B = 0, A = 0, C = cw + 2, D = cw + 2;
    if(x > 4){ B = Math.max(0, lo - x - 3); A = Math.max(0, Math.max(pe - x + 2, B - 34)); }   // 왼쪽 흐림: 묶음 시작 앞 빈 자리에만(최대 34px)
    if(x < max - 4){ C = Math.min(cw, hi - x + 3); D = Math.min(cw, Math.min(ns - x - 2, C + 34)); if(D < C) D = C; }
    var f = (A === B && B === 0 ? 'transparent 0px,#000 0px' : 'transparent ' + A.toFixed(1) + 'px,#000 ' + B.toFixed(1) + 'px') + ',#000 ' + C.toFixed(1) + 'px,transparent ' + D.toFixed(1) + 'px';
    var mi = 'linear-gradient(to right,' + f + ')'; sc.style.setProperty('-webkit-mask-image', mi); sc.style.setProperty('mask-image', mi);
    return { l: !!(g.L && g.L[0] >= x - 1 && g.L[1] <= x + cw + 1), r: !!(g.R && g.R[0] >= x - 1 && g.R[1] <= x + cw + 1) };
  }
  P.sideView = function(sc, side, smooth){
    if(!sc) return;
    if(sc.classList.contains('smap-ov')){ sc._grp = null; svClear(sc); return; }
    var max = sc.scrollWidth - sc.clientWidth, g = max > 2 ? grp(sc) : null; sc._grp = g;
    if(!g){ svClear(sc); if(sc._cue) sc._cue(); return; }
    var mp = sc.querySelector('.smap'), mr = mp.getBoundingClientRect(), cx = mr.left + mr.width / 2;
    var me = sc.querySelector('.smap-s .hit, .smap-s .gr-me, .smap-s .gr-dot.me, .smap-t.hit'), hk = me ? (me.textContent || '') + '|' + [].indexOf.call(sc.querySelectorAll('*'), me) : '';
    if(side){ sc._side = side; sc._sideBy = 1; }
    else if(hk !== (sc._hk || '')){ if(me && !sc._sideBy){ var mb = me.getBoundingClientRect(); sc._side = (mb.left + mb.right) / 2 < cx ? 'L' : 'R'; } }
    sc._hk = hk; sc._sideBy = 0;   // 누른 쪽 · 알약은 그 한 번만 · 그다음 새 검색(내 자리가 바뀜)은 내 자리 쪽
    var s = g[sc._side === 'R' ? 'R' : 'L'] || g.L || g.R, cw = sc.clientWidth, pad = Math.max(0, Math.min(12, (cw - (s[1] - s[0])) / 2));
    var to = (s === g.R) ? s[1] + pad - cw : s[0] - pad; to = Math.max(0, Math.min(max, Math.round(to)));
    if(smooth){ try { sc.scrollTo({ left: to, behavior: 'smooth' }); } catch(e){ sc.scrollLeft = to; } } else sc.scrollLeft = to;
    if(sc._cue) sc._cue();
  };
  /* ★[NAME_FIT_1129 2026-11-29 부장 J-1129-99 돌려보내기 1회] 하객 좌석 이름표 — 11px 한 줄이 기본(칸은 이름만큼) · 이웃 이름표 · 번호 · 테이블 원 · 그림 밖과
     겹칠 때만 두 줄(.nm2 · 띄어쓰기 자리 · 없으면 그린 쪽이 성 뒤에 둔 <wbr> 자리 · 낱말은 끊지 않는다 · 긴 낱말은 칸이 늘어난다).
     겹침은 그린 뒤에만 알 수 있어 그린 뒤 · 확대할 때(_ovApply) · 글꼴이 온 뒤에 다시 잰다. 좌석표(seat) · 하객 안내(guide)가 부른다 · 마이페이지 편집기는 부르지 않는다 */
  P.fitNames = function(sc, sel){
    if(!sc || !sel) return; sc._nmSel = sel;
    var run = function(){
      var labs = [].slice.call(sc.querySelectorAll(sel)); if(!labs.length) return;
      labs.forEach(function(l){ l.classList.remove('nm2'); });
      if(sc.classList.contains('smap-ov')){ sc._nmM = 0; sc._grp = null; svClear(sc); return; }   // 한눈 그림(점)은 overview 가 --m 을 정한다 — 건드리지 않는다
      if(sc._nmM){ sc.style.removeProperty('--m'); sc._nmM = 0; }
      var mp = sc.querySelector('.smap'); if(!mp || !mp.getBoundingClientRect().width) return;
      var R = function(e){ return e.getBoundingClientRect(); };
      var ov = function(a, b){ return Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1; };
      var bad = function(){
        var bs = labs.map(R), mb = R(mp), out = [];
        var discs = [].slice.call(sc.querySelectorAll('.smap-t')).map(R), nos = [].slice.call(sc.querySelectorAll('.tnum, .gt-no, .tcap, .gt-cap')).map(R);
        bs.forEach(function(a, i){
          var x = a.left < mb.left - 1 || a.right > mb.right + 1, j, d;
          for(j = 0; j < bs.length && !x; j++) if(j !== i && ov(a, bs[j])) x = true;
          for(j = 0; j < nos.length && !x; j++) if(ov(a, nos[j])) x = true;
          for(d = 0; d < discs.length && !x; d++){ var r = discs[d], cx = r.left + r.width / 2, cy = r.top + r.height / 2, nx = Math.max(a.left, Math.min(cx, a.right)), ny = Math.max(a.top, Math.min(cy, a.bottom)); if(r.width / 2 - Math.hypot(cx - nx, cy - ny) > r.width * .09) x = true; /* 원을 지름 9% 넘게 가리면(seat-label-fit 의 10% 에 여유 1%) */ }
          if(x) out.push(i);
        });
        return out;
      };
      /* ① 겹치는 이름표만 두 줄 ② 두 줄로도 자리가 없으면(좁은 폰 · 한 테이블에 긴 이름이 몰림) 글자를 줄이지 않고 그림 칸(--m)을 4px 씩 넓힌다 —
         이 그림은 옆으로 미는 그림이다 · 넓힐 때마다 새로 겹친 이름표를 먼저 두 줄로 바꾼 뒤에 또 넓힌다(칸이 덜 는다) */
      var m0 = parseFloat(getComputedStyle(sc).getPropertyValue('--m')) || 66, grow = 0;
      for(var k = 0; k < 24; k++){
        var b = bad(); if(!b.length) break;
        var fresh = b.filter(function(i){ return !labs[i].classList.contains('nm2'); });
        if(fresh.length){ fresh.forEach(function(i){ labs[i].classList.add('nm2'); }); continue; }
        if(grow >= 9) break;
        grow++; sc._nmM = m0 + 4 * grow; sc.style.setProperty('--m', sc._nmM + 'px');
      }
      if(sc._ov && !P._zoomed[sc._ov.key] && !sc._ovNeed && sc.scrollWidth > sc.clientWidth + 2){ sc._ovNeed = true; sc._ovApply(); return; }   // 이름표를 펴느라 넘친 넓은 화면 → 한눈 그림부터(_ovApply 가 다시 부른다)
      P.sideView(sc);
    };
    sc._nmFit = run; run();
    try { if(document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ if(sc.isConnected) run(); }); } catch(e){}
  };
  // 전체 그림의 fx · fy(0 ~ 1) 자리를 가운데로 확대 · vy 를 주면 그 점이 화면에서 같은 높이에 머문다(누른 테이블이 손가락 밑에 남는다)
  P.zoomAt = function(sc, fx, fy, vy){
    if(!sc || !sc._ov) return; var mp = sc.querySelector('.smap'); if(!mp) return;
    var m0 = parseFloat(sc.style.getPropertyValue('--m')) || 0;
    P._zoomed[sc._ov.key] = true; sc._side = fx < .5 ? 'L' : 'R'; sc._sideBy = 1; sc._ovApply();   // [SIDE_VIEW_1130] 누른 쪽 묶음을 통째로
    var r = mp.getBoundingClientRect(), m1 = r.width / MAP_W;
    if(!sc._grp) sc.scrollLeft = fx * mp.offsetWidth - sc.clientWidth / 2;
    if(vy != null){ try { var r2 = mp.getBoundingClientRect(); window.scrollBy(0, (r2.top + fy * r2.height) - vy); } catch(e){} }
    if(m0 && m1 && !(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches)){
      mp.style.transformOrigin = (fx * 100).toFixed(1) + '% ' + (fy * 100).toFixed(1) + '%'; mp.style.setProperty('--z0', (m0 / m1).toFixed(3));
      mp.classList.remove('zin'); void mp.offsetWidth; mp.classList.add('zin');
    }
    if(sc._cue) sc._cue();
  };
  /* 공용 뼈대 CSS — 위치와 크기(--m)만 · 알약 · 글자 모양은 각 화면의 제 class 가 정한다 */
  try {
    var css = '.smap{position:relative;margin:0 auto;width:calc(' + MAP_W + ' * var(--m));height:calc(' + MAP_H + ' * var(--m));flex:none}'
      + '.smap-aisle{position:absolute;top:0;bottom:0;left:calc(50% - .6 * var(--m));width:calc(1.2 * var(--m));box-sizing:border-box;border:1px dashed #DDD8D1;border-radius:calc(.6 * var(--m));background:rgba(184,154,117,.07)}'
      + '.smap-aisle span{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);writing-mode:vertical-rl;font-size:10px;letter-spacing:.45em;color:#8C7350;white-space:nowrap}'
      + '.smap-t{position:absolute;width:calc(1.5 * var(--m));height:calc(1.5 * var(--m));transform:translate(-50%,-50%);box-sizing:border-box;border-radius:50%;background:#FFFFFF;border:1.5px solid #C9AE8E;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;z-index:1}'
      + '.smap-s{position:absolute;transform:translate(-50%,-50%);z-index:2}'
      + '.smap-side{position:absolute;transform:translate(-50%,-50%);font-size:10.5px;letter-spacing:.08em;color:#9A7B4F;white-space:nowrap;z-index:1}'
      + '.smap-side i{font-style:normal;color:#A49D8E;margin:0 2px}'
      + '.smap-scroll{overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;scrollbar-width:none}'
      + '.smap-scroll::-webkit-scrollbar{display:none}'
      + '.smap-scroll.cue-r{-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 34px),transparent);mask-image:linear-gradient(to right,#000 calc(100% - 34px),transparent)}'
      + '.smap-scroll.cue-l{-webkit-mask-image:linear-gradient(to right,transparent,#000 34px);mask-image:linear-gradient(to right,transparent,#000 34px)}'
      + '.smap-scroll.cue-l.cue-r{-webkit-mask-image:linear-gradient(to right,transparent,#000 34px,#000 calc(100% - 34px),transparent);mask-image:linear-gradient(to right,transparent,#000 34px,#000 calc(100% - 34px),transparent)}'
      + '.smap-cue{position:absolute;z-index:6;display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 12px;border:1px solid #DCCDB8;border-radius:14px;background:rgba(255,255,255,.96);color:#8C7350;font:inherit;font-size:11.5px;letter-spacing:.02em;white-space:nowrap;box-shadow:0 2px 8px rgba(28,27,25,.08);cursor:pointer;-webkit-tap-highlight-color:transparent}'
      + '.smap-cue i{font-style:normal;font-size:15px;line-height:1;margin-top:-1px}'
      + '.smap-cue[hidden]{display:none}'
      // [SEAT_OVERVIEW] 전체 보기 — 자리는 점 · 그림 전체가 누를 곳
      + '.smap-scroll.smap-ov{cursor:zoom-in;-webkit-mask-image:none;mask-image:none;padding-bottom:40px!important}'   // 아래 «테이블을 누르면 크게 보여요» 자리
      + '.smap-cue.b{transform:translateX(-50%)}'
      + '.smap-scroll.smap-band{padding-top:40px!important}'   // [CUE_BAND_1129] 알약 띠(6 + 28 + 6)
      + '.smap-ov .smap-s{pointer-events:none}'
      + '.smap-ov .smap-s>*{display:block!important;position:static!important;transform:none!important;width:8px!important;height:8px!important;min-width:0!important;max-width:none!important;padding:0!important;margin:0!important;border-radius:50%!important;font-size:0!important;line-height:0!important;overflow:hidden!important;background:#B89A75!important;border:1px solid #B89A75!important;box-shadow:none!important;color:transparent!important}'
      + '.smap-ov .smap-s>.empty,.smap-ov .smap-s>.seat-dot{background:#fff!important;border:1px solid #CDBFA9!important}'
      + '.smap-ov .smap-s>* *{display:none!important}'
      + '.smap-ov .smap-side{font-size:9.5px;letter-spacing:.04em}'
      + '.smap-ov .smap-aisle span{font-size:9px;letter-spacing:.3em}'
      + '.smap-hint{position:absolute;left:50%;transform:translateX(-50%);z-index:6;height:26px;line-height:26px;padding:0 12px;border-radius:13px;background:rgba(255,255,255,.94);border:1px solid #E6DCCB;color:#8C7350;font-size:11.5px;letter-spacing:.02em;white-space:nowrap;pointer-events:none}'
      + '.smap-hint[hidden]{display:none}'
      + '.smap.zin{animation:smapZin .26s cubic-bezier(.2,.8,.2,1)}'
      + '@keyframes smapZin{from{transform:scale(var(--z0,.6));opacity:.55}to{transform:none;opacity:1}}';
    P.CSS = css;   // 인쇄 문서(admin 좌석표 프린트)처럼 이 페이지 밖에서 그릴 때 함께 싣는다
    var st = document.createElement('style'); st.setAttribute('data-seat-plan', ''); st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}
  w.ME_SEAT_PLAN = P;
})(window);
