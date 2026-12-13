/**
 * Moment Edit · 통합 플랫폼 — 02 여정(계약·입금) 핸들러
 * ──────────────────────────────────────────────────────────────────────────
 * 마이페이지 계약·입금 단계의 서버 동작. 세션(로그인토큰) → Customers 행에 기록.
 *   · 드레스 시착 동의(02-2): 게이트(시착동의상태) + 클릭 동의 서명 → 시착동의일시 + 동의기록(JSON 스냅샷)
 *   · (예정) 계약서 서명(02-3) · 계약금 입금 신호(02-4)
 *
 * [두 층위] 여기는 Customers '현재단계/보조상태'(여정) 소관. 상담 ST(상담 건)와 섞지 않는다.
 * [효력] 서명 = "클릭 동의 + 기록". 동의기록 JSON = 약관버전·표시금액·약관지문(termsHash)·식별값.
 *        동의기록은 내부 전용 — getMyState(마이페이지)에 절대 노출하지 않는다.
 * [재사용] resolveSession(30) · getCustomersSheet/buildHeaderIndex · findCustomerByCode/touchCustomer(20) · fmtKST
 */

// 드레스 시착 동의서 — 마이페이지 표시 + 동의 기록의 단일 출처(문구·금액 한 곳에서만 정의).
var FITTING_CONSENT = {
  version: '시착동의-v5',   // ★[FIT_HONOR_1205 2026-12-05 대표님 16:02 «예»] v5: 기본 2벌 옆에 «사전 예약 혜택이 있으신 분은 1벌 더(3벌까지 포함)» · 추가 비용 줄은 «그다음 벌부터»(혜택자는 4벌째부터라 «3벌째부터»가 틀리게 읽힘) · 금액 · 공제 줄 그대로 · v4 서명자는 아래 보존 원문 그대로 본다 · v4(2026-06-12): 무상 시착 2벌·시착비 1벌당 50,000원·예약금 100,000원으로 개정. 서명 시점 스냅샷이라 구버전 서명자는 그 버전 유지
  title: '드레스 시착 동의서',
  기본벌수: 2,
  추가벌비용: 50000,   // 3벌째부터 1벌당
  예약금: 100000,
  terms: [
    '드레스 시착은 2벌까지 포함됩니다. 사전 예약 혜택이 있으신 분은 1벌 더(3벌까지 포함) 입어 보실 수 있습니다. (그다음 벌부터 1벌당 50,000원)',
    '예약금 100,000원은 계약을 진행하시면 계약금의 일부로 전환됩니다.',
    '드레스 시착 후 계약을 진행하지 않으시면, 실제 진행한 벌수만큼(1벌당 50,000원 · 최대 100,000원) 예약금이 시착 비용으로 공제되고 나머지는 전액 환불됩니다. (시착 전 취소는 전액 환불)',
    '계약을 진행하신 뒤 청약철회(이용계약서 제7조 제1항의 기간 내)나 무상취소(예식 150일 전까지)로 전액 환급을 받으시는 경우에도, 시착이 이미 진행되었다면 진행한 벌수만큼(1벌당 50,000원 · 최대 100,000원) 시착 비용으로 공제되고 나머지는 전액 환급됩니다. (이용계약서 제4조 제8항 · 제7조, 「전자상거래법」 제17조 제2항 제5호)'
  ],
  gateNotice: '서명하면 드레스 시착이 진행됩니다.',
  reviewNote: '서명 후에도 계약서 서명 전까지 다시 확인하실 수 있습니다.',
  nextNotice: '드레스 시착 후, 계약서를 24시간 내에 이 마이페이지로 보내드려요.'   // [③-2] 다음 단계 예고
};

// 버전별 동의 전문 — 서명 '당시' 문구로 문서를 재현하기 위한 원문 보존(동의기록.termsHash 검증 짝).
var FITTING_TERMS_BY_VERSION = {
  '시착동의-v1': [
    '드레스 시착은 3벌까지 포함됩니다. (4벌째부터 1벌당 70,000원)',
    '예약금 200,000원은 계약을 진행하시면 계약금의 일부로 전환됩니다.',
    '드레스 시착 후 계약을 진행하지 않으시면 예약금은 시착비로 전환되어 환불되지 않습니다. (시착 전 취소는 전액 환불)'
  ],
  '시착동의-v2': [
    '드레스 시착은 3벌까지 포함됩니다. (4벌째부터 1벌당 70,000원)',
    '예약금 200,000원은 계약을 진행하시면 계약금의 일부로 전환됩니다.',
    '드레스 시착 후 계약을 진행하지 않으시면 예약금은 시착비로 전환되어 환불되지 않습니다. (시착 전 취소는 전액 환불)',
    '계약을 진행하신 뒤 청약철회(이용계약서 제7조 제1항의 기간 내)나 무상취소(예식 150일 전까지)로 전액 환급을 받으시는 경우에도, 시착이 이미 진행되었다면 진행한 벌수만큼(1벌당 70,000원 · 최대 200,000원) 시착 비용으로 공제되고 나머지는 전액 환급됩니다. (이용계약서 제4조 제8항 · 제7조)'
  ],
  '시착동의-v3': [
    '드레스 시착은 3벌까지 포함됩니다. (4벌째부터 1벌당 70,000원)',
    '예약금 200,000원은 계약을 진행하시면 계약금의 일부로 전환됩니다.',
    '드레스 시착 후 계약을 진행하지 않으시면, 실제 진행한 벌수만큼(1벌당 70,000원 · 최대 200,000원) 예약금이 시착 비용으로 공제되고 나머지는 전액 환불됩니다. (시착 전 취소는 전액 환불)',
    '계약을 진행하신 뒤 청약철회(이용계약서 제7조 제1항의 기간 내)나 무상취소(예식 150일 전까지)로 전액 환급을 받으시는 경우에도, 시착이 이미 진행되었다면 진행한 벌수만큼(1벌당 70,000원 · 최대 200,000원) 시착 비용으로 공제되고 나머지는 전액 환급됩니다. (이용계약서 제4조 제8항 · 제7조, 「전자상거래법」 제17조 제2항 제5호)'
  ],
  '시착동의-v4': [   // [FIT_HONOR_1205] v4 원문 보존(v5 부터 FITTING_CONSENT.terms)
    '드레스 시착은 2벌까지 포함됩니다. (3벌째부터 1벌당 50,000원)',
    '예약금 100,000원은 계약을 진행하시면 계약금의 일부로 전환됩니다.',
    '드레스 시착 후 계약을 진행하지 않으시면, 실제 진행한 벌수만큼(1벌당 50,000원 · 최대 100,000원) 예약금이 시착 비용으로 공제되고 나머지는 전액 환불됩니다. (시착 전 취소는 전액 환불)',
    '계약을 진행하신 뒤 청약철회(이용계약서 제7조 제1항의 기간 내)나 무상취소(예식 150일 전까지)로 전액 환급을 받으시는 경우에도, 시착이 이미 진행되었다면 진행한 벌수만큼(1벌당 50,000원 · 최대 100,000원) 시착 비용으로 공제되고 나머지는 전액 환급됩니다. (이용계약서 제4조 제8항 · 제7조, 「전자상거래법」 제17조 제2항 제5호)'
  ],
  '시착동의-v5': FITTING_CONSENT.terms
};

// [02-2] 드레스 시착 동의 서명(고객) → 시착동의일시 + 동의기록 + 시착동의상태=동의완료.
//   가드: 시착 단계 + 관리자가 '동의요청'으로 게이트를 연 경우만. 멱등(이미 완료면 OK).
//   Lock + 최신 재읽기 = 이중 클릭·동시성 보호.
function handleSignFittingConsent(body) { _gsr_(); /* [GSR_GATE 2026-10-09] 공개 함수의 첫 줄 문 · 서버 길 · 예약 실행 · 관리자 · 소유자 안에서만 */
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };

  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요. (서버 혼잡)' }; }
  try {
    var sheet = getCustomersSheet();
    var colOf = buildHeaderIndex(sheet);
    var cust = findCustomerByCode(code);                 // 최신 재읽기
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };

    var stage = String(cust.get('현재단계') || '').trim();
    var fStatus = String(cust.get('시착동의상태') || '').trim() || '대기';
    var prevSignedAt = String(cust.get('시착동의일시') || '').trim();

    // 멱등 — 이미 동의완료(또는 일시 기록됨)면 그대로 OK (이중 클릭·새로고침)
    if (fStatus === '동의완료' || prevSignedAt) {
      return { ok: true, already: true, signedAt: prevSignedAt };
    }
    // 게이트 가드 — 단계/상태가 맞아야 서명 가능 (관리자 안내 전 차단)
    if (stage !== '시착') return { ok: false, error: '아직 드레스 시착 동의 단계가 아닙니다.' };
    if (fStatus !== '동의요청') return { ok: false, error: '아직 드레스 시착 동의 안내 전입니다. 디렉터 안내 후 진행됩니다.' };

    var now = fmtKST(new Date());
    /* [FIT_HONOR_1205] 이 파일이 옛것이면 v5 동의서(사전 예약 혜택 1벌 더)를 본 분이 '시착동의-v4' 로 찍힌다 · v4 서명자는 FITTING_TERMS_BY_VERSION 보존 원문을 본다 */
    var sigSaved = _saveSignature(code, '시착', (body && body.signature), now, FITTING_CONSENT.version);  // 손글씨 서명 저장
    var prev = _parseJsonSafe(cust.get('동의기록'));     // 기존 기록(없으면 {}) 위에 병합
    var _prevFit = prev.시착 || {};                      // 기존 시착 객체 — 벌수 등 서명 외 기록 보존
    prev.시착 = {
      type: '시착동의',
      version: FITTING_CONSENT.version,
      signedAt: now,
      code: code,                                        // 식별값
      예약금: FITTING_CONSENT.예약금,                    // 그때 표시·합의된 금액
      기본벌수: FITTING_CONSENT.기본벌수,
      추가벌비용: FITTING_CONSENT.추가벌비용,
      termsHash: _termsHash(FITTING_CONSENT.terms),      // 동의한 정확한 약관 문구의 지문
      signatureSaved: sigSaved                           // 손글씨 서명 이미지 저장 여부(Signatures 시트)
    };
    if (_prevFit.벌수 != null) { prev.시착.벌수 = _prevFit.벌수; prev.시착.벌수기록 = _prevFit.벌수기록 || now; }   // 서명 전 기록된 벌수 보존(가드로 막지만 이중 안전)
    touchCustomer(sheet, colOf, cust.num, {
      '시착동의일시': now,
      '시착동의상태': '동의완료',
      '동의기록': JSON.stringify(prev)
    });
    notifyKakao('admin.fittingSigned', code);   // 관리자: 시착 동의 서명 완료 · 상담완료 처리 인지(카톡)
    return { ok: true, signedAt: now };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

// [02-2] 마이페이지 드레스 시착 동의 카드용 상태. 동의기록(내부 JSON)은 내보내지 않고 파생값·약관 문구만.
//   노출 조건: 서명함(완료·재열람 카드) 또는 시착 단계+관리자 게이트 열림(서명 카드). 그 외 null(카드 없음).
function buildFittingState(r) { _gsr_();
  if (!r) return null;
  var stage = String(r.get('현재단계') || '').trim();
  var status = String(r.get('시착동의상태') || '').trim() || '대기';
  var signedAt = String(r.get('시착동의일시') || '').trim();
  var signed = (status === '동의완료') || !!signedAt;
  var requested = (status === '동의요청');
  if (!signed && !(stage === '시착' && requested)) return null;  // 아직 안내 전 → 카드 없음
  var _fitRec = _parseJsonSafe(r.get('동의기록')).시착 || {};
  var _fitCnt = _fitRec.벌수;
  // 서명자 = 서명 '당시' 버전·문구·금액으로 재현(스냅샷 우선 · 기록 없는 구서명자는 v3 시절 값 보존). 미서명자 = 현행(v4).
  var _sv = signed ? String(_fitRec.version || '시착동의-v3') : FITTING_CONSENT.version;
  var _terms = (signed && FITTING_TERMS_BY_VERSION[_sv]) ? FITTING_TERMS_BY_VERSION[_sv] : FITTING_CONSENT.terms;
  return {
    signed: signed,                 // 서명 완료 여부
    signedAt: signedAt,             // 서명 일시(표시용)
    벌수: (_fitCnt != null ? Number(_fitCnt) : null),   // 관리자가 기록한 실제 시착 벌수(비례 공제 근거·고객 확인용)
    version: _sv,
    title: FITTING_CONSENT.title,
    terms: _terms,
    gateNotice: FITTING_CONSENT.gateNotice,
    reviewNote: FITTING_CONSENT.reviewNote,
    nextNotice: FITTING_CONSENT.nextNotice,
    기본벌수: signed ? (_fitRec.기본벌수 != null ? Number(_fitRec.기본벌수) : 3) : FITTING_CONSENT.기본벌수,
    추가벌비용: signed ? (_fitRec.추가벌비용 != null ? Number(_fitRec.추가벌비용) : 70000) : FITTING_CONSENT.추가벌비용,
    예약금: signed ? (_fitRec.예약금 != null ? Number(_fitRec.예약금) : 200000) : FITTING_CONSENT.예약금
  };
}

// 내부 유틸 ── JSON 안전 파싱(없으면 {}) · 약관 지문(동의한 정확한 문구 증명용 16자)
function _parseJsonSafe(v) { _gsr_();
  try { var o = JSON.parse(String(v || '')); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; }
}
function _termsHash(terms) { _gsr_();
  var raw = (terms || []).join('\n');
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, raw, Utilities.Charset.UTF_8);
  return Utilities.base64EncodeWebSafe(bytes).replace(/=+$/, '').slice(0, 16);
}

// ============================ 손글씨 서명 저장 (Signatures 시트 · Drive 권한 불필요) ============================
// 시착·본계약 서명 이미지(base64 PNG)를 별도 시트에 누적 — Customers 시트는 가볍게(관리자 홈 성능 보존).
//   ★ 1회 실행: setupSignatures()(시트 생성). 시착/계약 서명 핸들러가 _saveSignature 호출. 시착·본계약 공용.
var SIGNATURES_SHEET = 'Signatures';
function setupSignatures() { _gsr_();
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(SIGNATURES_SHEET) || ss.insertSheet(SIGNATURES_SHEET);
  sh.getRange(1, 1, 1, 5).setValues([['개인코드', '유형', '서명이미지', '서명일시', '버전']]).setFontWeight('bold');
  sh.setFrozenRows(1);
  sh.getRange('C:C').setNumberFormat('@');   // 이미지=문자(긴 base64)
  return 'Signatures 시트 준비 완료 · 시착·본계약 서명이 여기 누적 저장됩니다.';
}
// 서명 저장 — dataUrl 형식·크기 검증 후 append. 성공 true / 미서명·형식오류 false.
function _saveSignature(code, type, dataUrl, signedAt, version) { _gsr_();
  dataUrl = String(dataUrl || '');
  // ★[SIG_STRICT 2026-09-20] 접두사만 보던 검사를 **전체 문자 집합**으로 바꾼다.
  //   종전 정규식은 앞부분만 확인해서 `data:image/png;base64,AAA" onerror="…` 가 그대로 저장됐다.
  //   그 값이 계약서 화면에서 문자열로 <img src="…"> 에 이어붙여져 실행됐다
  //   (2026-09-20 브라우저 재현 · window.__pwn=1). 프런트는 SIG_NODE 로 고쳤고, 여기서 한 겹 더 막는다.
  //   base64 알파벳(A-Z a-z 0-9 + / =)과 줄바꿈만 허용 — 따옴표·꺾쇠는 통과할 수 없다.
  if (!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=\r\n]+$/.test(dataUrl)) return false;   // 형식 검증(미서명이면 빈값 → false)
  if (dataUrl.length > 800000) return false;                           // ~0.6MB↑ 과대 차단(셀 한도 보호)
  try {
    var ss = SpreadsheetApp.getActive();
    var sh = ss.getSheetByName(SIGNATURES_SHEET);
    if (!sh) { setupSignatures(); sh = ss.getSheetByName(SIGNATURES_SHEET); }
    sh.appendRow([String(code || '').toUpperCase(), String(type || ''), dataUrl, signedAt || fmtKST(new Date()), version || '']);
    return true;
  } catch (e) { Logger.log('서명 저장 실패: ' + (e && e.message)); return false; }
}
// 최신 서명 dataUrl 조회(관리자/재열람) — code+type 마지막 매칭 1건.
function getSignatureDataUrl(code, type) { _gsr_();
  /* ★★[SIG_FIND 2026-10-08 사장님 «모바일에서 새로고침하면 (코드 L5)» · «pc 에서도 자꾸» · «원인파악해서 확실하게»]
     서명 시트 «전체»를 읽지 않는다 — 이 고객 줄만 찾아 그 줄의 종류 · 그림만 읽는다.
     종전엔 C열(손글씨 서명 그림 · 한 장에 수십 KB)까지 모든 고객 · 모든 서명을 통째로 받아 왔다.
     그런데 이 함수는 마이페이지 getMyState 가 시착을 마친 고객마다 «매번» 부른다(60_mypage buildLedgerState · 문서 보기 sig).
     서명이 쌓일수록 한 번 불러오기가 길어져, 화면이 12초에 멈추고 «최신 내용을 불러오지 못했어요 (코드 L5)»가 떴다.
     결과는 종전과 같다(코드가 빈 경우만 빼고 · 아래) — 같은 코드(대소문자 무시) · 같은 종류 중 «마지막(최신)» 한 장. 찾기가 예외로 멈출 때만 종전 전체 읽기로 */
  var sh = SpreadsheetApp.getActive().getSheetByName(SIGNATURES_SHEET);
  if (!sh || sh.getLastRow() < 2) return '';
  var found = '', c = String(code || '').trim().toUpperCase(), tp = String(type || '').trim(), last = sh.getLastRow();
  if (!c) return '';   // [SIG_FIND] 코드가 비면 빈 값 — 종전엔 코드 칸이 빈 줄의 그림을 집을 수 있었다(부르는 곳은 늘 코드를 넘긴다)
  try {
    var hits = sh.getRange(2, 1, last - 1, 1).createTextFinder(c).matchEntireCell(true).matchCase(false).findAll() || [];
    for (var h = hits.length - 1; h >= 0; h--) {   // 아래(나중에 쌓인) 줄부터 — 처음 맞는 종류가 곧 최신
      var v = sh.getRange(hits[h].getRow(), 2, 1, 2).getValues()[0];
      if (String(v[0]).trim() === tp) return String(v[1] || '');
    }
    return '';
  } catch (e) { /* [SIG_FIND] 찾기가 안 되면 종전 전체 읽기 */ }
  var vals = sh.getRange(2, 1, last - 1, 3).getValues();
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][0]).trim().toUpperCase() === c && String(vals[i][1]).trim() === tp) found = String(vals[i][2] || '');
  }
  return found;
}
// [02] 마이페이지 완료 카드 펼침용 — 내 시착/계약 손글씨 서명 dataUrl 조회(세션 본인 것만).
function handleGetSignature(body) { _gsr_();
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  var type = String((body && body.type) || '').trim();
  if (type !== '시착' && type !== '계약') return { ok: false, error: '알 수 없는 요청입니다.' };
  return { ok: true, dataUrl: getSignatureDataUrl(code, type) || '' };
}

// ============================ 02-3 · 계약서 서명 ============================
// 계약서는 시착보다 무거운 게이트 — 서명 = 효력 발생·취소/파기 불가. 발송 +72h 기한, 미서명 자동 파기.
var CONTRACT = {
  version: '계약서명-v1',
  docVersion: 'v1.21',              // 계약서 '문서' 버전(시그니처) — ★[CONTRACT_V121 · HONOR_TEN_1205] v1.21(2026-12-05 대표님 16:00): 제13조 ④ 사전 예약 보정 셀렉트 8장 → 10장 · 종전 판 단서(8장 대신 10장 유지) 문장 뺌(금액 · 시착 벌 수 · 환불 조항 그대로) · ★[CONTRACT_V120 · DRESS_WORD_1204 · GROOM_JKT_1204] v1.20(2026-12-04 대표님 승인): «의상 시착» → «드레스 시착» · '을' 직접 수행 «드레스 시착 및 신랑 예복 사이즈 확인 진행»(금액 · 벌 수 · 환불 조항 그대로) · ★[CONTRACT_V119] v1.19(2026-11-30 J-1129-187): 제4조⑨ 별도 금품의 금지 · 제13조④ Archive Opening Honor 두 단계(사전 예약 · 오픈 뒤 6개월) · ★[CONTRACT_V118] v1.18(2026-11-22 PAY_METHOD · MIDVIDEO_TERMS): 제3조 식중 영상(선택 · 쿠폰 무료 · 쿠폰 밖 · 협력사 밖 '갑' 부담 · 직접 만든 링크) · 제4조⑥ 결제 수단(예약금 계좌이체만 · 계약금·중도금·잔금 카드 또는 계좌이체) · ⑦ 카드 납입일 · ★[CONTRACT_V117] v1.17(2026-11-22): 하객 최대 30 → 35명(첫머리 · 3조① · 구성 표 · 8조③ · 캔들존 확정 배치 35석) · ★[CONTRACT_V116] v1.16(2026-11-06): 제5조① 식순 수정 마감(순서 14일 · 글 7일 전) · 3조① Farewell «정리» · 3조② 식전 영상 협력 제작사 · 식당 안내만 · ★[CONTRACT_V115] v1.15(2026-10-13): 3조⑥ 별도 비용에서 «부모님께 드릴 꽃 · '을' 준비» 줄 걷음(부모님께 인사는 꽃 없이 인사 · 포옹 · FLOWER_OFF_1013) · ★[CONTRACT_V114] v1.14(2026-10-13): 3조⑥ 별도 비용에서 «케이크 · '을' 준비» 줄 걷음(식순 케이크 커팅을 새로 담지 않는다 · CAKE_OFF_1013) · 3조① 예시 기준 본식 약 7~25분 · Group Record 약 15~33분(TOAST_LAST_1013) · ★[CONTRACT_V113] v1.13(2026-10-11): 3조①-3 축가(가족 · 친구 · MR 반주 한 곡 · 악기 연주 없음) · ①-2 «라이브 노래·연주는 진행하지 않는다» 걷음 · [CONTRACT_V112] v1.12(2026-10-06): 3조①-2 준비한 순서 10분 안에서 두 분이 정함(길어지면 단체 사진이 줄어든다) · ⑥ 케이크 · 부모님께 드릴 꽃 = '을' 준비(별도) · 기본 조화 부케 포함 · 생화 부케 별도. ★[CONTRACT_V111] v1.11(2026-09-26): 3조① 스냅 60 · 본식 «예시 기준 약 8~25분» · GR «약 15~32분»(하객 전체와 가족 기념 촬영 · 남는 시간은 자유 촬영) · 배웅(두 분이 하객께 인사) · 합 40 · 테이블 인사 없음. ★[CONTRACT_V110] v1.10(2026-09-25 밤): ⑥ 별도 비용에 케이크 · 부모님께 드릴 꽃(직접 준비 또는 '을' 준비 · 별도) · «AI 성우 나레이션». v1.9 는 archive/v1-9.html. ★[CONTRACT_V19] v1.9(2026-09-25): 3조① 스냅 50 · 본식 «예시 기준 약 12~25분» · GR «약 25~38분» · 합 50 · ①-2 준비한 순서 3분 · ② 식전 영상·착장 도움 · 부케 = 협력 플로리스트 소개(비용 직지급) · ⑥ «부케·생화 커스텀» 뺌. v1.8 은 archive/v1-8.html. v1.8(2026-08-15): 평일 금액 인상(240→250만 · 계약 시 납입 14만→15만 · 주말 330만 무변경 · PRICE_2026_08_15 · 조항 무변경). v1.7(2026-08-14): 금액 인상(주말 280→330만·평일 210→240만 · 계약 시 납입 잔액 18만→23만·11만→14만 · PRICE_2026_08 · 조항 무변경). v1.6(2026-08-13): 서명란에 AI 음성 안내 확인 줄 신설(★AI고지_부부 승인 자리 · CONTRACT_V16 · 조항 무변경). v1.5(2026-08-09): 3조① Private Snap 45분(캔들존 20·이동 5·화이트존 20)·본식 16~25분·Group Record 30~39분(합 55분 고정). v1.4(2026-08-08): 본식 16~25·GR 36~44(합 60). v1.3(2026-06-12): 예약금 100,000·계약금 잔액 납입·시착 2벌/5만. 서명 시 동의기록.계약.docVersion 스냅샷, 열람은 그 버전 문서로
  snapDocVersion: 'snap-v1.3',      // 웨딩스냅 계약서 문서 버전 — ★[CONTRACT_SNAP_V13 · DRESS_WORD_1204] snap-v1.3(2026-12-04 대표님 승인): «의상 시착 2벌» → «드레스 시착 2벌»(금액 · 벌 수 · 환불 조항 그대로) · snap-v1.2(2026-06-12): 추가 착용 1벌당 50,000원. 구버전 서명자는 archive 보존본으로 열람
  서명기한시간: 72,                 // 발송 +72h 안에 서명
  리마인드시간: 24,                 // 마감 24h 전 리마인드(1차=마이페이지 표시, 알림톡 2차)
  effectNotice: '서명하면 계약이 성립해요. 계약 내용을 충분히 확인하신 뒤 진행해 주세요.',
  reviewNote: '서명 전 계약 내용을 충분히 확인해 주세요. 기한이 지나면 계약서는 자동 파기됩니다.'
};
/* ★[REFUND_TERMS_SAME 2026-11-06 대본 지시 3 · L20] 옛 판 서명 건은 «그 판 조건»으로 — 환불 조항(시그니처 4조⑧ · 7조 · 8조 · 9조 / 스냅 7조 · 8조 · 9조)이
   지금 판과 글자까지 같은 옛 판만 여기 적는다(지금 판은 따로 적지 않아도 같다). 목록에 없는 옛 판 서명 건은 견적에 «확인 필요 — 사장님 확정»이 붙는다.
   ★손으로 늘리지 말 것 — scripts/audit/refund-terms-same.mjs 가 보존본(contract/archive)을 조문째 대조해 이 목록과 맞는지 잰다(판을 올리면 같은 PR 에서 고친다). */
var REFUND_TERMS_SAME = { sig: ['v1.8', 'v1.9', 'v1.10', 'v1.11', 'v1.12', 'v1.13', 'v1.14', 'v1.15', 'v1.16', 'v1.17', 'v1.18', 'v1.19', 'v1.20'], snap: ['snap-v1.1', 'snap-v1.2'] };   // [CONTRACT_V121] v1.21 은 13조④ 보정 장수만 바꿨다(환불 조항 그대로)   // [CONTRACT_V120 · CONTRACT_SNAP_V13] v1.20 · snap-v1.3 은 시착 낱말만 바꿨다(환불 조항 그대로)   // [CONTRACT_V119] v1.19 도 환불 조항(4조⑧ · 7 · 8 · 9조)을 안 바꿨다(4조 새 ⑨ 금품 · 13조④ 예우만)   // [CONTRACT_V118] v1.18 도 환불 조항(4조⑧ · 7 · 8 · 9조)을 안 바꿨다(결제 수단 4조⑥⑦만) → v1.17 도 같은 판   // [CONTRACT_V117] v1.17 도 환불 조항을 안 바꿨다(인원 한도만) → v1.16 도 같은 판   // [CONTRACT_V116] v1.16 은 환불 조항(4조⑧ · 7 · 8 · 9조)을 안 바꿨다 → v1.15 도 같은 판

