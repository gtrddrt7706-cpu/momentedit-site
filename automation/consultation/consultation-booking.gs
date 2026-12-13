/**
 * Moment Edit · 대면 상담 예약 시스템 (구글 캘린더 + 시트 + Apps Script)
 * ──────────────────────────────────────────────────────────────────────────
 * 청첩장 시스템(form-to-couple.gs)과 동일한 구글 스택입니다.
 * 메일·토큰·notifyStudio·writeCell·onEdit·트리거 패턴을 그 코드에서 그대로 가져왔습니다.
 *
 * [핵심 흐름]
 *   화면 A(신청) → 메일①(전용 URL) → 화면 B(날짜·시간 선택 + 입금) → 메일②(미쿠 알림+버튼)
 *     ├─ [✓ 승인하기]   → 메일③(예약 확정) + 캘린더 일정 생성 = ★예약 완료
 *     └─ [시간 변경 제안] → 화면 C(미쿠 변경입력) → 메일④(제안)
 *            ├─ [수락]        → 메일⑤(변경 확정) + 캘린더 갱신 = ★예약 완료
 *            └─ [다른 시간 보기] → 화면 B 재오픈 → 다시 선택
 *
 * [절대 원칙]
 *   1) 스케줄 비공개 — 전용 토큰 URL로만 접근(공개 시간표 없음)
 *   2) 확정 메일 = 완료 — 신청 ≠ 확정 (화면·메일 문구에 명시)
 *   3) 미쿠는 시트 직접편집 X — 메일 버튼 / 미니페이지로 처리(모바일)
 *   4) 화면 B 디자인 확정본 그대로 — 데이터 연동만
 *
 * [설치] 02_운영자 가이드 / SETUP 문서 참고.
 *   1. 새 구글 시트 → 확장프로그램 > Apps Script 에 이 파일들 붙여넣기
 *   2. CONFIG 의 [...] 값을 채운다 (계좌·주소·캘린더ID·미쿠 이메일·카톡)
 *   3. setupConsultation() 1회 실행 (시트 헤더 + 비밀키 + onEdit 트리거 생성)
 *   4. 배포 > 새 배포 > 웹 앱 (실행: 나 / 액세스: 모든 사용자) → 웹앱 URL 확보
 */

// ============================ STEP 1 · CONFIG 상수 ============================
// ⚠️ [...] placeholder 는 운영자가 직접 채웁니다. (임의 값 넣지 말 것)
const CONFIG = {
  // [P1.5 작업5] 고객 상태메일 토글 — 기본 OFF(마이페이지가 상태를 대체). 켜려면 true.
  SEND_CONFIRM_MAIL: true,                     // [고객 ON] 상담 확정 안내 (sendConfirmEmail) · 대면상담 확정 시 발송
  SEND_CHANGE_MAIL: false,                     // [고객 OFF·카톡] 변경제안 안내 (sendProposalEmail)
  SEND_CANCEL_MAIL: false,                     // [고객 OFF·카톡] 취소 안내 (sendCancelEmail)
  SEND_REMIND_MAIL: false,                     // [고객 OFF·카톡] 상담 D-1 리마인더 (sendReminderCustomer)
  SEND_CONTRACT_MAIL: false,                   // [고객 OFF·마이페이지+카톡] 계약서 도착 안내 (adminSendContract→고객)
  SEND_BALANCE_MAIL: false,                    // [고객 OFF·마이페이지+카톡] 잔금 안내 (70_journey 자동)
  SEND_ADMIN_MAIL: false,
  SEND_DAILY_BRIEF: true,                      // [관리자 ON·직송] 아침 운영 브리핑·주간 영수증 점검 · SEND_ADMIN_MAIL(건별 알림)과 별개로 하루 1통만. 끄려면 false.
                      // [관리자 전부 OFF·카톡] 신규신청·승인요청·확정·D-1브리핑·환불요청 + 오류알림(notifyStudio)까지 전부. true로 바꾸면 관리자 메일 전부 복구.
  // 참고 — 항상 발송(고객 ON): 신청 접수(sendSignupEmail) · 코드찾기/비번재설정(개인코드 안내). 둘은 토글 없이 상시 ON.
  SLOT_DURATION_MIN: 40,                       // 상담 길이(분)
  SLOTS_WEEKDAY: ['11:30', '14:50', '18:10', '19:30'],  // 평일 슬롯 (19:30 = 직장인 야간 상담)
  SLOTS_WEEKEND: ['18:20'],                    // 주말 슬롯 (저녁 1타임)
  DEPOSIT: 100000,                             // 예약금
  ACCOUNT: '기업 000-000-00000',                // 입금 계좌 · ⚠️ 임시값(기업은행), 실제 계좌번호로 교체 필요
  ACCOUNT_HOLDER: '모먼트에디트',                // ⚠️ 임시값(예금주)
  EXEC_URL: 'https://script.google.com/macros/s/AKfycbyR3n9MrPJNQfBDPDocq4VeUd8y78TtyrMTZ3a3g_eOmYwOIc6im5yXo3z1pJv7QgSBEQ/exec',  // 웹앱 /exec (mypage.html의 EXEC_URL과 동일) · webAppUrl()이 사용
  URL_VALID_DAYS: 7,                           // 전용 URL 유효기간
  CONFIRM_DEADLINE_HOURS: 24,                  // 변경·취소 기한 (상담 24시간 전까지)
  STUDIO_ADDRESS: '[정확한 도로명 주소]',        // 확정 메일에만 · 운영자 입력 예정
  KAKAO_URL: 'https://pf.kakao.com/_CfxcxlX/chat', // 모먼트에디트 채널 채팅 URL(2026-06-28 확정)
  ADMIN_EMAIL: 'huijun@momentedit.kr',          // 알림 받을 주소(정본) · 2026-06-29 contact@→huijun@ 변경(희준 업무메일)
  ADMIN_CC: [                                   // 비움 · 2026-06-29 미쿠는 CC 대신 huijun@ Gmail 전달(forwarding)로 수신 → GAS 메일 쿼터 절약(1통=1명)
  ],
  CALENDAR_ID: 'c_c6c2f76cd17c85e3ddfa4ded4ca3634b9fd3de774222171c0c30a850a0cfbf00@group.calendar.google.com',
};

// 날짜키('YYYY-M-D' 또는 Date)의 요일에 맞는 슬롯 배열 반환 (주말=토·일)
function slotsForDate(dateKeyOrDate) { _gsr_();
  var d = (dateKeyOrDate instanceof Date) ? dateKeyOrDate : parseDateTime(normalizeDateKey(dateKeyOrDate), '00:00');
  if (!d) return CONFIG.SLOTS_WEEKDAY;
  var wd = d.getDay(); // 0=일, 6=토
  return (wd === 0 || wd === 6) ? CONFIG.SLOTS_WEEKEND : CONFIG.SLOTS_WEEKDAY;
}

// 운영자 알림 CC 문자열 생성 — ADMIN_CC 중 유효한 주소만 콤마로 연결.
// placeholder([…])·빈값·정본(ADMIN_EMAIL)과 중복되는 주소는 제외.
function adminCc() { _gsr_();
  var list = CONFIG.ADMIN_CC;
  if (!list || !list.length) return '';
  var primary = String(CONFIG.ADMIN_EMAIL || '').trim().toLowerCase();
  var out = [];
  for (var i = 0; i < list.length; i++) {
    var a = String(list[i] || '').trim();
    if (!a || a.charAt(0) === '[') continue;        // 빈값/placeholder 제외
    if (a.indexOf('@') === -1) continue;            // 형식 안 맞으면 제외
    if (a.toLowerCase() === primary) continue;      // 정본과 중복 제외
    if (out.indexOf(a) === -1) out.push(a);         // 중복 제거
  }
  return out.join(',');
}

// 시스템 상수 (운영자가 건드릴 필요 없음)
const SYS = {
  SHEET_NAME: '상담예약',
  HEADER_ROW: 1,
  DATA_START_ROW: 2,
  SEARCH_DAYS: 365,                            // 달력 가능일 탐색 범위(앞으로 N일) — [SEARCH_DAYS_1Y] 120→365(1년)로 확대(2026-07-25 사용자 지시 · 4개월서 짤리던 예약 가능일을 1년까지 노출). 캘린더에 '상담가능' 일정이 그만큼 깔려 있어야 함(seedAllDaysUntil2027). 쿼리는 캐시(warmAvailCache 1분 트리거)로 커버
  AVAIL_KEYWORD: /상담\s*가능|consult|available/i, // 캘린더에서 '상담가능' 일정을 식별하는 키워드
  FROM_NAME: 'Moment Edit',
  EVENT_PREFIX: 'Moment Edit 상담 · ',
  PROP_SECRET: 'CONSULT_ACTION_SECRET',        // 관리자 버튼 서명용 비밀키 (setup 시 생성)
  // HTML 템플릿 파일명 (Apps Script 안의 HTML 파일 이름과 일치해야 함)
  HTML_A: 'ScreenA_apply',
  HTML_B: 'ScreenB_schedule',
  HTML_C: 'ScreenC_change',
};

// 시트 헤더 (STEP 2)
const HEADERS = [
  // 접수
  '신청일시', '상태', '입금확인',
  // 신청인
  '성함(신랑)', '성함(신부)', '연락처', '이메일',
  // 예식 희망 (신청상세 분리)
  '경로', '예식일자', '요일', '시간대', '하객', '디지털참석', '의상',
  // 상담 준비 (신청상세 분리)
  '분위기·스냅', '중요하게여김', '망설이는점', '준비상황', '참고링크', '자유메모',
  // 상담 일정
  '선택날짜', '선택시간', '그외가능시간대', '기타희망시간',
  // 확정
  '변경제안날짜', '변경제안시간', '변경제안메모', '확정일시', '취소일시', '환불계좌',
  // 동의
  '개인정보동의', '제출시각',
  // 식별
  '토큰', '캘린더이벤트ID', '개인코드',
  // [DRESS_PICK 2026-10-23] 시착 준비(입어 볼 두 벌 · JSON) — 운영 시트에는 저장할 때 맨 뒤에 붙는다(handleSaveDressPick)
  '시착준비',
  // [UTM_KEEP_1129 2026-11-29] 유입 꼬리표(«instagram / social / profile» 꼴) — 운영 시트에는 첫 꼬리표 신청 때 맨 뒤에 붙는다(submitApplication)
  '유입꼬리표'
];
// 신청상세(detail 문자열)의 '라벨' → 시트 컬럼 매핑 (폼 출력 라벨과 정확히 일치해야 함)
var DETAIL_MAP = {
  '알게 된 경로': '경로',
  '유입 꼬리표': '유입꼬리표',   // [UTM_KEEP_1129]
  '희망 예식 일자': '예식일자',
  '희망 요일': '요일',
  '희망 예식 시간대': '시간대',
  '예상 하객 인원': '하객',
  '디지털 참석': '디지털참석',
  '의상': '의상',
  '원하는 분위기 · 스냅 스타일': '분위기·스냅',
  '중요하게 생각하는 것': '중요하게여김',
  '망설여지는 점': '망설이는점',
  '현재 준비 상황': '준비상황',
  '참고 링크': '참고링크',
  '개인정보 동의': '개인정보동의',
  '신청 제출 시각': '제출시각'
};
// detail 문자열을 라벨별로 파싱해 { 컬럼명: 값 } 반환
function parseDetail(detail) { _gsr_();
  var out = {};
  String(detail || '').split('\n').forEach(function (line) {
    var i = line.indexOf(': ');
    if (i < 0) return;
    var label = line.slice(0, i).trim();
    var val = line.slice(i + 2).trim();
    if (DETAIL_MAP[label]) out[DETAIL_MAP[label]] = val;
  });
  return out;
}
// 상태값: 신청접수 / 시간선택완료 / 승인완료 / 변경제안 / 확정 / 취소
const ST = {
  APPLIED: '신청접수', PICKED: '시간선택완료', APPROVED: '승인완료',
  PROPOSED: '변경제안', CONFIRMED: '확정', CANCELLED: '취소'
};
// 슬롯이 "마감"으로 잠기는 상태(확정 흐름)
const LOCKED_STATES = [ST.APPROVED, ST.CONFIRMED];

// ============================ 웹앱 라우팅 (doGet) ============================
function doGet(e) { _SRV = true;
  try { if (typeof deployStamp === 'function') deployStamp(); } catch (_ds) {}   // [DEPLOY_STAMP]
  /* [ENTRY_ARGS_SRV 2026-10-09 라운드 5] 주소 값은 글자만 — 화면에서 doGet 을 바로 부르면 객체를 넘길 수 있다 */
  var p = {}; try { var _p0 = (e && e.parameter) || {}; for (var _k in _p0) if (Object.prototype.hasOwnProperty.call(_p0, _k)) p[_k] = _btnStr_(_p0[_k]); } catch (_pe) { p = {}; }
  try {
    if (p.admin === '1') return serveAdmin(e);       // [관리자 v1] 구글 로그인 + Admins 화이트리스트
    if (p.action === 'payconfirm') return servePayConfirm(p);   // [메일 원클릭] 입금 확인(서명·14일·멱등)
    // [LETTER_MERGED] 청첩장 16종·라이브·공유 미리보기의 부부 정보 조회(87_letter · 옛 Letter System 웹훅에서 옮김).
    //  ★반드시 아래 handleAction 보다 위 — action 이 붙은 GET 은 전부 메일 버튼으로 떨어진다.
    if (p.action === 'getCouple') { __ERR_ON = true; __ERR_ACT = 'getCouple'; __ERR_TOK = ''; }   // [ERR_CODE_GAS] 하객 청첩장 · 라이브의 예식 정보 조회도 실패 코드 · 오류기록(아래 줄은 LETTER_ROUTE 가 글자 그대로 지킨다 — 합치지 말 것)
    if (p.action === 'getCouple') return jsonOut(ltGetCouple(p));
    if (p.action === 'onoff') return _openNoticeOffPage_(p);   // [OPEN_NOTICE_MAIL_1129] 오픈 소식 수신 거부(확인 화면만)
    if (p.action) return handleAction(p);            // 메일 버튼(승인/변경/수락/재선택)
    if (p.page === 'schedule' && p.token) return serveScheduleB(p.token, p.me === '1'); // 화면 B (me=1: 마이페이지 진입)
    return serveApplyA();                             // 기본: 화면 A (신청 폼, 공개)
  } catch (err) {
    try { Logger.log('doGet 오류: ' + (err && err.stack || err && err.message || err)); } catch (_) {}
    if (p && p.action === 'getCouple') {   // ★[GETCOUPLE_JSON_ERR 2026-10-08 점검] 청첩장 · 라이브의 JSON 길은 예외도 JSON(G9 · 87_letter 미붙임이면 G3) — 종전엔 안내 HTML 이 나가 하객 화면은 «깨진 답 G7», 기록은 X9 로 갈렸다
      var _ge = String((err && err.message) || err || ''); __ERR_ON = true; __ERR_ACT = 'getCouple';
      return jsonOut({ ok: false, ecode: 'G' + (_cfgErr_(err) ? 3 : 9), eid: (typeof _errId === 'function') ? _errId() : '', _why: String((err && err.stack) || _ge).replace(/\s+/g, ' ').slice(0, 200), error: 'INTERNAL_ERROR' });   // ★[GETCOUPLE_CONTRACT 2026-10-08 점검 R2] 하객 화면(live · 청첩장 24장 hydrate)은 error === 'INTERNAL_ERROR' 로 «서버 사고»를 가른다 — 한글 글을 주면 «이 링크로는 예식을 찾을 수 없습니다»(링크 탓)로 떨어졌다(87_letter ltGetCouple 과 같은 약속)
    }
    var _gid = ''; try { if (typeof _errId === 'function') { var _gact = 'get:' + String(p.action || p.page || '').slice(0, 30); _gid = _errId(_gact); _errRecord(_gact, 'X9', '문제가 발생했습니다', String((err && err.stack) || (err && err.message) || err).replace(/\s+/g, ' ').slice(0, 200), _gid, ''); } } catch (_g) {}   // [ERR_CODE_GAS]
    return infoPage('문제가 발생했습니다', '잠시 후 다시 시도해 주세요. 계속되면 contact@momentedit.kr 로 문의해 주세요 (코드 X9' + (_gid ? ' · ' + _gid : '') + ')', false);   // 내부 예외 원문 비노출 · [ERR_ID_RECORDED 라운드 7] 번호가 없어도 코드는 남긴다
  }
}

// ───────────── 화면 A · 옛 상담 신청 폼 — ★은퇴했다. 안내 한 장만 보인다 ─────────────
/* ★★[APPLY_A_RETIRE 2026-10-09 점검 D-1] GAS 옛 신청서 화면(ScreenA_apply · /exec 를 인자 없이 열면 뜨던 화면) 재추가 금지 — 2026-10-09 점검으로 은퇴.
   신청은 momentedit.kr/inquiry.html(doPost signup → handleSignup)이 받는다 — 개인코드 · 고객 행 · 접수 메일 · 관리자 알림이 그 길에만 있다.
   옛 주소로 들어오면 새 신청서를 알려 주고, 옛 화면 캐시가 보낸 제출(submitApplication · doPost 의 action 없는 길)은 같은 안내로 거절한다.
   ScreenA_apply.html 파일은 지우지 않는다(점검 · 기록용) · 화면을 되살리지 말 것(ADMIN_BACKUP_RETIRE 와 같은 모양 · 제거 지시 보존 규칙) */
var APPLY_MOVED = '신청은 momentedit.kr 신청서에서 받아요', APPLY_URL = 'https://www.momentedit.kr/inquiry.html';
function serveApplyA() { _gsr_();
  var _mk = '[APPLY_A_RETIRE]';
  return infoPage('신청서가 옮겨졌어요', APPLY_MOVED + '.<br><a href="' + APPLY_URL + '" target="_top" style="display:inline-block;margin-top:18px;padding:13px 28px;border-radius:6px;background:#4E3F31;color:#fff;text-decoration:none;font-family:\'Noto Serif KR\',serif;font-size:14px;font-weight:500">신청서 열기</a>', true);
}

// ───────────── 화면 B · 스케줄 선택 (비공개 / 토큰) ★핵심 ─────────────
function serveScheduleB(token, fromMypage) { _gsr_();
  var sheet = getSheet();
  var colOf = buildHeaderIndex(sheet);
  var row = findRowByToken(sheet, colOf, token);

  // STEP 4-1) 토큰 검증 — 없거나 만료(URL_VALID_DAYS 초과)면 안내
  if (!row) return infoPage('유효하지 않은 링크입니다', '링크가 올바르지 않거나 신청 정보를 찾을 수 없습니다. 다시 신청해 주시거나 카카오톡으로 문의해 주세요.', false);
  if (isExpired(row.get('신청일시')) && !(String(row.get('상태') || '').trim() === ST.CANCELLED && _rebookOk_(row.get('개인코드')))) {   // [REBOOK_1130] 허용된 다시 예약은 처음 신청일과 상관없다
    return infoPage('링크 유효기간이 지났습니다', '전용 링크는 신청 후 ' + CONFIG.URL_VALID_DAYS + '일간만 유효합니다. 번거로우시겠지만 상담을 다시 신청해 주세요.', false);
  }

  var data = getAvailability();
  var server = {
    slotsWeekday: CONFIG.SLOTS_WEEKDAY,
    slotsWeekend: CONFIG.SLOTS_WEEKEND,
    duration: CONFIG.SLOT_DURATION_MIN,
    avail: data.avail,
    full: data.full,
    names: coupleNames(row),
    token: token,
    me: !!fromMypage,           // 마이페이지에서 진입했으면 완료 후 마이페이지로 복귀(세션 유지)
    /* ★★[REVISIT_PICKED 2026-09-20 점검 라운드 8] 이미 신청한 분이 다시 들어왔을 때
       «무엇이 접수돼 있는지»를 화면이 알 수 있게 내려준다 · 빼지 말 것.
       종전엔 server 에 현재 예약이 아예 없어서, 어제 11:30 을 신청한 분이 메일 링크로
       다시 들어오면 **백지 달력**을 봤다. 그 화면에는 계좌번호와 예약금 10만원이 같이 떠 있다.
       ★그리고 PICKED 단계에서 «고객»에게 가는 알림이 0건이다 — notifyKakao('admin.slotPicked')
         는 to:'admin' 이고(95_notify.gs), 고객 안내는 관리자 승인 뒤에야 나간다.
         즉 화면 모달을 닫는 순간 고객에게 남는 기록이 하나도 없다.
         입금까지 했다면 「내 신청이 어디 갔나」가 된다. 그래서 여기서 내려준다. */
    picked: (function () {
      var _st = String(row.get('상태') || '').trim();
      var _d = row.get('선택날짜'), _t = row.get('선택시간');
      if (!_d || !_t) return null;
      if (_st === ST.CANCELLED) return null;          // 취소 건은 «접수됨»으로 보이면 안 된다
      return { date: normalizeDateKey(_d), time: String(_t).trim(), status: _st };
    })(),
    /* [RESCHED_NOW 2026-10-09 점검 D-3 · 화면 B 도 같은 사실] 상담 예약금을 이미 냈나(입금 확인 · 카드 승인) — 화면이 예약금 · 계좌 칸을 걷고 «이미 받았어요»를 말한다 */
    depositPaid: (function () { try { return _consultDeposit(row, findCustomerByCode(String(row.get('개인코드') || '').trim())).paid; } catch (e) { return false; } })()
  };

  var t = HtmlService.createTemplateFromFile(SYS.HTML_B);
  t.names = coupleNames(row);
  t.account = CONFIG.ACCOUNT;
  t.holder = CONFIG.ACCOUNT_HOLDER;
  t.depositStr = formatWon(CONFIG.DEPOSIT);
  t.kakao = safeAttr(CONFIG.KAKAO_URL);
  t.serverJson = JSON.stringify(server).replace(/</g, '\\u003c'); // </script> 방어
  return t.evaluate()
    .setTitle('상담 일정 선택 · Moment Edit')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1.0, user-scalable=no')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// ───────────── 화면 C · 미쿠 변경입력 (토큰 + 서명) ─────────────
function serveChangeC(token, p) { _gsr_();
  var sheet = getSheet();
  var colOf = buildHeaderIndex(sheet);
  var row = findRowByToken(sheet, colOf, token);
  if (!row) return infoPage('예약을 찾을 수 없습니다', '토큰이 올바르지 않습니다.', false);

  var t = HtmlService.createTemplateFromFile(SYS.HTML_C);
  t.names = coupleNames(row);
  t.token = String(token || '').replace(/[^0-9A-Za-z_-]/g, '');   // [HTML_ESC_NAMES] 화면 C 의 스크립트에 그대로 들어간다 — 토큰(16진) · 서명(웹 안전 base64) 글자만
  t.sig = String((p && p.sig) || '').replace(/[^0-9A-Za-z_-]/g, '');
  t.curDate = row.get('선택날짜') || '';
  t.curTime = row.get('선택시간') || '';
  t.flex = row.get('그외가능시간대') || '';
  t.etc = row.get('기타희망시간') || '';
  return t.evaluate()
    .setTitle('시간 변경 제안 · Moment Edit')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1.0, user-scalable=no')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// ============================ 메일 버튼 액션 처리 ============================
function handleAction(p) { _gsr_();
  var token = p.token, action = p.action, sig = p.sig;
  var sheet = getSheet();
  var colOf = buildHeaderIndex(sheet);
  var row = findRowByToken(sheet, colOf, token);
  if (!row) return infoPage('예약을 찾을 수 없습니다', '링크가 올바르지 않습니다.', false);

  // 관리자(미쿠) 전용 액션은 서명 검증 — 고객 토큰만으로는 승인/변경 불가
  var adminActions = { approve: 1, change: 1, admincancelreq: 1, admindocancel: 1 };
  if (adminActions[action] && !verifySig_(token, action, sig)) {
    return infoPage('권한이 없습니다', '관리자 전용 링크입니다. 알림 메일의 버튼으로 다시 시도해 주세요.', false);
  }
  // 고객 액션도 가볍게 서명 검증
  var custActions = { accept: 1, reselect: 1, cancelreq: 1, docancel: 1 };
  if (custActions[action] && !verifySig_(token, action, sig)) {
    return infoPage('링크가 올바르지 않습니다', '메일의 버튼으로 다시 시도해 주세요.', false);
  }

  /* [BTN_STATE_FIRST 2026-10-09 라운드 4] 이미 끝났거나 취소된 예약의 승인 · 수락 링크는 단추 대신 지금 상태를 보여 준다(열기만 해서는 아무것도 바꾸지 않는다) */
  var _st0 = String(row.get('상태') || '').trim();
  if (action === 'approve' || action === 'accept') {
    if (_st0 === ST.CANCELLED) return infoPage('이미 취소된 예약입니다', _whoWhen_(row) + (action === 'approve' ? '<br>승인할 수 없어요 · 다시 진행하려면 고객이 새로 신청해야 해요' : '<br>다시 예약을 원하시면 새로 신청해 주세요.'), false);   // [CANCEL_SAME_WORDS 라운드 7] 같은 상태는 같은 제목 · 본문은 누구 · 언제
    if (_st0 === ST.CONFIRMED || (action === 'approve' && _st0 === ST.APPROVED)) { var _hp = (action === 'approve') ? _btnFailPeek_('B_' + _btnStr_(token), '확정 메일과 캘린더를') : ''; return infoPage('이미 확정된 예약입니다', esc(coupleNames(row)) + ' 님<br>' + prettyDate(row.get('선택날짜')) + ' · ' + esc(row.get('선택시간')) + (_hp ? '<br>' + _hp : ''), true); }   // [BTN_AFTER_FAIL] 다시 열어도 앞선 오류를 말한다(지우지 않는다 · 메일 검사기가 먼저 열어도 남게)
    if (action === 'approve' && _st0 === ST.PROPOSED) return infoPage('변경 제안을 보낸 예약입니다', '고객이 제안 시간을 수락하면 확정돼요.', false);
    if (action === 'accept' && _st0 !== ST.PROPOSED) return infoPage('처리할 제안이 없습니다', '이 제안은 이미 처리되었거나 일정이 바뀌었습니다.<br>현재 잡힌 일정은 확정 메일을 확인해 주세요.', false);
    if (action === 'accept' && (!row.get('변경제안날짜') || !row.get('변경제안시간'))) return infoPage('제안된 시간이 없습니다', '변경 제안 정보를 찾을 수 없습니다.', false);
    if (action === 'approve' && (!row.get('선택날짜') || !row.get('선택시간'))) return infoPage('선택된 시간이 없습니다', '고객이 아직 시간을 선택하지 않았습니다.', false);
  }
  switch (action) {
    case 'approve':  return _mailConfirmPage_('예약을 승인할까요?', esc(coupleNames(row)) + ' 님<br>' + esc(prettyDate(row.get('선택날짜'))) + ' · ' + esc(row.get('선택시간')), '승인하기', { action: 'approve', token: token, sig: sig });   // [MAIL_BTN_CONFIRM] 열기만 해서는 승인하지 않는다
    case 'change':   return serveChangeC(token, p);
    case 'accept':   return _mailConfirmPage_('제안드린 시간으로 확정할까요?', esc(coupleNames(row)) + ' 님<br>' + esc(prettyDate(row.get('변경제안날짜'))) + ' · ' + esc(row.get('변경제안시간')), '이 시간으로 확정하기', { action: 'accept', token: token, sig: sig });   // [MAIL_BTN_CONFIRM] 제안 시간을 보여 준다(actAccept 가 쓰는 칸)
    case 'reselect': return serveScheduleB(token); // [다른 시간 보기] → 화면 B 재오픈
    case 'cancelreq': return serveCancelD(token, row);       // 고객 [예약 취소] → 취소 신청 화면 D
    case 'docancel':  return doCustomerCancel(sheet, colOf, row, p); // 취소 확정(계좌 제출)
    case 'admincancelreq': return serveAdminCancelD(token, row);     // 관리자 [예약 취소] → 확인 화면
    case 'admindocancel':  return doAdminCancel(sheet, colOf, row);  // 관리자 취소 확정
    default:         return infoPage('알 수 없는 요청', '', false);
  }
}

// [✓ 승인하기] / 시트에서 상태를 '승인완료' 또는 '확정'으로 변경 시
// → 캘린더 일정 생성 + 고객 확정 메일 + 운영자 브리프.
// enteredStatus: 시트에서 직접 입력한 상태값(있으면 그 라벨 유지). 버튼/메일 경로면 생략→'승인완료'.
// [P1.5 ★③] 단일 전이 함수 — 상담행 상태 변화 → Customers 현재단계(10) 갱신을 이 함수 한 곳으로(산재 금지).
// transition: 'confirm'(상담/촬영확정) · 'complete'(상담완료) · 'contract'(계약완료) · 'paid'(입금완료) · 'produce'(제작중) · 'cancel'(취소). 상품타입 보고 라벨 매핑.
// 예외상태(취소·노쇼·미계약)는 정상 자동전이가 덮지 않음(가드). P1.5=수동/래퍼 호출, P2=자동배치가 같은 함수 호출.
/* ★★[REBOOK_1130 2026-11-30 J-1129-174 · 대표님 승인 · 부장 확인] 관리자 취소 뒤 «다시 예약하기»(고객 길).
   · REBOOK_ON 이 꺼져 있으면 지금 그대로(취소된 예약은 submitSchedule 이 거절 · 마이페이지 단추 없음).
   · 허용 표시는 스크립트 속성 REBOOK_OK_<개인코드>(값 = 허용한 시각) — 관리자 취소 화면 체크 · 저장은 7부. 없으면 허용 안 함.
   · 예약금(상담 예약 «입금확인» = 확인 · 동의기록.환불완료 없음 = 환불 송금 전)은 고객이 고른다(기본 없음 · 부장 11/30):
       use = 받은 예약금을 새 예약에 씀 → 환불 계좌 칸을 비움(거둠) · 입금확인 그대로
       refund = 환불은 그대로 받고 새로 냄 → 입금확인을 비우고 새 예약금 안내 · 환불 대상은 동의기록.rebookDeposit 로 남김(관리자 홈 환불 줄은 7부가 이것을 봄)
     이미 환불 끝(동의기록.환불완료) → 입금확인 · 환불완료를 비우고 새 예약금(되취소 때 환불 큐가 막히지 않게) */
var REBOOK_ON = true;   // [REBOOK_ON_1130 · CEO 15:52 켜기 조건 충족] [REBOOK_1130] 켜는 날 대표님 승인(예약금 두 갈래) + T26 재검수(3-0) 뒤 한 줄 PR
function _rebookOk_(code) {   // [REBOOK_1130] 스위치 + 관리자 허용 표시
  if (!REBOOK_ON) return false;
  code = String(code || '').trim().toUpperCase(); if (!code) return false;
  try { return !!String(PropertiesService.getScriptProperties().getProperty('REBOOK_OK_' + code) || '').trim(); } catch (e) { return false; }
}
function _rebookPlan_(row) {   // [REBOOK_1130] 판정만 — {kind:'none'|'use'|'refund'|'refunded', error}
  var code = String(row.get('개인코드') || '').trim().toUpperCase();
  var cust = null; try { cust = findCustomerByCode(code); } catch (e) {}
  var rec = cust ? _parseJsonSafe(cust.get('동의기록')) : {};
  var paid = String(row.get('입금확인') || '').trim() === '확인';
  if (!paid) return { kind: 'none' };
  if (rec.환불완료) return { kind: 'refunded' };
  var pick = String((rec.rebookDeposit || {}).pick || '');
  if (pick !== 'use' && pick !== 'refund') return { error: '받은 예약금을 어떻게 할지 마이페이지에서 먼저 골라 주세요.' };
  return { kind: pick };
}
function _rebookApply_(sheet, colOf, row, plan) {   // [REBOOK_1130] 슬롯을 잡은 뒤에만 부른다
  var code = String(row.get('개인코드') || '').trim().toUpperCase();
  if (plan.kind === 'use') { if (colOf['환불계좌']) writeCell(sheet, colOf, row.num, '환불계좌', ''); }
  if (plan.kind === 'refund' || plan.kind === 'refunded') writeCell(sheet, colOf, row.num, '입금확인', '');
  try {
    var cust = findCustomerByCode(code);
    if (cust) {
      var cs = getCustomersSheet(), co = buildHeaderIndex(cs), rec = _parseJsonSafe(cust.get('동의기록'));
      var log = Array.isArray(rec.rebookLog) ? rec.rebookLog : [];
      log.push({ at: fmtKST(new Date()), deposit: plan.kind, refundDone: rec.환불완료 || '' });
      rec.rebookLog = log.slice(-10);
      if (plan.kind === 'refunded') delete rec.환불완료;   // 지난 환불은 rebookLog 에 남는다
      if (plan.kind !== 'refund') delete rec.rebookDeposit;   // refund 는 7부 환불 줄이 본다
      touchCustomer(cs, co, cust.num, { '동의기록': JSON.stringify(rec) });
    }
  } catch (e) { Logger.log('REBOOK 기록 실패: ' + (e && e.message)); }
  setCustomerStage(code, 'rebook');
  try { PropertiesService.getScriptProperties().deleteProperty('REBOOK_OK_' + code); } catch (e) {}   // 허용은 한 번만
  try { _recordHandler(code, '다시 예약(관리자 취소 뒤) · 예약금 ' + plan.kind); } catch (e) {}
}
function setCustomerStage(code, transition) { _gsr_();
  code = String(code || '').trim().toUpperCase();
  if (!code) return false;
  var rowObj = findCustomerByCode(code);    // platform/20 · Customers 행
  if (!rowObj) return false;
  var sheet = getCustomersSheet();           // platform/10
  var colOf = buildHeaderIndex(sheet);
  var isSnap = (String(rowObj.get('상품타입') || '').trim() === '웨딩스냅');
  var MAP = {
    confirm:  isSnap ? '촬영확정' : '상담확정',
    fitting:  '시착',                        // [⑧] 시착 동의서 발송 → 상담확정→시착 (시그 전용)
    complete: '상담완료',                    // 시그 전용(스냅 '촬영완료'는 event 전이로 · 아래)
    contract: '계약완료',                    // [02-3] 계약서 서명 완료 → 계약완료
    paid:     '입금완료',                    // [02-4] 계약금 입금 확인 → 입금완료
    produce:  '제작중',                      // [03] 제작 기초정보 시작 → 제작중
    event:    isSnap ? '촬영완료' : '예식완료',  // [⑧관리자] 예식/촬영 완료 처리(제품 분기) · adminMarkEventDone
    deliver:  '결과물전달',                  // [⑧관리자] 결과물 전달 완료 · adminMarkDelivered
    /* ★★[STAGE_REVIEW_DOOR 2026-08-18 stage-reach 도달성 검사가 남긴 마지막 붉은 줄]
       '후기'는 STAGE_FLOW 의 마지막 칸인데 **아무 동작도 이 칸으로 올려 주지 않았다.**
       화면·가드·아카이브는 전부 '후기'를 알고 있었는데(RESULT_STAGES·SURVEY_STAGE_BOTH·
       RESULT_LINK_REVIEW) 문만 없었다 — 그래서 강제변경으로만 닿는 방이었다.
       뜻을 이렇게 정한다: **결과물전달 = 후기를 기다리는 중 · 후기 = 여정이 끝난 자리.**
       그래서 문은 «후기 마감»(고객 제출 또는 관리자 넘기기) 하나뿐이다. */
    review:   '후기',
    cancel:   '취소',
    rebook:   '신청접수'   // ★[REBOOK_1130 J-1129-174] 관리자 취소 뒤 «다시 예약하기» — «취소»에서만 · 상담 흐름 처음으로
  };
  var newStage = MAP[transition] || transition;
  var cur = String(rowObj.get('현재단계') || '').trim();
  var EX = ['취소', '노쇼', '미계약'];
  if (transition === 'rebook' && cur !== '취소') return false;   // [REBOOK_1130] 다시 예약은 «취소»에서만
  if (EX.indexOf(cur) !== -1 && transition !== 'cancel' && transition !== 'rebook') return false;  // 예외→정상 자동전이 금지(다시 예약 · rebook 하나만 예외 · 허용 표시는 _rebookOk_ 가 본다)
  if (cur === newStage) return true;          // 멱등
  // [최고수위 보호] 정상 경로에서 이미 더 진행된 단계면 역행 금지 — 예약 재승인·변경수락(confirm 전이)이 시착/상담완료/계약완료 등을 상담확정으로 되돌리지 않게.
  if (transition !== 'cancel') {
    var _flow = stageFlowFor(String(rowObj.get('상품타입') || '').trim());
    var _ci = _flow.indexOf(cur), _ni = _flow.indexOf(newStage);
    if (_ci !== -1 && _ni !== -1 && _ni < _ci) return true;   // 역행 무시 · 현재(더 진행된) 단계 유지
    // ★STAGE_FLOW_FENCE(2026-07-25 코워크 교차검증 관찰1): 이 상품 흐름에 없는 단계는 쓰지 않는다(마지막 방어선).
    //   근거: 흐름 밖 값이 들어가면 stageIndex=-1 → 고객 진행바 붕괴 + 관리자 파이프라인서 고객 소실.
    //   지금까지는 호출부마다 '스냅 차단' 가드를 기억해야 성립했고, 그 기억에 의존하다 실제로 뚫렸다(스냅+청첩장).
    //   예외 단계(취소·노쇼·미계약)는 흐름 밖이 정상이라 transition==='cancel'은 위 분기에서 이미 면제됨.
    //   호출부 전수 확인: 전달값은 MAP 키(confirm·fitting·complete·contract·paid·produce·event·deliver·cancel)뿐 — 원시 단계 문자열 없음.
    if (_ni === -1) { try { Logger.log('STAGE_FLOW_FENCE 차단: ' + code + ' · ' + transition + '→' + newStage + ' (상품=' + String(rowObj.get('상품타입') || '') + ' · 흐름에 없는 단계)'); } catch (e) {} return false; }
  }
  touchCustomer(sheet, colOf, rowObj.num, { '현재단계': newStage });    // platform/20
  return true;
}

// 운영자 수동 '상담완료' 처리 호출구(④ 수동 우선). 편집기에서 개인코드 넣고 실행 / P6 UI가 호출. (자동배치는 P2)
function markConsultDone(personalCode) { _requireAdmin();
  var ok = setCustomerStage(personalCode, 'complete');
  Logger.log(ok ? ('상담완료 전이 OK: ' + personalCode) : ('전이 실패(코드없음/예외상태): ' + personalCode));
  return ok;
}

function actApprove(sheet, colOf, row, enteredStatus) { _gsr_();
  var dateKey = row.get('선택날짜'), time = row.get('선택시간');
  if (!dateKey || !time) return infoPage('선택된 시간이 없습니다', '고객이 아직 시간을 선택하지 않았습니다.', false);

  // [P1.5 작업6] Lock + 점유 재확인으로 더블 확정 0. 점유확인~쓰기를 원자적으로.
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal('예약'); } catch (_e) {} return infoPage('다른 처리가 진행 중이에요', '잠시 후 다시 눌러 주세요 (코드 B1)', false, true); }   // [MAIL_RETRY] · [MAIL_SAME_WORDS] 세 단추 같은 말 단추를 되살린다
  try {
    row = _rowFresh_(sheet, colOf, row);   // [LOCK_REREAD] 잠금을 잡은 뒤 같은 예약을 다시 읽어 판단한다
    if (!row) return infoPage('예약을 찾을 수 없습니다', '예약 정보가 바뀌었어요. 관리자 페이지에서 확인해 주세요.', false);
    dateKey = row.get('선택날짜'); time = row.get('선택시간');
    if (!dateKey || !time) return infoPage('선택된 시간이 없습니다', '고객이 아직 시간을 선택하지 않았습니다.', false);
    // 중복 처리 차단은 "상태가 이미 승인완료/확정"인 경우에만.
    // (고객이 시간을 다시 골라 재승인 대기 중이면 상태는 '시간선택완료' → 아래로 진행해 갱신)
    var curStatus = String(row.get('상태') || '').trim();
    var targetStatus = (enteredStatus === ST.CONFIRMED) ? ST.CONFIRMED : ST.APPROVED;

    if (curStatus === ST.APPROVED || curStatus === ST.CONFIRMED) {
      writeCell(sheet, colOf, row.num, '상태', targetStatus);
      return infoPage('이미 확정된 예약입니다', esc(coupleNames(row)) + ' 님<br>' + prettyDate(dateKey) + ' · ' + esc(time) + '<br>(메일·캘린더는 다시 보내지 않았습니다.)', true);   // [HTML_ESC_NAMES] 고객 글은 늘 esc · [BTN_AFTER_FAIL] «이미 처리되어»라고 장담하지 않는다
    }
    if (curStatus === ST.CANCELLED) {  // [관리자 v1 · 개선 K] 취소건 승인 차단 · 메일버튼·관리자 양쪽 보호(되살아남 방지)
      return infoPage('이미 취소된 예약입니다', _whoWhen_(row) + '<br>승인할 수 없어요 · 다시 진행하려면 고객이 새로 신청해야 해요', false);   // [CANCEL_SAME_WORDS 라운드 7] 승인 · 수락 길은 빨강(누른 일이 안 됐다) · 취소 길은 초록(이미 취소됐다)
    }
    if (curStatus === ST.PROPOSED) return infoPage('변경 제안을 보낸 예약입니다', '고객이 제안 시간을 수락하면 확정돼요.', false);   // [BTN_STATE_FIRST] 관리 화면과 같은 규칙 — 승인하면 보낸 제안이 떠 버린다

    // ★ (가)의 완성 — 승인 직전, 같은 슬롯에 이미 LOCKED(승인완료·확정)인 '다른' 행이 있으면 차단.
    //   PICKED 둘이 통과해도 여기서 두 번째 승인을 막아 더블 확정 0.
    if (_slotTaken(dateKey, time, row.num)) {
      return infoPage('그 시간은 방금 마감됐어요',
        esc(coupleNames(row)) + ' 님<br>' + prettyDate(dateKey) + ' · ' + esc(time) + '<br>다른 예약이 먼저 확정됐어요 · <b>변경 제안</b>을 보내 주세요.', false);   // [HTML_ESC_NAMES] · [MAIL_BOX_STEADY] 폰 네 줄 안
    }

    writeCell(sheet, colOf, row.num, '입금확인', '확인');
    writeCell(sheet, colOf, row.num, '상태', targetStatus);
    writeCell(sheet, colOf, row.num, '확정일시', new Date());
    /* [APPROVE_PARTIAL 2026-10-09 라운드 3] 상태를 쓴 뒤의 뒷일은 하나가 실패해도 나머지를 끝까지 한다(캘린더가 실패해도 확정 메일은 간다).
       빠진 것은 결과 글 · 관리자 메일로 알리고, 다시 누르게 하지 않는다 — 다시 누르면 «이미 확정»이 빠진 일을 덮는다. */
    var _miss = [];
    // syncCalendarEvent: 기존 이벤트ID가 있으면 그 일정을 새 날짜·시간으로 갱신, 없으면 새로 생성
    var _cal = null; try { _cal = syncCalendarEvent(sheet, colOf, row.num, dateKey, time, coupleNames(row), row.get('연락처'), true); } catch (eC) { _cal = false; _CAL_ERR = String((eC && eC.message) || eC); }
    if (_cal === false) _miss.push('캘린더');   // [CAL_RESULT]
    try { _bustAvailCache(); } catch (eB) {}   // 슬롯 마감 → 가능일 캐시 무효화

    var _mailErr = '';
    try {
      sendConfirmEmail_(row.get('이메일'), coupleNames(row), dateKey, time, false, row.get('토큰'), row);
    } catch (mailErr) { _miss.push('확정 메일'); _mailErr = String((mailErr && mailErr.message) || mailErr); }
    try { sendStudioBriefEmail(row, dateKey, time); } catch (e3) { Logger.log('운영자 상담준비 메일 실패: ' + e3.message); }
    try { setCustomerStage(String(row.get('개인코드') || '').trim(), 'confirm'); } catch (eS) { _miss.push('마이페이지 단계'); }  // ★③ Customers 현재단계 → 상담/촬영확정
    try { notifyKakao('cust.consultConfirmed', String(row.get('개인코드') || '').trim(), { date: dateKey, time: time }); } catch (eK) { _miss.push('카톡'); }  // 고객: 상담/촬영 확정(카톡 · 메일과 동시 구간)
    if (_miss.length) {
      /* [APPROVE_PARTIAL] 한 번 누름에 관리자 알림 한 통(빠진 것 · 확정 메일 받는 곳 · 오류를 함께) + 고객 처리이력 한 줄 */
      try { notifyStudio('[상담] 승인 뒤 일부 실패', coupleNames(row) + ' 님 · ' + dateKey + ' ' + time + '\n안 된 것: ' + _miss.join(', ') + '\n승인은 처리됐습니다 · 이것만 직접 해 주세요.' + (_mailErr ? '\n고객에게 직접 안내해 주세요 · 확정 메일 받는 곳: ' + String(row.get('이메일') || '').slice(0, 60) + ' · 오류: ' + String(_mailErr).slice(0, 60) : '') + (_cal === false ? '\n캘린더 오류: ' + String(_CAL_ERR).slice(0, 60) : '')); } catch (eN) {}   // [NOTICE_HEAD_FIRST] 할 일을 앞에 · 오류 글은 뒤에 짧게(알림 메일은 앞 300자만 싣는다)
      _partialNote_(row, '승인', _miss);
      var _pp = infoPage('빠진 것이 있어요', esc(coupleNames(row)) + ' 님 승인은 됐어요<br>안 된 것: ' + _missHtml_(_miss) + '<br>이것만 직접 해 주세요 (코드 B4)', false);   // [APPROVE_PARTIAL] · [MAIL_SAME_WORDS] 관리 화면 창과 같은 이름
      _LAST_INFO.partial = _miss.slice();
      return _pp;
    }
    return infoPage('승인 완료', esc(coupleNames(row)) + ' 님께 예약 확정 메일을 보냈습니다.<br>' + prettyDate(dateKey) + ' · ' + esc(time) + (_cal === true ? '<br>캘린더에도 일정이 등록되었습니다.' : ''), true);   // [HTML_ESC_NAMES] · [CAL_RESULT] 캘린더는 된 것만 말한다
  } finally {
    try { SpreadsheetApp.flush(); } catch (eF) {}   // [LOCK_REREAD] 다음 누름이 잠금 뒤 다시 읽을 때 이 쓰기가 보이게
    try { lock.releaseLock(); } catch (e) {}
  }
}
function _rowFresh_(sheet, colOf, rw) {   // [LOCK_REREAD 2026-10-09 점검] 잠금을 잡은 뒤 같은 예약을 다시 읽는다 — 같은 줄을 먼저(토큰이 같으면 그 줄) · 줄이 밀렸으면 토큰으로 · 못 읽으면 받은 그대로
  try {
    var t = String(rw.get('토큰') || '').trim();
    var same = (typeof rw.num === 'number') ? row(sheet, colOf, rw.num) : null;
    if (same && (!t || String(same.get('토큰') || '').trim() === t)) return same;
    var f = t ? findRowByToken(sheet, colOf, t) : null;
    return f || null;   // [LOCK_REREAD] 그 줄이 다른 예약이 됐고 토큰으로도 못 찾으면 쓰지 않는다(지워진 예약 · 밀린 줄)
  } catch (e) { return rw; }
}
function _infoText_(li) {   // [ACCEPT_RESULT] 결과 글(infoPage)을 관리 화면 · 마이페이지가 쓰는 한 줄 글로
  /* [INFO_TEXT_SEP 2026-10-09 라운드 6] 줄바꿈은 « · »로(문장 끝 «.» 뒤면 띄어쓰기만) — «바뀌었어요 contact@…»처럼 두 문장이 붙지 않게 */
  var t = String((li && li.title) || ''), b = String((li && li.body) || '').replace(/([.!?])\s*(<br\s*\/?>\s*)+/gi, '$1 ').replace(/(<br\s*\/?>\s*)+/gi, ' · ').replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  return b ? (t + ' · ' + b) : t;
}
function _missHtml_(miss) {   // [MISS_NOWRAP 2026-10-09 라운드 6] «확정 메일» · «마이페이지 단계»가 줄 끝에서 갈리지 않게 — 항목 안 띄어쓰기는 붙는 칸
  return (miss || []).map(function (m) { return esc(String(m)).replace(/ /g, '&nbsp;'); }).join(', ');
}
function _whoWhen_(row) {   // [CANCEL_SAME_WORDS 2026-10-09 라운드 6] «이미 취소» 화면의 본문 — 제목을 되풀이하지 않고 누구 · 언제
  var d = row.get('선택날짜'), t = row.get('선택시간');
  return esc(coupleNames(row)) + ' 님' + (d ? '<br>' + prettyDate(d) + ' · ' + esc(t) : '');
}
function _partialNote_(row, what, miss) {   // [APPROVE_PARTIAL] 빠진 일은 고객 처리이력에도 한 줄 — 결과 창 · 메일이 지나가도 고객 상세에 남는다
  try {
    var code = String(row.get('개인코드') || '').trim().toUpperCase(); if (!code) return;
    var cust = findCustomerByCode(code); if (!cust) return;
    var cs = getCustomersSheet(), co = buildHeaderIndex(cs), prev = String(cust.get('처리이력') || '');
    var line = '[' + fmtKST(new Date()) + '] ' + what + ' · 안 된 것: ' + miss.join(', ') + ' (코드 B4)';
    touchCustomer(cs, co, cust.num, { '처리이력': prev ? (prev + '\n' + line) : line });
  } catch (e) {}
}

// [수락] (변경 제안에 대한 고객 수락) → 상태=확정 + 캘린더 갱신 + 변경 확정 메일⑤
function actAccept(sheet, colOf, row) { _gsr_();
  /* [LOCK_REREAD 2026-10-09 점검] 잠금을 먼저 잡고 같은 예약을 다시 읽은 뒤 판단한다 — 겹친 두 번째 누름이 낡은 상태로 다시 확정 · 메일을 내지 않게.
     잠금을 못 잡으면 진행하지 않고 다시 누르게 한다. */
  var _acLock = LockService.getScriptLock();
  try { _acLock.waitLock(10000); } catch (eL) { try { lockBusySignal('예약'); } catch (_e) {} return infoPage('다른 처리가 진행 중이에요', '잠시 후 다시 눌러 주세요 (코드 B1)', false, true); }   // [MAIL_RETRY]
  try {
  row = _rowFresh_(sheet, colOf, row);
  if (!row) return infoPage('예약을 찾을 수 없습니다', '예약 정보가 바뀌었어요<br>contact@momentedit.kr 로 문의해 주세요', false);   // [LOCK_REREAD]
  var curStatus = String(row.get('상태') || '').trim();
  // 이미 확정/취소된 건 재처리 안 함 (버튼 2번 클릭·새로고침 시 메일 중복 방지)
  if (curStatus === ST.CONFIRMED) {
    return infoPage('이미 확정된 예약입니다', esc(coupleNames(row)) + ' 님<br>' + prettyDate(row.get('선택날짜')) + ' · ' + esc(row.get('선택시간')), true);   // [HTML_ESC_NAMES]
  }
  if (curStatus === ST.CANCELLED) {
    return infoPage('이미 취소된 예약입니다', _whoWhen_(row) + '<br>다시 예약을 원하시면 새로 신청해 주세요.', false);   // [CANCEL_SAME_WORDS 라운드 7]
  }
  /* ★★[ACCEPT_GUARDED 2026-08-26 상담 흐름 점검 C1·C2] 수락 경로만 무방비였다.
     승인(actApprove)은 락 + 슬롯 확인 + 상태 재확인을 다 하는데, 이 함수는 셋 다 없었다:
       ①상태 가드가 확정·취소만 → **승인완료 뒤에도** 낡은 [수락] 메일 클릭이 확정 예약을
         옛 제안 시간으로 조용히 옮겼다(캘린더 이동 + 확정 메일 재발송까지)
       ②슬롯 확인 없음 → 그 사이 다른 팀이 확정된 같은 시간으로 **더블 확정**
       ③락 없음 → 승인과 수락이 겹치면 서로 덮어씀
     ★수락은 «변경제안» 상태에서만 유효하다 — 제안이 살아 있는 유일한 상태다.
     ★수락 후 제안 칸을 비운다(C2) — 저장소 전체에 이 두 칸을 지우는 코드가 없어,
       낡은 제안이 영원히 살아 재수락으로 확정을 뒤엎을 수 있었다. */
  if (curStatus !== ST.PROPOSED) {
    return infoPage('처리할 제안이 없습니다', '이 제안은 이미 처리되었거나 일정이 바뀌었습니다.<br>현재 잡힌 일정은 확정 메일을 확인해 주세요.', false);
  }
  var nd = row.get('변경제안날짜'), nt = row.get('변경제안시간');
  if (!nd || !nt) return infoPage('제안된 시간이 없습니다', '변경 제안 정보를 찾을 수 없습니다.', false);
  /* ★시그니처 주의: _slotTaken(dateKey, time, exceptRowNum) — 시트 인자가 없다(내부에서 연다).
     처음에 (sheet, colOf, …)로 불렀다가 normalizeDateKey(sheet)가 falsy 라 **항상 통과**했다(자가 검증에서 잡음). */
  if (typeof _slotTaken === 'function' && _slotTaken(nd, nt, row.num)) {
    /* [ACCEPT_SLOT_NOTICE 2026-10-09 라운드 4] 고객에게 «다시 제안드릴게요»라고 하는 대신 스튜디오가 알게 한다(관리 화면에서 누른 것이면 그 화면이 말한다) */
    if (!(typeof _CURRENT_ADMIN !== 'undefined' && _CURRENT_ADMIN)) { try { notifyStudio('[상담] 변경 수락 실패 · 제안 시간 마감', coupleNames(row) + ' · ' + nd + ' ' + nt + '\n다른 예약이 먼저 확정됐어요 · 다른 시간을 다시 제안해 주세요.'); } catch (eN) {} }
    return infoPage('그 시간은 방금 마감됐어요', '다른 시간을 다시 제안드릴게요.', false);
  }

  writeCell(sheet, colOf, row.num, '선택날짜', nd);
  writeCell(sheet, colOf, row.num, '선택시간', nt);
  writeCell(sheet, colOf, row.num, '상태', ST.CONFIRMED);
  writeCell(sheet, colOf, row.num, '확정일시', new Date());
  var _miss = [];   // [APPROVE_PARTIAL] 상태를 쓴 뒤의 뒷일은 하나가 실패해도 나머지를 끝까지
  var _cal = null; try { _cal = syncCalendarEvent(sheet, colOf, row.num, nd, nt, coupleNames(row), row.get('연락처'), true); } catch (eC) { _cal = false; _CAL_ERR = String((eC && eC.message) || eC); }
  if (_cal === false) _miss.push('캘린더');   // [CAL_RESULT]
  try { _bustAvailCache(); } catch (eB) {}   // 변경 확정 → 가능일 캐시 무효화

  var _mailOk = true, _mailErr = '';
  try {
    sendConfirmEmail_(row.get('이메일'), coupleNames(row), nd, nt, true, row.get('토큰'), row);
  } catch (mailErr) { _mailOk = false; _miss.push('확정 메일'); _mailErr = String((mailErr && mailErr.message) || mailErr); }
  try { sendStudioBriefEmail(row, nd, nt); } catch (e3) { Logger.log('운영자 상담준비 메일 실패: ' + e3.message); }
  try { setCustomerStage(String(row.get('개인코드') || '').trim(), 'confirm'); } catch (eS) { _miss.push('마이페이지 단계'); }  // ★③ 변경수락→확정도 동일 전이
  /* [ACCEPT_DEP_ALERT 2026-09-26 통합 점검 L4] 변경 제안을 수락해 확정된 예약은 예약금 입금확인 칸을 채울 계기가 없다 —
     승인(actApprove)은 확정과 함께 입금확인을 적지만 수락은 적지 않는다(적는 곳은 actApprove · 98_pay_card 둘뿐).
     칸이 빈 채로 두면 두 분 상담 카드엔 예약금 금액만 보이고(사장님 결정 ㉚ · [ACCEPT_DEP_ALERT] 채우면 «입금 확인됐어요»), 현금영수증 발급 대기·환불 기수령액에서 예약금이 빠진다(admin DEPOSIT_TICK).
     → 칸이 비어 있으면 관리자에게 메일 한 통. ★자동으로 채우지 않는다 — 입금은 통장을 본 사람만 확인할 수 있다.
     ★스냅은 상담 예약금이 없어 건너뛴다(admin depositTick 도 시그니처만 본다). 메일이 실패해도 확정은 그대로다. */
  try {
    var _adCode = String(row.get('개인코드') || '').trim(), _adCu = null;
    try { _adCu = _adCode ? findCustomerByCode(_adCode) : null; } catch (eFC) { _adCu = null; }   // [APPROVE_PARTIAL] 고객을 못 읽어도 알림은 보낸다(모르면 스냅 아님으로)
    var _adSnap = !!_adCu && String(_adCu.get('상품타입') || '').trim() === '웨딩스냅';
    if (!_adSnap && String(row.get('입금확인') || '').trim() !== '확인' && typeof _nfAdminLineEmail === 'function') {
      /* [ACCEPT_DEP_SUBJ 2026-09-26 통합 점검 2라운드 R2] 관리자 메일 제목은 앞 60자에서 잘린다(_nfAdminLineEmail) —
         종전 순서는 «…상담 확정 김희준 · 이미쿠 · M123 · 2026년 10월 4일 (일) 15:»에서 끊겨 경고(«입금확인 칸 비어 있음»)가 제목에 없었다.
         경고를 맨 앞에 두고 날짜는 짧은 꼴(shortDate)로 — 60자 안에 경고·이름·시각이 다 든다(5자 이름까지 실측). 본문 줄은 그대로. */
      _nfAdminLineEmail('[모먼트에디트] 예약금 입금확인 비어 있음 · 변경 수락 확정 · ' + coupleNames(row) + ' · ' + shortDate(nd) + ' ' + nt
        + (_adCode ? (' · ' + _adCode) : '') + ' / 통장 확인 뒤 예약 시트 입금확인 채우기');   // [ACCEPT_DEP_SUBJ]
    }
  } catch (eAD) {}
  try {
    writeCell(sheet, colOf, row.num, '변경제안날짜', '');   // [ACCEPT_GUARDED C2] 소진된 제안은 비운다 — 낡은 [수락]이 되살아나지 않게
    writeCell(sheet, colOf, row.num, '변경제안시간', '');
  } catch (eW) { _miss.push('제안 칸 비우기'); }
  if (_miss.length) {   // [APPROVE_PARTIAL] 한 번 누름에 관리자 알림 한 통 + 고객 처리이력 한 줄
    var _byAdm = (typeof _CURRENT_ADMIN !== 'undefined' && _CURRENT_ADMIN);
    try { notifyStudio('[상담] 변경 수락 뒤 일부 실패', coupleNames(row) + ' · ' + nd + ' ' + nt + '\n안 된 것: ' + _miss.join(', ') + '\n변경 확정은 처리됐습니다 · 이것만 직접 해 주세요.' + (_mailErr ? '\n고객이 확정 메일을 못 받았어요 · 직접 연락해 주세요 · 받는 곳: ' + String(row.get('이메일') || '').slice(0, 60) + ' · 오류: ' + String(_mailErr).slice(0, 60) : '') + (_cal === false ? '\n캘린더 오류: ' + String(_CAL_ERR).slice(0, 60) : '')); } catch (eN) {}   // [NOTICE_HEAD_FIRST]
    _partialNote_(row, _byAdm ? '변경 수락(관리 화면)' : '변경 수락(고객)', _miss);
  }
  // 고객이 누른 단추다 — 고객에게는 확정 사실과(메일이 빠졌으면) 늦어진다는 말만 · 안쪽 일은 관리자 메일로
  var _ap = infoPage('바뀐 일정으로 확정됐어요', prettyDate(nd) + ' · ' + esc(nt) + (_mailOk ? '' : '<br>확정 메일을 보내지 못했어요 · 스튜디오에서 따로 연락드릴게요.'), true);   // [HTML_ESC_NAMES] · [APPROVE_PARTIAL] · [MAIL_SAME_WORDS] 다시 보내는 장치가 없으니 «늦어질 수 있어요»라고 하지 않는다
  if (_miss.length) _LAST_INFO.partial = _miss.slice();
  return _ap;
  } finally { try { SpreadsheetApp.flush(); } catch (eF) {} try { _acLock.releaseLock(); } catch (eR) {} }   // [LOCK_REREAD]
}

// 취소 처리 (공통) — 캘린더 일정 삭제 + 고객 취소 안내 메일 + 취소일시 기록.
// onConsultEdit(상태를 '취소'로 변경)와 수동 함수(cancelByRow) 양쪽에서 호출.
// [임시고정 연동] 상담 취소 공통 — 가예약(요청/승인) 자동 해제(슬롯 반환). 모든 취소 경로(셀프·관리자·이메일)가 actCancel 또는 handleEmailCancel에서 호출.
function _releaseWeddingHoldOnCancel(code) { _gsr_();
  try {
    code = String(code || '').trim().toUpperCase();
    if (!code) return;
    var cust = findCustomerByCode(code);
    if (!cust) return;
    var rec = _parseJsonSafe(cust.get('동의기록'));
    if (!rec.가예약) return;
    var _hd = rec.가예약.date, _hs = rec.가예약.slot;
    if (typeof _holdCalDelete === 'function') _holdCalDelete(rec.가예약);
    delete rec.가예약;
    var cs = getCustomersSheet(), cc = buildHeaderIndex(cs);
    touchCustomer(cs, cc, cust.num, { '동의기록': Object.keys(rec).length ? JSON.stringify(rec) : '' });
    _recordHandler(code, '상담 취소 → 예식일 임시고정 자동 해제 · ' + (_hd || '') + ' ' + (_hs || ''));
  } catch (e) {}
}

// [REFUND_ACCT_REQ · FU4 2026-07-25] 취소 전이 시 환불계좌 미입력 + 수령분 있으면 고객에게 계좌 요청 1회(관리자 상담취소·이메일취소 경로 · adminForceStage Q5와 동일 알림).
//   ★환불계좌는 시트에서 즉시 재조회 — row() 래퍼는 스냅샷 캐시라 handleCancelReservation의 계좌 writeCell(actCancel 직전)이 r.get엔 안 보임. 캐시로 판정하면 셀프취소 오발송.
//   수령분 = 예약금(Bookings.입금확인=확인) 또는 계약금(Customers.입금상태=확인). try/catch로 취소 처리 본연을 막지 않음.
// [DEPOSIT_CARD 2026-09-25] 상담 예약금을 카드로 받았나 — 환불은 계좌 송금이 아니라 «카드 결제 취소»로 간다.
//   98_pay_card 가 동의기록.결제수단.예약금='카드' 와 카드결제.예약금({orderId·paymentKey·amount·at})을 남긴다. 없으면 null.
function _depositCardOf(code) { _gsr_();
  var _mk = '[DEPOSIT_CARD]';
  try {
    var c = findCustomerByCode(String(code || '').trim()); if (!c) return null;
    if (String(c.get('상품타입') || '').trim() === '웨딩스냅') return null;   // 스냅의 원장 키 '예약금'은 «계약금 카드분»이다(98 _pmDepKey) — 상담 예약금이 아니다
    var rec = _parseJsonSafe(c.get('동의기록'));
    if ((rec.결제수단 || {}).예약금 !== '카드') return null;
    return (rec.카드결제 || {}).예약금 || { orderId: '' };
  } catch (e) { return null; }
}
function _maybeRefundAcctReq(sheet, colOf, r) { _gsr_();
  try {
    var code = String(r.get('개인코드') || '').trim(); if (!code) return;
    var acct = '';
    try { if (colOf['환불계좌']) acct = String(sheet.getRange(r.num, colOf['환불계좌']).getValue() || '').trim(); } catch (e) {}
    if (acct) return;   // 계좌 이미 있음 → 생략(셀프취소는 계좌 기록이 먼저라 여기서 걸림)
    var bkPaid = String(r.get('입금확인') || '').trim() === '확인';   // 예약금 수령(Bookings)
    var cuPaid = false; try { var _cu = findCustomerByCode(code); cuPaid = !!_cu && String(_cu.get('입금상태') || '').trim() === '확인'; } catch (e) {}   // 계약금 수령(Customers)
    if (!bkPaid && !cuPaid) return;   // 수령분 없음 → 송금할 것 없음, 생략
    if (bkPaid && !cuPaid && _depositCardOf(code)) return;   // [DEPOSIT_CARD] 받은 돈이 카드 예약금뿐 — 카드 결제 취소로 돌려준다(계좌를 여쭐 일이 없다)
    notifyKakao('cust.refundAcctReq', code);
    return true;   // [CANCEL_T26_1130] T22 를 불렀다 — 관리자 취소 알림(T26)은 이 취소에 겹쳐 보내지 않는다(한 번 취소 = 한 통)
  } catch (e) {}
  return false;
}
function actCancel(sheet, colOf, r) { _gsr_();
  var names = coupleNames(r);
  var dateKey = r.get('선택날짜'), time = r.get('선택시간');

  // 1) 캘린더 일정 삭제 — [CANCEL_RESULT 2026-10-09 라운드 6] true 지움 · false 못 지움 · null 지울 것 없음(결과 글은 된 것만 말한다)
  var _cal = deleteCalendarEvent(sheet, colOf, r.num, names);

  // 2) 상태/취소일시 기록 (이미 '취소'면 상태는 그대로, 일시만 갱신)
  var _fresh = false, _rq = false;   // [CANCEL_T26_1130] 이번에 새로 취소됐나 · T22 를 불렀나 — 관리자 취소 알림(_notifyAdminCancel_)이 본다
  if (String(r.get('상태') || '').trim() !== ST.CANCELLED) {
    _fresh = true;
    writeCell(sheet, colOf, r.num, '상태', ST.CANCELLED);
    _rq = !!_maybeRefundAcctReq(sheet, colOf, r);   // [REFUND_ACCT_REQ · FU4] 상태 전이(신규 취소)일 때만 — 재처리(이미 취소·일시만 갱신)는 이 분기 밖이라 재발송 없음
  }
  writeCell(sheet, colOf, r.num, '취소일시', new Date());
  _bustAvailCache();   // 슬롯 해제 → 가능일 캐시 무효화

  // 3) 고객 취소 안내 메일 (이메일 있을 때만)
  var to = r.get('이메일'), _mail = null;
  if (to && !CONFIG.SEND_CANCEL_MAIL) _mail = 'off';   // [CANCEL_RESULT 라운드 8] 취소 안내 메일 스위치가 꺼져 있다 — 보낸 것도 못 보낸 것도 아니다(결과 글은 메일을 말하지 않는다)
  else if (to) {
    try { sendCancelEmail_(to, names, dateKey, time); _mail = true; }
    catch (mailErr) { _mail = false; notifyStudio('[상담] ⚠️오류 · 취소 안내 메일 발송 실패', names + ' · ' + mailErr.message); }
  }
  setCustomerStage(String(r.get('개인코드') || '').trim(), 'cancel');  // ★③ Customers 현재단계 → 취소(예외)
  _releaseWeddingHoldOnCancel(String(r.get('개인코드') || '').trim()); // 가예약(요청/승인) 자동 해제 · 모든 actCancel 경유 취소 공통
  return { cal: _cal, mail: _mail, fresh: _fresh, refundReq: _rq };   // [CANCEL_RESULT] 부르는 곳이 «된 것만» 말하게 · [CANCEL_T26_1130] fresh · refundReq
}

// ── 고객 셀프 취소 ──────────────────────────────────────────
// [예약 취소] 클릭 → 취소 신청 화면. 상담 24시간 전(기한) 이내만 취소 가능, 지나면 안내만.
function serveCancelD(token, row) { _gsr_();
  var status = String(row.get('상태') || '').trim();
  // 확정/승인 상태가 아니면 취소할 게 없음
  if (status === ST.CANCELLED) {
    return infoPage('이미 취소된 예약입니다', _whoWhen_(row) + '<br>다시 예약을 원하시면 새로 신청해 주세요.', true);   // [CANCEL_SAME_WORDS] 제목을 되풀이하지 않는다 · 취소 길은 초록(이미 취소됐다)
  }
  if (LOCKED_STATES.indexOf(status) === -1) {
    return infoPage('취소할 예약이 없습니다', '확정된 예약이 없습니다. 문의가 필요하시면 카카오톡으로 연락 주세요.', false);
  }

  var dateKey = row.get('선택날짜'), time = row.get('선택시간');
  var names = coupleNames(row);

  // 기한 경과 → 취소 불가 안내
  if (!withinCancelDeadline(dateKey, time)) {
    var kakao = (CONFIG.KAKAO_URL && CONFIG.KAKAO_URL.charAt(0) !== '[')
      ? '<a href="' + safeAttr(CONFIG.KAKAO_URL) + '" style="color:#7A5F37;font-weight:600;text-decoration:none">카카오톡</a>' : '카카오톡';
    return infoPage('온라인 취소 기한이 지났습니다',
      '상담 <b>' + deadlineLabel() + ' 전</b>까지만 온라인 취소가 가능합니다.<br><br>' +
      '예약하신 일정: <b style="color:#3A2D22;white-space:nowrap">' + prettyDate(dateKey) + ' · ' + esc(time) + '</b><br><br>' +
      '부득이하게 취소가 필요하시면 ' + kakao + '으로 문의해 주세요.', false);
  }

  // 기한 이내 → 취소 확인 + 환불 계좌 입력 화면
  var docancelUrl = actionUrl_('docancel', token);
  var depositTxt = (CONFIG.DEPOSIT ? (Number(CONFIG.DEPOSIT).toLocaleString() + '원') : '예약금');
  // [MAIL_BOX_STEADY 2026-10-09 점검] 결과 화면(infoPage) · 확인 화면과 같은 카드 폭(486) — 취소를 마친 뒤 카드가 줄지 않게
  var html =
    '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;1,400&family=Noto+Serif+KR:wght@300;400;500&family=Noto+Sans+KR:wght@300;400&display=swap" rel="stylesheet">' +
    '<style>body{margin:0;background:#FAFAF8;color:#1C1B19;font-family:"Noto Sans KR",sans-serif;font-weight:300;display:flex;min-height:100vh;box-sizing:border-box;align-items:center;justify-content:center;padding:24px;word-break:keep-all}' +
    '.box{width:100%;box-sizing:border-box;max-width:486px;background:#fff;border:1px solid #DDD8D1;border-radius:12px;padding:42px 32px 34px;box-shadow:0 8px 30px rgba(28,27,25,.06)}' +
    '.brand{font-family:"Cormorant Garamond",serif;font-size:12px;letter-spacing:.34em;color:#3A2D22;text-transform:uppercase;text-align:center;margin-bottom:16px}' +
    '.bar{width:40px;height:3px;background:#6B2A24;border-radius:3px;margin:0 auto 22px}' +
    '.t{font-family:"Noto Serif KR",serif;font-size:20px;font-weight:500;color:#3A2D22;text-align:center;margin-bottom:18px}' +
    '.card{background:#F7F5F1;border:1px solid #E6E1D8;border-radius:8px;padding:18px 18px;text-align:center;margin-bottom:22px}' +
    '.card .ey{font-family:"Cormorant Garamond",serif;font-size:10px;letter-spacing:.22em;color:#B89A75;text-transform:uppercase;margin-bottom:8px}' +
    '.card .dt{font-family:"Noto Serif KR",serif;font-size:16px;font-weight:600;color:#3A2D22}' +   // [MAIL_SAME_WORDS] 관리자 취소 화면과 같은 16px — 폰에서 날짜 · 시간이 한 줄
    '@media (max-width:380px){.box{padding:42px 22px 34px}}' +   // [CANCEL_DATE_LINE 2026-10-09 라운드 6] 361~380 에서도 날짜 · 시간이 한 줄
    '.notice{font-size:12.5px;line-height:1.8;color:#6B2A24;background:rgba(107,42,36,.05);border:1px solid rgba(107,42,36,.18);border-radius:6px;padding:13px 15px;margin-bottom:22px}' +
    '.lbl{display:block;font-size:11px;letter-spacing:.06em;color:#8A7A5E;text-transform:uppercase;margin-bottom:8px;font-family:"Cormorant Garamond",serif}' +
    '.fld{margin-bottom:16px}' +
    'input{width:100%;box-sizing:border-box;border:1px solid #DDD8D1;border-radius:6px;padding:13px 14px;font-family:"Noto Sans KR",sans-serif;font-size:16px;color:#3A2D22;background:#fff;outline:none}' +   // [MAIL_ZOOM_OK] 16px — 폰이 칸을 누를 때 저절로 확대하지 않으니 확대를 막지 않아도 된다
    'input:focus{border-color:#B89A75}' +
    '.btns{display:flex;gap:10px;margin-top:24px}' +
    '.btn{flex:1;text-align:center;padding:14px 0;border-radius:6px;font-family:"Noto Serif KR",serif;font-size:14px;font-weight:500;cursor:pointer;border:none}' +
    '.btn-keep{background:#fff;color:#5A554C;border:1px solid #DDD8D1;text-decoration:none;display:block}' +
    '.btn-cancel{background:#6B2A24;color:#fff}' +
    '.btn-cancel:disabled{opacity:.5;cursor:not-allowed}' +
    '.err{color:#B53A3A;font-size:12px;margin-top:8px;min-height:14px;text-align:center}' +
    '.hint{font-size:11px;color:#A39C8E;margin-top:6px;line-height:1.6}</style></head>' +
    '<body><div class="box"><div class="brand">Moment Edit</div><div class="bar"></div>' +
    '<div class="t">예약을 취소하시겠어요?</div>' +
    '<div class="card"><div class="ey">Reservation</div><div class="dt">' + prettyDate(dateKey) + ' · ' + esc(time) + '</div></div>' +
    '<div class="notice">취소 시 예약금 ' + depositTxt + '은 입력하신 계좌로 환불해 드립니다.<br>드레스 시착을 진행하신 경우에는 진행한 벌수만큼(1벌당 50,000원) 차감 후 환불됩니다.<br>환불은 영업일 기준 수일이 소요될 수 있습니다.</div>' +
    '<div class="fld"><span class="lbl">환불 계좌</span>' +
    '<input id="acct" type="text" placeholder="은행 · 계좌번호 · 예금주" autocomplete="off">' +
    '<div class="hint">예: 국민 123456-78-901234 정희준</div></div>' +
    '<div class="err" id="err"></div>' +
    '<div class="btns">' +
    '<a class="btn btn-keep" href="javascript:history.back()">예약 유지</a>' +
    '<button class="btn btn-cancel" id="go">취소 확정</button>' +
    '</div></div>' +
    '<script>' +
    '(function(){' +
    'var go=document.getElementById("go"),acct=document.getElementById("acct"),err=document.getElementById("err");' +
    'var base=' + JSON.stringify(actionUrl_('docancel', token)) + ';' +
    'go.addEventListener("click",function(){' +
    'var v=acct.value.trim();' +
    'if(v.length<5){err.textContent="환불 계좌를 입력해 주세요.";acct.focus();return;}' +
    'go.disabled=true;go.textContent="취소 처리 중…";' +
    'var url=base+"&acct="+encodeURIComponent(v);' +
    'try{window.top.location.href=url;}catch(e){window.location.href=url;}' +
    '});' +
    'acct.addEventListener("input",function(){err.textContent="";});' +
    '})();' +
    '</script></body></html>';
  return HtmlService.createHtmlOutput(html).setTitle('예약 취소 · Moment Edit')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')   // [MAIL_VIEWPORT] · [MAIL_ZOOM_OK] 확대 허용(칸 글자 16px)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// 취소 확정 처리 (계좌 제출됨) → 기한 재확인 → 캘린더 삭제·상태=취소·운영자 송금요청 메일·고객 취소완료 메일
function doCustomerCancel(sheet, colOf, row, p) { _gsr_();
  var status = String(row.get('상태') || '').trim();
  if (status === ST.CANCELLED) {
    return infoPage('이미 취소된 예약입니다', _whoWhen_(row) + '<br>다시 예약을 원하시면 새로 신청해 주세요.', true);   // [CANCEL_SAME_WORDS] 같은 상태는 같은 말(고객 취소 화면과 같은 줄)
  }
  var dateKey = row.get('선택날짜'), time = row.get('선택시간');
  var names = coupleNames(row);

  // 기한 재확인 (화면 우회 방지)
  if (!withinCancelDeadline(dateKey, time)) {
    return infoPage('온라인 취소 기한이 지났습니다', '카카오톡으로 문의해 주세요.', false);
  }

  var acct = String((p && p.acct) || '').trim();

  // 1) 캘린더 삭제 + 상태=취소 + 취소일시 (actCancel 재사용하되, 고객 취소 메일은 별도라 여기선 캘린더+상태만)
  deleteCalendarEvent(sheet, colOf, row.num, names);
  writeCell(sheet, colOf, row.num, '상태', ST.CANCELLED);
  writeCell(sheet, colOf, row.num, '취소일시', new Date());
  if (acct) writeCell(sheet, colOf, row.num, '환불계좌', acct);

  // 2) 운영자에게 송금 요청 메일 (계좌 포함)
  try { sendRefundRequestEmail(row, dateKey, time, acct); }
  catch (e) { notifyStudio('[상담] ⚠️오류 · 환불요청 메일 실패', names + ' · ' + e.message); }
  notifyKakao('admin.cancelRefund', String(row.get('개인코드') || '').trim(), { names: names, acct: acct,   // 관리자: 취소 · 환불 송금 필요(카톡)
    card: (String(row.get('입금확인') || '').trim() === '확인') && !!_depositCardOf(String(row.get('개인코드') || '').trim()) });   // [DEPOSIT_CARD] 카드 예약금이면 «카드 결제 취소»로

  // 3) 고객에게 취소 완료 메일
  var to = row.get('이메일');
  if (to) { try { sendCancelEmail_(to, names, dateKey, time); } catch (e2) {} }

  setCustomerStage(String(row.get('개인코드') || '').trim(), 'cancel');  // ★③ 고객 셀프취소도 동일 전이
  return infoPage('예약이 취소되었습니다',
    '취소가 정상 처리되었습니다.<br><br>입력해 주신 계좌로 예약금을 환불해 드리겠습니다.<br>(영업일 기준 수일 소요)<br><br>다시 찾아주실 때 언제든 편하게 모시겠습니다.', true);
}

// [취소 환불 예상] 예약금(100,000) 기준 시착 벌수 비례 공제 — 시착동의 v4·계약서 4조⑧과 동일 규칙(cancel.html 표시용).
//   Customers 행(개인코드 매칭)의 동의기록.시착.벌수 → fitDeduct=min(벌수×50,000, 100,000) · amount=예약금-공제.
//   needCount = 시착 동의완료인데 벌수 미기록(공제 0으로 계산하되 화면은 '벌수 확인 후 안내'). 행 없거나 시착 전이면 공제 0(전액 환불).
//   베스트에포트 — 산정 실패해도 취소 흐름은 절대 막지 않는다(호출부 try/catch 짝).
function _consultRefundQuote(code) { _gsr_();
  var unit = (typeof FITTING_CONSENT !== 'undefined' && FITTING_CONSENT.추가벌비용) || 50000;     // 1벌당 시착비(70_journey 단일 출처)
  var dep = (typeof PAYMENT !== 'undefined' && PAYMENT.예약금) || Number(CONFIG.DEPOSIT) || 100000;
  var q = { amount: dep, fitCount: 0, fitDeduct: 0, needCount: false };
  code = String(code || '').trim();
  if (!code || typeof findCustomerByCode !== 'function') return q;
  var cust = null;
  try { cust = findCustomerByCode(code); } catch (e) {}
  if (!cust) return q;                                                                            // Customers 행 없음(원자성 실패) → 공제 0
  if (String(cust.get('시착동의상태') || '').trim() !== '동의완료') return q;                      // 시착 전 → 전액 환불
  var fit = _parseJsonSafe(cust.get('동의기록')).시착 || {};
  /* ★[OLD_SIGNER_TERMS 2026-08-25 · F4] 서명자의 금액은 **서명본에서** 읽는다 — 세 번째 구현체였던 이곳만
     현행 상수로 계산해, 같은 고객이 cancel.html 에선 50,000 · 관리자 상세에선 130,000 을 봤다.
     스냅샷 있으면 그 값 · 없으면 구서명자 약관(200,000/70,000) — 70_journey _refundQuote 와 같은 규칙.
     ★한쪽만 바꾸면 두 화면이 또 갈린다. 세 구현체(_refundQuote·buildFittingState·여기)는 한 몸이다. */
  if (fit.예약금 != null && !isNaN(Number(fit.예약금)) && Number(fit.예약금) > 0) dep = Number(fit.예약금);
  else dep = 200000;
  if (fit.추가벌비용 != null && !isNaN(Number(fit.추가벌비용))) unit = Number(fit.추가벌비용);
  else unit = 70000;
  q.amount = dep;
  var cnt = (fit.벌수 != null && fit.벌수 !== '' && !isNaN(Number(fit.벌수))) ? Number(fit.벌수) : null;
  if (cnt == null) { q.needCount = true; return q; }                                              // 시착했는데 벌수 미기록 → 산정 보류
  q.fitCount = cnt;
  q.fitDeduct = Math.min(cnt * unit, dep);
  q.amount = Math.max(0, dep - q.fitDeduct);
  return q;
}

// [자사몰 취소] 이메일 '여기' → momentedit.kr/cancel 가 token·sig로 호출(GAS HTML/구글 Drive 오류 우회). 정보조회 + 취소 처리 2종.
function handleEmailCancelInfo(body) { _gsr_();
  var token = String((body && body.token) || '').trim(), sig = String((body && body.sig) || '').trim();
  if (!verifySig_(token, 'cancelreq', sig)) return { ok: false, error: '유효하지 않은 링크예요.' };
  var sheet = getSheet(), colOf = buildHeaderIndex(sheet);
  var row = findRowByToken(sheet, colOf, token);
  if (!row) return { ok: false, error: '예약 정보를 찾을 수 없어요.' };
  var status = String(row.get('상태') || '').trim();
  if (status === ST.CANCELLED) return { ok: true, state: 'cancelled', names: coupleNames(row) };
  if (LOCKED_STATES.indexOf(status) === -1) return { ok: true, state: 'none', names: coupleNames(row) };
  var dateKey = row.get('선택날짜'), time = row.get('선택시간');
  var out = { ok: true, state: withinCancelDeadline(dateKey, time) ? 'ok' : 'expired',
    names: coupleNames(row), date: prettyDate(dateKey), time: String(time || ''), deadlineLabel: deadlineLabel(),
    kakao: (CONFIG.KAKAO_URL && CONFIG.KAKAO_URL.charAt(0) !== '[') ? CONFIG.KAKAO_URL : '' };
  // [환불 예상] 예약금-시착 공제(계약서 4조⑧) — cancel.html 금액 박스용. 실패해도 취소 안내는 그대로(베스트에포트).
  try { out.refund = _consultRefundQuote(String(row.get('개인코드') || '').trim()); } catch (e) {}
  // [DEPOSIT_CARD] 예약금을 카드로 받았으면 cancel.html 이 계좌 칸 대신 «결제하신 카드로 취소» 안내를 보인다
  try { out.byCard = String(row.get('입금확인') || '').trim() === '확인' && !!_depositCardOf(String(row.get('개인코드') || '').trim()); } catch (e) {}
  return out;
}
function handleEmailCancel(body) { _gsr_();
  var token = String((body && body.token) || '').trim(), sig = String((body && body.sig) || '').trim();
  if (!verifySig_(token, 'cancelreq', sig)) return { ok: false, error: '유효하지 않은 링크예요.' };
  var sheet = getSheet(), colOf = buildHeaderIndex(sheet);
  var row = findRowByToken(sheet, colOf, token);
  if (!row) return { ok: false, error: '예약 정보를 찾을 수 없어요.' };
  var status = String(row.get('상태') || '').trim();
  if (status === ST.CANCELLED) return { ok: true, already: true };
  if (LOCKED_STATES.indexOf(status) === -1) return { ok: false, error: '취소할 확정 예약이 없어요.' };
  var dateKey = row.get('선택날짜'), time = row.get('선택시간');
  if (!withinCancelDeadline(dateKey, time)) return { ok: false, error: '온라인 취소 기한(상담 ' + deadlineLabel() + ' 전)이 지났어요. 카카오톡으로 문의해 주세요.' };
  var acct = String((body && body.acct) || '').trim(), names = coupleNames(row);
  deleteCalendarEvent(sheet, colOf, row.num, names);
  writeCell(sheet, colOf, row.num, '상태', ST.CANCELLED);
  writeCell(sheet, colOf, row.num, '취소일시', new Date());
  if (acct) writeCell(sheet, colOf, row.num, '환불계좌', acct);
  try { sendRefundRequestEmail(row, dateKey, time, acct); } catch (e) { notifyStudio('[상담] ⚠️오류 · 환불요청 메일 실패', names + ' · ' + e.message); }
  _maybeRefundAcctReq(sheet, colOf, row);   // [REFUND_ACCT_REQ · FU4] 이메일취소도 계좌 미입력+수령분 있으면 고객 계좌 요청 1회(actCancel 미경유 경로 · 상태전이 가드 안이라 재발송 없음)
  // [DEPOSIT_CARD] 카드로 받은 예약금이면 관리자 알림도 «송금»이 아니라 «카드 결제 취소»로 — 상세 메일(sendRefundRequestEmail)과 같은 말을 한다
  var _cardDepE = (String(row.get('입금확인') || '').trim() === '확인') && !!_depositCardOf(String(row.get('개인코드') || '').trim());
  notifyKakao('admin.cancelRefund', String(row.get('개인코드') || '').trim(), { names: names, acct: acct, card: _cardDepE });
  var to = row.get('이메일'); if (to) { try { sendCancelEmail_(to, names, dateKey, time); } catch (e2) {} }
  setCustomerStage(String(row.get('개인코드') || '').trim(), 'cancel');
  _releaseWeddingHoldOnCancel(String(row.get('개인코드') || '').trim());   // 이메일 취소도 가예약 해제(actCancel 미경유 경로)
  return { ok: true };
}

// ── 관리자 셀프 취소 (확정 메일의 [예약 취소] 버튼) ──────────────
// 관리자는 기한 제약 없이 언제든 취소 가능. 확인 화면 거친 뒤 실행.
function serveAdminCancelD(token, row) { _gsr_();
  var status = String(row.get('상태') || '').trim();
  if (status === ST.CANCELLED) {
    return infoPage('이미 취소된 예약입니다', _whoWhen_(row), true);   // [HTML_ESC_NAMES] · [MAIL_SAME_WORDS] 줄 끝 «·» 없이 · [CANCEL_SAME_WORDS] 누구 · 언제
  }
  var dateKey = row.get('선택날짜'), time = row.get('선택시간');
  var names = coupleNames(row);
  var doUrl = actionUrl_('admindocancel', token);
  // [MAIL_BOX_STEADY 2026-10-09 점검] 결과 화면 · 확인 화면과 같은 카드 폭(486)
  var html =
    '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;1,400&family=Noto+Serif+KR:wght@300;400;500&family=Noto+Sans+KR:wght@300;400&display=swap" rel="stylesheet">' +
    '<style>body{margin:0;background:#FAFAF8;color:#1C1B19;font-family:"Noto Sans KR",sans-serif;font-weight:300;display:flex;min-height:100vh;box-sizing:border-box;align-items:center;justify-content:center;padding:24px;word-break:keep-all}' +
    '.box{width:100%;box-sizing:border-box;max-width:486px;background:#fff;border:1px solid #DDD8D1;border-radius:12px;padding:42px 32px 30px;box-shadow:0 8px 30px rgba(28,27,25,.06)}' +
    '.brand{font-family:"Cormorant Garamond",serif;font-size:12px;letter-spacing:.34em;color:#3A2D22;text-transform:uppercase;text-align:center;margin-bottom:8px}' +
    '.admin-tag{text-align:center;font-family:"Cormorant Garamond",serif;font-style:italic;font-size:11px;color:#B89A75;letter-spacing:.1em;margin-bottom:16px}' +
    '.bar{width:40px;height:3px;background:#6B2A24;border-radius:3px;margin:0 auto 22px}' +
    '.t{font-family:"Noto Serif KR",serif;font-size:20px;font-weight:500;color:#3A2D22;text-align:center;margin-bottom:18px}' +
    '.card{background:#F7F5F1;border:1px solid #E6E1D8;border-radius:8px;padding:18px;text-align:center;margin-bottom:22px}' +
    '.card .ey{font-family:"Cormorant Garamond",serif;font-size:10px;letter-spacing:.22em;color:#B89A75;text-transform:uppercase;margin-bottom:8px}' +
    '.card .nm{font-family:"Noto Serif KR",serif;font-size:15px;font-weight:500;color:#3A2D22;margin-bottom:6px}' +
    '.card .dt{font-family:"Noto Serif KR",serif;font-size:16px;font-weight:600;color:#3A2D22}' +
    '@media (max-width:380px){.box{padding:42px 22px 30px}}' +   // [CANCEL_DATE_LINE] 관리자 취소 화면도 360 에서 날짜 · 시간 한 줄
    '.notice{font-size:12.5px;line-height:1.8;color:#5A554C;text-align:center;margin-bottom:24px}' +
    '.btns{display:flex;gap:10px}' +
    '.btn{flex:1;text-align:center;padding:14px 0;border-radius:6px;font-family:"Noto Serif KR",serif;font-size:14px;font-weight:500;cursor:pointer;text-decoration:none;display:block}' +
    '.btn-keep{background:#fff;color:#5A554C;border:1px solid #DDD8D1}' +
    '.btn-cancel{background:#6B2A24;color:#fff;border:none}</style></head>' +
    '<body><div class="box"><div class="brand">Moment Edit</div><div class="admin-tag">Admin</div><div class="bar"></div>' +
    '<div class="t">이 예약을 취소할까요?</div>' +
    '<div class="card"><div class="ey">Reservation</div><div class="nm">' + esc(names) + '</div><div class="dt">' + (dateKey ? prettyDate(dateKey) + ' · ' + esc(time) : '일정 미정') + '</div></div>' +
    '<div class="notice">' + (CONFIG.SEND_CANCEL_MAIL ? '취소하면 캘린더 일정이 삭제되고,<br>고객에게 취소 안내 메일이 발송됩니다.' : '취소하면 캘린더 일정이 삭제됩니다.') + '</div>' +   // [CANCEL_RESULT 라운드 8] 안내 메일 스위치가 꺼져 있으면 메일을 약속하지 않는다
    '<div class="btns">' +
    '<a class="btn btn-keep" href="javascript:history.back()">유지</a>' +
    '<a class="btn btn-cancel" href="' + safeAttr(doUrl) + '" target="_top">취소 확정</a>' +
    '</div></div></body></html>';
  return HtmlService.createHtmlOutput(html).setTitle('예약 취소 (관리자) · Moment Edit')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')   // [MAIL_VIEWPORT]
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// 관리자 취소 확정 — 캘린더 삭제 + 상태=취소 + 고객 취소 안내 메일 (계좌 입력 없음)
/* ★★[CANCEL_T26_1130 2026-11-30 대표님 결정 J-1129-160 «보내» · J-1129-170] 관리자가 상담 · 촬영 예약을 취소하면 고객에게 알림톡 T26(cust.consultCanceled) 한 통.
   부르는 곳 = 관리자 취소 길만(doAdminCancel: 관리 화면 · 관리자 메일 단추 / cancelByRow: 편집기 수동 취소) · 고객 스스로 취소(마이페이지 · 메일 링크)에는 안 붙인다(본인이 안다).
   한 번 취소 = 한 통: 같은 취소에서 T22(환불 계좌 요청 · «예약이 취소되었어요»로 시작)가 나갔으면 T26 은 보내지 않는다(_maybeRefundAcctReq 가 true).
   이번에 새로 취소된 때만(이미 취소된 행을 다시 눌러도 안 보낸다) · 실패해도 취소는 그대로 · 스위치 = 95_notify NOTIFY_EVENTS off(템플릿 승인 전 꺼 둠) */
function _notifyAdminCancel_(row, cr) { _gsr_();
  try {
    if (!cr || !cr.fresh || cr.refundReq) return false;   // [CANCEL_T26_1130]
    var code = String(row.get('개인코드') || '').trim(); if (!code) return false;
    return notifyKakao('cust.consultCanceled', code, { date: row.get('선택날짜'), time: String(row.get('선택시간') || '').trim() }) !== false;
  } catch (e) { return false; }
}
function doAdminCancel(sheet, colOf, row) { _gsr_();
  var status = String(row.get('상태') || '').trim();
  if (status === ST.CANCELLED) {
    return infoPage('이미 취소된 예약입니다', _whoWhen_(row), true);   // [CANCEL_SAME_WORDS]
  }
  var _cr = actCancel(sheet, colOf, row) || {}; // 캘린더삭제 + 상태=취소 + 취소일시 + 고객 취소안내 메일
  _notifyAdminCancel_(row, _cr);   // [CANCEL_T26_1130] 관리자 취소 → 고객 알림톡 T26(T22 가 나갔으면 생략 · 스위치 꺼짐이면 발송 0)
  /* [CANCEL_RESULT 2026-10-09 라운드 6] 된 것만 말한다 — 캘린더를 못 지웠거나 안내 메일이 실패했는데 «삭제되고 · 발송되었습니다»라고 하지 않는다.
     빠진 것은 승인 · 수락과 같은 말(«빠진 것이 있어요» · B4)로 · 고객 처리이력에도 한 줄 */
  var _cm = []; if (_cr.cal === false) _cm.push('캘린더 일정 삭제'); if (_cr.mail === false) _cm.push('취소 안내 메일');
  if (_cm.length) { _partialNote_(row, '취소', _cm); var _cp = infoPage('빠진 것이 있어요', esc(coupleNames(row)) + ' 님 취소는 됐어요<br>안 된 것: ' + _missHtml_(_cm) + (_cr.mail === null ? '<br>이메일이 없어 안내 메일은 보내지 않았어요' : '') + '<br>이것만 직접 해 주세요 (코드 B4)', false); _LAST_INFO.partial = _cm.slice(); _LAST_INFO.noMail = (_cr.mail === null); return _cp; }   // 관리 화면(adminCancel)도 같은 창 · [ERR_CODES] 코드는 늘 끝(이메일 없음 줄은 그 앞)
  var _done = (_cr.cal === true && _cr.mail === true) ? '캘린더 일정이 삭제되고 고객에게 안내 메일이 발송되었습니다.'
    : _cr.cal === true ? '캘린더 일정이 삭제되었습니다.' : _cr.mail === true ? '고객에게 안내 메일이 발송되었습니다.' : '';
  var _okp = infoPage('예약이 취소되었습니다',
    _whoWhen_(row) + (_done ? '<br>' + _done : '') + (_cr.mail === null ? '<br>이메일이 없어 안내 메일은 보내지 않았습니다.' : ''), true);
  _LAST_INFO.noMail = (_cr.mail === null);   // [CANCEL_RESULT 라운드 8] 관리 화면(adminCancel)도 «이메일이 없어 안내 메일은 안 갔어요»를 말하게
  return _okp;   // [HTML_ESC_NAMES] · [CANCEL_SAME_WORDS 라운드 7] 본문은 제목을 되풀이하지 않는다(누구 · 언제 + 된 것)
}

// ============================ google.script.run 핸들러 ============================
// 화면 A 제출 → 행 추가(상태=신청접수) + 토큰 + 메일①(전용 URL)
// [P1.5] 인자 personalCode 추가 — handleSignup이 발급한 개인코드로 Customers·상담예약 두 행을 묶는다(★4 FK).
// 고객 일정링크 메일(sendUrlEmail)은 제거 — 접수 고객메일은 handleSignup의 sendSignupEmail 1통으로 통일(★5-a).
function submitApplication(form, personalCode) { _SRV = true;
  /* [ENTRY_ARGS_SRV 2026-10-09 라운드 4] 공개 입구는 화면이 보내는 인자만 받는다 — 개인코드(FK)는 서버(doPost → 가입) · 편집기 시험 도구(소유자)만 넘긴다 · 신청서 칸은 글자만 */
  if (!_IN_POST && !_ownerRunNow_()) personalCode = '';
  /* [APPLY_A_RETIRE 2026-10-09] 옛 화면 A(google.script.run)의 제출은 받지 않는다 — 가입 길(doPost signup)과 편집기 시험 도구(소유자)만.
     옛 화면은 던진 글을 그대로 보여 준다(failureHandler) · return 으로 돌려주면 «접수되었습니다»를 띄운다(OK_FALSE_GUARD) */
  if (!_IN_POST && !_ownerRunNow_()) throw new Error(APPLY_MOVED + ' · ' + APPLY_URL);
  form = _entryForm_(form);
  var groom = String(form.groom || '').trim();
  var bride = String(form.bride || '').trim();
  var phone = String(form.phone || '').trim();
  var email = String(form.email || '').trim();
  var memo = String(form.memo || '').trim();
  var detail = String(form.detail || '').trim();   // 화면 A(문의폼)의 상세 신청내용

  // 허니팟(봇 차단): 숨김 필드(_gotcha)에 값이 차 있으면 자동입력 봇 → 조용히 무시(성공인 척)
  if (String(form.hp || '').trim()) { Logger.log('  (honeypot 걸림 · 봇 의심, 기록 생략)'); return { ok: true }; }

  if (!groom || !bride) throw new Error('성함을 입력해 주세요.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('이메일 주소를 정확히 입력해 주세요.');
  if (!phone) throw new Error('연락처를 입력해 주세요.');

  var sheet = getSheet();
  var colOf = buildHeaderIndex(sheet);
  var token = makeToken();
  var rowNum = sheet.getLastRow() + 1;
  if (rowNum < SYS.DATA_START_ROW) rowNum = SYS.DATA_START_ROW;

  writeCell(sheet, colOf, rowNum, '신청일시', new Date());
  writeCell(sheet, colOf, rowNum, '성함(신랑)', groom);
  writeCell(sheet, colOf, rowNum, '성함(신부)', bride);
  writeCell(sheet, colOf, rowNum, '연락처', phone);
  writeCell(sheet, colOf, rowNum, '이메일', email);
  writeCell(sheet, colOf, rowNum, '자유메모', memo);
  writeCell(sheet, colOf, rowNum, '토큰', token);
  writeCell(sheet, colOf, rowNum, '상태', ST.APPLIED);
  // ★4 FK — 개인코드(34열). Customers 행과 같은 코드로 묶는다.
  if (personalCode) writeCell(sheet, colOf, rowNum, '개인코드', String(personalCode).trim().toUpperCase());

  // 신청상세(detail)를 라벨별로 분리해 각 컬럼에 기록
  var parsed = parseDetail(detail);
  /* ★[UTM_KEEP_1129 2026-11-29] 유입 꼬리표 — 영문 소문자 · 숫자 · _ . - · « / » 만 남긴다(개인정보가 섞이지 않게) · 칸이 없으면 맨 뒤에 한 번 붙인다(시착준비와 같은 방식 · writeCell 은 칸이 없으면 조용히 건너뛴다) */
  if (parsed['유입꼬리표'] != null) parsed['유입꼬리표'] = String(parsed['유입꼬리표']).toLowerCase().replace(/[^a-z0-9_.\- \/]/g, '').replace(/\s+/g, ' ').trim().slice(0, 130);
  if (parsed['유입꼬리표'] && !colOf['유입꼬리표']) { sheet.getRange(SYS.HEADER_ROW, sheet.getLastColumn() + 1).setValue('유입꼬리표'); colOf = buildHeaderIndex(sheet); }
  /* ★[WEEKDAY_AUTO_1205 2026-12-05 3-0 · CEO 15:45] 신청서에서 «희망 요일»을 묻지 않는다 — 날짜를 고정해 보냈으면 서버가 그 날짜로 채운다(«주말 토요일» · «공휴일 수요일» · «평일 화요일» = 관리자 총액 제안과 같은 말).
     범위 날짜 · 날짜 없음이면 빈칸 · 옛 화면이 고른 요일을 보내면 그 값 그대로 */
  if (!_prepCell_(parsed['요일'])) { var _wa = _weekdayOfDetail_(parsed['예식일자']); if (_wa) parsed['요일'] = _wa; }
  Object.keys(parsed).forEach(function (col) {
    writeCell(sheet, colOf, rowNum, col, parsed[col]);
  });

  // [P1.5 다이어트] 고객 일정링크 메일(sendUrlEmail) 제거 — 접수메일은 sendSignupEmail 1통(중복 방지).
  //   토큰은 위에서 기록됨(메일링크·ScreenB 진입·내부 보안축으로 계속 사용. getMyState가 scheduleUrl 조립).
  // ② 운영자 신규알림(sendNewInquiryEmail)은 비활성 유지 — 시간선택 시 sendAdminNotifyEmail이 최초 알림.
  return { ok: true, token: token };
}

function _weekdayOfDetail_(v) { _gsr_();   // [WEEKDAY_AUTO_1205] «날짜 고정 · 2027-10-16» → «주말 토요일» · 못 읽으면 ''
  var m = /^날짜 고정 · (\d{4})-(\d{2})-(\d{2})$/.exec(String(v || '').trim()); if (!m) return '';
  var dt = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); if (dt.getUTCMonth() !== +m[2] - 1 || dt.getUTCDate() !== +m[3]) return '';
  var dow = dt.getUTCDay(), k = ['일', '월', '화', '수', '목', '금', '토'][dow] + '요일';
  if (dow === 0 || dow === 6) return '주말 ' + k;
  var hol = false; try { hol = (typeof _isPublicHoliday === 'function') && _isPublicHoliday(m[1] + '-' + m[2] + '-' + m[3]); } catch (e) { hol = false; }
  return (hol ? '공휴일 ' : '평일 ') + k;
}

// [P1.5 작업6] 슬롯 점유 재확인 — 같은 (선택날짜·선택시간)에 LOCKED(승인완료·확정)인 '다른' 행이 있나.
//   점유 기준 = (가) 좁게: LOCKED 만 차단. PICKED 중복은 허용(운영자 승인 게이트가 거름).
function _slotTaken(dateKey, time, exceptRowNum) { _gsr_();
  var sheet = getSheet();
  var colOf = buildHeaderIndex(sheet);
  var last = sheet.getLastRow();
  if (last < SYS.DATA_START_ROW) return false;
  var dCol = colOf['선택날짜'], tCol = colOf['선택시간'], sCol = colOf['상태'];
  var dk = normalizeDateKey(dateKey), tm = String(time || '').trim();
  if (!dk || !tm) return false;
  var vals = sheet.getRange(SYS.DATA_START_ROW, 1, last - SYS.DATA_START_ROW + 1, sheet.getLastColumn()).getValues();
  for (var i = 0; i < vals.length; i++) {
    var rn = SYS.DATA_START_ROW + i;
    if (rn === exceptRowNum) continue;                                   // 자기 행 제외
    if (LOCKED_STATES.indexOf(String(vals[i][sCol - 1]).trim()) === -1) continue;  // LOCKED 만
    if (normalizeDateKey(vals[i][dCol - 1]) === dk && _slotOverlap_(String(vals[i][tCol - 1]).trim(), tm)) return true;   // [ETC_TIME_1130] 같은 시각 → 상담 시간(40분)이 겹치면
  }
  return false;
}
/* ★[ETC_TIME_1130 2026-11-30 CEO 19:12 · J-1129-124 Q2] 관리자 변경 제안에 «기타 시간»이 생겨 정해진 칸(11:30 · 14:50 · 18:10 · 19:30 · 주말 18:20) 밖 시각이 들어온다.
   그래서 충돌은 «글자가 같은가»가 아니라 «상담 시간(SLOT_DURATION_MIN)이 겹치는가»로 잰다. 정해진 칸끼리는 80분 이상 떨어져 있어 예전과 결과가 같다.
   시각을 못 읽으면 예전처럼 글자로만 비교한다. */
function _slotOverlap_(a, b) { _gsr_();
  a = String(a || '').trim(); b = String(b || '').trim();
  if (a === b) return true;
  var ma = /^(\d{1,2}):(\d{2})$/.exec(a), mb = /^(\d{1,2}):(\d{2})$/.exec(b);
  if (!ma || !mb) return false;
  var d = Math.abs((Number(ma[1]) * 60 + Number(ma[2])) - (Number(mb[1]) * 60 + Number(mb[2])));
  return d < CONFIG.SLOT_DURATION_MIN;   // [ETC_TIME_1130]
}

// 화면 B 제출 → 선택 기록(상태=시간선택완료) + 미쿠 알림 메일②
function submitSchedule(token, dateKey, time, flexArr, etc, hold, cashReceipt, payer, payBy, viaSession) { _SRV = true;
  /* [ENTRY_ARGS_SRV 2026-10-09 라운드 4] 화면 B 는 앞의 다섯만 보낸다 — 가예약 · 현금영수증 · 입금자 · 결제 방법 · 로그인 길 표는 서버(doPost → 마이페이지)만 넘긴다 */
  if (!_IN_POST && !_ownerRunNow_()) { hold = null; cashReceipt = ''; payer = ''; payBy = ''; viaSession = false; }
  token = _btnStr_(token); dateKey = _btnStr_(dateKey); time = _btnStr_(time); etc = _btnStr_(etc);
  flexArr = Array.isArray(flexArr) ? flexArr.map(_btnStr_).filter(function (x) { return x; }) : _btnStr_(flexArr);
  /* [DEPOSIT_CARD 2026-09-25] 카드로 낼 신청이면 관리자 알림이 «승인 필요»가 아니라 «카드 결제 대기 · 결제되면 자동 확정»이어야 한다.
     화면은 신청을 «먼저» 넣고 토스 결제창을 연다 — 그 사이 관리자가 승인을 누르면 actApprove 가 입금확인을 적어 버려
     결제 없이 확정된다. 그래서 알림·관리자 큐가 카드 대기를 알게 한다(동의기록.예약금결제='카드').
     카드결제가 꺼져 있으면(PAY_CARD_ENABLED) 무시한다 — 낼 수 없는 카드를 «대기»로 적지 않는다. */
  var _byCard = false;
  try { _byCard = String(payBy || '') === 'card' && typeof _payCfg_ === 'function' && !!_payCfg_().enabled; } catch (e) { _byCard = false; }
  if (typeof DEPOSIT_CARD_OPEN === 'undefined' || !DEPOSIT_CARD_OPEN) _byCard = false;   // [DEPOSIT_BANK_ONLY_1122] 예약금은 계좌 입금만 — 카드 «대기»로 적지 않는다(관리자 승인 흐름 그대로)
  var sheet = getSheet();
  var colOf = buildHeaderIndex(sheet);
  var row = findRowByToken(sheet, colOf, token);
  if (!row) throw new Error('신청 정보를 찾을 수 없습니다.');
  /* ★[REBOOK_1130 J-1129-174] 취소된 예약은 거절 — 스위치(REBOOK_ON)가 켜져 있고 관리자가 다시 예약을 허용(REBOOK_OK_<코드>)한 경우만 받는다.
     예약금 갈래는 여기서 판정만(쓰기 없음) · 쓰기는 슬롯 잠금을 지난 뒤(_rebookApply_) */
  var _rbPlan = null;
  if (String(row.get('상태') || '').trim() === ST.CANCELLED && _rebookOk_(row.get('개인코드'))) { _rbPlan = _rebookPlan_(row); if (_rbPlan.error) throw new Error(_rbPlan.error); }
  if (!_rbPlan && String(row.get('상태') || '').trim() === ST.CANCELLED) throw new Error('취소된 예약입니다. 다시 진행을 원하시면 카카오톡으로 문의해 주세요.');
  /* ★★[SCHED_SESSION_NO_EXPIRE 2026-10-08 점검] «신청 후 7일» 은 옛 메일 «전용 링크»(화면 B)의 수명이다 — 마이페이지 로그인 길(handleSubmitSchedule)엔 걸지 않는다.
     종전엔 같은 함수를 타서 문의 8일째부터 마이페이지 «일정 선택 · 시간 변경»이 늘 «전용 링크 유효기간이 지났습니다»로 막혔다(마이페이지는 단추를 계속 보여 줬다). 되돌리지 말 것 */
  if (!viaSession && !_rbPlan && isExpired(row.get('신청일시'))) throw new Error('전용 링크 유효기간이 지났습니다.');
  if (!dateKey || !time) throw new Error('날짜와 시간을 선택해 주세요.');
  /* [CR_NUM_VALID 2026-10-09 점검 C-16] 현금영수증 번호는 휴대폰 · 사업자번호만 — 쓰기 전에 거절(70_journey _crReject · 붙여넣기 전이면 종전대로) */
  var _crBad = (typeof _crReject === 'function') ? _crReject(cashReceipt) : null; if (_crBad) throw new Error(_crBad.error);
  /* [RESCHED_NOW 2026-10-09 점검 D-3] 상담 예약금을 이미 냈으면(입금 확인 · 카드 승인) 시간만 바꾼다 — 입금자명을 받지도 덮지도 않고 «카드 결제 대기»도 걸지 않는다.
     시간을 바꾸면 상태는 «시간선택완료»로 돌아가고 관리자 승인 뒤 확정 메일 · 카톡이 다시 간다(아래 그대로) · 입금확인은 지우지 않는다 */
  var _dep = { paid: false, card: false }; try { _dep = _consultDeposit(row, findCustomerByCode(String(row.get('개인코드') || '').trim())); } catch (e) {}
  if (_rbPlan && _rbPlan.kind !== 'use' && _rbPlan.kind !== 'none') _dep.paid = false;   // [REBOOK_1130] 환불을 받거나 이미 환불됐으면 새 예약금을 받는다(처음 예약과 같은 길)
  if (_dep.paid) { payer = ''; _byCard = false; }

  // 제출된 시간이 그 날짜(요일)의 유효 슬롯인지 검증 — 잘못된 값 차단
  if (slotsForDate(dateKey).indexOf(time) === -1) {
    throw new Error('선택하신 시간은 예약 가능한 시간이 아닙니다. 다시 선택해 주세요.');
  }
  /* ★★[PAST_SLOT_REJECT 2026-08-26 상담 흐름 점검 C3] 지난 날짜·지난 시간은 서버가 거절한다.
     종전엔 요일 검증뿐이라 2020년 날짜도 통과했고, 화면도 자정 기준으로만 잘라서
     저녁에 들어온 고객이 «오늘 11:30»을 신청하고 «접수되었습니다»를 봤다 — 첫 접점에서
     가장 자주 밟힐 구멍. 프런트에만 있는 규칙은 규칙이 아니다(SEAT_Q_MIN 과 같은 원칙). */
  (function () {
    /* ★normalizeDateKey 는 '2026-6-7'처럼 **비패딩**이다(1694행 경고 주석) — 문자열 비교는 10월을 9월보다
       과거로 정렬한다. 반드시 숫자(yyyymmdd)로 비교한다. 처음에 문자열로 짰다가 자가 검증에서 잡았다. */
    var _nowK = new Date(Date.now() + 9 * 3600e3);   // KST
    var _todayNum = _nowK.getUTCFullYear() * 10000 + (_nowK.getUTCMonth() + 1) * 100 + _nowK.getUTCDate();
    var _dm = String(normalizeDateKey(dateKey)).match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    var _dkNum = _dm ? (Number(_dm[1]) * 10000 + Number(_dm[2]) * 100 + Number(_dm[3])) : 0;
    if (!_dkNum || _dkNum < _todayNum) throw new Error('지난 날짜는 선택할 수 없습니다. 다른 날짜를 골라 주세요.');
    if (_dkNum === _todayNum) {
      var _hm = String(time).match(/^(\d{1,2}):(\d{2})/);
      var _nowMin = _nowK.getUTCHours() * 60 + _nowK.getUTCMinutes();
      if (_hm && (Number(_hm[1]) * 60 + Number(_hm[2])) <= _nowMin) {
        throw new Error('이미 지난 시간입니다. 다른 시간을 골라 주세요.');
      }
    }
  })();

  // 셀프 변경(확정 후 재방문) 시 24시간 전까지만 허용
  var status = row.get('상태');
  if (status === ST.CONFIRMED || status === ST.APPROVED) {
    var cur = parseDateTime(row.get('선택날짜'), row.get('선택시간'));
    if (cur && (cur.getTime() - Date.now()) < CONFIG.CONFIRM_DEADLINE_HOURS * 3600 * 1000) {
      throw new Error('상담 ' + deadlineLabel() + ' 전부터는 변경할 수 없습니다. 카카오톡으로 문의해 주세요.');
    }
  }

  // [임시고정 연동] 활성 가예약(요청/승인) 보유 시 상담일은 당기기만 허용 — '상담 7일 내 진행' 전제가 뒤로 밀리지 않게
  if (row.get('선택날짜')) {
    var _hc2 = findCustomerByCode(String(row.get('개인코드') || '').trim());
    var _hr2 = _hc2 ? _parseJsonSafe(_hc2.get('동의기록')).가예약 : null;
    var _newN = _dayNum(dateKey), _oldN = _dayNum(row.get('선택날짜'));
    if (_hr2 && (_hr2.status === '요청' || _hr2.status === '승인')
        && _newN != null && _oldN != null && _newN > _oldN) {
      throw new Error('예식일 임시 고정 중에는 상담일을 지금보다 뒤로 옮길 수 없어요. 더 이른 날짜를 선택하시거나, 마이페이지에서 임시 고정을 취소한 뒤 변경해 주세요.');
    }
  }

  var flex = Array.isArray(flexArr) ? flexArr.join(', ') : String(flexArr || '');

  // [P1.5 작업6] Lock + 점유 재확인 — 동시 제출 직렬화 + 이미 확정된 슬롯 차단(더블 확정 0)
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요. (서버 혼잡)' }; }
  try {
    if (_slotTaken(dateKey, time, row.num)) {
      return { ok: false, slotTaken: true, error: '방금 마감되었어요. 다른 시간을 선택해 주세요.' };
    }
    writeCell(sheet, colOf, row.num, '선택날짜', dateKey);
    writeCell(sheet, colOf, row.num, '선택시간', time);
    writeCell(sheet, colOf, row.num, '그외가능시간대', flex);
    writeCell(sheet, colOf, row.num, '기타희망시간', String(etc || '').slice(0, 60));
    writeCell(sheet, colOf, row.num, '상태', ST.PICKED);
    if (_rbPlan) _rebookApply_(sheet, colOf, row, _rbPlan);   // [REBOOK_1130] 예약금 갈래 · 고객 단계 · 허용 표시 지움
    // [현금영수증] 예약 단계에서 발급 번호 등록 — 동의기록.현금영수증(계약금·중도금·잔금 공유). 빈값/자진발급은 미설정 유지.
    try {
      var _crIn = ((typeof _crKR === 'function') ? _crKR(cashReceipt) : String(cashReceipt == null ? '' : cashReceipt).replace(/[^0-9]/g, '')).slice(0, 30);   // [PHONE_AUTOFILL_82] «8210…» 을 010 으로
      if (_crIn) {
        var _crCust = findCustomerByCode(String(row.get('개인코드') || '').trim());
        if (_crCust) {
          var _crCs = getCustomersSheet(), _crCo = buildHeaderIndex(_crCs), _crRec = _parseJsonSafe(_crCust.get('동의기록'));
          if (String(_crRec.현금영수증 || '') !== _crIn) { _crRec.현금영수증 = _crIn; touchCustomer(_crCs, _crCo, _crCust.num, { '동의기록': JSON.stringify(_crRec) }); }
        }
      }
    } catch (e) { Logger.log('현금영수증 예약등록 실패: ' + (e && e.message)); }
    // [입금자명] 예약금 입금자(본인 아닐 수 있음)를 Customers '입금자명'에 저장 — 관리자가 통장 입금과 신청자를 대조(카드결제 시 재기록됨)
    try {
      var _pyr = String(payer == null ? '' : payer).trim().replace(/[\r\n\t]+/g, ' ').slice(0, 20);
      if (_pyr) {
        var _pyCust = findCustomerByCode(String(row.get('개인코드') || '').trim());
        if (_pyCust) { var _pyCs = getCustomersSheet(), _pyCo = buildHeaderIndex(_pyCs); if (_pyCo['입금자명']) touchCustomer(_pyCs, _pyCo, _pyCust.num, { '입금자명': _pyr }); }
      }
    } catch (e) { Logger.log('입금자명 예약등록 실패: ' + (e && e.message)); }
    try {   // [DEPOSIT_CARD] 결제 방법 기록 — 카드면 '카드', 계좌이체로 다시 신청하면 지운다(관리자 큐 «카드 결제 대기» 표시의 근거)
      var _pbCust = findCustomerByCode(String(row.get('개인코드') || '').trim());
      if (_pbCust) {
        var _pbRec = _parseJsonSafe(_pbCust.get('동의기록')), _pbWas = _pbRec.예약금결제 || '';
        if (_byCard) _pbRec.예약금결제 = '카드'; else delete _pbRec.예약금결제;
        if ((_pbRec.예약금결제 || '') !== _pbWas) { var _pbCs = getCustomersSheet(), _pbCo = buildHeaderIndex(_pbCs); touchCustomer(_pbCs, _pbCo, _pbCust.num, { '동의기록': JSON.stringify(_pbRec) }); }
      }
    } catch (e) { Logger.log('결제방법 기록 실패: ' + (e && e.message)); }
    /* [SLOT_NOTICE_CAP 2026-10-09 라운드 8] 같은 예약의 «시간 선택» 관리자 알림(카톡 · 메일)은 한 시간에 3번 · 전체 30번까지 —
       링크로 거듭 보내 관리자 메일함을 채우지 못하게(관리 화면 · 아침 보고에는 늘 지금 선택이 보인다) */
    var _slotOk = true; try { var _snc = CacheService.getScriptCache(), _snh = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMddHH'), _snk = 'SLOTN_' + String(row.num) + '_' + _snh, _sna = 'SLOTNALL_' + _snh, _snn = +(_snc.get(_snk) || 0), _snall = +(_snc.get(_sna) || 0); if (_snn >= 3 || _snall >= 30) _slotOk = false; else { _snc.put(_snk, String(_snn + 1), 3700); _snc.put(_sna, String(_snall + 1), 3700); } } catch (eSn) {}
    if (_slotOk) notifyKakao('admin.slotPicked', String(row.get('개인코드') || '').trim(), { names: coupleNames(row), date: dateKey, time: time, card: _byCard });   // 관리자: 슬롯 선택됨 · 승인 필요(카톡) — 카드면 «결제되면 자동 확정»

    var mailOk = false, mailErrMsg = '';
    if (_slotOk) try {
      sendAdminNotifyEmail(row, dateKey, time, flex, String(etc || ''), _byCard, _dep.paid);   // [RESCHED_NOW] 낸 예약금이면 «입금 확인 후» 대신 «시간만 확인»
      mailOk = true;
    } catch (mailErr) {
      mailErrMsg = (mailErr && mailErr.message) || String(mailErr);
      Logger.log('❌ 관리자 알림 메일 실패: ' + mailErrMsg);
      // 남은 메일 할당량 함께 기록 (한도 초과 진단용)
      try { Logger.log('   남은 Gmail 할당량: ' + MailApp.getRemainingDailyQuota()); } catch (q) {}
      notifyStudio('[상담] ⚠️오류 · 관리자 알림 메일 발송 실패', coupleNames(row) + ' · ' + dateKey + ' ' + time + '\n' + mailErrMsg);
    }
    // [임시고정] 예식일 가예약 '요청' 저장(체크 시) — 슬롯 유효 + 미점유 + 상담일이 7일 이내일 때만. 관리자 승인 시 점유 확정. best-effort(본 예약은 영향 X).
    if (hold && hold.date && hold.slot) {
      try {
        // [7일 규칙 백스톱] 상담일이 오늘(KST)+7일 이후면 임시고정 미적용(클라이언트가 먼저 안내·차단 — 우회 대비)
        //   ※ dateKey는 'Y-M-D' 비패딩 — _dayNum으로 패딩 무관 비교(패딩 정규식을 쓰면 저장이 전부 스킵되는 버그)
        var _ckN = _dayNum(dateKey);
        var _t7 = String(_kstYmd(new Date())).match(/^(\d{4})-(\d{2})-(\d{2})$/);
        var _lim7 = new Date(+_t7[1], +_t7[2] - 1, +_t7[3] + 7);
        var _limN = _lim7.getFullYear() * 10000 + (_lim7.getMonth() + 1) * 100 + _lim7.getDate();
        if (_ckN == null || _ckN > _limN) throw new Error('hold-skip');
        var _hc = String(row.get('개인코드') || '').trim(), _hd = String(hold.date).trim(), _hs = String(hold.slot).trim();
        if (_hc && WEDDING_SLOT.SLOTS.indexOf(_hs) !== -1 && /^\d{4}-\d{2}-\d{2}$/.test(_hd)) {
          var _cs = getCustomersSheet(), _cco = buildHeaderIndex(_cs), _cust = findCustomerByCode(_hc);
          if (_cust && !_weddingSlotTaken(_cs, _cco, _hd, _hs, _hc)) {
            var _rec = _parseJsonSafe(_cust.get('동의기록')), _ex = _rec.가예약;
            if (typeof _calFloorBad_ === 'function' && _calFloorBad_(_hd, [_ex && _ex.date, _ymdOf(_cust.get('예식일'))])) throw new Error('hold-floor');   // [CAL_FLOOR_SRV_1130] 바닥 앞 새 임시고정은 저장하지 않는다(본 예약은 그대로 · best-effort 와 같은 길)
            if (!(_ex && _ex.status === '승인' && _ex.date === _hd && _ex.slot === _hs)) {   // 이미 승인된 동일 홀드면 보존(재제출이 승인→요청으로 되돌리지 않게)
              _rec.가예약 = { date: _hd, slot: _hs, status: '요청', at: fmtKST(new Date()) };
              touchCustomer(_cs, _cco, _cust.num, { '동의기록': JSON.stringify(_rec) });
              notifyKakao('admin.holdRequest', _hc, { date: _hd, slot: _hs });
            }
          }
        }
      } catch (e) {}
    }
    return { ok: true, mailOk: mailOk, mailErr: mailErrMsg };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

// 화면 C 제출(미쿠) → 상태=변경제안 + 고객에게 제안 메일④
function submitProposal(token, sig, newDate, newTime, memo) { _SRV = true;
  token = _btnStr_(token); sig = _btnStr_(sig); newDate = _btnStr_(newDate); newTime = _btnStr_(newTime); memo = _btnStr_(memo);   // [ENTRY_ARGS_SRV] 글자만
  if (!verifySig_(token, 'change', sig)) throw new Error('권한이 없습니다.');
  var sheet = getSheet();
  var colOf = buildHeaderIndex(sheet);
  var row = findRowByToken(sheet, colOf, token);
  if (!row) throw new Error('예약을 찾을 수 없습니다.');
  newDate = String(newDate || '').trim();
  newTime = String(newTime || '').trim();
  if (!newDate || !newTime) throw new Error('새 날짜와 시간을 입력해 주세요.');

  writeCell(sheet, colOf, row.num, '변경제안날짜', newDate);
  writeCell(sheet, colOf, row.num, '변경제안시간', newTime);
  if (colOf['변경제안메모'] != null) writeCell(sheet, colOf, row.num, '변경제안메모', String(memo || ''));   // [Task12] 마이페이지 노출용(칼럼 있을 때만 · 없으면 무시)
  writeCell(sheet, colOf, row.num, '상태', ST.PROPOSED);

  try {
    sendProposalEmail(row, newDate, newTime, String(memo || ''));
  } catch (mailErr) {
    notifyStudio('[상담] ⚠️오류 · 변경 제안 메일 발송 실패', coupleNames(row) + ' · ' + mailErr.message);
  }
  return { ok: true };
}

// ─────────────────────────────────────────────────────────────────────────────
// [Task12] 변경제안메모 칼럼 자동 추가 — GAS 편집기에서 "한 번" 실행.
//   동작: '변경제안시간' 다음에 '변경제안메모' 칼럼 1개 삽입 + 텍스트 서식(@) + 너비 설정.
//   멱등: 이미 칼럼이 있으면 아무 일도 하지 않음 (재실행해도 안전).
//   ※ 직접 setupConsultation()을 다시 돌리는 것보다 안전(다른 칼럼·서식·필터에 영향 X).
// ─────────────────────────────────────────────────────────────────────────────
function addProposalMemoColumn() { _requireAdmin();
  var sheet = getSheet();
  var colOf = buildHeaderIndex(sheet);
  if (colOf['변경제안메모'] != null) {
    Logger.log('이미 있음 · 작업 없음. (열 ' + colOf['변경제안메모'] + ')');
    return '이미 추가됨 (열 ' + colOf['변경제안메모'] + ')';
  }
  var afterCol = colOf['변경제안시간'];
  if (afterCol == null) throw new Error('"변경제안시간" 칼럼을 찾을 수 없습니다. setupConsultation()으로 시트 초기화가 되었는지 확인해 주세요.');
  sheet.insertColumnAfter(afterCol);                                            // '변경제안시간' 다음에 1칸 삽입
  var newCol = afterCol + 1;
  sheet.getRange(1, newCol).setValue('변경제안메모');                            // 헤더
  var lastRow = Math.max(1, sheet.getMaxRows() - 1);
  sheet.getRange(2, newCol, lastRow, 1).setNumberFormat('@');                   // 텍스트 서식 고정
  sheet.setColumnWidth(newCol, 240);
  Logger.log('"변경제안메모" 칼럼 추가 완료 (열 ' + newCol + ')');
  return 'OK · 추가됨 (열 ' + newCol + ')';
}

// ============================ STEP 9 · 캘린더 연동 ============================
// 가능일/마감 슬롯 계산 — 데모 isAvail()/FULL 대체
function getAvailability() { _gsr_();
  var avail = {}, full = {}, blockers = [];
  var cal = getCalendar();
  var now = new Date(); now.setHours(0, 0, 0, 0);
  var end = new Date(now); end.setDate(end.getDate() + SYS.SEARCH_DAYS);

  if (cal) {
    cal.getEvents(now, end).forEach(function (ev) {
      var title = ev.getTitle() || '';
      if (SYS.AVAIL_KEYWORD.test(title)) {
        // '상담가능' 일정이 걸친 날짜를 가능일로
        eachDate(ev.getStartTime(), ev.getEndTime(), ev.isAllDayEvent(), function (d) { avail[dkey(d)] = true; });
      } else {
        blockers.push(ev); // 예식 등 다른 일정 = 막는 일정
      }
    });
  }

  // 1) 이미 확정/승인된 예약 슬롯 → 마감
  var sheet = getSheet();
  var colOf = buildHeaderIndex(sheet);
  var last = sheet.getLastRow();
  if (last >= SYS.DATA_START_ROW) {
    var dCol = colOf['선택날짜'], tCol = colOf['선택시간'], sCol = colOf['상태'];
    var vals = sheet.getRange(SYS.DATA_START_ROW, 1, last - SYS.DATA_START_ROW + 1, sheet.getLastColumn()).getValues();
    vals.forEach(function (r) {
      var st = String(r[sCol - 1]).trim();   // 수기 입력 공백 방지 · 마감 슬롯이 빈 슬롯으로 새는 것 차단(다른 비교부와 일관)
      if (LOCKED_STATES.indexOf(st) === -1) return;
      var dk = normalizeDateKey(r[dCol - 1]);
      var tm = String(r[tCol - 1]).trim();
      if (dk && tm) addFull(full, dk, tm);
    });
  }

  // 2) 예식 등 캘린더 일정으로 막힌 슬롯 → 마감 / 종일 일정이면 그 날 제외
  blockers.forEach(function (ev) {
    if (ev.isAllDayEvent()) {
      eachDate(ev.getStartTime(), ev.getEndTime(), true, function (d) { delete avail[dkey(d)]; });
    }
  });
  Object.keys(avail).forEach(function (dk) {
    slotsForDate(dk).forEach(function (time) {
      var s = parseDateTime(dk, time);
      if (!s) return;
      var e2 = new Date(s.getTime() + CONFIG.SLOT_DURATION_MIN * 60000);
      for (var i = 0; i < blockers.length; i++) {
        if (blockers[i].isAllDayEvent()) continue;
        if (blockers[i].getStartTime() < e2 && blockers[i].getEndTime() > s) { addFull(full, dk, time); break; }
      }
    });
  });

  return { avail: Object.keys(avail), full: full };
}

// 가능일 조회는 캘린더 120일 쿼리(느림)이고 결과가 '전 사용자 공통'이라, 스크립트 캐시로 공유(짧은 TTL).
//   예약 확정/취소 등 슬롯 변동 시 _bustAvailCache()로 즉시 무효화. 캘린더 직접 편집은 TTL(90초)로 반영.
var AVAIL_CACHE_KEY = 'avail_v2';
function _cachedAvailability() { _gsr_();
  var c = null;
  try { c = CacheService.getScriptCache(); } catch (e) { c = null; }
  if (c) { try { var hit = c.get(AVAIL_CACHE_KEY); if (hit) return JSON.parse(hit); } catch (e) {} }
  var data = getAvailability();
  if (c) { try { c.put(AVAIL_CACHE_KEY, JSON.stringify(data), 90); } catch (e) {} }
  return data;
}
function _bustAvailCache() { _gsr_(); try { CacheService.getScriptCache().remove(AVAIL_CACHE_KEY); } catch (e) {} }
// 가능일 캐시 워밍 — 1분 트리거로 항상 데워두면 '첫 방문'도 즉시. 트리거 등록은 setupAllTriggers(warmAvailCache 포함)로 일원화.
function warmAvailCache() { _trigIn_(arguments[0]); try { var d = getAvailability(); CacheService.getScriptCache().put(AVAIL_CACHE_KEY, JSON.stringify(d), 90); } catch (e) {} }
// setupAvailWarmTrigger 제거(2026-06-16): setupAllTriggers가 warmAvailCache를 동일 빈도(1분)로 등록 → 중복 셋업 경로 정리.

// 확정 예약을 캘린더 일정으로 생성/갱신 (미쿠가 한눈에 봄)
var _CAL_ERR = '';   // [CAL_RESULT] 마지막 캘린더 실패 글(승인 · 수락의 관리자 알림 한 통에 싣는다 · 실행마다 빈 글로 다시 시작)
function syncCalendarEvent(sheet, colOf, rowNum, dateKey, time, names, phone, quiet) { _gsr_();
  /* [CAL_RESULT 2026-10-09 라운드 5] true 됨 · false 안 됨(캘린더를 못 엶 · 날짜를 못 읽음 · 만들기 실패) · null 캘린더를 안 씀(설정 없음).
     승인 · 수락은 false 를 «안 된 것»으로 세고, 결과 글의 «캘린더에도 등록»은 true 일 때만 말한다. quiet 면 여기서 따로 알리지 않는다(부른 쪽 알림 한 통에 싣는다) */
  _CAL_ERR = '';
  var cal = getCalendar();
  if (!cal) {
    if (!(CONFIG.CALENDAR_ID && CONFIG.CALENDAR_ID.charAt(0) !== '[')) return null;
    _CAL_ERR = '캘린더를 열지 못했어요';
    if (!quiet) { try { notifyStudio('[상담] ⚠️오류 · 캘린더 일정 생성 실패', names + ' · ' + dateKey + ' ' + time + '\n' + _CAL_ERR); } catch (eN) {} }
    return false;
  }
  var start = parseDateTime(dateKey, time);
  if (!start) { _CAL_ERR = '날짜 · 시간을 읽지 못했어요'; return false; }
  var endT = new Date(start.getTime() + CONFIG.SLOT_DURATION_MIN * 60000);
  var title = SYS.EVENT_PREFIX + names;
  var desc = '상담 예약 (확정)\n' + names + '\n연락처: ' + (phone || '-');
  var existingId = row(sheet, colOf, rowNum).get('캘린더이벤트ID');
  try {
    if (existingId) {
      var ev = cal.getEventById(existingId);
      if (ev) { ev.setTime(start, endT); ev.setTitle(title); ev.setDescription(desc); return true; }
    }
    var created = cal.createEvent(title, start, endT, { description: desc });
    writeCell(sheet, colOf, rowNum, '캘린더이벤트ID', created.getId());
    return true;
  } catch (e) {
    _CAL_ERR = String((e && e.message) || e);
    if (!quiet) notifyStudio('[상담] ⚠️오류 · 캘린더 일정 생성 실패', names + ' · ' + dateKey + ' ' + time + '\n' + _CAL_ERR);
    return false;
  }
}

// 캘린더 일정 삭제 (취소 시) — 저장된 이벤트ID로 그 일정만 정확히 제거. 성공하면 시트의 ID도 비움.
function deleteCalendarEvent(sheet, colOf, rowNum, names) { _gsr_();
  var existingId = row(sheet, colOf, rowNum).get('캘린더이벤트ID');
  if (!existingId) return null; // 지울 일정 없음 — [CANCEL_RESULT] null(안 씀) · false(못 지움) · true(지움)
  var cal = getCalendar();
  if (!cal) { if (!(CONFIG.CALENDAR_ID && CONFIG.CALENDAR_ID.charAt(0) !== '[')) return null; try { notifyStudio('[상담] ⚠️오류 · 캘린더 일정 삭제 실패', (names || '') + '\n캘린더를 열지 못했어요 · 일정을 직접 지워 주세요'); } catch (eN) {} return false; }   // [CANCEL_RESULT] 캘린더를 쓰는데 못 열었으면 false · 어느 취소 길이든 알린다
  try {
    var ev = cal.getEventById(existingId);
    if (ev) ev.deleteEvent();
    writeCell(sheet, colOf, rowNum, '캘린더이벤트ID', ''); // ID 비움 (재삭제·오작동 방지)
    return true;
  } catch (e) {
    notifyStudio('[상담] ⚠️오류 · 캘린더 일정 삭제 실패', (names || '') + '\n' + e.message);
    return false;
  }
}
// 메일① — 전용 URL (신청 즉시, 고객) · "신청 접수"(확정 아님)
function sendUrlEmail(to, names, url, summary) { _requireAdmin();
  var summaryBlock = (summary && String(summary).trim())
    ? '<div style="margin:14px auto 0;max-width:380px;text-align:center;font-family:\'Noto Sans KR\',sans-serif;font-size:12px;color:#8A8475;line-height:1.7">신청 내용 · ' + esc(summary) + '</div>'
    : '';
  var inner =
    '<p style="font-family:\'Noto Serif KR\',serif;font-size:15px;line-height:1.9;font-weight:400;text-align:center;color:#3A2D22;margin:20px 0 0">' +
      esc(names) + ' 님,<br>대면 상담 신청이 <span style="color:#7A5F37;font-weight:500">접수</span>되었습니다.' +
    '</p>' +
    summaryBlock +
    '<div style="margin:16px auto 0;max-width:300px;padding:10px 0;border-top:1px solid rgba(184,154,117,0.4);border-bottom:1px solid rgba(184,154,117,0.4);text-align:center;font-family:\'Noto Serif KR\',serif;font-size:12px;font-weight:400;color:#8A7A5E;letter-spacing:0.02em">' +
      '아직 예약이 확정된 것은 아닙니다' +
    '</div>' +
    '<p style="font-family:\'Noto Serif KR\',serif;font-size:13.5px;line-height:1.85;font-weight:400;text-align:center;color:#5A554C;margin:18px 0 0">' +
      '아래에서 원하시는 날짜와 시간을<br>선택해 주세요.' +
    '</p>' +
    '<div style="text-align:center;margin:28px 0 0;">' +
      '<a href="' + safeAttr(url) + '" style="display:inline-block;min-width:220px;padding:17px 40px;background:#B89A75;color:#FFFFFF;font-family:\'Noto Serif KR\',serif;font-size:14px;font-weight:500;letter-spacing:0.08em;text-decoration:none;border-radius:4px;box-shadow:0 4px 14px rgba(184,154,117,0.32)">일정 선택하기</a>' +
    '</div>' +
    '<p style="font-family:\'Cormorant Garamond\',serif;font-style:italic;font-size:11px;letter-spacing:0.08em;text-align:center;color:#A39C8E;margin:16px 0 0">신청자 전용 링크 · ' + CONFIG.URL_VALID_DAYS + ' days valid</p>' +
    '<div style="margin:26px auto 0;max-width:440px;text-align:center">' +
      '<details style="text-align:center">' +
        '<summary style="cursor:pointer;list-style:none;font-family:\'Noto Serif KR\',serif;font-size:11px;font-weight:400;color:#A39C8E;letter-spacing:0.02em;outline:none">버튼이 열리지 않나요?</summary>' +
        '<div style="margin-top:10px;padding:12px 14px;background:#F5F3EF;border:1px solid #E2DCD2;border-radius:4px">' +
          '<div style="font-size:10px;color:#8A8475;margin-bottom:6px;font-family:\'Noto Sans KR\',sans-serif">아래 주소를 복사해 브라우저에 붙여넣어 주세요</div>' +
          '<a href="' + safeAttr(url) + '" style="font-size:10px;color:#6E6557;word-break:break-all;text-decoration:none;line-height:1.6;font-family:monospace">' + esc(url) + '</a>' +
        '</div>' +
      '</details>' +
    '</div>';
  GmailApp.sendEmail(to, '[Moment Edit] 상담 일정을 선택해 주세요 (신청 접수)', '',
    { htmlBody: emailShell('상담 신청이 접수되었습니다', inner), name: SYS.FROM_NAME });
}

// ② 신규 신청 즉시 — 관리자(미쿠)에게 정리된 요약 메일 (한눈에)
// 값 있을 때만 infoRow (빈 항목·'—' 자동 숨김)
function infoRowIf(label, val) { _gsr_();
  var v = (val == null) ? '' : String(val).trim();
  if (!v || v === '—') return '';
  return infoRow(label, esc(v));
}
// 연락처 → tel 링크 (모바일에서 탭하면 전화)
function telLink(phone) { _gsr_();
  var p = String(phone || '').trim();
  if (!p) return '—';
  var num = p.replace(/[^0-9+]/g, '');
  return '<a href="tel:' + num + '" style="color:#3A2D22;text-decoration:none;border-bottom:1px solid #DDD3C2">' + esc(p) + '</a>';
}
// 이메일 → mailto 링크
function mailLink(email) { _gsr_();
  var e = String(email || '').trim();
  if (!e) return '—';
  return '<a href="mailto:' + esc(e) + '" style="color:#3A2D22;text-decoration:none;border-bottom:1px solid #DDD3C2">' + esc(e) + '</a>';
}
// 하객 값 — '초과' 포함 시 빨간 강조
function guestValue(v) { _gsr_();
  var s = String(v || '').trim();
  if (!s || s === '—') return '';
  if (/초과/.test(s)) {
    return '<span style="color:#8C3F38;font-weight:600">' + esc(s) + '</span>';
  }
  return esc(s);
}

// 고객 노출용 — '(⚠ 권장 정원 초과)' 류 운영자 경고 꼬리표를 떼고 인원 숫자만 남김
function stripGuestFlag(v) { _gsr_();
  return String(v || '')
    .replace(/\s*\(?[⚠️!\s]*권장\s*정원\s*초과\)?/g, '')
    .trim();
}

// 운영자 메일용 — 시트 row에서 신청상세 전체를 읽어 정리 블록 생성 (상담 준비용)
function applicantDetailRows(row) { _gsr_();
  var out = '';
  out += infoRowIf('알게된 경로', row.get('경로'));
  out += infoRowIf('예식 일자', row.get('예식일자'));
  out += infoRowIf('요일', row.get('요일'));
  out += infoRowIf('시간대', row.get('시간대'));
  // 하객 — 초과 시 빨간 강조
  var guest = guestValue(row.get('하객'));
  if (guest) out += infoRow('하객', guest);
  out += infoRowIf('디지털 참석', row.get('디지털참석'));
  out += infoRowIf('의상', row.get('의상'));
  out += infoRowIf('분위기·스냅', row.get('분위기·스냅'));
  out += infoRowIf('중요하게 여김', row.get('중요하게여김'));
  out += infoRowIf('망설이는 점', row.get('망설이는점'));
  out += infoRowIf('준비 상황', row.get('준비상황'));
  out += infoRowIf('참고 링크', row.get('참고링크'));
  var memo = row.get('자유메모');
  if (memo && String(memo).trim()) out += infoRow('자유 메모', esc(memo).replace(/\n/g, '<br>'));
  return out;
}
// 섹션 소제목 (운영자 메일 구획)
function sectionLabel(txt) { _gsr_();
  return '<div style="font-family:\'Cormorant Garamond\',serif;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#7A5F37;text-align:center;margin:26px 0 4px">' + esc(txt) + '</div>';
}

function sendNewInquiryEmail(groom, bride, phone, email, memo, parsed) { _requireAdmin();
  if (!CONFIG.ADMIN_EMAIL || CONFIG.ADMIN_EMAIL.charAt(0) === '[') {
    Logger.log('  (ADMIN_EMAIL 미설정 · 신규 신청 알림 건너뜀)'); return;
  }
  var names = groom + ' · ' + bride;
  var rows = infoRow('성함', esc(names)) + infoRow('연락처', telLink(phone)) + infoRow('이메일', mailLink(email));
  // 신청상세 항목들을 보기 좋은 순서로
  var order = ['경로','예식일자','요일','시간대','하객','디지털참석','의상','분위기·스냅','중요하게여김','망설이는점','준비상황','참고링크'];
  order.forEach(function (k) {
    if (parsed[k] && parsed[k] !== '—') rows += infoRow(k, esc(parsed[k]));
  });
  if (memo) rows += infoRow('자유 메모', esc(memo).replace(/\n/g, '<br>'));
  var inner =
    centerP('새 상담 신청이 접수되었습니다.') +
    '<div style="background:#F7F5F1;padding:6px 20px;border:1px solid #E6E1D8;border-radius:6px;margin:22px 0;">' + rows + '</div>' +
    smallP('고객에게는 일정 선택 링크가 자동 발송되었습니다. 고객이 날짜·시간을 선택하면 [승인] 메일을 다시 받으십니다.');
  CONFIG.SEND_ADMIN_MAIL && GmailApp.sendEmail(CONFIG.ADMIN_EMAIL, adminSubject('①신규', names), '',
    { htmlBody: emailShell('새 상담 신청', inner), name: SYS.FROM_NAME, cc: adminCc() });
}

// 메일② — 새 신청 알림 (시간선택완료, 미쿠) · [승인]/[변경제안] 버튼
function sendAdminNotifyEmail(row, dateKey, time, flex, etc, byCard, paid) { _gsr_();
  if (!CONFIG.ADMIN_EMAIL || CONFIG.ADMIN_EMAIL.charAt(0) === '[') {
    Logger.log('  (ADMIN_EMAIL 미설정 · 미쿠 알림 건너뜀)'); return;
  }
  var token = row.get('토큰');
  var approveUrl = actionUrl_('approve', token);
  var changeUrl = actionUrl_('change', token);
  // 하객 초과 등 상단 플래그
  var guestRaw = String(row.get('하객') || '');
  var flag = /초과/.test(guestRaw)
    ? '<div style="text-align:center;margin:18px 0 0"><span style="display:inline-block;padding:5px 14px;background:#F7ECEA;border:1px solid #E4C9C5;border-radius:16px;font-family:\'Noto Sans KR\',sans-serif;font-size:11px;color:#8C3F38;font-weight:600">⚠ 하객 권장 정원 초과 · ' + esc(guestRaw) + '</span></div>'
    : '';
  var scheduleRows =
    infoRow('성함', coupleNames(row)) +
    infoRow('연락처', telLink(row.get('연락처'))) +
    infoRow('이메일', mailLink(row.get('이메일'))) +
    infoRowIf('그 외 가능 시간대', flex) +
    infoRowIf('기타 희망시간', etc);
  var detailRows = applicantDetailRows(row);
  var inner =
    centerP('새 상담 신청이 들어왔습니다.') +
    // ① 핵심: 일정 카드 + 결정 버튼을 위로
    dateCard('Requested', prettyDate(dateKey), esc(time)) +
    flag +
    (byCard   // [DEPOSIT_CARD] 카드로 낼 신청 — 결제가 끝나면 서버가 확정한다. 먼저 승인하면 결제 없이 확정된다
      ? '<p style="font-family:\'Noto Sans KR\',sans-serif;font-size:12px;color:#A4564E;text-align:center;margin:18px 0 12px;">⚠️ <b style="color:#8C3F38">카드 결제 대기</b> · 결제되면 자동으로 확정돼요. 승인을 먼저 누르지 마세요.</p>'
      : paid   // [RESCHED_NOW] 예약금을 이미 받은 분이 시간을 바꿨다 — 통장을 다시 찾을 일이 없다(관리자 큐 «예약금 받음(시간 확인 필요)»와 같은 말)
      ? '<p style="font-family:\'Noto Sans KR\',sans-serif;font-size:12px;color:#5A554C;text-align:center;margin:18px 0 12px;"><b style="color:#3A2D22">예약금은 이미 받았어요</b> · 바뀐 시간만 확인하고 승인해 주세요.</p>'
      : '<p style="font-family:\'Noto Sans KR\',sans-serif;font-size:12px;color:#A4564E;text-align:center;margin:18px 0 12px;">⚠️ <b style="color:#8C3F38">입금 확인 후</b> 승인해 주세요.</p>') +
    emailBtn(approveUrl, '✓ 승인하기') +
    emailBtnOutline(changeUrl, '시간 변경 제안') +
    // ② 상세는 아래로
    sectionLabel('Contact · 고객') +
    '<div style="background:#F7F5F1;padding:6px 20px;border:1px solid #E6E1D8;border-radius:6px;margin:6px 0 0;">' + scheduleRows + '</div>' +
    sectionLabel('Application · 신청 내용') +
    '<div style="background:#FCFBF9;padding:6px 20px;border:1px solid #ECE8E1;border-radius:6px;margin:6px 0 0;">' + (detailRows || infoRow('내용', '—')) + '</div>' +
    smallP('승인하면 고객에게 확정 메일이 발송되고, 캘린더에 일정이 등록됩니다.');
  CONFIG.SEND_ADMIN_MAIL && GmailApp.sendEmail(CONFIG.ADMIN_EMAIL, adminSubject('②승인요청', row, dateKey, time), '',
    { htmlBody: emailShell('새 상담 신청', inner), name: SYS.FROM_NAME, cc: adminCc() });
}

// 메일③/⑤ — 예약 확정 (승인/수락, 고객) · ★완료 · 정확한 주소·준비안내
function sendConfirmEmail_(to, names, dateKey, time, isChange, token, row) {
  if (!CONFIG.SEND_CONFIRM_MAIL) return;  // [P1.5] 기본 OFF · 마이페이지가 확정 상태를 대체
  var head = isChange ? '예약이 변경·확정되었습니다' : '예약이 확정되었습니다';
  /* [DRESS_PICK] 시착 준비 한 줄 — 스위치(사이트 dress-refs.js live)가 켜졌고 · 시그니처 · 의상이 «자체 준비»가 아닐 때만. 못 가리면 싣지 않는다 */
  var dressLine = '';
  /* ★[MAIL_LINK_INK 2026-10-23 코워크 검토 1] 메일 안 글자 링크는 #7A5F37(흰 바탕 5.97:1) — #B89A75 는 선 색(2.65:1)이라 글자에 쓰지 않는다.
     같은 링크 한 벌(마이페이지 · 카카오톡 · 지도에서 보기)을 상담 메일 · 취소 화면 · 가입 메일 · 대체 메일 모두 맞췄다. 강조 글 · 머리 이름표의 금빛은 따로 정한다
     ★[MAIL_TEXT_INK 2026-10-23 사장님 «진행» · 코워크 회신 3] 그 «따로»를 정했다 — 강조 글(예약이 확정 · 접수 · 다른 시간을 제안 · 대면 상담) · 머리 이름표(Confirmed …) · 항목 이름도 #7A5F37.
     금빛 #B89A75 는 선 · 테두리에만 쓴다. 메일만이다 — GAS 화면(취소 화면 · 신청 · 일정 · 변경)의 금빛 글자는 따로 본다 */
  /* ★[DRESS_NO_DEADLINE 2026-10-23 사장님 «참고용»] «두 벌을 미리 고르실 수» → «미리 둘러보실 수» — 고른 것만 입어 보는 것이 아니다 */
  /* ★[DRESS_CONFIRM_ZERO 2026-10-23 코워크 설계 명세 2] 아직 한 벌도 안 고른 분에게만 — 신청 직후부터 고를 수 있어 이미 고른 분에게는 같은 말을 또 하지 않는다 */
  try { if (row && _dressMailOk_(row) && !_dressPicked_(row)) dressLine = smallP('상담 전에 드레스를 <a href="https://momentedit.kr/mypage.html" style="color:#7A5F37;font-weight:500">마이페이지</a>에서 미리 둘러보실 수 있습니다.'); } catch (eD) { dressLine = ''; }
  /* ★[GROOM_JKT_1204 2026-12-04 대표님 문장] 준비물 = 시그니처만 신랑 차림 한 줄(마이페이지 상담 확정 카드와 같은 글) · 웨딩스냅 · 못 가리면 옛 글 그대로.
     알림톡(상담 확정 · 상담 전날)은 손대지 않는다(대표님 «알림톡 X») */
  var prepLine = '특별한 준비물은 없습니다. 편하게 와 주세요.';
  try { var _gjCode = row ? String(row.get('개인코드') || '').trim() : '', _gjCust = (_gjCode && typeof findCustomerByCode === 'function') ? findCustomerByCode(_gjCode) : null;
    if (_gjCust && String(_gjCust.get('상품타입') || '').trim() !== P.PRODUCT_SNAP) prepLine = '신랑님은 예복 사이즈를 정확히 맞추기 위해 흰 셔츠와 검정 구두 차림으로 와 주세요.'; } catch (e) {}
  var inner =
    centerP(esc(names) + ' 님,<br>대면 상담 <b style="color:#7A5F37;font-weight:600">예약이 확정</b>되었습니다.') +
    dateCard('Confirmed', prettyDate(dateKey), esc(time)) +
    infoBlock([
      ['장소', placeValue()],
      ['소요 시간', '약 ' + CONFIG.SLOT_DURATION_MIN + '분 · 두 분 함께 방문 권장'],
      ['준비물', prepLine],
      ['변경 · 취소', '상담 ' + deadlineLabel() + ' 전까지 가능합니다. 이후 변경은 카카오톡으로 문의해 주세요. 드레스 시착 전 취소는 예약금이 전액 환불됩니다.']
    ]) +
    emailBtnOutline(gcalUrl('Moment Edit 상담 · ' + names, dateKey, time, CONFIG.SLOT_DURATION_MIN), '내 캘린더에 추가') +
    dressLine +
    smallP('일정 변경은 <a href="https://momentedit.kr/mypage.html" style="color:#7A5F37;font-weight:500">마이페이지</a>에서 하실 수 있습니다.');
  GmailApp.sendEmail(to, '[Moment Edit] 상담 예약이 확정되었습니다 · ' + prettyDate(dateKey) + ' ' + time, '',
    { htmlBody: emailShell(head, inner), name: SYS.FROM_NAME });
}

// 취소 안내 (고객) — 예약 취소 시 발송. 차분한 안내 + 재예약/문의 경로.
function sendCancelEmail_(to, names, dateKey, time) {
  if (!CONFIG.SEND_CANCEL_MAIL) return;  // [P1.5] 기본 OFF · 마이페이지가 취소 상태를 대체
  var when = dateKey ? (prettyDate(dateKey) + (time ? ' · ' + esc(time) : '')) : '';
  var inner =
    centerP(esc(names) + ' 님,<br>아래 상담 예약이 <b style="color:#6B2A24;font-weight:600">취소</b>되었습니다.') +
    (when ? dateCard('Cancelled', prettyDate(dateKey), esc(time)) : '') +
    noteP('다시 찾아주실 때 언제든 편하게 일정을 잡아드리겠습니다.') +
    emailBtnOutline((CONFIG.FORM_URL && CONFIG.FORM_URL.charAt(0) !== '[') ? CONFIG.FORM_URL : webAppUrl(), '다시 예약하기') +
    smallP('문의 사항이 있으시면 <a href="' + safeAttr(CONFIG.KAKAO_URL) + '" style="color:#7A5F37;font-weight:500">카카오톡</a>으로 연락 주세요.');
  GmailApp.sendEmail(to, '[Moment Edit] 상담 예약이 취소되었습니다' + (when ? ' · ' + prettyDate(dateKey) : ''), '',
    { htmlBody: emailShell('예약 취소 안내', inner), name: SYS.FROM_NAME });
}

// 운영자 송금 요청 (고객 셀프 취소 시) — 환불 계좌·금액 포함. contact@ + cc(미쿠·희준).
function sendRefundRequestEmail(row, dateKey, time, acct) { _gsr_();
  if (!CONFIG.ADMIN_EMAIL || CONFIG.ADMIN_EMAIL.charAt(0) === '[') return;
  var names = coupleNames(row);
  var depositTxt = (CONFIG.DEPOSIT ? (Number(CONFIG.DEPOSIT).toLocaleString() + '원') : '예약금');
  // [DEPOSIT_CARD] 카드로 받은 예약금은 송금이 아니라 토스 관리자 화면에서 «결제 취소» — 주문번호로 찾는다
  var _card = (String(row.get('입금확인') || '').trim() === '확인') ? _depositCardOf(String(row.get('개인코드') || '').trim()) : null;
  var rows =
    infoRow('성함', names) +
    infoRow('연락처', telLink(row.get('연락처'))) +
    infoRow('취소된 일정', '<b style="color:#3A2D22">' + (dateKey ? prettyDate(dateKey) + ' · ' + esc(time) : '—') + '</b>') +
    infoRow('환불 금액', '<b style="color:#6B2A24">' + depositTxt + '</b>') +
    (_card
      ? infoRow('환불 방법', '<b style="color:#3A2D22;font-size:15px">카드 결제 취소</b> · 토스 주문번호 ' + esc(String(_card.orderId || '—')))
      : infoRow('환불 계좌', '<b style="color:#3A2D22;font-size:15px">' + (acct ? esc(acct) : '— (미입력)') + '</b>'));
  var inner =
    centerP(_card
      ? '고객이 예약을 취소했습니다.<br>토스 관리자 화면에서 이 주문의 <b style="color:#6B2A24;font-weight:600">카드 결제를 취소</b>해 예약금을 환불해 주세요.'
      : '고객이 예약을 취소했습니다.<br>아래 계좌로 <b style="color:#6B2A24;font-weight:600">예약금 환불</b>을 진행해 주세요.') +
    '<div style="background:#FBF7F2;padding:6px 20px;border:1px solid #E8DCCB;border-radius:6px;margin:18px 0 0;">' + rows + '</div>' +
    smallP('캘린더 일정은 자동 삭제되었고, 고객에게는 취소 완료 안내가 발송되었습니다.');
  CONFIG.SEND_ADMIN_MAIL && GmailApp.sendEmail(CONFIG.ADMIN_EMAIL, adminSubject('⚠️환불요청', row, dateKey, time), '',
    { htmlBody: emailShell('예약 취소 · 환불 요청', inner), name: SYS.FROM_NAME, cc: adminCc() });
}

// 메일③(운영자) — 예약 확정 시 contact@ 로 "상담 준비 브리프" (이 메일 1장 = 상담 준비 끝)
function sendStudioBriefEmail(row, dateKey, time) { _gsr_();
  if (!CONFIG.ADMIN_EMAIL || CONFIG.ADMIN_EMAIL.charAt(0) === '[') return;
  var scheduleRows =
    infoRow('성함', coupleNames(row)) +
    infoRow('연락처', telLink(row.get('연락처'))) +
    infoRow('이메일', mailLink(row.get('이메일'))) +
    infoRow('확정 일정', '<b style="color:#3A2D22">' + prettyDate(dateKey) + ' · ' + esc(time) + '</b>');
  var detailRows = applicantDetailRows(row);
  var token = row.get('토큰');
  var adminCancelBtn = token
    ? emailBtnOutline(actionUrl_('admincancelreq', token), '이 예약 취소하기')
    : '';
  var inner =
    centerP('상담 예약이 확정되었습니다.<br>이 메일 하나로 준비를 마치실 수 있습니다.') +
    dateCard('Confirmed', prettyDate(dateKey), esc(time)) +
    sectionLabel('Contact · 고객') +
    '<div style="background:#F7F5F1;padding:6px 20px;border:1px solid #E6E1D8;border-radius:6px;margin:6px 0 0;">' + scheduleRows + '</div>' +
    sectionLabel('Application · 신청 내용') +
    '<div style="background:#FCFBF9;padding:6px 20px;border:1px solid #ECE8E1;border-radius:6px;margin:6px 0 0;">' + (detailRows || infoRow('내용', '—')) + '</div>' +
    smallP('고객에게 확정 메일이 발송되고 캘린더에 일정이 등록되었습니다.') +
    adminCancelBtn;
  CONFIG.SEND_ADMIN_MAIL && GmailApp.sendEmail(CONFIG.ADMIN_EMAIL, adminSubject('③확정', row, dateKey, time), '',
    { htmlBody: emailShell('상담 준비 브리프', inner), name: SYS.FROM_NAME, cc: adminCc() });
}

// 메일④ — 시간 변경 제안 (변경제안, 고객) · [수락]/[다른 시간 보기]
function sendProposalEmail(row, newDate, newTime, memo) { _gsr_();
  if (!CONFIG.SEND_CHANGE_MAIL) return;  // [P1.5] 기본 OFF · 마이페이지가 변경제안을 대체
  var token = row.get('토큰');
  var acceptUrl = actionUrl_('accept', token);
  var reselectUrl = actionUrl_('reselect', token);
  var inner =
    centerP(coupleNames(row) + ' 님,<br>선택하신 시간이 어려워 <b style="color:#7A5F37;font-weight:600">다른 시간을 제안</b>드립니다.') +
    (function(){
      var od = row.get('선택날짜'), ot = row.get('선택시간');
      if (!od || !ot) return '';
      return '<p style="font-family:\'Noto Sans KR\',sans-serif;font-size:12px;color:#A39C8E;text-align:center;margin:16px 0 0">기존 선택 <span style="text-decoration:line-through">' + prettyDate(od) + ' · ' + esc(ot) + '</span></p>';
    })() +
    dateCard('Proposed', prettyDate(newDate), esc(newTime)) +
    (memo ? noteP(esc(memo)) : '') +
    emailBtn(acceptUrl, '이 시간으로 수락') +
    emailBtnOutline(reselectUrl, '다른 시간 보기') +
    smallP('수락하시면 예약이 확정되며, 확정 메일을 다시 보내드립니다.');
  GmailApp.sendEmail(row.get('이메일'), '[Moment Edit] 상담 시간 변경 제안 · ' + prettyDate(newDate) + ' ' + newTime, '',
    { htmlBody: emailShell('상담 시간 변경 제안', inner), name: SYS.FROM_NAME });
}

// ============================ 메일 HTML 헬퍼 (브랜드 톤 · 참고 .gs 재사용) ============================
// [최초 라이트 디자인] 베이지 배경 + 흰 카드(로고·본문·푸터 포함) + 다크모드 방어(color-scheme:only light·prefers-dark 고정·data-ogs 복원).
//   아이폰 기본 메일·Outlook은 라이트 고정. Gmail 등 강제 변환 앱은 발신자가 못 막는 영역 — 버튼은 변환에 강한 골드 톤 유지.
function emailShell(headline, innerHtml) { _gsr_();
  return '' +
    '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;1,500&family=Noto+Serif+KR:wght@300;400;500;600&display=swap" rel="stylesheet"><style>@import url(\'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;1,500&family=Noto+Serif+KR:wght@300;400;500;600&display=swap\');:root{color-scheme:only light;supported-color-schemes:only light}html,body{color-scheme:only light}body{margin:0;padding:0;background:#FAFAF8 !important}.me-card{padding:46px 38px}@media only screen and (max-width:600px){.me-card{padding:36px 22px !important}}@media (prefers-color-scheme:dark){body,.me-bg{background:#FAFAF8 !important}.me-card{background:#FFFFFF !important;color:#3A2D22 !important}}[data-ogsb] body,[data-ogsb] .me-bg{background:#FAFAF8 !important}[data-ogsb] .me-card{background:#FFFFFF !important}[data-ogsc] .me-card{color:#3A2D22 !important}</style></head>' +
    '<body bgcolor="#FAFAF8" style="margin:0;padding:0;background:#FAFAF8;color-scheme:only light;">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#FAFAF8;width:100%;"><tr><td align="center" bgcolor="#FAFAF8" class="me-bg" style="background:#FAFAF8;padding:32px 16px;">' +
    // ★EMAIL_CARD_RADIUS_FIX(2026-07-22): 카드 테두리 아래쪽이 '잘려' 보이던 원인 = border+border-radius를 쓰면서 border-collapse:separate 미선언 → 일부 메일앱(네이버 다크모드 재렌더 등)이 border-collapse:collapse로 강제해 라운드가 무시되고 모서리가 각지게(=하단 잘림처럼) 렌더. separate+border-spacing:0을 명시해 라운드가 모든 클라이언트에서 안정적으로 적용되게 함. overflow:hidden로 하단 모서리 밖 삐침 방지.
    '<table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;width:100%;background:#FFFFFF;border:1px solid #DDD8D1;border-radius:10px;border-collapse:separate;border-spacing:0;overflow:hidden;mso-table-lspace:0pt;mso-table-rspace:0pt;"><tr><td bgcolor="#FFFFFF" class="me-card" style="background:#FFFFFF;border-radius:10px;padding:46px 38px;font-family:\'Noto Serif KR\',serif;color:#3A2D22;">' +
      '<div style="text-align:center;margin-bottom:24px;"><img src="https://momentedit.kr/logogold.png" alt="Moment Edit" width="210" style="width:210px;max-width:66%;height:auto;display:inline-block;border:0;outline:none;text-decoration:none;"></div>' +   // ★raw.githubusercontent(비공개 저장소=메일서 404 깨짐) → Vercel 공개 URL로 변경(2026-07-22). logogold.png는 저장소 루트=momentedit.kr/logogold.png로 공개 서빙
      '<p style="font-family:\'Noto Serif KR\',serif;font-size:20px;font-weight:500;text-align:center;color:#3A2D22;margin:0 0 8px;word-break:keep-all">' + esc(headline) + '</p>' +   // [NOTICE_HEAD_FIRST 라운드 7] 메일 제목 칸이 낱말 가운데서 갈리지 않게
      innerHtml +
      // [DM_FOOT_SIGN] 이름 먼저 · 문장 뒤 · 흰 지면이라 금색(#B89A75 대비 2.3)을 글자로 쓰지 않는다
      '<div style="border-top:1px solid #ECE8E1;margin-top:32px;padding-top:22px;text-align:center;">' +
        '<div style="font-family:\'Cormorant Garamond\',serif;font-size:16px;letter-spacing:0.03em;color:#3A2D22;">Moment Edit</div>' +
        '<div style="font-family:\'Cormorant Garamond\',serif;font-style:italic;font-size:12.5px;letter-spacing:0.075em;color:#75705F;margin-top:9px;">Focus on the Essence, Record the Truth.</div>' +
      '</div>' +
    '</td></tr></table>' +
    // ★EMAIL_BOTTOM_SPACER(2026-07-25): 모바일 Gmail 등 일부 앱이 최외곽 td의 아래 패딩(32px)을 트림 → 카드 하단 테두리가 스크롤 끝에 딱 붙어 '잘려' 보임(PC 웹은 정상). 빈 패딩 대신 실제 콘텐츠(&nbsp;) 스페이서로 하단 여백을 보장.
    '<div style="height:28px;line-height:28px;font-size:1px;mso-line-height-rule:exactly">&nbsp;</div>' +
    '</td></tr></table></body></html>';
}
function emailBtn(url, label, color) { _gsr_();
  // 기본 다크 모카(#4E3F31) — 마이페이지·예약 페이지 버튼과 동일 톤(브랜드 버튼 색 통일). 다크모드 반전은 emailShell의 color-scheme:only light가 방어
  var bg = color || '#4E3F31';
  return '<div style="text-align:center;margin:16px 0;"><a href="' + safeAttr(url) + '" style="display:inline-block;min-width:210px;padding:16px 34px;background:' + bg + ';color:#FFFFFF;font-family:\'Noto Serif KR\',serif;font-size:14px;font-weight:500;letter-spacing:.06em;text-decoration:none;border-radius:4px;box-shadow:0 3px 10px rgba(58,45,34,0.22);">' + esc(label) + '</a></div>';
}
function emailBtnOutline(url, label) { _gsr_();
  return '<div style="text-align:center;margin:10px 0 0;"><a href="' + safeAttr(url) + '" style="display:inline-block;min-width:210px;padding:14px 34px;background:#FFFFFF;color:#4E3F31;font-family:\'Noto Serif KR\',serif;font-size:13.5px;font-weight:500;letter-spacing:.06em;text-decoration:none;border:1px solid #CFC8BD;border-radius:4px;">' + esc(label) + '</a></div>';
}
function centerP(html) { _gsr_(); return '<p style="font-family:\'Noto Serif KR\',serif;font-size:15px;line-height:1.9;font-weight:400;text-align:center;color:#3A2D22;margin:18px 0 0;word-break:keep-all">' + html + '</p>'; }
function noteP(html) { _gsr_(); return '<p style="font-family:\'Noto Serif KR\',serif;font-size:13px;line-height:1.8;color:#5A554C;text-align:center;margin:14px 0 0;word-break:keep-all">' + html + '</p>'; }
function smallP(html) { _gsr_(); return '<p style="font-family:\'Noto Sans KR\',sans-serif;font-size:12px;line-height:1.8;color:#75705F;text-align:center;margin:20px 0 0;word-break:keep-all">' + html + '</p>'; }
function infoRow(label, valHtml) { _gsr_();
  return '<div style="display:block;padding:11px 0;border-bottom:1px solid #ECE8E1"><span style="font-family:\'Noto Sans KR\',sans-serif;font-size:11px;letter-spacing:.02em;color:#A39C8E">' + esc(label) + '</span><br><span style="font-family:\'Noto Serif KR\',serif;font-size:14px;color:#3A2D22;line-height:1.6">' + valHtml + '</span></div>';
}
function infoBlock(pairs) { _gsr_();
  var rows = pairs.map(function (p) {
    return '<div style="padding:12px 0;border-bottom:1px solid #ECE8E1"><div style="font-family:\'Noto Sans KR\',sans-serif;font-size:11px;letter-spacing:.04em;color:#7A5F37;margin-bottom:3px">' + esc(p[0]) + '</div><div style="font-family:\'Noto Serif KR\',serif;font-size:13px;line-height:1.75;color:#5A554C">' + p[1] + '</div></div>';
  }).join('');
  return '<div style="margin:6px 0 0">' + rows + '</div>';
}

// 날짜·시간 카드 (메일 주인공 정보 — 날짜 크게, 시간 pill)
function dateCard(eyebrow, dateStr, timeStr) { _gsr_();
  return '<div style="background:#F7F5F1;padding:24px 20px;border:1px solid #E6E1D8;border-radius:8px;margin:24px 0;text-align:center">' +
    '<div style="font-family:\'Cormorant Garamond\',serif;font-size:11px;letter-spacing:.22em;color:#7A5F37;text-transform:uppercase;margin-bottom:12px">' + esc(eyebrow) + '</div>' +
    '<div style="font-family:\'Noto Serif KR\',serif;font-size:23px;font-weight:600;color:#3A2D22;line-height:1.3;letter-spacing:.01em">' + esc(dateStr) + '</div>' +
    '<div style="display:inline-block;margin-top:12px;padding:6px 18px;background:#FFFFFF;border:1px solid #DDD3C2;border-radius:20px;font-family:\'Noto Serif KR\',serif;font-size:14px;font-weight:500;color:#8A7A5E;letter-spacing:.06em">' + esc(timeStr) + '</div>' +
  '</div>';
}

// 구글 캘린더 "일정 추가" 링크 (고객이 본인 캘린더에 추가)
function gcalUrl(title, dateKey, time, durationMin) { _gsr_();
  var st = parseDateTime(dateKey, time);
  if (!st) return '';
  var en = new Date(st.getTime() + (durationMin || 40) * 60000);
  function fmt(d) {
    function p(n){ return (n<10?'0':'') + n; }
    return d.getFullYear() + p(d.getMonth()+1) + p(d.getDate()) + 'T' + p(d.getHours()) + p(d.getMinutes()) + '00';
  }
  var loc = (CONFIG.STUDIO_ADDRESS && String(CONFIG.STUDIO_ADDRESS).charAt(0) !== '[') ? CONFIG.STUDIO_ADDRESS : 'Moment Edit';
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE'
    + '&text=' + encodeURIComponent(title)
    + '&dates=' + fmt(st) + '/' + fmt(en)
    + '&location=' + encodeURIComponent(loc)
    + '&ctz=Asia/Seoul';
}
// 장소 표시값 — 주소 설정 전엔 안내형, 설정되면 주소 + 길찾기
function placeValue() { _gsr_();
  var addr = CONFIG.STUDIO_ADDRESS;
  if (!addr || String(addr).charAt(0) === '[') {
    return '확정 후 별도 안내드립니다. 방문 시 카카오톡으로 연락 주시면 바로 안내해 드려요.';
  }
  var mapUrl = 'https://map.kakao.com/?q=' + encodeURIComponent(addr);
  return esc(addr) + '<br><a href="' + safeAttr(mapUrl) + '" style="color:#7A5F37;font-weight:500;text-decoration:none;font-size:12px">지도에서 보기 →</a>';
}

// ============================ 헬퍼 (참고 .gs 패턴) ============================
function getSheet() { _gsr_();
  var sh = SpreadsheetApp.getActive().getSheetByName(SYS.SHEET_NAME);
  if (!sh) throw new Error("시트 없음: '" + SYS.SHEET_NAME + "' · setupConsultation()을 먼저 실행하세요.");
  return sh;
}
function getCalendar() { _gsr_();
  if (!CONFIG.CALENDAR_ID || CONFIG.CALENDAR_ID.charAt(0) === '[') {
    Logger.log('  (CALENDAR_ID 미설정 · 캘린더 연동 생략)'); return null;
  }
  try { return CalendarApp.getCalendarById(CONFIG.CALENDAR_ID); }
  catch (e) { Logger.log('  (캘린더 열기 실패: ' + e.message + ')'); return null; }
}

// ── 메일 진단 (편집기에서 직접 실행) ───────────────────────────
// 메일이 안 올 때 원인 파악용. ▶실행 후 실행 로그 확인.
function diagnoseEmail() { _requireAdmin();
  Logger.log('=== 메일 진단 ===');
  // 1) 남은 일일 할당량 (0이면 한도 초과 → 메일 안 감)
  var quota = '?';
  try { quota = MailApp.getRemainingDailyQuota(); } catch (e) { quota = '확인 실패: ' + e.message; }
  Logger.log('남은 Gmail 일일 할당량: ' + quota + '  (0이면 오늘 더 못 보냄 · 내일 리셋)');

  // 2) ADMIN_EMAIL 설정 확인
  Logger.log('ADMIN_EMAIL: ' + CONFIG.ADMIN_EMAIL);
  Logger.log('cc 대상: ' + (adminCc() || '(없음)'));

  // 3) 실제 테스트 메일 1통 발송 시도
  try {
    GmailApp.sendEmail(CONFIG.ADMIN_EMAIL, '[Moment Edit] 메일 진단 테스트',
      '이 메일이 보이면 발송 자체는 정상입니다. (' + new Date() + ')',
      { name: SYS.FROM_NAME, cc: adminCc() });
    Logger.log('✅ 테스트 메일 발송 성공 → ' + CONFIG.ADMIN_EMAIL + ' 확인하세요.');
  } catch (sendErr) {
    Logger.log('❌ 테스트 메일 발송 실패: ' + ((sendErr && sendErr.message) || sendErr));
    Logger.log('   → 할당량이 0이거나 권한 문제일 수 있습니다.');
  }
  return '진단 완료 · 실행 로그를 확인하세요.';
}


// ────────────────────────────────────────────────────────────
// 수동 취소 (편집기에서 실행) — 시트 행 번호를 넣고 ▶실행.
// 캘린더 일정 삭제 + 고객 취소 메일 + 상태=취소 기록.
// 사용법: 아래 TARGET_ROW 를 취소할 시트 행 번호(예: 5)로 바꾸고 cancelByRow 실행.
// ────────────────────────────────────────────────────────────
function cancelByRow() { _requireAdmin();
  var TARGET_ROW = 0; // ← 여기에 취소할 시트 행 번호를 입력 후 실행 (예: 5)

  if (!TARGET_ROW || TARGET_ROW < SYS.DATA_START_ROW) {
    Logger.log('⚠️ TARGET_ROW에 올바른 행 번호를 입력하세요 (데이터는 ' + SYS.DATA_START_ROW + '행부터).');
    return;
  }
  var sheet = getSheet();
  var colOf = buildHeaderIndex(sheet);
  if (TARGET_ROW > sheet.getLastRow()) {
    Logger.log('⚠️ 그런 행이 없습니다. 마지막 행: ' + sheet.getLastRow());
    return;
  }
  var r = row(sheet, colOf, TARGET_ROW);
  var names = coupleNames(r);
  var when = (r.get('선택날짜') ? prettyDate(r.get('선택날짜')) : '날짜미정') + ' ' + (r.get('선택시간') || '');
  Logger.log('취소 진행: ' + TARGET_ROW + '행 · ' + names + ' · ' + when);
  var _cr = actCancel(sheet, colOf, r) || {};
  _notifyAdminCancel_(r, _cr);   // [CANCEL_T26_1130] 편집기 수동 취소도 관리자 취소 — 같은 규칙
  Logger.log('✅ 취소 완료 · 상태=취소 · 캘린더 ' + (_cr.cal === true ? '지움' : _cr.cal === false ? '못 지움(직접 지워 주세요)' : '지울 일정 없음') + ' · 안내 메일 ' + (_cr.mail === true ? '보냄' : _cr.mail === false ? '못 보냄(직접 연락해 주세요)' : _cr.mail === 'off' ? '꺼져 있음(설정)' : '이메일 없음'));   // [CANCEL_RESULT] 된 것만
}

// ============================================================
// 상담가능일 자동 생성 — 캘린더에 '상담가능' 종일 일정을 깔아둠
//   · 슬롯 시간은 요일에 따라 자동 적용 (평일 4타임 / 주말 1타임 = CONFIG)
//   · 이미 그 날 '상담가능' 일정이 있으면 건너뜀 → 여러 번 실행해도 중복 안 생김
//
// [실행법] Apps Script 편집기 상단 함수 선택창에서 함수 고르고 ▶ 실행
//   · seedWeekdaySlots()          → 오늘부터 8주치 평일 생성
//   · seedWeekendSlots()          → 오늘부터 8주치 주말 생성
//   · seedAllDaysUntil2027()      → 2027-12-31 까지 평일+주말 전부 생성 ★
//   · seedWeekdaySlotsUntil2027() → 2027-12-31 까지 평일만
//   · seedWeekendSlotsUntil2027() → 2027-12-31 까지 주말만
// ============================================================

// 핵심: start~end 사이, dayFilter(d)가 true인 날에 '상담가능' 종일 일정 생성.
function seedAvailabilityRange(startDate, endDate, dayFilter) { _requireAdmin();
  var cal = getCalendar();
  if (!cal) throw new Error('캘린더를 열 수 없습니다. CONFIG.CALENDAR_ID 확인 필요.');
  var ok = dayFilter || function () { return true; };

  // 기존 '상담가능' 일정이 있는 날짜 집합 (중복 방지용)
  var existing = {};
  cal.getEvents(startDate, new Date(endDate.getTime() + 86400000)).forEach(function (ev) {
    if (SYS.AVAIL_KEYWORD.test(ev.getTitle() || '')) {
      existing[dkey(ev.getStartTime())] = true;
    }
  });

  var made = 0, skipped = 0;
  var d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  var stop = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
  while (d <= stop) {
    if (ok(d)) {
      if (existing[dkey(d)]) {
        skipped++;
      } else {
        cal.createAllDayEvent('상담가능', new Date(d.getFullYear(), d.getMonth(), d.getDate()));
        made++;
        Utilities.sleep(120); // API 호출 간격 (대량 생성 시 안정)
      }
    }
    d.setDate(d.getDate() + 1);
  }
  var msg = '상담가능일 생성 완료 · 새로 ' + made + '일, 이미 있어 건너뜀 ' + skipped + '일';
  Logger.log(msg);
  return msg;
}

// 요일 판별 헬퍼
function isWeekdayDay(d) { _gsr_(); var x = d.getDay(); return x >= 1 && x <= 5; }
function isWeekendDay(d) { _gsr_(); var x = d.getDay(); return x === 0 || x === 6; }

// --- 오늘부터 N주치 (기본 8주) ---
function seedWeekdaySlots(weeks) { _requireAdmin();
  var start = new Date(); start.setHours(0, 0, 0, 0);
  var end = new Date(start); end.setDate(end.getDate() + (weeks || 8) * 7);
  return seedAvailabilityRange(start, end, isWeekdayDay);
}
function seedWeekendSlots(weeks) { _requireAdmin();
  var start = new Date(); start.setHours(0, 0, 0, 0);
  var end = new Date(start); end.setDate(end.getDate() + (weeks || 8) * 7);
  return seedAvailabilityRange(start, end, isWeekendDay);
}

// --- 오늘부터 2027-12-31 까지 ---
function seedAllDaysUntil2027() { _requireAdmin();       // 평일+주말 전부 ★
  var start = new Date(); start.setHours(0, 0, 0, 0);
  return seedAvailabilityRange(start, new Date(2027, 11, 31), null);
}
function seedWeekdaySlotsUntil2027() { _requireAdmin();  // 평일만
  var start = new Date(); start.setHours(0, 0, 0, 0);
  return seedAvailabilityRange(start, new Date(2027, 11, 31), isWeekdayDay);
}
function seedWeekendSlotsUntil2027() { _requireAdmin();  // 주말만
  var start = new Date(); start.setHours(0, 0, 0, 0);
  return seedAvailabilityRange(start, new Date(2027, 11, 31), isWeekendDay);
}

function buildHeaderIndex(sheet) { _gsr_();
  var headers = sheet.getRange(SYS.HEADER_ROW, 1, 1, sheet.getLastColumn()).getValues()[0];
  var map = {};
  for (var i = 0; i < headers.length; i++) { var h = String(headers[i]).trim(); if (h) map[h] = i + 1; }
  return map;
}
// 수식 인젝션 방어 — 문자열이 '=' (또는 탭·CR)로 시작하면 작은따옴표를 앞에 붙여 텍스트로 고정.
//   Google Sheets는 setValue 시 '='로 시작할 때만 수식으로 평가 → HYPERLINK/IMPORTXML 유출 벡터는 '=' 뿐.
//   ('+','-','@' 선행은 Sheets에서 수식이 아님 → 프리픽스하지 않는다: '+82' 전화·'-'로 시작하는 메모 등 정상 데이터를
//    텍스트('@') 서식 셀에서 오염시키던 것 방지. 숫자·날짜는 그대로 통과. 정상 이름/전화는 트리거 안 됨.)
function _deFormula(value) { _gsr_();
  return (typeof value === 'string' && /^[=\t\r]/.test(value)) ? ("'" + value) : value;
}
function writeCell(sheet, colOf, rowNum, header, value) { _gsr_();
  var c = colOf[header];
  if (!c) { Logger.log('  (헤더 없음, 건너뜀: ' + header + ')'); return; }
  sheet.getRange(rowNum, c).setValue(_deFormula(value));
}
// 토큰으로 행을 찾아 접근자 객체로 반환
function findRowByToken(sheet, colOf, token) { _gsr_();
  token = String(token || '').trim();
  if (!token) return null;
  var tCol = colOf['토큰'];
  var last = sheet.getLastRow();
  if (!tCol || last < SYS.DATA_START_ROW) return null;
  var vals = sheet.getRange(SYS.DATA_START_ROW, 1, last - SYS.DATA_START_ROW + 1, sheet.getLastColumn()).getValues();
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][tCol - 1]).trim() === token) {
      return rowFromValues(colOf, vals[i], SYS.DATA_START_ROW + i);
    }
  }
  return null;
}
// [P1.5 ★4] 개인코드(34열·FK)로 상담예약 행 조회 — 마이페이지(getMyState)·작업3/4 조인 기반.
// findRowByToken 과 같은 패턴(buildHeaderIndex 안전). 1:N 대비 가장 최근(마지막) 행 반환.
function findRowByPersonalCode(code) { _gsr_();
  code = String(code || '').trim().toUpperCase();
  if (!code) return null;
  var sheet = getSheet();
  var colOf = buildHeaderIndex(sheet);
  var c = colOf['개인코드'];
  var last = sheet.getLastRow();
  if (!c || last < SYS.DATA_START_ROW) return null;
  // 빠른 경로: TextFinder로 일치 셀만 서버에서 찾아 '마지막(최신)' 행 1개만 읽음. 예외 시 전체스캔 폴백.
  try {
    var hits = sheet.getRange(SYS.DATA_START_ROW, c, last - SYS.DATA_START_ROW + 1, 1)
      .createTextFinder(code).matchEntireCell(true).matchCase(false).findAll();
    if (hits && hits.length) {
      var rn = hits[hits.length - 1].getRow();   // 마지막 일치(최신)
      return rowFromValues(colOf, sheet.getRange(rn, 1, 1, sheet.getLastColumn()).getValues()[0], rn);
    }
  } catch (e) { /* 폴백 진행 */ }
  var vals = sheet.getRange(SYS.DATA_START_ROW, 1, last - SYS.DATA_START_ROW + 1, sheet.getLastColumn()).getValues();
  var found = null;
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][c - 1]).trim().toUpperCase() === code) {
      found = rowFromValues(colOf, vals[i], SYS.DATA_START_ROW + i); // 마지막 일치 행(최신)
    }
  }
  return found;
}
function rowFromValues(colOf, arr, rowNum) { _gsr_();
  return { num: rowNum, get: function (h) { var c = colOf[h]; return c ? arr[c - 1] : ''; } };
}
function row(sheet, colOf, rowNum) { _gsr_();
  var arr = sheet.getRange(rowNum, 1, 1, sheet.getLastColumn()).getValues()[0];
  return rowFromValues(colOf, arr, rowNum);
}
function coupleNames(rowObj) { _gsr_();
  var g = String(rowObj.get('성함(신랑)') || '').trim();
  var b = String(rowObj.get('성함(신부)') || '').trim();
  return (g && b) ? (g + ' · ' + b) : (g || b || '고객');
}
function isExpired(applied) { _gsr_();
  if (!applied) return false;
  var t = (applied instanceof Date) ? applied.getTime() : new Date(applied).getTime();
  if (isNaN(t)) return false;
  return (Date.now() - t) > CONFIG.URL_VALID_DAYS * 86400 * 1000;
}

// 셀프 취소 가능 여부 — 상담 시작까지 (기한시간) 이상 남아 있어야 true.
// dateKey/time = 확정된 상담 일시. 남은 시간이 CONFIRM_DEADLINE_HOURS 미만이면 기한 경과(false).
// [P1.5 ⚠️ KST 전제] parseDateTime은 스크립트 타임존 기준 Date를 만든다 → appsscript.json "timeZone":"Asia/Seoul" 고정 필요.
//   서울이면 이 "24h 전" 비교는 KST로 정확하고, 캘린더 일정 생성도 같은 전제로 맞는다.
//   타임존이 서울이 아니면(UTC 등) 24h 판정과 캘린더 일정이 최대 9h 어긋남 → 반드시 Asia/Seoul로 둘 것.
function withinCancelDeadline(dateKey, time) { _gsr_();
  var start = parseDateTime(dateKey, time || '00:00');
  if (!start) return false;
  var msLeft = start.getTime() - Date.now();
  return msLeft >= CONFIG.CONFIRM_DEADLINE_HOURS * 3600 * 1000;
}
function makeToken() { _gsr_(); return Utilities.getUuid().replace(/-/g, ''); }

// 관리자 버튼 서명 (고객 토큰만으로 승인 못 하게)
function getSecret_() { /* [B19_LOCK 2026-10-09] 서명 비밀값 · 서버 코드 안에서만(이름 끝 _) */
  var props = PropertiesService.getScriptProperties();
  var s = props.getProperty(SYS.PROP_SECRET);
  if (!s) { s = makeToken() + makeToken(); props.setProperty(SYS.PROP_SECRET, s); }
  return s;
}
function sign_(token, action) {
  var raw = Utilities.computeHmacSha256Signature(action + ':' + token, getSecret_());
  return Utilities.base64EncodeWebSafe(raw).replace(/=+$/, '').slice(0, 20);
}
function verifySig_(token, action, sig) { return !!sig && sig === sign_(token, action); }

// URL 빌더
function webAppUrl() { _gsr_(); return CONFIG.EXEC_URL; }   // getUrl()이 비공개 /dev·구버전 URL을 반환 → Google Drive "현재 파일을 열 수 없습니다" 오류. 고정 /exec 사용.
function scheduleUrl(token) { _gsr_(); return webAppUrl() + '?page=schedule&token=' + encodeURIComponent(token); }
function actionUrl_(action, token) {
  return webAppUrl() + '?action=' + action + '&token=' + encodeURIComponent(token) + '&sig=' + sign_(token, action);
}
// 자사몰 취소 페이지 URL — 이메일 '여기' 링크용(GAS HTML 우회). cancel.html이 token·sig로 emailCancel* api 호출.
function cancelPageUrl_(token) {
  return 'https://momentedit.kr/cancel?token=' + encodeURIComponent(token) + '&sig=' + sign_(token, 'cancelreq');
}

// 날짜/시간 유틸 — 화면 B의 key() 와 동일 포맷 'YYYY-M-D'
function dkey(d) { _gsr_(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function normalizeDateKey(v) { _gsr_();
  if (v instanceof Date) return dkey(v);
  var s = String(v || '').trim();
  var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  return m ? (parseInt(m[1], 10) + '-' + parseInt(m[2], 10) + '-' + parseInt(m[3], 10)) : '';
}
// ⚠️ normalizeDateKey는 '2026-6-7'처럼 비패딩 반환 — 정규식(\d{2}) 매칭·문자열 비교에 그대로 쓰면 안 됨. 아래 헬퍼 사용.
// 'Y-M-D'(패딩 무관) → 비교용 정수 yyyymmdd. 실패 시 null.
function _dayNum(v) { _gsr_(); var m = String(normalizeDateKey(v) || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/); return m ? (+m[1]) * 10000 + (+m[2]) * 100 + (+m[3]) : null; }
// 'Y-M-D'(패딩 무관) → 'YYYY-MM-DD'. 실패 시 ''.
function _padYmd(v) { _gsr_(); var m = String(normalizeDateKey(v) || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/); if (!m) return ''; function p(x) { return (String(x).length < 2 ? '0' : '') + x; } return m[1] + '-' + p(m[2]) + '-' + p(m[3]); }
// [P1.5 ⚠️] new Date(y,mo,da,hh,mi)는 스크립트 타임존(appsscript.json "timeZone") 기준.
//   P1.5 전제 = "Asia/Seoul"(KST). 변경/취소 24h 판정·캘린더 일정이 이 전제에 의존.
function parseDateTime(dateKey, time) { _gsr_();
  // 시트가 텍스트를 Date 로 자동 변환한 경우까지 방어
  var y, mo, da;
  if (dateKey instanceof Date) { y = dateKey.getFullYear(); mo = dateKey.getMonth() + 1; da = dateKey.getDate(); }
  else {
    var dm = String(dateKey || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (!dm) return null;
    y = parseInt(dm[1], 10); mo = parseInt(dm[2], 10); da = parseInt(dm[3], 10);
  }
  var hh = 0, mi = 0;
  if (time instanceof Date) { hh = time.getHours(); mi = time.getMinutes(); }
  else { var tm = String(time || '').match(/(\d{1,2}):(\d{2})/); if (tm) { hh = parseInt(tm[1], 10); mi = parseInt(tm[2], 10); } }
  return new Date(y, mo - 1, da, hh, mi, 0);
}
function eachDate(start, end, allDay, cb) { _gsr_();
  var d = new Date(start); d.setHours(0, 0, 0, 0);
  var stop = new Date(end);
  if (allDay) stop = new Date(stop.getTime() - 1); // 종일 일정 end는 다음날 0시
  for (var guard = 0; d <= stop && guard < 400; guard++) { cb(new Date(d)); d.setDate(d.getDate() + 1); }
}
function addFull(full, dk, time) { _gsr_(); (full[dk] = full[dk] || []).push(time); }
function formatWon(n) { _gsr_(); return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function prettyDate(dateKey) { _gsr_();
  var d = parseDateTime(dateKey, '00:00');
  if (!d) return esc(dateKey);
  var wd = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
  return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + wd + ')';
}

// 제목용 짧은 날짜: '26/6/4(목)' — 메일 제목은 짧게, 연도는 2자리
function shortDate(dateKey) { _gsr_();
  var d = parseDateTime(dateKey, '00:00');
  if (!d) return String(dateKey || '');
  var wd = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
  var yy = String(d.getFullYear()).slice(2);
  return yy + '/' + (d.getMonth() + 1) + '/' + d.getDate() + '(' + wd + ')';
}

// 운영자 메일 제목 조립 — 안 열어도 [단계·이름·일시]가 한눈에.
//   예) '[상담] ②승인요청 · 정희준·카와나미쿠 · 6/4(목) 11:30'
// stage: '①신규' '②승인요청' '③확정' '④내일' 등. dateKey/time 없으면 생략.
function adminSubject(stage, rowOrNames, dateKey, time) { _gsr_();
  var names = (typeof rowOrNames === 'string') ? rowOrNames : coupleNames(rowOrNames);
  names = names.replace(/\s*·\s*/g, '·');   // 제목에선 이름 사이 공백 줄여 간결하게
  var parts = ['[상담] ' + stage, names];
  if (dateKey) parts.push(shortDate(dateKey) + (time ? ' ' + time : ''));
  return parts.join(' · ');
}
function deadlineLabel() { _gsr_();
  var h = CONFIG.CONFIRM_DEADLINE_HOURS;
  return (h % 24 === 0) ? (h / 24) + '일' : h + '시간';
}
function esc(s) { _gsr_();
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
  });
}
function safeAttr(url) { _gsr_();
  var s = String(url || '');
  return /^https?:|^mailto:/i.test(s) ? s.replace(/"/g, '%22') : '#';
}

// 관리자 알림 (참고 .gs notifyStudio · 24h dedup)
function notifyStudio(subject, body, dedupKey) { _gsr_();
  try {
    /* ★[ERR_CODE_GAS 2026-10-07] «⚠️오류» 알림(확정 메일 · 캘린더 · 환불 요청 메일 실패 등)이 이 스위치에 막혀 아무에게도 안 갔다 —
       고객은 «보냈어요»를 보는데 메일은 안 가고 관리자도 모르는 자리였다. 스위치가 꺼져 있어도 오류만은 관리자 메일로.
       [NOTICE_PER_WHO 2026-10-09 라운드 4] 같은 제목 · 같은 첫 줄(누구 · 어떤 오류)만 6시간에 한 통 — 제목만으로 하루 한 통이면 같은 날 두 번째 고객의 실패가 묻힌다 */
    /* [NOTICE_OVERFLOW 2026-10-09 라운드 6] 제목마다 한 시간에 다섯 통 — 여섯째는 «멈춰요» 한 통, 그 뒤는 메일 대신 아침 보고에 모은다(_nsOverflow_ · 96_ai_cost aiMorningReport).
       상한만 두면 같은 제목의 진짜 실패가 조용히 사라진다 */
    /* [NOTICE_ALL_CAP 2026-10-09 라운드 8] «오류 · 실패»인지는 제목의 첫 토막(« · » 앞)만 본다 — 뒤 토막에는 고객이 적은 이름이 들어가는 제목이 있다(신규 신청).
       그리고 제목과 상관없이 한 시간에 스무 통까지 — 제목이 사람마다 달라 제목별 상한이 듣지 않는 경우까지 막는다(넘치면 «멈춰요» 한 통 뒤 아침 보고) */
    if (!CONFIG.SEND_ADMIN_MAIL) { if (/오류|실패/.test(String(subject || '').split(' · ')[0]) && typeof _nfAdminLineEmail === 'function') { var _first = String(body || '').split('\n')[0].slice(0, 160), _pk = 'NSERR_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String(subject) + '|' + _first, Utilities.Charset.UTF_8)).slice(0, 16), _pc = CacheService.getScriptCache(), _hr = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMddHH'), _ph = 'NSERRH_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String(subject), Utilities.Charset.UTF_8)).slice(0, 12) + '_' + _hr, _pn = +(_pc.get(_ph) || 0), _pa = 'NSERRALL_' + _hr, _pna = +(_pc.get(_pa) || 0); if (!_pc.get(_pk)) { _pc.put(_pk, '1', 21600); _pc.put(_ph, String(_pn + 1), 3700); _pc.put(_pa, String(_pna + 1), 3700); var _sj = String(subject).replace(/⚠️?/g, '').replace(/:/g, ' ').replace(/\s+\/\s+/g, ' · ').trim(), _line = _sj + ': ' + String(body || '').replace(/\.?[ \t]*\n\s*/g, ' · ').replace(/\s+\/\s+/g, ' · ').replace(/\s+/g, ' ').slice(0, 300); if (_pn < 5 && _pna < 20) _nfAdminLineEmail(_line); else if (_pn === 5 && _pna < 20) _nfAdminLineEmail(_line + ' · 이번 시간 같은 알림이 다섯 통을 넘어 더 오는 것은 아침 보고에 모아 드려요 / 같은 알림 메일은 여기서 멈춰요'); else if (_pna === 20) _nfAdminLineEmail(_line + ' · 이번 시간 실패 알림이 스무 통을 넘어 더 오는 것은 아침 보고에 모아 드려요 / 실패 알림 메일은 여기서 멈춰요'); else _nsOverflow_(_sj, _first); } } return; }   // [NOTICE_HEAD_FIRST 라운드 7] 메일 제목 칸 = «:» 앞(알림 제목) · 줄바꿈은 « · » · 여섯째 제목은 짧게 · 관리자 메일 전부 OFF · 신규신청 포함 카톡으로만. (복구: SEND_ADMIN_MAIL=true)
    if (!CONFIG.ADMIN_EMAIL || CONFIG.ADMIN_EMAIL.charAt(0) === '[') return;
    if (dedupKey) {
      var c = CacheService.getScriptCache();
      if (c.get(dedupKey)) return;
      c.put(dedupKey, '1', 86400);
    }
    var _sub = (typeof _noEmoji === 'function') ? _noEmoji(subject) : subject;   // 관리자 메일 이모지 제거
    var _bod = (typeof _noEmoji === 'function') ? _noEmoji(body) : body;
    GmailApp.sendEmail(CONFIG.ADMIN_EMAIL, _sub, _bod, { name: SYS.FROM_NAME, cc: adminCc() });
  } catch (_n) {}
}

function _nsOverflow_(subj, first) {   // [NOTICE_OVERFLOW] 시간당 상한을 넘은 실패 알림 — 아침 보고(96_ai_cost aiMorningReport)가 읽고 지운다 · 20줄까지(속성 한 칸 9KB 안 · 넘으면 더 쓰지 않는다)
  try {
    var P = PropertiesService.getScriptProperties(), o = null;
    try { o = JSON.parse(P.getProperty('NS_OVERFLOW') || 'null'); } catch (eJ) { o = null; }
    if (!o || !Array.isArray(o.a)) o = { a: [] };
    if (o.a.length >= 20) { if (!o.more) { o.more = true; P.setProperty('NS_OVERFLOW', JSON.stringify(o)); } return; }   // [NOTICE_OVERFLOW] 넘친 것이 더 있었다는 표시 한 번(그 뒤는 쓰지 않는다)
    o.a.push([Utilities.formatDate(new Date(), 'Asia/Seoul', 'MM-dd HH:mm'), String(subj || '').slice(0, 30), String(first || '').replace(/\s+/g, ' ').slice(0, 50)]);
    P.setProperty('NS_OVERFLOW', JSON.stringify(o));
  } catch (e) {}
}

// 액션 결과/안내 페이지 (브랜드 톤 · 모바일)
// [메일 원클릭] 입금 확인 — 관리자 신호 메일의 '입금 확인 처리' 버튼(95_notify가 서명 링크 생성).
//   통장 대조 후 메일에서 한 탭으로 확인 처리. 서명(HMAC)+만료 14일+멱등(이미 확인이면 안내만).
/* ★★[MAIL_BTN_CONFIRM 2026-10-09 · B11] 메일 단추는 «열기만» 해서는 아무것도 바꾸지 않는다(기획 §11 · B11).
   메일 보안 검사기 · 링크 미리보기가 주소를 먼저 열어 보는 일이 있기 때문이다.
   이제 주소를 열면 확인 화면만 보이고, 화면의 단추(google.script.run → mailButtonGo)를 눌러야 처리된다.
   단추 쪽(mailButtonGo)이 서명 · 기한을 «다시» 본다 — 화면을 거치지 않고 바로 불러도 같은 문을 지난다. */
function servePayConfirm(p) { _gsr_();
  var v = _payConfirmCheck_(p);
  if (!v.ok) return infoPage(v.title, v.body, false);
  return _mailConfirmPage_('입금을 확인 처리할까요?', esc(v.code) + ' · ' + esc(v.label), '확인 처리',
    { action: 'payconfirm', code: v.code, m: v.m, exp: v.exp, sig: _btnStr_(p && p.sig) });
}
function _payConfirmCheck_(p) {   // 서명 · 기한만 본다(아무것도 바꾸지 않는다)
  var code = _btnStr_(p && p.code).trim().toUpperCase();   // [BTN_SAFE_ARGS] 밖에서 온 값은 글자 · 숫자만(변환하다 던지지 않게)
  var m = _btnStr_(p && p.m).trim();   // deposit=계약금 / mid / bal / midbal(함께입금)
  var exp = _btnStr_(p && p.exp);
  var label = { deposit: '계약금', mid: '중도금', bal: '잔금', midbal: '중도금·잔금' }[m];
  if (!code || !label || !verifySig_(code, 'payconfirm:' + m + ':' + exp, _btnStr_(p && p.sig))) {
    return { ok: false, title: '유효하지 않은 링크입니다', body: '링크가 올바르지 않아요. 관리자 페이지에서 처리해 주세요.' };
  }
  if (!(Number(exp) > Date.now())) return { ok: false, title: '링크 유효기간이 지났습니다', body: '보안을 위해 링크는 14일간만 유효해요. 관리자 페이지에서 처리해 주세요.' };
  return { ok: true, code: code, m: m, exp: exp, label: label };
}
function _payConfirmRun_(p) {   // 확인 화면의 단추를 누른 뒤에만(mailButtonGo) — 서명 · 기한을 다시 본다
  var v = _payConfirmCheck_(p);
  if (!v.ok) return { ok: false, title: v.title, body: v.body };
  _BTN_SIGNED = true;   // [BTN_SAFE_ARGS] 서명 · 기한을 확인한 처리 — 이 뒤의 오류만 오류기록에 남긴다
  // 동시 클릭(더블클릭) 시 확인처리 이중 실행 방지 — 락으로 직렬화하면 두 번째는 already 경로로 수렴
  var _lock = LockService.getScriptLock();
  try { _lock.waitLock(10000); } catch (e) { return { ok: false, retry: true, title: '다른 처리가 진행 중이에요', body: '잠시 후 다시 눌러 주세요 (코드 P1)' }; }   // [MAIL_FAIL_WORDS] 몰림 = 1 · [MAIL_RETRY] 단추를 되살린다
  var r, _authPrev = _AUTHED;
  try {
    /* ★[PAYCONFIRM_AUTHED 2026-10-09 · B19] 확인 함수(_confirmDepositCore · adminConfirmMid/Balance/MidBalance)는 관리자 전용이다(_requireAdmin).
       이 메일 단추 길은 위에서 서명 · 기한을 확인했으므로 이 처리 안에서만 관리자 권한을 켠다(finally 에서 되돌린다 · 기획 16-4 ②). */
    _AUTHED = true;
    if (v.m === 'deposit') r = (typeof _confirmDepositCore === 'function') ? _confirmDepositCore(v.code, { bundle: true }) : { ok: false, error: '처리 함수를 찾을 수 없어요.' };
    else if (v.m === 'mid') r = adminConfirmMid(v.code);
    else if (v.m === 'bal') r = adminConfirmBalance(v.code);
    else r = adminConfirmMidBalance(v.code);
  } finally { _AUTHED = _authPrev; try { SpreadsheetApp.flush(); } catch (eF) {} try { _lock.releaseLock(); } catch (e) {} }   // [LOCK_REREAD] 다음 누름이 이 쓰기를 보게
  var _hint = (r && r.ok) ? _btnFailSeen_('P_' + v.code + '_' + v.m, v.m === 'deposit' ? '고객 안내(카톡)가 나갔는지' : '마이페이지 반영을') : '';   // [BTN_AFTER_FAIL] 새로 끝까지 했으면 표만 지운다 · «이미»일 때만 한 줄
  if (r && r.ok && r.already) return { ok: true, title: '이미 확인 처리되어 있어요', body: esc(v.code) + ' · ' + esc(v.label) + (_hint ? '<br>' + _hint : '<br>추가로 할 일이 없어요.') };
  /* [PAY_NOTICE_TRUE 2026-10-09 라운드 4] 고객 알림이 정말 나가는 확인(계약금)만 «고객에게 알림이 가요» — 중도금 · 잔금 확인은 알림이 꺼져 있다(관리 화면 알림 글과 같은 말) */
  var _ev = (v.m === 'deposit') ? 'cust.depositToProduction' : 'cust.paymentConfirmed', _sent = false;
  try { _sent = typeof NOTIFY_EVENTS === 'object' && !!NOTIFY_EVENTS[_ev] && !NOTIFY_EVENTS[_ev].off; } catch (eN) {}
  if (r && r.ok) return { ok: true, title: '입금 확인 완료', body: esc(v.code) + ' · ' + esc(v.label) + ' 확인 처리했어요.<br>' + (_sent ? '마이페이지에 반영됐어요 · 고객에게 카톡 알림이 자동으로 가요.' : '마이페이지에 반영됐어요 · 이 확인은 고객 알림이 따로 가지 않아요.') };
  var _pe = String((r && r.error) || '').trim();   // [MAIL_SAME_WORDS] 안쪽 잠금 몰림은 다시 누르기(P1) · 까닭 글이 없으면 코드(P4)
  if ((typeof _PAY_LOCK_BUSY === 'string' && _pe === _PAY_LOCK_BUSY) || /서버 혼잡/.test(_pe)) return { ok: false, retry: true, title: '다른 처리가 진행 중이에요', body: '잠시 후 다시 눌러 주세요 (코드 P1)' };
  return { ok: false, title: '처리하지 못했어요', body: _pe ? esc(_pe) + '<br>관리자 페이지에서 처리해 주세요.' : '관리자 페이지에서 처리해 주세요 (코드 P4)' };
}
/* [MAIL_BTN_CONFIRM] 확인 화면의 단추가 부르는 하나뿐인 처리 — 공개 화면 함수(입구)라 서명 · 기한을 여기서 다시 본다 */
function mailButtonGo(p) { _SRV = true;
  _BTN_SIGNED = false;
  p = (p && typeof p === 'object') ? p : {};
  var a = _btnStr_(p.action);   // [BTN_SAFE_ARGS] 밖에서 온 값은 글자 · 숫자만 — 이상한 값은 빈 글이 되어 아래에서 거절된다(오류기록 · 경보 메일 없이)
  try {
    if (a === 'payconfirm') return _payConfirmRun_(p);
    if (a === 'onoff') return _openNoticeOffRun_(p);   // [OPEN_NOTICE_MAIL_1129] 수신 거부(서명 확인 뒤 지움)
    if (a === 'approve' || a === 'accept') {
      var token = _btnStr_(p.token), sig = _btnStr_(p.sig);
      if (!token || !verifySig_(token, a, sig)) return { ok: false, title: '링크가 올바르지 않습니다', body: '메일의 버튼으로 다시 시도해 주세요.' };
      _BTN_SIGNED = true;
      var sheet = getSheet(), colOf = buildHeaderIndex(sheet), row = findRowByToken(sheet, colOf, token);
      if (!row) return { ok: false, title: '예약을 찾을 수 없습니다', body: '링크가 올바르지 않습니다.' };
      _LAST_INFO = null;
      if (a === 'approve') actApprove(sheet, colOf, row); else actAccept(sheet, colOf, row);
      var _li = _LAST_INFO || { ok: true, title: '처리했어요', body: '' };
      if (a === 'approve' && _li.ok) { var _h = _btnFailSeen_('B_' + token, '확정 메일과 캘린더를'); if (_h && /^이미/.test(String(_li.title || ''))) _li = { ok: true, title: _li.title, body: String(_li.body || '').replace(/<br>\(메일·캘린더는 다시 보내지 않았습니다\.\)$/, '') + '<br>' + _h }; }   // [BTN_AFTER_FAIL] 새로 끝까지 했으면 표만 지우고 말하지 않는다 · «이미»일 때만 한 줄
      return _li;
    }
    return { ok: false, title: '알 수 없는 요청', body: '' };
  } catch (e) {
    /* [MAIL_FAIL_WORDS 2026-10-09 점검] 예상 못 한 오류 — 원문은 오류기록에만(관리자 검색창에 사고번호) · 화면에는 받는 사람 말과 코드(B9 · P9) */
    var _cfg = _cfgErr_(e);   // [BTN_FAIL_KIND] 붙여넣기 · 배포 누락은 3 — 다시 눌러도 같다
    var _ec = (a === 'payconfirm' ? 'P' : 'B') + (_cfg ? '3' : '9'), _eid = '';
    if (_BTN_SIGNED) {   // [BTN_SAFE_ARGS] 서명을 확인한 처리의 오류만 기록
      try { _eid = _cfg ? '' : _errId('btn:' + a.slice(0, 20)); _errRecord('btn:' + a.slice(0, 20), _ec, '처리하지 못했어요', String((e && e.stack) || (e && e.message) || e).replace(/\s+/g, ' ').slice(0, 200), _eid, ''); } catch (_x) {}
      try { var _k = (a === 'payconfirm') ? ('P_' + _btnStr_(p.code).trim().toUpperCase() + '_' + _btnStr_(p.m).trim()) : ('B_' + _btnStr_(p.token)); CacheService.getScriptCache().put('BTNFAIL_' + _k.replace(/[^0-9A-Za-z_]/g, '').slice(0, 80), '1', 21600); } catch (_c) {}   // [BTN_AFTER_FAIL]
    }
    if (_cfg) return { ok: false, title: '처리하지 못했어요', body: (a === 'accept' ? 'contact@momentedit.kr 로 문의해 주세요' : 'GAS 붙여넣기 · 배포가 빠진 것 같아요<br>99_deployCheck 파일의 deployCheck 를 돌려 주세요') + ' (코드 ' + _ec + ')' };   // [BTN_FAIL_KIND] 고객 단추(수락)에는 «관리자 페이지»를 말하지 않는다 · 관리 화면도 같은 함수가 빠졌을 공산이 크다
    return { ok: false, retry: true, title: '처리하지 못했어요', body: (a === 'accept' ? '잠시 후 다시 눌러 주세요 · 계속되면 contact@momentedit.kr 로 문의해 주세요' : '잠시 후 다시 누르거나 관리자 페이지에서 처리해 주세요') + ' (코드 ' + _ec + (_eid ? ' · ' + _eid : '') + ')' };   // [MAIL_RETRY] · [MAIL_FAIL_WORDS] 화면과 같은 말
  }
}
function _btnFailPeek_(key, what) {   // [BTN_AFTER_FAIL] 링크를 다시 열었을 때 — 지우지 않고 보여만 준다
  try { var k = 'BTNFAIL_' + String(key || '').replace(/[^0-9A-Za-z_]/g, '').slice(0, 80); return CacheService.getScriptCache().get(k) ? ('앞서 오류가 있었어요 · ' + what + ' 확인해 주세요.') : ''; } catch (e) { return ''; }
}
function _btnFailSeen_(key, what) {   // [BTN_AFTER_FAIL 2026-10-09 점검] 같은 단추가 앞서 예상 못 한 오류로 끝났으면, 이번 결과에 «확인해 주세요» 한 줄(한 번만)
  try {
    var c = CacheService.getScriptCache(), k = 'BTNFAIL_' + String(key || '').replace(/[^0-9A-Za-z_]/g, '').slice(0, 80);
    if (!c.get(k)) return '';
    c.remove(k);
    return '앞서 오류가 있었어요 · ' + what + ' 확인해 주세요.';
  } catch (e) { return ''; }
}
var _IN_POST = false;   // [ENTRY_ARGS_SRV] doPost 길 안인가(실행마다 false 로 다시 시작) — 공개 입구의 서버 쪽 인자는 이 길에서만 받는다
function _ownerRunNow_() {   // [ENTRY_ARGS_SRV] 이 실행이 편집기 소유자 실행으로 «이미» 정해졌나(입구가 _SRV 를 켠 뒤라 새로 묻지 않는다 · admin.gs 옛 판이면 아니다)
  try { return typeof _OWNER_RUN === 'boolean' ? _OWNER_RUN : false; } catch (e) { return false; }
}
function _entryForm_(f) {   // [ENTRY_ARGS_SRV] 신청서 칸은 아는 이름만 · 글자만(글자 · 숫자 외는 빈 글)
  f = (f && typeof f === 'object') ? f : {};
  var o = {}; ['groom', 'bride', 'phone', 'email', 'memo', 'detail', 'hp'].forEach(function (k) { o[k] = Object.prototype.hasOwnProperty.call(f, k) ? _btnStr_(f[k]) : ''; });
  return o;
}
function _cfgErr_(e) {   // [BTN_FAIL_KIND] 붙여넣기 · 배포 누락(전역 이름이 없다)만 3 — «x.y is not a function» 같은 데이터 오류는 9
  var m = String((e && e.message) || e || '');
  return /(^|[^.\w$])[A-Za-z_$][\w$]* is not (defined|a function)/.test(m);
}
var _BTN_SIGNED = false;   // [BTN_SAFE_ARGS] 메일 단추 처리 안에서 서명 · 기한을 확인했는가(실행마다 false 로 다시 시작)
function _btnStr_(v) { return (typeof v === 'string') ? v : ((typeof v === 'number' && isFinite(v)) ? String(v) : ''); }   // [BTN_SAFE_ARGS] 던지지 않는 글자 변환
function _mailConfirmPage_(title, descHtml, btnLabel, payload) {   // [MAIL_BTN_CONFIRM] 열면 보이는 확인 화면 — 단추를 눌러야 처리된다
  var data = JSON.stringify(payload || {}).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
  // [MAIL_BOX_STEADY 2026-10-09 점검] 카드 폭은 글 길이와 상관없이 고정(width:100% · max 486 · 취소 화면 · 결과 화면과 같은 폭) · 설명은 세 줄 자리 — 단추를 누른 뒤 결과 글로 바뀌어도 카드가 줄지 않는다
  var html =
    '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;1,400&family=Noto+Serif+KR:wght@300;400;500&family=Noto+Sans+KR:wght@300;400&display=swap" rel="stylesheet">' +
    '<style>body{margin:0;background:#FAFAF8;color:#1C1B19;font-family:"Noto Sans KR",sans-serif;font-weight:300;display:flex;min-height:100vh;box-sizing:border-box;align-items:center;justify-content:center;padding:24px;word-break:keep-all}' +
    '.box{width:100%;box-sizing:border-box;max-width:486px;text-align:center;background:#fff;border:1px solid #DDD8D1;border-radius:12px;padding:44px 32px;box-shadow:0 8px 30px rgba(28,27,25,.06)}' +
    '@media (max-width:360px){.box{padding:40px 22px}}' +
    '.bar{width:40px;height:3px;background:#3A2D22;border-radius:3px;margin:0 auto 22px}' +
    '.brand{font-family:"Cormorant Garamond",serif;font-size:12px;letter-spacing:.34em;color:#3A2D22;text-transform:uppercase;margin-bottom:18px}' +
    '.t{font-family:"Noto Serif KR",serif;font-size:21px;font-weight:500;line-height:1.4;color:#3A2D22;margin-bottom:14px}' +
    '.d{font-size:14px;line-height:1.85;color:#5A554C;min-height:5.55em;text-wrap:pretty}' +   // [MISS_NOWRAP 라운드 7] 확인 화면 결과 글도 끝 줄에 한 낱말만 남지 않게
    '.go{margin-top:26px;min-height:48px;min-width:200px;padding:0 28px;border:0;border-radius:6px;background:#3A2D22;color:#FAFAF8;font-family:"Noto Sans KR",sans-serif;font-size:14px;letter-spacing:.04em;cursor:pointer}' +
    '.go[disabled]{opacity:.6;cursor:default}' +
    '@media (max-width:480px){.t{min-height:2.8em;display:flex;align-items:center;justify-content:center}.d{min-height:7.4em}}</style></head>' +   // [MAIL_BOX_STEADY] 폰은 제목 두 줄 · 설명 네 줄 자리(누른 뒤 카드 높이 · 단추 위치 그대로)
    '<body><div class="box" aria-live="polite"><div class="brand">Moment Edit</div><div class="bar" id="bar"></div>' +
    '<div class="t" id="t">' + esc(title) + '</div><div class="d" id="d">' + descHtml + '</div>' +
    '<button type="button" class="go" id="go">' + esc(btnLabel) + '</button></div>' +
    '<script>var P=' + data + ';var b=document.getElementById("go"),T=document.getElementById("t"),D=document.getElementById("d"),R=document.getElementById("bar"),L=b.textContent;' +
    /* [MAIL_SHOW_SAFE 2026-10-09 점검] 서버 글은 허락한 꼴(줄바꿈 · 굵게)만 그린다 — 다른 꺾쇠는 만들지 않고 글로만 둔다(서버 쪽 esc 와 겹으로) */
    'function put(el,h){el.textContent="";var s=String(h||""),re=/<[^>]*>/g,i=0,m,cur=el,st=[];' +
    'function tx(t){if(!t)return;t=t.replace(/\\(코드 [^)]*\\)/g,function(m){return m.replace(/ /g,"\\u00a0");}).replace(/&(#x[0-9a-f]+|#\\d+|lt|gt|amp|quot|nbsp);/gi,function(w,c){c=c.toLowerCase();if(c==="lt")return"<";if(c==="gt")return">";if(c==="amp")return"&";if(c==="quot")return"\\"";if(c==="nbsp")return"\\u00a0";var n=c.charAt(1)==="x"?parseInt(c.slice(2),16):parseInt(c.slice(1),10);return(n>0&&n<1114112)?String.fromCodePoint(n):w;});cur.appendChild(document.createTextNode(t));}' +
    'while((m=re.exec(s))){tx(s.slice(i,m.index));i=re.lastIndex;var g=m[0];' +
    'if(/^<\\s*br\\s*\\/?\\s*>$/i.test(g))cur.appendChild(document.createElement("br"));' +
    'else if(/^<\\s*(b|strong)(\\s[^>]*)?>$/i.test(g)){var x=document.createElement("b");cur.appendChild(x);st.push(cur);cur=x;}' +
    'else if(/^<\\s*\\/\\s*(b|strong)\\s*>$/i.test(g)&&st.length)cur=st.pop();}' +
    'tx(s.slice(i));}' +
    /* [MAIL_RETRY 2026-10-09 점검] 다시 누를 수 있는 실패(몰림 1 · 예상 못 한 오류 9)는 단추를 되살린다 · [MAIL_BOX_STEADY] 끝난 결과는 단추 자리를 남긴 채 감춘다(카드 높이 · 위치 그대로) */
    'function show(r){if(!r||typeof r!=="object"||!r.title)r={ok:false,retry:true,title:"결과를 받지 못했어요",body:"다시 누르면 처리됐는지 알려 드려요 (코드 "+(P.action==="payconfirm"?"P":"B")+"7)"};T.textContent=r.title;put(D,r.body);' +   // [MAIL_FAIL_KIND] 빈 응답은 7(결과 모름) · 다시 누르기
    'R.style.background=r.ok?"#2E6B43":"#6B2A24";' +
    'if(r.retry){b.disabled=false;b.textContent=L;b.style.visibility="visible";try{b.focus();}catch(_){}}else{b.disabled=true;b.style.visibility="hidden";}}' +
    'var T0=T.textContent,D0=D.innerHTML;b.onclick=function(){b.disabled=true;b.textContent="처리 중";T.textContent=T0;D.innerHTML=D0;R.style.background="#3A2D22";' +   // [MAIL_SAME_WORDS] 실패 뒤 다시 누르면 처음 화면에서 «처리 중»(앞의 실패 글을 남겨 두지 않는다)
    'google.script.run.withSuccessHandler(show).withFailureHandler(function(e){' +
    /* [MAIL_FAIL_WORDS 2026-10-09 점검] 단추가 서버에 닿지 못했을 때 — 받는 사람 말로 · 코드(B 상담 예약 · P 입금) · 단추를 되살려 바로 다시 누르게.
       [MAIL_FAIL_KIND] 5 시간 초과(결과 모름) · 6 연결 끊김(답을 못 받음) · 7 그 밖(서버가 답했는데 실패) — 다시 눌러도 이미 처리된 건은 «이미»로 답한다(잠금 뒤 다시 읽기) */
    'var m=String((e&&e.message)||e||""),k=/exceeded maximum execution time|timed? ?out/i.test(m)?5:(/http 0\\b|failed to fetch|연결/i.test(m)?6:7),c=(P.action==="payconfirm"?"P":"B")+k;' +
    'T.textContent=k===6?"연결이 끊겼어요":(k===5?"응답이 늦어요":"처리하지 못했어요");' +
    'D.textContent=(k===5?"처리됐는지 아직 몰라요 · 다시 누르면 결과를 알려 드려요":(P.action==="accept"?"잠시 후 다시 눌러 주세요 · 계속되면 contact@momentedit.kr 로 문의해 주세요":"잠시 후 다시 누르거나 관리자 페이지에서 처리해 주세요"))+" (코드\\u00a0"+c+")";' +   // [MAIL_SAME_WORDS] 코드 괄호는 한 줄
    'R.style.background="#6B2A24";b.disabled=false;b.textContent=L;b.style.visibility="visible";try{b.focus();}catch(_){}' +
    '}).mailButtonGo(P);};' +
    '</script></body></html>';
  return HtmlService.createHtmlOutput(html).setTitle(title + ' · Moment Edit')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')   // [MAIL_VIEWPORT 2026-10-09 라운드 4] HTML 안의 meta 는 무시된다 — 폰 폭으로 그리게 · 입력칸 없는 화면은 확대를 막지 않는다
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
var _LAST_INFO = null;   // [MAIL_BTN_CONFIRM] infoPage 가 마지막으로 그린 결과 — 단추 처리(mailButtonGo)가 화면에 그대로 돌려준다
function infoPage(title, bodyHtml, ok, retry) { _gsr_();
  // [MAIL_BOX_STEADY 2026-10-09 점검] 확인 화면과 같은 카드 — 폭 고정(글 길이에 따라 카드 폭이 달라지지 않게)
  _LAST_INFO = { title: String(title || ''), body: String(bodyHtml || ''), ok: !!ok, retry: !!retry };   // [MAIL_BTN_CONFIRM] · [MAIL_RETRY] 다시 누를 수 있는 실패
  var color = ok ? '#2E6B43' : '#6B2A24';
  var html =
    '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;1,400&family=Noto+Serif+KR:wght@300;400;500&family=Noto+Sans+KR:wght@300;400&display=swap" rel="stylesheet">' +
    '<style>body{margin:0;background:#FAFAF8;color:#1C1B19;font-family:"Noto Sans KR",sans-serif;font-weight:300;display:flex;min-height:100vh;box-sizing:border-box;align-items:center;justify-content:center;padding:24px;word-break:keep-all}' +
    '.box{width:100%;box-sizing:border-box;max-width:486px;text-align:center;background:#fff;border:1px solid #DDD8D1;border-radius:12px;padding:44px 32px;box-shadow:0 8px 30px rgba(28,27,25,.06)}' +
    '@media (max-width:360px){.box{padding:40px 22px}}' +
    '.bar{width:40px;height:3px;background:' + color + ';border-radius:3px;margin:0 auto 22px}' +
    '.brand{font-family:"Cormorant Garamond",serif;font-size:12px;letter-spacing:.34em;color:#3A2D22;text-transform:uppercase;margin-bottom:18px}' +
    '.t{font-family:"Noto Serif KR",serif;font-size:21px;font-weight:500;color:#3A2D22;margin-bottom:14px}' +
    '.d{font-size:14px;line-height:1.85;color:#5A554C;text-wrap:pretty}</style></head>' +   // [MISS_NOWRAP] 끝 줄에 한 낱말만 남지 않게
    '<body><div class="box"><div class="brand">Moment Edit</div><div class="bar"></div>' +
    '<div class="t">' + esc(title) + '</div><div class="d">' + String(bodyHtml || '').replace(/\(코드 [^)]*\)/g, function (m) { return m.replace(/ /g, '&nbsp;'); }) + '</div></div></body></html>';   // [MAIL_SAME_WORDS] 코드 괄호는 한 줄
  return HtmlService.createHtmlOutput(html).setTitle(title + ' · Moment Edit')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')   // [MAIL_VIEWPORT]
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// ============================ STEP 2 · 설치(최초 1회 실행) ============================
function setupConsultation() { _requireAdmin();
  var ss = SpreadsheetApp.getActive();
  var sheet = ss.getSheetByName(SYS.SHEET_NAME) || ss.insertSheet(SYS.SHEET_NAME);
  // 헤더
  sheet.getRange(SYS.HEADER_ROW, 1, 1, HEADERS.length).setValues([HEADERS]);
  sheet.getRange(SYS.HEADER_ROW, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#F5F3EF');
  sheet.setFrozenRows(SYS.HEADER_ROW);
  // 날짜·시간·연락처 컬럼을 '텍스트'로 고정 — 시트 자동 변환(2026-6-3, 11:30) 방지
  var colOf0 = buildHeaderIndex(sheet);
  ['선택날짜', '선택시간', '변경제안날짜', '변경제안시간', '그외가능시간대', '기타희망시간', '연락처', '예식일자', '제출시각', '개인코드'].forEach(function (h) {
    var c = colOf0[h];
    if (c) sheet.getRange(SYS.DATA_START_ROW, c, sheet.getMaxRows() - SYS.HEADER_ROW, 1).setNumberFormat('@');
  });
  // 비밀키 생성
  getSecret_();
  // onEdit 설치형 트리거 (미쿠가 시트에서 상태를 직접 바꾸는 보조 경로용 · 중복 방지)
  var trigs = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'onConsultEdit'; });
  for (var i = 1; i < trigs.length; i++) ScriptApp.deleteTrigger(trigs[i]);
  if (trigs.length === 0) ScriptApp.newTrigger('onConsultEdit').forSpreadsheet(ss).onEdit().create();

  Logger.log('✅ setup 완료\n  시트: %s\n  헤더 %s열\n  배포 > 새 배포 > 웹 앱(실행: 나 / 액세스: 모든 사용자) 후 웹앱 URL 을 화면 A 링크로 사용하세요.',
    SYS.SHEET_NAME, HEADERS.length);
  return '설치 완료. 이제 [배포 > 새 배포 > 웹 앱]을 진행하세요.';
}

// onEdit (보조) — 미쿠가 시트에서 상태=승인완료 로 직접 바꾸면 승인 흐름 실행
function onConsultEdit(e) { _trigIn_(arguments[0]);
  try {
    if (!e || !e.range) return;
    var sheet = e.range.getSheet();
    if (sheet.getName() !== SYS.SHEET_NAME) return;
    if (e.range.getRow() < SYS.DATA_START_ROW) return;
    var colOf = buildHeaderIndex(sheet);
    if (e.range.getColumn() !== colOf['상태']) return;
    var v = String(e.value || '').trim();
    var r = row(sheet, colOf, e.range.getRow());
    if (v === ST.APPROVED || v === ST.CONFIRMED) actApprove(sheet, colOf, r, v);
    else if (v === ST.CANCELLED) actCancel(sheet, colOf, r);
  } catch (err) {
    Logger.log('onConsultEdit 오류: ' + err.message);
  }
}



// ============================ 상담 1일 전 리마인더 (시간 트리거) ============================
// 매일 1회 자동 실행. "내일" 상담(확정/승인완료) 건을 찾아 고객+운영자에게 리마인더 발송.
// 중복 방지: 발송 기록을 Script Properties에 (토큰+날짜) 키로 저장.
function sendDailyReminders() { _trigIn_(arguments[0]);
  var sheet = getSheet();
  var colOf = buildHeaderIndex(sheet);
  var last = sheet.getLastRow();
  if (last < SYS.DATA_START_ROW) return;

  // "내일" 날짜 범위
  var now = new Date();
  var tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  var tKey = dkey(tomorrow); // 'YYYY-M-D'

  var props = PropertiesService.getScriptProperties();
  var vals = sheet.getRange(SYS.DATA_START_ROW, 1, last - SYS.DATA_START_ROW + 1, sheet.getLastColumn()).getValues();

  // 1) 내일 건 먼저 수집 (총 건수 파악)
  var todays = [];
  for (var i = 0; i < vals.length; i++) {
    var r = rowFromValues(colOf, vals[i], SYS.DATA_START_ROW + i);
    var status = String(r.get('상태') || '').trim();
    if (LOCKED_STATES.indexOf(status) === -1) continue;
    var dk = normalizeDateKey(r.get('선택날짜'));
    if (dk !== tKey) continue;
    var time = String(r.get('선택시간') || '').trim();
    var token = String(r.get('토큰') || '').trim();
    if (!time || !token) continue;
    todays.push({ r: r, dk: dk, time: time, token: token });
  }
  var total = todays.length;
  var sent = 0;

  // 2) 발송 (운영자 메일엔 N건 중 순번 표시)
  for (var j = 0; j < todays.length; j++) {
    var it = todays[j];
    var dedupKey = 'REMIND_' + it.token + '_' + it.dk;
    if (props.getProperty(dedupKey)) continue;
    try {
      sendReminderCustomer(it.r, it.dk, it.time);
      sendReminderStudio(it.r, it.dk, it.time, j + 1, total);
      props.setProperty(dedupKey, '1');
      sent++;
    } catch (e) {
      Logger.log('리마인더 발송 실패(' + coupleNames(it.r) + '): ' + e.message);
    }
  }
  Logger.log('리마인더 ' + sent + '건 발송 (대상일 ' + tKey + ')');
  return '리마인더 ' + sent + '건';
}

// 고객용 리마인더
function sendReminderCustomer(row, dateKey, time) { _gsr_();
  notifyKakao('cust.consultDayBefore', String(row.get('개인코드') || '').trim(), { date: dateKey, time: time });   // 상담 D-1 · 카톡(메일 OFF여도 발송)
  if (!CONFIG.SEND_REMIND_MAIL) return;   // 메일은 토글 ON일 때만(기본 OFF)
  var to = row.get('이메일');
  if (!to) return;
  var inner =
    centerP(coupleNames(row) + ' 님,<br>내일 <b style="color:#7A5F37;font-weight:600">대면 상담</b>이 예정되어 있습니다.') +
    dateCard('Tomorrow', prettyDate(dateKey), esc(time)) +
    infoBlock([
      ['장소', placeValue()],
      ['소요 시간', '약 ' + CONFIG.SLOT_DURATION_MIN + '분 · 두 분 함께 방문 권장']
    ]) +
    smallP('부득이하게 변경이 필요하시면 <a href="' + safeAttr(CONFIG.KAKAO_URL) + '" style="color:#7A5F37;font-weight:500">카카오톡</a>으로 미리 알려 주세요. 내일 뵙겠습니다.');
  GmailApp.sendEmail(to, '[Moment Edit] 내일 상담 안내 · ' + prettyDate(dateKey) + ' ' + time, '',
    { htmlBody: emailShell('내일 상담이 예정되어 있습니다', inner), name: SYS.FROM_NAME });
}

// 운영자용 리마인더 (내일 일정 브리핑)
function sendReminderStudio(row, dateKey, time, idx, total) { _gsr_();
  if (!CONFIG.ADMIN_EMAIL || CONFIG.ADMIN_EMAIL.charAt(0) === '[') return;
  var countTxt = (total && total > 1) ? ('내일 상담 ' + total + '건 중 ' + idx + '번째') : '내일 상담 일정입니다.';
  var scheduleRows =
    infoRow('성함', coupleNames(row)) +
    infoRow('연락처', telLink(row.get('연락처'))) +
    infoRow('일정', '<b style="color:#3A2D22">' + prettyDate(dateKey) + ' · ' + esc(time) + '</b>');
  var detailRows = applicantDetailRows(row);
  /* [DRESS_PICK] 고른 두 벌 · id · 남긴 말 한 줄. ★이 메일은 지금 SEND_ADMIN_MAIL(false)로 꺼져 있다 — 실제로 매일 가는 길은 아침 운영 보고(96 aiMorningReport «내일 상담 · 준비할 드레스»)다 */
  try { var _dl = _dressBriefLine_(row.get(DRESS_PICK.col)); if (_dl) detailRows += infoRow('시착 준비', esc(_dl)); } catch (eD) {}
  try { if (_consultPrepEmpty_(row)) detailRows += infoRow('상담 준비', '비어 있음 · 분위기 · 중요하게 생각하는 것 · 참고 링크를 아직 안 적으셨어요'); } catch (eP) {}   // [CONSULT_PREP_1205] 디렉터가 알게(고객 알림 없음 · 3-0 ⑤ 가)
  var inner =
    centerP(countTxt) +
    dateCard('Tomorrow', prettyDate(dateKey), esc(time)) +
    sectionLabel('Contact · 고객') +
    '<div style="background:#F7F5F1;padding:6px 20px;border:1px solid #E6E1D8;border-radius:6px;margin:6px 0 0;">' + scheduleRows + '</div>' +
    sectionLabel('Application · 신청 내용') +
    '<div style="background:#FCFBF9;padding:6px 20px;border:1px solid #ECE8E1;border-radius:6px;margin:6px 0 0;">' + (detailRows || infoRow('내용', '—')) + '</div>';
  CONFIG.SEND_ADMIN_MAIL && GmailApp.sendEmail(CONFIG.ADMIN_EMAIL, adminSubject('④내일', row, dateKey, time), '',
    { htmlBody: emailShell('내일 상담 브리핑', inner), name: SYS.FROM_NAME, cc: adminCc() });
}

// ============================ 시트 서식 정리 (setup 후 1회 실행) ============================
// setupConsultation() 으로 헤더를 만든 뒤 실행하면: 그룹 색상·열폭·틀고정·상태색상·드롭다운 적용
function formatConsultationSheet() { _requireAdmin();
  var sheet = getSheet();
  var colOf = buildHeaderIndex(sheet);
  var lastCol = sheet.getLastColumn();
  var maxRows = sheet.getMaxRows();

  // 그룹별 헤더 배경색
  var GROUP = {
    '접수':   ['신청일시','상태','입금확인'],
    '신청인': ['성함(신랑)','성함(신부)','연락처','이메일'],
    '예식희망':['경로','예식일자','요일','시간대','하객','디지털참석','의상'],
    '상담준비':['분위기·스냅','중요하게여김','망설이는점','준비상황','참고링크','자유메모'],
    '상담일정':['선택날짜','선택시간','그외가능시간대','기타희망시간'],
    '확정':   ['변경제안날짜','변경제안시간','확정일시'],
    '동의':   ['개인정보동의','제출시각'],
    '식별':   ['토큰','캘린더이벤트ID']
  };
  var GROUP_BG = {'접수':'#EFE7DA','신청인':'#E7EAE4','예식희망':'#EAE4DA','상담준비':'#E6E2DC','상담일정':'#E4EAEC','확정':'#E3EBE5','동의':'#EDEAE4','식별':'#EEEDEA'};
  Object.keys(GROUP).forEach(function (g) {
    GROUP[g].forEach(function (h) {
      var c = colOf[h]; if (!c) return;
      sheet.getRange(1, c).setBackground(GROUP_BG[g]).setFontColor('#3A2D22').setFontWeight('bold')
        .setHorizontalAlignment('center').setVerticalAlignment('middle').setWrap(true).setFontSize(10);
    });
  });
  sheet.setRowHeight(1, 38);
  sheet.setFrozenRows(1);
  sheet.setFrozenColumns(colOf['성함(신부)'] || 5);

  // 본문 정렬
  if (maxRows > 1) sheet.getRange(2, 1, maxRows - 1, lastCol).setVerticalAlignment('top').setFontSize(10).setFontColor('#1C1B19');

  // 열폭
  var W = {'신청일시':150,'상태':100,'입금확인':80,'성함(신랑)':80,'성함(신부)':80,'연락처':120,'이메일':190,'경로':90,'예식일자':180,'요일':90,'시간대':90,'하객':150,'디지털참석':100,'의상':150,'분위기·스냅':140,'중요하게여김':200,'망설이는점':140,'준비상황':200,'참고링크':160,'자유메모':220,'선택날짜':100,'선택시간':80,'그외가능시간대':100,'기타희망시간':110,'변경제안날짜':100,'변경제안시간':100,'확정일시':150,'취소일시':150,'환불계좌':200,'개인정보동의':90,'제출시각':160,'토큰':70,'캘린더이벤트ID':70};
  Object.keys(W).forEach(function (h) { if (colOf[h]) sheet.setColumnWidth(colOf[h], W[h]); });

  // 줄바꿈(긴 텍스트)
  ['하객','의상','분위기·스냅','중요하게여김','망설이는점','준비상황','참고링크','자유메모'].forEach(function (h) {
    if (colOf[h] && maxRows > 1) sheet.getRange(2, colOf[h], maxRows - 1, 1).setWrap(true);
  });
  // 가운데 정렬
  ['상태','입금확인','요일','시간대','선택시간','디지털참석','개인정보동의'].forEach(function (h) {
    if (colOf[h] && maxRows > 1) sheet.getRange(2, colOf[h], maxRows - 1, 1).setHorizontalAlignment('center');
  });
  // 식별 열 흐리게
  ['토큰','캘린더이벤트ID'].forEach(function (h) {
    if (colOf[h]) sheet.getRange(1, colOf[h], maxRows, 1).setFontColor('#B0AAA0').setFontSize(8);
  });

  // 상태 드롭다운 + 색상
  var stCol = colOf['상태'];
  if (stCol) {
    var rng = sheet.getRange(2, stCol, maxRows - 1, 1);
    rng.setDataValidation(SpreadsheetApp.newDataValidation()
      .requireValueInList(['신청접수','시간선택완료','승인완료','변경제안','확정','취소'], true).build());
    function R(t, bg, fg) { return SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(t).setBackground(bg).setFontColor(fg).setBold(true).setRanges([rng]).build(); }
    sheet.setConditionalFormatRules([
      R('신청접수','#FBF1E6','#8A5A2B'), R('시간선택완료','#EAF0F6','#2B5A8A'),
      R('승인완료','#E7F1EA','#2E6B43'), R('변경제안','#F6EFEA','#8A4B2B'),
      R('확정','#E3EFE6','#1F6B3A'), R('취소','#F2EDED','#9A4A45')
    ]);
  }
  // 입금확인 드롭다운
  if (colOf['입금확인']) sheet.getRange(2, colOf['입금확인'], maxRows - 1, 1)
    .setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['확인','미확인'], true).build());

  // 자동 필터
  try { if (sheet.getFilter()) sheet.getFilter().remove(); } catch (e) {}
  try { sheet.getRange(1, 1, Math.max(sheet.getLastRow(),1), lastCol).createFilter(); } catch (e) {}

  SpreadsheetApp.getActive().toast('시트 서식 정리 완료', 'Moment Edit', 4);
  return '서식 정리 완료';
}

// ============================ 자체 도메인 폼(fetch) → doPost ============================
// 통합 라우터 — action 으로 분기한다(프로젝트당 doPost 1개 원칙).
//   · 기존 상담 신청: action 없음 → submitApplication (하위호환 유지)
//   · 통합 플랫폼(Phase 1): signup·login·autologin·verify·getMyState·findCode·resetPw·doResetPw
//     (핸들러는 automation/platform/*.gs 에 정의 — 같은 GAS 프로젝트라 그대로 호출)
// ============================ P1.5 · 마이페이지 일정 라우터 (세션→상담 어댑터) ============================
// 마이페이지는 로그인 '세션토큰'(Customers 3열)을 보낸다. 상담 함수들은 '상담토큰'(상담예약 32열)을 기대한다.
// 세션 → 개인코드 → 상담행 → 상담토큰 으로 잇는 어댑터(★4 두 축 공존의 실제 코드).
function _sessionToConsult(token) { _gsr_();
  var s = resolveSession(token);                 // platform/30 · Customers 세션 검증
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };   // [ERR_CODE_GAS] reason 을 넘긴다 — 종전엔 버려 화면이 만료 · 무효를 못 갈랐다
  var code = String(s.row.get('개인코드') || '').trim();
  var consult = code ? findRowByPersonalCode(code) : null;  // 상담예약 행(없으면 null·원자성 케이스)
  return { ok: true, code: code, cust: s.row, consult: consult };
}

/* ★★[DRESS_PICK 2026-10-23 코워크 설계 명세 «시착 준비» 8장] 상담 날 «입어 볼 두 벌» — 마이페이지 «시착 준비» 카드(고르기 화면 dress.html?pick=1)가 저장한다.
   칸: 상담예약 시트 맨 뒤 «시착준비» = JSON {picks:[id], names:[표시용 이름], ans:{len, fit, pref[]}, memo, at}.
       열이 없으면 저장할 때 잠금 안에서 맨 뒤에 한 번 붙인다(HEADERS 끝과 같은 자리 · 가운데에 끼우지 않는다).
   마감: ★[DRESS_NO_DEADLINE 2026-10-23 사장님 «마감 없이 늘 고르기 · 참고용»] 없다 — 상담 전 미리 보는 참고용이고 현장에서 다시 본다(고른 것만 입어 보는 것이 아니다).
     종전 «상담일 −2일 23:59 · 지나면 거절»은 걷었다(되살리지 말 것). untilDays 는 원천(dress-refs.js changeUntilDays)과 같은 값으로만 남긴다 · 쓰지 않는다.
   ★★[DRESS_APPLY_OPEN 2026-10-23 코워크 설계 명세 2 · 사장님 «대면 상담 신청 후 웨딩 드레스 볼 수 있게»] 받는 때를 «상담확정»에서 «신청접수 ~ 상담확정»(stages)으로 넓혔다 —
     상담 예약이 취소면 거절 · 노쇼 · 취소 단계는 stages 밖이라 거절. ★[DRESS_NO_DATE] 상담 날짜가 아직 없으면(신청접수 · 변경제안) 마감 검사 없이 받는다(_dressYmd_ · _dressOpen_).
   ★기준은 id 다 — names 는 그날 화면이 보여 준 이름의 사본(목록에서 이름이 바뀌어도 그날 고른 이름이 남는다 · 표시에만 쓴다).
   ★체형 · 키 · 몸무게는 받지도 담지도 않는다(ans 는 길이 · 핏 · 편한 쪽 세 칸만). */
var DRESS_PICK = { col: '시착준비', untilDays: 2, max: 2, memoMax: 200, nameMax: 40, capHour: 30, stages: ['신청접수', '상담확정'] };   // stages = 마이페이지 DRESS_STAGES(검사가 대조)
var DRESS_ANS = { len: ['ankle', 'calf', 'knee', 'unsure'], fit: ['body', 'waist', 'loose', 'unsure'], pref: ['low', 'arms', 'none'] };   // ★[DRESS_PREF_NONE 2026-10-24 사장님 «질문 먼저 의무»] none = «특별히 없어요»(셋째 물음 · 혼자만) — 버리면 다음에 열 때 다시 묻는다
function _dressParse_(raw) {   // [DRESS_PICK] 저장값 읽기 — 비었거나 깨졌으면 null(읽기만)
  /* [DRESS_PREF_NONE] 셋째 답 none(«특별히 없어요»)도 읽는다 — DRESS_ANS.pref */
  var s = String(raw == null ? '' : raw).trim(); if (!s) return null;
  var o = null; try { o = JSON.parse(s); } catch (e) { return null; }
  if (!o || typeof o !== 'object' || !Array.isArray(o.picks)) return null;
  var picks = o.picks.map(function (x) { return String(x == null ? '' : x); }).filter(function (x) { return /^[A-Za-z0-9_-]{1,16}$/.test(x); }).slice(0, DRESS_PICK.max);
  var names = picks.map(function (_, i) { var n = Array.isArray(o.names) ? o.names[i] : ''; return String(n == null ? '' : n).slice(0, DRESS_PICK.nameMax); });
  var a = (o.ans && typeof o.ans === 'object') ? o.ans : {};
  return { picks: picks, names: names, ans: { len: DRESS_ANS.len.indexOf(String(a.len)) >= 0 ? String(a.len) : '', fit: DRESS_ANS.fit.indexOf(String(a.fit)) >= 0 ? String(a.fit) : '', pref: (Array.isArray(a.pref) ? a.pref : []).map(String).filter(function (p) { return DRESS_ANS.pref.indexOf(p) >= 0; }) },
    memo: String(o.memo == null ? '' : o.memo).slice(0, DRESS_PICK.memoMax), at: String(o.at || '') };
}
function _dressYmd_(cr) {   // ★[DRESS_NO_DATE 2026-10-23 명세 2] 상담 날짜가 «정해진» 때만 날짜 — 시간선택완료 · 승인완료 · 확정 = '선택날짜' · 신청접수(일정 선택 전) · 변경제안(새 시간 수락 전) · 취소 = ''(날짜 없음)
  if (!cr) return '';
  var st = String(cr.get('상태') || '').trim();
  if (st !== ST.PICKED && LOCKED_STATES.indexOf(st) === -1) return '';
  return _ymdOf(cr.get('선택날짜')) || null;   // 날짜가 있어야 하는데 못 읽으면 null — 마감을 셀 수 없으니 닫힘으로 본다(모르면 바꾸지 않는다)
}
function _dressOpen_(ymd) {   // [DRESS_PICK] 바꾸기 열림
  /* ★[DRESS_NO_DEADLINE 2026-10-23 사장님 «마감 없이 늘 고르기 · 참고용»] 늘 열림 — 상담일이 지나도 · 날짜를 못 읽어도.
     종전(상담일 −2일 23:59 까지 · 지나면 카드가 숨거나 보기만)을 되살리지 말 것 */
  return true;
}
function _dressState_(cr) {   // [DRESS_PICK] 마이페이지 카드 판정용(buildConsultState) — 의상 · 상담일(정해진 때만) · 마감 · 저장값. ★읽기만 — getMyState(GMS_MEMO) 길이라 쓰지 않는다
  if (!cr) return null;
  var y = _dressYmd_(cr);   // [DRESS_NO_DATE] '' = 날짜 없음(열림) · null = 못 읽음(닫힘)
  return { attire: String(cr.get('의상') || '').trim(), ymd: y || '', open: _dressOpen_(y), saved: _dressParse_(cr.get(DRESS_PICK.col)) };
}
function _dressPicked_(row) {   // ★[DRESS_CONFIRM_ZERO 2026-10-23 명세 2] 이미 한 벌이라도 골라 두었나 — 확정 메일의 시착 준비 한 줄은 아직 안 고른 분에게만
  var v = null; try { v = _dressParse_(row.get(DRESS_PICK.col)); } catch (e) { v = null; }
  return !!(v && v.picks.length);
}
function _dressBriefLine_(raw) {   // [DRESS_PICK] 스튜디오가 읽는 한 줄 — «이름 (id) · 이름 (id) · 남긴 말: …»(없으면 '')
  var v = _dressParse_(raw); if (!v || !v.picks.length) return '';
  var picks = v.picks.map(function (id, i) { return (v.names[i] ? v.names[i] + ' ' : '') + '(' + id + ')'; }).join(' · ');
  return picks + (v.memo ? ' · 남긴 말: ' + v.memo.replace(/\s+/g, ' ') : '');
}
function _dressLive_() {   // [DRESS_PICK] 기능 스위치 — 사이트 원천 assets/dress-refs.js 의 «live: …, // DRESS_LIVE» 한 줄을 읽는다(켜짐 1시간 · 꺼짐 10분 기억 · 못 읽으면 꺼짐)
  /* ★스위치를 GAS 에 따로 두지 않는다 — 켜는 곳이 둘이면 어긋난다(사이트를 켜면 메일도 따라 켜진다) */
  var c = null; try { c = CacheService.getScriptCache(); var v = c.get('DRESS_LIVE'); if (v === '1' || v === '0') return v === '1'; } catch (e) { c = null; }
  var on = false;
  try {
    var r = UrlFetchApp.fetch('https://momentedit.kr/assets/dress-refs.js', { muteHttpExceptions: true, followRedirects: true });
    if (r.getResponseCode() === 200) { var m = /\blive:\s*(true|false)\s*,\s*\/\/\s*\[DRESS_LIVE\]/.exec(r.getContentText()); on = !!(m && m[1] === 'true'); }
  } catch (e) { on = false; }
  try { if (c) c.put('DRESS_LIVE', on ? '1' : '0', on ? 3600 : 600); } catch (e) {}
  return on;
}
function _dressMailOk_(row) {   // [DRESS_PICK] 메일(신청 접수 · 확정)에 드레스 한 줄을 실을까 — 의상이 «자체 준비»가 아님 · 스위치 · 시그니처
  if (/^\s*자체 준비/.test(String(row.get('의상') || ''))) return false;
  var code = String(row.get('개인코드') || '').trim(); if (!code) return false;
  if (!_dressLive_()) return false;   // 스위치 먼저(대개 기억된 값) — 꺼진 동안은 고객 시트를 더 읽지 않는다
  var cust = (typeof findCustomerByCode === 'function') ? findCustomerByCode(code) : null;
  return !!cust && String(cust.get('상품타입') || '').trim() !== P.PRODUCT_SNAP;
}
function handleSaveDressPick(body) { _gsr_();
  /* [DRESS_PICK] 시착 준비 저장 — 세션 → 상담 행 · 시그니처 · 단계 신청접수 ~ 상담확정 · 마감 없음([DRESS_NO_DEADLINE]) · 0~2벌 · 남길 말 200자 · 한 사람 한 시간 30번
     ★[DRESS_APPLY_OPEN 2026-10-23 코워크 설계 명세 2] 상담 확정 전(신청접수 · 시간선택완료 · 변경제안)에도 받는다 · 상담 예약이 취소면 거절 · 노쇼 · 취소 단계는 stages 밖이라 거절
     ★[DRESS_CLEAR 2026-10-23 코워크 검토 4] 0벌 = 비우기 — 저장해 둔 두 벌을 다 뺀 뒤 «저장»(나가기 판의 «저장하고 나가기»)이 거짓말을 하지 않게.
       확정 · 단계 · 마감 확인은 저장과 같다(마감 뒤에는 비우지도 못한다) · 칸이 아직 없으면 비울 것도 없다(칸을 새로 붙이지 않는다) */
  body = body || {};
  var a = _sessionToConsult(String(body.token || '').trim());
  if (!a.ok) return { ok: false, reason: a.reason, error: a.error };
  if (!a.consult) return { ok: false, error: '상담 예약을 찾지 못했어요' };
  var picks = [], seen = {};
  (Array.isArray(body.picks) ? body.picks : []).forEach(function (x) {
    x = String(x == null ? '' : x).trim();
    if (/^[A-Za-z0-9_-]{1,16}$/.test(x) && !seen[x] && picks.length < DRESS_PICK.max) { seen[x] = 1; picks.push(x); }
  });
  var names = picks.map(function (_, i) { var n = Array.isArray(body.names) ? body.names[i] : ''; return String(n == null ? '' : n).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, DRESS_PICK.nameMax); });
  var A = (body.ans && typeof body.ans === 'object' && !Array.isArray(body.ans)) ? body.ans : {};
  var ans = { len: DRESS_ANS.len.indexOf(String(A.len)) >= 0 ? String(A.len) : '', fit: DRESS_ANS.fit.indexOf(String(A.fit)) >= 0 ? String(A.fit) : '',
    pref: (Array.isArray(A.pref) ? A.pref : []).map(String).filter(function (p, i, arr) { return DRESS_ANS.pref.indexOf(p) >= 0 && arr.indexOf(p) === i; }) };
  var memo = String(body.memo == null ? '' : body.memo).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, DRESS_PICK.memoMax);
  /* [DRESS_PICK] 한 사람이 천 번 누르면? — 같은 개인코드 한 시간 30번(넘으면 «잠시 후» · 시트 잠금을 오래 쥐지 않게) */
  try {
    var _cc = CacheService.getScriptCache(), _ck = 'DRESSCAP_' + a.code + '_' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMddHH'), _cn = +(_cc.get(_ck) || 0);
    if (_cn >= DRESS_PICK.capHour) return { ok: false, error: '잠시 후 다시 시도해 주세요.' };
    _cc.put(_ck, String(_cn + 1), 3600);
  } catch (eCap) {}
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (eL) { try { lockBusySignal('saveDressPick'); } catch (_b) {} return { ok: false, error: '잠시 후 다시 시도해 주세요.' }; }
  try {
    var sheet = getSheet(), colOf = buildHeaderIndex(sheet);
    var r = row(sheet, colOf, a.consult.num);
    if (String(r.get('상태') || '').trim() === ST.CANCELLED) return { ok: false, error: '지금은 바꿀 수 없어요' };   // [DRESS_APPLY_OPEN] 취소된 상담 예약
    if (String(a.cust.get('상품타입') || '').trim() === P.PRODUCT_SNAP || DRESS_PICK.stages.indexOf(String(a.cust.get('현재단계') || '').trim()) === -1) return { ok: false, error: '지금은 바꿀 수 없어요' };
    /* ★[DRESS_NO_DEADLINE 2026-10-23 사장님] 날짜로 거절하지 않는다(종전 «바꾸기 마감이 지났어요» 줄을 걷었다) — 단계 · 시그니처 · 취소 · 시간당 횟수는 그대로 */
    if (!picks.length) {   // [DRESS_CLEAR] 비우기
      if (colOf[DRESS_PICK.col]) writeCell(sheet, colOf, r.num, DRESS_PICK.col, '');
      return { ok: true, at: Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'), saved: null };
    }
    if (!colOf[DRESS_PICK.col]) { sheet.getRange(SYS.HEADER_ROW, sheet.getLastColumn() + 1).setValue(DRESS_PICK.col); colOf = buildHeaderIndex(sheet); }   // 맨 뒤에 한 번(잠금 안)
    if (!colOf[DRESS_PICK.col]) return { ok: false, error: '고른 드레스를 저장하지 못했어요', _why: 'no column' };   // writeCell 은 칸이 없으면 조용히 건너뛴다 — «됐다»고 말하지 않게
    var at = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm');
    var val = { picks: picks, names: names, ans: ans, memo: memo, at: at };
    writeCell(sheet, colOf, r.num, DRESS_PICK.col, JSON.stringify(val));
    return { ok: true, at: at, saved: val };
  } finally { try { lock.releaseLock(); } catch (eR) {} }
}

/* ★★[CONSULT_PREP_1205 2026-12-05 3-0 · CEO 15:45 승인 «신청서 덜어내기»] 신청서에서 빠진 세 칸(원하는 분위기 · 중요하게 생각하는 것 · 참고 링크)을
   마이페이지 «상담 준비» 카드가 저장한다 — 새 열 없이 상담예약 시트의 «같은 열»에 덮어쓴다(옛 신청 행 · 관리 상세 · 아침 보고가 그대로 읽는다 · 시트 스키마 변경 없음).
   받는 때 = 시착 준비와 같다(세션 · 신청접수 ~ 상담확정 · 상담 예약 취소면 거절 · 한 사람 한 시간 30번).
   세 칸은 늘 같이 받는다(빈 값 = 비우기) · 옛 신청서의 «미입력»은 빈 값으로 읽는다 · 중요하게 생각하는 것은 신청서 여덟 글자 그대로만 · 링크는 http(s) 두 개까지 */
var CONSULT_PREP = { col: { mood: '분위기·스냅', prio: '중요하게여김', links: '참고링크' }, moodMax: 300, linkMax: 300, linksMax: 2, capHour: 30, stages: ['신청접수', '상담확정'],
  prio: ['기록의 완성도 (스냅·영상)', '하나로 통합된 준비', '투명한 단일 가격', '프라이빗한 분위기', '가족·어른을 위한 예우', '군더더기 없는 본질적인 예식', '멀리 계신 분과의 연결 (디지털 참석)', '감각적인 공간·연출'] };
function _prepCell_(v) { _gsr_();   // [CONSULT_PREP_1205] 옛 신청서가 적은 «미입력»은 빈 값
  var s = String(v == null ? '' : v).trim();
  return s === '미입력' ? '' : s;
}
function _consultPrepState_(cr) { _gsr_();   // [CONSULT_PREP_1205] 마이페이지 카드 미리 채우기 — ★읽기만(getMyState · GMS_MEMO 길)
  if (!cr) return null;
  var C = CONSULT_PREP.col;
  var prio = _prepCell_(cr.get(C.prio)); prio = prio ? prio.split(', ').map(function (x) { return x.trim(); }).filter(function (x) { return x; }) : [];
  var links = _prepCell_(cr.get(C.links)); links = links ? links.split(' / ').map(function (x) { return x.trim(); }).filter(function (x) { return x; }) : [];
  return { mood: _prepCell_(cr.get(C.mood)), prio: prio, links: links };
}
function _consultPrepEmpty_(cr) { _gsr_();   // [CONSULT_PREP_1205] 세 칸이 모두 비었나(스튜디오 메일 · 아침 보고 «상담 준비 비어 있음»)
  var s = _consultPrepState_(cr);
  return !!s && !s.mood && !s.prio.length && !s.links.length;
}
function _prepCap_(kind, code) { _gsr_();   // [CONSULT_PREP_1205] 한 사람 한 시간 30번 — 넘으면 true
  try {
    var c = CacheService.getScriptCache(), k = kind + '_' + code + '_' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMddHH'), n = +(c.get(k) || 0);
    if (n >= CONSULT_PREP.capHour) return true;
    c.put(k, String(n + 1), 3600);
  } catch (e) {}
  return false;
}
function handleSaveConsultPrep(body) { _gsr_();
  /* [CONSULT_PREP_1205] 상담 준비 저장 — 세션 → 상담 행 · 세 칸 덮어쓰기 */
  body = body || {};
  var a = _sessionToConsult(String(body.token || '').trim());
  if (!a.ok) return { ok: false, reason: a.reason, error: a.error };
  if (!a.consult) return { ok: false, error: '상담 예약을 찾지 못했어요' };
  var mood = String(body.mood == null ? '' : body.mood).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, CONSULT_PREP.moodMax);
  var prio = (Array.isArray(body.prio) ? body.prio : []).map(function (x) { return String(x == null ? '' : x).trim(); })
    .filter(function (x, i, arr) { return CONSULT_PREP.prio.indexOf(x) >= 0 && arr.indexOf(x) === i; });
  var links = [];
  (Array.isArray(body.links) ? body.links : []).forEach(function (x) {
    x = String(x == null ? '' : x).trim();
    if (links.length < CONSULT_PREP.linksMax && x.length <= CONSULT_PREP.linkMax && /^https?:\/\/[^\s<>"'\/]+[^\s<>"']*$/i.test(x) && links.indexOf(x) < 0) links.push(x);
  });
  if (_prepCap_('PREPCAP', a.code)) return { ok: false, error: '잠시 후 다시 시도해 주세요.' };
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (eL) { try { lockBusySignal('saveConsultPrep'); } catch (_b) {} return { ok: false, error: '잠시 후 다시 시도해 주세요.' }; }
  try {
    var sheet = getSheet(), colOf = buildHeaderIndex(sheet), C = CONSULT_PREP.col;
    var r = row(sheet, colOf, a.consult.num);
    if (String(r.get('상태') || '').trim() === ST.CANCELLED) return { ok: false, error: '지금은 바꿀 수 없어요' };
    if (CONSULT_PREP.stages.indexOf(String(a.cust.get('현재단계') || '').trim()) === -1) return { ok: false, error: '지금은 바꿀 수 없어요' };
    if (!colOf[C.mood] || !colOf[C.prio] || !colOf[C.links]) return { ok: false, error: '상담 준비를 저장하지 못했어요', _why: 'no column' };   // writeCell 은 칸이 없으면 조용히 건너뛴다 — «됐다»고 말하지 않게(열은 새로 붙이지 않는다)
    writeCell(sheet, colOf, r.num, C.mood, mood);
    writeCell(sheet, colOf, r.num, C.prio, prio.join(', '));
    writeCell(sheet, colOf, r.num, C.links, links.join(' / '));
    return { ok: true, saved: { mood: mood, prio: prio, links: links } };
  } finally { try { lock.releaseLock(); } catch (eR) {} }
}

/* ★[REFERRAL_TAP_1205 2026-12-05 3-0 · CEO 15:45] «알게 된 경로»는 신청서에서 빠지고 신청 완료 화면에서 한 번 누르기(선택)로 받는다.
   완료 화면에는 로그인 세션이 없다(가입 답은 개인코드만 · 토큰은 메일로만) → 개인코드로 받되 문을 좁힌다:
   신청한 지 1시간 안 · 상담 행 «경로» 칸이 비었거나 «미입력»일 때만 한 번(이미 있으면 덮지 않고 kept) · 코드 하나 한 시간 5번 ·
   값은 신청서 다섯 갈래만 · 기타 · 웨딩 플랫폼만 글 80자(«기타 · 글» 꼴 = 신청서가 적던 모양 그대로) · 없는 코드 · 지난 신청은 같은 한 줄로 거절 */
var REFERRAL_PICKS = ['Instagram', '지인 추천', '네이버·검색', '웨딩 플랫폼', '기타'];
var REFERRAL_TAP = { windowMin: 60, capHour: 5 };
function handleSaveReferral(body) { _gsr_();   // [REFERRAL_TAP_1205]
  body = body || {};
  var pick = String(body.pick == null ? '' : body.pick).trim();
  if (REFERRAL_PICKS.indexOf(pick) < 0) return { ok: false, error: '고를 수 있는 값이 아니에요' };
  var code = String(body.code == null ? '' : body.code).trim().toUpperCase();
  var NO = { ok: false, error: '지금은 저장할 수 없어요' };
  if (!/^[A-Z0-9-]{4,24}$/.test(code)) return NO;
  try {
    var _cc = CacheService.getScriptCache(), _ck = 'REFCAP_' + code + '_' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMddHH'), _cn = +(_cc.get(_ck) || 0);
    if (_cn >= REFERRAL_TAP.capHour) return { ok: false, error: '잠시 후 다시 시도해 주세요.' };
    _cc.put(_ck, String(_cn + 1), 3600);
  } catch (eCap) {}
  var text = (pick === '기타' || pick === '웨딩 플랫폼') ? String(body.text == null ? '' : body.text).replace(/[\r\n\t]+/g, ' ').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80) : '';
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (eL) { try { lockBusySignal('saveReferral'); } catch (_b) {} return { ok: false, error: '잠시 후 다시 시도해 주세요.' }; }
  try {
    var c = findRowByPersonalCode(code);
    if (!c) return NO;
    var ap = c.get('신청일시'), t = (ap instanceof Date) ? ap.getTime() : new Date(ap).getTime();
    if (isNaN(t) || Date.now() - t > REFERRAL_TAP.windowMin * 60000 || Date.now() - t < -60000) return NO;   // 신청 직후 한 시간만
    var sheet = getSheet(), colOf = buildHeaderIndex(sheet);
    var r = row(sheet, colOf, c.num);
    if (_prepCell_(r.get('경로'))) return { ok: true, kept: true };
    if (!colOf['경로']) return { ok: false, error: '저장하지 못했어요', _why: 'no column' };
    var val = text ? (pick + ' · ' + text) : pick;
    writeCell(sheet, colOf, r.num, '경로', val);
    return { ok: true, saved: val };
  } finally { try { lock.releaseLock(); } catch (eR) {} }
}

/* ★[RESCHED_NOW 2026-10-09 점검 D-3] 상담 예약금을 이미 냈나 — 예약 시트 «입금확인»(계좌 입금 확인 · 승인 때도 적힌다) 또는 카드 승인(동의기록.결제수단.예약금 = '카드').
   ★스냅의 «예약금» 결제수단 키는 계약금 카드분이라(98 _pmDepKey) 카드 판정에서 뺀다(_depositCardOf 와 같은 규칙).
   낸 예약금이면 시간 변경 화면이 예약금 · 계좌 · 입금자명을 걷고, 신청(submitSchedule)이 입금자명을 덮지 않는다 */
function _consultDeposit(consult, cust) { _gsr_();
  var _mk = '[RESCHED_NOW]', card = false;
  try { if (cust && String(cust.get('상품타입') || '').trim() !== '웨딩스냅') card = (_parseJsonSafe(cust.get('동의기록')).결제수단 || {}).예약금 === '카드'; } catch (e) { card = false; }
  return { paid: !!(consult && String(consult.get('입금확인') || '').trim() === '확인') || card, card: card };
}
function _hhmmOf_(v) {   // [RESCHED_NOW] 선택시간 칸 → 'HH:MM'(시트가 시각으로 바꿔 둔 값도 · parseDateTime 과 같은 시계)
  if (v instanceof Date) return ('0' + v.getHours()).slice(-2) + ':' + ('0' + v.getMinutes()).slice(-2);
  var m = String(v == null ? '' : v).match(/(\d{1,2}):(\d{2})/); return m ? ('0' + m[1]).slice(-2) + ':' + m[2] : '';
}
function _consultStatusOf_(r) {   // [RESCHED_NOW] 'confirmed'(승인완료 · 확정) · 'picked'(시간선택완료 · 확인 중) · ''(그 밖 · 시간 없음)
  var st = String(r.get('상태') || '').trim();
  if (!r.get('선택날짜') || !r.get('선택시간')) return '';
  return (st === ST.APPROVED || st === ST.CONFIRMED) ? 'confirmed' : (st === ST.PICKED ? 'picked' : '');
}
// getAvailability — 세션 확인 후 슬롯 가능/마감 반환(재사용)
function handleGetAvailability(body) { _gsr_();
  var a = _sessionToConsult(body && body.token);
  if (!a.ok) return { ok: false, reason: a.reason, error: a.error };
  // [취소 동기화] 관리자/고객이 취소한 예약(또는 예외 단계 고객) — 새로고침해도 선택 화면 대신 취소 상태로 전환되게 플래그
  var _bst = a.consult ? String(a.consult.get('상태') || '').trim() : '';
  var _cst = a.cust ? String(a.cust.get('현재단계') || '').trim() : '';
  /* ★[REBOOK_SESSION_1130 2026-11-30 J-1129-174 · 켠 판에서 찾음] 마이페이지 «다시 예약하기»는 /schedule?me=1(이 세션 길)로 온다 — 허용된 취소(_rebookOk_)는 막지 않는다.
       종전엔 GAS 화면 길(serveScheduleB · submitSchedule)만 열려 있어, 예약금을 고르고 넘어오면 «취소된 상태»로 마이페이지로 되돌아갔다.
       예약금을 아직 안 골랐으면(_rebookPlan_ error) 그 말로 거절 · «환불 그대로»(refund · refunded)면 예약금을 다시 받는 화면 · 취소된 옛 시간은 «지금 잡힌 시간»으로 안 보인다 */
  var _rbA = (_bst === ST.CANCELLED && a.consult && typeof _rebookOk_ === 'function' && _rebookOk_(a.code)) ? _rebookPlan_(a.consult) : null;
  if (_rbA && _rbA.error) return { ok: false, error: _rbA.error };
  if (!_rbA && (_bst === ST.CANCELLED || STAGE_EXCEPTIONS.indexOf(_cst) !== -1)) {
    return { ok: false, cancelled: true, error: '취소된 예약입니다.' };
  }
  var data = _cachedAvailability();   // 전역 캐시(캘린더 쿼리 생략) → 일정선택 페이지 로딩 가속
  var names = a.consult ? coupleNames(a.consult) : (a.cust ? customerNames(a.cust) : '');
  var _hRec = a.cust ? _parseJsonSafe(a.cust.get('동의기록')).가예약 : null;   // [임시고정 연동] 재선택 방향 제한용
  var _dep = _consultDeposit(a.consult, a.cust);   // [RESCHED_NOW]
  if (_rbA) { if (_rbA.kind !== 'use') _dep = { paid: false, card: false }; }   // [REBOOK_SESSION_1130] submitSchedule 의 _dep.paid 와 같은 판정
  return { ok: true, avail: data.avail, full: data.full,
    currentDate: (a.consult && !_rbA) ? _padYmd(a.consult.get('선택날짜')) : '',
    /* [RESCHED_NOW 2026-10-09 점검 D-3] 마이페이지 «시간 변경»으로 온 분 — 지금 잡힌 시간 · 상태 · 이미 낸 예약금(입금 확인 또는 카드 승인)을 화면에 알려 준다.
       화면은 이 값으로 «지금 잡힌 시간» 한 줄을 보이고, 낸 예약금이면 예약금 · 계좌 · 입금자명 · 카드 칸을 걷는다(옛 서버는 값이 없어 종전 그대로) */
    currentTime: (a.consult && !_rbA) ? _hhmmOf_(a.consult.get('선택시간')) : '',
    currentStatus: (a.consult && !_rbA) ? _consultStatusOf_(a.consult) : '',   // [REBOOK_SESSION_1130] 다시 예약은 «처음 고르기» 화면
    rebook: !!_rbA,   // ★[REBOOK_DONE_WORDS 2026-12-04 J-1129-174] 다시 예약이면 완료 창이 «시간 변경» 대신 «다시 예약» 말로(schedule.html)
    depositPaid: _dep.paid, depositCard: _dep.card,
    holdActive: !!(_hRec && (_hRec.status === '요청' || _hRec.status === '승인')),
    slotsWeekday: CONFIG.SLOTS_WEEKDAY, slotsWeekend: CONFIG.SLOTS_WEEKEND, duration: CONFIG.SLOT_DURATION_MIN,
    names: names, depositStr: formatWon(CONFIG.DEPOSIT),
    account: (CONFIG.ACCOUNT && String(CONFIG.ACCOUNT).charAt(0) !== '[') ? CONFIG.ACCOUNT : '',
    holder: (CONFIG.ACCOUNT_HOLDER && String(CONFIG.ACCOUNT_HOLDER).charAt(0) !== '[') ? CONFIG.ACCOUNT_HOLDER : '',
    kakao: (CONFIG.KAKAO_URL && String(CONFIG.KAKAO_URL).charAt(0) !== '[') ? CONFIG.KAKAO_URL : '' };
}

// submitSchedule — 세션→상담토큰 변환 후 기존 함수 호출(재사용)
function handleSubmitSchedule(body) { _gsr_();
  var a = _sessionToConsult(body && body.token);
  if (!a.ok) return { ok: false, reason: a.reason, error: a.error };
  if (!a.consult) return { ok: false, error: '상담 신청 정보를 찾을 수 없습니다.' };
  // [취소 동기화] 페이지를 열어둔 사이 취소된 경우 — 제출 시점에도 차단(프런트가 cancelled로 마이페이지 전환)
  var _bst2 = String(a.consult.get('상태') || '').trim();
  var _cst2 = a.cust ? String(a.cust.get('현재단계') || '').trim() : '';
  var _rbS = (_bst2 === ST.CANCELLED && typeof _rebookOk_ === 'function' && _rebookOk_(a.code));   // [REBOOK_SESSION_1130] 허용된 취소는 submitSchedule 이 예약금 판정 · 반영까지 한다
  if (!_rbS && (_bst2 === ST.CANCELLED || STAGE_EXCEPTIONS.indexOf(_cst2) !== -1)) {
    return { ok: false, cancelled: true, error: '취소된 예약이라 일정을 선택할 수 없어요.' };
  }
  var consultToken = String(a.consult.get('토큰') || '');
  return submitSchedule(consultToken, body.dateKey, body.time, body.flex || [], body.etc || '', body.hold || null, body.cashReceipt, body.payer, body.payBy, true);   // [DEPOSIT_CARD] payBy='card' — 카드로 낼 신청 · [SCHED_SESSION_NO_EXPIRE] 로그인 길(7일 링크 기한 없음)
}

// cancelReservation — 상담/촬영 취소(환불 없음: 입금 전). 확정상태면 24h 기한 KST 재확인.
/* [SCALE_LOCK 판단 2026-08-15] 취소 두 경로(cancelReservation·emailCancel)에는 일부러 전역 잠금을 안 건다.
   본문 한가운데가 캘린더 삭제·메일 발송(느린 외부 I/O)이라, 잠그면 그 몇 초 동안
   **다른 모든 고객의 저장이 줄을 선다** — 이 저장소가 _notifyQ 로 일부러 피해 온 반패턴이다.
   이중 취소는 status===취소 멱등 가드가 이미 받치고, 관리자와의 경합은 사람 속도라 실충돌이 없다.
   잠그려면 actCancel 의 I/O 를 큐로 빼는 리팩터가 먼저다 — 그 전엔 잠금이 개악이다. */
function handleCancelReservation(body) { _gsr_();
  var a = _sessionToConsult(body && body.token);
  if (!a.ok) return { ok: false, reason: a.reason, error: a.error };
  if (!a.consult) return { ok: false, error: '예약 정보를 찾을 수 없습니다.' };
  var sheet = getSheet(); var colOf = buildHeaderIndex(sheet);
  var r = row(sheet, colOf, a.consult.num);
  var status = String(r.get('상태') || '').trim();
  if (status === ST.CANCELLED) return { ok: true };  // 멱등
  if (LOCKED_STATES.indexOf(status) !== -1 && !withinCancelDeadline(r.get('선택날짜'), r.get('선택시간'))) {
    return { ok: false, error: '상담 ' + deadlineLabel() + ' 전까지만 취소할 수 있습니다. 카카오톡으로 문의해 주세요.' };
  }
  var acct = String((body && body.acct) || '').trim();
  var dateKey = r.get('선택날짜'), time = r.get('선택시간');
  // [DEPOSIT_CARD] 예약금을 카드로 받았으면 계좌 없이도 운영자에게 «카드 결제 취소» 요청 메일이 가야 한다(메일이 카드/계좌를 스스로 가른다)
  var _cardDep = (String(r.get('입금확인') || '').trim() === '확인') && !!_depositCardOf(String(r.get('개인코드') || '').trim());
  if (acct) writeCell(sheet, colOf, r.num, '환불계좌', acct);   // 환불 계좌 기록(취소 처리 전)
  actCancel(sheet, colOf, r);  // 캘린더 삭제 + 상태='취소' + 고객 취소메일 + setCustomerStage + 가예약 해제(공통)
  if (acct || _cardDep) {      // 운영자에게 환불 요청(계좌 송금 · 또는 카드 결제 취소)
    try { sendRefundRequestEmail(r, dateKey, time, acct); }
    catch (e) { notifyStudio('[상담] ⚠️오류 · 환불요청 메일 실패', coupleNames(r) + ' · ' + e.message); }
  }
  return { ok: true };
}

// acceptProposal — 변경제안 수락 → 확정(재사용). 반환 HTML(infoPage)은 버리고 JSON만 응답.
function handleAcceptProposal(body) { _gsr_();
  var a = _sessionToConsult(body && body.token);
  if (!a.ok) return { ok: false, reason: a.reason, error: a.error };
  if (!a.consult) return { ok: false, error: '예약 정보를 찾을 수 없습니다.' };
  var sheet = getSheet(); var colOf = buildHeaderIndex(sheet);
  var r = row(sheet, colOf, a.consult.num);
  _LAST_INFO = null;
  actAccept(sheet, colOf, r);  // 변경제안→확정 + 캘린더 sync + (토글)메일 [+ setCustomerStage: 작업3]
  if (_LAST_INFO && _LAST_INFO.ok === false && /^이미 취소된 예약/.test(String(_LAST_INFO.title || ''))) return { ok: false, error: '이미 취소된 예약입니다 · 다시 예약을 원하시면 새로 신청해 주세요' };   // [CANCEL_SAME_WORDS 라운드 8] 마이페이지는 짧게(이름 · 날짜는 화면에 이미 있다)
  if (_LAST_INFO && _LAST_INFO.ok === false) { var _at = _infoText_(_LAST_INFO), _am = /\(코드 ([A-Z]\d)/.exec(_at); return _am ? { ok: false, error: _at, ecode: _am[1] } : { ok: false, error: _at }; }   // [ACCEPT_RESULT] 몰림 · 마감 · 처리할 제안 없음은 실패로 · 기록 코드 = 고객이 보는 코드
  return { ok: true };
}

function doPost(e) { _SRV = true; _IN_POST = true; /* [GSR_GATE 2026-10-09] 입구 · 서버 길 표를 켠다(관리자 권한 아님) · 안쪽 운영 함수는 첫 줄 _gsr_() · [ENTRY_ARGS_SRV] 서버 쪽 인자는 이 길에서만 */
  /* [DEPLOY_STAMP] 배포된 코드가 «자기 지문»을 남긴다 — deployCheck 가 저장된 코드와 대조해
     «새 버전으로 재배포했는지»를 말해 준다. 실패해도 고객 요청은 그대로 간다(안이 전부 try). */
  try { if (typeof deployStamp === 'function') deployStamp(); } catch (_ds) {}
  try {
    var raw = {};
    /* [POST_SAFE_JSON 2026-10-09 라운드 3] 밖에서 온 JSON 의 객체는 «toString · valueOf» 칸을 지우고 받는다 — 받은 값은 어디서 글자로 바꿔도 던지지 않는다. */
    try { raw = JSON.parse((e && e.postData && e.postData.contents) || '{}', function (k, v) { if (v && typeof v === 'object' && !Array.isArray(v)) { if (Object.prototype.hasOwnProperty.call(v, 'toString')) delete v.toString; if (Object.prototype.hasOwnProperty.call(v, 'valueOf')) delete v.valueOf; } return v; }); } catch (_) { raw = {}; }
    // 솔라피 전달결과 리포트(배열, 또는 messageId/statusCode 형태이며 action 없음) → 전달 실패 시 고객 이메일(95_notify)
    if ((Array.isArray(raw) && raw.length) || (raw && (raw.messageId || raw.statusCode) && !raw.action)) {
      return jsonOut(typeof handleSolapiReport === 'function' ? handleSolapiReport(raw) : { ok: false, error: 'no handler' });
    }
    var body = Array.isArray(raw) ? {} : raw;
    var action = String((body && body.action) || '').trim();
    __ERR_ON = true; __ERR_ACT = action; __ERR_TOK = String((body && body.token) || '');   __ERR_PROBE = !!(body && body.probe === 'quiet');   // [ERR_PROBE_QUIET 2026-12-13 CEO 17:48] 우리 확인 · 시험은 probe:'quiet' — 오류기록엔 «시험»으로 남고 관리자 메일 하루 한 통 칸을 쓰지 않는다   // [ERR_CODE_GAS] jsonOut 이 실패 응답에 코드를 붙일 때 쓴다 · 토큰은 기록하지 않는다(개인코드를 찾는 데만)
    switch (action) {
      // ── 통합 플랫폼 ──
      case 'signup':     return jsonOut(handleSignup(body));
      case 'login':      return jsonOut(handleLogin(body));
      case 'autologin':  return jsonOut(handleAutologin(body));
      case 'verify':     return jsonOut(handleVerify(body));
      case 'getMyState': return jsonOut(handleGetMyState(body));
      case 'findCode':   return jsonOut(handleFindCode(body));
      case 'resetPw':    return jsonOut(handleResetPw(body));
      case 'doResetPw':  return jsonOut(handleDoResetPw(body));
      // ── P1.5 일정(상담/촬영) — 세션→상담토큰 어댑터 경유 ──
      case 'getAvailability':   return jsonOut(handleGetAvailability(body));
      case 'submitSchedule':    return jsonOut(handleSubmitSchedule(body));
      case 'cancelReservation': return jsonOut(handleCancelReservation(body));
      case 'emailCancelInfo':   return jsonOut(handleEmailCancelInfo(body));
      case 'emailCancel':       return jsonOut(handleEmailCancel(body));
      case 'acceptProposal':    return jsonOut(handleAcceptProposal(body));
      case 'saveDressPick':     return jsonOut(handleSaveDressPick(body));   // [DRESS_PICK] 시착 준비 «입어 볼 두 벌»(세션 인증 · 상담 확정 뒤 · 상담일 −2일까지)
      case 'saveConsultPrep':   return jsonOut(handleSaveConsultPrep(body));   // [CONSULT_PREP_1205] 상담 준비 카드(분위기 · 중요하게 생각하는 것 · 참고 링크 · 세션)
      case 'saveReferral':      return jsonOut(handleSaveReferral(body));      // [REFERRAL_TAP_1205] 신청 완료 화면 «알게 된 경로» 한 번 누르기(개인코드 · 신청 1시간 안 · 비었을 때만)
      // ── 02 여정(계약·입금) — 세션→Customers ──
      case 'weddingAvailability': return jsonOut(handleWeddingAvailability(body));
      case 'changeWeddingHold':   return jsonOut(handleChangeWeddingHold(body));
      case 'cancelWeddingHold':   return jsonOut(handleCancelWeddingHold(body));
      case 'quoteWeddingChange':   return jsonOut(handleQuoteWeddingChange(body));   // [02-9] 예식일 변경(계약 후 셀프)
      case 'requestWeddingChange': return jsonOut(handleRequestWeddingChange(body));
      case 'cancelWeddingChange':  return jsonOut(handleCancelWeddingChange(body));
      case 'requestContract':    return jsonOut(handleRequestContract(body));
      case 'requestContractResend': return jsonOut(handleRequestContractResend(body));
      case 'signFittingConsent': return jsonOut(handleSignFittingConsent(body));
      case 'signContract':       return jsonOut(handleSignContract(body));
      case 'getSignature':       return jsonOut(handleGetSignature(body));
      case 'paymentSignal':      return jsonOut(handlePaymentSignal(body));
      case 'midSignal':          return jsonOut(handleMidSignal(body));
      case 'balanceSignal':      return jsonOut(handleBalanceSignal(body));
      case 'cardConfirm':        return jsonOut(handleCardConfirm(body));    // 98 · 카드결제 승인(토스) — 기능 플래그 OFF면 자동 차단
      case 'cardPayConfig':      return jsonOut(handleCardPayConfig(body));  // 98 · 카드결제 설정 조회(플래그 OFF면 enabled:false)
      case 'saveCashReceipt':    return jsonOut(handleSaveCashReceipt(body));
      case 'rebookPick':         return jsonOut(handleRebookPick(body));   // [REBOOK_1130] 다시 예약 전 예약금 고르기
      case 'savePubConsent':     return jsonOut(handleSavePubConsent(body));   // [PUBCONSENT_1129] 사진 공개 동의
      case 'submitResultSelection': return jsonOut(handleSubmitResultSelection(body));
      case 'getResultGallery': return jsonOut(handleGetResultGallery(body));   // MPD3_GAL B안 썸네일 갤러리(80_production)
      case 'requestExtraRetouch':   return jsonOut(handleRequestExtraRetouch(body));
      case 'extraRetouchSignal':    return jsonOut(handleExtraRetouchSignal(body));
      case 'confirmRetouch':        return jsonOut(handleConfirmRetouch(body));
      case 'requestRevision':       return jsonOut(handleRequestRevision(body));   // [REVISION_LOOP] 무료 재보정 수정 요청(80_production)
      case 'submitSurvey':          return jsonOut(handleSubmitSurvey(body));
      case 'saveProductionBase': return jsonOut(handleSaveProductionBase(body));
      case 'saveProductionTrack':return jsonOut(handleSaveProductionTrack(body));
      case 'seatView':           return jsonOut(handleSeatView(body));   // 좌석 배치도 공개 조회(무인증·토큰) — seat.html
      case 'guideView':          return jsonOut(handleGuideView(body));  // 하객 안내 허브 공개 조회(무인증·토큰) — guide.html
      case 'mcScriptLink':       return jsonOut(handleMcScriptLink(body));   // [MC_FRIEND_1205] 지인 사회자 대본 링크 받기(로그인 토큰 · 그 부부 것만) — 80_production
      case 'mcScriptView':       return jsonOut(handleMcScriptView(body));   // [MC_FRIEND_1205] 지인 사회자 대본 보기(무인증 · 서명 열쇠 · 예식 + 30일 닫힘) — mc-script.html
      case 'ritualFile':         return jsonOut(handleRitualFile(body));  // [RITUAL_FILE 2026-09-27] 식순 빌더 두 분 목소리 녹음 올리기(로그인 토큰) — 80_production
      case 'ritualFileGet':      return jsonOut(handleRitualFileGet(body));  // [REC_UPLOAD 2026-09-27] 올린 두 분 녹음을 두 분 계정으로만 다시 받기(공개 주소 없음) — 80_production
      case 'ritualFilePurgeMine': return jsonOut(handleRitualFilePurgeMine(body));  // [VOICE_KEEP 2026-09-28] 두 분이 먼저 «목소리 파일 모두 지우기» — 80_production
      case 'ritualFileDel':      return jsonOut(handleRitualFileDel(body));  // [REC_UPLOAD] 두 분이 먼저 지우기(휴지통) — 80_production
      case 'voiceClone':         return jsonOut(handleVoiceClone(body));  // [VOICE_CLONE 2026-09-27] AI 두 분 목소리 · 연습 읽기(스위치 VOICE_CLONE_ENABLED · PRACTICE_TTS_ENABLED 가 켜져야) — 80_production
      case 'guestPhoto':         return jsonOut(handleGuestPhoto(body));  // [GUEST_PHOTO_IN] 하객 사진 업로드 1건(무인증·토큰) — guide.html · 80_production
      case 'snapRefUpload':      return jsonOut(handleSnapRefUpload(body));   // [SNAP_PICK_V2] 스냅 기획 «찾던 그림» 올리기(세션 인증) — mypage · 80_production
      case 'snapThumbs':         return jsonOut(handleSnapThumbs(body));      // [SNAP_PICK_V2] 올린 그림의 작은 그림(세션 인증 · 이 고객 것만)
      case 'snapWithdraw':       return jsonOut(handleSnapWithdraw(body));    // [SNAP_CONSENT] «스냅 기획 지우기» — 기획 · 올린 사진 · 동의 기록을 지운다(세션 인증 · 이 고객 것만)
      case 'snapBrief':          return jsonOut(handleSnapBrief(body));       // [SNAP_BRIEF] 촬영 브리프(무인증 · 추측 불가 주소 · 촬영 7일 뒤 만료) — brief.html
      case 'snapBriefImg':       return jsonOut(handleSnapBriefImg(body));    // [SNAP_BRIEF] 브리프의 올린 사진 1장(그 기획에 실린 것만)
      case 'pvSave':             return jsonOut(handlePvSave(body));          // [PV_CAT_1031] 마이페이지 «식전 영상» 저장 · 보내기 · 확정(세션 인증) — 89_prevideo
      case 'pvCpnReq':           return jsonOut(handlePvCpnReq(body));        // [FM_COUPON_1116] 협력사 쿠폰 요청(세션 · 한 시간 상한) — 89_prevideo
      case 'pvCpnCancel':        return jsonOut(handlePvCpnCancel(body));     // [FM_COUPON_1116] 협력사 쿠폰 요청 취소 · 발급 뒤 취소(관리자 회수) — 89_prevideo
      case 'pvPhoto':            return jsonOut(handlePvPhoto(body));         // [PV_CAT_1031] 식전 영상 사진 1장 올리기(세션 인증 · 동의 · 칸별 장수) — 89_prevideo
      case 'pvThumbs':           return jsonOut(handlePvThumbs(body));        // [PV_CAT_1031] 올린 사진의 작은 그림(세션 인증 · 이 고객 것만) — 89_prevideo

      case 'saveRefundAccount':  return jsonOut(handleSaveRefundAccount(body));   // [환불 안전망] 종료 고객 환불 계좌 셀프 제출
      // ── 97 · AI 상담 인계·가용성 (Vercel /api/handoff·/api/schedule-advisor → 이 웹앱) ──
      case 'aiHandoff':          return jsonOut(handleAiHandoff(body));
      case 'aiAvailability':     return jsonOut(handleAiAvailability(body));   // 97 · 스케줄 AI 서버측 점유 맵(가예약 포함 · _weddingOccupancy 기준)
      case 'advisorLog':         return jsonOut(handleAdvisorLog(body));    // AI 상담사 질문 로그(익명·마스킹) — KB 개선 근거
      case 'awDemandLog':        return jsonOut(handleAwDemandLog(body));   // 애프터웨딩 수요 로그(익명·니즈/인원/필터) — 검증·보강 우선순위 근거
      case 'aiCostLog':          return jsonOut(handleAiCostLog(body, true));     // 96 · AI 토큰 비용 로그(접점별) — 관리자 24시간 집계 근거 · [AICOST_POST_ONLY] 공유키는 밖에서 온 기록에만 본다(GAS 안의 목소리 기록은 키 없이)
      case 'aiKbNotes':          return jsonOut(handleAiKbNotes(body));     // 96 · AI 교육(운영자 보충지식) 조회 — 챗봇이 접점별로 가져감
      case 'aiFacts':            return jsonOut(handleAiFacts(body));       // 96 · 핵심정보 단일 진실원 조회 — 챗봇이 최신·최우선 사실로 주입
      case 'aiSafetyAlert':      return jsonOut(handleAiSafetyAlert(body)); // 96 · GitHub Actions 안전 백업 점검 실패 알림(시크릿 보호)
      case 'leadCapture':        return jsonOut(handleLeadCapture(body));
      case 'openNotice':         return jsonOut(handleOpenNotice(body));   // [OPEN_NOTICE_1129] 오픈 소식 받기(Vercel /api/open-notice · 공유키 · 기본 꺼짐)   // 문의 리드(글 회신) — 동의 후 이름·연락처 적재 + 관리자 SMS
      case 'leadClick':          return jsonOut(handleLeadClick(body));     // 카톡 상담 연결 집계(개인정보 없음 · 영업 전환 신호)
      case 'saveInvitationDraft':return jsonOut(handleSaveInvitationDraft(body));
      case 'saveInvitationPreview':return jsonOut(saveInvitationPreview(body));
      case 'publishInvitation':  return jsonOut(handlePublishInvitation(body));
      case 'setDigitalOn':       return jsonOut(handleSetDigitalOn(body));   // [DIGITAL_ON_SET_1205] 디지털 참석 켜기 · 끄기(85_invitation)
      case 'saveFit':            return jsonOut(handleSaveFit(body));   // [FIT_1205] 우리 예식 맞추기 저장(80_production · 스위치 FIT_ON 꺼짐 = S3)
      // [LETTER_MERGED] 라이브 하객 편지(87_letter). ★live.html 이 action 을 꼭 붙인다 — 없으면 아래 case '' 가 상담 신청으로 받는다.
      case 'guestLetter':        return jsonOut(ltGuestLetter(body));
      // ── ⑧ 관리자 (momentedit.kr/admin → fetch). 인증=토큰. adminCall이 게이트웨이 ──
      case 'adminLogin':  return jsonOut(adminLogin(body.id, body.pw));
      case 'adminLogout': return jsonOut(adminLogout(body.token));
      case 'adminCall':   return jsonOut(adminCall(body.token, body.fn, body.args));
      // ── 옛 상담 신청 (action 없음) — [APPLY_A_RETIRE 2026-10-09] 받지 않는다 · 신청은 inquiry.html(signup) ──
      case '':
        return jsonOut({ ok: false, ecode: 'B0', moved: APPLY_URL, error: APPLY_MOVED + ' · ' + APPLY_URL });
      case '__stamp_ping':   // [STAMP_PING_QUIET_1130] 배포 확인(4-1)이 /exec 에 보내는 빈 요청 — 지문은 위 deployStamp() 가 이미 남겼다 · 오류 메일(X3)로 가지 않게 조용히 ok · 아무것도 바꾸지 않는다
        return jsonOut({ ok: true });
      default:   // [ERR_CODE_GAS] 화면에 새 동작이 있는데 GAS 를 새로 배포하지 않았을 때 — 설정 · 배포(3) · 관리자 메일
        return jsonOut({ ok: false, ecode: (typeof _errArea === 'function' ? _errArea(action) : 'X') + '3', _why: '알 수 없는 동작 ' + action.slice(0, 40) + ' · GAS 새 배포 확인', error: '지금은 처리할 수 없어요 · 잠시 뒤 다시 눌러 주세요' });   // [UNKNOWN_ACT_DOT 2026-10-08] 한 줄 말투(가운데 마침표가 카드에서 두 줄을 만들었다)
    }
  } catch (err) {
    try { Logger.log('doPost 오류: ' + (err && err.stack || err && err.message || err)); } catch (_) {}
    // 의도적 사용자 안내(짧은 한글 문장)만 그대로 노출 → 만료·24h·정책·'로그인이 필요' 등이 제네릭에 묻히지 않게.
    // 내부 JS 예외(영문·스택·코드기호)는 제네릭으로 차단(원문 비노출·정보노출 방지).
    var _em = String((err && err.message) || '');
    /* [ERR_CODE_GAS] 관리자용 설정 안내(«시트 없음: … setupCustomers()를 먼저 실행하세요.»)가 고객 화면에 새던 것도 막는다 — «()» · «실행하세요» · «시트 없음» */
    var _intended = !!(_em && _em.length <= 140 && /[가-힣]/.test(_em)
      && !/[<>{}]|https?:|Error:|Exception|undefined|null|cannot |TypeError|ReferenceError| at |\(\)|실행하세요|시트 없음/i.test(_em));
    /* [EXC_SHORT_WORD 2026-10-08 점검] 예상 못 한 오류의 고객 글을 짧게 — 화면들이 옛 글 «요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.»를
       이 말로 바꿔 보여 주고 있었는데 코드 앞 마침표를 걷자(ERR_NO_DOT) 그 대조가 빗나가 긴 글이 390px 에서 두 줄로 갈렸다. 원천에서 같은 말로 */
    var _userMsg = _intended ? _em : '서버에서 오류가 났어요 · 다시 해 주세요';
    /* ★[ADMIN_EXC_WHY 2026-10-08 점검] 관리자 동작(adminCall · 인증 통과)의 예외는 원문 160자를 관리자 화면에 — 종전엔 «요청을 처리하지 못했어요»만 떠
       할당량 · 시간 초과 · 데이터 한 줄의 TypeError 를 GAS 실행 기록에서만 볼 수 있었다. 고객 화면 길은 그대로(원문 비노출) */
    if (!_intended && __ERR_ACT === 'adminCall' && typeof _CURRENT_ADMIN !== 'undefined' && _CURRENT_ADMIN) _userMsg = '서버에서 오류가 났어요 · ' + _em.replace(/\s+/g, ' ').slice(0, 160);
    var _out = { ok: false, error: _userMsg };
    __ERR_ON = true;
    if (!_intended) {   // [ERR_CODE_GAS] 예상 못 한 오류 = 9(«… is not defined/function» 은 붙여넣기 · 배포 누락 = 3) · 사고번호로 오류기록의 그 줄을 찾는다
      try { _out.eid = (typeof _errId === 'function') ? _errId() : ''; _out.ecode = ((typeof _errArea === 'function') ? _errArea(__ERR_ACT) : 'X') + (_cfgErr_(err) ? 3 : 9); _out._why = String((err && err.stack) || _em).replace(/\s+/g, ' ').slice(0, 200); } catch (_e2) {}
    }
    return jsonOut(_out);
  }
}
/* ★★[ERR_CODE_GAS 2026-10-07 사장님 «스크린샷이나 고객이 알려 주는 오류 코드로 관리자가 어떤 문제인지 알 수 있게 · 전부 개선»]
   doPost 가 동작 이름을 쥐고(__ERR_ON) 실패 응답(ok:false)을 내보내기 직전 _errStamp(95_notify)가 코드를 붙이고 «오류기록» 시트에 남긴다.
   ★변수는 이 파일에 둔다 — 95_notify 를 아직 안 붙여넣은 판에서도 doGet 의 jsonOut 이 ReferenceError 로 죽지 않게(typeof 로 함수만 확인한다) */
var __ERR_ON = false, __ERR_ACT = '', __ERR_TOK = '';
var __ERR_PROBE = false;   // [ERR_PROBE_QUIET 2026-12-13] 우리 확인 · 시험 표시(doPost 가 body.probe === 'quiet' 일 때 켬)
function jsonOut(obj) { _gsr_();
  if (__ERR_ON && obj && obj.ok === false && typeof _errStamp === 'function') { try { obj = _errStamp(obj) || obj; } catch (_es) {} }   // [ERR_CODE_GAS]
  if (obj && obj._why !== undefined) delete obj._why;   // 내부 까닭은 고객에게 안 나간다(95_notify 를 안 붙인 판에서도)
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ============================ AI 상담사 질문 로그 ============================
// 메인홈 위젯이 자유질문을 보낼 때마다 질문만 익명 적재(답변·IP 미저장) — 자주 묻는 것을 보고 KB·FAQ를 보강하는 근거.
// 개인정보 방어: 전화·이메일·긴 숫자열 마스킹 후 저장, 300자 컷, 90일 후 자동 정리(purgeAdvisorLog · 주간 트리거).
function _maskPII(s) { _gsr_();
  var _mk = '[PHONE_AUTOFILL_82]';   // «+82 10-0000-0001» · «82-10-…» 는 아래 01x 규칙에 안 걸려 그대로 저장됐다 — 국가번호 꼴을 먼저 가린다
  return String(s || '')
    .replace(/(?:\+\s*|00\s*)?82[\s.\-]*(?:\(0\)[\s.\-]*)?0?1[016789][\s.\-]?\d{3,4}[\s.\-]?\d{4}/g, '+82 1*-****-****')
    .replace(/01[016789][\s.\-]?\d{3,4}[\s.\-]?\d{4}/g, '01*-****-****')   // 구분자 공백·점·하이픈 모두(010.1234.5678 포함)
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '***@***')
    .replace(/\d{6,}/g, function (m) { return m.slice(0, 2) + '****'; });
}
function handleAdvisorLog(body) { _gsr_();
  try {
    var q = String((body && body.q) || '').trim().slice(0, 300);
    if (!q) return { ok: true };
    var sh = SpreadsheetApp.getActive().getSheetByName('상담사질문로그');
    if (!sh) { sh = SpreadsheetApp.getActive().insertSheet('상담사질문로그'); sh.appendRow(['시각', '질문(마스킹)', '상담연결', '구분', '접점', '테스트']); }
    if (sh.getLastRow() > 5000) return { ok: true };   // 폭주 가드 — 시트 무한 증식 방지(정리 전 상한)
    var esc = (body && body.escalate) ? 'Y' : '';
    var flag = String((body && body.flag) || (esc ? '막힘' : '정상')).slice(0, 6);   // 정상·애매·막힘 (애매=AI가 답했지만 자신 없음)
    var surface = String((body && body.surface) || '').slice(0, 8);
    var isTest = (body && body.isTest) ? 'Y' : '';   // [AI_TEST_TAG] 테스트 호출도 적재·태그 — 집계(aiQuestionLog·aiQuestionReport)는 제외
    _lockedAppend(sh, [fmtKST(new Date()), _deFormula(_maskPII(q)), esc, _deFormula(flag), _deFormula(surface), isTest]);
  } catch (e) { try { Logger.log('advisorLog 실패: ' + (e && e.message)); } catch (_) {} }
  return { ok: true };
}

// [문의 리드 — 글로 답변] 챗봇에서 고객이 동의 후 남긴 이름·연락처(문자/이메일)를 적재 + 관리자 즉시 SMS. 전화 아님(선택 채널로 글 회신).
//   시트 '문의리드' [시각, 이름, 연락처, 방법, 접점, 맥락(마스킹), 동의, 상태, 처리일시] · 1년 경과 자동 정리(purgeLeads).
function handleLeadCapture(body) { _gsr_();
  try {
    // 무단 호출 차단 — Vercel /api/lead 만이 아는 공유키 확인(aiHandoff와 동일 키 재사용).
    //   ScriptProperty 'AI_HANDOFF_SECRET' 가 설정돼 있으면 반드시 일치해야 접수(미설정 시 하위호환으로 통과).
    var _leadSecret = '';
    try { _leadSecret = PropertiesService.getScriptProperties().getProperty('AI_HANDOFF_SECRET') || ''; } catch (e) {}
    if (_leadSecret && String((body && body.secret) || '').slice(0, 80) !== _leadSecret) return { ok: false, error: 'unauthorized' };
    var name = String((body && body.name) || '').replace(/[\r\n\t]/g, ' ').trim().slice(0, 40);
    var channel = String((body && body.channel) || '문자').trim();
    if (channel !== '이메일') channel = '문자';
    var contact = String((body && body.contact) || (body && body.phone) || '').replace(/[\r\n\t]/g, ' ').trim().slice(0, 60);
    var valid = (channel === '이메일') ? /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact) : (contact.replace(/[^0-9]/g, '').length >= 9);
    if (!name || !valid) return { ok: false, error: '이름과 ' + (channel === '이메일' ? '이메일' : '휴대폰 번호') + '을(를) 정확히 입력해 주세요.' };
    if (!(body && body.consent)) return { ok: false, error: '개인정보 수집·이용 동의가 필요해요.' };
    var surface = String((body && body.surface) || '메인').slice(0, 10);
    var ctx = _maskPII(String((body && body.context) || '')).slice(0, 200);
    var sh = SpreadsheetApp.getActive().getSheetByName('문의리드');
    if (!sh) { sh = SpreadsheetApp.getActive().insertSheet('문의리드'); sh.appendRow(['시각', '이름', '연락처', '방법', '접점', '맥락', '동의', '상태', '처리일시']); }
    if (sh.getLastRow() > 5000) return { ok: true };
    _lockedAppend(sh, [fmtKST(new Date()), _deFormula(name), _deFormula(contact), channel, _deFormula(surface), _deFormula(ctx), '동의', '신규', '']);
    try { if (typeof aiAlertAdmin === 'function') aiAlertAdmin('📨 새 문의(' + channel + '로 회신): ' + name + ' ' + contact + ' [' + surface + '] ' + ctx.slice(0, 40)); } catch (e) {}
    // 고객 접수 확인 문자(거래성 안내 · 전화 아님). ScriptProperty 'LEAD_CONFIRM_SMS'='N'이면 끔.
    try {
      var confOff = PropertiesService.getScriptProperties().getProperty('LEAD_CONFIRM_SMS') === 'N';
      if (!confOff && channel === '문자' && typeof _nfProps_ === 'function' && typeof _solapiSend === 'function') {
        var cfg2 = _nfProps_();
        if (cfg2 && cfg2.key && cfg2.secret && cfg2.sender) {
          _solapiSend(cfg2, { to: contact.replace(/[^0-9]/g, ''), from: cfg2.sender, text: '[모먼트에디트] 상담 신청이 접수됐어요. 확인 후 카카오톡·문자로 답해드릴게요. 감사합니다.' });
        }
      }
    } catch (e) {}
    return { ok: true };
  } catch (e) { return { ok: false, error: (e && e.message) || String(e) }; }
}
// ★★[OPEN_NOTICE_1129 2026-11-29 부장 지시 J-1129-49 · 2-0 마케팅] 오픈 소식 받기(관심 등록) — 이메일 하나 · 동의 한 줄 · 유입 꼬리표만.
//   스위치: 스크립트 속성 OPEN_NOTICE_ON = 'true' 일 때만 받는다(기본 꺼짐 · 화면 스위치도 따로 꺼짐) · 켜기 전에 처리방침에 수집 항목 · 보관 기간을 먼저 적는다.
//   [OPEN_NOTICE_1129] Vercel /api/open-notice 만 부른다(공유키 AI_HANDOFF_SECRET · AICOST_SECRET 과 같은 방식) · 같은 이메일 한 시간 3번 · 전체 한 시간 200번 · 같은 이메일은 한 줄만.
function handleOpenNotice(body) { _gsr_();
  try {
    var P0 = PropertiesService.getScriptProperties();
    var sec = ''; try { sec = P0.getProperty('AI_HANDOFF_SECRET') || ''; } catch (e) {}
    if (sec && String((body && body.secret) || '').slice(0, 80) !== sec) return { ok: false, error: 'unauthorized' };
    if (String(P0.getProperty('OPEN_NOTICE_ON') || '') !== 'true') return { ok: false, error: '지금은 오픈 소식 신청을 받지 않아요.', ecode: 'B3' };   // [OPEN_NOTICE_1129] 꺼짐
    if (String((body && body.hp) || '').trim()) return { ok: true };   // 허니팟 — 봇은 조용히 성공인 척
    var email = String((body && body.email) || '').replace(/[\r\n\t]/g, ' ').trim().toLowerCase().slice(0, 80);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: '이메일 주소를 다시 확인해 주세요.' };
    if (!(body && body.consent === true)) return { ok: false, error: '오픈 소식을 받으려면 동의가 필요해요.' };
    var utm = String((body && body.utm) || '').toLowerCase().replace(/[^a-z0-9_.\- \/]/g, '').replace(/\s+/g, ' ').trim().slice(0, 130);   // [UTM_KEEP_1129] 같은 거름
    var cache = CacheService.getScriptCache(), hr = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMddHH');
    var kAll = 'ON_ALL_' + hr, kMe = 'ON_ME_' + _shortHash(email) + '_' + hr;
    var nAll = +(cache.get(kAll) || 0), nMe = +(cache.get(kMe) || 0);
    if (nAll >= 200 || nMe >= 3) return { ok: false, error: '요청이 몰렸어요 · 잠시 뒤 다시 해 주세요', ecode: 'B1' };
    cache.put(kAll, String(nAll + 1), 3700); cache.put(kMe, String(nMe + 1), 3700);
    var sh = _onSheet_();
    if (sh.getLastRow() > 5000) return { ok: true };
    if (sh.getLastRow() >= 2) {
      var em = sh.getRange(2, 2, sh.getLastRow() - 1, 1).getValues();
      for (var i = 0; i < em.length; i++) if (String(em[i][0]).trim().toLowerCase() === email) return { ok: true, already: true };   // 같은 이메일은 한 줄만
    }
    var id = makeToken().slice(0, 16), when = fmtKST(new Date());   // [J-1129-54] 번호 = 수신 거부 링크의 열쇠(서명과 함께)
    _lockedAppend(sh, [when, _deFormula(email), _deFormula(utm), '동의', '대기', id]);
    try { _onConfirmMail_(email, id, when); } catch (eM) { Logger.log('openNotice 확인 메일 실패 · ' + String((eM && eM.message) || eM).slice(0, 120)); }   // 실패해도 신청은 남는다
    return { ok: true };
  } catch (e) { return { ok: false, error: (e && e.message) || String(e) }; }
}
/* ★★[OPEN_NOTICE_MAIL_1129 · J-1129-54 2026-11-29 3-0 검토 docs #174] 오픈 소식 — 확인 메일 · 오픈 소식 메일 · 수신 거부 · 1년 파기.
   - 확인 메일(신청 즉시): 광고 아님 → 제목에 «(광고)» 없음 · 보낸 곳 · 수신 동의 일시 · 거두기 링크 · 보관 한 줄(정보통신망법 «동의 처리 결과 통지» 겸함)
   - 오픈 소식 메일(한 번): 제목 맨 앞 «(광고)» · 끝에 보낸 곳 이름 · 주소 · 연락처 · 수신 거부 링크 · 보낸 뒤 이메일 · 꼬리표 지움
   - 수신 거부 링크: 열면 확인 화면만([MAIL_BTN_CONFIRM]) · «그만 받기»를 눌러야 지운다 · 처리 결과 메일 한 통
   - 1년 파기: 주간 정리(purgeAdvisorLog)가 부른다 · PURGE_LIVE='Y' 전에는 건수만(시험 모드) */
var ON_HEAD = ['신청일시', '이메일', '유입꼬리표', '동의', '상태', '번호'];
var ON_FROM = '모먼트에디트 · 경기도 고양시 덕양구 향동동 · contact@momentedit.kr';
function _onSheet_() { _gsr_();
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName('오픈알림');
  if (!sh) { sh = ss.insertSheet('오픈알림'); sh.appendRow(ON_HEAD); }
  return sh;
}
function _onOffUrl_(id) { _gsr_(); return CONFIG.EXEC_URL + '?action=onoff&id=' + encodeURIComponent(id) + '&sig=' + encodeURIComponent(sign_(id, 'onoff')); }
function _onRowById_(sh, id) { _gsr_();
  if (!id || sh.getLastRow() < 2) return 0;
  var v = sh.getRange(2, 6, sh.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < v.length; i++) if (String(v[i][0]) === id) return i + 2;
  return 0;
}
function _onConfirmMail_(email, id, when) { _gsr_();   // [OPEN_NOTICE_MAIL_1129] 확인 메일 — 광고 문구 없음
  var off = _onOffUrl_(id);
  var inner = '<p style="font-family:\'Noto Serif KR\',serif;font-size:15px;line-height:1.9;color:#3A2D22;text-align:center;margin:0 0 14px">오픈일이 정해지면 한 번 알려 드려요.</p>' +   /* docs #174 4장 가 문장 그대로 */
    smallP('보낸 곳 · ' + esc(ON_FROM)) + smallP('신청(수신 동의) 일시 · ' + esc(when) + ' (한국 시간)') +
    smallP('보관 · 보내고 바로 지워요 · 늦어도 신청일부터 1년 · 거두시면 바로 지워요') +
    smallP('원하지 않으시면 <a href="' + safeAttr(off) + '" style="color:#7A5F37">여기를 눌러 거두실 수 있어요</a>.');
  GmailApp.sendEmail(email, '모먼트에디트 오픈 소식 신청을 받았어요', '', { htmlBody: emailShell('오픈 소식 신청을 받았어요', inner), name: SYS.FROM_NAME });
}
function _openNoticeOffPage_(p) { _gsr_();   // [OPEN_NOTICE_MAIL_1129] 수신 거부 링크(GET) — 확인 화면만
  var id = _btnStr_(p.id), sig = _btnStr_(p.sig);
  if (!id || !verifySig_(id, 'onoff', sig)) return infoPage('링크가 올바르지 않습니다', '메일의 링크로 다시 열어 주세요.', false);
  var sh = _onSheet_(), r = _onRowById_(sh, id);
  if (!r || !String(sh.getRange(r, 2).getValue() || '').trim()) return infoPage('이미 처리됐어요', '오픈 소식 이메일을 보내지 않아요.', true);
  return _mailConfirmPage_('오픈 소식을 그만 받을까요?', '그만 받으시면 남아 있는 이메일 주소를 바로 지워요.', '그만 받기', { action: 'onoff', id: id, sig: sig });
}
function _openNoticeOffRun_(p) { _gsr_();   // [OPEN_NOTICE_MAIL_1129] «그만 받기»를 누른 뒤 — 지우고 처리 결과 메일 한 통
  var id = _btnStr_(p.id), sig = _btnStr_(p.sig);
  if (!id || !verifySig_(id, 'onoff', sig)) return { ok: false, title: '링크가 올바르지 않습니다', body: '메일의 링크로 다시 열어 주세요.' };
  var sh = _onSheet_(), r = _onRowById_(sh, id);
  var email = r ? String(sh.getRange(r, 2).getValue() || '').trim() : '';
  if (!email) return { ok: true, title: '이미 처리됐어요', body: '오픈 소식 이메일을 보내지 않아요.' };
  try { GmailApp.sendEmail(email, '모먼트에디트 오픈 소식 수신 거부를 처리했어요', '', { htmlBody: emailShell('수신 거부를 처리했어요', smallP('오픈 소식 이메일을 보내지 않아요. 남아 있던 이메일 주소도 지웠어요.') + smallP('처리 일시 · ' + esc(fmtKST(new Date())) + ' (한국 시간)') + smallP('보낸 곳 · ' + esc(ON_FROM))), name: SYS.FROM_NAME }); } catch (eM) {}
  sh.getRange(r, 2, 1, 4).setValues([['', '', '거둠', '거부 · 파기']]);
  return { ok: true, title: '오픈 소식을 그만 받게 했어요', body: '남아 있던 이메일 주소도 지웠어요.' };
}
// [OPEN_NOTICE_MAIL_1129] 편집기 도구 — 오픈 소식 메일을 한 번 보낸다. OPEN_NOTICE_SEND_LIVE='true' 전에는 받는 사람 수만 로그(시험 모드 · 아무것도 안 보내고 안 지움)
function openNoticeSendAll() { _requireAdmin();
  var P0 = PropertiesService.getScriptProperties(), live = String(P0.getProperty('OPEN_NOTICE_SEND_LIVE') || '') === 'true';
  var subject = '(광고) ' + String(P0.getProperty('OPEN_NOTICE_SUBJECT') || '모먼트에디트가 문을 엽니다');   // [OPEN_NOTICE_MAIL_1129] 제목 맨 앞 «(광고)»(정보통신망법)
  var bodyHtml = String(P0.getProperty('OPEN_NOTICE_BODY_HTML') || '');
  var sh = _onSheet_(); if (sh.getLastRow() < 2) { Logger.log('openNoticeSendAll: 받는 사람 0'); return { ok: true, sent: 0 }; }
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, 6).getValues(), n = 0, sent = 0;
  for (var i = 0; i < v.length; i++) {
    var email = String(v[i][1] || '').trim(); if (!email || String(v[i][4]) !== '대기') continue; n++;
    if (!live) continue;
    var foot = smallP('보낸 곳 · ' + esc(ON_FROM)) + smallP('이 메일은 오픈 소식 받기에 동의하신 분께 한 번만 보내요. <a href="' + safeAttr(_onOffUrl_(String(v[i][5]))) + '" style="color:#7A5F37">수신 거부</a>(무료).');
    try { GmailApp.sendEmail(email, subject, '', { htmlBody: emailShell('모먼트에디트 오픈 소식', bodyHtml + foot), name: SYS.FROM_NAME }); sent++;
      sh.getRange(i + 2, 2, 1, 4).setValues([['', '', v[i][3], '보냄 · 파기']]);   // 보낸 뒤 이메일 · 꼬리표를 지운다(행 · 일시는 집계용으로 남김)
    } catch (eS) { Logger.log('openNoticeSendAll 실패 · ' + String((eS && eS.message) || eS).slice(0, 120)); }
  }
  Logger.log('openNoticeSendAll: ' + (live ? '보냄 ' + sent + ' / ' : '시험 모드 · 보낼 사람 ') + n);
  return { ok: true, live: live, targets: n, sent: sent };
}
function purgeOpenNotice() { _gsr_();   // [OPEN_NOTICE_MAIL_1129] 신청일부터 1년 지난 줄의 이메일 · 꼬리표 지움 · PURGE_LIVE='Y' 전에는 건수만
  var sh = SpreadsheetApp.getActive().getSheetByName('오픈알림'); if (!sh || sh.getLastRow() < 2) return 0;
  var live = String(PropertiesService.getScriptProperties().getProperty(PG.LIVE) || '') === 'Y';   // 70_journey 의 PG.LIVE(PURGE_LIVE) — 자료 정리와 한 스위치
  var cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 365);
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues(), n = 0;
  for (var i = 0; i < v.length; i++) {
    var d = new Date(String(v[i][0]).replace(' ', 'T') + '+09:00'); if (isNaN(d.getTime())) d = new Date(v[i][0]);
    if (!String(v[i][1] || '').trim() || isNaN(d.getTime()) || d >= cutoff) continue;
    n++; if (live) sh.getRange(i + 2, 2, 1, 4).setValues([['', '', v[i][3], '1년 지남 · 파기']]);
  }
  Logger.log('purgeOpenNotice: ' + (live ? '파기 ' : '시험 모드 · 대상 ') + n);
  return n;
}
// 관리자 — 리드 목록(adminCall · 최신순 최대 50 · pending=미처리 수)
function adminListLeads() { _requireAdmin();
  var sh = SpreadsheetApp.getActive().getSheetByName('문의리드');
  if (!sh || sh.getLastRow() < 2) return { ok: true, items: [], pending: 0 };
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, 9).getValues();
  var items = [], pending = 0;
  for (var i = vals.length - 1; i >= 0; i--) {
    var st = String(vals[i][7] || '신규'); if (st !== '완료') pending++;
    if (items.length < 50) items.push({ at: String(vals[i][0]), name: String(vals[i][1]), contact: String(vals[i][2]), channel: String(vals[i][3] || '문자'), surface: String(vals[i][4]), context: String(vals[i][5]), status: st, row: i + 2 });
  }
  return { ok: true, items: items, pending: pending };
}
// 관리자 — 리드 처리완료(adminCall · 행번호)
function adminResolveLead(row) { _requireAdmin();
  row = Number(row) || 0; var sh = SpreadsheetApp.getActive().getSheetByName('문의리드');
  if (!sh || row < 2 || row > sh.getLastRow()) return { ok: false, error: '대상을 찾을 수 없어요.' };
  sh.getRange(row, 8).setValue('완료'); sh.getRange(row, 9).setValue(fmtKST(new Date()));
  return { ok: true };
}
// 카톡 상담 연결 집계(개인정보 없음) — 시트 '카톡연결' [시각, 접점]. 영업 전환 신호로만 사용.
function handleLeadClick(body) { _gsr_();
  try {
    var surface = String((body && body.surface) || '메인').slice(0, 10);
    var sh = SpreadsheetApp.getActive().getSheetByName('카톡연결');
    if (!sh) { sh = SpreadsheetApp.getActive().insertSheet('카톡연결'); sh.appendRow(['시각', '접점']); }
    if (sh.getLastRow() > 20000) return { ok: true };
    _lockedAppend(sh, [fmtKST(new Date()), _deFormula(surface)]);
  } catch (e) {}
  return { ok: true };
}
// 90일 지난 카톡연결 로그 정리 — purgeAdvisorLog(주간 트리거)에서 함께 호출.
function purgeKakaoClicks() { _gsr_();
  var sh = SpreadsheetApp.getActive().getSheetByName('카톡연결');
  if (!sh || sh.getLastRow() < 2) return;
  var cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 90);
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues(), n = 0;
  for (var i = 0; i < vals.length; i++) { var d = new Date(vals[i][0]); if (!isNaN(d.getTime()) && d < cutoff) n++; else break; }
  if (n > 0) sh.deleteRows(2, n);
}
// 1년 지난 리드 정리(개인정보 최소화) — purgeAdvisorLog(주간 트리거)에서 함께 호출.
function purgeLeads() { _gsr_();
  var sh = SpreadsheetApp.getActive().getSheetByName('문의리드');
  if (!sh || sh.getLastRow() < 2) return;
  var cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 183);   // 처리방침 '문의 후 6개월'과 일치(구 365일 → 183일)
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues(), n = 0;
  for (var i = 0; i < vals.length; i++) { var d = new Date(vals[i][0]); if (!isNaN(d.getTime()) && d < cutoff) n++; else break; }
  if (n > 0) { sh.deleteRows(2, n); Logger.log('purgeLeads: ' + n + '건 삭제(6개월 경과)'); }
}
// [애프터웨딩 수요 로깅] 고객이 누른 니즈(프리셋·AI 카테고리)·인원·필터를 개인정보 없이 적재.
//   저장: '애프터수요로그' 시트 [시각, 소스, 카테고리, 테마, 음식, 인원]. 이름·연락처·토큰 등 식별정보 미저장. 90일 자동정리(purgeAwDemandLog).
function handleAwDemandLog(body) { _gsr_();
  try {
    var src = String((body && body.source) || '').slice(0, 16);
    if (!src) return { ok: true };
    var clean = function (v, n) { return _deFormula(String(v == null ? '' : v).replace(/[\r\n\t]/g, ' ').slice(0, n || 40)); };
    var sh = SpreadsheetApp.getActive().getSheetByName('애프터수요로그');
    if (!sh) { sh = SpreadsheetApp.getActive().insertSheet('애프터수요로그'); sh.appendRow(['시각', '소스', '카테고리/프리셋', '테마', '음식', '인원']); }
    if (sh.getLastRow() > 8000) return { ok: true };   // 폭주 가드
    _lockedAppend(sh, [fmtKST(new Date()), _deFormula(src), clean((body && (body.category || body.label)), 40), clean(body && body.theme, 16), clean(body && body.food, 24), clean(body && body.head, 8)]);
  } catch (e) { try { Logger.log('awDemandLog 실패: ' + (e && e.message)); } catch (_) {} }
  return { ok: true };
}
// [트리거·매주 월 4시] 90일 지난 질문 로그 삭제(보관기간 최소화)
function purgeAdvisorLog() { _trigIn_(arguments[0]);
  /* ★[PURGE_CHAIN_ALWAYS 2026-10-09 점검] 질문 기록 정리가 비거나(시트 없음 · 머리글만) 실패해도 아래 파기들은 늘 끝까지 돈다 — 각자 try 로 감싼다.
     개인정보 파기는 한 주도 건너뛰지 않는다. scripts/audit/purge-chain.mjs 가 행동으로 잰다(시트 없음 · 머리글만 · 기록 있음 · 읽기 실패). */
  try {
    var sh = SpreadsheetApp.getActive().getSheetByName('상담사질문로그');
    if (sh && sh.getLastRow() >= 2) {
      var cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 90);
      var vals = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
      var n = 0;
      for (var i = 0; i < vals.length; i++) {
        var d = new Date(vals[i][0]);
        if (!isNaN(d.getTime()) && d < cutoff) n++; else break;   // 시각 오름차순 적재 — 앞에서부터 연속 삭제
      }
      if (n > 0) { sh.deleteRows(2, n); Logger.log('purgeAdvisorLog: ' + n + '건 삭제'); }
    }
  } catch (eQ) {   // [PURGE_CHAIN_ALWAYS] 실패해도 아래는 돈다 · 관리자에게 한 줄
    Logger.log('purgeAdvisorLog: 질문 기록 정리 실패 · ' + String((eQ && eQ.message) || eQ).slice(0, 120));
    try { if (typeof _nfAdminLineEmail === 'function') _nfAdminLineEmail('주간 정리 · 상담사 질문 기록 정리 실패(나머지 파기는 진행) · ' + String((eQ && eQ.message) || eQ).slice(0, 80)); } catch (eM) {}
  }
  try { purgeAwDemandLog(); } catch (e) {}   // 같은 주간 트리거에 얹어 함께 정리(새 트리거 불필요)
  try { purgeAiCostLog(); } catch (e) {}     // 96 · AI 비용 로그도 함께 정리(35일)
  try { purgeLeads(); } catch (e) {}         // 문의 리드 1년 경과 정리(개인정보 최소화)
  try { purgeOpenNotice(); } catch (e) {}    // [OPEN_NOTICE_MAIL_1129] 오픈 소식 신청 1년 지남 파기(PURGE_LIVE 전에는 건수만)
  try { if (typeof purgeStaleCustomers === 'function') purgeStaleCustomers(false); } catch (e) {}  // 20 · 미계약 6개월 경과 고객 개인정보 자동 익명화(처리방침 파기 약속 이행 · 계약/입금 이력은 보호)
  try { purgeKakaoClicks(); } catch (e) {}   // 카톡연결 로그 90일 정리
  try { if (typeof purgeAiHandoff === 'function') purgeAiHandoff(); } catch (e) {}   // 97 · 30일 넘긴 '대기' 인계 자동 만료(미처리 알림 누적 방지)
  try { if (typeof purgeSmsLog === 'function') purgeSmsLog(); } catch (e) {}         // 95 · 문자발송로그 180일 정리(20000행 상한 도달 방지)
  try { if (typeof purgeNfTrack === 'function') purgeNfTrack(); } catch (e) {}       // 95 · 알림톡추적(전달결과 매칭) 7일 정리
  /* ★[PURGE_POLICY_1106 2026-11-06 사장님 결정 3 = A] 스냅 참고 사진([SNAP_PURGE]) · 목소리 파일([REC_PURGE]) 정리는 주간에서 매일 07시로 옮겼다(70_journey _purgeDaily_ · vimeoGuardDaily 가 부른다) — 여기 다시 매달지 말 것 */
}
// 90일 지난 애프터 수요 로그 삭제 — purgeAdvisorLog(주간 트리거)에서 함께 호출.
function purgeAwDemandLog() { _gsr_();
  var sh = SpreadsheetApp.getActive().getSheetByName('애프터수요로그');
  if (!sh || sh.getLastRow() < 2) return;
  var cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 90);
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
  var n = 0;
  for (var i = 0; i < vals.length; i++) { var d = new Date(vals[i][0]); if (!isNaN(d.getTime()) && d < cutoff) n++; else break; }
  if (n > 0) { sh.deleteRows(2, n); Logger.log('purgeAwDemandLog: ' + n + '건 삭제'); }
}
