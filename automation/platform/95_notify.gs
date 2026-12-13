/**
 * 95_notify.gs — 카톡 알림톡 + SMS 발송 (솔라피 Solapi 연동)
 * ------------------------------------------------------------------
 * 여정의 각 시점에서 notifyKakao(event, code, extra)를 호출한다(훅 35곳).
 *
 * 발송 정책
 *  - 고객(customer): 알림톡(승인된 템플릿 코드가 있을 때) → 실패 시 SMS 자동 대체.
 *                    템플릿 코드가 없으면 알림톡은 안 나가고 이메일로만 대체된다(2026-06-29 부터 고객 문자 미사용 ·
 *                    그 사실은 처리이력·관리자 메일로 드러난다 — _nfTplSilent · TPL_SILENT).
 *  - 관리자(admin):  SMS/LMS (템플릿 승인 불필요 · ADMIN_PHONE으로).
 *                    [최소 발송 · 2026-06-11] 행동 게이트(need:true · 관리자가 처리해야 고객 진행이 풀리는 일)만 발송.
 *                    안내성(need:false)은 기본 생략 — 아침 브리핑 메일·관리자 페이지에서 확인.
 *  - 베스트에포트: 발송 실패가 본 흐름(계약·입금·결과물)을 절대 막지 않는다(내부 try/catch).
 *
 * ★ 설정은 전부 Script Properties (코드 수정·재배포 없이 변경 가능) ★
 *   NOTIFY_ENABLED    'true'면 실발송. 그 외(미설정 포함)는 로그만.
 *   SOLAPI_API_KEY    솔라피 콘솔 > API Key
 *   SOLAPI_API_SECRET 〃 API Secret
 *   SOLAPI_SENDER     사전 등록한 발신번호(숫자만, 예: 01012345678) — SMS 발신용
 *   SOLAPI_PF_ID      카카오 채널 연동 후 발급되는 pfId — 알림톡 발신프로필
 *   ADMIN_PHONE       관리자(디렉터) 휴대폰(숫자만)
 *   ADMIN_NOTIFY_INFO 'true'면 안내성(need:false) 관리자 알림도 발송. 기본(미설정)은 행동 게이트만.
 *   KAKAO_TEMPLATES   JSON 한 줄. 승인된 템플릿만 채우면 그 이벤트부터 알림톡 전환.
 *                     예: {"cust.consultConfirmed":"KA01TP아이디...","cust.contractArrived":"KA01TP..."}
 *
 * 템플릿 신청 문안: automation/알림톡_템플릿_신청문안.md (변수명까지 이 파일과 1:1)
 * 테스트: notifySetupCheck() → notifyTestAdminSms() → notifyTestCustomerByCode('개인코드')
 */

var NOTIFY = {
  LOG: true         // 훅 호출을 Logger에 기록(디버깅/검증용)
};

function _notifyEnabled() { _gsr_(); /* [GSR_GATE 2026-10-09] 공개 함수의 첫 줄 문 · 서버 길 · 예약 실행 · 관리자 · 소유자 안에서만 */
  try { return PropertiesService.getScriptProperties().getProperty('NOTIFY_ENABLED') === 'true'; }
  catch (e) { return false; }
}
// [관리자 알림 최소화] 안내성(need:false) 관리자 알림도 폰으로 받을지 — 기본 false(행동 게이트만)
function _adminInfoOn() { _gsr_();
  try { return PropertiesService.getScriptProperties().getProperty('ADMIN_NOTIFY_INFO') === 'true'; }
  catch (e) { return false; }
}

// 시점별 이벤트 — to: 수신자 / need: 행동게이트(true)인지 안내(false) / desc: 용도
var NOTIFY_EVENTS = {
  // ── 관리자: 직접 눌러야 다음 스텝(행동 게이트) ──
  // [2026-06-23] newSignup은 행동 게이트 아님 → need:false(폰 생략). 신청 직후 다음 차례는 고객(마이페이지에서 상담 슬롯 선택)이고,
  //   관리자 첫 행동(승인)은 고객이 슬롯을 고른 뒤 admin.slotPicked부터 발생. 신규 신청은 아침 브리핑·관리자 페이지 큐로 확인(ADMIN_NOTIFY_INFO='true'면 복구).
  'admin.newSignup':      { to: 'admin', need: false, desc: '신규 신청 접수(폰 생략 · 다음 행동=고객 슬롯 선택 · 관리자 게이트는 slotPicked부터)' },
  'admin.slotPicked':     { to: 'admin', need: true,  desc: '상담 슬롯 선택됨 — 승인 필요' },
  'admin.contractReq':    { to: 'admin', need: true,  desc: '계약서 요청됨 — 발송 필요' },
  'admin.depositSignal':  { to: 'admin', need: true,  desc: '계약금 입금신호 — 확인 필요' },
  'admin.midSignal':      { to: 'admin', need: true,  desc: '중도금 입금신호 — 확인 필요' },
  'admin.balanceSignal':  { to: 'admin', need: true,  desc: '잔금 입금신호 — 확인 필요' },
  'admin.holdRequest':    { to: 'admin', need: true,  desc: '예식일 임시고정 요청 — 승인/거절 필요' },
  'admin.changeRequest':  { to: 'admin', need: true,  desc: '예식일 변경 요청 — 슬롯 확인 후 적용/거절 필요' },
  // ── 관리자: 권장(업무 착수 신호) — need:false는 기본 폰 발송 안 함(아침 브리핑 메일·관리자 페이지로 확인 · ADMIN_NOTIFY_INFO='true'로 복구) ──
  'admin.fittingSigned':  { to: 'admin', need: true,  desc: '시착 동의 서명 완료 · 상담완료 처리(2026-06-23 켬)' },
  'admin.contractSigned': { to: 'admin', need: false, desc: '계약 서명 완료' },
  'admin.resultPicked':   { to: 'admin', need: true,  desc: '결과물(보정본) 선택됨 · 작업 착수(2026-06-23 켬)' },
  'admin.extraSignal':    { to: 'admin', need: true,  desc: '추가보정 입금신호 — 확인 필요' },
  'admin.cancelRefund':   { to: 'admin', need: true,  desc: '예약 취소 — 환불 송금 필요' },
  'admin.diningConsult':  { to: 'admin', need: false, desc: '다이닝 장소 미정으로 완료 — 디렉터 추천·예약 도움 필요' },
  'admin.finalConfirm':   { to: 'admin', need: true,  desc: '예식 최종 확정 제출(인원·음료·특이사항) — 당일 준비 반영 · 스탠딩 추가요금이 있으면 잔금 합산' },
  'admin.refundAcct':     { to: 'admin', need: true,  desc: '환불 계좌 입력됨 — 송금 처리 필요' },
  'admin.dailyBrief':     { to: 'admin', need: false, desc: '아침 운영 브리핑(오늘 상담·처리할 일 요약)' },
  // ── 고객: 행동 필요 ──
  'cust.consultConfirmed':{ to: 'customer', need: false, desc: '상담 확정' },
  'cust.timeProposed':    { to: 'customer', need: true,  desc: '상담 시간 변경 제안 — 수락 필요' },
  'cust.fittingRequest':  { to: 'customer', need: true,  desc: '시착 동의 요청 — 서명 필요' },
  'cust.contractArrived': { to: 'customer', need: true,  desc: '계약서 도착 — 72시간 내 서명' },
  'cust.balanceDue':      { to: 'customer', need: true,  desc: '잔금 안내(기한 도래) — 입금' },
  'cust.videoDue':        { to: 'customer', need: true,  desc: '식전 · 식중 영상 확정 기한 안내(예식 14일 · 7일 전) — [MID_VIDEO_1106] 89_prevideo sendVideoDueNotices' },
  'cust.balancePre':      { to: 'customer', need: false, desc: '잔금 사전 안내(기한 전 리마인드)' },
  'cust.midDue':          { to: 'customer', need: true,  desc: '중도금 안내(기한 도래) — 입금' },
  'cust.midPre':          { to: 'customer', need: false, desc: '중도금 사전 안내(기한 전 리마인드)' },
  'cust.resultDelivered': { to: 'customer', need: true,  desc: '결과물 전달 — 다운로드' },
  'cust.resultOriginal':  { to: 'customer', need: true,  desc: '원본 도착 — 보정 컷 선택 요청 · RESULT_NOTIFY_STEPS' },
  'cust.resultRetouch':   { to: 'customer', need: true,  desc: '보정본 도착 — 확인(컨펌) 요청 · RESULT_NOTIFY_STEPS' },
  'cust.consultDone':     { to: 'customer', need: true,  desc: '상담 완료 · 마이페이지에서 계약 진행 요청(예식일·정보 입력) · 카톡(못 가면 메일 · KAKAO_FIRST)' },
  'cust.depositToProduction':{ to: 'customer', need: true, desc: '계약금 입금 확인 + 다음 단계 안내(시그=제작 정보 입력 / 스냅=촬영 준비) · 2026-06-23 신규' },
  /* ★[CANCEL_T26_1130] 관리자 상담 · 촬영 취소 안내(T26 «상담 취소» · 3-0 검수 신청 yB21CVvJ7F) — 승인 전엔 off · 승인 뒤 off 를 떼는 PR 에서 관리 화면 취소 창 줄도 «카톡이 자동으로 가요»로 */
  'cust.consultCanceled': { to: 'customer', need: false, off: true, desc: '상담 · 촬영 예약 취소(관리자) — T26 · 승인 전 꺼 둠' },
  'cust.refundAcctReq':   { to: 'customer', need: true,  desc: '취소됨 · 환불 계좌 입력 요청(강제취소 등 계좌 미입력·수령분 있음 시 1회) · REFUND_ACCT_REQ' },
  // ── 고객: 안내성 — off:true는 발송 안 함(2026-06-12 사용자 결정: '없으면 진행 막히는 알림'만 유지 · 줄 지우면 즉시 복구) ──
  'cust.paymentConfirmed':{ to: 'customer', need: false, off: true, desc: '입금 확인됨' },
  'cust.cashReceiptIssued':{ to: 'customer', need: false, off: true, desc: '현금영수증 발행됨' },
  'cust.holdGranted':     { to: 'customer', need: false, off: true, desc: '예식일 임시고정 승인됨' },
  /* ★[CPN_NOTIFY 2026-08-18 쿠폰 연동 점검] 커피쿠폰 바코드가 떴다는 안내.
     지금은 «준비되면 위쪽에 바코드가 떠요»라고만 말해 두고 끝난다 — 두 분이 마이페이지를 다시
     열어보지 않으면 받은 줄을 모른다. 이 이벤트가 그 문장을 완성한다.
     ★2026-08-18 사용자 «추천대로» 로 켰다. 다른 확인/축하류(paymentConfirmed·cashReceiptIssued·
       holdGranted)는 여전히 off 인데 이것만 켜는 이유가 있다 — 저 셋은 **고객이 이미 아는 사실**의
       확인이지만(입금했으니 확인될 것을 안다), 이건 **모르면 영영 못 받는** 안내다.
       화면이 «준비되면 위쪽에 바코드가 떠요»라고만 말해 두고 끝나서, 다시 열어보지 않으면 받은 줄을 모른다.
       ★알림톡 템플릿이 아직 없으면 같은 내용이 고객 이메일로 나간다 → 승인되면 T19 로 매핑(2026-09-25 신청). */
  'cust.couponIssued':    { to: 'customer', need: false, desc: '커피쿠폰 발급됨 · 마이페이지에 바코드 표시(CPN_NOTIFY · 2026-08-18 사용자 «추천대로» 켬)' },
  'cust.changeConfirmed': { to: 'customer', need: false, desc: '예식일 변경 적용됨(2026-06-23 켬 · 요청 결과 통보)' },
  'cust.changeDeclined':  { to: 'customer', need: true,  desc: '예식일 변경 거절됨 — 재조율 필요' },
  'cust.holdExpiring':    { to: 'customer', need: true,  desc: '임시고정 만료 임박(D-3) — 상담/연장 안내' },
  'cust.holdReleased':    { to: 'customer', need: false, off: true, desc: '예식일 임시고정 해제됨' },
  'cust.consultDayBefore':{ to: 'customer', need: false, desc: '상담 하루 전 안내' },
  /* ★[EVE_T25_1130 2026-11-30 부장 J-1129-151 · 솔라피 T25 «내일 예식» 15:04 승인] 예식 하루 전 18시(70_journey sendEveReminders) · 같은 예식에 한 번.
     ★스위치 — off:true 인 동안은 sendEveReminders 가 아무것도 보내지 않고 기록도 남기지 않는다. 준비 체크(마이페이지 PREPCHK_ON)를 켜는 날 함께 off 를 뗀다 */
  'cust.eveReminder':     { to: 'customer', need: false, off: false, desc: '내일 예식 안내(예식 하루 전 18시 · 도착 시각 · 남은 챙길 것) — T25 · ★[PREPCHK_T24_1204] 준비 체크 켜는 날(12/4) off 뗌' },
  /* ★[PREPCHK_T24_1204 2026-12-04 부장 J-1129-151 · 솔라피 T24 «준비 체크» 12/1 승인] 예식 14일 · 3일 전(70_journey sendPrepChecks · 11시) · 남은 것이 있을 때만 · 회차마다 한 번 */
  'cust.prepCheck':       { to: 'customer', need: false, off: false, desc: '준비 체크 안내(예식 14일 · 3일 전 · 남은 것 목록) — T24' },
  'cust.archiveExpiring': { to: 'customer', need: true,  off: true, desc: '결과물 보관 만료 임박 · 다운로드 안내(2026-06-23 카톡 끔 · 메일로만 = sendArchiveExpiryNotices가 메일 발송)' }
};

/**
 * 알림 훅 — 여정 각 시점에서 호출. 절대 throw 하지 않음(본 흐름 보호).
 * @param {string} event  NOTIFY_EVENTS 키
 * @param {string} code   고객 개인코드(고객 알림 시 수신번호 조회용 · 관리자 알림 시 참고)
 * @param {Object=} extra 부가정보(금액·D-day·이름 등) — 문구 변수용
 */
function notifyKakao(event, code, extra) { _gsr_();
  // [NOTIFY_SENT_RET 2026-07-25] 발송 결과 반환 — true(발송)·'held'(야간 보류=아침 발송 예정)·'off'(전역 발송 OFF=의도된 미발송)·false(미발송).
  //   기존 호출부는 반환값을 안 쓰므로 호환 유지. admin.gs 결과물 전달의 '알림 이중 실패 감지'가 사용('held'·'off'는 실패로 안 침).
  try {
    var meta = NOTIFY_EVENTS[event];
    if (!meta) { if (NOTIFY.LOG) Logger.log('[notifyKakao] ⚠️ 미등록 이벤트: ' + event); return false; }
    if (meta.off) { if (NOTIFY.LOG) Logger.log('[notifyKakao] 발송 안 함(off · 2026-06-12 사용자 결정): ' + event); return false; }
    if (NOTIFY.LOG) {
      Logger.log('[notifyKakao] ' + event + ' → ' + meta.to + (meta.need ? '(행동필요)' : '(안내)')
        + ' · ' + (code || '-') + (extra ? (' · ' + _safeJson(extra)) : ''));
    }
    if (!_notifyEnabled()) return 'off';   // 발송 OFF(테스트 모드 등 의도된 미발송) — 실패로 치지 않게 'off' 반환 · 로그만 남기고 종료
    var _sentRet = _kakaoSend_(meta.to, event, code, extra);
    try { _nfMaybeBalanceCheck(); } catch (e) {}   // 발송 활동 시 시간당 1회 잔액 점검 → 0 되기 전 빠른 경고
    return _sentRet;
  } catch (e) {
    try { Logger.log('[notifyKakao] 예외(무시): ' + (e && e.message)); } catch (_) {}
    return false;
  }
}

// ============================ 발송부 (솔라피) ============================

function _nfProps_() { /* [B19_LOCK 2026-10-09] 열쇠가 든 설정 · 서버 코드 안에서만(이름 끝 _) */
  var p = PropertiesService.getScriptProperties();
  var tpls = {};
  try { tpls = JSON.parse(p.getProperty('KAKAO_TEMPLATES') || '{}'); } catch (e) { tpls = {}; }
  return {
    key: String(p.getProperty('SOLAPI_API_KEY') || '').trim(),
    secret: String(p.getProperty('SOLAPI_API_SECRET') || '').trim(),
    sender: String(p.getProperty('SOLAPI_SENDER') || '').replace(/[^0-9]/g, ''),
    pfId: String(p.getProperty('SOLAPI_PF_ID') || '').trim(),
    adminPhone: String(p.getProperty('ADMIN_PHONE') || '').replace(/[^0-9]/g, ''),
    templates: tpls
  };
}

/**
 * 실제 발송 — admin=메일 / customer=알림톡(템플릿 있으면) → 못 보내면 까닭과 상관없이 고객 메일로 대체(KAKAO_FAIL_MAIL).
 * notifyKakao의 try 안에서만 호출되므로 여기서 예외가 나도 본 흐름은 안전.
 * opts.skipHold=true 면 야간 보류를 건너뛰고 즉시 발송(아침 플러시·테스트용).
 */