// [02-3] 계약서 서명(고객) → 계약서명일시 + 계약상태=서명완료 + 동의기록.계약 + 현재단계→계약완료.
//   가드: 계약상태=발송 + 기한 내. 멱등(이미 서명완료). Lock + 최신 재읽기.
function handleSignContract(body) { _gsr_();
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };

  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요. (서버 혼잡)' }; }
  try {
    var sheet = getCustomersSheet();
    var colOf = buildHeaderIndex(sheet);
    var cust = findCustomerByCode(code);                 // 최신 재읽기
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };

    var cStatus = String(cust.get('계약상태') || '').trim();
    var prevSigned = String(cust.get('계약서명일시') || '').trim();
    if (cStatus === '서명완료' || prevSigned) {           // 멱등(이중 클릭·새로고침)
      return { ok: true, already: true, signedAt: prevSigned };
    }
    if (cStatus !== '발송') return { ok: false, error: '서명할 계약서가 없습니다. (디렉터 발송 후 진행됩니다)' };

    // 기한 가드 — 발송 +72h 경과면 차단 (KST)
    var sentAt = _parseKstStr(cust.get('계약서발송일시'));
    if (sentAt && Date.now() > sentAt.getTime() + CONTRACT.서명기한시간 * 3600 * 1000) {
      return { ok: false, expired: true, error: '서명 기한이 지났습니다. 디렉터에게 다시 요청해 주세요.' };
    }
    // 예식 슬롯 점유 가드 — 서명=점유 확정. 같은 예식일·슬롯을 다른 서명완료 고객이 선점했으면 차단(더블부킹 0·
    if (String(cust.get('상품타입') || '').trim() !== '웨딩스냅') {
      var _rec0 = _parseJsonSafe(cust.get('동의기록'));
      var _wY = _ymdOf(cust.get('예식일')), _wT = (_rec0.계약정보 && _rec0.계약정보.weddingTime) || '';
      /* ★★[SIGN_SLOT_REQUIRED 2026-08-26 더블부킹 점검 S1] 시그니처는 예식일·시간이 **둘 다** 있어야 서명된다.
         종전엔 `_wY && _wT &&` 라 — 값이 비면 **가드가 통째로 건너뛰고**, 서명완료가 되어도
         _weddingOccupancy(327행)가 t 없음으로 점유 null 을 돌려줬다. 즉 계약이 끝난 부부가
         아무 슬롯도 점유하지 않아, 다른 팀이 같은 날·같은 타임으로 요청→승인→서명까지 **아무 경고 없이**
         완주할 수 있었다 — 튕기는 사람조차 없는 유일한 «침묵의 더블부킹» 경로였다.
         진입로: 옛 고객 fallback(admin.gs 1443~ · 계약정보 없이 예식일만으로 발송) + 발송 모달에서 시간 비움.
         ★«한 타임 한 팀»이 이 스튜디오의 정체성이다 — 시간 없는 시그니처 계약은 성립시키지 않는다. */
      if (!_wY || !_wT) {
        try { _recordHandler(code, '서명 차단 — 예식 시간 미확정(슬롯 점유 불가 상태)'); } catch (e) {}
        try { if (typeof _nfAdminLineEmail === 'function') _nfAdminLineEmail('[서명 차단] ' + code + ' — 예식일/시간이 비어 서명을 막았습니다. 발송 모달에서 예식일·시간을 채워 재발송해 주세요.'); } catch (e) {}
        return { ok: false, error: '예식 시간이 아직 확정되지 않았어요. 디렉터가 확인 후 다시 안내드릴게요.' };
      }
      if (_weddingSlotTaken(sheet, colOf, _wY, _wT, code)) {
        /* ★[SIGN_BOUNCE_ALERT 2026-08-26 S5] 늦은 서명자가 튕길 때 — 고객에게는 «디렉터가 다른 시간을
           안내드릴게요»라고 약속하면서 **디렉터는 이 사건을 모르는** 상태였다(이력·알림 0).
           약속을 코드가 지키게 한다: 처리이력 + 관리자 메일. */
        try { _recordHandler(code, '서명 튕김 — ' + _wY + ' ' + _wT + ' 슬롯이 먼저 선점됨(다른 시간 안내 필요)'); } catch (e) {}
        try { if (typeof _nfAdminLineEmail === 'function') _nfAdminLineEmail('[서명 튕김] ' + code + ' — ' + _wY + ' ' + _wT + ' 이 방금 마감되어 서명이 거절됐습니다. 고객에게 다른 시간을 안내해 주세요(고객 화면에 그렇게 약속되어 있습니다).'); } catch (e) {}
        return { ok: false, error: '선택하신 예식 시간이 방금 마감됐어요. 디렉터가 다른 시간을 안내드릴게요.' };
      }
    }

    var now = fmtKST(new Date());
    var sigSaved = _saveSignature(code, '계약', (body && body.signature), now, CONTRACT.version);  // 손글씨 서명 저장
    var prev = _parseJsonSafe(cust.get('동의기록'));
    prev.계약 = {
      type: '계약서명',
      version: CONTRACT.version,
      /* [CONTRACT_V121 · HONOR_TEN_1205] 이 파일이 옛것이면 v1.21 문서(사전 예약 보정 10장)에 서명한 분이 'v1.20' 으로 찍혀, 나중에 옛 보존본(8장)을 보게 된다 */
      /* [CONTRACT_V120 · DRESS_WORD_1204] 이 파일이 옛것이면 v1.20 · snap-v1.3 문서(드레스 시착 · 신랑 예복 사이즈 확인)에 서명한 분이 'v1.19' · 'snap-v1.2' 로 찍혀, 나중에 옛 보존본(의상 시착)을 보게 된다 */
      /* [CONTRACT_V119] 이 파일이 옛것이면 v1.19 문서(4조⑨ 별도 금품의 금지 · 13조④ 예우 두 단계)에 서명한 분이 'v1.18' 로 찍혀, 나중에 옛 보존본(예우 한 줄)을 보게 된다 */
      /* [CONTRACT_V118] 이 파일이 옛것이면 v1.18 문서(카드 결제 선택 · 4조⑥)에 서명한 분이 'v1.17' 로 찍혀, 나중에 옛 보존본(계좌이체만)을 보게 된다 */
      /* [CONTRACT_V117] 이 파일이 옛것이면 v1.17 문서(하객 최대 35명)에 서명한 분이 'v1.16' 으로 찍혀, 나중에 옛 보존본(최대 30명)을 보게 된다 */
      /* [CONTRACT_V116] 이 파일이 옛것이면 v1.16 문서(식순 수정 마감 · 식전 영상 협력 제작사)에 서명한 분이 'v1.15' 로 찍혀, 나중에 옛 보존본(예식 종료까지 자유 수정 · 사진으로 3분 영상)을 보게 된다 */
      /* [CONTRACT_V115] 이 파일이 옛것이면 v1.15 문서(별도 비용에 부모님께 드릴 꽃 줄 없음)에 서명한 분이 'v1.14' 로 찍혀, 나중에 옛 보존본(꽃 · '을' 준비 줄 있음)을 보게 된다 */
      /* [CONTRACT_V114] 이 파일이 옛것이면 v1.14 문서(별도 비용에 케이크 줄 없음)에 서명한 분이 'v1.13' 으로 찍혀, 나중에 옛 보존본(케이크 · '을' 준비 줄 있음)을 보게 된다 */
      /* [CONTRACT_V113] 이 파일이 옛것이면 v1.13 문서(축가 한 곡 · MR 반주)에 서명한 분이 'v1.12' 로 찍혀, 나중에 옛 보존본(라이브 노래 · 연주 진행 안 함)을 보게 된다 */
      /* [CONTRACT_V112] 이 파일이 옛것이면 v1.12 문서(준비한 순서 10분 · 케이크 · 꽃 '을' 준비)에 서명한 분이 'v1.11' 로 찍혀, 나중에 옛 보존본(3분 · 직접 준비 또는)을 보게 된다 */
      /* [CONTRACT_V111] 이 파일이 옛것이면 v1.11 문서(스냅 60 · 합 40)에 서명한 분이 'v1.10' 으로 찍혀, 나중에 옛 보존본(스냅 50 · 테이블 인사)을 보게 된다 */
      /* [CONTRACT_V110] 이 파일이 옛것이면 v1.10 문서에 서명한 분이 'v1.9' 로 찍혀, 나중에 옛 보존본(«성우 나레이션» · 케이크 줄 없음)을 보게 된다 */
      /* [CONTRACT_V19] 이 파일이 옛것이면 v1.9 문서에 서명한 분이 'v1.8' 로 찍혀, 나중에 옛 보존본(스냅 45)을 보게 된다 */
      docVersion: (String(cust.get('상품타입') || '').trim() === '웨딩스냅') ? CONTRACT.snapDocVersion : CONTRACT.docVersion,   // 서명한 계약서 문서 버전(16조③ 버전 고정의 데이터 짝)
      signedAt: now,
      code: code,
      sentAt: String(cust.get('계약서발송일시') || ''),
      link: String(cust.get('계약서링크') || ''),
      effectHash: _termsHash([CONTRACT.effectNotice]),   // 동의한 효력 고지 문구 지문
      signatureSaved: sigSaved                           // 손글씨 서명 이미지 저장 여부(Signatures 시트)
    };
    try {   // 서명본 자동 보관 · 채워진+서명된 계약서 HTML을 구글 드라이브에 저장(베스트에포트, 실패해도 서명은 성공). ※ 재배포 시 Drive 권한 승인 필요.
      var _ah = String((body && body.archiveHtml) || '');
      if (_ah && _ah.length < 3000000) {
        var _an = (String((body && body.archiveName) || '').replace(/[\/\\:*?"<>|\n\r\t]/g, '_').trim().slice(0, 120)) || ('계약서_' + code);
        var _fs = DriveApp.getFoldersByName('모먼트에디트 계약서 서명본');
        var _fd = _fs.hasNext() ? _fs.next() : DriveApp.createFolder('모먼트에디트 계약서 서명본');
        _fd.createFile(_an + '.html', _ah, 'text/html');
      }
    } catch (e) { Logger.log('계약서 자동 보관 실패: ' + (e && e.message)); }
    var isSnapC = String(cust.get('상품타입') || '').trim() === '웨딩스냅';
    // [A-5] 서명 = 계약 점유로 전환 — 잔존 가예약이 별도 점유·만료 알림 대상으로 남지 않게 상태만 바꿔 보존(이력)
    if (prev.가예약 && prev.가예약.status !== '계약전환') { prev.가예약.status = '계약전환'; prev.가예약.convertedAt = now;
      /* ★[ROLLBACK_SLOT 2026-08-18] 접두사 하나를 통째로 갈아끼운다.
         종전엔 '[가예약]' 글자를 찾아 바꿨다 — 되돌림으로 제목이 '[보류] …'가 된 이벤트에는 안 걸려,
         다시 서명해도 달력에는 «보류»가 남았다. 어느 상태에서 오든 확정으로 돌아오게 한다. */
      try { if (prev.가예약.eventId && typeof getCalendar === 'function') { var _hev = getCalendar().getEventById(prev.가예약.eventId); if (_hev) _hev.setTitle('[예식확정] ' + String(_hev.getTitle() || '').replace(/^\s*\[[^\]]*\]\s*/, '')); } } catch (e) {}   // 캘린더 표시도 확정으로
    }
    try {   // 가예약 이벤트가 없던 서명(과거 데이터·수동 발송 경유) — [예식확정] 이벤트 직접 생성해 캘린더 공백 방지
      if (!prev.가예약 || !prev.가예약.eventId) {
        var _calS = (typeof getCalendar === 'function') ? getCalendar() : null;
        var _wdS = _ymdOf(cust.get('예식일')) || ((prev.계약정보 || {}).weddingDate || '');
        var _wtS = (prev.계약정보 && prev.계약정보.weddingTime) || '';
        var _mS = String(_wdS).match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (_calS && _mS) {
          var _nmS = ''; try { _nmS = (typeof customerNames === 'function') ? customerNames(cust) : ''; } catch (e) {}
          if (!_nmS) _nmS = String(cust.get('신랑이름') || '') || code;
          var _evS = _calS.createAllDayEvent('[예식확정] ' + _nmS + (_wtS ? (' · ' + _wtS) : ''), new Date(+_mS[1], +_mS[2] - 1, +_mS[3]));
          try { _evS.setDescription('본계약 서명 확정 · 개인코드 ' + code); } catch (e) {}
          prev.가예약 = prev.가예약 || { date: _wdS, slot: _wtS };
          prev.가예약.eventId = _evS.getId(); prev.가예약.status = '계약전환'; prev.가예약.convertedAt = now;
        }
      }
    } catch (e) { Logger.log('예식확정 캘린더 생성 실패: ' + (e && e.message)); }
    if (isSnapC) {                                        // 스냅: 계약금 20%를 계약 시 별도 입금(예약금 충당 없음) → 계약완료에서 입금 대기
      touchCustomer(sheet, colOf, cust.num, { '계약서명일시': now, '계약상태': '서명완료', '동의기록': JSON.stringify(prev) });
      setCustomerStage(code, 'contract');                 // 서명 → 계약완료(계약금 입금 카드 노출)
      notifyKakao('admin.contractSigned', code, { product: '웨딩스냅' });   // 관리자: 계약 서명 완료(카톡)
      return { ok: true, signedAt: now };
    }
    touchCustomer(sheet, colOf, cust.num, {
      '계약서명일시': now,
      '계약상태': '서명완료',
      '동의기록': JSON.stringify(prev)
    });
    setCustomerStage(code, 'contract');                   // 시그니처: 서명 → 계약완료(계약금 잔액 입금 카드 노출 · 예약금 100,000원 차감)
    notifyKakao('admin.contractSigned', code, { product: '시그니처' });   // 관리자: 계약 서명 완료(카톡)
    return { ok: true, signedAt: now };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

// [02-2.5] 고객이 예식일·계약 당사자 정보 입력 + 계약서 요청 (상담완료). 예식일=톱레벨 컬럼, 나머지=동의기록.계약정보.
//   이후: 관리자가 이 정보로 계약서 자동 완성 → 확인·발송. 계약일 별도 문의 불요.
// [02-2.5] 예식(시그니처) 슬롯 — 하루 3타임(엑셀 진행순서 기준). 각 140분(도착~환복). 평일·주말 동일.
var WEDDING_SLOT = {
  SLOTS: ['09:00', '12:20', '15:40'],
  LABELS: { '09:00': '오전', '12:20': '오후', '15:40': '늦은 오후' },
  DURATION: 140
};
// 한 행이 점유하는 (예식일, 슬롯) — ① 서명완료(확정 점유) ② 임시고정 승인(동의기록.가예약). 점유 없으면 null.
function _weddingOccupancy(topWedYmd, contractStatus, stage, rcStr) { _gsr_();
  if (stage === '취소' || stage === '노쇼' || stage === '미계약') return null;
  var rc = {}; try { rc = JSON.parse(rcStr || '{}'); } catch (e) {}
  if (String(contractStatus || '').trim() === '서명완료') {                       // 확정 점유 = 서명완료 + 예식일(톱레벨) + 슬롯
    var d = _ymdOf(topWedYmd), t = (rc.계약정보 && rc.계약정보.weddingTime) || '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(d) && t) return { date: d, slot: t };
  }
  if (rc.가예약 && rc.가예약.status === '승인' && /^\d{4}-\d{2}-\d{2}$/.test(rc.가예약.date || '') && rc.가예약.slot
      && !(rc.가예약.expires && _ymdNum(_ymdOf(new Date())) > _ymdNum(rc.가예약.expires))) {   // 만료된 홀드는 점유 자동해제
    return { date: rc.가예약.date, slot: rc.가예약.slot };                         // 임시고정(관리자 승인) 점유
  }
  return null;
}
// [운영 블록 · 2026-06-12] 관리자가 막아둔 날짜·타임(휴무·개인 일정) — Script Properties 'WEDDING_BLOCKS'
//   형식: { 'YYYY-MM-DD': ['09:00','12:20','15:40'] } (3타임 전부면 전일 휴무). 관리자 페이지 '날짜 막기'에서 편집.
function _weddingBlocks() { _gsr_();
  try {
    var raw = PropertiesService.getScriptProperties().getProperty('WEDDING_BLOCKS');
    var o = raw ? JSON.parse(raw) : {};
    return (o && typeof o === 'object') ? o : {};
  } catch (e) { return {}; }
}

// 같은 (예식일·슬롯)을 다른 고객이 점유(서명완료 또는 임시고정 승인)했나 — 요청·서명 시 더블부킹 차단.
function _weddingSlotTaken(sheet, colOf, ymd, slot, exceptCode) { _gsr_();
  if (!ymd || !slot) return false;
  var _blk = _weddingBlocks()[ymd];
  if (_blk && _blk.indexOf(slot) !== -1) return true;   // 운영 블록(휴무)도 점유로 — 요청·서명 가드 공통
  var last = sheet.getLastRow(); if (last < P.DATA_START_ROW) return false;
  var wCol = colOf['예식일'], cCol = colOf['계약상태'], stCol = colOf['현재단계'], recCol = colOf['동의기록'], codeCol = colOf['개인코드'];
  var vals = sheet.getRange(P.DATA_START_ROW, 1, last - P.DATA_START_ROW + 1, sheet.getLastColumn()).getValues();
  exceptCode = String(exceptCode || '').trim().toUpperCase();
  for (var i = 0; i < vals.length; i++) {
    if (codeCol && String(vals[i][codeCol - 1] || '').trim().toUpperCase() === exceptCode) continue;
    var occ = _weddingOccupancy(vals[i][wCol - 1], vals[i][cCol - 1], String(vals[i][stCol - 1] || '').trim(), vals[i][recCol - 1]);
    if (occ && occ.date === ymd && occ.slot === slot) return true;
  }
  return false;
}
// 예식 슬롯 실시간 가용 — 점유(서명완료·임시고정 승인)된 (예식일→슬롯목록). 계약요청 캘린더 차단 표시용.
function handleWeddingAvailability(body) { _gsr_();
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  try {
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
    var last = sheet.getLastRow(), taken = {};
    var myCode = String(s.row.get('개인코드') || '').trim().toUpperCase();
    if (last >= P.DATA_START_ROW) {
      var wCol = colOf['예식일'], cCol = colOf['계약상태'], stCol = colOf['현재단계'], recCol = colOf['동의기록'], codeCol = colOf['개인코드'];
      var vals = sheet.getRange(P.DATA_START_ROW, 1, last - P.DATA_START_ROW + 1, sheet.getLastColumn()).getValues();
      vals.forEach(function (row) {
        if (codeCol && String(row[codeCol - 1] || '').trim().toUpperCase() === myCode) return;   // 본인 건 제외
        var occ = _weddingOccupancy(row[wCol - 1], row[cCol - 1], String(row[stCol - 1] || '').trim(), row[recCol - 1]);
        if (!occ) return;
        (taken[occ.date] = taken[occ.date] || []); if (taken[occ.date].indexOf(occ.slot) === -1) taken[occ.date].push(occ.slot);
      });
    }
    var _bk = _weddingBlocks();
    for (var _bd in _bk) {
      (taken[_bd] = taken[_bd] || []);
      _bk[_bd].forEach(function (t) { if (taken[_bd].indexOf(t) === -1) taken[_bd].push(t); });
    }
    return { ok: true, taken: taken, slots: WEDDING_SLOT.SLOTS, labels: WEDDING_SLOT.LABELS };
  } catch (e) {   /* ★[ERR_CODE_GAS 2026-10-07] 종전엔 조회가 실패해도 ok:true · 빈 표를 돌려줘 이미 찬 시간이 비어 보였다(요청할 때에야 «이미 마감»).
       실패는 실패로 — C4 · 화면은 «확인하지 못했어요» 한 줄을 띄운다(신청은 서버가 다시 확인하므로 겹쳐 잡히지는 않는다) */
    return { ok: false, ecode: 'C4', _why: 'availability ' + String(e && e.message || e).slice(0, 170), error: '예식 가능 시간을 확인하지 못했어요. 잠시 뒤 다시 열어 주세요.', slots: WEDDING_SLOT.SLOTS, labels: WEDDING_SLOT.LABELS };
  }
}
// [임시고정 셀프 관리] 변경 — 새 날짜·슬롯으로 '요청' 재등록(승인됐던 것도 디렉터 재확인). 점유 검증은 요청 생성과 동일.
/* ★★[CAL_FLOOR_SRV_1130 2026-11-30 J-1129-181 · 대표님 09:34(J-179 «추천대로») · COO 22:4x «7부가 맡음»] 고객이 새로 고르는 예식일의 바닥(서버).
   화면(inquiry.html · 마이페이지 · 일정 화면)만 막으면 옛 화면 · 직접 호출로 바닥 앞 새 날짜가 들어온다 → 서버도 거절한다.
   · 값 한 곳 = CAL_FLOOR_YMD · 화면 값(assets/cal-floor.js · 지금은 inquiry.html OPEN)과 같은지는 scripts/audit/cal-floor-srv.mjs 가 대조한다.
   · 새로 고를 때만 — 이미 저장된 날짜(예식일 · 임시고정 · 계약정보.weddingDate)와 같은 날짜는 그대로 받는다(keep).
   · 거절 글은 화면 알림과 같은 말(입력 확인 문구 · 코드 없음 · [ERR_ONE_MEANING]) · 관리자 계약서 발송 창(adminSendContract)은 손대지 않는다.
   · 오픈일이 정해지면 이 값과 화면 값을 함께 바꾼다(검사가 어긋나면 빨강). */
var CAL_FLOOR_YMD = '2027-07-01';
function _calFloorBad_(ymd, keep) { _gsr_();   // [CAL_FLOOR_SRV_1130] 바닥 앞 «새» 날짜면 거절 글 · 아니면 ''
  var d = String(ymd || '').trim(); if (!d) return '';
  var ks = Array.isArray(keep) ? keep : [keep];
  for (var i = 0; i < ks.length; i++) { if (ks[i] && String(ks[i]).trim() === d) return ''; }
  var n = _ymdNum(d), f = _ymdNum(CAL_FLOOR_YMD);
  if (n == null || f == null || n >= f) return '';
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(CAL_FLOOR_YMD);
  return Number(m[1]) + '년 ' + Number(m[2]) + '월 ' + Number(m[3]) + '일부터 고를 수 있어요.';
}
function handleChangeWeddingHold(body) { _gsr_();
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  var d = String((body && body.date) || '').trim(), t = String((body && body.slot) || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return { ok: false, error: '예식 날짜를 선택해 주세요.' };
  if (WEDDING_SLOT.SLOTS.indexOf(t) === -1) return { ok: false, error: '예식 시간을 선택해 주세요.' };
  if (_ymdNum(d) < _ymdNum(_kstYmd(new Date()))) return { ok: false, error: '예식일은 오늘 이후로 선택해 주세요.' };
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요. (서버 혼잡)' }; }
  try {
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
    var cust = findCustomerByCode(code);                 // 락 안 최신 재읽기 — s.row 스냅샷을 쓰면 그 사이 관리자가 쓴 영수증발행 등이 통째 유실됨
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
    var rec = _parseJsonSafe(cust.get('동의기록'));
    if (!rec.가예약 || (rec.가예약.status !== '요청' && rec.가예약.status !== '승인')) return { ok: false, error: '변경할 임시 고정이 없습니다.' };
    if (rec.가예약.date === d && rec.가예약.slot === t) return { ok: true, same: true };
    var _flH = _calFloorBad_(d, [rec.가예약.date, _ymdOf(cust.get('예식일'))]); if (_flH) return { ok: false, error: _flH };   // [CAL_FLOOR_SRV_1130] 새 날짜만 · 지금 임시고정 날짜는 그대로
    if (_weddingSlotTaken(sheet, colOf, d, t, code)) return { ok: false, error: '그 시간은 지금 선택이 어려워요. 다른 시간을 선택해 주세요.' };
    _holdCalDelete(rec.가예약);   // 기존 승인분 캘린더 이벤트 정리(새 일정은 재승인 시 생성)
    rec.가예약 = { date: d, slot: t, status: '요청', at: fmtKST(new Date()) };
    touchCustomer(sheet, colOf, cust.num, { '동의기록': JSON.stringify(rec) });
    _recordHandler(code, '고객 예식일 임시고정 변경 요청 · ' + d + ' ' + t);
    notifyKakao('admin.holdRequest', code, { date: d, slot: t });   // 관리자: 재승인 필요
    return { ok: true };
  } finally { try { lock.releaseLock(); } catch (e) {} }
}
// [임시고정 셀프 관리] 취소 — 가예약 제거(슬롯 반환) + 관리자 인지.
function handleCancelWeddingHold(body) { _gsr_();
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요. (서버 혼잡)' }; }
  try {
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
    var cust = findCustomerByCode(code);                 // 락 안 최신 재읽기 — 가예약 외 키(영수증발행 등) 보존
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
    var rec = _parseJsonSafe(cust.get('동의기록'));
    if (!rec.가예약) return { ok: true, already: true };
    var _d = rec.가예약.date, _s2 = rec.가예약.slot;
    _holdCalDelete(rec.가예약);
    delete rec.가예약;
    touchCustomer(sheet, colOf, cust.num, { '동의기록': Object.keys(rec).length ? JSON.stringify(rec) : '' });
    _recordHandler(code, '고객 예식일 임시고정 취소 · ' + (_d || '') + ' ' + (_s2 || ''));
    notifyStudio('[플랫폼] 예식일 임시고정 고객 취소', code + ' · ' + (_d || '') + ' ' + (_s2 || ''));
    return { ok: true };
  } finally { try { lock.releaseLock(); } catch (e) {} }
}
/* ★[BIRTH_REAL 2026-10-09 점검 C-9] 계약서 당사자 생년월일 — 달력에 있는 날짜(2/31 · 4/31 거절)이고 1930-01-01 ~ 오늘(한국 날짜) 기준 만 19세 사이만 받는다.
   ★[BIRTH_ADULT19 2026-10-09] 하한은 만 19세 — 민법상 성년(제4조)이 19세라 18세의 계약은 법정대리인 동의 없이 취소될 수 있다(제5조 · 혼인으로 성년이 되는 것은 계약 뒤의 일). 사장님 결정함에 올림(18 로 원하시면 아래 숫자와 글 두 곳).
   화면의 연 · 월 · 일 세 칸은 달마다 31일까지 열려 있어 서버가 마지막 문이다 · 이미 받아 둔 값은 건드리지 않는다(새로 보낸 값만 본다).
   거절은 입력 확인이라 코드를 붙이지 않는다(글이 곧 까닭 · ERR_CODES 0) · 빈 값은 위 «입력해 주세요»가 먼저 받는다 */
function _birthBad(v, who) { _gsr_();
  v = String(v == null ? '' : v).trim();
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); if (!m) return who + ' 생년월일을 다시 골라 주세요.';
  var y = +m[1], mo = +m[2], d = +m[3], dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return who + ' 생년월일이 달력에 없는 날짜예요. 다시 골라 주세요.';
  var t = _kstYmd(new Date()), lim = (+t.slice(0, 4) - 19) + t.slice(4);   // [BIRTH_ADULT19] 오늘 한국 날짜의 19년 전 — 그날까지 태어났으면 만 19세(2/29 는 글자 비교라 2/28 까지)
  if (v > lim) return who + ' 생년월일을 다시 확인해 주세요. 만 19세 이상만 계약할 수 있어요.';
  if (v < '1930-01-01') return who + ' 생년월일을 다시 확인해 주세요.';
  return '';
}
function handleRequestContract(body) { _gsr_();
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  var info = (body && body.info) || {};
  var wed = String(info.weddingDate || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(wed)) return { ok: false, error: '예식일을 선택해 주세요.' };
  var todayNum = _ymdNum(_kstYmd(new Date())), wedNum = _ymdNum(wed);
  if (wedNum != null && todayNum != null && wedNum < todayNum) return { ok: false, error: '예식일은 오늘 이후로 선택해 주세요.' };
  var wT = String(info.weddingTime || '').trim();
  if (WEDDING_SLOT.SLOTS.indexOf(wT) === -1) return { ok: false, error: '예식 시간대를 선택해 주세요.' };
  var gB = String(info.groomBirth || '').trim(), bB = String(info.brideBirth || '').trim();
  var gA = String(info.groomAddr || '').trim(), bA = String(info.brideAddr || '').trim();
  if (!gB || !bB) return { ok: false, error: '신랑·신부 생년월일을 입력해 주세요.' };
  var _bBad = _birthBad(gB, '신랑') || _birthBad(bB, '신부'); if (_bBad) return { ok: false, error: _bBad };   // [BIRTH_REAL] 달력에 있는 날짜 · 1930년 ~ 만 19세(BIRTH_ADULT19)
  if (!gA || !bA) return { ok: false, error: '신랑·신부 주소를 입력해 주세요.' };
  if (info.consent !== true && String(info.consent) !== 'true') return { ok: false, error: '개인정보 수집·이용에 동의해 주세요.' };
  /* ★[PHONE_LEN_SRV 2026-10-09 A~Z 점검 2라운드 D2-4] 적은 신랑 · 신부 연락처(비우면 가입 연락처)는 길이만 느슨하게 본다 — 신청서와 같은 받침(00_platform-config _phoneLenOk_) · 거절(C0) */
  var _gPh = String(info.groomPhone || '').trim(), _bPh = String(info.bridePhone || '').trim();
  if (typeof _phoneLenOk_ === 'function') { if (_gPh && !_phoneLenOk_(_gPh)) return { ok: false, error: '신랑 연락처를 다시 확인해 주세요.' }; if (_bPh && !_phoneLenOk_(_bPh)) return { ok: false, error: '신부 연락처를 다시 확인해 주세요.' }; }
  var _crBad = _crReject(info.cashReceipt); if (_crBad) return _crBad;   // [CR_NUM_VALID] 휴대폰 · 사업자번호만(빈 값은 자진발급)
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요. (서버 혼잡)' }; }
  try {
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
    var cust = findCustomerByCode(code);
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
    if (String(cust.get('현재단계') || '').trim() !== '상담완료') return { ok: false, error: '아직 계약서 요청 단계가 아닙니다.' };
    var _cs = String(cust.get('계약상태') || '').trim();
    if (_cs === '발송' || _cs === '서명완료') return { ok: false, error: '이미 계약이 진행 중입니다.' };   // '미발송'(가입 기본값·만료 후)은 재요청 허용
    var rec = _parseJsonSafe(cust.get('동의기록'));
    var _flC = _calFloorBad_(wed, [_ymdOf(cust.get('예식일')), rec.가예약 && rec.가예약.date, rec.계약정보 && rec.계약정보.weddingDate]); if (_flC) return { ok: false, error: _flC };   // [CAL_FLOOR_SRV_1130] 저장된 예식일 · 임시고정 · 앞 계약 요청 날짜는 그대로
    if (_weddingSlotTaken(sheet, colOf, wed, wT, code)) return { ok: false, error: '선택하신 예식 시간이 이미 마감됐어요. 다른 날짜·시간을 선택해 주세요.' };
    // [임시고정 연동] 요청한 예식 일정이 잡아둔 가예약과 다르면 — 이제 요청이 기준이므로 가예약 자동 해제(다른 슬롯이 몰래 점유로 남지 않게). 같으면 서명 전까지 슬롯 보호용으로 유지.
    if (rec.가예약 && (rec.가예약.date !== wed || rec.가예약.slot !== wT)) {
      var _ohd = rec.가예약.date, _ohs = rec.가예약.slot;
      _holdCalDelete(rec.가예약);
      delete rec.가예약;
      try { _recordHandler(code, '계약 요청 일정(' + wed + ' ' + wT + ')과 달라 임시고정 자동 해제 · ' + (_ohd || '') + ' ' + (_ohs || '')); } catch (e) {}
    }
    // [캘린더·점유 연동] 계약서 요청 = 그 일정 선점 — 가예약(승인)으로 자동 등록해 더블부킹 차단 + 구글 캘린더 [가예약] 표시(서명 시 [예식확정] 전환 · 14일 미서명 시 자동 만료).
    if (!rec.가예약) {
      rec.가예약 = { date: wed, slot: wT, status: '승인', requestedAt: fmtKST(new Date()), approvedAt: fmtKST(new Date()), expires: _shiftYmd(_kstYmd(new Date()), 14), source: '계약요청' };
      _holdCalCreate(cust, rec.가예약);
      try { _recordHandler(code, '계약 요청 일정 자동 선점(가예약 승인) · ' + wed + ' ' + wT); } catch (e) {}
    } else {   // 같은 날짜·슬롯의 기존 가예약 — 미승인이면 승격, 이벤트 없으면 백필
      if (rec.가예약.status !== '승인') { rec.가예약.status = '승인'; rec.가예약.approvedAt = fmtKST(new Date()); rec.가예약.expires = rec.가예약.expires || _shiftYmd(_kstYmd(new Date()), 14); }
      if (!rec.가예약.eventId) _holdCalCreate(cust, rec.가예약);
    }
    rec.계약정보 = { groomBirth: gB, brideBirth: bB, groomAddr: gA, brideAddr: bA,
      groomAddrRoad: String(info.groomAddrRoad || '').trim(), groomAddrDetail: String(info.groomAddrDetail || '').trim(),   // 분리 원본 · 폼 재수정 시 상세주소 칸 복원(계약서는 합본 groomAddr 사용)
      brideAddrRoad: String(info.brideAddrRoad || '').trim(), brideAddrDetail: String(info.brideAddrDetail || '').trim(),
      weddingDate: wed, weddingTime: wT, groomPhone: String(info.groomPhone || '').trim(), groomEmail: String(info.groomEmail || '').trim(), bridePhone: String(info.bridePhone || '').trim(), brideEmail: String(info.brideEmail || '').trim(), requestedAt: fmtKST(new Date()), privacyConsentAt: fmtKST(new Date()) };
    var _cr = _crNum(info.cashReceipt).slice(0, 30); if (_cr) rec.현금영수증 = _cr;   // [PHONE_AUTOFILL_82] «8210…» 을 010 으로   // 현금영수증 발급번호(선택) · 계약 충당분·중도금·잔금 발급에 공통 사용
    touchCustomer(sheet, colOf, cust.num, { '예식일': wed, '동의기록': JSON.stringify(rec) });  // 예식일=돈 계산 기준·슬롯 점유 · 당사자 정보=계약서 자동기입용
    notifyKakao('admin.contractReq', code, { weddingDate: wed });   // 관리자: 계약서 요청됨 · 발송 필요(카톡)
    return { ok: true };
  } finally { try { lock.releaseLock(); } catch (e) {} }
}
// [02-2.5] 상담완료 단계 — 계약 정보 입력/요청 카드 상태. 계약 발송 후엔 null(계약 카드가 대체).
function buildContractInfoState(r) { _gsr_();
  if (!r) return null;
  if (String(r.get('현재단계') || '').trim() !== '상담완료') return null;
  var _cs = String(r.get('계약상태') || '').trim();
  if (_cs === '발송' || _cs === '서명완료') return null;   // 발송/서명완료 → 계약 카드로 ('미발송'=가입 기본값·만료 후 → 요청 폼 유지)
  var rec = _parseJsonSafe(r.get('동의기록'));
  var ci = rec.계약정보 || null;
  return {
    requested: !!ci,
    groom: String(r.get('신랑이름') || ''), bride: String(r.get('신부이름') || ''),
    phone: String(r.get('연락처') || ''), email: String(r.get('이메일') || ''),
    weddingDate: ci ? (ci.weddingDate || '') : _ymdOf(r.get('예식일')),
    weddingTime: ci ? (ci.weddingTime || '') : '',
    groomBirth: ci ? (ci.groomBirth || '') : '', brideBirth: ci ? (ci.brideBirth || '') : '',
    groomAddr: ci ? (ci.groomAddr || '') : '', brideAddr: ci ? (ci.brideAddr || '') : '',
    groomAddrRoad: ci ? (ci.groomAddrRoad || '') : '', groomAddrDetail: ci ? (ci.groomAddrDetail || '') : '',
    brideAddrRoad: ci ? (ci.brideAddrRoad || '') : '', brideAddrDetail: ci ? (ci.brideAddrDetail || '') : '',
    cashReceipt: _cashReceiptOf(r),
    requestedAt: ci ? (ci.requestedAt || '') : '',
    /* [CI_CONTACTS 2026-09-26 마이페이지 점검 pay-8 · 사장님 결정 ㉗] 요청 때 적은 신랑·신부 연락처·이메일(동의기록.계약정보 사본)을 내려준다.
       「입력 정보 수정」 폼이 이 값으로 칸을 채운다 — ★키 이름 고정(groomPhone·groomEmail·bridePhone·brideEmail · 화면이 이 이름으로 읽는다).
       전엔 안 내려줘서 수정 폼이 신부 칸을 비운 채 열렸고, 그대로 다시 보내면 handleRequestContract 가 계약정보를 통째로 새로 써
       신부 연락처·이메일이 지워지고 신랑 칸은 가입 연락처로 돌아갔다(서명할 계약서 당사자 칸이 빈다).
       ★여기서 가입 연락처로 메우지 않는다 — 없으면 빈 값이고, 화면이 phone·email 로 폴백한다(옛 서버에서도 같은 길).
       admin.gs 의 연락처 정정(CONTACT_SHADOW 규칙)이 고치는 바로 그 사본이다 — 관리자가 연락처를 정정하면 여기에도 그 값이 보인다.
       ★그 규칙 이름을 대괄호로 적지 않는다 — 대괄호 표식은 «이 파일의 표식»으로 세어져 점검 목록 짝 검사가 붉어진다(deploycheck-sim 8번). */
    groomPhone: ci ? String(ci.groomPhone || '') : '', groomEmail: ci ? String(ci.groomEmail || '') : '',
    bridePhone: ci ? String(ci.bridePhone || '') : '', brideEmail: ci ? String(ci.brideEmail || '') : ''
  };
}

// [02-3b] 계약서 재발송 요청(고객) — 서명 기한 만료 화면의 버튼. 발송 자체는 관리자(adminSendContract)가 수행, 여기선 요청 기록+알림만.
function handleRequestContractResend(body) { _gsr_();
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  var cs = String(s.row.get('계약상태') || '').trim();
  if (cs === '서명완료') return { ok: false, error: '이미 서명이 완료된 계약이에요.' };
  if (cs !== '발송' && cs !== '미발송') return { ok: false, error: '재발송을 요청할 계약서가 없어요.' };
  /* ★[CT_RESEND_ONCE 2026-10-09 점검 C-20] 요청 시각을 남기고(스크립트 속성 CTRESEND_<코드>) 24시간 안의 다시 누름은 «이미 요청함»으로 답한다 —
     관리자 알림을 두 번 보내지 않는다 · 마이페이지는 getMyState 의 contractResendAt 으로 단추를 흐리게 둔다(새로고침해도) */
  /* ★[CT_RESEND_LOCK 2026-10-09 A~Z 점검 2라운드 E2-9] 읽고 적기는 잠금 안에서 — 같은 순간 두 번 눌리면(두 기기 · 다시 보내기) 둘 다 «처음»으로 읽어 관리자 알림이 두 번 나갔다.
     잠금을 못 잡으면 아무것도 적지 않고 «다른 처리가 진행 중이에요»(C1 · 1 = 몰림) — 다시 누르면 된다 · 기록 · 알림은 잠금 밖에서(락 시간을 짧게) */
  var _rp = PropertiesService.getScriptProperties(), _rk = 'CTRESEND_' + code, _r0 = 0, _lk = LockService.getScriptLock();
  try { _lk.waitLock(10000); } catch (eL) { return { ok: false, ecode: 'C1', error: '다른 처리가 진행 중이에요 · 잠시 뒤 다시 눌러 주세요' }; }
  try { _r0 = +(_rp.getProperty(_rk) || 0);
    if (_r0 && Date.now() - _r0 < 24 * 3600e3) return { ok: true, already: true, at: fmtKST(new Date(_r0)) };
    try { _rp.setProperty(_rk, String(Date.now())); } catch (e) {}
  } finally { try { _lk.releaseLock(); } catch (eR) {} }
  _recordHandler(code, '고객 계약서 재발송 요청');
  try { notifyStudio('[플랫폼] 계약서 재발송 요청 (' + code + ')', code + ' · 고객이 만료된 계약서의 재발송을 요청했어요.'); } catch (e) {}
  notifyKakao('admin.contractReq', code, { weddingDate: _ymdOf(s.row.get('예식일')) });   // 관리자: 계약서 발송 필요(기존 키 재사용)
  return { ok: true, at: fmtKST(new Date()) };
}
/* [CT_RESEND_ONCE] 마이페이지 상태(getMyState)에 싣는 «재발송 요청 시각» — 24시간 안일 때만 'YYYY-MM-DD HH:mm'(한국 시각) · 아니면 '' (읽기만 한다) */
function _ctResendAt(code) { _gsr_();
  var _mk = '[CT_RESEND_ONCE]';
  code = String(code || '').trim(); if (!code) return '';
  var t = 0; try { t = +(PropertiesService.getScriptProperties().getProperty('CTRESEND_' + code) || 0); } catch (e) { return ''; }
  return (t && Date.now() - t < 24 * 3600e3) ? fmtKST(new Date(t)) : '';
}

// [02-3] 마이페이지 계약서 카드용 상태. 동의기록(내부 JSON) 비노출, 파생값·기한만.
//   노출: 발송(서명 카드+카운트다운) 또는 서명완료(완료+계약서 보기). 미발송 → null.
function buildContractState(r) { _gsr_();
  if (!r) return null;
  var cStatus = String(r.get('계약상태') || '').trim();
  var signedAt = String(r.get('계약서명일시') || '').trim();
  var link = String(r.get('계약서링크') || '').trim();
  var signed = (cStatus === '서명완료') || !!signedAt;
  var sent = (cStatus === '발송');
  if (!signed && !sent) return null;
  var out = {
    signed: signed,
    signedAt: signedAt,
    link: link,
    effectNotice: CONTRACT.effectNotice,
    reviewNote: CONTRACT.reviewNote
  };
  if (!signed && sent) {                                  // 서명 대기 → 기한·카운트다운(서버 기준 잔여초)
    var sentAt = _parseKstStr(r.get('계약서발송일시'));
    if (sentAt) {
      var deadlineMs = sentAt.getTime() + CONTRACT.서명기한시간 * 3600 * 1000;
      out.deadlineKst = fmtKST(new Date(deadlineMs));
      out.remainingSec = Math.max(0, Math.floor((deadlineMs - Date.now()) / 1000));
      out.expired = Date.now() > deadlineMs;
    }
  }
  // [02-3 Phase2] 마이페이지 인뷰어(openContractView)가 v1-1 계약서를 고객 정보로 채우도록 표시 필드만 노출(동의기록 JSON 원본은 비노출).
  var _rec = _parseJsonSafe(r.get('동의기록'));
  var _isSnapR = String(r.get('상품타입') || '').trim() === '웨딩스냅';
  var _ci = (_rec && _rec.계약정보) || {};
  out.fill = {
    groom: String(r.get('신랑이름') || ''),
    bride: String(r.get('신부이름') || ''),
    groomBirth: _ci.groomBirth || '',
    brideBirth: _ci.brideBirth || '',
    groomAddr: _ci.groomAddr || '',
    brideAddr: _ci.brideAddr || '',
    groomPhone: _ci.groomPhone || String(r.get('연락처') || ''),   // 신랑 연락처(미입력 시 가입 계정값으로 폴백)
    groomEmail: _ci.groomEmail || String(r.get('이메일') || ''),
    bridePhone: _ci.bridePhone || '',                              // 신부 연락처(계약정보 입력분)
    brideEmail: _ci.brideEmail || '',
    weddingDate: _ymdOf(r.get('예식일')) || (_ci.weddingDate || ''),
    weddingTime: _ci.weddingTime || '',
    weddingTimeLabel: (WEDDING_SLOT.LABELS && WEDDING_SLOT.LABELS[_ci.weddingTime]) || '',
    total: _wonNum(r.get('계약총액')),   // 문자 금액('3,500,000') 방어 — 계약 프리필이 0원으로 보이던 것 수정
    docVersion: signed ? (((_rec && _rec.계약) || {}).docVersion || (_isSnapR ? 'snap-v1.0' : 'v1.1'))
                       : (_isSnapR ? CONTRACT.snapDocVersion : CONTRACT.docVersion)   // 서명자=서명 당시 문서(기록 없는 구서명자는 각 v1.1/snap-v1.0 보존본), 미서명=현행
    // 서명상태(signed/체결일/손글씨)는 마이페이지가 기존 c.signed·c.signedAt·getSignature로 직접 채움 → 여기서 안 보냄(부하↓)
  };
  return out;
}

// [02-3] 시간 트리거 — 계약서 미서명 기한(발송+72h) 경과분 자동 파기(계약상태→미발송, 링크·발송일시 비움 + 이력).
//   ※ '자동 취소'의 여정/환불(예약금) 처리는 취소·환불 흐름에서 결정 — 여기선 계약서 offer만 파기(재발송 가능),
//      현재단계는 건드리지 않는다(상담완료 유지). 운영자: 시간 기반 트리거로 1일 1회 설치.
function expireUnsignedContracts() { _trigIn_(arguments[0]);
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { return 0; }   // 락: 고객 서명(handleSignContract)과 경쟁 방지 · 스냅샷 후 서명분이 '미발송'으로 덮이는 것 차단(다음 트리거에서 재시도)
  try {
  var sheet = getCustomersSheet();
  var colOf = buildHeaderIndex(sheet);
  var last = sheet.getLastRow();
  if (last < P.DATA_START_ROW) return 0;
  var cCol = colOf['계약상태'], sentCol = colOf['계약서발송일시'], histCol = colOf['처리이력'];
  if (!cCol || !sentCol) return 0;
  var vals = sheet.getRange(P.DATA_START_ROW, 1, last - P.DATA_START_ROW + 1, sheet.getLastColumn()).getValues();
  var n = 0, nowMs = Date.now();
  var _expList = [], _codeCol = colOf['개인코드'], _nmCol = colOf['신랑이름'];   // 파기 대상 목록(관리자 알림용)
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][cCol - 1] || '').trim() !== '발송') continue;
    var sentAt = _parseKstStr(vals[i][sentCol - 1]);
    if (!sentAt || nowMs <= sentAt.getTime() + CONTRACT.서명기한시간 * 3600 * 1000) continue;
    var rowNum = P.DATA_START_ROW + i;
    _expList.push(String((_codeCol ? vals[i][_codeCol - 1] : '') || '') + (_nmCol ? ('(' + String(vals[i][_nmCol - 1] || '') + ')') : ''));
    var upd = { '계약상태': '미발송', '계약서링크': '', '계약서발송일시': '' };
    if (histCol) {
      var prevHist = String(vals[i][histCol - 1] || '');
      var line = '[' + fmtKST(new Date()) + '] 시스템: 계약서 미서명 기한경과 자동 파기';
      upd['처리이력'] = prevHist ? (prevHist + '\n' + line) : line;
    }
    touchCustomer(sheet, colOf, rowNum, upd);
    n++;
  }
  Logger.log('expireUnsignedContracts: ' + n + '건 파기');
  // [데드엔드 방지] 파기는 고객 화면을 '계약서 준비 중'으로 되돌리므로, 관리자가 몰라서 재발송이 늦으면 양쪽 무기한 대기.
  //   파기 발생 시 관리자 메일 1통(대상 코드·이름) — 재발송 여부를 바로 판단하게. (관리자 알림=메일 전용 규칙 · _nfAdminLineEmail)
  if (n > 0) { try { if (typeof _nfAdminLineEmail === 'function') _nfAdminLineEmail('계약서 서명기한 경과 자동 파기 ' + n + '건: ' + _expList.join(', ') + ' · 고객 화면은 준비 중 상태로 돌아갔으니 재발송 여부를 확인해 주세요.'); } catch (e) {} }
  return n;
  } finally { try { lock.releaseLock(); } catch (e) {} }
}

