/* ★★[CAL_FLOOR_ONE_1204 2026-12-04 부장 J-1129-181 판정 셋 · 기획 docs operations/plans/달력바닥_마이페이지_1130.md]
   고객 예식일 달력의 바닥 — 이 한 곳에만 둔다(숫자를 화면마다 따로 두지 않는다).
     읽는 곳: 홈 상담 신청 «희망 예식일»(inquiry.html · CAL_OPEN_FLOOR) · 마이페이지 계약 폼 · 임시고정 변경 · 예식일 변경 요청(mypage.html) ·
              일정 화면 예식일 임시고정(schedule.html) · 서버(7부 · 같은 값 · scripts/audit/cal-floor.mjs 가 대조)
   ★[CAL_FLOOR_0701_1130] 2027-07-01 은 확정 오픈일이 아니다(오픈 미정 · 2027 하반기 예상 · J48_OPEN_TBD_1129) — 오픈일이 정해지면 이 한 줄만 바꾼다. */
(function (root) {
  var FLOOR = '2027-07-01';
  var p = FLOOR.split('-');
  var API = {
    ymd: FLOOR,
    date: function () { var d = new Date(+p[0], +p[1] - 1, +p[2]); d.setHours(0, 0, 0, 0); return d; },
    label: function () { return (+p[0]) + '년 ' + (+p[1]) + '월 ' + (+p[2]) + '일부터 고를 수 있어요'; }   // 막힌 날을 누르면 뜨는 한 줄(부장 확정)
  };
  root.ME_CAL_FLOOR = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