function _kakaoSend_(to, event, code, extra, opts) {
  // [NOTIFY_SENT_RET 2026-07-25] 반환: true(발송 시도 성공)·'held'(야간 보류)·false(미발송). 기존 호출부 반환 미사용(호환).
  var cfg = _nfProps_();
  /* ★★[ADMIN_MAIL_UNCHAINED 2026-08-21 알림 전수점검에서 잡음] 솔라피 설정 검사를 **고객 분기로 내렸다.**
     종전엔 이 검사가 관리자 분기보다 «앞»에 있었다. 그런데 관리자 알림은 2026-06-29 에 **메일 전용**으로
     바뀌어 솔라피를 한 번도 쓰지 않는다 — 그런데도 SOLAPI_SENDER 에 오타 하나만 나면
     입금신호·계약서요청·환불송금·슬롯승인 같은 **행동 게이트 알림이 통째로 무음**이 됐다.
     고객은 기다리는데 관리자는 큐를 보러 갈 이유조차 모르는 상태 — 알려주는 장치도 없었다.
     ★관리자 메일은 솔라피와 무관하다. 이 검사를 다시 위로 올리지 말 것. */
  if (to === 'admin') {
    // [관리자 알림 최소화 · 2026-06-11] 행동 게이트(need:true)만 알림 — 관리자가 페이지에서 처리해야
    // 고객 진행이 풀리는 일만. 안내성(서명완료·보정본선택·다이닝·브리핑 등)은 아침보고·관리자 페이지로 충분.
    // [메일 전용 전환 · 2026-06-29] 문자비 0 — 관리자 알림은 SMS 대신 메일로(운영자 개인메일 cc). 이 메일에 폰 알람을 걸면 즉시 확인.
    var meta = NOTIFY_EVENTS[event] || {};
    if (meta.need !== true && !_adminInfoOn()) { Logger.log('[notify] 관리자 안내성 알림 생략(need:false): ' + event); return false; }
    if (typeof _nfAdminLineEmail === 'function') { _nfAdminLineEmail(_nfAdminText(event, code, extra), _nfPayConfirmAction_(event, code, extra)); return true; }
    return false;
  }
  /* ★★[KAKAO_FAIL_MAIL 2026-09-25 사장님 «알림톡이 어떤 이유로 불발나면 이메일로 가게 해놨는데 잘 되어 있는 거지?»] 되돌리지 말 것.
     까닭마다 실제 코드로 돌려 보니 넷이 어긋났다 — ①솔라피 설정(키·발신번호) 누락 ②연락처 형식 이상은
     고객 메일까지 건너뛰었고 ③접수 뒤 «전달 실패» 리포트가 목록 밖 코드면 메일을 안 보냈다(handleSolapiReport)
     ④밤에 보류됐다가 아침에 보낼 때 알림톡이 안 나가면, 메일을 보내 놓고도 «실패»로 쳐서 사흘 동안 같은 메일을 또 보냈다.
     → 까닭과 상관없이 알림톡이 안 나가면 고객 메일로 대신 보내고, 메일이 나갔으면 'mail' 을 돌려준다
       (아침 재시도는 false 일 때만 · 고객에게 아무것도 안 닿았을 때만 다시 한다). 관리자에게는 까닭별로 하루 한 통. */
  var _kfMark = '[KAKAO_FAIL_MAIL]';
  /* ★[T24_DDAY_GUARD_1204 부장 · 대표님 폰 시험 «(예식 D--8)»] T24 #{디데이}는 1 이상 정수만 — 예식이 지났거나(0 · 음수) 비었으면
     어느 길(정기 · 시험 · 밤 보류 뒤 아침)로 와도 보내지 않는다(마지막 문 · 보류 큐에도 넣지 않는다) · 관리자에게 한 줄 */
  if (event === 'cust.prepCheck') {
    var _t24d = (extra || {}).dday, _t24s = String(_t24d == null ? '' : _t24d).trim();
    if (!/^[0-9]+$/.test(_t24s) || +_t24s < 1) {
      Logger.log('[notify] T24 디데이 값이 1 이상 정수가 아님(' + code + ' · ' + _t24s + ') — 발송 안 함');
      try { if (typeof _nfAdminLineEmail === 'function') _nfAdminLineEmail('T24 준비 체크 안내를 보내지 않았어요 · 디데이 값 «' + _t24s + '» (' + code + ') · 예식이 지났거나 예식일이 비어 있어요'); } catch (e) {}
      return false;
    }
  }
  var _noCfg = (!cfg.key || !cfg.secret || !cfg.sender);   // [ADMIN_MAIL_UNCHAINED] 고객 알림만 막는다 — 이제 막는 것은 알림톡뿐(메일은 간다)
  if (_noCfg) Logger.log('[notify] 설정 누락(SOLAPI_API_KEY/SECRET/SENDER) — 알림톡 생략 · 이메일로 대체');

  // [야간 보류] 고객 알림은 21시~익일 8시엔 보류 큐로 적재 → 아침 8시 트리거가 발송(정보성이라도 새벽 카톡 방지). 관리자 알림은 즉시.
  if (!(opts && opts.skipHold) && _nfIsNight()) { _nfHoldPush(event, code, extra); return 'held'; }

  // customer — 개인코드로 연락처·이름 조회
  var cust = null;
  try { cust = findCustomerByCode(String(code || '').trim()); } catch (e) {}
  if (!cust) { Logger.log('[notify] 고객 조회 실패: ' + code + ' — 발송 생략'); return false; }
  /* [PHONE_KR_NORM] 이미 시트에 들어간 82… 행도 여기서 살린다 — 아래 자를 통과시키려고
     모양을 «만드는» 것이 아니라, 같은 번호의 다른 표기를 같게 읽는 것이다(00_platform-config). */
  var phone = (typeof _phoneKR === 'function') ? _phoneKR(cust.get('연락처'))
                                              : String(cust.get('연락처') || '').replace(/[^0-9]/g, '');
  var _badPhone = !/^01[016789][0-9]{7,8}$/.test(phone);
  if (_badPhone) Logger.log('[notify] 연락처 형식 아님(' + code + ') — 알림톡 생략 · 이메일로 대체');
  var name = _nfCoupleName(cust);

  // 상품별 단어 — 스냅은 '상담'→'촬영', '예식'→'촬영' (확정·D-1·제안·잔금 문구가 두 상품 공용이라 단어만 분기)
  extra = extra || {};
  if (extra.snap == null) { try { extra.snap = (String(cust.get('상품타입') || '').trim() === '웨딩스냅'); } catch (e) { extra.snap = false; } }

  var m = _nfCustomerMsg(event, name, extra);   // { vars, text }
  if (!m) { Logger.log('[notify] 문구 미정의 이벤트: ' + event + ' — 발송 생략'); return false; }

  // [SMS 미사용 · 2026-06-29] 고객 알림은 카톡(알림톡) + 이메일만. SMS는 안 보냄 → 발신번호(개인번호) 화면 노출 0.
  //   알림톡에 disableSms:true → 카톡 실패해도 SMS 대체발송 안 함. from은 솔라피 식별용(고객 비노출).
  var tplId = String(cfg.templates[event] || '').trim();
  var sentKakao = false;
  if (!_noCfg && !_badPhone && tplId && cfg.pfId) {
    var msg = { to: phone, from: cfg.sender, text: m.text,
      kakaoOptions: { pfId: cfg.pfId, templateId: tplId, variables: m.vars, disableSms: true } };
    var sent = _solapiSend(cfg, msg, { code: String(code || '').trim(), event: event });
    sentKakao = (sent !== false);
  }
  // 이메일: 카톡을 못 보낸 경우(템플릿 미승인 → 솔라피 미발송 · 또는 전송 실패)에만 발송 = '실패 시에만'.
  //   카톡이 정상 발송되면 이메일은 보내지 않음(중복 없음). 요즘 거의 다 카톡을 써서 카톡으로 사실상 전원 도달.
  //   상담 확정은 확정 메일(sendConfirmEmail)이 켜져 있으면 이미 메일이 갔으니 제외(KAKAO_FIRST · 2026-09-25).
  var _mailed = false, _elsewhere = false;
  try {
    /* [KAKAO_FIRST 2026-09-25] 메일이 «따로» 나가는 알림은 이제 상담 확정 하나다 — 확정 메일(sendConfirmEmail)이 켜져 있을 때.
       그 메일에는 카톡에 없는 것(캘린더 추가 버튼 · 변경·환불 규정)이 있어 남겼다. 상담 완료·결과물 전달·임시고정 만료는
       카톡이 안 갈 때만 여기서 메일로 보낸다(종전엔 카톡과 메일이 늘 같이 갔다). */
    var emailedElsewhere = _nfEmailedElsewhere(event);   // [MAIL_ONCE] 결과를 받을 때(handleSolapiReport)도 같은 기준을 쓴다
    _elsewhere = emailedElsewhere;
    var custEmail = String(cust.get('이메일') || '').trim();
    if (custEmail && custEmail.indexOf('@') > 0 && !emailedElsewhere && !sentKakao) {
      _mailed = (_nfCustomerEmailFallback_(custEmail, name, event, m.text) === true);   // [KAKAO_FAIL_MAIL] 보냈다고 치지 말고 실제 결과로
    }
  } catch (e) {}
  /* ★★[TPL_SILENT 2026-09-25 사장님 「알림톡 나가지 않고 있어요 · 추적해서 문제점 찾아봐 · 직접 시뮬 돌려보고」]
     템플릿 ID 가 없으면(반려·미등록) 알림톡은 «시도조차» 하지 않고 이메일로만 대체된다 — 종전엔 로그 한 줄도 없었다.
     실제 코드로 시뮬레이션하니 켜진 고객 알림 19종 전부가 템플릿이 없을 때 관리자에게 아무 말이 없었고,
     고객 이메일까지 비어 있으면 고객도 관리자도 아무것도 받지 못했다(CONTACT_SILENT 와 같은 모양의 조용한 실패).
     ★신청 문서(automation/알림톡_템플릿_신청문안.md) 마지막 기록으로는 19종 중 승인이 6묶음뿐이다 — 흔한 경우다.
     → 고객 상세 처리이력에 한 줄 + 관리자 메일(하루 한 통 · 고객이 아무것도 못 받았으면 그 고객 기준 하루 한 통). */
  var _how = _elsewhere ? '메일은 관리자 처리에서 따로 발송' : (_mailed ? '이메일로 대체' : '이메일도 없어 아무것도 못 받음');
  if (_badPhone) {
    var _csMark = '[CONTACT_SILENT]';   // 배포 점검 표식 — 지우지 말 것(99_deployCheck 가 이 줄을 읽는다)
    /* ★★[CONTACT_SILENT 2026-09-21 사장님 지적에서 드러났다] 종전엔 Logger 한 줄만 남기고 조용히 끝냈다 · 되돌리지 말 것.
       로그는 «보는 사람이 있을 때만» 알림이다. 실제로는 아무도 안 봤고, 연락처가 `821-0000-0000`(PHONE_REDACT_1204 · 실제 번호는 뺐다)
       (+82 10 을 잘못 붙인 값)로 들어간 고객의 알림톡이 전부 생략되고 있었는데 관리자는 몰랐다.
       게다가 그때는 관리자가 연락처를 «고칠 길»도 없었다(admin.gs 의 CONTACT_FIX 에서 만들었다 · ★대괄호로 쓰지 말 것 — 아래 참고).
       → 관리자 메일로 한 번 알린다. 그래야 고칠 수 있다.
       ★하루 한 번으로 묶는다 — 한 고객에게 알림이 여러 번 나가는 날 메일이 쏟아지면
         그건 다시 «아무도 안 보는 알림»이 된다(알림 피로는 침묵과 같은 결과를 낸다).
       ★다른 파일의 표식을 인용할 때 대괄호를 쓰지 않는다 — deploycheck-coverage 는
         `[이름` 을 «이 파일이 그 표식을 갖고 있다»로 읽어, 목록에 없는 짝으로 빨개진다
         (2026-09-21 실측: 이 주석 한 줄 때문에 95_notify|CONTACT_FIX 를 요구했다). */
    /* ★2026-09-25 부터 고객 메일은 위에서 먼저 보낸다(KAKAO_FAIL_MAIL) — 번호가 틀려 못 보내는 것은 알림톡뿐이다.
       관리자 메일에는 고객이 무엇을 받았는지(메일로 대체 / 아무것도 못 받음)를 함께 적는다. */
    try { if (code && typeof _recordHandler === 'function') _recordHandler(code, '[알림] ' + event + ' 알림톡 생략(연락처 형식 이상) · ' + _how); } catch (_r) {}
    try {
      var _sk = 'NF_BADPHONE_' + code + '_' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd');
      var _sp = PropertiesService.getScriptProperties();
      if (!_sp.getProperty(_sk)) {
        _sp.setProperty(_sk, '1');
        _nfAdminLineEmail('알림 못 보냄 — 연락처 형식 이상: ' + code + ' (' + phone + ') · 고객: ' + _how + ' · 관리자 화면에서 연락처를 정정해 주세요');
      }
    } catch (_e) {}
    return (_mailed || _elsewhere) ? 'mail' : false;
  }
  if (_noCfg) {
    try { if (code && typeof _recordHandler === 'function') _recordHandler(code, '[알림] ' + event + ' 알림톡 생략(솔라피 설정 누락) · ' + _how); } catch (_r) {}
    try {
      var _nk = 'NF_NOCFG_' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd');
      var _np = PropertiesService.getScriptProperties();
      if (!_np.getProperty(_nk)) {
        _np.setProperty(_nk, '1');
        _nfAdminLineEmail('알림톡 못 보냄 — 솔라피 설정(SOLAPI_API_KEY·SECRET·SENDER) 누락 · 고객 알림은 이메일로만 나갑니다 · 95_notify 파일의 notifySetupCheck 로 확인해 주세요');
      }
    } catch (_e) {}
    return (_mailed || _elsewhere) ? 'mail' : false;
  }
  var _tsMark = '[TPL_SILENT]';
  if (!(tplId && cfg.pfId)) _nfTplSilent(event, String(code || '').trim(), (_mailed || _elsewhere), !cfg.pfId, _elsewhere);
  /* [NOTIFY_SENT_RET] true=알림톡 · 'mail'=알림톡은 못 보냈고 고객 메일이 대신 나감(KAKAO_FAIL_MAIL) · false=아무것도 안 닿음.
     아침 재시도(flushHeldNotifies)는 false 만 다시 보낸다 — 'mail' 을 false 로 돌려주면 같은 메일이 사흘 동안 또 나간다. */
  return sentKakao ? true : ((_mailed || _elsewhere) ? 'mail' : false);
}

// 솔라피 v4 단건 발송 — HMAC-SHA256 인증.
//   실패는 고객 처리이력에 '[알림] … 발송 실패'로 남겨 상세에서 보이게(잔액 부족·번호 오류를 운영자가 알 수 있게).
//   성공 이력 전체는 솔라피 콘솔 > 메시지 로그에서 조회.
function _solapiSend(cfg, message, ctx) { _gsr_();
  try {
    var date = new Date().toISOString();
    var salt = Utilities.getUuid().replace(/-/g, '');
    var sigBytes = Utilities.computeHmacSha256Signature(date + salt, cfg.secret);
    var signature = sigBytes.map(function (b) { return ('0' + (b & 0xFF).toString(16)).slice(-2); }).join('');
    var resp = UrlFetchApp.fetch('https://api.solapi.com/messages/v4/send', {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'HMAC-SHA256 apiKey=' + cfg.key + ', date=' + date + ', salt=' + salt + ', signature=' + signature },
      payload: JSON.stringify({ message: message }),
      muteHttpExceptions: true
    });
    var codeN = resp.getResponseCode();
    if (codeN >= 200 && codeN < 300) {
      Logger.log('[notify] 발송 OK → ' + message.to + (message.kakaoOptions ? ' (알림톡)' : ' (SMS)'));
      try { _solapiLogSend(message); } catch (e) {}   // 발송 건수 집계용(관리자 💰 문자비)
      try { if (ctx && ctx.code) _nfTrackSend(resp, ctx, message); } catch (e) {}   // 전달결과 웹훅 매칭용 messageId↔code 기록(고객 알림톡)
      return true;
    }
    Logger.log('[notify] 발송 실패 HTTP ' + codeN + ' · ' + String(resp.getContentText()).slice(0, 300));
    _notifyFailMark(ctx, 'HTTP ' + codeN);
    return false;
  } catch (e) {
    Logger.log('[notify] 발송 예외: ' + (e && e.message));
    _notifyFailMark(ctx, (e && e.message) || '예외');
    return false;
  }
}

/* [TPL_SILENT] 템플릿이 없어 카톡을 «시도하지 않은» 알림을 드러낸다. 실패(_notifyFailMark)와 따로 둔다 —
   저쪽은 «보냈는데 거절됐다»이고 이쪽은 «보낼 수단이 없었다»라 고치는 곳이 다르다(솔라피 잔액 vs 템플릿 승인).
   ★메일은 하루 한 통으로 묶는다 — 템플릿이 여럿 빠져 있으면 하루에도 수십 번 걸린다. 쏟아지면 아무도 안 본다.
   ★단, 고객이 «아무것도» 못 받은 경우는 그 고객 기준으로 따로 알린다 — 그 두 분은 지금 소식이 끊긴 상태다. */
function _nfTplSilent(event, code, reached, noPf, elsewhere) { _gsr_();
  try {
    var _tsMark = '[TPL_SILENT]';
    var why = noPf ? '카카오 채널(SOLAPI_PF_ID) 미설정' : '알림톡 템플릿 미등록';
    var how = elsewhere ? '메일은 관리자 처리에서 따로 발송' : (reached ? '이메일로 대체' : '이메일도 없어 아무것도 못 받음');
    if (code && typeof _recordHandler === 'function') _recordHandler(code, '[알림] ' + event + ' 카톡 못 보냄(' + why + ') · ' + how);
    var p = PropertiesService.getScriptProperties(), d = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd');
    var k = reached ? ('NF_NOTPL_' + d) : ('NF_NOTPL_NONE_' + code + '_' + d);
    if (p.getProperty(k)) return;
    p.setProperty(k, '1');
    _nfAdminLineEmail('알림톡 못 보냄 — ' + why + ' · ' + event + (code ? (' · ' + code) : '') + ' · ' + how
      + (reached ? ' (오늘 첫 건 · 나머지는 고객 상세 처리이력에)' : ' · ★이 고객은 소식을 하나도 못 받았어요')
      + ' · 95_notify 파일의 notifySetupCheck 로 빠진 템플릿을 확인해 주세요');
  } catch (e) {}
}

// 고객 알림 실패 → 처리이력 기록 + 일별 실패 카운터(아침 브리핑 집계용). 베스트에포트 · 본 흐름 절대 불간섭.
function _notifyFailMark(ctx, why) { _gsr_();
  try {
    if (ctx && ctx.code && typeof _recordHandler === 'function') {
      _recordHandler(ctx.code, '[알림] ' + (ctx.event || '') + ' 발송 실패 · ' + String(why || '').slice(0, 80));
    }
  } catch (e) {}
  try {
    var p = PropertiesService.getScriptProperties();
    var k = 'NOTIFY_FAIL_' + _kstYmd(new Date());
    p.setProperty(k, String((Number(p.getProperty(k)) || 0) + 1));
    // 그날 첫 실패면 관리자에게 GAS 메일 1통(솔라피 안 거침). 나머지 실패는 아침 브리핑에 집계.
    var mk = 'NOTIFY_FAILMAIL_' + _kstYmd(new Date());
    if (!p.getProperty(mk)) {
      p.setProperty(mk, '1');
      _nfAdminEmail('[Moment Edit] 고객 알림 발송 실패 감지',
        '오늘 고객 알림 발송 실패가 감지됐어요.<br>'
        + '항목: ' + ((ctx && ctx.event) || '-') + (ctx && ctx.code ? (' · ' + ctx.code) : '') + '<br>'
        + '사유: ' + String(why || '').slice(0, 120) + '<br>'
        + '솔라피 잔액·발신번호·수신번호를 확인해 주세요. 이후 실패 건수는 내일 아침 브리핑에 집계됩니다.');
    }
  } catch (e2) {}
}

// 어제 알림 실패 건수(아침 브리핑용) — 읽는 김에 7일 지난 카운터 키 정리
function notifyFailYesterday() { _gsr_();
  try {
    var p = PropertiesService.getScriptProperties();
    var yd = _shiftYmd(_kstYmd(new Date()), -1);
    var n = Number(p.getProperty('NOTIFY_FAIL_' + yd)) || 0;
    var all = p.getProperties();
    for (var k in all) {
      if (k.indexOf('NOTIFY_FAIL_') === 0) {
        var d = k.slice('NOTIFY_FAIL_'.length);
        if (_shiftYmd(d, 7) < _kstYmd(new Date())) p.deleteProperty(k);
      } else if (k.indexOf('NF_NOTPL_') === 0 || k.indexOf('NF_BADPHONE_') === 0 || k.indexOf('NF_NOCFG_') === 0) {   // [TPL_SILENT] 하루 한 번 표식(끝 8자리=날짜)
        var t8 = k.slice(-8);
        if (/^\d{8}$/.test(t8) && _shiftYmd(t8.slice(0, 4) + '-' + t8.slice(4, 6) + '-' + t8.slice(6, 8), 7) < _kstYmd(new Date())) p.deleteProperty(k);
      }
    }
    return n;
  } catch (e) { return 0; }
}

