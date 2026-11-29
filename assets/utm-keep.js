/* ★[UTM_KEEP_1129 2026-11-29 부장 지시 · 2-0 마케팅] 유입 꼬리표 — 인스타 등에서 들어온 첫 방문의 utm_source · utm_medium · utm_campaign 만 이 기기에 기억한다.
   - 첫 방문 우선(이미 기억한 값이 있으면 덮지 않는다) · 90일 지나면 잊는다 · 영문 소문자 · 숫자 · _ . - 만 · 40자까지(주소에 다른 글이 붙어도 개인정보가 섞이지 않게)
   - 상담 신청서(inquiry.html)가 보낼 때 window.meUtm() 으로 읽어 «유입 꼬리표» 한 줄로 보낸다 · 없으면 빈 값
   - 기준 꼬리표: ?utm_source=instagram&utm_medium=social&utm_campaign=profile (자리마다 campaign 만 바꾼다) */
(function () {
  var K = 'me_utm_v1', KEEP = 90 * 864e5;
  function clean(v) { return String(v || '').toLowerCase().replace(/[^a-z0-9_.\-]/g, '').slice(0, 40); }
  function read() {
    try {
      var o = JSON.parse(localStorage.getItem(K) || 'null');
      if (o && o.at && Date.now() - o.at < KEEP) return o;
      if (o) localStorage.removeItem(K);   // [J-1129-54] 90일 지난 값은 지운다 — 처리방침 «브라우저 저장소에 최대 90일» 그대로
    } catch (e) {}
    return null;
  }
  try {
    var q = new URLSearchParams(location.search), s = clean(q.get('utm_source')), m = clean(q.get('utm_medium')), c = clean(q.get('utm_campaign'));
    if ((s || m || c) && !read()) localStorage.setItem(K, JSON.stringify({ s: s, m: m, c: c, at: Date.now() }));
  } catch (e) {}
  read();   // [J-1129-54 3-1 교차 ②] 페이지를 열 때마다 90일 지난 값을 지운다 — 꼬리표 방문 · 신청 때만 부르면 지난 값이 기기에 남는다
  window.meUtm = function () {
    var o = read();
    return { source: (o && o.s) || '', medium: (o && o.m) || '', campaign: (o && o.c) || '' };
  };
})();
