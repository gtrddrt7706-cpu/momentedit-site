/* ★★[BGM_PREVIEW_1024 2026-10-24 사장님 «고객이 진행하면서 나레이션과 함께 들어볼 수 있게 해야 할 거 아니야» · «노래도 이벤트마다 들어 보게 하고 그래야 선택을 하지» ·
   «우리가 리스트를 만들면 그 안에서 고객이 ‹이 시간에는 이 노래가 좋겠어› 선택할 수 있게» · «그걸 또 분위기를 볼 수 있게 직접 나레이션과 들어 볼 수 있게» · 질문 답 «고객이 고름»]
   식순 화면(order-preview.html) 구간 음악 — 고르기 줄 · 곡 카드 ▶(그 곡을 깐 이 순간 첫 나레이션) · 이 순간 전체 듣기 아래로 까는 소리.
   · 목록은 스튜디오가 정한다(assets/bgm-picks.js · cust 구간 · 축사 · 편지 하위 칸) — 고객은 그 안에서만 고른다 · 올리기 · 직접 곡은 입장만(entry-music.js)
   · 자리 = 그 구간의 첫 담긴 순간 쪽 «고르기» 칸 맨 아래 «‹순간› 음악» 줄 하나 · 같은 구간의 다음 순간에는 다시 두지 않는다(흐름 음악 줄 «…부터 이어져요» 그대로)
     축사 · 편지 = «음악과 함께»를 고르면 그 줄 아래 곡 고르기(bgm-form.js 가 subHtml 을 부른다 · «음악 없이»면 없음)
   · 처음엔 아무 곡도 눌린 모양이 아니다(BOSS_WAY 1) · 아래 한 줄 «고르지 않으시면 ‹1순위›로 준비해요» · 고르면 «‹곡›으로 준비해요»(줄 수가 그대로)
   · 저장 S.bgm[구간] = { k: 곡 번호 } · 축사 · 편지 S.bgm.S5 · S6 = { m:'bed', k } (assets/bgm-slots.js clean) — 당일 콘솔은 그 곡을 구간 기본으로 쓴다
   · 소리는 로그인한 두 분(마이페이지 안)에게만 — 마이페이지 → GAS(ritualFileGet · key 'bed' · id 'list' 또는 곡 번호) → 드라이브 «ME_구간곡»(입장 «스튜디오가 고른 곡»과 같은 길)
     공개 미리보기(마이페이지 밖)는 곡 이름 · 한 줄만 · ▶ 대신 «마이페이지에서 들어 볼 수 있어요» · 아무것도 받지 않는다
   · 크기 = 당일 콘솔과 같은 엔진 값(엔진 큐의 duck · live.duck — 빌더 줄 dk · ldk) · 낮춤 0.4초 · 올림 1.2초 · 음성 0.4초 앞 낮춤 · 줄 사이는 버틴다(이음 보호 3.5초 안) ·
     축배 «위하여» 차례가 끝나면 축배 크기로 0.6초에(디렉터 GO 자리를 미리 듣기 시계로) · 곡이 없으면 그 구간은 나레이션만(오류 없이) · 미리 듣기 길이는 늘리지 않는다
   · 소리 하나(ONE_SOUND) — 곡 카드 ▶ 를 누르면 다른 소리는 멈추고, 다른 소리를 틀면 곡 카드 소리는 멈춘다
   ★★[BGM_FIX_1030 2026-10-30 BGM 섹션 · GPT(Ultra) 합의] 곡 번호 = 곡마다 하나(B01 …) — 번호로는 구간을 알 수 없어 누름이 구간(data-seg)을 함께 건넨다 ·
     가사가 있는 곡(vocal) = (★[SONG_ROW_PLAIN_1101] 곡 이름 옆 «노래»는 뺐다) 고르면 아래 한 줄 «가사가 있는 곡이라 안내 말씀 때는 더 작게 깔려요» · 깔릴 때 나레이션 · 사람 구간 vocalExtra(−6) ·
     음악 전체 크기 musicTrim(−3.1 dB · 콘솔 «음악 볼륨»과 같은 값) · 미리 낮추기 0.8초(박수 뒤 줄은 1.5초) ·
     닫는 인사 곡(M6)은 닫는 나레이션 뒤 목례 · 박수부터(그 줄 동안은 앞 곡을 낮게) · 축배 곡(M7)은 «위하여» 뒤 강조 위치에서 0.6초에 — 당일 콘솔과 같다 */