// ============================ 야간 보류 ============================
// 21:00~익일 07:59(KST) 사이의 고객 알림은 보류 큐(Script Property JSON)에 쌓고, 아침 8시 트리거가 발송.
function _nfIsNight() { _gsr_();
  var h = Number(Utilities.formatDate(new Date(), 'Asia/Seoul', 'H'));
  return h >= 21 || h < 8;
}
function _nfHoldPush(event, code, extra) { _gsr_();
  var lock = null;
  try { lock = LockService.getScriptLock(); lock.waitLock(5000); } catch (e) { lock = null; }
  try {
    var p = PropertiesService.getScriptProperties();
    var arr = [];
    try { arr = JSON.parse(p.getProperty('NOTIFY_HOLD') || '[]'); } catch (e) { arr = []; }
    if (arr.length >= 200) { Logger.log('[notify] 보류 큐 초과 — 폐기: ' + event); return; }
    arr.push({ e: event, c: String(code || ''), x: extra || null, at: fmtKST(new Date()) });
    p.setProperty('NOTIFY_HOLD', JSON.stringify(arr));
    Logger.log('[notify] 야간 보류 적재(아침 8시 발송): ' + event + ' · ' + code);
  } catch (e2) {
    Logger.log('[notify] 보류 적재 실패: ' + (e2 && e2.message));
  } finally { try { if (lock) lock.releaseLock(); } catch (e3) {} }
}
/* ★★[HOLD_DROP_ON_ROLLBACK 2026-09-25 사장님 「전에 진행중이던 계정은 취소처리했는데 이 부분에서 누락됐나?」]
   맞다. 종전엔 NOTIFY_HOLD 를 «적재»와 «발송» 두 곳에서만 건드렸고, 취소·되돌리기는 이 큐를
   전혀 몰랐다. 그래서 이런 일이 실제로 났다(2026-09-24 메일):
     ①테스트 고객 TD7CGH 로 단계를 밟는 동안 야간 알림 5건이 큐에 쌓였다
      (cust.fittingRequest x2 · consultDone · contractArrived · depositToProduction)
     ②그 고객을 취소 처리 → 연락처·행 데이터가 정리됨
     ③매일 아침 8시 재시도 → _kakaoSend 가 «고객 조회 실패»/«연락처 형식 아님»으로 false
     ④사흘째 3회 실패로 버려지며 관리자에게 「큐에서 내렸습니다」 메일 1통
   취소한 고객에게 보낼 알림이 사흘 동안 살아 있었던 것이고, 관리자는 영문 모를 메일을 받았다.
   ★이제 되돌리기가 그 고객의 대기 알림을 함께 내린다. 비운 건수를 돌려줘 처리이력에 남긴다. */
function _nfHoldDrop(code) { _requireAdmin();
  // [HOLD_DROP_ON_ROLLBACK] 되돌린 고객의 대기 알림만 큐에서 내린다 — 표식은 반드시 «함수 본문 안»에(FILE_COVER)
  var c = String(code || '').trim();
  if (!c) return 0;
  var lock = null, n = 0;
  try { lock = LockService.getScriptLock(); lock.waitLock(15000); } catch (e) { lock = null; }
  try {
    var p = PropertiesService.getScriptProperties(), arr = [];
    try { arr = JSON.parse(p.getProperty('NOTIFY_HOLD') || '[]'); } catch (e2) { arr = []; }
    if (!arr.length) return 0;
    var left = arr.filter(function (x) { return String(x && x.c || '').trim() !== c; });
    n = arr.length - left.length;
    if (n) { p.setProperty('NOTIFY_HOLD', JSON.stringify(left)); Logger.log('[notify] 되돌리기로 보류 알림 ' + n + '건 내림 · ' + c); }
  } catch (e3) { Logger.log('[notify] 보류 큐 정리 실패: ' + (e3 && e3.message)); }
  finally { try { if (lock) lock.releaseLock(); } catch (e4) {} }
  return n;
}
// [트리거·매일 8시] 보류 알림 발송 — 큐를 비우고 순차 발송(개별 실패는 _notifyFailMark가 기록, 재적재 없음)
function flushHeldNotifies() { _trigIn_(arguments[0]);
  // [버그수정 2026-06-28] OFF면 큐를 비우지 말고 그대로 유지 — 예전엔 큐를 먼저 지우고 OFF면 폐기라
  //   발송 OFF 상태로 아침이 오면 밤사이 보류된 고객 알림이 영구 소실됐다. 다시 켜지면 그때 발송.
  if (!_notifyEnabled()) { Logger.log('flushHeldNotifies: NOTIFY_ENABLED OFF — 보류 큐 유지(미발송)'); return; }
  var lock = null, arr = [];
  try { lock = LockService.getScriptLock(); lock.waitLock(15000); } catch (e) { lock = null; }
  /* ★★[HOLD_NO_LOSS 2026-08-22 알림 전수점검] 큐를 **보내고 나서** 지운다.
     종전엔 큐를 먼저 지우고(deleteProperty) 그 다음 루프에서 보냈다 — 실행이 중간에 끊기면
     (6분 한도 · Gmail 쿼터 · 예외) 남은 건이 **메모리와 함께 영구 소실**됐다. 아무 기록도 안 남는다.
     여기에 «보내기 전에 이미 발송함 플래그를 찍는» 리마인더 구조가 겹치면(70_journey 1495)
     잔금·중도금 안내가 영영 안 나가고 그 사실조차 모른다.
     ★고친 방식: 한 건 보낼 때마다 **남은 것을 다시 저장**한다. 중간에 죽어도 남은 건은 큐에 있다.
     ★실패한 건은 큐에 남긴다(재적재) — 다음 8시에 다시 시도한다. 다만 무한 반복을 막으려
       시도 횟수(n)를 세어 3회를 넘으면 관리자에게 알리고 버린다.
     ★큐를 먼저 지우는 형태로 되돌리지 말 것. */
  try {
    var p = PropertiesService.getScriptProperties();
    try { arr = JSON.parse(p.getProperty('NOTIFY_HOLD') || '[]'); } catch (e) { arr = []; }
  } finally { try { if (lock) lock.releaseLock(); } catch (e2) {} }
  if (!arr.length) { Logger.log('flushHeldNotifies: 보류 0건'); return; }

  var _props = PropertiesService.getScriptProperties();
  var _left = arr.slice(), _sent = 0, _fail = 0, _drop = [];
  var _save = function () { try { _props.setProperty('NOTIFY_HOLD', JSON.stringify(_left)); } catch (e) {} };
  for (var i = 0; i < arr.length; i++) {
    var it = arr[i], okSend = false;
    try { okSend = (_kakaoSend_('customer', it.e, it.c, it.x, { skipHold: true }) !== false); } catch (e) { okSend = false; }
    _left = _left.filter(function (x) { return x !== it; });     // 성공이든 실패든 이번 회차 목록에서는 뺀다
    if (okSend) { _sent++; }
    else {
      it.n = (Number(it.n) || 0) + 1;                            // 시도 횟수 누적
      if (it.n >= 3) { _drop.push(it); }                         // 세 번 실패하면 큐에서 내리고 사람에게 알린다
      else { _left.push(it); _fail++; }                          // 아니면 다시 큐에 — 다음 아침에 재시도
    }
    _save();                                                     // ★매 건마다 저장 — 중간에 죽어도 남은 것이 살아 있다
  }
  if (_drop.length) {
    try {
      if (typeof _nfAdminLineEmail === 'function') {
        _nfAdminLineEmail('밤사이 보류 알림 ' + _drop.length + '건이 세 번 시도해도 실패해 큐에서 내렸습니다 · '
          + _drop.map(function (d) { return (d.c || '?') + '/' + (d.e || '?'); }).join(', '));
      }
    } catch (e) {}
  }
  Logger.log('flushHeldNotifies: 발송 ' + _sent + ' · 재시도 대기 ' + _fail + ' · 포기 ' + _drop.length);
}

// ============================ 문구 빌더 ============================
// 알림톡 변수(vars)는 automation/알림톡_템플릿_신청문안.md 의 #{변수명}과 1:1.
// text는 알림톡을 못 보냈을 때 나가는 대체 메일 본문(자유 문구 · 끝 주소는 메일에서 버튼으로 옮겨진다). 고객 문자는 2026-06-29 부터 안 쓴다.

