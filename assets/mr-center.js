/* ★★[MR_CONSOLE_1129 · MR_CENTER_ONE 2026-11-29 대표님 결정 «원곡 그대로 · 가사 빼고 · 잔잔하게»] 입장 곡 «잔잔하게»(① 가운데 소리 지우기 · AI 없음 · 모노) 한 곳.
   식은 대표님이 귀로 고른 시험실 판(assets/mrlab-c41f-worker.js 의 center()) 그대로 — 4차 버터워스 120 Hz · 한 방향 sos 두 단 ·
   m = HPF(L − R) + LPF((L + R) / 2) · 두 채널 같게 · 크기 맞춤 이득 없음.
   44.1 kHz 는 시험실 계수를 글자 그대로 쓰고, 다른 샘플레이트(당일 콘솔은 48 kHz 로 푼다)는 같은 120 Hz 로 계수를 다시 낸다(쌍선형 · 같은 자리 미리 휨 · Q 0.5412 · 1.3066 두 단 = 같은 4차 버터워스).
   당일 콘솔(console.html)이 싣는다 · 빌더도 같은 함수를 쓸 수 있다(window.MrCenter) · 검사 scripts/audit/entry-mr-console.mjs */
(function(){
  'use strict';
  var FC = 120, Q2 = [0.5411961001461969, 1.3065629648763766];   /* 1 / (2 cos(π/8)) · 1 / (2 cos(3π/8)) */
  /* 시험실 계수(44.1 kHz) — mrlab-c41f-worker.js 60 ~ 61줄과 한 글자도 다르지 않게 */
  var LPF44 = [[5.222889454946038e-09, 1.0445778909892076e-08, 5.222889454946038e-09, 1, -1.968613652455648, 0.9689014111440721], [1, 2, 1, 1, -1.9867097287265165, 0.9870001325775235]];
  var HPF44 = [[0.9779089023287132, -1.9558178046574264, 0.9779089023287132, 1, -1.968613652455648, 0.9689014111440721], [1, -2, 1, 1, -1.9867097287265165, 0.9870001325775235]];
  function biq(kind, sr, q){ var w = 2 * Math.PI * FC / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al, b;
    b = kind === 'lp' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : [(1 + c) / 2, -(1 + c), (1 + c) / 2];
    return [b[0] / a0, b[1] / a0, b[2] / a0, 1, (-2 * c) / a0, (1 - al) / a0]; }
  function coefs(sr){ sr = +sr || 44100; if (sr === 44100) return { lp: LPF44, hp: HPF44 };
    return { lp: [biq('lp', sr, Q2[0]), biq('lp', sr, Q2[1])], hp: [biq('hp', sr, Q2[0]), biq('hp', sr, Q2[1])] }; }
  /* 시험실 sos() 와 같은 꼴(전치 직접형 II · 0 에서 시작 · 한 방향) */
  function sos(x, S){ var y = Float64Array.from(x); for (var s = 0; s < S.length; s++) { var b0 = S[s][0], b1 = S[s][1], b2 = S[s][2], a1 = S[s][4], a2 = S[s][5], z1 = 0, z2 = 0;
      for (var i = 0; i < y.length; i++) { var v = y[i], o = b0 * v + z1; z1 = b1 * v - a1 * o + z2; z2 = b2 * v - a2 * o; y[i] = o; } } return y; }
  /* L · R(같은 길이 Float32Array) → 모노 m(Float32Array) · n = 앞에서 이만큼만(없으면 전부) */
  function center(L, R, sr, n){ n = Math.min(L.length, R.length, n == null ? L.length : Math.max(0, n | 0)); var C = coefs(sr), d = new Float64Array(n), s = new Float64Array(n), i;
    for (i = 0; i < n; i++) { d[i] = L[i] - R[i]; s[i] = (L[i] + R[i]) / 2; }
    var h = sos(d, C.hp), l = sos(s, C.lp), m = new Float32Array(n); for (i = 0; i < n; i++) m[i] = h[i] + l[i]; return m; }
  window.MrCenter = { FC: FC, coefs: coefs, sos: sos, center: center };
})();