(function(){
  'use strict';
  if(window.BgmBed) return;
  var D=document, P=window.BgmPicks;
  if(!P) return;
  var CUST=P.SEGS.filter(function(s){ return s.cust; });
  var SUB={};   /* ★[ONE_FLOW_1106] 축사 · 편지 «음악과 함께» 아래 곡 고르기 칸은 없다 — «음악과 함께 / 조용히»만 고른다 · 곡은 본식 M4 가 잇는다 · 되살리지 말 것 */

  function e(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
  function St(){ return window.S||{}; }
  function RO(){ return window.RitualOpen||null; }
  function emb(){ try{ return typeof EMBED!=='undefined'&&!!EMBED&&window.parent&&window.parent!==window; }catch(x){ return false; } }
  function post(type,data){ try{ window.parent.postMessage({type:type,data:data},window.location.origin); return true; }catch(x){ return false; } }
  function save(){ try{ if(typeof _persist==='function') _persist(); }catch(x){} }
  function ico(n){ try{ return n==='stop'?ICO_STOP:ICO_PLAY; }catch(x){ return ''; } }
  function toast1(t){ try{ if(typeof _noteToast==='function'){ _noteToast(t); return; } }catch(x){} try{ if(typeof toast==='function') toast(t,3000); }catch(x){} }
  function PR(){ var p={}; try{ p=(window.ENG&&ENG.RitualCue&&ENG.RitualCue.PARAM)||{}; }catch(x){}
    var dk=p.duck||{}; return { speech:num(p.duckSpeech,-16), music:num(p.duckMusic,-8), toast:num(p.toastLevel,0), toastUp:num(p.toastUpMs,600),
      down:num(dk.downMs,num(p.fadeDownMs,400)), up:num(dk.upMs,num(p.fadeUpMs,1200)), lead:num(dk.leadMs,800), aft:num(dk.afterMs,0), cos:dk.curve==='dbcos', voc:num(p.vocalExtra,-6), talk:num(p.duckTalk,-20), trim:num(p.musicTrim,-3.1), song:num(p.songGain,7) }; }
  function num(v,d){ return (typeof v==='number'&&isFinite(v))?v:d; }   /* ★[SEAM_BG08] 크기 비교의 기본값 — 유한한 숫자면 그대로(0 dB 도 정상 음악값) · 없거나 NaN 일 때만 −90 · «want||-90» 금지(0 을 무음으로 읽어 내림 대신 올림 · lpLevel 이 일찍 돌아갔다) */
  function gainOf(db){ var p=PR(); return db<=-80?0.00003:Math.pow(10,(db+p.trim+p.song)/20); }   /* [BGM_FIX_1030] 음악 전체 크기(musicTrim) · [LISTEN_LOOK_LEVEL_1101 ②] 곡 보정(songGain +7 · 곡 −23 LUFS → 나레이션 −16 기준) */
  /* [LISTEN_LOOK_LEVEL_1101 ②] 음악 버스 끝 리미터 — 곡 카드와 같은 값(−1 dB · 20:1 · 2ms · 150ms) · 이 순간 전체 듣기 곡이 모두 이 길로 */
  var BUS=null;
  /* ★★[BGM_TIMING2_1101] 피크 ≤ −1 dBTP — 리미터(압축기)만으로는 못 막았다(OfflineAudioContext 4배 오버샘플 실측 · 축배 0 dB 진입 · −2 dBTP 곡 + 3.9 dB = 피아노 +0.35 · 북 +1.07 dBTP · 크롬 압축기는 자동 보정 이득이 붙고 순간 피크를 놓친다)
       → 압축기 뒤에 천장(WaveShaper · 4배 오버샘플 · −2.5 dBFS · 무릎 −3.9 dBFS 아래는 그대로 · 위는 부드럽게 · 실측 북 −1.29 · 피아노 −2.45 · 큰 마스터 −2.32 dBTP) · 말 아래(−16) · 큐 사이(−8) 크기는 천장에 닿지 않는다(곡 −2 dBTP + 순 −4.1 dB = −6.1) · 곡 카드(+7 dB)도 같은 길 */
  var CEIL_DB=-2.5;
  function mkBus(a){ var lim=a.createDynamicsCompressor(); lim.threshold.value=-1; lim.ratio.value=20; lim.attack.value=0.002; lim.release.value=0.15; lim.knee.value=0;
    var w=null; try{ w=a.createWaveShaper(); var n=4097, cv=new Float32Array(n), C=Math.pow(10,CEIL_DB/20), K=C*0.85; for(var i=0;i<n;i++){ var x=i/(n-1)*2-1, ax=Math.abs(x); cv[i]=(x<0?-1:1)*(ax<=K?ax:K+(C-K)*Math.tanh((ax-K)/(C-K))); } w.curve=cv; w.oversample='4x'; w.connect(a.destination); }catch(x){ w=null; }
    lim.connect(w||a.destination); lim._ceil=w; return lim; }   /* 들어가는 곳 = 압축기 · 그 뒤 천장 → 스피커 */
  function bus(a){ if(BUS&&BUS.a===a) return BUS.n; try{ var l=mkBus(a); BUS={ a:a, n:l }; return l; }catch(x){ return a.destination; } }
  function voc(f){ var s=P.byF(f); return !!(s&&s.vocal); }
  /* 노래 곡이 깔린 동안 나레이션 · 사람 구간(큐 사이 −8 보다 낮은 크기)은 vocalExtra 만큼 더 낮게 — 콘솔 duckTo 와 같은 자 */
  function vx(db,f){ var p=PR(); return (db>-80&&db<p.music-0.5&&voc(f))?db+p.voc:db; }

  /* ── 구간 · 순간 ── */
  function onOf(k){ if(k==='guest'||k==='_close') return true; var R=RO(); try{ return !!(R&&R.onOf(St(),k))&&!(typeof _mkOff==='function'&&_mkOff(k)); }catch(x){ return false; } }
  function seq(){ var R=RO(); try{ return R?R.bodySeq(St()):[]; }catch(x){ return []; } }
  /* 그 구간의 첫 담긴 순간 — 고르기 줄이 서는 쪽(본식 차례 · 없으면 목록 차례) */
  function chooser(sg){ var on=sg.ks.filter(onOf); if(on.length<2) return on[0]||null; var q=seq();
    on.sort(function(a,b){ var i=q.indexOf(a), j=q.indexOf(b); return (i<0?99+sg.ks.indexOf(a):i)-(j<0?99+sg.ks.indexOf(b):j); }); return on[0]; }
  function nameOf(k){ if(k==='welcome'&&St().welcomeKind==='thanks') return '감사문';   /* [THANKS_SWAP_1122] 감사문 = 감사 인사 자리의 판 */ var R=RO(); try{ return R?String(R.nameOf(k,St())||''):''; }catch(x){ return ''; } }   /* ★[B2_NA_24 2026-11-06 BATCH2 나24] 감사문을 고른 날 음악 고르기 제목 · 한눈에 보기 구간 이름 = «감사문» · 서약 날은 «혼인 서약» 그대로 · 구간 · 곡 · 차례는 그대로 */
  function labelOf(sg){ var d=P.seg(sg); if(!d) return ''; if(d.slot) return (d.slot==='S5'?'축사':'편지'); var k=chooser(d); if(k==='free'||k==='letter') return '본식'; var n=nameOf(k); return (n&&n!==k)?n:d.nm; }   /* [BGM_FIX_1030] 엔진 이름표가 없는 순간(guest · _close)은 열쇠가 그대로 돌아온다 — 구간 이름(하객 맞이 · 닫는 인사)으로 */   /* 감사 인사 ~ 덕담을 다 뺀 날 첫 순간이 축사 · 편지면 그 칩 줄 이름(«축사 음악»)과 겹친다 */
  /* 고른 곡 번호 · 실제로 쓸 곡(안 골랐으면 1순위) */
  function picked(sg){ return P.custK(St(),sg); }
  /* ★★[CARRY_SAME_1101 사장님 «음악이 연달아 있으면 그냥 그 곡으로 이어서 가는 게 좋지 않아?»] 이 구간이 시작되기 바로 앞 순간에 흐르던 곡 — { sg: 앞 구간, f: 곡 } · 모르면 null ·
       축사 · 편지 «음악과 함께»(M4S5 · M4S6) = 바로 앞은 여는 말(본식 곡 M4) · 그 밖 = 식순 차례상 바로 앞 순간의 구간 ·
       앞이 입장 · 맞절(입장 곡) · 구간 곡이 없는 순간(식전 영상) · 목록 칸(그때 어느 곡일지 모른다 · 당일 콘솔은 지금 흐르는 곡으로 정한다)이면 null */
  function prevOf(sg,dp){ var d=P.seg(sg); dp=dp|0; if(!d||dp>12) return null; var pk='';
    if(d.slot) pk='M4';
    else { var k0=chooser(d); if(!k0) return null; var q=seq().filter(onOf), i=q.indexOf(k0); if(i<1) return null; var kp=q[i-1]; if(kp==='entry'||kp==='matjeol') return null; pk=segAt(kp); }
    var pd=pk&&P.seg(pk); if(!pd||(P.loopy?P.loopy(pk):pd.multi)||pk===sg) return null;   /* [DAYLONG_1101] 이어 트는 목록(M4 · M6)도 그때 어느 곡일지 모른다 */ var f=effD(pk,dp+1); return f?{ sg:pk, f:f }:null; }
  function prevF(sg,dp){ var p=prevOf(sg,dp); return p?p.f:''; }
  /* 앞 순간 곡을 그대로 잇는가 — 잇는다면 앞 구간 · 곡(두 분이 이 구간에서 다른 곡을 골랐으면 null) */
  function carried(sg){ var p=prevOf(sg); return (p&&P.carryOf&&P.carryOf(St(),sg,p.f))?p:null; }
  /* ★★[DETAIL_R5_1101 규칙 1] 곡 계획은 BgmPicks.plan 한 곳 — 담긴 순간(segOn) · 앞 구간(prevSeg) · 틀 수 있는 곡(snd 면 받을 수 있는 곡만 · 대체곡) · 이어짐 · 중복(목록 칸은 예약 · 앞 목록 곡을 빼거나 맨 뒤로)
       intended(snd=false) = 화면 표시(곡 줄 · 차례) · sound(snd=true) = 미리 듣기가 실제로 트는 곡 · S 는 바꾸지 않는다 · 당일 콘솔 segPlan 도 같은 함수 */
  function segOn(sg){ var d=P.seg(sg); if(!d||!d.ks) return false; if(d.slot&&!bedOn(d.slot)) return false; return d.ks.some(onOf); }
  function prevSeg(sg){ var d=P.seg(sg); if(!d) return ''; if(d.slot) return 'M4'; var k0=chooser(d); if(!k0) return ''; var q=seq().filter(onOf), i=q.indexOf(k0); if(i<1) return ''; var kp=q[i-1]; if(kp==='entry'||kp==='matjeol') return ''; var pk=segAt(kp); return pk===sg?'':(pk||''); }
  var PLN={ k:'', a:null, b:null };
  function planOf(snd){ if(!P.plan) return null; var key=''; try{ key=JSON.stringify(St().bgm||{})+'|'+JSON.stringify(St().on||{})+'|'+seq().join(',')+'|'+AV.st+'|'+Object.keys(AV.set).join(','); }catch(x){} if(PLN.k!==key){ PLN.k=key; PLN.a=null; PLN.b=null; }
    var w=snd?'b':'a'; if(!PLN[w]){ try{ PLN[w]=P.plan(St(),{ on:segOn, prev:prevSeg, have:snd?has:null }); }catch(x){ PLN[w]={}; } } return PLN[w]; }
  function ordOf(sg,dp){ if(P.loopy&&P.loopy(sg)&&!dp){ var pl=planOf(false); if(pl&&pl[sg]&&pl[sg].list.length) return pl[sg].list.slice(); } return P.order?P.order(St(),sg,prevF(sg,dp),segOn):(P.PICKS[sg]||[]).slice(); }
  function effD(sg,dp){ var k=picked(sg); if(k) return k; var c=P.carryOf?P.carryOf(St(),sg,prevF(sg,dp)):''; if(c) return c; if(isList(sg)){ var o=ordOf(sg,dp); return o[0]||''; } var L=P.list(sg); return L[0]?L[0].f:''; }
  function eff(sg){ return effD(sg,0); }
  /* ★[DAYLONG_1101] 고른 곡 줄 아래 한 줄 — 분 = 그 구간 순간들의 엔진 시간 합(말 est + 사람 구간 live.est · 당일 콘솔 빌드 · 두 분 식순 그대로) */
  var LONG={ M4:{ ks:['welcome','vow','ring','declare','bless','free','letter','song'], t:'고른 곡이 먼저 흐르고, 이어서 나머지 피아노 곡이 차례로 흘러요' }, M6:{ ks:['_close','_photo'], t:'고른 곡이 먼저 흐르고, 사진 찍는 동안 다른 곡이 차례로 이어져요' } };
  var MIN={ key:'', v:{} };
  function minOf(sg){ var L=LONG[sg], g=null; if(!L) return 0; try{ g=window.ENG; }catch(x){} if(!g||!g.RitualCue) return 0; var key=''; try{ key=JSON.stringify(St()); }catch(x){}
    if(MIN.key!==key){ MIN.key=key; MIN.v={}; } if(MIN.v[sg]!=null) return MIN.v[sg]; var sec=0;
    try{ (g.RitualCue.build(St(),{mode:'console'}).cues||[]).forEach(function(c){ if(L.ks.indexOf(c.k)<0) return; sec+=(+c.est||0)+((c.live&&(+(c.live.fullEst||c.live.est)||0))||0); }); }catch(x){ sec=0; }
    return (MIN.v[sg]=sec>0?Math.max(1,Math.round(sec/60)):0); }
  function longLine(sg){ var L=LONG[sg]; if(!L) return ''; var m=minOf(sg); return '<p class="bgm-note bed-long">'+e(picked(sg)?L.t:(sg==='M6'?'사진 찍는 동안까지 ':'')+'여러 연주곡이 차례로 이어져요')+(m?' · 약 '+m+'분':'')+'</p>'; }   /* ★[GPT_R1_LONG] 고르지 않은 기본 상태(1순위부터)에도 여러 곡이 이어진다는 한 줄 */   /* ★[M6_LONG_WHERE_1125] 닫는 인사(1분) 칸에 «약 14분»만 있으면 고객이 «인사가 14분?»으로 읽었다 — 고르지 않은 줄도 고른 줄(«사진 찍는 동안…»)처럼 어디까지인지 말한다 */
  /* ★[DETAIL_R1_1101 ①] 고른 곡(없으면 1순위) 파일이 아직 없어 다음 곡이 대신 흐르면 — 줄 아래 · 미리 듣기 한 줄 «준비 중이라 지금은 ‹곡› 곡이 대신 흘러요»(★[SUB_JOSA_1123] ‹Summer›이 처럼 곡 이름에 따라 조사가 틀려 «곡이»로 붙인다) */
  function subOf(sg){ if(!emb()||AV.st!=='ok'||!sg) return ''; var f=eff(sg), h=effHas(sg); if(!f||!h||h===f||has(f)) return ''; var p=P.byF(h); return p?p.t:''; }
  function subLine(sg,cls){ var t=subOf(sg); return t?'<'+(cls||'p')+' class="bgm-note bed-sub-note">준비 중이라 지금은 ‹'+e(t)+'› 곡이 대신 흘러요</'+(cls||'p')+'>':''; }
  function carryLine(sg){ var c=carried(sg); return c?e(labelOf(c.sg))+'에서 흐르던 곡이 그대로 이어져요':''; }
  /* ★[GHIBLI_ADD_1101] 실제로 깔 곡 — 고른 곡(없으면 1순위)의 파일이 드라이브에 아직 없으면 그 구간 목록(고객이 보는 곡만 · fill 아님)에서 파일이 있는 다음 곡 · 콘솔 segPlan 과 같은 차례(BgmPicks.order) ·
       곡 줄 · 접힌 줄에는 원래 곡 이름 그대로(이 함수는 소리만 정한다) */
  function effHas(sg){ var pl=planOf(true); if(pl&&pl[sg]) return pl[sg].first||'';   /* [DETAIL_R5_1101 규칙 1] 담긴 구간은 계획 그대로(대체곡 포함) */ var f=eff(sg); if(has(f)) return f; var L=P.PICKS[sg]||[], o=ordOf(sg).filter(function(x){ return L.indexOf(x)>-1; }), i=o.indexOf(f), c=i<0?o:o.slice(i+1).concat(o.slice(0,i));
    for(var j=0;j<c.length;j++){ if(has(c[j])) return c[j]; } return ''; }
  function bedOn(id){ var S=St(); return !!(S.bgm&&S.bgm[id]&&S.bgm[id].m==='bed'); }
  /* 이 순간에 흐르는 구간 — 당일 콘솔 segOfCue 와 같은 갈래(입장 · 맞절 = 입장 곡 · 식전 영상 · 축가 = 자체 소리 · 없음) */
  function segAt(k){
    if(k==='guest') return 'M1'; if(k==='candle') return 'M2';
    if(k==='free'||k==='letter') return 'M4';   /* ★[ONE_FLOW_1106 · 옛 NO_SWAP_SONG_1031 «음악과 함께» 곡 칸 판단은 걷음] 축사 · 편지 = 본식 M4 그대로(«음악과 함께»면 말 아래 −20 · «조용히»면 정적 · 크기는 엔진 표) — 옛 M4S5 · M4S6 곡 칸은 없다 */
    if(/^(welcome|vow|ring|declare|bless)$/.test(k)) return 'M4';
    if(k==='song') return 'M4';   /* ★[BGM_TIMING2_1101] 축가 순간은 M4 로 못 박는다(앞 곡 잇기면 축사 곡 M4S5 가 축가 여는 말 · 맺는 말에 샜다 · 콘솔 segOfCue 와 같게) */
    if(k==='tribute') return 'M5'; if(k==='_close') return 'M6'; if(k==='toast') return 'M7'; if(k==='table') return 'M8';
    return ''; }
  function songAt(k){ if(k==='matjeol'||(k==='entry'&&(entMulti()||entRest()))) return entOn()?ENT_F:'';   /* [ENTRY_UNDER_1101] 입장 장면이 끝난 뒤 남은 줄(받는 말)도 입장 곡 */ var sg=segAt(k); if(!sg) return ''; return effHas(sg); }
  /* ★★[ENTRY_CARRY_1101 사장님 «진행»] 입장 곡 이어 듣기 — 맞절 «이 순간 전체 듣기»(늘) · 입장(여러 순간을 이어 들을 때만 · 혼자 들을 때는 입장 장면 EntryMusic 이 맡는다)에
       두 분이 고른 입장 곡(EntryMusic.carry)을 '@ENT' 한 파일로 깐다 · 크기는 입장 엔진 체계(곡 −12 LUFS · intro · under · BED_TRIM) — 구간 곡 보정(+7)은 걸지 않는다(gf) ·
       맞절은 «도착»(문 열림 + 60초 = 장면 끝)부터 · 짧은 판이 거기까지 못 담으면 판 안에서 25초가 남는 가장 늦은 자리 · 이어 듣기 입장 → 맞절은 같은 소리 그대로(다시 시작 없음) ·
       입장 곡을 안 골랐으면 '' (나레이션만 · 맞절 흐름 줄 아래 «입장 곡을 고르시면 함께 들려요») */
  var ENT_F='@ENT', ENT={ sig:'' };
  /* ★★[ENTRY_UNDER_1101 사장님 «여기서 계속 노래가 흘러야 하는 거 아니야? 맞절까지 노래가 끝나고 멘트가 나오는데?» · «맞절에서는 노래가 중간에 끊어졌어»]
       입장 곡이 멘트 도중에 끝나지 않게 — 종전 «도착에서 25초가 남는 자리»(ENT_NEED)는 맞절 «잔잔하게»(멘트만 20초+) + 행동 멈춤 + 여운이면 모자랐다.
       ① 남아야 할 길이 = 뜸 + 그 순간(이어지는 입장 · 맞절 줄까지) 줄마다 실제 길이(받은 나레이션 duration · 행동 줄 멈춤) + 줄 사이 + 여운 8초(5 + 3)
       ② 시작 자리 = «도착»(문 열림 + 60초) · 거기서 ① 만큼 안 남으면 판 안에서 ① 만큼 남는 가장 늦은 자리
       ③ 판 전체가 ① 보다 짧으면 판 끝 3초 전에 같은 판의 강조(hook) 자리로 3초 겹쳐 잇는다(entArm) — 멘트 도중 0 인 순간이 없다 */
  var ENT_LEAD=6, ENT_TAIL=8, ENT_GAP=1, ENT_XF=3, DUR={};
  function entRest(){ try{ return typeof LP!=='undefined'&&!!LP.entRest; }catch(x){ return false; } }
  function lpQ(){ try{ return (typeof LP!=='undefined'&&LP.q)||[]; }catch(x){ return []; } }
  function durWarm(){ lpQ().forEach(function(st){ var u=st&&st.src; if(!u||typeof u!=='string'||DUR[u]!=null) return; DUR[u]=0; try{ var a=new Audio(); a.preload='metadata'; a.onloadedmetadata=a.ondurationchange=function(){ if(isFinite(a.duration)&&a.duration>0) DUR[u]=a.duration; }; a.src=u; }catch(x){} }); }
  function lineSec(st){ if(st.act||st.said) return (st.ms||4000)/1000; if((st.talk||st.talk2||st.skip)&&st.ms>0) return st.ms/1000;   /* [ONE_FLOW_1106 검토 A ①] 두 분 · 손님 차례 줄은 실제 머무름(st.ms · _prDur)으로 — 글 길이로 세면 hushSoon 이 빗나간다 */ var d=st.src&&DUR[st.src]; if(d>0) return d; var t=String(st.txt||''); return t?Math.max(2,t.length/6.5):((st.ms||5000)/1000); }   /* 받은 길이 · 아직이면 글 길이로 */
  function entNeed(k){ var q=lpQ(), i=0, s=ENT_LEAD+ENT_TAIL, on=false; try{ i=Math.max(0,LP.i||0); }catch(x){}
    for(var j=i;j<q.length;j++){ var st=q[j]; if(!st) continue; var mine=st.k===k||(on&&(st.k==='entry'||st.k==='matjeol'));
      if(!mine){ if(on) break; continue; } on=true; s+=lineSec(st)+ENT_GAP; }
    return s; }
  function entOn(){ try{ if(!emb()||!window.EntryMusic||!EntryMusic.carryHas||!EntryMusic.carryHas()) return false; var sg=EntryMusic.carrySig(); if(ENT.sig&&ENT.sig!==sg){ var o=BUF[ENT_F]; if(o){ ENT.turn=(ENT.turn||0)+1; delete BUF[ENT_F]; if(o.st==='wait'){ var cs=o.cb; o.cb=[]; ENT.sig=sg; cs.forEach(function(c){ entWant(c); }); } } } ENT.sig=sg; return true; }catch(x){ return false; } }   /* ★[DETAIL_R1_1101 ⑦] 받는 중에 곡이 바뀌어도 새 곡으로 다시 받는다(옛 요청은 버린다) */
  function entMulti(){ try{ return typeof LP!=='undefined'&&!!LP.range&&!!LP.range.ks&&LP.range.ks.length>1; }catch(x){ return false; } }
  function entWant(cb){ var o=BUF[ENT_F]; if(o&&o.st==='ok'){ if(cb) cb(o.b); return; } if(o&&o.st==='wait'){ if(cb) o.cb.push(cb); return; }
    var sig0='', tk=ENT.turn=(ENT.turn||0)+1; try{ sig0=EntryMusic.carrySig(); }catch(x){}
    o=BUF[ENT_F]={ st:'wait', b:null, cb:cb?[cb]:[], sig:sig0, tk:tk };
    var fin=function(x){ if(BUF[ENT_F]!==o||ENT.turn!==tk) return; var sg1=''; try{ sg1=EntryMusic.carrySig(); }catch(e2){} if(sg1!==sig0){ delete BUF[ENT_F]; var cs0=o.cb; o.cb=[]; if(cs0.length) cs0.forEach(function(c){ entWant(c); }); else entWant(); return; }   /* [DETAIL_R1_1101 ⑦] 요청한 곡(sig) · 차례(turn)가 지금과 다르면 버린다 */ o.st=x?'ok':'fail'; o.b=x?x.buf:null; o.ext=x||null; o.used=Date.now(); if(!x) delete BUF[ENT_F]; var cs=o.cb; o.cb=[]; cs.forEach(function(c){ try{ c(o.b); }catch(e2){} }); if(x) prune(); };   /* [BED_LOAD_1101 ④] 입장 곡도 셋 안에 센다 */
    try{ EntryMusic.carry().then(fin,function(){ fin(null); }); }catch(x){ fin(null); } }
  /* 입장 곡 크기 — 말 아래(under) · 큐 사이(intro) · 크게(0 · 축배와 같은 크기 자리) 에 BED_TRIM · 곡 gain(−12 LUFS) */
  function entGf(x){ return function(db){ if(db<=-80) return 0.00003; var d=db>=-0.5?0:(db>=PR().music-0.5?x.intro:x.under); return x.gain*Math.pow(10,(d+x.trim)/20); }; }
  /* 곡 판 안의 시작 자리(초) — 입장(이어 듣기) = 문 열림에 멘트 끝이 닿게(뜸 6초 + 멘트 + 숨 0.3초 앞) · 맞절 = 도착(H + 60) */
  /* ★★[ENTRY_HOOK_PV_1114 2026-11-14 BGM 섹션 · GPT 라운드 1 후보 ③] 뜸 없는 길(화촉 직후 · ENTRY_HUSH — 입장 곡이 무음에서 구호와 같은 순간에 시작)은 «먼저 흐른 6초»를 빼지 않는다.
       종전: 이 길도 «뜸 6초 + 구호 + 0.3초 앞»(H − 6 − V − 0.3)에서 시작 — 뜸이 없으니 강조 자리(문 열림 H)가 구호 끝 5.3초 뒤(설계 0.3초 · 구호 길이를 모르면 15초로 어림해 1.4초 뒤).
       고침 = 그 구호 줄(st0)을 받으면 «구호 말끝 + 0.3초 = 강조 자리»가 되게 — 구호 말 길이는 실제로 트는 그 파일(받은 길이 − 앞 · 뒤 무음 NarrPad) · 표에 없는 소리(두 분 목소리)는 장면이 잰 V · 그것도 없으면 받은 길이 ·
             파일 앞 무음만큼 더 늦게(말끝 기준) · 입장 곡 · 구호가 함께 시작하는 것, 화촉 곡 2초 내림 + 정적 1초(ENTRY_HUSH) · 연습 입장 준비 5초(PR_WAY_198 ⑩)는 그대로.
       뜸 있는 길(앞 곡 없이 입장부터 · st0 없음)은 종전 셈 그대로 · 검사 scripts/audit/pv-fix-1114.mjs ③ */
  /* ★★[ENTRY_RATE_1115 2026-11-15 BGM 섹션 · GPT 라운드 3 16] 구호 말 길이는 «틀 빠르기»로 나눈다 — 두 분 AI 줄을 고른 빠르기로 미리 들을 때(VOICE_TUNE · TEMPO_PREVIEW = playbackRate «고른 ÷ 만든») 빌더가 그 줄에 거는 값과 같은 식(st.up && st.couple → _upRate).
       종전: 파일 길이 그대로 — 1.2배로 틀면 말끝이 당겨져 강조가 말끝 3.5초 뒤. 그대로: 나레이션 · 구운 줄(빠르기 1) · 검사 scripts/audit/pv-r3-1115.mjs 16 */
  function rateOf(st0){ var r=1; try{ if(st0&&st0.up&&st0.couple&&typeof _upRate==='function') r=+_upRate(st0.up)||1; }catch(e){} return (r>0.3&&r<3)?r:1; }
  function callOf(st0,x){ var d=st0&&st0.src?DUR[st0.src]:0, pd=null; try{ if(st0&&st0.file&&String(st0.src||'').indexOf(st0.file)>-1&&window.NarrPad) pd=NarrPad.of(st0.file); }catch(e){}
    var r=rateOf(st0); if(pd&&d>0) return { hd:pd[0]/1000/r, v:Math.max(0.5,d-(pd[0]+pd[1])/1000)/r }; return { hd:0, v:(x.V!=null?x.V:(d>0?d:15))/r }; }   /* [ENTRY_RATE_1115] */
  function entAt(k,st0){ var o=BUF[ENT_F], x=o&&o.ext; if(!x) return 0; var t;
    /* ★★[ENTRY_LEAD_CALL_1115 2026-11-15 BGM 섹션 · GPT 라운드 3 15] 뜸 있는 길(«입장부터 듣기» · 입장 곡 6초 뒤 구호) — 그 뜸 줄(st0 = 구호 줄)을 받으면 구호 말 길이를 실제로 트는 파일로 센다(callOf · 뜸 없는 길과 같은 셈).
         종전: 장면이 잰 V(입장 쪽을 열어 본 날만 · 장면 쉼 늘림이 든 값) 또는 15초로 어림 — 실제 구호 19.8초면 강조가 말끝 4.1초 전(V 를 아는 날도 0.2초 전 · 설계 0.3초 뒤).
         그대로: 앞 6초 뜸(ENT_LEAD) · 구호 줄을 모르는 길(줄 이동 · 늦은 곡)은 종전 셈 · 검사 scripts/audit/pv-r3-1115.mjs 15 */
    if(k==='entry'&&!entRest()){ var c0=st0?callOf(st0,x):{ hd:0, v:x.V!=null?x.V:15 }; t=x.H-ENT_LEAD-c0.hd-c0.v-0.3; } else { var need=entNeed(k); t=x.arrive; if(t+need>x.end) t=x.end-need; }   /* [ENTRY_UNDER_1101] ② */
    t=Math.max(x.o,Math.min(t,x.end-1)); return t-x.o; }
  /* ★★[ENTRY_LATE_FILE_1115 2026-11-15 BGM 섹션 · GPT 라운드 3 14] 화촉 직후 입장(뜸 없는 길) — 입장 곡 파일이 구호 시작보다 늦게 오면(LTE · 큰 곡) 그동안 지난 시간만큼 뒤에서 시작한다.
       종전: 늦게 와도 «구호와 함께 시작했을 때»의 자리(entAt)에서 시작 — 강조 자리가 늦은 만큼 밀렸다(1.5초 늦으면 말끝 +1.8초 · 재 본 값 +2.3초 · 설계 0.3초).
       고침 = 시작 자리 = 구호 말끝 + 0.3초가 강조 자리가 되는 곡 자리(callOf 셈 그대로 · ENTRY_HOOK_PV_1114) + 구호가 시작된 뒤 지난 초 · 곡 끝 1초 앞을 넘지 않는다 · 돌려준 값이 음수면 곡 앞부분이 모자란 것.
       그대로: 크기 · 1.5초 올림 · 화촉 곡 2초 내림 + 정적 1초(ENTRY_HUSH) · 제때 온 곡의 자리 · 검사 scripts/audit/pv-r3-1115.mjs 14 */
  /* ★★[ENTRY_LATE_MUSIC_1115 2026-11-15 BGM 섹션 · GPT 라운드 3 13] 같은 길 — 강조 자리가 곡 앞(직접 올린 곡을 0:05 에 고른 날)이라 곡 앞부분이 «구호 + 0.3초»보다 짧으면
       곡을 처음부터 구호와 함께 틀지 않고, 모자라는 만큼 늦게 들어온다(강조 자리는 고른 그대로 · BGM_FIRST_1013 «사장님이 귀로 고른 자리가 먼저»).
       종전: 곡 처음(0초)에서 구호와 함께 시작 — 강조가 구호 말끝 14초 전에 지나갔다. 입장 장면(entry-scene LATE_MUSIC «목소리가 먼저 · 음악은 뒤에»)과 당일 콘솔(같은 ES.plan)이 이미 이렇게 한다.
       그대로: 강조 자리가 넉넉한 곡(추천 곡 · 뒤 소절 hooks) · 화촉 곡 내림 + 정적 1초 · 늦게 들어올 때도 1.5초 올림 · 검사 scripts/audit/pv-r3-1115.mjs 13 */
  function entHushAt(st0,el){ var o=BUF[ENT_F], x=o&&o.ext; if(!x) return 0; var c0=callOf(st0,x); return Math.min(x.H-c0.hd-c0.v-0.3+(el||0),x.end-1)-x.o; }
  function atOf(f,st,lead){ if(BED.cur.f===f&&BED.cur.src) return 0; if(f===ENT_F) return entAt(st&&st.k,lead?st:null);   /* [ENTRY_LEAD_CALL_1115] lead = 순간 첫 줄 뜸(lpLead) — 입장이면 그 줄이 구호 */ if(LPB.keep[f]!=null) return LPB.keep[f]; try{ if(st&&!entMulti()&&dayAt(st.k)===f&&ordOf('M4').filter(has)[0]!==f) return hookOf(f); }catch(x){} try{ var _s1=P.byF(f); if(_s1&&_s1.startFirst&&_s1.start!=null) return Math.max(0,+_s1.start); }catch(x){} return 0; }   /* ★[PONYO_FIRST_1122] 첫 곡이라도 startFirst 곡(하객 맞이 포뇨)은 강조 자리(주제 18.2초)부터 — 당일 콘솔 첫 곡과 같다 */   /* ★[SCREEN_SOUND_1102 2] 순간 하나 = 당일 시간표 그 자리 곡 · 목록 둘째 곡부터는 강조 자리에서(당일 목록이 넘길 때와 같다) · 첫 곡은 처음(0초) */

  /* ── 있는 곡(드라이브 목록) · 곡 받기 — 마이페이지 안에서만 ── */
  var AV={ st:'', set:{}, t:null, cb:[] };   /* [DETAIL_R1_1101 ②] cb = 목록을 기다리는 듣기 */
  function has(f){ return !!f&&AV.st==='ok'&&!!AV.set[f]; }
  function avDone(){ var cs=AV.cb; AV.cb=[]; cs.forEach(function(c){ try{ c(); }catch(x){} }); }
  function avWait(){ return emb()&&AV.st!=='ok'&&AV.st!=='fail'; }
  function list(){ if(!emb()||AV.st==='wait'||AV.st==='ok') return; AV.st='wait';
    AV.t=setTimeout(function(){ if(AV.st==='wait'){ AV.st='fail'; repaint(); avDone(); } },60000);
    if(!post('momentedit:ritualFileGet',{key:'bed',id:'list'})){ clearTimeout(AV.t); AV.st='fail'; } }
  var BUF={};   // 곡 번호 → { st:'wait'|'ok'|'fail', b:AudioBuffer, cb:[] }
  /* ★★[PR_MUSIC_ONCE_1125 2026-11-25 사장님 «음악 불러오는 중이에요 · 넘길 때마다 계속 나오게 하지 말고 · 처음 클릭하면 전체 로딩 · 넘길 때마다 로딩 없게 처음 한 번만»]
       연습(처음부터 · 골라서 · 이어서)을 시작할 때 그 흐름에 쓰는 곡을 «받은 파일 그대로»(RAW · 압축된 mp3 바이트) 한꺼번에 받아 둔다 — 풀어 둔 곡(BUF · AudioBuffer · 곡 하나 약 60MB)은 셋 한도(BUF_MAX) 그대로 ·
       순간을 넘길 때는 서버를 다시 부르지 않고 RAW 에서 바로 푼다(1초 안 · «불러오는 중» 한 줄이 1.5초 문턱을 넘지 않는다) · 받은 바이트는 이 화면을 닫을 때까지 */
  var RAW={}, PRE={};
  function rawDecode(f,o){ var ac=ctx(); if(!ac){ done(f,null,'M6'); return; } try{ var p=ac.decodeAudioData(RAW[f].slice().buffer,function(b){ done(f,b); },function(){ done(f,null,'M6'); }); if(p&&p.catch) p.catch(function(){}); }catch(x){ done(f,null,'M6'); } }
  function want(f,cb){ if(!f||!emb()){ if(cb) cb(null); return; } if(f===ENT_F){ entWant(cb); return; } var o=BUF[f];
    if(o&&o.st==='ok'){ o.used=Date.now(); if(cb) cb(o.b); return; } if(o&&o.st==='wait'){ if(cb) o.cb.push(cb); return; }
    o=BUF[f]={ st:'wait', b:null, cb:cb?[cb]:[] }; o.t=setTimeout(function(){ if(o.st==='wait') done(f,null,'L5'); },90000);
    if(RAW[f]){ rawDecode(f,o); return; }   /* [PR_MUSIC_ONCE_1125] 받아 둔 바이트에서 바로 */
    if(PRE[f]) return;   /* 받는 중 — 도착하면 아래 손잡이가 BUF 도 채운다 */
    if(!post('momentedit:ritualFileGet',{key:'bed',id:f})) done(f,null,'L6'); }
  /* [PR_MUSIC_ONCE_1125] 한꺼번에 받기 — 둘씩 · 곡마다 60초 · onProg(받은 수, 전체) · onDone(못 받은 수) · 이미 있는 곡(RAW · 풀어 둔 곡)은 센 것으로 친다 */
  function rawGet(f,cb){ if(RAW[f]||(BUF[f]&&BUF[f].st==='ok')){ cb(true); return; } if(PRE[f]){ PRE[f].push(cb); return; } PRE[f]=[cb]; var t=setTimeout(function(){ var cs=PRE[f]; if(!cs) return; delete PRE[f]; cs.forEach(function(c){ try{ c(false); }catch(x){} }); },60000); PRE[f].t=t;
    if(!(BUF[f]&&BUF[f].st==='wait')&&!post('momentedit:ritualFileGet',{key:'bed',id:f})){ clearTimeout(t); delete PRE[f]; cb(false); } }
  function runFiles(ks){ var o=[], add=function(f){ if(f&&f!==ENT_F&&o.indexOf(f)<0) o.push(f); }; (ks||[]).forEach(function(k){ if(k==='matjeol'||k==='entry') return; var d=dayAt(k); add(d); songsOf(k).forEach(add); }); return o; }
  function prefetch(ks,onProg,onDone){ var fin=false, finish=function(bad){ if(fin) return; fin=true; if(onDone) onDone(bad); };
    if(!emb()){ finish(0); return; } sess(); list();
    var go=function(){ var fs=runFiles(ks), ent=((ks||[]).indexOf('matjeol')>-1||(ks||[]).indexOf('entry')>-1)&&entOn(), tot=fs.length+(ent?1:0), got=0, bad=0, i=0, run=0;
      if(!tot){ finish(0); return; } var tick=function(ok){ got++; if(!ok) bad++; if(onProg) onProg(got,tot); if(got>=tot) finish(bad); else next(); };
      var next=function(){ while(run<2&&i<fs.length){ run++; (function(f){ rawGet(f,function(ok){ run--; tick(ok); }); })(fs[i++]); } };
      if(onProg) onProg(0,tot); if(ent) want(ENT_F,function(b){ tick(!!b); }); next(); };
    if(AV.st==='ok'||AV.st==='fail') go(); else { AV.cb.push(go); setTimeout(function(){ if(!fin&&AV.st!=='ok') go(); },8000); } }
  function prefetchNeed(ks){ if(!emb()||AV.st==='fail') return 0; list(); if(AV.st!=='ok') return 1;   /* 곡 목록이 아직이면 받을 것이 있다고 본다(창에서 기다린다) */ var n=0; runFiles(ks).forEach(function(f){ if(!RAW[f]&&!(BUF[f]&&BUF[f].st==='ok')) n++; }); if(((ks||[]).indexOf('matjeol')>-1||(ks||[]).indexOf('entry')>-1)&&entOn()&&!(BUF[ENT_F]&&BUF[ENT_F].st==='ok')) n++; return n; }
  function done(f,b,ec){ var o=BUF[f]; if(!o) return; clearTimeout(o.t); o.st=b?'ok':'fail'; o.b=b; o.used=Date.now(); if(!b){ delete BUF[f]; LPB.err=LPB.err||{}; LPB.err[f]=ec||'L4'; } var cs=o.cb; o.cb=[]; cs.forEach(function(c){ try{ c(b,ec||(b?'':'L4')); }catch(x){} }); if(b) prune(); }
  /* ★[BED_LOAD_1101 ④] 풀어 둔 곡(AudioBuffer · 2.5MB 곡 하나가 약 60MB)은 셋까지만 — 아이폰은 넘치면 디코딩이 조용히 실패한다 · 지금 흐르는 곡 · 받는 곡 · 지금 줄 곡 · 다음 순간 곡 · 곡 카드는 지우지 않는다 · 입장 곡(@ENT)도 센다 · 다시 필요하면 다시 받는다 */
  var BUF_MAX=3;
  function keepSet(){ var k={}; [BED.cur&&BED.cur.f, LPB.f, LPB.pend, CARD.f, PF.busy].forEach(function(f){ if(f) k[f]=1; }); var st=curStep();
    if(st){ try{ var f1=fileFor(st); if(f1) k[f1]=1; var nk=nextK(st.k), f2=nk?songAt(nk):''; if(f2) k[f2]=1; var nq=(typeof LP!=='undefined'&&LP.q)?LP.q[LP.i+1]:null; if(nq){ var f3=fileFor(nq); if(f3) k[f3]=1; } songsOf(st.k).forEach(function(f4){ if(f4) k[f4]=1; }); }catch(x){} } return k; }   /* ★[NO_RELIFT_1102] 지금 순간이 받아 둔 곡(축배 = 잇는 곡 + 축배 곡 M7)도 지킨다 — 닫는 인사 곡을 받으며 M7 이 지워져 «위하여» 뒤 축배 곡이 안 나던 자리 */   /* [DETAIL_R2_1101 ①] 바로 다음 줄 곡(말씀 · 낭독 «음악과 함께»)도 지키기 */
  function prune(){ var ks=Object.keys(BUF).filter(function(f){ var o=BUF[f]; return o&&o.st==='ok'&&o.b; }); if(ks.length<=BUF_MAX) return; var keep=keepSet(), n=ks.length;
    ks.sort(function(a,b){ return (BUF[a].used||0)-(BUF[b].used||0); }); for(var i=0;i<ks.length&&n>BUF_MAX;i++){ if(keep[ks[i]]) continue; delete BUF[ks[i]]; n--; } }   /* ec = 못 받은 까닭 코드(서버 · 연결) */
  window.addEventListener('message',function(ev){ var d=ev&&ev.data; if(!d||ev.origin!==window.location.origin||d.type!=='momentedit:ritualFileData'||d.key!=='bed') return;
    if(d.id==='list'){ clearTimeout(AV.t); if(d.ok&&Array.isArray(d.songs)){ AV.set={}; d.songs.forEach(function(x){ var f=x&&String(x.f||'').toUpperCase(); if(f) AV.set[f]=1; }); AV.st='ok'; if(MW.after) warmK(MW.after); } else AV.st='fail'; repaint(); avDone(); return; }
    var f=String(d.id||'').toUpperCase(), pre=PRE[f]; if(!BUF[f]&&!pre) return;
    if(pre){ delete PRE[f]; clearTimeout(pre.t); }   /* [PR_MUSIC_ONCE_1125] */
    if(!d.ok||!d.data){ var m=/\(코드 ([A-Z]\d)/.exec(String(d.error||'')); if(pre) pre.forEach(function(c){ try{ c(false); }catch(x){} }); if(BUF[f]) done(f,null,d.ecode||(m&&m[1])||'L4'); return; }
    try{ var bin=atob(d.data), n=bin.length, u=new Uint8Array(n); for(var i=0;i<n;i++) u[i]=bin.charCodeAt(i);
      if(pre){ RAW[f]=u; pre.forEach(function(c){ try{ c(true); }catch(x){} }); }   /* [PR_MUSIC_ONCE_1125] 받은 바이트를 둔다 */
      if(!BUF[f]) return; var ac=ctx(); if(!ac){ done(f,null,'M6'); return; }
      var p=ac.decodeAudioData(pre?u.slice().buffer:u.buffer,function(b){ done(f,b); },function(){ done(f,null,'M6'); }); if(p&&p.catch) p.catch(function(){}); }catch(x){ if(pre) pre.forEach(function(c){ try{ c(false); }catch(y){} }); if(BUF[f]) done(f,null,'M6'); } });   /* ★[BED_LOAD_1101 ③] 받았는데 못 풂 = M6(이 기기가 소리 파일을 열지 못했어요 · 형식이나 메모리) */

  /* ── 소리 — 곡 하나 · 크기 마디 하나(바꿀 때 3초 겹쳐 넘긴다) ── */
  var AC=null;
  /* ★[BED_LOAD_1101 사장님 «노래가 안 흐르는데?» · 아이폰] iOS 는 Web Audio 가 벨소리 무음 스위치를 따른다 — 나레이션(HTMLAudio)은 나오는데 곡만 안 나올 수 있다 · 소리 길을 열 때 재생 세션으로(iOS 17+ · 없으면 그대로) */
  function sess(){ try{ var s=navigator.audioSession; if(s&&s.type!=='playback') s.type='playback'; }catch(x){} }
  /* ★★[IOS_GESTURE_1107 2026-11-07 사장님 아이폰 실청 «하객 맞이 이 순간 전체 듣기 — 나레이션은 나오는데 곡이 안 들림»] 첫 방문은 곡이 탭 6 ~ 7초 뒤에 와서 그때 start 하면 아이폰이 막는다 —
       입장 장면(entry-music.js)과 컨텍스트 하나(window.__ME_AC)를 같이 쓰고 · 화면을 누를 때마다(touchend · click · 잡기 단계) resume + 무음 한 칸을 실제로 start 해 길을 풀어 둔다(곡은 늦게 와도 그 길로).
       종전 «탭에 resume 만»(무음 start 없음 · 마이페이지 안에서만)은 걷었다 — 두 파일에 같은 두 함수 · 먼저 읽힌 쪽이 잡기를 건다 */
  function meAC(){ var w=window, a=w.__ME_AC; if(a&&a.state!=='closed') return a; var C=w.AudioContext||w.webkitAudioContext; if(!C) return null; try{ a=new C({latencyHint:'playback'}); }catch(x){ try{ a=new C(); }catch(y){ return null; } } w.__ME_AC=a; return a; }
  function meUnlock(){ try{ var ss=navigator.audioSession; if(ss&&ss.type!=='playback'&&!(typeof _micLive==='function'&&_micLive())) ss.type='playback'; }catch(x){} var a=meAC(); if(!a) return null;   /* ★[IOS_GESTURE_1107 검토 G] 마이크가 열려 있으면 세션을 «재생»으로 바꾸지 않는다(집 규칙 _asPlay · IOS_PLAY_SESSION — 녹음 중 스크롤 · «멈추기» 탭이 녹음을 자르지 않게) */
    try{ if(a.state!=='running'){ var r=a.resume(); if(r&&r.catch) r.catch(function(){}); } }catch(x){} try{ var b=a.createBuffer(1,1,22050), z=a.createBufferSource(); z.buffer=b; z.connect(a.destination); z.start(0); }catch(x){} return a; }
  if(!window.__ME_TAP){ window.__ME_TAP=1; ['touchend','click'].forEach(function(t){ D.addEventListener(t,function(){ try{ if(window.parent===window) return; }catch(x){} meUnlock(); },true); }); }   /* [IOS_GESTURE_1107 검토 G] 마이페이지 안(식순 화면을 품은 쪽)에서만 — 공개 미리보기는 첫 탭에 세션을 바꾸지 않는다(▶ 를 누를 때 wake) */
  function ctx(){ if(AC) return AC; sess(); AC=meAC(); return AC; }
  function Voice(){ return { src:null, g:null, f:'', t0:0, off:0, want:-90 }; }
  function sgOfStart(f){ try{ var q=(typeof LP!=='undefined'&&LP.q)?LP.q:[], i=(typeof LP!=='undefined')?LP.i:-1, c=[curStep(), q[i+1], q[i-1]], pl=planOf(AV.st==='ok');
    for(var j=0;j<c.length;j++){ var st=c[j]; if(!st) continue; var sg=st._base||segAt(st.k); if(!sg) continue; if(effHas(sg)===f) return sg; if(pl&&pl[sg]&&pl[sg].list&&pl[sg].list.indexOf(f)>-1&&P.loopy&&P.loopy(sg)) return sg; }
    if(BED.cur&&BED.cur.f===f) return BED.cur.seg||''; return ''; }catch(x){ return ''; } }   /* ★[DETAIL_R4_1101 ⑧] 이 곡이 깔린 구간 — 지금 줄 · 다음 줄 · 앞 줄 차례로 «그 구간 곡이 이 곡인가»(목록 칸은 목록에 있나) · 같은 곡을 잇는 중이면 앞 소리의 구간 · 모르면 '' */
  var BED={ cur:Voice(), who:'' };   // who = 'lp'(이 순간 전체 듣기) · 'card'(곡 카드 ▶)
  /* ★[ONE_FLOW_1106 ⑥] 본식(M4) 곡이 의도적 무음(축가 · «조용히» · 선언 앞)으로 꺼졌다가 본식 안에서 다시 오르면(«음악과 함께» 편지 · 축사) — 끊긴 그 곡을 꺼진 자리부터 잇는다
       (무음 동안 흘러간 시간 · 목록이 넘긴 곡이 아니다) · 예외: 선언 뒤 박수는 새 곡(DECLARE_LIFT · 아래 _go 가 지운다) · 다른 곡이 깔리면(play 새 소리) 지운다 · 끝내기 · 새 시작(lpEnd)도 지운다 */
  function cutKeep(v,db,ms){ try{ if(v!==BED.cur||BED.who!=='lp'||!v.src||v.f===ENT_F) return; var cs=curStep(), sg=cs?(cs._base||segAt(cs.k)):''; if(sg!=='M4') return; var w=num(v.want,-90);
    if(db<=-60&&w>-60){ LPB.cut={ f:v.f, pos:posOf(v)+Math.max(0.05,ms/1000) }; return; }
    if(db>-60&&w<=-60&&LPB.cut){ var c=LPB.cut; LPB.cut=null; var _lv=liveBy(cs); if(cs.k==='declare'||(_lv&&_lv.newSong)) return;   /* 선언 · 선언 뒤 박수 = 새 곡(되살리지 않는다 · 검토 A-2) */ if(BUF[c.f]&&BUF[c.f].st==='ok'&&swapSrc(v,BUF[c.f].b,c.pos,c.f,0.05)){ LPB.f=c.f; if(LPB.lf) LPB.lf={ sg:'M4', f:c.f }; } } }catch(x){} }
  function ramp(v,db,ms,fall){ var a=AC; if(!a||!v.g) return; if(LPB.noMus&&v===BED.cur&&v.f!==LPB.noMus.f&&db>-60){ var _q=curStep(); if(_q&&_q.k===LPB.noMus.k) db=-90; else LPB.noMus=null; }   /* ★[GPT_R1_NOMUS] «음악 없이 먼저»인 순간 동안 앞 곡을 다시 올리지 않는다(화면 = 소리) · 새 곡이 오거나 순간이 바뀌면 풀린다 */ if(v===BED.cur&&BED.who==='lp'&&db<=-60&&num(v.want,-90)>-60){ LPB.hushF=v.f; LPB.hzL=[v.f].concat((LPB.hzL||[]).filter(function(x){ return x!==v.f; })).slice(0,3); }   /* [MEANING_R2_1102 DECLARE_LIFT] 들리다 꺼진 곡 */ cutKeep(v,db,ms); v.want=db; var now=a.currentTime, g=v.g.gain; try{ var _to=v.gf?v.gf(db):gainOf(db), _rc=(window.ENG&&ENG.RitualCue)||window.RitualCue; if(_rc&&_rc.dbRamp&&PR().cos&&_rc.dbRamp(g,a,Math.max(0.00003,_to),Math.max(0.05,ms/1000))) return;   /* ★[LAYER7_DUCK_1108] 당일 콘솔과 같은 dB 코사인 */ g.cancelScheduledValues(now); g.setValueAtTime(Math.max(0.00003,g.value),now); if(fall&&db<=-60) g.exponentialRampToValueAtTime(Math.max(0.00003,_to),now+Math.max(0.05,ms/1000));   /* [ARRIVE_SETTLE_PV_1114] fall = 무음까지 dB 직선(당일 콘솔 esdDuck 과 같은 모양) */ else g.linearRampToValueAtTime(_to,now+Math.max(0.05,ms/1000)); }catch(x){} }   /* [ENTRY_CARRY_1101] gf = 입장 곡 크기 체계 */
  function startVoice(f,db,fadeMs,at){ var a=ctx(), o=BUF[f]; if(!a||!o||!o.b) return null; var v=Voice(); v.seg=sgOfStart(f);   /* [DETAIL_R4_1101 ⑧] 이 곡이 깔린 구간(v.sg 는 소리 마디 · 다른 이름) */
    try{ v.src=a.createBufferSource(); v.src.buffer=o.b; v.src.loop=f!==ENT_F&&!(o.b.duration>LIST_XF*2+1); if(f===ENT_F&&o.ext) v.gf=entGf(o.ext); v.g=a.createGain(); v.g.gain.value=0.00003; v.g.connect(bus(a));
      v.sg=a.createGain(); v.src.connect(v.sg); v.sg.connect(v.g);   /* [ENTRY_UNDER_1101] 입장 곡은 판 끝에서 겹쳐 잇는다(곡마다 작은 크기 마디) · ★[DETAIL_R1_1101 ⑧] 구간 곡도 같은 길 — 판이 짧으면 끝 3초 전 처음(강조 자리)으로 3초 겹쳐 잇는다(종전 src.loop 맞붙임 · 판이 7초 이하일 때만 그대로) */
      var off=Math.max(0,Math.min(o.b.duration-0.5,at||0)); v.src.start(0,off); v.t0=a.currentTime; v.off=off; v.f=f; hearOn(f); ramp(v,db,fadeMs); if(f===ENT_F) entArm(v); else listArm(v); }catch(x){ return null; }
    return v; }
  /* ★[ENTRY_UNDER_1101 ③] 입장 곡 판이 끝나기 3초 전 — 같은 판의 강조(hook) 자리에서 새로 걸고 3초 겹쳐 넘긴다(멈추면 v.src 가 바뀌어 걸지 않는다) */
  function entArm(v){ clearTimeout(v.rt); var a=AC, s=v.src; if(!a||!s||!s.buffer) return; var b=s.buffer, left=b.duration-(v.off+(a.currentTime-v.t0));
    v.rt=setTimeout(function(){ if(v.src!==s||!AC) return; var x=(BUF[ENT_F]||{}).ext, h=x?Math.max(0,Math.min(b.duration-ENT_XF*2-1,x.H-x.o)):0, n=AC.currentTime;
      try{ var s2=AC.createBufferSource(), g2=AC.createGain(); s2.buffer=b; g2.gain.value=0.0001; s2.connect(g2); g2.connect(v.g); s2.start(0,h);
        g2.gain.setValueAtTime(0.0001,n); g2.gain.linearRampToValueAtTime(1,n+ENT_XF); var og=v.sg.gain; og.cancelScheduledValues(n); og.setValueAtTime(Math.max(0.0001,og.value),n); og.linearRampToValueAtTime(0.0001,n+ENT_XF);
        var os=s, osg=v.sg; setTimeout(function(){ try{ os.stop(); os.disconnect(); osg.disconnect(); }catch(e){} },ENT_XF*1000+200);
        v.src=s2; v.sg=g2; v.off=h; v.t0=n; LPB.relay=(LPB.relay||0)+1; entArm(v); }catch(e){} },Math.max(0,left-ENT_XF)*1000); }
  /* ★★[DAYLONG_1101] 이어 듣기(순간 둘 이상)에서 이어 트는 목록 칸(감사 인사 ~ 덕담 M4 · 닫는 인사 M6) 곡이 끝나기 3초 전 — 그 목록의 다음 곡(받아 둔 것)으로 3초 겹쳐 넘긴다 ·
       다음 곡이 아직 없으면 같은 곡이 이어진다(판 반복) · 그 순간만 들을 때는 고른 곡 그대로 · 넘긴 곡은 그 구간의 다음 줄들이 잇는다(LPB.lf) */
  /* [DETAIL_R1_1101 ⑧ · DAYLONG_1101] 같은 크기 마디(v.g) 안에서 소리만 바꿔 끼운다 — 새 소리를 3초에 올리고 옛 소리를 3초에 내린다 · 지금 곡(BED.cur)은 그대로라 줄 크기 · 선언 연출 · 여운 시계가 끊기지 않는다 */
  function swapSrc(v,b,at,f,xf){ var a=AC; if(!a||!v.g||!b) return false; var n=a.currentTime, X=xf>0?xf:LIST_XF;   /* [ONE_FLOW_1106 ②] 겹침 초 = 구간마다(본식 M4 8초 · 그 밖 3초) */
    try{ var s2=a.createBufferSource(), g2=a.createGain(); s2.buffer=b; s2.loop=!(b.duration>X*2+1); g2.gain.value=0.0001; s2.connect(g2); g2.connect(v.g); var off=Math.max(0,Math.min(b.duration-X*2-1,at||0)); s2.start(0,off);
      g2.gain.setValueAtTime(0.0001,n); g2.gain.linearRampToValueAtTime(1,n+X); var os=v.src, og=v.sg;
      if(og){ og.gain.cancelScheduledValues(n); og.gain.setValueAtTime(Math.max(0.0001,og.gain.value),n); og.gain.linearRampToValueAtTime(0.0001,n+X); }
      setTimeout(function(){ try{ if(os){ os.onended=null; os.stop(); os.disconnect(); } if(og) og.disconnect(); }catch(e){} },X*1000+200);
      if(v.f!==f){ hearOff(v.f); hearOn(f); } v.src=s2; v.sg=g2; v.off=off; v.t0=n; v.f=f; LPB.relay=(LPB.relay||0)+1; listArm(v); return true; }catch(e){ return false; } }
  function hookOf(f){ var s0=P.byF(f); return (s0&&s0.start!=null)?Math.max(0,+s0.start):0; }
  /* ★[REPEAT_RULE_1107 ③] 같은 곡을 다시 이을 때 — 강조 자리(SONGS.start)가 없으면 곡 길이 40% 쯤부터(전주부터 다시 들리지 않게 · 콘솔과 같은 BgmPicks.hookAt) */
  function reHook(f,b){ return P.hookAt?P.hookAt(f,b?b.duration:0):hookOf(f); }
  /* ★[REPEAT_RULE_1107 ④] 한 곡 칸(화촉 · 부모님께 인사 · 축배)이 곡보다 길면 — 같은 칸 다음 곡(계획 alt)으로 겹쳐 넘긴다 */
  function oneNow(){ var st=curStep(); if(!st||BED.who!=='lp') return ''; var sg=st._base||segAt(st.k), d=sg&&P.seg(sg); return (d&&P.loopy&&!P.loopy(sg)&&!d.entry)?sg:''; }
  function altNext(sg,f){ var pl=planOf(AV.st==='ok'), r=pl&&pl[sg]; if(!r) return ''; var L=[r.first].concat(r.alt||[]), i=L.indexOf(f); if(i<0) return '';   /* 지금 곡이 그 칸 곡이 아니면(앞 곡이 잇는 중 · 축배 줄의 본식 곡 등) 넘기지 않는다 */ for(var j=i+1;j<L.length;j++){ if(L[j]&&has(L[j])) return L[j]; } return ''; }
  function lfSeg(){ var st=curStep(); if(!st||BED.who!=='lp'||!entMulti()) return ''; var sg=st._base||segAt(st.k); return (sg&&P.seg(sg)&&P.seg(sg).loop)?sg:''; }
  /* ★★[REPEAT_FIX_1107 ①] 들린 기록(곡 · 처음 들린 시각 · 들린 초) — 빌려 오기 칸(M8 · M6 · M8L)은 이 기록으로 그 칸 목록을 다시 짠다(BgmPicks.plan heard · now · 콘솔과 같은 규칙) · 화면 계획 표시는 그대로(ordOf) */
  var HEARD={}; function nowS(){ return (typeof performance!=='undefined'?performance.now():Date.now())/1000; }
  function hearOn(f){ if(!f||f===ENT_F||BED.who!=='lp') return; var h=HEARD[f]||(HEARD[f]={ t0:nowS(), seg:lfSeg()||'', sec:0 }); if(h.on==null) h.on=nowS(); h.last=nowS(); h.lseg=lfSeg()||h.seg; }
  function hearOff(f){ var h=f&&HEARD[f]; if(h&&h.on!=null){ h.sec+=nowS()-h.on; h.on=null; h.last=nowS(); } }
  function heardMap(){ var o={}, n=nowS(); Object.keys(HEARD).forEach(function(f){ var h=HEARD[f], sec=h.sec+(h.on!=null?n-h.on:0); if(sec>=20) o[f]={ t0:h.t0, seg:h.seg, sec:sec, last:h.on!=null?n:h.last, lseg:h.lseg }; }); return o; }
  function playOrd(sg){ if(P.REPLAN&&P.REPLAN[sg]&&BED.who==='lp'){ try{ var r=P.plan(St(),{ on:segOn, prev:prevSeg, have:has, heard:heardMap(), now:nowS(), seg:sg }); if(r&&r[sg]&&r[sg].list.length) return r[sg].list.slice(); }catch(x){} } return ordOf(sg); }
  function lfNext(sg,f){ var o=playOrd(sg).filter(has), i=o.indexOf(f); if(!o.length) return ''; for(var j=1;j<=o.length;j++){ var x=o[(Math.max(0,i)+j)%o.length]; if(x!==f) return x; } return ''; }
  function listArm(v){ clearTimeout(v.lt); var a=AC, s=v.src; if(!a||!s||!s.buffer||v.f===ENT_F) return; var sg0=lfSeg(), sgA=sg0?'':oneNow(), X=(sg0&&P.xfOf)?P.xfOf(sg0):LIST_XF, d=P.lenOf?P.lenOf(v.f,s.buffer.duration):s.buffer.duration, left=d-posOf(v);   /* [REPEAT_FIX_1107 ③] 곡 끝 = min(파일, 원곡 len) */ if(!(d>X*2+1)) X=LIST_XF; if(!(d>X*2+1)) return;   /* 아주 짧은 곡(17초 이하)은 3초 겹침 그대로 */   /* [ONE_FLOW_1106 ②] 본식 M4 = 8초 전에 겹쳐 넘김 */
    var n0=sg0?lfNext(sg0,v.f):(sgA?altNext(sgA,v.f):''); if(n0&&!BUF[n0]) want(n0);   /* 미리 받기 */
    v.lt=setTimeout(function(){ if(v.src!==s||!AC) return; var sg=BED.cur===v?lfSeg():'', nf=sg?lfNext(sg,v.f):'';
      var cs=BED.cur===v?curStep():null; if(nf&&cs&&(cs.talk||cs.talk2||(sg==='M4'&&(personal(cs)||cs.quiet)))){   /* ★[MEANING_R2_1102 LIST_HOLD] 본식 곡 목록(M4)은 행동 줄(반지 · 포옹 · 인사)도 — 연습 B 가 몇 분 머물러도 같은 곡을 강조 자리부터 겹쳐 잇는다 */ LPB.lfw={ sg:sg, f:nf, v:v, k0:cs.k }; if(!BUF[nf]) want(nf); swapSrc(v,s.buffer,reHook(v.f,s.buffer),v.f,X); return; }   /* ★[MEANING_R1_1102 19] 두 분 · 손님이 말하는 줄 도중에는 다음 곡으로 넘기지 않는다 — 같은 곡을 강조 자리부터 3초 겹쳐 잇고, 그 줄이 끝난 다음 줄(lpShow)에서 넘긴다 · 당일 콘솔 talkNow 와 같은 규칙 */
      if(nf&&sg==='M4'&&hushSoon(v.f,HUSH_NEAR)){ swapSrc(v,s.buffer,reHook(v.f,s.buffer),v.f,X); return; }   /* ★[ONE_FLOW_1106 ④] 60초 안에 의도적 무음(축가 MR · 축사 · 편지 «조용히» · 선언)이 오면 다음 곡으로 넘기지 않는다 — 지금 곡을 강조 자리부터 그 무음까지(새 곡 17 ~ 18초 조각 금지) */
      if(nf&&BUF[nf]&&BUF[nf].st==='ok'){ if(swapSrc(v,BUF[nf].b,0,nf,X)){ LPB.f=nf; LPB.lf={ sg:sg, f:nf }; } return; }
      if(!nf&&BED.cur===v){ var sa=oneNow(), na=sa?altNext(sa,v.f):''; if(na&&!(cs&&(cs.talk||cs.talk2))){ if(BUF[na]&&BUF[na].st==='ok'){ if(swapSrc(v,BUF[na].b,0,na,X)) LPB.f=na; return; } want(na); } }   /* [REPEAT_RULE_1107 ④] 한 곡 칸 다음 곡 */
      if(nf&&!BUF[nf]) want(nf); swapSrc(v,s.buffer,reHook(v.f,s.buffer),v.f,X); },Math.max(0,left-X)*1000); }
  /* [ONE_FLOW_1106 ④] 지금 줄 뒤 sec 초 안에 이 곡이 의도적으로 꺼지는 줄(크기 −60 이하)이 오는가 — 줄 길이는 받은 나레이션 · 행동 줄 멈춤(lineSec) · 다른 구간 순간이 먼저 오면 아니다 */
  var HUSH_NEAR=60;
  function hushSoon(f,sec){ var q=lpQ(), i=0; try{ i=Math.max(0,LP.i||0); }catch(x){ return false; } var t=0;
    for(var j=i+1;j<q.length;j++){ var st=q[j]; if(!st) continue; if(!st._pre&&!st._base&&segAt(st.k)!=='M4') return false; if(lvOf(st,f)<=-60) return t<=sec; t+=lineSec(st)+ENT_GAP; if(t>sec) return false; } return false; }   /* 다음 곡이 없으면 같은 곡 처음(강조 자리)으로 */
  var LIST_XF=3;
  function stopVoice(v,ms){ if(!v||!v.src) return; hearOff(v.f); var a=AC, s=v.src, l=v.lim; if(v.solo&&a&&v.g){ try{ var n=a.currentTime, g=v.g.gain; g.cancelScheduledValues(n); g.setValueAtTime(Math.max(0.00003,g.value),n); g.linearRampToValueAtTime(0.00003,n+Math.max(0.05,ms/1000)); }catch(x){} v.want=-90; } else ramp(v,-90,ms); v.src=null; setTimeout(function(){ try{ s.onended=null; s.stop(); s.disconnect(); if(l){ l.disconnect(); if(l._ceil) l._ceil.disconnect(); } }catch(x){} },Math.max(60,ms)+120); }   /* [SONG_CARD_SOLO_1031] 카드 소리는 +7 dB 판(ramp 의 musicTrim 을 쓰지 않는다) */
  function posOf(v){ if(!AC||!v||!v.src||!v.src.buffer) return 0; var d=v.src.buffer.duration||1; return (v.off+(AC.currentTime-v.t0))%d; }
  /* 곡을 바꾼다 — 같은 곡이면 크기만 · 다르면 3초 겹쳐 넘긴다 · 처음이면 fade 에 걸쳐 올린다 */
  function play(f,db,fadeMs,at){ var c=BED.cur;
    if(c.src&&c.f===f){ ramp(c,db,fadeMs); return true; }
    var nv=startVoice(f,db,c.src?3000:fadeMs,at); if(!nv) return false; LPB.cut=null;   /* [ONE_FLOW_1106 ⑥] 다른 곡이 깔리면 끊긴 곡 기억을 지운다 */
    if(c.src){ if(c.f&&c.f!==ENT_F&&!c.solo){ try{ LPB.keep[c.f]=posOf(c); }catch(x){} } stopVoice(c,3000); } BED.cur=nv; return true; }   /* ★[DETAIL_R3_1101 ⑥ · DETAIL_R5_1101 규칙 6] 곡을 바꿀 때 떠나는 곡의 자리를 적는다 — 축사 «음악과 함께» 뒤 본식 곡이 그 자리에서 잇는다(atOf) */
  function hushAll(ms){ stopVoice(BED.cur,ms==null?600:ms); BED.cur=Voice(); BED.who=''; }

  /* ── 이 순간 전체 듣기 — 빌더 플레이어(LP)가 줄마다 부른다 ── */
  var ARRIVE_LEAD=1000;   /* [ARRIVE_SETTLE_PV_1114] 도착 멘트 앞 잦아듦 앞섬(ms) — 당일 콘솔 ARRIVE_LEAD_MS 와 같은 값 */
  var LPB={ on:false, f:'', pend:'', cheer:false, keep:{}, lt:0, gk:0 };   /* [BED_LOAD_1101] lt = 늦게 오는 곡 기다림 차례(0 에서 시작 · undefined 면 ++ 가 NaN) */
  function personal(st){ return !!(st&&(st.talk||st.talk2||st.skip||st.bridge||st.act)); }   /* [LISTEN_PACE_1031] 행동 줄(말없이 · act)도 사람 순간 — 큐 사이 크기(−8)로 살짝 올라온다(당일과 같은 엔진 값) */
  function lvOf(st,f){ var p=PR(), db; if(!st) db=p.music; else if(personal(st)) db=st.ldk!=null?st.ldk:p.music; else db=st.dk!=null?st.dk:p.speech;
    if(st&&st.k==='toast'&&st.ldk==null&&!st.talk&&!st.talk2&&(st.act||st.quiet)&&!st.of){ if(LPB.m7) db=(BED.cur&&BED.cur.src&&num(BED.cur.want,-90)>-60)?num(BED.cur.want,p.toast):p.toast; else { var _tc=null; cueBy('toast-toast'); (CQ.l||[]).some(function(c){ if(c&&c.k==='toast'&&c.live&&c.live.cheer){ _tc=c; return true; } return false; }); if(_tc&&_tc.live.duck!=null) db=_tc.live.duck; } return vx(db,f!=null?f:BED.cur.f); }   /* ★[SEAM_BG05] 크기가 안 실린 축배 행동 줄(잔 준비 · 잔 들기 · 화답 · 잔 내려놓기 · NI06) — 선창 전 = 엔진 축배 live 크기(앞이 정적이면 −90 · 기본 −8 아님) · 선창 뒤 = 시작된 축배 곡(M7) 크기를 잇는다(−90 을 뒤 행동에 복사해 M7 을 죽이지 않는다) */
    if(st&&(st.act||st.quiet)&&!st.talk&&!st.talk2){ var _lv=liveBy(st); if(_lv&&_lv.walkDuck!=null&&_lv.doing==='move') db=_lv.walkDuck; else if(st.ldk==null&&_lv&&_lv.duck!=null&&_lv.duck<=-60) db=_lv.duck; }   /* [MEANING_R2_1102 ENTRY_SETTLE] 크기가 안 실린 행동 줄(맞절)도 엔진이 정적이면 정적 */   /* ★[MEANING_R2_1102 TRIBUTE_WALK] 부모님께 걸어가는 행동 줄 = 엔진 walkDuck(−12 · 이동은 음악이 받침) · 두 분이 말하는 차례는 −20 그대로 */   /* ★★[WALK_PREVIEW_MATCH_1123 대본 «미리 듣기는 당일과 같아야»] 걷기 값(walkDuck)은 당일 콘솔이 그 사람 구간 전체를 걷기 값으로 내는 날(«말없이» 인사 · doing move)만 — «말로 인사»하는 날은 당일 콘솔이 걷기부터 말까지 한 구간(live.duck · 낭독 아래)이라 미리 듣기 걷는 줄도 그 값(검사 scripts/audit/walk-preview-match.mjs) */
    return vx(db,f!=null?f:BED.cur.f); }
  /* 줄이 시작될 때 — 그 순간 구간 곡(없으면 걷는다) · 그 줄 크기로 */
  /* [BGM_FIX_1030] 이 줄에 깔 곡 — 축배 «위하여» 전 · 닫는 인사 나레이션 줄은 앞 곡을 잇는다(없으면 축배는 닫는 인사 곡 · 닫는 인사는 없음) */
  /* ★[BGM_TIMING_1101] 축배만 따로 들을 때 뜸 곡 — END_FLOW_1030 뒤로 축배는 테이블 인사 다음 · 테이블 인사가 담겼으면 그 곡(M8) · 없으면 축배 바로 앞 순간의 곡(콘솔 segOfCue 주석과 같은 갈래 · 종전 닫는 인사 곡 M6) */
  function nextK(k){ var q=seq().filter(onOf), i=q.indexOf(k); return i>-1&&i+1<q.length?q[i+1]:''; }   /* [BGM_TIMING2_1101] 식순 차례상 다음 순간 */
  function toastBed(){ if(onOf('table')){ var f8=songAt('table'); if(f8) return f8; } var q=seq().filter(onOf), i=q.indexOf('toast');
    for(var j=(i>-1?i:q.length)-1;j>=0;j--){ if(q[j]==='toast') continue; if(/^(matjeol|entry|candle|guest|prevideo)$/.test(q[j])) return m4(); var f=(q[j]==='letter'||q[j]==='free')?m4():songAt(q[j]); if(f) return f; } return m4(); }   /* ★[B2_EUM03] 본식 곡이 한 번도 안 깔린 축배(맞절 바로 뒤 등)는 본식 곡(M4)을 무음에서 — 입장 곡 · 하객 맞이 · 화촉 곡을 잇지 않는다(당일 segOfCue 와 같은 곡) */   /* ★[BED_LOAD_1101 덧2] 편지 · 축사 뒤에 잇는 곡은 기본 본식 곡(M4) — «음악과 함께» 곡(M4S5 · M4S6)이 축배로 새지 않게(당일 segOfCue 와 같다) */
  function m4(){ return effHas('M4'); }
  /* ★[DETAIL_R1_1101 ⑤ ⑨] 앞 순간 곡을 잇는 순간(식전 영상 · 닫는 인사 첫 멘트)을 따로 들을 때 — 바로 앞 순간에서 흐르던 곡(편지 · 축사는 본식 곡 M4) · 없으면 하객 맞이 곡 */
  function backBed(k){ var q=seq().filter(onOf), i=q.indexOf(k); if(i<0) return songAt('guest'); for(var j=(i>-1?i:q.length)-1;j>=0;j--){ if(q[j]===k) continue; var f=(q[j]==='letter'||q[j]==='free')?m4():songAt(q[j]); if(f) return f; } return songAt('guest'); }
  function carry(f,sg){ if(sg==null) sg=(BED.cur&&BED.cur.f===f)?(BED.cur.seg||''):''; var b=P.backSeg?P.backSeg(sg):(/^M4S[56]$/.test(sg||'')?'M4':''); return (f&&b)?((P.carryOf&&P.carryOf(St(),'M4',f))||m4()):f; }   /* ★[DETAIL_R4_1101 ⑧] «음악과 함께» 곡인가 = 그 곡이 실제로 깔린 구간(voice.sg · 콘솔 BED.seg 와 같은 BgmPicks.backSeg) — 곡 번호로 보지 않는다(테이블에서 Moon River 가 흘러도 축사 곡이 아니다) */   /* ★[CARRY_SAME_1101] 그 곡이 본식 곡 목록(M4)에도 있으면 그대로 잇는다(당일 콘솔 segGo 와 같다) · 두 분이 본식 곡을 골랐으면 고른 곡 */   /* 앞 곡이 잇는 순간(축배 · 닫는 인사 첫 줄)에 «음악과 함께» 곡이 흐르면 M4 로 */   /* 콘솔은 마지막으로 깔린 곡이 잇는다 — 그 곡 = 뒤에서부터 곡이 있는 첫 순간 */
  /* ★★[SCREEN_SOUND_1102 사장님 «똑같은 BGM 이 계속 나온다»] 본식 목록(M4 · 감사 인사 ~ 편지)의 순간 하나만 들을 때 — 당일 시간표에서 그 순간이 시작하는 자리
       (감사 인사 시작부터 엔진 시간 합 · 말 est + 사람 구간 live.est)에 흐를 곡으로 시작한다(목록 차례 · 곡 길이를 모르면 4분 · 강조 자리부터) ·
       화면 «이 순서 즈음엔 ‹곡명›»과 같은 곡 · 이어 듣기는 실제 목록 흐름 그대로(entMulti) · «음악과 함께» 곡(M4S5 · M4S6)은 그 곡 */
  var DAY={ key:'', v:{} }, DAY_LEN=240;
  /* ★[MEANING_R2_1102] 엔진 큐를 slug 로 — 미리 듣기 줄(LP.q)에 없는 엔진 값(새 곡 newSong · 걷기 walkDuck · 함께 잦아듦 fadeWith)을 한 표에서 읽는다(order-preview 를 고치지 않는다) */
  var CQ={ key:'', m:{}, l:[] };
  function cueBy(slug){ if(!slug) return null; var g=null, key=''; try{ g=window.ENG; key=JSON.stringify(St()); }catch(x){} if(!g||!g.RitualCue) return null;
    if(CQ.key!==key){ CQ.key=key; CQ.m={}; CQ.l=[]; try{ CQ.l=g.RitualCue.build(St(),{mode:'console'}).cues||[]; CQ.l.forEach(function(c){ if(c.slug&&!CQ.m[c.slug]) CQ.m[c.slug]=c; }); }catch(x){} } return CQ.m[slug]||null; }
  function liveBy(st){ var c=st&&st.of?cueBy(st.of):null; return c&&c.live?c.live:null; }
  /* ★[DAY_KEY_READY_1115 2026-11-15 BGM 섹션 · GPT 라운드 3 19] 시간표는 큐 엔진으로 다 센 뒤에만 기억한다(DAY.key) — 마이페이지에서 곡 목록이 엔진보다 먼저 와 서약 줄을 한 번 그리면
       빈 시간표가 같은 초안 열쇠로 기억돼, 엔진이 온 뒤에도 축사 · 축가가 첫 곡(B09 · B09)이었다(엔진 먼저면 B10 · B11). 엔진이 없거나 셈이 깨지면 이번 한 번만 빈 표 · 검사 scripts/audit/pv-r3-1115.mjs 19 */
  function daySec(){ var g=null, key=''; try{ g=window.ENG; key=JSON.stringify(St()); }catch(x){} if(DAY.key===key) return DAY.v; var v={};
    if(!g||!g.RitualCue) return v; try{ (g.RitualCue.build(St(),{mode:'console'}).cues||[]).forEach(function(c){ v[c.k]=(v[c.k]||0)+(+c.est||0)+((c.live&&(+(c.live.fullEst||c.live.est)||0))||0); }); DAY.key=key; DAY.v=v; }catch(x){} return v; }
  /* ★[FREE_SONG_SHOW_KEEP_1115 2026-11-15 대본 결정 A · BGM 결정 카드 ②] 정석 축사 «음악 없이»에서 이 셈(화면 · 순간 하나 듣기)은 B10, 당일 콘솔은 말하는 동안 곡을 넘기지 않아(LIST_HOLD) B09 — 그대로 둔다 · 들리는 차이는 여는 말 10초뿐이고 화면을 당일에 맞추면 SCREEN_SOUND_1102 · 콘솔이 순간마다 넘기면 ONE_FLOW_1106 과 부딪힌다 */
  function dayAt(k){ if(segAt(k)!=='M4') return ''; var L=ordOf('M4').filter(has); if(!L.length) return '';
    var q=seq().filter(onOf).filter(function(x){ return segAt(x)==='M4'; }), i=q.indexOf(k); if(i<=0) return L[0];
    /* ★★[LISTEN_LEN_PV_1114 2026-11-14 BGM 섹션 · GPT 라운드 1 검증 14] 곡마다 등록된 길이(BgmPicks.lenOf · REPEAT_FIX_1107 ③ · B09 117.9초)로 센다 — 종전엔 모든 곡을 240초로 세어
         정석 축사(당일 140초 자리)가 B09 로 나왔다(이어 듣기 · 당일은 B09 가 110초쯤에 B10 으로 넘어간 뒤) · 곡 하나가 차지하는 시간 = 길이 − 겹침(본식 8초 · listArm 이 끝 8초 앞에 다음 곡을 건다) ·
         길이를 모르는 곡만 4분(LEN0 · SCREEN_SOUND_1102 «곡 길이를 모르면 4분») · 화면 «이 순서 즈음엔 ‹곡›»(dayName)과 소리(fileFor)가 같은 이 함수를 본다 · 검사 scripts/audit/pv-fix-1114.mjs ⑤ */
    var v=daySec(), sec=0; for(var j=0;j<i;j++) sec+=(v[q[j]]||0); var t=0, X=P.xfOf?P.xfOf('M4'):0; for(var n=0;n<200;n++){ var f=L[n%L.length], d=Math.max(30,((P.lenOf&&P.lenOf(f,0))||P.LEN0||DAY_LEN)-X); if(t+d>sec) return f; t+=d; } return L[0]; }
  function dayName(k){ var f=dayAt(k), p=f&&P.byF(f); return p?p.t:''; }
  function lastF(){ var l=P.PICKS.M8L||[]; for(var i=0;i<l.length;i++){ if(has(l[i])) return l[i]; } return ''; }
  function lastName(){ var f=lastF(), p=f&&P.byF(f); return p?p.t:''; }
  /* ★[GPT_R1_JUMP] 자연 진행 = 바로 앞 줄을 보여 준 뒤 이 줄(또는 지금 보이는 줄이 자연 진행으로 온 줄) · 줄 목록 밖(따로 부를 때)은 종전대로 */
  function showMark(st){ try{ if(st===LPB.showSt) return; var q=(typeof LP!=='undefined'&&LP)?LP.q:null, i=q?q.indexOf(st):-1, j=(q&&LPB.showSt)?q.indexOf(LPB.showSt):-1, nat=i<0||(j>-1&&i===j+1); LPB.natSt=nat?st:null; if(!nat){ LPB.lf=null; LPB.lfw=null; } LPB.showSt=st; }catch(x){} }   /* ★[GPT_R1_LF] 앞 · 다음 · 순간 이동이면 목록이 넘긴 곡(LPB.lf · lfw)도 다시 정한다 */
  function natOf(st){ try{ if(typeof LP==='undefined'||!LP||!LP.q) return true; var i=LP.q.indexOf(st); if(i<0) return true; if(st===LPB.showSt) return LPB.natSt===st; var j=LPB.showSt?LP.q.indexOf(LPB.showSt):-1; return j>-1&&i===j+1; }catch(x){ return true; } }
  function fileFor(st){ if(st.after&&st===curStep()){ var _fa=lastF(); if(_fa) LPB.aft=_fa; }   /* [SEAM_BG06] 지금 줄의 촬영 후 안내 곡을 기억 */
    if(st.after){ var _f8=lastF(); if(_f8) return _f8; }
    if(LPB.aft&&/^_(close|after|photo|goodbye)$/.test(st.k||'')&&st.slug!=='narr-close-bow'&&st.slug!=='narr-closing'&&!st.after){ var _ci=-1, _ai=-1; try{ if(typeof LP!=='undefined'&&LP.q){ _ci=LP.q.indexOf(st); for(var _j=0;_j<LP.q.length;_j++){ if(LP.q[_j]&&LP.q[_j].after){ _ai=_j; break; } } } }catch(x){} if(_ai>-1&&_ci>_ai) return LPB.aft; }   /* ★[SEAM_BG06] 촬영 후 안내 뒤의 가족 · 추가 촬영 줄(after 표시 없음 · NI10 · NI11 stage)도 같은 마지막 곡(M8L) — 닫는 인사 곡(M6)으로 돌아가거나 0초로 다시 걸지 않는다 · 끝내기 · 새 시작에서 지움 */
    var lsg=(LPB.lf&&BED.who==='lp'&&BED.cur.src&&BED.cur.f===LPB.lf.f)?LPB.lf.sg:''; if(lsg&&(st._base||segAt(st.k))===lsg) return LPB.lf.f;   /* ★[DAYLONG_1101] 이어 듣는 동안 목록이 넘긴 곡을 그 구간의 다음 줄이 잇는다(고른 곡으로 되돌아가지 않는다) */
    if(!st._base&&!entMulti()&&BED.who!=='card'){ var _dk=dayAt(st.k); if(_dk) return _dk; }   /* [SCREEN_SOUND_1102] 순간 하나 = 당일 시간표 그 자리 곡 */   /* ★[MEANING_R1_1102 16] 촬영 후 안내 = 마지막 곡(M8L · 목록 차례 그대로 · effHas 는 앞 곡을 «이어 가는 곡»으로 읽어 B07 을 냈다) — 당일 콘솔(_goodbye → M8L)과 같은 곡 */
    if(st._base){ return effHas(st._base); }   /* ★[BGM_TIMING2_1101] «음악과 함께» 축사 · 편지 여는 말 = 앞 곡(M4) */
    if(st.k==='toast'&&!LPB.m7){ if(BED.who==='lp'&&BED.cur.src&&natOf(st)) return carry(BED.cur.f); return toastBed(); }   /* ★[GPT_R1_JUMP] 앞 곡 잇기는 자연 진행일 때만 — 앞 · 다음 · 순간 이동이면 그 자리 계획(toastBed · backBed) */   /* [BED_LOAD_1101 덧2] carry = M4S5 · M4S6 → M4 */
    if(st.k==='_close'&&st.slug==='narr-close-bow'){ return (BED.who==='lp'&&BED.cur.src&&natOf(st))?carry(BED.cur.f):backBed('_close'); }   /* [DETAIL_R1_1101 ⑨] 따로 들어도 첫 멘트는 앞 순간 곡(−12) · 목례부터 M6 */
    if(st.k==='prevideo'){ return (BED.who==='lp'&&BED.cur.src&&natOf(st))?BED.cur.f:backBed('prevideo'); }   /* [DETAIL_R1_1101 ⑤] 식전 영상 = 하객 맞이 곡이 소개 · 받는 말 아래(−16) · 영상 줄만 −90 · 받는 말에서 1.2초에 다시(당일 콘솔과 같다) */
    return songAt(st.k); }
  function subNote(st){ if(!st||LPB.note) return; var sg=st._base||segAt(st.k), t=sg?subOf(sg):''; if(t&&fileFor(st)===effHas(sg)) note('sub',t); }   /* [DETAIL_R1_1101 ①] */
  /* ★[PR_REVIEW_201 중5] 연습 중 A ↔ B 를 바꿔 그 줄 크기(ldk)가 바뀌면 흐르는 곡을 그 크기로만 옮긴다 — 곡 · 자리는 그대로 · 의도한 정적(−60 아래)이면 손대지 않는다 */
  function lpLevel(st){ if(!emb()||!st||BED.who!=='lp'||!BED.cur||!BED.cur.src) return; if(num(BED.cur.want,-90)<=-60) return; var db=lvOf(st,BED.cur.f); if(db<=-60) return; var p=PR(); ramp(BED.cur,db,db>num(BED.cur.want,-90)+0.5?p.up:p.down); }
  /* ★[REG_P17] 멈춘 동안(LP.paused · 한 줄 듣기 LP.one 제외) «음악 켜기» · 줄 이동이 lpShow · lpLead 를 불러도 소리를 내지 않는다 — «보류된 켜기»(줄 · 곡 · 목표값)만 적고
       이어 들을 때(lpResume · lpResumeLead) 지금 줄 곡 · 저장 위치 · 지금 줄 크기로 0.6초에 · 목표가 −60 이하(의도적 무음 · 맞절 줄)면 시작하지 않는다 · 끄기 · 끝내기 · 새 시작은 지운다(lpEnd · B2-음05 pz.keep 과 같은 자리) */
  function pzNow(){ try{ return typeof LP!=='undefined'&&!!(LP.q&&LP.q.length&&LP.paused&&!LP.one); }catch(x){ return false; } }
  function holdOn(st){ var f=fileFor(st); LPB.hold={ st:st, f:f, db:f?lvOf(st,f):-90 }; if(f&&!BUF[f]) want(f); }   /* [REG_P17] 곡은 미리 받아 둔다(소리 없이) */
  function holdGo(){ var h=LPB.hold; LPB.hold=null; if(!h||!emb()) return false; var st=curStep(); if(!st) return false;
    var _lv=liveBy(st); if(st._pre||(_lv&&_lv.newSong&&(st.act||st.quiet))){ if(pzNow()) return false; lpShow(st); return !!(BED.cur&&BED.cur.src);   /* ★[REG_P17 검토 B] 다음 순간 몫 이음말(_pre · 새 곡을 걸지 않는다)과 선언 뒤 박수(새 곡)는 lpShow 의 규칙 그대로 — 보류가 곡을 한 줄 일찍 걸지 않게 */ } var pz=LPB.pz, f=(pz&&pz.keep&&pz.st===st&&pz.f)?pz.f:fileFor(st); if(!f) return false; var db=lvOf(st,f); if(db<=-60) return false;   /* [REG_P17] 지금 줄 기준(멈춘 그 줄이면 멈춘 곡) · 정적 줄은 무음 그대로 */
    var at=(pz&&pz.f===f&&pz.pos!=null)?pz.pos:(LPB.keep[f]||0), tk=LPB.lt;
    var go=function(){ if(LPB.lt!==tk||curStep()!==st||pzNow()) return false; LPB.on=true; BED.who='lp'; var nv=startVoice(f,db,RESUME_MS,at); if(!nv) return false; if(BED.cur.src&&BED.cur!==nv) stopVoice(BED.cur,300); BED.cur=nv; LPB.f=f; LPB.pz=null; LPB.rs=Date.now(); LPB.rsSt=st; return true; };
    if(BUF[f]&&BUF[f].st==='ok') return go(); LPB.on=true; BED.who='lp'; LPB.pend=f; want(f,function(b){ if(b&&LPB.pend===f) go(); }); return true; }
  /* ★★[ARRIVE_ONCE_VISIT_1115 2026-11-15 BGM 섹션 · GPT 라운드 3 01] «이 줄 몫으로 이미 도는 내림»(LPB.arr · 도착 멘트 잦아듦 · 축가 여는 말 뒤 1.5초)은 그 줄의 «이번 방문»에만 맞다.
       종전: 줄을 떠나도 기록이 남아 — 크게 보기에서 저절로 도착 멘트(또는 MR 자리)까지 간 뒤 «이전 줄 → 다음 줄»(lsLine)로 다시 들어오면 같은 소리 · 같은 줄이라
             «이미 돈다»로 읽고 내림을 다시 걸지 않았다(도착 멘트 위 걷기 크기 0 dB · MR 자리 위 피아노 −11 dB 그대로 · 저절로 넘김은 4.5초 · 1.5초 내림).
       고침 = 다른 줄을 보여 줄 때(lpShow · lpLead) 그 기록을 지운다 — 다시 들어오면 줄 시작부터 같은 모양으로 다시 건다(ARRIVE_SETTLE_PV_1114 «사이 없이 바로 오면 줄 시작부터»).
       그대로: 사이(lpGap)에서 다음 줄 몫으로 먼저 건 내림은 그 줄이 시작돼도 다시 걸지 않는다 · 같은 줄을 다시 부르는 길(음악 켜기 등)도 · 검사 scripts/audit/pv-r3-1115.mjs 01 */
  function arrLeave(st){ if(LPB.arr&&LPB.arr.st!==st) LPB.arr=null; }
  function lpShow(st){ if(!emb()||!st) return; if(pzNow()){ holdOn(st); return; }   /* [REG_P17] */ arrLeave(st); if(LPB.entLate&&LPB.entLate.st===st&&LPB.entLate.tk===LPB.lt){ LPB.on=true; return; }   /* [ENTRY_LATE_MUSIC_1115] 구호 줄 — 입장 곡은 모자라는 만큼 뒤에 들어온다(그때까지 정적) */ LPB.gk=(LPB.gk||0)+1; showMark(st); if(BED.who==='card') stopCard(true); if(LPB.rs&&Date.now()-LPB.rs<900&&BED.cur.src){ var _rsS=LPB.rsSt; LPB.rs=0; LPB.rsSt=null; if(_rsS===st) return; }   /* ★[B2_EUM09] 같은 줄만 건너뛴다 — 이어 든 뒤 0.9초 안에 다른 줄로 옮기면(이전 · 다음 · 순간 이동) 그 줄 곡 · 크기를 바로 */   /* [DETAIL_R1_1101 ③] 방금 이어 든 곡을 lpShow 가 다시 1.2초로 덮지 않는다 */ durWarm(); if(LPB.note&&LPB.noteK&&st.k!==LPB.noteK) note('');   /* [BED_LOAD_1101] 그 순간 듣기 동안만 */
    if(st.k!==LPB.wk){ LPB.wk=st.k; var _nk=nextK(st.k), _rk=[]; try{ _rk=(typeof LP!=='undefined'&&LP.range&&LP.range.ks)||[]; }catch(x){} if(_nk&&(_rk.indexOf(_nk)>-1||st.k==='letter')) songsOf(_nk).forEach(function(_nf){ if(_nf&&!BUF[_nf]) want(_nf); }); }   /* [BED_LOAD_1101] 다음 순간 곡은 이어 듣는 범위 안이거나 편지 끝(lpTail 이 올린다)일 때만 미리 — 맞절만 들을 때 감사 인사 곡까지 받지 않는다(ENTRY_CARRY 1) */   /* ★[BGM_TIMING2_1101] 편지 끝에 오를 다음 순간 곡을 미리 받는다(편지만 따로 들을 때도 · 받는 동안 정적이 끝나 곡이 안 오르던 자리) */
    /* ★★[BRIDGE_FIRST_1101 사장님 «이어듣기 누르면 노래가 먼저 나오는데 순서가 맞아?»] 다음 순간 몫으로 붙은 이음말(st._pre · 빌더가 BgmSlots.leadAt 으로 표시)은 앞 장면을 닫는 말 —
         새 곡을 걸지 않는다 · 이어 듣기면 앞 곡을 말 아래 크기(−16 · 보컬 −22)로 · 그 순간만 들으면 음악 없이 · 새 곡 뜸은 그 바로 뒤 줄(lpLead) */
    if(st._pre){ LPB.cheer=false; var _hold=BED.cur.want!=null&&BED.cur.want<=-60&&/^bridge-(b12-tribute-calm|b14-candle-name)$/.test(String(st.of||st.slug||''));   /* ★[SEAM_BG04] 당일 콘솔 PRE_HOLD 와 같게 — 축가 · 영상 뒤 꺼진 자리의 경건 이음말(b12 · b14)은 제 크기(−16)가 있어도 앞 곡을 되살리지 않는다 · 새 곡(M5)은 그 뒤 줄 뜸에서 */ if(BED.who==='lp'&&BED.cur.src&&!_hold&&!(BED.cur.want!=null&&BED.cur.want<=-60&&st.dk!=null&&st.dk<=-60)){   /* [SILENT_STAY_1102] 정적 위 이음말(식전 영상 뒤 화촉 이음말 −90)은 앞 곡을 말 아래로 되살리지 않는다 */ var pp=PR(), dbp=vx(pp.speech,BED.cur.f); LPB.on=true; ramp(BED.cur,dbp,dbp>num(BED.cur.want,-90)+0.5?pp.up:pp.down); } return; }
    if(st.k!=='toast') LPB.m7=false;
    if(LPB.lfw&&!(st.talk||st.talk2)&&!(st.k===LPB.lfw.k0&&(personal(st)||st.quiet))){   /* [MEANING_R2_1102 LIST_HOLD] 같은 순간의 다음 행동 · 말 줄에서도 넘기지 않는다 — 다음 나레이션 줄 · 순간 경계에서 */ var _w=LPB.lfw; LPB.lfw=null; if(BED.cur===_w.v&&BED.cur.src&&(st._base||segAt(st.k))===_w.sg&&!(_w.sg==='M4'&&(lvOf(st,BED.cur.f)<=-60||hushSoon(BED.cur.f,HUSH_NEAR)))&&BUF[_w.f]&&BUF[_w.f].st==='ok'&&swapSrc(BED.cur,BUF[_w.f].b,0,_w.f,P.xfOf?P.xfOf(_w.sg):0)){ LPB.f=_w.f; LPB.lf={ sg:_w.sg, f:_w.f }; } }   /* [MEANING_R1_1102 19] 말이 끝난 줄에서 미뤄 둔 다음 곡으로 */
    var f=fileFor(st), db=lvOf(st,f), up=db>num(BED.cur.want,-90)+0.5, p=PR();
    try{ var _nq=(typeof LP!=='undefined'&&LP.q)?LP.q[LP.i+1]:null; if(_nq&&_nq.k===st.k){ var _nf=fileFor(_nq); if(_nf&&_nf!==f&&!BUF[_nf]) want(_nf); } }catch(x){}   /* ★[DETAIL_R2_1101 ①] 여는 말(본식 곡) 동안 바로 뒤 말씀 · 낭독 줄의 «음악과 함께» 곡을 미리 받는다 — 뜸이 그 줄 앞으로 옮겨 와 곡 받기가 늦어지지 않게 */
    LPB.cheer=false;
    /* ★[MEANING_R2_1102 DECLARE_LIFT] 선언 뒤 축하 박수 = 새 곡 — 본식 목록의 다음 곡을 강조 자리(hookOf)에서 박수 크기로 0.6초에(앞 곡을 멈춘 자리부터 되살리지 않는다 · 엄숙 → 기쁨) · 뒤 줄은 이 곡을 잇는다(LPB.lf) */
    var _lvn=liveBy(st); if(_lvn&&_lvn.newSong&&(st.act||st.quiet)&&emb()){ var _of=BED.cur.src?BED.cur.f:'', _ord=ordOf('M4').filter(has), _av={}, _nf='', _i0=_ord.indexOf(_of); (LPB.hzL&&LPB.hzL.length?LPB.hzL:[_of]).forEach(function(x){ _av[x]=1; });   /* 피할 곡 = 선언 전에 들리던 곡(정적 동안 목록이 넘어가 지금 곡이 다르면 지금 곡을 강조 자리부터 새로 써도 된다) */
      for(var _j=1;_j<=_ord.length;_j++){ var _x=_ord[(Math.max(0,_i0)+_j)%_ord.length]; if(_x&&!_av[_x]){ _nf=_x; break; } } if(!_nf&&LPB.hzL&&LPB.hzL.length){ for(var _q=LPB.hzL.length-1;_q>=0&&!_nf;_q--){ if(_ord.indexOf(LPB.hzL[_q])>-1) _nf=LPB.hzL[_q]; } }   /* 다 들린 곡이면 가장 오래전에 들린 곡 */
      if(!_nf) _nf=lfNext('M4',_of)||m4();   /* 선언 전에 들리던 곡 · 지금 곡이 아닌 목록 다음 곡(덕담 곡이 같으면 그다음) */
      /* ★★[BGM_OFF_STAYS_OFF_1114 2026-11-14 BGM 섹션 · GPT 라운드 1 검증 12] 박수 곡(새 곡)을 받는 동안 «음악 끄기» · «잠시 멈춤»을 눌렀으면, 늦게 온 곡을 틀지 않는다.
           종전: 이 콜백은 «아직 그 줄인가 · 곡이 왔나»만 봤다 — 끈 뒤에 곡이 오면 −8 로 시작했고(단추는 «음악 켜기» 그대로) 다음 멘트 위에서도 −8(말 아래로 낮추는 길이 꺼져 있어서) · 결정 PR_BGM_197 · B5_P17 «음악 끄기 = 끈다».
           고침 = 박수 줄에 들어설 때의 차례 번호(LPB.lt · 끄기 · 멈춤 · 끝내기 · 새 시작이 모두 올린다)와 멈춤 상태를 시작 직전에 다시 본다 — 달라졌으면 새 소리를 만들지 않는다.
           멈춘 동안 온 곡은 이어 들을 때 그 곡 · 강조 자리 · 그 줄 크기로(멈춤 기록 LPB.pz 를 새 곡으로 · 앞 곡을 되살리지 않는다 NO_RELIFT) · 검사 scripts/audit/pv-fix-1114.mjs ④ */
      var _tkn=LPB.lt;
      var _go=function(){ var q=curStep(); if(q!==st||!_nf||!(BUF[_nf]&&BUF[_nf].st==='ok')) return;
        if(LPB.lt!==_tkn||pzNow()){ if(pzNow()){ var _z=LPB.pz; if(_z&&_z.keep&&_z.st===st){ _z.f=_nf; _z.pos=reHook(_nf,BUF[_nf].b); LPB.lf={ sg:'M4', f:_nf }; LPB.nsw=null; } else if(LPB.lt===_tkn) holdOn(st); } return; }
        var nv=startVoice(_nf,lvOf(st,_nf),_lvn.upMs||600,reHook(_nf,BUF[_nf]&&BUF[_nf].b)); if(!nv) return; LPB.cut=null;   /* [ONE_FLOW_1106 ⑥] 선언 뒤 박수 = 새 곡(끊긴 곡 잇기 예외) */ if(BED.cur.src) stopVoice(BED.cur,300); BED.cur=nv; LPB.on=true; BED.who='lp'; LPB.f=_nf; LPB.lf={ sg:'M4', f:_nf }; LPB.nsw=null; };
      if(_nf&&_nf!==_of){ if(BUF[_nf]&&BUF[_nf].st==='ok') _go(); else { LPB.nsw={ st:st, f:_nf }; want(_nf,function(b){ if(b) _go(); }); } return; } }   /* [CLAP_PEND_KEEP_1115] 받는 중인 박수 곡 */
    if(st.k==='declare'&&emb()){ var _pn=lfNext('M4',BED.cur.src?BED.cur.f:''); if(_pn&&!BUF[_pn]) want(_pn); }   /* 박수 곡 미리 받기 */
    /* ★[MEANING_R2_1102 ENTRY_SETTLE] 도착 멘트 — 엔진 fadeMs(4.5초)에 걸쳐 −90(박수 아래로 · 뚝 끊지 않음) */
    /* ★★[ARRIVE_SETTLE_PV_1114 2026-11-14 BGM 섹션 · 직접 넘겨 보기 문제 2 · 연습 ≠ 당일] 도착 멘트 첫 단어가 입장 곡에 묻히지 않게 — 당일 콘솔(EAR_D_1106 ② · ARRIVE_LEAD_MS 1000 · esdDuck)과 같게.
         종전: 줄이 시작될 때(멘트와 같은 순간) 0 dB 에서 직선 4.5초 내림 → 멘트 +1초 −2.3 · +2초 −5.3 · +3초 −9.9 dB(6.4초 멘트의 앞 절반이 걷기 크기 음악 위) · 콘솔은 첫 단어 −18.6 dB.
         고침 = ① 잦아듦은 앞 줄과 사이(lpGap)에서 멘트 1.0초 앞(ARRIVE_LEAD)에 먼저 시작 — 사이 길이는 그대로(연습 · 이어 듣기 2.5초 안) · 사이가 1초보다 짧으면 사이가 시작될 때
               ② 모양 = 무음까지 dB 직선(4.5초 · 첫 단어 때 걷기 크기보다 18 dB 이상 아래 · +1초 약 −40) ③ 줄이 시작되면 이미 도는 잦아듦을 다시 걸지 않는다(LPB.arr) ·
               사이 없이 이 줄로 바로 오면(순간 이동 · 이어 하기) 줄 시작부터 같은 모양으로.
         그대로: 걷기 0 dB · 길이 4.5초 · 맞절 정적(ENTRY_SETTLE) · 입장만 따로 들을 때는 장면(entry-music)이 제 잦아듦(4초 · dB 직선)을 한다 · 검사 scripts/audit/pv-fix-1114.mjs ① */
    if(LPB.arr&&LPB.arr.v===BED.cur&&LPB.arr.st===st&&BED.who==='lp'&&BED.cur.src&&db<=-60){ LPB.on=true; return; }   /* 사이(lpGap)에서 이 줄 몫으로 먼저 시작한 내림(도착 멘트 잦아듦 · [SONG_OPEN_FADE_PV_1114] 축가 여는 말 뒤 1.5초)이 돈다 — 다시 걸지 않는다 */
    var _cq=cueBy(st.slug); if(_cq&&_cq.fadeWith&&BED.who==='lp'&&BED.cur.src&&db<(BED.cur.want!=null?BED.cur.want:-90)-0.5){ LPB.on=true; LPB.arr={ v:BED.cur, st:st }; ramp(BED.cur,db,_cq.fadeMs||4500,1); return; }
    if(!f&&avWait()){ list(); var tw=LPB.lt; AV.cb.push(function(){ if(LPB.lt!==tw) return; var q=curStep(); if(q&&q===st) lpShow(q); }); return; }   /* [DETAIL_R1_1101 ②] 목록이 오면 이 줄 곡을 깐다 */
    if(!f){ if(BED.who==='lp'&&BED.cur.src) hushAll(1500); LPB.on=false; LPB.f=''; return; }
    LPB.on=true; BED.who='lp'; subNote(st);
    if(BUF[f]&&BUF[f].st==='ok'){ var at=atOf(f,st); play(f,db,up?p.up:p.down,at); LPB.f=f; return; }
    if(BED.who==='lp'&&BED.cur.src&&BED.cur.f!==f){ var _od=lvOf(st,BED.cur.f); if(_od>-60) ramp(BED.cur,_od,_od>num(BED.cur.want,-90)+0.5?p.up:p.down); }   /* [DETAIL_R5_1101 규칙 4] 새 곡을 받는 동안 흐르는 곡도 지금 줄 크기로 */
    LPB.pend=f; want(f,function(b,ec){ if(!LPB.on||LPB.pend!==f) return; if(!b){ var q0=curStep(); if(q0&&q0.k===st.k) note('fail',ec); return; } var q=curStep(); if(!q||fileFor(q)!==f) return; if(LPB.note) note(''); play(f,lvOf(q,f),p.up,atOf(f,q)); LPB.f=f; });   /* [BED_LOAD_1101 ③] 못 받으면 한 줄 */   /* 곡이 늦게 오면 그때 깐다(나레이션을 기다리게 하지 않는다) */ }
  /* ★[LISTEN_PACE_1031 사장님 «BGM 이 흐르고 뜸 들인 이후 멘트»] 순간 첫 줄 앞 뜸 — 그 순간 곡을 큐 사이 크기(−8)로 깔고 3초(같은 곡이 이어지면 1.5초) ·
     끝 0.8초(미리 낮추기 leadMs) 동안 그 줄 크기로 내린다 · 돌려준 값 = 기다릴 ms · 곡이 없으면(공개 미리보기 · 드라이브에 없음) 0 = 뜸 없음 */
  /* ★★[KNOBS_1031 ②] 성혼 선언 앞 연출을 당일 값 그대로 — 음악을 4초에 걸쳐 끄고(preFadeMs) 2.5초 정적(silenceMs) 뒤 첫 멘트 · 앞 순간 곡이 이어지지 않으면 1.5초 −8 로 먼저 들려준다 */
  function DP(){ var d=(window.RitualCue&&RitualCue.PARAM)||{}; return { pre:(d.declare&&d.declare.preFadeMs)||4000, sil:(d.declare&&d.declare.silenceMs)||2500, lsil:(d.letter&&d.letter.postSilenceMs)||2000, lup:(d.letter&&d.letter.musicUpMs)||4000 }; }
  /* ★★[DETAIL_R2_1101 ③ ④] 선언 앞 연출 — 곡이 늦으면 «곡이 온 때»부터 시계(앞 곡 → 4초에 내림 → 2.5초 정적 → 멘트) · 곡 받기 8초 안에 안 오면 연출 없이 «2.5초 정적 → 멘트» ·
       연출 중 멈추면 남은 연출부터 이어서(lpResumeLead) · 다시 돌아오면 처음부터 */
  function lpDeclare(st,f,re){ var p=PR(), d=DP(), cont=!!(BED.who==='lp'&&BED.cur.src&&BED.cur.f===f), pre=cont?0:1500, tk=++LPB.lt;
    LPB.on=true; BED.who='lp'; LPB.cheer=false; LPB.m7=false;
    var go=function(){ if(!cont){ play(f,vx(p.music,f),p.up,(BED.cur.f!==f&&LPB.keep[f]!=null)?LPB.keep[f]:0); LPB.f=f; } var v=BED.cur; LPB.dc={ st:st, f:f, t0:Date.now(), pre:pre, down:d.pre, sil:d.sil };
      setTimeout(function(){ if(BED.cur===v&&LPB.on&&curStep()===st&&LPB.lt===tk) ramp(v,-90,d.pre); },pre); };
    if(cont||(BUF[f]&&BUF[f].st==='ok')){ go(); return pre+d.pre+d.sil; }
    if(!re){ LPB.pend=f; want(f,function(b){ if(b&&LPB.on&&LPB.pend===f&&curStep()===st&&LPB.lt===tk) go(); }); return pre+d.pre+d.sil; }
    var gone=false; LPB.pend=f; clearTimeout(LPB.ln); LPB.ln=setTimeout(function(){ if(LPB.lt===tk&&leadOf()===st) note('load'); },LOAD_MS);
    var t8=setTimeout(function(){ if(LPB.lt!==tk||leadOf()!==st) return; gone=true; clearTimeout(LPB.ln); if(LPB.note) note(''); LPB.dc={ st:st, f:'', t0:Date.now(), pre:0, down:0, sil:d.sil }; re(d.sil); },LEAD_WAIT);   /* 8초 — 연출 없이 정적 2.5초 → 멘트 */
    want(f,function(b,ec){ if(gone||LPB.lt!==tk||leadOf()!==st) return; clearTimeout(t8); clearTimeout(LPB.ln); if(!b){ note('fail',ec); LPB.dc={ st:st, f:'', t0:Date.now(), pre:0, down:0, sil:d.sil }; re(d.sil); return; } if(LPB.note) note(''); cont=false; pre=1500; go(); re(pre+d.pre+d.sil); });
    return LEAD_WAIT+500; }
  function lpPauseLead(st){ var z=LPB.dc; if(!z||z.st!==st) return; z.el=Date.now()-z.t0; z.paused=1; }
  function lpResumeLead(st,left){ var z=LPB.dc; if(!emb()) return; if(LPB.hold&&(!z||z.st!==st||!z.paused)){ holdGo(); return; }   /* [REG_P17] 보류된 켜기 — 지금 줄 크기로 0.6초(뜸 크기로 올리지 않는다) */ LPB.hold=null; if(!z||z.st!==st||!z.paused){ if(lpResume()&&BED.cur.src) ramp(BED.cur,vx(PR().music,BED.cur.f),RESUME_MS); return; }   /* 보통 뜸 — 멈춘 곡 그 자리 · 뜸 크기(−8)로 */ z.paused=0; var e=z.el||0, p=PR(); z.t0=Date.now()-e;
    if(!z.f||e>=z.pre+z.down){ if(BED.cur.src) hushAll(200); return; }   /* 이미 정적 차례 — 소리 없이 남은 시간만 */
    if(!(BUF[z.f]&&BUF[z.f].st==='ok')) return; var pz=LPB.pz, at=(pz&&pz.f===z.f)?pz.pos:(LPB.keep[z.f]||0);
    var db0=e<z.pre?vx(p.music,z.f):vx(p.music,z.f)+(-90-vx(p.music,z.f))*Math.min(1,(e-z.pre)/z.down);
    LPB.on=true; BED.who='lp'; var nv=startVoice(z.f,db0,300,at); if(!nv) return; if(BED.cur.src) stopVoice(BED.cur,200); BED.cur=nv; LPB.f=z.f; LPB.rs=Date.now(); LPB.rsSt=curStep(); LPB.pz=null; var tk=LPB.lt;
    setTimeout(function(){ if(BED.cur===nv&&LPB.lt===tk&&curStep()===st) ramp(nv,-90,Math.max(200,z.pre+z.down-Math.max(e,z.pre))); },Math.max(0,z.pre-e)+300); }
  /* ★★[KNOBS_1031 ②] 편지 끝 — 정적 2초(음악과 함께 읽은 날은 없음) → 4초에 걸쳐 말 아래 크기(−16)로 · 돌려준 값 = 기다릴 ms(곡이 없으면 0) */
  /* ★★[BED_LOAD_1101 덧1 · 덧2 GPT 6 · 7라운드] 편지 끝에 올릴 곡 = «다음 순간 첫 줄에서 실제로 흐르는 곡» — 새 곡을 여는 순간(부모님께 인사 M5 · 테이블 M8 …)은 그 곡 ·
       앞 곡이 잇는 순간(축배 · 닫는 인사)은 기본 본식 곡 M4(당일도 그 자리는 앞 곡이 잇는다 · «음악과 함께» 곡은 M4 로 3초 겹쳐 돌아온다) ·
       다음 곡이 아직 안 왔으면 옛 곡을 올리지 않고 −90 을 지킨다 · 오면 그 곡만 · 못 받으면 조용히(옛 곡으로 돌아가지 않는다) · 다음 첫 줄 곡이 옛 곡(M4)이면 그대로 올린다 */
  function nextFirst(nk,nx,f,fsg){ if(!nk) return ''; if(nk==='toast'||nk==='_close') return f?carry(f,fsg):m4(); return nx?fileFor(nx):songAt(nk); }   /* [CARRY_SAME_1101] f = 편지 끝에 흐르던 곡 */
  /* ★★[SEAM_BG03] 편지 끝 다음 음악의 목적지 = 실제 다음 장면 첫 큐(당일 콘솔 runPost music:'next' 와 같은 규칙) — 앞 곡 잇는 이음말(b8 · b12 · b14)은 건너뛰되 정적(−90)이면 거기서 «정적» ·
       목적지가 정적(축배 b13 −90 · 닫는 인사 −90)이거나 없으면(범위 끝) «정적» — 그 아래 M4 를 −16 / −8 로 올리지 않는다 · 들리는 목적지(축배 −16 등)는 종전대로 앞 곡이 잇는다 */
  function tailQuiet(st,nx){ if(nx&&nx.dk!=null&&!(num(nx.dk,-90)>-60)) return true; var sl=st.of||st.slug||''; cueBy(sl||'narr-letter-end'); var L=CQ.l||[], i=-1, j0;   /* 같은 이음말(b8)이 앞 순간에도 있다 — 이 순간(k)의 것을 찾는다 */
    for(j0=L.length-1;j0>=0&&i<0;j0--){ if(L[j0]&&L[j0].k===st.k&&sl&&L[j0].slug===sl) i=j0; }
    for(j0=L.length-1;j0>=0&&i<0;j0--){ if(L[j0]&&L[j0].k===st.k&&!/^bridge-/.test(String(L[j0].slug||''))) i=j0; } if(i<0) return false;
    for(var j=i+1;j<L.length;j++){ var q=L[j]; if(!q) break; if(q.k===st.k&&!/^bridge-/.test(String(q.slug||''))) continue;   /* 같은 순간의 남은 줄(편지 끝 앞 줄에서 불렸을 때) */
      if(/^bridge-(b8-face-guests|b12-tribute-calm|b14-candle-name)$/.test(String(q.slug||''))){ if(!(num(q.duck,-90)>-60)) return true; continue; }
      return !(num(q.duck,-90)>-60); }
    return true; }
  function lpTail(st,nx){ if(!emb()||!st) return 0;
    if(tailQuiet(st,nx)){ ++LPB.lt; LPB.pend=''; if(BED.who==='lp'&&BED.cur.src&&num(BED.cur.want,-90)>-60) ramp(BED.cur,-90,(st.dk!=null&&st.dk>-60)?1500:300); return 0; }   /* ★[SEAM_BG03 T02] 정적 목적지 — 옛 곡은 내려 두고 다음 장면이 제 크기를 연다(남은 꼬리 콜백은 차례 lt 로 버린다) */
    var p=PR(), d=DP(), bed=!!(st.dk!=null&&st.dk>-60), w=bed?0:d.lsil, ok=function(x){ return !!(x&&BUF[x]&&BUF[x].st==='ok'); };
    var cur=(BED.who==='lp'&&BED.cur.src)?BED.cur.f:'', f=cur||songAt(st.k), fsg=cur?(BED.cur.seg||''):(st._base||segAt(st.k)||''), nk=nx?nx.k:nextK(st.k), fn=(nk&&nk!==st.k)?nextFirst(nk,nx,f,fsg):'';
    var um=(bed||nx)?3000:d.lup;   /* ★[BGM_TIMING2_1101] 편지만 따로 들으면(다음 줄 없음) 오름은 종전 그대로(4초 · KNOBS_1031 ②) */
    if(fn&&fn!==f){ LPB.on=true; BED.who='lp'; var v0=BED.cur, tk=++LPB.lt;
      var start=function(){ var q0=curStep(); if(!LPB.on||BED.who!=='lp'||LPB.lt!==tk||(q0&&q0.k!==st.k&&q0.k!==nk)) return;   /* [DETAIL_R2_1101 ⑥] */ if(bed&&BED.cur.src&&BED.cur.want>-60){ play(fn,vx(p.speech,fn),3000,atOf(fn,nx)); LPB.f=fn; return; }   /* ★[BGM_TIMING2_1101] «음악과 함께» — 정적 없이 3초 겹침 */
        var nv=startVoice(fn,vx(p.speech,fn),um,atOf(fn,nx)); if(!nv) return; if(BED.cur.src) stopVoice(BED.cur,300); BED.cur=nv; LPB.f=fn; };
      if(!bed&&v0.src) ramp(v0,-90,300);
      if(ok(fn)){ if(bed) start(); else setTimeout(start,w); LPB.tailTo=Date.now()+w+um; return w+um+600; }
      /* 아직 안 왔다 — 옛 곡은 −90(«음악과 함께»도 1.5초에 내린다) · 오면 그 곡만(정적이 남았으면 남은 만큼 뒤에) · 이미 다음 순간 뜸이 맡았으면(lt 가 바뀜) 손대지 않는다 */
      if(bed&&v0.src) ramp(v0,-90,1500); var t0=Date.now(); LPB.pend=fn;
      want(fn,function(b){ if(!b||LPB.lt!==tk||LPB.pend!==fn) return; setTimeout(start,Math.max(0,w-(Date.now()-t0))); });   /* ★[SEAM_BG03 T05] 늦게 온 곡 = 그 장면 파일 · 그 차례일 때만(못 받음 · 멈춤 · 다음 줄로 옮김 뒤에는 옛 곡도 새 곡도 올리지 않는다) */
      LPB.tailTo=Date.now()+w+um; return w+um+600; }
    /* 다음 첫 줄 곡이 옛 곡과 같다(축배 · 닫는 인사의 M4 등) · 다음 곡이 없다 — 종전대로 옛 곡을 정적 뒤 말 아래 크기로 */
    if(!ok(f)) return 0;
    LPB.on=true; BED.who='lp'; var tk2=++LPB.lt, k0=st.k;
    if(!(BED.cur.src&&BED.cur.f===f)){ play(f,-90,200,LPB.keep[f]||0); LPB.f=f; } var v=BED.cur; if(!bed) ramp(v,-90,300);
    setTimeout(function(){ var q=curStep(); if(BED.cur===v&&LPB.on&&LPB.lt===tk2&&(!q||q.k===k0||q.k===nk)) ramp(v,vx(p.speech,f),d.lup); },w);   /* ★[DETAIL_R2_1101 ⑥] 차례(turn) · 지금 순간이 그대로일 때만 */
    LPB.tailTo=Date.now()+w+d.lup; return w+d.lup+600; }
  /* ★[GPT_R1_NOMUS] 새 구간 곡을 기다리다 «음악 없이 먼저» · «불러오지 못했어요»가 뜨면 흐르던 앞 곡도 1.5초에 내린다 — 화면(나레이션만) = 소리 · 곡이 늦게 오면 줄 사이에서 그 곡으로(LPB.late) */
  function oldHush(f){ var q=curStep(); LPB.noMus=q?{ k:q.k, f:f }:null; if(BED.who==='lp'&&BED.cur&&BED.cur.src&&BED.cur.f!==f&&num(BED.cur.want,-90)>-60) ramp(BED.cur,-90,1500); }
  function lpLead(st,re){ if(!emb()||!st) return 0; if(pzNow()){ holdOn(st); return 0; }   /* [REG_P17] */ arrLeave(st);   /* [ARRIVE_ONCE_VISIT_1115] */ showMark(st); if(BED.who==='card') stopCard(true); durWarm(); var f=fileFor(st);   /* [GPT_R1_JUMP] 뜸 줄도 «보여 준 줄» 기록 */
    /* ★[DETAIL_R1_1101 ②] 곡 목록이 아직 안 왔다 — 곡 받기와 같은 8초 기다림 · 1.5초 넘으면 «음악을 불러오는 중이에요» · 목록이 오면 지금 줄 곡을 다시 정해 깐다(뜸 자리면 뜸부터) */
    if(!f&&avWait()&&(segAt(st.k)||st._base||st.k==='prevideo'||st.k==='_close')){ list(); var tl=++LPB.lt; LPB.on=true; BED.who='lp'; clearTimeout(LPB.ln); LPB.ln=setTimeout(function(){ if(LPB.lt===tl&&leadOf()===st) note('load'); },LOAD_MS);
      AV.cb.push(function(){ if(LPB.lt!==tl) return; clearTimeout(LPB.ln); if(LPB.note) note('');
        if(leadOf()===st){ var ms=lpLead(st,re); if(re) re(ms); return; } var q=curStep(); if(q) lpShow(q); });
      return re?LEAD_WAIT:0; }
    if(st.k!=='declare'&&lvOf(st,f||BED.cur.f)<=-60){ if(BED.who==='lp'&&BED.cur.src&&(BED.cur.want==null||BED.cur.want>-60)){ LPB.on=true; LPB.cheer=false; var _sf=(st.k==='prevideo'||st.slug==='narr-close-bow'||st.slug==='narr-open')?2000:1500; ramp(BED.cur,-90,_sf); return _sf+1000; } return 0; }   /* ★[PREVIDEO_AFTER_1101] 식전 영상 소개 앞은 2초에 내리고 정적 1초 */   /* ★[BGM_TIMING_1101] 무음 첫 줄 — 그 순간 곡이 없어도(편지 «음악 없이») 흐르던 곡을 1.5초에 끄고 정적 1초 */
    if(!f) return 0;
    if(st.k==='declare'&&lvOf(st,f)<=-60){ var _dq=seq().filter(onOf), _di=_dq.indexOf('declare');   /* ★[MEANING_R1_1102 18] 반지 바로 뒤일 때만 «4초 내림 + 2.5초 정적»(당일 콘솔과 같은 조건) · 그 밖에는 앞 음악을 1.5초에 끄고 정적 1초 → 선언 여는 말(정적이 두 번 겹치지 않게) */
      if(_di>0&&_dq[_di-1]==='ring') return lpDeclare(st,f,re);
      if(BED.who==='lp'&&BED.cur.src&&(BED.cur.want==null||BED.cur.want>-60)){ LPB.on=true; LPB.cheer=false; LPB.m7=false; ramp(BED.cur,-90,1500); return 2500; } return 1000; }   /* [DETAIL_R2_1101 ③] */   /* [KNOBS_1031] 선언 앞은 당일 연출 */
    /* ★[BGM_TIMING_1101] 순간 첫 줄이 무음(−60 이하 · 편지 «음악 없이» 등)이면 뜸 대신 «끄고 정적 1초» — 앞 곡이 흐르면 1.5초에 −90 → 1초 뒤 첫 멘트(당일 1.5초 내림 + 내림 끝 대기와 같다) · 그 순간만이면 처음부터 음악 없이 · 판정은 위(곡이 없어도) */
    var p=PR(), cont=!!(BED.who==='lp'&&BED.cur.src&&BED.cur.f===f), ms=cont?3000:6000;   /* ★[LEAD_LONGER_1031 사장님 «처음 BGM 노래가 좀 더 흐른 뒤 멘트가 나왔으면»] 뜸 새 곡 3 → 6초 · 이어지는 곡 1.5 → 3초(큐 사이 크기 −8 · 끝 0.8초 미리 낮추기) */
    if(st.k!=='toast') LPB.m7=false; LPB.on=true; BED.who='lp'; LPB.cheer=false; subNote(st);
    var go=function(){ play(f,vx(p.music,f),p.up,atOf(f,st,1)); LPB.f=f; var v=BED.cur, db=lvOf(st,f);
      if(v.want>db+0.5) setTimeout(function(){ if(BED.cur===v&&LPB.on&&curStep()===st) ramp(v,db,p.down); },Math.max(0,ms-p.down-p.aft)); };   /* ★[LAYER7_DUCK_1108] 뜸 끝 — 1.6초에 말 아래로 · 다 낮아진 뒤 0.4초에 첫 말(종전 0.8초) */
    /* ★[MEANING_R2_1102 ENTRY_HUSH] 입장 첫 줄 — 흐르던 화촉 곡을 2초에 −90 → 정적 1초 → 입장 곡은 무음에서 입장 구호 아래(그 줄 크기 −12 · 뜸 없음) · 두 곡이 겹치는 자리 0 */
    if(f===ENT_F&&st.k==='entry'&&BED.who==='lp'&&BED.cur.src&&BED.cur.f!==ENT_F){ var _v0=BED.cur, _tkh=++LPB.lt; LPB.on=true; if(_v0.want>-60) ramp(_v0,-90,2000); if(!BUF[f]) want(f);
      /* ★★[ENTRY_WAIT_HUSH_1115 2026-11-15 BGM 섹션 · GPT 라운드 4 14] 입장 곡이 아직 안 왔으면 — 구호 줄(lpShow)이 화촉 곡을 그 줄 크기로 되살리거나 늦게 온 입장 곡을 따로 틀지 않게 처음부터 «기다림»(LPB.entLate)으로 둔다.
           종전: 기다리는 동안 lpShow 의 «새 곡을 받는 동안 흐르는 곡도 지금 줄 크기로»(DETAIL_R5_1101 규칙 4)가 꺼 둔 화촉 곡을 −90 → −9.2 dB 로 올렸고(재 본 값 · 1.5초 늦은 곡 · NO_RELIFT_1102 어긋남), 곡이 오면 lpShow 의 받기 콜백과 아래 _put 이 따로 틀어
           강조 0:05 곡은 처음부터 두 번(강조가 구호 말끝 −12.3초 · +0.2초) · 입장 곡 시작은 아래 _put 한 길(ENTRY_LATE_FILE_1115 지난 초 · ENTRY_LATE_MUSIC_1115 모자라는 만큼 늦게) · 못 받으면 «불러오지 못했어요» 한 줄 · 정적 그대로 */
      if(!(BUF[f]&&BUF[f].st==='ok')) LPB.entLate={ st:st, tk:_tkh };
      setTimeout(function(){ if(LPB.lt!==_tkh) return; var q=curStep(); if(!q||q.k!=='entry') return; var _t3=Date.now();   /* [ENTRY_LATE_FILE_1115] 구호가 시작된 때 */ var _put=function(_w){ var q2=curStep(); if(LPB.lt!==_tkh||!q2||q2.k!=='entry'||!(BUF[f]&&BUF[f].st==='ok')) return; var _at=entHushAt(st,(Date.now()-_t3)/1000); if(_at<-0.05&&!_w){ LPB.entLate={ st:q2, tk:_tkh }; setTimeout(function(){ _put(1); },Math.round(-_at*1000)); return; } LPB.entLate=null;   /* ★[ENTRY_LATE_MUSIC_1115] 곡 앞부분이 구호보다 짧다 — 모자라는 만큼 늦게(곡 처음부터) · 그동안 이 줄의 lpShow 가 곡을 먼저 걸지 않는다 */ var nv=startVoice(f,lvOf(q2,f),1500,Math.max(0,_at)); if(!nv) return;   /* [ENTRY_HOOK_PV_1114] 뜸 없는 길 — 구호 말끝 0.3초 뒤가 강조 자리 */ if(BED.cur.src) stopVoice(BED.cur,200); BED.cur=nv; LPB.f=f; BED.who='lp'; };
        if(BUF[f]&&BUF[f].st==='ok') _put(); else want(f,function(b,ec){ if(b) _put(); else if(LPB.entLate&&LPB.entLate.tk===_tkh){ LPB.entLate=null; note('fail',ec); } }); },3000);   /* [ENTRY_WAIT_HUSH_1115] */
      return 3000; }
    if(BUF[f]&&BUF[f].st==='ok'){ go(); return ms; }
    /* ★★[BED_LOAD_1101 ②] 곡이 아직 안 왔다(LTE · GAS base64) — 뜸이 곡 없이 지나가지 않게 최대 8초 기다린다 · 1.5초 넘으면 지금 줄 아래 «음악을 불러오는 중이에요» ·
         오면 그때부터 뜸 6초(re = 빌더 뜸 시계를 다시 건다) · 8초가 지나면 멘트부터(곡이 오면 lpShow 처럼 그 줄 크기로) · 못 받으면 «불러오지 못했어요 (코드)» 한 줄 · 멘트는 곧바로 */
    /* ★★[LEAD_FIRST_1101 사장님 아이폰 «이 순간 전체 듣기 처음 누르면 … 멘트랑 노래가 동시에 나오는 경우가 생겨»] 음악이 먼저 · 뜸 · 멘트 —
         곡이 아직이면 멘트를 미루고 최대 20초 기다린다(LEAD_WAIT) · 20초가 지나도 안 오면 음악 없이 멘트부터 + «음악 없이 먼저 들려 드려요 · 곡이 오면 이어서 흘러요» ·
         멘트가 시작된 뒤 곡이 오면 말하는 줄 도중에는 틀지 않고 줄 사이(lpGap)에서 다음 줄 크기로 3초에 걸쳐(LPB.late) · 늦은 콜백은 뜸이 끝났으면 go() · re() 를 부르지 않는다 */
    var tk=++LPB.lt; LPB.pend=f; LPB.late=null; clearTimeout(LPB.ln); LPB.ln=setTimeout(function(){ if(LPB.lt===tk&&LPB.pend===f&&leadOf()===st) note('load'); },LOAD_MS);
    clearTimeout(LPB.lw); LPB.lw=setTimeout(function(){ if(LPB.pend===f&&LPB.on&&!(BUF[f]&&BUF[f].st==='ok')){ note('nomus'); oldHush(f); } },LEAD_WAIT-50);
    want(f,function(b,ec){ clearTimeout(LPB.ln); clearTimeout(LPB.lw); if(!LPB.on||LPB.pend!==f) return;
      if(!b){ if(LPB.lt!==tk) return; note('fail',ec); oldHush(f); if(leadOf()===st&&re) re(0); return; }
      if(LPB.lt===tk&&leadOf()===st){ note(''); go(); if(re) re(ms); return; }   /* 아직 뜸 — 그때부터 뜸 6초 */
      LPB.late={ f:f }; });   /* 멘트가 이미 시작됐다 — 다음 줄 사이에서 */
    if(!BUF[f]) return 0;   /* 그 자리에서 못 받음(연결 없음) — 뜸 없이 멘트 · 줄은 위에서 */
    return re?LEAD_WAIT:ms; }
  var LEAD_WAIT=20000;   /* [LEAD_FIRST_1101] 8 → 20초 */
  function leadOf(){ try{ return (typeof LP!=='undefined')?LP.leadSt:null; }catch(x){ return null; } }
  /* [BED_LOAD_1101 ②③] 지금 줄 아래 한 줄 — 곡 카드 «곡을 불러오는 중이에요»와 같은 꼴(bgm-note bed-load) · 빌더 _lBedNote 가 그린다 · 그 순간 듣기 동안 */
  function note(kind,ec){ var t=kind==='load'?'음악을 불러오는 중이에요':kind==='nomus'?'음악 없이 먼저 들려 드려요 · 곡이 오면 이어서 흘러요':kind==='fail'?'음악을 불러오지 못했어요 · 나레이션만 들려 드려요 (코드 '+(ec||'L4')+')':kind==='sub'?'준비 중이라 지금은 ‹'+ec+'› 곡이 대신 흘러요':'';   /* [DETAIL_R1_1101 ①] sub = 대신 흐르는 곡 */ LPB.note=t; LPB.noteK=(curStep()||{}).k||'';
    try{ if(typeof _lBedNote==='function') _lBedNote(t); }catch(x){} }
  /* 줄과 줄 사이 — 다음 줄이 말이면 0.4초 앞서 내린다 · «위하여» 차례가 끝나면 축배 크기로 */
  function lpGap(pv,nx,gap,tg){ if(!emb()||!LPB.on||BED.who!=='lp') return; var p=PR(), gk=++LPB.gk, gOk=function(){ return LPB.gk===gk&&(!nx||curStep()===nx); };   /* ★[B2_EUM10] 쉼 예약 = 실행 번호 + 다음 줄 — 이전 · 다음 · 순간 이동 · 멈춤 · 새 쉼(lpShow · lpEnd · turn · 다음 lpGap)이면 지난 예약은 크기를 바꾸지 않는다 */
    if(LPB.late&&nx){ var lz=LPB.late; if(BUF[lz.f]&&BUF[lz.f].st==='ok'&&fileFor(nx)===lz.f&&!(BED.cur.src&&BED.cur.f===lz.f)){ LPB.late=null; if(LPB.note) note(''); play(lz.f,lvOf(nx,lz.f),3000,atOf(lz.f,nx)); LPB.f=lz.f; LPB.pend=''; return; } }   /* ★[LEAD_FIRST_1101 3] 늦게 온 곡은 줄 사이에서 · 다음 줄 크기로 3초 */
    if(LPB.tailTo&&Date.now()<LPB.tailTo) return;   /* ★[BGM_TIMING_1101] 편지 끝 연출(정적 → 오름) 중에는 순간이 바뀌어도 −8 로 올리지 않는다 */
    /* [BGM_FIX_1030] «위하여» 차례가 끝나면 축배 곡(M7)으로 — 강조 위치(start)에서 0.6초에 축배 크기로(곡이 없으면 지금 곡이 크기만) */
    if(pv&&pv.cheer&&nx&&nx.slug==='narr-close-bow'&&nx.dk!=null&&nx.dk<=-60) setTimeout(function(){ if(gOk()&&LPB.on&&BED.who==='lp'&&BED.cur.src) ramp(BED.cur,-90,2000); },Math.max(0,gap-3000));   /* ★[MEANING_R1_1102 14] «위하여» 뒤 축배 곡이 흐르다 닫는 인사 3초 앞에서 2초에 내리고 정적 1초 */
    if(pv&&pv.cheer){ LPB.cheer=true; LPB.m7=true; var f7=songAt('toast'), s7=f7?P.byF(f7):null;
      if(f7&&BUF[f7]&&BUF[f7].st==='ok'&&f7!==BED.cur.f){ if(BED.cur.src) stopVoice(BED.cur,p.toastUp); BED.cur=startVoice(f7,p.toast,p.toastUp,s7&&s7.start!=null?+s7.start:0)||Voice(); LPB.f=f7; return; }
      /* ★[DETAIL_R3_1101 ⑤] 축배 곡(M7)이 아직 오는 중 — 앞 곡을 축배 크기로 올리지 않는다 · «음악을 불러오는 중이에요» · 축배 차례가 아직이면 오는 대로 0.6초에 M7 · 못 받으면 «불러오지 못했어요» */
      if(f7&&f7!==BED.cur.f&&!(BUF[f7]&&BUF[f7].st==='ok')){ var tk7=LPB.lt; note('load'); want(f7,function(b,ec){ var q=curStep(); if(LPB.lt!==tk7||!LPB.m7||!q||q.k!=='toast'){ if(LPB.note==='음악을 불러오는 중이에요') note(''); return; } if(!b){ note('fail',ec); return; } note(''); if(BED.cur.src) stopVoice(BED.cur,p.toastUp); BED.cur=startVoice(f7,p.toast,p.toastUp,s7&&s7.start!=null?+s7.start:0)||Voice(); LPB.f=f7; }); return; }
      if(!BED.cur.src) return; ramp(BED.cur,p.toast,p.toastUp); var ps=P.byF(BED.cur.f); if(ps&&ps.start!=null&&BED.cur.src){ var at=+ps.start, f=BED.cur.f; stopVoice(BED.cur,200); BED.cur=startVoice(f,p.toast,p.toastUp,at)||Voice(); } return; }
    /* [BGM_FIX_1030] 닫는 인사 나레이션 뒤 — 목례 · 박수와 함께 M6 으로(3초 겹쳐 · 큐 사이 크기) */
    if(pv&&pv.k==='_close'&&pv.slug==='narr-close-bow'){ var f6=songAt('_close'); if(f6&&BUF[f6]&&BUF[f6].st==='ok'){ play(f6,p.music,p.up,LPB.keep[f6]||0); LPB.f=f6; } return; }
    if(!BED.cur.src) return;
    if(pv&&nx&&nx.after&&!pv.after){ if(BED.cur.want>-60) ramp(BED.cur,-90,2000); return; }   /* [MEANING_R1_1102 16] 앞 곡을 2초에 내리고 M8L 은 무음에서(줄이 시작할 때) */
    if(pv&&nx&&((pv.k!==nx.k&&(nx.k==='prevideo'||nx.slug==='narr-close-bow'))||nx.slug==='narr-open')&&nx.dk!=null&&nx.dk<=-60){   /* [MEANING_R1_1102 1] 개식사 앞 — 하객 맞이 곡이 2초에 내려가고 정적 1초 */   /* [MEANING_R1_1102 14] 닫는 인사 앞도 같은 경계 */ if(BED.cur.want>-60) ramp(BED.cur,-90,2000); return; }   /* ★[PREVIDEO_AFTER_1101] 식전 영상 소개 앞 — 흐르던 곡을 2초에 끄고 정적 1초(쉼은 빌더가 3초로) */
    if(pv&&nx&&pv.k!==nx.k&&(nx._pre||nx._noLead)){ var dbb=vx(p.speech,BED.cur.f), vb=BED.cur; if(vb.want>dbb+0.5){ var lb=Math.min(p.down,Math.max(300,gap-p.aft)); setTimeout(function(){ if(gOk()&&BED.cur===vb&&LPB.on) ramp(vb,dbb,lb); },Math.max(0,gap-lb-p.aft)); }   /* [LAYER7_DUCK_1108] 사이 끝 0.4초 앞에 다 낮아지게(사이 길이 그대로) */ return; }   /* ★[BRIDGE_FIRST_1101] 다음 줄이 이음말이면(★[BGM_TIMING2_1101] «음악과 함께» 축사 · 편지 여는 말도) −8 로 올리지 않고 0.8초 미리 낮춰 말 아래 크기로(앞 곡 그대로) */
    if(pv&&nx&&pv.k!==nx.k&&nx.k==='entry'&&BED.cur.f!==ENT_F){ if(BED.cur.want>-60) ramp(BED.cur,-90,2000); return; }   /* ★[MEANING_R2_1102 ENTRY_HUSH] 입장 앞 숨 고르기 — 화촉 곡은 −8 로 올리지 않고 2초에 −90(입장 첫 줄 뜸이 정적 1초 뒤 입장 곡을 무음에서) */
    if(pv&&nx&&pv.k!==nx.k&&nx.k!=='declare'&&!personal(nx)&&nx.dk!=null&&nx.dk<=-60) return;   /* ★[BGM_TIMING_1101] 다음 순간 첫 줄이 무음이면 −8 로 올리지 않는다 — 곧 뜸 자리에서 1.5초에 −90 (편지 «음악 없이») */
    if(pv&&nx&&pv.k!==nx.k&&BED.cur.want!=null&&BED.cur.want<=-60) return;   /* ★[SILENT_STAY_1102 BGM 섹션 «받는 말 끝 → 화촉 사이 하객 맞이 곡이 −8 로 0.6초 되살아난다»] 정적이던 앞 곡은 순간이 바뀌어도 올리지 않는다(−90 그대로 정리) · 새 곡은 다음 순간 뜸(lpLead)에서 무음부터 */
    if(pv&&nx&&pv.k!==nx.k){ ramp(BED.cur,Math.max(BED.cur.want,vx(p.music,BED.cur.f)),TAIL.up); return; }   /* ★[LISTEN_LOOK_LEVEL_1101 ③] 이어 듣기 — 순간이 바뀔 때 끄지 않고 큐 사이 크기(−8)로 이어 흐른다 · 다음 순간 뜸(lpLead)이 같은 곡이면 그대로 · 새 곡이면 3초 겹쳐 넘긴다 */
    if(!nx||fileFor(nx)!==BED.cur.f) return;
    /* ★[TIME_GAP_1102] 시간이 흐르는 쉼(tg 'min') = 0.8초에 −8 · 제목만 바뀜('evt') = −12(말 아래에선 올리고 · 크게 흐르던 곡은 내린다) · 다음 줄 0.8초 앞에서 말 아래로 · 정적(−60 아래)은 그대로 */
    if(tg&&pv&&pv.k===nx.k&&BED.cur.want>-60&&lvOf(nx)>-60){   /* 다음 줄이 정적(편지 끝 · 선언)이면 올리지 않는다 */ var vt=BED.cur, tl=vx(tg==='min'?p.music:-12,vt.f), dbt=lvOf(nx); if(Math.abs(tl-vt.want)>0.5) ramp(vt,tl,800);   /* 크게 흐르던 곡(입장 0 dB)도 쉼 크기로 */ var _tf=Math.min(p.down,Math.max(300,gap-800-p.aft)); setTimeout(function(){ if(gOk()&&BED.cur===vt&&LPB.on&&vt.want>dbt+0.5) ramp(vt,dbt,_tf); },Math.max(0,gap-_tf-p.aft)); return; }   /* [LAYER7_DUCK_1108] 다음 줄 0.4초 앞에 다 낮아지게 */
    var _fw=cueBy(nx.slug); if(_fw&&_fw.fadeWith){ var _va=BED.cur, _dba=lvOf(nx,_va.f); LPB.arr=null;   /* ★[ARRIVE_SETTLE_PV_1114] 도착 멘트 — 말 아래로 미리 낮추지 않고(ENTRY_SETTLE), 잦아듦(4.5초 · 무음까지 dB 직선)만 멘트 1.0초 앞에 먼저 시작(당일 콘솔 EAR_D_1106 ② 와 같게 · 사이 길이 그대로) */
      if(_dba<=-60&&num(_va.want,-90)>-60) setTimeout(function(){ if(!gOk()||BED.cur!==_va||!_va.src||!LPB.on||BED.who!=='lp'||pzNow()) return; LPB.arr={ v:_va, st:nx }; ramp(_va,_dba,_fw.fadeMs||4500,1); },Math.max(0,gap-ARRIVE_LEAD)); return; }
    var db=lvOf(nx);
    /* ★★[SONG_OPEN_FADE_PV_1114 2026-11-14 BGM 섹션 · GPT 라운드 1 후보 ⑦ · 연습 ≠ 당일] 축가 여는 말 → MR 자리 — 본식 피아노가 여는 말 아래로 흐르던 날(가족 · 기록처럼 축가 앞이 조용하지 않은 식순)
         종전: 다음 줄(«여기서 축가를 불러요» · −90)로 0.35초 사이에 0.3초 만에 꺼짐(말 아래 낮춤 규칙의 최소 0.3초가 «끄기»에 쓰였다) · 결정 MEANING_R1_1102 8 = «줄 끝 1.5초에 정적 · 정적 1초 뒤 MR»(당일 큐 post 1.5초).
         고침 = 앞 줄의 엔진 큐가 «줄 끝에 음악을 정적으로»(post music:'to' · −60 아래 · ms)를 실었고 다음 줄이 정적이면, 줄이 끝난 그때부터 그 ms(1.5초)에 걸쳐 내린다 — 당일 콘솔과 같은 자리(말이 끝난 뒤) · 같은 길이 ·
               사이(0.35초)는 그대로라 내림의 뒤쪽은 소리 없는 다음 줄(3초 자리) 처음과 겹친다 · 그 줄이 시작돼도 다시 걸지 않는다(LPB.arr) · 지금 해당하는 큐는 축가 여는 말(narr-song) 하나.
         그대로: 말 아래 낮춤(LAYER7_DUCK 사이 − 0.4초 · 최소 0.3초) · 무음 경계는 직선(LAYER7 «곡선 밖») · 이미 조용한 날(정석 — 축사 뒤)은 아무 일 없음 · 검사 scripts/audit/pv-fix-1114.mjs ② */
    if(db<=-60&&pv&&num(BED.cur.want,-90)>-60){ var _pq=cueBy(pv.slug), _pm=0; ((_pq&&_pq.post)||[]).some(function(o){ if(o&&o.music==='to'&&num(o.v,0)<=-60&&+o.ms>0){ _pm=+o.ms; return true; } return false; });
      if(_pm>0){ LPB.arr={ v:BED.cur, st:nx }; ramp(BED.cur,db,_pm); return; } }
    if(BED.cur.want>db+0.5){ var lead=Math.min(nx.fm||p.down,Math.max(300,gap-p.aft)), v=BED.cur; setTimeout(function(){ if(gOk()&&BED.cur===v&&LPB.on) ramp(v,db,lead); },Math.max(0,gap-lead-p.aft)); } }   /* ★[LAYER7_DUCK_1108] 내림 1.6초(박수 뒤 줄 fm) · 다 낮아진 뒤 0.4초에 다음 말 · 사이가 짧으면 사이 − 0.4초 동안(최소 0.3초) */   /* [BGM_FIX_1030] 미리 낮추기 0.8초 · 박수 뒤 줄 1.5초(fm) */
  function lpEnd(keepHold){ if(!keepHold){ LPB.hold=null; LPB.nsw=null; }   /* [CLAP_PEND_KEEP_1115] 멈춤만 받는 중인 박수 곡을 남긴다 */   /* [REG_P17] 끄기 · 끝내기 · 새 시작은 보류를 지운다 · 멈춤 감시(아래 setInterval)는 보류를 남긴다 */ if(LPB.note) note(''); LPB.lt++; LPB.gk=(LPB.gk||0)+1; LPB.aft=''; LPB.showSt=null; LPB.natSt=null; LPB.noMus=null; LPB.rs=0; LPB.rsSt=null;   /* [B2_EUM09] 끝내기 · 새 시작은 이어 든 줄 기록도 지운다 */ LPB.lf=null; LPB.hzL=null; LPB.hushF=''; LPB.cut=null; LPB.arr=null;   /* [MEANING_R2_1102] 듣기가 끝나면 «들린 곡» 기억도 비운다 · [ONE_FLOW_1106 ⑥] 끊긴 곡 기억도 */ if(LPB.pz) LPB.pz.keep=0; if(BED.who==='tail'){ clearTimeout(LPB.tt); hushAll(1500); return; }   /* [LISTEN_LOOK_LEVEL_1101 ③] 여운 중 ⏹ = 지금처럼 1.5초에 잦아듦 */
    if(BED.who!=='lp') return; if(BED.cur.f) LPB.keep[BED.cur.f]=posOf(BED.cur); LPB.on=false; LPB.f=''; LPB.pend=''; LPB.late=null; LPB.m7=false; hushAll(1500); }
  /* ★[LISTEN_LOOK_LEVEL_1101 ③ 사장님 «마지막 나레이션이 끝나면 노래는 다시 커지는 거야?»] 끝까지 들으면(⏹ 가 아니라) 여운 —
       음악이 1.2초에 큐 사이 크기(−8 · 이미 더 크면 그대로)로 올라와 5초 흐른 뒤 3초에 걸쳐 잦아들며 끝 · 그동안 ⏹ · 다른 듣기 · 곡 카드가 오면 그쪽이 이긴다 */
  var TAIL={ up:1200, hold:5000, down:3000 };
  function lpFin(){ if(BED.who!=='lp'||!BED.cur.src||(BED.cur.want!=null&&BED.cur.want<=-60)){ lpEnd(); return; }   /* ★[NO_RELIFT_1102] 정적으로 끝난 순간(축가 끝 박수 · 편지 «음악 없이» …)은 여운으로 앞 곡을 되살리지 않는다 · 편지 끝 오름(lpTail)은 그대로 */
    var p=PR(), v=BED.cur, f=v.f; LPB.keep[f]=posOf(v); LPB.lf=null; LPB.on=false; LPB.f=''; LPB.pend=''; LPB.m7=false; BED.who='tail'; clearTimeout(LPB.tt);
    ramp(v,Math.max(v.want,vx(p.music,f)),TAIL.up);
    LPB.tt=setTimeout(function(){ if(BED.cur!==v||BED.who!=='tail') return; ramp(v,-90,TAIL.down);
      LPB.tt=setTimeout(function(){ if(BED.cur===v&&BED.who==='tail'){ hushAll(100); paintLp(); } },TAIL.down+100); },TAIL.up+TAIL.hold); }
  /* ★[DETAIL_R1_1101 ④] 여운(5초 + 3초)도 «흐르는 중» — 순간을 옮기거나 · 다른 소리를 틀거나 · ■ 를 누르면 1.5초에 잦아든다(종전엔 여운이 hush 를 무시했고 · 줄이 비어 lsStop 도 안 불렸다) */
  function inTail(){ return BED.who==='tail'&&!!BED.cur.src; }
  function tailHush(){ if(BED.who!=='tail') return false; clearTimeout(LPB.tt); hushAll(1500); paintLp(); return true; }
  function paintLp(){ try{ if(typeof _mpPaint==='function') _mpPaint(); }catch(x){} }
  /* ★«연습 중 멈춤 = 음악 −20 으로 계속»(prKeep) 금지 — 2026-11-01 검토 198 로 걷음 [PR_WAY_198] · «잠시 멈춤»은 소리 · 진행 · 음악 자리가 함께 멈추고(아래 pz · ② 와 같다) 다시 누르면 그 곡 그 자리에서 잇는다.
     B «직접 해보기»의 두 분 차례 기다림은 멈춤이 아니다(LP.paused 아님) — 음악은 그 줄 크기 그대로(말 아래 −20 · 일부러 둔 정적 −90 은 올리지 않는다) */
  function curStep(){ try{ return (typeof LP!=='undefined'&&LP.q)?LP.q[LP.i]:null; }catch(x){ return null; } }
  /* 멈춤 · 끝 — 플레이어가 멈추면(■ · 다른 순간 · 끝) 곡도 잦아든다 */
  setInterval(function(){ if(BED.who!=='lp'||!BED.cur.src) return; var dead=true, pz=false; try{ dead=typeof LP==='undefined'||!LP.q||!LP.q.length||LP.paused||LP.one; pz=!!(LP.q&&LP.q.length&&LP.paused&&!LP.one); }catch(x){} if(!dead) return;
    if(pz){ var v=BED.cur; LPB.pz={ f:v.f, pos:posOf(v), want:v.want, st:curStep() }; }   /* ★[DETAIL_R1_1101 ③] 멈춤 — 곡 · 자리 · 크기를 적어 둔다(이어 들으면 그 곡 그 자리에서 0.6초에) */
    lpEnd(1); if(pz&&LPB.pz) LPB.pz.keep=1; },250);   /* [REG_P17] 보류 남김 */
  /* [DETAIL_R1_1101 ③] 이어 듣기(lsToggle) — 멈춘 그 곡 · 그 자리 · 지금 줄 크기로 0.6초에 다시 올린다 */
  /* ★★[CLAP_PEND_KEEP_1115 2026-11-15 BGM 섹션 · GPT 라운드 3 17] 선언 뒤 박수 곡(새 곡)을 받는 중 «잠시 멈춤» → 곡이 오기 전에 이어 들으면 — 앞 곡을 되살리지 않고 정적으로 기다렸다가, 온 새 곡을 그 줄 크기로.
       종전: 멈춤 기록(LPB.pz)에는 «멈출 때 흐르던 곡»(선언 앞 곡 B09 · −90)만 있어 이어 들으면 B09 가 박수 줄 크기(−8)로 되살아났고, 늦게 온 B10 은 차례 번호가 바뀌어 0회
             (도착이 이어 듣기보다 먼저면 BGM_OFF_STAYS_OFF_1114 가 멈춤 기록을 새 곡으로 바꿔 정상) · 결정 MEANING_R2_1102 DECLARE_LIFT «앞 곡을 멈춘 자리부터 되살리지 않는다» · NO_RELIFT.
       고침 = 받는 중인 새 곡과 그 줄을 적어 두고(LPB.nsw · 멈춤 lpEnd(1)은 남기고 끄기 · 끝내기 · 새 시작은 지운다) · 이어 들을 때 그 줄이면 정적으로 기다려 온 새 곡을 강조 자리 · 그 줄 크기로 0.6초에 ·
             기다리는 사이 다시 멈추거나 줄을 옮기면 걸지 않는다 · 검사 scripts/audit/pv-r3-1115.mjs 17 */
  function lpResume(){ if(LPB.hold) return holdGo();   /* [REG_P17] 보류된 켜기 */ var _ns=LPB.nsw; if(_ns&&emb()&&curStep()===_ns.st&&!(BED.cur.src&&BED.cur.f===_ns.f)){ LPB.pz=null; LPB.on=true; BED.who='lp'; var _tk=LPB.lt;   /* [CLAP_PEND_KEEP_1115] */
      want(_ns.f,function(b){ if(!b||LPB.nsw!==_ns||LPB.lt!==_tk||curStep()!==_ns.st||pzNow()) return; var nv=startVoice(_ns.f,lvOf(_ns.st,_ns.f),RESUME_MS,reHook(_ns.f,b)); if(!nv) return; LPB.cut=null; if(BED.cur.src) stopVoice(BED.cur,300); BED.cur=nv; LPB.f=_ns.f; LPB.lf={ sg:'M4', f:_ns.f }; LPB.nsw=null; }); return true; }
    var z=LPB.pz; LPB.pz=null; if(!z||!z.keep||!emb()||!z.f||!(BUF[z.f]&&BUF[z.f].st==='ok')) return false; var st=curStep(); if(!st) return false;
    LPB.on=true; BED.who='lp'; var nv=startVoice(z.f,lvOf(st,z.f),RESUME_MS,z.pos); if(!nv) return false; if(BED.cur.src) stopVoice(BED.cur,300); BED.cur=nv; LPB.f=z.f; LPB.rs=Date.now(); LPB.rsSt=curStep(); return true; }
  var RESUME_MS=600;
  /* 듣기 전에 그 순간들의 곡을 받아 둔다 */
  /* ★[BED_LOAD_1101 ⑤] 순간 쪽이 열리면(흐름이 그려질 때) 그 순간 곡 하나를 조용히 받아 둔다 · 한 곡에 한 번 · 셋 한도 안(prune) · 목록이 늦으면 목록이 온 뒤 */
  var MW={ tried:{}, after:'' };
  /* ★[BED_LOAD_1101 덧1 ③] 한 순간에 받아 둘 곡 — 축사 · 편지 «음악과 함께» = 여는 말 곡 M4 + 고른 M4S5 · M4S6 · 축배 = 잇는 곡(toastBed) + 축배 곡 M7 · 그 밖 = 그 순간 곡 */
  function songsOf(k){ var o=[], add=function(f){ if(f&&o.indexOf(f)<0) o.push(f); };
    if(k==='free'||k==='letter') add(m4());   /* [ONE_FLOW_1106] */
    else if(k==='toast'){ add(toastBed()); add(effHas('M7')); } else if(k==='prevideo') add(backBed('prevideo')); else if(k==='_close'){ add(backBed('_close')); add(songAt('_close')); } else add(songAt(k)); return o; }   /* [DETAIL_R1_1101 ⑤ ⑨] */
  /* ★[WARM_DAY_1115 2026-11-15 BGM 섹션 · GPT 라운드 3 20] 순간 쪽을 열 때 미리 받는 곡 맨 앞 = 그 순간 하나 듣기의 첫 곡(dayAt · 당일 시간표 그 자리 곡 · SCREEN_SOUND_1102) —
       종전엔 고른 곡(songAt)만 받아 본식 순간(가족 덕담 B10 · 받은 곡 B09)은 누른 뒤에야 받기 시작했다 · 같은 곡이면 하나 · 데이터 절약 켜짐 · 셋 한도(prune)는 그대로 · 검사 scripts/audit/pv-r3-1115.mjs 20 */
  function warmK(k){ if(!emb()||!k) return; list(); if(AV.st!=='ok'){ MW.after=k; return; } MW.after=''; if(saveData()) return; var _wl=songsOf(k), _wd=dayAt(k); if(_wd&&_wl.indexOf(_wd)<0) _wl.unshift(_wd); _wl.forEach(function(f){ if(!f||BUF[f]||MW.tried[f]) return; MW.tried[f]=1; want(f); }); }
  function lpWarm(ks){ if(!emb()) return; sess(); list(); var _nw=0; if((ks||[]).indexOf('matjeol')>-1||((ks||[]).length>1&&(ks||[]).indexOf('entry')>-1)){ if(entOn()) want(ENT_F); }   /* [ENTRY_CARRY_1101] */ (ks||[]).forEach(function(k){ if(k==='matjeol'||k==='entry') return; songsOf(k).forEach(function(f){ if(_nw<BUF_MAX&&!BUF[f]){ _nw++; want(f); } }); }); }   /* ★[BED_LOAD_1101 ④ · 덧1 ③] 앞 순간부터 셋까지(LRU 한도) — 나머지는 순간이 바뀔 때 다음 순간 곡을 미리 · 한꺼번에 풀면 아이폰 메모리가 넘친다 · 축배는 M7(종전 M6 는 END_FLOW_1030 뒤로 축배 뒤 곡) */

  /* ── 곡 카드 ▶ — 그 곡을 깐 이 순간 첫 나레이션(없으면 곡만) ── */
  var CARD={ f:'', sg:'', st:'', tk:0, na:null };   /* sg = 누른 줄의 구간(같은 곡이 두 구간에 있어도 그 줄 ▶ 만 «멈추기») */
  function firstLine(k){ try{ if(!window.ENG||typeof _lSteps!=='function') return null; return _lSteps(ENG,[k]).filter(function(x){ return !x.quiet&&!x.talk&&!x.skip&&!x.talk2&&x.src; })[0]||null; }catch(x){ return null; } }
  function na(){ if(!CARD.na){ CARD.na=new Audio(); CARD.na.preload='auto'; } return CARD.na; }
  function stopCard(quiet){ CARD.tk++; var was=CARD.f; CARD.f=''; CARD.sg=''; CARD.st=''; try{ if(CARD.na){ CARD.na.onended=null; CARD.na.pause(); } }catch(x){} if(BED.who==='card') hushAll(SOLO.fade);   /* [SONG_CARD_SOLO_1031] 0.8초에 걸쳐 내려가며 */ if(was&&!quiet) repaint(); else if(was) repaintSoon(); }
  /* ★★[SONG_CARD_SOLO_1031 2026-10-31 사장님 «음악만 나와야 하는 거 아니야? · 여기서는 좀 크게»] 곡 카드 ▶ = 그 곡만(나레이션 없음).
       크기 = 곡 파일 −23 LUFS 를 나레이션(−16 LUFS)과 같게 +7 dB(musicTrim · 덕킹 없음) · 그 길에만 리미터(threshold −1 dB · ratio 20 · attack 2ms · release 150ms) ·
       0.8초에 걸쳐 오르고 · ■ 나 다른 소리를 틀면 0.8초에 걸쳐 내려가며 멈춘다 · 곡 처음부터(짧은 판 길이만큼) · 강조 위치(start)가 있으면 그 5초 전부터.
       «이 순간 전체 듣기 · 음악과 함께»는 그대로(엔진 크기 · 나레이션과 함께) */
  var SOLO={ db:7, fade:800, pre:5 };
  /* ★★[SONG_CARD_TAP_1101 사장님 아이폰 «처음 누르면 로딩 때문인지 아무 표시 없이 재생이 안 돼»] 첫 탭 —
       ① 누른 그 흐름 안에서 소리 길을 연다(AudioContext resume + 무음 한 칸 재생) · 곡이 나중에 와도 그 길로 튼다(아이폰은 네트워크를 기다린 뒤의 재생을 막는다)
       ② 누르자마자 ▶ 가 차오름(다른 ▶ 와 같은 wfill · ld) · 1.5초 넘으면 아래 «곡을 불러오는 중이에요» · 받으면 ■ · 못 받으면 알림 + ▶
       ③ 곡 칸이 화면에 들어오면 그 구간 첫 곡(고른 곡 · 없으면 1순위)을 조용히 받아 둔다(한 번에 하나 · 받았으면 안 받음 · 데이터 절약이면 안 받음) · 손가락이 닿는 순간(pointerdown)에도
       ④ 받는 중에 다른 ▶ 를 누르면 앞 결과는 버리고 새 곡만(tk) */
  function unlock(){ sess(); meUnlock(); AC=AC||meAC(); }   /* [IOS_GESTURE_1107] 입장 장면과 같은 풀린 길 */
  var LOAD_MS=1500, WAIT_D=4;
  function card(f,k,sg){ var tk=++CARD.tk; unlock();
    CARD.f=f; CARD.sg=sg||''; CARD.st='load'; CARD.at=Date.now(); CARD.slow=false; repaint();
    setTimeout(function(){ if(tk===CARD.tk&&CARD.st==='load'){ CARD.slow=true; repaint(); } },LOAD_MS);
    want(f,function(b,ec){ if(tk!==CARD.tk) return; CARD.slow=false; if(!b){ ldFail(f,sg); CARD.f=''; CARD.st=''; repaint(); toast1(ec==='L3'?'곡을 준비하고 있어요':'곡을 불러오지 못했어요 (코드 '+(ec||'L4')+')'); return; }   /* L3 = 드라이브에 아직 없는 곡 */
      var a=ctx(); if(!a){ cardFail(); return; }   /* [ROW_FILL_PLAY_1101 · DETAIL_R4_1101 ⑤] 소리 길이 없으면 ▶ 로 되돌리고 한 줄 */
      if(BED.who==='lp'||BED.cur.src) hushAll(300); BED.who='card'; var s0=P.byF(f), at=(s0&&s0.start!=null)?Math.max(0,+s0.start-SOLO.pre):0, v=Voice(); if(!(at<b.duration-5)) at=0;   /* [REPEAT_FIX_1107 ④] 강조 자리가 파일보다 뒤면(짧은 파일) 처음부터 — 곡 카드가 바로 끝나지 않게 */
      try{ if(a.state==='suspended') a.resume(); v.src=a.createBufferSource(); v.src.buffer=b; v.src.loop=false; v.g=a.createGain(); v.g.gain.value=0.00003;
        var lim=mkBus(a);   /* ★[BGM_TIMING2_1101] 리미터 + 천장(이 순간 전체 듣기 버스와 같은 길) */
        v.src.connect(v.g); v.g.connect(lim); v.lim=lim;
        var off=Math.max(0,Math.min(b.duration-0.5,at)); v.src.start(0,off); v.t0=a.currentTime; v.off=off; v.f=f; v.solo=true;
        var now=a.currentTime, G=Math.pow(10,SOLO.db/20); v.g.gain.setValueAtTime(0.00003,now); v.g.gain.linearRampToValueAtTime(G,now+SOLO.fade/1000); v.want=SOLO.db;
        var left=Math.max(0.2,b.duration-off); v.g.gain.setValueAtTime(G,now+Math.max(SOLO.fade/1000,left-SOLO.fade/1000)); v.g.gain.linearRampToValueAtTime(0.00003,now+left);
        v.src.onended=function(){ if(tk===CARD.tk&&BED.cur===v) stopCard(); }; }catch(x){ cardFail(); return; }   /* [ROW_FILL_PLAY_1101 · DETAIL_R4_1101 ⑤] 시작을 못 하면 ▶ 로 되돌리고 한 줄 */
      BED.cur=v; CARD.st='play'; repaint(); }); }   /* [DETAIL_R4_1101 ⑤] 소리가 실제로 시작된 뒤에 ■ */
  function cardFail(){ ldFail(CARD.f,CARD.sg); CARD.f=''; CARD.sg=''; CARD.st=''; if(BED.who==='card') BED.who=''; repaint(); toast1('재생하지 못했어요 · 다시 눌러 주세요'); }

  /* ★★[MUSIC_FOLD_1031 2026-10-31 사장님 시안 «1 · 음악만 접기» 고름] 곡을 «직접» 골라 둔 구간은 그 순간 쪽에 «새로 들어올 때»(쪽 옮김 · 화면 열기 · 다시 열기) 한 줄로 접는다 —
     접힌 줄 = (마이페이지 안이면 그 곡 ▶) + 곡 이름 · 아랫줄 + 오른쪽 «바꾸기»(밑줄 글 단추 · .pk-link 색 · LINK_GOLD_1031) · 아래 «준비해요» 한 줄은 펼쳤을 때만.
     · 안 고른 구간(«고르지 않으시면 ‹1순위›…»)은 접지 않는다 · ★고르면 바로 접는다(MUSIC_FOLD_PICK_1031 · 종전 «머무는 동안 고르면 접지 않는다»는 걷었다 — 입장 음악과 달라 사장님이 짚었다) · 비교는 ▶ 로(고르지 않고 듣기만)
     · «바꾸기» = 그 자리에서 목록을 편다(덮는 창 · 움직임 없음) · 그 방문 동안은 다시 그려도(render) 펼친 채 · 접힌 줄 ▶ 는 듣기만(고름을 바꾸지 않는다)
     · 방문 = MK.pgTok(쪽 들어옴 · _mkGoNow) — ② 걸음 밖에서 그리거나 초안을 새로 얹으면(_applySaved) MK.muFold 를 비운다(order-preview.html) · 칩 줄은 그대로 */
  var FB={};
  function FM(){ var M=null; try{ M=window.MK||null; }catch(x){} if(!M) M=FB; var t=M.pgTok||0; if(!M.muFold||M.muFold.tok!==t) M.muFold={ tok:t, m:{} }; return M.muFold.m; }
  /* 이 방문에서 처음 그릴 때 정한다 — 그때 직접 고른 곡이 있으면 접는다 · 아니면 이 방문 내내 편 채 */
  function folded(sg){ return (!!picked(sg)||!!carried(sg))&&FM()[sg]!==0; }   /* [CARRY_SAME_1101] 고르지 않았어도 앞 순간 곡을 잇는 칸은 그 곡 한 줄 + «바꾸기» */   /* ★★[MUSIC_FOLD_PICK_1031 2026-10-31 사장님 «왜 안 접히는 부분들이 있어 · 저런 거 있는 곳들은 똑같이»] 입장 음악 추천 곡([MU_FOLD] · ✓ 로 고르면 바로 접힘)과 같게 — 고르는 순간 접는다 · 편 채로 두는 것은 «바꾸기»로 연 그 방문뿐(0) · 다시 고르면 또 접힌다 */
  function boxId(sg){ return 'bedBox_'+sg; }
  /* [SONG_CARD_TAP_1101] 곡 ▶ 한 곳 — 받는 중이면 차오름(wfill · ld) · 틀면 ■ · 아니면 ▶ */
  function plBtn(sg,k,p,pl,miss){ var ld=pl&&CARD.st==='load', w='', st='';
    if(ld){ w=' wfill ld'; st=' style="--d:'+WAIT_D+'s;--dl:-'+Math.max(0,(Date.now()-(CARD.at||Date.now()))/1000).toFixed(2)+'s"'; }
    return '<button type="button" class="mk-pl mu-pl'+(pl?' on':'')+w+(miss&&!pl?' off':'')+'"'+st+' data-fk="bedp:'+sg+':'+p.f+'" aria-pressed="'+pl+'"'+(ld?' aria-busy="true"':'')+(miss&&!pl?' aria-disabled="true"':'')+' aria-label="'+e(p.t)+(ld?' 불러오는 중':pl?' 멈추기':' · 곡만 듣기')+'" onclick="bedAct(\'prev\',\''+p.f+'\',\''+e(k)+'\',\''+sg+'\')">'+(pl&&!ld?ico('stop'):ico('play'))+'</button>'; }
  function loadNote(sg){ return (CARD.sg===sg&&CARD.st==='load'&&CARD.slow)?'<p class="bgm-note bed-load" role="status">곡을 불러오는 중이에요</p>':''; }
  /* ★[ROW_FILL_PLAY_1101 보탬 · 사장님 «곡을 불러오는 중이에요 를 노래 우측 빈 공간에»] 누른 곡 줄 안 오른쪽에 짧게 — 목록 아래 한 줄(loadNote)은 곡 줄 칸에서 그리지 않는다 · 못 받으면 같은 자리 «못 불러왔어요» 3초 ·
       자리가 모자라면(제목이 길다) 가수 줄 오른쪽 끝으로(ldFit · 제목을 줄이거나 줄바꿈시키지 않는다) */
  function rowLd(sg,f){ if(CARD.sg===sg&&CARD.f===f&&CARD.st==='load'&&CARD.slow) return '<span class="mu-ld" role="status">불러오는 중</span>'; if(CARD.ff===f&&CARD.fs===sg&&Date.now()<(CARD.ft||0)) return '<span class="mu-ld fail" role="status">못 불러왔어요</span>'; return ''; }
  function ldFail(f,sg){ CARD.ff=f; CARD.fs=sg||''; CARD.ft=Date.now()+3000; setTimeout(function(){ if(CARD.ff===f&&Date.now()>=CARD.ft){ CARD.ff=''; repaint(); } },3050); }
  function ldFit(){ try{ D.querySelectorAll('.mu-row .mu-ld').forEach(function(l){ var r=l.parentNode, t=r&&r.querySelector('.mu-t'); if(!t) return; l.classList.remove('low'); var a=t.getBoundingClientRect(), b=l.getBoundingClientRect(); if(a.right>b.left-6&&a.bottom>b.top&&a.top<b.bottom) l.classList.add('low'); }); }catch(x){} }
  /* ★★[LIST_NO_PICK_1101 2026-11-01 사장님 «이러면 굳이 곡을 안 골라도 되잖아»] 목록 칸(하객 맞이 M1 · 테이블 인사 M8)은 고르는 칸이 아니라 «이런 곡들이 흘러요» 안내 칸 —
       이름표 아래 한 줄(12.5px · --sub) + 재생 차례대로 곡 줄 전부(BgmPicks.order · 당일 콘솔과 같은 함수 · 3곡 + fill · 다른 구간에서 고른 곡은 빠진다) · 줄 = ▶(곡 카드 · 음악만) + 제목 · 가수 ·
       고르기 · 선택 표시 · «바꾸기» · 접힌 한 줄 없음 · ★BGM_FILL_1101 의 순서 화살표 두 줄(bed-ord)은 이 목록이 대신해 걷었다 — 되살리지 말 것 */
  /* ★[BED_TITLE_ONE_1102 사장님 «한 줄로 · 하객이 채워 넣고 확정»] 목록 칸 안내는 이름표 옆 한 줄(.gl-sub) — «아래 곡들이»는 뺐다(바로 아래가 곡 목록) */
  var INFO={ M1:'들어와 앉는 동안 차례로 흘러요', M8:'테이블 인사 동안 차례로 흘러요 · 준비된 음악 약 30분' };   /* ★[SEAM_BG07] 사진은 다른 흐름(M6 · M8L) — 이 칸은 테이블 인사만 · 30분 = 준비된 곡 길이(실제 테이블 시간과 다르다) */
  /* ★[GUEST_TIME_1102 사장님 «우리가 세팅한 프로그램 시간표를 봐»] 하객 맞이 «약 n분» = 하객 입장 ~ 본식(ritual-data DAY.guestIn · BgmPicks.guestMin) — 손으로 적지 않는다 · 못 읽으면 꼬리 없이 */
  Object.defineProperty(INFO,'M1',{ enumerable:true, get:function(){ var g=(P&&P.guestMin)?P.guestMin():0; return '들어와 앉는 동안 차례로 흘러요'+(g?' · 약 '+g+'분':''); } });   /* [BED_TITLE_ONE_1102] */
  function isList(sg){ var d=P.seg(sg); return !!(d&&d.multi); }
  /* ★[LIST_FOLD_1102 2026-11-02] 목록 칸은 처음엔 접힌다 — 첫 곡 줄 하나 + «외 n곡» + «펼치기»(첫 줄 오른쪽 · 펴도 같은 자리에서 «접기») · 펼침은 이 방문 동안 그대로(LOPEN · 저장 안 함) · 접힌 줄에도 ▶ */
  var LOPEN={};
  function listRoHtml(sg,k){ var o=ordOf(sg), cl=carryLine(sg), op=!!LOPEN[sg], more=0;   /* [CARRY_SAME_1101] 앞 순간 곡이 이 목록에 있으면 맨 앞 · 그 줄 아래 한 줄 */
    o.forEach(function(f){ if(P.byF(f)) more++; }); more=Math.max(0,more-1);
    var h='<p class="bgm-note bed-info">'+e(INFO[sg]||'아래 곡들이 차례로 흘러요')+'</p><ul class="mu-list mu-ro" id="'+e(boxId(sg))+'-ro" aria-label="'+e(labelOf(sg)+' 음악 · 흐르는 차례')+'">', first=true;
    o.forEach(function(f){ var p=P.byF(f); if(!p) return; if(!first&&!op) return; var pl=CARD.f===f&&CARD.sg===sg, miss=AV.st==='ok'&&!AV.set[f], top=first; first=false;
      var tg=(top&&more)?'<button type="button" class="pk-link mu-lfold" data-fk="bedlfold:'+sg+'" aria-expanded="'+(op?'true':'false')+'" aria-controls="'+e(boxId(sg))+'-ro" onclick="bedAct(\'lfold\',\'\',\'\',\''+sg+'\')">'+(op?'접기':'펼치기')+'</button>':'';
      h+='<li class="mu-row'+(tg?' mu-rowf':'')+'" data-f="'+e(f)+'">'+(emb()?plBtn(sg,k,p,pl,miss):'')+'<span class="mu-info"><span class="mu-t">'+e(p.t)+((top&&more&&!op)?'<span class="mu-more"> 외 '+more+'곡</span>':'')+'</span><span class="mu-a">'+e(p.a||'')+'</span>'+((cl&&top)?'<span class="bed-carry">'+cl+'</span>':'')+(top?subLine(sg,'span'):'')+'</span>'+rowLd(sg,f)+tg+'</li>'; });
    var none=emb()&&AV.st==='ok'&&!Object.keys(AV.set).length;   /* ★[DETAIL_R4_1101 ⑦] 안내 칸(하객 맞이 · 테이블)도 빈 목록이면 한 줄 + 다시 불러오기 — 종전엔 ▶ 다섯이 흐려지기만 했다 */
    return h+'</ul>'+(none?'<p class="bgm-note bed-av">곡 목록을 불러오지 못했어요 · <button type="button" class="pk-link" data-fk="bedrelist:'+sg+'" onclick="bedAct(\'relist\',\'\',\'\',\''+sg+'\')">다시 불러오기</button></p>':'')+pubNote(sg,k); }
  function dupHtml(sg){ if(carried(sg)) return ''; var pv=P.dupSeg?P.dupSeg(St(),sg,segOn):'';   /* [DETAIL_R3_1101 ⑧] 담긴 순간만 · 화면 한 줄은 두 분이 고른 곡 기준(파일이 없어 대체곡이 흘러도 두 분 선택은 그대로 보인다) */ return pv?'<p class="bgm-note bed-dup">'+e(labelOf(pv))+'에서도 고른 곡이에요</p>':''; }
  function foldHtml(sg,k,s){ var gl=labelOf(sg)+' 음악', pl=CARD.f===s.f&&CARD.sg===sg, miss=AV.st==='ok'&&!AV.set[s.f];
    return '<div class="mu-fold1">'
      +(emb()?plBtn(sg,k,s,pl,miss):'')
      +'<div class="mu-fsel"><span class="mu-t">'+e(s.t)+'</span><span class="mu-a">'+e(s.a||'')+'</span></div>'
      +rowLd(sg,s.f)+'<button type="button" class="pk-link mu-chg" data-fk="bedchg:'+sg+'" aria-expanded="false" aria-controls="'+boxId(sg)+'" aria-label="'+e(gl)+' 바꾸기" onclick="bedAct(\'open\',\'\',\''+e(k)+'\',\''+sg+'\')">바꾸기</button></div>'+subLine(sg)+longLine(sg)+(carried(sg)?'<p class="bgm-note bed-carry">'+carryLine(sg)+'</p>':'')+dupHtml(sg); }   /* [SONG_CARD_TAP_1101] 접힌 줄 아래에도 «곡을 불러오는 중이에요» */

  /* ── 화면 — 곡 목록 · 아래 한 줄 ── */
  /* ★[SONG_ROW_LINES_1101 사장님 «이건 삭제해도 될 것 같아»] 곡 칸 아래 «고르지 않으시면 ‹1순위›로 준비해요 · ‹곡›부터 이어서 틀어요» 를 걷었다 — ✓ 표시로 충분 · «고르지 않으시면 ‹1순위›»는 한눈에 보기 요약(sumOf)에만.
       공개 미리보기만 «마이페이지에서 들어 볼 수 있어요» 한 줄 · 되살리지 말 것 */
  var PUB_NOTE='마이페이지에서 들어 볼 수 있어요';
  /* ★[R1_POLISH_1130 #8 PUB_NOTE_ONCE] 공개 미리보기의 «마이페이지에서 들어 볼 수 있어요»(곡 목록 아래 · 곡 줄이 없는 순간은 «음악은 마이페이지에서 …»)가 음악이 있는 순간마다 되풀이됐다(디자인 점검 1라운드) —
       식순 차례상 첫 음악 칸 한 곳에만(하객 맞이 → 본식 차례) · 그 순간 안에서도 한 번(앞 곡 목록 하나) · 마이페이지 안(emb)은 원래대로 없음 · 되풀이를 되살리지 말 것 */
  function pubRaw(k){ var sg=segAt(k); if(!sg) return false; if(/^(free|letter)$/.test(k)&&bedOn(k==='free'?'S5':'S6')) return false; return true; }
  function hasMu(k){ return CUST.some(function(s){ return chooser(s)===k; })||(/^(free|letter)$/.test(k)&&bedOn(k==='free'?'S5':'S6'))||pubRaw(k); }
  function pubK(){ var q=['guest'].concat(seq()); for(var i=0;i<q.length;i++){ if(onOf(q[i])&&hasMu(q[i])) return q[i]; } return ''; }
  var PN={ k:'', seg:'' };   /* 한 번 그리는 동안 이 순간에 이미 쓴 칸(곡 목록이 둘이면 앞 것만) */
  function pubNote(sg,k){ if(emb()||!k||k!==pubK()) return ''; if(PN.k===k&&PN.seg&&PN.seg!==sg) return ''; PN.k=k; PN.seg=sg; return '<p class="bgm-note bed-note">'+PUB_NOTE+'</p>'; }
  function listHtml(sg,k){ if(isList(sg)) return listRoHtml(sg,k); var L=P.list(sg), cur=picked(sg), gl=labelOf(sg)+' 음악 곡', cs=cur?P.byF(cur):null;
    var cr=!cur&&carried(sg); if(folded(sg)&&(cs||cr)) return foldHtml(sg,k,cs||P.byF(cr.f));   /* [MUSIC_FOLD_1031 · MUSIC_FOLD_PICK_1031] 고른 곡이 있으면 접힌 한 줄 · «바꾸기»로 편 방문만 목록 */
    var h='<ul class="mu-list" role="radiogroup" aria-label="'+e(gl)+'">';
    L.forEach(function(p,i){ var on=cur===p.f, pl=CARD.f===p.f&&CARD.sg===sg, miss=AV.st==='ok'&&!AV.set[p.f];
      h+='<li class="mu-row'+(on?' on':'')+'" role="none">'   /* [MU_LI_NONE_R3 2026-11-19 NIGHT20 R3 #15] radiogroup 안 li 는 표시 역할 없음(role=none) · 화면 읽기가 «목록 밖 항목»으로 헤매지 않게 · 모양 · 동작 그대로 */
        +(emb()?plBtn(sg,k,p,pl,miss):'')
        +'<button type="button" class="mu-pick" role="radio" aria-checked="'+on+'" tabindex="'+((on||(!cur&&i===0))?0:-1)+'" data-fk="bed:'+sg+':'+p.f+'" onclick="bedAct(\'pick\',\''+p.f+'\',\''+e(k)+'\',\''+sg+'\')"><span class="mu-t">'+e(p.t)+'</span><span class="mu-a">'+e(p.a||'')+'</span></button>'+rowLd(sg,p.f)+'</li>'; });   /* ★[SONG_ROW_PLAIN_1101 사장님 «제목 가수만 나오면 될 거 같아»] 곡 줄은 제목 · 가수(연주자)만 — «노래» · 판(src) · 분위기 한 줄(why)은 화면에서 뺐다(데이터는 bgm-picks.js 그대로 · 콘솔 설정 화면 그대로) · 가사 있는 곡 안내는 고른 뒤 아래 한 줄이 맡는다 */
    var none=emb()&&AV.st==='ok'&&!Object.keys(AV.set).length;   /* ★[BED_EMPTY_RELIST_1031 식순 걷기 3라운드 3] 들어 볼 곡이 하나도 없다고 받았으면 한 줄 + 다시 불러오기(입장 추천 곡과 같게) */
    return h+'</ul>'+subLine(sg)+(!cur&&LONG[sg]?longLine(sg):'')+(none?'<p class="bgm-note bed-av">아직 들어 볼 수 있는 곡이 없어요 · <button type="button" class="pk-link" data-fk="bedrelist:'+sg+'" onclick="bedAct(\'relist\',\'\',\'\',\''+sg+'\')">다시 불러오기</button></p>':'')+pubNote(sg,k)+(cs&&cs.vocal?'<p class="bgm-note bed-voc">가사가 있는 곡이라 안내 말씀 때는 더 작게 깔려요</p>':'')+dupHtml(sg); }   /* [BGM_FIX_1030] «노래» · 고른 곡이 노래면 한 줄 */
  /* ② 순간 쪽 «고르기» 칸 — 이 순간이 첫 담긴 순간인 구간마다 «‹순간› 음악» 줄 하나 */
  function rowHtml(k){ var h=''; setTimeout(pfScan,0);   /* [SONG_CARD_TAP_1101] 그려진 뒤 곡 칸을 지켜본다 */
    CUST.forEach(function(sg){ if(chooser(sg)!==k) return; var gl=labelOf(sg.id)+' 음악'; list();
      var _inf=isList(sg.id)?(INFO[sg.id]||'아래 곡들이 차례로 흘러요'):'';   /* [BED_TITLE_ONE_1102] 목록 칸만 이름표 옆에 안내 */
      h+='<div class="ls-cg cg-vp cg-hl cg-vq ls-bed'+(_inf?' bed-one':'')+'" role="group" aria-label="'+e(gl)+'" data-seg="'+sg.id+'" data-k="'+e(k)+'"><span class="gl"><span aria-hidden="true">'+e(gl)+'</span>'+(_inf?'<span class="gl-sub">'+e(_inf)+'</span>':'')+'</span><div class="bed-box" id="'+boxId(sg.id)+'">'+listHtml(sg.id,k)+'</div>'+'</div>'; });   /* ★[SONG_ROW_LINES_1101] 곡 칸 맨 아래 «나레이션과 함께 들어 보려면 …» 한 줄(BED_HINT_WHERE_1031 · SONG_CARD_SOLO_1031)을 걷었다 · 되살리지 말 것 */
    return h; }
  /* 축사 · 편지 «음악과 함께» 아래 곡 고르기(bgm-form.js 가 그 줄 안에 넣는다) */
  function subHtml(slot,k){ var sg=SUB[slot]; if(!sg||!bedOn(slot)) return ''; list(); return '<div class="bed-box bed-sub" id="'+boxId(sg)+'" data-seg="'+sg+'" data-k="'+e(k)+'">'+listHtml(sg,k)+'</div>'; }
  /* 공개 미리보기 — 이 순간 전체 듣기 아래 한 줄(이 쪽에 곡 줄이 없을 때만 · 곡 줄이 있으면 그 아래 한 줄이 같은 말을 한다) */
  function pubLine(k){ if(emb()) return ''; var sg=segAt(k); if(!sg) return ''; if(CUST.some(function(s){ return chooser(s)===k; })) return '';
    if(k!==pubK()) return '';   /* [R1_POLISH_1130 #8 PUB_NOTE_ONCE] 첫 음악 칸에서만 */
    if(/^(free|letter)$/.test(k)&&bedOn(k==='free'?'S5':'S6')) return '';
    return '<p class="mk-ploff bed-pub">음악은 마이페이지에서 함께 들어 볼 수 있어요</p>'; }
  /* ④ 한눈에 보기 — 구간마다 «‹순간› · ‹곡›» / «‹순간› · 고르지 않으시면 ‹1순위›» (축사 · 편지는 bgm-form 이 «음악과 함께» 뒤에 붙인다) */
  function sumOf(sg){ if(/^M4S[56]$/.test(String(sg||''))) return '';   /* [ONE_FLOW_1106] 축사 · 편지 «음악과 함께»에는 따로 곡이 없다 — 한눈에 보기는 «음악과 함께»까지 */ if(isList(sg)){ var o=ordOf(sg), f0=o[0]?P.byF(o[0]):null; return f0?'‹'+f0.t+'›부터 '+o.length+'곡이 차례로':''; }   /* [LIST_NO_PICK_1101] 고르는 칸이 아니다 — «고르지 않으시면» 없이 */
    var L=P.list(sg), k=picked(sg), s=P.byF(eff(sg))||L[0]; if(!s) return '';   /* [CARRY_SAME_1101] 고르지 않았으면 실제로 흐를 곡(앞 순간 곡을 이으면 그 곡) */ return (k?'':'고르지 않으시면 ')+'‹'+s.t+'›'; }
  function sumRows(){ var q=seq(), at=function(k){ if(k==='guest') return -1; var i=q.indexOf(k); return i<0?999:i; };   /* [CARD_ORDER_1031] 예식 차례대로(테이블 인사 → 축배 → 닫는 인사) — 구간 목록 차례(닫는 인사 → 축배 → 테이블)로 적던 것 */
    return CUST.filter(function(s){ return !!chooser(s); }).map(function(s){ return { id:s.id, k:chooser(s), t:labelOf(s.id)+' · '+sumOf(s.id) }; }).sort(function(a,b){ return at(a.k)-at(b.k); }); }

  /* 그 칸만 다시(빌더 render() 는 흐르던 소리를 끈다) */
  var RP=0;
  function repaintSoon(){ clearTimeout(RP); RP=setTimeout(repaint,0); }
  /* [SONG_CARD_TAP_1101] ③ 미리 받기 — 화면에 들어온 곡 칸의 첫 곡 · 한 번에 하나 · 데이터 절약이면 안 받음 */
  var PF={ busy:'', vis:{}, io:null, tried:{} };   /* tried = 한 번 받으려 한 곡(못 받아도 되풀이하지 않는다) */
  function saveData(){ try{ var c=navigator.connection; return !!(c&&c.saveData); }catch(x){ return false; } }
  function pfSong(sg){ return eff(sg); }   /* [CARRY_SAME_1101] 실제로 흐를 곡 */
  function pfNext(){ if(PF.busy||saveData()||!emb()||AV.st!=='ok') return; var ks=Object.keys(PF.vis);
    for(var i=0;i<ks.length;i++){ var f=pfSong(ks[i]); if(f&&has(f)&&!BUF[f]&&!PF.tried[f]){ PF.tried[f]=1; PF.busy=f; want(f,function(){ PF.busy=''; pfNext(); }); return; } } }
  function pfScan(){ if(!emb()) return; if(!PF.io){ if(typeof IntersectionObserver!=='function') return;
      PF.io=new IntersectionObserver(function(es){ es.forEach(function(en){ var sg=en.target.getAttribute('data-seg'); if(!sg) return; if(en.isIntersecting) PF.vis[sg]=1; else delete PF.vis[sg]; }); pfNext(); },{ rootMargin:'120px 0px' }); }
    D.querySelectorAll('.ls-bed[data-seg]').forEach(function(el){ if(el.__pf) return; el.__pf=1; PF.io.observe(el); }); pfNext(); }
  D.addEventListener('pointerdown',function(ev){ try{ var h=ev.target&&ev.target.closest&&ev.target.closest('.mk-hbtn[data-mp]'); if(h){ var mk=h.getAttribute('data-mp'), fh=mk?songAt(mk):''; if(fh&&has(fh)&&!BUF[fh]) want(fh); } }catch(x){} },true);   /* ★[LEAD_FIRST_1101 5] «이 순간 전체 듣기»에 손가락이 닿는 순간 그 순간 첫 곡을 받기 시작한다 */
  D.addEventListener('pointerdown',function(ev){ try{ var b=ev.target&&ev.target.closest&&ev.target.closest('.mu-pl[data-fk^="bedp:"]'); if(!b) return; var m=/^bedp:([^:]+):(.+)$/.exec(b.getAttribute('data-fk')||''); if(m&&has(m[2])&&!BUF[m[2]]) want(m[2]); }catch(x){} },true);
  function repaint(){ setTimeout(pfScan,0); setTimeout(ldFit,0); D.querySelectorAll('.ls-bed[data-seg],.bed-sub[data-seg]').forEach(function(box){ var sg=box.getAttribute('data-seg'), k=box.getAttribute('data-k'), ae=D.activeElement, fk=(ae&&box.contains(ae))?ae.getAttribute('data-fk'):null;
      var tgt=box.classList.contains('bed-sub')?box:box.querySelector('.bed-box'); if(!tgt) return; tgt.innerHTML=listHtml(sg,k);
      var _gs=box.querySelector('.gl-sub'); if(_gs) _gs.textContent=INFO[sg]||'아래 곡들이 차례로 흘러요';   /* [BED_TITLE_ONE_1102] «약 n분»이 바뀌면 이름표 옆도 */
      if(fk){ var f=box.querySelector('[data-fk="'+fk+'"]'); if(f) try{ f.focus({preventScroll:true}); }catch(x){} } });
    try{ if(typeof _mpPaint==='function') _mpPaint(); }catch(x){} }

  /* ★[DETAIL_R2_1101 ②] 듣는 중에 음악 칩(없이 · 함께 · 곡)을 바꾸면 지금 듣기를 1.5초에 멈춘다 — 다음 ▶ 에서 새 차례로 다시 세운다 */
  function stopListen(){ try{ if(typeof LP!=='undefined'&&LP.q&&LP.q.length&&typeof lsStop==='function'){ lsStop(true); return true; } }catch(x){} tailHush(); return false; }
  /* 누름 — pick(곡 고르기) · prev(곡 카드 ▶) */
  function act(kind,f,k,sg){
    if(kind==='relist'){ AV.st=''; AV.set={}; list(); repaint(); return; }   /* [BED_EMPTY_RELIST_1031] */
    if(kind==='lfold'){ if(!isList(sg)) return; LOPEN[sg]=!LOPEN[sg]; repaint(); try{ var lb=D.querySelector('[data-fk="bedlfold:'+sg+'"]'); if(lb) lb.focus({preventScroll:true}); }catch(x){} return; }   /* [LIST_FOLD_1102] 같은 자리 단추 · 포커스 그대로 */
    if(kind==='open'){ if(!P.seg(sg)) return; FM()[sg]=0; repaint();   /* [MUSIC_FOLD_1031] «바꾸기» — 그 자리에서 편다 · 이 방문 동안 그대로 · 포커스는 고른 곡 줄로(화면은 움직이지 않는다) */
      var bx=D.getElementById(boxId(sg)), r=bx&&(bx.querySelector('.mu-pick[aria-checked="true"]')||bx.querySelector('.mu-pick')); if(r) try{ r.focus({preventScroll:true}); }catch(x){} return; }
    f=String(f||'').toUpperCase(); var d=P.seg(sg), inPick=(P.PICKS[sg]||[]).indexOf(f)>-1;   /* [BGM_FIX_1030] 번호 = 곡마다 하나 → 구간은 누른 줄(data-seg)이 건넨다 */
    /* ★★[ROW_FILL_PLAY_1101 사장님 아이폰 «하객 맞이 곡 ▶ 아무리 눌러도 안 나와»] 곡 카드 ▶ 는 «그 구간 화면 곡 줄에 있는 곡»이면 받는다 — 고르기 목록(PICKS) 또는 목록 칸의 배경 곡(FILL · 화면 줄과 같은 ordOf) ·
         종전엔 PICKS 만 받아 하객 맞이 B16 · B33 · 테이블 B13 · B14 · 닫는 인사 배경 곡 ▶ 를 그려 놓고 누르면 조용히 무시했다 · 고르기(pick)는 지금처럼 PICKS 만 */
    if(kind==='prev'){ var inRow=inPick||(P.loopy&&P.loopy(sg)&&ordOf(sg).indexOf(f)>-1); if(!d||!P.byF(f)||!inRow){ toast1('이 곡은 지금 들을 수 없어요'); return; } }   /* 조용히 무시하지 않는다 */
    else if(!d||!P.byF(f)||!inPick) return;
    if(kind==='prev'){ if(CARD.f===f&&CARD.sg===sg){ stopCard(); return; } if(AV.st==='ok'&&!AV.set[f]){ toast1('곡을 준비하고 있어요'); return; }   /* [GHIBLI_ADD_1101] 드라이브에 아직 없는 곡(곡 줄 · 이름은 그대로) */
      try{ if(typeof _stopAud==='function') _stopAud(); }catch(x){} try{ if(typeof LP!=='undefined'&&LP.q&&LP.q.length&&typeof lsStop==='function') lsStop(true); }catch(x){} try{ if(window.EntryMusic) EntryMusic.hush(); }catch(x){}
      stopCard(true); card(f,k,sg); return; }
    if(kind!=='pick') return; var S=St(); if(picked(sg)===f){ var bs=D.getElementById(boxId(sg)), hs=bs?bs.offsetHeight:0; FM()[sg]=1; if(CARD.f&&CARD.sg===sg&&CARD.f!==f) stopCard(); repaint(); foldAnim(sg,hs); var cs=D.querySelector('#'+boxId(sg)+' .mu-chg'); if(cs) try{ cs.focus({preventScroll:true}); }catch(x){} return; }   /* [MUSIC_FOLD_PICK_1031] «바꾸기»로 편 뒤 같은 곡을 다시 누르면 그대로 접는다(고른 곡은 그대로) */
    S.bgm=(window.BgmSlots?BgmSlots.clean(S.bgm):S.bgm)||{}; stopListen();
    if(d.slot){ S.bgm[d.slot]={ m:'bed', k:f }; } else S.bgm[sg]={ k:f };
    var bx0=D.getElementById(boxId(sg)), h0=bx0?bx0.offsetHeight:0; FM()[sg]=1; if(CARD.f&&CARD.sg===sg&&CARD.f!==f) stopCard();   /* [MUSIC_FOLD_PICK_1031] 고르면 바로 한 줄 · ★[FOLD_HUSH_1031 2라운드 4] 다른 곡을 듣던 중이면 멈춘다(접힌 줄엔 고른 곡 ▶ 뿐이라 듣던 곡을 멈출 단추가 사라졌다) */
    save(); repaint(); foldAnim(sg,h0); var cb=D.querySelector('#'+boxId(sg)+' .mu-chg'); if(cb) try{ cb.focus({preventScroll:true}); }catch(x){} }   /* 포커스는 «바꾸기»로(키보드로 이어서 · 화면은 움직이지 않는다) */
  /* [MUSIC_FOLD_PICK_1031] 옛 높이 → 새 높이(입장 음악 boxAnim 과 같은 곡선 · 0.34초) · 움직임 줄이기면 바로 */
  var RMB=false; try{ RMB=matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(x){}
  function foldAnim(sg,h0){ var b=D.getElementById(boxId(sg)); if(!b||!h0||RMB) return; var h1=b.offsetHeight; if(Math.abs(h1-h0)<4) return; var fin=false;
    b.style.height=h0+'px'; b.style.overflow='hidden'; void b.offsetHeight; b.style.transition='height .34s cubic-bezier(.22,1,.36,1)'; b.style.height=h1+'px';
    var done=function(){ if(fin) return; fin=true; b.style.height=''; b.style.overflow=''; b.style.transition=''; }; b.addEventListener('transitionend',done,{once:true}); setTimeout(done,520); }

  window.bedAct=act;
  window.BgmBed={ dayName:dayName, lastName:lastName, dayAt:dayAt, warmK:warmK, lpLevel:lpLevel, rowHtml:rowHtml, subHtml:subHtml, pubLine:pubLine, sumRows:sumRows, sumOf:sumOf, segAt:segAt,
    on:function(k){ return emb()&&(!!songAt(k)||(avWait()&&!!(segAt(k)||k==='prevideo'||k==='_close'))); },   /* [DETAIL_R1_1101 ②] 목록이 아직이면 뜸 자리를 연다(기다림 · 한 줄) */ lpShow:lpShow, lpLead:lpLead, lpResume:lpResume, lpPauseLead:lpPauseLead, lpResumeLead:lpResumeLead, turn:function(){ LPB.lt++; LPB.keep={}; LPB.late=null; if(CARD.f&&BED.who!=='card') stopCard(true); LPB.gk=(LPB.gk||0)+1; LPB.rs=0; LPB.rsSt=null; LPB.aft=''; LPB.lf=null; LPB.lfw=null; LPB.showSt=null; LPB.natSt=null; LPB.noMus=null; LPB.hold=null; LPB.cut=null; HEARD={}; }   /* [ONE_FLOW_1106 검토 A ③] 새 듣기 = 끊긴 곡 기억도 지움 · [GPT_R1_LF] 새 시작 = 목록 자리 · 보여 준 줄 기록도 처음 · [REG_P17] 보류된 켜기도 지움 */   /* [B2_EUM09 · B2_EUM10] 새 시작 = 이어 든 줄 · 쉼 예약도 무효 */,   /* ★[DETAIL_R5_1101 규칙 6] 새로 듣기 · 순간 옮기기 = 처음 — 곡 자리 기억을 비운다(같은 흐름 안 «돌아오기»만 떠난 초부터) */   /* [DETAIL_R4_1101 ①] 순간 옮기기 · 새 듣기 = 받는 중인 카드도 무효 · [DETAIL_R5_1101 규칙 7] */ stopListen:stopListen,   /* [DETAIL_R2_1101] */ lpTail:lpTail, lpGap:lpGap, lpEnd:lpEnd, lpFin:lpFin, lpCut:function(){ LPB.lt++; LPB.lf=null; LPB.pz=null; LPB.keep={}; if(LPB.note) note(''); if(BED.who==='lp'&&BED.cur&&BED.cur.src) hushAll(250); LPB.cut=null; },   /* [ONE_FLOW_1106 검토 A ③] */   /* ★[PR_WAY_198 ⑨] 연습 «이 순간만 · 한 번 더» — 곡 자리 기억을 비우고 0.25초에 끊는다(그 순간으로 새로 옮긴 것과 같은 시작점) */ lpWarm:lpWarm, hush:function(){ if(BED.who==='card') stopCard(); else { if(CARD.f) stopCard(); tailHush(); } },   /* ★[DETAIL_R4_1101 ①] 받는 중인 곡 카드도 차례(CARD.tk)를 버린다 — 종전엔 이미 틀고 있는 카드만 취소해 늦게 온 카드 곡이 새 듣기(−16)를 +7 로 덮었다 */ inTail:inTail, tailHush:tailHush,   /* [DETAIL_R1_1101 ④] */
    durWarm:durWarm,   /* [ENTRY_UNDER_1101] */
    prefetch:prefetch, prefetchNeed:prefetchNeed,   /* [PR_MUSIC_ONCE_1125] */
    _t:{ heard:function(){ return heardMap(); }, playOrd:function(sg){ return playOrd(sg); }, plan:function(snd){ return planOf(snd==null?AV.st==='ok':!!snd); }, hushSoon:function(f,sec){ return hushSoon(f,sec==null?HUSH_NEAR:sec); }, segAt:segAt,   /* [ONE_FLOW_1106] 검사 창구 */ entNeed:entNeed, entAt:entAt, entHushAt:entHushAt, DUR:DUR, AV:AV, BUF:BUF, BED:BED, LPB:LPB, CARD:CARD, LOPEN:LOPEN, RAW:RAW, PRE:PRE, runFiles:runFiles, PF:PF, BUS:function(){ return BUS; }, TAIL:TAIL, toastBed:function(){ return toastBed(); }, lvOf:function(st,f){ return lvOf(st,f); }, prune:prune, BUF_MAX:BUF_MAX, MW:MW, LEAD_WAIT:LEAD_WAIT, note:function(){ return LPB.note||''; }, mkBus:mkBus, CEIL_DB:CEIL_DB, PR:PR, nextK:nextK,   /* [BGM_TIMING_1101] */ ENT:function(){ var o=BUF[ENT_F], x=o&&o.ext; return o?{ sig:o.sig, st:o.st, x:x?{ o:x.o, end:x.end, H:x.H, arrive:x.arrive, gain:x.gain, V:x.V }:null }:null; }, entAt:entAt, ENT_F:ENT_F, gfOf:function(db){ var v=BED.cur; return v&&v.gf?v.gf(db):gainOf(db); }, lvOf:lvOf, fileFor:function(st){ return fileFor(st); }, vx:vx, folded:function(sg){ return folded(sg); }, chooser:function(id){ return chooser(P.seg(id)); }, eff:eff, hookOf:hookOf, songAt:songAt, prevOf:function(sg){ return prevOf(sg); }, minOf:function(sg){ return minOf(sg); }, lf:function(){ return LPB.lf; }, subOf:function(sg){ return subOf(sg); }, pz:function(){ return LPB.pz; }, AVcb:function(){ return AV.cb.length; }, carried:function(sg){ return carried(sg); }, gainOf:gainOf } };   /* _t = 점검용 */
})();