function _nfCoupleName(cust) { _gsr_();
  var g = String(cust.get('신랑이름') || '').trim(), b = String(cust.get('신부이름') || '').trim();
  return (g && b) ? (g + '·' + b) : (g || b || '고객');
}
function _nfDate(ymd) { _gsr_();   // '2026-06-17' → '2026년 6월 17일'
  var m = String(ymd || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? (m[1] + '년 ' + Number(m[2]) + '월 ' + Number(m[3]) + '일') : String(ymd || '');
}
function _nfWon(n) { _gsr_();
  var v = _wonNum(n);   // 숫자만 추출 · 시트 문자 금액('300,000원'·'₩3.5M')도 흡수(고객 문자 'NaN원' 방지). _wonNum: 70_journey
  if (!isFinite(v)) v = 0;
  return v.toLocaleString ? v.toLocaleString('ko-KR') : String(v);
}
// 디데이 표기 방어 — 정상 0 이상 정수만 'D-N', 그 외(음수=예식일 과거 오입력 · null · NaN)는 '예정'. (고객 문자 'D--3'·'D-NaN' 방지)
function _nfDday(d) { _gsr_(); return (typeof d === 'number' && isFinite(d) && d >= 0) ? ('D-' + d) : '예정'; }

var NF_MYPAGE = 'momentedit.kr/mypage.html';
var EVE_NONE = '· 준비 체크는 모두 마치셨어요';   // [EVE_T25_1130] #{남은} 빈 날 값(부장 판정 11/30 · 마이페이지 «준비 체크» 이름 · 버튼 «준비 확인하기»와 이어진다)
var EVE_REST = '· 남은 준비는 마이페이지에서 확인해 주세요';   // [EVE_T25_1130] 챙길 물건은 다 챙겼는데 다른 남은 것이 있는 날(부장 판정 (가) 11/30)
// [MPD3_D2 2026-07-25] 알림 → 카드 딥링크 — 마이페이지 링크에 이벤트별 ?focus= 부여(프론트가 해당 카드로 스크롤+1회 강조 · 미지 값은 프론트가 무시).
//   이벤트↔카드 매핑표: consult=상담/예약 카드(mp_consult) · fitting=시착 동의(mp_fitting) · contract=계약서/계약정보·예식일 변경(mp_contract)
//   mid=중도금(mp_midpayment) · balance=잔금(mp_balance) · result=결과물(mp_result) · production=예식 준비(mp_production)
//   hold=임시고정 배너(mp_hold) · refund=환불 계좌 카드(mp_refundBank). 새 이벤트 추가 시 여기 표와 프론트 _FOCUS_MAP을 함께 갱신.
function _nfMy(focus) { _gsr_(); return NF_MYPAGE + (focus ? ('?focus=' + focus) : ''); }

function _nfCustomerMsg(event, name, x) { _gsr_();
  x = x || {};
  var d;
  /* ★[SLOT_CLOCK 2026-09-25] 예식 슬롯은 «도착 시각»(12:20)으로 저장된다. 옛 판은 그 값을 그대로 #{일시}에 넣어
     고객에게 «2026년 11월 26일 12:20»으로 갔다 — 문의 화면은 «오후 (13:25)»(본예식)라 같은 예식이 두 시각으로 읽혔다.
     본예식 시각으로 바꿔 넣는다. 값은 mypage.html SLOT_CLOCK 과 같다(check-source-drift (7)이 대조). 저장값은 그대로다. */
  var NF_SLOT_CLOCK = { '09:00': '10:20', '12:20': '13:40', '15:40': '17:00', '10:00': '10:20', '13:20': '13:40', '16:40': '17:00' };   // [DAY_60 2026-09-26] 스냅 60 · 본식 10:10→10:20 · 13:30→13:40 · 16:50→17:00
  var NF_SLOT_LAB = { '09:00': '오전', '12:20': '오후', '15:40': '늦은 오후', '10:00': '오전', '13:20': '오후', '16:40': '늦은 오후' };
  var slotKo = function (t) { t = String(t || '').trim(); return NF_SLOT_CLOCK[t] ? (NF_SLOT_LAB[t] + ' ' + NF_SLOT_CLOCK[t]) : t; };
  switch (event) {
    case 'cust.consultConfirmed':
      d = _nfDate(x.date) + (x.time ? (' ' + x.time) : '');
      return { vars: { '#{이름}': name, '#{유형}': (x.snap ? '촬영' : '상담'), '#{일시}': d },
        text: '[모먼트에디트] ' + name + '님, ' + (x.snap ? '촬영' : '상담') + ' 일정이 확정되었습니다(' + d + '). 이 시간은 두 분만을 위해 비워둡니다. 변경은 마이페이지에서 가능해요. ' + _nfMy('consult') };
    case 'cust.consultDayBefore':
      d = _nfDate(x.date) + (x.time ? (' ' + x.time) : '');
      return { vars: { '#{이름}': name, '#{유형}': (x.snap ? '촬영' : '상담'), '#{일시}': d },
        text: '[모먼트에디트] ' + name + '님, 내일 ' + d + ' ' + (x.snap ? '촬영' : '상담') + '이 예정되어 있어요. 편안히 오시면 됩니다. 내일 뵙겠습니다.' };
    case 'cust.timeProposed':
      d = _nfDate(x.date) + (x.time ? (' ' + x.time) : '');
      return { vars: { '#{이름}': name, '#{유형}': (x.snap ? '촬영' : '상담'), '#{일시}': d },
        text: '[모먼트에디트] ' + name + '님, ' + (x.snap ? '촬영' : '상담') + ' 시간 변경을 제안드렸어요(' + d + '). 마이페이지에서 수락하시거나 더 편한 시간을 선택해 주세요. 확인해 주시면 바로 확정해 드릴게요. ' + _nfMy('consult') };
    case 'cust.consultDone':
      return { vars: { '#{이름}': name },
        text: '[모먼트에디트] ' + name + '님, 진행하신 상담이 완료되었습니다. 함께해 주셔서 감사합니다. 다음 단계는 마이페이지에서 예식일과 기본 정보를 입력해 주시면 진행되며, 확인 후 이용계약서를 보내드립니다. ' + _nfMy('contract') };
    case 'cust.depositToProduction':
      // 상품별 다음 안내가 달라 #{안내} 변수로 분기(알림톡 T18 · SMS 대체문구는 동일 결과)
      var depGuide = x.snap
        ? '이제 촬영 준비를 시작할게요. 일정에 맞춰 차근차근 안내드리겠습니다.'
        : '마이페이지의 ‘예식 준비’에서 청첩장과 식순을 차근차근 정해 주세요.';   // [B2_MA_67 2026-11-06 2차 B2-마67] 실제 메뉴 «예식 준비»로 — 없는 «제작 정보 입력» 단계를 찾게 하던 것(웨딩의 #{안내} · 대체 본문만 · 스냅 «촬영 준비»는 그대로)
      return { vars: { '#{이름}': name, '#{안내}': depGuide },
        text: '[모먼트에디트] ' + name + '님, 계약금 입금이 확인되었습니다. ' + depGuide + ' ' + _nfMy('production') };
    case 'cust.fittingRequest':
      return { vars: { '#{이름}': name },
        text: '[모먼트에디트] ' + name + '님, 드레스 시착 동의서가 도착했어요. 시착은 기본 2벌까지 포함이에요. 마이페이지에서 확인 후 서명해 주세요. 서명 후 시착이 진행됩니다. ' + _nfMy('fitting') };
    case 'cust.contractArrived':
      return { vars: { '#{이름}': name },
        text: '[모먼트에디트] ' + name + '님, 이용계약서가 도착했어요. 안내드린 내용 그대로 담았습니다. 72시간 안에 마이페이지에서 차분히 확인 후 서명해 주세요(기한 경과 시 자동 파기). ' + _nfMy('contract') };
    case 'cust.paymentConfirmed':
      return { vars: { '#{이름}': name, '#{항목}': String(x.kind || '결제') },
        text: '[모먼트에디트] ' + name + '님, ' + String(x.kind || '결제') + ' 입금이 확인되었습니다. 감사합니다. 받은 마음 그대로 정성껏 준비하겠습니다. 내역은 마이페이지에서 확인하실 수 있어요. ' + _nfMy('ledger') };
    case 'cust.cashReceiptIssued':
      return { vars: { '#{이름}': name, '#{항목}': String(x.kind || ''), '#{금액}': _nfWon(x.amount) },
        text: '[모먼트에디트] ' + name + '님, ' + String(x.kind || '') + ' 현금영수증(' + _nfWon(x.amount) + '원)이 발행되었습니다. 승인번호와 발행 내역은 마이페이지에서 확인하실 수 있어요. ' + NF_MYPAGE };
    case 'cust.midPre':
    case 'cust.midDue':
      return { vars: { '#{이름}': name, '#{디데이}': String(x.dday != null ? x.dday : '') },
        text: '[모먼트에디트] ' + name + '님, 중도금 일정을 안내드립니다(예식 ' + _nfDday(x.dday) + '). 금액과 계좌는 마이페이지에 정리해 두었어요. 입금자명을 남겨주시면 확인이 더 빨라요. ' + _nfMy('mid') };
    case 'cust.prepCheck': {   /* ★[PREPCHK_T24_1204] 준비 체크 마감 안내 — 승인 요청본(신청문안 T24) 변수 #{이름} · #{디데이} · #{목록}(한 줄 · 두 개 + «외 n개» · 25자 안 · sendPrepChecks 가 만든다) · 대체 글(이메일 · 문자)도 같은 뜻 */
      var _pd = String(x.dday != null ? x.dday : '').trim(), _pl = String(x.list || '').trim();
      if (!/^[0-9]+$/.test(_pd) || +_pd < 1) return null;   // [T24_DDAY_GUARD_1204] «D--8» · «D-0» · «D-» 글을 만들지 않는다(보내는 쪽 _kakaoSend_ 가 먼저 막는다)
      return { vars: { '#{이름}': name, '#{디데이}': _pd, '#{목록}': _pl },
        text: '[모먼트에디트] ' + name + '님, 계약하신 예식의 준비 체크 항목 중 마감이 다가온 항목이 있어요(예식 D-' + _pd + '). 마감이 다가온 항목: ' + _pl + '. 마이페이지 «준비 체크»에서 답하실 수 있어요. ' + _nfMy('production') };   // [PREPCHK_T24_1204] 승인 요청본 글(12/4)
    }
    case 'cust.eveReminder': {   /* ★[EVE_T25_1130] 내일 예식 — #{도착}(두 분 도착 시각 «오후 12시 20분») · #{남은}(«· 챙기실 것: …» 한 줄 · 없으면 «· 준비 체크는 모두 마치셨어요» 부장 판정)
                                     값은 sendEveReminders 가 _eveVars_ 로 만들어 넘긴다 · 비어 오면 같은 규칙으로 채운다(승인 본문 줄이 비지 않게) */
      var _ea = String(x.arrive || '').trim() || '마이페이지에서 확인해 주세요', _el = String(x.left || '').trim() || EVE_NONE;
      return { vars: { '#{이름}': name, '#{도착}': _ea, '#{남은}': _el },
        text: '[모먼트에디트] ' + name + '님, 모먼트에디트와 계약하신 예식이 내일이에요. 두 분 도착: ' + _ea + '. ' + _el.replace(/^·\s*/, '') + (/[.!?]$/.test(_el) ? '' : '.') + (_el === EVE_REST ? '' : ' 준비는 마이페이지에서 확인하실 수 있어요.') + ' ' + _nfMy('production') };   // ★[EVE_REST_ONCE 2026-12-04 3-1 11/30 덧] «남은 준비는 마이페이지에서 확인해 주세요» 날은 뒷 문장(같은 말) 빼기   // [EVE_T25_1130] 마침표 한 번(3-1 검토)
    }
    case 'cust.videoDue': {   /* ★[MID_VIDEO_1106 체크리스트 13] 영상 확정 기한 — 무엇(식전 영상 · 식중 영상) · 기한(예식 7일 전 23:59) · 안 보내면 영상 없이 */
      var _vd = String(x.due || ''), _vm = _vd.match(/^(\d{4})-(\d{2})-(\d{2})$/), _vt = _vm ? ((+_vm[2]) + '월 ' + (+_vm[3]) + '일') : '예식 7일 전';
      return { vars: { '#{이름}': name, '#{영상}': String(x.what || '영상'), '#{기한}': _vt },
        text: '[모먼트에디트] ' + name + '님, ' + String(x.what || '영상') + ' 확정 기한은 ' + _vt + ' 23:59(예식 7일 전)이에요. 기한까지 확정하지 않으면 영상 없이 진행해요. 마이페이지에서 확인해 주세요. ' + _nfMy('production') };
    }
    case 'cust.balancePre':
    case 'cust.balanceDue':
      return { vars: { '#{이름}': name, '#{행사}': (x.snap ? '촬영' : '예식'), '#{디데이}': String(x.dday != null ? x.dday : '') },
        text: '[모먼트에디트] ' + name + '님, 잔금 일정을 안내드립니다(' + (x.snap ? '촬영' : '예식') + ' ' + _nfDday(x.dday) + '). 남은 준비는 저희가 차근차근 마무리하고 있습니다. 금액과 계좌는 마이페이지에서 확인해 주세요. ' + _nfMy('balance') };
    case 'cust.resultDelivered':
      return { vars: { '#{이름}': name },
        text: '[모먼트에디트] ' + name + '님, 두 분의 시간이 담긴 결과물이 준비되었습니다. 전달일부터 6개월 보관되니 마이페이지에서 다운로드해 꼭 옮겨 보관해 주세요. ' + _nfMy('result') };
    case 'cust.resultOriginal':   // RESULT_NOTIFY_STEPS — 원본 업로드 순간(고객 액션: 보정 컷 고르기)
      return { vars: { '#{이름}': name },
        text: '[모먼트에디트] ' + name + '님, 원본 사진이 도착했습니다. 마이페이지에서 원본을 확인하시고, 보정할 컷을 골라 주세요. ' + _nfMy('result') };
    case 'cust.resultRetouch':    // RESULT_NOTIFY_STEPS — 보정본 업로드 순간(고객 액션: 컨펌)
      return { vars: { '#{이름}': name },
        text: '[모먼트에디트] ' + name + '님, 보정본이 도착했습니다. 마이페이지에서 받아보시고, 마음에 드시면 확인을 눌러 마무리해 주세요. ' + _nfMy('result') };
    case 'cust.couponIssued':   /* [CPN_NOTIFY] 후기 감사 커피쿠폰 — 바코드는 마이페이지 안에 있다(문자로 안 보낸다) */
      /* ★[T19_COUPON_BASIS 2026-09-28 카카오 반려 사유 반영] 알림톡 T19 가 두 까닭으로 반려됐다.
         ①혜택 이름이 «선물»처럼 넓은 말뿐이었다(무엇을 주는지가 변수 #{선물} 하나) → 템플릿에 «모바일 쿠폰»을 고정 글로 쓰고 변수는 #{쿠폰명}.
         ②발송 근거가 없었다(사업자가 혼자 주는 혜택은 알림톡 대상이 아니다) → 템플릿 끝의 고정 글 «참여하신 후기 작성 이벤트로 지급».
           사실이다 — mypage 설문 카드가 쓰기 «전에» 「후기를 남겨 주시면 … 커피 2잔을 보내드려요」라고 약속한다(쓴 분 모두 · 추첨 아님).
         ★변수 이름을 #{선물} 로 되돌리지 말 것 — 승인 템플릿과 이름이 다르면 카톡이 거절된다(notify-e2e ⑪ · notify-msg ⑦ 이 문안과 대조).
         text 는 템플릿 본문과 같은 말이다 — 카톡 대신 메일로 갈 때 고객이 읽는 글이 이것이다(_nfCustomerEmailFallback). */
      d = x.expiry ? _nfDate(x.expiry) : '';
      return { vars: { '#{이름}': name, '#{쿠폰명}': String(x.title || '스타벅스 커피 2잔'), '#{기한}': d },
        text: '[모먼트에디트] ' + name + '님, 후기를 남겨 주셔서 감사합니다. 후기 작성 이벤트 모바일 쿠폰(' + String(x.title || '스타벅스 커피 2잔')
          + ')이 발급되었습니다. 마이페이지에서 바코드를 확인하시고, 매장에서 보여 주시면 사용하실 수 있습니다.'
          + (d ? (' 사용기한은 ' + d + '까지입니다.') : '') + ' ' + _nfMy('coupon') };
    case 'cust.holdGranted':
      d = _nfDate(x.date) + (x.slot ? (' ' + slotKo(x.slot)) : '');
      return { vars: { '#{이름}': name, '#{일시}': d },
        text: '[모먼트에디트] ' + name + '님, 예식일 임시고정(' + d + ')이 승인되었습니다. 14일 동안 이 자리는 두 분을 위해 비워둡니다. 상담에서 확정하시면 그대로 이어져요. ' + _nfMy('hold') };
    case 'cust.holdReleased':
      d = _nfDate(x.date) + (x.slot ? (' ' + slotKo(x.slot)) : '');
      return { vars: { '#{이름}': name, '#{일시}': d },
        text: '[모먼트에디트] ' + name + '님, 예식일 임시고정(' + d + ')이 해제되었습니다. 마음이 정해지시면 마이페이지에서 언제든 다시 요청하실 수 있어요. ' + _nfMy('consult') };
    case 'cust.holdExpiring':
      d = _nfDate(x.date) + (x.slot ? (' ' + slotKo(x.slot)) : '');
      return { vars: { '#{이름}': name, '#{일시}': d, '#{남은일}': String(x.left != null ? x.left : '') },
        text: '[모먼트에디트] ' + name + '님, 예식일 임시고정(' + d + ') 만료가 ' + (x.left != null ? (x.left + '일') : '곧') + ' 남았어요. 기간이 지나면 자리는 자동으로 풀립니다. 상담을 확정하시면 그대로 유지돼요. ' + _nfMy('hold') };
    case 'cust.changeConfirmed':
      d = _nfDate(x.date) + (x.slot ? (' ' + slotKo(x.slot)) : '');
      return { vars: { '#{이름}': name, '#{일시}': d },
        text: '[모먼트에디트] ' + name + '님, 요청하신 예식일 변경이 적용되었습니다. 새 일시는 ' + d + '입니다. 이후 안내는 새 날짜 기준으로 정리해 두었어요. ' + _nfMy('contract') };
    case 'cust.changeDeclined':
      return { vars: { '#{이름}': name, '#{사유}': String(x.reason || '요청하신 일정 진행이 어려워요') },
        text: '[모먼트에디트] ' + name + '님, 죄송하게도 요청하신 예식일 변경을 진행하지 못했습니다. 마이페이지에서 다른 일정으로 다시 요청하실 수 있어요. 가능한 방향을 함께 찾아보겠습니다. ' + _nfMy('contract') };
    case 'cust.archiveExpiring':
      return { vars: { '#{이름}': name, '#{만료일}': _nfDate(x.expires) },
        text: '[모먼트에디트] ' + name + '님, 결과물 보관 기간이 ' + _nfDate(x.expires) + '에 끝나요. 만료 후에는 파일이 삭제될 수 있어요. 마이페이지에서 미리 다운로드해 주세요. ' + _nfMy('result') };
    case 'cust.consultCanceled':   // [CANCEL_T26_1130] T26 #{이름}#{유형}#{일시} — 문안은 3-0 검수판(마이페이지 취소 카드와 같은 말 · 버튼 «마이페이지 보기»)
      d = _nfDate(x.date) + (x.time ? (' ' + x.time) : '');
      return { vars: { '#{이름}': name, '#{유형}': (x.snap ? '촬영' : '상담'), '#{일시}': d },
        text: '[모먼트에디트] ' + name + '님, ' + d + ' ' + (x.snap ? '촬영' : '상담') + ' 예약이 취소되었어요. 다시 진행을 원하시면 카카오톡으로 문의해 주세요. 이미 결제하신 금액이 있다면 환불은 따로 안내해 드립니다. ' + _nfMy('consult') };
    case 'cust.refundAcctReq':   // REFUND_ACCT_REQ · 취소 후 환불 계좌 미입력 고객에게 계좌 요청(계좌 남기면 그 계좌로 환불)
      return { vars: { '#{이름}': name },
        text: '[모먼트에디트] ' + name + '님, 예약이 취소되었어요. 환불 계좌를 남겨주시면 입력하신 계좌로 환불해 드릴게요. 마이페이지에서 남겨주세요. ' + _nfMy('refund') };
    default:
      return null;
  }
}

// 관리자 SMS — 짧고 행동 중심(템플릿 승인 불필요)
function _nfAdminText(event, code, x) { _gsr_();
  x = x || {};
  var tag = '[모먼트에디트]';
  var c = code ? (' · ' + code) : '';
  switch (event) {
    case 'admin.newSignup':      return tag + ' 신규 신청 ' + (x.names || '') + ' (' + (x.product || '') + ')' + c + ' / 일정 잡기';
    case 'admin.slotPicked':     return tag + ' 상담 슬롯 선택 ' + (x.names || '') + ' ' + (x.date || '') + ' ' + (x.time || '') + c + (x.card ? ' / 카드 결제 대기 · 결제되면 자동 확정' : ' / 승인 필요');   // [DEPOSIT_CARD]
    case 'admin.contractReq':    return tag + ' 계약서 요청' + c + ' (예식 ' + (x.weddingDate || '-') + ') / 발송 필요';
    case 'admin.depositSignal':  return tag + ' 계약금 입금신호' + c + ' (입금자 ' + (x.payer || '-') + ') / 확인 필요';
    case 'admin.midSignal':      return tag + ' 중도금 입금신호' + c + ' (입금자 ' + (x.payer || '-') + (x.withBalance ? ' · 잔금 동시' : '') + ') / 확인 필요';
    case 'admin.balanceSignal':  return tag + ' 잔금 입금신호' + c + ' (입금자 ' + (x.payer || '-') + ') / 확인 필요';
    case 'admin.holdRequest':    return tag + ' 임시고정 요청' + c + ' ' + (x.date || '') + ' ' + (x.slot || '') + ' / 승인·거절';
    case 'admin.changeRequest':  return tag + ' 예식일 변경 요청' + c + ' ' + (x.from || '') + ' → ' + (x.to || '') + (x.fee ? (' · 수수료 ' + _nfWon(x.fee) + '원(입금자 ' + (x.payer || '-') + ')') : ' · 무상') + ' / 확인 필요';
    case 'admin.fittingSigned':  return tag + ' 시착 동의 서명 완료' + c + ' / 상담완료 처리';
    case 'admin.contractSigned': return tag + ' 계약 서명 완료' + c + ' (' + (x.product || '') + ')';
    case 'admin.resultPicked':   return tag + ' 보정할 사진 선택 완료' + c + ' (' + (x.count || 0) + '컷) / 보정 작업 시작';   // [B2_MA_68 2026-11-06 2차 B2-마68] «보정본 선택»은 완성 결과물을 고른 것처럼 읽혔다 · 결과물 도착 «보정본이 도착했습니다»는 그대로
    case 'admin.extraSignal':    return tag + ' 추가보정 입금신호' + c + ' (입금자 ' + (x.payer || '-') + ') / 확인 필요';
    case 'admin.cancelRefund':   return tag + ' 예약 취소 ' + (x.names || '') + c + (x.card ? ' / 예약금 카드 결제 취소 필요(토스)' : (' / 환불 송금 필요' + (x.acct ? (' (' + x.acct + ')') : '')));   // [DEPOSIT_CARD] 카드 예약금은 송금이 아니라 카드 취소
    case 'admin.diningConsult':  return tag + ' 예식 후 식사: 장소 미정' + c + ' / 장소 추천·예약 안내 필요';   // [B2_MA_94 2026-11-06 2차 B2-마94] 고객 화면 이름(예식 후 식사)와 같게 · 코드 · 수 · 시트명은 그대로   /* [MEAL_NAME_1122] «애프터 웨딩» → «예식 후 식사» */
    case 'admin.finalConfirm':   return tag + ' 예식 최종 확정' + (x.changed ? '(변경·재확인)' : '') + c + ' / 하객 ' + (x.head || '-') + '명'
      /* ADMIN_NOFEE_LINE 2026-09-19 — 초과단가 0(하객 30명까지 추가금 없음)이면 스탠딩이 있어도 청구가 없다.
         종전엔 standing 만 보고 문구를 켜서 26~30명 구간에서 «추가 0원 잔금 합산 청구»가 관리자 메일에 찍혔다
         (실측 5건). 운영자가 그 줄을 보고 없는 요금을 잔금에 더할 수 있다. 스탠딩 인원은 당일 의자 배치에
         필요하니 남기고, 돈 문장만 fee 로 가른다. 고객 화면(mypage)은 같은 날 같은 방식으로 이미 고쳤다. */
      + (Number(x.standing) > 0 ? (' (스탠딩 ' + x.standing + (Number(x.fee) > 0 ? (' · 추가 ' + _nfWon(x.fee) + '원 잔금 합산 청구') : ' · 추가 요금 없음') + ')') : '')
      + ' · ' + (x.drink || '음료 미선택')
      + (Number(x.soft) > 0 ? (' · 논알콜 ' + x.soft + '잔') : '')
      + (x.note ? (' · ' + x.note) : '') + ' / 당일 준비 반영';
    case 'admin.refundAcct':     return tag + ' 환불 계좌 입력 ' + (x.names || '') + c + (x.acct ? (' (' + x.acct + ')') : '') + ' / 송금 처리';
    case 'admin.dailyBrief':     return tag + ' 오늘 브리핑 / 처리할 일 ' + (x.total != null ? x.total : '-') + '건(긴급 ' + (x.urgent != null ? x.urgent : '-') + ') · 오늘 상담 ' + (x.consults != null ? x.consults : '-') + '건' + (Number(x.fail) > 0 ? (' · 알림실패 ' + x.fail + '건') : '');
    default:                     return tag + ' 알림 ' + event + c;
  }
}

// ============================ 점검·테스트 ============================

// 1) 설정 점검 — 발송 없이 현재 설정 상태만 로그로 출력 (실행 후 Ctrl+Enter 로그 확인)
function notifySetupCheck() {
  if (typeof _effectiveEmail_ === 'function' && !_isOwnerRun_()) { var _dm = '편집기 전용 진단이에요 · 소유자 계정으로 실행해 주세요' + (typeof _ownerHint_ === 'function' ? _ownerHint_() : ''); Logger.log(_dm); return _dm; }   // [DIAG_OWNER_ONLY 2026-10-09 점검] 공개 화면에서는 돌지 않게 · admin.gs 가 없거나 옛 판이어도 진단은 돈다(typeof _effectiveEmail_ — 그래야 admin 누락을 짚는다)
  var cfg = _nfProps_();
  Logger.log('NOTIFY_ENABLED = ' + _notifyEnabled());
  Logger.log('SOLAPI_API_KEY = ' + (cfg.key ? '설정됨(' + cfg.key.slice(0, 4) + '…)' : '❌ 없음'));
  Logger.log('SOLAPI_API_SECRET = ' + (cfg.secret ? '설정됨' : '❌ 없음'));
  Logger.log('SOLAPI_SENDER = ' + (cfg.sender || '❌ 없음(발신번호 사전등록 필요)'));
  Logger.log('SOLAPI_PF_ID = ' + (cfg.pfId || '(없음 — 알림톡이 한 건도 안 나갑니다 · 고객에겐 이메일만)'));   // [TPL_COVER] 옛말(문자로 대체) 정정
  Logger.log('ADMIN_PHONE = ' + (cfg.adminPhone || '❌ 없음(관리자 알림 불가)'));
  Logger.log('ADMIN_NOTIFY_INFO = ' + (_adminInfoOn() ? 'true(안내성 알림도 발송)' : '(기본 — 행동 게이트만 발송)'));
  var keys = Object.keys(cfg.templates);
  Logger.log('KAKAO_TEMPLATES = ' + keys.length + '건 등록' + (keys.length ? (' (' + keys.join(', ') + ')') : ''));
  /* ★[TPL_COVER 2026-09-25] 종전엔 «몇 건 등록»만 찍어, 켜진 알림 중 무엇이 빠졌는지 알 수 없었다.
     그리고 «문자(SMS)로 대체된다»는 안내는 틀린 말이었다 — 2026-06-29 부터 고객 문자는 안 쓴다(템플릿이 없으면 이메일만, 없으면 아무것도).
     켜진 고객 알림을 하나씩 대조해 «빠진 것»을 이름으로 찍는다. 이 목록이 곧 솔라피 콘솔에서 승인받을 목록이다. */
  var _tcMark = '[TPL_COVER]';
  if (!cfg.pfId) Logger.log('★SOLAPI_PF_ID 가 비어 있어 알림톡이 한 건도 나가지 않습니다(이메일만) — 카카오 채널 pfId 를 넣어 주세요');
  var on = Object.keys(NOTIFY_EVENTS).filter(function (ev) { var m = NOTIFY_EVENTS[ev]; return m.to === 'customer' && !m.off; });
  var miss = _nfTplMissing(cfg.templates);
  Logger.log('켜진 고객 알림 ' + on.length + '종 · 알림톡 템플릿 있음 ' + (on.length - miss.length) + ' · 없음 ' + miss.length);
  if (miss.length) {
    Logger.log('★템플릿이 없어 알림톡이 안 나가는 알림(이메일로만 · 고객 이메일이 없으면 아무것도):');
    miss.forEach(function (ev) { Logger.log('   · ' + ev + ' — ' + (NOTIFY_EVENTS[ev].desc || '')); });
  } else {
    Logger.log('켜진 고객 알림 전부 알림톡 템플릿이 있습니다.');
  }
}

// 2) 관리자 SMS 테스트 — ADMIN_PHONE으로 1건 실발송(요금 발생)
function notifyTestAdminSms() { _requireAdmin();
  var cfg = _nfProps_();
  if (!cfg.key || !cfg.secret || !cfg.sender) { Logger.log('SOLAPI 설정 누락 — notifySetupCheck() 먼저'); return; }
  if (!cfg.adminPhone) { Logger.log('ADMIN_PHONE 미설정'); return; }
  _solapiSend(cfg, { to: cfg.adminPhone, from: cfg.sender, text: '[모먼트에디트] 알림 연동 테스트입니다. 이 문자가 보이면 SMS 연동 성공!' });
}

// 3) 고객 발송 테스트 — 개인코드로 상담확정 문구 1건 실발송(본인 명의 테스트 고객 코드로 권장 · 야간 보류 무시하고 즉시)
function notifyTestCustomerByCode(code) { _requireAdmin();
  _kakaoSend_('customer', 'cust.consultConfirmed', String(code || ''), { date: '2026-06-17', time: '19:30' }, { skipHold: true });
}

// 3-1) 카톡(알림톡) 직접 테스트 — 지정 번호로 승인·매핑된 템플릿 1건 실발송(카톡만, SMS 대체 끔).
//   사용: notifyTestKakao()  → ADMIN_PHONE으로 발송 · 다른 번호: notifyTestKakao('01012345678','cust.contractArrived')
//   KAKAO_TEMPLATES에 그 이벤트 템플릿ID가 매핑돼 있어야 카톡으로 나감(없으면 로그로 알려줌).
function notifyTestKakao(phone, event, over) { _requireAdmin();   // [TEST_T26_1130] over = 시험 값 덮어쓰기(예: 앞날짜) · 없으면 예전 그대로
  var cfg = _nfProps_();
  phone = String(phone == null ? cfg.adminPhone : phone).replace(/[^0-9]/g, '');
  event = event || 'cust.consultConfirmed';
  if (!cfg.key || !cfg.secret || !cfg.sender) { Logger.log('SOLAPI 설정 누락 — notifySetupCheck() 먼저'); return; }
  if (!cfg.pfId) { Logger.log('SOLAPI_PF_ID(카카오 채널 pfId) 미설정 — 카톡 발송 불가'); return; }
  if (!phone) { Logger.log('보낼 번호 없음(인자 또는 ADMIN_PHONE)'); return; }
  var tplId = String(cfg.templates[event] || '').trim();
  if (!tplId || tplId.charAt(0) === '[' || /같은ID|\.\.\./.test(tplId)) {   // 빈값·md placeholder('KA01TP...'·'같은ID')만 거름. 실제 코드는 'KA01TP260627…' 형식이라 통과.
    Logger.log('템플릿 매핑 없음/임시값: ' + event + ' = "' + tplId + '" → importKakaoTemplates() 또는 setKakaoTemplates()로 등록해야 카톡 발송. (지금은 이메일로 대체됨)');
    return;
  }
  var _tx = { date: '2026-07-01', time: '19:30', snap: false, kind: '중도금', amount: 300000, dday: 9, expires: '2026-12-01', slot: '12:20', reason: '테스트', left: 2 };
  if (over) Object.keys(over).forEach(function (k) { _tx[k] = over[k]; });   // [TEST_T26_1130]
  var m = _nfCustomerMsg(event, '테스트', _tx);
  if (!m) { Logger.log('문구 빌더 없는 이벤트: ' + event); return; }
  var r = _solapiSend(cfg, { to: phone, from: cfg.sender, text: m.text, kakaoOptions: { pfId: cfg.pfId, templateId: tplId, variables: m.vars, disableSms: true } }, { code: 'TEST', event: event });
  Logger.log('카톡 테스트(' + event + ' · tpl ' + tplId + ') → ' + phone + ' : ' + (r !== false ? '솔라피 접수 성공(2xx) — 폰에서 카톡 도착 확인' : '실패 — 위 로그/솔라피 콘솔 확인'));
  return r;
}

// 3-1b) 승인·매핑된 카톡 템플릿을 '전부' 지정 번호로 1건씩 테스트 발송(중복 템플릿ID는 1회만).
//   사용: notifyTestKakaoAll()  → ADMIN_PHONE으로 발송 · 다른 번호: notifyTestKakaoAll('01012345678')
function notifyTestKakaoAll(phone) { _requireAdmin();
  var cfg = _nfProps_();
  phone = String(phone == null ? cfg.adminPhone : phone).replace(/[^0-9]/g, '');
  if (!cfg.key || !cfg.secret || !cfg.sender || !cfg.pfId) { Logger.log('SOLAPI/pfId 설정 누락'); return; }
  if (!phone) { Logger.log('보낼 번호 없음(인자 또는 ADMIN_PHONE)'); return; }
  var sample = { date: '2026-07-01', time: '19:30', snap: false, kind: '중도금', amount: 300000, dday: 9, expires: '2026-12-01', slot: '12:20', reason: '테스트', left: 2 };
  var seen = {}, ok = 0, fail = 0, sent = [], miss = [];
  Object.keys(cfg.templates).forEach(function (event) {
    var tplId = String(cfg.templates[event] || '').trim();
    if (!tplId || tplId.charAt(0) === '[' || /같은ID|\.\.\./.test(tplId) || seen[tplId]) return;   // 빈값·placeholder·중복ID 제외
    seen[tplId] = true;
    var m = _nfCustomerMsg(event, '테스트', sample);
    if (!m) { miss.push(event); return; }
    var r = _solapiSend(cfg, { to: phone, from: cfg.sender, text: m.text, kakaoOptions: { pfId: cfg.pfId, templateId: tplId, variables: m.vars, disableSms: true } }, { code: 'TEST', event: event });
    if (r !== false) { ok++; sent.push(event); } else { fail++; }
    Utilities.sleep(400);   // 연속 발송 간 짧은 간격
  });
  Logger.log('카톡 전체 테스트 → ' + phone + ' : 접수성공 ' + ok + ' · 실패 ' + fail + (miss.length ? (' · 빌더없음 ' + miss.join(',')) : '') + '\n발송: ' + (sent.join(', ') || '없음(매핑 확인 — importKakaoTemplates 먼저)'));
  return { ok: ok, fail: fail };
}

// 3-1c) 템플릿 1개만 안전 추가(기존 매핑 유지·merge) — 나중에 승인난 1건을 끼워넣을 때.
//   사용: addKakaoTemplate('cust.consultDone', 'KA01TP...')  ·  값 ''면 해당 이벤트 제거
function addKakaoTemplate(event, templateId) { _requireAdmin();
  var p = PropertiesService.getScriptProperties();
  var m = {}; try { m = JSON.parse(p.getProperty('KAKAO_TEMPLATES') || '{}'); } catch (e) { m = {}; }
  event = String(event || '').trim();
  templateId = String(templateId || '').trim();
  if (!event) { Logger.log('이벤트명이 비었어요(예: cust.consultDone)'); return; }
  if (templateId) m[event] = templateId; else delete m[event];
  p.setProperty('KAKAO_TEMPLATES', JSON.stringify(m));
  Logger.log('KAKAO_TEMPLATES ' + (templateId ? '추가/수정' : '제거') + ': ' + event + (templateId ? (' → ' + templateId) : '') + ' · 총 ' + Object.keys(m).length + '개 → ' + JSON.stringify(m));
  return m;
}

// 3-1d) [실행용 래퍼] GAS 실행(▷)은 인자를 못 넘김 → 인자 박은 함수를 만들어 바로 실행.
//   T17(상담완료) 매핑 추가: addT17 실행  ·  T17 카톡 테스트: testKakaoT17 실행
function addT17() { _requireAdmin(); return addKakaoTemplate('cust.consultDone', 'KA01TP260612112333511yHo1QiOBlDb'); }
function testKakaoT17() { _requireAdmin(); return notifyTestKakao(null, 'cust.consultDone'); }   // ADMIN_PHONE으로 발송(하드코딩 개인번호 제거)
function testKakaoAll() { _requireAdmin(); return notifyTestKakaoAll(); }                        // ADMIN_PHONE으로 발송
// [TEST_T26_1130 2026-11-30 COO · 4-1 부탁] T26(상담 · 촬영 취소) 시험 1건 — ADMIN_PHONE 으로만 · 발송 스위치(off)와 상관없이 · 편집기 임시 함수 대신 이것을 실행
function testKakaoT26() { _requireAdmin(); /* [TEST_T26_1130] 받는 사람은 늘 ADMIN_PHONE(인자 없음) · 고객 번호로 가는 길 없음 */ var d = Utilities.formatDate(new Date(Date.now() + 14 * 864e5), 'Asia/Seoul', 'yyyy-MM-dd');   /* 시험 취소 일시는 앞날짜(2주 뒤) — 지난 날짜로 가면 «이미 지난 일정 취소»로 읽힌다(COO 11/30) */
  return notifyTestKakao(null, 'cust.consultCanceled', { date: d, time: '14:50' }); }

// 3-2) 카톡 템플릿코드 일괄 등록 — 솔라피 콘솔 각 템플릿의 '템플릿 코드'를 아래 빈칸에 채우고 1회 실행하면 KAKAO_TEMPLATES에 더한다.
//   ★빈칸은 건드리지 않는다(이미 매핑된 알림은 그대로 · TPL_KEEP). 보통은 이것 대신 importKakaoTemplates 가 편하다(이름 T## 으로 자동).
//   midPre·midDue는 같은 코드, balancePre·balanceDue도 같은 코드.
function setKakaoTemplates() { _requireAdmin();
  var map = {
    'cust.consultConfirmed':    '',   // T01 상담확정
    'cust.consultDayBefore':    '',   // T02 하루전
    'cust.eveReminder':         '',   // T25 내일 예식 [EVE_T25_1130]
    'cust.prepCheck':           '',   // T24 준비 체크 [PREPCHK_T24_1204]
    'cust.timeProposed':        '',   // T03 시간변경
    'cust.fittingRequest':      '',   // T04 시착동의서
    'cust.contractArrived':     '',   // T05 계약서도착
    'cust.depositToProduction': '',   // T18 계약금확인
    'cust.midPre':              '',   // T08 중도금
    'cust.midDue':              '',   // T08 중도금(같은 코드)
    'cust.balancePre':          '',   // T09 잔금
    'cust.balanceDue':          '',   // T09 잔금(같은 코드)
    'cust.videoDue':            '',   // T23 영상 기한([MID_VIDEO_1106] · 신청 전 · 그 전엔 이메일)
    'cust.resultDelivered':     '',   // T10 결과물
    'cust.resultOriginal':      '',   // T20 원본 도착(승인 후 채우기 · 그 전엔 이메일 폴백) RESULT_NOTIFY_STEPS
    'cust.resultRetouch':       '',   // T21 보정본 도착(동일) RESULT_NOTIFY_STEPS
    'cust.consultCanceled':     '',   // T26 상담 취소(관리자 · CANCEL_T26_1130 · 승인 전 off)
    'cust.refundAcctReq':       '',   // T22 취소 후 환불 계좌 요청(동일) REFUND_ACCT_REQ
    'cust.holdExpiring':        '',   // T13 임시고정만료
    'cust.changeConfirmed':     '',   // T14 예식일변경적용
    'cust.changeDeclined':      '',   // T15 예식일변경보류
    'cust.consultDone':         '',   // T17 상담완료(승인 후 채우기)
    'cust.couponIssued':        ''    // T19 후기 이벤트 쿠폰(승인 후 채우기 · 그 전엔 이메일 폴백) CPN_NOTIFY · T19_COUPON_BASIS
  };
  var filled = Object.keys(map).filter(function (k) { return String(map[k] || '').trim(); });
  if (!filled.length) {   // [TPL_KEEP] 칸이 전부 빈 채로 실행돼도 기존 매핑을 지우지 않는다
    Logger.log('채운 칸이 없어요 — 아무것도 바꾸지 않았습니다(기존 매핑 ' + Object.keys(_nfProps_().templates).length + '건 그대로). 보통은 importKakaoTemplates 를 실행하세요.');
    return _nfProps_().templates;
  }
  return _nfTplMerge(map);
}

/* ★[TPL_KEEP 2026-09-25] 템플릿 매핑은 «더하기만» 한다 — 이미 매핑된 알림을 지우지 않는다 · 되돌리지 말 것.
   종전엔 setKakaoTemplates·importKakaoTemplates 둘 다 KAKAO_TEMPLATES 를 «통째로 덮어썼다».
   ① setKakaoTemplates 는 칸이 전부 빈 채로 파일에 있다 — 드롭다운에서 잘못 한 번 누르면 매핑이 0건이 되고,
      그 순간부터 고객 알림톡이 한 건도 안 나간다(이메일로만).
   ② importKakaoTemplates 는 솔라피에서 이름이 'T##' 꼴인 «승인» 템플릿만 다시 적는다 — 이름이 다르게 등록된
      기존 매핑은 소리 없이 빠졌다.
   지우는 일은 addKakaoTemplate(이벤트, '') 로만 한다(하나씩 · 의도가 분명할 때).
   저장 뒤에는 켜진 고객 알림 중 아직 템플릿이 없는 것을 이름으로 찍는다(notifySetupCheck 와 같은 목록). */
function _nfTplMerge(add) { _requireAdmin();
  var _tkMark = '[TPL_KEEP]';
  var p = PropertiesService.getScriptProperties();
  var raw = p.getProperty('KAKAO_TEMPLATES') || '{}', cur = {};
  try { cur = JSON.parse(raw) || {}; } catch (e) {
    cur = {};   // 읽을 수 없는 값은 _nfProps 도 빈 매핑으로 읽는다 — 이미 알림톡이 안 나가던 상태라 새 값으로 바꾸는 편이 낫다
    Logger.log('기존 KAKAO_TEMPLATES 가 JSON 이 아니어서 읽지 못했어요(그동안 알림톡이 안 나갔을 수 있어요) · 원문 앞부분: ' + String(raw).slice(0, 300));
  }
  var out = {}, added = [], changed = [];
  Object.keys(cur).forEach(function (k) { out[k] = cur[k]; });
  Object.keys(add || {}).forEach(function (ev) {
    var id = String(add[ev] || '').trim(); if (!id) return;
    if (!String(out[ev] || '').trim()) added.push(ev); else if (String(out[ev]).trim() !== id) changed.push(ev);
    out[ev] = id;
  });
  p.setProperty('KAKAO_TEMPLATES', JSON.stringify(out));
  Logger.log('KAKAO_TEMPLATES 저장: 총 ' + Object.keys(out).length + '건 · 새로 ' + added.length + (added.length ? (' (' + added.join(', ') + ')') : '')
    + ' · 바뀜 ' + changed.length + (changed.length ? (' (' + changed.join(', ') + ')') : '') + ' · 기존 매핑은 지우지 않음');
  var miss = _nfTplMissing(out);
  Logger.log(miss.length ? ('아직 템플릿이 없는 고객 알림 ' + miss.length + '종(이메일로만 나감): ' + miss.join(', ')) : '켜진 고객 알림 전부 알림톡 템플릿이 있습니다.');
  return out;
}
// 켜진 고객 알림 중 템플릿이 비어 있는 것(notifySetupCheck·_nfTplMerge 공용)
function _nfTplMissing(tpls) { _gsr_();
  tpls = tpls || {};
  return Object.keys(NOTIFY_EVENTS).filter(function (ev) { var m = NOTIFY_EVENTS[ev]; return m.to === 'customer' && !m.off && !String(tpls[ev] || '').trim(); });
}

// 3-3) ★자동 등록 — 솔라피의 알림톡 템플릿 목록을 불러와 이름(T##)으로 이벤트에 자동 매핑 후 KAKAO_TEMPLATES 에 더한다.
//   템플릿 이름이 'T01 …' 'T05 …' 형식이어야 자동 인식 · 승인(APPROVED/승인)만 매핑 · 1회 실행이면 끝.
//   기존 매핑은 지우지 않는다(TPL_KEEP) — 검수 중인 템플릿이 있어도 승인난 것부터 돌리고, 나중에 한 번 더 돌리면 된다.
//   응답 형식이 예상과 다르면 원문을 로그로 남김(그걸 보여주면 맞춰줌).
function importKakaoTemplates() { _requireAdmin();
  var cfg = _nfProps_();
  if (!cfg.key || !cfg.secret) { Logger.log('SOLAPI 키 누락 — notifySetupCheck() 먼저'); return; }
  var T2E = {
    '1': ['cust.consultConfirmed'], '2': ['cust.consultDayBefore'], '3': ['cust.timeProposed'],
    '4': ['cust.fittingRequest'], '5': ['cust.contractArrived'], '8': ['cust.midPre', 'cust.midDue'],
    '9': ['cust.balancePre', 'cust.balanceDue'], '10': ['cust.resultDelivered'], '13': ['cust.holdExpiring'],
    '14': ['cust.changeConfirmed'], '15': ['cust.changeDeclined'], '17': ['cust.consultDone'], '18': ['cust.depositToProduction'],
    '19': ['cust.couponIssued'],   // CPN_NOTIFY
    '20': ['cust.resultOriginal'], '21': ['cust.resultRetouch'], '22': ['cust.refundAcctReq'],   // TPL_KEEP 2026-09-25 신청분
    '26': ['cust.consultCanceled'],   // [CANCEL_T26_1130] 상담 취소(관리자) · 3-0 신청 yB21CVvJ7F
    '24': ['cust.prepCheck'],   // [PREPCHK_T24_1204] 준비 체크 · 2026-12-01 승인
    '25': ['cust.eveReminder'],   // [EVE_T25_1130] 내일 예식 · 2026-11-30 15:04 승인(보내는 코드가 생겨 «제외»에서 «매핑»으로)
    '23': ['cust.videoDue']   // [MID_VIDEO_1106] 영상 확정 기한(신청 전 · 그 전엔 이메일)
  };
  var date = new Date().toISOString();
  var salt = Utilities.getUuid().replace(/-/g, '');
  var sig = Utilities.computeHmacSha256Signature(date + salt, cfg.secret).map(function (b) { return ('0' + (b & 0xFF).toString(16)).slice(-2); }).join('');
  var auth = 'HMAC-SHA256 apiKey=' + cfg.key + ', date=' + date + ', salt=' + salt + ', signature=' + sig;
  var resp = UrlFetchApp.fetch('https://api.solapi.com/kakao/v2/templates?limit=100', { method: 'get', headers: { Authorization: auth }, muteHttpExceptions: true });
  var hc = resp.getResponseCode(), txt = resp.getContentText();
  if (hc < 200 || hc >= 300) { Logger.log('템플릿 목록 조회 실패 HTTP ' + hc + ' · ' + String(txt).slice(0, 400)); return; }
  var data; try { data = JSON.parse(txt); } catch (e) { Logger.log('JSON 파싱 실패: ' + String(txt).slice(0, 400)); return; }
  var list = data.templateList || data.data || data.list || (Array.isArray(data) ? data : []);
  if (!list || !list.length) { Logger.log('템플릿 0건 — 응답 원문: ' + String(txt).slice(0, 500)); return; }
  var found = {}, matched = [], skipped = [];
  list.forEach(function (t) {
    var name = String(t.name || t.templateName || ''), id = String(t.templateId || t.id || ''), st = String(t.status || t.inspectionStatus || '').toUpperCase();
    var mm = name.match(/T0*(\d+)/i);
    if (!mm || !T2E[mm[1]] || !id) { skipped.push(name + (st ? ('(' + st + ')') : '')); return; }
    if (st && st.indexOf('APPROV') < 0 && st.indexOf('승인') < 0) { skipped.push(name + '(' + st + ')'); return; }
    T2E[mm[1]].forEach(function (ev) { found[ev] = id; });
    matched.push(name + '→' + id);
  });
  Logger.log('[승인·매핑] ' + (matched.join(' · ') || '없음') + '\n[제외] ' + (skipped.join(' · ') || '없음'));
  return _nfTplMerge(found);   // [TPL_KEEP] 덮어쓰지 않고 더한다 — 목록에 안 잡힌 기존 매핑도 그대로 둔다
}

// 고객 메일 1통(best-effort) — 2026-09-25 부터 부르는 곳이 없다(KAKAO_FIRST · 카톡과 함께 보내던 메일을 없앴다). 다시 쓸 때를 위해 남겨 둔다.
//   emailShell·centerP·emailBtn·smallP·esc·SYS·P 는 같은 GAS 프로젝트(consultation-booking·00_platform-config)의 것을 재사용.
//   발송 실패는 본 흐름(상담완료·전달 처리)을 절대 막지 않는다 — 호출부도 try 안에서 부른다.
function _notifyCustomerEmail(code, subject, headline, innerHtml) { _requireAdmin();
  // [NOTIFY_SENT_RET 2026-07-25] 발송 성공 true · 미발송 false 반환(기존 호출부 반환 미사용 — 호환).
  try {
    var cust = findCustomerByCode(String(code || '').trim());
    if (!cust) { Logger.log('[notify] 고객 메일 — 고객 조회 실패: ' + code); return false; }
    var to = String(cust.get('이메일') || '').trim();
    if (!to || to.indexOf('@') < 0) { Logger.log('[notify] 고객 메일 — 이메일 없음/형식오류: ' + code); return false; }
    if (typeof emailShell !== 'function') { Logger.log('[notify] 고객 메일 — emailShell 미정의'); return false; }
    GmailApp.sendEmail(to, subject, '', { htmlBody: emailShell(headline, innerHtml), name: (typeof SYS !== 'undefined' ? SYS.FROM_NAME : 'Moment Edit') });
    Logger.log('[notify] 고객 메일 발송 → ' + to + ' · ' + subject);
    return true;
  } catch (e) { try { Logger.log('[notify] 고객 메일 실패(무시): ' + (e && e.message)); } catch (_) {} return false; }
}

// ============================ 관리자 잔액·실패 경고 (GAS 이메일 · 솔라피 무관) ============================
// 솔라피를 거치지 않는 GAS(Gmail) 메일이라 잔액이 0이어도 경고는 나간다(역설 해결).
//   notifyBalanceCheck() — 매일 1회(aiDaily가 호출) 잔액이 임계 이하면 관리자 메일 경고.
//   _notifyFailMark() — 발송 실패 첫 건이면 그날 1통 관리자 메일 경고(나머지는 아침 브리핑 집계).
// 설정(스크립트 속성): SOLAPI_LOW_BALANCE(임계 원화·기본 5000) · ADMIN_ALERT_EMAIL(없으면 CONFIG.ADMIN_EMAIL→contact@momentedit.kr)

// 솔라피 잔액(원) 조회 — 실패 시 null. _solapiSend와 같은 HMAC-SHA256 인증.
function _solapiBalance() { _gsr_();
  try {
    var p = PropertiesService.getScriptProperties();
    var key = String(p.getProperty('SOLAPI_API_KEY') || '').trim();
    var secret = String(p.getProperty('SOLAPI_API_SECRET') || '').trim();
    if (!key || !secret) return null;
    var date = new Date().toISOString();
    var salt = Utilities.getUuid().replace(/-/g, '');
    var sig = Utilities.computeHmacSha256Signature(date + salt, secret)
      .map(function (b) { return ('0' + (b & 0xFF).toString(16)).slice(-2); }).join('');
    var resp = UrlFetchApp.fetch('https://api.solapi.com/cash/v1/balance', {
      method: 'get',
      headers: { Authorization: 'HMAC-SHA256 apiKey=' + key + ', date=' + date + ', salt=' + salt + ', signature=' + sig },
      muteHttpExceptions: true
    });
    if (resp.getResponseCode() >= 200 && resp.getResponseCode() < 300) {
      var j = JSON.parse(resp.getContentText());
      var bal = Number(j.balance != null ? j.balance : j.point);
      return isFinite(bal) ? bal : null;
    }
    Logger.log('[notify] 잔액조회 HTTP ' + resp.getResponseCode());
  } catch (e) { Logger.log('[notify] 잔액조회 예외: ' + (e && e.message)); }
  return null;
}

// 매일 1회(aiDaily가 호출) — 잔액이 임계 이하면 관리자 GAS 메일 1통(하루 1통 제한).
function notifyBalanceCheck() { _gsr_();
  try {
    var p = PropertiesService.getScriptProperties();
    var thr = Number(p.getProperty('SOLAPI_LOW_BALANCE')) || 3000;   // 자동충전 임계(5000)보다 낮게 → 자동충전 실패 시에만(헛경고X), 0 전에 버퍼 두고 경고
    var bal = _solapiBalance();
    if (bal == null) return;
    Logger.log('[notify] 솔라피 잔액 = ' + bal + '원 (임계 ' + thr + ')');
    if (bal >= thr) return;
    var k = 'SOLAPI_BAL_WARN_' + _kstYmd(new Date());
    if (p.getProperty(k)) return;           // 하루 1통
    // [중복 억제] 오늘 '발송 실패' 경고 메일이 이미 갔으면(대개 잔액부족이 원인) 잔액경고는 생략 — 같은 날 같은 취지 2통 방지
    if (p.getProperty('NOTIFY_FAILMAIL_' + _kstYmd(new Date()))) { p.setProperty(k, '1'); Logger.log('[notify] 잔액경고 생략(오늘 실패경고 이미 발송)'); return; }
    p.setProperty(k, '1');
    _nfAdminEmail('[Moment Edit] 솔라피 잔액 부족 경고',
      '솔라피 잔액이 ' + _nfWon(bal) + '원으로 임계(' + _nfWon(thr) + '원) 아래입니다.<br>'
      + '충전하지 않으면 고객 알림(카톡·문자)이 발송되지 않을 수 있어요.<br>'
      + '솔라피 콘솔에서 충전하거나 자동충전 설정을 확인해 주세요.');
  } catch (e) { Logger.log('[notify] 잔액경고 실패: ' + (e && e.message)); }
}

// 관리자 메일 이모지 제거 — 그림문자·변형선택자만 제거(→ · 화살표·중점, 한글·영문·숫자는 보존).
//   관리자 알림 규칙: 이모지 없이 깔끔하게(2026-06-29 사용자 지시). 제목·문구에 새 이모지가 섞여도 자동으로 걸러짐.
function _noEmoji(s) { _gsr_();
  return String(s == null ? '' : s)
    .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2300}-\u{23FF}\u{FE0F}\u{200D}\u{20E3}]/gu, '')
    .replace(/\s{2,}/g, ' ').trim();
}

