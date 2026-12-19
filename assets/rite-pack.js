/* 모먼트에디트 · 예식 팩(③-3 오프라인)  ★[RITE_PACK_1130] (J-1129-173 · 6-0 설계 검토 통과 2026-11-30)
   전날 «예식 팩 받기» 한 번으로 그 예식에 필요한 소리를 이 기기 IndexedDB 한 곳(me_rite_pack)에 담는다.
   콘솔은 열릴 때 팩에서 꺼내 blob: 주소로 CLIPS[슬러그]에 물린다 — 클립 폴더(#fClips)와 같은 자리 · 같은 규칙이라 재생 길을 새로 만들지 않는다.
   - 목록은 손으로 적지 않는다: 엔진 큐(RitualCue.build(S).cues)의 file + 넘침 대신(alt.file) + 살림 줄(rescue.file) [RITE_PACK_NEED]
   - 두 분 목소리(me_couple_audio) · BGM 칸(me_bgm_files)은 이미 이 기기에 있다 — 팩은 세기만 하고 옮기지 않는다
   - 영상은 팩에 담지 않는다(③-2b 맥북 로컬 파일 · 6-0 결정 1) — «골랐나 · 열리나»만 빠진 목록에 센다
   - 빠진 것이 있어도 시작을 막지 않는다 · 시작 전에 목록을 한 번 띄운다(6-0 결정 2)
   - 서비스 워커는 여기 없다(1단계) · 2단계는 따로 PR(6-0 결정 3)
   - 두 분 파일 바이트(입장 곡 · 반주 · 축가 반주)는 예식 다음 날까지만 · 예식일을 모르면 두지 않는다 [VC_DEC_1030_8 과 같은 규칙]
   - 나레이션은 공개 파일이라 받은 날 + 7일(예식끼리 함께 쓴다)
   설계 한 장: docs/handoff/rite-pack-design.md · 검사: scripts/audit/rite-pack.mjs */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.RitePack = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var DB = 'me_rite_pack', ST = 'f', NARR_DAYS = 7;

  /* ── 날짜(한국 날짜 · ownToday 와 같은 셈) ── */
  function today(now) { return new Date((now != null ? now : Date.now()) + 9 * 3600e3).toISOString().slice(0, 10); }
  function addDays(ymd, n) { var d = new Date(ymd + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function isYmd(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')); }
  function dead(rec, now) { return !rec || !isYmd(rec.exp) || today(now) > rec.exp; }   // 지울 날 다음 날부터

  /* ── 짧은 판 표시(식순 판 · 나레이션 판) — 같은 글이면 같은 4자 ── */
  function canon(v) {
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
    return JSON.stringify(v === undefined ? null : v);
  }
  function hash4(str) { var h = 2166136261 >>> 0; str = String(str); for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return ('000000' + h.toString(36)).slice(-6).slice(0, 4); }
  function sHash(S) { return hash4(canon(S || {})); }   // [RITE_PACK_VER] 식순 판

  /* ── 필요한 나레이션 목록 [RITE_PACK_NEED] ── */
  function narrNeed(cues, clipDir) {
    var dir = clipDir || '/assets/audio/narration/', out = [], seen = {};
    /* ★[RITE_PACK_SLUG] 콘솔은 큐 슬러그로 찾는다(CLIPS[c.slug]) — 예시 문구 파일은 파일 이름과 슬러그가 다르다(narr-entry-bow ← 252_narr-entry-bow-ex5) · 한 파일을 여러 슬러그가 쓰면 모두 적는다 */
    var add = function (slug, file, why, url) { if (!file) return; var it = seen[file]; if (it) { if (slug && it.slugs.indexOf(slug) < 0) it.slugs.push(slug); return; }
      it = seen[file] = { kind: 'n', key: 'n|' + file, slug: slug || '', slugs: slug ? [slug] : [], file: file, url: url || (dir + file + '.mp3'), why: why }; out.push(it); };
    /* ★[DECL_SRC_PACK_1205 6-0 · 1-0 10:09] 큐가 제 소리 주소(c.src)를 들고 오면(성혼 선언 narr-declare-pick → /assets/audio/declare/narr-{안}.mp3) 나레이션 폴더가 아니라 그 주소로 담는다 ·
       열쇠 = 'n|' + 파일 이름(narr-A …) · c.file 이 함께 와도 c.src 가 이긴다(콘솔 srcOf 와 같은 차례) */
    var srcFile = function (u) { var m = /([^\/?#]+?)(\.[a-z0-9]+)?(?:[?#].*)?$/i.exec(String(u || '')); return m ? m[1] : ''; };
    (cues || []).forEach(function (c) {
      if (!c) return;
      if (c.src) add(c.slug, srcFile(c.src), 'cue', String(c.src));   // [DECL_SRC_PACK_1205]
      else if (c.file) add(c.slug, c.file, 'cue');
      if (c.alt && c.alt.file) add(c.alt.slug, c.alt.file, 'alt');          // 넘치면 문안 자동 교체(콘솔 1854)
      if (c.rescue && c.rescue.file) add(c.rescue.slug, c.rescue.file, 'rescue');   // 살림 줄(사람 구간에서 디렉터가 누름)
    });
    return out;
  }

  /* 두 분 목록 파일 — 콘솔이 고른 파일 id 를 넘긴다(관리 목록 adminRitualFiles 의 key 와 같은 이름) [RITE_PACK_OWN]
     mu = 입장 곡 원곡(추천 곡 'rec:<키>' 포함) · mumr = 입장 곡 반주(rec:<키>-ai/-soft 포함) · mr = 축가 반주(③-2a SMR 이 받는 같은 파일 · 6-0 11/30) */
  var OWN_LAB = { mu: '입장 곡', mumr: '입장 곡 반주', mr: '축가 반주' };
  function ownNeed(rf, list) { return (list || []).filter(function (o) { return o && OWN_LAB[o.kind] && o.id; }).map(function (o) { return { kind: o.kind, key: ownKey(rf, o.kind, o.id), id: String(o.id), label: OWN_LAB[o.kind] }; }); }

  /* 필요한 것 전부 — ctx: { cues, clipDir, own: [{kind, key, label}] (두 분 목록 파일 · 콘솔이 넘김), voice: [{key, label}], bgm: [{id, label}], video: [{key, label}] } */
  function need(ctx) {
    ctx = ctx || {};
    var L = narrNeed(ctx.cues, ctx.clipDir);
    (ctx.own || []).forEach(function (o) { if (o && o.key) L.push({ kind: o.kind || 'c', key: o.key, id: o.id || '', label: o.label || '' }); });   // ownNeed() 로 만든다
    (ctx.voice || []).forEach(function (o) { if (o && o.key) L.push({ kind: 'v', key: o.key, label: o.label || '', count: true }); });   // 두 분 목소리 — 세기만
    (ctx.bgm || []).forEach(function (o) { if (o && o.id) L.push({ kind: 'b', key: 'b|' + o.id, label: o.label || '', count: true }); });   // BGM 칸 — 세기만
    (ctx.video || []).forEach(function (o) { if (o && o.key) L.push({ kind: 'vd', key: o.key, label: o.label || '', count: true }); });   // 영상 — 골랐나만
    return L;
  }
  /* 빠진 것 — have(key) 가 참이면 있다 */
  function missing(items, have) { return (items || []).filter(function (it) { return !have(it.key, it); }); }

  /* ── IndexedDB 한 곳 ── */
  var _db = null;
  function open() {
    if (_db) return _db;
    _db = new Promise(function (ok, no) {
      try { var r = indexedDB.open(DB, 1); r.onupgradeneeded = function () { r.result.createObjectStore(ST); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; }
      catch (e) { no(e); }
    });
    _db.catch(function () { _db = null; });
    return _db;
  }
  function put(key, rec) { return open().then(function (db) { return new Promise(function (ok) { try { var tx = db.transaction(ST, 'readwrite'); tx.objectStore(ST).put(rec, key); tx.oncomplete = function () { ok(true); }; tx.onerror = tx.onabort = function () { ok(false); }; } catch (e) { ok(false); } }); }, function () { return false; }); }
  function get(key) { return open().then(function (db) { return new Promise(function (ok) { try { var q = db.transaction(ST, 'readonly').objectStore(ST).get(key); q.onsuccess = function () { ok(q.result || null); }; q.onerror = function () { ok(null); }; } catch (e) { ok(null); } }); }, function () { return null; }); }
  function keys() { return open().then(function (db) { return new Promise(function (ok) { try { var q = db.transaction(ST, 'readonly').objectStore(ST).getAllKeys(); q.onsuccess = function () { ok(q.result || []); }; q.onerror = function () { ok([]); }; } catch (e) { ok([]); } }); }, function () { return []; }); }
  function del(key) { return open().then(function (db) { return new Promise(function (ok) { try { var tx = db.transaction(ST, 'readwrite'); tx.objectStore(ST).delete(key); tx.oncomplete = function () { ok(true); }; tx.onerror = function () { ok(false); }; } catch (e) { ok(false); } }); }, function () { return false; }); }
  /* 열 때 한 번 — 지울 날이 지난 것(rfOwnSweep 과 같은 꼴) */
  function sweep(now) {
    return open().then(function (db) { return new Promise(function (ok) { var n = 0; try { var tx = db.transaction(ST, 'readwrite'), q = tx.objectStore(ST).openCursor(); q.onsuccess = function () { var c = q.result; if (!c) return; if (dead(c.value, now)) { c.delete(); n++; } c.continue(); }; tx.oncomplete = function () { ok(n); }; tx.onerror = function () { ok(n); }; } catch (e) { ok(n); } }); }, function () { return 0; });
  }

  /* ── 나레이션 받기 — 늘 새로 받는다(cache:'reload' · 판 비교 없음) ── */
  function fetchNarr(items, opt) {
    opt = opt || {}; var f = opt.fetch || (typeof fetch !== 'undefined' ? fetch : null), now = opt.now, exp = addDays(today(now), NARR_DAYS), res = { ok: [], fail: [] };
    var L = (items || []).filter(function (it) { return it.kind === 'n'; }), i = 0, n = Math.max(1, opt.par || 4);
    /* ★[RPK_CODE_1130 6-0 검토 «켜기 전 후속» ①] 까닭 코드는 한 뜻으로([ERR_ONE_MEANING]) — 서버 거절 L0 · 시간 초과 L5(한 파일 60초) · 연결 끊김 L6 · 빈 답 L7 · 이 기기에 못 둠 M4 · 9(사고번호 몫)는 쓰지 않는다 */
    var one = function (it) {
      var ac = (typeof AbortController !== 'undefined') ? new AbortController() : null, late = false, tm = null;
      var lim = new Promise(function (ok, no) { tm = setTimeout(function () { late = true; try { if (ac) ac.abort(); } catch (x) {} no(new Error('late')); }, opt.ms || 60000); });   // 받는 쪽이 끊기를 안 들어도 한도에서 끝낸다
      return Promise.race([f(it.url, { cache: 'reload', signal: ac ? ac.signal : undefined }), lim]).then(function (r) {
        if (!r || !r.ok) { clearTimeout(tm); var e = new Error('http'); e.code = 'L0'; throw e; }
        var tag = (r.headers && r.headers.get && (r.headers.get('etag') || r.headers.get('last-modified'))) || '';
        /* 6-0 #1937 검토 ①: 한도는 본문까지 — 머리만 오고 본문에서 멈추면 L5 · 본문 중 끊김 L6(이 기기 탓 M4 가 아니다) · put 실패만 M4 */
        return Promise.race([r.blob(), lim]).then(function (b) { clearTimeout(tm); return b; }, function () { clearTimeout(tm); var e4 = new Error('body'); e4.code = late ? 'L5' : 'L6'; throw e4; }).then(function (b) { if (!b || !b.size) { var e2 = new Error('empty'); e2.code = 'L7'; throw e2; } return put(it.key, { blob: b, mime: b.type || 'audio/mpeg', bytes: b.size, tag: tag, url: it.url, file: it.file, slugs: (it.slugs || [it.slug]).filter(Boolean), exp: exp, at: now != null ? now : Date.now() }).then(function (w) { if (!w) { var e3 = new Error('put'); e3.code = 'M4'; throw e3; } return b.size; }); });
      }, function () { clearTimeout(tm); var e = new Error('net'); e.code = late ? 'L5' : 'L6'; throw e; })
        .then(function (sz) { res.ok.push({ key: it.key, bytes: sz }); if (opt.onStep) opt.onStep(res.ok.length + res.fail.length, L.length); },
          function (e) { res.fail.push({ key: it.key, file: it.file, code: (e && e.code) || 'M4' }); /* 코드 없는 실패 = 받은 뒤 이 기기에서 다루다 난 것 */ if (opt.onStep) opt.onStep(res.ok.length + res.fail.length, L.length); });
    };
    var lane = function () { if (i >= L.length) return Promise.resolve(); var it = L[i++]; return one(it).then(lane); };
    var lanes = []; for (var k = 0; k < n; k++) lanes.push(lane());
    return Promise.all(lanes).then(function () { return res; });
  }

  /* ★[RITE_PACK_FRESH 2026-11-30 1-0 부탁 J-177] 같은 슬러그로 파일이 바뀔 수 있다(대표님 «좋음» 뒤 다시 받은 녹음) — 팩에 받을 때의 판(ETag · Last-Modified · 크기)을 두고,
     인터넷이 될 때 열면 HEAD 로 서버 판과 맞춰 본다 · 다르면 그 파일만 다시 받는다(받기 실패면 옛 판 그대로 · 끊긴 날엔 묻지 않는다) · 나레이션 파일 표 · 슬러그는 1부 몫이라 읽기만 */
  function checkNarr(opt) {
    opt = opt || {}; var f = opt.fetch || (typeof fetch !== 'undefined' ? fetch : null);
    return keys().then(function (ks) {
      var L = ks.filter(function (k) { return /^n\|/.test(k); });
      return Promise.all(L.map(function (k) { return get(k).then(function (r) {
        if (!r || !r.url) return null;
        /* 6-0 기준(11/30): 망이 없거나 느려도 «시작»을 늦추지 않는다 — 콘솔은 뒤에서 부르고(시작을 기다리게 하지 않음) · 한 파일 3초 한도 · 끊기면 팩 그대로 · 실패는 조용히 */
        var ac = (typeof AbortController !== 'undefined') ? new AbortController() : null, ms = opt.ms || 3000;
        var hd = f(r.url, { method: 'HEAD', cache: 'no-store', signal: ac ? ac.signal : undefined }), tm = null;
        var lim = new Promise(function (ok) { tm = setTimeout(function () { try { if (ac) ac.abort(); } catch (x) {} ok(null); }, ms); });
        return Promise.race([hd, lim]).then(function (h) { clearTimeout(tm);
          if (!h || !h.ok) return null;
          var tag = (h.headers.get('etag') || h.headers.get('last-modified') || ''), len = +(h.headers.get('content-length') || 0);
          var changed = (tag && r.tag && tag !== r.tag) || (len && r.bytes && len !== r.bytes);
          return changed ? { kind: 'n', key: k, file: r.file || k.slice(2), url: r.url, slugs: r.slugs || [], slug: (r.slugs || [])[0] || '' } : null;
        }, function () { clearTimeout(tm); return null; });
      }); })).then(function (A) { return A.filter(Boolean); });
    });
  }

  /* ── 두 분 목록 파일 바이트(입장 곡 · 반주 · 축가 반주) — 예식일을 모르면 두지 않는다 ── */
  /* 열쇠는 파일 id 로만(종류는 이름표) — 콘솔은 GAS 응답을 받는 한 곳(adminRitualFileGet)에서 종류를 모른 채 둔다 */
  function ownKey(rf, kind, id) { return 'c|' + String(rf || '') + '|' + String(id || ''); }
  /* 관리 목록(adminRitualFiles) 답 — 끊긴 채 다시 열어도 같은 파일 id 를 고르게(축가 반주 · 스튜디오 파일) · 지울 날 = 예식 다음 날 · 예식일 모르면 안 둠 */
  function putList(rf, list, wed, now) { if (!isYmd(wed) || today(now) > wed || !rf || !list) return Promise.resolve(false); return put('l|' + rf, { list: list, exp: wed, at: now != null ? now : Date.now() }); }
  function getList(rf, now) { return get('l|' + String(rf || '')).then(function (r) { return (r && !dead(r, now) && r.list) ? r : null; }); }
  function putOwn(rf, kind, id, mime, bytes, wed, now) {
    if (!isYmd(wed) || today(now) > wed || !id) return Promise.resolve(false);
    var b = bytes instanceof Blob ? bytes : new Blob([bytes], { type: mime || 'application/octet-stream' });
    return put(ownKey(rf, kind, id), { id: String(id), mime: mime || b.type || '', blob: b, bytes: b.size, exp: wed, at: now != null ? now : Date.now() });
  }
  function getOwn(rf, kind, id, now) { return get(ownKey(rf, kind, id)).then(function (r) { return (r && !dead(r, now) && r.blob && String(r.id) === String(id)) ? r : null; }); }   // 같은 파일 id 일 때만

  /* ── 팩 표(manifest) · 한 줄 표시 [RITE_PACK_LINE] ── */
  function narrVer(recs) { return hash4((recs || []).map(function (r) { return r.key + ':' + (r.tag || '') + ':' + (r.bytes || 0); }).sort().join('|')); }   // 나레이션 판
  function putManifest(ck, m, now) { m = Object.assign({}, m); if (!isYmd(m.exp)) m.exp = addDays(today(now), NARR_DAYS); return put('m|' + ck, m); }   // ★[RITE_PACK_MEXP] 지울 날 없는 팩 표는 열 때 지움(sweep)이 지웠다(6-4 11/30 캡처) · 나레이션과 같은 +7일
  function getManifest(ck) { return get('m|' + ck); }
  function pad2(n) { return ('0' + n).slice(-2); }
  function whenOf(t) { var d = new Date(+t + 9 * 3600e3); return (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + ' ' + pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes()); }
  /* 6-0 덧붙임 ①: «받은 때 · 식순 판 · 나레이션 판»을 한 줄로 — 지금 식순과 다르면 그 말을 붙인다 */
  function line(m, nowS, have, total) {
    if (!m || !m.at) return '예식 팩을 아직 받지 않았어요';
    var s = '예식 팩 ' + have + '/' + total + ' · ' + whenOf(m.at) + ' 받음 · 식순 ' + (m.sHash || '-') + ' · 나레이션 ' + (m.nVer || '-');
    if (nowS && m.sHash && nowS !== m.sHash) s += ' · 식순이 바뀌었어요';
    return s;
  }

  /* ── 콘솔에 물리기 — #fClips 와 같은 규칙 [CON_OWN_FIRST] ──
     · 두 분 소리가 물린 자리(RF_OWN)는 덮지 않고 나레이션 대신(RF_ORIG)으로
     · 이미 물린 것(디렉터가 고른 클립 폴더 · 앞서 물린 팩)은 덮지 않는다(손으로 고른 것이 이긴다) */
  /* ★[RPK_REATTACH_1219 A4 · 콘솔 회의 12/19 6-4 #5] 다시 받은 팩이 열린 탭에 바로 물린다 — 종전엔 이미 물린 자리(CLIPS[슬러그])를 덮지 않아
       1시간 전 «다시 받기»로 새 판을 받아도 탭을 한 번 더 열어야 새 소리가 났다 ·
       팩이 물린 자리(track[슬러그] 와 지금 주소가 같은 곳)만, 받은 파일이 바뀌었을 때(열쇠 · 판 · 크기)만 새 주소로 바꿔 끼운다 ·
       손으로 고른 클립 · 두 분 소리가 물린 자리는 그대로 · 옛 주소는 지우지 않는다(지금 나고 있는 소리를 끊지 않게) */
  var _sig = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
  function recSig(key, r) { return key + ':' + (r.tag || '') + ':' + (r.bytes || (r.blob && r.blob.size) || 0) + ':' + (r.at || ''); }
  function attach(items, CLIPS, RF_OWN, RF_ORIG, mkUrl, track) {   // track[슬러그] = 팩이 물린 주소([RITE_PACK_FRESH] 새 판으로 바꿀 때 팩이 물린 자리만 바꾼다)
    mkUrl = mkUrl || function (b) { return URL.createObjectURL(b); };
    var L = (items || []).filter(function (it) { return it.kind === 'n'; }), n = 0;
    var sig = track && _sig ? (_sig.get(track) || (_sig.set(track, {}), _sig.get(track))) : null;
    return Promise.all(L.map(function (it) {
      return get(it.key).then(function (r) {
        if (!r || !r.blob || dead(r)) return;
        var sls = (r.slugs && r.slugs.length) ? r.slugs : (it.slugs || [it.slug]), u = null, sg = recSig(it.key, r);   // [RITE_PACK_SLUG] 받을 때 적은 큐 슬러그
        sls.filter(Boolean).forEach(function (sl) {
          var mine = !!(track && track[sl]), fresh = mine && sig && sig[sl] !== sg;   // [RPK_REATTACH_1219] 팩이 물린 자리 · 파일이 바뀜
          if (RF_OWN && RF_OWN[sl]) {
            if (RF_ORIG && !RF_ORIG[sl]) { RF_ORIG[sl] = u = u || mkUrl(r.blob); if (track) track[sl] = u; if (sig) sig[sl] = sg; n++; }
            else if (RF_ORIG && fresh && RF_ORIG[sl] === track[sl]) { RF_ORIG[sl] = u = u || mkUrl(r.blob); track[sl] = u; sig[sl] = sg; n++; }
            return;
          }
          if (CLIPS[sl]) { if (fresh && CLIPS[sl] === track[sl]) { CLIPS[sl] = u = u || mkUrl(r.blob); track[sl] = u; sig[sl] = sg; n++; } return; }
          CLIPS[sl] = u = u || mkUrl(r.blob); if (track) track[sl] = u; if (sig) sig[sl] = sg; n++;
        });
      });
    })).then(function () { return n; });
  }

  /* ★[RPK_SW_1215] 콘솔 화면 지키기 — 서비스 워커(/console-sw.js · scope /console)를 걸고 지금 화면 파일 목록을 담게 한다 · off 면 풀고 지운다
     돌려주는 것: { on, n, of, why } · 서비스 워커를 못 쓰는 브라우저 · 사생활 창은 조용히 { on:false } (지금 길 그대로) */
  function shellList(doc, loc) {
    var out = [loc.origin + loc.pathname];
    [].slice.call(doc.scripts || []).forEach(function (sc) { var u = sc.src || ''; if (u && u.indexOf(loc.origin + '/') === 0 && out.indexOf(u) < 0) out.push(u); });
    return out;
  }
  function swSetup(off) {
    try {
      if (typeof navigator === 'undefined' || !navigator.serviceWorker || !window.isSecureContext) return Promise.resolve({ on: false, why: 'none' });
      var SW = navigator.serviceWorker;
      if (off) return SW.getRegistrations().then(function (rs) { return Promise.all(rs.filter(function (r) { return /\/console\/?$/.test(r.scope); }).map(function (r) { return r.unregister(); })); })
        .then(function () { return (window.caches ? caches.delete('me-console-shell-v1') : false); }).then(function () { return { on: false, why: 'off' }; }, function () { return { on: false, why: 'off' }; });
      return SW.register('/console-sw.js', { scope: '/console' }).then(function () { return SW.ready; }).then(function (reg) {
        var w = reg.active || reg.waiting || reg.installing; if (!w) return { on: false, why: 'noworker' };
        var urls = shellList(document, location);
        return new Promise(function (ok) { var ch = new MessageChannel(), t = setTimeout(function () { ok({ on: true, n: 0, of: urls.length, why: 'late' }); }, 15000);
          ch.port1.onmessage = function (m) { clearTimeout(t); var d = m.data || {}; ok({ on: true, n: d.n || 0, of: d.of || urls.length, why: d.ok ? '' : 'part' }); };
          w.postMessage({ type: 'shell', urls: urls }, [ch.port2]); });
      }).catch(function () { return { on: false, why: 'fail' }; });
    } catch (e) { return Promise.resolve({ on: false, why: 'fail' }); }
  }

  /* ★[RPK_READY_1219 A2 · 콘솔 회의 12/19 합본 · CEO 21:24 «진행»] «준비 끝 ✓» 한 화면에 쓸 검사 줄 — 콘솔(6-3)이 화면을 그리고, 무엇이 됐나는 여기서 센다
       ready(ctx) → Promise<{ at, day, hm, ok, must:[줄], nice:[줄], miss:[글], strip, prev, again, changed, lines:[두 줄], sw }>
       줄 = { id, label, ok, v, miss:[글], why } · ok 는 «꼭 필요한 것» 줄이 모두 됐을 때만 참(★0-E ① «시작»은 늘 둔다 · 막는 데 쓰지 않는다)
       ctx = { ck(식순 열쇠 segCk), sHash, items(need() 나레이션 · rpkNeedN), own(ownNeed() 두 분 파일), xs(비상 곡 열쇠 x|…),
               must:[콘솔이 더하는 꼭 줄 {id,label,ok,v,miss}], nice:[콘솔이 더하는 있으면 좋음 줄], key(준비 끝 저장 열쇠 · 없으면 ck), now }
       ★0-E ② «준비 끝 ✓ 어제»는 당일 열 때 다시 확인 두 줄 — prev(저장한 준비 끝) · again(저장한 날이 오늘보다 앞) · lines = [«어제 21:40 준비 끝», «오늘 12:10 다시 확인»] */
  var SHELL = 'me-console-shell-v1';
  /* ★[PJV_HANDLE_1219 A8] 영상 파일 «자리»(크롬 파일 핸들)만 기억 — 영상 바이트는 담지 않는다(크다 · 서버로도 안 감) · 열쇠 v|<rf>|<pre·mid> · 지울 날 = 예식일(모르면 +7일) */
  function vidKey(rf, kind) { return 'v|' + String(rf || '') + '|' + String(kind || ''); }
  function putVid(rf, kind, handle, name, wed, now) { if (!rf || !kind || !handle) return Promise.resolve(false); var exp = (isYmd(wed) && today(now) <= wed) ? wed : addDays(today(now), NARR_DAYS);
    return put(vidKey(rf, kind), { handle: handle, name: String(name || ''), at: now != null ? now : Date.now(), exp: exp }); }
  function getVid(rf, kind, now) { return get(vidKey(rf, kind)).then(function (r) { return (r && !dead(r, now) && r.handle) ? r : null; }); }
  function hm(t) { var d = new Date(+t + 9 * 3600e3); return pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes()); }
  function shellCheck() {   // 인터넷 없이 열리는지 — 서비스 워커가 이 탭을 맡았고 화면 파일이 캐시에 다 있나
    try {
      if (typeof navigator === 'undefined' || !navigator.serviceWorker || typeof caches === 'undefined') return Promise.resolve({ on: false, n: 0, of: 0 });
      var on = !!navigator.serviceWorker.controller, urls = shellList(document, location);
      return caches.open(SHELL).then(function (c) { return Promise.all(urls.map(function (u) { return c.match(u).then(function (h) { return h ? 1 : 0; }, function () { return 0; }); })); })
        .then(function (a) { var n = a.reduce(function (x, y) { return x + y; }, 0); return { on: on, n: n, of: urls.length }; }, function () { return { on: on, n: 0, of: urls.length }; });
    } catch (e) { return Promise.resolve({ on: false, n: 0, of: 0 }); }
  }
  function row(id, label, ok, v, miss, why) { return { id: id, label: label, ok: !!ok, v: v || '', miss: miss || [], why: why || '' }; }
  function readyKey(k) { return 'r|' + String(k || ''); }
  function getReady(k) { return get(readyKey(k)).then(function (r) { return (r && !dead(r)) ? r : null; }); }
  function saveReady(k, res, wed, now) {   // «준비 끝 저장» — 지울 날 = 예식일(모르면 +7일)
    var t = now != null ? now : Date.now();
    return put(readyKey(k), { at: t, day: today(t), ok: !!(res && res.ok), sHash: (res && res.sHash) || '', exp: isYmd(wed) ? wed : addDays(today(t), NARR_DAYS) });
  }
  function ready(ctx) {
    ctx = ctx || {}; var t = ctx.now != null ? ctx.now : Date.now(), day = today(t);
    return Promise.all([keys(), ctx.ck != null ? getManifest(ctx.ck) : Promise.resolve(null), getReady(ctx.key || ctx.ck), ctx.shell ? Promise.resolve(ctx.shell) : shellCheck()]).then(function (A) {
      var h = {}; (A[0] || []).forEach(function (k) { h[k] = 1; });
      var m = A[1], prev = A[2], sw = A[3], must = [], nice = [];
      var N = (ctx.items || []).filter(function (it) { return it && it.kind === 'n'; }), nm = N.filter(function (it) { return !h[it.key]; });
      var changed = !!(m && m.sHash && ctx.sHash && m.sHash !== ctx.sHash);
      must.push(row('pack', '예식 팩', !!m && !nm.length && !changed, (N.length - nm.length) + ' / ' + N.length,
        nm.map(function (it) { return it.slug || it.file; }), !m ? '아직 받지 않았어요' : changed ? '식순이 바뀌었어요 · 다시 받기' : nm.length ? nm.length + '곳 팩에 없음' : ''));
      var O = ctx.own || [], om = O.filter(function (o) { return !h[o.key]; });
      if (O.length) must.push(row('own', '두 분 목소리 · 입장 곡', !om.length, om.length ? (O.length - om.length) + ' / ' + O.length : '이 기기에 있음', om.map(function (o) { return o.label; })));
      var shRow = row('shell', '인터넷 없이 열리는지', sw.on && sw.of > 0 && sw.n === sw.of, sw.on ? (sw.n === sw.of ? '확인됨' : sw.n + ' / ' + sw.of) : '아직 안 담김', [], sw.on ? '' : '인터넷 될 때 한 번 열어 두기');   // ★[SHELL_NICE_1219 3-1 12/19 22:27 · 합본 A2 ★0-E ①] «꼭» = 식순 판 · 예식 팩 · 두 분 소리 · 입장 곡만 — 서비스 워커는 처음 연 탭을 맡지 않아(다시 열어야) 꼭에 두면 처음 연 기기마다 빨간 줄 · «준비 끝 저장» 잠김
      (ctx.must || []).forEach(function (r) { if (r && r.label) must.push(row(r.id || '', r.label, r.ok, r.v, r.miss, r.why)); });
      var X = ctx.xs || [], xm = X.filter(function (k) { return !h[k]; });
      if (X.length) nice.push(row('emg', '비상 곡', !xm.length, (X.length - xm.length) + ' / ' + X.length));
      (ctx.nice || []).forEach(function (r) { if (r && r.label) nice.push(row(r.id || '', r.label, r.ok, r.v, r.miss, r.why)); });
      nice.push(shRow);   // [SHELL_NICE_1219] 있으면 좋은 것 끝
      var bad = must.filter(function (r) { return !r.ok; }), ok = !bad.length;
      var miss = must.concat(nice).filter(function (r) { return !r.ok; }).map(function (r) { return r.label + (r.why ? ' · ' + r.why : r.v ? ' · ' + r.v : ''); });
      var again = !!(prev && prev.day && prev.day < day), lines = [];
      if (prev) lines.push((prev.day === addDays(day, -1) ? '어제 ' : prev.day === day ? '오늘 ' : whenOf(prev.at).split(' ')[0] + ' ') + hm(prev.at) + ' 준비 끝' + (prev.sHash && ctx.sHash && prev.sHash !== ctx.sHash ? ' · 그 뒤 식순이 바뀜' : ''));
      if (again || !prev) lines.push('오늘 ' + hm(t) + ' 다시 확인' + (ok ? '' : ' · ' + bad[0].label + (bad[0].why ? ' ' + bad[0].why : '')));
      return { at: t, day: day, hm: hm(t), ok: ok, must: must, nice: nice, miss: miss, strip: ok ? '' : '꼭 필요한 것 ' + bad.length + '개가 안 됐어요',
        prev: prev, again: again, changed: changed, sHash: ctx.sHash || '', lines: lines, sw: sw };
    });
  }

  /* 6-3 이 부탁한 납작한 꼴(12/19 21:25) — ready() 결과를 한 줄 목록으로: [{ k, lab, ok, must, hint, n }] (꼭 줄 먼저) */
  function readyRows(res) { var f = function (must) { return function (r) { return { k: r.id, lab: r.label, ok: r.ok, must: must, hint: r.ok ? '' : r.why, n: r.v }; }; };
    return res ? (res.must || []).map(f(true)).concat((res.nice || []).map(f(false))) : []; }

  /* 저장을 오래 두도록 부탁 — 거절돼도 막지 않는다 */
  function persist() { try { return (navigator.storage && navigator.storage.persist) ? navigator.storage.persist().then(function (v) { return !!v; }, function () { return false; }) : Promise.resolve(false); } catch (e) { return Promise.resolve(false); } }

  return {
    DB: DB, NARR_DAYS: NARR_DAYS,
    today: today, addDays: addDays, dead: dead, sHash: sHash, hash4: hash4, canon: canon,
    narrNeed: narrNeed, need: need, ownNeed: ownNeed, OWN_LAB: OWN_LAB, missing: missing,
    open: open, put: put, get: get, keys: keys, del: del, sweep: sweep,
    fetchNarr: fetchNarr, checkNarr: checkNarr, ownKey: ownKey, putList: putList, getList: getList, putOwn: putOwn, getOwn: getOwn,
    narrVer: narrVer, putManifest: putManifest, getManifest: getManifest, line: line, whenOf: whenOf,
    attach: attach, persist: persist, swSetup: swSetup, shellList: shellList,
    ready: ready, saveReady: saveReady, getReady: getReady, readyRows: readyRows, shellCheck: shellCheck, hm: hm,
    vidKey: vidKey, putVid: putVid, getVid: getVid
  };
});