// 'YYYY-MM-DD HH:mm'(fmtKST) → Date. appsscript.json timeZone=Asia/Seoul 전제(KST).
function _parseKstStr(s) { _gsr_();
  var m = String(s || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})/);
  if (!m) return null;
  return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], 0);
}

// ============================ 가격 엔진 (단일 출처) — Phase1 Step1-A ============================
// 예식일 → 평일/주말·공휴일 판별 → 총액 자동 제안. 관리자가 발송 시 최종 확정(보정 가능).
//   index.html 가격표와 동일: 시그니처 평일 250만·주말/공휴일 330만, 웨딩스냅 60만.   ★인상 때 이 줄도 같이 고칠 것
/* ★[PRICE_2026_08 2026-08-14 사용자 결정] 주말 280→330만 · 평일 210→240만.
   ★여기가 **단일 출처**다 — 화면·계약서·AI 지식은 이 값을 옮겨 적은 사본이므로,
     바꿀 때는 automation/tests/merge-guard.sh 의 PRICE_2026_08 목록에 적힌 곳을 함께 본다.
   ★이미 계약한 분의 금액은 Customers 의 '계약총액'에 박혀 있어 여기 값이 바뀌어도 안 움직인다
     (이 표는 새 제안서를 만들 때만 쓰인다). 구가 서명자는 계약서 보존본 archive/v1-6.html 을 연다. */
