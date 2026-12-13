/* ★★[MC_MODE_1205 J-1205-03 · 대표님 12/5 13:18 «추천대로» · 0-S 한 장 «시안 A» · 부장 15:00] 진행 방식 — 안내 목소리(기본) / 지인 사회자
   한 곳(빌더 · 앞으로 관리 화면 · 당일 엔진이 같은 값을 읽는다):
   - 값은 MC_TWO_1201(관리 화면 admMcLabel)의 두 말 그대로 — '없음'(= 없음(나레이션)) / '지인 사회자' · 안 고름('') = 지금 그대로(안내 목소리)
   - 빌더 상태 S.mc · S.mcName(사회자 이름 · 선택 · 연락처는 받지 않는다) · 저장 요약 summary.mc
   - ★스위치 ON 은 꺼진 채 들어간다 — 켜는 때: ① 엔진(1-8 «사회자 판이면 큐 안 틂») ② 대본 글(1-0 12/6 표) ③ 대본 링크 30일 닫힘(7부) 셋이 들어온 뒤
     꺼져 있으면 빌더 화면 · 저장 꾸러미가 한 글자도 안 바뀐다(검사 mc-mode.mjs)
   - 나레이션 글 안에서는 «사회자»라는 말을 쓰지 않는다(11/30 결정 그대로) — 이 파일의 말은 빌더 화면 글이다 */
(function () {
  var ON = false;   /* [MC_MODE_ON] 켜기는 엔진 · 대본 글 · 링크가 들어온 뒤 */
  var NARR = '없음', MC = '지인 사회자', NAME_MAX = 20;
  function isMc(S) { return !!(S && S.mc === MC); }
  function modeOf(S) { return isMc(S) ? MC : (S && S.mc === NARR ? NARR : ''); }   /* '' = 안 고름 = 안내 목소리(지금 그대로) */
  function nameOf(S) { return String((S && S.mcName) || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, NAME_MAX); }
  var api = { ON: ON, NARR: NARR, MC: MC, NAME_MAX: NAME_MAX, isMc: isMc, modeOf: modeOf, nameOf: nameOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.ME_MC = api;
})();