// 관리자 GAS 메일 1통(best-effort) — 솔라피 안 거침. 운영자 개인메일(ADMIN_CC)도 함께 받게 cc.
//   [2026-06-29] 관리자 알림을 '메일 전용'으로 전환 — 문자비 0. 이 메일에 폰 알림(알람)을 걸어두면 즉시 확인 가능.
function _nfAdminEmail(subject, bodyHtml, opts) { _gsr_();
  try {
    subject = _noEmoji(subject);
    var p = PropertiesService.getScriptProperties();
    var to = String(p.getProperty('ADMIN_ALERT_EMAIL') || '').trim()
      || ((typeof CONFIG !== 'undefined' && CONFIG.ADMIN_EMAIL) ? CONFIG.ADMIN_EMAIL : 'huijun@momentedit.kr');
    var head = _noEmoji((opts && opts.head) ? opts.head : String(subject).replace(/^\[Moment Edit\]\s*/, ''));
    // opts.raw=true면 bodyHtml을 그대로 본문에 넣음(섹션 레이아웃 등). 아니면 한 문단(centerP)으로 감쌈.
    var inner = (opts && opts.raw) ? bodyHtml : ((typeof centerP === 'function') ? centerP(bodyHtml) : ('<p>' + bodyHtml + '</p>'));
    var html = (typeof emailShell === 'function') ? emailShell(head, inner) : bodyHtml;
    var sendOpts = { htmlBody: html, name: (typeof SYS !== 'undefined' ? SYS.FROM_NAME : 'Moment Edit') };
    try { var cc = (typeof adminCc === 'function') ? adminCc() : ''; if (cc) sendOpts.cc = cc; } catch (e0) {}
    GmailApp.sendEmail(to, subject, String(bodyHtml).replace(/<[^>]+>/g, ' '), sendOpts);
    Logger.log('[notify] 관리자 메일 → ' + to + ' · ' + subject);
    return true;   // [MAIL_SENT_TRUE 2026-10-09 라운드 7] 보냈는지 돌려준다 — 아침 보고가 보낸 뒤에만 모음(NS_OVERFLOW)을 지운다
  } catch (e) { try { Logger.log('[notify] 관리자 메일 실패: ' + (e && e.message)); } catch (_) {} }
  return false;
}