var PRICING = {
  '시그니처': { 평일: 2500000, 주말: 3300000 },
  '웨딩스냅': 600000
};
// 한국 공휴일 — 양력 고정일은 코드로 판별(항상 정확). 음력·대체공휴일만 연도별 목록.
//   ※ 음력(설·추석·석가탄신일)·대체공휴일은 매년 달라짐 → 연 1회 확인·갱신. 누락돼도 발송 시 관리자가 보정.
var HOLIDAYS_LUNAR = {
  '2025': ['2025-01-28', '2025-01-29', '2025-01-30', '2025-05-06', '2025-10-06', '2025-10-07', '2025-10-08'],
  '2026': ['2026-02-16', '2026-02-17', '2026-02-18', '2026-05-25', '2026-09-24', '2026-09-25', '2026-09-26'],
  '2027': ['2027-02-07', '2027-02-08', '2027-02-09', '2027-05-13', '2027-09-14', '2027-09-15', '2027-09-16']
};
function _isPublicHoliday(ymd) { _gsr_();
  var m = String(ymd || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) return false;
  var md = m[2] + '-' + m[3];
  if (['01-01', '03-01', '05-05', '06-06', '08-15', '10-03', '10-09', '12-25'].indexOf(md) >= 0) return true;  // 양력 고정
  return (HOLIDAYS_LUNAR[m[1]] || []).indexOf(m[0]) >= 0;   // 음력·대체(연도별)
}
function _isPremiumDay(ymd) { _gsr_();   // 주말 단가 적용일 = 토·일 또는 공휴일
  var m = String(ymd || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/); if (!m) return false;
  var dow = new Date(+m[1], +m[2] - 1, +m[3]).getDay();   // 0=일 6=토
  return (dow === 0 || dow === 6) || _isPublicHoliday(ymd);
}
// 예식일+상품 → 제안 총액. 예식일 미정이면 null(관리자 직접 선택). {total, premium, reason, weddingYmd}
function suggestContractTotal(product, weddingYmd) { _gsr_();
  product = String(product || '').trim() || '시그니처';
  if (product === '웨딩스냅') return { total: PRICING['웨딩스냅'], premium: false, reason: '웨딩스냅 정가', weddingYmd: '' };
  var m = String(weddingYmd || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  var dow = new Date(+m[1], +m[2] - 1, +m[3]).getDay();
  var dowK = ['일', '월', '화', '수', '목', '금', '토'][dow];
  var prem = _isPremiumDay(weddingYmd);
  var why = (dow === 0 || dow === 6) ? ('주말 ' + dowK + '요일') : (_isPublicHoliday(weddingYmd) ? ('공휴일 ' + dowK + '요일') : ('평일 ' + dowK + '요일'));
  return { total: prem ? PRICING['시그니처'].주말 : PRICING['시그니처'].평일, premium: prem, reason: why, weddingYmd: weddingYmd };
}

// ============================ 02-4 · 계약금 입금 ============================
// 시그니처: 계약금 10%(예약금 100,000원 차감 후 잔액을 계약 시 납부) → 중도금 40% → 잔금 50%.
// 웨딩스냅: 계약금 20%(계약 시) · 잔금 80%.
//   ★ 잔금 시점은 PAYMENT.잔금일수전 단일 출처 — 7→14 수정 시 여기 한 곳만 고치면 전체 반영.
var PAYMENT = {
  예약금: 100000,
  계약금율: 0.1,       // 계약서 §4 · 계약금 10% (예약금 100,000원 차감 후 잔액을 계약 성립 시 납부)
  중도금율: 0.4,       // 중도금 40%
  중도금일수전: 149,   // 중도금 기한 = 예식 D-149(무료 취소 종료·일정 확정 시) — 위약금 전 구간이 기수령액으로 커버되도록(2026-06-12 결정)
  잔금일수전: 9,       // 잔금 기한 = 예식 D-9 (9~1일 전 위약 50% 구간을 잔금 수령으로 커버 · 라벨·카피 파생) — ★시그니처 전용 값
  잔금일수전_스냅: 7   // ★[SNAP_BALANCE_D7 2026-08-30] 스냅 잔금 = 촬영 D-7 — 서명되는 스냅 계약서(§4 표 '촬영일 7일 전(D-7)'·§9)가 원천.
                       //   종전엔 시그니처 9를 재사용해 화면·리마인드가 계약서와 이틀 어긋났다(D-9의 근거인 시그 위약 9~1일 구간은 스냅에 없음).
};
/* ★★[PAY_LOCK_REENTRANT 2026-08-30 동시성 점검에서 잡음] 입금 «확인» 계열에는 락이 없었다.
   관리자 두 사람(또는 한 사람의 두 탭)이 같은 고객의 확인 버튼을 거의 동시에 누르면,
   둘 다 «아직 확인 아님»을 보고 통과해 동의기록(잔금확정금액·영수증기준일)을 각자 읽고 각자 써서
   나중 쓰기가 먼저 것을 덮는다 — 고객에겐 같은 카톡이 두 번 가고, 처리이력 한 줄이 사라진다.
   화면의 버튼 잠금(mBusy)은 «자기 탭 안에서만» 유효해 이걸 못 막는다.

   ★그런데 여기에 락을 그냥 넣으면 더 나빠지는 자리가 있다 — 카드결제(handleCardConfirm)는
   자기가 락을 잡은 채 이 함수들을 부른다. 안쪽 함수가 finally 에서 락을 풀면 **바깥의 남은 구간이 무방비**가 된다.
   그래서 «이 실행이 이미 보유 중이면 다시 잡지 않고, 해제도 바깥에 맡기는» 재진입 안전 헬퍼를 쓴다.
   ★카드 경로(98_pay_card)도 같은 헬퍼를 쓰게 맞춰 두었다 — 카드를 켜기 전에 고쳐야 하는 자리였다. */
var _PAY_LOCK_HELD = false;
function _payLock() { _gsr_();
  /* [PAY_LOCK_REENTRANT] ★표식은 반드시 «본문 안»에 둔다 — 99_deployCheck 가 String(함수)로 찾기 때문에
     닫는 중괄호 뒤 주석은 영영 MISS 가 된다(#607 MARK_INSIDE 와 같은 함정 · deploycheck-sim 이 잡아 줬다). */
  if (_PAY_LOCK_HELD) return { nested: true, releaseLock: function () {} };   // 바깥이 이미 보유 — 해제도 바깥이 한다
  var lk = LockService.getScriptLock();
  try { lk.waitLock(15000); } catch (e) { try { if (typeof lockBusySignal === 'function') lockBusySignal('입금확인'); } catch (_e) {} return null; }
  _PAY_LOCK_HELD = true;
  return { nested: false, releaseLock: function () { _PAY_LOCK_HELD = false; try { SpreadsheetApp.flush(); } catch (eF) {} try { lk.releaseLock(); } catch (e2) {} } };   // [LOCK_REREAD] 잠금을 풀기 전에 쓰기를 내보낸다(다음 실행이 다시 읽을 때 보이게)
}
var _PAY_LOCK_BUSY = '잠시 후 다시 시도해 주세요. (서버 혼잡)';
function _balanceDueLabel() { _gsr_(); return '예식 ' + PAYMENT.잔금일수전 + '일 전'; }
function _balanceDaysFor(r) { _gsr_(); return String(r.get('상품타입') || '').trim() === '웨딩스냅' ? PAYMENT.잔금일수전_스냅 : PAYMENT.잔금일수전; }   // [SNAP_BALANCE_D7] 상품별 잔금 D-day 단일 판정
function _midDueLabel() { _gsr_(); return '예식 ' + PAYMENT.중도금일수전 + '일 전'; }
// 상품별 어휘 — 스냅은 '예식'이 아니라 '촬영'(잔금 기한 라벨·리마인드 문구가 스냅 고객에게 어색하던 문제)
function _payWordFor(r) { _gsr_(); return String(r.get('상품타입') || '').trim() === '웨딩스냅' ? '촬영' : '예식'; }
function _balanceDueLabelFor(r) { _gsr_(); return _payWordFor(r) + ' ' + _balanceDaysFor(r) + '일 전'; }   // [SNAP_BALANCE_D7] 어휘와 함께 일수도 상품별
// 결제 기준일 — 예식일 컬럼 우선 · 비어 있으면(스냅 등 계약정보 우회 경로) 동의기록.계약정보.weddingDate 폴백(dday=null로 카드 기한·리마인드가 통째 죽던 문제)
function _payWeddingYmd(r) { _gsr_();
  var d = _ymdOf(r.get('예식일')); if (d) return d;
  try { return _ymdOf((_parseJsonSafe(r.get('동의기록')).계약정보 || {}).weddingDate) || ''; } catch (e) { return ''; }
}
// [임박 묶음 단일 판정] 계약금과 함께 받을 마일스톤 — '확인'은 물론 '완료신호'(이미 입금 신고·확인 대기)도 제외해 신고분 재청구 방지.
//   buildPaymentState(청구 표시)·handlePaymentSignal(신고 시점 스냅샷)이 같은 함수를 쓴다(청구와 기록의 단일 기준).
function _bundleKeysFor(r) { _gsr_();
  var out = [];
  if (String(r.get('상품타입') || '').trim() === '웨딩스냅') return out;
  var amounts = _journeyAmounts(r.get('계약총액'), r.get('상품타입'));
  if (!amounts) return out;
  var _dd = _balanceDDay(_payWeddingYmd(r));
  var _open = function (h) { var v = String(r.get(h) || '').trim(); return v !== '확인' && v !== '완료신호'; };
  if (_dd != null && _dd <= PAYMENT.중도금일수전 && _open('중도금상태')) out.push('중도금');
  if (_dd != null && _dd <= PAYMENT.잔금일수전 && _open('잔금상태')) out.push('잔금');
  return out;
}
// 임박 계약(예식 149일 이내 성립) 대응 — '서명 시점에 이미 기한 경과'인 계약만 '계약 시 함께 납부'로 표기.
//   계약 후 기한이 지난 단순 연체는 기한일·라벨을 유지(연체 사실이 화면에서 사라져 독촉 근거를 잃던 문제).
function _midDuePast(r) { _gsr_();
  var d = _shiftYmd(r.get('예식일'), -PAYMENT.중도금일수전);
  if (!d) return false;
  var signed = _ymdOf(r.get('계약서명일시'));
  if (signed) return d < signed;   // 임박 계약 판정 = 기한일 < 서명일
  var today = _ymdOf(fmtKST(new Date()));
  return today && d < today;   // 서명일 미기록(구데이터) 폴백 — 기존 동작 유지
}
function _midDueLabelFor(r) { _gsr_(); return _midDuePast(r) ? '계약 시 함께 납부' : _midDueLabel(); }
function _midDueDateFor(r) { _gsr_(); return _midDuePast(r) ? '' : _shiftYmd(r.get('예식일'), -PAYMENT.중도금일수전); }

// 금액 문자열 → 숫자(원). 시트에 '3,500,000'·'₩3,500,000'·'3,500,000원' 등 문자로 들어와도 숫자만 추출.
//   숫자 외 문자를 전부 제거하므로 콤마·통화기호·'원'·공백·점 구분자를 모두 흡수(NaN→0 과소청구/0원표시 방지).
function _wonNum(v) { _gsr_(); var s = String(v == null ? '' : v).replace(/[^0-9]/g, ''); return s ? Number(s) : 0; }
// 계약총액 → 단계별 금액. 상품 분기: 시그니처=3단계(10/40/50 · 계약금은 예약금 100,000원 차감 후 잔액 납부), 웨딩스냅=2단계(계약금20%·잔금80%).
function _journeyAmounts(total, product) { _gsr_();
  var t = _wonNum(total);   // 시트 문자 금액('3,500,000'·'₩3.5M' 등) 방어 · 숫자 외 문자는 제거, 없으면 0→null(표 비노출)
  if (t <= 0) return null;
  if (String(product || '').trim() === '웨딩스냅') {        // 스냅 계약서 §4 · 2단계
    var dep = Math.round(t * 0.2);
    return { 총액: t, 계약금: dep, 예약금: 0, 납부액: dep, 중도금: 0, 중도금시점: '', 잔금: t - dep, 잔금시점: '촬영 ' + PAYMENT.잔금일수전_스냅 + '일 전' };   // [SNAP_BALANCE_D7] 스냅 계약서 §4 표와 동일(구: '예식 9일 전')
  }
  var 계약금 = Math.round(t * PAYMENT.계약금율);            // 10%
  var 중도금기본 = Math.round(t * PAYMENT.중도금율);        // 40%
  var 잔금 = t - 계약금 - 중도금기본;                       // 나머지(=50%, 반올림 흡수)
  return {
    총액: t,
    계약금: 계약금,                                         // 명목 10%
    예약금: PAYMENT.예약금,
    납부액: Math.max(0, 계약금 - PAYMENT.예약금),           // 계약 성립 시 납부 = 계약금 - 예약금(충당 잔액)
    중도금: 중도금기본,                                     // 40%
    중도금시점: _midDueLabel(),
    잔금: 잔금,                                             // 50%
    잔금시점: _balanceDueLabel()
  };
}

// ============================ 02-8 · 환불 예상액 (계약서 v1-1 §7·§9·§4⑧ 단일 구현) ============================
// 시그니처 전용 — 웨딩스냅 계약서는 위약 구조가 달라 null. r=Customers 행 래퍼 · asOfYmd=기준일(YYYY-MM-DD · 없으면 오늘 KST).
//   기수령액(paid) = 입금 '확인'된 것만(완료신호 제외): 예약금 100,000(계약 전엔 Bookings 입금확인 폴백) + 계약금 잔액(서명 후 입금상태=확인 시)
//                   + 중도금·잔금(각 상태=확인 시 _journeyAmounts 금액).
//   시착 공제(4조⑧) = 진행 벌수 × 50,000원(최대 100,000원=예약금). 동의완료인데 벌수 미기록이면 공제 0으로 계산 + needCount 플래그.
//   분기: ① 계약 전(서명 전) → 위약금 없음 · 시착비만 공제(시착동의 v3 비례 원칙)
//        ② 청약철회(7조①) → 계약 성립일부터 15일 이내 + 예식 전일(dd>=1)까지 · 전액 환급에서 시착비만 공제 · 위약금 표보다 우선(4조④ 단서)
//        ③ 무상취소(7조②) → 예식일 150일 전까지(dd>=150) · 전액 환급에서 시착비만 공제
//        ④ 위약금(9조②) → 총 계약금액 기준 D-149~60 10% · 59~30 20% · 29~10 40% · 9~1 50% · 당일 이후 70%.
//           이 구간에선 시착비를 추가 차감하지 않는다(9조⑤ 위약금에 흡수 · 중복 공제 금지 — fitDeduct는 표시용으로만 반환).
//   반환: {paid, fitCount, fitDeduct, needCount, penalty, rate, rule, refund, dd, asOf}
//        / {pending:true}(계약 후 총액·예식일 미정 — 견적 불가) / null(스냅·행 없음).
function _refundQuote(r, asOfYmd) { _gsr_();
  if (!r) return null;
  var asOf = _ymdOf(asOfYmd) || _kstYmd(new Date());
  if (String(r.get('상품타입') || '').trim() === '웨딩스냅') {
    /* ★[SNAP_PENALTY_TABLE 2026-08-30] 스냅 계약서 §7·§9② 구현 — 종전 return null(시그니처 전용)이라
       서명된 위약표를 계산하는 곳이 어디에도 없었다(마이페이지 환불 예상·관리자 상세·환불 송금 큐 전부 빈칸).
       위약금 = 총 대금 × 요율(계약일+7일 이내 0% / +8일~촬영 31일 전 10% / 30~15일 20% / 14~8일 30% /
       7~3일 50% / 2~1일·당일·노쇼 70%) · 환불 = 기수령(계약금 20%+잔금 80% 확인분) − 위약금.
       상담 예약금은 스냅 원장(_journeyAmounts 예약금:0)과 동일하게 여기서 합산하지 않는다(예약 트랙에서 별도 환불).
       §9③ 촬영 개시 후 100%·§8④ 변경 래칫은 사람 판단으로 남긴다 — 구현하게 되면 이 주석을 갱신할 것. */
    var _sPaid = 0, _sReview = [];   // [REFUND_REVIEW_1106] 단정할 수 없는 자리 — «확인 필요 — 사장님 확정»
    var _sOut = function (rule, rate, penalty, refund, dd2) {
      return { paid: _sPaid, fitCount: 0, fitDeduct: 0, needCount: false,
               penalty: penalty, rate: rate, rule: rule, refund: Math.max(0, refund), dd: dd2, asOf: asOf, review: _sReview };
    };
    if (String(r.get('계약상태') || '').trim() !== '서명완료') return _sOut('계약 전', 0, 0, 0, null);
    var _sAmt = _journeyAmounts(r.get('계약총액'), '웨딩스냅');
    if (!_sAmt) return { pending: true };
    if (String(r.get('입금상태') || '').trim() === '확인') _sPaid += _sAmt.납부액;
    if (String(r.get('잔금상태') || '').trim() === '확인') _sPaid += _sAmt.잔금;
    var _sDd = _dayDiff((typeof _payWeddingYmd === 'function') ? _payWeddingYmd(r) : _ymdOf(r.get('예식일')), asOf);   // 촬영까지 남은 일수(0=당일 · 음수=지남) · 폴백은 테스트 샌드박스(부분 로드) 방어
    if (_sDd == null) return { pending: true };
    /* ★[SNAP_WITHDRAW_FROM_DOC 2026-11-06 대본 지시 3 · L11] 7조① 기산점 = «계약서(전자문서)를 받은 날»(계약서 문구 그대로).
       두 분이 받는 것은 서명을 마친 계약서(마이페이지에 그날 바로 열린다)라 그 날 = 계약서명일시로 센다 · 초일 불산입(받은 날 + 7일까지).
       서명일 기록이 없으면 단정하지 않는다(확인 필요). 표의 «계약일 + 7일»은 같은 날을 말한다. */
    var _signYmd = _ymdOf(r.get('계약서명일시'));
    var _sinceSign = _signYmd ? _dayDiff(asOf, _signYmd) : null;   // 계약서 받은 날(= 서명일)부터 지난 날
    if (!_signYmd) _sReview.push('계약서 받은 날(서명일) 기록 없음 · 청약철회 기간 확인');
    var _sDocV = String((_parseJsonSafe(r.get('동의기록')).계약 || {}).docVersion || '').trim();   // [REFUND_TERMS_SAME · L20] 옛 판이면 그 판 조건
    if (!_sDocV) _sReview.push('서명한 계약서 판 기록 없음 · 그 판 환불 조건 확인');
    else if (_sDocV !== CONTRACT.snapDocVersion && REFUND_TERMS_SAME.snap.indexOf(_sDocV) === -1) _sReview.push('옛 판(' + _sDocV + ') 서명 · 그 판 환불 조건으로 확인');
    var _sRate, _sRule;
    /* ★[SNAP_WITHDRAW_GUARD 2026-08-30 경계값 적대검증에서 잡음] 철회는 «촬영 개시 전»에만 성립한다(스냅 계약서 §7③).
       초판은 서명 후 7일만 보고 촬영일을 안 봐서, **촬영이 끝난 다음날에도 100% 환급**이 나왔다(실측: dd=-1·서명 3일째 → 전액).
       시그니처는 같은 자리에 `dd >= 1`(예식 전일까지) 가드가 있다(아래 ② 7조① 줄) — 그 가드를 스냅에도 맞춘다. */
    if (_sinceSign != null && _sinceSign >= 0 && _sinceSign <= 7 && _sDd >= 1) { _sRate = 0;    _sRule = '계약서 받은 날부터 7일 이내(청약철회 · 7조①)'; }
    else if (_sDd >= 31) { _sRate = 0.10; _sRule = '계약일 + 8일 ~ 촬영 31일 전'; }
    else if (_sDd >= 15) { _sRate = 0.20; _sRule = '촬영 30 ~ 15일 전'; }
    else if (_sDd >= 8)  { _sRate = 0.30; _sRule = '촬영 14 ~ 8일 전'; }
    else if (_sDd >= 3)  { _sRate = 0.50; _sRule = '촬영 7 ~ 3일 전'; }
    else if (_sDd >= 1)  { _sRate = 0.70; _sRule = '촬영 2 ~ 1일 전'; }
    else                 { _sRate = 0.70; _sRule = '촬영 당일 · 노쇼'; }
    /* ★[SNAP_DAY_UNSURE 2026-11-06 대본 지시 3 · L14] 촬영 당일 · 그 뒤는 «시작 전(9조② 70%)»인지 «시작 후(9조③ 100%)»인지 코드가 모른다 —
       단정하지 않고 70% 를 잠정으로 보이며 확인 필요를 붙인다(자동 확정 금지). 당일 시작 전 철회 기간 안이면 그것도 확인 */
    if (_sDd <= 0) _sReview.push(_sDd === 0 ? '촬영 당일 · 시작 전이면 70%(9조②) · 시작 후면 100%(9조③) 확인' : '촬영일 지남 · 촬영 시작 여부 확인(시작 후면 100% · 9조③)');
    if (_sDd === 0 && _sinceSign != null && _sinceSign >= 0 && _sinceSign <= 7) _sReview.push('청약철회 기간 안의 촬영 당일 · 시작 전이면 전액 환급(7조①③)');
    var _sPen = Math.round(_sAmt.총액 * _sRate);
    return _sOut(_sRule, _sRate, _sPen, _sPaid - _sPen, _sDd);
  }

  // 기수령액 — 예약금(상담 시 입금). 계약 전엔 Customers 입금상태가 비어 있으므로 Bookings 입금확인으로 폴백(_cashReceiptLedger와 동일 패턴).
  var depConfirmed = String(r.get('입금상태') || '').trim() === '확인';
  if (!depConfirmed && typeof findRowByPersonalCode === 'function') {
    try {
      var bk = findRowByPersonalCode(String(r.get('개인코드') || '').trim());
      if (bk && String(bk.get('입금확인') || '').trim() === '확인') depConfirmed = true;
    } catch (e) {}
  }
  // 시착 공제(4조⑧) — 실제 벌수(동의기록.시착.벌수) 기준. 예약금·1벌당 비용은 서명 당시 스냅샷(구버전 v1~v3 조건 보존) 우선, 없으면 현행 상수(buildFittingState와 동일 기준).
  var _fit = _parseJsonSafe(r.get('동의기록')).시착 || {};
  var _signedFit = String(r.get('시착동의상태') || '').trim() === '동의완료';
  /* ★★[OLD_SIGNER_TERMS 2026-08-25 환불 경계값 점검 F3b] 스냅샷 없는 «서명자»의 폴백은
     현행 상수가 아니라 **구서명자 약관값**(예약금 200,000 · 1벌당 70,000)이다.
     근거: 현행 서명(handleSignFittingConsent 92~94행)은 예약금·추가벌비용을 **항상** 동의기록에 남긴다 —
     그러니 서명완료인데 그 값이 없으면 스냅샷 도입 전(v1~v3) 서명자이고, 그들이 서명한 문서에는
     «예약금 200,000원 · 1벌당 70,000원»이 적혀 있다(archive/fitting-v3.html · buildFittingState 137~138행과 같은 규칙).
     종전엔 여기만 현행 상수(100,000/50,000)로 떨어져서:
       ①실제로 20만을 낸 고객의 기수령이 10만으로 적혀 **돌려줄 돈이 절반으로** 계산됐고
       ②마이페이지 시착 카드(서명본 그대로 표시)와 환불 견적이 **다른 숫자**를 말했고
       ③공제로 0원이 되는 순간 환불송금 큐·고객 화면에서 **동시에 숨어** 6만 원이 어디에도 안 보였다.
     ★서명 안 한 고객(계약 전 예약금만)은 현행 상수가 맞다 — 서명한 문서가 없다.
     ★buildFittingState 의 폴백(137~138행)과 값을 함께 바꿔야 한다 — 한쪽만 바꾸면 F3b 가 되돌아온다. */
  var _depAmt = (_signedFit && _fit.예약금 != null && !isNaN(Number(_fit.예약금)) && Number(_fit.예약금) > 0) ? Number(_fit.예약금)
    : (_signedFit ? 200000 : PAYMENT.예약금);
  var _perBul = (_signedFit && _fit.추가벌비용 != null && !isNaN(Number(_fit.추가벌비용))) ? Number(_fit.추가벌비용)
    : (_signedFit ? 70000 : FITTING_CONSENT.추가벌비용);
  var paid = depConfirmed ? _depAmt : 0;
  var fitCount = (_fit.벌수 != null && _fit.벌수 !== '' && !isNaN(Number(_fit.벌수))) ? Number(_fit.벌수) : null;
  var needCount = (fitCount == null) && _signedFit;   // 시착했는데 벌수 미기록 → 산정 보류 플래그
  /* ★[FIT_DEDUCT_FLOOR 2026-08-30] 벌수가 음수로 잘못 기록되면 공제가 «마이너스»가 되어 받은 돈보다 더 돌려주게 된다
     (실측: 벌수 -1 → 공제 -50,000 → 환불 150,000 > 기수령 100,000). 공제 하한을 0으로 잠근다. */
  var fitDeduct = Math.min(Math.max(0, fitCount || 0) * _perBul, _depAmt);

  var review = [];   // ★[REFUND_REVIEW_1106 2026-11-06 대본 지시 3] 예외가 걸리면 숫자는 잠정 · 관리자 «확인 필요 — 사장님 확정» · 자동 확정 금지
  if (needCount) review.push('시착 벌수 기록 없음');
  var feeCredit = 0;   // [CHANGE_FEE_CREDIT] 8조① 이미 받은 변경 수수료를 위약금에 충당한 몫
  function out(rule, rate, penalty, refund, dd) {   // paid는 클로저 — 중도금·잔금 가산 후 호출돼도 최신값
    return { paid: paid, fitCount: (fitCount == null ? 0 : fitCount), fitDeduct: fitDeduct, needCount: needCount,
             penalty: penalty, rate: rate, rule: rule, refund: Math.max(0, refund), dd: dd, asOf: asOf, review: review, feeCredit: feeCredit };
  }

  // ① 계약 전(계약상태!=서명완료) — 위약금 없음. 예약금에서 시착비만 공제(시착 전 취소는 전액 환불).
  if (String(r.get('계약상태') || '').trim() !== '서명완료') return out('계약 전', 0, 0, paid - fitDeduct, null);

  // 계약 후 — 총액·예식일이 있어야 구간 산정 가능. 미정(이례 데이터)이면 견적 보류.
  var amounts = _journeyAmounts(r.get('계약총액'), r.get('상품타입'));
  if (!amounts) return { pending: true };
  if (String(r.get('입금상태') || '').trim() === '확인') paid += amounts.납부액;   // 계약금 잔액(계약 시 납부 · 예약금 차감분)
  if (String(r.get('중도금상태') || '').trim() === '확인') paid += amounts.중도금;
  if (String(r.get('잔금상태') || '').trim() === '확인') {
    // [잔금 합산 정합] 확정 스냅샷(기본+인원 추가요금)을 기수령액에 반영 — _cashReceiptLedger와 동일 기준. 스냅샷 없으면 기본액(구데이터 보존)
    var _balSnap = 0; try { _balSnap = Math.round(Number(_parseJsonSafe(r.get('동의기록')).잔금확정금액) || 0); } catch (e) {}
    paid += (_balSnap || amounts.잔금);
  }
  var dd = _dayDiff(_ymdOf(r.get('예식일')), asOf);   // 예식까지 남은 일수(D-dd · 0=당일 · 음수=지남)
  if (dd == null) return { pending: true };
  var _rec0 = _parseJsonSafe(r.get('동의기록'));
  /* [REFUND_TERMS_SAME · L20] 옛 판 서명 건은 그 판 조건 — 환불 조항이 같은 판이 아니면 확인 필요(지금 서명 0건 · 자동으로 옛 판 표를 셈하지 않는다) */
  var _docV = String((_rec0.계약 || {}).docVersion || '').trim();
  if (!_docV) review.push('서명한 계약서 판 기록 없음 · 그 판 환불 조건 확인');
  else if (_docV !== CONTRACT.docVersion && REFUND_TERMS_SAME.sig.indexOf(_docV) === -1) review.push('옛 판(' + _docV + ') 서명 · 그 판 환불 조건으로 확인');
  /* ★[CHANGE_FEE_CREDIT 2026-11-06 대본 지시 3 · L11] 8조① «이미 지급한 변경 수수료는 … 위약금이 발생하는 경우 그 위약금에 충당한다».
     받은 수수료 = 변경이력의 fee(관리자가 입금 확인 뒤 «변경 확인»을 눌러 적용된 변경만 남는다 · adminConfirmWeddingChange). 위약금 한도 안에서만 충당한다. */
  var feesPaid = 0; try { (_rec0.변경이력 || []).forEach(function (h) { var f = Math.round(Number(h && h.fee) || 0); if (f > 0) feesPaid += f; }); } catch (e) {}

  /* ★★[CHANGE_RATCHET 2026-08-21 환불 경계값 점검에서 잡음] 제8조⑤ «변경을 통한 회피 금지» 구현.
     계약서 원문: «예식일이 변경된 경우에도 제7조·제9조의 기간 산정 기준일은 변경된 예식일로 한다.
       다만 변경 시점에 최초 예식일 기준으로 **이미 도달한 위약금 구간이 있는 경우, 그보다 낮은 구간은
       적용하지 아니한다**(변경을 통한 위약금 회피 방지).»
     종전 코드는 «현재 예식일»만 봤다 — 조항이 막으려던 바로 그 회피가 그대로 열려 있었다.
     재현: 330만·기수령 165만·D-19(40% 구간)에서 예식일을 1년 뒤로 변경(수수료 33만) → 즉시 취소.
       코드는 D-287 로 보고 «무상취소» → 환불 165만. 계약서대로면 40% 유지 → 환불 66만. **차액 99만원.**
       고객이 마이페이지에서 혼자 변경 요청을 넣고 관리자가 확인 한 번 누르면 성립한다.
     ★래칫 재료는 이미 있다 — 변경이력에 {from(최초 예식일), at(변경 시점)} 이 남는다(966행).
       각 변경 시점에 «그때의 from 기준 남은 일수»로 요율을 구해, 그중 가장 높은 것을 하한으로 쓴다.
     ★이 하한을 지우지 말 것. 지우면 99만원짜리 구멍이 그대로 돌아온다. */
  var _floorRate = 0, _floorWhy = '';
  try {
    var _hist = (_parseJsonSafe(r.get('동의기록')).변경이력) || [];
    for (var _hi = 0; _hi < _hist.length; _hi++) {
      var _h = _hist[_hi] || {};
      var _fromYmd = _ymdOf(_h.from && (_h.from.date || _h.from)) || null;
      var _atYmd = _ymdOf(_h.at) || null;
      if (!_fromYmd || !_atYmd) continue;                  // 근거가 없으면 하한을 세우지 않는다(추측 금지)
      var _ddThen = _dayDiff(_fromYmd, _atYmd);            // 변경 시점에 «최초 예식일»까지 남았던 일수
      if (_ddThen == null) continue;
      var _rateThen = _ddThen >= 150 ? 0 : _ddThen >= 60 ? 0.1 : _ddThen >= 30 ? 0.2 : _ddThen >= 10 ? 0.4 : _ddThen >= 1 ? 0.5 : 0.7;
      if (_rateThen > _floorRate) { _floorRate = _rateThen; _floorWhy = '변경 당시 D-' + _ddThen; }
    }
  } catch (e) {}

  // ② 7조① 청약철회 — 계약 성립일부터 15일 이내, 예식 용역 개시 전(예식 전일=dd>=1)까지.
  var signYmd = _ymdOf(r.get('계약서명일시'));
  if (feesPaid > 0 && ((signYmd && asOf <= _shiftYmd(signYmd, 15) && dd >= 1) || (dd >= 150 && _floorRate <= 0))) review.push('받은 변경 수수료 ' + feesPaid.toLocaleString() + '원 · 위약금이 없는 구간이라 돌려드릴지 확인');   // [CHANGE_FEE_CREDIT]
  if (signYmd && asOf <= _shiftYmd(signYmd, 15) && dd >= 1) return out('청약철회(7조)', 0, 0, paid - fitDeduct, dd);
  // ③ 7조② 무상취소 — 예식일 150일 전까지 위약금 없이 해제. ★단 8조⑤ 하한이 있으면 무상으로 내려가지 않는다.
  if (dd >= 150 && _floorRate <= 0) return out('무상취소(7조)', 0, 0, paid - fitDeduct, dd);
  // ④ 9조② 위약금 — 총 계약금액 기준 시기별 요율. 시착비는 위약금에 흡수(9조⑤) → 추가 차감 없음.
  var rate = dd >= 60 ? 0.1 : dd >= 30 ? 0.2 : dd >= 10 ? 0.4 : dd >= 1 ? 0.5 : 0.7;
  if (dd >= 150) rate = 0;                                  // 무상 구간인데 하한이 걸린 경우 — 아래에서 하한으로 올라간다
  if (_floorRate > rate) { rate = _floorRate; }              // [CHANGE_RATCHET] 8조⑤ — 낮은 구간으로 내려가지 않는다
  var penalty = Math.round(amounts.총액 * rate);
  feeCredit = Math.min(feesPaid, penalty);   // [CHANGE_FEE_CREDIT] 남은 위약금 = 위약금 − 받은 변경 수수료(한도 위약금)
  if (feesPaid > penalty) review.push('받은 변경 수수료가 위약금보다 ' + (feesPaid - penalty).toLocaleString() + '원 많음 · 돌려드릴지 확인');   // [CHANGE_FEE_CREDIT · FEE_OVER_PENALTY] 남는 몫을 조용히 버리지 않는다
  return out('위약금 ' + Math.round(rate * 100) + '%(9조)' + (_floorWhy && _floorRate >= rate ? (' · 8조⑤ ' + _floorWhy + ' 구간 유지') : '') + (feeCredit > 0 ? (' · 변경 수수료 ' + feeCredit.toLocaleString() + '원 충당(8조①)') : ''), rate, penalty, paid - (penalty - feeCredit), dd);
}

// [02-8] 노출 게이트 — 마이페이지(getMyState.refund)·관리자 상세(adminDetail.refundQuote) 공용.
//   돈이 들어온 뒤에만(계약 서명완료 또는 예약금 입금 확인). 취소·노쇼·미계약(종료) 단계는 null
//   — 취소 건의 실제 환불은 관리자 환불송금 큐가 취소일시 기준 _refundQuote로 따로 계산.
function buildRefundQuote(r) { _gsr_();
  if (!r) return null;
  if (STAGE_EXCEPTIONS.indexOf(String(r.get('현재단계') || '').trim()) !== -1) return null;
  var q = _refundQuote(r, null);
  if (!q) return null;                                                                       // 스냅 등
  if (String(r.get('계약상태') || '').trim() !== '서명완료' && !(q.paid > 0)) return null;   // 계약 전엔 예약금 입금(확인) 후에만
  return q;
}

// ============================ 02-9 · 예식일 변경 (계약서 v1-1 §8① 단일 구현) ============================
// 시그니처 전용 — 웨딩스냅은 촬영일 구조가 달라 미지원(기존 스냅 분기 불변 · 카카오톡 안내).
// 규칙(8조①): ① 무상취소 기간(예식 150일 전까지 · dd>=150) = 횟수 무관 무상
//             ② 예식 60일 전까지(dd>=60) = 1회(used 0)에 한해 무상
//             ③ D-60 이후 또는 2회째부터 = 총 계약금액의 10% 변경 수수료
// 경조사 등 부득이한 사유 1회 면제(8조① 단서)는 증빙 검토가 필요해 셀프 플로우 밖(카카오톡) — 화면 안내만.
// used = 동의기록.변경이력 길이(이미 '적용된' 변경 횟수). dd = 현 예식일까지 남은 일수(오늘 KST 기준).
function _changeFeeQuote(r, toYmd) { _gsr_();
  var dd = _dayDiff(_ymdOf(r.get('예식일')), _kstYmd(new Date()));
  var rec = _parseJsonSafe(r.get('동의기록'));
  var used = (rec.변경이력 && rec.변경이력.length) || 0;
  if (dd != null && dd >= 150) return { fee: 0, basis: '무상취소 기간 · 횟수 무관 무상', used: used, dd: dd };
  if (dd != null && dd >= 60 && used === 0) return { fee: 0, basis: '60일 전 1회 무상', used: used, dd: dd };
  var fee = Math.round(_wonNum(r.get('계약총액')) * 0.1);   // 숫자만 추출 후 10%(문자열 총액이 NaN→0 과소청구되던 것 방지)
  return { fee: fee, basis: '변경 수수료 10%', used: used, dd: dd };
}
// 공통 가드 — 서명완료 + 예식 전(dd>=1) + 시그니처 + 진행 중. 실패 {ok:false,error} / 통과 {ok:true,dd}.
function _changeGuard(cust) { _gsr_();
  if (String(cust.get('상품타입') || '').trim() === '웨딩스냅') return { ok: false, error: '웨딩스냅 촬영일 변경은 카카오톡으로 문의해 주세요.' };
  if (STAGE_EXCEPTIONS.indexOf(String(cust.get('현재단계') || '').trim()) !== -1) return { ok: false, error: '진행이 종료된 계약이에요. 카카오톡으로 문의해 주세요.' };
  if (String(cust.get('계약상태') || '').trim() !== '서명완료') return { ok: false, error: '계약 후에 예식일을 변경할 수 있어요.' };
  var dd = _dayDiff(_ymdOf(cust.get('예식일')), _kstYmd(new Date()));
  if (dd == null) return { ok: false, error: '예식일 정보를 찾을 수 없어요. 카카오톡으로 문의해 주세요.' };
  if (dd < 1) return { ok: false, error: '예식 당일·이후에는 변경할 수 없어요. 카카오톡으로 문의해 주세요.' };
  return { ok: true, dd: dd };
}
// 입력 검증 — toDate(YYYY-MM-DD · 실재하는 날짜 · 오늘 이후)·toSlot(화이트리스트). 실패 {ok:false,error} / 통과 {ok:true,toDate,toSlot}.
//   13월·99일 같은 형식만 맞는 값은 톱레벨 예식일(돈 계산 기준)에 들어가면 안 되므로 달력 실존까지 검증.
function _changeInput(body) { _gsr_();
  var d = String((body && body.toDate) || '').trim(), t = String((body && body.toSlot) || '').trim();
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  if (!m) return { ok: false, error: '변경할 예식 날짜를 선택해 주세요.' };
  var dt = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (dt.getUTCFullYear() !== +m[1] || dt.getUTCMonth() !== +m[2] - 1 || dt.getUTCDate() !== +m[3]) {
    return { ok: false, error: '변경할 예식 날짜를 선택해 주세요.' };
  }
  if (WEDDING_SLOT.SLOTS.indexOf(t) === -1) return { ok: false, error: '변경할 예식 시간을 선택해 주세요.' };
  if (_ymdNum(d) < _ymdNum(_kstYmd(new Date()))) return { ok: false, error: '예식일은 오늘 이후로 선택해 주세요.' };
  return { ok: true, toDate: d, toSlot: t };
}
// [02-9] 변경 견적(고객) — 날짜·슬롯 선택 시 수수료 미리 확인(쓰기 없음). 슬롯 점유 검증 포함(요청 전 차단).
function handleQuoteWeddingChange(body) { _gsr_();
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var cust = s.row;
  var g = _changeGuard(cust); if (!g.ok) return g;
  var inp = _changeInput(body); if (!inp.ok) return inp;
  var rec = _parseJsonSafe(cust.get('동의기록'));
  var fromDate = _ymdOf(cust.get('예식일')), fromSlot = (rec.계약정보 && rec.계약정보.weddingTime) || '';
  if (inp.toDate === fromDate && inp.toSlot === fromSlot) return { ok: false, error: '지금 예식 일정과 같아요. 다른 날짜·시간을 선택해 주세요.' };
  var _flQ = _calFloorBad_(inp.toDate, fromDate); if (_flQ) return { ok: false, error: _flQ };   // [CAL_FLOOR_SRV_1130] 바꿀 날짜(toDate)만 · 같은 날 시간만 바꾸기는 그대로
  var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
  var code = String(cust.get('개인코드') || '').trim();
  if (_weddingSlotTaken(sheet, colOf, inp.toDate, inp.toSlot, code)) {
    return { ok: false, error: '그 시간은 이미 다른 예약으로 마감됐어요. 다른 날짜·시간을 선택해 주세요.' };
  }
  var q = _changeFeeQuote(cust, inp.toDate);
  return { ok: true, fee: q.fee, basis: q.basis, used: q.used, dd: q.dd,
    account: (CONFIG.ACCOUNT && String(CONFIG.ACCOUNT).charAt(0) !== '[') ? CONFIG.ACCOUNT : '',
    holder: (CONFIG.ACCOUNT_HOLDER && String(CONFIG.ACCOUNT_HOLDER).charAt(0) !== '[') ? CONFIG.ACCOUNT_HOLDER : '' };
}
// [02-9] 변경 요청(고객) — 동의기록.변경요청 기록(기존 요청 있으면 덮어쓰기=재요청) + 관리자 알림. 적용은 관리자 확인(adminConfirmWeddingChange).
//   fee>0이면 payerName 필수(수수료 입금 대조용). 멱등: 같은 to로 미처리 요청이 이미 있으면 already.
function handleRequestWeddingChange(body) { _gsr_();
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  var inp = _changeInput(body); if (!inp.ok) return inp;
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요. (서버 혼잡)' }; }
  try {
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
    var cust = findCustomerByCode(code);                 // 락 안 최신 재읽기 — s.row 스냅샷을 쓰면 그 사이 기록된 다른 키 유실
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
    var g = _changeGuard(cust); if (!g.ok) return g;
    var rec = _parseJsonSafe(cust.get('동의기록'));
    var fromDate = _ymdOf(cust.get('예식일')), fromSlot = (rec.계약정보 && rec.계약정보.weddingTime) || '';
    if (inp.toDate === fromDate && inp.toSlot === fromSlot) return { ok: false, error: '지금 예식 일정과 같아요. 다른 날짜·시간을 선택해 주세요.' };
    // 멱등 — 같은 일정으로 이미 요청(미처리)돼 있으면 그대로 OK(이중 클릭·새로고침)
    if (rec.변경요청 && rec.변경요청.to && rec.변경요청.to.date === inp.toDate && rec.변경요청.to.slot === inp.toSlot) {
      return { ok: true, already: true };
    }
    var _flR = _calFloorBad_(inp.toDate, fromDate); if (_flR) return { ok: false, error: _flR };   // [CAL_FLOOR_SRV_1130] 바꿀 날짜(toDate)만
    if (_weddingSlotTaken(sheet, colOf, inp.toDate, inp.toSlot, code)) {
      return { ok: false, error: '그 시간이 방금 마감됐어요. 다른 날짜·시간을 선택해 주세요.' };
    }
    var q = _changeFeeQuote(cust, inp.toDate);           // 수수료는 '요청 시점' 기준으로 고정 기록(확인 사이 구간 이동 분쟁 방지)
    var payer = String((body && body.payerName) || '').trim();
    if (q.fee > 0 && !payer) return { ok: false, error: '변경 수수료 입금자명을 입력해 주세요.' };
    rec.변경요청 = { from: { date: fromDate, slot: fromSlot }, to: { date: inp.toDate, slot: inp.toSlot },
      fee: q.fee, basis: q.basis, payer: (q.fee > 0 ? payer : ''), at: fmtKST(new Date()) };
    touchCustomer(sheet, colOf, cust.num, { '동의기록': JSON.stringify(rec) });
    _recordHandler(code, '고객 예식일 변경 요청 · ' + fromDate + (fromSlot ? (' ' + fromSlot) : '') + ' → ' + inp.toDate + ' ' + inp.toSlot
      + (q.fee > 0 ? (' · 수수료 ' + q.fee + '원(입금자 ' + payer + ')') : ' · 무상'));
    notifyKakao('admin.changeRequest', code, { from: fromDate + ' ' + fromSlot, to: inp.toDate + ' ' + inp.toSlot, fee: q.fee, payer: payer });
    return { ok: true, fee: q.fee, basis: q.basis };
  } finally { try { lock.releaseLock(); } catch (e) {} }
}
// [02-9] 변경 요청 철회(고객) — 동의기록.변경요청 삭제(기존 예식일 유지). 멱등.
function handleCancelWeddingChange(body) { _gsr_();
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요. (서버 혼잡)' }; }
  try {
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
    var cust = findCustomerByCode(code);                 // 락 안 최신 재읽기 — 변경요청 외 키 보존
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
    var rec = _parseJsonSafe(cust.get('동의기록'));
    if (!rec.변경요청) return { ok: true, already: true };
    var _t = rec.변경요청.to || {};
    delete rec.변경요청;
    touchCustomer(sheet, colOf, cust.num, { '동의기록': Object.keys(rec).length ? JSON.stringify(rec) : '' });
    _recordHandler(code, '고객 예식일 변경 요청 철회 · ' + (_t.date || '') + ' ' + (_t.slot || ''));
    return { ok: true };
  } finally { try { lock.releaseLock(); } catch (e) {} }
}
// [02-9] 변경 확인(관리자 · admin.gs FNS 등록) — 슬롯 재검증 후 적용: 예식일(톱레벨)·계약정보 갱신 + 변경이력 push + 요청 삭제
//   + 중도금·잔금 리마인드 플래그 비움(새 예식일 기준 D-149·D-9 재안내). fee>0이면 영수증기준일.변경수수료 기록
//   (영수증 대상 메모용 — 발행 큐 연동은 다음 단계, 여기선 받은 날 기산 기록만).
function adminConfirmWeddingChange(code) {
  _requireAdmin();
  code = String(code || '').trim().toUpperCase();
  var lock = _adminLock(); if (!lock) return { ok: false, error: _LOCK_BUSY };
  try {
    var cust = findCustomerByCode(code);
    if (!cust) return { ok: false, error: '고객을 찾을 수 없습니다.' };
    if (STAGE_EXCEPTIONS.indexOf(String(cust.get('현재단계') || '').trim()) !== -1) return { ok: false, error: '진행이 종료된 고객이에요. (취소·노쇼·미계약)' };
    if (String(cust.get('계약상태') || '').trim() !== '서명완료') return { ok: false, error: '계약(서명완료) 상태가 아니에요. 남은 변경 요청은 거절로 정리해 주세요.' };   // 강제 되돌리기 등으로 계약이 풀린 행 보호 — 예식일(돈 기준) 오기록 방지
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
    var rec = _parseJsonSafe(cust.get('동의기록'));
    var req = rec.변경요청;
    if (!req || !req.to || !req.to.date) return { ok: false, error: '확인할 변경 요청이 없습니다.' };
    if (_weddingSlotTaken(sheet, colOf, req.to.date, req.to.slot, code)) {
      return { ok: false, error: '그 예식 시간이 방금 다른 예약으로 마감됐어요. 슬롯 마감 · 고객과 재조율이 필요해요.' };
    }
    var now = fmtKST(new Date());
    var fee = Math.round(Number(req.fee) || 0);
    rec.계약정보 = rec.계약정보 || {};
    rec.계약정보.weddingDate = req.to.date;              // 계약서 표시·슬롯 점유(_weddingOccupancy)의 단일 기준 갱신
    rec.계약정보.weddingTime = req.to.slot;
    rec.변경이력 = rec.변경이력 || [];
    rec.변경이력.push({ from: req.from || null, to: req.to, fee: fee, at: now });   // used(8조① 1회 무상) 산정 근거
    delete rec.변경요청;
    if (fee > 0) {
      rec.영수증기준일 = rec.영수증기준일 || {};
      rec.영수증기준일.변경수수료 = now;                 // 받은 날 기준(의무발급 5일 기한 기산 메모) — 발행 큐 연동까지는 하지 않음
    }
    var updCols = {
      '예식일': req.to.date,                             // 돈 계산(중도금 D-149·잔금 D-9)·위약 구간·슬롯 점유의 톱레벨 기준
      '동의기록': JSON.stringify(rec),
      '중도금리마인드': '',                              // 새 예식일 기준 리마인드 재안내(기발송 마킹 리셋)
      '잔금리마인드': ''
    };
    // 제작 base 동기화 — 제작 단계에서 base가 이미 저장된 고객의 일시 변경 시,
    //   buildProductionState(80)·_ensureProductionBase(85 발행 promote)가 옛 base.weddingDate/Time을
    //   우선해 청첩장·식순·다이닝 도착시간이 옛 일시로 남는 것 방지(시간은 계약 슬롯→본예식 +1h 매핑).
    var prod = _prodLoad(cust);   // PROD_ACCESSOR
    var _oldWedD = String(((prod || {}).base || {}).weddingDate || '');   // [CF_VOID_WEDDAY] 갈아 끼우기 전 날짜 — 실변경일 때만 확정을 푼다
    var _prodSyncFail = '';   // [A급1] 제작 동기화 실패를 조용히 넘기지 않는다(아래 관리자 통지·처리이력)
    if (prod && prod.base) {
      prod.base.weddingDate = req.to.date;
      var mapT = ({ '09:00': '10:00', '12:20': '13:20', '15:40': '16:40' })[String(req.to.slot || '').trim()];
      if (mapT) prod.base.weddingTime = mapT;
      /* ★★[CF_VOID_WEDDAY 2026-08-17 · 샌드박스 적대검증이 잡음] 예식일이 바뀌면 **확정은 풀린다.**
         옛 판은 여기서 base 만 갈아 끼우고 확정 기록은 그대로 뒀다. 그래서 확인서 첫 줄은 새 날짜로 다시
         그려지는데, 그 아래 도장은 **옛 날짜에 찍은 것**이 남아 "위 내용으로 확정하셨어요"라고 말했다(실측).
         부부는 새 날짜를 확정한 적이 없다 — 면책 문서로서 가장 나쁜 종류의 거짓말이다.
         ★대칭도 맞춘다: 고객이 제 이름을 고치면 이미 풀린다(80_production.gs:65 기초정보 실변경).
           예식일이 통째로 바뀌는데 안 풀릴 이유가 없다.
         ★날짜가 실제로 달라졌을 때만 — 같은 날짜로 재승인하는 경우까지 풀지 않는다. */
      if (prod.confirm && String(_oldWedD || '') !== String(req.to.date || '') && typeof _prodConfirmVoid === 'function') _prodConfirmVoid(prod);
      // ★[A급1 · PROD_COL_SPLIT] 예식일 변경 '자체'는 성공해야 하므로 여기서 return하지 않는다.
      //   대신 제작 base 동기화만 실패한 것을 잡아 관리자에게 알린다 — 이걸 삼키면 톱레벨 예식일만 바뀌고
      //   prod.base는 옛 일시로 남아 청첩장·식순·다이닝 도착시간이 옛 날짜로 도는, 바로 위 주석이 막으려던 사고가 난다.
      try {
        var _cmW = (typeof _prodColsMissing === 'function') ? _prodColsMissing(colOf) : [];
        if (_cmW.length) throw new Error('제작 트랙 컬럼 미생성: ' + _cmW.join(', ') + ' (addProdTrackColumns 실행 필요)');
        _prodStoreCols(prod, updCols, { cust: cust });   // PROD_ACCESSOR · B급1 합산 상한이 여기서도 돌게 cust 전달
      } catch (eSync) { _prodSyncFail = String((eSync && eSync.message) || eSync); }
    }
    touchCustomer(sheet, colOf, cust.num, updCols);
    if (_prodSyncFail) {   // 예식일은 바뀌었지만 제작 base가 옛 일시로 남은 상태 — 사람이 손으로 맞춰야 한다
      try { _recordHandler(code, '[예식일변경] 제작 base 동기화 실패 · ' + _prodSyncFail.slice(0, 200)); } catch (eR) {}
      try { if (typeof _nfAdminLineEmail === 'function') _nfAdminLineEmail('[예식일변경] 제작 base 동기화 실패 · ' + code + ' · 청첩장·식순·예식 후 식사가 옛 일시로 남을 수 있음 · 사유: '   /* [B2_MA_94] */  + _prodSyncFail.slice(0, 200)); } catch (eM) {}   /* [MEAL_NAME_1122] «애프터 웨딩» → «예식 후 식사» */
    }
    // ★wedchg-seat-inv 좌석 공개 조회 캐시 무효화 — 예식일이 바뀌면 하객 좌석 페이지의 '예식일'이 즉시 갱신되게(캐시 5분 대기 방지).
    //   handleSaveProductionTrack(80)과 동일한 6분 톰스톤(seatv_inv_) 패턴 — put-after-remove 레이스 차단.
    try {
      var _svTokWc = String(cust.get('좌석공유토큰') || '').trim();
      if (_svTokWc) { var _svcWc = CacheService.getScriptCache(); _svcWc.put('seatv_inv_' + _svTokWc, '1', 360); _svcWc.remove('seatv_' + _svTokWc); _svcWc.remove('seatf_' + _svTokWc); }
    } catch (e) {}
    _recordHandler(code, '예식일 변경 적용 · ' + ((req.from && req.from.date) || '') + ((req.from && req.from.slot) ? (' ' + req.from.slot) : '') + ' → ' + req.to.date + ' ' + (req.to.slot || '')
      + (fee > 0 ? (' · 수수료 ' + fee + '원(입금자 ' + (req.payer || '') + ')') : ' · 무상'));
    notifyKakao('cust.changeConfirmed', code, { date: req.to.date, slot: req.to.slot, fee: fee });
    return { ok: true, date: req.to.date, slot: req.to.slot, fee: fee };
  } finally { try { lock.releaseLock(); } catch (e) {} }
}
// [02-9] 변경 거절(관리자 · admin.gs FNS 등록) — 요청 삭제(기존 예식일 유지) + 사유 이력 + 고객 안내. 멱등.
function adminDeclineWeddingChange(code, reason) {
  _requireAdmin();
  code = String(code || '').trim().toUpperCase();
  reason = String(reason || '').trim();
  var lock = _adminLock(); if (!lock) return { ok: false, error: _LOCK_BUSY };
  try {
    var cust = findCustomerByCode(code);
    if (!cust) return { ok: false, error: '고객을 찾을 수 없습니다.' };
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
    var rec = _parseJsonSafe(cust.get('동의기록'));
    if (!rec.변경요청) return { ok: true, already: true };
    var _to = rec.변경요청.to || {};
    delete rec.변경요청;
    touchCustomer(sheet, colOf, cust.num, { '동의기록': Object.keys(rec).length ? JSON.stringify(rec) : '' });
    _recordHandler(code, '예식일 변경 거절 · ' + (_to.date || '') + ' ' + (_to.slot || '') + (reason ? (' · 사유: ' + reason) : ''));
    notifyKakao('cust.changeDeclined', code, { date: _to.date, slot: _to.slot, reason: reason });
    return { ok: true };
  } finally { try { lock.releaseLock(); } catch (e) {} }
}
// [02-9] 마이페이지 변경 카드 상태 — 계약(서명완료)·시그니처·진행 중에만. request=대기 중 요청(없으면 null).
//   used/history = 적용된 변경 횟수(변경이력 길이). eligible = 예식 전(전일까지)이라 셀프 변경 버튼 노출 가능.
function buildChangeState(r) { _gsr_();
  if (!r) return null;
  if (String(r.get('상품타입') || '').trim() === '웨딩스냅') return null;   // 시그니처 전용(스냅 분기 불변)
  if (String(r.get('계약상태') || '').trim() !== '서명완료') return null;
  if (STAGE_EXCEPTIONS.indexOf(String(r.get('현재단계') || '').trim()) !== -1) return null;
  var rec = _parseJsonSafe(r.get('동의기록'));
  var used = (rec.변경이력 && rec.변경이력.length) || 0;
  var req = rec.변경요청 || null;
  var dd = _dayDiff(_ymdOf(r.get('예식일')), _kstYmd(new Date()));
  return {
    request: req ? { from: req.from || null, to: req.to || null, fee: Math.round(Number(req.fee) || 0),
                     basis: String(req.basis || ''), payer: String(req.payer || ''), at: String(req.at || '') } : null,
    used: used,
    history: used,
    eligible: (dd != null && dd >= 1)
  };
}

// [02-4] 계약금 입금 신호(고객) → 입금자명 + 입금완료신호 + 입금상태=완료신호.
//   가드: 계약 서명완료 이후. 자동 진행 X — 관리자 통장 대조 승인(adminConfirmPayment)이 트리거.
function handlePaymentSignal(body) { _gsr_();
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  var payer = String((body && body.payerName) || '').trim();
  if (!payer) return { ok: false, error: '입금자명을 입력해 주세요.' };
  var _crBad = _crReject(body && body.cashReceipt); if (_crBad) return _crBad;   // [CR_NUM_VALID] 휴대폰 · 사업자번호만 — 받기 전에(신호 · 입금자명도 쓰지 않는다)

  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요. (서버 혼잡)' }; }
  try {
    var sheet = getCustomersSheet();
    var colOf = buildHeaderIndex(sheet);
    var cust = findCustomerByCode(code);
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };

    if (String(cust.get('계약상태') || '').trim() !== '서명완료') {
      return { ok: false, error: '계약 서명 후 입금을 진행해 주세요.' };
    }
    if (String(cust.get('입금상태') || '').trim() === '확인') {
      return { ok: true, already: true };                    // 이미 관리자 확인 완료
    }
    // [수납묶음 스냅샷] 신고 시점의 묶음 구성(화면 청구와 같은 _bundleKeysFor)을 동의기록에 고정 + 구성원 상태도 '완료신호'로.
    //   → 관리자 확인은 이 스냅샷만 확정(확인 시점 D-day 재계산 금지 — 경계를 넘긴 확인이 미수령분을 오확정하던 문제 차단)
    //   → 카드·내 내역이 신고분을 '확인 중'으로 표시(신고했는데 '대기·기한경과'로 보여 이중 입금 유도하던 문제 해소)
    var _bk = (typeof _bundleKeysFor === 'function') ? _bundleKeysFor(cust) : [];
    var rec = _parseJsonSafe(cust.get('동의기록'));
    var _prevBk = (rec.수납묶음 && rec.수납묶음.keys) || [];   // 재신고 시 기존 스냅샷과 합집합(이미 완료신호가 된 구성원이 재계산에서 빠져 스냅샷이 비는 것 방지)
    rec.수납묶음 = { keys: _prevBk.concat(_bk.filter(function (k) { return _prevBk.indexOf(k) === -1; })), at: fmtKST(new Date()) };
    var _crIn = _crNum(body && body.cashReceipt).slice(0, 40);   // [PHONE_AUTOFILL_82]   // 현금영수증(선택) — 같은 동의기록에 1회 쓰기(별도 _saveCashReceipt 호출이 이 쓰기를 덮던 순서 문제 방지)
    if (_crIn) rec.현금영수증 = _crIn;
    var upd = { '입금자명': payer, '입금완료신호': fmtKST(new Date()), '입금상태': '완료신호', '동의기록': JSON.stringify(rec) };
    if (_bk.indexOf('중도금') !== -1) upd['중도금상태'] = '완료신호';
    if (_bk.indexOf('잔금') !== -1) upd['잔금상태'] = '완료신호';
    touchCustomer(sheet, colOf, cust.num, upd);
    notifyKakao('admin.depositSignal', code, { payer: payer });   // 관리자: 계약금 입금신호 · 확인 필요(카톡)
    return { ok: true };                                      // 자동 진행 X · 관리자 승인 대기
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

// [02-4] 마이페이지 입금 카드용 상태. 계약 서명완료 + 현재단계(계약완료/입금완료)일 때 노출.
//   금액은 계약총액에서 산출(없으면 amounts=null → "디렉터 확인 후 안내"). 내부값 비노출.
// 현금영수증 번호(선택) — 동의기록 JSON에 저장(시트 컬럼 추가 불필요)·조회. 결제 카드 자동채움 + 관리자 발급용.
function _saveCashReceipt(cust, sheet, colOf, raw) { _gsr_();
  var cr = _crNum(raw).slice(0, 40);   // 숫자만 — submitSchedule·saveCashReceipt 경로와 표기 통일 · [PHONE_AUTOFILL_82] «8210…» 은 010 으로
  if (!cr || !_crOk(cr)) return;   // [CR_NUM_VALID] 틀린 꼴은 저장하지 않는다(부르는 쪽이 먼저 거절한다 · 받침)
  try { var rec = _parseJsonSafe(cust.get('동의기록')); if (String(rec.현금영수증 || '') === cr) return; rec.현금영수증 = cr; touchCustomer(sheet, colOf, cust.num, { '동의기록': JSON.stringify(rec) }); } catch (e) {}
}
/* [PHONE_AUTOFILL_82] 현금영수증 번호 정규화 — 본체 _crKR 은 00_platform-config 에 있다.
   그 파일을 아직 안 붙여넣은 상태에서도 결제 신고·계약 요청이 멈추지 않게 없으면 «숫자만 남기기»로 물러난다. */
function _crNum(v) { _gsr_();
  var _mk = '[PHONE_AUTOFILL_82]';
  return (typeof _crKR === 'function') ? _crKR(v) : String(v == null ? '' : v).replace(/[^0-9]/g, '');
}
/* ★[CR_NUM_VALID 2026-10-09 점검 C-16] 현금영수증 발급 번호는 휴대폰(01x · 10~11자리) · 사업자번호(10자리 · 세무서 번호라 0 으로 시작하지 않는다)만 받는다.
   빈 값은 «안 적음»(국세청 지정번호로 자진발급)이라 그대로 받는다 · 이미 저장된 값은 건드리지 않는다(읽기 _cashReceiptOf 는 그대로).
   받는 곳 모두 같은 규칙 — 계약 요청 · 계약금 · 중도금 · 잔금 신호 · 내 내역 저장(handleSaveCashReceipt) · 상담 신청(consultation-booking submitSchedule).
   거절은 입력 확인이라 코드를 붙이지 않는다(글이 곧 까닭 · ERR_CODES 0) */
var CR_BAD_MSG = '현금영수증 번호는 휴대폰 번호나 사업자번호(10자리)로 적어 주세요.';
function _crOk(n) { _gsr_(); n = String(n == null ? '' : n); return /^01[016789]\d{7,8}$/.test(n) || /^[1-9]\d{9}$/.test(n); }
function _crReject(raw) { _gsr_();   // 틀리면 거절 응답 · 비었거나 맞으면 null
  var _mk = '[CR_NUM_VALID]', n = _crNum(raw); return (n && !_crOk(n)) ? { ok: false, error: CR_BAD_MSG } : null; }
function _cashReceiptOf(r) { _gsr_(); try { /* [PHONE_AUTOFILL_82] 이미 «8210…» 으로 저장된 번호도 읽을 때 010 으로 — 관리자가 그 값을 홈택스에 넣는다 */ return _crNum(_parseJsonSafe(r.get('동의기록')).현금영수증 || ''); } catch (e) { return ''; } }
// [②] 현금영수증 발급 번호(소득공제용) 상시 등록/변경 — 결제 카드 밖(마이페이지 '내 내역')에서도 저장·수정. 빈값이면 등록 해제.
/* ★[REBOOK_1130 J-1129-174] «다시 예약하기» 전에 받은 예약금을 어떻게 할지 고객이 고른다(기본 없음 · 부장 11/30).
   pick = 'use'(새 예약에 씀) | 'refund'(환불은 그대로 받고 새로 냄) · 동의기록.rebookDeposit 에 남기고, 실제 반영은 새 시간을 잡을 때(submitSchedule → _rebookApply_).
   스위치 · 허용 표시(_rebookOk_)가 없거나, 환불 송금 전 예약금이 없으면 받지 않는다. */
function handleRebookPick(body) { _gsr_();   // [REBOOK_1130] 다시 예약 전 예약금 고르기(스위치가 꺼져 있으면 받지 않는다)
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  var pick = String((body && body.pick) || '');
  if (pick !== 'use' && pick !== 'refund') return { ok: false, error: '고를 수 없는 값이에요.' };
  if (typeof _rebookOk_ !== 'function' || !_rebookOk_(code)) return { ok: false, error: '지금은 다시 예약할 수 없어요. 카카오톡으로 문의해 주세요.' };
  var cr = (typeof findRowByPersonalCode === 'function') ? findRowByPersonalCode(code) : null;
  if (!cr || String(cr.get('상태') || '').trim() !== ST.CANCELLED || String(cr.get('입금확인') || '').trim() !== '확인') return { ok: false, error: '고를 예약금이 없어요.' };
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요.' }; }
  try {
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet), cust = findCustomerByCode(code);
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
    var rec = _parseJsonSafe(cust.get('동의기록'));
    if (rec.환불완료) return { ok: false, error: '이미 환불된 예약금이에요. 새 예약금으로 진행돼요.' };
    if ((rec.rebookDeposit || {}).pick === pick) return { ok: true, already: true, pick: pick };
    rec.rebookDeposit = { pick: pick, at: fmtKST(new Date()) };
    touchCustomer(sheet, colOf, cust.num, { '동의기록': JSON.stringify(rec) });
    try { _recordHandler(code, '다시 예약 예약금 고름 · ' + (pick === 'use' ? '새 예약에 씀' : '환불 받고 새로 냄')); } catch (_e) {}
    return { ok: true, pick: pick };
  } finally { try { lock.releaseLock(); } catch (e) {} }
}
function handleSaveCashReceipt(body) { _gsr_();
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  var _crBad = _crReject(body && body.cashReceipt); if (_crBad) return _crBad;   // [CR_NUM_VALID] 빈 값은 등록 해제라 그대로
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요.' }; }
  try {
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
    var cust = findCustomerByCode(code);
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
    var num = _crNum(body && body.cashReceipt).slice(0, 40);   // 휴대폰/사업자번호 · 숫자만 · [PHONE_AUTOFILL_82]
    var rec = _parseJsonSafe(cust.get('동의기록'));
    if (String(rec.현금영수증 || '') === num) return { ok: true, already: true };
    rec.현금영수증 = num;   // 빈값이면 등록 해제(자진발급 전환)
    touchCustomer(sheet, colOf, cust.num, { '동의기록': JSON.stringify(rec) });
    return { ok: true };
  } finally { try { lock.releaseLock(); } catch (e) {} }
}
/* ★★[PUBCONSENT_1129 2026-11-29 J-1129-43 · 계약서 제13조 ③ · 처리방침] 사진 공개 동의 — 결과물 단계에 마이페이지에서 고르는 옵트인.
   동의기록.pubConsent = { level: 'none'|'noface'|'face', where: ['insta','home'], groom, bride, at, ver }
   · 공개(noface · face)는 어디에 하나 이상 + 두 분 모두 동의가 있어야 저장한다(초상권은 두 분 각자에게 있다). 아니면 거절.
   · 바꿀 때마다 동의기록.pubConsentLog 에 한 줄(언제 · 무엇에서 무엇으로) · 최근 50줄.
   · 공개 → 쓰지 않음으로 바뀌면 관리자 메일 한 줄(올린 것 내리기).
   · 답하지 않은 상태 = 쓰지 않음. 화면 스위치는 assets/pub-consent.js PUBCONSENT_ON(꺼져 있으면 이 길을 부르는 화면이 없다). */
var PUB_LEVELS = { none: 1, noface: 1, face: 1 }, PUB_WHERE = { insta: 1, home: 1 };
function _pubClean_(o) {   // 화면이 보낸 값 → 저장할 꼴(모르는 값은 버린다) · null = 받을 수 없는 값
  o = o || {};
  var level = String(o.level || '');
  if (!PUB_LEVELS[level]) return null;
  if (level === 'none') return { level: 'none', where: [], groom: false, bride: false };
  var w = [], seen = {};
  (Array.isArray(o.where) ? o.where : []).forEach(function (x) { x = String(x || ''); if (PUB_WHERE[x] && !seen[x]) { seen[x] = 1; w.push(x); } });
  if (!w.length || o.groom !== true || o.bride !== true) return null;
  return { level: level, where: w.sort(), groom: true, bride: true };
}
function _pubSig_(p) { return p ? (p.level + ':' + (p.where || []).join(',')) : 'none:'; }
function buildPubConsentState(r) { _gsr_();   // [PUBCONSENT_1129] 마이페이지에 보이는 몫만(기록 줄은 안 보낸다)
  var p = _parseJsonSafe(r.get('동의기록')).pubConsent;
  if (!p || !PUB_LEVELS[p.level]) return null;
  return { level: p.level, where: (p.where || []).slice(0, 2), at: String(p.at || '') };
}
function handleSavePubConsent(body) { _gsr_();   // [PUBCONSENT_1129]
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  var want = _pubClean_(body && body.pub);
  if (!want) return { ok: false, error: '두 분 모두 동의하시고 쓸 곳을 하나 이상 골라 주세요.' };
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요.' }; }
  var revoked = false, names = '';
  try {
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
    var cust = findCustomerByCode(code);
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
    var rec = _parseJsonSafe(cust.get('동의기록'));
    var prev = rec.pubConsent || null, from = _pubSig_(prev), to = _pubSig_(want);
    if (prev && from === to) return { ok: true, already: true, pubConsent: buildPubConsentState(cust) };
    var now = fmtKST(new Date());
    want.at = now; want.ver = String((rec.계약 || {}).docVersion || '');
    rec.pubConsent = want;
    var log = Array.isArray(rec.pubConsentLog) ? rec.pubConsentLog : [];
    log.push({ at: now, from: from, to: to });
    rec.pubConsentLog = log.slice(-50);
    touchCustomer(sheet, colOf, cust.num, { '동의기록': JSON.stringify(rec) });
    revoked = !!(prev && prev.level !== 'none' && want.level === 'none');
    names = (typeof customerNames === 'function') ? customerNames(cust) : code;
    try { _recordHandler(code, '사진 공개 동의 ' + from + ' → ' + to); } catch (_e) {}
    var state = buildPubConsentState(cust);
  } finally { try { lock.releaseLock(); } catch (e) {} }
  if (revoked) { try { _nfAdminLineEmail(names + ' 님 공개 동의 거둠 · ' + code + ' · 올린 사진 · 영상 내리기'); } catch (_e) {} }   // 잠금 밖에서 보낸다
  return { ok: true, pubConsent: state, revoked: revoked };
}
// 현금영수증 발행 원장 — 결제 마일스톤(예약금/계약금·중도금·잔금)별 {입금확인 여부·금액·발행기록}. 관리자 발행 큐·카드 + 마이페이지 '내 내역'이 공통으로 쓰는 단일 소스.
//   의무발행업종 — 입금이 '확인'된 마일스톤은 현금영수증 발급 대상(미발급 20% 가산세). issued=발행완료 기록 / due=확인됐는데 미발행.
function _cashReceiptLedger(r, opts) { _gsr_();
  if (!r) return [];
  opts = opts || {};
  var isSnap = (String(r.get('상품타입') || '').trim() === '웨딩스냅');
  var amounts = _journeyAmounts(r.get('계약총액'), r.get('상품타입'));
  var issued = {}, paidBy = {};
  try { var _rec98 = _parseJsonSafe(r.get('동의기록')); issued = _rec98.영수증발행 || {}; paidBy = _rec98.결제수단 || {}; } catch (e) {}
  var target = _cashReceiptOf(r);   // 고객이 입력한 발급 대상(휴대폰/사업자번호). 빈값이면 자진발급(010-000-1234) 대상.
  function item(key, label, confirmed, amount) {
    var rec = issued[key] || null;
    // [SYNC-3] 카드결제분은 매출전표(카드사) 발급 → 현금영수증 의무발급 대상 아님(이중발급 방지). 결제수단은 카드결제 경로에서만 세팅(계좌이체=미세팅).
    var byCard = (paidBy[key] === '카드') || (key === '중도금잔금' && paidBy['중도금'] === '카드' && paidBy['잔금'] === '카드');
    return {
      key: key, label: label,
      confirmed: !!confirmed,
      amount: Math.round(Number(amount) || 0),
      target: target,
      card: byCard || undefined,     // true면 프론트·관리자 큐에서 '카드(매출전표)'로 표시하고 현금영수증 대상서 제외
      issued: rec ? { 번호: String(rec.번호 || ''), 금액: Math.round(Number(rec.금액) || 0), 대상: String(rec.대상 || ''), at: String(rec.at || '') } : null,
      due: (!!confirmed && !rec && !byCard)   // 카드는 due(현금영수증 미발행 경고)에서 제외
    };
  }
  var out = [];
  // 예약금 '받은 날'은 상담 예약 입금 — 계약(서명=입금상태 확인) 전이라도 Bookings 입금확인이면 발급 대상(기한 D+5는 받은 날 기산)
  // [RECEIPT_PAID_SPLIT 2026-07-25 사용자 지시 "실제 입금한 금액보다 많이 발급되면 안 된다"]
  //   수령 판정을 돈의 출처별로 분리한다. 예전엔 두 항목이 _depCf 하나를 공유해서,
  //   계약서 발송(계약총액 기록)~계약금 입금 확인 사이 구간에 상담 예약금 입금(Bookings)만으로
  //   '계약금 잔액'까지 수령·발행대기로 떠 실수령(10만)보다 큰 금액의 발급을 지시했다. ★단일 게이트로 되돌리지 말 것.
  //   · 예약금(상담 예약금 10만) = Bookings 입금확인 — 계약 서명 전에 이미 받은 돈(기한 D+5가 서명을 기다려주지 않음)
  //   · 계약금 잔액             = Customers 입금상태 '확인' 만 — 계약 시 실제로 들어온 현금
  var _depCf = String(r.get('입금상태') || '').trim() === '확인';   // 계약금(잔액) 실수령
  var _bkCf = _depCf;                                                // 상담 예약금 실수령
  if (!_bkCf && !isSnap) {
    if (typeof opts.bookingPaid === 'boolean') _bkCf = opts.bookingPaid;   // 호출자가 이미 아는 경우(목록 루프) — 행별 시트 조회 회피
    else if (typeof findRowByPersonalCode === 'function') {
      try { var _bkD = findRowByPersonalCode(String(r.get('개인코드') || '').trim()); if (_bkD && String(_bkD.get('입금확인') || '').trim() === '확인') _bkCf = true; } catch (e) {}
    }
  }
  out.push(item('예약금', isSnap ? '계약금' : '예약금', isSnap ? _depCf : _bkCf, isSnap ? (amounts ? amounts['계약금'] : 0) : PAYMENT.예약금));
  // [정합] 시그 '계약금 잔액'(계약금 - 예약금 · 계약 시 실입금 현금) — 원장에 없어 현금영수증 발급 대상·주간 점검에서 영구 누락되던 금액(의무발급 이행)
  if (!isSnap && amounts) {
    var _ctrRem = Math.max(0, Number(amounts['계약금'] || 0) - Number(PAYMENT.예약금 || 0));
    if (_ctrRem > 0) out.push(item('계약금', '계약금 잔액', _depCf, _ctrRem));   // ★RECEIPT_PAID_SPLIT: _bkCf 아님 — 상담 예약금만 받은 상태에서 뜨면 초과 발급
  }
  // 묶음 입금(임박 계약): 중도금·잔금이 같은 확인일시로 기록됐으면 한 번의 이체 → 영수증도 1건(합산)으로
  var _mCf = String(r.get('중도금상태') || '').trim() === '확인', _bCf = String(r.get('잔금상태') || '').trim() === '확인';
  var _mAt = String(r.get('중도금확인일시') || '').trim(), _bAt = String(r.get('잔금확인일시') || '').trim();
  var _combo = !isSnap && _mCf && _bCf && _mAt && _mAt === _bAt;
  // [잔금 합산 정합] 확인건=확정 시점 스냅샷(잔금확정금액 · 없으면 기본=구데이터 보존) / 미확인 표시용=기본+현재 인원 추가금
  var _bSnap = 0; try { _bSnap = Math.round(Number(_rec98.잔금확정금액) || 0); } catch (e) {}
  var _bXn = (typeof _balanceExtraInfo === 'function') ? _balanceExtraInfo(r) : { amount: 0 };
  var _balAmt = _bCf ? (_bSnap || (amounts ? amounts['잔금'] : 0)) : ((amounts ? amounts['잔금'] : 0) + (_bXn.amount || 0));
  if (_combo) {
    out.push(item('중도금잔금', '중도금·잔금', true, (amounts ? amounts['중도금'] : 0) + _balAmt));
  } else {
    if (!isSnap) out.push(item('중도금', '중도금', _mCf, amounts ? amounts['중도금'] : 0));
    out.push(item('잔금', '잔금', _bCf, _balAmt));
  }
  // 추가 보정(과세 용역·10만원↑ 현금 의무발급) — 결제 '완료'된 건만 원장에(금액 0=미신청은 행 자체 생략). 총액 외 별도 매출이라 결제 진행률에는 미합산.
  var _exAmt = Math.round(Number(r.get('추가보정금액')) || 0);
  if (_exAmt > 0 && ['완료', '결제대기'].indexOf(String(r.get('추가보정상태') || '').trim()) !== -1) {
    out.push(item('추가보정', '추가 보정', String(r.get('추가보정상태') || '').trim() === '완료', _exAmt));
  }
  // [B-6] 고아 발행기록 — 발행 뒤 확인 구성이 바뀌어(콤보↔개별 등) 현재 원장 키와 어긋난 기록도 노출.
  //   숨기면 발행 취소 경로가 사라져 정리 불가 → orphan 플래그로 카드에 표시(취소 후 현행 기준 재발행 안내).
  var _outKeys = {}; out.forEach(function (o) { _outKeys[o.key] = true; });
  Object.keys(issued).forEach(function (k) {
    if (_outKeys[k]) return;
    var _rec = issued[k] || {};
    out.push({ key: k, label: ({ '중도금잔금': '중도금·잔금' }[k] || k), confirmed: false,
      amount: Math.round(Number(_rec.금액) || 0), target: target,
      issued: { 번호: String(_rec.번호 || ''), 금액: Math.round(Number(_rec.금액) || 0), 대상: String(_rec.대상 || ''), at: String(_rec.at || '') },
      due: false, orphan: true });
  });
  return out;
}
function buildPaymentState(r) { _gsr_();
  if (!r) return null;
  if (String(r.get('계약상태') || '').trim() !== '서명완료') return null;   // 계약 서명 전 → 카드 없음
  var stage = String(r.get('현재단계') || '').trim();
  var iStatus = String(r.get('입금상태') || '').trim() || '대기';
  var confirmed = iStatus === '확인';
  // [③-4→개정] 서명완료 + 미확인이면 단계와 무관하게 결제 카드 유지 — 관리자가 단계를 되돌리거나 강제 이동해도
  //   고객이 계좌·입금신고·확인중 UI를 잃고 '준비 중' 데드엔드에 갇히지 않게. 단 취소·노쇼·미계약(예외 단계)은 청구 중단(숨김).
  var _excP = (typeof STAGE_EXCEPTIONS !== 'undefined' && STAGE_EXCEPTIONS.indexOf(stage) !== -1);
  if (_excP && !confirmed) return null;
  var amounts = _journeyAmounts(r.get('계약총액'), r.get('상품타입'));
  // [임박 계약 일괄 수납] 기한이 이미 닥친 결제는 계약금과 한 번에 받는다(쪼개 받기 방지 · 계약서 §4④).
  //   D-149 이내 성립 → +중도금 · D-9 이내 → +잔금까지(사실상 전액). 이미 '확인'된 단계는 제외. 법적 구조(10/40/50)는 그대로, 수납만 묶음.
  var bundle = _bundleKeysFor(r);   // 단일 판정 — '완료신호'(신고·확인 대기)도 제외해 신고분을 bundleTotal에 재합산·재청구하지 않음
  var bundleTotal = amounts ? (amounts.납부액
    + (bundle.indexOf('중도금') !== -1 ? amounts.중도금 : 0)
    + (bundle.indexOf('잔금') !== -1 ? amounts.잔금 : 0)) : null;
  // 신고된 묶음 — 고객이 '입금했어요'를 누른 시점의 스냅샷(동의기록.수납묶음). 확인중 문구가 '계약금만 확인 중'으로 축소되지 않게 프론트에 전달.
  var signaledBundle = [];
  if (iStatus === '완료신호') { try { var _rp = _parseJsonSafe(r.get('동의기록')).수납묶음; if (_rp && _rp.keys && _rp.keys.length) signaledBundle = _rp.keys; } catch (e) {} }
  return {
    status: iStatus,                          // 대기 / 완료신호 / 확인
    confirmed: confirmed,
    signaledBundle: signaledBundle,           // 신고 시점 묶음 구성(완료신호일 때만 · []면 계약금 단독 신고)
    payerName: String(r.get('입금자명') || '').trim(),
    cashReceipt: _cashReceiptOf(r),
    amounts: amounts,                         // {계약금,납부액,중도금,잔금,...} 또는 null
    bundle: bundle,                           // 계약 시 함께 받는 마일스톤(임박 계약) — []면 평시
    bundleTotal: bundleTotal,                 // 이번에 입금할 합계(납부액+묶음) 또는 null
    midConfirmed: String(r.get('중도금상태') || '').trim() === '확인',
    balConfirmed: String(r.get('잔금상태') || '').trim() === '확인',
    account: (CONFIG.ACCOUNT && String(CONFIG.ACCOUNT).charAt(0) !== '[') ? CONFIG.ACCOUNT : '',
    holder: (CONFIG.ACCOUNT_HOLDER && String(CONFIG.ACCOUNT_HOLDER).charAt(0) !== '[') ? CONFIG.ACCOUNT_HOLDER : ''
  };
}

// ============================ 02-5 · 잔금 (결제 마일스톤 — 단계 아님) ============================
// 잔금 = 총액(시그 50%·스냅 80%). 예식(촬영) D-잔금일수전(PAYMENT·현행 9일) 마감 · 미리 입금 가능. 상태: 대기→완료신호→확인(관리자 통장 대조).
//   현재단계는 안 바꿈 → 제작 편집 계속 가능. 계좌는 계약금과 동일(CONFIG.ACCOUNT).
function _balanceDDay(weddingDate) { _gsr_();
  var m = String(weddingDate || '').trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  var w = new Date(+m[1], +m[2] - 1, +m[3]); w.setHours(0, 0, 0, 0);
  var today = new Date(); today.setHours(0, 0, 0, 0);
  return Math.round((w - today) / 86400000);   // 남은 일수(음수=지남)
}
// 예식일 ± N일 → YYYY-MM-DD (TZ 무관 · UTC 산술). 중도금/잔금 입금 마감일 산출. 예식일 미정이면 ''.
function _shiftYmd(weddingYmd, deltaDays) { _gsr_();
  var m = String(weddingYmd || '').trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return '';
  var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]) + (deltaDays * 86400000));
  return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2);
}
// 마이페이지 잔금 카드 상태. 계약 서명완료 + 제작 단계에서 노출(확인이면 접힘).
// [잔금 합산] 최종확정(제작 트랙) 완료본의 스탠딩 초과 요금 — 잔금 단일 출처.
//   buildBalanceState(화면)·_payExpectedAmount(카드 금액검증)·buildLedgerState(내 내역)가 전부 이 함수를 씀 → 어긋남 원천 차단.
//   잔금 '확인' 후의 재확정 변경분은 합산하지 않음(차액은 디렉터 안내) — 호출부에서 상태 확인.
function _balanceExtraInfo(r) { _gsr_();
  var out = { finalDone: false, standing: 0, amount: 0 };
  try {
    if (!r || String(r.get('상품타입') || '').trim() === '웨딩스냅') return out;
    var d = _prodLoad(r);   // PROD_ACCESSOR
    if (!(d.tracks && d.tracks.final === '완료')) return out;
    out.finalDone = true;
    var f = d.finalDraft || {};
    out.standing = Number(f.standing) || 0;
    /* ★[STALE_EXTRA_FEE 2026-09-19 점검] 저장된 extraFee 를 그대로 믿으면 안 된다.
       확정 시점의 단가가 셀에 박혀 있어서, 2026-09-19 대표 지시로 초과단가를 50,000 → 0 으로
       내린 뒤에도 «그 전에 확정한» 고객은 잔금에 15만 원이 계속 붙었다(하객 28명 실측:
       잔금 1,050,000 이어야 하는데 1,200,000). 홈페이지·계약서는 「30명까지 추가금 없음」인데
       청구만 옛 단가였다 — 표시·광고와 실청구가 갈리는, 이번 변경이 막으려던 바로 그 사고다.
       그래서 «현행 단가로 다시 센 값»을 상한으로 쓴다. 단가를 되살리면 그때부터 다시 청구된다.
       ★내리기만 한다(Math.min) — 저장값보다 올려 받는 일은 어떤 경우에도 없어야 한다. */
    var _unit = (typeof FINAL_CONFIRM !== 'undefined' && FINAL_CONFIRM && FINAL_CONFIRM.초과단가 != null)
      ? (Number(FINAL_CONFIRM.초과단가) || 0) : null;
    var _stored = Math.max(0, Number(f.extraFee) || 0);
    out.amount = (_unit === null) ? _stored : Math.min(_stored, out.standing * _unit);
  } catch (e) {}
  return out;
}
function buildBalanceState(r) { _gsr_();
  if (!r) return null;
  if (String(r.get('계약상태') || '').trim() !== '서명완료') return null;
  var isSnap = (String(r.get('상품타입') || '').trim() === '웨딩스냅');
  var stages = isSnap ? ['입금완료', '촬영완료'] : ['입금완료', '제작중', '예식완료'];   // 스냅은 제작중 없음 · 촬영완료까지 노출
  if (stages.indexOf(String(r.get('현재단계') || '').trim()) === -1) return null;
  var bStatus = String(r.get('잔금상태') || '').trim() || '대기';
  var amounts = _journeyAmounts(r.get('계약총액'), r.get('상품타입'));
  var _wYmd = _payWeddingYmd(r);   // 예식일 비면 계약정보 폴백 — 스냅 dday=null로 기한·리마인드가 죽던 문제
  var dday = _balanceDDay(_wYmd);
  // 시그: 중도금과 함께(예식 D-45 이내)·중도금 확인 후 노출. 스냅: 2단계 결제(20/80)라 입금완료부터 바로 노출(예식일·dday 무관).
  if (!isSnap && bStatus !== '확인' && String(r.get('중도금상태') || '').trim() !== '확인' && !(dday != null && dday <= PAYMENT.잔금일수전 + 15)) return null;
  var _x = _balanceExtraInfo(r);
  var _xFee = (bStatus !== '확인') ? _x.amount : 0;   // 확인 후엔 합산 동결(차액은 디렉터 안내)
  return {
    status: bStatus,                                   // 대기 / 완료신호 / 확인
    confirmed: bStatus === '확인',
    payerName: String(r.get('잔금입금자명') || '').trim(),
    cashReceipt: _cashReceiptOf(r),
    amount: amounts ? (Number(amounts['잔금']) + _xFee) : null,   // 잔금 + 최종확정 인원 추가 요금(합산 총액)
    baseAmount: amounts ? amounts['잔금'] : null,      // 기본 잔금(산식 표기용)
    extra: _xFee > 0 ? { standing: _x.standing, amount: _xFee } : null,   // 인원 추가 내역
    extraPending: (!isSnap && !_x.finalDone && bStatus !== '확인') || false,   // 최종확정 전 안내 한 줄용
    account: (CONFIG.ACCOUNT && String(CONFIG.ACCOUNT).charAt(0) !== '[') ? CONFIG.ACCOUNT : '',
    holder: (CONFIG.ACCOUNT_HOLDER && String(CONFIG.ACCOUNT_HOLDER).charAt(0) !== '[') ? CONFIG.ACCOUNT_HOLDER : '',
    dday: dday,                                        // 예식까지 남은 일수(null=예식일 미정)
    /* ★[SNAP_BALANCE_D7] 라벨만 상품별이고 날짜·부각은 시그니처 9로 하드코딩돼 있었다 —
       스냅 고객 화면이 «촬영 7일 전»이라 말하면서 이미 지난 날짜(D-9)를 마감일로 보여 줬다(실측). 셋을 한 기준으로. */
    due: (dday != null && dday <= _balanceDaysFor(r)),  // 기한 이내(부각) · 상품별(시그 9 · 스냅 7)
    dueLabel: _balanceDueLabelFor(r),                  // 스냅은 '촬영 N일 전' 어휘
    dueDate: _shiftYmd(_wYmd, -_balanceDaysFor(r))   // 잔금 마감일 = 예식(촬영) D-잔금일수전 (YYYY-MM-DD)
  };
}
// 잔금 입금 신호(고객). 단계 전이 없음·멱등.
function handleBalanceSignal(body) { _gsr_();
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  var payer = String((body && body.payerName) || '').trim();
  if (!payer) return { ok: false, error: '입금자명을 입력해 주세요.' };
  var _crBad = _crReject(body && body.cashReceipt); if (_crBad) return _crBad;   // [CR_NUM_VALID] 휴대폰 · 사업자번호만 — 받기 전에(신호 · 입금자명도 쓰지 않는다)
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요.' }; }
  try {
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
    var cust = findCustomerByCode(code);
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
    if (String(cust.get('계약상태') || '').trim() !== '서명완료') return { ok: false, error: '계약 후 진행할 수 있어요.' };
    var _bStages = (String(cust.get('상품타입') || '').trim() === '웨딩스냅') ? ['입금완료', '촬영완료'] : ['입금완료', '제작중', '예식완료'];
    if (_bStages.indexOf(String(cust.get('현재단계') || '').trim()) === -1) return { ok: false, error: '아직 잔금 단계가 아닙니다.' };
    if (String(cust.get('잔금상태') || '').trim() === '확인') return { ok: true, already: true };
    touchCustomer(sheet, colOf, cust.num, { '잔금입금자명': payer, '잔금입금신호': fmtKST(new Date()), '잔금상태': '완료신호' });
    _saveCashReceipt(cust, sheet, colOf, body && body.cashReceipt);   // 현금영수증 번호 저장(선택)
    notifyKakao('admin.balanceSignal', code, { payer: payer });   // 관리자: 잔금 입금신호 · 확인 필요(카톡)
    return { ok: true };
  } finally { try { lock.releaseLock(); } catch (e) {} }
}
// 관리자 잔금 확인(통장 대조). 단계 전이 없음.
/* [PAY_LOCK_REENTRANT] 락 래퍼 — 본문은 코어에 그대로 두고 감싸기만 한다(카드 경로에서 오면 nested 로 통과) */
function adminConfirmBalance(code) { _requireAdmin();
  var _lk = _payLock(); if (!_lk) return { ok: false, error: _PAY_LOCK_BUSY };
  try { return _adminConfirmBalanceCore(code); } finally { _lk.releaseLock(); }
}
function _adminConfirmBalanceCore(code) { _requireAdmin();
  code = String(code || '').trim().toUpperCase();
  var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
  var cust = findCustomerByCode(code);
  if (!cust) return { ok: false, error: '고객을 찾을 수 없습니다.' };
  if (STAGE_EXCEPTIONS.indexOf(String(cust.get('현재단계') || '').trim()) !== -1) return { ok: false, error: '진행이 종료된 고객이에요. (취소·노쇼·미계약)' };   // 종료 고객 입금확인 차단(영수증 큐 오생성 방지)
  if (String(cust.get('잔금상태') || '').trim() === '확인') return { ok: true, already: true };
  // [잔금 스냅샷] 확정 시점의 합산 잔금(기본+인원 추가)을 동의기록에 고정 — 이후 인원 변경이 영수증·표시 금액을 흔들지 않게
  var _bAm = _journeyAmounts(cust.get('계약총액'), cust.get('상품타입'));
  var _bX = (typeof _balanceExtraInfo === 'function') ? _balanceExtraInfo(cust) : { amount: 0 };
  var _bRec = _parseJsonSafe(cust.get('동의기록'));
  _bRec.잔금확정금액 = Math.round((_bAm ? Number(_bAm['잔금']) || 0 : 0) + (_bX.amount || 0));
  touchCustomer(sheet, colOf, cust.num, { '잔금상태': '확인', '잔금확인일시': fmtKST(new Date()), '동의기록': JSON.stringify(_bRec) });
  notifyKakao('cust.paymentConfirmed', code, { kind: '잔금' });   // 고객 안심 알림(카톡)
  /* ★[ADM_TRACE_MONEY 2026-08-16 시뮬레이션 점검] 돈을 확인하는 동작인데 처리이력에 흔적이 없었다.
     누가 언제 확인했는지 남지 않으면 오처리를 되짚을 근거가 사라진다 — 입금 확인·환불은 이력이 곧 근거다.
     (실행으로 확인: adminConfirmMid 를 불러도 처리이력이 한 글자도 늘지 않았다.) */
  try { _recordHandler(code, '잔금 확인'); } catch (e) {}
  return { ok: true };
}
// ============================ 02-4b · 중도금 (결제 마일스톤 — 단계 아님) ============================
// 중도금 = 총액 40%. 예식 D-149 마감(무료 취소 종료 시·미리 입금 가능). 상태: 대기→완료신호→확인(관리자 통장 대조).
//   계약금(잔액)은 계약 시 별도 납부(02-4). 단계 전이 없음. 계좌는 동일(CONFIG.ACCOUNT).
function buildMidState(r) { _gsr_();
  if (!r) return null;
  if (String(r.get('상품타입') || '').trim() === '웨딩스냅') return null;   // 스냅은 2단계(계약금·잔금) · 중도금 없음
  if (String(r.get('계약상태') || '').trim() !== '서명완료') return null;
  if (['입금완료', '제작중', '예식완료'].indexOf(String(r.get('현재단계') || '').trim()) === -1) return null;
  var mStatus = String(r.get('중도금상태') || '').trim() || '대기';
  var amounts = _journeyAmounts(r.get('계약총액'), r.get('상품타입'));
  var dday = _balanceDDay(_payWeddingYmd(r));   // 예식일 셀 빈값이면 동의기록 계약정보 폴백(잔금 카드와 동일 기준)
  // 결제 시기(기한 15일 전부터) 또는 진행/완료일 때만 카드 노출 — 그 전엔 NEXT 자물쇠(인지)만.
  if (mStatus !== '완료신호' && mStatus !== '확인' && !(dday != null && dday <= PAYMENT.중도금일수전 + 15)) return null;
  return {
    status: mStatus,                                   // 대기 / 완료신호 / 확인
    confirmed: mStatus === '확인',
    payerName: String(r.get('중도금입금자명') || '').trim(),
    cashReceipt: _cashReceiptOf(r),
    amount: amounts ? amounts['중도금'] : null,        // 중도금액(40%+차액) 또는 null
    account: (CONFIG.ACCOUNT && String(CONFIG.ACCOUNT).charAt(0) !== '[') ? CONFIG.ACCOUNT : '',
    holder: (CONFIG.ACCOUNT_HOLDER && String(CONFIG.ACCOUNT_HOLDER).charAt(0) !== '[') ? CONFIG.ACCOUNT_HOLDER : '',
    dday: dday,
    due: (dday != null && dday <= PAYMENT.중도금일수전),  // 기한 이내(부각)
    dueLabel: _midDueLabelFor(r),
    dueDate: _midDueDateFor(r)   // 중도금 마감일 (YYYY-MM-DD · 임박 계약이면 빈값)
  };
}
// 중도금 입금 신호(고객). 단계 전이 없음·멱등.
function handleMidSignal(body) { _gsr_();
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  var payer = String((body && body.payerName) || '').trim();
  if (!payer) return { ok: false, error: '입금자명을 입력해 주세요.' };
  var _crBad = _crReject(body && body.cashReceipt); if (_crBad) return _crBad;   // [CR_NUM_VALID] 휴대폰 · 사업자번호만 — 받기 전에(신호 · 입금자명도 쓰지 않는다)
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요.' }; }
  try {
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
    var cust = findCustomerByCode(code);
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
    if (String(cust.get('계약상태') || '').trim() !== '서명완료') return { ok: false, error: '계약 후 진행할 수 있어요.' };
    if (['입금완료', '제작중', '예식완료'].indexOf(String(cust.get('현재단계') || '').trim()) === -1) return { ok: false, error: '아직 중도금 단계가 아닙니다.' };
    if (String(cust.get('중도금상태') || '').trim() === '확인') return { ok: true, already: true };
    var _upd = { '중도금입금자명': payer, '중도금입금신호': fmtKST(new Date()), '중도금상태': '완료신호' };
    // 잔금 함께 결제(합계) — 고객이 중도금 카드에서 '잔금도 함께'를 선택. 잔금이 아직 확인 전이면 같은 입금신호로 처리.
    if (body && body.withBalance && String(cust.get('잔금상태') || '').trim() !== '확인') {
      _upd['잔금입금자명'] = payer; _upd['잔금입금신호'] = fmtKST(new Date()); _upd['잔금상태'] = '완료신호';
    }
    touchCustomer(sheet, colOf, cust.num, _upd);
    _saveCashReceipt(cust, sheet, colOf, body && body.cashReceipt);   // 현금영수증 번호 저장(선택)
    notifyKakao('admin.midSignal', code, { payer: payer, withBalance: !!(body && body.withBalance) });   // 관리자: 중도금 입금신호 · 확인 필요(카톡)
    return { ok: true };
  } finally { try { lock.releaseLock(); } catch (e) {} }
}
// 관리자 중도금 확인(통장 대조). 단계 전이 없음.
/* [PAY_LOCK_REENTRANT] 락 래퍼 */
function adminConfirmMid(code) { _requireAdmin(); /* [B19_LOCK 2026-10-09] 입금 확인은 관리 화면 · 서명 확인한 메일 단추 · 토스 승인 확인한 카드 결제 안에서만 */
  var _lk = _payLock(); if (!_lk) return { ok: false, error: _PAY_LOCK_BUSY };
  try { return _adminConfirmMidCore(code); } finally { _lk.releaseLock(); }
}
function _adminConfirmMidCore(code) { _requireAdmin();
  code = String(code || '').trim().toUpperCase();
  var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
  var cust = findCustomerByCode(code);
  if (!cust) return { ok: false, error: '고객을 찾을 수 없습니다.' };
  if (STAGE_EXCEPTIONS.indexOf(String(cust.get('현재단계') || '').trim()) !== -1) return { ok: false, error: '진행이 종료된 고객이에요. (취소·노쇼·미계약)' };   // 종료 고객 입금확인 차단(영수증 큐 오생성 방지)
  if (String(cust.get('중도금상태') || '').trim() === '확인') return { ok: true, already: true };
  touchCustomer(sheet, colOf, cust.num, { '중도금상태': '확인', '중도금확인일시': fmtKST(new Date()) });
  notifyKakao('cust.paymentConfirmed', code, { kind: '중도금' });   // 고객 안심 알림(카톡)
  /* ★[ADM_TRACE_MONEY 2026-08-16 시뮬레이션 점검] 돈을 확인하는 동작인데 처리이력에 흔적이 없었다.
     누가 언제 확인했는지 남지 않으면 오처리를 되짚을 근거가 사라진다 — 입금 확인·환불은 이력이 곧 근거다.
     (실행으로 확인: adminConfirmMid 를 불러도 처리이력이 한 글자도 늘지 않았다.) */
  try { _recordHandler(code, '중도금 확인'); } catch (e) {}
  return { ok: true };
}
// 관리자 중도금·잔금 묶음 확인 — 임박 계약(D-9 이내)에서 고객이 한 번에 입금(withBalance)한 경우 1클릭 처리.
//   같은 확인일시(now)로 기록 → 영수증 원장도 '중도금·잔금' 1건으로 합쳐짐(_cashReceiptLedger 콤보 판정 짝).
/* [PAY_LOCK_REENTRANT] 락 래퍼 */
function adminConfirmMidBalance(code) { _requireAdmin();
  var _lk = _payLock(); if (!_lk) return { ok: false, error: _PAY_LOCK_BUSY };
  try { return _adminConfirmMidBalanceCore(code); } finally { _lk.releaseLock(); }
}
function _adminConfirmMidBalanceCore(code) { _requireAdmin();
  code = String(code || '').trim().toUpperCase();
  var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
  var cust = findCustomerByCode(code);
  if (!cust) return { ok: false, error: '고객을 찾을 수 없습니다.' };
  if (STAGE_EXCEPTIONS.indexOf(String(cust.get('현재단계') || '').trim()) !== -1) return { ok: false, error: '진행이 종료된 고객이에요. (취소·노쇼·미계약)' };
  var midOk = String(cust.get('중도금상태') || '').trim() === '확인';
  var balOk = String(cust.get('잔금상태') || '').trim() === '확인';
  if (midOk && balOk) return { ok: true, already: true };
  var now = fmtKST(new Date());
  var upd = {};
  if (!midOk) { upd['중도금상태'] = '확인'; upd['중도금확인일시'] = now; }
  if (!balOk) {
    upd['잔금상태'] = '확인'; upd['잔금확인일시'] = now;
    var _cAm = _journeyAmounts(cust.get('계약총액'), cust.get('상품타입'));   // [잔금 스냅샷] 콤보 확인도 동일 고정
    var _cX = (typeof _balanceExtraInfo === 'function') ? _balanceExtraInfo(cust) : { amount: 0 };
    var _cRec = _parseJsonSafe(cust.get('동의기록'));
    _cRec.잔금확정금액 = Math.round((_cAm ? Number(_cAm['잔금']) || 0 : 0) + (_cX.amount || 0));
    upd['동의기록'] = JSON.stringify(_cRec);
  }
  touchCustomer(sheet, colOf, cust.num, upd);
  notifyKakao('cust.paymentConfirmed', code, { kind: '중도금·잔금' });
  /* ★[ADM_TRACE_MONEY 2026-08-16 시뮬레이션 점검] 돈을 확인하는 동작인데 처리이력에 흔적이 없었다.
     누가 언제 확인했는지 남지 않으면 오처리를 되짚을 근거가 사라진다 — 입금 확인·환불은 이력이 곧 근거다.
     (실행으로 확인: adminConfirmMid 를 불러도 처리이력이 한 글자도 늘지 않았다.) */
  try { _recordHandler(code, '중도금·잔금 확인'); } catch (e) {}
  return { ok: true };
}

// [트리거·일1회] 잔금 기한(PAYMENT.잔금일수전) 예고·기한 도래 + 미확인 + 미발송 → 잔금 리마인드 1회.
function sendBalanceReminders() { _trigIn_(arguments[0]);
  var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
  if (!colOf['잔금상태'] || !colOf['잔금리마인드'] || !colOf['예식일']) return;   // 마이그레이션 전이면 중단
  var last = sheet.getLastRow(); if (last < P.DATA_START_ROW) return;
  var vals = sheet.getRange(P.DATA_START_ROW, 1, last - P.DATA_START_ROW + 1, sheet.getLastColumn()).getValues();
  var c = function (h) { return colOf[h]; };
  for (var i = 0; i < vals.length; i++) {
    var row = vals[i];
    if (String(row[c('계약상태') - 1] || '').trim() !== '서명완료') continue;
    if (['완료신호', '확인'].indexOf(String(row[c('잔금상태') - 1] || '').trim()) !== -1) continue;   // [2026-06-23] 입금 신호(완료신호)만 보내도 리마인더 멈춤 — '이미 냈는데 또 내라' 방지(관리자 확인 전이라도)
    if (['입금완료', '제작중', '촬영완료', '예식완료'].indexOf(String(row[c('현재단계') - 1] || '').trim()) === -1) continue;   // '촬영완료'=스냅 전용 단계 — 스냅 잔금도 리마인드 대상
    var flag = String(row[c('잔금리마인드') - 1] || '').trim();
    var _remR = { get: function (h) { var k = c(h); return k ? row[k - 1] : ''; } };
    var _wYmd = _payWeddingYmd(_remR);                                              // 예식일 셀 빈값이면 동의기록 계약정보로 폴백(스냅 사각 방지)
    var dday = _balanceDDay(_wYmd);
    if (dday == null) continue;
    /* ★[SNAP_BALANCE_D7] 이 트리거는 실제로 고객에게 나가는 발송이다 — 일수도 상품별이어야 한다.
       시그니처 9를 그대로 쓰던 초판은 스냅에 **이틀 일찍**(D-9) 「오늘이 납부일」을 보냈고,
       메일 본문의 「촬영 9일 전」도 계약서(D-7)와 어긋났다(실측). 아래 다섯 자리를 한 값으로 묶는다. */
    var _remDays = (typeof _balanceDaysFor === 'function') ? _balanceDaysFor(_remR) : PAYMENT.잔금일수전;
    var stagePre = (!flag && dday <= _remDays + 15 && dday > _remDays);
    var stageDue = ((!flag || flag === '예고') && dday <= _remDays);
    if (!stagePre && !stageDue) continue;
    var email = String(row[c('이메일') - 1] || '').trim();
    var amounts = _journeyAmounts(row[c('계약총액') - 1], row[c('상품타입') - 1]);
    var _isSnapRow = String(row[c('상품타입') - 1] || '').trim() === '웨딩스냅';
    var _comboRem = !_isSnapRow && ['확인', '완료신호'].indexOf(String(row[c('중도금상태') - 1] || '').trim()) === -1;   // 중도금도 미납(임박 묶음) → 합산 1통 · 완료신호(신고됨)도 청구 제외
    var _payL = _comboRem ? '중도금·잔금' : '잔금';
    var _payW = _isSnapRow ? '촬영' : '예식';                                        // 스냅은 예식일 칸에 촬영일 — 어휘도 '촬영'
    // [잔금 합산 정합] 최종확정 스탠딩 초과요금을 잔금에 포함 — 마이페이지 잔금 카드·카드결제 검증(_balanceExtraInfo 단일 출처)과 금액 일치
    var _remX = (typeof _balanceExtraInfo === 'function') ? _balanceExtraInfo(_remR) : { amount: 0 };
    var _balRem = (amounts ? Number(amounts['잔금']) || 0 : 0) + (_remX.amount || 0);
    var amtTxt = amounts ? (Number(_comboRem ? (Number(amounts['중도금']) || 0) + _balRem : _balRem).toLocaleString() + '원') : '잔금';
    var dueYmd = _shiftYmd(_wYmd, -_remDays);   // [SNAP_BALANCE_D7] 상품별 마감일
    notifyKakao(stageDue ? 'cust.balanceDue' : 'cust.balancePre', String(row[c('개인코드') - 1] || '').trim(), { dday: dday });
    if (CONFIG.SEND_BALANCE_MAIL && email) {
      try {
        if (stageDue) {
          GmailApp.sendEmail(email, '[Moment Edit] ' + _payL + ' 납부일 안내 (' + (dday >= 0 ? (_payW + ' D-' + dday) : '납부일 지남') + ')',
            _payW + '이 코앞이에요.\n' + _payL + ' ' + amtTxt + '을 ' + (dday >= _remDays ? ('오늘(' + dueYmd + ')까지') : '지금 바로') + ' 입금 부탁드립니다.\n마이페이지에서 계좌·금액을 확인하실 수 있습니다.\n\nMoment Edit');
        } else {
          GmailApp.sendEmail(email, '[Moment Edit] ' + _payL + ' 안내가 열렸어요 (납부일: ' + dueYmd + ')',
            _payW + '이 다가옵니다.\n' + _payL + ' ' + amtTxt + '의 납부일은 ' + dueYmd + ' (' + _payW + ' ' + _remDays + '일 전)입니다.\n마이페이지에 계좌·금액 안내가 열려 있어요.\n\nMoment Edit');
        }
      } catch (e) {}
    }
    sheet.getRange(P.DATA_START_ROW + i, c('잔금리마인드')).setValue(stageDue ? fmtKST(new Date()) : '예고');   // 알림 발송 → 1회 마킹(중복 방지)
  }
}
// [트리거·일1회] 예식 D-30 이내 + 중도금 미확인 + 미발송 → 중도금 리마인드 1회(잔금과 동일 패턴·컬럼 '중도금리마인드').
function sendMidReminders() { _trigIn_(arguments[0]);
  var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
  if (!colOf['중도금상태'] || !colOf['중도금리마인드'] || !colOf['예식일']) return;
  var last = sheet.getLastRow(); if (last < P.DATA_START_ROW) return;
  var vals = sheet.getRange(P.DATA_START_ROW, 1, last - P.DATA_START_ROW + 1, sheet.getLastColumn()).getValues();
  var c = function (h) { return colOf[h]; };
  for (var i = 0; i < vals.length; i++) {
    var row = vals[i];
    if (String(row[c('상품타입') - 1] || '').trim() === '웨딩스냅') continue;          // 스냅은 중도금 없음
    if (String(row[c('계약상태') - 1] || '').trim() !== '서명완료') continue;
    if (['완료신호', '확인'].indexOf(String(row[c('중도금상태') - 1] || '').trim()) !== -1) continue;   // [2026-06-23] 입금 신호(완료신호)만 보내도 리마인더 멈춤 — '이미 냈는데 또 내라' 방지(관리자 확인 전이라도)
    if (['입금완료', '제작중', '예식완료'].indexOf(String(row[c('현재단계') - 1] || '').trim()) === -1) continue;
    var flag = String(row[c('중도금리마인드') - 1] || '').trim();
    var _remR = { get: function (h) { var k = c(h); return k ? row[k - 1] : ''; } };
    var _wYmd = _payWeddingYmd(_remR);                                              // 예식일 셀 빈값이면 동의기록 계약정보로 폴백
    var dday = _balanceDDay(_wYmd);
    if (dday == null) continue;
    if (dday <= PAYMENT.잔금일수전 && ['확인', '완료신호'].indexOf(String(row[c('잔금상태') - 1] || '').trim()) === -1) continue;   // 임박 묶음 구간 — 잔금 리마인더가 '중도금·잔금' 합산 1통으로 보냄(중복 2통 방지 · 잔금 완료신호면 중도금만 단독 리마인드)
    // 2단계: ① 예고(카드 열리는 D-164) ② 기한일(D-149). 임박 계약(이미 기한 안쪽)은 기한 단계만 1회.
    var stagePre = (!flag && dday <= PAYMENT.중도금일수전 + 15 && dday > PAYMENT.중도금일수전);
    var stageDue = ((!flag || flag === '예고') && dday <= PAYMENT.중도금일수전);
    if (!stagePre && !stageDue) continue;
    var email = String(row[c('이메일') - 1] || '').trim();
    var amounts = _journeyAmounts(row[c('계약총액') - 1], row[c('상품타입') - 1]);
    var amtTxt = amounts ? (Number(amounts['중도금']).toLocaleString() + '원') : '중도금';
    var dueYmd = _shiftYmd(_wYmd, -PAYMENT.중도금일수전);
    notifyKakao(stageDue ? 'cust.midDue' : 'cust.midPre', String(row[c('개인코드') - 1] || '').trim(), { dday: dday });
    if (CONFIG.SEND_BALANCE_MAIL && email) {                                            // 메일은 결제 리마인드 공통 토글
      try {
        if (stageDue) {
          GmailApp.sendEmail(email, '[Moment Edit] 중도금 납부일 안내 (' + (dday >= 0 ? ('예식 D-' + dday) : '납부일 지남') + ')',
            '무료 취소 기간이 끝나고 예식 일정이 확정되는 날이에요.\n중도금 ' + amtTxt + '을 ' + (dday < PAYMENT.중도금일수전 ? '계약 시 안내드린 대로 바로' : '오늘(' + dueYmd + ')까지') + ' 입금 부탁드립니다.\n마이페이지에서 계좌·금액을 확인하실 수 있습니다.\n\nMoment Edit');
        } else {
          GmailApp.sendEmail(email, '[Moment Edit] 중도금 안내가 열렸어요 (납부일: ' + dueYmd + ')',
            '예식 준비가 본격적으로 시작될 시기예요.\n중도금 ' + amtTxt + '의 납부일은 ' + dueYmd + ' (예식 ' + PAYMENT.중도금일수전 + '일 전)입니다.\n마이페이지에 계좌·금액 안내가 열려 있어요. 미리 확인해 두세요.\n\nMoment Edit');
        }
      } catch (e) {}
    }
    sheet.getRange(P.DATA_START_ROW + i, c('중도금리마인드')).setValue(stageDue ? fmtKST(new Date()) : '예고');
  }
}