// 관리자 짧은 알림 1건을 '메일'로 — 문자 대체(메일 전용 운영). 제목은 한눈에·본문은 전체·관리자 페이지 버튼.
//   text 예: '[모먼트에디트] 신규 신청 … / 일정 잡기'  ·  '📋 새 인계: …'  ·  '🛡️ 안전점검 …'
// [메일 원클릭] 입금신호 3종 메일에 '입금 확인 처리' 버튼(doGet action=payconfirm · HMAC 서명 · 14일 유효 · 멱등)
function _nfPayConfirmAction_(event, code, extra) {
  try {
    if (['admin.depositSignal', 'admin.midSignal', 'admin.balanceSignal'].indexOf(event) === -1) return null;
    if (typeof sign_ !== 'function' || typeof webAppUrl !== 'function') return null;
    var m = (event === 'admin.depositSignal') ? 'deposit' : (event === 'admin.balanceSignal') ? 'bal' : ((extra && extra.withBalance) ? 'midbal' : 'mid');
    var exp = String(Date.now() + 14 * 86400000);
    return { url: webAppUrl() + '?action=payconfirm&code=' + encodeURIComponent(String(code || '').trim().toUpperCase()) + '&m=' + m + '&exp=' + exp + '&sig=' + encodeURIComponent(sign_(String(code || '').trim().toUpperCase(), 'payconfirm:' + m + ':' + exp)), label: '입금 확인 처리' };
  } catch (e) { return null; }
}
function _nfAdminLineEmail(text, action) { _gsr_();
  try {
    var raw = _noEmoji(String(text || '').trim());   // 이모지 제거(관리자 알림 규칙)
    if (!raw) return;
    var body = raw.replace(/^\[[^\]]{1,20}\]\s*/, '');     // 앞 태그([모먼트에디트]·[AI 직원실]) 제거
    var parts = body.split(' / ');
    var head;
    if (parts.length > 1) head = parts[parts.length - 1].trim();        // 액션('일정 잡기'·'승인 필요' 등)
    else if (body.indexOf(':') > -1) head = body.split(':')[0].trim();  // '📋 새 인계'
    else head = '모먼트에디트 알림';
    var safe = (typeof esc === 'function') ? esc : function (s) { return String(s == null ? '' : s); };
    var inner = (typeof centerP === 'function') ? centerP(safe(body)) : ('<p>' + safe(body) + '</p>');
    if (action && action.url && typeof emailBtn === 'function') inner += emailBtn(action.url, action.label || '처리하기');   // 원클릭 액션(입금 확인 등) — 관리자 페이지 버튼보다 앞
    if (typeof emailBtn === 'function') inner += emailBtn('https://momentedit.kr/admin.html', '관리자 페이지 열기');
    _nfAdminEmail('[Moment Edit] ' + body.slice(0, 60), inner, { raw: true, head: head });
  } catch (e) { try { Logger.log('[notify] 관리자 라인메일 실패: ' + (e && e.message)); } catch (_) {} }
}

// 발송 활동 시 시간당 1회 잔액 점검 → 0 되기 전 빠른 경고(일일 aiDaily 외 보조 · 하루 1통 가드는 notifyBalanceCheck가 함).
function _nfMaybeBalanceCheck() { _gsr_();
  try {
    var p = PropertiesService.getScriptProperties();
    var last = Number(p.getProperty('SOLAPI_BAL_CHK_AT') || 0);
    var now = new Date().getTime();
    if (now - last < 3600000) return;   // 1시간 throttle
    p.setProperty('SOLAPI_BAL_CHK_AT', String(now));
    if (typeof notifyBalanceCheck === 'function') notifyBalanceCheck();
  } catch (e) {}
}

// ============================ 전달결과 웹훅 (전달 실패 시 고객 이메일) ============================
// 알림톡은 '접수 성공(2xx)' 후 실제 전달 성공/실패가 비동기로 통보됨(솔라피 리포트 웹훅 → 이 웹앱 /exec로 POST).
//   발송 성공 시 messageId↔code↔text를 '알림톡추적' 시트에 기록 → 리포트가 '실패'면 그 고객에게 이메일(카톡 미수신 커버).
//   ★보수적: '명확한 실패'만 이메일. 성공/불명확은 발송 안 함(카톡 받은 고객에 오발송 방지). 형식은 로그로 확인·튜닝 가능.
// 설정: 솔라피 «개발 → Webhooks → 새로운 웹훅 생성» · EVENT «메시지 리포트» · 수신 URL = https://momentedit.kr/api/solapi-report (베르셀 중계가 이 웹앱 /exec 로 넘긴다).
//   ★/exec 에 바로 걸지 말 것 — GAS 는 처리 뒤 302 로 답해 솔라피가 실패로 세고 8회면 웹훅을 끈다(2026-09-25 실측 · api/solapi-report.js).
var NF_TRACK_SHEET = '알림톡추적';
function _nfTrackSheet() { _gsr_();
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(NF_TRACK_SHEET);
  if (!sh) { sh = ss.insertSheet(NF_TRACK_SHEET); sh.appendRow(['messageId', '시각', 'code', 'event', 'text', '상태']); sh.setFrozenRows(1); }
  return sh;
}
// 발송 성공 시 messageId 기록(고객 알림톡만 · ctx.code 있을 때). 실패 시 그대로 보낼 text도 보관.
function _nfTrackSend(resp, ctx, message) { _gsr_();
  var mid = '';
  try { var j = JSON.parse(resp.getContentText()); mid = String(j.messageId || (j.groupInfo && j.groupInfo.groupId) || j.groupId || '').trim(); } catch (e) {}
  if (!mid) return;
  var sh = _nfTrackSheet();
  if (sh.getLastRow() > 20000) return;
  sh.appendRow([mid, new Date(), String(ctx.code || ''), String(ctx.event || ''), String((message && message.text) || '').slice(0, 1000), '발송']);
}
// 솔라피 전달결과 리포트 처리(doPost가 배열/리포트 형태 감지 시 호출). 명확한 실패만 고객 이메일.
/* 이 알림은 카톡과 «따로» 고객 메일이 이미 나가는가 — 그렇다면 카톡이 못 가도 대체 메일을 또 보내지 않는다.
   지금은 상담 확정 하나다(확정 메일 sendConfirmEmail 이 켜져 있을 때 · KAKAO_FIRST). */
function _nfEmailedElsewhere(event) { _gsr_();
  /* ★[MAIL_ONCE 2026-09-25 사장님 「메일이 중복 도착한다든가 기존 시스템이랑 겹치는 상황은 없겠지」]
     보내는 순간 실패(_kakaoSend)는 이 기준으로 막았는데, «보내진 뒤 도착 실패»(솔라피 결과 · handleSolapiReport)는
     기준을 안 봤다 — 상담 확정 카톡이 카카오톡 미사용 등으로 도착하지 못하면 확정 메일에 대체 메일이 한 통 더 갔다.
     두 자리가 이 함수 하나를 쓴다. 새 알림에 따로 메일을 붙이면 여기에 더한다. */
  return event === 'cust.consultConfirmed' && typeof CONFIG !== 'undefined' && !!CONFIG && CONFIG.SEND_CONFIRM_MAIL === true;
}

function handleSolapiReport(raw) { _gsr_();
  try {
    Logger.log('[notify] 솔라피 리포트 수신: ' + String(JSON.stringify(raw)).slice(0, 700));
    var arr = Array.isArray(raw) ? raw : [raw];
    var sh = SpreadsheetApp.getActive().getSheetByName(NF_TRACK_SHEET);
    if (!sh || sh.getLastRow() < 2) return { ok: true, emailed: 0, note: '추적 없음' };
    var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 6).getValues();   // messageId,시각,code,event,text,상태
    var failKw = /fail|error|reject|undeliver|expire|실패|거부|미수신|차단|반려|오류|만료|없는/i;
    var failCodes = { '3008': 1, '3014': 1, '4040': 1, '5000': 1, '6000': 1 };   // 알려진 실패코드(테스트 후 보강)
    var okKw = /성공|완료|정상|delivered|complete|sent/i;
    var negKw = /비정상|미완료|미수신|불가/;                       // «정상·완료»를 품은 실패 낱말
    var pendKw = /처리\s*중|대기|진행\s*중|pending|processing/i;    // 아직 끝나지 않은 상태
    var emailed = 0;
    arr.forEach(function (r) {
      try {
        var mid = String((r && (r.messageId || r.messageid || r.mid)) || '').trim();
        if (!mid) return;
        var sc = String((r && (r.statusCode || r.status)) || '').trim();
        var msg = String((r && (r.statusMessage || r.reason || r.statusMsg)) || '');
        /* ★[KAKAO_FAIL_MAIL 2026-09-25] 종전엔 «알려진 실패 코드 5개 · 실패 낱말»에 걸려야만 고객 메일을 보냈다.
           그 밖의 코드는 «불명확»으로 남겨 메일을 안 보냈다 — 시뮬: 3104 «카카오톡 미사용자»가 그렇게 빠졌다.
           메시지 리포트는 발송이 «끝났을 때» 온다. 그래서 코드가 있는데 성공(4000)도 진행 중(2000·3000)도 아니면
           실패로 친다. 코드도 낱말도 없을 때만 «확인»으로 둔다(다음 리포트가 다시 처리한다).
           ★성공 낱말(정상·완료)은 «비정상·미완료» 안에도 들어 있다 — 그 꼴이면 성공으로 치지 않는다. */
        var hardFail = !!((sc && failCodes[sc]) || failKw.test(msg));
        var success = !hardFail && ((sc === '4000') || (okKw.test(msg) && !negKw.test(msg)));
        var pending = !hardFail && !success && (sc === '2000' || sc === '3000' || pendKw.test(msg));
        var failed = hardFail || (!success && !pending && !!sc);
        for (var i = rows.length - 1; i >= 0; i--) {
          if (String(rows[i][0]).trim() !== mid) continue;
          var st = String(rows[i][5]).trim();
          if (st === '완료' || st === '이메일') return;   // 이미 처리
          if (failed) {
            var code = String(rows[i][2]).trim(), event = String(rows[i][3]).trim(), text = String(rows[i][4]);
            try {
              var cust = findCustomerByCode(code);
              var to = cust ? String(cust.get('이메일') || '').trim() : '';
              var name = cust ? _nfCoupleName(cust) : '';
              var _sentMail = false;
              /* [MAIL_ONCE] 확정 메일이 이미 간 알림(상담 확정)은 대체 메일을 또 보내지 않는다 — 메일 주소가 있을 때만(없으면 확정 메일도 못 갔다) */
              var _viaOther = _nfEmailedElsewhere(event) && !!to && to.indexOf('@') > 0;
              if (!_viaOther && to && to.indexOf('@') > 0 && text) { _sentMail = (_nfCustomerEmailFallback_(to, name, event, text) === true); if (_sentMail) emailed++; Logger.log('[notify] 전달실패→고객 이메일: ' + code + ' · ' + event); }
              if (code && code !== 'TEST') {   // 시험 발송(testKakao…)은 고객이 아니다 — 흔적·경고를 남기지 않는다
                if (typeof _recordHandler === 'function') _recordHandler(code, '[알림] ' + event + ' 카톡 전달 실패(' + (sc || '-') + ') · ' + (_viaOther ? '확정 메일로 이미 안내됨(대체 메일 안 보냄)' : (_sentMail ? '이메일로 대체' : '이메일도 없어 아무것도 못 받음')));
                if (!_sentMail && !_viaOther && typeof _nfAdminLineEmail === 'function') _nfAdminLineEmail('카톡 전달 실패 — ' + code + ' · ' + event + ' · 이메일로도 못 보내 고객이 아무것도 못 받았어요(직접 연락이 필요해요)');
              }
            } catch (e) {}
            sh.getRange(i + 2, 6).setValue('이메일');
            rows[i][5] = '이메일';   // [MAIL_ONCE] 같은 묶음에 같은 messageId 가 또 실려 와도 메일은 한 통 — 읽어 둔 표도 함께 고친다
          } else {
            var _st = success ? '완료' : '확인';
            sh.getRange(i + 2, 6).setValue(_st);   // 불명확은 '확인'(이메일 안 함 · 후속 리포트 재처리 가능)
            rows[i][5] = _st;
          }
          return;
        }
      } catch (e) {}
    });
    return { ok: true, emailed: emailed };
  } catch (e) { Logger.log('[notify] 리포트 처리 실패: ' + (e && e.message)); return { ok: false, error: (e && e.message) }; }
}
// [정리] 알림톡추적 7일 경과분 삭제 — purgeAdvisorLog(주간)가 함께 호출(별도 트리거 불필요).
function purgeNfTrack() { _gsr_();
  try {
    var sh = SpreadsheetApp.getActive().getSheetByName(NF_TRACK_SHEET);
    if (!sh || sh.getLastRow() < 2) return;
    var cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 7);
    var vals = sh.getRange(2, 2, sh.getLastRow() - 1, 1).getValues();   // 시각 열(append 순)
    var del = 0;
    for (var i = 0; i < vals.length; i++) { var t = vals[i][0]; if (!(t instanceof Date)) t = new Date(t); if (!isNaN(t.getTime()) && t < cutoff) del++; else break; }
    if (del > 0) { sh.deleteRows(2, del); Logger.log('purgeNfTrack: ' + del + '건 삭제'); }
  } catch (e) {}
}