// [동시성] 트리거가 동의기록 1칸에 '플래그만' 찍을 때 — 메일 발송(루프 내 수십 초) 중 다른 핸들러가 같은 행의
//   다른 키(계약정보·영수증발행·홀드 승인 등)를 써도 유실되지 않도록, 쓰기 직전에 그 셀을 '재읽기→병합→쓰기'(짧은 락).
//   mutate(fresh)는 최신 동의기록 객체에 플래그만 추가한다(통째 교체 금지). 반환: 기록 성공 여부.
function _stampConsentKey(sheet, colOf, rowNum, mutate) { _gsr_();
  var col = colOf['동의기록']; if (!col) return false;
  var lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch (e) { return false; }
  try {
    var cell = sheet.getRange(rowNum, col);
    var fresh = _parseJsonSafe(cell.getValue());     // 스냅샷이 아닌 '지금 시점' 값 — 그 사이 기록된 키 보존
    mutate(fresh);
    cell.setValue(JSON.stringify(fresh));
    return true;
  } finally { try { lock.releaseLock(); } catch (e) {} }
}

// [임시고정 캘린더] 승인된 가예약을 구글 캘린더 종일 이벤트로 — 미쿠가 캘린더만 봐도 점유가 보이게.
//   생성: 승인 시(eventId를 hold에 저장 — 호출자가 rec 저장). 삭제: 해제·거절·만료·노쇼·미계약·일정변경 시(멱등).
//   캘린더 실패는 흐름을 막지 않음(점유의 진실은 시트 _weddingSlotTaken — 캘린더는 가시화 전용).
function _holdCalCreate(cust, hold) { _gsr_();
  try {
    if (!hold || !hold.date || hold.eventId) return;
    var cal = (typeof getCalendar === 'function') ? getCalendar() : null; if (!cal) return;
    var m = String(hold.date).match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) return;
    var names = '';
    try { names = (typeof customerNames === 'function') ? customerNames(cust) : ''; } catch (e) {}
    if (!names) names = String(cust.get('신랑이름') || '') || String(cust.get('개인코드') || '');
    var ev = cal.createAllDayEvent('[가예약] ' + names + (hold.slot ? (' · ' + hold.slot) : ''), new Date(+m[1], +m[2] - 1, +m[3]));
    try { ev.setDescription('예식일 임시고정(14일 보호) · 개인코드 ' + String(cust.get('개인코드') || '').trim() + ' · 본계약 시 [예식확정]으로 전환, 해제/만료 시 자동 삭제'); } catch (e) {}
    hold.eventId = ev.getId();
  } catch (e) { Logger.log('가예약 캘린더 생성 실패: ' + (e && e.message)); }
}
function _holdCalDelete(hold) { _gsr_();
  try {
    if (!hold || !hold.eventId) return;
    var cal = (typeof getCalendar === 'function') ? getCalendar() : null; if (!cal) return;
    var ev = cal.getEventById(hold.eventId); if (ev) ev.deleteEvent();
    delete hold.eventId;
  } catch (e) { Logger.log('가예약 캘린더 삭제 실패: ' + (e && e.message)); }
}

// [트리거·일1회] 임시고정 만료 D-3 — 고객에게 1회 안내(메일 직송+카톡 키). 가예약.expiryNoticed로 중복 방지.
//   + 캘린더 정리/백필: 만료된 홀드의 이벤트 삭제, 승인됐는데 이벤트 없는 홀드(헬퍼 도입 전 승인분) 생성.
/* ★★[EVE_T25_1130 2026-11-30 부장 J-1129-151 · 솔라피 T25 «내일 예식» 15:04 승인] 예식 하루 전 18시(setupAllTriggers) — 예식 계약한 고객에게 한 번.
   대상: 계약상태 서명완료 · 현재단계 PRODUCTION_STAGES(입금완료 · 제작중) · 웨딩스냅 아님(촬영 · 예식이 아님) · 예식일 = 내일(한국 날짜 · _payWeddingYmd)
   한 번만: 보낸 뒤 스크립트 속성 EVE_<코드>_<예식일> 를 적는다 — 같은 고객 같은 예식에 두 번 안 간다 · 예식일이 바뀌면 새 예식이라 그날 다시 한 번
   ★스위치: NOTIFY_EVENTS['cust.eveReminder'].off 가 true 면 바로 끝난다(보냄 0 · 기록 0) — 준비 체크(마이페이지 PREPCHK_ON)를 켜는 날 함께 off 를 뗀다
   변수: #{도착} 두 분 도착 시각(계약정보 weddingTime · 슬롯 저장값이 곧 도착 시각 · 95_notify SLOT_CLOCK 과 같은 뜻) · #{남은} 식순 준비 목록에서 두 분이 챙길 것 중 아직 체크 안 한 것
   도착 시각이 없으면 보내지 않고 관리자 메일 한 줄(보낼 글이 거짓이 되지 않게) · 21 ~ 8시 보류 규칙은 notifyKakao 가 그대로 지킨다 */