// 이벤트별 메일 제목·헤드라인·버튼 라벨(브랜드 메일 다듬기). 없으면 제너릭.
var NF_EMAIL_TITLE = {
  'cust.consultConfirmed':    { subj: '상담 일정이 확정되었습니다', head: '상담이 확정되었어요' },
  'cust.consultDayBefore':    { subj: '내일 일정 안내', head: '내일 뵙겠습니다', nobtn: true },   // 리마인드 — CTA 없이 깔끔하게
  'cust.timeProposed':        { subj: '시간 변경을 제안드렸어요', head: '시간 변경 제안', btn: '시간 확인·선택' },
  'cust.fittingRequest':      { subj: '드레스 시착 동의서가 도착했어요', head: '시착 동의서가 도착했어요', btn: '동의서 확인·서명' },
  'cust.contractArrived':     { subj: '이용계약서가 도착했어요', head: '계약서가 도착했어요', btn: '계약서 확인·서명' },
  'cust.depositToProduction': { subj: '계약금 입금이 확인되었습니다', head: '계약금이 확인되었어요', btn: '다음 단계 확인' },
  'cust.midPre':              { subj: '중도금 일정을 안내드립니다', head: '중도금 안내', btn: '금액·계좌 확인' },
  'cust.midDue':              { subj: '중도금 일정을 안내드립니다', head: '중도금 안내', btn: '금액·계좌 확인' },
  'cust.balancePre':          { subj: '잔금 일정을 안내드립니다', head: '잔금 안내', btn: '금액·계좌 확인' },
  'cust.balanceDue':          { subj: '잔금 일정을 안내드립니다', head: '잔금 안내', btn: '금액·계좌 확인' },
  'cust.videoDue':            { subj: '영상 확정 기한이 다가와요', head: '영상 확정 기한', btn: '영상 확인하기' },   // [MID_VIDEO_1106]
  'cust.eveReminder':         { subj: '내일 예식 안내', head: '내일 예식이에요', btn: '준비 확인하기' },
  'cust.prepCheck':           { subj: '준비 체크 마감 안내', head: '준비 체크 마감 안내', btn: '준비 체크 열기' },   // [PREPCHK_T24_1204] 알림톡 버튼과 같은 이름   // [EVE_T25_1130] 알림톡 버튼과 같은 이름
  'cust.holdExpiring':        { subj: '예식일 임시고정 만료 안내', head: '임시고정 만료 임박', btn: '상담 확정하러 가기' },
  'cust.changeConfirmed':     { subj: '예식일 변경이 적용되었습니다', head: '예식일 변경 적용', btn: '변경 내용 확인' },
  'cust.changeDeclined':      { subj: '예식일 변경 안내', head: '예식일 변경 보류', btn: '다시 요청하기' },
  'cust.consultDone':         { subj: '상담이 완료되었습니다', head: '상담이 완료되었어요', btn: '다음 단계 입력' },
  'cust.resultDelivered':     { subj: '결과물이 준비되었습니다', head: '결과물이 준비되었어요', btn: '결과물 확인' },
  'cust.resultOriginal':      { subj: '원본 사진이 도착했습니다', head: '원본이 도착했어요', btn: '보정 컷 고르기' },
  'cust.resultRetouch':       { subj: '보정본이 도착했습니다', head: '보정본이 도착했어요', btn: '보정본 확인' },
  'cust.consultCanceled':     { subj: '예약이 취소되었어요', head: '예약 취소 안내', btn: '마이페이지 보기' },   // [CANCEL_T26_1130]
  'cust.refundAcctReq':       { subj: '예약 취소 · 환불 계좌 안내', head: '환불 계좌 안내', btn: '환불 계좌 남기기' },   /* [MAIL_FOCUS_URL] 종전엔 제목이 «안내드립니다»뿐이었다 */
  'cust.couponIssued':        { subj: '후기 감사 선물이 도착했습니다', head: '작은 선물을 올려 두었어요', btn: '바코드 확인' }   /* [CPN_NOTIFY] */
};

// 고객 알림이 카톡으로 못 나갔을 때(템플릿없음·전송실패·전달실패) 같은 내용을 '고객 이메일'로 발송.
//   SMS 문구(text)에서 태그([모먼트에디트])·끝 URL·시작 '이름님,'을 정리 → 깔끔한 본문 + 마이페이지 버튼 + 이벤트별 제목.
//   GAS GmailApp이라 솔라피와 무관하게 발송. 이메일 없는 고객은 호출 측에서 건너뜀.
function _nfCustomerEmailFallback_(to, name, event, text) {
  try {
    var safe = (typeof esc === 'function') ? esc : function (s) { return String(s == null ? '' : s); };
    var meta = NF_EMAIL_TITLE[event] || { subj: '안내드립니다', head: '모먼트에디트 안내' };
    // 본문 정리: 태그·끝 URL 제거. 'OOO님,'으로 시작하면 그게 인사라 그대로 두고, 아니면 인사 한 줄 추가.
    /* ★[MAIL_FOCUS_URL 2026-09-25] 끝 주소에 ?focus= 가 붙으면서(알림 → 카드 딥링크 · 2026-07-25) 옛 정리식이 안 맞았다 —
       대체 메일 본문 끝에 «momentedit.kr/mypage.html?focus=result» 가 글자 그대로 찍혔다(시뮬 실측 · 주소가 붙는 알림 전부).
       알림톡 템플릿이 없는 동안 고객이 받는 것이 바로 이 메일이다. 주소는 본문에서 떼어 버튼으로 옮긴다 —
       버튼도 그 카드로 바로 내려앉게 focus 를 넘긴다(focus 값은 영문 한 단어만 · 그 밖은 버린다). */
    var _mfMark = '[MAIL_FOCUS_URL]';
    var body = String(text || '').replace(/^\[모먼트에디트\]\s*/, '');
    var href = 'https://momentedit.kr/mypage.html';
    var _fu = body.match(/\s*(?:https?:\/\/)?momentedit\.kr\/mypage\.html(\?\S*)?\s*$/i);
    if (_fu) { if (_fu[1] && /^\?focus=[a-z]+$/i.test(_fu[1])) href += _fu[1]; body = body.slice(0, _fu.index); }
    body = body.trim();
    if (!body) body = (name || '고객') + '님께 안내드립니다.';
    var hasGreet = /^[^\s,]{1,20}\s*[·][^\s,]{1,20}\s*님|^[^\s,]{1,20}\s*님/.test(body);
    var inner = (typeof centerP === 'function')
      ? centerP((hasGreet ? '' : (name ? (safe(name) + '님,<br>') : '')) + safe(body).replace(/\n/g, '<br>'))
      : ('<p>' + safe(body) + '</p>');
    if (typeof emailBtn === 'function' && !meta.nobtn) inner += emailBtn(href, meta.btn || '마이페이지 열기');
    if (typeof smallP === 'function') {
      // 카톡으로 닿지 않아 보내는 메일 → 다시 카톡으로 안내하면 모순(카톡 없는 고객은 막힘).
      //   항상 닿는 채널(마이페이지·메일 회신)로만 문의를 유도한다.
      // [MAIL_LINK_INK] 글자 링크 = #7A5F37(흰 메일 바탕 대비) · #B89A75 는 선 색 — 상담 메일과 같은 한 벌
      inner += smallP('카카오톡으로 닿지 않아 이메일로 보내드려요. 문의는 '
        + '<a href="https://momentedit.kr/mypage.html" style="color:#7A5F37;font-weight:500">마이페이지</a>'
        + '에서 또는 이 메일에 회신해 주시면 됩니다.');
    }
    var html = (typeof emailShell === 'function') ? emailShell(meta.head, inner) : inner;
    GmailApp.sendEmail(to, '[Moment Edit] ' + meta.subj, String(body).slice(0, 500) + '\n\n' + href,   // 글자 메일(HTML 못 여는 곳)에도 주소는 남긴다
      { htmlBody: html, name: (typeof SYS !== 'undefined' ? SYS.FROM_NAME : 'Moment Edit') });
    Logger.log('[notify] 고객 이메일 → ' + to + ' · ' + event);
    return true;   // KAKAO_FAIL_MAIL — 부르는 쪽이 «정말 나갔나»로 재시도를 가른다
  } catch (e) { try { Logger.log('[notify] 고객 이메일 실패: ' + (e && e.message)); } catch (_) {} return false; }
}

// ============================ 문자/알림톡 사용량 (관리자 💰) ============================
//  발송 1건당 종류만 적재(개인정보 없음) → 관리자 페이지에서 잔액 + 이번달 건수·추정비용 표시.
//  시트 '문자발송로그' [시각, 종류]. 종류 = SMS / LMS / 알림톡. 추정단가는 SOLAPI_PRICE(스크립트 속성 JSON)로 조정.
function _solapiLogSend(message) { _gsr_();
  var kind = (message && message.kakaoOptions) ? '알림톡' : ((String(message.text || '').length > 45) ? 'LMS' : 'SMS');
  var sh = SpreadsheetApp.getActive().getSheetByName('문자발송로그');
  if (!sh) { sh = SpreadsheetApp.getActive().insertSheet('문자발송로그'); sh.appendRow(['시각', '종류']); }
  if (sh.getLastRow() > 20000) return;   // 폭주 가드(수년치 · 그 전에 충분 · purgeSmsLog가 주간 정리)
  sh.appendRow([new Date(), kind]);
}
// [정리] 문자발송로그 180일 경과분 삭제 — purgeAdvisorLog(주간 트리거)가 함께 호출(별도 트리거 불필요).
//   append-only(위→아래 오래된 것) 가정. 20000행 상한 도달로 적재가 멈추는 것 방지.
function purgeSmsLog() { _gsr_();
  try {
    var sh = SpreadsheetApp.getActive().getSheetByName('문자발송로그');
    if (!sh || sh.getLastRow() < 2) return;
    var cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 180);
    var vals = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
    var del = 0;
    for (var i = 0; i < vals.length; i++) { var t = vals[i][0]; if (!(t instanceof Date)) t = new Date(t); if (!isNaN(t.getTime()) && t < cutoff) del++; else break; }
    if (del > 0) { sh.deleteRows(2, del); Logger.log('purgeSmsLog: ' + del + '건 삭제'); }
  } catch (e) { try { Logger.log('purgeSmsLog 실패: ' + (e && e.message)); } catch (_) {} }
}
// 관리자: 솔라피 잔액 + 이번달/24h 발송 건수·추정비용 (adminCall fn='solapiUsageSummary')
function solapiUsageSummary() { _requireAdmin();
  var tz = 'Asia/Seoul';
  var price = { SMS: 20, LMS: 50, '알림톡': 15 };   // 추정 단가(원) — 실제는 솔라피 콘솔 기준
  try { var pj = JSON.parse(PropertiesService.getScriptProperties().getProperty('SOLAPI_PRICE') || '{}'); for (var k in pj) price[k] = Number(pj[k]) || price[k]; } catch (e) {}
  var base = { ok: true, balance: _solapiBalance(), month: { count: 0, krw: 0, by: {} }, day: { count: 0 } };
  var sh = SpreadsheetApp.getActive().getSheetByName('문자발송로그');
  if (!sh || sh.getLastRow() < 2) return base;
  var n = Math.min(sh.getLastRow() - 1, 20000);
  var vals = sh.getRange(sh.getLastRow() - n + 1, 1, n, 2).getValues();
  var now = new Date(), dayCut = new Date(now.getTime() - 24 * 3600 * 1000), thisMonth = Utilities.formatDate(now, tz, 'yyyy-MM');
  for (var i = 0; i < vals.length; i++) {
    var t = vals[i][0]; if (!(t instanceof Date)) t = new Date(t); if (isNaN(t.getTime())) continue;
    var kind = String(vals[i][1] || 'SMS');
    if (Utilities.formatDate(t, tz, 'yyyy-MM') === thisMonth) { base.month.count++; base.month.by[kind] = (base.month.by[kind] || 0) + 1; base.month.krw += (price[kind] || 20); }
    if (t >= dayCut) base.day.count++;
  }
  base.month.krw = Math.round(base.month.krw);
  return base;
}

function _safeJson(o) { _gsr_(); try { return JSON.stringify(o); } catch (e) { return String(o); } }

// [테스트 전용] 승인난 알림톡 6종을 한 번에 테스트 계정으로 발송 — 운영 트리거와 무관(수동 실행만).
//   서로 다른 템플릿 6개(T04·T05·T08·T09·T10·T15)를 각 변수 채워 순차 발송. skipHold로 야간에도 즉시.
//   ★[TEST_BLAST_GUARD 2026-08-22] **인자 없이 실행하면 아무것도 보내지 않는다**(기본 개인코드 제거).
//     보내려면 반드시 코드를 손으로 적을 것: ZZ_kakaoTestAll('코드'). 실고객에게 6통이 나가는 함수다.
/* ★★[TEST_BLAST_GUARD 2026-08-22 알림 전수점검] 인자 없이 실행하면 **아무것도 보내지 않는다.**
   종전엔 실개인코드가 기본값으로 박혀 있어(ZZ_TEST_CODE), GAS 편집기 함수 드롭다운에서 잘못 고르고
   ▶ 를 누르면 **그 고객에게 6통이 1.5초 간격으로 실발송**됐다 — 확인 절차 없이, skipHold 라 새벽에도.
   다른 테스트 함수는 전부 ADMIN_PHONE 으로 향하는데 이것만 실고객을 기본값으로 들고 있었다.
   ★되돌릴 수 없는 종류의 사고다(발송 취소가 없다). 기본값을 되살리지 말 것 —
     테스트할 코드는 **부를 때 손으로 적는다**: ZZ_kakaoTestAll('코드'). */
function ZZ_kakaoTestAll(code) { _requireAdmin();
  var c = String(code || '').trim();
  if (!c) {
    Logger.log('[ZZ] 개인코드를 인자로 주세요 — ZZ_kakaoTestAll(\'ABC123\') · 실고객에게 6통이 나가는 함수라 기본값을 두지 않습니다.');
    return { ok: false, error: '개인코드 인자가 필요합니다(실발송 함수 · 기본값 없음).' };
  }
  var seq = [
    ['cust.fittingRequest',  {}],                          // T04 #{이름}
    ['cust.contractArrived', {}],                          // T05 #{이름}
    ['cust.midPre',          { dday: 30 }],                // T08 #{이름}#{디데이}
    ['cust.balancePre',      { snap: false, dday: 7 }],    // T09 #{이름}#{행사}#{디데이}
    ['cust.resultDelivered', {}],                          // T10 #{이름}
    ['cust.changeDeclined',  {}]                           // T15 #{이름}#{사유}
  ];
  for (var i = 0; i < seq.length; i++) {
    try {
      _kakaoSend_('customer', seq[i][0], c, seq[i][1], { skipHold: true });
      Logger.log('[ZZ] 발송 시도: ' + seq[i][0]);
    } catch (e) {
      Logger.log('[ZZ] 실패: ' + seq[i][0] + ' · ' + (e && e.message));
    }
    Utilities.sleep(1500);   // 솔라피 연속 호출 간격
  }
  Logger.log('[ZZ] 6종 발송 완료 → ' + c);
}

// ── [SCALE_LOCK 2026-08-15 사용자 지시 "손님이 늘 때 수정할 시간 없어 · 지금 모든 준비"] ──
// 저장 잠금 15초 대기 초과가 '실제로' 나기 시작하면 관리자에게 하루 1통 메일로 알린다.
// 이 문구("잠시 후 다시 시도")는 지금은 이론상 존재한다 — 고객이 만나기 시작하는 순간이
// 규모 대비를 시작할 신호인데, 고객은 불평하지 않고 떠나므로 기계가 세어 준다.
// 누적 횟수는 ScriptProperty LOCK_BUSY_N. 메일은 하루 1통(폭주 방지).
function lockBusySignal(where) { _gsr_();
  try {
    if (!where && typeof __ERR_ACT !== 'undefined' && __ERR_ACT) where = __ERR_ACT;   // [ERR_CODE_GAS] 어느 동작에서 막혔는지 — 종전엔 가입 · 입금 확인 · AI 인계 세 곳만 적혔다
    var p = PropertiesService.getScriptProperties();
    var today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
    var n = (Number(p.getProperty('LOCK_BUSY_N')) || 0) + 1;
    p.setProperty('LOCK_BUSY_N', String(n));
    if (p.getProperty('LOCK_BUSY_MAILED') === today) return;
    p.setProperty('LOCK_BUSY_MAILED', today);
    _nfAdminLineEmail('저장 잠금 대기 초과가 났습니다' + (where ? ' (' + where + ')' : '') + ' · 누적 ' + n + '회. 같은 순간에 저장이 몰렸다는 뜻입니다. 이 메일이 잦아지면 규모 대비(DB 이관 검토)를 시작할 때입니다.');
  } catch (e) {}
}
// 로그 시트 appendRow 를 잠금 아래에서 — 동시 기록 시 드물게 두 로그가 같은 행을 잡는 것을 막는다.
// 3초 안에 못 잡으면 그냥 쓴다(로그가 고객 동작을 막으면 안 된다 · 충돌 확률 < 유실 비용).
function _lockedAppend(sh, arr) { _gsr_();
  var lk = null;
  try { lk = LockService.getScriptLock(); if (!lk.tryLock(3000)) lk = null; } catch (e) { lk = null; }
  try { sh.appendRow(arr); } finally { if (lk) { try { lk.releaseLock(); } catch (e) {} } }
}

/* ★★[ERR_CODE_GAS 2026-10-07 사장님 «다른 부분들도 스크린샷으로 혹은 고객이 오류 코드 등을 알려 주면 관리자가 어떤 문제인지 알 수 있게 · 전부 개선»]
   고객 요청의 실패 응답(ok:false)마다 짧은 코드를 붙이고 «오류기록» 시트에 남긴다. 글자 = 자리(동작 이름으로 정한다) · 숫자 = 무슨 일.
   표의 원천은 assets/err-codes.js(관리자 화면 검색창에 코드를 치면 뜻이 나온다) — 아래 _errArea 와 그 표의 글자가 같아야 한다(scripts/audit/err-codes.mjs).
   서버가 정하는 숫자: 1 몰림(잠금 대기 문구) · 3 설정 · 배포(모르는 동작 · «… is not defined») · 8 로그인 풀림(reason) · 9 예상 못 한 오류(사고번호 eid) ·
   핸들러가 정한 ecode(목소리 V1~V4 · 드라이브 실패 U4 · G4 · D4 · L4 · C4) · 그 밖 0(핸들러의 구체적인 글이 이미 까닭을 말한다 — 글에는 안 붙이고 ecode 칸에만).
   개인정보: 토큰 · 요청 본문은 남기지 않는다 — 시각 · 사고번호 · 코드 · 동작 · 개인코드 · 고객이 본 글 · 내부 까닭(200자)만. 5,000줄을 넘으면 앞 1,000줄을 지운다 */