function sendEveReminders() { _trigIn_(arguments[0]);   // [EVE_T25_1130] 내일 예식 안내 · 예식 하루 전 18시
  var meta = (typeof NOTIFY_EVENTS !== 'undefined') ? NOTIFY_EVENTS['cust.eveReminder'] : null;
  if (!meta || meta.off) return { ok: true, skipped: 'off', sent: 0 };   // [EVE_T25_1130] 꺼짐 — 아무것도 안 나가고 아무것도 안 적는다
  var sh = getCustomersSheet(), colOf = buildHeaderIndex(sh), last = sh.getLastRow();
  if (!colOf['개인코드'] || last < P.DATA_START_ROW) return { ok: true, sent: 0 };
  var vals = sh.getRange(P.DATA_START_ROW, 1, last - P.DATA_START_ROW + 1, sh.getLastColumn()).getValues();
  var tom = _shiftYmd(Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'), 1), props = PropertiesService.getScriptProperties(), sent = 0, miss = [];
  for (var i = 0; i < vals.length; i++) {
    var row = vals[i], r = { get: function (h) { var k = colOf[h]; return k ? row[k - 1] : ''; } };
    var code = String(r.get('개인코드') || '').trim(); if (!code) continue;
    if (String(r.get('계약상태') || '').trim() !== '서명완료') continue;
    if (PRODUCTION_STAGES.indexOf(String(r.get('현재단계') || '').trim()) === -1) continue;
    if (String(r.get('상품타입') || '').trim() === '웨딩스냅') continue;
    var wed = _payWeddingYmd(r); if (!wed || wed !== tom) continue;
    var key = 'EVE_' + code + '_' + wed; if (props.getProperty(key)) continue;   // [EVE_T25_1130] 같은 예식에 한 번
    var cust = null; try { cust = findCustomerByCode(code); } catch (e) { cust = null; } if (!cust) continue;
    var x = _eveVars_(cust); if (!x.arrive) { miss.push(code); continue; }
    var ret = false; try { ret = notifyKakao('cust.eveReminder', code, x); } catch (e) { ret = false; }
    if (ret === true || ret === 'held' || ret === 'mail') { props.setProperty(key, fmtKST(new Date())); sent++; }   // 'off'(전역 발송 꺼짐) · false 는 보낸 것이 아니다 — 적지 않는다
  }
  if (miss.length) { try { if (typeof _nfAdminLineEmail === 'function') _nfAdminLineEmail('내일 예식 안내(T25)를 못 보냈어요 · 도착 시각이 비어 있음 ' + miss.length + '건 · ' + miss.join(', ')); } catch (e) {} }
  return { ok: true, sent: sent, miss: miss.length };
}
/* [EVE_T25_1130] T25 변수 값 — 신청문안 «T25» 칸의 쓰는 법 그대로(#{도착} «오전 9시» · 사람 이름 없음 · 역할 · 물건 이름만)
   #{남은}(부장 판정 (가) 11/30 · 3-1 검토) — 셋 중 하나:
     ① 두 분이 챙길 물건이 남았으면 «· 챙기실 것: A · B 외 n개»
     ② 물건은 다 챙겼는데 다른 남은 것이 있으면 «· 남은 준비는 마이페이지에서 확인해 주세요»
     ③ 마이페이지 «준비 체크»의 남은 것이 0 일 때만 «· 준비 체크는 모두 마치셨어요»(EVE_NONE)
   «남은 것» = assets/send-list.js SendList.build 의 left(보낼 것 중 못 받은 것 + 두 분이 준비할 것 중 체크 안 한 것) — 서버가 다 셀 수 없는 줄
   (두 분 목소리 · 식전 · 식중 영상)을 고른 분은 ③ 을 말하지 않는다(«모두 마치셨어요»가 거짓이 되지 않게 · 그때는 ②) */
function _eveVars_(cust) { _gsr_();   // [EVE_T25_1130] #{도착} · #{남은}(부장 판정 (가))
  var rec = {}; try { rec = _parseJsonSafe(cust.get('동의기록')) || {}; } catch (e) { rec = {}; }
  var t = String(((rec.계약정보 || {}).weddingTime) || '').trim(), m = t.match(/^(\d{1,2}):(\d{2})$/), arrive = '';
  if (m) { var h = +m[1], mi = +m[2]; arrive = (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + '시' + (mi ? ' ' + mi + '분' : ''); }   // 09:00 → 오전 9시 · 12:20 → 오후 12시 20분
  var names = [], other = 0, unsure = false;
  try {
    var code = String(cust.get('개인코드') || '').trim(), wed = _payWeddingYmd(cust);
    var rd = (_prodLoad(cust) || {}).ritualDraft || {}, S = rd.S || {}, prep = (rd.summary && Array.isArray(rd.summary.prep)) ? rd.summary.prep : [], mkc = S.mkc || {}, jOf = {};
    var ALWAYS = { guest: 1, entry: 1, matjeol: 1 }, RETIRED = { cake: 1 };   // send-list.js onOf 와 같은 규칙
    var onOf = function (k) { return !!(ALWAYS[k] || (!RETIRED[k] && S.on && S.on[k])); };
    prep.forEach(function (q) {   // send-list.js «② 두 분이 준비할 것»과 같은 셈(순간마다 순번 j · 체크 열쇠 p:<순간>:<j> · 'site' 는 체크가 아님)
      if (!q || !q.k) return;
      var j = jOf[q.k] = (jOf[q.k] == null ? 0 : jOf[q.k] + 1), cat = q.cat || 'send';
      if (cat !== 'ask' && cat !== 'bring') return;
      if ((q.k === 'bless' || q.k === 'free') && cat === 'ask') return;   // 덕담 · 축사 원고는 «보낼 것»에서 센다
      if (!onOf(q.k)) return;
      var v = mkc['p:' + q.k + ':' + j]; if (v && v !== 'site') return;   // 체크한 것
      if (cat === 'bring' && (!q.who || q.who === 'couple')) { var w = String(q.what || ''), cut = w.indexOf(' · '), nm = (cut > 0 ? w.slice(0, cut) : w).trim(); if (nm && names.indexOf(nm) < 0) names.push(nm); }
      else other++;   // 부탁 · 부모님 몫 등 — 물건은 아니지만 남은 것
    });
    var files = (typeof _rfPrepPub === 'function') ? _rfPrepPub(code) : {};
    if (typeof _prepMissOf_ === 'function') other += (_prepMissOf_(S, files, wed, '').n || 0);   // 보낼 것 넷(축가 반주 · 준비한 순서 · 덕담 · 축사 원고) — 관리 화면과 같은 셈
    else unsure = true;
    if (S.mu && S.mu.src === 'up' && !S.mu.fid) other++;   // 직접 올리기로 한 입장 곡
    if (S.guestVoice === 'couple' || S.entryVoice === 'couple' || (S.on && (S.on.prevideo || S.on.midvideo))) unsure = true;   // 두 분 목소리 · 상영 영상 — 서버가 화면과 같은 셈을 다 못 한다
  } catch (e) { unsure = true; }
  var left = names.length ? ('· 챙기실 것: ' + names.slice(0, 2).join(' · ') + (names.length > 2 ? ' 외 ' + (names.length - 2) + '개' : ''))
    : (other || unsure) ? EVE_REST : EVE_NONE;
  return { arrive: arrive, left: left };
}
/* ★★[PREPCHK_T24_1204 2026-12-04 부장 J-1129-151 · 솔라피 T24 «준비 체크» 12/1 승인 · CEO 11/30 «승인 날 바로 켬»] 예식 14일 · 3일 전 오전(11시 · setupAllTriggers) — 준비 체크에 남은 것이 있을 때만.
   대상: T25(sendEveReminders)와 같다 — 계약상태 서명완료 · 현재단계 PRODUCTION_STAGES · 웨딩스냅 아님 · 예식일(_payWeddingYmd)
   회차: D-14 · D-3 한 번씩(스크립트 속성 PCK_<코드>_<예식일>_<14|3>) · 하루 한 통 — D-14 에 같은 고객에게 영상 기한 안내(T23 · 10시 · 89_prevideo m.rem.d14)가 나갔으면 D-13 으로 민다 · D-3 를 놓치면 D-2 에 한 번
   남은 것: _prepCheckItems_(아래) — 두 분이 준비할 것(부탁 · 챙길 것) 중 체크 안 한 것 + 보낼 것(축가 반주 · 준비한 순서 · 덕담 · 축사 원고) 중 못 받은 것 · 영상은 빼기(T23 이 맡음) · 0 이면 안 보낸다
   ★스위치: NOTIFY_EVENTS['cust.prepCheck'].off 가 true 면 바로 끝난다(보냄 0 · 기록 0) */
function sendPrepChecks() { _trigIn_(arguments[0]);   // [PREPCHK_T24_1204] 준비 체크 안내 · 예식 14일 · 3일 전
  var meta = (typeof NOTIFY_EVENTS !== 'undefined') ? NOTIFY_EVENTS['cust.prepCheck'] : null;
  if (!meta || meta.off) return { ok: true, skipped: 'off', sent: 0 };
  var sh = getCustomersSheet(), colOf = buildHeaderIndex(sh), last = sh.getLastRow();
  if (!colOf['개인코드'] || last < P.DATA_START_ROW) return { ok: true, sent: 0 };
  var vals = sh.getRange(P.DATA_START_ROW, 1, last - P.DATA_START_ROW + 1, sh.getLastColumn()).getValues();
  var today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'), props = PropertiesService.getScriptProperties(), sent = 0;
  for (var i = 0; i < vals.length; i++) {
    var row = vals[i], r = { get: function (h) { var k = colOf[h]; return k ? row[k - 1] : ''; } };
    var code = String(r.get('개인코드') || '').trim(); if (!code) continue;
    if (String(r.get('계약상태') || '').trim() !== '서명완료') continue;
    if (PRODUCTION_STAGES.indexOf(String(r.get('현재단계') || '').trim()) === -1) continue;
    if (String(r.get('상품타입') || '').trim() === '웨딩스냅') continue;
    var wed = _payWeddingYmd(r); if (!wed) continue;
    var dd = _dayDiff(wed, today); if (dd == null) continue;
    var round = (dd === 14 || dd === 13) ? 14 : (dd === 3 || dd === 2) ? 3 : 0; if (!round) continue;
    var key = 'PCK_' + code + '_' + wed + '_' + round; if (props.getProperty(key)) continue;   // [PREPCHK_T24_1204] 같은 예식 같은 회차 한 번
    if (round === 14 && dd === 14 && _pckVideoToday_(code, today)) continue;   // 하루 한 통 — 영상 기한 안내가 오늘 나갔으면 내일(D-13)
    var cust = null; try { cust = findCustomerByCode(code); } catch (e) { cust = null; } if (!cust) continue;
    var it = _prepCheckItems_(cust); if (!it.items.length) continue;   // 남은 것이 없으면 안 보낸다
    var ret = false; try { ret = notifyKakao('cust.prepCheck', code, { dday: dd, list: _pckList_(it.items) }); } catch (e) { ret = false; }
    if (ret === true || ret === 'held' || ret === 'mail') { props.setProperty(key, fmtKST(new Date())); sent++; }   // 'off' · false 는 보낸 것이 아니다 — 적지 않는다(다음 날 다시)
  }
  return { ok: true, sent: sent };
}
/* [PREPCHK_T24_1204] 오늘 이 고객에게 영상 기한 안내(T23)가 나갔나 — 89_prevideo 의 회차 기록(m.rem.d14 = 'yyyy-MM-dd HH:mm')을 읽는다 · 못 읽으면 «안 나감» */
function _pckVideoToday_(code, today) { _gsr_();
  try {
    if (typeof _pvSheet_ !== 'function' || typeof _pvKey_ !== 'function' || typeof _pvRow_ !== 'function') return false;
    var sh = _pvSheet_(); if (!sh) return false;
    return ['pre', 'mid'].some(function (kind) { var r = _pvRow_(sh, _pvKey_(code, kind)), m = (r && r.m) || {}, t = String(((m.rem || {}).d14) || ''); return t.slice(0, 10) === today; });
  } catch (e) { return false; }
}
/* [PREPCHK_T24_1204] #{목록} — 한 줄 · 항목 이름 두 개까지 + « 외 n개» · 25자 안(넘으면 하나 + « 외 n개») · 역할 이름만
     승인 요청본(12/4 부장 · 강조표기형) «· 마감이 다가온 항목: #{목록}» 꼴 · 11/29 신청 판이 «넓은 내용»으로 반려돼 짧게 */
function _pckList_(items) { _gsr_();
  items = items || []; if (!items.length) return '';
  var tail = function (n) { return n > 0 ? ' 외 ' + n + '개' : ''; };
  var two = items.slice(0, 2).join(' · ') + tail(items.length - 2);
  if (two.length <= 25) return two;
  var t = tail(items.length - 1), room = 25 - t.length, one = String(items[0]);   // [PCK_LIST_CUT_1204] 꼬리(« 외 n개»)부터 세고 남은 칸에 첫 항목 · 넘으면 잘라 «…»(3-1 · 결과는 늘 25자 안)
  if (one.length > room) one = one.slice(0, room - 1) + '…';
  return one + t;
}
/* [PREPCHK_T24_1204] 준비 체크의 «남은 것» 이름 — T25 _eveVars_ 와 같은 셈(send-list.js «② 두 분이 준비할 것» · 체크 열쇠 p:<순간>:<j> · 'site' 는 체크 아님) + 보낼 것(_prepMissOf_ · 관리 화면과 같은 셈)
   이름은 역할 · 일 이름만: 부탁 «성혼 선언 부탁» · 챙길 것 «반지 두 개 챙기기» · 보낼 것 «축가 반주 보내기» · 영상(식전 · 식중)과 두 분 목소리는 넣지 않는다 */
var PCK_NAME = { declare: '성혼 선언 부탁', song: '축가 부탁', candle: '화촉 부탁', ring: '반지 두 개 챙기기', tribute: '부모님께 드릴 말 준비', bless: '덕담 부탁', free: '준비한 순서 부탁' };
function _prepCheckItems_(cust) { _gsr_();
  var items = [];
  try {
    var code = String(cust.get('개인코드') || '').trim(), wed = _payWeddingYmd(cust);
    var rd = (_prodLoad(cust) || {}).ritualDraft || {}, S = rd.S || {}, prep = (rd.summary && Array.isArray(rd.summary.prep)) ? rd.summary.prep : [], mkc = S.mkc || {}, jOf = {};
    var ALWAYS = { guest: 1, entry: 1, matjeol: 1 }, RETIRED = { cake: 1 };
    var onOf = function (k) { return !!(ALWAYS[k] || (!RETIRED[k] && S.on && S.on[k])); };
    prep.forEach(function (q) {
      if (!q || !q.k) return;
      var j = jOf[q.k] = (jOf[q.k] == null ? 0 : jOf[q.k] + 1), cat = q.cat || 'send';
      if (cat !== 'ask' && cat !== 'bring') return;
      if ((q.k === 'bless' || q.k === 'free') && cat === 'ask') return;   // 덕담 · 축사 원고는 «보낼 것»에서
      if (q.k === 'prevideo' || q.k === 'midvideo') return;   // 영상은 T23
      if (!onOf(q.k)) return;
      var v = mkc['p:' + q.k + ':' + j]; if (v && v !== 'site') return;   // 체크한 것
      var nm = PCK_NAME[q.k] || (function () { var w = String(q.what || ''), cut = w.indexOf(' · '); return (cut > 0 ? w.slice(0, cut) : w).trim(); })();
      if (nm && items.indexOf(nm) < 0) items.push(nm);
    });
    var files = (typeof _rfPrepPub === 'function') ? _rfPrepPub(code) : {};
    if (typeof _prepMissOf_ === 'function') (_prepMissOf_(S, files, wed, '').rows || []).forEach(function (x) { var nm = x.name + ' 보내기'; if (items.indexOf(nm) < 0) items.push(nm); });
    if (S.mu && S.mu.src === 'up' && !S.mu.fid) items.push('입장 곡 보내기');
  } catch (e) { items = []; }   // 못 셌으면 보내지 않는다(틀린 목록을 보내지 않게)
  return { items: items };
}
/* ★[PREPCHK_T24_1204 · 부장 12/4 «시험 발송 입구»] 관리자 시험 — 개인코드 하나에만 바로 보낸다(시각 · 회차 · 하루 한 통 조건 건너뜀 · 회차 기록은 안 남기고 처리이력에 한 줄)
   실행: 70_journey 파일 → testPrepCheckSend('개인코드') · testEveReminderSend('개인코드') · 스위치(off)가 꺼져 있어도 보낸다(시험) · 남은 것 0 이면 T24 는 «남은 것 없음»으로 끝난다 */
function testPrepCheckSend(code) { _requireAdmin();   // [PREPCHK_T24_1204] 시험 · 코드 하나
  code = String(code || '').trim().toUpperCase(); if (!code) return { ok: false, error: '개인코드를 넣어 주세요' };
  var cust = findCustomerByCode(code); if (!cust) return { ok: false, error: '그 개인코드의 고객이 없어요' };
  var wed = _payWeddingYmd(cust), today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'), dd = wed ? _dayDiff(wed, today) : null;
  if (dd == null || !(dd >= 1)) return { ok: false, error: '예식일이 지났거나 없어 T24 를 보내지 않아요 — 시험은 예식일이 남은 고객으로' };   // [T24_DDAY_GUARD_1204] 대표님 «지난 예식이면 안 보냄» · 옛 판은 dd 를 그대로(-8) 넣어 «D--8»
  var it = _prepCheckItems_(cust); if (!it.items.length) return { ok: false, error: '남은 것이 없어 T24 를 보내지 않아요(실제 발송과 같은 규칙)' };
  var ret = notifyKakao('cust.prepCheck', code, { dday: dd, list: _pckList_(it.items) });
  try { _recordHandler(code, '시험 발송 T24 준비 체크 · ' + ret); } catch (e) {}
  return { ok: ret === true || ret === 'held' || ret === 'mail', ret: ret, items: it.items };
}
function testEveReminderSend(code) { _requireAdmin();   // [PREPCHK_T24_1204] T25 시험 · 코드 하나
  code = String(code || '').trim().toUpperCase(); if (!code) return { ok: false, error: '개인코드를 넣어 주세요' };
  var cust = findCustomerByCode(code); if (!cust) return { ok: false, error: '그 개인코드의 고객이 없어요' };
  var wed = _payWeddingYmd(cust), dd = wed ? _dayDiff(wed, Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd')) : null;
  if (dd == null || !(dd >= 1)) return { ok: false, error: '예식일이 지났거나 없어 T25 를 보내지 않아요 — 시험은 예식일이 남은 고객으로' };   // [T24_DDAY_GUARD_1204] T25 «내일 예식» 글이 거짓이 되지 않게(같은 꼴)
  var x = _eveVars_(cust); if (!x.arrive) return { ok: false, error: '도착 시각이 비어 있어 T25 를 보내지 않아요(실제 발송과 같은 규칙)' };
  var ret = notifyKakao('cust.eveReminder', code, x);
  try { _recordHandler(code, '시험 발송 T25 내일 예식 · ' + ret); } catch (e) {}
  return { ok: ret === true || ret === 'held' || ret === 'mail', ret: ret, vars: x };
}
function sendHoldExpiryNotices() { _trigIn_(arguments[0]);
  var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
  var last = sheet.getLastRow(); if (last < P.DATA_START_ROW) return;
  var vals = sheet.getRange(P.DATA_START_ROW, 1, last - P.DATA_START_ROW + 1, sheet.getLastColumn()).getValues();
  var c = function (h) { return colOf[h]; };
  var today = _kstYmd(new Date());
  for (var i = 0; i < vals.length; i++) {
    var row = vals[i];
    var stage = String(row[c('현재단계') - 1] || '').trim();
    if (STAGE_EXCEPTIONS.indexOf(stage) !== -1) continue;
    if (String(row[c('계약상태') - 1] || '').trim() === '서명완료') continue;          // 계약되면 홀드는 의미 종료
    var rec = _parseJsonSafe(row[c('동의기록') - 1]); var h = rec.가예약;
    if (!h || h.status !== '승인' || !h.expires) continue;
    var left = _dayDiff(h.expires, today);
    if (left != null && left < 0) {                                                     // 만료 — 점유는 lazy 해제됨(_weddingOccupancy), 캘린더 이벤트만 정리
      if (h.eventId) { _holdCalDelete(h); _stampConsentKey(sheet, colOf, P.DATA_START_ROW + i, function (fresh) { if (fresh.가예약) delete fresh.가예약.eventId; }); }
      continue;
    }
    if (h.status === '승인' && !h.eventId) {                                            // 백필 — 캘린더 동기화 도입 전 승인분도 이벤트 생성
      var _bfCust = { get: function (hh) { var cc2 = c(hh); return cc2 ? row[cc2 - 1] : ''; } };
      _holdCalCreate(_bfCust, h);
      if (h.eventId) { (function (eid) { _stampConsentKey(sheet, colOf, P.DATA_START_ROW + i, function (fresh) { if (fresh.가예약 && !fresh.가예약.eventId) fresh.가예약.eventId = eid; }); })(h.eventId); }
    }
    if (h.expiryNoticed) continue;
    if (left == null || left > 3) continue;                                             // 만료 D-3 ~ D-0
    var code = String(row[c('개인코드') - 1] || '').trim();
    notifyKakao('cust.holdExpiring', code, { date: h.date, slot: h.slot, left: left });
    /* ★[KAKAO_FIRST 2026-09-25 사용자 지시 «카톡 미발송 시 메일로 전환 이것으로 하자»] 함께 보내던 «임시 고정이 곧 풀려요» 메일 되살리기 금지.
       다른 안내 메일은 카톡을 들일 때 설정으로 모두 껐는데 이것만 스위치가 없어 늘 카톡과 메일이 같이 갔다.
       카톡이 안 가면 95_notify 가 같은 내용을 고객 메일로 대신 보낸다. */
    _stampConsentKey(sheet, colOf, P.DATA_START_ROW + i, function (fresh) {   // 재읽기+병합 — 메일 발송 중 끼어든 홀드 승인/거절·계약정보 보존
      if (fresh.가예약) fresh.가예약.expiryNoticed = fmtKST(new Date());        // 그 사이 거절(가예약 삭제)됐으면 통지 마킹 생략(정상)
    });
    try { _recordHandler(code, '임시고정 만료 D-' + left + ' 안내 발송'); } catch (e2) {}
  }
}

// [트리거·일1회] 결과물 보관 만료 7일 전 — 삭제 예정 통지(계약서 12조③: 만료 7일 전까지 통지 후 삭제 가능).
//   기산: 동의기록.결과물전달일(전달 완료 시 기록) + 6개월 = 만료일. 동의기록.보관만료통지로 1회 발송.
function sendArchiveExpiryNotices() { _trigIn_(arguments[0]);
  var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
  if (!colOf['결과물상태'] || !colOf['동의기록']) return;
  var last = sheet.getLastRow(); if (last < P.DATA_START_ROW) return;
  var vals = sheet.getRange(P.DATA_START_ROW, 1, last - P.DATA_START_ROW + 1, sheet.getLastColumn()).getValues();
  var c = function (h) { return colOf[h]; };
  var today = _kstYmd(new Date());
  for (var i = 0; i < vals.length; i++) {
    var row = vals[i];
    if (String(row[c('결과물상태') - 1] || '').trim() !== '전달완료') continue;
    var rec = _parseJsonSafe(row[c('동의기록') - 1]);
    if (!rec.결과물전달일) continue;
    var p = String(rec.결과물전달일).slice(0, 10).split('-');
    if (p.length !== 3) continue;
    var expYmd = _pgAddMonths_(String(rec.결과물전달일).slice(0, 10), PG.MONTHS);   // ★[PURGE_POLICY_1106] 전달일 + 달력 6개월(말일 넘김 없음 · 8/31 → 2/28) = 보관 만료일 · 삭제(_pgResults_)와 같은 식
    if (!expYmd) continue;
    var left = _dayDiff(expYmd, today);
    if (left == null) continue;
    var code = String(row[c('개인코드') - 1] || '').trim();
    var rowNum = P.DATA_START_ROW + i;
    // (1) 만료 7일 전~직후 1회 안내(메일·카톡) — 다운로드 유도. 이미 파기된 건엔 안내하지 않음(혼란 방지).
    if (!rec.보관만료통지 && !rec.결과물파기 && left <= 7) {
      notifyKakao('cust.archiveExpiring', code, { expires: expYmd, left: left });
      /* ★[NOTICE_REACHED_1107 2026-11-07 대본 규칙 감사 ①] «보관만료통지»는 메일이 실제로 나갔을 때만 찍는다 — 종전엔 메일 주소가 없거나
         보내기가 실패(catch 로 삼킴)해도 찍혀, 7일 뒤 원본이 영구 삭제됐다(계약서 12조③ «통지 후 삭제»). 실패하면 표시 없이 관리자 메일 · 다음 날 다시.
         통지 표시가 없으면 결과물 · 하객 사진 정리(_pgResults_ · _pgGuestPhotos_)는 지우지 않는다. 안내 문구는 그대로(하객 사진 한 줄만 더함 · ②) */
      var email = String(row[c('이메일') - 1] || '').trim(), sent = false, why = '';
      var hasGuest = !!(c('하객사진폴더ID') && String(row[c('하객사진폴더ID') - 1] || '').trim());
      if (email) {
        var when = (left >= 0) ? (expYmd + '에 만료될 예정이에요') : (expYmd + '에 만료되었어요');
        try {
          GmailApp.sendEmail(email, '[Moment Edit] 결과물 보관 기간 안내 (' + expYmd + ')',
            '전달드린 사진·영상의 보관 기간(전달일부터 6개월)이 ' + when + '.\n' +
            '아직 내려받지 않으셨다면 미리 다운로드해 주세요. 만료 후에는 접근이 종료되고, 재발급이 어려울 수 있어요.\n' +
            (hasGuest ? '하객분들이 올려 주신 사진도 이때 함께 지워져요.\n' : '') +   // [GUEST_WITH_NOTICE_1107] ②
            '이용계약서 제12조 제3항에 따른 안내입니다.\n\nMoment Edit');
          sent = true;
        } catch (e) { why = String((e && e.message) || e).slice(0, 80); }
      } else why = '메일 주소 없음';
      if (sent) {
        _stampConsentKey(sheet, colOf, rowNum, function (fresh) {   // 재읽기+병합 — 메일 발송 중 끼어든 영수증발행·계약정보 보존
          fresh.보관만료통지 = fmtKST(new Date());
        });
        try { _recordHandler(code, '결과물 보관 만료(' + expYmd + ') 통지 발송'); } catch (e2) {}
      } else {
        try { if (typeof _nfAdminLineEmail === 'function') _nfAdminLineEmail('결과물 보관 만료 통지 실패 · ' + code + ' · ' + why + ' · 통지 전이라 삭제하지 않아요 · 내일 다시 보내요'); } catch (e3) {}
      }
    }
    /* (2) 링크 · 원본 삭제는 매일 07시 정리(_pgResults_ · [PURGE_POLICY_1106])로 옮겼다 — 종전엔 여기서 링크만 비우고 «결과물파기»를 적어
       드라이브 원본과 원본폴더ID(고객 갤러리)가 남았다. 통지 뒤 7일 · 만료일 지남 · 원본까지 영구 삭제 · 다 지웠을 때만 «결과물파기». 되살리지 말 것 */
  }
}

// ★ 통합 트리거 설치기 — 1회 실행하면 자동화 전부 등록(멱등: 같은 핸들러 기존 트리거 정리 후 재생성).
//   새 자동화가 추가되면 이 목록에 한 줄 넣고 다시 실행. 실행 결과로 설치 현황 문자열 반환.
// [환불 안전망] 종료(취소·노쇼·미계약) 고객 환불 계좌 셀프 제출 — Bookings.환불계좌에 기록(관리자 환불송금 큐와 단일 소스) + 관리자 알림.
function handleSaveRefundAccount(body) { _gsr_();
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  var acct = String((body && body.acct) || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (acct.length < 5) return { ok: false, error: '은행명·계좌번호·예금주를 함께 적어 주세요. (예: 국민 123456-78-901234 홍길동)' };
  /* [SCALE_LOCK 2026-08-15] 환불 계좌 = 돈이 흘러갈 주소 — 확인(환불완료 여부)→쓰기를 잠금 안에서.
     알림(카톡)은 잠금 해제 뒤 — 외부 I/O 가 다른 고객의 15초를 소진하지 않게(집안 규칙 그대로). */
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요.' }; }
  var cust;
  try {
    cust = findCustomerByCode(code);
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
    if (STAGE_EXCEPTIONS.indexOf(String(cust.get('현재단계') || '').trim()) === -1) return { ok: false, error: '환불 계좌는 예약 종료 후 입력할 수 있어요.' };
    if (_parseJsonSafe(cust.get('동의기록')).환불완료) return { ok: false, error: '이미 환불이 완료된 예약이에요.' };
    var bk = findRowByPersonalCode(code);
    if (!bk) return { ok: false, error: '예약 정보를 찾을 수 없어요. 카카오톡 채널로 알려주시면 처리해 드릴게요.' };
    var sheet = getSheet(), colOf = buildHeaderIndex(sheet);
    writeCell(sheet, colOf, bk.num, '환불계좌', acct);
    _recordHandler(code, '환불 계좌 고객 입력');
  } finally { try { lock.releaseLock(); } catch (e) {} }
  notifyKakao('admin.refundAcct', code, { names: _names(cust.get('신랑이름'), cust.get('신부이름')), acct: acct });
  return { ok: true };
}

// [주간 트리거] 전체 스프레드시트(모든 시트 탭)를 'ME_백업' 폴더에 날짜 사본으로 복사 · 최근 8주만 보관.
//   첫 실행 시 Drive 권한 승인 필요. 구글 자체 백업 위의 추가 안전망(사람 손 안 감).
function weeklyBackup() { _trigIn_(arguments[0]);
  try {
    var ss = SpreadsheetApp.getActive();
    var stamp = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
    var folderName = 'ME_백업';
    var it = DriveApp.getFoldersByName(folderName);
    var folder = it.hasNext() ? it.next() : DriveApp.createFolder(folderName);
    DriveApp.getFileById(ss.getId()).makeCopy('[백업] ' + ss.getName() + ' ' + stamp, folder);
    // 최근 8개만 유지(오래된 사본 휴지통으로)
    var files = folder.getFiles(), arr = [];
    while (files.hasNext()) arr.push(files.next());
    arr.sort(function (a, b) { return b.getDateCreated().getTime() - a.getDateCreated().getTime(); });
    /* ★[PURGE_POLICY_1106] 8개 밖 사본은 휴지통이 아니라 매일 정리(_pgBackups_)가 영구 삭제한다 — 여기선 지우지 않는다 */
    Logger.log('weeklyBackup 완료: ' + stamp + ' · 보관 ' + Math.min(arr.length + 1, 8) + '개');
    return { ok: true, at: stamp };
  } catch (e) {
    Logger.log('weeklyBackup 실패: ' + (e && e.message));
    // [SILENT_FAIL_ALERT 2026-07-25] 백업 실패를 로그에만 남기면 아무도 모름 → 관리자 메일 1줄. 메일 실패가 트리거를 죽이지 않게 이중 try.
    try { _nfAdminLineEmail('주간 백업 실패: ' + String((e && e.message) || e).slice(0, 150)); } catch (e2) {}
    return { ok: false, error: String(e && e.message) };
  }
}
/* ═══════════════ 자료 정리를 처리방침 문구에 맞춘다 [PURGE_POLICY_1106] ═══════════════
   ★2026-11-06 사장님 결정 3 = A — «처리방침 · 계약서 문구는 그대로 두고 시스템을 문구에 맞춘다».
   ① 기준일 · 기간(처리방침 글자 그대로 · 달력 개월)
      하객 사진 = 결과물 인도 완료(동의기록.결과물전달일) 후 6개월 · 두 분 목소리 파일 = 예식 뒤 30일 ·
      식전 영상 = 예식 후 6개월 이내 · 결과물 = 인도 완료 후 6개월 · 스냅 참고 사진(처리방침 356) = 예식 후 6개월 이내.
      주 1회(월요일)가 아니라 매일 07시(vimeoGuardDaily · 87_letter)에 돈다 — 날짜가 밀리지 않게.
   ② 영구 삭제 — 휴지통(setTrashed)이 아니라 드라이브 API 로 지운다(_pgGone_) · 결과물은 링크만이 아니라 원본 파일까지.
      지난 백업 사본(ME_백업 · 최근 8개 밖)도 영구 삭제.
   ③ 실패 처리(L18) — 지우지 못했으면 «지움 · RFGONE · 결과물파기»를 적지 않고 식별자(폴더 ID · 링크)를 남겨 다음 날 다시 한다 · 실패는 바로 관리자 메일.
   ④ 건수 — 날마다 종류별 «대상 · 지움 · 실패»만 «자료정리기록» 시트에(내용 · 이름 없이).
   ⑤ 시험 모드 — 스크립트 속성 PURGE_LIVE='Y' 전에는 지울 목록과 건수만 만들고 아무것도 지우지 않는다(드라이브 접근만 확인).
      건수를 보신 뒤 편집기에서 purgeLiveOn(70_journey) 한 번 · 다시 시험으로는 purgeLiveOff.
   ★되살리지 말 것 — 휴지통 보내기로 «지웠다» 적기 · 오류를 삼키고 지운 표시 · 예식일+180일 같은 날수 고정. */
var PG = { LIVE: 'PURGE_LIVE', LOG: '자료정리기록', MONTHS: 6, VOICE_DAYS: 30, BACKUP_KEEP: 8 };
/* ★★[SCRIPT_PURGE_1130 2026-11-30 대표님 결정 J-1129-188 «추천대로» · docs operations/plans/원고_자동삭제_1130.md] 붙여 넣은 덕담 · 축사 원고 글(식순 초안 S.tx 'bless.p' · 'free.p')을
   예식 뒤 30일(파일 정리와 같은 날 · RITUAL_FILE_PURGE_DAYS)에 지운다. 곡 이름 · 부르는 분 성함(RFPREP t · w)과 파일은 _pgVoiceFiles_ 가 같은 날 지운다.
   SCRIPT_PURGE_ON = 기능 스위치(처음 꺼짐 · 처리방침 문장이 바뀌는 날 함께 켠다) · 실제로 지우는 것은 PG.LIVE(PURGE_LIVE='Y')일 때만 — 꺼져 있으면 세기만.
   켜는 날을 SCRIPT_PURGE_FROM 에 한 번 적고, 그날 이미 지난 분은 «켜는 날 + 7일»(3부 ③ · 7일 안내 뒤). 지운 날 SCRIPT_GONE_<코드> · 되돌림 없음 · 고객 발송 없음 */
var SCRIPT_PURGE_ON = false;
var SCRIPT_PURGE_KEYS = ['bless.p', 'free.p'];
function _scriptPurgeDue_(wed, from) { _gsr_();   // [SCRIPT_PURGE_1130] 삭제 예정일 = 예식 + 30일 · 켜는 날 + 7일 중 늦은 날
  var all = {}; try { all = PropertiesService.getScriptProperties().getProperties() || {}; } catch (e) {}
  var days = +(all.RITUAL_FILE_PURGE_DAYS || PG.VOICE_DAYS) || PG.VOICE_DAYS;
  var a = wed ? _pgAddDays_(wed, days) : '', b = from ? _pgAddDays_(from, 7) : '';
  return (a && b) ? (a > b ? a : b) : (a || '');
}
function _scriptPurgeHas_(rd) { _gsr_(); var tx = (rd && rd.S && rd.S.tx) || {}; return SCRIPT_PURGE_KEYS.some(function (k) { return String(tx[k] || '').trim() !== ''; }); }
/* 두 분 화면 · 관리 화면이 함께 쓰는 값 — 기능 스위치가 꺼져 있으면 null(아무것도 안 그린다).
   ★[SCRIPT_PURGE_UI_RULE 2026-11-30 3-9 협의] 두 분 화면(admin 아님)에는 «약속을 지킬 수 있을 때만» 준다 — 실제 삭제(PG.LIVE)가 꺼져 있으면 due 가 지나도 안 지워져
     «○월 ○일에 지워져요»가 거짓 약속이 되므로 null · due 는 «삭제 7일 전 ~ 지우는 날»에만 · gone 은 실제로 지운 분만(SCRIPT_GONE_ · 다음 날에도 계속).
     관리 화면(opts.admin)은 늘 due · gone · live 를 받아 «시험 모드»까지 그린다. 화면은 날짜를 계산하지 않는다 — 언제 주나는 여기 한 곳 */
function _scriptPurgeState_(code, wed, rd, opts) { _gsr_();
  if (!SCRIPT_PURGE_ON) return null;   // [SCRIPT_PURGE_1130]
  var admin = !!(opts && opts.admin), live = _pgLive_(), cd = String(code || '').trim().toUpperCase();
  var props = PropertiesService.getScriptProperties(), gone = String(props.getProperty('SCRIPT_GONE_' + cd) || '');
  /* [SCRIPT_PURGE_FILES_GONE 2026-11-30 3-9 협의] files.gone = 30일 파일 정리(_pgVoiceFiles_)가 PG.LIVE 로 실제로 영구 삭제한 날(RFPERM_ · 고객이 «모두 지우기»로 일찍 지운 RFGONE 과 다르다)
     — 축가 반주 · 준비한 순서 · 원고 파일과 곡 이름 · 부르는 분 성함이 이날 함께 사라졌다 · 두 분 화면이 파일 줄을 «예식 뒤 30일이 지나 파일을 지웠어요»로 바꾼다 */
  var fg = String(props.getProperty('RFPERM_' + cd) || ''), fk = []; try { fk = JSON.parse(props.getProperty('RFPERMKEYS_' + cd) || '[]') || []; } catch (e) { fk = []; }
  /* files = { gone: 그날, keys: 그때 받아 둔 열쇠(mr · fx · bl · sp) } — 30일 정리가 PG.LIVE 로 실제로 지운 때만 · 없으면 null */
  var files = fg ? { gone: fg, keys: fk.filter(function (x) { return /^(mr|fx|bl|sp|dn|dn2)$/.test(x); }) } : null;   // [DN_ADMIN_1204] 이름판(dn · dn2)도 «지운 파일» 줄
  var pack = function (due, g) { var o = { due: due, gone: g, files: files }; if (admin) o.live = live; return o; };
  if (gone) return pack('', gone);
  var due = (wed && _scriptPurgeHas_(rd)) ? _scriptPurgeDue_(_ymdOf(wed), String(props.getProperty('SCRIPT_PURGE_FROM') || '')) : '';
  if (due && admin) return pack(due, '');
  if (due && live && _kstYmd(new Date()) >= _pgAddDays_(due, -7)) return pack(due, '');   // [SCRIPT_PURGE_UI_RULE] 두 분께는 실제 삭제 켜짐 · 7일 전부터만
  return fg ? pack('', '') : null;
}
function _pgLive_() { try { return PropertiesService.getScriptProperties().getProperty(PG.LIVE) === 'Y'; } catch (e) { return false; } }
// 달력 개월 — 말일이 없으면 그 달의 마지막 날(8/31 + 6개월 = 2/28 · 종전 Date 넘김은 3/3)
function _pgAddMonths_(ymd, n) {
  var p = String(ymd || '').slice(0, 10).split('-'); if (p.length !== 3) return '';
  var y = +p[0], m = +p[1] - 1 + n, d = +p[2]; if (!y || !(d > 0)) return '';
  y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
  var last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return y + '-' + ('0' + (m + 1)).slice(-2) + '-' + ('0' + Math.min(d, last)).slice(-2);
}
function _pgAddDays_(ymd, n) { var t = Date.parse(String(ymd || '').slice(0, 10) + 'T00:00:00Z'); if (isNaN(t)) return ''; return new Date(t + n * 86400000).toISOString().slice(0, 10); }
// 드라이브 링크 · ID → ID
function _pgIdOf_(v) {
  v = String(v || '').trim(); if (!v) return '';
  var m = v.match(/\/folders\/([\w-]{20,})/) || v.match(/\/file\/d\/([\w-]{20,})/) || v.match(/[?&]id=([\w-]{20,})/) || v.match(/^([\w-]{20,})$/);
  return m ? m[1] : '';
}
/* 영구 삭제(드라이브 API · 폴더면 안의 것까지) — live 가 아니면 «지울 수 있나»만 본다(GET).
   돌려주는 값: 'ok'(지움 · 시험이면 지울 수 있음) · 'gone'(이미 없음 = 지운 것으로 센다) · 'fail:<HTTP>' */
function _pgGone_(id, live) {
  id = String(id || '').trim(); if (!id) return 'gone';
  var u = 'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?supportsAllDrives=true' + (live ? '' : '&fields=id');
  try {
    var r = UrlFetchApp.fetch(u, { method: live ? 'delete' : 'get', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } });
    var c = r.getResponseCode();
    if (c === 204 || c === 200) return 'ok';
    if (c === 404) return 'gone';
    return 'fail:' + c;
  } catch (e) { return 'fail:x'; }
}
function _pgNew_(kind) { return { kind: kind, target: 0, done: 0, fail: 0, codes: [] }; }
function _pgHit_(o, res, code) { o.target++; if (res === 'ok' || res === 'gone') o.done++; else { o.fail++; if (o.codes.length < 30) o.codes.push(String(code || '') + '(' + res + ')'); } }

// (1) 하객 사진 — 인도 완료 후 6개월 · 폴더 영구 삭제 · 지웠을 때만 하객사진폴더ID 를 비운다(장수 기록은 남김)
function _pgGuestPhotos_(live, today) {
  var o = _pgNew_('하객 사진'), sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
  if (!colOf['하객사진폴더ID'] || !colOf['동의기록']) return o;
  var last = sheet.getLastRow(); if (last < P.DATA_START_ROW) return o;
  var vals = sheet.getRange(P.DATA_START_ROW, 1, last - P.DATA_START_ROW + 1, sheet.getLastColumn()).getValues();
  for (var i = 0; i < vals.length; i++) {
    var r = rowFromValues(colOf, vals[i], P.DATA_START_ROW + i);
    var fid = String(r.get('하객사진폴더ID') || '').trim(); if (!fid) continue;
    var dl = String(_parseJsonSafe(r.get('동의기록')).결과물전달일 || '').slice(0, 10); if (!dl) continue;   // 인도 전 = 대상 아님
    var due = _pgAddMonths_(dl, PG.MONTHS); if (!due || today < due) continue;
    /* [GUEST_WITH_NOTICE_1107 2026-11-07 대본 규칙 감사 ②] 결과물과 같은 통지(보관만료통지) 뒤 7일 — 통지가 안 닿았으면 지우지 않는다 */
    var _gn = _parseJsonSafe(r.get('동의기록')).보관만료통지, _gs = _gn ? _dayDiff(today, String(_gn).slice(0, 10)) : null;
    if (_gs == null || _gs < 7) continue;
    var res = _pgGone_(fid, live); _pgHit_(o, res, r.get('개인코드'));
    if (live && (res === 'ok' || res === 'gone')) touchCustomer(sheet, colOf, r.num, { '하객사진폴더ID': '' });
  }
  return o;
}
// (2) 두 분 목소리 파일 — 예식 뒤 30일 · 폴더 안 파일 전부(하위 AI 폴더 · 휴지통에 있던 것까지) 영구 삭제 · 다 지웠을 때만 RFGONE
function _pgVoiceFiles_(live, today) {
  var o = _pgNew_('목소리 파일'), props = PropertiesService.getScriptProperties(), all = props.getProperties();
  var days = +(all.RITUAL_FILE_PURGE_DAYS || PG.VOICE_DAYS) || PG.VOICE_DAYS;
  var list = function (fo, out) { var it = fo.getFiles(); while (it.hasNext()) out.push(it.next().getId()); var fs = fo.getFolders(); while (fs.hasNext()) { var s = fs.next(); out.push('/' + s.getId()); list(s, out); } return out; };
  Object.keys(all).forEach(function (k) {
    if (k.indexOf('RF_') !== 0) return;   // RFOK_ · RFGONE_ 등은 RF_ 로 시작하지 않는다(RF 뒤가 밑줄이 아니다)
    var code = k.slice(3);
    if (all['RFGONE_' + code] && all['RFPERM_' + code]) return;   // 영구 삭제까지 끝난 예식
    var due = '';
    if (!all['RFGONE_' + code]) {
      var cust = (typeof findCustomerByCode === 'function') ? findCustomerByCode(code) : null, wy = cust ? _ymdOf(cust.get('예식일')) : '';
      if (!wy) return; due = _pgAddDays_(wy, days); if (!due || today < due) return;
    }   // 옛 판이 휴지통으로만 보낸 예식(RFGONE · RFPERM 없음)은 남은 것을 영구 삭제로 한 번 더
    var ids = [], bad = '';
    try { ids = list(DriveApp.getFolderById(all[k]), []); } catch (e) { bad = 'fail:folder'; }
    if (bad) { _pgHit_(o, bad, code); return; }
    var okAll = true, worst = 'ok';
    ids.filter(function (x) { return x.charAt(0) !== '/'; }).forEach(function (fid) { var r0 = _pgGone_(fid, live); if (r0.indexOf('fail') === 0) { okAll = false; worst = r0; } });
    _pgHit_(o, okAll ? 'ok' : worst, code);
    if (!live || !okAll) return;
    if (!all['RFGONE_' + code]) { props.setProperty('RFGONE_' + code, today); props.setProperty('RFAIGONE_' + code, today); try { props.deleteProperty('RFSTUDIO_' + code); } catch (e) {} try { _vcPurge(code); } catch (e) {} }
    /* [SCRIPT_PURGE_FILES_GONE] 지우기 전에 «무엇을 받았었나» 열쇠만(mr · fx · bl · sp) 남긴다 — 두 분 화면이 그 줄에만 «파일을 지웠어요»를 붙이게 · 이름 · 곡 · 성함은 남기지 않는다 */
    try { var _pk0 = {}; try { _pk0 = JSON.parse(all['RFPREP_' + code] || '{}') || {}; } catch (e) { _pk0 = {}; } var _ks = Object.keys(_pk0).filter(function (x) { return /^(mr|fx|bl|sp)$/.test(x) && _pk0[x] && _pk0[x].id; }); try { var _dk = JSON.parse(all['RFDN_' + code] || '{}') || {}; ['dn', 'dn2'].forEach(function (x) { if (_dk[x] && _dk[x].id) _ks.push(x); }); } catch (e) {} props.setProperty('RFPERMKEYS_' + code, JSON.stringify(_ks)); } catch (e) {}   // [DN_ADMIN_1204] 이름판 열쇠도(이름 원문은 남기지 않는다)
    try { props.deleteProperty('RFDN_' + code); } catch (e) {}   // ★[DN_ADMIN_1204] 이름판 기록(만들 때 이름 원문 = 개인정보 · 파일은 AI 폴더라 위에서 함께 지웠다)
    try { props.deleteProperty('RFPREP_' + code); } catch (e) {}   // ★[PREP_HUB_1123] «준비할 것» 받은 파일 기록(파일은 같은 폴더라 위에서 함께 지웠다)
    props.setProperty('RFPERM_' + code, today);
  });
  return o;
}
// (3) 식전 영상 — 예식 후 6개월 · 폴더 영구 삭제 · 지웠을 때만 «지움» · 시트 초안을 비운다
function _pgPrevideo_(live, today) {
  var o = _pgNew_('식전 영상');
  if (typeof _pvSheet_ !== 'function') return o;
  var sh = _pvSheet_(), last = sh.getLastRow(); if (last < 2) return o;
  var vals = sh.getRange(2, 1, last - 1, PV_HEAD.length).getValues();
  for (var i = 0; i < vals.length; i++) {
    var code = String(vals[i][0] || '').trim(); if (!code || String(vals[i][1] || '') === '지움') continue;
    var m = {}; try { m = JSON.parse(String(vals[i][4] || '{}')) || {}; } catch (e) { m = {}; }
    if (!m.folder && !String(vals[i][3] || '').replace(/[{}"\s]/g, '')) continue;
    var cust = null; try { cust = findCustomerByCode(code.replace(/#mid$/, '')); } catch (e) {}   // [MID_VIDEO_1106] 식중 영상 줄(«개인코드#mid»)도 같은 예식일 · 같은 6개월 · 같은 영구 삭제
    var wed = cust ? _ymdOf(cust.get('예식일')) : '';
    if (!cust) { _pgHit_(o, 'fail:no-customer', code); continue; }   // 고객 줄을 못 찾으면 «영영 빠짐»이 아니라 실패로 센다
    if (!wed) continue;
    var due = _pgAddMonths_(wed, PG.MONTHS); if (!due || today < due) continue;
    var res = m.folder ? _pgGone_(String(m.folder), live) : 'ok'; _pgHit_(o, res, code);
    if (live && (res === 'ok' || res === 'gone')) sh.getRange(i + 2, 2, 1, PV_HEAD.length - 1).setValues([['지움', '', '{}', JSON.stringify({ purged: fmtKST(new Date()) }), fmtKST(new Date())]]);
  }
  return o;
}
// (4) 결과물 — 인도 완료 후 6개월 · 7일 전 통지(sendArchiveExpiryNotices)를 보낸 뒤 7일이 지나면 원본까지 영구 삭제 · 다 지웠을 때만 링크 · ID 를 비우고 «결과물파기»
//     옛 판이 링크만 비우고 «결과물파기»를 적은 예식은 남은 원본폴더ID 를 이번에 지운다
function _pgResults_(live, today) {
  var o = _pgNew_('결과물'), sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
  if (!colOf['동의기록']) return o;
  var last = sheet.getLastRow(); if (last < P.DATA_START_ROW) return o;
  var vals = sheet.getRange(P.DATA_START_ROW, 1, last - P.DATA_START_ROW + 1, sheet.getLastColumn()).getValues();
  var H = ['원본폴더ID', '원본링크', '보정본폴더', '영상링크'];
  for (var i = 0; i < vals.length; i++) {
    var r = rowFromValues(colOf, vals[i], P.DATA_START_ROW + i), rec = _parseJsonSafe(r.get('동의기록'));
    var dl = String(rec.결과물전달일 || '').slice(0, 10); if (!dl) continue;
    var ids = {}; H.forEach(function (h) { if (colOf[h]) { var id = _pgIdOf_(r.get(h)); if (id) ids[id] = 1; } });
    var links = H.some(function (h) { return colOf[h] && String(r.get(h) || '').trim(); });
    if (rec.결과물파기 && !Object.keys(ids).length) continue;   // 끝난 예식
    if (!rec.결과물파기) {
      var due = _pgAddMonths_(dl, PG.MONTHS); if (!due || today < due) continue;
      var since = rec.보관만료통지 ? _dayDiff(today, String(rec.보관만료통지).slice(0, 10)) : null;
      if (since == null || since < 7) continue;   // 계약서 12조③ — 통지 뒤 7일
      if (!links) continue;
    }
    var okAll = true, worst = 'ok';
    Object.keys(ids).forEach(function (id) { var x = _pgGone_(id, live); if (x.indexOf('fail') === 0) { okAll = false; worst = x; } });
    _pgHit_(o, okAll ? 'ok' : worst, r.get('개인코드'));
    if (!live || !okAll) continue;
    var up = {}; H.forEach(function (h) { if (colOf[h]) up[h] = ''; }); touchCustomer(sheet, colOf, r.num, up);
    if (!rec.결과물파기) _stampConsentKey(sheet, colOf, r.num, function (fresh) { fresh.결과물파기 = fmtKST(new Date()); });
    try { _recordHandler(String(r.get('개인코드') || ''), '결과물 보관 만료 · 원본까지 영구 삭제'); } catch (e) {}
  }
  return o;
}
// (5) 스냅 참고 사진 — 예식 후 6개월 이내 · 폴더 영구 삭제 · 지웠을 때만 링크 · 메모 · 올린 목록을 비운다(purgeSnapRefs 의 본문)
function _pgSnap_(live, today) {
  var o = _pgNew_('스냅 참고'), sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
  if (!colOf[PROD_META_COL]) return o;
  var last = sheet.getLastRow(); if (last < P.DATA_START_ROW) return o;
  var vals = sheet.getRange(P.DATA_START_ROW, 1, last - P.DATA_START_ROW + 1, sheet.getLastColumn()).getValues(), Pr = PropertiesService.getScriptProperties();
  for (var i = 0; i < vals.length; i++) {
    var r = rowFromValues(colOf, vals[i], P.DATA_START_ROW + i);
    var wed = _ymdOf(r.get('예식일')); if (!wed) continue;
    var due = _pgAddMonths_(wed, PG.MONTHS); if (!due || today < due) continue;
    var raw = String(r.get(PROD_META_COL) || ''); if (raw.indexOf('snapMeta') === -1 && String(r.get(PROD_TRACK_COL.snap) || '').indexOf('"zones"') === -1) continue;
    var code = String(r.get('개인코드') || '').trim(); if (!code) continue;
    var d = _prodLoad(r), m = d.snapMeta || {}, sd = d.snapDraft || {};
    var has = !!(m.folder || _snapArr(m.uploads).length || (m.brief && m.brief.t) || String(sd.note || '') || ['candle', 'white'].some(function (k) { var z = (sd.zones || {})[k] || {}; return _snapArr(z.ups).length || _snapArr(z.links).length || String(z.note || ''); }));
    if (!has) continue;
    var res = m.folder ? _pgGone_(String(m.folder), live) : 'ok'; _pgHit_(o, res, code);
    if (!live || res.indexOf('fail') === 0) continue;
    var lock = LockService.getScriptLock();
    try { lock.waitLock(15000); } catch (e) { o.done--; o.fail++; o.codes.push(code + '(fail:busy)'); continue; }
    try {
      var cust = findCustomerByCode(code); if (!cust) continue;
      var _dl = _prodDraftLoadSafe(cust, code, [], 'snap'); if (!_dl.ok) { o.done--; o.fail++; o.codes.push(code + '(fail:load)'); continue; }
      var d2 = _dl.d, m2 = d2.snapMeta = d2.snapMeta || {}, sd2 = d2.snapDraft = d2.snapDraft || {};
      if (m2.brief && m2.brief.t) { try { Pr.deleteProperty('SNAPBRIEF_' + m2.brief.t); } catch (e) {} }
      delete m2.folder; delete m2.brief; m2.uploads = []; m2.purgedAt = fmtKST(new Date());
      if (sd2.zones) ['candle', 'white'].forEach(function (k) { var z = sd2.zones[k]; if (z) { z.ups = []; z.links = []; delete z.note; } });
      if (sd2.note !== undefined) sd2.note = '';
      var _pk = _prodPack(d2, { track: 'snap', cust: cust }); if (_pk.err) { o.done--; o.fail++; o.codes.push(code + '(fail:pack)'); continue; }
      touchCustomer(sheet, colOf, cust.num, _prodStoreCols(d2, {}, { pack: _pk }));
    } finally { try { lock.releaseLock(); } catch (e) {} }
  }
  return o;
}
// (6) 지난 백업 사본 — 최근 8개 밖은 영구 삭제(휴지통에 30일 더 남지 않게)
function _pgBackups_(live) {
  var o = _pgNew_('백업 사본');
  try {
    var it = DriveApp.getFoldersByName('ME_백업'); if (!it.hasNext()) return o;
    var files = it.next().getFiles(), arr = [];
    while (files.hasNext()) arr.push(files.next());
    arr.sort(function (a, b) { return b.getDateCreated().getTime() - a.getDateCreated().getTime(); });
    var live0 = arr.filter(function (f) { return !f.isTrashed(); });
    var drop = live0.slice(PG.BACKUP_KEEP).concat(arr.filter(function (f) { return f.isTrashed(); }));
    drop.forEach(function (f) { _pgHit_(o, _pgGone_(f.getId(), live), f.getName().slice(-10)); });
  } catch (e) { _pgHit_(o, 'fail:list', ''); }
  return o;
}
// (7) 붙여 넣은 원고 글 — 예식 뒤 30일(켜는 날 이미 지난 분은 켜는 날 + 7일) · S.tx 두 칸만 비운다(다른 식순 값 그대로) · [SCRIPT_PURGE_1130]
function _pgScripts_(live, today) {
  var o = _pgNew_('원고');
  if (!SCRIPT_PURGE_ON) return o;   // [SCRIPT_PURGE_1130] 기능 스위치 꺼짐 — 세지도 않는다
  var Pr = PropertiesService.getScriptProperties(), from = String(Pr.getProperty('SCRIPT_PURGE_FROM') || '');
  if (!from) { from = today; Pr.setProperty('SCRIPT_PURGE_FROM', today); }   // 켜진 첫날을 한 번 적는다(이미 지난 분 = 이날 + 7일)
  var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
  if (!colOf[PROD_TRACK_COL.ritual]) return o;
  var last = sheet.getLastRow(); if (last < P.DATA_START_ROW) return o;
  var vals = sheet.getRange(P.DATA_START_ROW, 1, last - P.DATA_START_ROW + 1, sheet.getLastColumn()).getValues();
  for (var i = 0; i < vals.length; i++) {
    var r = rowFromValues(colOf, vals[i], P.DATA_START_ROW + i);
    var code = String(r.get('개인코드') || '').trim().toUpperCase(); if (!code) continue;
    if (Pr.getProperty('SCRIPT_GONE_' + code)) continue;
    var wed = _ymdOf(r.get('예식일')); if (!wed) continue;
    var due = _scriptPurgeDue_(wed, from); if (!due || today < due) continue;
    var raw = String(r.get(PROD_TRACK_COL.ritual) || ''); if (raw.indexOf('bless.p') === -1 && raw.indexOf('free.p') === -1) continue;
    var rd0 = (_prodLoad(r) || {}).ritualDraft; if (!_scriptPurgeHas_(rd0)) continue;
    _pgHit_(o, 'ok', code);
    if (!live) continue;   // 시험 모드 — 세기만
    var lock = LockService.getScriptLock();
    try { lock.waitLock(15000); } catch (e) { o.done--; o.fail++; o.codes.push(code + '(fail:busy)'); continue; }
    try {
      var cust = findCustomerByCode(code); if (!cust) { o.done--; o.fail++; o.codes.push(code + '(fail:no-customer)'); continue; }
      var _dl = _prodDraftLoadSafe(cust, code, [], 'ritual'); if (!_dl.ok) { o.done--; o.fail++; o.codes.push(code + '(fail:load)'); continue; }
      var d2 = _dl.d, tx = (((d2.ritualDraft || {}).S || {}).tx) || null;
      if (tx) SCRIPT_PURGE_KEYS.forEach(function (k) { if (k in tx) tx[k] = ''; });
      var _pk = _prodPack(d2, { track: 'ritual', cust: cust }); if (_pk.err) { o.done--; o.fail++; o.codes.push(code + '(fail:pack)'); continue; }
      touchCustomer(sheet, colOf, cust.num, _prodStoreCols(d2, {}, { pack: _pk }));
      Pr.setProperty('SCRIPT_GONE_' + code, today);
      try { if (typeof _recordHandler === 'function') _recordHandler(code, '원고 지움(예식 뒤 30일 · 자동)'); } catch (e) {}
    } finally { try { lock.releaseLock(); } catch (e) {} }
  }
  return o;
}
/* ★[MC_FRIEND_1205 J-1205-03 · 7-0] 지인 사회자 — 예식 + 30일(대본 링크가 닫히는 날 · _mcClosesAt_)이 지나면 정리
   ① «확인했음» 기록 MCACK_<코드>(확인한 날짜 하나 · 이름 · 연락처 없음) — 스크립트 속성이 쌓이지 않게 지운다(고객 줄이 없어진 것도 · 예식일이 없으면 확인 뒤 60일)
   ② 사회자 이름 S.mcName — 같은 날(링크가 닫히는 날) 비운다 · 대표님 확정(CEO 12/5 15:38 · 스위치 없이 켜진 채) · 정리 기록 시트는 지운 수만(이름 없음)
   시험 모드(PG.LIVE 아님)는 세기만 한다 */
function _pgMc_(live, today) {
  var o = _pgNew_('사회 대본'), props = PropertiesService.getScriptProperties(), all = props.getProperties();
  var acks = Object.keys(all).filter(function (k) { return k.indexOf('MCACK_') === 0; });
  var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet), last = sheet.getLastRow(), wedOf = {}, rows = [];
  if (last >= P.DATA_START_ROW) {
    var vals = sheet.getRange(P.DATA_START_ROW, 1, last - P.DATA_START_ROW + 1, sheet.getLastColumn()).getValues();
    for (var i = 0; i < vals.length; i++) {
      var r = rowFromValues(colOf, vals[i], P.DATA_START_ROW + i), code = String(r.get('개인코드') || '').trim().toUpperCase(); if (!code) continue;
      var w = ''; try { w = _mcWedOf_(r, null); } catch (e) { w = ''; }
      wedOf[code] = w; rows.push({ r: r, code: code, w: w });
    }
  }
  acks.forEach(function (k) {   // ① 확인 기록
    var code = k.slice(6), due = wedOf[code] ? _mcClosesAt_(wedOf[code]) : '', ack = _ymdOf(all[k]);
    var gone = !(code in wedOf) || (due ? today >= due : (!ack || _dayDiff(today, ack) > 60));
    if (!gone) return;
    _pgHit_(o, 'ok', code);
    if (live) { try { props.deleteProperty(k); } catch (e) { o.done--; o.fail++; o.codes.push(code + '(fail:prop)'); } }
  });
  if (!colOf[PROD_TRACK_COL.ritual]) return o;
  rows.forEach(function (x) {   // ② 사회자 이름 — 예식 + 30일 지남 · 켜진 채(대표님 확정 12/5) [MC_FRIEND_1205]
    var due = _mcClosesAt_(x.w); if (!due || today < due) return;
    var raw = String(x.r.get(PROD_TRACK_COL.ritual) || ''); if (raw.indexOf('mcName') === -1) return;
    var rd0 = (_prodLoad(x.r) || {}).ritualDraft; if (!_mcNameOf_(rd0)) return;
    _pgHit_(o, 'ok', x.code);
    if (!live) return;
    var lock = LockService.getScriptLock();
    try { lock.waitLock(15000); } catch (e) { o.done--; o.fail++; o.codes.push(x.code + '(fail:busy)'); return; }
    try {
      var cust = findCustomerByCode(x.code); if (!cust) { o.done--; o.fail++; o.codes.push(x.code + '(fail:no-customer)'); return; }
      var _dl = _prodDraftLoadSafe(cust, x.code, [], 'ritual'); if (!_dl.ok) { o.done--; o.fail++; o.codes.push(x.code + '(fail:load)'); return; }
      var d2 = _dl.d, S2 = (d2.ritualDraft && d2.ritualDraft.S) || null;
      if (S2 && 'mcName' in S2) S2.mcName = '';
      var _pk = _prodPack(d2, { track: 'ritual', cust: cust }); if (_pk.err) { o.done--; o.fail++; o.codes.push(x.code + '(fail:pack)'); return; }
      touchCustomer(sheet, colOf, cust.num, _prodStoreCols(d2, {}, { pack: _pk }));
      try { if (typeof _recordHandler === 'function') _recordHandler(x.code, '사회자 이름 지움(예식 뒤 30일 · 자동)'); } catch (e) {}
    } finally { try { lock.releaseLock(); } catch (e) {} }
  });
  return o;
}
// 하루 정리 — 종류마다 따로(하나가 멈춰도 나머지는 돈다) · 건수 시트 · 실패는 바로 관리자 메일
function _purgeDaily_(forceDry) {
  var live = !forceDry && _pgLive_(), today = _kstYmd(new Date()), out = [];
  [['하객 사진', _pgGuestPhotos_], ['목소리 파일', _pgVoiceFiles_], ['원고', _pgScripts_], ['사회 대본', _pgMc_], ['식전 영상', _pgPrevideo_], ['결과물', _pgResults_], ['스냅 참고', _pgSnap_], ['백업 사본', function (lv) { return _pgBackups_(lv); }]].forEach(function (k) {   // [SCRIPT_PURGE_1130] «원고» 종류
    var o; try { o = k[1](live, today); } catch (e) { o = _pgNew_(k[0]); o.fail = 1; o.codes.push('(fail:' + String(e && e.message || e).slice(0, 60) + ')'); }
    out.push(o);
  });
  try {
    var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(PG.LOG) || ss.insertSheet(PG.LOG);
    if (sh.getLastRow() < 1) sh.appendRow(['날짜', '모드', '종류', '대상', live ? '지움' : '지움(시험: 지울 수 있음)', '실패']);
    out.forEach(function (o) { sh.appendRow([today, live ? '실제' : '시험', o.kind, o.target, o.done, o.fail]); });
  } catch (e) { Logger.log('[자료정리기록] ' + (e && e.message)); }
  var bad = out.filter(function (o) { return o.fail; });
  if (bad.length) {
    try { _nfAdminEmail('[Moment Edit] 자료 정리 실패 ' + bad.reduce(function (s, o) { return s + o.fail; }, 0) + '건' + (live ? '' : ' (시험 모드)'),
      bad.map(function (o) { return _pgEsc_(o.kind + ' · 실패 ' + o.fail + '건 · ' + o.codes.join(', ')); }).join('<br>') +
      '<br><br>지우지 못한 것은 표시를 바꾸지 않고 내일 다시 해요. 개인코드와 까닭(HTTP 코드)만 적었어요.'); } catch (e) {}
  }
  Logger.log('[purgeDaily] ' + (live ? '실제' : '시험') + ' · ' + out.map(function (o) { return o.kind + ' 대상 ' + o.target + ' · 지움 ' + o.done + ' · 실패 ' + o.fail; }).join(' / '));
  return { live: live, rows: out.map(function (o) { return { kind: o.kind, target: o.target, done: o.done, fail: o.fail }; }) };
}
function _pgEsc_(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
// 편집기 도구 — 지금 시험으로 한 번(아무것도 안 지움) · 실제 삭제 켜기 · 끄기
function purgeTestRun() { _requireAdmin();   /* [PURGE_POLICY_1106] */
  var r = _purgeDaily_(true); Logger.log(JSON.stringify(r)); return r; }
function purgeLiveOn() { _requireAdmin(); PropertiesService.getScriptProperties().setProperty(PG.LIVE, 'Y'); Logger.log('자료 정리 · 실제 삭제를 켰어요(다음 07시부터)'); return 'on'; /* [PURGE_POLICY_1106] */ }
function purgeLiveOff() { _requireAdmin(); PropertiesService.getScriptProperties().deleteProperty(PG.LIVE); Logger.log('자료 정리 · 시험 모드로 돌렸어요'); return 'off'; /* [PURGE_POLICY_1106] */ }

/* ★[TRIG_IN 2026-10-09 · B19] 예약 실행 15개의 첫 줄 — 정말 예약 실행인지 본 뒤 _TRUST 를 켠다(기획 16-4).
   ① 이미 믿는 실행 안(관리 화면 · 서버 길에서 불렀다) → 통과
   ② 시트 편집 이벤트(진짜 범위 객체가 있다) → 통과
   ③ 넘어온 triggerUid 가 이 프로젝트의 실제 트리거 아이디 → 통과 + «알아본 적 있음»을 적는다(TRIG_UID_OK)
   ④ 편집기(소유자)에서 직접 돌림 → 통과
   ⑤ 아직 ③을 한 번도 확인하지 못했다(배포 직후 · 또는 이 런타임이 아이디를 안 준다) → 막지 않고 모양만 적는다(TRIG_PROBE)
      — 확인 전에 막으면 아침 보고 · 알림 · 백업이 멈출 수 있다. 확인된 뒤부터는 ③ · ④ 가 아니면 막는다.
   deployStampCheck(99_deployCheck)가 TRIG_UID_OK · TRIG_PROBE 를 한 줄로 보여 준다. */
function _trigIn_(e) {   // [TRIG_IN] 예약 실행 15개의 첫 줄 — 위 주석의 ①~⑤
  if (_TRUST || _AUTHED || _SRV) { _TRUST = true; return; }
  try { if (e && e.range && typeof e.range.getRow === 'function') { _TRUST = true; return; } } catch (x) {}
  var uid = (e && e.triggerUid != null) ? String(e.triggerUid) : '';
  var hit = uid ? _trigUidIs_(uid) : 0;   // 0 아님 · 1 기억해 둔(알던) 목록에서 맞음 · 2 목록을 새로 읽어 맞음 · -1 목록을 못 읽었고 아는 목록도 없음
  var learned = ''; try { learned = PropertiesService.getScriptProperties().getProperty('TRIG_UID_OK') || ''; } catch (x) {}
  /* [TRIG_IN_WHY 2026-10-09 점검] 기록에 «그때 Session 메일»을 가린 꼴로 함께 적는다 — 예약 실행 안에서 메일이 잡히는지 운영 기록으로 안다.
     [TRIG_MISS_QUIET] 밖에서 온 글자는 영숫자만 적는다 · «목록에 없음»은 배우기 전에만 남긴다(배운 뒤에는 까닭 기록이 필요 없다) · 새로 배우면 지운다 */
  if (hit > 0) {
    _TRUST = true;
    /* [TRIG_LEARN_ANY 2026-10-09 라운드 3] 진짜 목록(새로 읽었거나 · 기억해 둔 · 알던)에서 맞으면 배운다 — 새로 읽은 때만 배우면 기억해 둔 목록이 늘 따뜻할 때 영영 못 배운다.
       배우면(또는 목록을 새로 읽으면) «목록에 없음» · «목록 못 읽음» 기록을 지운다(지난 일이라 덧줄로 남기지 않는다). */
    if (!learned) { try { PropertiesService.getScriptProperties().setProperty('TRIG_UID_OK', Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm') + ' · ' + _trigSafe_(uid).slice(0, 6) + ' · 메일 ' + _trigWho_()); } catch (x) {} }
    else if (learned.indexOf(' · 메일 ') === -1) { try { PropertiesService.getScriptProperties().setProperty('TRIG_UID_OK', Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm') + ' · ' + _trigSafe_(uid).slice(0, 6) + ' · 메일 ' + _trigWho_()); } catch (x) {} }   // [TRIG_IN_WHY] 옛 판이 배운 기록에는 메일 꼬리가 없다 — 한 번은 바로 다시 적는다
    else if (hit === 2) _trigMark_('TRIG_UID_OK', _trigSafe_(uid).slice(0, 6) + ' · 메일 ' + _trigWho_());   // 아이디는 앞 6자만 적는다
    if (!learned || hit === 2) { try { var _P = PropertiesService.getScriptProperties(); _P.deleteProperty('TRIG_UID_MISS'); _P.deleteProperty('TRIG_LIST_FAIL'); } catch (x) {} }
    return;
  }
  if (uid && hit === 0 && !learned) _trigMark_('TRIG_UID_MISS', 'uid ' + _trigSafe_(uid).slice(0, 6) + ' · 메일 ' + _trigWho_());
  if (_isOwnerRun_()) { _TRUST = true; return; }
  if (!learned) { _TRUST = true; var _pw = _trigWho_(), _pl = (hit < 0 ? '목록 못 읽음 · ' : '') + 'uid ' + (uid ? '있음' : '없음') + ' · ' + (e ? Object.keys(e).slice(0, 10).map(_trigSafe_).join(',') : '이벤트 없음') + ' · 메일 ' + _pw;
    /* [TRIG_PROBE_SLOT 2026-10-09 라운드 6] 예약 실행 모양(이벤트에 triggerUid · authMode)은 TRIG_PROBE · 그 밖은 TRIG_PROBE_X — 이벤트 없는 호출이 진짜 모양 기록을 덮지 않게.
       [라운드 7] 세는 열쇠는 칸 + 누가(가린 메일) — 모양으로 세면 밖에서 모양을 바꿔 가며 부를 때마다 쓰기가 생긴다. 예약 실행 칸은 한 시간이면 다시 적어 진짜 트리거가 자리를 되찾는다 */
    var _tl = !!(e && (e.triggerUid != null || e.authMode != null));
    _trigMark_(_tl ? 'TRIG_PROBE' : 'TRIG_PROBE_X', _pl, _trigSafe_(_pw) + (uid ? 'U' : 'N'), _tl ? 3600 : 21600); return; }   // [라운드 8] 아이디 있음 · 없음도 따로(메일이 숨은 진짜 예약 실행과 아이디 없는 익명이 한 칸을 나눠 쓰지 않게)   // [TRIG_IN_WHY] 누가
  if (hit < 0) _trigMark_('TRIG_LIST_FAIL', hit === -1 ? '목록 못 읽음 · 아는 목록 없음' : '목록 못 읽음 · 알던 목록에 없음');   // [TRIG_LIST_KNOWN] 배운 뒤에는 막고 남긴다
  throw new Error('허용되지 않은 요청입니다. (예약 실행 전용)' + _ownerHint_());   // [TRIG_IN_WHY] 편집기에서 막히면 어느 계정인지
}
function _trigSafe_(v) { return String(v == null ? '' : v).replace(/[^0-9A-Za-z_]/g, '').slice(0, 12); }   // [TRIG_MISS_QUIET] 기록에는 영숫자만
function _trigWho_() { var m = (typeof _activeEmail_ === 'function') ? _activeEmail_() : ''; return m ? m.replace(/^(.)[^@]*(@.*)$/, '$1…$2') : '빈 값'; }   // [TRIG_IN_WHY] 가린 꼴 · admin.gs 가 옛 판이어도 멈추지 않게
/* [TRIG_LIST_KNOWN 2026-10-09 점검] 예약 실행 아이디 판정.
   목록을 새로 읽는 일은 1분에 5번까지(진짜 예약 실행은 1분에 몇 번 안 된다) · 못 읽으면(또는 다 쓰면) 마지막으로 알던 목록으로 판정한다.
   알던 목록은 진짜로 읽은 아이디만 더한다(속성 TRIG_UIDS_KNOWN · 최근 60개). 아는 목록이 아예 없을 때만 -1(배우기 전이면 통과 · 배운 뒤면 막는다). */
function _trigUidIs_(uid) {
  var c = null; try { c = CacheService.getScriptCache(); } catch (x) {}
  var list = null; try { var raw = c && c.get('TRIG_UIDS'); if (raw) { var o = JSON.parse(raw); list = Array.isArray(o) ? o : null; } } catch (x) {}
  if (list && list.indexOf(uid) !== -1) return 1;   // 기억해 둔 목록에서 맞음
  var _who = (typeof _effectiveEmail_ === 'function') ? String(_effectiveEmail_() || '') : '';   // [TRIG_LIST_KNOWN] 읽기 한도는 계정마다(트리거는 만든 계정의 권한으로 돈다)
  var mk = 'TRIG_READS_' + _who.replace(/[^0-9a-z]/g, '').slice(0, 40) + '_' + Math.floor(Date.now() / 60000), cnt = 0;
  try { cnt = Number(c && c.get(mk)) || 0; } catch (x) {}
  if (cnt >= 5) return _trigKnown_(uid);   // [TRIG_LIST_KNOWN] 이번 1분에 많이 읽었다 — 알던 목록으로
  try { if (c) c.put(mk, String(cnt + 1), 120); } catch (x) {}
  try { list = ScriptApp.getProjectTriggers().map(function (t) { return String(t.getUniqueId()); }); }
  catch (x) { var _kk = _trigKnown_(uid); return _kk === 0 ? -2 : _kk; }   // 못 읽었다(구글 쪽 일시 실패) — 알던 목록으로 · 거기에도 없으면 -2(기록을 남기고 막는다)
  try { if (c) c.put('TRIG_UIDS', JSON.stringify(list), 600); } catch (x) {}   // 기억이 실패해도 판정은 그대로(따로 try)
  _trigKnownAdd_(list);
  return list.indexOf(uid) !== -1 ? 2 : 0;
}
function _trigKnown_(uid) {   // [TRIG_LIST_KNOWN] 1 알던 목록에 있음 · 0 없음 · -1 아는 목록이 없음
  try { var k = JSON.parse(PropertiesService.getScriptProperties().getProperty('TRIG_UIDS_KNOWN') || 'null'); if (Array.isArray(k) && k.length) return k.indexOf(uid) !== -1 ? 1 : 0; } catch (x) {}
  return -1;
}
function _trigKnownAdd_(list) {   // [TRIG_LIST_KNOWN] 진짜로 읽은 아이디만 더한다(최근에 본 60개)
  try {
    var P = PropertiesService.getScriptProperties(), k; try { k = JSON.parse(P.getProperty('TRIG_UIDS_KNOWN') || '[]'); } catch (xp) { k = []; } if (!Array.isArray(k)) k = [];   // 깨진 값이면 새로 시작
    var next = k.filter(function (u) { return (list || []).indexOf(u) === -1; }).concat(list || []).slice(-60);   // 방금 본 아이디는 끝으로(오래 안 본 것부터 밀려난다)
    if (JSON.stringify(next) !== JSON.stringify(k)) P.setProperty('TRIG_UIDS_KNOWN', JSON.stringify(next));
  } catch (x) {}
}
function _trigMark_(key, val, sub, ttl) {   // 같은 표는 6시간에 한 번만 적는다(매분 도는 warmAvailCache) · sub 가 있으면 그것마다 따로 · ttl 초(기본 6시간)
  try { var c = CacheService.getScriptCache(), tk = 'TM_' + key + (sub ? '_' + String(sub).slice(0, 24) : ''); if (c.get(tk)) return; c.put(tk, '1', ttl || 21600); } catch (x) {}
  try { PropertiesService.getScriptProperties().setProperty(key, Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm') + ' · ' + String(val).slice(0, 160)); } catch (x) {}
}
function setupAllTriggers() { _requireAdmin();
  var plan = [
    { fn: 'expireUnsignedContracts', hour: 3,  label: '계약서 72h 만료 자동 파기' },
    { fn: 'flushHeldNotifies',       hour: 8,  label: '야간 보류 알림 아침 발송' },
    { fn: 'sendDailyReminders',      hour: 9,  label: '상담 D-1 리마인드(고객+운영자)' },
    { fn: 'sendHoldExpiryNotices',   hour: 9,  label: '임시고정 만료 D-3 안내' },
    { fn: 'sendBalanceReminders',    hour: 10, label: '잔금 D-9 리마인드' },
    { fn: 'sendMidReminders',        hour: 10, label: '중도금 D-149 리마인드' },
    { fn: 'sendArchiveExpiryNotices', hour: 11, label: '결과물 보관 만료 7일 전 통지' },
    { fn: 'sendVideoDueNotices',     hour: 10, label: '식전 · 식중 영상 기한 안내(예식 14일 · 7일 전 · 89_prevideo) [MID_VIDEO_1106]' },
    { fn: 'sendPrepChecks',          hour: 11, label: '준비 체크 안내(T24 · 예식 14일 · 3일 전 · 남은 것 있을 때만 · 영상 안내 10시 뒤) [PREPCHK_T24_1204]' },
    { fn: 'sendEveReminders',        hour: 18, label: '내일 예식 안내(T25 · 예식 하루 전 · 스위치 꺼져 있으면 아무것도 안 함) [EVE_T25_1130]' },
    { fn: 'aiDaily',                 hour: 9,  label: 'AI 직원실 일일 안전점검·요약·인계 24h 리마인드' },
    { fn: 'weeklyBackup',            hour: 5,  weekly: true, label: '주간 데이터 백업(스프레드시트 사본·최근 8주 보관)' },
    { fn: 'weeklyReceiptAudit',      hour: 9,  weekly: true, label: '현금영수증 미발행 주간 점검(월)' },
    { fn: 'purgeAdvisorLog',         hour: 4,  weekly: true, label: '상담사 질문 로그 90일 정리(월)' },
    { fn: 'warmAvailCache',          minutes: 1, label: '가능일 캐시 워밍(기존)' },
    // [LETTER_MERGED 2026-09-25] 옛 Letter System 프로젝트의 setupVimeoGuard 가 걸던 것 — 87_letter 로 옮겨 여기서 건다
    { fn: 'vimeoGuardDaily',         hour: 7,  label: '청첩장 영상 미등록 D-3 점검 + 예식 6개월 뒤 청첩장·편지 개인정보 파기' }
  ];
  var names = plan.map(function (p) { return p.fn; });
  var purge = names.concat(['sendMorningBrief']);   // 통합·폐지된 구 트리거(아침 브리핑→aiMorningReport)도 함께 제거
  ScriptApp.getProjectTriggers().forEach(function (t) { if (purge.indexOf(t.getHandlerFunction()) !== -1) ScriptApp.deleteTrigger(t); });
  var out = [];
  plan.forEach(function (p) {
    var b = ScriptApp.newTrigger(p.fn).timeBased();
    if (p.minutes) b.everyMinutes(p.minutes).create();
    else if (p.weekly) b.onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(p.hour).create();
    else b.everyDays(1).atHour(p.hour).create();
    out.push((p.minutes ? ('매 ' + p.minutes + '분') : (p.weekly ? ('매주 월 ' + p.hour + '시') : ('매일 ' + p.hour + '시'))) + ' · ' + p.label + ' (' + p.fn + ')');
  });
  // [TRIG_LIST_KNOWN 2026-10-09 점검] 새 아이디를 바로 알아보게 — 기억해 둔 목록을 비우고 알던 목록에 더한다
  try { CacheService.getScriptCache().remove('TRIG_UIDS'); } catch (x) {}
  try { _trigKnownAdd_(ScriptApp.getProjectTriggers().map(function (t) { return String(t.getUniqueId()); })); } catch (x) {}
  var msg = '트리거 ' + plan.length + '개 설치 완료\n' + out.join('\n');
  Logger.log(msg);
  return msg;
}
// setupBalanceReminderTrigger 제거(2026-06-16): setupAllTriggers가 sendBalanceReminders를 동일 등록 → 중복 셋업 경로 정리. 트리거 등록은 setupAllTriggers 하나로 일원화.
// [1회 실행] Customers에 잔금·예식일 컬럼 추가(멱등).
function addBalanceColumns() { _requireAdmin();
  var sheet = getCustomersSheet();
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
  var need = ['예식일', '잔금상태', '잔금입금자명', '잔금입금신호', '잔금확인일시', '잔금리마인드'], added = [];
  need.forEach(function (h) { if (headers.indexOf(h) === -1) { sheet.getRange(1, sheet.getLastColumn() + 1).setValue(h); added.push(h); } });
  return added.length ? ('추가됨: ' + added.join(', ')) : '이미 모두 있음';
}
/* ★[TEST_PICK_1204 2026-12-04 CEO 19:24 · 대표님 «추천대로» · J-1129-151] 시험 고객 코드를 사람이 찾아 적지 않는다.
   TEST_SEND_CODE 가 비어 있으면 Customers 에서 «이름에 시험 · 테스트 · test»(adminCountsOnly 의 isTest 와 같은 자) 이면서
   연락처(숫자만) = 스크립트 속성 ADMIN_PHONE(숫자만) 인 줄만 후보로 삼는다 — 연락처가 대표님 번호인 줄뿐이라 남의 번호로 가지 않는다.
   0개면 멈춘다 · 여럿이면 그 시험을 보낼 수 있는 첫 후보([TEST_PICK2_1204]). 로그에는 개수와 가린 코드(앞 2자)만 — 번호 · 이름은 찍지 않는다.
   testSendCheckMe = 보내지 않고 준비만 본다(후보 수 · T24 남은 것 수 · T25 도착 시각 있음). */
function _testSendPick_() { _gsr_();   // [TEST_PICK_1204] 후보 찾기 · 보내지 않음
  var adm = String(PropertiesService.getScriptProperties().getProperty('ADMIN_PHONE') || '').replace(/[^0-9]/g, '');
  if (!adm) return { n: 0, codes: [], why: 'ADMIN_PHONE 비어 있음' };
  var sh = getCustomersSheet(), col = buildHeaderIndex(sh), last = sh.getLastRow(), codes = [];
  if (last < P.DATA_START_ROW) return { n: 0, codes: [] };
  var v = sh.getRange(P.DATA_START_ROW, 1, last - P.DATA_START_ROW + 1, sh.getLastColumn()).getValues();
  var g = function (r, h) { var k = col[h]; return k ? r[k - 1] : ''; };
  v.forEach(function (r) {
    var code = String(g(r, '개인코드') || '').trim().toUpperCase(); if (!code) return;
    if (!/시험|테스트|test/i.test(String(g(r, '신랑이름') || '') + ' ' + String(g(r, '신부이름') || ''))) return;
    if (String(g(r, '연락처') || '').replace(/[^0-9]/g, '') !== adm) return;
    codes.push(code);
  });
  return { n: codes.length, codes: codes };
}
function _testSendCode_(need) { _gsr_();   // [TEST_PICK_1204] 시험 발송에 쓸 코드 하나(없으면 멈춤) · need = 't24' | 't25' | ''
  var c = String(PropertiesService.getScriptProperties().getProperty('TEST_SEND_CODE') || '').trim();
  if (c) return c;
  var p = _testSendPick_();
  if (!p.n) throw new Error('시험 고객 후보 0개' + (p.why ? ' · ' + p.why : '') + ' — 관리자에서 시험 고객 하나를 대표님 번호로');
  /* [TEST_PICK2_1204 4-1 19:55 · 실측 후보 2개] 후보는 모두 연락처 = ADMIN_PHONE 이라 여럿이어도 대표님 폰으로만 간다 —
     그중 «그 시험을 보낼 수 있는»(T24 = 남은 것 있음 · T25 = 도착 시각 있음) 첫 후보를 고른다 · 없으면 첫 후보(보내는 함수가 까닭을 돌려준다) */
  for (var i = 0; i < p.codes.length; i++) {
    var cu = null; try { cu = findCustomerByCode(p.codes[i]); } catch (e) { cu = null; } if (!cu) continue;
    var ok = true;
    try { if (need === 't24') ok = (_prepCheckItems_(cu).items || []).length > 0; else if (need === 't25') ok = !!_eveVars_(cu).arrive; } catch (e) { ok = false; }
    if (ok) { Logger.log('시험 고객 ' + (i + 1) + '/' + p.n + ' · ' + p.codes[i].slice(0, 2) + '***'); return p.codes[i]; }
  }
  return p.codes[0];
}
function testSendCheckMe() { _requireAdmin();   // [TEST_PICK_1204] 보내지 않고 준비만 본다 · [TEST_PICK2_1204] 후보마다
  var pr = String(PropertiesService.getScriptProperties().getProperty('TEST_SEND_CODE') || '').trim();
  var p = pr ? { n: 1, codes: [pr] } : _testSendPick_(), rows = [];
  p.codes.forEach(function (c) {
    var cu = null; try { cu = findCustomerByCode(c); } catch (e) { cu = null; }
    var it = { items: [] }, x = {}; if (cu) { try { it = _prepCheckItems_(cu); } catch (e) {} try { x = _eveVars_(cu); } catch (e) {} }
    rows.push({ code: c.slice(0, 2) + '***', found: !!cu, t24Left: (it.items || []).length, t25Arrive: !!x.arrive });
  });
  var out = { ok: p.n > 0, n: p.n, why: p.why || '', rows: rows };
  Logger.log(JSON.stringify(out)); return out;
}
/* ★[TEST_WED_1204 2026-12-04 7-0 20:59 · COO 추천 +20 · J-1129-151] 시험 고객(이름 시험 · 연락처 = ADMIN_PHONE · T24 남은 것 있는 첫 후보)의
   Customers «예식일» 한 칸만 오늘 +20 으로 — 정기 발송(14 · 13 · 3 · 2일)에 걸리지 않고 testPrepCheckSendMe 로 한 통만 받게.
   원래 값은 스크립트 속성 TEST_WED_PREV 에 두고 testWedRestoreMe 로 되돌린다(시험 끝나면 꼭) · 실고객 줄은 손대지 않는다(후보 = 시험 이름 + 대표님 번호뿐).
   countSignedMe = 계약상태 «서명완료» 줄 수와 그중 시험 고객 수만 로그(이름 · 코드 · 번호 안 찍음 · 3-0 계약서 문구용). */
function testWedSetMe() { _requireAdmin();   // [TEST_WED_1204] 시험 고객 예식일을 오늘 +20 으로
  var pr = PropertiesService.getScriptProperties();
  if (pr.getProperty('TEST_WED_PREV')) throw new Error('이미 바꿔 둔 예식일이 있음 — 먼저 testWedRestoreMe');
  var p = _testSendPick_(), code = '';
  for (var i = 0; i < p.codes.length && !code; i++) { var cu = findCustomerByCode(p.codes[i]); try { if (cu && (_prepCheckItems_(cu).items || []).length) code = p.codes[i]; } catch (e) {} }
  if (!code) throw new Error('T24 남은 것이 있는 시험 고객 없음(후보 ' + p.n + '개)');
  var sh = getCustomersSheet(), col = buildHeaderIndex(sh), c = col['예식일']; if (!c) throw new Error('예식일 칸 없음');
  var cust = findCustomerByCode(code), cell = sh.getRange(cust.num, c), v = cell.getValue();
  var prev = (v instanceof Date) ? { d: Utilities.formatDate(v, 'Asia/Seoul', 'yyyy-MM-dd') } : { s: String(v == null ? '' : v) };
  var to = _shiftYmd(Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'), 20);
  pr.setProperty('TEST_WED_PREV', JSON.stringify({ code: code, prev: prev }));
  cell.setValue(to);
  var out = { ok: true, code: code.slice(0, 2) + '***', to: to, t24Left: (_prepCheckItems_(findCustomerByCode(code)).items || []).length };
  Logger.log(JSON.stringify(out)); return out;
}
function testWedRestoreMe() { _requireAdmin();   // [TEST_WED_1204] 바꿔 둔 예식일을 원래대로
  var pr = PropertiesService.getScriptProperties(), raw = pr.getProperty('TEST_WED_PREV'); if (!raw) throw new Error('되돌릴 것 없음');
  var o = JSON.parse(raw), cust = findCustomerByCode(o.code); if (!cust) throw new Error('그 시험 고객이 없음');
  var sh = getCustomersSheet(), c = buildHeaderIndex(sh)['예식일'], cell = sh.getRange(cust.num, c);
  if (o.prev && o.prev.d) { var a = o.prev.d.split('-'); cell.setValue(new Date(+a[0], +a[1] - 1, +a[2])); } else cell.setValue((o.prev && o.prev.s) || '');
  pr.deleteProperty('TEST_WED_PREV');
  Logger.log('되돌림 · ' + o.code.slice(0, 2) + '***'); return { ok: true };
}
function countSignedMe() { _requireAdmin();   // [TEST_WED_1204] 서명완료 줄 수 · 그중 시험 고객 수(개수만)
  var sh = getCustomersSheet(), col = buildHeaderIndex(sh), last = sh.getLastRow(), n = 0, t = 0;
  if (last >= P.DATA_START_ROW) sh.getRange(P.DATA_START_ROW, 1, last - P.DATA_START_ROW + 1, sh.getLastColumn()).getValues().forEach(function (r) {
    var g = function (h) { var k = col[h]; return k ? r[k - 1] : ''; };
    if (!String(g('개인코드') || '').trim() || String(g('계약상태') || '').trim() !== '서명완료') return;
    n++; if (/시험|테스트|test/i.test(String(g('신랑이름') || '') + ' ' + String(g('신부이름') || ''))) t++;
  });
  var out = { signed: n, test: t, real: n - t }; Logger.log(JSON.stringify(out)); return out;
}
/* ★[TEST_SEND_ME_1204 부장 · 4-1] GAS 편집기는 함수에 인자를 넣어 실행할 수 없다 — 시험 고객 개인코드는 스크립트 속성 TEST_SEND_CODE 에 두고,
   편집기 드롭다운에서 이 둘을 고른다. 본문은 testPrepCheckSend · testEveReminderSend(PREPCHK_T24_1204) 그대로 · 돌려준 값은 실행 로그에 */
function testPrepCheckSendMe() { _requireAdmin();   // [TEST_SEND_ME_1204] T24 시험 · 코드는 TEST_SEND_CODE
  var c = _testSendCode_('t24');   // [TEST_PICK_1204] 비어 있으면 시험 고객(이름 시험 · 연락처 = ADMIN_PHONE) 중 보낼 수 있는 하나
  var r = testPrepCheckSend(c); Logger.log(JSON.stringify(r)); return r;
}
function testEveReminderSendMe() { _requireAdmin();   // [TEST_SEND_ME_1204] T25 시험 · 코드는 TEST_SEND_CODE
  var c = _testSendCode_('t25');   // [TEST_PICK_1204] 비어 있으면 시험 고객(이름 시험 · 연락처 = ADMIN_PHONE) 중 보낼 수 있는 하나
  var r = testEveReminderSend(c); Logger.log(JSON.stringify(r)); return r;
}