var ERR_LOG_SHEET = '오류기록';
var ERR_SKIP = { adminLogin: 1, adminLogout: 1, adminCall: 1, advisorLog: 1, awDemandLog: 1, aiCostLog: 1, aiKbNotes: 1, aiFacts: 1, aiSafetyAlert: 1, leadClick: 1 };   // 관리자 · 기록용 호출은 도장 · 기록하지 않는다
var ERR_AREA = {   // [ERR_CODE_GAS] 자리 글자 — assets/err-codes.js 의 area 와 같다
  V: ['voiceClone'],
  U: ['ritualFile', 'snapRefUpload', 'pvPhoto'],
  D: ['ritualFileDel', 'ritualFilePurgeMine', 'snapWithdraw'],
  S: ['saveProductionBase', 'saveProductionTrack', 'saveInvitationDraft', 'saveInvitationPreview', 'publishInvitation', 'setDigitalOn', 'saveFit', 'pvSave', 'pvCpnReq', 'pvCpnCancel', 'savePubConsent', 'saveDressPick'],   // [FM_COUPON_1116] 협력사 쿠폰 요청 · 취소도 S(저장)   // 시착 준비 저장(아래 _errArea 의 DRESS_ERR_AREA)
  L: ['login', 'autologin', 'verify', 'getMyState', 'findCode', 'resetPw', 'doResetPw', 'ritualFileGet', 'snapThumbs', 'getSignature', 'getResultGallery', 'pvThumbs', 'mcScriptLink'],   // [MC_FRIEND_1205] 대본 링크 받기 = L
  P: ['paymentSignal', 'midSignal', 'balanceSignal', 'extraRetouchSignal', 'cardConfirm', 'cardPayConfig', 'saveCashReceipt', 'saveRefundAccount'],
  C: ['weddingAvailability', 'changeWeddingHold', 'cancelWeddingHold', 'quoteWeddingChange', 'requestWeddingChange', 'cancelWeddingChange', 'requestContract', 'requestContractResend', 'signFittingConsent', 'signContract'],
  B: ['signup', 'getAvailability', 'submitSchedule', 'cancelReservation', 'emailCancelInfo', 'emailCancel', 'acceptProposal', 'rebookPick', 'leadCapture', 'openNotice', ''],   // [OPEN_NOTICE_1129] 오픈 소식 받기도 B   // [ERR_AREA_SIGNUP_B 2026-10-08] 신청서 보내기(signup)는 B — 종전 L 이라 같은 신청 화면에 L1 · L9 와 B5 · B6 이 섞였다
  A: ['aiHandoff', 'aiAvailability'],
  G: ['seatView', 'guideView', 'guestPhoto', 'guestLetter', 'getCouple', 'mcScriptView'],   // [MC_FRIEND_1205] 사회자 대본 보기 = G(하객 화면과 같은 자리)
  R: ['submitResultSelection', 'requestExtraRetouch', 'confirmRetouch', 'requestRevision', 'submitSurvey']
};
function _errArea(a) { _gsr_();   // [ERR_CODE_GAS]
  /* [REBOOK_1130] 다시 예약 전 예약금 고르기(rebookPick)도 B — 위 표가 옛 판이면 그 실패가 X 로 떨어진다 */
  // [PUBCONSENT_1129] savePubConsent(사진 공개 동의 저장)은 S 자리
  /* [OPEN_NOTICE_1129] 오픈 소식 받기(openNotice)도 B — 위 표가 옛 판이면 그 실패가 X 로 떨어진다 */
  // [PV_CAT_1031] 식전 영상 — pvPhoto(U) · pvSave(S) · pvThumbs(L) 를 ERR_AREA 에 적었다
  /* [DRESS_ERR_AREA 2026-10-23] 시착 준비 저장(saveDressPick)도 S — 위 표가 옛 판이면 그 실패가 X 로 떨어진다 */
  /* [MC_FRIEND_1205] 대본 링크 받기(mcScriptLink)는 L · 사회자 대본 보기(mcScriptView)는 G — 위 표가 옛 판이면 그 실패가 X 로 떨어진다 */
  a = String(a == null ? '' : a);
  for (var k in ERR_AREA) if (ERR_AREA[k].indexOf(a) > -1) return k;   // [FM_COUPON_1116] pvCpnReq · pvCpnCancel 도 S(위 표) — 협력사 쿠폰 요청 · 취소 실패 문구 «(코드 S#)»
  return 'X';
}
function _errId(act) { _gsr_();   // [ERR_CODE_GAS] 사고번호 — 헷갈리는 0 · O · 1 · I 는 뺀다
  /* [ERR_ID_RECORDED 2026-10-09 라운드 6] 그 동작이 이번 시간 기록 상한(30줄)에 닿았으면 번호를 주지 않는다 — 시트에 없는 번호를 고객이 알려 주는 일이 없게.
     동작을 안 넘기면 doPost · 하객 조회가 적어 둔 동작(__ERR_ACT)을 본다(_errRecord 와 같은 열쇠) */
  try { var _a = (act != null) ? act : ((typeof __ERR_ACT !== 'undefined') ? __ERR_ACT : ''), _c = CacheService.getScriptCache(), _s = String(_a == null || _a === '' ? '(없음)' : _a);
    if (+(_c.get(_errCapKey_(_a)) || 0) >= 30) return '';
    if (!/^[A-Za-z0-9_:.\-]{1,40}$/.test(_s) && _s !== '(없음)' && +(_c.get('ERRJUNK_' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMddHH')) || 0) >= 20) return '';   // 모르는 이름은 시간당 20줄(_errRecord 와 같은 상한)
  } catch (eC) {}
  var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', t = ''; for (var i = 0; i < 4; i++) t += A.charAt(Math.floor(Math.random() * A.length)); return t; }
function _errCapKey_(act) {   // [ERR_ID_RECORDED] _errRecord 의 시간당 상한 열쇠 — 동작 이름을 같은 방식으로 다듬는다(밖에서 온 이상한 이름도 같은 칸)
  var a = String(act == null || act === '' ? '(없음)' : act);
  if (!/^[A-Za-z0-9_:.\-]{1,40}$/.test(a) && a !== '(없음)') a = '(모름) ' + a.replace(/[^A-Za-z0-9_:.\-]/g, '?').slice(0, 30);
  var h = ''; try { h = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, a, Utilities.Charset.UTF_8)).replace(/[^0-9A-Za-z_]/g, '').slice(0, 16); } catch (eH) { h = a.replace(/[^A-Za-z0-9_]/g, '').slice(0, 30); }
  return 'ERRCAP_' + h + '_' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMddHH');   // [ERR_ID_RECORDED 라운드 7] 다듬은 이름의 짧은 해시 — «get:Couple» · «getCouple»처럼 다른 이름이 한 칸을 나눠 쓰지 않게
}
var ERR_BUSY_RE = /^잠시 후 다시 시도해 주세요\.?( \(서버 혼잡\))?$/;   // 잠금 대기 초과 문구(70 · 80 · 85 핸들러 약 30곳)
function _errStamp(out) { _gsr_();   // [ERR_CODE_GAS] jsonOut 이 ok:false 를 내보내기 직전에 한 번
  try {
    var act = (typeof __ERR_ACT !== 'undefined') ? __ERR_ACT : '';
    var why = String(out._why || ''); delete out._why;
    if (ERR_SKIP[act] && !(act === 'adminCall' && /^[A-Z]9$/.test(String(out.ecode || '')))) return out;   // [ADMIN_EXC_WHY] 관리자 동작의 예상 못 한 오류(9)는 오류기록에 남긴다(사고번호로 찾게)
    if (out.mineOnly) return out;   // [ERR_STATE_QUIET 2026-10-08] «내 자리만» 설정은 실패가 아니다 — 오류기록을 시끄럽게 하지 않는다
    var ec = String(out.ecode || '');
    if (!/^[A-Z]\d$/.test(ec)) {
      var sess = /^(expired|invalid|no_token)$/.test(String(out.reason || ''));
      /* [ERR_FAILISH_4 2026-10-08 점검] 핸들러가 ecode 없이 «…하지 못했어요»(처리 실패)를 돌려주면 0(글이 곧 까닭 · 코드 안 붙음)이 아니라 4 —
         화면들은 0 에 코드를 안 붙이므로(입력 확인 · 거절은 글이 까닭) 진짜 실패가 코드 없이 나가지 않게 서버가 가른다 */
      ec = _errArea(act) + (sess ? 8 : (typeof out.error === 'string' && ERR_BUSY_RE.test(out.error)) ? 1 : (typeof out.error === 'string' && /(못했|못 했|실패했|오류가 (났|발생)|문제가 (생겼|발생))/.test(out.error)) ? 4 : 0);
    }
    out.ecode = ec;
    var n = +ec.charAt(1);
    if (n && typeof out.error === 'string' && /[가-힣]/.test(out.error) && !/\(코드 [A-Z]\d/.test(out.error)) out.error = out.error.replace(/[\s.。]+$/, '') + ' (코드 ' + ec + (out.eid ? ' · ' + out.eid : '') + ')';   // [ERR_NO_DOT 2026-10-08] 끝 마침표를 걷고 붙인다 — «…주세요. (코드 B8)» → «…주세요 (코드 B8)»
    _errRecord(act, ec, out.error, why, out.eid || '', out.http ? 'HTTP ' + out.http : '');
  } catch (e) {}
  return out;
}
function _errWho() { _gsr_();   // 개인코드만 — 로그인 토큰 → 하객 안내 토큰 순
  var t = (typeof __ERR_TOK !== 'undefined') ? __ERR_TOK : ''; if (!t) return '';
  try { var r = (typeof findCustomerByToken === 'function') ? findCustomerByToken(t) : null; if (!r && typeof _findCustomerBy === 'function') r = _findCustomerBy('안내공유토큰', t, false); return r ? String(r.get('개인코드') || '') : ''; } catch (e) { return ''; }
}
function _errRecord(act, ec, text, why, eid, extra) { _gsr_();   // [ERR_CODE_GAS] 오류기록 시트 한 줄 · 같은 실패(사람 · 동작 · 코드 · 글)는 10분에 한 줄 · 사고번호가 있으면 늘 남긴다
  try {
    var _capK = _errCapKey_(act);   // [ERR_ID_RECORDED] _errId 와 같은 열쇠(이름을 다듬기 전에 만든다)
    /* ★★[ERR_LOG_SAFE 2026-10-08 보안 검토] 이 시트는 고객 DB 와 같은 파일이다 — 밖에서 온 글이 «수식»으로 들어가면 안 된다.
       [PUB_RULES_ONLY 2026-10-09] 공개 저장소라 주석에는 규칙만 적는다 — 어느 칸이든 밖에서 온 글은 수식이 되지 못하게 한다.
       ①동작 이름은 안전한 글자만(영숫자 _ : . -) · 아니면 «(모름)»과 «?»로 바꾼 꼴 ②모든 칸을 수식 막기로 ③고객이 본 글 · 내부 까닭은
       전화 · 메일 · 긴 숫자를 가린다(`_maskPII`) ④모르는 동작으로 시트를 채워 진짜 기록을 밀어내지 못하게 시간당 20줄까지만 */
    var a = String(act == null || act === '' ? '(없음)' : act);
    var junk = !/^[A-Za-z0-9_:.\-]{1,40}$/.test(a) && a !== '(없음)';
    if (junk) a = '(모름) ' + a.replace(/[^A-Za-z0-9_:.\-]/g, '?').slice(0, 30);
    var M = (typeof _maskPII === 'function') ? _maskPII : function (v) { return String(v == null ? '' : v); };
    text = M(String(text == null ? '' : text)); why = M(String(why == null ? '' : why));
    if (junk || /^알 수 없는 동작/.test(why)) {   // 모르는 동작(X3) — 진짜로 «새 화면 · 옛 GAS»일 수도 있어 남기되, 쏟아지면 숫자만
      var _jc = CacheService.getScriptCache(), _jk = 'ERRJUNK_' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMddHH'), _jn = +(_jc.get(_jk) || 0);
      _jc.put(_jk, String(_jn + 1), 3700);
      if (_jn >= 20) return;
    }
    act = a;
    if (eid) {   // [ERR_LOG_CAP 2026-10-09 라운드 5] 사고번호가 있는 줄도 같은 동작은 한 시간에 30줄까지 — 한꺼번에 쏟아져 진짜 줄을 밀어내지 못하게
      var _ec2 = CacheService.getScriptCache(), _ek = _capK, _en = +(_ec2.get(_ek) || 0);
      _ec2.put(_ek, String(_en + 1), 3700);
      if (_en >= 30) return;
    }
    var who = _errWho();
    var key = 'ERRD_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, [who, act, ec, text].join('|'), Utilities.Charset.UTF_8)).slice(0, 22);
    var c = CacheService.getScriptCache(); if (!eid && c.get(key)) return; c.put(key, '1', 600);
    var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(ERR_LOG_SHEET);
    if (!sh) { sh = ss.insertSheet(ERR_LOG_SHEET); sh.appendRow(['시각', '사고번호', '코드', '동작', '개인코드', '고객이 본 글', '내부 까닭', '덧']); sh.setFrozenRows(1); }
    var D = (typeof _deFormula === 'function') ? _deFormula : function (v) { return (typeof v === 'string' && /^[=\t\r]/.test(v)) ? ("'" + v) : v; };   // [ERR_LOG_SAFE] 모든 칸
    sh.appendRow([fmtKST(new Date()), D(String(eid || '')), D(String(ec || '')), D(String(act).slice(0, 40)), D(who), D(String(text || '').slice(0, 200)), D(String(why || '').slice(0, 200)), D(String(((typeof __ERR_PROBE !== 'undefined' && __ERR_PROBE === true) ? '시험 ' : '') + (extra || '')).slice(0, 60))]);   // [ERR_PROBE_QUIET] 시험 줄 표시
    if (sh.getLastRow() > 5000) sh.deleteRows(2, 1000);
    var n = +String(ec).charAt(1);
    var _probe = (typeof __ERR_PROBE !== 'undefined') && __ERR_PROBE === true;   // ★[ERR_PROBE_QUIET 2026-12-13 CEO 17:48 «진짜 손님 오류가 하루 동안 안 오는 건 큰 구멍»] 우리 확인 · 시험(probe:'quiet')은 하루 한 통 칸을 쓰지 않는다 · 기록 줄 «덧» 칸에 시험
    var _off = /^\[SWITCH_OFF\]/.test(String(why || ''));   // ★[ERR_SWITCH_OFF_QUIET 2026-12-13 3-0 실측] 꺼진 기능 스위치(S3 saveFit 등)의 «준비 중» 답은 설정대로 동작한 것 — 기록은 남기고 메일은 안 보낸다(시험 한 번이 그날 진짜 S3 메일을 막았다)
    if (!_probe && (n === 9 || (n === 3 && ec !== 'V3' && !_off) || (n === 4 && /^[PCBUGD]/.test(ec)))) _errAlert(ec, act, text, why, eid);   // V3(목소리 스위치 · 시험 예식 목록)은 종전 결정대로 메일 없음 — VCERR_ 에만(VC_GATE_WHY)
  } catch (e) { try { console.warn('[ERR_CODE_GAS] 기록 실패 ' + ec + ' ' + (e && e.message)); } catch (_) {} }
}
function _errAlert(ec, act, text, why, eid) { _gsr_();   // [ERR_CODE_GAS] 관리자 메일 — 코드마다 하루 한 통(9 · 3 · 결제 · 계약 · 예약 · 올리기 · 하객 · 지우기의 4)
  try {
    /* [ERR_LOG_SAFE 2026-10-08] 메일에도 가린 글만 — 관리자 메일은 폰 알림 미리보기 · 전달받는 메일함에도 남는다 */
    if (typeof _maskPII === 'function') { text = _maskPII(String(text == null ? '' : text)); why = _maskPII(String(why == null ? '' : why)); }
    var p = PropertiesService.getScriptProperties(), d = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'), k = 'ERRALERT_' + ec;
    if (p.getProperty(k) === d) return; p.setProperty(k, d);
    _nfAdminLineEmail('고객 화면 오류 ' + ec + (eid ? ' · 사고번호 ' + eid : '') + ' · 동작 ' + (act || '없음') + ' · 고객이 본 글 «' + String(text || '').slice(0, 80) + '»' + (why ? ' · 까닭 ' + String(why).slice(0, 140) : '') + ' · 같은 코드는 오늘 더 보내지 않아요(오류기록 시트에 다 남아요) / 오류 확인');
  } catch (e) {}
}
/* ★[ERR_ALERT_UNLOCK_1213 2026-12-13 CEO 17:48 · COO 18:32 · 4-2 제안] 오늘 우리 확인이 묶은 «하루 한 통» 칸 풀기 — 편집기에서 한 번 실행(95_notify 파일 → errAlertUnlockToday)
   스크립트 속성 화면은 읽기 전용이라 손으로 못 지운다. ERRALERT_X3 · ERRALERT_S3 두 줄만, 값이 오늘(KST) 날짜일 때만 지운다 · 다른 ERRALERT_(L3 등)는 건드리지 않는다 · 메일 · 문자 안 냄 · 로그 한 줄 */
function errAlertUnlockToday() { _requireAdmin();   // [ERR_ALERT_UNLOCK_1213]
  var p = PropertiesService.getScriptProperties(), d = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'), out = [];
  ['ERRALERT_X3', 'ERRALERT_S3'].forEach(function (k) {
    var v = p.getProperty(k);
    if (v === d) { p.deleteProperty(k); out.push(k + ' 지움(' + v + ')'); } else out.push(k + ' 그대로(' + (v == null ? '없음' : v) + ')');
  });
  var left = Object.keys(p.getProperties()).filter(function (k) { return /^ERRALERT_/.test(k); }).sort();
  var msg = '[ERR_ALERT_UNLOCK_1213] ' + out.join(' · ') + ' · 남은 ERRALERT_ ' + (left.length ? left.join(', ') : '없음');
  console.log(msg);
  return msg;
}
function adminErrLog(code, n, eid) { _requireAdmin();   // [ERR_CODE_GAS] 관리자 화면 — 오류기록 최근 n줄(개인코드 · 사고번호로 거른다) · 읽기 전용 · adminCall
  n = Math.max(1, Math.min(50, +n || 10)); code = String(code || '').trim().toUpperCase(); eid = String(eid || '').trim().toUpperCase();
  var sh = SpreadsheetApp.getActive().getSheetByName(ERR_LOG_SHEET); if (!sh || sh.getLastRow() < 2) return { ok: true, rows: [] };
  var last = sh.getLastRow(), from = eid ? 2 : Math.max(2, last - 2999), v = sh.getRange(from, 1, last - from + 1, 8).getDisplayValues(), out = [];   // [ERR_EID_ALL 2026-10-08] 사고번호는 시트 전체(5,000줄)에서 — 몇 주 지난 번호도 찾게
  for (var i = v.length - 1; i >= 0 && out.length < n; i--) {
    if (code && String(v[i][4]).toUpperCase() !== code) continue;
    if (eid && String(v[i][1]).toUpperCase() !== eid) continue;
    out.push({ at: v[i][0], eid: v[i][1], ec: v[i][2], act: v[i][3], code: v[i][4], text: v[i][5], why: v[i][6], extra: v[i][7] });
  }
  return { ok: true, rows: out };
}
