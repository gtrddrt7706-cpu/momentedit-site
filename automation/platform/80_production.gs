/**
 * Moment Edit · 통합 플랫폼 — 03 제작 (공통 기초정보 + 3트랙)
 * ──────────────────────────────────────────────────────────────────────────
 * 입금완료 후 진입. 공통 기초정보(이름 한/영·예식일시)를 제작임시저장(16열 JSON)에 저장.
 *   이메일은 입력받지 않고 계정 이메일(Customers '이메일')을 자동 재사용 — 청첩장 Couples 시드용.
 * 4트랙(청첩장·다이닝·식순·최종확정) 상태 대시보드 — 청첩장 상세=04. 최종확정=인원(초과 스탠딩 요금)·음료·특이사항.
 *
 * [두 층위] 제작상태(Customers 13)·현재단계=제작중(여정). 단계 전이는 setCustomerStage('produce') 단일점.
 * [저장] 제작임시저장 JSON = { base:{...}, tracks:{invitation,dining,ritual,final}, invitationDraft:{...}(04), diningDraft, ritualDraft, finalDraft }.
 *        04 발행 때 base/invitationDraft → Couples 로 promote.
 * [재사용] resolveSession(30) · getCustomersSheet/buildHeaderIndex · findCustomerByCode/touchCustomer(20)
 *          · _parseJsonSafe(70) · fmtKST · setCustomerStage(consultation)
 */

var PRODUCTION_STAGES = ['입금완료', '제작중'];   // 제작 UI 노출 단계

// [03-1] 공통 기초정보 저장(고객) → 제작임시저장.base + 제작상태=작성중 + 현재단계→제작중.
//   가드: 입금완료/제작중 단계만. 이름(한)은 Customers 마스터에도 반영(확인·보완 결과).
function handleSaveProductionBase(body) { _gsr_(); /* [GSR_GATE 2026-10-09] 공개 함수의 첫 줄 문 · 서버 길 · 예약 실행 · 관리자 · 소유자 안에서만 */
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };

  var base = (body && body.base) || {};
  var groomKo = String(base.groomKo || '').trim();
  var brideKo = String(base.brideKo || '').trim();
  if (!groomKo || !brideKo) return { ok: false, error: '신랑·신부 이름을 입력해 주세요.' };

  var _nqB = [];   // 손상 경고 메일 등 외부 I/O — 락 해제 후(finally) 발송
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요. (서버 혼잡)' }; }
  try {
    var sheet = getCustomersSheet();
    var colOf = buildHeaderIndex(sheet);
    var cust = findCustomerByCode(code);
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
    if (String(cust.get('상품타입') || '').trim() === '웨딩스냅') return { ok: false, error: '웨딩스냅은 제작 단계가 없습니다.' };   // 스냅이 '제작중'으로 잘못 전이되어 관리자 화면에서 사라지는 것 방지
    var stage = String(cust.get('현재단계') || '').trim();
    if (PRODUCTION_STAGES.indexOf(stage) === -1) return { ok: false, error: '아직 제작 단계가 아닙니다.' };

    var _cm0 = _prodColsMissingError(colOf, code, _nqB); if (_cm0) return _cm0;   // [A-1] 컬럼 미생성 상태에서의 무증상 유실 차단
    var _dl0 = _prodDraftLoadSafe(cust, code, _nqB); if (!_dl0.ok) return _dl0.res;   // 손상 컬럼 위 저장 금지(메타만 갱신 · PROD_COL_SPLIT)
    var draft = _dl0.d;
    // 이메일은 폼에서 받지 않는다 — 계정 이메일 우선, 없으면 기존 저장값 유지(85 청첩장 Couples 시드가 계속 차도록)
    var email = String((cust.get('이메일') || (draft.base && draft.base.email) || '')).trim();
    // 예식 일시도 폼에서 받지 않는다 — 계약 확정값(예식일 톱레벨 + 계약 슬롯→본예식 +1h)을 서버가 채움(청첩장·식순 단일 기준)
    var wDate = _ymdOf(cust.get('예식일')) || String((draft.base && draft.base.weddingDate) || base.weddingDate || '').trim();
    // [승자 통일] 예식시간 = 계약 슬롯 매핑 우선(마이페이지 표시와 동일 기준) · 저장된 base는 폴백 — 구버전 폼 잔존값이 청첩장·식순에 옛 시간을 찍던 문제 방지
    var _ci0 = _parseJsonSafe(cust.get('동의기록')).계약정보 || {};
    var _ctrT0 = ({ '09:00': '10:00', '12:20': '13:20', '15:40': '16:40' })[String(_ci0.weddingTime || '').trim()] || '';
    var wTime = _ctrT0 || String((draft.base && draft.base.weddingTime) || base.weddingTime || '').trim();
    var _obJ = JSON.stringify((function () { var o = draft.base ? JSON.parse(JSON.stringify(draft.base)) : {}; delete o.savedAt; return o; })());   // 확인서 해제 판정용(savedAt 제외 실변경만)
    draft.base = {
      groomKo: groomKo,
      brideKo: brideKo,
      groomEn: String(base.groomEn || '').trim(),
      brideEn: String(base.brideEn || '').trim(),
      email: email,
      weddingDate: wDate,
      weddingTime: wTime,
      savedAt: fmtKST(new Date())
    };
    var _nbJ = JSON.stringify((function () { var o = JSON.parse(JSON.stringify(draft.base)); delete o.savedAt; return o; })());
    if (draft.confirm && _obJ !== _nbJ) _prodConfirmVoid(draft);   // [예식 확인서] 기초정보(이름·일시) 실변경도 확인 해제
    var _szB = _prodSizeError(draft, { cust: cust });   // [A급2·B급1] err를 삼키지 않게 사전 검사 + 행 전체 합산
    if (_szB) return { ok: false, error: _szB };
    var upd = _prodStoreCols(draft, { '제작상태': '작성중' }, { cust: cust });   // PROD_ACCESSOR
    if (wDate) upd['예식일'] = wDate;   // 잔금 D-day 산출용 톱레벨 컬럼(시그 D-9 · 스냅 D-7 — PAYMENT 단일 출처 · 계약 확정값 재기록 · 무해)
    /* [SNAP_BALANCE_D7] 이 컬럼이 잔금 D-day 의 근거다 — 시그 D-9 · 스냅 D-7 은 PAYMENT 한 곳에서 갈린다 */
    upd['신랑이름'] = groomKo;            // 확인·보완 결과를 마스터에 반영
    upd['신부이름'] = brideKo;
    touchCustomer(sheet, colOf, cust.num, upd);
    setCustomerStage(code, 'produce');    // 입금완료 → 제작중 (단일 전이점)
    return { ok: true };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
    _nqB.forEach(function (f) { try { f(); } catch (e) {} });   // 손상 경고 등 외부 I/O는 락 해제 후
  }
}

// [03-1b] 기초정보 서버 구성 — 입력 화면 없이: 이름=청첩장 위저드 draft(없으면 기존 base→마스터), 이메일=계정, 일시=계약 확정(예식일+슬롯→본예식 +1h).
//   발행(85 handlePublishInvitation) 등에서 호출해 prodDraft.base를 채워 돌려준다(저장은 호출자가).
function _ensureProductionBase(cust, prodDraft, invDraft) { _gsr_();
  var b = (prodDraft && prodDraft.base) || {};
  var iv = invDraft || {};
  var gKo = String(iv.groomKo || b.groomKo || cust.get('신랑이름') || '').trim();
  var bKo = String(iv.brideKo || b.brideKo || cust.get('신부이름') || '').trim();
  var gEn = String(iv.groomEn || b.groomEn || '').trim();
  var bEn = String(iv.brideEn || b.brideEn || '').trim();
  var email = String((cust.get('이메일') || b.email || '')).trim();
  var wDate = _ymdOf(cust.get('예식일')) || String(b.weddingDate || '').trim();
  // [승자 통일] 예식시간 = 계약 슬롯 매핑 우선 · 저장값 폴백(위 handleSaveProductionBase와 동일 기준)
  var _ci = _parseJsonSafe(cust.get('동의기록')).계약정보 || {};
  var _ctrT = ({ '09:00': '10:00', '12:20': '13:20', '15:40': '16:40' })[String(_ci.weddingTime || '').trim()] || '';
  var wTime = _ctrT || String(b.weddingTime || '').trim();
  prodDraft.base = { groomKo: gKo, brideKo: bKo, groomEn: gEn, brideEn: bEn, email: email, weddingDate: wDate, weddingTime: wTime, savedAt: fmtKST(new Date()),
    ciGroomEmail: String(_ci.groomEmail || '').trim(), ciBrideEmail: String(_ci.brideEmail || '').trim() };   // [LETTER_MAIL_A 2026-11-06] 계약서 요청 때 적은 신랑 · 신부 이메일(하객 편지 받는 곳 · 85_invitation)
  return prodDraft.base;
}

// [03-F] 최종 확정 인원 정책 = 계약서 단일 기준(전원 착석 · 최대 35명 · ★추가금 없음)
// ★단일 출처는 여기(실청구·검증). 값 변경 시 아래 5곳의 문구·상수도 반드시 함께 동기화(놓치면 계약서·안내와 청구액이 충돌):
//   ① mypage.html MP_FINAL_POLICY(표시 기본값 · 서버 finalPolicy가 덮음) ② contract/v1-1.html 8조 법문구(고객이 서명하는 문서)
//   ③ inquiry.html 안내문+인원 검증(35명) ④ api/_kb.js AI 챗봇 KB ⑤ assets/advisor-kb.js
var FINAL_CONFIRM = { 착석: 35, 최대: 35, 초과단가: 0 };
//   ★[CAP_35 2026-11-22 사장님 «35석으로 올리기»] 30 → 35 — 캔들존 확정 배치(원형 9테이블 · 35석 · 혼주 4석 포함 · assets/seat-plan.js)가 35석을 그린다.
//     계약서 v1.17 · 홈페이지 · 상담 신청 · AI 안내가 같은 수를 말한다(guest-cap-truth 가 잰다).
//   ★[SEATED30] 착석 25 → 30 · 스탠딩 폐지 (2026-09-13 대표 지시 검토38 "서른 분까지 앉아서 식을 볼 수 있게 할 거야").
//     되살리지 말 것 — 근거가 셋이다:
//       ①우리 좌석 편집기가 이미 30석을 그린다(mypage.html autoSeatTables `[SEAT_PER5]` 6테이블×5석 =30,
//         2026-09-14 대표 확인 "5명이 맞다"). 「스탠딩 5」는 **우리 자신의 좌석표와 모순**이었다.
//       ②제출한 신청서 Q3-2 가 「서른 분 모두 앉아서 식을 보실 수 있게 자리를 놓습니다」라고 적었다.
//       ③대표결정_반영대장.tsv 에 MUST 두 줄(검토6·검토38)로 있고, 체크리스트에 미완료로 남아 있었다.
//     ★2026-09-19 점검에서 드러난 사고 — 이 지시가 9/13 에 나왔는데 코드에 안 내려온 사이,
//       내가 같은 자리를 「착석 25 + 스탠딩 5, 추가금 0」으로 고쳐 **폐지된 개념을 계약서에 되살렸다**
//       (제거 지시 보존 규칙 위반). 지시는 문서에만 있으면 죽는다 — 그래서 guest-cap-truth 게이트에 건다.
//   ★초과단가 50000 → 0 (2026-09-19 대표 지시 "30명 추가금없음"). 착석 30이면 standing 이 늘 0 이라
//     단가는 이제 아무 데도 안 곱해지지만, 상수는 남긴다 — 되살릴 때 곱할 자리가 있어야 하고
//     balance-sim 이 그 배선을 unitOn() 으로 계속 검증한다.

// ══ [PROD_COL_SPLIT 2026-07-25 · Wave 4 PR-B] 제작 데이터 = 트랙별 컬럼 + 메타 컬럼 ══
//   왜: 단일 셀(제작임시저장) 시절엔 한 트랙이 셀 한도(5만)를 밀어올리면 그 고객의 '모든' 트랙 저장이 마비됐다.
//   트랙마다 컬럼을 주면 폭주 반경이 그 트랙 안에서 끝난다(캡·손상 방어 모두 컬럼 단위로 격리).
//
//   [크로스트랙 키의 거처] base·tracks·confirm·confirmStale·eventId·invitationUrls는 어느 트랙에도 안 묶인다 → 제작_meta 전용 컬럼.
//     (특정 트랙 컬럼에 얹으면 그 트랙의 캡이 예식 확인서 스냅샷까지 게이트하게 됨 — 분리의 목적과 정반대)
//     예외 _prev(force 덮어쓰기 직전 1세대 백업)는 그 트랙의 데이터이므로 해당 트랙 컬럼에 함께 넣는다(메타 캡을 백업이 잡아먹지 않게).
//
//   [두 세대 공존] 구셀(제작임시저장)은 이 PR에서 절대 지우지 않는다.
//     · 읽기: 신 컬럼 우선 → 비어 있으면 구셀 폴백
//     · 쓰기: 구셀 미갱신·미삭제(동결). 구세대 행의 첫 저장은 '전 트랙을 한꺼번에' 이전해 반쪽 상태를 만들지 않는다.
//       (트랙 A만 저장하는 락 안에서 구셀을 비우면, 아직 안 옮긴 B·C가 그 순간 증발한다 — 지연 마이그레이션의 전형적 사고)
//     · 구셀 정리(비우기)는 운영 안정 후 별도 결정 — 라이브 문제 시 되돌아갈 창구를 1세대 남겨 둔다.
var PROD_LEGACY_COL = '제작임시저장';                 // 구세대 단일 셀(동결 · 읽기 폴백 전용)
var PROD_META_COL = '제작_meta';                      // 크로스트랙 키 전용
var PROD_TRACK_COL = { ritual: '제작_ritual', dining: '제작_dining', seat: '제작_seat', guideinfo: '제작_guideinfo', snap: '제작_snap', final: '제작_final', invitation: '제작_invitation' };
var PROD_META_KEYS = ['base', 'tracks', 'confirm', 'confirmStale', 'eventId', 'invitationUrls', 'snapMeta', 'fit'];   // fit = [FIT_1205] 우리 예식 맞추기(첫 열림 시각 · 바꾼 시각 · 1 · 2번 답)   // snapMeta = [SNAP_PICK_V2] 디렉터 확인·올린 사진 기록·브리프(스냅 트랙 지문을 흔들지 않게 메타에 둔다)
//   컬럼별 캡 — ritual·dining은 종전 12k 유지(고객 글이 실제로 들어가는 트랙) · 나머지 20k · meta 20k.
//   합산 상한: 셀당 5만은 컬럼 분리로 풀리지만 시트 '행' 전체 한도는 그대로라 느슨한 총량 상한을 남긴다.
var PROD_CAP = { ritual: 12000, dining: 12000, meta: 20000, other: 20000, total: 120000, cellHard: 45000 };   // cellHard = 이전(마이그레이션) 중에만 적용하는 셀 하드 한도(시트 셀 5만 미만) — 기존 합법 데이터가 이전에서 막히지 않게

function _prodCols() { _gsr_();   // 제작 데이터가 실제로 들어있는 컬럼 전체 — 롤백 초기화·PII 파기·좌석 캐시·시트 서식이 참조하는 스키마 단일 출처
  var out = [PROD_LEGACY_COL, PROD_META_COL];
  for (var t in PROD_TRACK_COL) { if (PROD_TRACK_COL.hasOwnProperty(t)) out.push(PROD_TRACK_COL[t]); }
  return out;
}
function _prodNewCols() { _gsr_(); return _prodCols().slice(1); }   // 구셀을 뺀 신설 컬럼만(합산 캡 대상)
// 컬럼 생성 순서 — ★제작_meta를 '마지막'에. meta가 있으면 그 행은 migrated로 판정되는데,
//   6분 타임아웃·수동 중단으로 meta만 생기면 아직 없는 트랙 컬럼 쓰기가 조용히 사라진다(writeCell이 헤더 없으면 skip).
//   meta를 끝에 두면 '전부 있거나 전부 없거나'가 되어 어중간한 상태가 생기지 않는다.
function _prodCreateOrder() { _gsr_(); var o = []; for (var t in PROD_TRACK_COL) { if (PROD_TRACK_COL.hasOwnProperty(t)) o.push(PROD_TRACK_COL[t]); } o.push(PROD_META_COL); return o; }
// [A-1 가드] 신 컬럼이 시트에 없으면 저장을 '조용히 잃는' 대신 '시끄럽게 거부'한다.
//   writeCell은 헤더가 없으면 로그만 남기고 건너뛰는데, PR-B는 구셀에 안 쓰므로 그 저장은 어디에도 남지 않는다
//   (고객 화면엔 '저장됐어요' · 다음 로드에서 구셀 폴백으로 되돌아감 · 새 rev를 받았으니 다음 저장은 409로 굴러떨어짐).
//   배포 순서(컬럼 추가 → 배포)를 지키면 이 창은 없지만, 백업 복원·시트 재생성·부분 실행 대비로 코드에도 둔다.
function _prodColsMissing(colOf) { _gsr_(); return _prodNewCols().filter(function (h) { return !colOf[h]; }); }
function _prodColsMissingError(colOf, code, notifyQ) { _gsr_();
  var miss = _prodColsMissing(colOf);
  if (!miss.length) return null;
  try {
    var c = CacheService.getScriptCache(), ck = 'prodColMiss_' + (code || '-');
    if (!c.get(ck)) {
      c.put(ck, '1', 3600);
      var _send = function () { try { if (typeof _nfAdminLineEmail === 'function') _nfAdminLineEmail('[제작] 트랙 컬럼 누락으로 저장 차단 · ' + (code || '-') + ' · 없는 컬럼: ' + miss.join(', ') + ' · 80_production의 addProdTrackColumns 1회 실행 필요'); } catch (e2) {} };
      if (notifyQ && notifyQ.push) notifyQ.push(_send); else _send();
    }
  } catch (e) {}
  return { ok: false, error: '저장 준비가 아직 끝나지 않았어요. 잠시 후 다시 시도해 주세요.' };
}

// 트랙 컬럼 값 포장 — 평상시엔 draft 그대로(구조 단순). _prev가 있을 때만 {_d,_p} 래퍼(백업을 메타로 밀어내지 않기 위함).
function _prodTrackPack(draft, prev) { _gsr_();
  if (prev === undefined || prev === null) return (draft === undefined || draft === null) ? '' : JSON.stringify(draft);
  return JSON.stringify({ _d: (draft === undefined ? null : draft), _p: prev });
}
function _prodTrackUnpack(raw) { _gsr_();
  var o = _parseJsonSafe(raw);
  if (o && typeof o === 'object' && Object.prototype.toString.call(o) !== '[object Array]' && o._d !== undefined) return { draft: o._d, prev: o._p };
  return { draft: o, prev: undefined };
}

// 재조립 — get(헤더)만 받으면 행 객체(.get)든 목록 스캔(getter(rv,h))이든 같은 논리 객체를 만든다.
//   ★키 집합·값이 구세대와 동일해야 rev 지문(_prodStateRev·_prodTrackRev)이 흔들리지 않는다 →
//    없는 트랙은 {}로 채우지 않고 undefined 그대로 둔다(구셀 시절과 동일. {}로 채우면 '초안 있음'으로 오독돼 안내·표시가 달라짐).
function _prodAssemble(get) { _gsr_();
  var metaRaw = String(get(PROD_META_COL) || '').trim();
  var migrated = !!metaRaw;
  var legacy = null, legacyRead = false;
  function lg() { if (!legacyRead) { legacy = _parseJsonSafe(get(PROD_LEGACY_COL)); legacyRead = true; } return legacy; }   // 지연 파싱 — 신 컬럼으로 다 채워지면 구셀은 아예 안 읽는다
  var d = migrated ? _parseJsonSafe(metaRaw) : _parseJsonSafe(get(PROD_LEGACY_COL));
  for (var t in PROD_TRACK_COL) {
    if (!PROD_TRACK_COL.hasOwnProperty(t)) continue;
    var raw = String(get(PROD_TRACK_COL[t]) || '').trim();
    if (raw) {
      var up = _prodTrackUnpack(raw);
      d[t + 'Draft'] = up.draft;
      if (up.prev !== undefined) d._prev = up.prev;
    } else if (migrated) {
      var L = lg();   // 신세대인데 그 트랙만 비어 있음 → 구셀 폴백(혼재 행 · 아직 안 옮긴 트랙)
      if (L && L[t + 'Draft'] !== undefined) d[t + 'Draft'] = L[t + 'Draft'];
    }
  }
  if (!migrated) d._mig = true;   // 구셀 세대 표시 — 다음 저장에서 전 트랙 이전(저장 직전 제거되어 영속되지 않음)
  return d;
}
function _prodLoad(cust) { _gsr_(); return cust ? _prodAssemble(function (h) { return cust.get(h); }) : {}; }
function _prodLoadRaw(getter, rv) { _gsr_(); return _prodAssemble(function (h) { return getter(rv, h); }); }

// 직렬화 + 캡 검사 한 번에 — 같은 초안을 두 번 stringify하지 않게(호출부는 pack을 그대로 _prodStoreCols에 넘김).
//   opts.track: 그 트랙만 기록(락 시간 단축) · opts.full 또는 d._mig: 전 트랙 기록(구세대 첫 저장 = 통째 이전)
//   반환 { cols, err } — err이 있으면 저장 금지. ★stringify 실패를 ''로 삼키지 않는다(삼키면 다음 단계가 그대로 던져 '처리된 것처럼' 읽힘).
function _prodPack(d, opts) { _gsr_();
  opts = opts || {};
  var full = !!(d && d._mig) || opts.full === true;
  var track = opts.track || '';
  // ★[A급2] 마이그레이션은 절대 실패하면 안 된다 —
  //   구셀 시절 캡은 '전체 45,000'이라 한 트랙이 22,000자여도 합법이었다. 그 행을 옮길 때 새 트랙 캡(20,000)으로 막으면
  //   meta가 안 써져 migrated=false로 남고 → 다음 저장도 또 full → 또 초과 → 그 행은 무엇을 저장해도 영구히 무시된다.
  //   그래서 이전 중에는 셀 하드 한도(50,000 미만)만 본다. 이미 존재하는 합법 데이터는 통과시키고,
  //   캡은 '앞으로의 입력'을 막는 용도로만 쓴다(이전 후 그 트랙을 더 키우려 하면 그때 정상 거부).
  var migrating = !!(d && d._mig);
  var cols = {}, total = 0;
  function put(header, val, cap, label) {
    if (migrating) cap = Math.max(cap, PROD_CAP.cellHard);
    if (val.length > cap) return _prodTooLong_(label);   // ★[PROD_CAP_WORDS 2026-10-09 A~Z 점검 2라운드 A2-15] 칸 글자 수와 비교가 안 되는 숫자(저장 꼴 길이 · 최대 N자)는 싣지 않는다 — 어느 글을 줄일지만
    cols[header] = val; total += val.length; return '';
  }
  var meta = {};
  for (var i = 0; i < PROD_META_KEYS.length; i++) { var k = PROD_META_KEYS[i]; if (d[k] !== undefined) meta[k] = d[k]; }
  var metaJ; try { metaJ = JSON.stringify(meta); } catch (e) { return { cols: {}, err: '저장할 내용을 정리하지 못했어요. 새로고침 후 다시 시도해 주세요.' }; }
  var err = put(PROD_META_COL, metaJ, PROD_CAP.meta, '기본 정보');
  if (err) return { cols: {}, err: err };
  for (var t in PROD_TRACK_COL) {
    if (!PROD_TRACK_COL.hasOwnProperty(t)) continue;
    if (!full && t !== track) continue;   // 변경 트랙만(track이 비면 메타만 갱신 — 예: 확인서·예식일 동기화)
    var prevForT = (d._prev && String(d._prev.track || '') === t) ? d._prev : undefined;
    var val; try { val = _prodTrackPack(d[t + 'Draft'], prevForT); } catch (e2) { return { cols: {}, err: '저장할 내용을 정리하지 못했어요. 새로고침 후 다시 시도해 주세요.' }; }
    var cap = (PROD_CAP[t] !== undefined) ? PROD_CAP[t] : PROD_CAP.other, capP = cap, withPrev = !!prevForT;
    /* ★[RITUAL_CAP_OWN 2026-10-09 A~Z 점검 2라운드 A2-15] 식순은 옛 한 칸(S.tx 로 다시 짓는 사본)만큼 상한을 늘린다 — 두 분 글을 두 번 세지 않게.
       셀 한도(cellHard)는 넘지 않는다 · 저장 꼴은 그대로 */
    if (t === 'ritual') { cap = Math.min(cap + _ritualLegLen_(d[t + 'Draft']), PROD_CAP.cellHard); capP = withPrev ? Math.min(cap + _ritualLegLen_(prevForT.draft), PROD_CAP.cellHard) : cap; }
    // [B급2] 직전본 백업(_prev)이 캡을 밀어내면 백업을 포기한다 — 고객이 쓴 글은 7,000자인데 화면이 14,000자라고 말하며
    //   거부하면 안내대로 줄여도 원인을 못 찾는다. 우선순위는 '고객 데이터 저장' > '복구용 백업 1세대'.
    if (withPrev && val.length > capP && !migrating) {
      try { val = _prodTrackPack(d[t + 'Draft'], undefined); withPrev = false; } catch (e4) {}
    }
    err = put(PROD_TRACK_COL[t], val, withPrev ? capP : cap, t === 'ritual' ? '' : (TRACK_LABEL_KO[t] || t));   // [B2_GEUL_16] 식순은 어느 원고가 긴지 모른다 — 이름을 고정하지 않는다   /* [MEAL_NAME_1122] 이름표 dining «애프터 웨딩» → «예식 후 식사» */
    if (err) return { cols: {}, err: err };
  }
  // [B-6] 합산 상한은 '행 전체'를 묶어야 의미가 있다 — 이번에 쓰지 않는 컬럼의 현재 길이도 더한다.
  //   (이번 쓰기분만 더하면 트랙을 하나씩 채워 상한을 우회할 수 있어 '있는데 안 도는 가드'가 된다)
  if (opts.cust) {
    _prodNewCols().forEach(function (h) { if (cols[h] === undefined) { try { total += String(opts.cust.get(h) || '').length; } catch (e3) {} } });
  }
  var totalCap = migrating ? Math.max(PROD_CAP.total, 200000) : PROD_CAP.total;   // 이전 중에는 합산도 막지 않는다(구셀 45k 상한이라 실제로 넘을 수 없음 · 이론적 방어만)
  if (total > totalCap) return { cols: {}, err: _prodTooLong_('긴') };   // [PROD_CAP_WORDS] 행 전체 합산 — 숫자 없이
  return { cols: cols, err: '' };
}
var TRACK_LABEL_KO = { ritual: '식순', dining: '예식 후 식사', seat: '좌석 배치', guideinfo: '하객 안내', snap: '스냅 기획', final: '최종 확정', invitation: '청첩장' };   // 이름표 바꾼 표식은 이 이름표를 쓰는 _prodPack 본문 안([MEAL_NAME_1122])
/* ★[PROD_CAP_WORDS 2026-10-09 A~Z 점검 2라운드 A2-15] 길이 상한 거절 글 한 곳 — «글이 너무 길어요 · ○○ 글을 조금 줄여 주세요 (코드 S0)».
   종전 «현재 약 12947자 · 최대 12,000자»는 저장 꼴(JSON) 길이라 화면 칸 글자 수와 비교가 안 됐다 · 코드 글자는 부른 동작의 자리(저장 S · 올리기 U …) · 0 = 글이 곧 까닭 */
function _prodTooLong_(label) {
  // [PROD_CAP_WORDS] 표식은 함수 안에(배포 점검이 이 몸통을 읽는다 · FILE_COVER)
  var a = 'S'; try { if (typeof _errArea === 'function' && typeof __ERR_ACT !== 'undefined' && __ERR_ACT) a = _errArea(__ERR_ACT) || 'S'; } catch (e) { a = 'S'; }
  if (!label) return '입력한 글이 많아 저장하지 못했어요 · 긴 원고를 확인해 주세요 (코드 ' + a + '0)';   // ★[B2_GEUL_16] 어느 원고가 넘었는지 모르면(식순 합) 이름을 단정하지 않는다 · 빌더는 «글이 많아»도 LONG_NO_RETRY 로 읽는다
  return '글이 너무 길어요 · ' + label + ' 글을 조금 줄여 주세요 (코드 ' + a + '0)';
}
/* ★[RITUAL_CAP_OWN 2026-10-09 A~Z 점검 2라운드 A2-15] 식순 초안 크기 — 옛 한 칸(S.tx 두 칸으로 다시 짓는 사본)은 빼고 잰다. tx 에 짝이 없는 옛 칸(옛 빌더 초안)은 그 글이 원본이라 센다 */
function _ritualCapLen_(dr) {
  // [RITUAL_CAP_OWN] 표식은 함수 안에(배포 점검이 이 몸통을 읽는다 · FILE_COVER)
  var o = dr || {}, S = o.S;
  if (S && typeof S === 'object' && S.tx && typeof S.tx === 'object') {
    var S2 = {}, o2 = {}, k, cut = 0;
    for (k in S) if (Object.prototype.hasOwnProperty.call(S, k)) S2[k] = S[k];
    for (var kd in TX_MERGE_LEG) { if (Object.prototype.hasOwnProperty.call(S.tx, kd + '.g') || Object.prototype.hasOwnProperty.call(S.tx, kd + '.b')) { if (TX_MERGE_LEG[kd] in S2) cut++; delete S2[TX_MERGE_LEG[kd]]; } }
    if (cut) { for (k in o) if (Object.prototype.hasOwnProperty.call(o, k)) o2[k] = o[k]; o2.S = S2; o = o2; }
  }
  return JSON.stringify(o).length;
}
function _ritualLegLen_(dr) { var a = 0, b = 0; try { a = JSON.stringify(dr || {}).length; b = _ritualCapLen_(dr); } catch (e) { return 0; } return Math.max(0, a - b); }   // [RITUAL_CAP_OWN] 옛 한 칸이 차지하는 길이

// 쓰기 — 시트 업데이트 맵에 병합해 반환(touchCustomer 호출은 호출부가 1회 · 락 보유시간 단축).
//   ★구셀(PROD_LEGACY_COL)은 여기서 절대 건드리지 않는다(갱신·삭제 금지 · 위 '두 세대 공존' 참조).
function _prodStoreCols(d, upd, opts) { _gsr_();
  opts = opts || {};
  var pk = opts.pack || _prodPack(d, opts);
  // ★[A급2] err를 삼키면 cols가 빈 {}인 채로 진행돼 '아무것도 안 쓰고 ok:true'가 된다(화면엔 저장됐어요·시트엔 없음).
  //   호출부가 pack을 미리 검사했으면 여기 도달하지 않고, 안 했으면 던져서 조용한 성공 대신 실패로 드러낸다.
  if (pk.err) throw new Error(pk.err);
  upd = upd || {};
  if (d && d._mig !== undefined) { try { delete d._mig; } catch (e) {} }   // 내부 표시는 영속 금지
  for (var h in pk.cols) { if (pk.cols.hasOwnProperty(h)) upd[h] = pk.cols[h]; }
  return upd;
}
// [DRAFT_SIZE_CAP] 저장 전 용량 검사 — 컬럼별 캡 + 신설 컬럼 합산 상한. 초과면 고객 안내 문구, 통과면 ''.
function _prodSizeError(d, opts) { _gsr_(); return _prodPack(d, opts).err; }

// [진단 · 읽기 전용] 배포 전 점검 — 구셀 세대 행 중 '신 컬럼 캡을 넘길 트랙'이 있는지 미리 본다.
//   이전(마이그레이션) 자체는 캡을 안 보므로 막히지 않지만, 이전 후 그 트랙을 '더 수정'하려 하면 거부된다.
//   그 고객이 누구인지 배포 전에 알고 들어가려고 만든 목록(아무것도 쓰지 않음).
function checkProdCapOverflow() { _requireAdmin();
  var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
  var last = sheet.getLastRow();
  if (last < P.DATA_START_ROW) return '대상 행 없음';
  var vals = sheet.getRange(P.DATA_START_ROW, 1, last - P.DATA_START_ROW + 1, sheet.getLastColumn()).getValues();
  var out = [];
  for (var i = 0; i < vals.length; i++) {
    var get = function (h) { var c = colOf[h]; return c ? vals[i][c - 1] : ''; };
    var code = String(get('개인코드') || '').trim();
    if (!code) continue;
    var d = _prodAssemble(get);
    var over = [];
    // ★메타를 먼저 본다 — meta는 모든 저장 경로에서 매번 다시 pack되므로, 초과하면 그 트랙 하나가 아니라
    //   그 행의 '전 트랙' 저장이 막힌다(실패면이 제일 넓은데 진단에서 빠지면 안 됨).
    try {
      var _mo = {}; for (var _mk = 0; _mk < PROD_META_KEYS.length; _mk++) { var _k2 = PROD_META_KEYS[_mk]; if (d[_k2] !== undefined) _mo[_k2] = d[_k2]; }
      var _ml = JSON.stringify(_mo).length;
      if (_ml > PROD_CAP.meta) over.push('meta ' + _ml + '자(캡 ' + PROD_CAP.meta + ' · 전 트랙 저장 차단)');
    } catch (eM) {}
    for (var t in PROD_TRACK_COL) {
      if (!PROD_TRACK_COL.hasOwnProperty(t)) continue;
      var v = d[t + 'Draft'];
      if (v === undefined || v === null) continue;
      var len = 0; try { len = JSON.stringify(v).length; } catch (e) { continue; }
      var cap = (PROD_CAP[t] !== undefined) ? PROD_CAP[t] : PROD_CAP.other;
      if (len > cap) over.push(t + ' ' + len + '자(캡 ' + cap + ')');
    }
    if (over.length) out.push(code + ' · ' + over.join(' · '));
  }
  var msg = out.length ? ('신 캡 초과 트랙 보유 고객 ' + out.length + '건\n' + out.join('\n')) : '초과 고객 없음 — 전 행이 신 캡 안에 들어옴';
  try { Logger.log(msg); } catch (e) {}
  return msg;
}

// [1회 실행 · 멱등] Customers에 제작 트랙 컬럼 8개 추가. addGuideTokenColumn과 같은 패턴 — ★반드시 끝에 append(열 인덱스 밀림 금지).
//   PR-B 배포 후 1회 실행. 안 하면 신 컬럼이 없어 저장이 구셀에만 남는데(읽기·쓰기 모두 폴백 동작) 기능은 계속 정상 — 조용한 미완 상태.
function addProdTrackColumns() { _requireAdmin();
  var sheet = getCustomersSheet();
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
  var added = [];
  _prodCreateOrder().forEach(function (h) {   // ★meta 마지막(위 주석)
    if (headers.indexOf(h) !== -1) return;
    sheet.getRange(1, sheet.getLastColumn() + 1).setValue(h);
    headers.push(h); added.push(h);
  });
  return added.length ? ('추가됨: ' + added.join(', ')) : '제작 트랙 컬럼 이미 전부 있음';
}

// [손상 방어 · 컬럼별 격리] 제작 데이터 컬럼이 깨졌으면(수동 편집·붙여넣기 사고 등) 그 위에 저장하지 않는다.
//   _parseJsonSafe의 {} 폴백 위에 저장하면 그 컬럼의 초안이 통째로 덮여 영구 유실되기 때문.
//   ★PR-B 격리 규칙 — 분리의 존재 이유가 여기 걸린다:
//     · 메타 컬럼 손상 = 전면 차단(tracks·confirm이 거기 있어 어느 트랙도 정합하게 못 쓴다)
//     · 구세대 행(메타 없음)에서 구셀 손상 = 전면 차단(구셀이 그 행의 전부)
//     · 다른 트랙 컬럼 손상 = 그 트랙만 차단하고 나머지는 정상 저장(다이닝 1칸 깨졌다고 식순까지 막히면 분리 전보다 나쁘다)
//     · 반대 방향도 고정: 깨진 컬럼 '그 자체' 위에는 여전히 못 쓴다.
//   반환: { ok:true, d } 또는 { ok:false, res }(고객 안내 + 관리자 메일 1시간 1회 · 셀 복구 유도).
//   track(선택): 이번에 저장할 트랙. 없으면 메타만 쓰는 경로(확인서·예식일 동기화)로 보고 트랙 손상은 차단하지 않는다.
//   notifyQ(선택): 넘기면 경고 메일을 큐에 담아 호출부가 락 해제 후 발송(락 안 외부 I/O 방지) · 없으면 즉시 발송.
function _prodDraftLoadSafe(cust, code, notifyQ, track) { _gsr_();
  var get = function (h) { return cust.get(h); };
  var okJson = function (h) {
    var raw = String(get(h) || '').trim();
    if (!raw) return true;
    try { var o = JSON.parse(raw); return !!(o && typeof o === 'object' && Object.prototype.toString.call(o) !== '[object Array]'); } catch (e) { return false; }
  };
  var migrated = !!String(get(PROD_META_COL) || '').trim();
  var bad = [];
  if (migrated) { if (!okJson(PROD_META_COL)) bad.push(PROD_META_COL); }
  else if (!okJson(PROD_LEGACY_COL)) bad.push(PROD_LEGACY_COL);   // 이미 이전된 행의 구셀 손상은 무해(동결·폴백 대상일 뿐) → 차단하지 않음
  for (var t in PROD_TRACK_COL) { if (PROD_TRACK_COL.hasOwnProperty(t) && !okJson(PROD_TRACK_COL[t])) bad.push(PROD_TRACK_COL[t]); }
  if (bad.length) {
    try {
      var c = CacheService.getScriptCache(), ck = 'draftCorrupt_' + code;
      if (!c.get(ck)) {
        c.put(ck, '1', 3600);
        var _send = function () { try { if (typeof _nfAdminLineEmail === 'function') _nfAdminLineEmail('[제작] 저장 데이터 손상 · ' + code + ' · 컬럼: ' + bad.join(', ') + ' · 해당 컬럼 저장 차단 중 · Customers 시트에서 복구 필요'); } catch (e3) {} };
        if (notifyQ && notifyQ.push) notifyQ.push(_send); else _send();
      }
    } catch (e2) {}
  }
  var blocking = bad.filter(function (h) {
    if (h === PROD_META_COL || h === PROD_LEGACY_COL) return true;              // 전면 차단
    return !!(track && PROD_TRACK_COL[track] === h);                            // 이번에 쓸 트랙만 차단
  });
  if (blocking.length) return { ok: false, res: { ok: false, error: '저장 데이터 점검이 필요해 잠시 저장을 멈췄어요. 스튜디오가 확인해 도와드릴게요.' } };
  return { ok: true, d: _prodLoad(cust) };
}

// 다이닝 위저드 내부 선택지 문구(식당명 아님) — 하객·요약 노출에서 걸러냄. 선택지 추가·수정 시 여기 한 곳만(mypage.html DN_PLACEHOLDER와 쌍)
var DN_PLACEHOLDER = ['직접 섭외할게요', '상담 때 함께 정할게요', '장소 미정', '다이닝 없이 진행할게요'];

// [예식 확인서] 확인 해제 — 제작 내용이 '실제로' 바뀐 쓰기 경로가 호출(80·85 공용). 해제되면 고객·관리자 모두 '재확인 필요'.
function _prodConfirmVoid(d) { _gsr_();
  if (d && d.confirm) { delete d.confirm; d.confirmStale = true; }
}
// [예식 확인서] 상태 지문(rev) — 제작 내용 전체의 결정적 해시. buildProductionState가 내려주고, 확인 요청이 되돌려 보내면
//   대조해서 '배우자의 다른 탭이 이미 바꾼 옛 화면'의 확인을 거부한다(스냅샷=화면 텍스트라 내용 검증이 안 되는 빈틈을 버전 대조로 방어).
//   상태 저장 없이 매번 계산 — 별도 카운터 관리·마이그레이션 불필요.
function _prodStateRev(d) { _gsr_();
  d = d || {};
  var s = '';
  try { s = JSON.stringify([d.base || {}, d.invitationDraft || {}, d.ritualDraft || {}, d.diningDraft || {}, d.finalDraft || {}, d.seatDraft || {}, d.guideinfoDraft || {}, d.tracks || {}, d.eventId || '', d.invitationUrls || null]); } catch (e) { return ''; }
  var h = 5381;
  for (var i = 0; i < s.length; i++) { h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; }
  return String(h);
}
// [TRACK_REV_GUARD 2026-07-25] 트랙별 초안 지문 — 그 트랙 초안만의 해시(전체 지문 _prodStateRev와 달리 다른 트랙 저장에 안 흔들림).
//   UI 키(_step 등)는 _prodUiStrip으로 제외 — 화면 위치만 달라도 충돌로 오탐하지 않게. 두 기기 동시 편집의 조용한 덮어쓰기를 잡는다(회의 R-7).
function _prodTrackRev(d, track) { _gsr_();
  var j = '';
  /* ★[B2_MA_43 2026-11-06 2차 B2-마43] 저장 충돌 비교는 확인서 재확인 면제(_prodUiStrip)와 따로 — 담은 곳 · 하객 공개(_favs) · 조건(_filters) · 장소별 예약 값(_rsvBy)은
     보존해야 하는 값이라 지문에 넣는다(두 기기의 후보 · 공개 저장이 조용히 덮이던 것). 화면 위치 등 나머지 «_» 키는 종전대로 뺀다 */
  try {
    var _o = JSON.parse(JSON.stringify((d || {})[track + 'Draft'] || {})), _keep = { _favs: 1, _filters: 1, _rsvBy: 1 };
    for (var _k in _o) { if (_k.charAt(0) === '_' && !_keep[_k]) delete _o[_k]; }
    if (track === 'guideinfo') delete _o.showSeat;
    j = JSON.stringify(_o);
  } catch (e) { return ''; }
  var h = 5381;
  for (var i = 0; i < j.length; i++) { h = ((h * 33) ^ j.charCodeAt(i)) >>> 0; }
  return String(h);
}
/* ★[TX_MERGE 2026-09-27 사장님 결정 «두 기기 · 이번에 같이 고치기»] 식순 초안의 «두 분이 할 말»(S.tx)·체크(S.mkc)를 칸마다 합친다.
   신랑 폰에서 신랑 칸, 신부 폰에서 신부 칸을 따로 저장하면 종전엔 뒤에 저장한 쪽이 «먼저 저장됐어요» 충돌을 받았다(TRACK_REV_GUARD).
   빌더가 칸마다 고친 시각(S.fAt['tx.vow.g'] …)을 적어 보내므로, 여기서 칸마다 더 나중 것을 고른다.
   · 합칠 수 있는 것은 tx·mkc 뿐이다. 나머지(고른 순간·칩·순서)가 서버본과 다르면 sameRest=false → 종전 충돌 대화상자 그대로.
   · 기기마다 다른 것(S.seen·S.mk.at·S.mk.seen·'_' 키·summary)은 비교에서 뺀다 — 보던 쪽이 다를 뿐 내용이 아니다.
   · 새 초안에 fAt 가 없으면(옛 빌더 · 「처음부터 다시」의 빈 S) 합치지 않는다(null) — 비우기가 되살아나면 안 된다.
   · 옛 한 칸(vowText 등)은 합친 두 칸으로 다시 짓는다(관리자 · 마이페이지 · ④ 대본이 읽는다 · 빌더 _txLeg 와 같은 꼴). */
var TX_MERGE_LEG = { welcome: 'welcomeText', vow: 'vowText', letter: 'letterText', tribute: 'tributeText' };
function _txCanon(v) { _gsr_();
  if (v === null || typeof v !== 'object') return JSON.stringify(v === undefined ? null : v);
  if (Object.prototype.toString.call(v) === '[object Array]') return '[' + v.map(_txCanon).join(',') + ']';
  return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + _txCanon(v[k]); }).join(',') + '}';
}
function _txRest(dr) { _gsr_();
  var o = JSON.parse(JSON.stringify(dr || {}));
  for (var k in o) { if (k.charAt(0) === '_' || k === 'summary') delete o[k]; }
  var S = o.S || {};
  ['tx', 'mkc', 'up', 'fAt', 'txMig', 'seen', 'txLn'].forEach(function (k) { delete S[k]; });   // [B2_NA_55] 줄 표시(txLn)는 글 칸과 한 몸 — 칸마다 합친다(나머지 비교에서 뺀다)
  for (var kd in TX_MERGE_LEG) delete S[TX_MERGE_LEG[kd]];
  for (var k2 in S) { if (k2.charAt(0) === '_') delete S[k2]; }
  if (S.mk) { delete S.mk.at; delete S.mk.seen; }
  o.S = S;
  return _txCanon(o);
}
function _ritualTxMerge(oldDr, newDr) { _gsr_();
  try {
    var nS = (newDr || {}).S, oS = ((oldDr || {}).S) || {};
    if (!nS || !nS.fAt || !Object.keys(nS.fAt).length) return null;
    var nA = nS.fAt || {}, oA = oS.fAt || {}, fAt = {}, pull = { tx: {}, mkc: {}, up: {}, fAt: {}, txLn: {} }, pulled = 0;
    var out = JSON.parse(JSON.stringify(newDr)), S = out.S, oLn = oS.txLn || {}, nLn = nS.txLn || {};   /* [B2_NA_55] 번갈아 줄 표시는 그 글 칸을 따라간다(서버 · 회신 · 화면) */
    S.tx = S.tx || {}; S.mkc = S.mkc || {};
    S.up = S.up || {};
    [['tx', oS.tx || {}, nS.tx || {}], ['mkc', oS.mkc || {}, nS.mkc || {}], ['up', oS.up || {}, nS.up || {}]].forEach(function (g) {   // [RITUAL_FILE] 올린 녹음 표시(S.up)도 칸마다
      var grp = g[0], ov = g[1], nv = g[2], keys = {};
      Object.keys(ov).forEach(function (k) { keys[k] = 1; }); Object.keys(nv).forEach(function (k) { keys[k] = 1; });
      Object.keys(keys).forEach(function (k) {
        var fk = grp + '.' + k, ot = +oA[fk] || 0, nt = +nA[fk] || 0, hasN = Object.prototype.hasOwnProperty.call(nv, k);
        if (!hasN || ot > nt) {   // 서버 쪽이 더 나중(또는 이 기기가 만진 적 없는 칸) → 서버 값을 지킨다
          S[grp][k] = ov[k];
          if (ot) fAt[fk] = ot;
          var lnDiff = grp === 'tx' && !!oLn[k] !== !!nLn[k];   // [B2_NA_55] 글이 같아도 줄 구분이 다르면 회신
          if (grp === 'tx') { if (oLn[k]) { S.txLn = S.txLn || {}; S.txLn[k] = 1; } else if (S.txLn) delete S.txLn[k]; }
          if (!hasN || _txCanon(ov[k]) !== _txCanon(nv[k]) || lnDiff) { pull[grp][k] = ov[k]; if (grp === 'tx') pull.txLn[k] = oLn[k] ? 1 : 0; if (ot) pull.fAt[fk] = ot; pulled++; }
        } else if (nt) fAt[fk] = nt;
      });
    });
    Object.keys(oA).forEach(function (fk) { if (!(fk in fAt) && !(fk in nA)) fAt[fk] = oA[fk]; });
    Object.keys(nA).forEach(function (fk) { if (!(fk in fAt)) fAt[fk] = nA[fk]; });
    S.fAt = fAt;
    for (var kd in TX_MERGE_LEG) {
      if (!(kd + '.g' in S.tx) && !(kd + '.b' in S.tx)) continue;
      var g1 = String(S.tx[kd + '.g'] || '').trim(), b1 = String(S.tx[kd + '.b'] || '').trim();
      S[TX_MERGE_LEG[kd]] = [g1 ? '신랑 · ' + g1 : '', b1 ? '신부 · ' + b1 : ''].filter(Boolean).join('\n\n');
    }
    return { draft: out, pull: pulled ? pull : null, sameRest: _txRest(oldDr) === _txRest(newDr) };
  } catch (e) { return null; }   // 판단이 안 서면 합치지 않는다(종전 동작)
}
// 확인 해제 판정용 비교 문자열 — UI 상태 키(_step·_chat 등 '_' 시작)는 스냅샷과 무관하므로 제외.
//   guideinfo의 showSeat(자리 찾기 노출 토글)도 스냅샷 비노출이라 제외 → 토글만 눌러도 확인이 풀리는 재확인 피로 방지.
function _prodUiStrip(json, track) { _gsr_();
  try {
    var o = JSON.parse(json);
    for (var k in o) { if (k.charAt(0) === '_') delete o[k]; }
    if (track === 'guideinfo') delete o.showSeat;
    // [UISTRIP_FAVS_EXEMPT 2026-07-25 · R-9] 담은 곳(_favs)·하객 공개 토글(_favs[].show)은 확인서 해제 대상이 아니다 —
    //   확인서 다이닝 줄은 '최종 선택 장소(venue·venuePick)'만 기록하고 담은 곳 목록은 담지 않으므로(prodConfirmHtml),
    //   별을 담거나 공개를 켜고 끄는 것만으로 재확인을 요구하면 근거 없는 재확인 피로만 남는다.
    //   ※ 위 언더바 규칙이 이미 지우지만, 그 규칙을 미래에 손대도 이 의도가 조용히 깨지지 않게 명시적으로 고정(회귀 방지).
    delete o._favs;
    /* ★[CONFIRM_CHECK_KEEP_1129 2026-11-29 컨트롤 타워 지시 · 교차 검토 1번] 식순의 «준비할 것» 체크는 확인서 내용이 아니다 —
         확정(예식 확인서) 뒤 마이페이지 «준비할 것»(PREP_HUB_1123 · _prhDraftSave)이나 빌더에서 체크 하나만 눌러도
         S.mkc 값과 고친 시각(S.fAt)이 달라져 확인서가 풀리고 «재확인 필요»가 떴다.
       뺀다: S.mkc 의 체크 값(숫자 · 참거짓 = 눌렀다 · 풀었다) · S.fAt(칸마다 고친 시각 · 글 칸 S.tx 는 그대로 비교) ·
             CONFIRM_CHECK_SLOTS 에 적은 열쇠(앞으로 생길 준비 체크 기록 자리 · 지금은 'pck' 하나 · 아직 쓰는 곳 없음).
       남긴다: S.mkc 의 글 값('site' = 덕담 · 축사 «원고 없이 현장에서 바로») — 관리 화면 · 역할 글이 읽는 식순 내용이라 바뀌면 지금처럼 풀린다.
       ★체크 저장은 서버의 칸마다 합치기([TX_MERGE] _ritualTxMerge)를 지나며 초안을 다듬는다 — 빈 S.up({})을 붙이고 옛 한 칸 사본(vowText 등)을 S.tx 로 다시 짓는다.
         그 다듬기만으로도 확인서가 풀렸다(시험 1 · 옛 초안) → 빈 S.up 은 없는 것과 같이 보고, S.tx 에 그 글 칸이 있는 옛 한 칸 사본은 뺀다(S.tx 를 그대로 비교하므로 글이 바뀌면 여전히 풀린다 ·
         _ritualCapLen_ [RITUAL_CAP_OWN] 와 같은 규칙 · S.tx 가 없는 옛 코스 초안의 사본은 그대로 비교).
       식순의 다른 내용(순간 · 칩 · 순서 · 글 S.tx)이 바뀌면 지금처럼 확인서가 풀린다(회귀 금지 · automation/tests/confirm-check.test.js). */
    if (track === 'ritual' && o.S && typeof o.S === 'object') {
      var CONFIRM_CHECK_SLOTS = ['fAt', 'pck'];
      for (var ci = 0; ci < CONFIRM_CHECK_SLOTS.length; ci++) delete o.S[CONFIRM_CHECK_SLOTS[ci]];
      if (o.S.up && typeof o.S.up === 'object' && !Object.keys(o.S.up).length) delete o.S.up;
      if (o.S.tx && typeof o.S.tx === 'object') {
        for (var lk in TX_MERGE_LEG) { if (Object.prototype.hasOwnProperty.call(o.S.tx, lk + '.g') || Object.prototype.hasOwnProperty.call(o.S.tx, lk + '.b')) delete o.S[TX_MERGE_LEG[lk]]; }
      }
      if (o.S.mkc && typeof o.S.mkc === 'object') {
        var mk = {}, mn = 0;
        for (var mid in o.S.mkc) { if (Object.prototype.hasOwnProperty.call(o.S.mkc, mid) && typeof o.S.mkc[mid] === 'string') { mk[mid] = o.S.mkc[mid]; mn++; } }
        if (mn) o.S.mkc = mk; else delete o.S.mkc;   // 같은 규칙을 양쪽에 똑같이 적용하므로 열쇠 순서도 양쪽이 같다(JSON 문자열 비교)
      }
    }
    return JSON.stringify(o);
  } catch (e) { return String(json); }
}

// [03] 다이닝·식순·최종확정 트랙 입력 저장(점진적) → 제작임시저장.{track}Draft + tracks.{track} 갱신.
//   handleSaveInvitationDraft 와 같은 패턴. done=true 면 완료, 아니면 진행중(이미 완료면 완료 유지).
function handleSaveProductionTrack(body) { _gsr_();
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  var track = String((body && body.track) || '').trim();
  if (track !== 'dining' && track !== 'ritual' && track !== 'final' && track !== 'seat' && track !== 'guideinfo' && track !== 'snap' && track !== 'confirm') return { ok: false, error: '알 수 없는 항목입니다.' };
  // 최종 확정: 서버가 인원 정규화 + 스탠딩·추가요금 계산(단일 출처 — 프런트 표시·관리자 메일이 이 값을 씀)
  if (track === 'final') {
    var fdr = (body && body.draft) || {};
    var _h = parseInt(String(fdr.headcount || '').replace(/[^0-9]/g, ''), 10) || 0;
    if (body && body.done) {
      if (_h < 1) return { ok: false, error: '총 하객 수를 입력해 주세요.' };
      // [CAP_35] 상한은 FINAL_CONFIRM.최대(35 · 2026-11-22) — 이 파일이 옛것이면 31 ~ 35명 확정이 «최대 30명»으로 거절된다
      if (_h > FINAL_CONFIRM.최대) return { ok: false, error: '하객은 최대 ' + FINAL_CONFIRM.최대 + '명까지 모실 수 있어요. 조정이 어려우시면 디렉터에게 문의해 주세요.' };
      if (!String(fdr.drink || '').trim()) return { ok: false, error: '건배·웰컴 음료를 골라 주세요.' };
    }
    fdr.headcount = _h ? String(_h) : '';
    // [GUEST30_NOFEE] 스탠딩은 세되 요금은 0 — 좌석 배치에 스탠딩 수가 필요하다
    fdr.standing = Math.max(0, Math.min(_h, FINAL_CONFIRM.최대) - FINAL_CONFIRM.착석);
    fdr.extraFee = fdr.standing * FINAL_CONFIRM.초과단가;
    if (String(fdr.drink || '').indexOf('논알콜') === 0) fdr.softCount = '';   // 전원 논알콜이면 잔 수 구분 무의미
    body.draft = fdr;
  }
  // 좌석 배치도: 저장 전 정규화(테이블·좌석 수·문자열 길이 상한 → 시트 셀·표시 안전). 개인정보 최소화(이름만).
  if (track === 'seat') {
    var sdr = (body && body.draft) || {};
    var _tbls = (Object.prototype.toString.call(sdr.tables) === '[object Array]') ? sdr.tables : [];
    var outT = [];
    for (var ti = 0; ti < _tbls.length && outT.length < 20; ti++) {
      var _t = _tbls[ti] || {};
      var _seats = (Object.prototype.toString.call(_t.seats) === '[object Array]') ? _t.seats : [];
      var _drk = (Object.prototype.toString.call(_t.drinks) === '[object Array]') ? _t.drinks : [];
      var _chr = (Object.prototype.toString.call(_t.chair) === '[object Array]') ? _t.chair : [];
      var _os = [], _od = [], _oc = [], _anyC = false;
      for (var si = 0; si < _seats.length && _os.length < 12; si++) {
        _os.push(String(_seats[si] || '').slice(0, 24));
        /* ★★[SEAT_DRINK_SAVE 2026-08-16] 화이트리스트가 옛 코드(N·A·J)에 멈춰 있어 **샴페인(C)·레드와인(R)이 저장 때마다 통째로 지워졌다.**
             2026-07-19에 자리별 음료가 C·R·N 로 바뀌었는데(mypage SEAT_DRINK_LABEL) 이 줄만 따라오지 않았다.
             증상이 조용하다 — 프런트는 '저장됐어요'를 띄우고(에코 검사는 빈 값을 '정규화'로 보고 넘어간다),
             다시 열면 색점만 사라져 있다. 읽는 쪽(_seatDrinkSrv 819줄 주석)은 진작부터 'C|R|N'을 전제한다.
           A(구 알콜)·J(구 주스)는 프런트 _seatNormDrinks 가 이미 빈 값으로 정리해 보내므로 여기서 되살리지 않는다.
           ★이 목록은 mypage.html SEAT_DRINK_LABEL 과 한 벌 — 음료 코드를 늘리면 두 곳을 함께 고칠 것. */
        var _dv = String(_drk[si] || '');   // 자리별 음료: '' 미정 · C 샴페인 · R 레드와인 · N 논알콜 스파클링 · K 유아(물+의자) · Y 어린이(물)
        _od.push((_dv === 'C' || _dv === 'R' || _dv === 'N' || _dv === 'K' || _dv === 'Y') ? _dv : '');
        var _cv = String(_chr[si] || '');   // ★[DRINK_TWO 2026-11-22] 자리 준비(의자) — '' 보통 · B 유아용 의자 · W 휠체어 · mypage _seatNormDrinks 와 한 벌(빠뜨리면 저장 때 조용히 지워진다 · SEAT_DRINK_SAVE 사고)
        _oc.push((_cv === 'B' || _cv === 'W') ? _cv : ''); if (_oc[_oc.length - 1]) _anyC = true;   // [KID_SEAT][KID_CHAIR 2026-08-16] K·Y 추가 — 빠뜨리면 아이 표시가 저장 때마다 조용히 지워진다(SEAT_DRINK_SAVE와 같은 사고)
      }
      var _ot = {
        name: String(_t.name || '').slice(0, 24),
        side: (String(_t.side || 'L') === 'R') ? 'R' : 'L',
        seats: _os,
        drinks: _od
      };
      if (_anyC) _ot.chair = _oc;   // [DRINK_TWO] 하나도 없으면 키를 두지 않는다(화면도 그렇게 보낸다 · 에코 비교가 같은 모양)
      outT.push(_ot);
    }
    body.draft = { tables: outT, note: String(sdr.note || '').slice(0, 200), _step: sdr._step || 0 };
  }
  // 하객 안내 설정: 자리 찾기·라이브 토글만 — 오시는 길·드레스코드 입력 폐지(2026-07-17 사용자 지시 · 자체 홀 고정, 어른 하객 예우)
  if (track === 'guideinfo') {
    var gir = (body && body.draft) || {};
    body.draft = {
      // ★'자리 찾기 허용(showSeat)' 토글 복원 금지 — 2026-07-17 사용자 지시로 폐지(좌석 공개는 seatMode 2안 단일 체크만). 저장도 안 함(레거시 값은 _prodUiStrip이 비교에서 제외)
      seatMode: (String(gir.seatMode || '') === 'mine') ? 'mine' : 'all',   // 좌석 공개 범위 — 기본 '전체 배치도 공개' · 체크하면 '내 자리만 검색'(2안 단일 체크 · 2026-07-17 사용자 지시)
      reserveTime: String(gir.reserveTime || '').slice(0, 40),   // 식사 예약 시간 — 하객 안내 식사 섹션에 표기(종료 후 집결 혼란 방지)
      reserveName: String(gir.reserveName || '').slice(0, 30)    // 예약자 이름
    };   // 라이브 노출은 청첩장 파트 결정(디지털 참석)에서 자동 파생 — 이중 토글 폐지(2026-07-17 사용자 지시)
    // 단체 사진 구도(예식 준비 · 본식 뒤 단체 기록) — 라벨 배열·고른 순서=촬영 순서. 전체 하객은 늘 포함이라 미저장. 최대 11개(총 12컷)·각 24자.
    //   ★비어 있으면 키 자체를 안 넣는다 — 구 드래프트(photo 없음)와 동일하게 유지해 '무변경 재저장'이 가짜 재확인을 만들지 않게(2026-07-19). 구도가 생기면 그때만 변경으로 감지돼 확인 해제
    var _photo = (Object.prototype.toString.call(gir.photo) === '[object Array]') ? gir.photo.map(function (x) { return String(x).slice(0, 24); }).filter(function (x) { return x; }).slice(0, 11) : [];
    if (_photo.length) body.draft.photo = _photo;
    // 단체 사진 연출/이벤트(예: 폰 플래시 흔들기·플라워 샤워) — 사진작가·디렉터 전달용. 다중 선택+직접 추가. 최대 8개·각 24자. 비면 키 미포함(무변경 재저장 가짜 재확인 방지 · 2026-07-19)
    //   ★[PHOTO_WISH 2026-08-16] 고객 화면에서 '고르는 카드'는 폐지됐다(아래 photoWish 로 대체). 여기 정규화는 **지우지 말 것** —
    //     새 화면을 아직 안 연 부부의 저장분이 이 키에 남아 있고, 관리자 화면·확인서가 그것을 읽는다.
    var _pfx = (Object.prototype.toString.call(gir.photoFx) === '[object Array]') ? gir.photoFx.map(function (x) { return String(x).slice(0, 24); }).filter(function (x) { return x; }).slice(0, 8) : [];
    if (_pfx.length) body.draft.photoFx = _pfx;
    /* ★★[PHOTO_WISH 2026-08-16 사용자 지시] 꼭 담고 싶은 사진 — 요청 목록. 카드 고르기를 대신한다.
       요청 하나 = { what 어떤 사진(80자) · who 누구와(40자) · ref 참고 링크(http(s)·300자) } · 최대 2개.
       ★what 이 비면 요청이 아니다 — 링크만 남은 줄은 작가가 무엇을 하라는 건지 알 수 없어 통째로 버린다.
       ★ref 는 반드시 http(s) 검사를 통과한 것만 싣는다(하객 사진 링크와 같은 규칙) — 관리자 화면이
         이 값을 그대로 <a href> 로 여는 자리라, javascript: 같은 것이 들어오면 안 된다.
       ★이 블록이 없으면 화이트리스트가 photoWish 를 통째로 버린다 — 화면엔 '저장됐어요'인데 요청이 사라진다.
         (마이페이지의 에코 검사가 그 상태를 '일부 미저장'으로 잡아 주지만, 애초에 막는 것이 맞다) */
    var _pw = [];
    if (Object.prototype.toString.call(gir.photoWish) === '[object Array]') {
      gir.photoWish.slice(0, 2).forEach(function (w) {
        if (!w || typeof w !== 'object') return;
        var what = String(w.what || '').slice(0, 80).trim();
        if (!what) return;
        var one = { what: what, who: String(w.who || '').slice(0, 40).trim() };
        var ref = String(w.ref || '').trim().slice(0, 300);
        if (/^https?:\/\//i.test(ref)) one.ref = ref;
        _pw.push(one);
      });
    }
    if (_pw.length) body.draft.photoWish = _pw;   // 비면 키 미포함(무변경 재저장 가짜 재확인 방지 · 위 photo·photoFx 와 같은 규칙)
    /* ★[PHOTO_CALLER 2026-09-26 사장님 · 코워크 회신5 3-4] 가족사진 «불러 모아 주실 분» — 신랑 쪽 · 신부 쪽 한 줄씩(이름 · 관계 · 40자).
       ★이 블록이 없으면 화이트리스트가 통째로 버린다(화면엔 «저장됐어요» · photoWish 가 겪은 그 사고). 둘 다 비면 키 미포함(위와 같은 규칙). */
    var _pcr = (gir.photoCaller && typeof gir.photoCaller === 'object') ? gir.photoCaller : {};
    var _pcg = String(_pcr.groom || '').replace(/[<>]/g, '').slice(0, 40).trim(), _pcb = String(_pcr.bride || '').replace(/[<>]/g, '').slice(0, 40).trim();
    if (_pcg || _pcb) body.draft.photoCaller = { groom: _pcg, bride: _pcb };
    /* ★[PHOTO_FRIEND 2026-09-26 사장님 G1·G2] «친구들과 자유롭게» — 가족 구도를 다 찍은 뒤 친구들과 편하게 찍을 때 사진작가에게 부탁할 것(대략 · 한 칸 · 200자).
       사장님 원문: «단체사진 계획된거 전부 가족들과 찍고 후에 친구들과 자유스럽게 찍데 촬영작가님에게 도움요청 그걸 대략적으로 적을수있게만»
       ★이 블록이 없으면 화이트리스트가 통째로 버린다(photoWish · photoCaller 가 겪은 그 사고). 비면 키 미포함(위와 같은 규칙). */
    var _pfr = String(gir.photoFriend || '').replace(/[<>]/g, '').slice(0, 200).trim();
    if (_pfr) body.draft.photoFriend = _pfr;
    // 하객 사진 모으기 링크(선택) — 부부가 만든 외부 공유 앨범/오픈채팅. http(s)만·최대 300자. 하객 안내 페이지에 '사진 올리기' 버튼으로 노출. 비면 키 미포함(무변경 재저장 가짜 재확인 방지 · 2026-07-19)
    var _psu = String(gir.photoShareUrl || '').trim().slice(0, 300);
    if (/^https?:\/\/[^\/?#\s:@]+\.[^\/?#\s:@]+/i.test(_psu)) body.draft.photoShareUrl = _psu;   // [B2_MA_35] 호스트가 있는 http(s) 주소만(«https://» · «https://#사진» 거절 · 빈칸은 기본 사진 올리기)
  }
  // 스냅 사전기획(촬영 전 · 예식준비 전 여정 스텝) — 전 항목 선택 · 배열 상한·문자열 길이 · 링크는 http/https 만. (2026-07-19 스냅사진 파트 · marker: SNAP_PREP_NORMALIZE)
  //   ★[SNAP_PICK_V2 2026-09-26] 판이 둘이다 — v:2 면 «고르는 스냅 기획»(공간별 장면·올린 그림·링크·한 칸), 아니면 옛 칸(배포 시차로 남은 탭).
  //     어느 판이든 다른 판의 칸은 락 안에서 지난 저장분으로 채운다(_snapMerge · SNAP_LEGACY_KEEP) — 여기서 통째로 버리지 않는다.
  var _snapIsV2 = false, _snapConsentNew = false;
  if (track === 'snap') {
    var snr = (body && body.draft) || {};
    _snapIsV2 = Number(snr.v) === 2;
    if (_snapIsV2 && !_snapV2Live()) return { ok: false, error: _snapNotYetMsg() };   // [SNAP_V2_FROM] 옛 칸 저장은 종전대로 받는다
    body.draft = _snapIsV2 ? _snapV2Norm(snr) : _snapV1Norm(snr);
  }
  // [예식 확인서] 페이로드 검증·정규화는 락 밖 — 불량 요청(빈 스냅샷·형식 오류)이 락과 시트 읽기를 소모하지 않게. 완료 게이트만 락 안(d 필요)
  var _cs = null;
  if (track === 'confirm') {
    _cs = ((body && body.draft) || {}).snap;
    if (Object.prototype.toString.call(_cs) !== '[object Array]' || !_cs.length) return { ok: false, error: '확인할 내용이 없어요.' };
    _cs = _cs.slice(0, 30).map(function (x) { return { k: String((x && x.k) || '').slice(0, 24), v: String((x && x.v) || '').slice(0, 300) }; });
  }
  var _notifyQ = [];   // 알림(메일·알림톡)은 외부 I/O — 락 안에서 보내면 다른 고객 저장이 waitLock 15초를 소진할 수 있어, 결정만 락 안에서 하고 발송은 finally(락 해제 직후)에서. finally 안 flush라 early return에도 유실 없음
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요.' }; }
  try {
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
    var cust = findCustomerByCode(code);
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
    if (String(cust.get('상품타입') || '').trim() === '웨딩스냅') return { ok: false, error: '웨딩스냅은 제작 단계가 없습니다.' };
    if (PRODUCTION_STAGES.indexOf(String(cust.get('현재단계') || '').trim()) === -1) return { ok: false, error: '아직 제작 단계가 아닙니다.' };
    var _cm = _prodColsMissingError(colOf, code, _notifyQ); if (_cm) return _cm;   // [A-1] 컬럼 미생성 상태에서의 무증상 유실 차단
    /* ★[CF_CORE_TRUTH] confirm 에 `''`(격리 없음)를 넘기던 것을 `'final'` 로 바꾼다.
       confirm 은 메타만 **쓰지만** 모든 트랙을 **읽어** core 를 만든다 — 읽는 값이 손상이면 빈 도장이 찍힌다.
       그중 돈이 걸린 final 을 판정 대상으로 삼는다(다른 트랙 손상은 그 트랙 저장에서 이미 막힌다). */
    var _dl = _prodDraftLoadSafe(cust, code, _notifyQ, (track === 'confirm' ? 'final' : track)); if (!_dl.ok) return _dl.res;   // 손상 컬럼 위 저장 금지 · 경고 메일은 큐로(락 밖 발송)
    var d = _dl.d;
    if (track === 'snap') {   // ★[SNAP_PICK_V2] 잠금 · 옛/새 칸 보존 · 남의 사진 거르기 — 지난 저장분(d)이 있어야 해서 락 안에서
      var _snDl = _snapDaysLeft(cust); if (_snDl != null && _snDl <= SNAP_V2.lockDays) return { ok: false, locked: true, error: SNAP_LOCK_MSG };   // [SNAP_LOCK]
      body.draft = _snapMerge(body.draft, d.snapDraft, _snapIsV2);   // [SNAP_LEGACY_KEEP]
      if (_snapIsV2) _snapOwnUps(body.draft, d.snapMeta);
      if (_snapIsV2) {   // [SNAP_CONSENT] 새 기획은 동의가 있어야 — 기록이 없으면 이번 요청의 동의(snapConsent)로 남긴다(쓰기와 함께 저장된다)
        var _scm = d.snapMeta = d.snapMeta || {};
        if (!_snapConsentOk(_scm)) {
          if (!(body && body.snapConsent)) return { ok: false, consent: false, error: SNAP_CONSENT_MSG };
          _snapConsentGive(_scm); _snapConsentNew = true;
        }
      }
    }
    // [예식 확인서] 전 파트 스냅샷+시각 저장(면책) — 식순·최종 확정 완료 후에만 · 이후 트랙 수정 시 자동 해제(아래 invalidation)
    if (track === 'confirm') {
      /* ★★[CF_CORE_TRUTH 2026-08-17 · 샌드박스 적대검증이 잡음] 확정은 **트랙 딱지가 아니라 실값**을 본다.
         옛 판은 `tracks.final === '완료'` 만 보고 통과시켰다. 그런데 그 딱지는 메타 컬럼에 있고,
         인원·요금은 `제작_final` 컬럼에 있다 — 그 컬럼이 손상되면 딱지는 '완료'로 살아 있는데 초안은 `{}` 다.
         실측: 그 상태에서 확정이 통과하고 core 가 `heads:"" extraFee:0` 으로 남았다.
         화면은 좌석에서 파생해 「하객 28명 · 추가 150,000원」을 그리고 있었으니
         **확정서·잔금·관리자 화면이 한꺼번에 비면서 15만 원이 조용히 사라진다.**
         ★확정은 되돌리기 어려운 기록이다 — 근거가 비어 있으면 찍지 않는다.
         ★같은 이유로 confirm 은 트랙 컬럼 손상도 통과시키면 안 된다(아래 `_prodDraftLoadSafe` 인자 참고). */
      if (((d.tracks || {}).ritual) !== '완료' || ((d.tracks || {}).final) !== '완료') return { ok: false, error: '식순과 최종 확정을 완료한 뒤 확인할 수 있어요.' };
      var _fdChk = d.finalDraft || {}, _hChk = parseInt(String(_fdChk.headcount || '').replace(/[^0-9]/g, ''), 10) || 0;
      if (_hChk < 1) return { ok: false, error: '하객 인원이 저장되어 있지 않아요. 「좌석 · 음료」를 한 번 열었다 저장한 뒤 확정해 주세요.' };
      if (_hChk > FINAL_CONFIRM.최대) return { ok: false, error: '하객이 최대 ' + FINAL_CONFIRM.최대 + '명을 넘어요. 디렉터와 조정한 뒤 확정할 수 있어요.' };
      // 상태 지문 대조 — 배우자의 다른 탭이 먼저 수정했으면 옛 화면의 확인을 거부(새로고침 유도). 구버전 프런트(rev 미전송)는 검사 생략
      if (body && body.rev != null && String(body.rev) !== _prodStateRev(d)) return { ok: false, error: '내용이 갱신됐어요. 화면을 새로고침한 뒤 다시 확인해 주세요.' };
      /* ★★[CF_ONCE 2026-08-17 · 샌드박스 적대검증이 잡음] 이미 확정돼 있고 그 뒤로 바뀐 것이 없으면 **다시 찍지 않는다.**
         `_prodStateRev` 해시에 confirm 이 안 들어 있어 확정해도 지문이 그대로다 — 그래서 배우자의 두 탭이
         각자 확정을 눌러도 둘 다 통과했고(실측), 관리자 메일이 두 통 가고 시각만 나중 것으로 덮였다.
         ★멱등으로 만든다: 같은 상태의 두 번째 확정은 **첫 기록을 그대로 돌려준다**(시각을 밀지 않는다).
           고객 화면은 어느 쪽이든 '확정됨'을 보므로 달라지는 것이 없고, 기록과 메일만 한 번이 된다.
         ★내용이 바뀐 뒤의 재확정은 `confirmStale` 이 서므로 이 분기를 지나간다(정상 경로). */
      if (d.confirm && d.confirm.at && !d.confirmStale) return { ok: true, confirm: d.confirm, already: true };
      // core = 서버가 저장된 초안에서 직접 뽑은 핵심 수치 — 화면 텍스트(snap)만 믿지 않는 확인 기록(구버전 탭·변조 대비 · 관리자 대조용)
      var _fd = d.finalDraft || {}, _rd = d.ritualDraft || {}, _dd = d.diningDraft || {}, _sd = d.seatDraft || {}, _tr = d.tracks || {};
      var _tc = 0, _pn = 0;
      if (Object.prototype.toString.call(_sd.tables) === '[object Array]') { _tc = _sd.tables.length; _sd.tables.forEach(function (t) { (((t || {}).seats) || []).forEach(function (v) { if (String(v || '').trim()) _pn++; }); }); }
      d.confirm = { at: Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'), snap: _cs,
        core: { heads: String(_fd.headcount || ''), standing: Number(_fd.standing) || 0, extraFee: Number(_fd.extraFee) || 0, drink: String(_fd.drink || ''),
          course: String((_rd.summary || {}).course || ''), venue: String(_dd.venue || _dd.venuePick || ''), seatTables: _tc, seatNames: _pn,
          tracks: { invitation: _tr.invitation || '', dining: _tr.dining || '', ritual: _tr.ritual || '', final: _tr.final || '', seat: _tr.seat || '' } } };
      delete d.confirmStale;
      var _szC = _prodSizeError(d, { cust: cust });   // [A급2·B급1] 확인서 경로도 err 사전 검사 + 행 전체 합산
      if (_szC) return { ok: false, error: _szC };
      touchCustomer(sheet, colOf, cust.num, _prodStoreCols(d, {}, { cust: cust }));   // PROD_ACCESSOR — confirm은 메타 컬럼만 갱신(트랙 미지정)
      setCustomerStage(code, 'produce');   // PRODUCE_ENTRY_FIX — 확인서 경로도 조기 return이라 별도 전이(멱등)
      /* ★[CF_LOG 2026-08-17] 확정은 면책 문서인데 **되짚을 근거가 하나도 없었다** — 재확정하면 앞의 기록이
         덮이고, 처리이력도 남지 않고, 관리자 메일은 매번 같은 한 줄이라 '무엇을 언제'가 어디에도 없었다(실측).
         ①처리이력에 한 줄 남기고 ②메일에 핵심 수치를 실어, 메일함만 봐도 그날 무엇을 확정했는지 알게 한다.
         ★시트에 이력 배열을 새로 만들지는 않는다 — 제작 메타는 셀 한도가 걸려 있어(_prodSizeError) 커지면
           저장 자체가 막힌다. 되짚을 곳은 처리이력·메일 둘로 충분하다. */
      var _cLine = '예식 확인서 확정 · ' + code + ' · 하객 ' + (String(_fd.headcount || '-')) + '명'
        /* GUEST30_NOFEE — 초과단가 0 이면 스탠딩이 있어도 청구가 없다. 돈 문장만 extraFee 로 가른다(위 주석 참조) */
        + ((Number(_fd.standing) || 0) > 0 ? (' · 스탠딩 ' + _fd.standing + '명' + ((Number(_fd.extraFee) || 0) > 0 ? (' · 추가 ' + Number(_fd.extraFee).toLocaleString() + '원') : ' · 추가 요금 없음')) : '')
        + (_fd.drink ? (' · ' + _fd.drink) : '') + ' · 식순 ' + (String((_rd.summary || {}).course || '-')) + ' 코스'
        + ' · 좌석 ' + _tc + '테이블 ' + _pn + '명 · ' + d.confirm.at;
      try { if (typeof _recordHandler === 'function') _recordHandler(code, '예식 확인서 확정(하객 ' + (String(_fd.headcount || '-')) + '명)'); } catch (e) {}
      _notifyQ.push(function () { try { if (typeof _nfAdminLineEmail === 'function') _nfAdminLineEmail(_cLine + ' · 상세는 관리자 페이지 고객 카드 참조'); } catch (e) {} });
      return { ok: true, confirm: d.confirm };
    }
    var _wasDone = (d.tracks && d.tracks[track]) === '완료';   // 완료 전이 1회 감지용(재저장 반복 알림 방지)
    var _prevFinal = (track === 'final') ? (d.finalDraft || {}) : null;   // 재확정 변경 감지(인원·음료·잔수 바뀌면 요금·준비가 달라져 관리자 재통지)
    var _oldDraftJ = JSON.stringify(d[track + 'Draft'] || {});   // 확인서 해제 판정용(실변경만 해제)
    // [TRACK_REV_GUARD 2026-07-25] 트랙 rev 대조(락 안 · TOCTOU 없음) — 다른 기기·탭이 먼저 저장했으면 조용한 덮어쓰기 대신 충돌 반환.
    //   프론트는 code:'rev'를 받아 '최신 불러오기(권장) / 내가 쓴 내용으로 저장(force)' 2버튼. 구클라(rev 미전송)는 검사 생략(종전 동작).
    /* [TX_MERGE 2026-09-27] 식순은 두 분이 할 말을 칸마다 합친다 — 그 밖이 같으면(두 기기가 글만 따로 고쳤으면) 충돌이 아니다 */
    var _txm = (track === 'ritual') ? _ritualTxMerge(d.ritualDraft, body && body.draft) : null;
    if (body && body.rev != null && !body.force && String(body.rev) !== _prodTrackRev(d, track) && !(_txm && _txm.sameRest)) {
      return { ok: false, code: 'rev', error: '다른 기기(또는 탭)에서 이 항목이 먼저 저장됐어요. 최신 내용을 확인해 주세요.',
        latest: { rev: _prodTrackRev(d, track), draft: d[track + 'Draft'] || null, tracks: d.tracks || {} } };
    }
    if (body && body.force) d._prev = { track: track, at: fmtKST(new Date()), draft: d[track + 'Draft'] || null };   // force 덮어쓰기 직전본 1세대 백업(복구 문의 대비 · 다음 force가 대체)
    if (_txm) body.draft = _txm.draft;   // [TX_MERGE] 이 아래(크기 검사 · 저장 · 빈 초안 판정)는 합친 초안을 본다
    // [DRAFT_SIZE_CAP 2026-07-25] ritual·dining만 정규화 없이 원문 저장돼 셀 한도(50k)를 위협 — 조기 거부(truncate 절대 금지 · 회의 W1-4).
    if (track === 'ritual' || track === 'dining') {
      /* ★[RITUAL_CAP_OWN 2026-10-09 A~Z 점검 2라운드 A2-15] 식순은 옛 한 칸(welcomeText · vowText · letterText · tributeText — S.tx 로 다시 짓는 사본)을 빼고 잰다 —
         그 칸까지 세면 두 분 글이 두 번 세어져 편지 둘(각 2,500자)쯤에서 12,000자에 걸렸다 · 저장은 그대로 · 거절 글은 숫자 없이 줄일 글만(PROD_CAP_WORDS) */
      var _dcN = -1; try { _dcN = (track === 'ritual') ? _ritualCapLen_((body && body.draft) || {}) : JSON.stringify((body && body.draft) || {}).length; } catch (eDc) { _dcN = -1; }
      if (_dcN > 12000) return { ok: false, error: _prodTooLong_(track === 'ritual' ? '' : (TRACK_LABEL_KO[track] || track)) };   // [B2_GEUL_16] 식순 전체 합 — 원인 원고를 서약 · 편지로 고정하지 않는다
    }
    d[track + 'Draft'] = (body && body.draft) || {};
    var _snapJobs = [];   // [SNAP_PICK_V2] 사진 정리·마감 뒤 알림 — 시트 쓰기가 끝난 뒤에만 _notifyQ 로 넘긴다(쓰기 전에 실패하면 지우지 않게)
    if (track === 'snap') _snapAfterSave(d, _oldDraftJ, cust, code, _snapJobs);
    // [예식 확인서] 확인 후 '내용 실변경'만 자동 해제(재확인 필요 · 면책 무결성) — 위저드 열고 그대로 나가기·_step 이동·자리찾기 토글은 확인 유지(재확인 피로 방지)
    if (track !== 'snap' && d.confirm && _prodUiStrip(_oldDraftJ, track) !== _prodUiStrip(JSON.stringify(d[track + 'Draft'] || {}), track)) _prodConfirmVoid(d);   // 스냅 사전기획은 예식 확인서 대상이 아니라 확인 해제 트리거에서 제외(2026-07-19)
    d.tracks = d.tracks || {};
    /* ★★[DONE_UNDO 2026-08-09] 아래 한 줄이 「처음부터 다시 만들기」를 무력화하고 있었다.
       옛 판: `else if (d.tracks[track] !== '완료') …` — 한 번 '완료'가 되면 **영영 안 내려간다.**
       그래서 빌더가 '비우기'로 보내는 `{S:{}, done:false}` 를 받고도 트랙은 '완료'로 남았고,
         ① 마이페이지 식순 행이 계속 ✓ 로 보이고
         ② 다시 들어갈 때 orderFill 이 done:true 로 나가 빌더가 **완성 화면**으로 열렸다.
       사용자 재현: 완료 → 처음부터 다시 → 중간에 저장 후 나가기 → 다시 들어가면 완성 화면.
       (한 번 '완료'가 된 뒤엔 그 뒤의 중간 저장도 전부 이 줄에 막혀 '완료'로 남는다)

       ★고칠 때 조심한 것 — 이 가드는 이유가 있다. 스쳐 지나가는 저장 한 번이 끝낸 항목을
         '진행중'으로 되돌리면 그것도 사고다. 그래서 **아무 done:false 나 받아 주지 않는다.**
         **초안이 비어 있을 때만** 내려 준다. 빈 초안이 '완료'인 상태는 어떤 경우에도 옳지 않다.
         비우기가 '진행중'으로 내려가면 그다음 중간 저장은 위 가드에 안 걸리므로 체인이 풀린다.
       ★어느 트랙에 실제로 닿는지 — 이 목록을 **두 번 틀렸다.** 세 번째는 코드 세션이 전 트랙을
         이 판정식에 그대로 통과시켜 뽑은 값이다(짐작으로 적지 말 것. 정규화가 앞에서 draft 를
         통째로 다시 쓰기 때문에, 트랙 코드만 읽어서는 무엇이 남는지 알 수 없다).

           닿는다   : ritual · dining · invitation · snap
           안 닿는다 : guideinfo(seatMode:'all') · seat(_step:0) · final(standing:0, extraFee:0)

         빈 문자열·빈 배열·빈 객체는 위 loop 이 건너뛰지만, **숫자 0 과 비어 있지 않은 문자열은
         안 걸린다.** 그래서 정규화가 그런 값을 심는 세 트랙은 '안 비었다'가 되어
         종전대로 완료가 안 내려간다. 안전한 쪽(안 내림)이라 버그는 아니다.
         ★첫 주석은 "전 트랙에 적용된다", 두 번째는 "guideinfo 도 닿는다"고 적었다. 둘 다 틀렸다 —
           guideinfo 는 seatMode 가 늘 'all' 로 채워져 절대 비지 않고, 대신 빠뜨린 invitation 이 닿는다.
         지금 필요한 것은 ritual 하나뿐이라 세 트랙을 억지로 맞추지 않는다 —
         맞추려면 '무엇이 빈 것인가'를 트랙마다 따로 정의해야 하고, 그건 이 버그의 몫이 아니다. */
    var _emptyDraft = (function () {
      try {
        var dd = (body && body.draft) || {};
        var ks = Object.keys(dd);
        for (var i = 0; i < ks.length; i++) {
          if (ks[i] === '_v') continue;                              // 판 번호는 내용이 아니다
          var v = dd[ks[i]];
          if (v === null || v === undefined) continue;
          if (typeof v === 'string' && !v) continue;
          if (typeof v === 'object' && !Object.keys(v).length) continue;
          return false;
        }
        return true;
      } catch (e) { return false; }                                  // 판단이 안 서면 종전대로(안 내림)
    })();
    if (track === 'snap') _emptyDraft = !_snapFilled(d.snapDraft);   // [SNAP_PICK_V2] v:2 숫자가 늘 있어 위 판정이 «비었다»를 못 낸다 — 스냅은 내용으로 판정
    if (body && body.done) d.tracks[track] = '완료';
    else if (d.tracks[track] !== '완료' || _emptyDraft) d.tracks[track] = '진행중';
    // [DRAFT_SIZE_CAP · PROD_COL_SPLIT] 컬럼별 캡 + 합산 상한 — 직렬화 결과(pack)를 그대로 쓰기에 넘겨 같은 초안을 두 번 stringify하지 않는다.
    var _pk = _prodPack(d, { track: track, cust: cust });   // cust = 이번에 안 쓰는 컬럼의 현재 길이까지 합산(B-6)
    if (_pk.err) return { ok: false, error: _pk.err };
    var _upd = _prodStoreCols(d, {}, { pack: _pk });   // 시트 쓰기 병합용 — 토큰 발급분까지 담아 touchCustomer 1회로(락 보유시간 단축)
    // 좌석 배치 완료 → 공개 조회 토큰 1회 발급(seat.html?t=…). 이미 있으면 유지(링크·QR 안정). 미완료로 되돌려도 토큰은 보존(재공유 안정).
    var _seatToken = '';
    if (track === 'seat') {
      _seatToken = String(cust.get('좌석공유토큰') || '').trim();
      if (body && body.done && !_seatToken) {
        _seatToken = 'S' + Utilities.getUuid().replace(/-/g, '').slice(0, 15);   // 16자 · 공개 링크 키(개인코드와 분리)
        _upd['좌석공유토큰'] = _seatToken;
      }
    }
    // 하객 안내 허브 공개 토큰 — 다이닝/좌석/안내정보 중 '하객에게 보여줄 내용이 실제로 있는' 완료에만 1회 발급(guide.html?g=…). 이미 있으면 유지(링크·QR 안정).
    //   내용 검사: 다이닝 없이(N)·미정 문구만, 빈 좌석, 전부 빈 안내정보로는 발급 안 함 — 이름·날짜만 있는 빈 안내 링크가 배포되는 것 방지(final 제외와 같은 취지).
    var _guideToken = colOf['안내공유토큰'] ? String(cust.get('안내공유토큰') || '').trim() : '';   // 마이그레이션 전(열 없음)이면 발급 생략(에러 방지)
    if (colOf['안내공유토큰'] && ['dining', 'seat'].indexOf(track) !== -1 && body && body.done && !_guideToken) {
      var _gHas = false, _gd = (body && body.draft) || {};
      if (track === 'dining') {
        var _gvp = String(_gd.venuePick || '').trim();
        _gHas = String(_gd.dining_on || '') !== 'N'
          && ((((_gd._favs) || []).length > 0) || (_gvp && DN_PLACEHOLDER.indexOf(_gvp) === -1));
      } else if (track === 'seat') {
        _gHas = ((_gd.tables) || []).some(function (t) { return ((t && t.seats) || []).some(function (s) { return String(s || '').trim(); }); });   // 이름 하나라도 있어야
      }
      if (_gHas) {
        _guideToken = 'G' + Utilities.getUuid().replace(/-/g, '').slice(0, 15);   // 16자 · 공개 링크 키(개인코드와 분리)
        _upd['안내공유토큰'] = _guideToken;
        try { var _evc = String(cust.get('eventId') || '').trim(); if (_evc) CacheService.getScriptCache().remove('gbe_' + _evc); } catch (e) {}   // [B2_MA_81] 처음 발급하면 그 예식의 «안내 없음» 캐시(300초)를 바로 지운다 · 다른 예식 캐시는 그대로
      }
    }
    touchCustomer(sheet, colOf, cust.num, _upd);
    if (_snapConsentNew) { try { if (typeof _recordHandler === 'function') _recordHandler(code, '스냅 기획 동의 · 처리방침 ' + SNAP_V2.from); } catch (e) {} }   // [SNAP_CONSENT] 처리이력에 한 줄
    _snapJobs.forEach(function (f) { _notifyQ.push(f); });   // [SNAP_PICK_V2] 쓰기가 끝났으니 락 밖에서
    // ★PRODUCE_ENTRY_FIX(2026-07-25 사용자 발견 "이미 고객은 제작단계인데 관리자 페이지 단계랑 매치가 안 됨"):
    //   입금완료→제작중 전이가 handleSaveProductionBase 한 곳에만 있었는데, 기초정보 입력 화면이 폐지돼(03-1b 서버 구성)
    //   프런트가 saveProductionBase를 더는 호출하지 않음 → 전이가 영영 안 걸려 관리자 파이프라인이 '입금완료 · 제작 시작 대기'에 멈췄다.
    //   실제 제작 착수 지점(트랙 저장)에서도 전이시킨다. setCustomerStage는 멱등·역행금지라 중복 호출 안전. 제거 금지.
    setCustomerStage(code, 'produce');
    // [재배선 2026-06-16] 다이닝 '장소 미정'으로 완료 → 디렉터가 추천·예약 도와줄 신호(1회).
    //   옛 트리거('상담 때 함께 정할게요' 선택)는 그 선택지가 UI에서 제거돼 죽은 조건이었음 → 신규 흐름(식당 카드만)에 맞춰
    //   '특정 식당을 못 정한 채 마무리'를 신호로. 식당을 골랐거나 다이닝 안 함(N)이면 발사 안 함.
    if (track === 'dining' && body && body.done && !_wasDone) {
      var _ddr = (body && body.draft) || {};
      var _vp = String(_ddr.venuePick || '').trim();
      if (_ddr.dining_on !== 'N' && (!_vp || _vp === '장소 미정' || _vp === '상담 때 함께 정할게요')) {
        _notifyQ.push(function () { notifyKakao('admin.diningConsult', code); });   // 락 해제 후 발송
      }
    }
    // 최종 확정 완료 → 관리자 메일(인원·스탠딩 추가요금·음료·논알콜·특이사항). 잔금 합산·당일 준비 반영 신호.
    //   최초 완료 + 완료 후 재수정(인원·음료·잔수 변경) 모두 통지 — 요금·준비가 달라지므로.
    if (track === 'final' && body && body.done) {
      var _f = (body && body.draft) || {};
      var _changed = !!_prevFinal && (
        String(_prevFinal.headcount || '') !== String(_f.headcount || '') ||
        String(_prevFinal.drink || '') !== String(_f.drink || '') ||
        (Number(_prevFinal.softCount) || 0) !== (Number(_f.softCount) || 0) ||
        String(_prevFinal.allergy || '').trim() !== String(_f.allergy || '').trim()   // 알레르기=식음 안전(계약 ⑧ 고지의무) 변경도 재통지
      );
      if (!_wasDone || _changed) {
        // [차액 경보] 잔금이 이미 확인된 뒤 인원 추가요금이 달라지면 — 자동 합산 동결 상태라 수동 정산 필요(관리자 메일)
        var _balPaid5 = String(cust.get('잔금상태') || '').trim() === '확인';
        var _feePrev5 = Number((_prevFinal || {}).extraFee) || 0, _feeNow5 = Number(_f.extraFee) || 0;
        if (_balPaid5 && _feeNow5 !== _feePrev5) {
          _notifyQ.push(function () { try { if (typeof _nfAdminLineEmail === 'function') _nfAdminLineEmail('최종확정 변경 · 잔금 기결제 · 인원 추가요금 ' + _feePrev5.toLocaleString() + '원 → ' + _feeNow5.toLocaleString() + '원 · 차액 정산 필요 · ' + code); } catch (e) {} });
        }
        _notifyQ.push(function () { notifyKakao('admin.finalConfirm', code, {
          head: _f.headcount || '-',
          standing: Number(_f.standing) || 0,
          fee: Number(_f.extraFee) || 0,
          drink: String(_f.drink || ''),
          soft: parseInt(String(_f.softCount || '').replace(/[^0-9]/g, ''), 10) || 0,
          note: (String(_f.allergy || '').trim() || String(_f.cake || '').trim() || String(_f.videoLink || '').trim()) ? '특이사항 있음(관리자 페이지 확인)' : '',
          changed: (_wasDone && _changed)   // 완료 후 변경분(요금·준비 재확인 필요)
        }); });
      }
    }
    // 좌석 공개 조회 캐시 무효화 — 좌석 저장·자리찾기 토글(guideinfo) 변경이 하객 화면에 즉시 반영되게(캐시 5분을 기다리지 않음).
    //   remove만으론 '저장 전에 시트를 읽기 시작한 하객 요청'이 뒤늦게 put해 옛 데이터를 되살릴 수 있어(put-after-remove 레이스),
    //   6분 톰스톤(seatv_inv_)을 함께 심는다 — handleSeatView가 톰스톤을 보면 캐시를 읽지도, 새로 넣지도 않음(TTL 300보다 길게).
    if (track === 'seat' || track === 'guideinfo') {
      try {
        var _svTok = (track === 'seat') ? _seatToken : String(cust.get('좌석공유토큰') || '').trim();
        if (_svTok) { var _svc2 = CacheService.getScriptCache(); _svc2.put('seatv_inv_' + _svTok, '1', 360); _svc2.remove('seatv_' + _svTok); _svc2.remove('seatf_' + _svTok); }   // seatf_=이름 검색용 원본 캐시도 함께
      } catch (e) {}
    }
    var _res = { ok: true, rev: _prodTrackRev(d, track) };
    if (_txm && _txm.pull) _res.txPull = _txm.pull;   // [TX_MERGE] 다른 기기의 더 나중 칸 — 마이페이지가 빌더에 넘겨 화면을 채운다   // [TRACK_REV_GUARD] 저장 직후의 새 트랙 지문 — 프론트가 갱신해 자기 연속 저장이 충돌로 오탐되지 않게
    if (d.confirmStale) _res.confirmStale = true;   // [예식 확인서] 이번 저장으로(또는 이미) 확인이 해제된 상태 — 프론트가 확인 완료 화면을 '재확인 필요'로 즉시 갱신
    if (track === 'seat') _res.seatToken = _seatToken;
    if (_guideToken) _res.guideToken = _guideToken;   // 하객 안내 허브 링크(guide.html?g=…) 준비됨 → 마이페이지가 공유 UI 구성
    // ★배포 시차 감지용 에코백 — 실제 저장된 객체(d[track+'Draft'])를 돌려줘 프론트가 필드 소실을 즉시 감지(2026-07 음료 소실 사고 재발 방지).
    //   서버 정규화가 있는 트랙(seat·final·guideinfo)만 상시 에코 — dining·ritual은 정규화 없이 원본 그대로 저장돼 소실 여지가 없고,
    //   에코하면 자동저장(별 담기 등)마다 응답이 배로 커지므로 완료 저장 때만 에코(미래에 정규화가 생기면 그때도 감지됨).
    if (track === 'seat' || track === 'final' || track === 'guideinfo' || track === 'snap' || (body && body.done)) _res.draft = d[track + 'Draft'] || {};
    return _res;
  } finally {
    try { lock.releaseLock(); } catch (e) {}
    _notifyQ.forEach(function (f) { try { f(); } catch (e) {} });   // 락 해제 직후 발송(early return 포함 모든 경로) — 실패해도 저장 결과에는 영향 없음
  }
}

// 하객 공개 링크 자동 만료 — 예식 후 이 일수가 지나면 좌석·안내 링크를 닫는다(개인정보: 하객 이름이 무기한 노출되지 않게).
//   예식일 미정이면 만료하지 않음(날짜가 없으면 기준이 없음). 서버 시각(KST) 기준.
var GUIDE_EXPIRE_DAYS = 30;
/* ★★[GUIDE_EXPIRE_REASON 2026-08-21 하객 경로 점검에서 잡음] 닫는 «이유»를 구분해 말한다.
   _guideExpired 는 두 경우에 닫는다: ①예식이 실제로 +30일 지났다 ②예식일을 모른다(되돌림·미기입).
   그런데 네 곳 전부 «예식이 끝나 …»라는 **한 문구**를 썼다. ②에 걸린 하객은 아직 하지도 않은 예식을
   «끝났다»고 듣고, 그 화면엔 문의처도 없다(만료 화면은 «정상 종료»라 출구를 일부러 안 붙인다).
   ★닫는 판정 자체는 그대로다 — 날짜를 모르면 개인정보는 닫는 것이 옳다(FAILCLOSED).
     바꾸는 것은 **문구와 출구**뿐이다. 판정을 열지 말 것.
   ★automation/tests/guide.test.js 12b 가 오래 붉어 있던 것이 이 자리다(main 에서도 실패). */
function _guideCloseInfo(weddingYmd) { _gsr_();
  var v = _guideExpired(weddingYmd);
  if (v === 'unknown') return { closed: true, reason: 'unknown', error: '안내를 준비하고 있어요. 예식 정보가 확정되면 다시 열려요.', help: true };
  if (v) return { closed: true, reason: 'past', error: '예식이 끝나 안내가 닫혔어요.', help: false };
  return { closed: false };
}
function _guideExpired(weddingYmd) { _gsr_();
  var m = String(weddingYmd || '').trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  /* ★★[GUIDE_EXPIRE_FAILCLOSED 2026-08-18] 예식일이 없으면 «만료»로 본다(닫는 쪽으로).
     종전엔 false(=열어 둠)였다. 그런데 되돌림으로 예식일이 지워지는 판이 있어
     (미수납 되돌림 · KEEP_MONEY_BASIS 는 수납이 있을 때만 남긴다) 그 경우 이 링크가
     **영영 만료되지 않은 채 두 분의 실명을 계속 보여 줬다**(실측 확인).
     날짜를 모르면 «아직 유효하다»고 말할 근거가 없다 — 개인정보는 모를 때 닫는다.
     ★정상 고객은 계약 시점에 예식일이 잠기므로(adminSendContract) 이 분기에 오지 않는다. */
  if (!m) return 'unknown';   // [GUIDE_EXPIRE_REASON] 닫되 «끝나서»가 아니라 «날짜를 모른다»는 사실을 구분해 돌려준다
  if (typeof _dayDiff === 'function' && typeof _kstYmd === 'function') {   // 코드베이스 표준 KST 판정(admin.gs 헬퍼) — 프로젝트 타임존 설정과 무관하게 정확
    var _dd = _dayDiff(String(weddingYmd).trim(), _kstYmd(new Date()));   // 예식까지 남은 일수(음수=지남)
    return _dd != null && _dd < -GUIDE_EXPIRE_DAYS;
  }
  var wed = new Date(+m[1], +m[2] - 1, +m[3]); wed.setHours(0, 0, 0, 0);   // 폴백(헬퍼 부재) — 서버 타임존 기준
  var today = new Date(); today.setHours(0, 0, 0, 0);
  return (today - wed) > GUIDE_EXPIRE_DAYS * 86400000;
}

// [좌석 배치도] 공개 조회 — seat.html이 토큰으로 호출(무인증·읽기 전용). 이름·측·좌석만 반환(연락처·금액 등 비노출).
//   토큰은 좌석공유토큰 열 역조회. 없거나 배치 비었으면 not found. 개인정보 최소(하객 이름·부부 이름·예식일).
function handleSeatView(body) { _gsr_();
  var token = String((body && body.t) || '').trim();
  if (!token || token.length < 8 || token.length > 40) return { ok: false, error: '잘못된 주소예요.' };
  if (body && String(body.q || '').trim()) return _seatFindByToken(token, String(body.q));   // q 있으면 이름 검색 모드(명단 비전송) — 디스패처 추가 없이 같은 액션 재사용
  // 예식 당일 하객 수십 명이 QR을 동시 스캔하는 버스트 대비 — ok 응답만 5분 캐시(GAS 동시실행 한도·시트 I/O 보호).
  //   좌석 저장·자리찾기 토글 변경은 handleSaveProductionTrack이 즉시 무효화(토글 약속 유지).
  //   톰스톤(seatv_inv_) 있으면 캐시를 읽지도 넣지도 않음 — 저장 직전 시작된 요청이 옛 데이터를 되넣는 레이스 차단.
  var _svc = null, _fresh = false; try { _svc = CacheService.getScriptCache(); } catch (e) {}
  if (_svc) {
    try { _fresh = !!_svc.get('seatv_inv_' + token); } catch (e) {}
    if (!_fresh) { var _hit = _svc.get('seatv_' + token); if (_hit) { try { return JSON.parse(_hit); } catch (e) {} } }
  }
  var cust = _findCustomerBy('좌석공유토큰', token, false);
  if (!cust) return { ok: false, error: '배치를 찾을 수 없어요.' };
  var _ci = _guideCloseInfo(_ymdOf(cust.get('예식일'))); if (_ci.closed) return { ok: false, expired: true, reason: _ci.reason, help: !!_ci.help, error: _ci.error };   // 예식 후 자동 만료(개인정보)
  var d = _prodLoad(cust);   // PROD_ACCESSOR
  // (구)showSeat 허용 토글 게이트 제거 — 2026-07-17 2안 폐지. 레거시 false 저장분이 좌석 안내를 UI 없이 영구 차단하던 막다른길 해소. ★접근 게이트 추가 시 _seatFindByToken과 쌍으로
  // [좌석 공개 범위] 부부가 '내 자리만 검색'을 켠 경우에만 전체 배치도(명단) 차단 — 기본은 전체 공개(2026-07-17 사용자 지시).
  //   이미 배포된 seat 링크·QR에도 즉시 적용: 프론트(seat.html)가 mineOnly를 받으면 검색 전용 화면으로 전환(죽은 링크 없음).
  if (String((d.guideinfoDraft || {}).seatMode || '') === 'mine') {
    var _mo = { ok: false, mineOnly: true, seat: { groom: String(cust.get('신랑이름') || ''), bride: String(cust.get('신부이름') || ''), date: _ymdOf(cust.get('예식일')) || '' } };
    if (_svc && !_fresh) { try {
      _svc.put('seatv_' + token, JSON.stringify(_mo), 300);   // 정상 상태 응답이라 캐시 — 모드 변경 시 저장 측 톰스톤이 즉시 무효화
      var _sdM = d.seatDraft || {}, _rawM = (Object.prototype.toString.call(_sdM.tables) === '[object Array]') ? _sdM.tables : [];
      if (_rawM.length) _svc.put('seatf_' + token, JSON.stringify(_rawM.map(_seatFindSlim)), 300);   // 부팅이 읽은 데이터로 검색 캐시도 채움 — 첫 이름 검색이 시트 재조회 없이 히트
    } catch (e) {} }
    return _mo;
  }
  var sd = d.seatDraft || {};
  var tables = (Object.prototype.toString.call(sd.tables) === '[object Array]') ? sd.tables : [];
  if (!tables.length) return { ok: false, error: '아직 배치가 없어요.' };
  var out = tables.map(function (t) {
    t = t || {};
    var seats = (Object.prototype.toString.call(t.seats) === '[object Array]') ? t.seats : [];
    var row = { name: String(t.name || ''), side: (String(t.side || 'L') === 'R') ? 'R' : 'L', seats: seats.map(function (s) { return String(s || ''); }) };
    /* ★★[SEAT_DRINK_NOSEND 2026-08-16 노출 점검] 전체 배치도 응답에서 **자리별 음료를 빼 둔다.**
       종전엔 하객 전원의 음료 코드를 함께 실어 보냈다. 그런데 그 값을 그리는 화면이 없다 —
       seat.html 에는 drink 라는 낱말이 아예 없고, guide.html 의 drinkHtml 을 부르는 findSeat 는
       **홍보용 데모 블록에서만** 불린다(실사용 전체 배치도는 renderFullMap 이고 이름만 쓴다).
       즉 아무도 안 쓰는데 서버만 보내고 있었고, 개발자도구 Network 에는 그대로 보였다.
       ★이건 취향이 아니라 건강·종교를 추론하게 하는 값이다 — 논알콜(N)·유아(K)·어린이(Y)가
         실명과 나란히 내려갔다. guide.html [GUIDE_DRINK] 주석은 «남의 음료는 절대 노출하지 않는다»
         라고 적어 두었는데 이 줄이 그 약속을 깨고 있었다(주석과 코드가 반대였다).
       ★본인 음료는 '내 자리만' 검색 응답(_seatFindByToken 의 완전일치 1자리)이 그대로 전달한다 —
         필요한 사람에게만 자기 것 하나가 간다. 그 경로는 손대지 않았다.
       ★전체 배치도에 음료를 다시 실으려면, 먼저 «누가 그것을 화면에 그리는가»를 정하고
         본인 자리만 보내는 방법부터 만들 것. 통째로 보내는 것은 되돌리지 말 것. */
    return row;
  });
  var _resp = {
    ok: true,
    seat: {
      groom: String(cust.get('신랑이름') || ''),
      bride: String(cust.get('신부이름') || ''),
      date: _ymdOf(cust.get('예식일')) || '',
      tables: out
    }
  };
  if (_svc && !_fresh) { try { _svc.put('seatv_' + token, JSON.stringify(_resp), 300); } catch (e) {} }   // 오류 응답은 캐시하지 않음 · 톰스톤 중엔 put도 금지(레이스 차단)
  return _resp;
}

// [좌석 이름 검색] '내 자리만' 모드의 서버 검색 — 하객 명단을 기기로 보내지 않고, 일치한 테이블 번호·이름만 답한다.
//   seatView 액션에 q가 실려 오면 여기로(디스패처 무변경). 응답에 하객 이름은 절대 담지 않음(테이블 라벨만).
//   원본 테이블은 seatf_ 키로 5분 캐시(예식 당일 검색 버스트 대비) · 저장 측 톰스톤(seatv_inv_)을 똑같이 존중.
// [좌석 공용 헬퍼] 이름 정규화·행순서 번호·검색용 슬림 테이블 — seat.html·guide.html 프런트와 동일 규칙(수정 시 3면 함께)
function _seatNorm(s) { _gsr_(); s = String(s || ''); try { s = s.normalize('NFC'); /* [B2_MA_80] 완성형 · 조합형(복사한 이름)을 같은 꼴(NFC)로 — guide.html · seat.html 과 같은 규칙 */ } catch (e) {} return s.replace(/[\s　]+/g, '').toLowerCase(); }   // 공백(전각 포함) 제거 — 입력·저장 어느 쪽이든 매칭
function _seatRowNum(tables) { _gsr_();   // 행순서 번호 = seat.html·guide.html·좌석표 프린트와 동일(위→아래 · 좌 1·3·5 / 우 2·4·6)
  var Ls = [], Rs = [];
  tables.forEach(function (t, i) { (String((t || {}).side || 'L') === 'R' ? Rs : Ls).push(i); });
  // ★[SEAT_PLAN_9 2026-11-22 사장님 «추천대로 적용»] 번호 = 좌측 위부터 1 ~ 4, 이어서 우측 5 ~ 9(assets/seat-plan.js numbers 와 한 벌 · 종전 행 번갈아 매기기는 폐지)
  var num = {}, nn = 1;
  for (var a = 0; a < Ls.length; a++) num[Ls[a]] = nn++;
  for (var b = 0; b < Rs.length; b++) num[Rs[b]] = nn++;
  return num;
}
function _seatFindSlim(t) { _gsr_();   // 검색에 필요한 최소만 — 이 객체는 서버 안에서만 돈다(응답엔 hits/room만 나감)
  t = t || {};
  var seats = (Object.prototype.toString.call(t.seats) === '[object Array]') ? t.seats : [];
  var _dk = (Object.prototype.toString.call(t.drinks) === '[object Array]') ? t.drinks : [];
  var o = { name: String(t.name || ''), side: (String(t.side || 'L') === 'R') ? 'R' : 'L', seats: seats.map(function (s) { return String(s || ''); }) };
  /* [SEAT_DRINK_SRV] 음료를 여기서 버리면 '내 자리만' 모드(기본값)에선 본인 음료조차 못 찾는다 —
     guide.html 573행이 hits[0].drink를 이미 기다리고 있었다(2026-08-02 재배포 검증에서 확정).
     ★이 슬림 객체는 클라이언트로 나가지 않는다(seatf_ 서버 캐시 + 검색용). 응답에 실리는 건
       아래 _seatFindByToken이 '정확히 일치한 본인 자리 하나'에 대해서만 꺼내는 코드 1자다. */
  if (_dk.length) o.drinks = seats.map(function (s, i) { return String(_dk[i] || '').trim().slice(0, 2); });
  return o;
}
function _seatFindByToken(token, q) { _gsr_();
  q = _seatNorm(q);   // seat.html·guide.html과 동일 정규화(_seatNorm 단일 출처)
  /* ★★[SEAT_Q_MIN 2026-08-16 노출 점검] 두 글자 미만은 서버에서 거절한다.
     «두 글자부터» 규칙이 seat.html·guide.html 클라이언트에만 있어, 요청을 직접 보내면
     한 글자('김')로도 검색이 돌았다 — 한 글자는 명단을 성씨 단위로 훑는 열쇠가 된다.
     ★프런트에만 있는 규칙은 규칙이 아니다. 화면과 같은 값(2)을 서버에도 둔다.
     ★상한 30자는 종전대로. */
  // [B2_MA_92] 최소 · 최대를 나눠 말한다 — 30자 넘는 이름에 «두 글자 이상»이 나가던 것(화면과 같은 기준 · 공백을 뺀 길이)
  if (!q || q.length < 2) return { ok: false, error: '성함을 두 글자 이상 입력해 주세요.' };
  if (q.length > 30) return { ok: false, error: '성함은 공백을 빼고 30자까지 적어 주세요.' };
  var _svc = null, _fresh = false, tables = null;
  try { _svc = CacheService.getScriptCache(); } catch (e) {}
  if (_svc) {
    try { _fresh = !!_svc.get('seatv_inv_' + token); } catch (e) {}
    if (!_fresh) { var _hit = _svc.get('seatf_' + token); if (_hit) { try { tables = JSON.parse(_hit); } catch (e) {} } }
  }
  if (!tables) {
    // ★접근 게이트(토큰 조회·만료·자리찾기 OFF)는 handleSeatView 본문과 쌍 — 게이트를 추가하면 반드시 양쪽 모두에
    var cust = _findCustomerBy('좌석공유토큰', token, false);
    if (!cust) return { ok: false, error: '배치를 찾을 수 없어요.' };
    var _ci = _guideCloseInfo(_ymdOf(cust.get('예식일'))); if (_ci.closed) return { ok: false, expired: true, reason: _ci.reason, help: !!_ci.help, error: _ci.error };
    var d = _prodLoad(cust);   // PROD_ACCESSOR
    var sd = d.seatDraft || {};   // (구)showSeat 게이트 제거 — handleSeatView와 동일(2026-07-17 2안 폐지)
    var raw = (Object.prototype.toString.call(sd.tables) === '[object Array]') ? sd.tables : [];
    tables = raw.map(_seatFindSlim);
    if (_svc && !_fresh) { try { _svc.put('seatf_' + token, JSON.stringify(tables), 300); } catch (e) {} }
  }
  if (!tables.length) return { ok: false, error: '아직 배치가 없어요.' };
  var num = _seatRowNum(tables);
  var hits = [], hitIdx = [];
  tables.forEach(function (t, i) {
    var got = ((t && t.seats) || []).some(function (s) { var nm = _seatNorm(s); return nm && nm.indexOf(q) >= 0; });
    if (!got) return;
    var _no = num[i] || (i + 1), _c = String((t && t.name) || '').trim();
    // [B2_MA_79] ex = 이 자리에 «성함 그대로»가 있다 — 화면은 모든 후보가 ex 일 때만 동명이인이라 말한다(부분 일치를 동명이인으로 단정하지 않게 · 이름은 싣지 않는다)
    var _ex = ((t && t.seats) || []).some(function (s) { return _seatNorm(s) === q; });
    hits.push({ no: _no, label: (_c && !/^테이블\s*\d+$/.test(_c)) ? _c : ('테이블 ' + _no), ex: _ex ? 1 : 0 });
    hitIdx.push(i);
  });
  // 단일 일치 → 홀 전체 배치(익명)+본인 자리·이름만 — 어느 테이블이 어디인지 보여 현장에서 넘버·명패 없이 바로 찾아가게(2026-07-17 사용자 지시).
  //   이름은 검색한 본인 것 하나만 응답에 담고, 나머지 자리는 점유 여부(occ)만 — 타인 명단은 어떤 형태로도 비전송.
  if (hits.length === 1) {
    var _hi = hitIdx[0], _ht = tables[_hi] || {}, _mi = [];
    (_ht.seats || []).forEach(function (s, si) { var nm = _seatNorm(s); if (nm && nm.indexOf(q) >= 0) _mi.push(si); });
    hits[0].mi = _mi;
    // 이름은 '전체 성함을 정확히 입력'한 단일 자리에만 — 부분 검색('김'·'김민')으로 타인 실명이 응답에 실리는 수집 통로 차단.
    //   같은 테이블에 부분 일치가 여럿이면(mi 2+) 이름 없이 자리들만 강조(프런트가 전체 성함 재입력 유도).
    var _exact = (_mi.length === 1) && (_seatNorm((_ht.seats || [])[_mi[0]]) === q);
    hits[0].nm = _exact ? String((_ht.seats || [])[_mi[0]] || '') : '';
    /* [SEAT_DRINK_SRV] 본인 음료 — 이름과 똑같은 게이트(정확 일치 단일 자리)를 쓴다.
       부분 검색으로는 남의 자리 정보가 한 톨도 안 나가야 하므로 코드 1자도 예외를 두지 않는다.
       내려보내는 건 'C'|'R'|'N' 한 글자뿐 — 라벨 해석은 guide.html DRINK_LABEL이 한다. */
    hits[0].drink = (_exact && Object.prototype.toString.call(_ht.drinks) === '[object Array]')
      ? String(_ht.drinks[_mi[0]] || '') : '';
    hits[0].hti = _hi;                                      // room 배열에서 본인 테이블 위치
    // ★room 형태({no,label,side,occ}) 변경 시 guide.html _roomLocal(구버전 GAS 폴백)도 함께 — 두 런타임이 같은 계약을 씀
    hits[0].room = tables.map(function (t, i) {
      var _c = String((t && t.name) || '').trim();
      return { no: num[i] || (i + 1), label: (_c && !/^테이블\s*\d+$/.test(_c)) ? _c : '', side: (String((t || {}).side || 'L') === 'R') ? 'R' : 'L',
        occ: ((t && t.seats) || []).map(function (s) { return String(s || '').trim() ? 1 : 0; }) };   // 자리 점유만(이름 없음)
    });
  }
  return { ok: true, hits: hits.slice(0, 4) };   // 상한 4 — 프런트 규약: 1=단정+홀 배치 · 2~3=후보 나열 · 4(=3 초과)=성함 더 입력 요청
}

// [하객 안내 허브] 공개 조회 — guide.html이 토큰으로 호출(무인증·읽기 전용). 하객에게 보여줄 안내만 반환.
//   토큰은 안내공유토큰 열 역조회. 다이닝(담은 곳·대표)·좌석 유무 · 부부 이름·예식일. (라이브 필드는 2026-07-18 폐지 — ★재추가 금지)
//   개인정보 최소: 부부 이름·예식일·식당 공개정보(이름·메뉴·전화·지도)만. 좌석 명단은 여기서 안 내려주고 seat 토큰으로 이름 조회(seat.html·handleSeatView 재사용).
function handleGuideView(body) { _gsr_();
  // [가족 청첩장 연동 · 2026-07-17] eventId 프로브 — 직접 모시는 청첩장(i-family)이 열릴 때 '하객 안내 버튼을 보여줄지'만 조회.
  //   안내 토큰이 이미 발급됐고(애프터 웨딩·좌석 완료로 보여줄 내용 있음) 만료 전일 때만 g 반환 · 그 외 {ok:false}=버튼 미노출.
  //   본문 데이터는 안 내려줌(그건 g 토큰 경로) · 디스패처 무변경(action=guideView 재사용) · 5분 캐시(하객 다수 열람 대비).
  if (body && body.byEvent && !body.g) {
    var _ev = String(body.byEvent || '').trim();
    if (!/^[a-z0-9-]{5,40}$/i.test(_ev)) return { ok: false };
    var _gc = CacheService.getScriptCache(), _gk = 'gbe_' + _ev, _gv = _gc.get(_gk);
    if (_gv) return _gv === '-' ? { ok: false } : { ok: true, g: _gv };
    var _c2 = _findCustomerBy('eventId', _ev, false);
    var _g2 = '';
    if (_c2 && !_guideExpired(_ymdOf(_c2.get('예식일')))) _g2 = String(_c2.get('안내공유토큰') || '').trim();
    try { _gc.put(_gk, _g2 || '-', 300); } catch (e) {}
    return _g2 ? { ok: true, g: _g2 } : { ok: false };
  }
  var token = String((body && body.g) || '').trim();
  if (!token || token.length < 8 || token.length > 40) return { ok: false, error: '잘못된 주소예요.' };
  var cust = _findCustomerBy('안내공유토큰', token, false);
  if (!cust) return { ok: false, error: '안내를 찾을 수 없어요.' };
  var _ci = _guideCloseInfo(_ymdOf(cust.get('예식일'))); if (_ci.closed) return { ok: false, expired: true, reason: _ci.reason, help: !!_ci.help, error: _ci.error };   // 예식 후 자동 만료(개인정보)
  var d = _prodLoad(cust);   // PROD_ACCESSOR
  var gi = d.guideinfoDraft || {};
  // (구)showSeat 허용 토글 폐지(2026-07-17 2안) — 좌석 노출은 배치 유무 + seatMode만으로 결정
  // ★라이브 파생·노출 복원 금지 — 2026-07-17 사용자 지시로 하객 안내에서 라이브 섹션 삭제(오프라인 하객용 페이지 · 라이브는 온라인 청첩장이 단일 창구)
  var dd = d.diningDraft || {};
  var _favs = (Object.prototype.toString.call(dd._favs) === '[object Array]') ? dd._favs : [];
  var _mapItem = function (v) {   // 하객 노출용 — 이름·메뉴·전화·지도만(내부 필드 제거)
    v = v || {};
    return { n: String(v.n || ''), m: String(v.m || ''), tel: String(v.tel || ''), url: (/^https?:/i.test(String(v.url || '')) ? String(v.url) : '') };
  };
  var _pick = String(dd.venuePick || '').trim();   // 위저드 내부 선택지 문구는 하객에게 식당명이 아님 — 걸러냄('여기로 모여요 · 직접 섭외할게요' 노출 방지)
  if (DN_PLACEHOLDER.indexOf(_pick) !== -1) _pick = '';
  // 하객 노출 = '최종 선택(show:true)'한 곳 + 대표(여기로 예약)만 — 그냥 비교하려 담아둔 후보는 하객에 안 보임(2026-07-19 사용자 지시). 담기(_favs)와 하객 노출 분리.
  var _nnDn = function (s) { return String(s || '').replace(/[\s　]+/g, '').toLowerCase(); };
  var _pk = _nnDn(_pick);
  /* ★[B2_FIX_MA_38_GAS 2026-11-06 재검증 재수정 · B2-마38 GAS 쪽] 대표 장소는 «이름 + 지도 장소 ID»로 찾는다 — 같은 이름 두 곳을 담았을 때
     이름만 보면 공개하지 않은 쪽까지 하객에게 보였다. 초안에 venuePickPid(대표의 지도 장소 ID)가 있으면 이름과 pid 가 둘 다 맞는 곳만 대표,
     없으면(옛 초안 · 목록에서 고른 곳) 종전처럼 이름으로. 공개 표시(show:true)는 장소마다 그대로 */
  var _ppid = _pk ? String(dd.venuePickPid || '').trim() : '';
  var _isPick = function (v) { return !!_pk && _nnDn(v.n) === _pk && (!_ppid || String(v.pid || '').trim() === _ppid); };
  var restos = _favs.filter(function (v) { return v && v.src !== 'attr' && (v.show === true || _isPick(v)); }).map(_mapItem);
  var spots = _favs.filter(function (v) { return v && v.src === 'attr' && v.show === true; }).map(_mapItem);
  var diningOn = String(dd.dining_on || '').trim() !== 'N' && (restos.length > 0 || spots.length > 0 || _pick !== '');
  var _rsvOn = diningOn && _pick !== '';   // [B2_MA_47] 식사 · 카페 안내가 꺼졌거나 지금 공개할 예약처가 없으면 예약자 이름 · 시각을 싣지 않는다(초안의 장소별 값은 그대로 · 되돌리기용)
  var seatTables = (Object.prototype.toString.call((d.seatDraft || {}).tables) === '[object Array]') ? d.seatDraft.tables : [];
  return {
    ok: true,
    guide: {
      groom: String(cust.get('신랑이름') || ''),
      bride: String(cust.get('신부이름') || ''),
      date: _ymdOf(cust.get('예식일')) || '',
      dining: { on: diningOn, pick: _pick, restos: restos, spots: spots,
        rtime: _rsvOn ? String((dd.reserveTime != null) ? dd.reserveTime : (gi.reserveTime || '')).slice(0, 40) : '',   // 예약 시간·예약자 — 다이닝 위저드 입력(2026-07-17 이동) · 키 자체가 없을 때만 구 guideinfo 폴백(빈 문자열='지움'은 존중 · 유령값 방지)
        rname: _rsvOn ? String((dd.reserveName != null) ? dd.reserveName : (gi.reserveName || '')).slice(0, 30) : '' },
      seatToken: (seatTables.length ? String(cust.get('좌석공유토큰') || '').trim() : ''),   // 배치 있으면 guide가 '내 자리 찾기'로 seatView 재사용
      seatFull: (String(gi.seatMode || '') !== 'mine'),   // 좌석 공개 범위 — 기본 true(전체 배치도) · '내 자리만 검색' 체크 시 false. (eventId·live 필드 제거 2026-07-17 — 라이브 미전송)
      photoShare: (/^https?:\/\//i.test(String(gi.photoShareUrl || ''))) ? String(gi.photoShareUrl) : ''   // 하객 사진 모으기 링크 — guide가 '사진 올리기' 버튼으로 노출(부부 외부 앨범/오픈채팅 · http(s)만)
    }
  };
}
/* ★★[B2_MA_02 2026-11-06 2차 B2-마02 · Z-02 짝] 사진 올리기는 모든 예식에 안내되는데 링크 발급은 «내용 있는 식사 · 좌석 완료»에만 걸려 있었다 —
   식사 · 좌석을 안 만든 예식은 하객 안내 링크가 없어 사진 올리기 길이 끊겼다(«꺼진 페이지»). 제작 단계에 들어온 예식이면 식사 · 좌석과 상관없이 발급한다.
   안내 화면은 준비한 것만 그린다(식사 · 좌석이 없으면 사진 구역만). 이미 있으면 그대로(링크 · QR 안정) · 열이 없으면(마이그레이션 전) 아무것도 안 한다.
   [B2_MA_81] 처음 발급하면 가족 청첩장의 «안내 있나» 캐시(gbe_<eventId> · 300초)를 바로 지운다 */
function _guideTokenEnsure_(r) {
  /* [B2_FIX_MA_02 2026-11-06 재검증 재수정] 지금 토큰을 돌려준다(있던 것 · 새로 만든 것 · 다른 실행이 먼저 만든 것) —
     buildProductionState 의 r 은 발급 전 값 복사본이라 첫 응답에 링크가 빠지고 다음 새로고침부터 보였다. 못 만들면 '' */
  try {
    var have = r ? String(r.get('안내공유토큰') || '').trim() : '';
    if (!r || have) return have;
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
    if (!colOf['안내공유토큰']) return '';
    var code = String(r.get('개인코드') || '').trim(); if (!code) return '';
    var lock = LockService.getScriptLock(); lock.waitLock(10000);
    try {
      var c2 = _findCustomerBy('개인코드', code, false); if (!c2) return '';
      var cur = String(c2.get('안내공유토큰') || '').trim(); if (cur) return cur;
      var t = 'G' + Utilities.getUuid().replace(/-/g, '').slice(0, 15);
      touchCustomer(sheet, colOf, c2.num, { '안내공유토큰': t });
      try { var ev = String(c2.get('eventId') || '').trim(); if (ev) CacheService.getScriptCache().remove('gbe_' + ev); } catch (e) {}
      return t;
    } finally { try { lock.releaseLock(); } catch (e2) {} }
  } catch (e) { return ''; }
}
// [1회 실행] Customers에 안내공유토큰 열 추가(멱등). setupCustomers 재실행 없이 안전하게 열만 append.
function addGuideTokenColumn() { _requireAdmin();
  var sheet = getCustomersSheet();
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
  if (headers.indexOf('안내공유토큰') !== -1) return '안내공유토큰 열 이미 있음';
  sheet.getRange(1, sheet.getLastColumn() + 1).setValue('안내공유토큰');
  return '안내공유토큰 열 추가됨';
}

// ==============================================================================
// [GUEST_PHOTO_IN 2026-08-17 사용자 지시] 하객 사진을 **우리 페이지에서 바로 받는다**
//   사용자 원문: "오프라인 청첩장 하객안내 페이지에서 사진올리기 누르면 자동으로 구글 드라이브에
//   업로드되는 시스템말이야" · "문제없이 꼼꼼하게 구현해보자"
//
//   ■ 왜 외부 서비스를 안 쓰나 (3라운드 리서치를 뒤집는 것이 아니라 넘어서는 것)
//     외부 후보는 전부 대가가 있었다 — 카톡 1:1(방이 하객 수만큼 쪼개짐) · 드롭박스(하객에게
//     이름·이메일 강제 + 부부에게 알림 폭탄) · 스냅웨딩(개업 5개월 업체 서버에 3개월 보관) ·
//     WedUploader(무료·부부 드라이브 직송이지만 화면이 영어라 낯설다).
//     ★우리는 이미 하객 페이지(guide.html)와 토큰(안내공유토큰)과 드라이브 접근(DriveApp)을
//       전부 갖고 있다 — 남의 투입구를 빌릴 이유가 없었다. 여기서 받으면 화면이 한국어이고
//       우리 디자인이고, 하객은 사이트를 떠나지 않는다.
//
//   ■ 어디에 쌓나 — **스튜디오 드라이브**(부부 드라이브 아님)
//     부부 드라이브에 직접 넣으려면 부부 구글 로그인 + 구글 앱 심사 + 우리가 부부 계정 접근권을
//     보관해야 한다. 털리면 부부 드라이브가 통째로 노출되는 책임이라 값이 너무 비싸다.
//     ★대신 우리 드라이브에 받고 부부에게는 폴더 링크를 드린다. 결과물 전달(원본폴더ID)이
//       이미 우리 드라이브라 자리가 같고, 관리자 화면에서 '잘 들어왔나'를 우리가 볼 수 있다.
//     ★[PHOTOSHARE_DIRECT] 와의 관계: 그때 사용자가 거부한 것은 **우리가 받아서 손으로 옮겨 주는
//       심부름**이었다. 이건 사람 손이 없는 자동 경로라 취지에 어긋나지 않고, 사용자가 이 시스템을
//       직접 지시했다. 되돌리지 말 것.
//
//   ■ 안전 장치 (전부 이유가 있다)
//     · 토큰 게이트 — 안내공유토큰이 있어야만 받는다. 아무나 우리 드라이브에 못 쓴다.
//     · 만료 — 안내 페이지가 예식+30일에 닫히는 것과 **같은 기준**(_guideExpired)으로 막는다.
//       화면은 닫혔는데 업로드 구멍만 열려 있는 상태가 생기지 않게.
//     · 형식·크기 — 사진·영상만 · 1개 20MB. base64 는 원본의 4/3 이라 doPost 한도 안쪽이다.
//     · 총량 — 한 예식 400장·4GB. 오작동으로 같은 파일이 폭주해도 우리 드라이브가 안 터진다.
//     · 잠금 — **폴더 만들 때와 숫자 셀 때만** 짧게 건다. 파일 쓰기(느린 구간)는 잠금 밖이라
//       하객 여럿이 동시에 올려도 서로 기다리지 않는다. 잠그고 파일까지 쓰면 줄이 밀려 당일 실패한다.
//     · 열 가드 — 컬럼이 없으면 **저장을 거부한다.** writeCell 은 헤더 없는 컬럼을 조용히 건너뛰므로
//       (addProdTrackColumns 주석의 그 사고와 같은 형태) 열 없이 받으면 사진이 소리 없이 사라진다.
//
//   ■ 하객은 아무것도 안 남긴다 — 이름·연락처를 묻지 않는다(개인정보 최소). 목록도 안 보여준다
//     (하객끼리 서로의 사진이 보이면 안 된다는 조건이 이 기능의 출발점이었다).
// ==============================================================================
var GP_ROOT_FOLDER  = 'ME_하객사진';   // 스튜디오 드라이브 최상위 보관함(없으면 자동 생성)
var GP_MAX_FILE_MB  = 20;              // 파일 1개 원본 최대 — 폰 사진 8MB·짧은 영상까지 커버
var GP_MAX_FILES    = 400;             // 한 예식 총 장수 상한(남용·폭주 차단)
var GP_MAX_TOTAL_MB = 4000;            // 한 예식 총 용량 상한
var GP_KEEP_DAYS    = 180;             // 예식 후 보관일수 — 결과물 인도 6개월(계약서 12조3)과 같은 기준

function _gpRootFolder() { _gsr_();
  var it = DriveApp.getFoldersByName(GP_ROOT_FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(GP_ROOT_FOLDER);
}

// 파일명 — 하객 폰이 준 이름을 그대로 믿지 않는다(경로·제어문자 제거). 앞에 시각을 붙여 같은 이름끼리 안 덮이게.
function _gpSafeName(raw, mime) { _gsr_();
  var s = String(raw || '').replace(/[\\\/:*?"<>|]/g, '').replace(/[\x00-\x1f]/g, '').replace(/^\.+/, '').trim().slice(0, 80);
  if (!s) s = 'photo';
  if (s.indexOf('.') < 0) s += '.' + (String(mime || '').split('/')[1] || 'jpg').replace(/[^a-z0-9]/gi, '');
  return Utilities.formatDate(new Date(), 'Asia/Seoul', 'MMdd-HHmmss') + '_' + s;
}

// 이 부부의 하객사진 폴더 — 없으면 만들고 열에 기록. ★호출자가 잠근 상태에서 부를 것(폴더 중복 생성 방지).
function _gpFolderFor(cust, sheet, colOf) { _gsr_();
  if (!colOf['하객사진폴더ID']) return '';
  var fid = String(cust.get('하객사진폴더ID') || '').trim();
  if (fid) { try { DriveApp.getFolderById(fid); return fid; } catch (e) { fid = ''; } }   // 지워졌으면 새로 만든다
  var name = (String(cust.get('개인코드') || '').trim() || 'unknown') + '_' + (_ymdOf(cust.get('예식일')) || 'nodate');
  fid = _gpRootFolder().createFolder(name).getId();
  touchCustomer(sheet, colOf, cust.num, { '하객사진폴더ID': fid });
  return fid;
}

/* ★★[RITUAL_FILE 2026-09-27 사장님 «파일을 여기서 첨부하는 식으로 가능해? 어찌 됐든 우리한테 전달해야 하는 거잖아»]
   식순 빌더 ② 에서 두 분 목소리 녹음(하객 맞이 넷 g0~g3 · 입장 인사 entry)을 바로 올린다. 종전엔 «카톡 · 메일로 보내 주세요»만 있었다(UPLOAD_HONEST).
   · 로그인 토큰(resolveSession) — 마이페이지 안에서 연 빌더만 올린다(그냥 연 미리보기는 보낼 사람을 모른다)
   · 소리 파일만(audio/* · 휴대폰 녹음이 video/mp4 로 오는 기종이 있어 그것도) · 한 개 20MB(GP_MAX_FILE_MB)
   · 저장 = 드라이브 «ME_예식준비파일/<개인코드>» 폴더. 폴더 ID 는 스크립트 속성 RF_<코드> — 시트 열을 늘리지 않는다(스키마 변경 없음)
   · 도착하면 관리자 메일 한 줄(폴더 주소) · 같은 자리에 다시 올리면 새 파일이 하나 더 생긴다(지우지 않는다 · 앞 것은 폴더에 남는다)
   · ★영상(식전 영상 3분)은 여기로 받지 않는다 — GAS 한 번 요청 한도(약 50MB)를 넘는다. 그 자리는 링크 그대로 */
/* ★★[VOICE_UP_FROM 2026-09-28 코워크 0928 3-3 · 사장님 설계 확정] 두 분 목소리를 서버에 모으는 일(직접 녹음 · 파일 올리기 · AI)은 처리방침 시행일부터 — 스냅 참고 사진(SNAP_V2.from)과 같은 결.
   from = 처리방침 «두 분 목소리» 항목 시행일. 공고 전에는 먼 날짜로 닫아 둔다(사장님이 공고하면 그 날짜로 이 한 줄만 고친다).
   문이 닫혀 있으면 고객 예식은 종전 방식(대본 복사 · 카톡 · 메일로 보내기) · 서버도 올리기를 받지 않는다.
   ★스튜디오 시험 예식은 문과 상관없이 연다 — 스크립트 속성 VOICE_STUDIO_CODES 에 개인코드를 쉼표로(사장님 시험 예식).
   AI 스위치(VOICE_CLONE · PRACTICE_READ)도 off · studio · on 세 단계 — studio 면 이 시험 예식에서만 보인다(_vcCfg). */
var VOICE_UP = { from: '2026-10-08' };   // ★[VOICE_OPEN_1008 2026-10-08 사장님 «전체로 오픈해»] 처리방침 개정 공고 · 시행 10/8(privacy.html 두 분 목소리 항목 · AI 목소리 생성 위탁) — 같은 날 연다. 2099 로 되돌리지 말 것
function _voiceStudio(code) { _gsr_(); var v = String(PropertiesService.getScriptProperties().getProperty('VOICE_STUDIO_CODES') || ''); return !!code && v.split(/[\s,]+/).filter(Boolean).indexOf(String(code)) > -1; }
function _voiceUpLive(code) { _gsr_();
  // [VOICE_UP_FROM] 날짜 문 — 시행일부터 · 시험 예식은 늘 열림
  // [VOICE_OPEN_1008] 2026-10-08 전체 오픈 — 날짜 셋(VOICE_UP.from · privacy.html 개정 시행일자 · «AI 목소리 생성» 위탁 줄 «부터»)은 scripts/audit/voice-open.mjs 가 맞춘다
  return (typeof _kstYmd === 'function' && String(_kstYmd(new Date())) >= VOICE_UP.from) || _voiceStudio(code);
}
function _voicePub(code) { _gsr_();
  // [VC_PURGE_TRUE] aiGone 은 모두 지운 뒤에만 · aiPend = 아직 지우는 중
  // [VOICE_UP_FROM] 화면으로 · [RF_STUDIO_UP] sup = 스튜디오가 대신 올린 파일(자리 → {id,name,at}) · [VOICE_KEEP] gone = 파일을 지운 날 · aiGone = AI 목소리 · 읽은 녹음을 지운 날(AI 를 만든 예식만)
  var c = _vcCfg_(code); return { up: _voiceUpLive(code), studio: _voiceStudio(code), clone: !!(c.clone && c.key), read: !!(c.tts && c.key), sup: _rfStudioUps(code), gone: PropertiesService.getScriptProperties().getProperty('RFGONE_' + code) || '', aiGone: (function () { var v = _vcSt(code); return v.purged && !v.purgePend && ((v.groom && v.groom.made) || (v.bride && v.bride.made)) ? String(v.purged).slice(0, 10) : ''; })(), aiPend: (function () { var v = _vcSt(code); return !!(v.purgePend && ((v.groom && v.groom.made) || (v.bride && v.bride.made))); })(), keepDays: +(PropertiesService.getScriptProperties().getProperty('RITUAL_FILE_PURGE_DAYS') || 30) || 30 };
}
var RF_ROOT_FOLDER = 'ME_예식준비파일';
/* ★[MR_KEY_1129 2026-11-29 대표님 «원곡 그대로 · 가사 빼고 · 잔잔하게»] 소리 파일 열쇠(곡 · 반주) — RF_KEYS 에 있지만 두 분 목소리가 아니다.
   AI 목소리 만들기(handleVoiceClone make)는 이 열쇠를 받지 않는다 · D-3 확인 · 모델 지우기는 _vcVoiceKeys_ 가 정한 목소리 열쇠만 본다(여기 둘은 애초에 안 든다)
   RF_SONG_KEYS 는 RF_KEYS 와 같은 줄에 둔다 — 목소리 검사(vc-*-sim)가 그 한 줄만 떠 가서 따로 두면 make 가 없는 이름을 만난다 */
var RF_KEYS = { g0: '하객 입장 때', g1: '시작 10분 전', g2: '시작 5분 전', g3: '시작 1분 전', entry: '입장 인사', pv: '식전 영상 소개', mu: '입장 음악', mumr: '입장 반주' }, RF_SONG_KEYS = { mu: 1, mumr: 1 };   // [MR_KEY_1129 2026-11-29] mumr = 두 분이 올린 곡으로 «가사 빼고»를 고르면 빌더가 만든 반주 구간(WAV) · 못 만든 기기는 스튜디오가 PC 로 만들어 관리자 올리기 · 같은 폴더 · 같은 30일 파기   // [ENTRY_SONG_UP 2026-10-12] mu = 두 분이 고른 입장 곡 원본(초안 S.mu.fid · 당일 콘솔이 미리 받는다)   // [PV_INTRO 2026-10-02] pv = 두 분이 쓴 식전 영상 소개글(AI 두 분 목소리)
/* ★★[PREP_HUB_1123 2026-11-23 사장님 결정 «준비할 것»] 마이페이지 «준비할 것»에서 두 분이 스튜디오로 보내는 파일 — 두 분 목소리와 같은 폴더(RF_<코드>) · 같은 길(action 'ritualFile').
   목소리 열쇠(RF_KEYS)와 따로 둔다 — AI 목소리 만들기 · 당일 콘솔 목소리 줄 · D-3 확인 알림이 이 열쇠를 목소리로 읽지 않게.
   ★화면 assets/send-list.js 의 PREP_KEYS 와 같은 열쇠 · 같은 이름(scripts/audit/send-list-sync.mjs ④ 가 잰다) */
var RF_PREP = { mr: '축가 반주', fx: '준비한 순서 파일', bl: '덕담 원고', sp: '축사 원고' };
var RF_PREP_TXT = /^(text\/plain|application\/pdf|image\/(jpeg|png|webp|heic|heif)|application\/(msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document|x-hwp|haansofthwp|vnd\.hancom\.hwp|vnd\.hancom\.hwpx))$/;
var RF_PREP_MIME = { mr: /^(audio\/[a-z0-9.+-]+|video\/mp4)$/, fx: /^(audio\/[a-z0-9.+-]+|video\/(mp4|quicktime)|image\/(jpeg|png|webp|heic|heif)|application\/pdf|application\/vnd\.(ms-powerpoint|openxmlformats-officedocument\.presentationml\.presentation))$/, bl: RF_PREP_TXT, sp: RF_PREP_TXT };
var RF_PREP_HOUR_MAX = 40;   // 한 예식 한 시간 올리기 상한(시각 칸 · [HOUR_BUCKET_1107]) — 밖에서 누를 수 있는 동작 [B19_LOCK]
/* 받은 파일 기록 — 스크립트 속성 RFPREP_<코드> = {열쇠: {id, name, at, kb, t(곡 · 무엇), w(부르는 분), st}} · 시트 열을 늘리지 않는다(RFSTUDIO_ · RFOK_ 와 같은 꼴)
   st = 스튜디오가 매기는 상태(trim 다듬는 중 · ready 당일 준비 완료) — 관리 화면 단추는 다음 단계 · 지금은 두 분 화면이 읽기만 한다. 새로 올리면 st 는 비운다 */
function _rfPrepGet(code) { _gsr_();
  // [PREP_HUB_1123] 지운 예식(RFGONE)은 빈 기록
  var p = PropertiesService.getScriptProperties(); if (p.getProperty('RFGONE_' + code)) return {};
  try { return JSON.parse(p.getProperty('RFPREP_' + code) || '{}') || {}; } catch (e) { return {}; }
}
function _rfPrepPub(code) { _gsr_();
  // [PREP_HUB_1123] 두 분 화면(production.prepFiles) — 두 분이 올린 것만 · 폴더 주소는 보내지 않는다
  var m = _rfPrepGet(String(code || '')), out = {};
  Object.keys(RF_PREP).forEach(function (k) { var v = m[k]; if (v && v.id) out[k] = { id: String(v.id), name: String(v.name || '').slice(0, 80), at: String(v.at || ''), kb: +v.kb || 0, t: String(v.t || '').slice(0, 40), w: String(v.w || '').slice(0, 40), st: (v.st === 'trim' || v.st === 'ready') ? v.st : '' }; });
  return out;
}
function _rfPrepPut(code, row, key, body) { _gsr_();
  // [PREP_HUB_1123] 예식 전날까지 받는다(마감이 지나도) · 예식 날부터는 닫는다 · 열쇠마다 받는 파일 꼴
  var wy = (typeof _ymdOf === 'function') ? _ymdOf(row.get('예식일')) : '', today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  if (wy && today >= wy) return { ok: false, ecode: 'U0', error: '예식 전날까지 올릴 수 있어요.' };
  var mime = String(body.mime || '').trim().toLowerCase();
  if (!RF_PREP_MIME[key].test(mime)) return { ok: false, ecode: 'U0', error: '이 칸에는 올릴 수 없는 파일이에요.' };
  var b64 = String(body.data || '').replace(/^data:[^,]*,/, '').replace(/\s+/g, '');
  if (!b64) return { ok: false, error: '파일이 비어 있어요.' };
  var bytes = Math.floor(b64.length * 3 / 4);
  if (bytes > GP_MAX_FILE_MB * 1048576) return { ok: false, error: '한 개에 ' + GP_MAX_FILE_MB + 'MB 까지 올릴 수 있어요.' };
  try { var ck = CacheService.getScriptCache(), qk = _hourKey_('RFPQ_' + code), n = +(ck.get(qk) || 0); if (n >= RF_PREP_HOUR_MAX) return { ok: false, ecode: 'U1', error: '잠시 뒤 다시 눌러 주세요.' }; ck.put(qk, String(n + 1), 3600); } catch (e) {}
  var clip = function (v) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40); };
  var f, folder;
  try { folder = _rfFolderFor(code); f = folder.createFile(Utilities.newBlob(Utilities.base64Decode(b64), mime, RF_PREP[key] + ' · ' + _gpSafeName(body.name, mime))); }
  catch (e) { return { ok: false, ecode: 'U4', _why: 'drive ' + String(e && e.message || e).slice(0, 180), error: '파일을 저장하지 못했어요. 다시 눌러 주세요.' }; }
  var at = fmtKST(new Date()), lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch (e) { lock = null; }
  try { var props = PropertiesService.getScriptProperties(), m = _rfPrepGet(code); m[key] = { id: f.getId(), name: String(body.name || '').slice(0, 80), at: at, kb: Math.round(bytes / 1024), t: clip(body.t), w: clip(body.w) }; props.setProperty('RFPREP_' + code, JSON.stringify(m)); }
  finally { if (lock) { try { lock.releaseLock(); } catch (e) {} } }
  try { _rfMailQueue(code, RF_PREP[key] + ' · ' + f.getName() + ' · ' + Math.round(bytes / 1024) + 'KB', folder.getUrl()); } catch (e) {}
  return { ok: true, key: key, id: f.getId(), name: String(body.name || '').slice(0, 80), at: at, prep: _rfPrepPub(code) };
}
function _rfPrepForget(code, id) { _gsr_();
  // [PREP_HUB_1123] 지운 파일이 기록의 지금 파일이면 기록에서도 뺀다
  if (!id) return; var props = PropertiesService.getScriptProperties(), m = _rfPrepGet(code), hit = false;
  Object.keys(m).forEach(function (k) { if (m[k] && String(m[k].id) === String(id)) { delete m[k]; hit = true; } });
  if (hit) props.setProperty('RFPREP_' + code, JSON.stringify(m));
}
function _rfFolderFor(code) { _gsr_();
  var props = PropertiesService.getScriptProperties(), pk = 'RF_' + code, fid = props.getProperty(pk);
  if (fid) { try { return DriveApp.getFolderById(fid); } catch (e) { fid = ''; } }
  var it = DriveApp.getFoldersByName(RF_ROOT_FOLDER), root = it.hasNext() ? it.next() : DriveApp.createFolder(RF_ROOT_FOLDER);
  var sub = root.getFoldersByName(code), f = sub.hasNext() ? sub.next() : root.createFolder(code);
  props.setProperty(pk, f.getId());
  return f;
}
/* [RF_MAIL_THROTTLE] 코드마다 30분에 한 통 — 줄에 넣고, 30분 지났으면 줄 전체를 한 통으로 보낸다 */
function _rfMailQueue(code, line, url) { _gsr_();
  /* [RF_MAIL_THROTTLE] */
  var props = PropertiesService.getScriptProperties(), qk = 'RFQ_' + code, q = []; try { q = JSON.parse(props.getProperty(qk) || '[]'); } catch (e) { q = []; }
  if (line) q.push({ t: fmtKST(new Date()), l: line, u: url || '' });
  var last = +(props.getProperty('RFM_' + code) || 0), now = Date.now();
  if (q.length && now - last >= 30 * 60 * 1000) {
    if (typeof _nfAdminLineEmail === 'function') _nfAdminLineEmail('예식 준비 파일 도착 · ' + code + ' · ' + q.length + '개 · ' + q.map(function (x) { return x.t + ' ' + x.l; }).join(' / ') + ' · 폴더 ' + (q[q.length - 1].u || ''));
    props.setProperty('RFM_' + code, String(now)); props.deleteProperty(qk); return true;
  }
  props.setProperty(qk, JSON.stringify(q.slice(-30))); return false;
}
/* [RF_MAIL_THROTTLE] 남은 줄 비우기 — 매일(purgeVoiceClones 첫 줄) · 30분 지난 코드만 */
function _rfMailFlush() { _gsr_();
  /* [RF_MAIL_THROTTLE] */
  var all = PropertiesService.getScriptProperties().getProperties(), n = 0;
  Object.keys(all).forEach(function (k) { if (/^RFQ_/.test(k)) { try { if (_rfMailQueue(k.slice(4), '', '')) n++; } catch (e) {} } });
  return n;
}
function handleRitualFile(body) { _gsr_();
  body = body || {};   // [RITUAL_FILE]
  if (String(body.key || '').trim() === 'rec') return _recPut_(body);   // ★[REC_PUT_1013] 추천 곡 파일(곡 · 짧은 판 · 목록)은 로그인 대신 «내용 지문(SHA-256)»으로 받는다 — 아래 _recPut_
  var s = resolveSession(String(body.token || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  if (RF_PREP[String(body.key || '').trim()]) return _rfPrepPut(code, s.row, String(body.key).trim(), body);   // ★[PREP_HUB_1123] «준비할 것» 파일(축가 반주 · 준비한 순서 · 덕담 · 축사 원고)은 목소리 문(VOICE_UP)과 상관없이 · 예식 전날까지
  if (!_voiceUpLive(code)) return { ok: false, closed: true, error: '두 분 목소리 올리기는 아직 준비 중이에요 · 카톡이나 메일로 보내 주세요.' };   // [VOICE_UP_FROM] 문이 닫혀 있으면 받지 않는다
  var key = String(body.key || '').trim();   // [PV_INTRO 2026-10-02] pv(식전 영상 소개)도 받는다 — RF_KEYS 에 넣었다
  // [ENTRY_SONG_UP 2026-10-12] mu(입장 음악 · 두 분이 고른 곡 원본 MP3 · M4A)도 같은 길 — 크기 한도(GP_MAX_FILE_MB)는 같다 · 화면이 넘는 파일은 보내지 않는다
  // [MR_KEY_1129] mumr(입장 반주 · «가사 빼고»로 빌더가 만든 반주 구간 WAV 16비트 스테레오 · 60초 약 11MB)도 같은 길 · 같은 한도 20MB · 같은 폴더 · 이름 «입장 반주 · …» — 파기는 폴더째(70_journey _pgVoiceFiles_)
  if (!RF_KEYS[key]) return { ok: false, error: '어느 자리의 녹음인지 알 수 없어요.' };
  var mime = String(body.mime || '').trim().toLowerCase();
  if (!/^audio\/[a-z0-9.+-]+$/.test(mime) && mime !== 'video/mp4' && mime !== 'video/quicktime') return { ok: false, error: '녹음 파일(소리)만 올릴 수 있어요.' };
  var b64 = String(body.data || '').replace(/^data:[^,]*,/, '').replace(/\s+/g, '');
  if (!b64) return { ok: false, error: '파일이 비어 있어요.' };
  var bytes = Math.floor(b64.length * 3 / 4);
  if (bytes > GP_MAX_FILE_MB * 1048576) return { ok: false, error: '한 개에 ' + GP_MAX_FILE_MB + 'MB 까지 올릴 수 있어요.' };
  var f, folder;
  try {
    folder = _rfFolderFor(code);
    var nm = RF_KEYS[key] + ' · ' + _gpSafeName(body.name, mime);
    f = folder.createFile(Utilities.newBlob(Utilities.base64Decode(b64), mime, nm));
  } catch (e) {   // [ERR_CODE_GAS] 요청은 서버에 왔다 — 드라이브(용량 · 권한 · 폴더) 실패를 연결 탓으로 말하지 않는다
    return { ok: false, ecode: 'U4', _why: 'drive ' + String(e && e.message || e).slice(0, 180), error: '파일을 저장하지 못했어요. 다시 눌러 주세요.' };
  }
  /* ★★[RF_MAIL_AI · RF_MAIL_THROTTLE 2026-10-04 사장님 «1분에 7통»] AI 가 만든 줄 파일에는 «예식 준비 파일 도착» 메일을 보내지 않는다 —
     AI 줄은 서버가 방금 만든 것이다(make 가 VCMK_<코드>_<자리> 를 30분 남긴다 · 화면도 src:'ai' 를 실어 보낸다 — 둘 중 하나면 AI).
     두 분이 직접 올린 파일은 코드마다 30분에 한 통 — 그 사이 올린 것은 줄(RFQ_<코드>)에 모아 다음 메일에 함께 · 남은 줄은 다음 업로드나 매일(purgeVoiceClones) 비운다.
     하루 메일 한도(Gmail)를 이 알림이 먹고 있었다 */
  var _ai = String(body.src || '') === 'ai';
  try { var _ck = CacheService.getScriptCache(), _ckey = 'VCMK_' + code + '_' + key; if (_ck.get(_ckey) === '1') { _ai = true; _ck.remove(_ckey); } } catch (e) {}
  if (!_ai) { try { _rfMailQueue(code, RF_KEYS[key] + ' · ' + f.getName() + ' · ' + Math.round(bytes / 1024) + 'KB', folder.getUrl()); } catch (e) {} }
  return { ok: true, key: key, id: f.getId(), name: String(body.name || '').slice(0, 80), at: fmtKST(new Date()) };
}

/* ★[REC_UPLOAD 2026-09-27 코워크 «두 분 목소리 · 직접 녹음과 파일 올리기» · 사장님 «녹음 파일을 올리면 그 부분에서 자동 재생까지»]
   올린 녹음을 두 분 계정으로만 다시 받아 온다 — 드라이브 공개 주소를 만들지 않는다(파일 공유 설정은 그대로 «나만»).
   ① 로그인 토큰 → 개인코드 ② 그 코드 폴더(RF_<코드>) 안의 파일만 · 다른 폴더의 id 를 넣어도 «없는 파일» ③ 20MB 까지 base64 로 돌려준다 */
function _rfFileIn(code, id) { _gsr_();
  if (!id || !/^[A-Za-z0-9_-]{10,}$/.test(id)) return null;
  var folder = _rfFolderFor(code), f;
  try { f = DriveApp.getFileById(id); } catch (e) { return null; }
  var ps = f.getParents(), ok = false; while (ps.hasNext()) { if (ps.next().getId() === folder.getId()) { ok = true; break; } }
  return ok && !f.isTrashed() ? f : null;
}
/* ★[AI_DL_OFF_1204 J-1129-234 · CEO 11/30 22:26] AI로 만든 소리(두 분 목소리 복제 · 타입캐스트)인가 — 저장된 식순 초안의 그 자리(S.up)가 src 'ai' 이거나 파일 이름이 «… · AI.확장자»(식순 화면이 AI 소리를 «AI»로 올린다) */
function _rfIsAiFile_(row, f) {
  try { if (/ · AI\.[a-z0-9]+$/i.test(String(f.getName() || ''))) return true;
    var d = _prodAssemble(function (h) { return row.get(h); }), rd = d && d.ritualDraft, up = (rd && rd.S && rd.S.up) || {}, id = f.getId();
    for (var k in up) { if (up.hasOwnProperty(k) && up[k] && typeof up[k] === 'object' && up[k].id === id && up[k].src === 'ai') return true; }
  } catch (e) {}
  return false;
}
function handleRitualFileGet(body) { _gsr_();
  body = body || {};   // [REC_UPLOAD]
  var s = resolveSession(String(body.token || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim(); if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  // [REC_SONG_1012 2026-10-12] key 'rec' = 입장 «추천 곡» — 두 분 폴더가 아니라 드라이브 ME_추천곡 폴더에서(로그인한 두 분만 · id 'list' = 곡 목록 · 그 밖 = 곡 키)
  if (String(body.key || '') === 'rec') { try { return _recGet_(code, body.id, false); } catch (e) { return { ok: false, ecode: 'L4', _why: 'drive ' + String(e && e.message || e).slice(0, 180), error: '곡을 불러오지 못했어요. 다시 눌러 주세요.' }; } }
  // ★[BGM_PREVIEW_1024 2026-10-24] key 'bed' = 구간 음악(화촉 · 감사 인사 · 축배 …) — 드라이브 ME_구간곡 폴더에서(로그인한 두 분만 · id 'list' = 있는 곡 번호 · 곡 번호 = 그 곡 앞부분)
  if (String(body.key || '') === 'bed') { try { return _bedGet_(code, body.id); } catch (e) { return { ok: false, ecode: 'L4', _why: 'drive ' + String(e && e.message || e).slice(0, 180), error: '곡을 불러오지 못했어요. 다시 눌러 주세요.' }; } }
  try {   // [ERR_CODE_GAS] 드라이브 실패는 L4 로(종전엔 doPost 의 일반 문구)
    var f = _rfFileIn(code, String(body.id || '').trim());
    if (!f) return { ok: false, error: '파일을 찾을 수 없어요.' };
    if (body.dl && _rfIsAiFile_(s.row, f)) return { ok: false, ecode: 'L0', error: 'AI로 만든 소리는 내려받을 수 없어요 · 마이페이지에서 들어 주세요.' };   // [AI_DL_OFF_1204] 내려받기 길(api/voice-file.js dl)만 막는다 · 식순 화면 듣기는 그대로
    var b = f.getBlob(); if (b.getBytes().length > GP_MAX_FILE_MB * 1048576) return { ok: false, error: '파일이 너무 커요.' };
    return { ok: true, key: String(body.key || ''), id: f.getId(), mime: b.getContentType() || 'audio/wav', data: Utilities.base64Encode(b.getBytes()) };
  } catch (e) { return { ok: false, ecode: 'L4', _why: 'drive ' + String(e && e.message || e).slice(0, 180), error: '파일을 불러오지 못했어요. 다시 눌러 주세요.' }; }
}
/* ★★[REC_SONG_1012 2026-10-12 사장님 «추천대로»(추천 곡 1번 · 드라이브에 곡을 두고 로그인한 고객에게만)] 입장 음악 «추천 곡»
   곡 파일과 곡 목록(songs.json · 제목 · 가수 · 크게 올라오는 자리 · 사진 · 줄마다 시각이 붙은 가사)은 사이트 저장소가 아니라 드라이브 «ME_추천곡» 폴더에 둔다 —
   ★파일은 서버가 직접 받는다(아래 REC_PUT_1013 · 10/13 사장님 «드라이브 너가 저장 따로 해») — 사장님이 폴더를 올리지 않는다 · 공개 주소를 만들지 않고 로그인한 두 분(handleRitualFileGet key 'rec')과 당일 콘솔(adminRitualFileGet 'rec:<키>')에게만 base64 로 건넨다.
   · 폴더는 이름으로 찾되 songs.json 이 든 것만(여러 개면 목록이 가장 새것) · 찾은 id 는 REC_FID 에 적어 둔다 — 폴더를 지우고 다시 올려도 다음 요청이 다시 찾는다
   · 곡 목록은 10분 캐시(REC_MF) — 목록을 고친 뒤 10분 안에는 옛 목록이 나갈 수 있다
   · 두 분 쪽 곡 받기는 한 예식에 한 시간 REC_HOUR_MAX(200)번까지(시각 칸 · HOUR_BUCKET_1107)(넘으면 L1 «잠시 뒤») — 미리 듣기마다 곡 하나를 받는다 · 콘솔은 상한 없음 */
var REC_ROOT_FOLDER = 'ME_추천곡', REC_MANIFEST = 'songs.json', REC_HOUR_MAX = 200, REC_SUF = { p: 'pf', ai: 'af', soft: 'sf' };   // [REC_MR_1129] 받기 id 꼬리 → 목록 칸(짧은 판 pf · 가사 빼고 af · 잔잔하게 sf)   // [HOUR_BUCKET_1107] 60 → 200 · 셈은 시각 칸(_hourKey_)
function _recFolder_() {
  var props = PropertiesService.getScriptProperties(), fid = props.getProperty('REC_FID');
  if (fid) { try { var f0 = DriveApp.getFolderById(fid); if (!f0.isTrashed() && f0.getFilesByName(REC_MANIFEST).hasNext()) return f0; } catch (e) {} }
  var it = DriveApp.getFoldersByName(REC_ROOT_FOLDER), best = null, bt = -1;
  while (it.hasNext()) { var f = it.next(); try { if (f.isTrashed()) continue; var mi = f.getFilesByName(REC_MANIFEST); if (!mi.hasNext()) continue; var t = mi.next().getLastUpdated().getTime(); if (t > bt) { best = f; bt = t; } } catch (e) {} }
  if (best) { try { props.setProperty('REC_FID', best.getId()); } catch (e) {} }
  return best;
}
function _recManifest_() {
  var ck = null; try { ck = CacheService.getScriptCache(); var c = ck.get('REC_MF'); if (c) return JSON.parse(c); } catch (e) {}
  var fo = _recFolder_(); if (!fo) return null;
  var mi = fo.getFilesByName(REC_MANIFEST); if (!mi.hasNext()) return null;
  var m = JSON.parse(mi.next().getBlob().getDataAsString('UTF-8')), raw = (m && Array.isArray(m.songs)) ? m.songs : (Array.isArray(m) ? m : []);
  var songs = raw.filter(function (x) { return x && /^[A-Za-z0-9_-]{1,16}$/.test(String(x.k || '')) && +x.hook > 0; });
  var out = { v: (m && m.v) || 1, songs: songs };
  try { var js = JSON.stringify(out); if (ck && js.length < 95000) ck.put('REC_MF', js, 600); } catch (e) {}
  return out;
}
function _recSongFile_(k) {
  /* ★★[REC_CLIP_1013 2026-10-13 사장님 «기다림 완전 짧게 · 없으면 더 좋고»] '<곡 키>-p' = 미리 듣기용 짧은 판(목록 pf · 문 열림 앞뒤만 · 원곡 프레임 그대로 자른 것)
     식순 화면은 이것을 받는다(곡 전체의 37~67%) · 당일 콘솔(adminRitualFileGet 'rec:<키>')은 종전대로 곡 전체 · 목록에 pf 가 없으면(옛 목록) 찾지 않는다(L3 → 화면이 곡 전체로) */
  /* ★[REC_MR_1129 2026-11-29 대표님 «추천 곡은 반주를 통째로 미리»] '<곡 키>-ai' = «가사 빼고» 반주(목록 af · MDX-Net 스테레오) · '<곡 키>-soft' = «잔잔하게» 반주(목록 sf · 가운데 지우기 모노)
     원곡과 같은 길이 · 같은 시각(문서 저장소 make_mr.py 가 0 샘플로 맞춘다) — 콘솔 · 빌더가 원곡과 같은 자리로 자른다 · 목록에 af · sf 가 없으면(옛 목록) L3 */
  var mt = /^(.+)-(p|ai|soft)$/.exec(k), kk = mt ? mt[1] : k, fld = mt ? REC_SUF[mt[2]] : '';
  var m = _recManifest_(), s = null; if (!m) return null;
  m.songs.forEach(function (x) { if (String(x.k) === kk) s = x; }); if (!s) return null;
  var nm = fld ? String(s[fld] || '') : String(s.file || (kk + '.mp3')); if (!nm) return null;
  var fo = _recFolder_(); if (!fo) return null;
  var it = fo.getFilesByName(nm.replace(/^.*[\\/]/, ''));
  while (it.hasNext()) { var f = it.next(); if (!f.isTrashed()) return f; }
  return null;
}
function _recGet_(code, id, admin) {
  id = String(id || '').trim();
  if (id === 'list') { var m = _recManifest_(); if (!m || !m.songs.length) return { ok: false, ecode: 'L3', error: '추천 곡을 아직 준비하지 못했어요.' }; return { ok: true, key: 'rec', id: 'list', songs: m.songs }; }
  if (!/^[A-Za-z0-9_-]{1,16}$/.test(id)) return { ok: false, error: '곡을 찾을 수 없어요.' };
  if (!admin) { try { var ck = CacheService.getScriptCache(), qk = _hourKey_('RECQ_' + code), n = +(ck.get(qk) || 0);   /* [HOUR_BUCKET_1107] */ if (n >= REC_HOUR_MAX) return { ok: false, ecode: 'L1', error: '잠시 뒤 다시 눌러 주세요.' }; ck.put(qk, String(n + 1), 3600); } catch (e) {} }
  var f = _recSongFile_(id); if (!f) return { ok: false, ecode: 'L3', error: '곡 파일을 찾을 수 없어요.' };
  var b = f.getBlob(), by = b.getBytes(); if (by.length > GP_MAX_FILE_MB * 1048576) return { ok: false, error: '파일이 너무 커요.' };
  return { ok: true, key: 'rec', id: id, mime: b.getContentType() || 'audio/mpeg', data: Utilities.base64Encode(by) };
}
/* ★★[BGM_PREVIEW_1024 2026-10-24 사장님 «고객이 진행하면서 나레이션과 함께 들어볼 수 있게 해야 할 거 아니야» · «우리가 리스트를 만들면 그 안에서 고객이 선택» · «고객이 고름»] 구간 음악 미리 듣기
   곡 파일은 사이트 저장소가 아니라 드라이브 «ME_구간곡» 폴더 — 사장님이 그 폴더에 MP3 를 올린다. 파일 이름은 곡 번호로 시작한다(예: B05_인생의회전목마.mp3 · 번호 = assets/bgm-picks.js 의 f).
   ★[BGM_FIX_1030 2026-10-30] 번호 = 곡마다 하나(B01 ~ B27 · 새 곡 B28 …) — 한 파일이 여러 구간에서 쓰인다 · 옛 구간 번호(M2_1_…) 파일은 목록에 안 든다
   · id 'list' = 폴더에 있는 곡 번호들(10분 캐시 BED_LS · 파일을 올린 뒤 10분 안에는 옛 목록일 수 있다)
   · 곡 번호 = 그 곡의 앞부분(BED_CLIP_MB) — 앞의 ID3 태그(앨범 사진)는 건너뛴다 · 미리 듣기용 짧은 판을 따로 만들지 않는다 · MP3 가 아니면 곡 전체(20MB 까지)
   · 로그인한 두 분만(handleRitualFileGet) · 한 예식 한 시간 BED_HOUR_MAX(300)번까지(시각 칸)(넘으면 L1) · 당일 콘솔은 종전대로 그 기기에 넣은 파일(이 길을 쓰지 않는다) */
var BED_ROOT_FOLDER = 'ME_구간곡', BED_HOUR_MAX = 300, BED_CLIP_MB = 2.5, BED_K_RE = /^(B\d{2,3})(?=[_ .\-(]|$)/i;
function _bedFolder_() {
  var props = PropertiesService.getScriptProperties(), fid = props.getProperty('BED_FID');
  if (fid) { try { var f0 = DriveApp.getFolderById(fid); if (!f0.isTrashed()) return f0; } catch (e) {} }
  var it = DriveApp.getFoldersByName(BED_ROOT_FOLDER);
  while (it.hasNext()) { var f = it.next(); try { if (!f.isTrashed()) { try { props.setProperty('BED_FID', f.getId()); } catch (e) {} return f; } } catch (e) {} }
  return null;
}
function _bedFiles_() {   // 곡 번호(대문자) → 파일 id · 같은 번호가 둘이면 나중에 고친 것
  // [BGM_FIX_1030] 번호 = B01 꼴(BED_K_RE) · 캐시 이름을 바꿔 옛 번호 목록(10분)이 남지 않게
  var ck = null; try { ck = CacheService.getScriptCache(); var c = ck.get('BED_LS2'); if (c) return JSON.parse(c); } catch (e) {}
  var fo = _bedFolder_(), out = {}, at = {};
  if (fo) { var it = fo.getFiles();
    while (it.hasNext()) { var f = it.next(); try { if (f.isTrashed()) continue; var nm = String(f.getName() || ''), m = BED_K_RE.exec(nm); if (!m) continue;
      if (!/^audio\//.test(String(f.getMimeType() || '')) && !/\.(mp3|m4a|aac|wav|ogg)$/i.test(nm)) continue;
      var k = m[1].toUpperCase(), t = f.getLastUpdated().getTime(); if (!out[k] || t > at[k]) { out[k] = f.getId(); at[k] = t; } } catch (e) {} } }
  try { var js = JSON.stringify(out); if (ck && js.length < 95000) ck.put('BED_LS2', js, 600); } catch (e) {}
  return out;
}
function _bedClip_(by) {   // 앞 ID3v2 태그를 건너뛰고 앞부분만(MP3 는 프레임 단위라 잘라도 앞부분은 그대로 들린다)
  var s = 0, u = function (i) { return (by[i] + 256) % 256; };
  while (by.length > s + 10 && u(s) === 0x49 && u(s + 1) === 0x44 && u(s + 2) === 0x33) { var z = (u(s + 6) << 21) | (u(s + 7) << 14) | (u(s + 8) << 7) | u(s + 9); s += 10 + z + ((u(s + 5) & 0x10) ? 10 : 0); }
  if (s >= by.length) s = 0;
  return by.slice(s, s + Math.min(by.length - s, Math.round(BED_CLIP_MB * 1048576)));
}
/* ★[HOUR_BUCKET_1107 2026-11-07 대본 규칙 감사 ③] «한 시간 N번» 셈은 시각 칸 열쇠(…_yyyyMMddHH · 한국 시각)로 센다.
   종전엔 같은 열쇠를 put(…, 3600) 으로 매번 다시 써 만료가 계속 밀려, 쉬지 않고 쓰면 «한 시간»이 아니라 «이어 쓰는 동안 총 N번»이었다
   (미리 듣기를 4~5번 열면 구간곡 받기가 막혀 고른 곡 대신 예시 음악이 났다). 칸이 바뀌면 셈이 0 부터 · 상한도 올렸다(구간곡 300 · 추천곡 200). */
function _hourKey_(base) { return String(base) + '_' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMddHH'); }
function _bedGet_(code, id) {
  id = String(id || '').trim();
  var L = _bedFiles_();
  if (id === 'list') return { ok: true, key: 'bed', id: 'list', songs: Object.keys(L).map(function (k) { return { f: k }; }) };
  var k = id.toUpperCase(); if (!/^B\d{2,3}$/.test(k)) return { ok: false, error: '곡을 찾을 수 없어요.' };   // [BGM_FIX_1030] 곡 번호 = B01 꼴(곡마다 하나)
  try { var ck = CacheService.getScriptCache(), qk = _hourKey_('BEDQ_' + code), n = +(ck.get(qk) || 0);   /* [HOUR_BUCKET_1107] */ if (n >= BED_HOUR_MAX) return { ok: false, ecode: 'L1', error: '잠시 뒤 다시 눌러 주세요.' }; ck.put(qk, String(n + 1), 3600); } catch (e) {}
  var f = null; if (L[k]) { try { f = DriveApp.getFileById(L[k]); if (f.isTrashed()) f = null; } catch (e) { f = null; } }
  if (!f) { try { CacheService.getScriptCache().remove('BED_LS2'); } catch (e) {} return { ok: false, ecode: 'L3', error: '곡 파일을 찾을 수 없어요.' }; }
  var b = f.getBlob(), by = b.getBytes(), mp3 = /mpeg|mp3/i.test(String(b.getContentType() || '')) || /\.mp3$/i.test(String(f.getName() || ''));
  if (mp3) by = _bedClip_(by); else if (by.length > GP_MAX_FILE_MB * 1048576) return { ok: false, error: '파일이 너무 커요.' };
  return { ok: true, key: 'bed', id: k, mime: mp3 ? 'audio/mpeg' : (b.getContentType() || 'audio/mpeg'), data: Utilities.base64Encode(by) };
}
/* ★★[REC_PUT_1013 2026-10-13 사장님 «드라이브 너가 저장 따로 해» · «너가 자동으로 노래 나오게 해결해 무조건 · 테스트 화면에서 했던 거 그대로»] 추천 곡 파일을 서버가 직접 받아 «ME_추천곡»에 둔다
   사장님이 폴더를 만들어 올리지 않는다 — 비공개 문서 저장소의 작업(operations/rec-songs · rec-songs-push)이 파일을 하나씩 보낸다(action 'ritualFile' · key 'rec').
   · 받는 것은 아래 표의 이름 37개뿐이고(곡 9 · 미리 듣기용 짧은 판 9 [REC_CLIP_1013] · 반주 18 [REC_MR_1129] · 목록 · [NEWSONG_LNOE_1107] 로 r10 더함), 내용의 SHA-256 이 표와 같아야 저장한다 — 비밀 열쇠 없이도 다른 것은 아무것도 쓰지 못한다(표는 공개돼도 내용을 알려 주지 않는다)
   · data 없이 이름만 오면 «있다(same) · 없다(need)»만 답한다 · 같은 파일이 이미 있으면 받은 내용을 풀지 않는다(설명 칸에 지문을 적어 둔다)
   · songs.json 은 맨 끝에 온다 — 목록이 생기는 순간 곡은 이미 다 있다 · 그때 목록 캐시(REC_MF)를 지우고 폴더 기록(REC_FID)을 새로 한다
   · 한 시간 REC_PUT_HOUR(120)번까지(넘으면 U1) · 곡을 바꾸면 이 표와 문서 저장소의 파일 · songs.json 을 같은 날 함께 바꾼다 */
var REC_PUT_HASH = {   // ★[REC_SOFT_C_1129 부장 11/29] 잔잔하게(rNsoft) 9개 지문 = 낮추지 않고 리미터로 다시 만든 판(docs make_mr.py --soft-only · mr.json)
  'r1.mp3': '9b62e9abce22c8d966b0d38a9eeaaaa50f861b94697c081c4ece0bcd1c7b4d19',
  'r2.mp3': '1e38755ae14102aaca4f1bb4bcb2438712aaac39b4bdf09fdb0dda671517db22',
  'r3.mp3': 'd08651e21a257704ab0d5292f1728e1ebce7cf1656e3bded6695cc31dd67e750',
  'r4.mp3': '3235de381e66d06daf2139253958e65072acd1039301c17d6114466f2dd771ca',
  'r5.mp3': 'ca1382724f00c6ffcaa87b35d4aef3d569d5793068fe44fd69057e6b4982b732',
  'r6.mp3': '9c9b645f0a0b7091a115214e6599c58083be618afb488bc18c829924a0a22d76',
  'r8.mp3': '573eef1b8d4dd5e73278efdd32916bd18ec80e201ee782cf42c0910261ed9f4f',
  'r9.mp3': 'beba6f25d2234fe652420444f0456fe99a9738874ecfc639ff1233aadfd11eeb',
  'r10.mp3': '49234a36415c2563df09af4d2b4ba4c293f9b9fe3b0de89945384bdbaea6e4b6',   /* [NEWSONG_LNOE_1107] Last Night On Earth · Green Day — 192kbps 머리말 없음(문서 저장소 make_clips 고정 프레임) */
  /* 짧은 판(r1p ~ r9p) = [ENTRY_BGM_1019] 음악 10초 먼저 · 문 열린 뒤 64초에 맞춰 다시 자른 판(문서 저장소 make_clips.py) — 종전 [REC_CLIP_1013] 판 r1p 86947b06… · r9p f837950e… */
  'r1p.mp3': 'eb93631ed39575f0fb28bfa5c4a555bed486bef51ff7d734c1ddcc675989ed43',
  'r2p.mp3': 'd560a76b5cf850740ca9b38c69ae28321fd778412fbf590573910b4df70dd41a',
  'r3p.mp3': '9c97295d7e9e6064453618c8599fcec8d484c6af4f6e6072ee10ce0fbf5b20e5',
  'r4p.mp3': '71b35161c58d73ec991f7d6908512d414034681e16118a440834dddf8007b574',
  'r5p.mp3': '2160155a807307d16dbfe5db335a984999d69db2722be1015364b4e929cafe3f',
  'r6p.mp3': 'cdb472579bf385bf0114ab99807a4f69904ad48a130bda25bede57a14ac77bb5',
  'r8p.mp3': '7bea6e5ea92733e11b1ae13804104bc2e9734dab11d7e108d879b96b2fabcfd7',
  'r9p.mp3': '30fcaa3cc38326eb0005d1f8edafa0bb9f8ab0c7b69a4dcf15d9953f4b031161',
  'r10p.mp3': '275f7b118774f8f34bafc334fbc733636bc429b52dc39963d6db193c9f23ada4',   /* [NEWSONG_LNOE_1107] 0 ~ 188.03초 */
  /* [REC_MR_1129] 반주 18개 — rNai = «가사 빼고»(MDX-Net HQ_3 · 스테레오 192k) · rNsoft = «잔잔하게»(가운데 지우기 모노 128k) · 원곡과 같은 길이 · 0 샘플(문서 저장소 make_mr.py · mr.json) */
  'r1ai.mp3': 'dc2c6061352ff9da8410f32e4e8e413117182f9efcc98c5e8b9139a1fcfed91a',
  'r2ai.mp3': '11eebdcd018d862181fba486f189edf297ecfc9ca06c72ba36a0169e35a44a62',
  'r3ai.mp3': '76221dc2aaac7f97f3651c66e59eede0468a392b3e2080f0945e958ec83a7449',
  'r4ai.mp3': '63fbe57bbf186b314f4101c193b11861f3b3f89c9de180b3299b9c26878f0e01',
  'r5ai.mp3': 'd610a6976b09dcf6ceefa4a563949aebec018c18912f3a45813c132d1fb2f694',
  'r6ai.mp3': 'd0add6948488cf68a1e427ce18014bdd0651275a99ba08451c65f542effd9d09',
  'r8ai.mp3': 'f0365ffa78125e967077932ccc77f6c96daea2a23f988d97cdd5b3e48817e239',
  'r9ai.mp3': '13d48be4eb71d38c342c00236e68950db37c82de5963b016eaa51cad71fabc9a',
  'r10ai.mp3': '1e34dc09839d1be512ec1922418f45def25a41a4e2e6a9c616efed184c3aa94d',
  'r1soft.mp3': 'a5dd6d9f5bb4aff676053c4190fbad9d95066510b3cde00a09437c09f9cbe26c',
  'r2soft.mp3': '86210d3dcd57fa856825aad5f25d118c2946906c486a7b2bb2c6d50cb88faeed',
  'r3soft.mp3': '6c69acd022f8c00502b1cdd5fc254a57d795d8904efeacac9e13bd0e2dcd32a5',
  'r4soft.mp3': '1ff7c9b6de834f62045bdd914fb0c836e771e123c3532aae9b775b8a574d0d85',
  'r5soft.mp3': '5e8240baeefe3df484b9c9d05366d1d7b1d73c94740c54070e4bd0d8b7c28e94',
  'r6soft.mp3': 'ecb2bc48c48528ffc2a0ec32496068646a793ce7a2813e41510407e8ea782e01',
  'r8soft.mp3': 'dffae0ad91ead61e4db84788d3f516eab8aeb17ffee1bc421423b321fb05f234',
  'r9soft.mp3': 'd0fae92120a739c62bb0d61caec9499217acd48beec0c16f4f9c17e12ac237ed',
  'r10soft.mp3': 'b294798044de5a17b067f67d6a6383dc566583f36c3be5cd27828167eca7f5c3',
  'songs.json': '3a7f8be08a7753664391ab0ce4a7f60b9313887ddd841bbaa5b0dd423b1915ee'   /* [REC_MR_1129] 곡마다 af · sf(반주 이름) 칸을 pf 뒤에 더한 목록 · 나머지 그대로 · 종전 [NEWSONG_LNOE_1107] r10 판 b61c1f59… · [NEWSONG_LNOE_1107] r10 한 줄을 끝에 더한 목록(앞 8곡은 g(크기 맞춤)만 다시 잰 값 · 소수 다섯째 자리 · 나머지 그대로) · 종전 [ENTRY_BGM_1019] 짧은 판 자리 판 c71efbae… · 그 앞 [LY_REALIGN_1014] 줄 시각 판 98eb13b9… · [REC_LY_BI_1013] 두 언어 판 5cb9bee1… · [REC_CLIP_1013] 판 d355371a… */
}, REC_PUT_HOUR = 120;
function _recPutFolder_() {
  var props = PropertiesService.getScriptProperties(), fid = props.getProperty('REC_PUT_FID');
  if (fid) { try { var f0 = DriveApp.getFolderById(fid); if (!f0.isTrashed()) return f0; } catch (e) {} }
  var f = _recFolder_();   // 이미 목록이 든 폴더가 있으면 그 폴더에 채운다
  if (!f) { var it = DriveApp.getFoldersByName(REC_ROOT_FOLDER); while (it.hasNext()) { var x = it.next(); try { if (!x.isTrashed()) { f = x; break; } } catch (e) {} } }
  if (!f) f = DriveApp.createFolder(REC_ROOT_FOLDER);
  try { props.setProperty('REC_PUT_FID', f.getId()); } catch (e) {}
  return f;
}
function _recPutHas_(fo, name, h) {
  var it = fo.getFilesByName(name);
  while (it.hasNext()) { var f = it.next(); try { if (!f.isTrashed() && String(f.getDescription() || '') === h) return f; } catch (e) {} }
  return null;
}
function _recPut_(body) {
  /* [REC_MR_1129 2026-11-29 대표님 «추천 곡 반주 통째로 미리»] 표에 반주 18개(rNai · rNsoft)와 반주 칸(af · sf)을 더한 목록 지문 — 이 판이 배포돼야 반주가 드라이브에 올라간다(곡 9 · 짧은 판 9 · 반주 18 · 목록 = 37개) */
  /* [NEWSONG_LNOE_1107 2026-11-07 BGM 섹션 «새 곡 r10»] 표에 r10 · r10p 와 새 목록 지문 — 이 판이 배포돼야 r10 이 드라이브에 올라가 «스튜디오가 고른 곡»에 나온다(곡 9 · 짧은 판 9 · 목록 = 19개) */
  /* [REC_SOFT_C_1129 2026-11-29 부장 «잔잔하게 크기 = C · 낮추지 않고 리미터»] 표의 rNsoft 9개 지문을 다시 만든 판으로 — 이 판이 배포돼야 새 잔잔하게가 드라이브에 올라간다(옛것이면 push.py 가 rNsoft 에서 «아직») */
  var mk = '[REC_PUT_1013]', name = String((body && body.name) || '').trim(), h = Object.prototype.hasOwnProperty.call(REC_PUT_HASH, name) ? REC_PUT_HASH[name] : '';
  if (!h) return { ok: false, error: '받을 수 없는 파일이에요.' };
  /* ★[ENTRY_BGM_1019 2026-10-19 사장님 «처음도입부분을 좀더 길게 늘리고 서서히 0에서 볼륨을 높였다가 멘트 직전에 낮출것이고 모든 bgm전부(입장)» · «도착 까지 시간을 좀더 늘릴거야 행진이후 1분이상»]
     표의 짧은 판 8 + songs.json = 음악 10초 먼저 · 문 열린 뒤 64초가 짧은 판 안에 들도록 다시 자른 판 — 이 판이 배포돼야 새 판이 드라이브에 올라간다.
     배포 전에는 옛 판 · 옛 목록이 그대로 짝을 이룬다(화면은 받은 판 길이가 목록과 다르면 곡 전체로 · [CLIP_LEN_CHECK]) */
  /* ★[LY_REALIGN_1014 2026-10-14 사장님 «이 노래 가사랑 전혀 안 맞아»] 표의 songs.json = 줄 시각을 실제 노래에 다시 맞춘 판 — 이 판이 배포돼야 새 목록이 드라이브에 올라간다(보내는 쪽이 h 로 가린다) */
  /* ★[REC_LY_BI_1013 2026-10-13 사장님 «감성을 위해 무조건 두 개 언어가 같이 나오게»] 답에 이 표의 지문(h)을 함께 싣는다 — 보내는 쪽(push.py)이 자기 파일 지문과 대조해
     «서버가 새 표를 아는가»를 가린다(옛 판은 h 를 안 돌려준다). 같은 이름 · 다른 내용(목록 고침)도 옛 판이 «있다(same)»고 답해 새 목록을 안 올린 채 끝나는 일이 없다. 표는 공개라 숨길 것이 없다 */
  try { var ck = CacheService.getScriptCache(), n = +(ck.get('RECPUT_N') || 0); if (n >= REC_PUT_HOUR) return { ok: false, ecode: 'U1', error: '잠시 뒤 다시 보내 주세요.' }; ck.put('RECPUT_N', String(n + 1), 3600); } catch (e) {}
  var fo;
  try { fo = _recPutFolder_(); if (_recPutHas_(fo, name, h)) return { ok: true, key: 'rec', name: name, same: true, h: h }; }
  catch (e) { return { ok: false, ecode: 'U4', _why: 'drive ' + String(e && e.message || e).slice(0, 180), error: '파일을 저장하지 못했어요.' }; }
  var b64 = String((body && body.data) || '').replace(/^data:[^,]*,/, '').replace(/\s+/g, '');
  if (!b64) return { ok: true, key: 'rec', name: name, need: true, h: h };
  if (b64.length > 16 * 1048576) return { ok: false, error: '받을 수 없는 파일이에요.' };
  var by; try { by = Utilities.base64Decode(b64); } catch (e) { return { ok: false, error: '받을 수 없는 파일이에요.' }; }
  var hx = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, by).map(function (x) { return ('0' + ((x + 256) % 256).toString(16)).slice(-2); }).join('');
  if (hx !== h) return { ok: false, error: '받을 수 없는 파일이에요.' };
  try {
    var nf = fo.createFile(Utilities.newBlob(by, /\.json$/.test(name) ? 'application/json' : 'audio/mpeg', name)); nf.setDescription(h);
    var it = fo.getFilesByName(name); while (it.hasNext()) { var o = it.next(); if (o.getId() !== nf.getId()) { try { o.setTrashed(true); } catch (e) {} } }
    if (name === REC_MANIFEST) { try { PropertiesService.getScriptProperties().setProperty('REC_FID', fo.getId()); } catch (e) {} try { CacheService.getScriptCache().remove('REC_MF'); } catch (e) {} }
    return { ok: true, key: 'rec', name: name, put: true, size: by.length, h: h };
  } catch (e) { return { ok: false, ecode: 'U4', _why: 'drive ' + String(e && e.message || e).slice(0, 180), error: '파일을 저장하지 못했어요.' }; }
}
/* ★[VOICE_KEEP 2026-09-28 코워크 0928 8-6] 두 분이 먼저 «목소리 파일 모두 지우기» — 그 예식 폴더(안내 소리 · 대신 올린 파일 · AI 소리 · 읽은 녹음 · 연습 소리)를 통째로 휴지통,
   업체 쪽 AI 목소리도 지운다(_vcPurgeNow). 기록 RFGONE_<코드>=오늘 — 마이페이지 알림 줄이 사라지고, 30일 지우기(purgeRitualFiles)는 건너뛴다 */
function handleRitualFilePurgeMine(body) { _gsr_();
  body = body || {};   // [VOICE_KEEP]
  var s = resolveSession(String(body.token || '').trim()); if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim(); if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  var props = PropertiesService.getScriptProperties(), fid = props.getProperty('RF_' + code), today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  /* ★[ERR_CODE_GAS 2026-10-07] 종전엔 폴더 휴지통이 실패해도 삼키고 «지웠어요»(ok)라 했다 — 파일은 남는데 두 분은 지운 줄 안다(개인정보 약속).
     이미 없는 폴더(못 찾음)는 지운 것과 같다 · 그 밖의 실패는 D4 로 돌려주고 RFGONE 을 적지 않는다(다시 누르면 된다) */
  if (fid) { try { DriveApp.getFolderById(fid).setTrashed(true); } catch (e) { var _m = String(e && e.message || e); if (!/not found|could not be found|No item|찾을 수 없/i.test(_m)) return { ok: false, ecode: 'D4', _why: 'drive ' + _m.slice(0, 180), error: '파일을 다 지우지 못했어요. 다시 눌러 주세요.' }; } }
  /* ★[VC_PURGE_TRUE 2026-10-30 GPT 2차 점검 3] AI 목소리 정리가 예외로 끝나면 «지웠어요»(RFGONE)를 적지 않고 D4 — 종전엔 예외를 삼키고 지운 날을 적었다(다시 누를 길이 사라졌다).
     업체 · 드라이브가 아직 다 지웠다고 답하지 않은 것이 있으면 pend — 화면은 «지우는 중이에요 · 곧 끝나요» */
  var _vpn = 0; try { _vpn = _vcPurgeNow(code); } catch (e) { return { ok: false, ecode: 'D4', _why: 'vc ' + String(e && e.message || e).slice(0, 180), error: '파일을 다 지우지 못했어요. 다시 눌러 주세요.' }; }
  if (_vpn === -1) return { ok: false, ecode: 'D1', error: VC_DEL_BUSY };   // ★[VC_DEL_LOCKED 2026-10-09 E2-5] 목소리 지우기 잠금을 못 잡았다 — «지웠다»(RFGONE)를 적지 않고 다시 누르게(폴더는 다시 휴지통으로 보내도 탈이 없다)
  props.setProperty('RFGONE_' + code, today); try { props.deleteProperty('RFSTUDIO_' + code); } catch (e) {} try { props.deleteProperty('RFPREP_' + code); } catch (e) {} try { props.deleteProperty('RFDN_' + code); } catch (e) {}   // [PREP_HUB_1123] 받은 파일 기록도 · [DN_ADMIN_1204] 이름판 기록(만들 때 이름 원문)도
  return { ok: true, gone: today, pend: !!(_vpn && _vpn.pend) };
}
/* [REC_UPLOAD] 두 분이 먼저 지우기 — 휴지통으로(드라이브 30일 뒤 완전 삭제) · 그 폴더 안의 파일만 */
function handleRitualFileDel(body) { _gsr_();
  body = body || {};
  var s = resolveSession(String(body.token || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim(); if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  var f = _rfFileIn(code, String(body.id || '').trim());
  /* ★[RF_DEL_ALL 2026-10-08 목소리 1라운드 #57] 두 분이 누른 «지우기»(all)는 그 자리의 두 분 파일을 모두 휴지통으로 — 올리기 다시 보내기(UP_AGAIN)는
     서버가 이미 저장했을 수 있는 파일을 한 번 더 보내 같은 자리에 사본이 생긴다. 하나만 지우면 남은 사본이 당일 콘솔(가장 새 파일)에서 나왔다(개인정보 약속).
     스튜디오가 대신 올린 파일(« · 스튜디오 · »)은 두지 않는다 · 화면은 첫 요청에만 all 을 싣는다(다시 묻기가 그 사이 새로 올린 것을 지우지 않게) */
  var swept = 0, key = String(body.key || '').trim(), tr = Date.now();
  /* ★[RF_DEL_KEEP 2026-10-09 A~Z 점검 2라운드 E2-4] keep = 화면이 «되돌리기»로 다시 쓸 녹음(S.upPrev) — 어느 쓸기도 휴지통으로 보내지 않는다(옛 화면은 안 보낸다 · 종전 그대로) */
  var keep = {}; (Array.isArray(body.keep) ? body.keep : String(body.keep || '').split(',')).slice(0, 8).forEach(function (x) { x = String(x == null ? '' : x).trim(); if (/^[A-Za-z0-9_-]{10,}$/.test(x)) keep[x] = 1; });
  /* ★[RF_DEL_ALL_T0 2026-10-09 점검 E-8] all 쓸기도 «지운 파일보다 뒤에 만든 것은 둔다» — 아래 RF_DEL_SLOT 과 같은 시각 조건.
     종전엔 이 쓸기에만 시각 조건이 없어, 지우기 요청이 서버에서 도는 사이 새로 만들어 올린 소리까지 휴지통으로 갔다(방금 고른 소리가 사라짐).
     지운 파일을 이 폴더에서 못 찾으면(이미 휴지통 · 다른 폴더) 기준 시각이 없으니 쓸지 않는다 — 그 파일을 지운 앞 요청이 옛 사본을 이미 쓸었다
     ★[RF_DEL_TQ 2026-10-09 A~Z 점검 2라운드 E2-3] 화면이 «누른 때»(t)를 실어 오면 기준은 그 때다(서버가 받은 때보다 늦을 수 없다 · 지운 파일이 만들어진 때보다 이를 수 없다) —
     지운 파일보다 늦게 저장된 다시 보내기 사본 · «되돌리기»로 버린 AI 테이크 · 지운 파일이 이미 휴지통일 때의 옛 사본도 쓴다. 누른 뒤에 만든 것은 종전대로 둔다 */
  var tq = (+body.t > 0) ? Math.min(+body.t, tr) : 0;
  var _lb = RF_KEYS[key] || RF_PREP[key];   // [PREP_HUB_1123] «준비할 것» 파일도 같은 지우기
  if (body.all && _lb && (f || tq)) { try { var it = _rfFolderFor(code).getFiles(), fid = f ? f.getId() : '', ta = Math.max(f ? f.getDateCreated().getTime() : 0, tq); while (it.hasNext()) { var g = it.next(); if (g.isTrashed() || g.getId() === fid || keep[g.getId()]) continue; var gn = g.getName(); if (_rfKeyOfName(gn) !== key || gn.indexOf(_lb + ' · 스튜디오 · ') === 0 || g.getDateCreated().getTime() > ta) continue; try { g.setTrashed(true); swept++; } catch (e) {} } } catch (e) {} }
  try { _rfPrepForget(code, String(body.id || '').trim()); } catch (e) {}   // [PREP_HUB_1123] 받은 파일 기록에서도
  if (!f) return { ok: true, gone: true, swept: swept };   // 이미 없음 = 지운 것과 같다(멱등)
  try { f.setTrashed(true); } catch (e) { return { ok: false, ecode: 'D4', _why: 'drive ' + String(e && e.message || e).slice(0, 180), error: '지우지 못했어요. 다시 눌러 주세요.' }; }   // [ERR_CODE_GAS]
  /* ★[RF_DEL_SLOT 2026-10-08 목소리 1라운드 57 · 75] 두 분이 줄을 지우면 그 자리의 «더 옛» 파일도 함께 휴지통으로 — 다시 보내기(UP_AGAIN)가 남긴 사본 · 다시 만든 AI 테이크의 옛것.
     종전엔 지금 id 하나만 지워 옛 사본이 남았고, 당일 콘솔이 «자리마다 가장 새 파일»로 그것을 틀었다(지웠다고 말한 목소리가 나감 · 개인정보 약속).
     지운 파일보다 «뒤에» 만든 파일(그 사이 새로 올린 것)과 스튜디오가 대신 올린 파일(« · 스튜디오 · »)은 건드리지 않는다 */
  try { var k0 = _rfKeyOfName(f.getName()), t0 = f.getDateCreated().getTime(), fo = _rfFolderFor(code), it = fo.getFiles();
    if (k0) while (it.hasNext()) { var g = it.next(); if (g.getId() === f.getId() || g.isTrashed() || keep[g.getId()] || _rfKeyOfName(g.getName()) !== k0 || / · 스튜디오 · /.test(g.getName()) || g.getDateCreated().getTime() > t0) continue; try { g.setTrashed(true); swept++; } catch (e) {} } } catch (e) {}   // [RF_DEL_KEEP] «되돌리기»로 쓸 녹음은 둔다
  return { ok: true, key: String(body.key || ''), id: String(body.id || ''), swept: swept };
}

/* ★★[REC_ADMIN 2026-09-27 코워크 «두 분 목소리» 3-6 · 3-7 · 3-8] 스튜디오 쪽 — 관리 화면 · 당일 콘솔이 같은 함수를 쓴다(adminCall 뒤 · 관리자 토큰).
   · adminRitualFiles(code): 그 예식의 두 분 목소리 파일 목록(자리 · 이름 · 크기 · 올린 때) + «확인 ✓» + D-7 뒤 바뀜
   · adminRitualFileGet(code, id): 파일 한 개(base64) — 콘솔이 식 전에 미리 받아 둔다(식장 인터넷이 끊겨도)
   · adminRitualFileOk(code, key, on): 스튜디오가 D-5 쯤 들어 보고 «확인 ✓» (스크립트 속성 RFOK_<코드> · 시트 열을 늘리지 않는다) */
function _rfKeyOfName(nm) { _gsr_(); nm = String(nm || ''); for (var k in RF_KEYS) { if (nm.indexOf(RF_KEYS[k] + ' · ') === 0) return k; } for (var k2 in RF_PREP) { if (nm.indexOf(RF_PREP[k2] + ' · ') === 0) return k2; } return '';   /* [PREP_HUB_1123] «준비할 것» 파일도 자리를 안다 */ }
function adminRitualFiles(code) {
  _requireAdmin('');   // [REC_ADMIN]
  code = String(code || '').trim(); if (!code) return { ok: false, error: '코드가 없어요.' };
  var props = PropertiesService.getScriptProperties(), fid = props.getProperty('RF_' + code), okMap = {};   // [PREP_HUB_1123] «준비할 것» 파일도 이름표(RF_PREP)를 단다
  try { okMap = JSON.parse(props.getProperty('RFOK_' + code) || '{}') || {}; } catch (e) { okMap = {}; }
  var cust = (typeof findCustomerByCode === 'function') ? findCustomerByCode(code) : null, wy = cust ? _ymdOf(cust.get('예식일')) : '';
  var late = ''; if (wy) { var d = new Date(wy + 'T00:00:00+09:00'); d.setDate(d.getDate() - 7); late = Utilities.formatDate(d, 'Asia/Seoul', 'yyyy-MM-dd'); }
  var out = []; if (fid) { try { var it = DriveApp.getFolderById(fid).getFiles(); while (it.hasNext()) { var f = it.next(); if (f.isTrashed()) continue; var at = Utilities.formatDate(f.getDateCreated(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm');
    out.push({ key: _rfKeyOfName(f.getName()), label: RF_KEYS[_rfKeyOfName(f.getName())] || RF_PREP[_rfKeyOfName(f.getName())] || '', id: f.getId(), name: f.getName(), kb: Math.round(f.getSize() / 1024), at: at, late: !!(late && at.slice(0, 10) > late) }); } } catch (e) {} }
  out.sort(function (a, b) { return a.at < b.at ? 1 : -1; });   // 최신이 위 · 같은 자리에 여러 개면 맨 위가 지금 쓰는 것
  var vc = null; try { vc = _vcSlots(); if (vc) { var vst = _vcSt(code); vc.me = { groom: _vcPub(vst.groom, code, vst), bride: _vcPub(vst.bride, code, vst) };
    /* ★[VC_ON_CODE 2026-10-08 목소리 1라운드 86] 칸 정보는 모든 예식이 같이 쓰는 10분 캐시라 on 도 «예식 없이» 잰 값이었다 — 스위치 studio(시험 예식만)면 시험 예식에서도 «스위치 꺼짐».
       on 은 이 예식 기준으로 다시 단다 */
    vc.on = !!_vcCfg_(code).clone; } } catch (e) { vc = null; }   // [VC_SLOTS] 쓰는 칸 / 전체 칸 · 이 예식의 AI 목소리(키가 없으면 null · 화면에 안 보인다)
  /* ★[RF_HUB_1130 2026-11-30 7부 받은 자료 한 판 J-1129-146] 준비 파일 넷(RF_PREP) 받은 기록을 덧붙인다 — 관리 화면이 줄 · 상태 · 곡 이름 · 부르는 분을 그린다.
     덧붙임만(files · okMap · sup · vc 그대로) · 콘솔(6부)은 읽기만 · 꼴을 바꿀 땐 6-0 에 먼저 한 줄(11/30 창구) */
  var prep = {}; try { prep = _rfPrepGet(code); } catch (e) { prep = {}; }   // [RF_HUB_1130]
  var sp = null; try { sp = (typeof _scriptPurgeState_ === 'function' && cust) ? _scriptPurgeState_(code, cust.get('예식일'), (_prodLoad(cust) || {}).ritualDraft, { admin: true }) : null; } catch (e) { sp = null; }   // ★[SCRIPT_PURGE_1130] 관리 화면 «삭제 예정일» 한 줄 · 덧붙임만(6-0 창구)
  var dnp = null; try { if (typeof _dnPub_ === 'function') dnp = _dnPub_(code, okMap); } catch (e) { dnp = null; }   // ★[DN_ADMIN_1204] 성혼 선언 이름판 dn · dn2({id, okNow, why} · 콘솔 계약) · 덧붙임만(admin.gs)
  return { ok: true, code: code, wedding: wy, lateAfter: late, files: out, okMap: okMap, gone: props.getProperty('RFGONE_' + code) || '', vc: vc, sup: _rfStudioUps(code), prep: prep, decl: dnp ? dnp.decl : null, dn: dnp ? dnp.dn : null, dn2: dnp ? dnp.dn2 : null, scriptPurge: sp, fileDue: (wy ? _pgAddDays_(wy, +(PropertiesService.getScriptProperties().getProperty('RITUAL_FILE_PURGE_DAYS') || PG.VOICE_DAYS) || PG.VOICE_DAYS) : ''), purgeLive: (typeof _pgLive_ === 'function') ? _pgLive_() : false };   // [SCRIPT_PURGE_1130] fileDue · purgeLive   // [RF_CON_NOOLD] 스튜디오가 대신 올린 기록 — 콘솔 · 관리 화면이 빈 줄에 쓰는 유일한 대체 파일
}
/* ★[RF_STUDIO_UP 2026-09-28 코워크 0928 6-7] 스튜디오 대신 올리기 — 카톡 · 메일로 파일을 보낸 고객을 위해 관리 화면이 줄마다 올린다.
   다듬기(6-3)는 관리 화면이 올리기 전에 같은 모듈(assets/rec-process.js)로 거친다. 기록 RFSTUDIO_<코드> = {자리: {id,name,at}} —
   두 분 화면(buildProductionState.voice.sup)이 비어 있는 줄에 채워 넣고 · 관리 화면이 당일 콘솔을 열 때도 채운다. 두 분이 새로 올리면 그쪽이 이긴다 */
function _rfStudioUps(code) { _gsr_(); try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('RFSTUDIO_' + code) || '{}') || {}; } catch (e) { return {}; } }
function adminRitualFileUp(code, key, name, mime, data) {
  _requireAdmin('');   // [RF_STUDIO_UP]
  // [MR_KEY_1129] 반주를 못 만든 기기 → 스튜디오가 PC 로 만들어 같은 열쇠 mumr 로 넣는다(이름 «입장 반주 · 스튜디오 · …» · 두 분 «지우기»가 건드리지 않는 줄)
  code = String(code || '').trim(); key = String(key || '').trim(); if (!code || !RF_KEYS[key]) return { ok: false, error: '자리를 알 수 없어요.' };
  mime = String(mime || '').trim().toLowerCase(); if (!/^audio\/[a-z0-9.+-]+$/.test(mime)) return { ok: false, error: '소리 파일만 올릴 수 있어요.' };
  var b64 = String(data || '').replace(/^data:[^,]*,/, '').replace(/\s+/g, ''); if (!b64) return { ok: false, error: '파일이 비어 있어요.' };
  if (b64.length * 3 / 4 > GP_MAX_FILE_MB * 1048576) return { ok: false, error: '한 개에 ' + GP_MAX_FILE_MB + 'MB 까지 올릴 수 있어요.' };
  var f; try { f = _rfFolderFor(code).createFile(Utilities.newBlob(Utilities.base64Decode(b64), mime, RF_KEYS[key] + ' · 스튜디오 · ' + _gpSafeName(name, mime))); } catch (e) { return { ok: false, ecode: 'U4', _why: 'drive ' + String(e && e.message || e).slice(0, 180), error: '파일을 저장하지 못했어요.' }; }   // [ERR_CODE_GAS]
  var p = PropertiesService.getScriptProperties(), m = _rfStudioUps(code); m[key] = { id: f.getId(), name: String(name || '').slice(0, 60), at: fmtKST(new Date()) }; p.setProperty('RFSTUDIO_' + code, JSON.stringify(m));
  return { ok: true, key: key, id: f.getId(), at: m[key].at };
}
function adminRitualFileGet(code, id) {
  _requireAdmin('');   // [REC_ADMIN]
  // [REC_SONG_1012] 당일 콘솔이 두 분이 고른 «추천 곡»을 미리 받는다 — id 'rec:<곡 키>'(관리자 토큰 · 받기 횟수 상한 없음)
  if (/^dn2?:/.test(String(id || '')) && typeof _dnFileGet_ === 'function') return _dnFileGet_(String(code || '').trim(), String(id));   // ★[DN_ADMIN_1204] 이름판 — AI 폴더 안 · RFDN_ id 와 같을 때만(admin.gs)
  if (/^rec:/.test(String(id || ''))) { try { return _recGet_(String(code || '').trim(), String(id).slice(4), true); } catch (e) { return { ok: false, ecode: 'L4', _why: 'drive ' + String(e && e.message || e).slice(0, 180), error: '곡을 불러오지 못했어요.' }; } }
  var f = _rfFileIn(String(code || '').trim(), String(id || '').trim()); if (!f) return { ok: false, error: '파일을 찾을 수 없어요.' };
  var b = f.getBlob(); return { ok: true, id: f.getId(), key: _rfKeyOfName(f.getName()), mime: b.getContentType() || 'audio/wav', data: Utilities.base64Encode(b.getBytes()) };
}
/* [RFOK_FILE] 이 줄의 지금 파일 id — 두 분 초안(S.up) → 스튜디오가 대신 올린 파일(RFSTUDIO) · 못 찾으면 '' */
function _rfCurId_(code, key) { try { var cust = findCustomerByCode(code), S = cust ? (((_prodLoad(cust) || {}).ritualDraft || {}).S || {}) : {}, v = (S.up || {})[key];
    if (v && typeof v === 'object' && v.id && !/^local:/.test(String(v.id))) return String(v.id); var su = _rfStudioUps(code)[key]; return su && su.id ? String(su.id) : ''; } catch (e) { return ''; } }
/* [RFOK_FILE] 확인 ✓ 가 이 파일의 것인가 — id 없는 옛 ✓ 는 어느 파일인지 몰라 «확인 안 함» */
function _rfOkIs_(ok, id) { return !!(ok && ok.id && id && String(ok.id) === String(id)); }
function adminRitualFileOk(code, key, on, fid) {
  _requireAdmin('');   // [REC_ADMIN]
  code = String(code || '').trim(); key = String(key || '').trim();
  if (code && (key === 'dn' || key === 'dn2') && typeof _dnOkSet_ === 'function') return _dnOkSet_(code, key, !!on);   // ★[DN_ADMIN_1204] 이름판 ✓ = 지금 쓸 수 있는 판에만(admin.gs)
  if (!code || !(RF_KEYS[key] || RF_PREP[key])) return { ok: false, error: '자리를 알 수 없어요.' };   // [RF_HUB_1130] 준비 파일 넷(mr · fx · bl · sp)도 확인 ✓
  var props = PropertiesService.getScriptProperties(), m = {}; try { m = JSON.parse(props.getProperty('RFOK_' + code) || '{}') || {}; } catch (e) { m = {}; }
  /* ★[RFOK_FILE 2026-10-30 GPT 14차 점검(고객) 14-08] 확인 ✓ 는 «들은 파일»에 묶는다(id) — 종전엔 자리 이름에만 묶여, A 를 확인한 뒤 B 로 다시 만들어도 B 를 «확인함»으로 셌다(아침 보고 · 콘솔 둘 다).
     관리 화면이 지금 줄의 파일 id 를 넘긴다(옛 관리 화면이면 두 분 초안 → 스튜디오가 올린 파일 차례로 찾는다) · 확인 여부는 _rfOkIs_ 한 곳 */
  var isPrep = !!RF_PREP[key], pm = isPrep ? _rfPrepGet(code) : null;   // [RF_HUB_1130]
  fid = String(fid || '').trim(); if (on && !fid) fid = isPrep ? String(((pm || {})[key] || {}).id || '') : _rfCurId_(code, key);
  if (on && isPrep && !fid) return { ok: false, error: '받은 파일이 없어요.' };   // [RF_HUB_1130] 없는 파일에 ✓ 를 달지 않는다
  if (on) m[key] = { by: _CURRENT_ADMIN || '관리자', at: fmtKST(new Date()), id: fid }; else delete m[key];
  props.setProperty('RFOK_' + code, JSON.stringify(m));
  /* [RF_HUB_1130] 준비 파일의 ✓ = 두 분 화면 «당일 준비 완료»(st ready) · ✓ 를 풀면 상태도 비운다 — 두 분 화면과 콘솔이 같은 말을 하게 */
  if (isPrep && pm && pm[key]) { pm[key].st = on ? 'ready' : ''; props.setProperty('RFPREP_' + code, JSON.stringify(pm)); }
  return { ok: true, okMap: m, prep: isPrep ? (pm || {}) : undefined };
}
function adminRitualPrepSt(code, key, st) {
  _requireAdmin('');   // [RF_HUB_1130]
  /* ★[RF_HUB_1130 2026-11-30 7부 받은 자료 한 판] 준비 파일 «다듬는 중» 표시 — st 는 trim(다듬는 중) · ''(받음)만 받는다.
     «당일 준비 완료»(ready)는 확인 ✓(adminRitualFileOk)가 함께 매긴다 · 두 분 화면(_rfPrepPub)이 읽는다 · 고객 발송 없음 */
  code = String(code || '').trim(); key = String(key || '').trim(); st = String(st || '').trim();
  if (!code || !RF_PREP[key]) return { ok: false, error: '자리를 알 수 없어요.' };
  if (st !== 'trim' && st !== '') return { ok: false, error: '바꿀 수 없는 상태예요.' };
  var props = PropertiesService.getScriptProperties(), pm = _rfPrepGet(code); if (!pm[key] || !pm[key].id) return { ok: false, error: '받은 파일이 없어요.' };
  pm[key].st = st; props.setProperty('RFPREP_' + code, JSON.stringify(pm));
  if (st === 'trim') { var m = {}; try { m = JSON.parse(props.getProperty('RFOK_' + code) || '{}') || {}; } catch (e) { m = {}; } if (m[key]) { delete m[key]; props.setProperty('RFOK_' + code, JSON.stringify(m)); } }   // 다시 다듬으면 ✓ 는 풀린다
  return { ok: true, prep: pm };
}
/* ★[REC_PURGE 2026-09-27 코워크 3-7] 예식 뒤 30일 — 두 분 목소리 파일을 지운다(휴지통 · 드라이브가 30일 뒤 완전 삭제) · 기록 RFGONE_<코드>=지운 날.
   purgeAdvisorLog(주간 트리거)가 함께 부른다 · dry=true 면 지울 대상만 로그(previewRitualFiles). ScriptProperty RITUAL_FILE_PURGE_DAYS 로 일수 조정 */
function purgeRitualFiles(dry) { _gsr_();
  /* ★[PURGE_POLICY_1106 2026-11-06 사장님 결정 3 = A] 본문은 70_journey _pgPrevideo_ · _pgVoiceFiles_ 로 옮겼다 — 예식 뒤 30일 · 영구 삭제 · 다 지웠을 때만 RFGONE · 매일 07시.
     옛 표식: [REC_PURGE] 30일 · [RF_PURGE_AI] 하위 AI 폴더까지 · [PV_CAT_1031] 식전 영상도 같은 정리 — 뜻은 새 본문이 잇는다.
     dry(미리보기)거나 실제 삭제가 꺼져 있으면(PURGE_LIVE) 아무것도 안 지우고 대상만 센다. */
  var live = !dry && _pgLive_(), t = _kstYmd(new Date());
  var a = _pgPrevideo_(live, t), b = _pgVoiceFiles_(live, t);
  Logger.log('purgeRitualFiles' + (live ? '' : '(시험)') + ': 식전 영상 대상 ' + a.target + ' · 목소리 파일 대상 ' + b.target + ' · 실패 ' + (a.fail + b.fail));
  return { prevideo: a, voice: b };
}
function previewRitualFiles() { _requireAdmin(); return purgeRitualFiles(true); }

/* ★★[VOICE_CLONE 2026-09-27 코워크 «두 분 목소리» 5장 · 4-2 · 사장님 «3단계는 voiceClone 스위치를 꺼 둔 채 · 타입캐스트 답이 오면 보완»]
   한 통로(doPost action='voiceClone' · op) — consent(각자 동의) · enroll(그 자리 녹음으로 목소리 만들기) · make(그 목소리로 한 줄) · delete(지우기) · status · practice(연습 읽기 · 4-2)
   ★이중 잠금: 스크립트 속성 VOICE_CLONE_ENABLED='Y'(목소리 복제) · PRACTICE_TTS_ENABLED='Y'(연습 읽기) + TYPECAST_API_KEY 가 없으면 전부 거절 — 화면 스위치(ritual-open FEATURE)와 따로 막는다.
   API(타입캐스트 Go SDK 원본으로 확인 2026-09-27): X-API-KEY 헤더 · 복제 POST /v1/custom-voices/instant-clone(multipart name · model · file · 돌려받는 voice_id 는 uc_) ·
     삭제 DELETE /v1/custom-voices/{id}(soft-delete) · 읽기 POST /v1/text-to-speech {voice_id,text,model,language,output{target_lufs,remove_silence_ms,audio_tempo,audio_format}}
   한도(5-7): 사람마다 목소리 만들기 3번 · ~~줄마다 5번 · 예식마다 50번 · 연습 2만 자~~ → [VC_BUDGET] 예식당 글자 예산 하나. 상태는 스크립트 속성 VC_<코드>(시트 열을 늘리지 않는다). */
var VC_BASE = 'https://api.typecast.ai', VC_MODEL = 'ssfm-v30', VC_LIM = { enroll: 20, budget: 30000, month: 200000, idle: 90, slotWarn: 45, minReadSec: 20 };   /* ★[VC_DEC_1030_6 2026-10-30 사장님 «추천대로»] 예식당 글자 예산 20만 → 3만 자(budget) · month = 이번 달 계정 글자 기준(스크립트 속성 VC_MONTH_CHARS 가 있으면 그 값) · 70% 넘으면 관리자 메일 한 달 한 통(_vcCharLog) · idle = 예식일 없는 예식의 보관 일수(VC_DEC_1030_4) */   /* ★★[VC_NO_COUNT 2026-10-03 사장님 «한 고객 건당 3만 원 넘지 않는 선에서 AI 수정할 수 있게 했잖아 · 지금도 횟수 초과라고 떠 · 테스트도 못 하고 있어»] 목소리 만들기 «한 분 3번»을 걷었다 — 되살리지 말 것. 다시 만들면 새 목소리를 먼저 만들고 앞 목소리를 지우므로 업체 «목소리 칸»은 한 분 한 칸 그대로다. 남은 20 은 화면 버그로 끝없이 도는 것만 막는 안전장치이고(고객이 닿을 일 없음) · 시험 예식(VOICE_STUDIO_CODES)은 그것도 없다 · 돈은 예식당 글자 예산(VC_BUDGET) 하나로 지킨다 */
/* ★★[VC_BUDGET 2026-10-02 사장님 «350만 원을 내고 이용하는데 그거 얼마 한다고 제한을 둬 · 한 팀 예식 진행에 3만 원 정도는 투자해도 괜찮다»]
   횟수 한도(줄마다 다시 만들기 5번 · 예식마다 만들기 50번 · 연습 읽기 2만 자)를 걷고 «예식당 글자 예산» 하나로 바꿨다 — 되살리지 말 것.
   예산 = 줄 만들기 + 연습 읽기에 실제로 새로 만든 글자 수(같은 글 · 목소리 · 빠르기로 다시 받은 것은 안 셈). 1글자 = 1크레딧 ·
   추가 요금($9/10만 크레딧) 기준 20만 자 ≈ $18 ≈ 2.5만 원 → 사장님 상한 3만 원 안. ★2026-10-30 사장님 «추천대로»로 바뀜 — 예식당 3만 자(VC_DEC_1030_6 · 줄 열 개 남짓을 여러 번 고쳐도 남는다). 쓰는 자리(하객 맞이 · 식전 영상 · 입장)는 열 줄 남짓이라
   고객이 닿을 일은 없다 — 화면 버그로 만들기가 끝없이 돌 때만 걸리는 안전장치다.
   ★목소리 만들기(enroll) 3번은 돈이 아니라 업체 «목소리 칸»(Lite 50칸 · 모든 예식이 같이 씀) 때문이라 그대로 둔다 — 타입캐스트 답(지우면 칸이 바로 돌아오나)을 보고 정한다. */
function _vcSpent(st) { _gsr_(); return (st.practice || 0) + ((st.make && st.make.chars) || 0); }   // [VC_BUDGET] 연습 + 줄 만들기 글자
/* ★★[VOICE_CLONE_0928 코워크 0928 8장 · 7-2] 0927 판을 확정판에 맞췄다.
   · 스위치 VOICE_CLONE · PRACTICE_READ = off · studio · on(studio 는 VOICE_STUDIO_CODES 의 시험 예식만) · 키 TYPECAST_API_KEY(스크립트 속성 · 값은 사장님이 직접)
   · 확인 문장은 서버가 뽑는다(op=phrase · 다시 읽으면 새로 뽑음) · 읽은 녹음과 함께 남겨 관리 화면에서 맞춰 듣는다
   · 다시 만들 때: 새 목소리를 먼저 만들고, 된 뒤에 앞 목소리를 지운다(실패해도 앞 목소리로 계속) · 업체 쪽 지우기가 실패하면 retry 목록 → 매일 다시
   · 만든 소리(줄 · 연습)는 같은 글 · 목소리 · 빠르기면 다시 만들지 않는다(드라이브 «AI» 하위 폴더에 둔다 · 관리 화면 목록에 섞이지 않게)
   · 예식 다음 날: 업체 목소리 · 읽은 녹음 · 연습 소리 지우기(purgeVoiceClones · aiDaily 가 매일 부른다) · 30일: 안내 소리 파일(purgeRitualFiles · 종전)
   · 글 · 소리는 로그 · 시트에 남기지 않는다 — 쓴 글자 수만 AI 비용 기록(접점 «목소리»)에 */
function _vcMode(p, name, legacy) { _gsr_(); var m = String(p.getProperty(name) || '').trim().toLowerCase(); if (m === 'on' || m === 'studio' || m === 'off') return m; return p.getProperty(legacy) === 'Y' ? 'on' : 'off'; }   // [VOICE_UP_FROM] off · studio · on (옛 'Y' 는 on)
function _vcCfg_(code) { /* [B19_LOCK 2026-10-09] 열쇠가 든 설정 · 서버 코드 안에서만(이름 끝 _) */ /* [VOICE_UP_FROM] off · studio · on — studio 는 VOICE_STUDIO_CODES 의 시험 예식에서만 */ var p = PropertiesService.getScriptProperties(), st = _voiceStudio(code), cm = _vcMode(p, 'VOICE_CLONE', 'VOICE_CLONE_ENABLED'), tm = _vcMode(p, 'PRACTICE_READ', 'PRACTICE_TTS_ENABLED');
  return { clone: cm === 'on' || (cm === 'studio' && st), tts: tm === 'on' || (tm === 'studio' && st), mode: { clone: cm, read: tm }, key: p.getProperty('TYPECAST_API_KEY') || '', lufs: +(p.getProperty('VOICE_TARGET_LUFS') || -16) || -16,
    def: { m: p.getProperty('TYPECAST_VOICE_M') || p.getProperty('TYPECAST_VOICE_GROOM') || '', f: p.getProperty('TYPECAST_VOICE_F') || p.getProperty('TYPECAST_VOICE_BRIDE') || '', om: p.getProperty('TYPECAST_VOICE_OM') || p.getProperty('TYPECAST_VOICE_FAMILY') || '', of: p.getProperty('TYPECAST_VOICE_OF') || p.getProperty('TYPECAST_VOICE_FAMILY') || '' } }; }   // [VOICE_CLONE_0928] 연습 기본 목소리 넷(남 · 여 · 윗세대 남 · 윗세대 여 · 7-2)
function _vcSt(code) { _gsr_(); var v = PropertiesService.getScriptProperties().getProperty('VC_' + code); try { return JSON.parse(v || '{}') || {}; } catch (e) { return {}; } }
function _vcPut(code, st) { _gsr_(); PropertiesService.getScriptProperties().setProperty('VC_' + code, JSON.stringify(st)); }
/* ★★[VC_STATE_MERGE 2026-10-04 사장님 «글 2 를 읽고 만들기를 누르니 '확인 문장을 먼저 받아 주세요'»] 목소리 상태는 스크립트 속성 한 칸(VC_<코드>)이다.
   종전에는 요청마다 «처음에 읽은 상태»를 통째로 다시 썼다 — 신랑 AI 줄 만들기(make · 타입캐스트 몇 초)가 도는 사이 신부 확인 문장(phrase)이 저장되면,
   make 가 끝나며 옛 상태로 덮어 신부 문장이 지워졌다(lost update). 이제 쓰기 직전에 잠그고 다시 읽어, 이 요청이 바꾼 칸만 얹는다(세 갈래 합치기).
   숫자(글자 수 · 만든 수)는 바꾼 만큼만 더한다 · 바꾸지 않은 칸은 다른 요청이 쓴 값을 그대로 둔다 */
function _vcM3(f, b, m, k0, cnt) { _gsr_();   // k0 = 이 칸의 이름(아래 셋은 이름으로 가른다) · cnt = 줄마다 센 수(per) 안의 칸
  var isO = function (v) { return v && typeof v === 'object' && !Array.isArray(v); };
  /* ★[VC_RETRY_MERGE 2026-10-09 A~Z 점검 2라운드 E2-2] retry(업체 지우기 실패 목록)는 «더하고 빼기»로 합친다 — 지금 목록에 이 요청이 더한 것은 더하고 · 뺀 것만 뺀다.
     배열은 «바뀐 쪽이 통째로 이김»이라, 같은 때 다른 요청(지우기)이 넣은 실패분을 늦게 끝난 요청이 덮어 업체에 목소리가 남고 다시 지울 길이 없었다 */
  if ((k0 === 'retry' || k0 === 'rdOld') && Array.isArray(m)) { /* [VC_RD_OLD] 옛 읽은 녹음 지울 목록도 같은 «더하고 빼기» */ var fa = Array.isArray(f) ? f : [], ba = Array.isArray(b) ? b : [], ro = [];
    fa.forEach(function (v) { if (ro.indexOf(v) < 0 && !(ba.indexOf(v) > -1 && m.indexOf(v) < 0)) ro.push(v); });
    m.forEach(function (v) { if (ro.indexOf(v) < 0 && ba.indexOf(v) < 0) ro.push(v); }); return ro; }
  /* ★[VC_JOB_OWN 2026-10-09 E2-6] 작업표는 그 만들기의 것 — 다른 만들기가 표를 새로 걸었으면(jid 가 바뀜) 앞 만들기의 끝 · 취소를 얹지 않는다(취소된 표 뒤 바로 새 만들기) */
  if (k0 === 'job' && isO(f) && isO(b) && String(f.jid || '') !== String(b.jid || '')) return f;
  /* ★[VC_PHRASE_OWN 2026-10-09 E2-2] 확인 문장을 다 쓴(비우는) 요청은 자기가 읽은 문장만 비운다 — 그사이 새로 뽑은 문장(지운 뒤 다시 받기)은 둔다 */
  if (k0 === 'phrase' && m == null && isO(f) && isO(b) && String(f.t || '') !== String(b.t || '')) return f;
  if (isO(m) && isO(f) && (isO(b) || b == null)) { b = b || {}; var o = {}, k; for (k in f) o[k] = f[k];
    for (k in m) o[k] = _vcM3(f[k], b[k], m[k], k, k0 === 'per'); for (k in b) if (!(k in m)) delete o[k]; return o; }
  /* ★[VC_CNT_ZERO 2026-10-30 GPT 2차 점검 8] 세는 칸(연습 글자 · 만들기 글자 · 만든 수 · 줄마다 센 수 · 횟수)은 처음 생길 때도 0 에서 더한다 —
     종전엔 읽을 때 칸이 없었으면(b 없음) «바뀐 쪽이 이김»으로 떨어져, 같은 때 처음 센 두 요청이 80 + 80 을 80 으로 덮었다 */
  /* ★[MS_SET 2026-10-30 GPT 16차 점검(고객) 16-04] 더하기는 세는 칸에만 — 시각(purgedMs · practiceMs · purgePendMs · phrase.ms 같은 천분의 1초)은 «바꾼 쪽이 정한 값»이다.
       종전엔 숫자면 다 더해, 앞서 정리한 때가 있는 채 두 정리가 겹치면 정리1 + 정리2 − 앞 정리가 되어 «지운 때»가 한 시간쯤 뒤로 밀렸고 그 사이 만든 연습 소리가 «지우기 전»으로 읽혀 남았다 */
  var isCnt = cnt || { practice: 1, chars: 1, total: 1, tries: 1 }[k0] === 1;
  if (isCnt && typeof m === 'number' && (typeof b === 'number' || b == null) && (typeof f === 'number' || f == null)) return (+f || 0) + (m - (+b || 0));   // [MS_SET] 세는 칸만
  if (JSON.stringify(m) === JSON.stringify(b)) return f;
  return m; }
function _vcSave(code, base, mine, guard) { _gsr_();   // [VC_STATE_MERGE]
  /* ★[VC_SAVE_NOLOCK 2026-10-08 목소리 1라운드 78] 잠금을 못 잡아도 통째로 덮지 않고 합쳐 쓴다 — 종전엔 처음 읽은 상태로 덮어 다른 분 확인 문장이 지워졌다(10/04 증상 그대로) */
  /* [VC_DEL_STOP 2026-10-09] guard(다시 읽은 지금 상태)가 참이면 쓰지 않고 'stop' — 만들기 끝이 «잠근 채 다시 읽은 상태»로 지우기를 한 번 더 본다 */
  /* ★[VC_SAVE_BUSY 2026-10-30 GPT 2차 점검 7] 잠금을 못 잡으면 쓰지 않고 'busy' — 잠금 없이 합쳐 쓰면(위 VC_SAVE_NOLOCK) 같은 때 잠근 채 쓴 다른 요청(신랑 · 신부 확인 문장)을 덮었다.
     부르는 쪽이 «다른 처리가 진행 중이에요»(코드 V1)로 돌려준다 — 다시 누르면 된다 */
  var lock = LockService.getScriptLock(); try { lock.waitLock(10000); } catch (e) { return 'busy'; }
  try { var f1 = _vcSt(code); if (guard && guard(f1)) return 'stop'; _vcPut(code, _vcM3(f1, base, mine)); } finally { try { lock.releaseLock(); } catch (e) {} } }
/* ★[VC_HOLD 2026-10-30 GPT 2차 점검 9] 예식당 글자 예산 — 업체에 묻기 «전에» 잠근 채 남은 글자를 보고 그만큼 미리 센다(n < 0 은 못 쓴 만큼 돌려주기).
   종전엔 각 요청이 처음 읽은 상태로 한도를 보고 끝난 뒤에 더해, 20만 자 근처에서 같은 때 두 건이 같은 남은 글자를 보고 둘 다 지나갔다.
   kind = 'practice'(연습 읽기) · 그 밖은 줄 만들기(make.chars). 'ok' · 'limit'(넘침 · 아무것도 안 바꿈) · 'busy'(잠금 못 잡음 · 아무것도 안 바꿈).
   돌려주기가 잠금을 못 잡으면 그대로 둔다(덜 쓴 것으로 세는 쪽 · 넘치는 쪽이 아니다) · 저장본(VC_CACHE_FIRST)은 미리 세지 않는다 */
function _vcHold(code, n, kind) { _gsr_();   // [VC_HOLD]
  n = +n || 0; if (!n) return 'ok';
  var lock = LockService.getScriptLock(); try { lock.waitLock(10000); } catch (e) { return 'busy'; }
  try { var cur = _vcSt(code);
    if (n > 0 && _vcSpent(cur) + n > VC_LIM.budget) return 'limit';
    if (kind === 'practice') { cur.practice = Math.max(0, (cur.practice || 0) + n); if (n > 0) { cur.practiceAt = fmtKST(new Date()); cur.practiceMs = Date.now(); } }   // [VC_DEC_1030_4] 마지막 활동(예식일 없는 예식의 90일 보관) · [PRACTICE_MS] 천분의 1초까지(분 단위로는 정리와 같은 분의 새 연습이 «지웠다»에 묻혔다)
    else { cur.make = cur.make || { total: 0, per: {} }; cur.make.chars = Math.max(0, (cur.make.chars || 0) + n); }
    _vcPut(code, cur); return 'ok'; }
  finally { try { lock.releaseLock(); } catch (e) {} } }
function _vcFetch(cfg, method, path, opt) { _gsr_(); opt = opt || {}; var o = { method: method, headers: { 'X-API-KEY': cfg.key }, muteHttpExceptions: true };
  if (opt.json) { o.contentType = 'application/json'; o.payload = JSON.stringify(opt.json); } else if (opt.form) o.payload = opt.form;
  var r = UrlFetchApp.fetch(VC_BASE + path, o), c = r.getResponseCode();
  if (c === 429 || c === 503) { Utilities.sleep(1500); r = UrlFetchApp.fetch(VC_BASE + path, o); c = r.getResponseCode(); }   // [VOICE_CLONE_0928] 너무 잦음 · 바쁨은 잠깐 뒤 한 번 다시
  return { code: c, r: r }; }
var VC_DOWN = '지금은 AI 목소리를 만들 수 없어요. 잠시 뒤 다시 해 보시거나 직접 녹음으로 준비해 주세요', VC_REC_BAD = '이 녹음으로는 목소리를 만들지 못했어요. 조용한 방에서 처음부터 다시 읽어 주세요', VC_JOB_MS = 400000, VC_DEL_STOPPED = '지우기를 눌러 만들던 목소리도 지웠어요', VC_DEL_BUSY = '다른 처리가 진행 중이에요 · 잠시 뒤 다시 눌러 주세요';   // [VC_DEL_STOP] 만드는 사이 지우기가 이김 · [VC_ENROLL_BADREC] 업체가 녹음을 받지 않음 · [VC_ENROLL_JOB] 만들기 한 번의 끝 한계(GAS 한 번 실행은 6분을 못 넘는다 · 그보다 오래면 죽은 작업) · [VC_DEL_LOCKED] 지우기 잠금을 못 잡음(D1 · 1 = 몰림 · 메일 단추와 같은 말)
function _vcErr(code, c, op, why) { _gsr_();   // [VOICE_CLONE_0928] 8-3 오류 — 422 만 따로 · 402(크레딧) · 403(칸 넘침)은 관리자 메일(하루 한 통)
  /* ★[VC_WHY 2026-09-28 사장님 WNJK3Y 실측 «지금은 AI 목소리를 만들 수 없어요»] 종전엔 402 · 403 말고는 까닭을 어디에도 안 남겨 «왜 안 되는지»를 아무도 몰랐다.
     이제 모든 실패를 ①스크립트 속성 VCERR_<코드>(마지막 한 건 · 관리 화면 «이 예식 AI 목소리»에 보인다) ②관리자 메일(예식 · 코드별 하루 한 통)에 남긴다.
     남기는 것은 HTTP 코드 · 업체가 돌려준 오류 글(200자)뿐 — 두 분의 글 · 소리는 남기지 않는다. */
  var W = { at: fmtKST(new Date()), op: op || '', http: c || 0, msg: String(why || '').slice(0, 200) };
  try { PropertiesService.getScriptProperties().setProperty('VCERR_' + code, JSON.stringify(W)); } catch (e) {}
  try { console.warn('[VC_WHY] ' + code + ' ' + W.op + ' HTTP ' + W.http + ' ' + W.msg); } catch (e) {}
  /* ★[VC_ENROLL_BADREC 2026-10-08 시뮬레이션 vc-enroll-sim tc-422 · tc-400-long] 목소리 만들기에서 422 가 «이 줄 글에 소리로 읽기 어려운 글자가 있어요 · 글을 고쳐…»였다(줄 만들기 문구) —
     만들기에는 고칠 글이 없다. 400 · 413 · 415 는 «잠시 뒤 다시 눌러 주세요(V4)»였는데 같은 녹음을 다시 보내면 또 거절된다.
     업체 안내[요약 · 공식 문서 typecast.ai/docs custom-voices create-instant-clone]: 녹음은 WAV · MP3 한 개 · 25MiB 이하 · 5~150초 · 실패는 대개 소리 파일 문제라 새 녹음으로.
     그래서 처음부터 다시 읽게 하고(화면이 글 1 로 돌린다) 관리자에게 하루 한 통 — 같은 거절이 이어지면 요청 모양(모델 · 형식) 문제일 수 있다 */
  if (op === 'enroll' && c >= 400 && c < 500 && c !== 401 && c !== 402 && c !== 403 && c !== 429) {
    _vcAlert('vcrec_' + code + '_' + c, '타입캐스트가 녹음을 받지 않았어요 · enroll · HTTP ' + c + (W.msg ? ' · ' + W.msg : '') + ' · 예식 ' + code + ' · 고객 화면은 «처음부터 다시 읽어 주세요»(코드 V0) · 이어지면 요청 모양(모델 · 형식)을 확인해 주세요');
    return { ok: false, bad: true, kind: 'rec', http: c, ecode: 'V0', _why: W.msg, error: VC_REC_BAD }; }
  if (c === 422) return { ok: false, bad: true, error: '이 줄 글에 소리로 읽기 어려운 글자가 있어요. 글을 고치거나 직접 녹음해 주세요' };
  /* ★[ERR_CODE_GAS · VC_DOWN_KIND 2026-10-07] 화면이 원인별 한 줄 + 코드(V1 몰림 · V2 요금제 · V4 그 밖)로 보이게 kind · http · ecode 를 싣는다.
     HTTP 가 없으면 업체가 거절한 것이 아니다(드라이브 · 업체 연결 실패) — 종전엔 관리자 메일이 그것도 «타입캐스트가 거절했어요»라고 했다 */
  var _kind = (c === 429 || c === 503) ? 'busy' : (c === 401 || c === 402 || c === 403) ? 'plan' : 'fail';
  _vcAlert('vcerr_' + code + '_' + (c || 0), (c ? '타입캐스트가 거절했어요' : '서버 · 드라이브 · 업체 연결 오류') + ' · ' + (W.op || '?') + ' · HTTP ' + (c || '없음') + (W.msg ? ' · ' + W.msg : '') + ' · 예식 ' + code
    + (c === 402 ? ' · 크레딧이 모자라요 · 요금제를 확인해 주세요' : c === 403 ? ' · 목소리 칸이 찼거나 요금제가 복제를 허용하지 않아요' : c === 401 ? ' · 키가 맞지 않아요' : ''));
  return { ok: false, down: true, kind: _kind, http: c || 0, ecode: 'V' + ({ busy: 1, plan: 2, fail: 4 })[_kind], _why: W.msg, error: VC_DOWN }; }   // [ERR_CODE_GAS]
function _vcGate(code, cfg, op, kind) { _gsr_();   // ★[VC_GATE_WHY 2026-09-28 WNJK3Y 실측] 확인 문장 단계에서 «지금은 AI 목소리를 만들 수 없어요»가 떴는데 기록이 없었다 — 문 앞에서 막힌 까닭도 VCERR_ 에(메일은 안 보낸다 · 설정 문제라)
  var m = cfg.mode[kind], why = !cfg.key ? 'TYPECAST_API_KEY 가 비어 있어요' : m === 'off' ? (kind === 'read' ? 'PRACTICE_READ' : 'VOICE_CLONE') + ' 가 off 예요(studio 또는 on 이어야 해요)' : m === 'studio' ? 'VOICE_STUDIO_CODES 에 ' + code + ' 가 없어요' : '스위치가 막혀 있어요';
  try { PropertiesService.getScriptProperties().setProperty('VCERR_' + code, JSON.stringify({ at: fmtKST(new Date()), op: op || '', http: 0, msg: '문 앞에서 막힘 · ' + why })); } catch (e) {}
  return { ok: false, down: true, kind: 'gate', ecode: 'V3', _why: why, error: VC_DOWN }; }   // [ERR_CODE_GAS] 스위치 · 시험 예식 목록 · 키 = 설정(3)
function _vcWhy(x) { _gsr_();   // [VC_WHY] 업체 오류 글 — JSON 이면 detail · message · error 를 · 아니면 앞 200자
  var t = ''; try { t = String(x.r.getContentText() || ''); } catch (e) { return ''; }
  try { var j = JSON.parse(t), m = j.detail || j.message || j.error || j.msg || ''; if (m) return (typeof m === 'string' ? m : JSON.stringify(m)).slice(0, 200); } catch (e) {}
  return t.slice(0, 200); }
function vcLastErrors() { _requireAdmin();   // [VC_WHY] GAS 편집기에서 80_production 파일을 열고 → vcLastErrors 실행 · 예식마다 마지막 실패 한 건을 로그로(발송 · 변경 없음)
  var all = PropertiesService.getScriptProperties().getProperties(), out = [];
  Object.keys(all).forEach(function (k) { if (!/^VCERR_/.test(k)) return; var w = {}; try { w = JSON.parse(all[k]) || {}; } catch (e) {} out.push(k.slice(6) + ' · ' + (w.at || '') + ' · ' + (w.op || '') + ' · ' + (w.http ? 'HTTP ' + w.http : /^문 앞/.test(w.msg || '') ? '설정' : '연결 실패') + ' · ' + (w.msg || '(업체 글 없음)')); });   // [VC_GATE_WHY] 설정으로 막힌 것은 HTTP 가 없다
  Object.keys(all).forEach(function (k) { if (!/^VCSLOW_/.test(k)) return; var w = {}; try { w = JSON.parse(all[k]) || {}; } catch (e) {} out.push(k.slice(7) + ' · ' + (w.at || '') + ' · 느린 만들기 ' + (w.sec || '?') + '초 · ' + (w.lines || '?') + '줄(새로 ' + (w.fresh || 0) + ')'); });   // [VC_PAR] 화면이 먼저 포기했을 수 있는 것
  Logger.log(out.length ? out.join('\n') : '실패 기록 없음'); return out; }
function _vcAlert(tag, text) { _gsr_(); var p = PropertiesService.getScriptProperties(), k = 'VCALERT_' + tag, d = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  if (p.getProperty(k) === d) return; p.setProperty(k, d); try { if (typeof _nfAdminLineEmail === 'function') _nfAdminLineEmail('[두 분 목소리] ' + text); } catch (e) {} }
function _vcCharLog(n, surface) { _gsr_(); /* [DN_ADMIN_1204] surface = 비용표 접점(기본 «목소리» · 이름판 만들기는 «이름판» — 4-1 _dnMake_ 가 부른다) */ if (!(n > 0)) return; var p = PropertiesService.getScriptProperties(), k = 'VCCHARS_' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM');
  /* ★[VC_CNT_ZERO 2026-10-30 GPT 2차 점검 8] 이번 달 글자도 잠근 채 더한다 — 같은 때 두 줄이 같은 값을 읽어 하나가 빠졌다. 잠금을 못 잡으면 그래도 더한다(관리 화면 통계 · 고객 상태가 아니다) */
  var lk = LockService.getScriptLock(), held = false; try { lk.waitLock(5000); held = true; } catch (e) {}
  var tot = 0; try { tot = (+p.getProperty(k) || 0) + n; p.setProperty(k, String(tot)); } finally { if (held) { try { lk.releaseLock(); } catch (e) {} } }
  /* ★[VC_DEC_1030_6 2026-10-30 사장님 «추천대로»] 이번 달 계정 글자가 기준(VC_MONTH_CHARS · 없으면 VC_LIM.month)의 70% 를 넘으면 관리자 메일 한 달 한 통(VCWARN70_<달> 표시 · 이모지 없이) */
  try { _vcMonthWarn_(p, k.slice(8), tot); } catch (e) {}
  try { if (typeof handleAiCostLog === 'function') handleAiCostLog({ surface: String(surface || '목소리').slice(0, 16), model: 'typecast-' + VC_MODEL, in: n }); } catch (e) {} }   // 글자 수만 · 글은 남기지 않는다
function _vcMonthCap_(p) { var c = +((p || PropertiesService.getScriptProperties()).getProperty('VC_MONTH_CHARS') || 0); return c > 0 ? c : VC_LIM.month; }   // [VC_DEC_1030_6] 이번 달 계정 글자 기준
function _vcMonthWarn_(p, ym, tot) {   // [VC_DEC_1030_6] 70% 넘음 — 한 달 한 통 · 표시를 먼저 적고 보낸다(같은 달에 두 번 가지 않게)
  var cap = _vcMonthCap_(p), wk = 'VCWARN70_' + ym; if (!(tot >= cap * 0.7) || p.getProperty(wk)) return false;
  p.setProperty(wk, fmtKST(new Date()));
  if (typeof _nfAdminEmail === 'function') _nfAdminEmail('[두 분 목소리] 이번 달 AI 글자 70% 넘음 · ' + ym, '<p>이번 달 AI 목소리 글자가 ' + Number(tot).toLocaleString() + ' / ' + Number(cap).toLocaleString() + ' 자예요(70% 넘음).</p><p>요금제 크레딧을 확인해 주세요 · 이 메일은 이 달에 한 번만 가요.</p>', { head: '이번 달 AI 글자 70% 넘음' });
  return true; }
function _vcTts(cfg, voiceId, text, tempo, pause) { _gsr_();
  /* [PAUSE_STEP] remove_silence_ms = 남겨 둘 쉼의 최대 길이 — 종전엔 늘 150 */
  /* ★[VC_TTS_422 2026-09-28 WNJK3Y 실측] 목소리는 만들어졌는데 줄 읽기가 두 줄 다 422 — prompt 를 { preset: 'normal' } 으로 보냈다.
     ssfm-v30 의 prompt 는 { emotion_type: 'preset', emotion_preset: 'normal' } 모양이다(typecast-go PresetPrompt). 기본이 «보통»이라 아예 빼는 것이 가장 안전하다 — 다시 넣지 말 것 */
  var x = _vcFetch(cfg, 'post', '/v1/text-to-speech', { json: { voice_id: voiceId, text: text, model: VC_MODEL, language: 'kor', output: { target_lufs: cfg.lufs, remove_silence_ms: pause || 150, audio_tempo: tempo || 1, audio_format: 'mp3' } } });
  if (x.code !== 200) { var e = new Error('tts ' + x.code); e.http = x.code; e.why = _vcWhy(x); throw e; }   // [VC_WHY]
  _vcCharLog(String(text).length);
  return x.r.getBlob().getBytes(); }
function _vcAiFolder(code) { _gsr_(); var f = _rfFolderFor(code), it = f.getFoldersByName('AI'); return it.hasNext() ? it.next() : f.createFolder('AI'); }   // 관리 화면 목록(adminRitualFiles)은 하위 폴더를 안 본다
function _vcHash(s) { _gsr_(); return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)).slice(0, 22); }
/* [VC_PAR] _vcCached 를 둘로 나눴다 — 저장본 찾기(_vcCacheGet) · 업체에 물을 요청(_vcTtsReq). 열쇠 · 요청 모양은 _vcCached · _vcTts 와 같다(이미 만든 소리가 그대로 맞는다) */
function _vcCacheGet(code, pre, voiceId, text, tempo, pause) { _gsr_(); pause = pause || 150;
  var nm = pre + ' · ' + _vcHash(voiceId + '|' + tempo + '|' + (pause === 150 ? '' : 'p' + pause + '|') + text) + '.mp3', fo = _vcAiFolder(code), it = fo.getFilesByName(nm);
  while (it.hasNext()) { var f0 = it.next(); if (!f0.isTrashed()) return { b64: Utilities.base64Encode(f0.getBlob().getBytes()), nm: nm, fo: fo }; }
  return { b64: '', nm: nm, fo: fo }; }
function _vcTtsReq(cfg, voiceId, text, tempo, pause) { _gsr_();
  return { url: VC_BASE + '/v1/text-to-speech', method: 'post', headers: { 'X-API-KEY': cfg.key }, muteHttpExceptions: true, contentType: 'application/json',
    payload: JSON.stringify({ voice_id: voiceId, text: text, model: VC_MODEL, language: 'kor', output: { target_lufs: cfg.lufs, remove_silence_ms: pause || 150, audio_tempo: tempo || 1, audio_format: 'mp3' } }) }; }
function _vcCached(code, pre, voiceId, text, tempo, cfg, pause) { _gsr_();   // 같은 글 · 목소리 · 빠르기 · 쉼 → 만들어 둔 것 [VOICE_CLONE_0928]
  /* [PAUSE_STEP] 열쇠에 쉼을 넣는다 — 150(종전 값)이면 옛 열쇠 그대로라 이미 만든 소리가 맞는다 */
  pause = pause || 150;
  var nm = pre + ' · ' + _vcHash(voiceId + '|' + tempo + '|' + (pause === 150 ? '' : 'p' + pause + '|') + text) + '.mp3', fo = _vcAiFolder(code), it = fo.getFilesByName(nm);
  while (it.hasNext()) { var f0 = it.next(); if (!f0.isTrashed()) return { hit: true, b64: Utilities.base64Encode(f0.getBlob().getBytes()) }; }
  var bytes = _vcTts(cfg, voiceId, text, tempo, pause); try { fo.createFile(Utilities.newBlob(bytes, 'audio/mpeg', nm)); } catch (e) {}
  return { hit: false, b64: Utilities.base64Encode(bytes) }; }
var VC_COLOR = ['파란', '노란', '빨간', '하얀', '초록', '까만', '분홍', '하늘색'], VC_THING = ['우산', '연필', '컵', '의자', '모자', '시계', '편지', '가방', '장갑', '공책', '사과', '종이배'];
/* ★[TEMPO_STEP 2026-10-03 사장님 «말 빠르기를 더 세밀하게»] 화면이 «말 빠르기 [−] 0 [＋]»(−0.3 ~ +0.3 · 0.1 걸음)로 바뀌었다.
   종전엔 '0.9' · '1' · '1.1' 세 값만 받고 나머지는 1 로 떨어뜨렸다 — 새 화면의 1.2 가 조용히 «보통»으로 만들어진다.
   숫자로 읽고 0.7 ~ 1.3 에 묶고 0.1 단위로 맞춘다 · 읽을 수 없으면 1. 캐시 열쇠(_vcCached · voiceId|tempo|text)는 그대로 —
   0.9 · 1 · 1.1 은 전과 같은 숫자라 이미 만든 소리가 그대로 맞는다 */
function _vcTempo(v) { _gsr_();
  /* [TEMPO_STEP] · [TEMPO_WIDE 2026-10-04] 화면 −1.0 ~ +1.0 = 빠르기 0.5 ~ 1.5(1 + 0.5 × 값) · 0.05 걸음(타입캐스트 audio_tempo 는 0.5 ~ 2.0 «말 속도 배수» · 클수록 빠르다) */
  var x = parseFloat(v); if (!isFinite(x)) x = 1;
  x = Math.min(1.5, Math.max(0.5, x));
  return Math.round(x * 20) / 20;
}
/* ★[PAUSE_STEP 2026-10-04 사장님 «문장 사이 쉼이 너무 짧다»] 문장 사이 쉼 = remove_silence_ms(남겨 둘 쉼 상한 · ms) — 정한 넷만 받는다 · 안 보낸 옛 화면은 150(종전 값) */
function _vcPause(v) { _gsr_();
  /* [PAUSE_STEP] */
  var x = parseInt(v, 10);
  return [150, 350, 600, 900].indexOf(x) > -1 ? x : 150;
}
function _vcKoNum(n) { _gsr_(); var D = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'], t = Math.floor(n / 10), o = n % 10; return (t > 1 ? D[t] : '') + (t ? '십' : '') + D[o]; }
function _vcNewPhrase() { _gsr_();   // [VOICE_CLONE_0928] 확인 문장 — 오늘 날짜 + 색 · 물건 둘(8-2). 예) 오늘은 구월 이십팔일, 파란 우산과 노란 연필.
  var d = new Date(), m = +Utilities.formatDate(d, 'Asia/Seoul', 'M'), dd = +Utilities.formatDate(d, 'Asia/Seoul', 'd'), R = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  var c1 = R(VC_COLOR), c2 = R(VC_COLOR), t1 = R(VC_THING), t2 = R(VC_THING); while (c2 === c1) c2 = R(VC_COLOR); while (t2 === t1) t2 = R(VC_THING);
  var last = t1.charCodeAt(t1.length - 1) - 0xAC00, pt = (last >= 0 && last % 28) ? '과' : '와';
  return '오늘은 ' + (m === 6 ? '유' : m === 10 ? '시' : _vcKoNum(m)) + '월 ' + _vcKoNum(dd) + '일, ' + c1 + ' ' + t1 + pt + ' ' + c2 + ' ' + t2 + '.'; }
function _vcDelVoice(cfg, st, vid) { _gsr_(); if (!vid) return; var ok = false;   // 업체 쪽 지우기 — 204 · 404(이미 없음)면 끝 · 아니면 retry 목록
  /* ★[VC_DEL_NOKEY 2026-10-08 목소리 1라운드 85] 키가 비어 있으면 업체에 못 물으니 retry 에 남긴다 — 종전엔 그냥 돌아가 상태에서만 지워지고 업체 목소리를 잃었다(아무도 다시 안 지움) */
  if (!cfg.key) { st.retry = (st.retry || []).filter(function (v) { return v !== vid; }); st.retry.push(vid); return; }
  try { var x = _vcFetch(cfg, 'delete', '/v1/custom-voices/' + encodeURIComponent(vid)); ok = x.code === 204 || x.code === 200 || x.code === 404; } catch (e) {}
  st.retry = (st.retry || []).filter(function (v) { return v !== vid; }); if (!ok) st.retry.push(vid); }
/* ★[VC_DEL_STOP 2026-10-09 점검 E-4] «지우기»는 잠근 채 다시 읽은 상태에서 — 지울 목소리를 모아 상태에서 비우고, 그 분의 도는 만들기(다시 녹음) 작업표에 «취소»를 적는다.
   만들기는 업체가 1~2분 걸린다 · 그 끝(_vcEnrollAfter)은 이 표시(job.cancel · delAt)를 보면 새 목소리를 업체에서 지우고 저장하지 않는다(지우기 약속 · 개인정보).
   화면은 만드는 중 «지우기»를 잠갔다 — 이것은 다른 기기 · 탭에서 오는 지우기의 받침이다. 업체 쪽 지우기는 부르는 쪽이 잠금 밖에서 한다(_vcDelVoice) */
function _vcDelMark(code, ws) { _gsr_();
  /* ★[VC_DEL_LOCKED 2026-10-09 A~Z 점검 2라운드 E2-5] 잠금을 못 잡으면 쓰지 않고 null — 부르는 쪽이 «다른 처리가 진행 중이에요»(D1)로 돌려준다(다시 누르면 된다).
     종전엔 잠금 없이 바로 써서, 잠근 채 다시 읽고 저장하는 만들기와 엇갈려 지운 목소리가 되살아나거나 업체에 남았다 */
  var lock = LockService.getScriptLock(); try { lock.waitLock(10000); } catch (e) { return null; }
  try { var cur = _vcSt(code), t = Date.now(), at = fmtKST(new Date()), out = { ids: [], gone: [], stop: [], rpend: [] };
    ws.forEach(function (w) { if (w !== 'groom' && w !== 'bride') return; var p = cur[w]; if (!p) return; p.delAt = t;   // [VC_DEL_STOP] 이 때보다 먼저 시작한 만들기는 저장하지 않는다(작업표가 없는 만들기의 받침) · [VC_WHO_FIRST] 두 분 칸만
      var j = p.job; if (j && j.jid && !j.end && t - (+j.at || 0) < VC_JOB_MS) { j.cancel = t; out.stop.push(w); }
      /* ★[VC_DEL_PEND 2026-10-30 GPT 2차 점검 2] 지울 목소리는 retry 에 «먼저» 올려 둔다 — 업체가 지웠다고 답해야 빠진다(_vcDelVoice).
         그 사이 저장이 막히거나 업체가 실패해도 목소리는 쓰이지 않고(voiceId 비움) 매일 지우기가 다시 묻는다 · delId = 그 분이 지운 목소리(상태 «지우는 중»을 가른다) */
      if (p.voiceId) { out.ids.push(p.voiceId); cur.retry = (cur.retry || []).filter(function (v) { return v !== p.voiceId; }); cur.retry.push(p.voiceId); p.delId = p.voiceId; p.voiceId = ''; p.deleted = at; out.gone.push(w); }
      else if (p.modelOff) { p.deleted = at; delete p.modelOff; out.gone.push(w); }   // [MODEL_OFF_DEL] 7일 전 모델만 지운 분이 «지우기»를 누르면 — 업체 쪽은 이미 지웠다(retry 그대로) · 남은 읽은 녹음은 아래에서 · 카드는 «지웠어요»
      /* ★[VC_READ_DEL 2026-10-30 GPT 2차 점검 1] 그 분 목소리를 지우면 그 분이 읽은 녹음(드라이브)도 함께 휴지통으로 — 동의 화면이 «읽은 녹음도 바로 지울 수 있어요»라고 안내한다.
         종전엔 업체 목소리만 지우고 읽은 녹음은 예식 다음 날까지 남았다. 못 보내면 id 를 남기고 del 표시(매일 지우기가 다시) */
      if (!_vcReadTrash(p, at)) out.rpend.push(w); });
    _vcPut(code, cur); return out; }
  finally { try { lock.releaseLock(); } catch (e) {} } }
/* ★[VC_READ_DEL 2026-10-30 GPT 2차 점검 1 · 4] 읽은 녹음 휴지통 — 보냈거나 이미 없으면 true(기록 {gone}) · 드라이브가 실패하면 false(id 를 남기고 del 표시).
   종전엔 실패해도 id 를 지우고 «지웠다»를 적어, 매일 지우기의 다시 대상에서 빠지고 마이페이지가 «지웠어요»라고 했다 */
function _vcReadTrash(p, at) { _gsr_();   // [VC_READ_DEL]
  var o = _vcRdOldTrash_(p);   // [VC_RD_OLD] 앞서 못 지운 옛 읽은 녹음도 함께
  if (!p || !p.read || !p.read.id) return o;
  try { DriveApp.getFileById(p.read.id).setTrashed(true); }
  catch (e) { var m = String(e && e.message || e); if (!/not found|could not be found|No item|찾을 수 없/i.test(m)) { p.read.del = p.read.del || at; return false; } }
  p.read = { gone: at }; return o; }
/* ★[VC_RD_OLD 2026-10-30 GPT 4차 점검 4-02] 옛 읽은 녹음(rdOld) 휴지통 — 다 보냈거나 이미 없으면 true · 못 보낸 것만 남긴다 */
function _vcRdOldTrash_(p) {
  if (!p || !p.rdOld || !p.rdOld.length) return true; var keep = [];
  p.rdOld.forEach(function (id) { try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { var m = String(e && e.message || e); if (!/not found|could not be found|No item|찾을 수 없/i.test(m)) keep.push(id); } });
  if (keep.length) p.rdOld = keep; else delete p.rdOld; return !keep.length; }
/* ★[VC_PURGE_TRUE 2026-10-30 GPT 2차 점검 3 · 4] 아직 다 못 지운 것이 있나 — 업체 목소리(retry) · 읽은 녹음(del 표시). 연습 소리는 지울 때 센다(_vcPracticeTrash) */
function _vcPendOf(st) { _gsr_(); st = st || {};   // [VC_PURGE_TRUE]
  return !!((st.retry && st.retry.length) || ['groom', 'bride'].some(function (w) { return st[w] && ((st[w].read && st[w].read.id && st[w].read.del) || (st[w].rdOld && st[w].rdOld.length)); })); }   // [VC_RD_OLD]
function _vcPracticeTrash(code) { _gsr_(); var bad = 0;   // [VC_PURGE_TRUE] 연습 소리 휴지통 — 못 보낸 수(0 = 다 됨)
  try { var it = _vcAiFolder(code).getFiles(); while (it.hasNext()) { var f = it.next(); if (!/^연습 소리/.test(f.getName())) continue; try { if (!f.isTrashed()) f.setTrashed(true); } catch (e) { bad++; } } } catch (e) { bad++; }
  return bad; }
/* ★★[VC_ENROLL_JOB 2026-10-08 사장님 «두 분 목소리 만들기에서 녹음 후에 목소리 만들기 오류가 자주 · 모든 경우의 수 시뮬레이션 · 개선이 없을 때까지»]
   목소리 만들기(enroll)는 녹음(두 글 · 최대 2분 · 수 MB)을 올리고 업체가 복제하느라 1~2분 걸린다. 아이폰 사파리는 60초에 연결을 끊고 PC 마이페이지는 90초에 기다리기를 멈춘다.
   서버는 끊긴 뒤에도 끝까지 만들어 저장하는데, 화면은 그 결과를 알 길이 없었다(시뮬레이션 vc-enroll-sim 첫 라운드 21가지 중 4가지가 «서버는 만들었는데 화면은 실패»).
   이제 만들기마다 «작업표»(화면이 붙인 jid · 시작 · 끝 · 결과)를 상태(status)에 싣는다 — 화면은 끊기면 상태를 물어 «만들어졌나 · 실패했나 · 아직인가»를 정확히 안다.
   ★작업표에는 두 분의 글 · 소리를 싣지 않는다(결과 종류 · 코드 · 고객에게 보일 한 줄뿐) */
function _vcJobPub(j) { _gsr_(); if (!j || !j.jid) return null;   // [VC_ENROLL_JOB] 상태로 내보내는 모양 — age = 시작한 뒤 초
  /* ★[VC_CANCEL_PUB 2026-10-09 A~Z 점검 2라운드 B2-5] 지우기가 «취소»를 적은 만들기는 업체가 답하기 전이어도 «끝 · 취소»로 내보낸다 — 화면은 끝난 표를 이어받지 않고(지운 쪽 카드가 «만드는 중…»으로 바뀌지 않는다) · 기다리던 쪽은 바로 그 까닭을 본다 */
  if (j.cancel && !j.end) return { jid: String(j.jid), end: true, ok: false, kind: 'cancel', ecode: 'V0', error: VC_DEL_STOPPED, renewed: false, age: Math.max(0, Math.round((Date.now() - (+j.at || 0)) / 1000)) };
  return { jid: String(j.jid), end: !!j.end, ok: !!j.ok, kind: String(j.kind || ''), ecode: String(j.ecode || ''), error: j.end && !j.ok ? String(j.error || '') : '', renewed: !!j.renewed, age: Math.max(0, Math.round((Date.now() - (+j.at || 0)) / 1000)) }; }
/* ★[VC_ENROLL_ONE 2026-10-08 시뮬레이션 retry-during] 끊긴 첫 만들기가 서버에서 아직 도는데 다시 누르면(다른 탭 · 다른 기기 · 새로 고친 화면) 업체 목소리가 하나 더 생겼다 —
   둘 다 «처음에 읽은» 목소리를 앞 목소리로 알아 먼저 만든 쪽이 지워지지 않고 업체 칸(요금제 50칸)에 남았다. 잠그고 다시 읽어, 같은 분 만들기가 도는 중이면 겹쳐 시작하지 않는다 */
function _vcJobStart(code, who, jid) { _gsr_();
  /* ★[VC_JOB_BUSY 2026-10-30 GPT 2차 점검 6] 잠금을 못 받으면 시작하지 않는다({ lock }) — 종전엔 막지 않고 진행해, 두 탭이 같은 분을 동시에 만들면 업체 목소리가 둘 생기고 상태엔 하나만 남았다.
     부르는 쪽이 «다른 처리가 진행 중이에요»(V1) · 녹음은 그대로라 다시 누르면 된다 */
  var lock = LockService.getScriptLock(); try { lock.waitLock(10000); } catch (e) { return { lock: true }; }
  try { var cur = _vcSt(code), p = cur[who] || {}, j = p.job;
    /* ★[VC_CANCEL_FREE 2026-10-09 A~Z 점검 2라운드 E2-6] 지우기가 «취소»를 적은 표는 비킨다 — 업체가 아직 답하기 전이어도 그 만들기는 저장하지 않는다(VC_DEL_STOP · delAt).
       종전엔 취소된 표가 끝날 때까지(최대 VC_JOB_MS 400초) 새 녹음의 만들기를 «앞서 누른 만들기가 진행 중»으로 막았다 · 앞 만들기의 끝은 새 표를 덮지 않는다(_vcM3 VC_JOB_OWN) */
    if (j && !j.end && !j.cancel && j.jid !== jid && Date.now() - (+j.at || 0) < VC_JOB_MS) return { busy: j };
    p.job = { jid: jid, at: Date.now() }; cur[who] = p; _vcPut(code, cur); return { job: JSON.parse(JSON.stringify(p.job)) }; }
  finally { try { lock.releaseLock(); } catch (e) {} } }
/* [VC_ENROLL_JOB] 업체가 답한 «뒤» — 끝난 작업표 · 저장 · 앞 목소리 지우기. 업체 답(x) 또는 업체 호출 예외(xe)를 받는다.
   ★이 경계를 함수로 나눈 까닭 — 시뮬레이터(vc-enroll-sim)가 여기서 시간을 띄운다(업체가 1~2분 걸리는 동안 다른 요청이 끼어드는 것을 진짜 순서로 재현) */
function _vcEnrollAfter(c, x, xe) { _gsr_(); var code = c.code, who = c.who, pp = c.pp, st = c.st;
  var mark = function (r) { var hasJob = !!(c.js && c.js.job);   // 끝난 작업표를 상태에 얹는다(저장은 부르는 쪽)
    if (hasJob) { pp.job = { jid: c.jid, at: c.js.job.at, end: Date.now(), ok: !!r.ok, kind: r.ok ? '' : String(r.kind || ''), ecode: r.ok ? '' : String(r.ecode || ''), error: r.ok ? '' : String(r.error || '').slice(0, 200), renewed: !!r.renewed }; st[who] = pp; }
    return hasJob; };
  var endJob = function (r) { var hasJob = mark(r);
    if (r.ok || hasJob) c.save(); return r; };   // ★성공은 작업표가 없어도(잠금 실패 · 옛 흐름) 늘 저장한다 — 시뮬레이션이 잡았다(작업표가 있을 때만 저장해 목소리가 사라지고 업체 칸이 샜다)
  /* ★[VC_DEL_STOP 2026-10-09 점검 E-4] 만드는 사이 «지우기»(_vcDelMark · 다른 탭 · 다른 기기 · 목소리 파일 모두 지우기)가 왔으면 지우기가 이긴다 —
     새 목소리를 업체에서 지우고(실패면 retry) 저장하지 않는다 · 새 읽은 녹음도 남기지 않는다 · 작업표는 «취소»(V0)로 닫는다.
     두 번 본다: ①업체가 답한 바로 뒤 ②저장할 때(잠근 채 다시 읽은 상태 · _vcSave guard) — 그 사이에 온 지우기도 놓치지 않는다.
     목소리 · 만든 때는 «이 요청이 바꾸지 않은 칸»으로 되돌려 둔다 — 합치기(VC_STATE_MERGE)가 지우기가 비운 값을 그대로 둔다 */
  var b0 = { voiceId: pp.voiceId || '', made: pp.made || '', modelOff: pp.modelOff || '' };   // [VC_DEC_1030_7] 모델을 지운 표시도 되돌릴 값
  var stopped = function (f) { var q = (f || {})[who] || {}, jq = q.job; return !!((jq && jq.jid === c.jid && jq.cancel) || (c.t0 && (+q.delAt || 0) >= c.t0)); };
  var stop = function (nv, rfId) { _vcDelVoice(c.cfg, st, nv);
    if (rfId) { try { DriveApp.getFileById(rfId).setTrashed(true); } catch (e) {} pp.read = { gone: fmtKST(new Date()) }; }
    pp.voiceId = b0.voiceId; pp.made = b0.made; if (b0.modelOff) pp.modelOff = b0.modelOff; pp.phrase = null; st[who] = pp;
    var r = endJob({ ok: false, kind: 'cancel', ecode: 'V0', error: VC_DEL_STOPPED }); if (!(c.js && c.js.job)) c.save(); return r; };   // 작업표가 없어도 저장한다(업체 지우기 실패분 retry · 쓴 확인 문장 · 센 수)
  try {
    if (xe) return endJob(_vcErr(code, 0, 'enroll', String(xe && xe.message || xe)));
    var j = {}; try { j = JSON.parse(x.r.getContentText() || '{}'); } catch (e) {}
    var nv = j.voice_id || (j.result && j.result.voice_id) || '';
    if ((x.code !== 201 && x.code !== 200) || !nv) return endJob(_vcErr(code, x.code, 'enroll', _vcWhy(x) || (nv ? '' : 'voice_id 없음')));   // 앞 목소리는 그대로 — 계속 쓸 수 있다 · ★[VC_WHY] 실패는 두 분의 3번에 세지 않는다(업체 · 요금제 탓으로 기회를 잃지 않게)
    pp.tries = (pp.tries || 0) + 1;   // 업체가 목소리를 만들었다 — 지우기에 져도 센다(안전장치 20번 · VC_NO_COUNT)
    if (stopped(_vcSt(code))) return stop(nv, '');   // [VC_DEL_STOP] ① 업체가 답하기 전에 지우기가 왔다
    var prev = pp.voiceId || '', rfId = '', rd0 = pp.read ? JSON.parse(JSON.stringify(pp.read)) : null, ph0 = pp.phrase, oldRd = (pp.read && pp.read.id) || '';
    try { var fo = _vcAiFolder(code);
      var rf = fo.createFile(Utilities.newBlob(c.bytes, c.mime, '읽은 녹음 · ' + c.WHO[who] + (c.mime === 'audio/mpeg' ? '.mp3' : '.wav'))); rfId = rf.getId(); pp.read = { id: rfId, phrase: c.ph || pp.phrase.t, at: fmtKST(new Date()) }; } catch (e) {}   // [PHRASE_SHOWN] 화면이 보여 준 문장
    pp.voiceId = nv; pp.made = fmtKST(new Date()); pp.phrase = null; delete pp.modelOff; st[who] = pp;   // [VC_DEC_1030_7] 다시 녹음해 새 목소리가 생기면 «모델을 지웠어요»를 걷는다
    /* ★[VC_ENROLL_PREV 2026-10-08 시뮬레이션 retry-during · 새는 목소리 1] 앞 목소리는 «처음에 읽은 것»만이 아니라 «지금 저장된 것»도 본다 —
       업체가 1~2분 걸리는 사이 다른 만들기가 먼저 저장했으면(잠금 실패로 겹친 경우 · 옛 화면) 그 목소리가 지금 자리를 차지하고 있다. 둘 다(같으면 하나) 새 목소리가 된 뒤에 지운다 */
    var now = ((_vcSt(code) || {})[who] || {}).voiceId || '';
    var olds = [prev, now].filter(function (v, i, a) { return v && v !== nv && a.indexOf(v) === i; });
    /* ★[VC_SAVE_FIRST 2026-10-30 GPT 2차 점검 5] 새 목소리 · 상태를 «먼저» 저장하고, 저장된 뒤에 앞 목소리를 업체에서 지운다.
       종전엔 앞 목소리를 먼저 지우고 저장해, 저장이 실패하면 상태엔 지워진 옛 목소리가 «준비됨»으로 남고 새 목소리는 업체에 홀로 남았다.
       앞 목소리는 이 저장에 retry 로 함께 실어 둔다 — 지우기 답을 못 얹어도 매일 지우기가 다시 묻는다(404 = 끝) */
    olds.forEach(function (v) { st.retry = (st.retry || []).filter(function (x) { return x !== v; }); st.retry.push(v); });
    /* ★[VC_RD_OLD 2026-10-30 GPT 4차 점검 4-02 · VC_FIX4_1030] 앞 읽은 녹음(지우기를 못 끝낸 것 포함)은 새 녹음이 자리를 차지하기 «전에» 지울 목록(rdOld)에 올려 함께 저장한다 —
       종전엔 저장 뒤 한 번 휴지통에 보내 보고 실패하면 그 id 가 상태에서 사라져, 매일 지우기도 마이페이지 «지우는 중»도 그 녹음을 몰랐다 */
    var rdAdd = !!(oldRd && rfId && oldRd !== rfId); if (rdAdd) pp.rdOld = (pp.rdOld || []).filter(function (x) { return x !== oldRd; }).concat([oldRd]);
    var okr = { ok: true, who: who, tries: pp.tries, renewed: !!(prev || now) }; mark(okr);
    var sv; try { sv = c.save(stopped); } catch (e) { sv = 'busy'; }
    if (sv === 'stop') { st.retry = (st.retry || []).filter(function (x) { return olds.indexOf(x) < 0; }); return stop(nv, rfId); }   // [VC_DEL_STOP] ② 저장하려는 사이 지우기가 왔다 — 쓰지 않고 지우기 쪽으로(앞 목소리는 그 지우기가 맡는다)
    if (sv === 'busy') {   // [VC_SAVE_FIRST] 저장이 막혔다 — 새 목소리를 업체에서 지우고 · 새 읽은 녹음도 버리고 · 앞 목소리 · 녹음 · 확인 문장은 그대로(다시 누르면 같은 녹음으로)
      var tmp = {}; _vcDelVoice(c.cfg, tmp, nv); if (tmp.retry && tmp.retry.length) _vcAlert('orphan', '저장하지 못한 새 목소리를 업체에서 지우지 못했어요 · ' + code + ' · ' + nv + ' · 업체 화면에서 지워 주세요');
      if (rfId) { try { DriveApp.getFileById(rfId).setTrashed(true); } catch (e) {} }
      pp.voiceId = b0.voiceId; pp.made = b0.made; if (b0.modelOff) pp.modelOff = b0.modelOff; if (rd0) pp.read = rd0; else delete pp.read; pp.phrase = ph0; st[who] = pp; st.retry = (st.retry || []).filter(function (x) { return olds.indexOf(x) < 0; });
      if (rdAdd) { pp.rdOld = (pp.rdOld || []).filter(function (x) { return x !== oldRd; }); if (!pp.rdOld.length) delete pp.rdOld; }   // [VC_RD_OLD] 앞 녹음은 그대로 쓰는 녹음이다 — 지울 목록에서 뺀다
      try { endJob({ ok: false, kind: 'busy', ecode: 'V1', error: VC_DEL_BUSY }); } catch (e) {}   // 작업표도 닫아 본다(잠금이 풀렸으면) — 화면이 «만드는 중»을 오래 기다리지 않게
      return { ok: false, kind: 'busy', ecode: 'V1', error: VC_DEL_BUSY }; }
    olds.forEach(function (v) { _vcDelVoice(c.cfg, st, v); });   // ★새 목소리가 저장된 뒤에 앞 목소리를 지운다(칸 수 그대로) · 지워지면 retry 에서 빠진다
    if (rdAdd) { _vcRdOldTrash_(pp); st[who] = pp; }   // [VC_RD_OLD] 앞 읽은 녹음도 저장된 뒤에 · 못 보내면 rdOld 에 남아 매일 다시
    if (olds.length || rdAdd) { try { c.save(); } catch (e) {} }
    return okr;
  } catch (e) { try { endJob({ ok: false, kind: 'fail', ecode: 'V9', error: VC_DOWN }); } catch (e2) {} throw e; } }   // 예상 못 한 오류도 작업표는 닫는다 — 화면이 «아직 만드는 중»을 6분 동안 기다리지 않게
function handleVoiceClone(body) { _gsr_();
  body = body || {};   // [VOICE_CLONE_0928]
  var s = resolveSession(String(body.token || '').trim()); if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim(); if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  var cfg = _vcCfg_(code), op = String(body.op || ''), who = String(body.who || ''), st = _vcSt(code), WHO = Object.create(null); WHO.groom = '신랑'; WHO.bride = '신부';   // ★[VC_WHO_FIRST 2026-10-09 E2-10] 두 분 이름표는 물려받은 칸이 없는 표 — «__proto__» · «toString» 같은 who 가 «있는 분»으로 지나가지 않게
  var st0 = JSON.parse(JSON.stringify(st)), save = function (g) { var sv = _vcSave(code, st0, st, g); if (sv !== 'stop' && sv !== 'busy') st0 = JSON.parse(JSON.stringify(st)); return sv; };   // [VC_STATE_MERGE] 바꾼 칸만 얹는다 · [VC_DEL_STOP] g = 잠근 채 다시 읽은 상태를 보는 문(참이면 쓰지 않고 'stop')
  var down = { ok: false, down: true, kind: 'gate', ecode: 'V3', error: VC_DOWN };
  var busy = function () { return { ok: false, kind: 'busy', ecode: 'V1', error: VC_DEL_BUSY }; };   // ★[VC_SAVE_BUSY 2026-10-30] 잠금을 못 잡음(1 = 몰림) — 쓰지 않았다 · 다시 누르면 된다(지우기 D1 과 같은 말)   // [ERR_CODE_GAS] 읽을 목소리 없음(스튜디오 기본 목소리 비어 있음) = 설정(3)
  /* ★[VC_WED_OVER 2026-10-30 GPT 5차 점검(고객) 5-04 · VC_FIX5_1030] 예식 다음 날부터(매일 지우기 purgeVoiceClones 와 같은 경계) · 취소 · 노쇼 · 미계약이면 새 목소리를 받지 않는다 —
     종전엔 지운 다음 날에도 동의 · 확인 문장 · 만들기가 다 지나가 새 목소리가 생겼고, 상태는 «예식 다음 날 지웠어요»(aiGone)를 계속 말했다 · 시험 예식은 빼고 · 만든 것 듣기 · 지우기는 그대로 */
  var over = _vcWedOver_(code, s.row);
  if (over && (op === 'consent' || op === 'phrase' || op === 'enroll')) return { ok: false, over: true, ecode: 'V0', error: '예식이 끝나 새 목소리는 만들 수 없어요' };
  if (op === 'status') { var pg = _vcPub(st.groom, code, st), pb = _vcPub(st.bride, code, st); if (over) { pg.left = 0; pb.left = 0; }   // [VC_WED_OVER] 남은 수 0 = 화면에 만들기 단추가 없다
    return { ok: true, on: cfg.clone && !!cfg.key, tts: cfg.tts && !!cfg.key, jobs: 1, rfkeep: 1, over: over, groom: pg, bride: pb, total: (st.make && st.make.total) || 0, left: Math.max(0, VC_LIM.budget - _vcSpent(st)) }; }   // [VC_ENROLL_JOB] jobs: 1 = 작업표를 싣는 서버(화면이 «끊긴 뒤 끝까지 기다릴지»를 이것으로 가른다) · [RF_DEL_KEEP] rfkeep: 1 = 줄 파일 지우기가 keep · t 를 아는 서버(화면이 «되돌리기» 때 버린 AI 테이크를 지워도 되나를 이것으로 가른다)   // [VC_BUDGET] per(줄마다 남은 번)는 보내지 않는다 — 화면에 «N번 남음»이 안 뜬다
  /* [VC_DEL_STOP 2026-10-09 점검 E-4] 지우기는 잠근 채 다시 읽은 상태로(_vcDelMark) — 그 사이 저장된 새 목소리도 함께 지우고, 도는 만들기에는 «취소»를 적는다 */
  if (op === 'delete') { if (who !== 'groom' && who !== 'bride' && who !== 'all') return { ok: false, error: '누구의 목소리인지 알 수 없어요.' };   // ★[VC_WHO_FIRST 2026-10-09 A~Z 점검 2라운드 E2-10] 두 분 · 모두만 — 거르기 전에 지우기 표시(delAt)를 쓰지 않는다
    var ws = who === 'all' ? ['groom', 'bride'] : [who], dm = _vcDelMark(code, ws);
    if (!dm) return { ok: false, ecode: 'D1', error: VC_DEL_BUSY };   // [VC_DEL_LOCKED] 잠금을 못 잡았다 — 아무것도 바꾸지 않았다(다시 누르면 된다)
    var pend = dm.rpend.length > 0;   // [VC_READ_DEL] 읽은 녹음을 못 보냄
    if (dm.ids.length) { var d1 = _vcSt(code), db = JSON.parse(JSON.stringify(d1)); dm.ids.forEach(function (v) { _vcDelVoice(cfg, d1, v); }); pend = pend || dm.ids.some(function (v) { return (d1.retry || []).indexOf(v) > -1; }); _vcSave(code, db, d1); }   // 업체 쪽 지우기 — 지운 것은 retry 에서 빼고 실패분만 남긴다
    /* ★[VC_DEL_PEND 2026-10-30 GPT 2차 점검 2] 업체 · 드라이브가 지웠다고 답하지 않은 것이 있으면 pend — 화면은 «지웠어요» 대신 «지우는 중이에요 · 곧 끝나요»(목소리는 이미 쓰지 않는다 · 매일 다시) */
    return { ok: true, gone: dm.gone, stop: dm.stop, pend: pend }; }
  if (op === 'practice') { if (!cfg.tts || !cfg.key) return _vcGate(code, cfg, op, 'read');   // [VC_GATE_WHY]   // [VOICE_CLONE_0928] 7-2 연습 읽기 — 연습에서만 · 두 분이 켤 때만 · 숨긴 글은 화면이 보내지 않는다
    var t = String(body.text || '').trim().slice(0, 2000); if (!t) return { ok: false, error: '읽을 글이 없어요.' };
    var role = String(body.role || who || ''), own = (role === 'groom' || role === 'bride') && cfg.clone && st[role] && st[role].voiceId;
    /* ★[PT_VOICE_FALLBACK 2026-10-05 사장님 «AI 음성 소리가 안 나는데?»] 그 차례 사람의 AI 목소리가 없고 스튜디오 기본 목소리(TYPECAST_VOICE_M/F)도 비어 있으면
       종전엔 기록 없이 VC_DOWN 이었다(vcLastErrors 에도 안 남음) — 한 분 목소리만 만든 예식에서 다른 분 차례가 늘 그랬다.
       이제 순서: 그분 AI 목소리 → 스튜디오 기본 → 다른 분 AI 목소리(연습용이라 없는 것보다 낫다) → 아무 기본. 그래도 없으면 까닭을 VCERR_ 에 남긴다 */
    var other = role === 'groom' ? 'bride' : role === 'bride' ? 'groom' : '', pal = cfg.clone && ((other && st[other] && st[other].voiceId) || (st.groom && st.groom.voiceId) || (st.bride && st.bride.voiceId));
    var vid = own || ({ groom: cfg.def.m, bride: cfg.def.f, m: cfg.def.m, f: cfg.def.f, om: cfg.def.om, of: cfg.def.of })[role] || pal || cfg.def.f || cfg.def.m;
    if (!vid) { try { PropertiesService.getScriptProperties().setProperty('VCERR_' + code, JSON.stringify({ at: fmtKST(new Date()), op: 'practice', http: 0, msg: '읽을 목소리 없음 · 두 분 AI 목소리도 스튜디오 기본(TYPECAST_VOICE_M · F)도 비어 있어요' })); } catch (e) {} return down; }
    var tp = _vcTempo(body.tempo);   // [TEMPO_STEP] 0.7 ~ 1.3 · 0.1 걸음(종전 세 값만 받던 목록)
    /* ★[VC_CACHE_FIRST 2026-10-30] 저장본(같은 글 · 목소리 · 빠르기 · 쉼)이 있으면 남은 글자를 보기 전에 돌려준다 — 종전엔 한도 근처에서 이미 만든 소리도 «다 썼어요»로 거절했다(글자를 새로 쓰지 않는 일) */
    try { var pc0 = _vcCacheGet(code, '연습 소리', vid, t, tp, _vcPause(body.pause)); if (pc0.b64) return { ok: true, mime: 'audio/mpeg', data: pc0.b64, mine: !!own, left: Math.max(0, VC_LIM.budget - _vcSpent(st)) }; } catch (e) {}
    /* ★[VC_HOLD 2026-10-30] 남은 글자는 잠근 채 미리 센다 — 같은 때 두 건이 같은 남은 글자를 보고 둘 다 지나가지 않게 · 저장본이었거나 실패하면 돌려준다 */
    var hp = _vcHold(code, t.length, 'practice'); if (hp === 'busy') return busy();
    if (hp === 'limit') return { ok: false, limit: true, error: '이번 예식의 AI 읽기를 다 썼어요. 글을 보며 연습은 계속할 수 있어요' };
    /* [PT_TUNE 2026-10-05 사장님 «빠르기랑 쉼 설정한 거 그대로 적용되는 거 맞아?»] 연습 읽기도 그분이 정한 쉼(remove_silence_ms)으로 — 종전엔 빠르기만 받고 쉼은 늘 150 */
    try { var pc = _vcCached(code, '연습 소리', vid, t, tp, cfg, _vcPause(body.pause)); if (pc.hit) _vcHold(code, -t.length, 'practice'); else { try { _vcPracticeMs_(code); } catch (eM) {} }   // [PRACTICE_MS] 파일이 생긴 뒤의 때도(만드는 사이 정리가 지나갔으면 그 뒤로) · 적기에 실패해도 읽은 소리는 그대로 돌려준다
      return { ok: true, mime: 'audio/mpeg', data: pc.b64, mine: !!own, left: Math.max(0, VC_LIM.budget - _vcSpent(_vcSt(code))) }; } catch (e) { _vcHold(code, -t.length, 'practice'); return _vcErr(code, e.http, 'practice', e.why || e.message); } }
  if (!cfg.clone || !cfg.key) return _vcGate(code, cfg, op, 'clone');   // ★[VC_GATE_WHY] 스위치 · 시험 예식 목록 · 키 가운데 무엇이 막았는지 남긴다
  if (!WHO[who] && op !== 'make') return { ok: false, error: '누구의 목소리인지 알 수 없어요.' };
  if (op === 'consent') { if (body.agree !== true) return { ok: false, error: '동의가 필요해요.' };
    st[who] = st[who] || {}; st[who].consent = { at: fmtKST(new Date()), v: String(body.v || '0928').slice(0, 20) }; if (save() === 'busy') return busy(); return { ok: true, who: who }; }   // [VC_SAVE_BUSY]
  if (op === 'phrase') { var ph = st[who] || {}; if (!ph.consent) return { ok: false, error: WHO[who] + ' 동의가 먼저예요.' };   // [VOICE_CLONE_0928] 서버가 뽑는다 · 다시 읽으면 새로
    /* ★[PHRASE_KEEP 2026-10-09 A~Z 점검 2라운드 B2-8] 화면이 미리 받아 두는 요청(keep)은 30분 안에 뽑은 문장이 있으면 그 문장을 돌려준다 — 다른 기기에서 그 쪽을 열기만 해도
       지금 읽고 있는 분의 문장이 바뀌어, 읽은 녹음이 «읽지 않은 문장»과 함께 저장됐다 · 새로 뽑을 때는 바로 앞 문장(prev)을 남겨 늦게 온 답도 맞춰 본다(만들기의 PHRASE_SHOWN) */
    if (body.keep && ph.phrase && ph.phrase.t && (Date.now() - (+ph.phrase.ms || 0)) < 1800000) return { ok: true, who: who, phrase: ph.phrase.t, kept: true };
    var _phPrev = ph.phrase && ph.phrase.t ? String(ph.phrase.t) : '';
    ph.phrase = { t: _vcNewPhrase(), at: fmtKST(new Date()), ms: Date.now(), prev: _phPrev }; st[who] = ph; if (save() === 'busy') return busy(); return { ok: true, who: who, phrase: ph.phrase.t }; }   // [VC_SAVE_BUSY] 못 쓴 문장을 돌려주지 않는다(읽고 나서 «확인 문장을 먼저» 가 되지 않게)
  if (op === 'enroll') { var pp = st[who] || {}; if (!pp.consent) return { ok: false, error: WHO[who] + ' 동의가 먼저예요.' };
    if (!pp.phrase || !pp.phrase.t) return { ok: false, error: '확인 문장을 먼저 받아 주세요.' };
    /* ★[PHRASE_SHOWN 2026-10-09 A~Z 점검 2라운드 B2-8] 기록할 확인 문장 = 화면이 보여 준 문장(지금 문장 또는 바로 앞 문장일 때만) — 늦게 온 «다시 받기» 답 · 다른 기기의 미리 받기로 서버 문장이 바뀌어도
       관리 화면 «읽은 녹음 듣기(확인 문장과 함께)»의 글과 소리가 어긋나지 않게. 둘 다 아니면 종전대로 서버 문장 */
    var _phShown = String(body.phrase || '').trim().slice(0, 300), _phUse = (_phShown && (_phShown === String(pp.phrase.t) || _phShown === String(pp.phrase.prev || ''))) ? _phShown : String(pp.phrase.t);
    if (!_voiceStudio(code) && (pp.tries || 0) >= VC_LIM.enroll) return { ok: false, limit: true, error: '지금은 목소리를 더 만들 수 없어요. 만들어 둔 목소리를 쓰시거나 스튜디오 나레이션으로 진행돼요' };   // [VC_NO_COUNT] 안전장치만 · 시험 예식은 없음
    var b64 = String(body.data || '').replace(/^data:[^,]*,/, ''); if (!b64 || b64.length * 3 / 4 > 25 * 1048576) return { ok: false, error: '녹음이 비었거나 너무 커요.' };
    var sec = +body.sec || 0; if (sec && sec < VC_LIM.minReadSec) return { ok: false, short: true, error: '조금 더 천천히, 끝까지 읽어 주세요' };
    var bytes = Utilities.base64Decode(b64), mime = /^data:audio\/mpeg/.test(String(body.data)) ? 'audio/mpeg' : 'audio/wav';
    /* [VC_ENROLL_JOB] 작업표 — 화면이 붙인 jid(옛 화면은 없다 · 서버가 만든다) · [VC_ENROLL_ONE] 같은 분 만들기가 도는 중이면 겹쳐 시작하지 않는다(화면은 그 표의 끝을 기다린다) */
    var et0 = Date.now(), jid = String(body.jid || '').replace(/[^\w.-]/g, '').slice(0, 40) || ('s' + Date.now()), js = _vcJobStart(code, who, jid);   // [VC_DEL_STOP] et0 = 이 만들기가 시작한 때(그 뒤 지우기가 오면 저장하지 않는다)
    if (js && js.lock) return busy();   // [VC_JOB_BUSY] 작업표 잠금을 못 잡았다 — 업체에 묻지 않는다(목소리가 둘 생기지 않게)
    if (js && js.busy) return { ok: false, wait: true, jid: String(js.busy.jid || ''), error: '앞서 누른 목소리 만들기가 아직 진행 중이에요' };
    if (js && js.job) { pp.job = js.job; st[who] = pp; if (st0[who]) st0[who].job = JSON.parse(JSON.stringify(js.job)); }   // [VC_STATE_MERGE] 합치기의 바탕에도 같은 표 — 끝난 표만 «이 요청이 바꾼 칸»이 된다
    var x = null, xe = null; try { x = _vcFetch(cfg, 'post', '/v1/custom-voices/instant-clone', { form: { name: (code + '-' + (who === 'groom' ? 'g' : 'b')).slice(0, 30), model: VC_MODEL, file: Utilities.newBlob(bytes, mime, mime === 'audio/mpeg' ? 'sample.mp3' : 'sample.wav') } }); } catch (e) { xe = e; }
    return _vcEnrollAfter({ code: code, cfg: cfg, who: who, st: st, pp: pp, save: save, jid: jid, js: js, t0: et0, bytes: bytes, mime: mime, WHO: WHO, ph: _phUse }, x, xe); }   // [PHRASE_SHOWN]   // 업체가 답한 뒤 — 실패는 두 분의 횟수에 세지 않고 까닭(HTTP · 업체 글)을 남긴다 [VC_WHY] · 저장 · 앞 목소리 지우기 · 작업표 끝
  if (op === 'make') { var key = String(body.key || ''); if (!RF_KEYS[key] || RF_SONG_KEYS[key]) return { ok: false, error: '어느 자리인지 알 수 없어요.' };   // [MR_KEY_1129] 곡 · 반주 열쇠(mu · mumr)는 목소리로 만들지 않는다
    var text = String(body.text || '').trim().slice(0, 3000); if (!text) return { ok: false, error: '읽을 글이 없어요.' };   // [VC_LONG_SPLIT] 600 에서 자르지 않는다 — 아래에서 문장 사이로 나눠 읽는다
    var tempo = _vcTempo(body.tempo), pause = _vcPause(body.pause), one = String(body.one || ''), who2 = one && WHO[one] ? [one] : ['groom', 'bride'];
    var lines = Array.isArray(body.lines) ? body.lines.slice(0, 12) : null;   // 입장 인사처럼 문장마다 읽는 사람이 다르면 [[who,text],…]
    /* ★[VC_ONE_OWN 2026-10-09 점검 E-3] 한 분이 읽는 줄(one)은 그 분 목소리로만 만든다 — 그 분 목소리가 없으면 다른 분 목소리로 만들지 않고 거절(V0 · 글이 곧 까닭).
       화면 글(_vcNoVoice)과 같은 말 · ▶ 는 그 줄의 두 분 AI 소리만 튼다(AI_PLAY_READY · AI_NO_CAST). ~~나눠 읽는 줄(lines)은 종전대로 있는 목소리로 만들고 나중에 다시 굽는다(WHO_MISS)~~
       ★2026-10-30 사장님 «추천대로»로 바뀜 [VC_DEC_1030_1] — 나눠 읽는 줄도 없는 분 문장을 있는 분 목소리로 만들지 않는다(당일 «신부 ○○입니다»가 신랑 목소리로 나갈 수 있었다) · 아래 lines 거절 */
    if (one && WHO[one] && !lines && !(st[one] && st[one].voiceId)) return { ok: false, ecode: 'V0', novoice: one, error: (String(s.row.get(one === 'groom' ? '신랑이름' : '신부이름') || '').trim() || WHO[one]) + ' 님 AI 목소리를 아직 만들지 않았어요' };
    st.make = st.make || { total: 0, per: {} };
    var retempo = body.retempo === true;   // 빠르기만 바꾼 것 — 줄마다 센 수(per · 기록용)에 넣지 않는다
    /* ★[VC_LONG_SPLIT 2026-10-08 목소리 1라운드 80] 한 분이 이어 읽는 글이 600자를 넘으면 종전엔 말없이 잘라 끝이 소리에 없었다(화면은 «확정하기»까지).
       이제 문장 사이에서 600자 안 조각으로 나눠 함께 읽는다(화면은 받은 조각을 이어 붙인다 · _vcProc). 입장 인사처럼 줄을 나눠 보내는 것(lines)은 줄 하나가 600자를 넘으면 알린다 */
    if (lines && lines.some(function (l) { return String((l && l[1]) || '').trim().length > 600; })) return { ok: false, long: true, error: '한 줄 글이 길어요 · 600자 안으로 나눠 주세요' };
    var jobs = lines ? lines.map(function (l) { return { who: WHO[l && l[0]] ? l[0] : '', text: String((l && l[1]) || '').trim() }; }) : _vcChunks(text, 600).slice(0, 12).map(function (c) { return { who: who2.length === 1 ? who2[0] : '', text: c }; });
    /* ★[VC_DEC_1030_1 2026-10-30 사장님 «추천대로» · 10/08 WHO_MISS 를 뒤집음] 나눠 읽는 줄(입장 인사 등)에 목소리가 없는 분의 문장이 있으면 다른 분 목소리로 대신 만들지 않고 줄 전체를 거절한다(V0 · 글이 곧 까닭) —
       화면은 그 줄을 «안 됨»으로 두고 같은 말을 보인다(_vcNoVoice) · 업체에 묻기 전이라 글자도 세지 않는다 */
    if (lines) { var _nvw = ''; jobs.forEach(function (j) { if (!_nvw && j.who && j.text && !(st[j.who] && st[j.who].voiceId)) _nvw = j.who; });
      if (_nvw) return { ok: false, ecode: 'V0', novoice: _nvw, error: WHO[_nvw] + ' 목소리가 아직 없어요' }; }
    var parts = [], fresh = false, newChars = 0, t0 = Date.now(), todo = [];
    /* ★★[VC_PAR 2026-10-05 사장님 «왜 못 만드는 거지 · 이런 에러가 자주 있으면 안 되는데»] vcLastErrors 실측 — 오늘 실패는 서버에 한 건도 없었다(업체 거절이 아니다).
       화면(마이페이지 90초 · 빌더 95초)이 먼저 포기한 것이다: 줄마다 업체에 «차례로» 물어 줄 수만큼 길어졌고, 서버는 그 뒤에도 끝까지 만들어 저장해
       다시 누르면 바로 됐다. 이제 저장본이 없는 줄은 «한꺼번에»(fetchAll) 묻는다 — 걸리는 시간 = 가장 긴 한 줄. 너무 잦음 · 바쁨(429 · 503)은 그 줄만 1.5초 뒤 한 번 더(종전과 같다).
       60초를 넘긴 만들기는 VCSLOW_<코드>에 남긴다(글 · 소리 없이 초 · 줄 수만) — 다음에 «왜 늦었나»를 볼 수 있게 */
    for (var i = 0; i < jobs.length; i++) { var jw = jobs[i].who || (st.groom && st.groom.voiceId ? 'groom' : 'bride'), v2 = st[jw] && st[jw].voiceId;
      if (!v2) { var ow = jw === 'groom' ? 'bride' : 'groom'; v2 = st[ow] && st[ow].voiceId; jw = ow; }   // 한 분만 만들었으면 그 목소리로
      if (!v2 || !jobs[i].text) continue;
      try { var c = _vcCacheGet(code, 'AI 소리', v2, jobs[i].text, tempo, pause); if (c.b64) parts.push({ who: jw, mime: 'audio/mpeg', data: c.b64 }); else { var slot = { who: jw, mime: 'audio/mpeg', data: '' }; parts.push(slot); todo.push({ slot: slot, v: v2, text: jobs[i].text, nm: c.nm, fo: c.fo }); } }
      catch (e) { return _vcErr(code, e.http, 'make', e.why || e.message); } }
    /* ★[VC_CACHE_FIRST 2026-10-30] 남은 글자는 저장본을 찾은 «뒤»에 새로 만들 줄(todo)만 센다 — 저장본만으로 되는 줄은 한도 근처에서도 그대로 돌려준다(글자를 새로 쓰지 않는다) */
    var need = todo.reduce(function (a, j) { return a + String(j.text).length; }, 0);
    /* ★[VC_HOLD 2026-10-30 GPT 2차 점검 9] 새로 만들 글자(todo · 저장본은 빼고)를 업체에 묻기 전에 잠근 채 미리 센다 · 못 만든 만큼은 아래에서 돌려준다 */
    var hm = todo.length ? _vcHold(code, need, 'make') : 'ok'; if (hm === 'busy') return busy();
    if (hm === 'limit') return { ok: false, limit: true, error: '이번 예식의 AI 만들기를 다 썼어요. 지금 것을 쓰시거나 직접 녹음해 주세요' };   // [VC_BUDGET] 예식당 글자 예산 하나(줄 5번 · 예식 50번은 걷었다)
    if (todo.length) {
      var reqs = todo.map(function (t) { return _vcTtsReq(cfg, t.v, t.text, tempo, pause); }), rs;
      try { rs = UrlFetchApp.fetchAll(reqs); } catch (e) { _vcHold(code, -need, 'make'); return _vcErr(code, 0, 'make', e.message); }
      /* ★[VC_MAKE_KEEP 2026-10-08 목소리 1라운드 83] 한 줄만 바쁨(429)이어도 종전엔 첫 실패에서 바로 돌아가 이미 산 다른 줄을 버렸다(다시 누르면 또 사고 · 예산도 덜 셈).
         이제 받은 줄은 모두 저장하고 글자를 센 뒤에 첫 실패를 돌려준다 — 다시 누르면 저장본에서 바로 나온다 */
      var fail = null;
      for (var j = 0; j < todo.length; j++) { var x = { code: rs[j].getResponseCode(), r: rs[j] };
        if (x.code === 429 || x.code === 503) { Utilities.sleep(1500); try { var r2 = UrlFetchApp.fetch(reqs[j].url, reqs[j]); x = { code: r2.getResponseCode(), r: r2 }; } catch (e) { fail = fail || { c: 0, why: e.message }; continue; } }
        if (x.code !== 200) { fail = fail || { c: x.code, why: _vcWhy(x) }; continue; }
        var by = x.r.getBlob().getBytes(); try { todo[j].fo.createFile(Utilities.newBlob(by, 'audio/mpeg', todo[j].nm)); } catch (e) {}
        _vcCharLog(String(todo[j].text).length); todo[j].slot.data = Utilities.base64Encode(by); fresh = true; newChars += todo[j].text.length; }
      if (need > newChars) _vcHold(code, newChars - need, 'make');   // [VC_HOLD] 못 만든 줄의 글자는 돌려준다(만든 글자는 미리 센 그대로)
      if (fail) return _vcErr(code, fail.c, 'make', fail.why); }
    var sec = Math.round((Date.now() - t0) / 1000);
    if (sec > 60) { try { PropertiesService.getScriptProperties().setProperty('VCSLOW_' + code, JSON.stringify({ at: fmtKST(new Date()), sec: sec, lines: jobs.length, fresh: todo.length })); } catch (e) {} }   // [VC_PAR]
    if (!parts.length) return { ok: false, error: '아직 만든 AI 목소리가 없어요.' };
    if (fresh) { st.make.total++; st.make.at = fmtKST(new Date()); if (!retempo) st.make.per[key] = (st.make.per[key] || 0) + 1; save(); }   // [VC_DEC_1030_4] make.at = 마지막 활동(글자로 · 숫자 합치기에 섞이지 않게)   // [VC_HOLD] 글자(chars)는 업체에 묻기 전에 셌다 — 여기서 또 더하지 않는다
    try { CacheService.getScriptCache().put('VCMK_' + code + '_' + key, '1', 1800); } catch (e) {}   // [RF_MAIL_AI] 이 줄은 AI 가 만들었다 — 곧 올라올 파일에 «도착» 메일을 보내지 않게(handleRitualFile)
    return { ok: true, key: key, parts: parts, total: st.make.total }; }   // [VC_BUDGET] left(줄마다 남은 번)를 보내지 않는다 — [다시 만들기]에 «N번 남음»이 안 붙는다
  return { ok: false, error: '알 수 없는 요청이에요.' };
}
/* [VC_LONG_SPLIT] 글을 문장 사이에서 n 자 안 조각으로 — 문장 하나가 n 자를 넘으면 그 문장만 n 자씩 자른다(글자는 하나도 버리지 않는다) */
function _vcChunks(t, n) { _gsr_(); t = String(t || '').trim(); if (!t) return []; if (t.length <= n) return [t];
  var out = [], cur = '', ps = t.match(/[^.!?。…\n]*[.!?。…]+\s*|[^.!?。…\n]+\s*|\n+/g) || [t];
  ps.forEach(function (p) { if ((cur + p).length > n && cur.trim()) { out.push(cur.trim()); cur = ''; } while (p.length > n) { out.push(p.slice(0, n).trim()); p = p.slice(n); } cur += p; });
  if (cur.trim()) out.push(cur.trim()); return out.filter(function (x) { return x; }); }
function _vcWedOver_(code, row) {   // [VC_WED_OVER] 서버 코드 안에서만(이름 끝 _) · 시험 예식(VOICE_STUDIO_CODES)은 늘 아니다 · 예식일이 없으면 아니다(보관 결정 대기 · 건드리지 않는다)
  if (!row || _voiceStudio(code)) return false;
  var wy = '', stage = ''; try { wy = _ymdOf(row.get('예식일')); stage = String(row.get('현재단계') || ''); } catch (e) { return false; }
  if (stage === '취소' || stage === '노쇼' || stage === '미계약') return true;
  return !!(wy && Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd') > wy); }
function _vcPub(p, code, st) { _gsr_(); p = p || {}; var sk = !!code && _voiceStudio(code);   // [VC_NO_COUNT] 시험 예식은 남은 수가 줄지 않는다
  /* ★[VC_DEL_PEND 2026-10-30] deleting = 지운 목소리를 업체가 아직 지웠다고 답하지 않음(retry) · 읽은 녹음을 아직 못 보냄 — 카드 «지우는 중이에요 · 곧 끝나요» */
  var dl = !!((p.delId && st && (st.retry || []).indexOf(p.delId) > -1) || (p.read && p.read.id && p.read.del) || (p.rdOld && p.rdOld.length));   // [VC_RD_OLD]
  return { consent: !!p.consent, ready: !!p.voiceId, modelOff: p.voiceId ? '' : (p.modelOff || ''), tries: p.tries || 0, left: sk ? VC_LIM.enroll : Math.max(0, VC_LIM.enroll - (p.tries || 0)), made: p.made || '', deleted: p.deleted || '', deleting: dl, job: _vcJobPub(p.job) }; }   // [VC_ENROLL_JOB]
/* [VOICE_CLONE 5-5] 예식 뒤 30일 — purgeRitualFiles 가 코드마다 부른다(다음 날 지우기가 못 돈 것의 마지막 그물) */
function _vcPurge(code) { _gsr_(); return _vcPurgeNow(code); }
/* ★[VOICE_CLONE_0928 8-6] 지금 지우기 — 업체 목소리(둘) · 읽은 녹음 · 연습 소리. 안내 소리(«AI 소리»)는 30일까지 둔다(예식 뒤 내려받기) */
function _vcPurgeNow(code) { _gsr_(); var dm = _vcDelMark(code, ['groom', 'bride']); if (!dm) return -1;   // [VC_DEL_LOCKED] 잠금을 못 잡았다 — 아무것도 바꾸지 않았다(부르는 쪽이 다시 · 매일 지우기는 다음 날)
  var st = _vcSt(code), cfg = _vcCfg_(code), n = dm.ids.length, b0 = JSON.parse(JSON.stringify(st)), at = fmtKST(new Date()), atMs = Date.now();   // [PRACTICE_MS] 정리를 시작한 때(천분의 1초)   // [VC_PURGE_MERGE] 업체 지우기 사이 다른 요청이 쓴 칸은 살린다 · [VC_DEL_STOP] 목소리는 잠근 채 비우고 도는 만들기에 «취소»(목소리 파일 모두 지우기 · 예식 다음 날)
  /* ★[VC_PURGE_TRUE 2026-10-30 GPT 2차 점검 3 · 4] 이번에 비운 목소리와 앞서 못 지운 것(retry)을 모두 업체에 묻는다 · 읽은 녹음은 _vcDelMark 가 잠근 채 보냈다(못 보내면 id · del 표시).
     «지웠다»(purged)는 모두 확인된 뒤에만 적는다 — 남은 것이 있으면 purgePend(매일 지우기가 다시 · 마이페이지 «지우는 중이에요») */
  (st.retry || []).slice().forEach(function (v) { _vcDelVoice(cfg, st, v); });
  var pf = _vcPracticeTrash(code), pend = _vcPendOf(st) || pf > 0;
  if (pend) { st.purgePend = st.purgePend || at; st.purgePendMs = st.purgePendMs || atMs; } else { st.purged = at; st.purgedMs = atMs; delete st.purgePend; delete st.purgePendMs; }   // [PRACTICE_MS]
  var sv = _vcSave(code, b0, st); return { n: n, pend: pend || sv === 'busy' }; }
/* ★[VC_ORPHAN 2026-10-30 클로드 검토 1 · VC_FIX3_1030] 주인 없는 업체 목소리 — 만들기가 업체에 닿은 뒤 GAS 가 끊기면(한 번 실행 6분 · 업체 답을 못 받음 · 저장 전 멈춤)
   업체에는 목소리가 생겼는데 어느 상태(VC_<코드>)에도 없어 아무도 지우지 않았다(동의 글 «예식 다음 날 지워요» 약속 밖).
   매일 지우기가 업체 목록을 받아, 우리가 만든 이름 꼴(<코드>-g · <코드>-b)인데 어느 상태 · 다시 지울 목록에도 없는 것을 찾는다.
   ★처음 본 날은 적어 두기만 하고(VC_ORPHAN_SEEN) 다음 날에도 주인이 없으면 지운다 — 지금 만드는 중이라 아직 저장 전인 목소리를 지우지 않게.
   ★이름 칸을 못 읽으면(업체 목록 모양이 다르면) 아무것도 지우지 않는다 · 사장님이 업체 화면에서 만든 다른 이름 목소리는 건드리지 않는다 */
function _vcOrphanSweep_(today) {
  var out = { del: 0, seen: 0, fail: 0 }, cfg = _vcCfg_(); if (!cfg.key) return out;   // [VC_ORPHAN]
  var l = _vcFetch(cfg, 'get', '/v1/custom-voices'); if (l.code !== 200) return out;
  var a = []; try { a = JSON.parse(l.r.getContentText() || '[]'); } catch (e) { return out; } if (!Array.isArray(a)) return out;
  var props = PropertiesService.getScriptProperties(), all = props.getProperties(), known = Object.create(null), seen = {}, next = {};
  Object.keys(all).forEach(function (k) { if (!/^VC_[A-Za-z0-9-]+$/.test(k)) return; var st; try { st = JSON.parse(all[k] || '{}') || {}; } catch (e) { return; }
    ['groom', 'bride'].forEach(function (w) { var p = st[w] || {}; if (p.voiceId) known[p.voiceId] = 1; if (p.delId) known[p.delId] = 1; });
    (st.retry || []).forEach(function (v) { known[v] = 1; }); });
  try { seen = JSON.parse(props.getProperty('VC_ORPHAN_SEEN') || '{}') || {}; } catch (e) {}
  a.forEach(function (v) { var id = String((v && v.voice_id) || ''), nm = String((v && (v.name || v.voice_name)) || '');
    if (!id || known[id] || !/^[A-Z0-9]{4,12}-[gb]$/.test(nm)) return;
    if (seen[id] && seen[id] < today) { var tmp = {}; _vcDelVoice(cfg, tmp, id); if (tmp.retry && tmp.retry.length) { next[id] = seen[id]; out.fail++; } else out.del++; }
    else { next[id] = seen[id] || today; out.seen++; } });
  props.setProperty('VC_ORPHAN_SEEN', JSON.stringify(next));
  if (out.fail) _vcAlert('orphan', '주인 없는 AI 목소리 ' + out.fail + '개를 업체에서 지우지 못했어요 · 업체 화면에서 확인해 주세요');
  return out; }
/* ★[VC_DEC_1030_4 2026-10-30 사장님 «추천대로»] 예식일 없는 예식의 보관 — 마지막 활동 + 90일. 마지막 활동 = 동의 · 확인 문장 · 만든 때 · 읽은 녹음 · 작업표 · 줄 만들기 · 연습 읽기 가운데 가장 늦은 때 */
function _vcTs_(v) { if (typeof v === 'number') return v > 0 ? v : 0; var m = String(v || '').match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/); if (!m) return 0; var t = new Date(m[1] + 'T' + m[2] + ':00+09:00').getTime(); return isFinite(t) ? t : 0; }
function _vcLastAct_(st) { st = st || {}; var a = [st.practiceAt, st.make && st.make.at, st.purgePend];
  ['groom', 'bride'].forEach(function (w) { var p = st[w] || {}; a.push(p.consent && p.consent.at, p.made, p.deleted, p.modelOff, p.read && p.read.at, p.phrase && p.phrase.ms, p.job && p.job.at, p.job && p.job.end); });
  return a.reduce(function (m, v) { var t = _vcTs_(v); return t > m ? t : m; }, 0); }
/* [PRACTICE_PURGE] 연습 소리가 남았을 수 있나 — 마지막 연습(practiceAt)이 마지막 «다 지웠다»(purged)보다 나중 · 옛 기록(practiceAt 없음)은 연습 글자를 쓴 적이 있고 지운 적이 없을 때 */
/* ★[PRACTICE_MS 2026-10-30 GPT 15차 점검(고객) 15-04] 분 단위 시각(practiceAt · purged)만 견주면 정리 직후 같은 분의 새 연습 소리가 «지웠다»로 읽혀 90일 뒤에도 남았다 —
     연습(practiceMs · 잡을 때와 파일이 생긴 뒤) · 정리(purgedMs · 정리를 시작한 때)를 천분의 1초로 견준다 · 한쪽이라도 분 단위면 같은 분은 «남았다»(다시 지워도 해가 없다) */
function _vcPracticeLeft_(st) { st = st || {}; var pm = +st.practiceMs || 0, gm = +st.purgedMs || 0, pa = pm || _vcTs_(st.practiceAt), pg = gm || _vcTs_(st.purged);   // [PRACTICE_MS]
  if (!pa) return !!((st.practice || 0) > 0 && !st.purged);
  if (pm && gm) return pm > gm;
  return pa >= pg; }
function _vcPracticeMs_(code) { var lock = LockService.getScriptLock(); try { lock.waitLock(5000); } catch (e) { return; }   // [PRACTICE_MS] 연습 소리 파일이 생긴 때 · 잠금을 못 잡으면 잡을 때 적은 값 그대로
  try { var cur = _vcSt(code); cur.practiceMs = Date.now(); _vcPut(code, cur); } finally { try { lock.releaseLock(); } catch (e) {} } }
/* [VC_DEC_1030_4] Customers 개인코드 칸 전체 — 칸이 없거나 · 한 줄도 없거나 · 읽다 실패하면 null(«행 없음»으로 읽지 않는다) */
function _vcCodeSet_() {
  try { var sh = getCustomersSheet(), c = buildHeaderIndex(sh)['개인코드'], last = sh.getLastRow(), st0 = (typeof P !== 'undefined' && P.DATA_START_ROW) || 2;
    if (!c || last < st0) return null; var o = Object.create(null), n = 0;
    sh.getRange(st0, c, last - st0 + 1, 1).getValues().forEach(function (r) { var x = String((r && r[0]) || '').trim().toUpperCase(); if (x) { o[x] = 1; n++; } });
    return n ? o : null; } catch (e) { return null; } }
/* [VC_DEC_1030_4] AI 소리 폴더(«AI» 하위 폴더)의 파일을 모두 휴지통으로 — 예식일이 없어 30일 지우기가 돌지 않는 예식의 90일 지우기 */
function _vcAiTrashAll_(code) { var n = 0, it = _vcAiFolder(code).getFiles(); while (it.hasNext()) { var f = it.next(); try { if (!f.isTrashed()) { f.setTrashed(true); n++; } } catch (e) {} } return n; }
/* ★[VC_DEC_1030_7 2026-10-30 사장님 «추천대로»] 예식 7일 전 «줄 소리 확정» — 지울 분 목록(없으면 null).
   두 분 목소리로 정한 자리(하객 맞이 g0 · g1 · g3 · 입장 인사 · 소개글을 적은 식전 영상)의 소리가 모두 저장됐고(초안 S.up 에 파일 id) 그중 AI 줄이 하나라도 있을 때 ·
   목소리를 만든 지 하루가 안 됐으면 그 분은 다음 날 다시 본다(막 다시 녹음한 목소리로 줄을 다시 만들 틈) */
function _vcVoiceKeys_(S) { S = S || {}; var ks = []; if (S.guestVoice === 'couple') ks = ks.concat(['g0', 'g1', 'g3']); if (S.entryVoice === 'couple') ks.push('entry'); if (S.pvVoice === 'couple' && String(S.pvText || '').trim()) ks.push('pv'); return ks; }   // 당일 콘솔 rfKeys 와 같은 자리
function _vcModelOffDue_(code, cust, st, today, wy) {
  var d = new Date(wy + 'T00:00:00+09:00'); d.setDate(d.getDate() - 7); if (today < Utilities.formatDate(d, 'Asia/Seoul', 'yyyy-MM-dd')) return null;
  var ws = ['groom', 'bride'].filter(function (w) { var p = st[w] || {}, t = _vcTs_(p.made); return p.voiceId && t && Date.now() - t > 864e5; }); if (!ws.length) return null;
  var S = null; try { S = ((_prodLoad(cust) || {}).ritualDraft || {}).S || null; } catch (e) { return null; } if (!S) return null;
  var ks = _vcVoiceKeys_(S), up = S.up || {}, ai = false; if (!ks.length) return null;
  var all = ks.every(function (k) { var v = up[k]; if (v && typeof v === 'object' && v.src === 'ai') ai = true; return !!(v && typeof v === 'object' && v.id && !/^local:/.test(String(v.id))); });
  return all && ai ? ws : null; }
/* [VC_DEC_1030_7] 목소리 모델만 지우기 — 잠근 채 다시 읽어 voiceId 를 비우고(modelOff · delId) retry 에 먼저 올린 뒤, 잠금 밖에서 업체에 지운다(실패분은 retry 로 매일 다시 · 칸 세기는 그 뒤).
   읽은 녹음 · 안내 소리 파일은 그대로 · 만드는 중인 작업표에 «취소»를 적지 않는다(새 녹음으로 만드는 목소리는 그대로 둔다) */
function _vcModelOff_(code, ws) {   // [VC_DEC_1030_7] 모델만 지운다(파일 · 읽은 녹음 그대로)
  var lock = LockService.getScriptLock(); try { lock.waitLock(10000); } catch (e) { return -1; }
  var ids = [], at = fmtKST(new Date());
  try { var cur = _vcSt(code); ws.forEach(function (w) { var p = cur[w]; if (!p || !p.voiceId) return; ids.push(p.voiceId); cur.retry = (cur.retry || []).filter(function (v) { return v !== p.voiceId; }); cur.retry.push(p.voiceId); p.delId = p.voiceId; p.voiceId = ''; p.modelOff = at; });
    if (ids.length) _vcPut(code, cur); } finally { try { lock.releaseLock(); } catch (e) {} }
  if (!ids.length) return { n: 0, pend: false };
  var cfg = _vcCfg_(code), d1 = _vcSt(code), db = JSON.parse(JSON.stringify(d1)); ids.forEach(function (v) { _vcDelVoice(cfg, d1, v); });
  var pend = ids.some(function (v) { return (d1.retry || []).indexOf(v) > -1; }); _vcSave(code, db, d1); return { n: ids.length, pend: pend }; }
/* ★[VC_DEC_1030_5 2026-10-30 사장님 «추천대로»] 하객 앞 품질 확인 — 예식 3일 전(D-3)부터 예식 날까지, 두 분 AI 목소리 줄 가운데 관리 화면 «확인 ✓»(adminRitualFileOk · RFOK_<코드>)가 없는 줄이 있으면
   아침 운영 보고(aiMorningReport · 96_ai_cost)에 빨간 줄로 싣는다 · 읽기만 한다(발송 · 변경 없음) · 당일 콘솔도 같은 줄에 «스튜디오 확인 안 함» */
function vcStudioCheckDue_() {   // [VC_DEC_1030_5] 읽기만 · 아침 보고가 부른다
  var props = PropertiesService.getScriptProperties(), all = props.getProperties(), now = new Date(), today = Utilities.formatDate(now, 'Asia/Seoul', 'yyyy-MM-dd'), out = [];
  var d3 = new Date(now.getTime() + 3 * 864e5), lim = Utilities.formatDate(d3, 'Asia/Seoul', 'yyyy-MM-dd');
  Object.keys(all).forEach(function (k) { if (!/^VC_[A-Za-z0-9-]+$/.test(k)) return; var code = k.slice(3), cust = null;
    try { cust = findCustomerByCode(code); } catch (e) { return; } if (!cust) return;
    var wy = _ymdOf(cust.get('예식일')), stage = String(cust.get('현재단계') || ''); if (!wy || wy < today || wy > lim || stage === '취소' || stage === '노쇼' || stage === '미계약') return;
    var S = null; try { S = ((_prodLoad(cust) || {}).ritualDraft || {}).S || null; } catch (e) { return; } if (!S) return;
    var ok = {}; try { ok = JSON.parse(all['RFOK_' + code] || '{}') || {}; } catch (e) { ok = {}; }
    var up = S.up || {}, miss = _vcVoiceKeys_(S).filter(function (x) { var v = up[x]; return v && typeof v === 'object' && v.src === 'ai' && v.id && !_rfOkIs_(ok[x], v.id); });   // [RFOK_FILE] 다시 만든 파일은 다시 확인
    if (miss.length) out.push(code + ' · ' + (typeof customerNames === 'function' ? customerNames(cust) : '') + ' · 예식 ' + wy + ' · ' + miss.map(function (x) { return RF_KEYS[x] || x; }).join(' · ') + ' 확인 안 함'); });
  return out; }
/* ★[VOICE_CLONE_0928 8-6] 매일(aiDaily · 96_ai_cost) — 예식 다음 날이 된 예식 · 취소 · 노쇼는 지운다 · 업체 지우기 실패분 다시 · 칸이 45 넘으면 관리자 메일.
   dry=true 면 대상만 로그(previewVoiceClones) */
function purgeVoiceClones(dry) { _gsr_();
  // [VOICE_CLONE_0928] 예식 다음 날 · 취소 · 노쇼 · 미계약 — 업체 목소리 · 읽은 녹음 · 연습 소리
  if (!dry) { try { _rfMailFlush(); } catch (e) {} }   // [RF_MAIL_THROTTLE] 매일 — 30분 묶음에 남은 파일 알림
  var props = PropertiesService.getScriptProperties(), all = props.getProperties(), today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'), done = [];
  var codes = _vcCodeSet_();   // [VC_DEC_1030_4] 개인코드 칸 전체 — 못 읽으면 null(그때는 «행 없음»으로 지우지 않는다)
  Object.keys(all).forEach(function (k) { if (!/^VC_[A-Za-z0-9-]+$/.test(k)) return; var code = k.slice(3), st; try { st = JSON.parse(all[k] || '{}') || {}; } catch (e) { return; }
    var cfg = _vcCfg_(code);
    var rdel = ['groom', 'bride'].filter(function (w) { return st[w] && st[w].read && st[w].read.id && st[w].read.del; });   // [VC_READ_DEL] 못 보낸 읽은 녹음 — 예식 날과 상관없이 다시
    var rold = ['groom', 'bride'].filter(function (w) { return st[w] && st[w].rdOld && st[w].rdOld.length; });   // [VC_RD_OLD] 다시 만들 때 못 지운 옛 읽은 녹음 — 지금 쓰는 녹음(read)은 건드리지 않는다
    if (!dry && ((st.retry && st.retry.length) || rdel.length || rold.length || st.purgePend)) { var b0 = JSON.parse(JSON.stringify(st)), at = fmtKST(new Date()); (st.retry || []).slice().forEach(function (v) { _vcDelVoice(cfg, st, v); });
      rdel.forEach(function (w) { _vcReadTrash(st[w], at); }); rold.forEach(function (w) { _vcRdOldTrash_(st[w]); });
      if (st.purgePend && !_vcPracticeTrash(code) && !_vcPendOf(st)) { st.purged = st.purgePend; st.purgedMs = +st.purgePendMs || 0; delete st.purgePend; delete st.purgePendMs; }   // [PRACTICE_MS] 처음 정리를 시작한 때   // [VC_PURGE_TRUE] 남은 것이 다 지워졌을 때 «지웠다»
      _vcSave(code, b0, st); st = _vcSt(code); }   // ★[VC_PURGE_MERGE 2026-10-08 목소리 1라운드 79] 시작 때 읽은 옛 상태로 덮지 않는다 — 그 사이 만든 목소리를 지웠다
    var live = ['groom', 'bride'].some(function (w) { return st[w] && (st[w].voiceId || (st[w].read && st[w].read.id)); });
    /* ★[PRACTICE_PURGE 2026-10-30 GPT 14차 점검(고객) 14-06] 목소리 · 읽은 녹음이 없어도 연습 소리(두 분 글을 읽은 «연습 소리» 파일)가 남아 있으면 지우기 판정까지 간다 —
       종전엔 여기서 돌아가 예식일이 없는 예식의 연습 소리가 90일이 지나도 남았다(처리방침 «마지막 이용 후 90일»). 남았나 = 마지막 연습 뒤에 «다 지웠다»(purged)가 없다 */
    if (!live && _vcPracticeLeft_(st)) live = true;
    if (!live) return;
    /* ★[VC_DEC_1030_4 2026-10-30 사장님 «추천대로»] 고객 행 읽기가 «실패»(예외)면 아무것도 하지 않는다 — 실패를 «행 없음»으로 읽으면 모든 예식의 목소리를 지울 수 있다.
       «행 없음» = 이 줄의 찾기가 오류 없이 null 이고 · 개인코드 칸 전체 읽기(codes)도 성공했는데 그 코드가 없을 때만 */
    var cust = null, rdOk = false; try { cust = findCustomerByCode(code); rdOk = true; } catch (e) {}
    if (!rdOk) return;
    var absent = !cust && !!codes && !codes[String(code).toUpperCase()];
    if (!cust && !absent) return;   // 행을 못 찾았는데 «없다»고 확인도 못 했다 — 그대로 둔다
    var wy = cust ? _ymdOf(cust.get('예식일')) : '', stage = cust ? String(cust.get('현재단계') || '') : '';
    var gone = stage === '취소' || stage === '노쇼' || stage === '미계약';
    var why = gone ? stage : (wy && today > wy) ? wy : '';
    /* [VC_DEC_1030_4] 예식일이 없는 예식 — 마지막 활동 + 90일이 지나면(목소리 · 읽은 녹음 · 연습 · AI 소리 폴더) · 행이 정말 없는 예식은 바로(시험 예식은 90일 규칙만) */
    var stale90 = false;
    if (!why && !wy) { var la = _vcLastAct_(st); stale90 = !!(la && Date.now() - la > VC_LIM.idle * 864e5);
      if (absent && !_voiceStudio(code)) why = '고객 행 없음'; else if (stale90) why = '예식일 없음 · 마지막 활동 ' + VC_LIM.idle + '일 지남'; }
    if (!why) {
      /* ★[VC_DEC_1030_7 2026-10-30 사장님 «추천대로»] 예식 7일 전부터 · 두 분 목소리 줄 소리가 다 저장됐으면 업체 쪽 목소리 모델을 지운다(소리 파일은 둔다 · 읽은 녹음은 예식 다음 날) —
         업체 «목소리 칸»(모든 예식이 같이 씀)을 비운다 · 그 뒤 다시 만들려면 다시 녹음해야 한다(카드 한 줄) · 막 만든 목소리(하루 안)는 두고 다음 날 다시 본다 */
      var mo = wy ? _vcModelOffDue_(code, cust, st, today, wy) : null;
      if (mo && mo.length) { var _mr = dry ? null : _vcModelOff_(code, mo); done.push(code + '(예식 ' + wy + ' · 7일 전 · 줄 소리 다 저장) 목소리 모델 ' + mo.join(' · ') + (_mr === -1 ? ' · 잠금 실패 · 다음에 다시' : (_mr && _mr.pend) ? ' · 업체 지우기 다시' : '')); }
      return; }
    var _pn = dry ? 0 : _vcPurgeNow(code);
    if (!dry && stale90 && _pn !== -1) { try { _vcAiTrashAll_(code); } catch (e) {} }   // [VC_DEC_1030_4] AI 소리 폴더까지(예식일이 없어 30일 지우기 purgeRitualFiles 가 돌지 않는다)
    done.push(code + '(' + why + ')' + (_pn === -1 ? ' · 잠금 실패 · 다음에 다시' : (_pn && _pn.pend) ? ' · 다 못 지움 · 다음에 다시' : '')); });   // [VC_PURGE_TRUE]   // [VC_DEL_LOCKED] 잠금을 못 잡으면 아무것도 안 바꾸고 다음 날 다시(목소리가 남아 있어 live 로 다시 잡힌다)
  if (!dry) { try { var os = _vcOrphanSweep_(today); if (os.del || os.seen || os.fail) done.push('주인 없는 목소리 ' + os.del + ' 지움 · ' + os.seen + ' 지켜봄' + (os.fail ? ' · ' + os.fail + ' 못 지움' : '')); } catch (e) {} }   // [VC_ORPHAN] 칸 세기 전에
  if (!dry) { try { CacheService.getScriptCache().remove('VC_SLOTS'); var sl = _vcSlots(); if (sl && sl.used != null && sl.used > VC_LIM.slotWarn) _vcAlert('slots', 'AI 목소리 칸이 ' + sl.used + ' / ' + (sl.total == null ? 50 : sl.total) + ' 이에요 · 정리하거나 요금제를 확인해 주세요'); } catch (e) {} }   // [VC_SLOTS] 칸 45 넘으면 관리자 메일
  Logger.log('purgeVoiceClones' + (dry ? '(미리보기)' : '') + ': ' + (done.length ? done.join(' / ') : '대상 없음'));
  return done; }
function previewVoiceClones() { _requireAdmin(); return purgeVoiceClones(true); }
/* ★VC_FOLD_0928 — 아래 둘(_vcSlots · vcSelfTest)은 다른 세션이 cowork-docs-auto-deploy-f41sfk 가지에 만들어 «설계 확인까지 보류»한 122ace20 을 0928 확정에 맞춰 들인 것 — 201 응답 · _vcTts 바이트 */
/* ★[VC_SLOTS 2026-09-28 지시문 5-7 «관리 화면에 쓰는 칸 / 전체 칸»] 요금제의 목소리 칸 — 타입캐스트가 알려 주는 값을 그대로 쓴다.
   GET /v1/users/me/subscription(plan · credits · limits.custom_voice_slot) · GET /v1/custom-voices(만든 목소리 목록) — SDK(typecast-go client.go · models.go) 원본으로 확인.
   ★열 때마다 부르지 않게 10분 캐시 · 키가 없으면 null(관리 화면에 줄이 안 생긴다) · 실패는 err 에 HTTP 코드. */
function _vcSlots() { _gsr_();
  var cfg = _vcCfg_(); if (!cfg.key) return null;   // [VC_SLOTS]
  var c = CacheService.getScriptCache(), v = c.get('VC_SLOTS'); if (v) { try { return JSON.parse(v); } catch (e) {} }
  var o = { on: cfg.clone, plan: '', total: null, used: null, credits: null, err: '' };
  try { var s = _vcFetch(cfg, 'get', '/v1/users/me/subscription');
    if (s.code === 200) { var j = JSON.parse(s.r.getContentText() || '{}') || {}; o.plan = j.plan || ''; o.total = (j.limits || {}).custom_voice_slot; o.credits = j.credits || null; } else o.err = 'sub ' + s.code;
    var l = _vcFetch(cfg, 'get', '/v1/custom-voices');
    if (l.code === 200) { var a = JSON.parse(l.r.getContentText() || '[]'); o.used = (a && a.length) || 0; } else o.err += (o.err ? ' · ' : '') + 'list ' + l.code;
  } catch (e) { o.err = 'fetch'; }
  c.put('VC_SLOTS', JSON.stringify(o), 600); return o;
}

/* ★★[VC_SELFTEST 2026-09-28 사장님 «타입캐스트 무료 요금제 API 키로 · 우리 목소리로만 시험 · 고객 목소리 쓰지 않기 · 무료 요금제에서 인스턴트 복제가 안 되면 알려 주세요»]
   GAS 편집기에서 80_production 파일을 열고 → vcSelfTest 실행. 로그에 ①~⑥ 이 찍힌다. 발송 없음 · 고객 기록(VC_<코드>)을 건드리지 않는다.
   ★스위치(VOICE_CLONE)는 켜지 않아도 돈다 — 고객 화면은 그대로 꺼져 있다. 필요한 것은 TYPECAST_API_KEY 하나.
   ① 키 · 요금제 · 목소리 칸  ② 시험 녹음(드라이브 «ME_목소리시험» 폴더의 가장 최근 소리 파일 · 우리가 직접 녹음한 것)
   ③ 인스턴트 복제  ④ 그 목소리로 한 문장 → 같은 폴더에 mp3 로 저장(귀로 들어 보기)  ⑤ 만든 목소리 바로 지우기  ⑥ 남은 칸
   ★[VC_OURS_ONLY] 고객 폴더(ME_예식준비파일) 안의 파일은 받지 않는다 — 시험에 고객 목소리를 쓰지 않는다. */
var VC_TEST_FOLDER = 'ME_목소리시험', VC_TEST_LINE = '안녕하세요. 모먼트에딧 목소리 시험입니다. 오늘 와 주셔서 고맙습니다.';
function vcSelfTest() { _requireAdmin();
  var cfg = _vcCfg_(), L = [], vid = '';   // [VC_SELFTEST]
  function log(t) { L.push(t); Logger.log(t); }
  function body(x) { try { return String(x.r.getContentText() || '').slice(0, 300); } catch (e) { return ''; } }
  if (!cfg.key) { log('① 키 없음 — 프로젝트 설정(톱니) → 스크립트 속성 → TYPECAST_API_KEY 를 넣고 다시 실행해 주세요'); return L.join('\n'); }
  var sub = _vcFetch(cfg, 'get', '/v1/users/me/subscription'), slot = null;
  if (sub.code === 401 || sub.code === 403) { log('① 키가 맞지 않아요(HTTP ' + sub.code + ') — 타입캐스트에서 키를 다시 복사해 넣어 주세요 · ' + body(sub)); return L.join('\n'); }
  if (sub.code === 200) { var sj = {}; try { sj = JSON.parse(sub.r.getContentText() || '{}') || {}; } catch (e) {}
    slot = (sj.limits || {}).custom_voice_slot; var cr = sj.credits || {};
    log('① 키 OK · 요금제 ' + (sj.plan || '?') + ' · 크레딧 ' + (cr.used_credits == null ? '?' : cr.used_credits) + ' / ' + (cr.plan_credits == null ? '?' : cr.plan_credits) + ' · 목소리 칸 ' + (slot == null ? '?' : slot));
    if (slot === 0) log('   ★ 이 요금제는 목소리 칸이 0 이에요 — 인스턴트 복제가 안 될 가능성이 커요(③ 에서 실제로 확인)');
  } else log('① 요금제 조회 HTTP ' + sub.code + ' · ' + body(sub) + ' (계속 진행)');
  var it = DriveApp.getFoldersByName(VC_TEST_FOLDER), dir = it.hasNext() ? it.next() : DriveApp.createFolder(VC_TEST_FOLDER), file = null, fs = dir.getFiles();
  while (fs.hasNext()) { var f = fs.next(); if (f.isTrashed() || !/^audio\//.test(f.getMimeType() || '') || /^시험 결과/.test(f.getName())) continue; if (!file || f.getDateCreated() > file.getDateCreated()) file = f; }
  if (!file) { log('② 시험 녹음 없음 — 드라이브 «' + VC_TEST_FOLDER + '» 폴더(방금 만들었어요)에 사장님 목소리 녹음(30초쯤 · wav · mp3 · m4a)을 올리고 다시 실행해 주세요'); return L.join('\n'); }
  var ps = file.getParents(); while (ps.hasNext()) { var pf = ps.next(), pn = pf.getName(), gp = pf.getParents();
    if (pn === RF_ROOT_FOLDER || (gp.hasNext() && gp.next().getName() === RF_ROOT_FOLDER)) { log('② 이 파일은 고객 폴더에 있어요 — 시험에는 우리 목소리만 씁니다 [VC_OURS_ONLY]'); return L.join('\n'); } }
  var blob = file.getBlob(); if (blob.getBytes().length > 25 * 1048576) { log('② 파일이 25MB 를 넘어요 — 30초쯤으로 줄여 주세요'); return L.join('\n'); }
  log('② 시험 녹음: ' + file.getName() + ' · ' + Math.round(blob.getBytes().length / 1024) + 'KB · ' + blob.getContentType());
  var name = ('ME-selftest-' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'MMddHHmm')).slice(0, 30);
  var x = _vcFetch(cfg, 'post', '/v1/custom-voices/instant-clone', { form: { name: name, model: VC_MODEL, file: blob.setName(file.getName()) } }), cj = {};
  try { cj = JSON.parse(x.r.getContentText() || '{}') || {}; } catch (e) {}
  if ((x.code !== 200 && x.code !== 201) || !cj.voice_id) { log('③ 인스턴트 복제 실패 HTTP ' + x.code + ' · ' + body(x));
    if (x.code === 402 || x.code === 403 || slot === 0) log('   ★ 결론: 이 요금제(키)로는 인스턴트 복제를 할 수 없어요 — 요금제를 바꾸거나 타입캐스트 답을 기다려야 해요');
    return L.join('\n'); }
  vid = cj.voice_id; log('③ 복제 OK · voice_id ' + vid + (cj.status ? ' · ' + cj.status : ''));
  try { var mp3 = _vcTts(cfg, vid, VC_TEST_LINE, 1);   // [VOICE_CLONE_0928] _vcTts 는 바이트를 돌려준다
    var out = dir.createFile(Utilities.newBlob(mp3, 'audio/mpeg', '시험 결과 ' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'MM-dd HH-mm') + '.mp3'));
    log('④ 읽기 OK · 드라이브 «' + VC_TEST_FOLDER + '» 에 저장 — 귀로 들어 봐 주세요: ' + out.getUrl());
  } catch (e) { log('④ 읽기 실패 — ' + e.message); }
  var d = _vcFetch(cfg, 'delete', '/v1/custom-voices/' + encodeURIComponent(vid)); log('⑤ 만든 목소리 지우기 HTTP ' + d.code + (d.code === 200 || d.code === 204 ? ' · OK' : ' · ' + body(d)));
  var ls = _vcFetch(cfg, 'get', '/v1/custom-voices'); try { CacheService.getScriptCache().remove('VC_SLOTS'); } catch (e) {}
  if (ls.code === 200) { var la = []; try { la = JSON.parse(ls.r.getContentText() || '[]') || []; } catch (e) {} log('⑥ 지금 쓰는 칸 ' + la.length + (slot == null ? '' : ' / ' + slot) + (la.some(function (v) { return v.voice_id === vid; }) ? ' · ★방금 지운 목소리가 목록에 아직 있어요(soft-delete)' : '')); }
  else log('⑥ 목록 조회 HTTP ' + ls.code);
  return L.join('\n');
}

/* [VOICE_CLONE_0928 8-7 · 6-7] 관리 화면 — «AI 목소리 칸 n / 50» · «이번 달 AI 글자 n / 200,000» · 이 예식의 사람별 상태 · 업체 지우기 실패 */
function adminVoiceUsage(code) {
  _requireAdmin('');   // [VOICE_CLONE_0928]
  var p = PropertiesService.getScriptProperties(), m = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM'), sl = null; try { sl = _vcSlots(); } catch (e) {}
  var out = { ok: true, chars: +p.getProperty('VCCHARS_' + m) || 0, charsCap: _vcMonthCap_(p),   /* [VC_DEC_1030_6] 이번 달 기준 한 곳 */ slots: sl ? sl.used : null, slotsCap: sl && sl.total != null ? sl.total : 50, plan: sl ? sl.plan : '', mode: _vcCfg_(code || '').mode };
  if (code) { var st = _vcSt(String(code)); out.who = {}; ['groom', 'bride'].forEach(function (w) { var q = st[w] || {}; out.who[w] = { consent: q.consent || null, ready: !!q.voiceId, modelOff: q.modelOff || '', made: q.made || '', tries: q.tries || 0, read: q.read && q.read.id ? { phrase: q.read.phrase || '', at: q.read.at || '' } : null, deleted: q.deleted || '' }; });
    out.make = st.make || { total: 0, per: {} }; out.practice = st.practice || 0; out.retry = (st.retry || []).length; out.purged = st.purged || '';
    try { out.lastErr = JSON.parse(p.getProperty('VCERR_' + String(code)) || 'null'); } catch (e) { out.lastErr = null; } }   // [VC_WHY] 마지막 실패 한 건
  return out; }
function adminVoiceRead(code, who) {   // [VOICE_CLONE_0928] 읽은 녹음 듣기(예식 다음 날까지)
  _requireAdmin('');
  var q = (_vcSt(String(code || '').trim())[String(who || '')] || {}).read; if (!q || !q.id) return { ok: false, error: '읽은 녹음이 없어요(지웠거나 아직 없음).' };
  try { var b = DriveApp.getFileById(q.id).getBlob(); return { ok: true, phrase: q.phrase || '', mime: b.getContentType() || 'audio/wav', data: Utilities.base64Encode(b.getBytes()) }; } catch (e) { return { ok: false, error: '파일을 열지 못했어요.' }; } }

// 하객 업로드 1건 — guide.html 이 파일 하나씩 순차로 부른다(한 번에 몰아 보내지 않는 이유는 프런트 주석 참고).
function handleGuestPhoto(body) { _gsr_();
  body = body || {};
  var token = String(body.g || '').trim();
  if (!token || token.length < 8 || token.length > 40) return { ok: false, error: '잘못된 주소예요.' };

  var mime = String(body.mime || '').trim().toLowerCase();
  if (!/^(image|video)\/[a-z0-9.+-]+$/.test(mime)) return { ok: false, error: '사진과 영상만 올릴 수 있어요.' };

  var b64 = String(body.data || '').replace(/^data:[^,]*,/, '').replace(/\s+/g, '');
  if (!b64) return { ok: false, error: '파일이 비어 있어요.' };
  /* ★[B2_MA_70 2026-11-06 2차 B2-마70] 실제 파일 바이트 수로 잰다 — Base64 끝의 채움 문자(=)를 빼지 않아 화면이 보낸 20×1,048,576 바이트 파일을 넘는다고 거절할 수 있었다.
     화면(guide.html)과 같은 «20×1,048,576 바이트 포함» 한도 · 실제로 넘는 파일은 그대로 거절한다 */
  var _pad = /==$/.test(b64) ? 2 : (/=$/.test(b64) ? 1 : 0);
  var bytes = Math.floor(b64.length * 3 / 4) - _pad;
  if (bytes > GP_MAX_FILE_MB * 1048576) return { ok: false, error: '파일 한 개에 ' + GP_MAX_FILE_MB + 'MB까지 올릴 수 있어요.' };
  // [B2_MA_19] 전송 식별값 — 화면이 파일마다 만들어 다시 보낼 때도 같은 값을 쓴다(없으면 종전처럼 매번 새 파일)
  var uid = String(body.uid || '').trim(); if (!/^[A-Za-z0-9_-]{8,40}$/.test(uid)) uid = '';

  var cust = _findCustomerBy('안내공유토큰', token, false);
  if (!cust) return { ok: false, error: '안내를 찾을 수 없어요.' };
  var _ci = _guideCloseInfo(_ymdOf(cust.get('예식일'))); if (_ci.closed) return { ok: false, expired: true, reason: _ci.reason, help: !!_ci.help, error: _ci.error };

  var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
  // ★열 가드 — 없으면 저장하지 않는다. writeCell 이 조용히 건너뛰어 '올렸는데 없다'가 되는 것을 막는다.
  if (!colOf['하객사진폴더ID']) return { ok: false, ecode: 'G3', _why: 'Customers 에 하객사진폴더ID 열 없음', error: '아직 준비 중이에요. 두 분께 알려 주세요.' };   // [ERR_CODE_GAS] 설정(3) — 다시 눌러도 안 된다

  /* ★[B2_MA_19 2026-11-06 2차 B2-마19 · d-09] 같은 전송을 두 번 저장하지 않는다 — 저장은 됐는데 응답만 끊긴 사진을 화면이 «다시 확인하기»로 다시 보내면
     이미 받은 것으로 답한다(행사별로 열쇠를 나눈다 · 파일 이름만으로 판단하지 않는다 · 같은 식별값에 다른 크기가 오면 거절) */
  var _uk = uid ? ('gpu_' + token + '_' + uid) : '', _svc = null;
  if (uid) {
    try { _svc = CacheService.getScriptCache(); } catch (e) {}
    var _seen = _svc ? _svc.get(_uk) : null;
    if (_seen == null) { var _fd0 = String(cust.get('하객사진폴더ID') || '').trim();
      if (_fd0) { try { var _it = DriveApp.getFolderById(_fd0).searchFiles('title contains "' + uid + '"'); if (_it.hasNext()) _seen = String(_it.next().getSize()); } catch (e) {} } }
    if (_seen != null) {
      if (Number(_seen) !== bytes) return { ok: false, ecode: 'G0', error: '같은 사진 표시로 다른 파일이 왔어요. 사진을 다시 골라 주세요.' };
      return { ok: true, dup: true, n: Number(cust.get('하객사진수') || 0) || 0 };
    }
  }

  // (1) 폴더 확보 — 첫 하객 여럿이 동시에 눌러도 폴더가 둘 생기지 않게 짧게 잠근다.
  /* ★[B2_MA_86 2026-11-06 2차 B2-마86] 남은 장수 · 용량을 «같은 짧은 잠금 안»에서 확인하고 이 한 장 몫을 예약한다 —
     종전엔 잠금 밖에서 검사해 여러 하객이 동시에 남은 한도를 함께 통과할 수 있었다. 저장이 끝나면 확정 · 실패하면 되돌린다.
     용량은 정수 바이트로 쌓고(속성 GPB_<토큰>) 시트의 MB 는 보여 주기용으로만 반올림한다. 실패 글은 실제로 찬 한도를 말한다(limit) */
  var lock = LockService.getScriptLock(), fid = '', _rk = 'gpres_' + token;
  /* [ERR_CODE_GAS 2026-10-07] 잠금 대기(G1)와 폴더 만들기 실패(G4)를 가른다 — 종전엔 둘 다 «지금은 붐벼요» */
  try { lock.waitLock(20000); } catch (e) { try { if (typeof lockBusySignal === 'function') lockBusySignal('guestPhoto'); } catch (_l) {} return { ok: false, ecode: 'G1', error: '지금은 붐벼요. 잠시 뒤 다시 눌러 주세요.' }; }
  try {
    var f1 = _findCustomerBy('안내공유토큰', token, false) || cust;
    var res = _gpResGet_(_rk), used = _gpBytesGet_(token, f1);
    if ((Number(f1.get('하객사진수') || 0) || 0) + res.n >= GP_MAX_FILES) return { ok: false, full: true, limit: 'count', error: '받을 수 있는 사진 수가 찼어요.' };
    if (used + res.b + bytes > GP_MAX_TOTAL_MB * 1048576) return { ok: false, full: true, limit: 'size', error: '받을 수 있는 사진 용량이 찼어요.' };
    fid = _gpFolderFor(f1, sheet, colOf);
    if (fid) { res.n += 1; res.b += bytes; _gpResPut_(_rk, res); }
  } catch (e) {
    return { ok: false, ecode: 'G4', _why: 'gp folder ' + String(e && e.message || e).slice(0, 170), error: '사진 둘 곳을 열지 못했어요. 잠시 뒤 다시 눌러 주세요.' };
  } finally { try { lock.releaseLock(); } catch (e2) {} }
  if (!fid) return { ok: false, ecode: 'G3', _why: 'gp folder 없음', error: '저장할 곳을 열지 못했어요.' };

  // (2) 파일 쓰기 — ★잠금 밖. 여기가 느린 구간이라 잠그면 하객들이 줄을 서다 당일에 실패한다.
  try {
    var _nm = _gpSafeName(body.name, mime); if (uid) _nm = _nm.replace(/^(\d{4}-\d{6})_/, '$1_' + uid + '_');   // [B2_MA_19] 이름에 식별값 — 캐시가 비어도 드라이브에서 다시 찾는다
    var _gf = DriveApp.getFolderById(fid).createFile(Utilities.newBlob(Utilities.base64Decode(b64), mime, _nm)), _gfid = '';
    try { _gfid = String(_gf.getId() || ''); } catch (e7) {}   // [B2_FIX_MA_82] 이 전송의 파일 — 다시 센 목록에 이미 들었으면 또 더하지 않는다
    if (_svc && _uk) { try { _svc.put(_uk, String(bytes), 21600); } catch (e) {} }
  } catch (e) {   // [ERR_CODE_GAS] 드라이브 실패 — 연결 탓(«끊겼어요»)으로 말하지 않는다
    try { lock.waitLock(20000); var r0 = _gpResGet_(_rk); r0.n = Math.max(0, r0.n - 1); r0.b = Math.max(0, r0.b - bytes); _gpResPut_(_rk, r0); } catch (e4) {} finally { try { lock.releaseLock(); } catch (e5) {} }   // [B2_MA_86] 예약을 되돌린다
    return { ok: false, ecode: 'G4', _why: 'drive ' + String(e && e.message || e).slice(0, 180), error: '사진을 저장하지 못했어요. 다시 눌러 주세요.' };
  }

  // (3) 집계 — 다시 짧게 잠그고 **그때 읽은 값**에 더한다(동시 업로드로 숫자가 덮이지 않게).
  //     ★여기가 실패해도 사진은 이미 저장됐다 → 하객에게는 성공으로 답한다. 숫자는 부부 화면 표시용일 뿐이다.
  /* ★[B2_MA_82 2026-11-06 2차 B2-마82] 집계가 실패하면 «다시 맞추기» 표시(GPRECOUNT_<토큰>)를 남기고, 다음 업로드에서 폴더의 실제 파일로 장수 · 용량을 다시 만든다
     (몇 번을 다시 해도 같은 값 · 늘지 않는다). 그동안 마이페이지는 «사진 수를 확인하고 있어요.» */
  var n = (Number(cust.get('하객사진수') || 0) || 0) + 1, _pp = PropertiesService.getScriptProperties();
  try {
    lock.waitLock(20000);
    var r1 = _gpResGet_(_rk); r1.n = Math.max(0, r1.n - 1); r1.b = Math.max(0, r1.b - bytes); _gpResPut_(_rk, r1);
    var f2 = _findCustomerBy('안내공유토큰', token, false) || cust;
    /* [B2_FIX_MA_82 2026-11-06 재검증 재수정] 다시 센 목록(GPRCID_)에 이 파일이 이미 들었으면 +1 하지 않는다 — 다른 전송의 다시 세기가
       아직 쓰는 중이던 이 파일까지 세어, 이 전송이 또 더하면 한 장이 둘로 셌다. 몇 번을 다시 세도 같은 값(폴더 실제 파일) */
    var _rcl = []; try { _rcl = JSON.parse(_pp.getProperty('GPRCID_' + token) || '[]') || []; } catch (e8) { _rcl = []; }
    var _counted = !!(_gfid && _rcl.indexOf(_gfid) !== -1);
    if (_pp.getProperty('GPRECOUNT_' + token)) {
      var rc = _gpRecountApply_(token, fid, sheet, colOf, f2);
      n = rc.n;
      touchCustomer(sheet, colOf, f2.num, { '하객사진최근': fmtKST(new Date()) });
    } else if (_counted) {
      n = Number(f2.get('하객사진수') || 0) || 0;
      _rcl.splice(_rcl.indexOf(_gfid), 1); _pp.setProperty('GPRCID_' + token, JSON.stringify(_rcl));
      touchCustomer(sheet, colOf, f2.num, { '하객사진최근': fmtKST(new Date()) });
    } else {
      n = (Number(f2.get('하객사진수') || 0) || 0) + 1;
      var nb = _gpBytesGet_(token, f2) + bytes;
      _pp.setProperty('GPB_' + token, String(nb));
      touchCustomer(sheet, colOf, f2.num, {
        '하객사진수': n,
        '하객사진MB': Math.round(nb / 1048576 * 10) / 10,
        '하객사진최근': fmtKST(new Date())
      });
    }
  } catch (e) { try { _pp.setProperty('GPRECOUNT_' + token, '1'); } catch (e6) {} /* 집계 실패는 사진 유실이 아니다 · [B2_MA_82] 다시 맞추기 표시 */ }
  finally { try { lock.releaseLock(); } catch (e3) {} }
  /* ★[GP_FILL_ALERT_1107 2026-11-07 대본 규칙 감사 ⑤] 하객 사진이 상한(GP_MAX_FILES)의 80% · 가득에 닿으면 관리자 메일 — 칸마다 예식당 한 번(GPALERT_<토큰>).
     상한 숫자는 그대로(사장님 결정 대기). 사진 저장 결과에는 영향 없음(실패해도 성공으로 답한다) */
  try {
    var _lvl = n >= GP_MAX_FILES ? 'full' : (n >= Math.ceil(GP_MAX_FILES * 0.8) ? '80' : '');
    if (_lvl) { var _ak = 'GPALERT_' + token, _was = String(_pp.getProperty(_ak) || '');
      if (_was !== _lvl && !(_was === 'full')) { _pp.setProperty(_ak, _lvl);
        var _cc = String(cust.get('개인코드') || '');
        if (typeof _nfAdminLineEmail === 'function') _nfAdminLineEmail('하객 사진 ' + (_lvl === 'full' ? '가득' : '80%') + ' · ' + _cc + ' · ' + n + ' / ' + GP_MAX_FILES + '장' + (_lvl === 'full' ? ' · 더는 받지 않아요' : '')); } }
  } catch (e9) {}

  return { ok: true, n: n };
}
/* [B2_MA_86] 예약(아직 저장 중인 장수 · 바이트) — 15분 캐시. 시간이 지나 사라진 예약은 실패로 세지 않는다(그냥 비운다) */
function _gpResGet_(k) { try { var v = CacheService.getScriptCache().get(k); var o = v ? JSON.parse(v) : null; if (o && isFinite(o.n) && isFinite(o.b)) return { n: Math.max(0, +o.n), b: Math.max(0, +o.b) }; } catch (e) {} return { n: 0, b: 0 }; }
function _gpResPut_(k, o) { try { CacheService.getScriptCache().put(k, JSON.stringify({ n: o.n, b: o.b }), 900); } catch (e) {} }
/* [B2_MA_86] 쌓인 용량(정수 바이트) — 없으면 시트의 MB 로 시작한다(옛 예식) */
function _gpBytesGet_(token, cust) { var v = PropertiesService.getScriptProperties().getProperty('GPB_' + token); if (v != null && isFinite(+v)) return Math.max(0, Math.floor(+v)); return Math.round((Number(cust.get('하객사진MB') || 0) || 0) * 1048576); }
/* [B2_MA_82] 폴더의 실제 파일로 장수 · 바이트를 다시 센다 · [B2_FIX_MA_82] 최근 30분에 생긴 파일 id(recent) — 아직 집계 전인 전송일 수 있다 */
function _gpRecount_(fid) { var n = 0, b = 0, recent = [], t0 = Date.now() - 1800000; var it = DriveApp.getFolderById(fid).getFiles();
  while (it.hasNext()) { var f = it.next(); n++; b += f.getSize(); try { var dc = f.getDateCreated(); if (dc && dc.getTime() >= t0) recent.push(String(f.getId())); } catch (e) {} }
  return { n: n, b: b, recent: recent }; }
/* [B2_FIX_MA_82 2026-11-06 재검증 재수정] 다시 맞추기를 한 곳에서 — 업로드 · 마이페이지 상태 조회가 함께 쓴다(★호출자가 잠근 채로).
   장수 · 바이트 = 폴더 실제 파일(같은 값 · 늘지 않는다) · 방금 센 최근 파일 id 를 남겨 쓰는 중이던 전송이 다시 더하지 않게 · 표시(GPRECOUNT_)를 지운다 */
function _gpRecountApply_(token, fid, sheet, colOf, row) {
  var rc = _gpRecount_(fid), pp = PropertiesService.getScriptProperties();
  pp.setProperty('GPB_' + token, String(rc.b));
  pp.setProperty('GPRCID_' + token, JSON.stringify(rc.recent.slice(-200)));
  touchCustomer(sheet, colOf, row.num, { '하객사진수': rc.n, '하객사진MB': Math.round(rc.b / 1048576 * 10) / 10 });
  pp.deleteProperty('GPRECOUNT_' + token);
  return rc;
}
/* [B2_FIX_MA_82] 마이페이지 상태 조회 때도 다시 맞춘다 — 종전엔 다음 업로드 때만이라 마지막 전송의 집계 실패는 영영 안 맞았다.
   잠금은 짧게 시도만(못 잡으면 «사진 수를 확인하고 있어요.»로 두고 다음 조회에서) · 돌려주는 값 = { n, recounting } */
function _gpStateNow_(r) {
  var n = Number(r.get('하객사진수') || 0) || 0, t = String(r.get('안내공유토큰') || '').trim(), pp;
  try { pp = PropertiesService.getScriptProperties(); if (!t || !pp.getProperty('GPRECOUNT_' + t)) return { n: n, recounting: false }; } catch (e) { return { n: n, recounting: false }; }
  var fid = String(r.get('하객사진폴더ID') || '').trim(); if (!fid) return { n: n, recounting: true };
  var lock = LockService.getScriptLock();
  try { if (!lock.tryLock(3000)) return { n: n, recounting: true }; } catch (e) { return { n: n, recounting: true }; }
  try {
    if (!pp.getProperty('GPRECOUNT_' + t)) { var r0 = _findCustomerBy('안내공유토큰', t, false); return { n: r0 ? (Number(r0.get('하객사진수') || 0) || 0) : n, recounting: false }; }
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet), row = _findCustomerBy('안내공유토큰', t, false);
    if (!row) return { n: n, recounting: true };
    return { n: _gpRecountApply_(t, fid, sheet, colOf, row).n, recounting: false };
  } catch (e) { return { n: n, recounting: true }; }
  finally { try { lock.releaseLock(); } catch (e2) {} }
}

// [1회 실행] Customers 에 하객사진 열 4개 추가(멱등). ★'새 버전' 배포 _전에_ 실행할 것.
//   ★폴더ID를 **마지막**에 넣는다 — handleGuestPhoto 가 그 열 하나로 '전부 있음'을 판정하므로,
//     중간에 실패해도 '열은 반쪽인데 저장은 받는' 상태가 생기지 않는다(addProdTrackColumns 와 같은 규칙).
function addGuestPhotoColumns() { _requireAdmin();
  var sheet = getCustomersSheet(), added = [];
  ['하객사진수', '하객사진MB', '하객사진최근', '하객사진폴더ID'].forEach(function (h) {
    var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (v) { return String(v).trim(); });
    if (headers.indexOf(h) !== -1) return;
    sheet.getRange(1, sheet.getLastColumn() + 1).setValue(h);
    added.push(h);
  });
  return added.length ? ('추가됨: ' + added.join(', ')) : '이미 다 있음';
}

// [정리] 예식 후 GP_KEEP_DAYS(180일) 지난 하객사진 폴더를 휴지통으로 — 개인정보 보관 최소화.
//   ★기본 드라이런(로그만) · 실제 삭제는 purgeGuestPhotos(false). 결과물 인도 6개월과 같은 기준이라
//     부부가 받아 갈 시간을 충분히 준 뒤에만 지운다.
function purgeGuestPhotos(dryRun) { _requireAdmin();
  /* ★[PURGE_POLICY_1106 2026-11-06] 본문은 70_journey _pgGuestPhotos_ — 인도 완료 후 6개월 · 영구 삭제 · 매일 07시(종전엔 예식일+180일 · 트리거 없음 · 휴지통).
     편집기에서 부르면 늘 시험(미리보기) · 실제 삭제는 매일 정리가 PURGE_LIVE 로 한다 */
  var o = _pgGuestPhotos_(false, _kstYmd(new Date()));
  var msg = '[시험] 하객 사진 정리 대상 ' + o.target + '건 · 실패 ' + o.fail + (o.codes.length ? ' - ' + o.codes.join(', ') : '');
  Logger.log(msg); return msg;
}
function purgeGuestPhotosApply() { _requireAdmin(); return purgeGuestPhotos(false); }   // GAS 편집기는 인자를 못 넘긴다 - 실행용 래퍼

// ==============================================================================
// ★★[SNAP_PICK_V2 2026-09-26 사장님 회의 · «고르는 스냅 기획»] 서버 — 저장 형식 · 사진 올리기 · 마감 · 디렉터 확인 · 촬영 브리프
//   부부 화면: mypage.html 스냅 블록(다섯 걸음) · 장면 목록 원천: assets/snap-refs.js · 기획서: docs/plans/PLAN_마이페이지_스냅사진.md §11
//   ① 저장 형식 v2 = { v:2, zones:{ candle:{picks,ups,links,note?}, white:{…} }, note } — picks 는 장면 번호(c05…) · 고른 순서 = 우선순위 · zones[k].note = 공간별 전할 말([SNAP_ZONE_NOTE])
//   ② [SNAP_LEGACY_KEEP] 옛 저장분(v1 칸들)은 지우지 않는다 — 어느 판이 저장해도 다른 판의 칸을 지난 저장분에서 그대로 싣는다
//   ③ [SNAP_LOCK] 예식 3일 전부터 잠금 · [SNAP_LATE_MAIL] 마감(예식 14일 전) 뒤에 바뀌면 관리자 메일(30분에 한 통)
//   ④ [SNAP_UPLOAD] 올린 사진은 스튜디오 드라이브(ME_스냅레퍼런스/<코드>_<예식일>) · 공개 링크 없음 · 이 고객이 올린 것만 기획에 실린다
//   ⑤ [SNAP_CONFIRM] 디렉터 확인 + 한 줄 회신 · 확인 뒤 부부가 고치면 «다시 확인 필요»(stale)
//   ⑥ [SNAP_BRIEF] 촬영 브리프 — 작가가 로그인 없이 여는 링크(brief.html?b=…) · 촬영 7일 뒤 만료 · 새로 만들면 옛 주소는 닫힌다
//   ⑦ [SNAP_PURGE] 예식 183일 뒤 올린 사진·링크·메모를 지운다(청첩장·편지 파기 기준과 같다) — 고른 장면 번호는 개인정보가 아니라 남긴다
//   ★부부 화면은 buildProductionState 의 snapV2 표시가 있을 때만 새 기획을 연다 — 이 파일을 배포하기 전에는 옛 서버가
//     새 기획을 옛 칸 목록으로 걸러 «고른 장면»이 통째로 사라지기 때문이다(화면엔 «저장됐어요»). 그 창을 없앤다.
// ==============================================================================
var SNAP_V2 = { pick: 8, up: 3, link: 3, note: 500, lockDays: 3, dueDays: 14, keepDays: 183, briefDays: 7, root: 'ME_스냅레퍼런스', maxUploads: 24, from: '2026-09-26' };   // pick·up·link 는 assets/snap-refs.js limits 와 같은 값(scripts/audit/snap-plan.mjs 가 대조)
// ★[SNAP_PICK_ALL 2026-09-27 사장님 «기본으로 담기는 것도 고객이 정할 수 있도록 하자»] pick 4 → 8 — 공간마다 12장면 모두 고르는 칸 · 빈 상태에서 8장면까지.
//   고정 «기본 4장면»은 없어졌다. 덜 고른 자리는 사진작가가 채운다(추천 순서 = snap-refs.js zones[].fill · 브리프에만).
//   부부 화면은 buildProductionState 의 snapPick 을 상한으로 쓴다 — 이 파일이 옛것(4)이면 화면도 4로 멈춘다(서버가 조용히 자르지 않게).
var SNAP_ZONE_RE = { candle: /^c\d{2}$/, white: /^w\d{2}$/ };
// ★[SNAP_ZONE_NOTE 2026-09-26 사장님] 공간마다 «사진작가에게 전할 말»(zones[k].note) — «전달할 메세지 적을 수 있게 · 화이트존 캔들존 각각».
//   상한은 부부 화면 textarea maxlength 와 같다(scripts/audit/snap-plan.mjs 가 대조). 비면 키를 싣지 않는다(옛 저장분 재저장이 가짜 «바뀜»이 되지 않게).
//   부부 화면은 buildProductionState 의 snapZoneNoteOk 가 있을 때만 이 칸을 연다 — 옛 서버는 이 칸을 몰라 조용히 버리기 때문이다.
var SNAP_ZONE_NOTE_MAX = 300;
// ★[SNAP_V2_FROM 2026-09-26] 새 기획은 처리방침 개정 시행일(privacy.html «개정 시행일자 · …»)부터 연다.
// ★★[SNAP_OPEN_NOW 2026-09-26 사장님 결정 · 코워크 명세 ②] 시행일 = 공고일 = 이 변경이 배포되는 날(2026-09-26).
//   스냅 기획은 **선택**이고 이제 그 자리에서 **따로 동의**를 받는다([SNAP_CONSENT]) — 동의하지 않은 분에게는 바뀌는 것이 없다.
//   처리방침 10조 단서(«정보주체의 권리에 불리하지 않은 변경(수탁사 추가 고지 등)은 공고와 동시에 시행»)로 7일을 기다리지 않는다.
//   날짜 문(아래 _snapV2Live)은 그대로 둔다 — 값만 바꿨다. 다음에 처리방침을 고칠 때도 이 문이 «공고 전 수집»을 막는다.
//   새로 생기는 것이 둘이다 — 두 분이 올리는 참고 사진(수집) · 사진작가에게 가는 촬영 브리프(위탁). 둘 다 공고한 날보다 먼저 시작하면 안 된다.
//   이 파일은 다른 일로도 자주 재배포된다. 재배포 날짜에 기대면 그 전에 켜진다 — 그래서 날짜를 코드가 본다.
//   닫혀 있는 동안: 부부 화면 카드·«지금 할 일»이 숨는다(snapV2 false) · 새 기획 저장·사진 올리기·브리프 만들기를 거절한다.
//   옛 칸 저장(배포 시차로 남은 탭)은 종전대로 받는다. 날짜는 scripts/audit/snap-plan.mjs 가 privacy.html 과 대조한다.
function _snapV2Live() { _gsr_();
  // [SNAP_V2_FROM] 처리방침 시행일(SNAP_V2.from · 한국 날짜) 전에는 닫혀 있다
  return typeof _kstYmd === 'function' && String(_kstYmd(new Date())) >= SNAP_V2.from;
}
function _snapNotYetMsg() { _gsr_(); var f = String(SNAP_V2.from); return '새 스냅 기획은 ' + Number(f.slice(5, 7)) + '월 ' + Number(f.slice(8, 10)) + '일부터 고르실 수 있어요.'; }
var SNAP_V2_KEYS = ['v', 'zones', 'note'];
var SNAP_LEGACY_KEYS = ['people', 'mustPeople', 'aboutNote', 'moodCandle', 'moodWhite', 'moodNote', 'refs', 'mustHaves', 'toneStyle', 'comfort', 'propsNote', 'directorNote'];
var SNAP_ID_RE = /^[A-Za-z0-9_-]{10,80}$/;
var SNAP_BRIEF_URL = 'https://www.momentedit.kr/brief.html?b=';

function _snapArr(v) { _gsr_(); return Object.prototype.toString.call(v) === '[object Array]' ? v : []; }

// v2 정규화 — 장면 번호는 공간별 형식만(c·w + 두 자리) · 중복 없이 SNAP_V2.pick(8)장까지 · 올린 사진은 드라이브 id 형식만 · 링크는 http(s)만
function _snapV2Norm(sd) { _gsr_();
  sd = sd || {};
  // [SNAP_PICK_ALL] 고르기 상한 = SNAP_V2.pick(8 · 2026-09-27) — c01~c04 · w01~w04 도 이제 고르는 장면이다(형식 검사 SNAP_ZONE_RE 는 그대로 받는다)
  var zs = sd.zones || {}, out = { v: 2, zones: {}, note: String(sd.note || '').replace(/[<>]/g, '').slice(0, SNAP_V2.note) };
  ['candle', 'white'].forEach(function (k) {
    var z = zs[k] || {}, seen = {}, picks = [], ups = [], links = [], zn = String(z.note || '').replace(/[<>]/g, '').slice(0, SNAP_ZONE_NOTE_MAX);   // [SNAP_ZONE_NOTE]
    _snapArr(z.picks).forEach(function (id) { id = String(id || ''); if (SNAP_ZONE_RE[k].test(id) && !seen[id] && picks.length < SNAP_V2.pick) { seen[id] = 1; picks.push(id); } });
    _snapArr(z.ups).forEach(function (u) {
      if (!u || ups.length >= SNAP_V2.up) return;
      var id = String(u.id || '');
      if (!SNAP_ID_RE.test(id)) return;
      ups.push({ id: id, th: String(u.th || ''), n: String(u.n || '').replace(/[<>]/g, '').slice(0, 60) });
    });
    _snapArr(z.links).forEach(function (u) { u = String(u || '').trim().slice(0, 300); if (/^https?:\/\//i.test(u) && links.indexOf(u) < 0 && links.length < SNAP_V2.link) links.push(u); });
    out.zones[k] = { picks: picks, ups: ups, links: links };
    if (zn.trim()) out.zones[k].note = zn;   // [SNAP_ZONE_NOTE] 비면 키 없이
  });
  return out;
}

// v1 정규화 — 옛 화면(배포 시차로 남은 탭)이 보내는 칸. 종전 규칙 그대로(2026-07-19 · SNAP_PREP_NORMALIZE)
function _snapV1Norm(snr) { _gsr_();
  snr = snr || {};
  var _snArr = function (v, max, len) { return _snapArr(v).map(function (x) { return String(x).slice(0, len); }).filter(function (x) { return x; }).slice(0, max); };
  return {
    people: _snArr(snr.people, 4, 40), mustPeople: String(snr.mustPeople || '').slice(0, 120), aboutNote: String(snr.aboutNote || '').slice(0, 200),
    moodCandle: _snArr(snr.moodCandle, 6, 40), moodWhite: _snArr(snr.moodWhite, 6, 40), moodNote: String(snr.moodNote || '').slice(0, 300),
    refs: _snArr(snr.refs, 5, 300).filter(function (u) { return /^https?:\/\//i.test(u); }),
    mustHaves: _snArr(snr.mustHaves, 3, 40), toneStyle: String(snr.toneStyle || '').slice(0, 40), comfort: String(snr.comfort || '').slice(0, 40),
    propsNote: String(snr.propsNote || '').slice(0, 300), directorNote: String(snr.directorNote || '').slice(0, 500)
  };
}

// [SNAP_LEGACY_KEEP] 이번 판의 칸은 들어온 값 · 다른 판의 칸은 지난 저장분 — 키 순서를 고정한다(바뀜 판정이 문자열 비교라 순서가 흔들리면 가짜 «바뀜»이 난다)
function _snapMerge(incoming, stored, isV2) { _gsr_();
  incoming = incoming || {}; stored = stored || {};
  var mine = isV2 ? SNAP_V2_KEYS : SNAP_LEGACY_KEYS, out = {};
  SNAP_V2_KEYS.concat(SNAP_LEGACY_KEYS).forEach(function (k) {
    var src = (mine.indexOf(k) !== -1) ? incoming : stored;
    if (src[k] !== undefined) out[k] = src[k];
  });
  return out;
}

// 이 고객이 올린 사진만 기획에 싣는다 — 남의 드라이브 파일 id 를 끼워 넣어도 브리프로 새지 않게. th(작은 그림)는 서버 기록에서 채운다
function _snapOwnUps(draft, meta) { _gsr_();
  var own = {};
  _snapArr((meta || {}).uploads).forEach(function (u) { if (u && u.id) own[u.id] = u; });
  ['candle', 'white'].forEach(function (k) {
    var z = ((draft || {}).zones || {})[k]; if (!z) return;
    z.ups = _snapArr(z.ups).filter(function (u) { var o = own[u.id]; return !!(o && o.zone === k); })
      .map(function (u) { return { id: u.id, th: String(own[u.id].th || ''), n: String(u.n || '') }; });
  });
  return draft;
}

// 남긴 것이 하나라도 있나 — 새 기획(고른 장면·올린 그림·링크·한 칸) 또는 옛 칸(마이페이지 _snapFilledD 와 같은 기준)
function _snapFilled(sd) { _gsr_();
  sd = sd || {};
  var zs = sd.zones || {}, any = String(sd.note || '').trim() !== '';
  ['candle', 'white'].forEach(function (k) { var z = zs[k] || {}; if (_snapArr(z.picks).length || _snapArr(z.ups).length || _snapArr(z.links).length || String(z.note || '').trim()) any = true; });   // [SNAP_ZONE_NOTE] 전할 말만 남겨도 «남긴 것»
  if (any) return true;
  return !!(_snapArr(sd.people).length || String(sd.mustPeople || '').trim() || String(sd.aboutNote || '').trim() || sd.comfort || _snapArr(sd.mustHaves).length
    || String(sd.propsNote || '').trim() || sd.toneStyle || _snapArr(sd.refs).length || String(sd.moodNote || '').trim() || String(sd.directorNote || '').trim()
    || _snapArr(sd.moodCandle).length || _snapArr(sd.moodWhite).length);
}

// 예식까지 남은 날(한국 날짜 기준 · 예식일이 없으면 null)
function _snapDaysLeft(cust) { _gsr_();
  var w = _ymdOf(cust.get('예식일'));
  if (!w || typeof _dayDiff !== 'function' || typeof _kstYmd !== 'function') return null;
  return _dayDiff(w, _kstYmd(new Date()));
}
var SNAP_LOCK_MSG = '예식 3일 전부터는 여기서 고칠 수 없어요. 바꿀 것이 있으면 디렉터에게 말씀해 주세요.';

// ★★[SNAP_CONSENT 2026-09-26 사장님 결정 · 코워크 명세 ①] 스냅 기획은 선택이고, 모으는 그 자리에서 **따로 동의**를 받는다.
//   사장님 원문: «정보를 받기 동의가 필요하면 스냅기획 밑에 동의서 체크하게 만들면 되잖아»
//   동의 기록 = snapMeta.consent { at: 한국 시각 'yyyy-MM-dd HH:mm', ver: 그때의 처리방침 시행일(SNAP_V2.from) }
//   ① 부부 화면이 첫 저장(또는 첫 사진 올리기)에 snapConsent 를 싣는다 — 기록이 없을 때만 남긴다(한 번 동의하면 다시 묻지 않는다)
//   ② 기록도 snapConsent 도 없으면 새 기획 저장 · 사진 올리기를 거절한다(옛 칸 저장은 종전대로 — 배포 시차로 남은 탭)
//   ③ 촬영 브리프는 동의가 있을 때만 기획을 싣는다 — 없으면 예식 일시와 사진작가 채우기 추천만([SNAP_PICK_ALL] 9/27 부터 기본 장면 없음)
//   ④ 거두기(스냅 기획 지우기) — 기획 · 올린 사진 · 링크 · 메모 · 동의 기록을 지우고 브리프 주소를 닫는다. 지운 때만 남긴다(withdrawn)
var SNAP_CONSENT_MSG = '스냅 기획을 시작하려면 동의가 필요해요.';
function _snapConsentOk(m) { _gsr_(); return !!(m && m.consent && m.consent.at); }
function _snapConsentGive(m) { _gsr_();
  // [SNAP_CONSENT] 기록이 없을 때만 부른다 — 시각은 서버 시계(한국), 판은 그때의 처리방침 시행일
  m.consent = { at: fmtKST(new Date()), ver: String(SNAP_V2.from) };
  delete m.withdrawn;
  return m.consent;
}
// [SNAP_CONSENT] 거두기 — 두 분(마이페이지 «스냅 기획 지우기»)과 디렉터(관리자 «스냅 상세» · 잠긴 뒤 부탁받았을 때)가 같은 길을 쓴다.
//   잠금(예식 3일 전)과 상관없이 받는다 — 고치기가 아니라 동의를 거두는 것이라서다.
function _snapWithdraw(code, by) { _gsr_();
  var lock = LockService.getScriptLock(), files = [], had = false, wed = '-';
  try { lock.waitLock(15000); } catch (e) { return { ok: false, error: '잠시 후 다시 시도해 주세요.' }; }
  try {
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet), cust = findCustomerByCode(code);
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
    var _cm = _prodColsMissingError(colOf, code, []); if (_cm) return _cm;
    var _dl = _prodDraftLoadSafe(cust, code, [], 'snap'); if (!_dl.ok) return _dl.res;
    var d = _dl.d, m = d.snapMeta || {}, Pr = PropertiesService.getScriptProperties();
    had = !!(_snapConsentOk(m) || _snapFilled(d.snapDraft) || m.folder || _snapArr(m.uploads).length || (m.brief && m.brief.t));
    if (m.folder) files.push({ folder: String(m.folder) });
    _snapArr(m.uploads).forEach(function (u) { if (u && u.id) files.push({ id: String(u.id) }); if (u && u.th) files.push({ id: String(u.th) }); });
    if (m.brief && m.brief.t) { try { Pr.deleteProperty('SNAPBRIEF_' + m.brief.t); } catch (e) {} }
    d.snapDraft = {};
    d.snapMeta = { withdrawn: { at: fmtKST(new Date()), by: by } };
    d.tracks = d.tracks || {}; d.tracks.snap = '시작전';
    var _pk = _prodPack(d, { track: 'snap', cust: cust }); if (_pk.err) return { ok: false, error: _pk.err };
    touchCustomer(sheet, colOf, cust.num, _prodStoreCols(d, {}, { pack: _pk }));
    wed = _ymdOf(cust.get('예식일')) || '-';
    try { if (typeof _recordHandler === 'function') _recordHandler(code, '스냅 기획 지움 · 동의 거둠(' + by + ')'); } catch (e) {}
  } finally { try { lock.releaseLock(); } catch (e) {} }
  // 드라이브는 락 밖에서(느린 I/O) — 폴더째 휴지통 · 파일도 하나씩(폴더 밖으로 옮겨졌을 때)
  files.forEach(function (f) { try { if (f.folder) DriveApp.getFolderById(f.folder).setTrashed(true); else DriveApp.getFileById(f.id).setTrashed(true); } catch (e) {} });
  if (had && by !== '디렉터') {
    try { if (typeof _nfAdminLineEmail === 'function') _nfAdminLineEmail('스냅 기획을 두 분이 지웠어요(동의 거둠) · ' + code + ' · 예식 ' + wed + ' · 올린 사진은 휴지통으로 · 촬영 브리프 주소는 닫혔어요. 사진작가에게 이미 보냈다면 알려 주세요.'); } catch (e) {}
  }
  return { ok: true };
}
function handleSnapWithdraw(body) { _gsr_();
  // [SNAP_CONSENT] 두 분의 «스냅 기획 지우기» — 세션으로만(코드를 받지 않는다)
  body = body || {};
  var s = resolveSession(String(body.token || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  return _snapWithdraw(code, '두 분');
}
function adminSnapWithdraw(code) {
  _requireAdmin();   // [SNAP_CONSENT] 잠긴 뒤(예식 3일 전) 두 분이 디렉터에게 부탁했을 때 · 두 분 화면과 같은 길
  return _snapWithdraw(String(code || '').trim(), '디렉터');
}

// 저장 직후(락 안 · 쓰기 전) — 올린 사진 정리 · 확인 해제 · 마감 뒤 변경 알림. 드라이브·메일은 jobs 로 넘겨 «쓰기가 끝난 뒤» 락 밖에서 한다
function _snapAfterSave(d, oldJ, cust, code, jobs) { _gsr_();
  var m = d.snapMeta = d.snapMeta || {};
  var used = {};
  ['candle', 'white'].forEach(function (k) { _snapArr((((d.snapDraft || {}).zones || {})[k] || {}).ups).forEach(function (u) { used[u.id] = 1; }); });
  // 기획에서 빠졌고 올린 지 10분 넘은 사진만 지운다 — 방금 올려 저장을 기다리는 사진을 지우지 않게
  var now = Date.now(), keep = [], gone = [];
  _snapArr(m.uploads).forEach(function (u) { if (!u || !u.id) return; if (used[u.id] || (now - (Number(u.ts) || 0)) < 600000) keep.push(u); else gone.push(u); });
  if (gone.length) {
    m.uploads = keep;
    jobs.push(function () { gone.forEach(function (u) { try { DriveApp.getFileById(u.id).setTrashed(true); } catch (e) {} if (u.th) { try { DriveApp.getFileById(u.th).setTrashed(true); } catch (e2) {} } }); });
  }
  if (oldJ === JSON.stringify(d.snapDraft || {})) return;   // 내용이 그대로면 확인도 알림도 그대로
  m.editedAt = fmtKST(new Date());
  if (m.confirm && m.confirm.at) m.stale = true;            // [SNAP_CONFIRM] 확인 뒤 고치면 다시 확인
  var dl = _snapDaysLeft(cust);
  if (dl != null && dl <= SNAP_V2.dueDays) {                  // [SNAP_LATE_MAIL] 마감 뒤 변경 — 30분에 한 통(연속 저장마다 쌓이지 않게)
    var wed = _ymdOf(cust.get('예식일')) || '-';
    jobs.push(function () {
      try {
        var c = CacheService.getScriptCache(), ck = 'snapLate_' + code;
        if (c.get(ck)) return; c.put(ck, '1', 1800);
        if (typeof _nfAdminLineEmail === 'function') _nfAdminLineEmail('스냅 기획이 마감(예식 14일 전) 뒤에 바뀌었어요 · ' + code + ' · 예식 ' + wed + ' · D-' + dl + ' · 관리자 페이지 고객 카드에서 다시 확인해 주세요');
      } catch (e) {}
    });
  }
}

// 부부 화면에 보내는 스냅 상태 — 확인·회신·잠금만. 폴더 id·올린 목록·브리프 주소는 보내지 않는다
function _snapMetaPublic(m, cust) { _gsr_();
  m = m || {};
  var dl = cust ? _snapDaysLeft(cust) : null;
  var c = (m.confirm && m.confirm.at) ? { at: String(m.confirm.at), reply: String(m.confirm.reply || '') } : null;
  return { confirm: c, stale: !!m.stale, lock: dl != null && dl <= SNAP_V2.lockDays,
    consent: _snapConsentOk(m) ? { at: String(m.consent.at), ver: String(m.consent.ver || '') } : null,   // [SNAP_CONSENT] 한 번 동의하면 다시 묻지 않는다 · 관리자 «동의 일시»
    withdrawn: (m.withdrawn && m.withdrawn.at) ? { at: String(m.withdrawn.at), by: String(m.withdrawn.by || '') } : null };
}

// [SNAP_UPLOAD] 부부가 «찾던 그림»을 올린다 — 사진 1장(긴 변 1600) + 작은 그림(360). 폰에서 줄여 오므로 원본을 받지 않는다
//   잠금은 «폴더 확보»와 «기록» 때만 짧게 — 파일 쓰기(느린 구간)는 락 밖(하객 사진 GUEST_PHOTO_IN 과 같은 규칙)
function handleSnapRefUpload(body) { _gsr_();
  // [SNAP_UPLOAD] 이 고객 · 이 공간 · 3장 · 잠금 전에만 받는다(표식은 99_deployCheck 가 함수 본문에서 찾는다)
  body = body || {};
  var s = resolveSession(String(body.token || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  if (!_snapV2Live()) return { ok: false, error: _snapNotYetMsg() };   // [SNAP_V2_FROM] 참고 사진 수집은 처리방침 시행일부터
  var zone = String(body.zone || '');
  if (!SNAP_ZONE_RE[zone]) return { ok: false, error: '어느 공간의 사진인지 알 수 없어요.' };
  var b64of = function (v, max) {
    v = String(v || ''); var mm = v.match(/^data:(image\/(?:jpeg|png|webp));base64,/); if (!mm) return null;
    var b = v.slice(mm[0].length).replace(/\s+/g, ''); if (!b || Math.floor(b.length * 3 / 4) > max) return null;
    return { mime: mm[1], b64: b };
  };
  var full = b64of(body.data, 3 * 1048576), thumb = b64of(body.thumb, 300 * 1024);
  if (!full || !thumb) return { ok: false, error: '사진을 읽지 못했어요. 다른 사진으로 다시 해 주세요.' };
  var lock = LockService.getScriptLock(), fid = '', sheet, colOf;
  try { lock.waitLock(15000); } catch (e) { return { ok: false, error: '잠시 후 다시 시도해 주세요.' }; }
  try {
    sheet = getCustomersSheet(); colOf = buildHeaderIndex(sheet);
    var cust = findCustomerByCode(code);
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
    if (String(cust.get('상품타입') || '').trim() === '웨딩스냅') return { ok: false, error: '웨딩스냅은 이 기획이 없어요.' };
    if (PRODUCTION_STAGES.indexOf(String(cust.get('현재단계') || '').trim()) === -1) return { ok: false, error: '아직 준비 단계가 아니에요.' };
    var _cm = _prodColsMissingError(colOf, code, []); if (_cm) return _cm;
    var dl = _snapDaysLeft(cust); if (dl != null && dl <= SNAP_V2.lockDays) return { ok: false, locked: true, error: SNAP_LOCK_MSG };
    var _dl = _prodDraftLoadSafe(cust, code, [], 'snap'); if (!_dl.ok) return _dl.res;
    var d = _dl.d, m = d.snapMeta || {}, _metaDirty = false, _scNew = false;
    if (!_snapConsentOk(m)) {   // [SNAP_CONSENT] 참고 사진은 동의가 있어야 받는다 — 첫 올리기가 첫 저장보다 먼저일 수 있어 여기서도 남긴다
      if (!body.snapConsent) return { ok: false, consent: false, error: SNAP_CONSENT_MSG };
      _snapConsentGive(m); d.snapMeta = m; _metaDirty = true; _scNew = true;
    }
    if (_snapArr((((d.snapDraft || {}).zones || {})[zone] || {}).ups).length >= SNAP_V2.up) return { ok: false, error: '사진은 공간마다 ' + SNAP_V2.up + '장까지 올릴 수 있어요. 올린 사진을 빼고 다시 올려 주세요.' };
    if (_snapArr(m.uploads).length >= SNAP_V2.maxUploads) return { ok: false, error: '사진을 많이 올리셨어요. 필요 없는 사진을 빼고 저장한 뒤 다시 올려 주세요.' };
    fid = String(m.folder || '');
    if (fid) { try { DriveApp.getFolderById(fid); } catch (e) { fid = ''; } }   // 지워졌으면 새로 만든다
    if (!fid) {
      var it = DriveApp.getFoldersByName(SNAP_V2.root), root = it.hasNext() ? it.next() : DriveApp.createFolder(SNAP_V2.root);
      fid = root.createFolder(code + '_' + (_ymdOf(cust.get('예식일')) || 'nodate')).getId();
      m.folder = fid; d.snapMeta = m; _metaDirty = true;
    }
    if (_metaDirty) {   // 새 폴더 · 첫 동의 — 메타만(트랙 미지정) 한 번에
      var _sz = _prodSizeError(d, { cust: cust }); if (_sz) return { ok: false, error: _sz };
      touchCustomer(sheet, colOf, cust.num, _prodStoreCols(d, {}, { cust: cust }));
      if (_scNew) { try { if (typeof _recordHandler === 'function') _recordHandler(code, '스냅 기획 동의 · 처리방침 ' + SNAP_V2.from); } catch (e) {} }
    }
  } finally { try { lock.releaseLock(); } catch (e) {} }
  var ext = function (mime) { return mime === 'image/png' ? 'png' : (mime === 'image/webp' ? 'webp' : 'jpg'); };
  var stamp = Utilities.formatDate(new Date(), 'Asia/Seoul', 'MMdd-HHmmss'), f1 = null, f2 = null;
  var trash = function () { try { if (f1) f1.setTrashed(true); } catch (e) {} try { if (f2) f2.setTrashed(true); } catch (e2) {} };
  try {
    var folder = DriveApp.getFolderById(fid);
    f1 = folder.createFile(Utilities.newBlob(Utilities.base64Decode(full.b64), full.mime, zone + '_' + stamp + '.' + ext(full.mime)));
    f2 = folder.createFile(Utilities.newBlob(Utilities.base64Decode(thumb.b64), thumb.mime, zone + '_' + stamp + '_th.' + ext(thumb.mime)));
  } catch (e) { trash(); return { ok: false, ecode: 'U4', _why: 'drive ' + String(e && e.message || e).slice(0, 180), error: '사진을 저장하지 못했어요. 다시 해 주세요.' }; }   // [ERR_CODE_GAS]
  try { lock.waitLock(15000); } catch (e) { trash(); return { ok: false, error: '잠시 후 다시 시도해 주세요.' }; }
  try {
    var cust2 = findCustomerByCode(code);
    if (!cust2) { trash(); return { ok: false, error: '고객 정보를 찾을 수 없습니다.' }; }
    var _dl2 = _prodDraftLoadSafe(cust2, code, [], 'snap'); if (!_dl2.ok) { trash(); return _dl2.res; }
    var d2 = _dl2.d, m2 = d2.snapMeta = d2.snapMeta || {};
    m2.uploads = _snapArr(m2.uploads).concat([{ id: f1.getId(), th: f2.getId(), zone: zone, ts: Date.now() }]);
    var _sz2 = _prodSizeError(d2, { cust: cust2 }); if (_sz2) { trash(); return { ok: false, error: _sz2 }; }
    touchCustomer(sheet, colOf, cust2.num, _prodStoreCols(d2, {}, { cust: cust2 }));
  } finally { try { lock.releaseLock(); } catch (e) {} }
  return { ok: true, id: f1.getId(), th: f2.getId() };
}

// 올린 사진의 작은 그림 — 이 고객이 올린 것만 · 한 번에 6장까지(공간 3 × 2)
function handleSnapThumbs(body) { _gsr_();
  body = body || {};
  var s = resolveSession(String(body.token || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var d = _prodLoad(s.row), own = {};
  _snapArr((d.snapMeta || {}).uploads).forEach(function (u) { if (u && u.th) own[u.th] = 1; });
  var out = {};
  _snapArr(body.ids).map(String).filter(function (x) { return own[x]; }).slice(0, 6).forEach(function (id) {
    try { var b = DriveApp.getFileById(id).getBlob(); out[id] = 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes()); } catch (e) {}
  });
  return { ok: true, thumbs: out };
}

// [SNAP_CONFIRM] 디렉터 확인 + 한 줄 회신(선택) — 부부 카드에 «디렉터가 확인했어요 · 날짜»와 회신이 뜬다
function adminSnapConfirm(code, reply) {
  _requireAdmin();   // [SNAP_CONFIRM]
  code = String(code || '').trim(); reply = String(reply || '').replace(/[<>]/g, '').trim().slice(0, 200);
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { return { ok: false, error: '잠시 후 다시 시도해 주세요.' }; }
  try {
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet), cust = findCustomerByCode(code);
    if (!cust) return { ok: false, error: '고객을 찾을 수 없어요.' };
    var _dl = _prodDraftLoadSafe(cust, code, [], ''); if (!_dl.ok) return _dl.res;
    var d = _dl.d;
    if (!_snapFilled(d.snapDraft)) return { ok: false, error: '두 분이 아직 스냅 기획을 남기지 않았어요.' };
    var m = d.snapMeta = d.snapMeta || {};
    m.confirm = { at: fmtKST(new Date()), reply: reply, by: String((typeof _CURRENT_ADMIN !== 'undefined' && _CURRENT_ADMIN) || '디렉터') };
    delete m.stale;
    var _sz = _prodSizeError(d, { cust: cust }); if (_sz) return { ok: false, error: _sz };
    touchCustomer(sheet, colOf, cust.num, _prodStoreCols(d, {}, { cust: cust }));
    try { if (typeof _recordHandler === 'function') _recordHandler(code, '스냅 기획 확인' + (reply ? ' · 회신: ' + reply.slice(0, 40) : '')); } catch (e) {}
    return { ok: true, confirm: m.confirm };
  } finally { try { lock.releaseLock(); } catch (e) {} }
}

// [SNAP_BRIEF] 촬영 브리프 주소 — 있으면 그대로, renew 면 새로 만들고 옛 주소를 닫는다(잘못 보냈을 때)
function adminSnapBrief(code, renew) {
  _requireAdmin();   // [SNAP_BRIEF]
  if (!_snapV2Live()) return { ok: false, error: '촬영 브리프는 처리방침 개정 시행일(' + SNAP_V2.from + ')부터 만들 수 있어요. 사진작가 위탁이 그날부터라서요.' };   // [SNAP_V2_FROM]
  code = String(code || '').trim();
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { return { ok: false, error: '잠시 후 다시 시도해 주세요.' }; }
  try {
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet), cust = findCustomerByCode(code);
    if (!cust) return { ok: false, error: '고객을 찾을 수 없어요.' };
    var wed = _ymdOf(cust.get('예식일')); if (!wed) return { ok: false, error: '예식일이 없어 브리프를 만들 수 없어요.' };
    var _dl = _prodDraftLoadSafe(cust, code, [], ''); if (!_dl.ok) return _dl.res;
    var d = _dl.d, m = d.snapMeta = d.snapMeta || {}, Pr = PropertiesService.getScriptProperties();   // ★P 는 전역 설정(P.DATA_START_ROW)이라 가리지 않는다
    var t = String((m.brief || {}).t || '');
    if (renew && t) { try { Pr.deleteProperty('SNAPBRIEF_' + t); } catch (e) {} t = ''; }
    if (!t || Pr.getProperty('SNAPBRIEF_' + t) !== code) {
      t = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 40);   // 추측할 수 없는 40자
      m.brief = { t: t, at: fmtKST(new Date()) };
      var _sz = _prodSizeError(d, { cust: cust }); if (_sz) return { ok: false, error: _sz };
      touchCustomer(sheet, colOf, cust.num, _prodStoreCols(d, {}, { cust: cust }));
      Pr.setProperty('SNAPBRIEF_' + t, code);
      try { if (typeof _recordHandler === 'function') _recordHandler(code, '스냅 촬영 브리프 주소 ' + (renew ? '새로 만듦(옛 주소 닫음)' : '만듦')); } catch (e) {}
    }
    return { ok: true, url: SNAP_BRIEF_URL + t, until: _snapBriefUntil(wed) };
  } finally { try { lock.releaseLock(); } catch (e) {} }
}
function _snapBriefUntil(wed) { _gsr_();
  var mm = String(wed || '').match(/^(\d{4})-(\d{2})-(\d{2})/); if (!mm) return '';
  return Utilities.formatDate(new Date(Date.UTC(+mm[1], +mm[2] - 1, +mm[3] + SNAP_V2.briefDays, 3)), 'Asia/Seoul', 'yyyy-MM-dd');
}

// 관리자 — 올린 사진의 작은 그림(고객 상세에서 본다 · 크게는 브리프에서)
function adminSnapThumbs(code) {
  _requireAdmin();
  var cust = findCustomerByCode(String(code || '').trim()); if (!cust) return { ok: false, error: '고객을 찾을 수 없어요.' };
  var d = _prodLoad(cust), out = {};
  _snapArr((d.snapMeta || {}).uploads).slice(0, SNAP_V2.maxUploads).forEach(function (u) {
    if (!u || !u.th) return;
    try { var b = DriveApp.getFileById(u.th).getBlob(); out[u.id] = 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes()); } catch (e) {}
  });
  return { ok: true, thumbs: out };
}

// [SNAP_BRIEF] 작가가 여는 브리프 — 주소 하나로만 연다(로그인 없음). 이름·연락처는 싣지 않는다(예식일·도착 시각·기획만)
function _snapBriefCust(t) { _gsr_();
  t = String(t || '').trim();
  if (!/^[a-f0-9]{40}$/.test(t)) return { err: { ok: false, error: '잘못된 주소예요.' } };
  var code = PropertiesService.getScriptProperties().getProperty('SNAPBRIEF_' + t);
  if (!code) return { err: { ok: false, error: '이 주소는 쓰이지 않아요. 디렉터에게 새 주소를 받아 주세요.' } };
  var cust = findCustomerByCode(code); if (!cust) return { err: { ok: false, error: '브리프를 찾을 수 없어요.' } };
  var d = _prodLoad(cust), m = d.snapMeta || {};
  if (String((m.brief || {}).t || '') !== t) return { err: { ok: false, error: '이 주소는 쓰이지 않아요. 디렉터에게 새 주소를 받아 주세요.' } };
  var dl = _snapDaysLeft(cust);
  if (dl != null && dl < -SNAP_V2.briefDays) return { err: { ok: false, expired: true, error: '촬영이 끝나 브리프를 닫았어요.' } };
  return { cust: cust, d: d, m: m };
}
function handleSnapBrief(body) { _gsr_();
  var r = _snapBriefCust((body || {}).b); if (r.err) return r.err;   // [SNAP_BRIEF] 이름·연락처 없이 — 예식일·도착 시각·기획만
  var sd = r.d.snapDraft || {}, zs = sd.zones || {}, ci = (_parseJsonSafe(r.cust.get('동의기록')) || {}).계약정보 || {};
  var zones = {}, okc = _snapConsentOk(r.m);   // [SNAP_CONSENT] 동의가 없으면 기획을 싣지 않는다 — 예식 일시와 사진작가 채우기 추천만(추천은 브리프 화면이 원천 fill 에서 그린다 · [SNAP_PICK_ALL] 9/27 부터 기본 장면 없음)
  ['candle', 'white'].forEach(function (k) { var z = okc ? (zs[k] || {}) : {}; zones[k] = { picks: _snapArr(z.picks), ups: _snapArr(z.ups).map(function (u) { return { id: u.id }; }), links: _snapArr(z.links), note: String(z.note || '') }; });   // [SNAP_ZONE_NOTE] 공간별 전할 말도 동의가 있을 때만
  /* ★[PHOTO_TO_CREW 2026-09-27 사장님 «추천대로»] 가족 · 친구 스냅 계획도 브리프에 싣는다 — 종전엔 관리자 화면에만 있어 작가에게 닿지 않았다.
       차례(부부 화면 [PHOTO_DAY_STEPS] · 당일 엔진과 같다): 전체 하객 → 꼭 담고 싶은 사진 → 감사 인사 → 가족 구도(고른 순서) → 남은 분들과 자유롭게.
       ★구도 이름(가족 구도 목록 · 직접 추가 24자)은 늘 싣는다. 사람 이름이 들어갈 수 있는 칸(불러 모아 주실 분 · 요청 글 · 친구 부탁)은
         스냅 기획과 같은 동의가 있을 때만([SNAP_CONSENT] okc · 사진작가 위탁 동의).
       ★분 — 단체 사진 시간(부부 화면 photoCapOf 의 a~b 와 같은 셈: 40 − 본식 넉넉 합 ~ 40 − 본식 대본 합 · 40 = mypage PHOTO_DAY)과
         지금 계획의 약 분(전체 하객 6 + 구도마다 3 + 요청 하나에 1 · 둘까지 = mypage photoMins). 식순 초안이 없으면 창은 싣지 않는다. */
  var gi = r.d.guideinfoDraft || {}, ph = { names: _snapArr(gi.photo).map(function (x) { return String(x).slice(0, 24); }).filter(function (x) { return x; }).slice(0, 11) };
  var _pw = _snapArr(gi.photoWish).filter(function (w) { return w && String(w.what || '').trim(); }).slice(0, 2);
  var _pwn = _pw.length || Math.min(2, _snapArr(gi.photoFx).length);
  ph.mins = 6 + 3 * ph.names.length + _pwn;
  var _sec = ((r.d.ritualDraft || {}).summary || {}).sec;
  if (_sec && _sec.length === 2 && +_sec[1] > 0) ph.win = [Math.round(40 - _sec[1] / 60), Math.round(40 - _sec[0] / 60)];
  if (okc) {
    ph.wish = _pw.map(function (w) { var rf = String(w.ref || ''); return { what: String(w.what).slice(0, 80), ref: /^https?:\/\//i.test(rf) ? rf.slice(0, 300) : '' }; });
    var _pc = gi.photoCaller || {};
    ph.caller = { groom: String(_pc.groom || '').slice(0, 40), bride: String(_pc.bride || '').slice(0, 40) };
    ph.friend = String(gi.photoFriend || '').slice(0, 200);
  } else ph.wishN = _pwn;
  return { ok: true, wed: _ymdOf(r.cust.get('예식일')) || '', arrive: String(ci.weddingTime || ''), zones: zones, note: okc ? String(sd.note || '') : '', consent: okc,
    reply: (r.m.confirm && !r.m.stale) ? String(r.m.confirm.reply || '') : '', confirmed: !!(r.m.confirm && r.m.confirm.at && !r.m.stale), until: _snapBriefUntil(_ymdOf(r.cust.get('예식일'))), photo: ph };
}
function handleSnapBriefImg(body) { _gsr_();
  body = body || {};
  var r = _snapBriefCust(body.b); if (r.err) return r.err;
  if (!_snapConsentOk(r.m)) return { ok: false, error: '사진을 찾을 수 없어요.' };   // [SNAP_CONSENT] 동의가 없으면 올린 사진도 안 연다
  var id = String(body.id || ''), ok = false;
  ['candle', 'white'].forEach(function (k) { _snapArr((((r.d.snapDraft || {}).zones || {})[k] || {}).ups).forEach(function (u) { if (u && u.id === id) ok = true; }); });
  if (!ok) return { ok: false, error: '사진을 찾을 수 없어요.' };
  try { var b = DriveApp.getFileById(id).getBlob(); return { ok: true, src: 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes()) }; }
  catch (e) { return { ok: false, error: '사진을 불러오지 못했어요.' }; }
}

// [SNAP_PURGE] 예식 183일 뒤 — 올린 사진 폴더를 휴지통으로 · 링크·메모·올린 목록을 비우고 · 브리프 주소를 닫는다. 고른 장면 번호(c05…)는 개인정보가 아니라 남긴다
//   ★기본 드라이런(로그만) · 실제 반영은 purgeSnapRefs(false) — purgeAdvisorLog(주간 트리거)가 함께 부른다
function purgeSnapRefs(dryRun) { _gsr_();
  /* ★[PURGE_POLICY_1106 2026-11-06] 본문은 70_journey _pgSnap_ — 예식 후 6개월(달력) · 폴더 영구 삭제 · 지웠을 때만 비움 · 매일 07시. [SNAP_PURGE] 의 뜻(고른 장면 번호는 남긴다)은 그대로 */
  var live = dryRun === false && _pgLive_(), o = _pgSnap_(live, _kstYmd(new Date()));
  var msg = (live ? '[실행] ' : '[시험] ') + '스냅 기획 파기 대상 ' + o.target + '건 · 실패 ' + o.fail;
  Logger.log(msg); return msg;
}
function previewSnapRefs() { _requireAdmin(); return purgeSnapRefs(true); }   // 지우지 않고 대상만 로그(GAS 편집기 드롭다운용)

// [03] 마이페이지 제작 화면 상태 — 입금완료/제작중일 때. 기초정보(없으면 Customers 프리필) + 3트랙 상태.
//   내부 draft 원본은 노출하지 않고 표시에 필요한 base·tracks만.
function buildProductionState(r) { _gsr_();
  if (!r) return null;
  if (String(r.get('상품타입') || '').trim() === '웨딩스냅') return null;   // 스냅은 제작/청첩장 단계 없음 · 시그 전용 카드 노출·잘못된 '제작중' 전이 방지
  var stage = String(r.get('현재단계') || '').trim();
  if (PRODUCTION_STAGES.indexOf(stage) === -1) return null;
  var _gpNow = _gpStateNow_(r);   // [B2_FIX_MA_82] 하객 사진 장수 — 집계 실패 표시가 있으면 이 조회에서 다시 맞춘다
  var _gTokNow = _guideTokenEnsure_(r);   // [B2_MA_02] 제작 단계의 모든 예식에 하객 안내(사진 올리기) 링크 — 식사 · 좌석과 상관없이 · [B2_FIX_MA_02] 첫 응답에도 새 토큰을 싣는다
  var draft = _prodLoad(r);   // PROD_ACCESSOR
  var entered = !!draft.base;
  var b = draft.base || {};
  var lockedWed = _ymdOf(r.get('예식일'));                    // 계약 시점에 확정된 예식일(톱레벨) = 돈 계산 단일 기준
  var base = {
    groomKo: entered ? (b.groomKo || '') : String(r.get('신랑이름') || ''),
    brideKo: entered ? (b.brideKo || '') : String(r.get('신부이름') || ''),
    groomEn: b.groomEn || '',
    brideEn: b.brideEn || '',
    email: entered ? (b.email || '') : String(r.get('이메일') || ''),
    weddingDate: lockedWed || b.weddingDate || '',          // 계약 확정일 우선(없으면 제작폼 입력값)
    weddingTime: b.weddingTime || '',
    weddingLocked: !!lockedWed,                             // true면 제작폼에서 날짜 읽기전용(계약서 기준)
    letterMail: (function () { try { var _c = _parseJsonSafe(r.get('동의기록')).계약정보 || {}; return { groom: String(_c.groomEmail || '').trim(), bride: String(_c.brideEmail || '').trim() }; } catch (e) { return { groom: '', bride: '' }; } })(),   // [LETTER_MAIL_A 2026-11-06] 두 분 본인 화면에만 · 청첩장 1단계 «하객 편지 받을 이메일» 미리 채우기
    // 문의 때 적은 예상 하객 수 — 최종확정 위저드 프리필용(수정 가능 · 1~99만 유효).
    //   프리필이 쓰일 때만 예약시트 교차 조회(최종확정 인원이 있거나 완료면 생략 — 매 로드 불필요 조회 제거)
    expectedGuests: (function () { try { if (((draft.finalDraft || {}).headcount) || (draft.tracks || {}).final === '완료') return ''; if (typeof findRowByPersonalCode !== 'function') return ''; var bk = findRowByPersonalCode(String(r.get('개인코드') || '').trim()); var g = bk ? String(bk.get('하객') || '').replace(/[^0-9]/g, '') : ''; return (Number(g) > 0 && Number(g) < 100) ? g : ''; } catch (e) { return ''; } })()
  };
  var t = draft.tracks || {};
  return {
    entered: entered,                          // 기초정보 저장 여부(false면 입력 화면)
    base: base,
    tracks: {
      invitation: t.invitation || '시작전',    // 04 청첩장에서 갱신
      dining: t.dining || '시작전',            // 다이닝 위저드에서 갱신
      ritual: t.ritual || '시작전',            // 식순 위저드에서 갱신
      final: t.final || '시작전',              // 최종 확정 위저드에서 갱신(인원·음료·특이사항)
      seat: t.seat || '시작전',                // 좌석 배치도(최종 확정 완료 후 열림)
      snap: t.snap || '시작전'                 // 스냅 사전기획(촬영 전 · 예식준비 전 여정 스텝)
    },
    snapDraft: draft.snapDraft || null,        // 스냅 사전기획 이어하기·요약·진행바 스텝 상태용
    photoFriendOk: true,                       // [PHOTO_FRIEND] 이 서버는 «친구들과 자유롭게»(photoFriend)를 안다 — 부부 화면은 이 표시가 있을 때만 그 칸을 연다(옛 서버는 버린다)
    snapZoneNoteOk: true,                      // ★[SNAP_ZONE_NOTE] 이 서버는 공간별 «사진작가에게 전할 말»(zones[k].note)을 안다 — 부부 화면은 이 표시가 있을 때만 그 칸을 연다(옛 서버는 버린다)
    voice: _voicePub(String(r.get('개인코드') || '').trim()),
    scriptPurge: (typeof _scriptPurgeState_ === 'function') ? _scriptPurgeState_(String(r.get('개인코드') || '').trim(), r.get('예식일'), draft.ritualDraft) : null,   // ★[SCRIPT_PURGE_1130] 원고 삭제 예정일 · 지운 날 — 스위치 꺼짐이면 null(3부 안내 줄이 이 값 하나로 뜬다)
    prepFiles: _rfPrepPub(String(r.get('개인코드') || '').trim()),   // ★[PREP_HUB_1123] «준비할 것» — 두 분이 올린 축가 반주 · 준비한 순서 · 덕담 · 축사 원고(열쇠 → 이름 · 때 · 상태) · 없으면(옛 GAS) 화면은 «받음»을 못 그린다   // ★[VOICE_UP_FROM 2026-09-28] 두 분 목소리 날짜 문 · 시험 예식 · AI 스위치(켜짐 여부만) — 빌더가 새 칸을 보일지 정한다
    snapPick: SNAP_V2.pick,                    // ★[SNAP_PICK_ALL] 고르기 상한 — 부부 화면은 min(목록 8, 이 값)을 쓴다 · 이 값이 없는 옛 서버(4)면 화면도 4
    snapV2: _snapV2Live(),                     // ★[SNAP_PICK_V2] 새 기획을 아는 서버 — 부부 화면은 이 표시가 있을 때만 새 기획을 연다(옛 서버는 새 칸을 걸러 버린다) · [SNAP_V2_FROM] 처리방침 시행일 전에는 false
    snapMeta: _snapMetaPublic(draft.snapMeta, r),   // 디렉터 확인·회신·잠금만(폴더·올린 목록·브리프 주소는 안 보낸다)
    prevideo: (typeof _pvPublic === 'function') ? _pvPublic(String(r.get('개인코드') || '').trim(), r) : null,   // [PV_CAT_1031] 마이페이지 «식전 영상» 줄 · 화면(89_prevideo) — 없으면(옛 GAS) 줄이 안 보인다
    midvideo: (typeof _pvPublic === 'function') ? _pvPublic(String(r.get('개인코드') || '').trim(), r, 'mid') : null,   // ★[MID_VIDEO_1106] 마이페이지 «식중 영상 · 선택» 줄 — 켜고 끄는 원천은 식순 «준비한 순서 · 영상»(on) · 링크 · 상태만 여기 · 없으면(옛 GAS) 줄이 안 보인다
    diningDraft: draft.diningDraft || null,    // 다이닝 입력 이어하기용
    ritualDraft: draft.ritualDraft || null,    // 식순 입력 이어하기용
    confirm: draft.confirm || null,            // [예식 확인서] 확인 스냅샷·일시(없으면 확인 전)
    confirmStale: !!draft.confirmStale,        // 확인 후 수정됨 → 재확인 필요 표시
    rev: _prodStateRev(draft),                 // 상태 지문 — 확인 요청이 되돌려 보내 옛 화면 확인을 서버가 거부(다중 탭 안전)
    trackRevs: (function () {   // [TRACK_REV_GUARD] 트랙별 초안 지문 — 저장 요청이 되돌려 보내면 다른 기기의 선저장을 감지(조용한 덮어쓰기 방지)
      var o = {}; ['dining', 'ritual', 'final', 'seat', 'guideinfo', 'snap'].forEach(function (t) { o[t] = _prodTrackRev(draft, t); }); return o;
    })(),
    finalDraft: draft.finalDraft || null,      // 최종 확정 입력 이어하기·요약 표시용
    seatDraft: draft.seatDraft || null,        // 좌석 배치도 이어하기·표시용(tables[])
    seatToken: String(r.get('좌석공유토큰') || ''),   // 공개 링크·QR 키(발급됐으면)
    guideToken: (_gTokNow || String(r.get('안내공유토큰') || '')),   // 하객 안내 허브 공개 링크·QR 키 · [B2_FIX_MA_02] 발급 직후 값(r 은 발급 전 복사본)
    guideinfoDraft: draft.guideinfoDraft || null,      // 하객 안내 정보(오시는 길·드레스코드) 이어하기·편집용
    guestPhoto: {   // [GUEST_PHOTO_IN] 하객이 우리 안내 페이지에서 올린 사진 - 부부 화면 표시용(장수·폴더·최근)
      n: _gpNow.n,   // [B2_FIX_MA_82] 다시 맞춘 값(맞추지 못했으면 시트 값 + recounting)
      recounting: _gpNow.recounting,   // [B2_MA_82] 다시 맞추는 중일 때만 «사진 수를 확인하고 있어요.»
      url: (function () { var f = String(r.get('하객사진폴더ID') || '').trim(); return f ? 'https://drive.google.com/drive/folders/' + f : ''; })(),
      at: String(r.get('하객사진최근') || '').trim()
    },
    finalPolicy: { seats: FINAL_CONFIRM.착석, max: FINAL_CONFIRM.최대, unit: FINAL_CONFIRM.초과단가 }   // 프런트 계산·문구 단일 기준
  };
}

// [05] 결과물 단계(예식완료/촬영완료/결과물전달) — 원본 전달 → 고객 선택 → 보정 → 전달.
//   사진 파일은 서버 X(드라이브 링크). 선택 = A안(번호/파일명 텍스트). 추가 보정 = 포함 10컷·추가 컷당 20,000(홈페이지 기준).
var RESULT_STAGES = ['예식완료', '촬영완료', '결과물전달', '후기'];   // ★STAGE_REVIEW 최고위험 지점 — '후기' 빼면 후기 단계 고객의 결과물 카드·갤러리·설문 카드가 통째로 사라진다. 제거 금지
var RESULT = { 포함보정컷: 10, 추가보정단가: 20000 };   // ★단가·포함컷 단일 출처(momentedit.kr 가격표와 동일)
function _resAcct() { _gsr_();
  return {
    account: (typeof CONFIG !== 'undefined' && CONFIG.ACCOUNT && String(CONFIG.ACCOUNT).charAt(0) !== '[') ? CONFIG.ACCOUNT : '',
    holder: (typeof CONFIG !== 'undefined' && CONFIG.ACCOUNT_HOLDER && String(CONFIG.ACCOUNT_HOLDER).charAt(0) !== '[') ? CONFIG.ACCOUNT_HOLDER : ''
  };
}
function buildResultState(r) { _gsr_();
  if (!r) return null;
  var stage = String(r.get('현재단계') || '').trim();
  if (RESULT_STAGES.indexOf(stage) === -1) return null;
  var status = String(r.get('결과물상태') || '').trim() || '대기';
  if (status === '업로드') status = '원본전달';            // 레거시 정규화
  var acct = _resAcct();
  return {
    stage: stage,
    status: status,                                        // 대기/원본전달/선택완료/보정중/컨펌대기/컨펌완료/전달완료
    delivered: stage === '결과물전달',
    /* ★[SV_NOTES_CAP 2026-09-25] notes:1 = «이 서버는 문항별 기타 의견을 저장한다».
       화면(Vercel)은 병합 즉시 바뀌지만 GAS 는 재배포해야 바뀐다. 그 사이 옛 서버는 notes 를 모르고
       조용히 버린다 — 고객이 공들여 쓴 의견이 사라진다. 그래서 화면은 이 표시가 있을 때만 칸을 연다. */
    survey: { status: String(r.get('설문상태') || '').trim() || '대기', notes: 1 },   // 마지막 설문(전달완료 후)
    isSnap: String(r.get('상품타입') || '').trim() === '웨딩스냅',
    원본: String(r.get('원본링크') || '').trim(),
    보정본: String(r.get('보정본폴더') || '').trim(),
    영상: String(r.get('영상링크') || '').trim(),
    선택: String(r.get('선택사진') || '').trim(),           // A안: 번호/파일명 텍스트
    선택수: Number(r.get('선택수') || 0) || 0,
    선택일시: String(r.get('선택확정일시') || '').trim(),
    전달일: (function () { try { return String((_parseJsonSafe(r.get('동의기록')) || {}).결과물전달일 || '').slice(0, 10); } catch (e) { return ''; } })(),
    갤러리: !!String(r.get('원본폴더ID') || '').trim(),   // MPD3_GAL 썸네일 갤러리 가능(원본폴더ID 있음) — 프론트는 true일 때만 getResultGallery 시도(구 GAS·미추출이면 번호 입력 폴백)   // MPD3_G5 만료 임박 배너용 — adminMarkDelivered가 기록한 인도 완료일(계약서 12조③ 6개월 기산). 구 프론트는 이 필드를 안 읽으므로 무해
    포함컷: RESULT.포함보정컷,
    추가단가: RESULT.추가보정단가,
    revision: (function () {   // [REVISION_LOOP] 무료 재보정 수정 요청 상태 — pending이면 프론트가 접수 확인 카드(재요청 숨김·1건만)
      try {
        var a = (_parseJsonSafe(r.get('동의기록')).수정요청이력) || [];
        if (!a.length) return null;
        var L = a[a.length - 1];
        return { pending: String(L.status || '') === '대기', at: String(L.at || ''), round: a.length };
      } catch (e) { return null; }
    })(),
    extra: {
      status: String(r.get('추가보정상태') || '').trim() || '대기',  // 대기/신청/견적/결제대기/완료
      수량: Number(r.get('추가보정수량') || 0) || 0,
      금액: Number(r.get('추가보정금액') || 0) || 0,
      payerName: String(r.get('추가보정입금자명') || '').trim(),
      account: acct.account,
      holder: acct.holder
    }
  };
}

// [MPD3_GAL 05-②B] 썸네일 갤러리 목록 — 고객 토큰 인증 → 원본폴더ID의 이미지 파일만 이름순 열거.
//   60장/페이지 · 전체 목록(id·이름)은 CacheService 10분 캐시(수백 장에서 6분 한도·쿼터 회피 · 캐시 실패해도 동작).
//   썸네일 URL은 drive.google.com/thumbnail — 원본 폴더가 링크 공유(하위 상속)라 고객 브라우저가 직접 로드(GAS 프록시 없음).
function handleGetResultGallery(body) { _gsr_();
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var r = s.row;
  if (RESULT_STAGES.indexOf(String(r.get('현재단계') || '').trim()) === -1) return { ok: false, error: '아직 결과물 단계가 아니에요.' };
  var fid = String(r.get('원본폴더ID') || '').trim();
  if (!fid) return { ok: false, noGallery: true, error: '갤러리를 준비 중이에요. 원본 링크로 봐 주세요.' };
  var page = Math.max(1, Math.floor(Number((body && body.page) || 1)) || 1);
  var PAGE = 60;
  var cache = null, listJson = null, list = null, cacheKey = 'rg1_' + fid;
  try { cache = CacheService.getScriptCache(); listJson = cache.get(cacheKey); } catch (e) {}
  if (listJson) { try { list = JSON.parse(listJson); } catch (e) { list = null; } }
  if (!list) {
    var folder;
    try { folder = DriveApp.getFolderById(fid); } catch (e) { return { ok: false, noGallery: true, error: '갤러리를 열 수 없어요. 원본 링크로 봐 주세요.' }; }
    list = [];
    try {
      var it = folder.getFiles();
      while (it.hasNext()) {
        var f = it.next();
        if (String(f.getMimeType() || '').indexOf('image/') !== 0) continue;   // 이미지 파일만(영상·기타 제외)
        list.push({ id: f.getId(), name: f.getName() });
        if (list.length >= 1500) break;   // 안전 상한 — 폭주 폴더에서 실행 한도 보호
      }
    } catch (e2) { return { ok: false, noGallery: true, error: '갤러리를 열 수 없어요. 원본 링크로 봐 주세요.' }; }
    list.sort(function (a, b) { return a.name < b.name ? -1 : (a.name > b.name ? 1 : 0); });
    try { if (cache) cache.put(cacheKey, JSON.stringify(list), 600); } catch (e3) {}   // 100KB 초과 등 캐시 실패 무시
  }
  var total = list.length, pages = Math.max(1, Math.ceil(total / PAGE));
  var slice = list.slice((page - 1) * PAGE, (page - 1) * PAGE + PAGE).map(function (x) {
    return { id: x.id, name: x.name, thumb: 'https://drive.google.com/thumbnail?id=' + x.id + '&sz=w400' };
  });
  return { ok: true, files: slice, page: page, pages: pages, total: total, included: RESULT.포함보정컷 };
}

/* ★[PICK_CAP_PAIR 2026-08-15 적대검증 3바퀴 9-3] 컷 제출 상한 셋을 **곱셈 하나로 묶는다.**
   2바퀴 수리 때 「400개 ↔ 20,000자」를 손으로 맞춰 놨는데, 그 계산은 파일명이 12자일 때만
   성립했다(코드가 허용하는 이름은 80자). 실측 — 12자:400장 · 28자:300장 · 45자:200장 · 80자:170장.
   유실은 아니지만(거부로 막힌다) 프런트는 「400까지」라고 미리 말하는데 300장에서 막히는
   **막다른 길**이었고, 평범한 내보내기 이름(28자)에서 반드시 재현된다.
   ↓ 이제 글자 상한이 개수×항목크기로 **계산되므로** 셋이 다시 어긋날 수 없다.
   ID 는 드라이브 최대치(44자)를 잡아 두었다 — 저장할 것은 ID지 이름이 아니다(이름은 사람이 볼 힌트).
   36,000자는 시트 셀 한도(50,000)에도 여유가 있다. ★셋 중 하나만 손으로 고치지 말 것. */
var PICK_MAX = 400;                                  // 한 번에 고를 수 있는 컷
var PICK_NAME_CAP = 40;                              // 파일명 표시 상한(진짜 신원은 ID)
var PICK_TEXT_CAP = PICK_MAX * (PICK_NAME_CAP + 50); // = 36,000 · 항목 = 이름 + '(' + ID 44 + ')' + ', '
/* ★[PICK_SEP_ONE 2026-08-15 적대검증 4바퀴 11-2] 쪼개는 문자와 씻는 문자를 **한 곳에서** 낸다.
   전엔 이름에서 `( ) ,` 만 지우고(_gnm) 서버는 `[\s,;·，、]+` 로 다시 쪼갰다 — 집합이 달라
   이름에 공백·중점·전각쉼표가 있으면 한 항목이 여러 토큰으로 갈렸다.
   실측(100장 제출): `DSC 0123.jpg` → 101 · `김희준 이미쿠 본식3 0123.jpg` → 103.
   ★유실이 아니라 **수와 돈이 틀리는** 버그다 — 선택수가 추가보정 견적 기본값을 만든다
   (over = 선택수 − 포함컷 · 컷당 20,000원). 100장 골랐는데 103이면 6만원어치가 기본으로 붙는다.
   게다가 ID 없는 조각(`김희준`)이 고른 컷인 양 남아 보정 담당이 파일을 못 찾는다.
   ↓ 이름에서 지우는 집합 = 쪼개는 집합 ∪ 괄호. 두 곳이 다른 것을 보면 또 갈린다. */
var PICK_SEP = /[\s,;·，、]+/;             // 토큰을 쪼개는 문자
var PICK_NAME_BAD = /[()\s,;·，、]+/g;      // 이름에서 지울 문자 = 쪼개는 문자 + 괄호

// [05-②] 고객 사진 선택 제출(A안: 번호/파일명 텍스트). 단계 전이 없음.
function handleSubmitResultSelection(body) { _gsr_();
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  var picksRaw = (body && body.picks);
  // [MPD3_GAL] B안 썸네일 제출 — 파일ID 배열([{id,name}])도 수용 · 선택사진엔 "파일명(ID)" CSV로 저장(관리자 썸네일 확인·A안 하위 호환)
  if (Object.prototype.toString.call(picksRaw) === '[object Array]') {
    var _gOut = [], _gSeen = {};
    for (var _gi = 0; _gi < picksRaw.length; _gi++) {
      var _gp = picksRaw[_gi] || {};
      var _gid = String(_gp.id || '').replace(/[^A-Za-z0-9_-]/g, ''); if (!_gid || _gSeen[_gid]) continue; _gSeen[_gid] = 1;
      // [PICK_SEP_ONE] 구분자를 '_' 로 바꾼다 — 지우면 낱말이 붙고, 공백으로 두면 다시 쪼개진다
      var _gnm = String(_gp.name || '').replace(PICK_NAME_BAD, '_').replace(/_+/g, '_').replace(/^_|_$/g, '').slice(0, PICK_NAME_CAP);
      _gOut.push((_gnm || '파일') + '(' + _gid + ')');
      // [PICK_NO_SILENT 2026-08-15 적대검증 2바퀴 7-1] 상한 초과 = 거부. 종전엔 루프가 400에서
      //   말없이 멈춰 401번째부터 버려졌다(ok:true · 고객은 모름). 자를 바에 거부가 정직하다.
      if (_gOut.length > PICK_MAX) return { ok: false, error: '한 번에 ' + PICK_MAX + '컷까지 제출할 수 있어요. 선택을 ' + PICK_MAX + '컷 안으로 줄여 주시거나, 디렉터에게 문의해 주세요.' };
    }
    if (!_gOut.length) return { ok: false, error: '고르신 컷을 선택해 주세요.' };
    picksRaw = _gOut.join(', ');
  }
  var picks = String(picksRaw || '').trim();
  if (!picks) return { ok: false, error: '고르신 컷을 입력해 주세요.' };
  // [PICK_NO_SILENT] 글자 상한도 거부로 — 종전 「8000자에서 자르기」는 한 항목 약 49자라 164개부터
  //   무증상 유실이었다(선택수는 자른 뒤 계산 · 꼬리 ID 반토막 · 관리자 알림도 잘린 수).
  if (picks.length > PICK_TEXT_CAP) return { ok: false, error: '선택 목록이 너무 길어요. 목록을 나눠 제출하시거나 디렉터에게 문의해 주세요.' };
  // [PICK_NORMALIZE 2026-07-25] 서버 방어층 — 프론트 캐논과 동일 최소 파이프(분리·trim·빈 제거·중복 제거(순서 유지)) · 선택수=고유 토큰 수.
  //   범위 전개("12-15")·프리픽스/확장자 제거·제로패딩은 프론트 전용(이중 구현 드리프트 방지 · 회의 A-1 명확화 1).
  var _pkT = picks.split(PICK_SEP), _pkOut = [], _pkSeen = {};   // [PICK_SEP_ONE] 이름을 씻은 그 집합
  for (var _pi = 0; _pi < _pkT.length; _pi++) {
    var _pt = String(_pkT[_pi] || '').trim(); if (!_pt) continue;
    var _pk = _pt.toLowerCase(); if (_pkSeen[_pk]) continue;
    _pkSeen[_pk] = 1; _pkOut.push(_pt);
  }
  picks = _pkOut.join(', ');
  var n = _pkOut.length;   // 고유 토큰 수 = 장수(프론트 카운터와 동일 기준)
  /* ★[PICK_MAX_MANUAL 2026-08-29 시뮬레이션 점검] 수동 입력 분기도 컷 수 상한을 센다.
     종전엔 갤러리 분기만 PICK_MAX 를 봤고 여기는 글자 상한(36,000자)뿐이라
     «1, 2, 3»처럼 짧은 토큰이면 수천 컷이 통과했다 — 초과분은 컷당 2만원 자동 과금 견적으로 이어진다. */
  if (n > PICK_MAX) return { ok: false, error: '한 번에 ' + PICK_MAX + '컷까지 제출할 수 있어요. 선택을 ' + PICK_MAX + '컷 안으로 줄여 주시거나, 디렉터에게 문의해 주세요.' };
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요.' }; }
  try {
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
    var cust = findCustomerByCode(code);
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
    if (RESULT_STAGES.indexOf(String(cust.get('현재단계') || '').trim()) === -1) return { ok: false, error: '아직 결과물 단계가 아닙니다.' };
    if (!String(cust.get('원본링크') || '').trim()) return { ok: false, error: '원본이 아직 전달되지 않았어요.' };
    var cur = String(cust.get('결과물상태') || '').trim();
    if (['보정중', '컨펌대기', '컨펌완료', '전달완료'].indexOf(cur) >= 0) return { ok: false, error: '보정이 시작되어 선택을 변경할 수 없어요. 변경은 문의해 주세요.' };
    touchCustomer(sheet, colOf, cust.num, { '선택사진': picks, '선택수': n, '선택확정일시': fmtKST(new Date()), '결과물상태': '선택완료' });
    try { notifyStudio('[플랫폼] 결과물 컷 선택 (' + code + ')', code + ' · ' + n + '컷 선택\n' + picks.slice(0, 800)); } catch (e) {}
    notifyKakao('admin.resultPicked', code, { count: n });   // 관리자: 결과물(보정본) 선택됨 · 작업 착수(카톡)
    return { ok: true, 선택수: n };
  } finally { try { lock.releaseLock(); } catch (e) {} }
}

// [05-③] 추가 보정 신청(고객). 포함 10컷 외 추가 = 컷당 20,000(자동 견적).
function handleRequestExtraRetouch(body) { _gsr_();
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  var qty = Math.floor(Number((body && body.qty) || 0));
  if (!(qty > 0)) return { ok: false, error: '추가 보정 수량을 입력해 주세요.' };
  // [PICK_NO_SILENT] 수량도 자르지 않는다 — 종전 「500 초과면 500으로」는 고객이 적어 낸 수량과
  //   다른 견적이 말없이 기록됐다. 컷 제출 상한과 같은 원칙: 자를 바에 거부하고 이유를 말한다.
  if (qty > 500) return { ok: false, error: '추가 보정은 한 번에 500컷까지 신청할 수 있어요. 더 필요하시면 디렉터에게 문의해 주세요.' };
  var amount = qty * RESULT.추가보정단가;
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요.' }; }
  try {
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
    var cust = findCustomerByCode(code);
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
    if (RESULT_STAGES.indexOf(String(cust.get('현재단계') || '').trim()) === -1) return { ok: false, error: '아직 결과물 단계가 아닙니다.' };
    var _xrCur = String(cust.get('추가보정상태') || '').trim();
    if (_xrCur === '완료') return { ok: false, error: '이미 결제가 완료된 추가 보정이 있어요. 문의해 주세요.' };
    /* ★[XR_SIGNAL_KEEP 2026-08-29 시뮬레이션 점검] 입금 신호(결제대기)가 살아있는데 재신청하면
       상태가 «신청»으로 되돌아가 입금 신호가 증발했다 — 고객은 이미 보냈는데 관리자 화면에선
       입금 신호가 사라져 확인이 늦어진다. 확인 중엔 재신청을 거부한다. */
    if (_xrCur === '결제대기') return { ok: false, error: '입금 확인 중인 신청이 있어요. 확인이 끝난 뒤 다시 신청하실 수 있어요.' };
    /* 새 견적이므로 이전 신청의 입금자명은 지운다(낡은 이름이 새 견적 대조를 오도) */
    touchCustomer(sheet, colOf, cust.num, { '추가보정상태': '신청', '추가보정수량': qty, '추가보정금액': amount, '추가보정입금자명': '' });
    try { notifyStudio('[플랫폼] 추가 보정 신청 (' + code + ')', code + ' · ' + qty + '컷 · ' + amount.toLocaleString() + '원'); } catch (e) {}
    return { ok: true, qty: qty, amount: amount };
  } finally { try { lock.releaseLock(); } catch (e) {} }
}

// [05-③] 추가 보정 입금 신호(고객). 신청/견적/결제대기 → 결제대기. 입금자명도 함께 기록(통장 대조용).
function handleExtraRetouchSignal(body) { _gsr_();
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  var payer = String((body && body.payerName) || '').trim();
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요.' }; }
  try {
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
    var cust = findCustomerByCode(code);
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
    /* ★[XR_STAGE_GUARD 2026-08-29] 강제 단계 이동 뒤 옛 화면의 유령 입금신호 차단(STAGE_REVIEW 와 동일 원칙) */
    if (RESULT_STAGES.indexOf(String(cust.get('현재단계') || '').trim()) === -1) return { ok: false, error: '아직 결과물 단계가 아닙니다.' };
    var cur = String(cust.get('추가보정상태') || '').trim();
    if (cur === '완료') return { ok: true, already: true };
    if (['신청', '견적', '결제대기'].indexOf(cur) === -1) return { ok: false, error: '추가 보정 신청 후 진행할 수 있어요.' };
    var upd = { '추가보정상태': '결제대기' };
    if (payer) upd['추가보정입금자명'] = payer;
    touchCustomer(sheet, colOf, cust.num, upd);
    try { notifyStudio('[플랫폼] 추가 보정 입금 신호 (' + code + ')', code + (payer ? (' · 입금자 ' + payer) : '')); } catch (e) {}
    notifyKakao('admin.extraSignal', code, { payer: payer });   // 관리자: 추가보정 입금신호 · 확인 필요(카톡)
    return { ok: true };
  } finally { try { lock.releaseLock(); } catch (e) {} }
}

// [05-④] 보정본 컨펌(고객). 컨펌대기 → 컨펌완료. 단계 전이 없음(아카이브는 관리자 [결과물 전달] 때만).
function handleConfirmRetouch(body) { _gsr_();
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요.' }; }
  try {
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
    var cust = findCustomerByCode(code);
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
    var cur = String(cust.get('결과물상태') || '').trim();
    if (cur === '컨펌완료' || cur === '전달완료') return { ok: true, already: true };
    if (cur !== '컨펌대기' && cur !== '보정중') return { ok: false, error: '아직 보정본 확인 단계가 아니에요.' };
    if (!String(cust.get('보정본폴더') || '').trim()) return { ok: false, error: '보정본이 아직 준비되지 않았어요.' };
    // [REVISION_LOOP] 수정 요청 반영 중엔 확정 보류 — 구 화면(캐시)의 확인 버튼 대비. 새 보정본 재등록 시 자동으로 다시 열림.
    try { var _cra = (_parseJsonSafe(cust.get('동의기록')).수정요청이력) || []; if (_cra.length && String(_cra[_cra.length - 1].status || '') === '대기') return { ok: false, error: '수정 요청을 반영하고 있어요. 새 보정본을 안내드린 뒤 확인하실 수 있어요.' }; } catch (e) {}
    touchCustomer(sheet, colOf, cust.num, { '결과물상태': '컨펌완료', '컨펌일시': fmtKST(new Date()) });
    try { notifyStudio('[플랫폼] 보정본 컨펌 완료 (' + code + ')', code + ' · 고객이 보정본을 확인했어요. 최종 전달 가능.'); } catch (e) {}
    return { ok: true };
  } finally { try { lock.releaseLock(); } catch (e) {} }
}

// [REVISION_LOOP 2026-07-25] 보정본 수정 요청(무료 재보정 1회의 공식 경로 · 회의 A-2) — 상태는 컨펌대기 유지.
//   동의기록.수정요청이력에 {at, cats, note, status:'대기'} 적재(대기 1건만·멱등) + 관리자 메일 통지.
//   반영 경로: 관리자가 보정본을 재등록(adminSetResultLinks)하면 '반영' 처리 + 고객에게 보정본 재안내(기존 컨펌대기 흐름 재사용).
var REVISION_CATS = ['피부 보정', '밝기/색감', '몸/라인', '배경 정리', '기타'];
function handleRequestRevision(body) { _gsr_();
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  var catsIn = (Object.prototype.toString.call(body && body.cats) === '[object Array]') ? body.cats : [];
  var cats = catsIn.map(function (c) { return String(c || '').trim(); }).filter(function (c) { return REVISION_CATS.indexOf(c) >= 0; }).slice(0, REVISION_CATS.length);
  var note = String((body && body.note) || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, 1000);   // 줄바꿈은 보존(여러 건 모아 쓰기) · 제어문자만 제거
  if (!cats.length && !note) return { ok: false, error: '다듬고 싶은 부분을 골라 주시거나 적어 주세요.' };
  var round = 0, sent = false;
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요.' }; }
  try {
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
    var cust = findCustomerByCode(code);
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
    if (String(cust.get('결과물상태') || '').trim() !== '컨펌대기') return { ok: false, error: '지금은 보정본 확인 단계가 아니에요.' };
    if (!String(cust.get('보정본폴더') || '').trim()) return { ok: false, error: '보정본이 아직 준비되지 않았어요.' };
    var rec = _parseJsonSafe(cust.get('동의기록'));
    var arr = rec.수정요청이력 || [];
    if (arr.length && String(arr[arr.length - 1].status || '') === '대기') return { ok: true, already: true };   // 대기 1건만(멱등 · 재요청 방지)
    arr.push({ at: fmtKST(new Date()), cats: cats, note: note, status: '대기' });
    rec.수정요청이력 = arr;
    round = arr.length;
    touchCustomer(sheet, colOf, cust.num, { '동의기록': JSON.stringify(rec) });
    sent = true;
  } finally { try { lock.releaseLock(); } catch (e) {} }
  if (sent) {
    try {
      notifyStudio('[플랫폼] 보정 수정 요청 (' + code + ')',
        code + ' · ' + round + '회차 수정 요청'
        + (cats.length ? ('\n부위: ' + cats.join(' · ')) : '')
        + (note ? ('\n사유: ' + note) : '')
        + '\n반영 후 관리자 페이지에서 보정본 등록(같은 링크여도 저장)을 누르면 자동으로 반영 처리되고 고객에게 다시 안내돼요.');
    } catch (e) {}
  }
  return { ok: true };
}

// [05-마지막] 만족도 설문 제출(고객). 전달 완료 후. answers={질문키:선택값} 객관식 + review(후기)·reviewPublic(공개동의).
function handleSubmitSurvey(body) { _gsr_();
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  var raw = (body && body.answers && typeof body.answers === 'object') ? body.answers : {};
  var clean = {}, k;
  for (k in raw) { if (raw.hasOwnProperty(k) && String(k).length <= 40) { clean[String(k).slice(0, 40)] = String(raw[k] == null ? '' : raw[k]).slice(0, 40); } }
  if (!clean.overall || !clean.recommend) return { ok: false, error: '전체 만족도와 추천 여부는 골라 주세요.' };
  var review = String((body && body.review) || '').trim().slice(0, 2000);
  var reviewPublic = (String((body && body.reviewPublic) || '').trim() === 'Y') ? 'Y' : '';
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요.' }; }
  try {
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
    var cust = findCustomerByCode(code);
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
    // ★STAGE_REVIEW 안전장치(기획 §3-2 #22): 종전엔 단계 검사가 아예 없어 강제이동 뒤 옛 화면에서 유령 제출이 가능했다.
    //   결과물·후기 구간(RESULT_STAGES) 밖이면 거부. 제거 금지.
    if (RESULT_STAGES.indexOf(String(cust.get('현재단계') || '').trim()) === -1) return { ok: false, error: '아직 후기를 남길 수 있는 단계가 아니에요.' };
    /* ★[SURVEY_ONCE 2026-08-29 시뮬레이션 점검] 설문은 한 번만 받는다 — 종전엔 재제출이 응답을
       덮어쓰고 «스타벅스 2잔 발송 대상» 관리자 메일을 또 보냈다(쿠폰 이중 발급 유도).
       탭 두 개·뒤로가기 재제출 전부 여기서 멱등 처리. */
    if (String(cust.get('설문상태') || '').trim() === '완료') return { ok: true, already: true };
    var product = String(cust.get('상품타입') || '').trim() || (typeof P !== 'undefined' ? P.PRODUCT_SIGNATURE : '시그니처');
    /* ★★[SV_NOTES 2026-09-25 사장님 지시 「각각의 문항마다 기타로 해서 수기로 적을 수 있는 공간」
       · 「관리자 페이지 설문조사 고객 페이지랑 동일하게 보여줘 선택한 거 전부 수기로 작성한 부분까지」]
       ①notes — 문항별 기타 의견. answers 에 섞지 않는다: answers 값은 위에서 40자로 잘리고,
         집계(adminHome surveyTally)가 값을 «보기»로 세기 때문에 수기 문장이 섞이면 막대가 깨진다.
       ②snap — 고객이 **실제로 본** 질문·보기·고른 답. 관리자는 이걸로 그린다.
         ★관리자 쪽 문항표(SURVEY_Q)는 줄임말이라(«딱 좋음») 고객 화면(«딱 좋았어요 · 매 순간 또렷»)과
           다르다. 그리고 문구는 앞으로도 바뀐다 — 그때 옛 응답을 새 문구로 그리면 «그 고객이 본 화면»이
           아니게 된다. 설문 도구들이 제출 시점 문항을 함께 남기는 이유와 같다.
       ★크기 상한을 둔다 — 문항 20 · 보기 8 · 질문 160자 · 보기 80자 · 의견 500자. 셀 한도(5만 자) 안쪽. */
    var _svMark = '[SV_NOTES]';   // 배포 점검 표식 — 함수 «본문 안»에 있어야 mark() 가 읽는다
    var notes = {}, notesN = 0, rawN = (body && body.notes && typeof body.notes === 'object') ? body.notes : {};
    for (k in rawN) {
      if (!rawN.hasOwnProperty(k) || notesN >= 20) continue;
      var _nk = String(k).slice(0, 40), _nv = String(rawN[k] == null ? '' : rawN[k]).trim().slice(0, 500);
      if (_nk && _nv) { notes[_nk] = _nv; notesN++; }
    }
    var snap = [], rawS = (body && Array.isArray(body.snap)) ? body.snap : [];
    for (var _si = 0; _si < rawS.length && _si < 20; _si++) {
      var _it = rawS[_si] || {}, _ro = Array.isArray(_it.o) ? _it.o : [], _so = [];
      for (var _oi = 0; _oi < _ro.length && _oi < 8; _oi++) {
        var _pr = Array.isArray(_ro[_oi]) ? _ro[_oi] : [];
        _so.push([String(_pr[0] == null ? '' : _pr[0]).slice(0, 40), String(_pr[1] == null ? '' : _pr[1]).slice(0, 80)]);
      }
      var _sk = String(_it.k || '').slice(0, 40);
      if (_sk) snap.push({ k: _sk, q: String(_it.q || '').slice(0, 160), v: String(_it.v || '').slice(0, 40), req: _it.req ? 1 : 0, o: _so });
    }
    var payload = { product: product, answers: clean, notes: notes, snap: snap, review: review, reviewPublic: reviewPublic };
    touchCustomer(sheet, colOf, cust.num, { '설문상태': '완료', '설문응답': JSON.stringify(payload), '설문일시': fmtKST(new Date()) });
    /* [STAGE_REVIEW_DOOR] 후기를 받으면 마지막 칸('후기')으로 올린다 — 여정이 끝난 자리.
       ★'결과물전달'에서만 올린다. RESULT_STAGES 는 예식완료까지 넓어서, 조건 없이 올리면
         결과물을 아직 못 받은 고객이 결과물전달을 건너뛰고 끝으로 튄다. */
    if (String(cust.get('현재단계') || '').trim() === '결과물전달') setCustomerStage(code, 'review');
    // 관리자 메일 — 핵심 신호 한글화 + 개선 신호(안전망) 부각 + 커피쿠폰 발송 리마인드
    var _L = {
      overall: { very: '매우만족', satisfied: '만족', neutral: '보통', low: '아쉬움' },
      recommend: { definitely: '꼭추천', maybe: '추천할만', unsure: '모르겠음' },
      gap: { none: '없음', minor: '사소하게 있음', some: '있음' },
      source: { insta: '인스타그램', friend: '지인소개', search: '검색', sns: '유튜브·블로그', etc: '그외' },
      reason: { mood: '감성·분위기', allinone: '올인원', price: '가격·투명성', review: '후기·평판', etc: '그외' }
    };
    var _lab = function (kk, vv) { return (_L[kk] && _L[kk][vv]) || vv || '-'; };
    var gapFlag = (clean.gap && clean.gap !== 'none') ? ('\n[개선 신호] 놓친 부분: ' + _lab('gap', clean.gap) + (review ? ' (후기 확인)' : '')) : '';
    var headLine = '만족 ' + _lab('overall', clean.overall) + ' · 추천 ' + _lab('recommend', clean.recommend)
      + '\n유입 ' + _lab('source', clean.source) + ' · 결정 ' + _lab('reason', clean.reason);
    var sum = ''; for (k in clean) { if (clean.hasOwnProperty(k)) sum += k + '=' + clean[k] + '  '; }
    try {
      notifyStudio('[플랫폼] 만족도 설문 (' + code + ')',
        code + ' · ' + product + '\n' + headLine + gapFlag
        + '\n스타벅스 2잔 발송 대상 (후기 감사 · 제출=지급) · 관리자 상세에서 커피쿠폰 발급 버튼으로 바코드 등록 → 고객 마이페이지 표시 · 연락처 ' + String(cust.get('연락처') || '')
        + (review ? ('\n후기' + (reviewPublic ? '(공개동의)' : '') + ': ' + review) : '')
        + (function () {   // [SV_NOTES] 문항별 기타 의견 — 질문 문구는 고객이 본 그대로(snap)
          var qOf = {}; snap.forEach(function (x) { qOf[x.k] = x.q; });
          var out = []; for (var nk2 in notes) { if (notes.hasOwnProperty(nk2)) out.push('· ' + (qOf[nk2] || nk2) + '\n  ' + notes[nk2]); }
          return out.length ? ('\n\n[문항별 기타 의견 ' + out.length + '건]\n' + out.join('\n')) : '';
        })()
        + '\n\n(전체) ' + sum);
    } catch (e) {}
    return { ok: true };
  } finally { try { lock.releaseLock(); } catch (e) {} }
}

// [관리자] 추가 보정 입금 확인(통장 대조). adminCall 경유(관리자 인증은 adminCall에서).
function adminConfirmExtra(code) { _requireAdmin();
  code = String(code || '').trim().toUpperCase();
  var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
  var cust = findCustomerByCode(code);
  if (!cust) return { ok: false, error: '고객을 찾을 수 없습니다.' };
  if (typeof STAGE_EXCEPTIONS !== 'undefined' && STAGE_EXCEPTIONS.indexOf(String(cust.get('현재단계') || '').trim()) !== -1) return { ok: false, error: '진행이 종료된 고객이에요. (취소·노쇼·미계약)' };   // 종료 고객 입금확인 차단(영수증 큐 오생성 방지 · adminConfirmMid/Balance·_confirmDepositCore와 동일 가드)
  if (String(cust.get('추가보정상태') || '').trim() === '완료') return { ok: true, already: true };
  var rec0 = _parseJsonSafe(cust.get('동의기록'));
  rec0.영수증기준일 = rec0.영수증기준일 || {};
  rec0.영수증기준일.추가보정 = fmtKST(new Date());   // 받은 날 기준(현금영수증 의무발급 5일 기한 계산용)
  touchCustomer(sheet, colOf, cust.num, { '추가보정상태': '완료', '동의기록': JSON.stringify(rec0) });
  notifyKakao('cust.paymentConfirmed', code, { kind: '추가보정' });   // 고객 안심 알림(카톡) · 다른 입금확인과 일관
  /* ★[ADM_TRACE_MONEY 2026-08-16 시뮬레이션 점검] 돈·작업 상태를 바꾸는 동작인데 처리이력에 흔적이 없었다.
     누가 언제 했는지 남지 않으면 오처리를 되짚을 근거가 사라진다. */
  try { _recordHandler(code, '추가보정 확인'); } catch (e) {}
  return { ok: true };
}

// [관리자] 보정 착수 — 선택완료 → 보정중. 고객 화면에 "보정 중"을 표시(선택완료=보정 대기와 구분). 결과물상태 전이만.
function adminStartRetouch(code) { _requireAdmin();
  code = String(code || '').trim().toUpperCase();
  var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
  var cust = findCustomerByCode(code);
  if (!cust) return { ok: false, error: '고객을 찾을 수 없습니다.' };
  var rs = String(cust.get('결과물상태') || '').trim();
  if (rs === '보정중') return { ok: true, already: true };
  if (rs !== '선택완료') return { ok: false, error: '고객이 컷을 선택한 뒤(선택완료)에 보정 착수할 수 있어요. (현재: ' + (rs || '대기') + ')' };
  touchCustomer(sheet, colOf, cust.num, { '결과물상태': '보정중' });
  /* ★[ADM_TRACE_MONEY 2026-08-16 시뮬레이션 점검] 돈·작업 상태를 바꾸는 동작인데 처리이력에 흔적이 없었다.
     누가 언제 했는지 남지 않으면 오처리를 되짚을 근거가 사라진다. */
  try { _recordHandler(code, '보정 시작'); } catch (e) {}
  return { ok: true };
}

// [1회 실행] Customers에 결과물 셀렉트·추가 보정 컬럼 추가(멱등) + 레거시 결과물상태 '업로드'→'원본전달'.
function addResultSelectionColumns() { _requireAdmin();
  var sheet = getCustomersSheet();
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
  var need = ['선택사진', '선택수', '선택확정일시', '추가보정상태', '추가보정수량', '추가보정금액', '추가보정입금자명', '컨펌일시', '설문상태', '설문응답', '설문일시', '중도금상태', '중도금입금자명', '중도금입금신호', '중도금확인일시', '중도금리마인드', '원본폴더ID'], added = [];   // MPD3_GAL 원본폴더ID(B안 썸네일 갤러리)
  need.forEach(function (h) { if (headers.indexOf(h) === -1) { sheet.getRange(1, sheet.getLastColumn() + 1).setValue(h); added.push(h); } });
  var colOf = buildHeaderIndex(sheet), conv = 0;
  if (colOf['결과물상태']) {
    var last = sheet.getLastRow();
    if (last >= P.DATA_START_ROW) {
      var rng = sheet.getRange(P.DATA_START_ROW, colOf['결과물상태'], last - P.DATA_START_ROW + 1, 1), vals = rng.getValues();
      for (var i = 0; i < vals.length; i++) { if (String(vals[i][0]).trim() === '업로드') { vals[i][0] = '원본전달'; conv++; } }
      if (conv) rng.setValues(vals);
    }
  }
  return (added.length ? ('추가됨: ' + added.join(', ')) : '컬럼 이미 있음') + (conv ? (' · 업로드→원본전달 ' + conv + '건') : '');
}

// ============================ [백필] 제작 착수했는데 입금완료에 고착된 고객 단계 정정 ============================
// 배경: PRODUCE_ENTRY_FIX 이전에는 입금완료→제작중 전이가 실질적으로 한 번도 걸리지 않았다
//   (전이 호출이 handleSaveProductionBase 한 곳뿐이었는데 그 화면이 폐지돼 호출부가 0건이 됨).
//   그래서 제작을 이미 진행한 고객들이 관리자 화면에서 '입금완료 · 제작 시작 대기'로 남아 있다.
//   신규 전이는 '다음 저장'부터 걸리므로, 더 저장하지 않을 고객은 이 백필로만 정정된다.
// 안전장치:
//   · 기본은 드라이런(로그만). 실제 반영은 backfillProduceStage(false).
//   · 웨딩스냅 제외(스냅 흐름엔 '제작중'이 없음 · SNAP_PRODUCE_GUARD와 동일 원칙).
//   · 대상은 '현재단계=입금완료' + '제작임시저장에 실제 작업 흔적(tracks 진행중·완료 또는 청첩장 초안)'.
//     관리자가 의도적으로 롤백한 고객은 _clearForwardData가 제작임시저장을 비우므로 흔적이 없어 자동 제외된다.
//   · 처리이력에 백필 사실을 남긴다(사후 추적용).
// 실행: 80_production 파일을 열고 → backfillProduceStage (드라이런) → 목록 확인 후 → backfillProduceStage(false)
// ★[PROD_COL_SPLIT · A-3] 이 백필은 '구셀(제작임시저장) 기준 · Wave 4 PR-B 이전 세대 전용 · 1회성'이다.
//   PR-B 이후 신규 고객은 구셀이 백지라 애초에 대상이 아니고(전이는 PRODUCE_ENTRY_FIX가 정상 처리),
//   이전된 고객의 구셀은 동결된 이전 시점 스냅샷이라 시간이 갈수록 낡는다. → PR-B 배포 '전에' 1회 돌리고 끝낼 것.
//   (신 컬럼을 보도록 고치는 대신 이대로 두는 이유: 목적이 '과거 고착 고객 정리'라 과거 데이터를 봐야 맞다)
function backfillProduceStage(dry) { _requireAdmin();
  var dryRun = (dry !== false);   // 기본 드라이런
  var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
  var last = sheet.getLastRow();
  if (last < 2) { Logger.log('대상 없음(고객 없음)'); return { ok: true, hit: 0, dry: dryRun }; }
  var vals = sheet.getRange(2, 1, last - 1, sheet.getLastColumn()).getValues();
  var cCode = colOf['개인코드'], cStage = colOf['현재단계'], cProd = colOf['상품타입'], cDraft = colOf['제작임시저장'];
  var hits = [], skipped = 0;
  for (var i = 0; i < vals.length; i++) {
    var stage = String(vals[i][cStage - 1] || '').trim();
    if (stage !== '입금완료') continue;
    if (String(vals[i][cProd - 1] || '').trim() === '웨딩스냅') { skipped++; continue; }
    var d = _parseJsonSafe(vals[i][cDraft - 1]);
    var tr = d.tracks || {};
    var touched = ['invitation', 'ritual', 'dining', 'final', 'seat', 'snap', 'guideinfo'].some(function (k) { return String(tr[k] || '').trim() !== ''; });
    if (!touched && !(d.invitationDraft && Object.keys(d.invitationDraft).length)) continue;
    var mark = Object.keys(tr).filter(function (k) { return String(tr[k] || '').trim(); }).map(function (k) { return k + '=' + tr[k]; }).join(', ');
    hits.push({ row: i + 2, code: String(vals[i][cCode - 1] || '').trim(), tracks: mark || '청첩장 초안만' });
  }
  Logger.log('[backfillProduceStage] ' + (dryRun ? '드라이런(반영 없음)' : '실제 반영') + ' · 대상 ' + hits.length + '건 (스냅 제외 ' + skipped + '건)');
  hits.forEach(function (h) { Logger.log('  · ' + h.code + ' (행 ' + h.row + ') · ' + h.tracks); });
  if (dryRun) { Logger.log('실제 반영하려면 backfillProduceStage(false) 실행'); return { ok: true, hit: hits.length, dry: true, items: hits }; }
  hits.forEach(function (h) {
    try {
      touchCustomer(sheet, colOf, h.row, { '현재단계': '제작중' });
      if (typeof _recordHandler === 'function') _recordHandler(h.code, '단계 백필: 입금완료 → 제작중 (제작 착수 흔적 확인 · ' + h.tracks + ')');
    } catch (e) { Logger.log('  ! 실패 ' + h.code + ': ' + (e && e.message)); }
  });
  Logger.log('[backfillProduceStage] 반영 완료 · ' + hits.length + '건');
  return { ok: true, hit: hits.length, dry: false, items: hits };
}
// [백필 실행 래퍼] GAS 편집기는 인자를 넘겨 실행할 수 없어, 드롭다운에서 바로 고를 수 있는 실행용 함수를 둔다.
//   backfillProduceStage      = 드라이런(로그만 · 안전)
//   backfillProduceStageApply = 실제 반영
//   ★이 래퍼 삭제 금지 — 없으면 운영자가 매번 편집기에 임시 함수를 붙여야 하고, 파일 교체 때 그게 사라진다(2026-07-25 실제 겪음).
function backfillProduceStageApply() { _requireAdmin(); return backfillProduceStage(false); }

/* ★★[DN_NAME_1201 J-1129-201 · 4-1 API 뼈대 초안 · 7-8 · 2026-12-05] 성혼 선언 이름판 만들기 — 관리 화면 adminDnMake(admin.gs · [DN_ADMIN_1204])만 부른다(고객 길 없음).
   흐름: 이름 토막 «신랑 {읽는 법} 군, 신부 {읽는 법} 양은,» · 날짜 토막 «이천이십칠 년 오월 십오 일,»을 타입캐스트로 만들고(빠르기 DN_TEMPO 0.90 · wav)
         저장해 둔 안의 고정 본문 wav 와 서버에서 바이트로 이어 붙여(이름 토막 뒤 무음 DN_GAP 0.16초) 부부 폴더 «AI»에 «이름판 · …» 한 파일로 둔다.
   본문 순서는 코드에 박지 않는다 — 스크립트 속성 DN_BODY = { "A": { "dn": ["@name", "<본문 파일 id>", "@date", "<맺음 파일 id>"] }, "C": { "dn": [...], "dn2": [...] } }
         ( '@name' = 이름 토막 · '@date' = 날짜 토막 · '~0.3' = 무음 초 · 그 밖 = 드라이브 파일 id ) · 안 · 열쇠마다 «이름/날짜 자리가 있어야 하는가»를 맞춰 본다.
   설정(값은 코드에 없음): TYPECAST_API_KEY · DN_VOICE_ID(성우) · DN_MODEL(기본 VC_MODEL) · DN_TEMPO(0.90) · DN_GAP(0.16) · DN_LUFS(-19) · DN_PAUSE_MODE(mark 기본 | split) · DN_PAUSE_MARK · DN_SPLIT_GAP(0.3) · DN_EMOTION · 하루 상한 DN_DAY_MAX(40) · DN_CODE_DAY_MAX(8)
   ★4-1 확인 필요(추측으로 박지 않은 것): 쉼 표시 글꼴(DN_PAUSE_MARK · 비면 쉼표만) · 감정 칸(DN_EMOTION=preset 일 때만 싣는다 · 예전 prompt 422) · wav 응답 꼴 · 본문 파일 자리 · mp3 192k 변환(GAS 는 못 한다) · 이은 뒤 꼭대기 −1 dBTP 재기.
   돌려주는 꼴: { ok: true, id, name } | { ok: false, error, ecode? }(짧은 한국어 · 상한은 V1 · 그 밖은 관리 화면이 V4 를 붙인다) · 실제 발송 0(관리 화면 단추만). */
function _dnCfg_() { _gsr_();   // [DN_NAME_1201] 열쇠가 든 설정 · 서버 코드 안에서만(이름 끝 _)
  var p = PropertiesService.getScriptProperties(), num = function (k, d, lo, hi) { var v = parseFloat(p.getProperty(k)); return isFinite(v) && v >= lo && v <= hi ? v : d; };
  var body = {}; try { body = JSON.parse(p.getProperty('DN_BODY') || '{}') || {}; } catch (e) { body = {}; }
  return { key: p.getProperty('TYPECAST_API_KEY') || '', voice: String(p.getProperty('DN_VOICE_ID') || '').trim(), model: String(p.getProperty('DN_MODEL') || '').trim() || VC_MODEL,
    tempo: num('DN_TEMPO', 0.9, 0.5, 1.5), gap: num('DN_GAP', 0.16, 0, 2), lufs: num('DN_LUFS', -19, -40, -6), splitGap: num('DN_SPLIT_GAP', 0.3, 0, 2),
    mode: String(p.getProperty('DN_PAUSE_MODE') || '').trim().toLowerCase() === 'split' ? 'split' : 'mark', mark: String(p.getProperty('DN_PAUSE_MARK') || ''),
    emo: String(p.getProperty('DN_EMOTION') || '').trim().toLowerCase() === 'preset', body: body,
    peakMax: num('DN_PEAK_MAX', 0.89, 0.1, 1), lufsTol: num('DN_LUFS_TOL', 2, 0, 12), dayMax: Math.floor(num('DN_DAY_MAX', 40, 0, 10000)), codeDayMax: Math.floor(num('DN_CODE_DAY_MAX', 8, 0, 1000)) };   // [DN_DAY_MAX_1205] 하루 전체 · 부부당 하루 만들기 상한(고침 3판 셈과 따로)
}
/* ★[DN_DAY_MAX_1205 7-0 · 4-1 지킬 것 ⑤] 크레딧을 쓰는 만들기는 하루 상한 둘 — 전체 DN_DAY_MAX(기본 40) · 부부당 DN_CODE_DAY_MAX(기본 8) · 한국 날짜로 셈 · 넘으면 V1.
   셈은 타입캐스트를 실제로 부르기 직전에 한 번(다시 안 만드는 판은 안 셈 · 실패해도 셈 = 업체가 글자를 셌을 수 있다) · 기록은 스크립트 속성 DNDAY 한 칸(날이 바뀌면 새로) */
function _dnDayTake_(code, c) { _gsr_();   // [DN_DAY_MAX_1205] 받을 수 있으면 셈을 하나 올리고 '' · 넘으면 까닭 글
  var lock = LockService.getScriptLock(); try { lock.waitLock(10000); } catch (e) { return '지금 이름판 만들기가 몰려 있어요'; }
  try { var p = PropertiesService.getScriptProperties(), d = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'), r = {}; try { r = JSON.parse(p.getProperty('DNDAY') || '{}') || {}; } catch (e) { r = {}; }
    if (r.d !== d) r = { d: d, all: 0, c: {} }; r.c = r.c || {}; var k = String(code);
    if ((+r.all || 0) >= c.dayMax) return '오늘 이름판 만들기 상한(' + c.dayMax + '번)을 넘었어요';
    if ((+r.c[k] || 0) >= c.codeDayMax) return '이 예식은 오늘 이름판 만들기 상한(' + c.codeDayMax + '번)을 넘었어요';
    r.all = (+r.all || 0) + 1; r.c[k] = (+r.c[k] || 0) + 1; p.setProperty('DNDAY', JSON.stringify(r)); return '';
  } finally { try { lock.releaseLock(); } catch (e) {} } }
/* [DN_NAME_1201] 날짜 읽는 법(설계서 «날짜 읽는 법») — 해 = 한자어 수 + 년 · 달 = 유월 · 시월 · 그 밖 일월 ~ 십이월 · 날 = 한자어 수 + 일 · 끝 쉼표 */
function _dnNumKo_(n) { _gsr_(); n = Math.floor(+n); if (!(n > 0) || n > 9999) return ''; var D = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'], U = ['', '십', '백', '천'], s = '', i, d, str = String(n);
  for (i = 0; i < str.length; i++) { d = +str[i]; var u = str.length - 1 - i; if (!d) continue; s += (d === 1 && u > 0 ? '' : D[d]) + U[u]; } return s; }
function _dnDateKo_(w) { _gsr_();   // [DN_NAME_1201] «이천이십칠 년 오월 십오 일,»
  var m = String(w || '').match(/^(\d{4})-(\d{2})-(\d{2})/); if (!m) return ''; var y = +m[1], mo = +m[2], d = +m[3]; if (mo < 1 || mo > 12 || d < 1 || d > 31) return '';
  var M = mo === 6 ? '유월' : mo === 10 ? '시월' : _dnNumKo_(mo) + '월'; return _dnNumKo_(y) + ' 년 ' + M + ' ' + _dnNumKo_(d) + ' 일,'; }
/* [DN_NAME_1201] 토막 하나 — 기존 _vcTts 와 같은 입구 · 다른 점: wav · 빠르기 0.90 · 크기 DN_LUFS · 감정 칸은 DN_EMOTION=preset 일 때만 */
function _dnTts_(c, text) { _gsr_();
  var out = { target_lufs: c.lufs, audio_tempo: c.tempo, audio_format: 'wav' }, j = { voice_id: c.voice, text: text, model: c.model, language: 'kor', output: out };
  if (c.emo) j.prompt = { emotion_type: 'preset', emotion_preset: 'normal' };   // ★4-1 확인 필요 — 칸 이름 · 자리(예전 prompt 422 · VC_TTS_422)
  var x; try { x = _vcFetch(c, 'post', '/v1/text-to-speech', { json: j }); } catch (e) { var t = new Error('소리 만들기 시간이 넘었어요'); t.dnWhy = 'timeout'; throw t; }
  if (x.code !== 200) { var er = new Error('소리 만들기 거절(HTTP ' + x.code + ')'); er.http = x.code; throw er; }
  _vcCharLog(String(text).length, '이름판');   // DN_ADMIN_1204 ⑤ 둘째 값은 #1960 의 _vcCharLog 가 받는다(없어도 글자 수는 잡힌다)
  return x.r.getBlob().getBytes(); }
/* ★[DN_JOIN_WAV_1201] wav 이어 붙이기 — RIFF 를 읽어 fmt · data 만 꺼내고, 꼴(PCM · 채널 · 표본율 · 비트)이 모두 같을 때만 잇는다. 무음 = 0 바이트(16비트 이상만).
   GAS 바이트는 -128 ~ 127 이라 읽을 때 & 255 · 쓸 때 그대로 넣는다(Utilities.newBlob 이 받는다) */
function _dnWav_(b) { _gsr_(); var u = function (i) { return b[i] & 255; }, s4 = function (i) { return String.fromCharCode(u(i), u(i + 1), u(i + 2), u(i + 3)); }, le = function (i, n) { var v = 0; for (var k = n - 1; k >= 0; k--) v = v * 256 + u(i + k); return v; };
  if (!b || b.length < 12 || s4(0) !== 'RIFF' || s4(8) !== 'WAVE') return null;
  var i = 12, fmt = null, data = null; while (i + 8 <= b.length) { var id = s4(i), sz = le(i + 4, 4), st = i + 8;
    if (id === 'fmt ' && sz >= 16) fmt = { af: le(st, 2), ch: le(st + 2, 2), sr: le(st + 4, 4), ba: le(st + 12, 2), bits: le(st + 14, 2) };
    else if (id === 'data') { data = { st: st, len: Math.min(sz, b.length - st) }; }
    i = st + sz + (sz % 2); }
  if (!fmt || !data || !fmt.ba || !fmt.bits) return null;   // [DN_FMT_1205] 꼴(PCM 16비트 모노)은 _dnMake_ 가 _dnFmtBad_ 로 본다 · 여기선 RIFF 만
  return { fmt: fmt, st: data.st, len: data.len - (data.len % fmt.ba), b: b }; }
/* ★[DN_PEAK_1205 7-0 · 4-1 검토] 토막 꼭대기 — 표본 절댓값의 가장 큰 값(0 ~ 1) · 16 · 24 · 32비트 정수와 32비트 실수(af 3)
   이름 · 날짜 토막이 DN_PEAK_MAX(기본 0.89 = −1 dBFS)를 넘으면 _dnMake_ 가 실패로 돌린다(파일 0 · 셈은 상한과 같은 규칙 = 이미 셌다) */
function _dnPeak_(w) { _gsr_();   // [DN_PEAK_1205]
  var b = w.b, st = w.st, e = w.st + w.len, by = w.fmt.bits / 8, mx = 0, i, v;
  if (w.fmt.af === 3 && by === 4) { var dv = new DataView(new ArrayBuffer(4)); for (i = st; i + 3 < e; i += 4) { for (var k = 0; k < 4; k++) dv.setUint8(k, b[i + k] & 255); v = Math.abs(dv.getFloat32(0, true)); if (v > mx) mx = v; } return mx; }
  var full = Math.pow(2, w.fmt.bits - 1);
  for (i = st; i + by - 1 < e; i += by) { v = 0; for (var j = by - 1; j >= 0; j--) v = v * 256 + (b[i + j] & 255); if (v >= full) v -= full * 2; v = Math.abs(v) / full; if (v > mx) mx = v; }
  return mx; }
/* ★[DN_FMT_1205 CEO 12/5 10:28 · 7-0] 이름판 파일은 wav 16비트 모노 그대로 허용(매뉴얼 47-3 ⑦ 예외) — 조각이 PCM(af 1) · 모노 · 16비트가 아니면 실패(오류 글에 꼴만) */
function _dnFmtBad_(w) { _gsr_(); var f = w.fmt;   // [DN_FMT_1205]
  return (f.af === 1 && f.ch === 1 && f.bits === 16) ? '' : ((f.af === 1 ? 'PCM' : f.af === 3 ? '실수' : '꼴 ' + f.af) + ' · ' + f.bits + '비트 · ' + f.ch + '채널'); }
/* ★[DN_LOUD_1205 CEO 12/5 10:28 · 7-0] 통합 음량(LUFS · ITU-R BS.1770) — K 가중 두 필터(계수는 표본 빈도로 계산 · libebur128 꼴 · 48k 에서 ITU 표 계수와 같음)
   · 400ms 블록 75% 겹침 · −70 절대 게이트 + −10 상대 게이트 · 블록보다 짧은 토막은 통째로 한 블록 · 16비트 모노만(그 밖 NaN) · 소리 없음 = -Infinity */
function _dnLufs_(w) { _gsr_();   // [DN_LOUD_1205]
  var f = w.fmt; if (!(f.af === 1 && f.bits === 16 && f.ch === 1)) return NaN;
  var fs = f.sr, b = w.b, n = Math.floor(w.len / 2), st = w.st, K, Vh, Vb, Q, a0;
  K = Math.tan(Math.PI * 1681.974450955533 / fs); Vh = Math.pow(10, 3.999843853973347 / 20); Vb = Math.pow(Vh, 0.4996667741545416); Q = 0.7071752369554196; a0 = 1 + K / Q + K * K;
  var sb0 = (Vh + Vb * K / Q + K * K) / a0, sb1 = 2 * (K * K - Vh) / a0, sb2 = (Vh - Vb * K / Q + K * K) / a0, sa1 = 2 * (K * K - 1) / a0, sa2 = (1 - K / Q + K * K) / a0;
  K = Math.tan(Math.PI * 38.13547087602444 / fs); Q = 0.5003270373238773; a0 = 1 + K / Q + K * K;
  var ha1 = 2 * (K * K - 1) / a0, ha2 = (1 - K / Q + K * K) / a0;
  var x1 = 0, x2 = 0, y1 = 0, y2 = 0, u1 = 0, u2 = 0, z1 = 0, z2 = 0, cs = new Float64Array(n + 1), i;   // cs = 제곱 누적(블록 합을 빼기 한 번으로)
  for (i = 0; i < n; i++) { var v = (b[st + 2 * i] & 255) | ((b[st + 2 * i + 1] & 255) << 8); if (v >= 32768) v -= 65536; var x = v / 32768;
    var y = sb0 * x + sb1 * x1 + sb2 * x2 - sa1 * y1 - sa2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y;
    var zz = y - 2 * u1 + u2 - ha1 * z1 - ha2 * z2; u2 = u1; u1 = y; z2 = z1; z1 = zz; cs[i + 1] = cs[i] + zz * zz; }
  var bl = Math.round(0.4 * fs), hop = Math.round(0.1 * fs), ms = [];
  if (n <= bl) { if (n) ms.push(cs[n] / n); } else for (var s0 = 0; s0 + bl <= n; s0 += hop) ms.push((cs[s0 + bl] - cs[s0]) / bl);
  var L = function (m) { return -0.691 + 10 * Math.log(m) / Math.LN10; }, g1 = ms.filter(function (m) { return m > 0 && L(m) > -70; });
  if (!g1.length) return -Infinity;
  var avg = function (a) { var t = 0; for (var j = 0; j < a.length; j++) t += a[j]; return t / a.length; }, rel = L(avg(g1)) - 10, g2 = g1.filter(function (m) { return L(m) > rel; });
  return L(avg(g2.length ? g2 : g1)); }
/* [DN_LOUD_1205] 본문 파일 음량은 무겁다(30초대 · 표본 140만) — 파일 id + 수정 시각 열쇠로 6시간 둔다 · 본문 파일 자체는 고치지 않는다(1-0 파일) */
function _dnLufsOf_(bf, w) { _gsr_();   // [DN_LOUD_1205]
  var ck = null, k = ''; try { ck = CacheService.getScriptCache(); k = 'DNL_' + bf.getId() + '_' + (+bf.getLastUpdated()); var hit = ck.get(k); if (hit != null && hit !== '') return +hit; } catch (e) { ck = null; }
  var L = _dnLufs_(w); try { if (ck && isFinite(L)) ck.put(k, String(L), 21600); } catch (e) {} return L; }
function _dnJoin_(parts) { _gsr_();   // [DN_JOIN_WAV_1201] parts = [{ wav } | { gap: 초 }] → wav 바이트 · 꼴이 다르면 throw
  var f = null, total = 0, i, p; for (i = 0; i < parts.length; i++) { p = parts[i]; if (!p.wav) continue;
    var g = p.wav.fmt; if (!f) f = g; else if (g.af !== f.af || g.ch !== f.ch || g.sr !== f.sr || g.bits !== f.bits) throw new Error('소리 꼴이 서로 달라요(' + f.sr + '/' + f.bits + ' · ' + g.sr + '/' + g.bits + ')'); }
  if (!f) throw new Error('이을 소리가 없어요');
  var gapB = function (sec) { var n = Math.round(sec * f.sr) * f.ba; return n > 0 ? n : 0; };
  for (i = 0; i < parts.length; i++) total += parts[i].wav ? parts[i].wav.len : gapB(parts[i].gap);
  var out = new Array(44 + total), w = function (o, v, n) { for (var k = 0; k < n; k++) { var x = v % 256; out[o + k] = x > 127 ? x - 256 : x; v = Math.floor(v / 256); } }, ws = function (o, s) { for (var k = 0; k < 4; k++) out[o + k] = s.charCodeAt(k); };
  ws(0, 'RIFF'); w(4, 36 + total, 4); ws(8, 'WAVE'); ws(12, 'fmt '); w(16, 16, 4); w(20, f.af === 65534 ? 1 : f.af, 2); w(22, f.ch, 2); w(24, f.sr, 4); w(28, f.sr * f.ba, 4); w(32, f.ba, 2); w(34, f.bits, 2); ws(36, 'data'); w(40, total, 4);
  var o = 44; for (i = 0; i < parts.length; i++) { p = parts[i];
    if (p.wav && p.g != null && p.g < 1 && f.af === 1 && f.bits === 16) { var sb2 = p.wav.b, a2 = p.wav.st, e2 = a2 + p.wav.len, gg = Math.max(0, p.g);   // [DN_LOUD_1205] 낮추기만(이득 ≤ 1) · 반올림 · 자르기 없음(넘칠 일 없음)
      for (var k2 = a2; k2 + 1 < e2; k2 += 2) { var sv = (sb2[k2] & 255) | ((sb2[k2 + 1] & 255) << 8); if (sv >= 32768) sv -= 65536; var nv = Math.round(sv * gg); if (nv < 0) nv += 65536; out[o++] = (nv & 255) > 127 ? (nv & 255) - 256 : (nv & 255); var hi = (nv >> 8) & 255; out[o++] = hi > 127 ? hi - 256 : hi; } }
    else if (p.wav) { var src = p.wav.b, a = p.wav.st, e = a + p.wav.len; for (var k = a; k < e; k++) out[o++] = src[k]; }
    else { var z = gapB(p.gap); for (var q = 0; q < z; q++) out[o++] = 0; } }
  return out; }
/* [DN_NAME_1201] 본체 — o = { key, pick, groom, bride, date, n, split, hasDate, readG?, readB? }(adminDnMake 가 넘긴다 · readG/readB = 스튜디오가 고친 읽는 법 · 녹음 글에만) */
function _dnMake_(code, o) { _gsr_();   // [DN_NAME_1201] 관리 화면 adminDnMake 만 부른다
  o = o || {}; var key = o.key === 'dn2' ? 'dn2' : 'dn', pick = String(o.pick || ''), c = _dnCfg_();
  if (!c.key) return { ok: false, error: '타입캐스트 열쇠가 없어요' };
  if (!c.voice) return { ok: false, error: '이름판 성우(DN_VOICE_ID)가 없어요' };
  var plan = c.body[pick] && c.body[pick][key]; if (!Array.isArray(plan) || !plan.length) return { ok: false, error: '안 ' + pick + ' 본문 소리가 아직 없어요' };
  var needName = key === 'dn', needDate = !!o.hasDate && (key === 'dn2' || !o.split), hasN = plan.indexOf('@name') > -1, hasD = plan.indexOf('@date') > -1;
  if (hasN !== needName || hasD !== needDate) return { ok: false, error: '안 ' + pick + ' 본문 순서가 맞지 않아요(' + (needName ? '이름 ' : '') + (needDate ? '날짜 ' : '') + '자리)' };
  var clean = function (x) { return String(x || '').replace(/[\u0000-\u001f\u007f<>|{}]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 20); };   // 쉼 표시 글꼴과 겹치는 글자는 이름에서 뺀다
  var g = clean(o.readG || o.groom), br = clean(o.readB || o.bride), dt = needDate ? _dnDateKo_(o.date) : '';
  if (needName && (!g || !br)) return { ok: false, error: '이름이 비었어요' };
  if (needDate && !dt) return { ok: false, error: '예식일을 읽지 못했어요' };
  /* 이름 토막 글 — mark: 한 번에(«군,» 뒤 쉼 표시) · split: 두 토막 + 무음 DN_SPLIT_GAP */
  var nameT = c.mode === 'split' ? ['신랑 ' + g + ' 군,', '신부 ' + br + ' 양은,'] : ['신랑 ' + g + ' 군,' + (c.mark ? c.mark : '') + ' 신부 ' + br + ' 양은,'];
  var sig = [c.voice, c.model, c.tempo, c.gap, c.lufs, c.lufsTol, c.mode, c.mark, c.splitGap, c.emo ? 'e' : '', key, pick, plan.join(','), needName ? nameT.join('/') : '', dt].join('|');
  var nm = '이름판 · ' + key + ' · ' + pick + ' · ' + _vcHash(sig) + '.wav';   // 파일 이름 머리 «이름판»(«연습 소리»로 시작하면 다음 날 지워짐) · 이름 원문은 이름에 안 남긴다
  var dir = _vcAiFolder(code), it = dir.getFilesByName(nm); if (it.hasNext()) { var f0 = it.next(); return { ok: true, id: f0.getId(), name: nm, cached: true }; }   // 같은 글 · 성우 · 빠르기 → 다시 안 만든다(글자 0)
  var parts = [], i, tok, w, bad, files = {};   // [DN_FMT_1205] bad = 꼴 · files = 본문 파일(먼저 읽음)
  /* [DN_FMT_1205 · DN_LOUD_1205 · 7-0 12/5] 본문 파일을 셈 · TTS 보다 먼저 읽어 꼴 · 음량을 본다 — 업체를 부르지 않았으니 셈하지 않는다(«실패해도 셈»은 업체를 부른 뒤만) */
  try {
    for (i = 0; i < plan.length; i++) { tok = String(plan[i] || ''); if (tok === '@name' || tok === '@date' || /^~\d+(\.\d+)?$/.test(tok) || files[tok]) continue;
      var bf; try { bf = DriveApp.getFileById(tok); } catch (e) { return { ok: false, error: '안 ' + pick + ' 본문 파일을 못 열었어요' }; }
      w = _dnWav_(bf.getBlob().getBytes()); if (!w) return { ok: false, error: '안 ' + pick + ' 본문 파일이 wav 가 아니에요' };
      bad = _dnFmtBad_(w); if (bad) return { ok: false, error: '안 ' + pick + ' 본문 파일 꼴이 PCM 16비트 모노가 아니에요(' + bad + ')' };
      var bl = _dnLufsOf_(bf, w); if (!isFinite(bl) || Math.round(bl * 10) / 10 < c.lufs - c.lufsTol) return { ok: false, error: '본문 소리가 너무 작아요(' + (isFinite(bl) ? bl.toFixed(1) + ' LUFS' : '소리 없음') + ' · 목표 ' + c.lufs + ' · 허용 ' + c.lufsTol + ' LU)' };
      files[tok] = { wav: w, L: bl, what: '본문' }; }
  } catch (e) { return { ok: false, error: String(e && e.message || e).slice(0, 100) }; }
  var lim = _dnDayTake_(code, c); if (lim) return { ok: false, error: lim, ecode: 'V1' };   // [DN_DAY_MAX_1205] 다시 안 만드는 판(위) · 본문이 틀린 판(위)은 셈하지 않는다
  try {
    var piece = function (text, what) { var x = _dnWav_(_dnTts_(c, text)); if (!x) throw new Error(what + ' 토막이 wav 가 아니에요');
      var bd = _dnFmtBad_(x); if (bd) throw new Error(what + ' 토막 꼴이 PCM 16비트 모노가 아니에요(' + bd + ')');
      var q = _dnPeak_(x); if (q > c.peakMax) throw new Error(what + ' 토막 소리가 너무 커요(꼭대기 ' + q.toFixed(2) + ' · 한도 ' + c.peakMax + ')');   // [DN_PEAK_1205] 이름 · 날짜 토막 꼭대기
      return { wav: x, L: _dnLufs_(x), what: what }; };
    for (i = 0; i < plan.length; i++) { tok = String(plan[i] || '');
      if (tok === '@name') { for (var k = 0; k < nameT.length; k++) { if (k) parts.push({ gap: c.splitGap }); parts.push(piece(nameT[k], '이름')); } parts.push({ gap: c.gap }); }
      else if (tok === '@date') parts.push(piece(dt, '날짜'));
      else if (/^~\d+(\.\d+)?$/.test(tok)) parts.push({ gap: Math.min(2, +tok.slice(1)) });
      else parts.push({ wav: files[tok].wav, L: files[tok].L, what: files[tok].what }); }
    /* ★[DN_LOUD_1205] 조각 음량 맞추기 — T = min(목표 DN_LUFS, 가장 작은 조각) · T(0.1 LU 로 반올림)가 목표 − DN_LUFS_TOL 보다 작으면 실패(키우지 않는다)
       · 조각마다 이득 10^((T − L)/20) ≤ 1 (0.01 LU 안이면 1 그대로 = 바이트 그대로) · 리미터 없음 */
    var T = c.lufs, lo = null; for (i = 0; i < parts.length; i++) if (parts[i].wav) { var Li = parts[i].L; if (!isFinite(Li)) return { ok: false, error: parts[i].what + ' 소리가 너무 작아요(소리 없음)' }; if (Li < T) { T = Li; lo = parts[i]; } }
    if (Math.round(T * 10) / 10 < c.lufs - c.lufsTol) return { ok: false, error: lo.what + ' 소리가 너무 작아요(' + T.toFixed(1) + ' LUFS · 목표 ' + c.lufs + ' · 허용 ' + c.lufsTol + ' LU)' };
    for (i = 0; i < parts.length; i++) if (parts[i].wav) { var d = T - parts[i].L; parts[i].g = d < -0.01 ? Math.pow(10, d / 20) : 1; }
    var bytes = _dnJoin_(parts), file = dir.createFile(Utilities.newBlob(bytes, 'audio/wav', nm));
    return { ok: true, id: file.getId(), name: nm };
  } catch (e) { return { ok: false, error: String(e && e.message || e).slice(0, 100) }; }
}
/* ★★[DN_CFG_SET_1205 7-0 · 4-1 검토] 이름판 설정 넣기 — 스크립트 속성이 50개를 넘어 편집기 화면에서 읽기 전용이라 손으로 못 넣는다.
   편집기에서 인자 없이 dnConfigSetMe 를 돌리면 이 스프레드시트(비공개)의 «설정 넣기» 탭(A 키 | B 값 | C 결과)을 읽어
   허용 키(DN_CFG_KEYS)만 스크립트 속성에 넣고, 값 칸은 허용 여부와 상관없이 바로 비운다(비밀값이 시트에 남지 않게 · 버전 기록은 남는다 — 시트 편집 권한 = 속성을 볼 수 있는 사람과 같은 범위일 때만 쓴다).
   값에 «지움»만 적으면 그 속성을 지운다. 로그 · 결과 칸 · 돌려주는 값에는 키 이름 · 있음/없음 · 길이만(값은 앞 몇 자도 안 싣는다).
   비밀값을 코드 · 함수 인자로 넘기지 않는다(B19_LOCK). 탭이 없으면 만들고 멈춘다. */
/* ★[DN_CFG_SET_1205 4-1 검토 12/5 10:41] TYPECAST_API_KEY 는 허용 목록에 넣지 않는다 — 목소리 만들기가 이미 쓰는 열쇠라 탭으로 잘못 덮거나 «지움» 하면 목소리 만들기 전체가 멈추고 시트 버전 기록에 열쇠가 남는다 · 이름판은 있는 열쇠를 그대로 쓴다(허용 키 14개 · 그 줄은 notAllowed · 값 칸은 비움) */
var DN_CFG_KEYS = ['DN_NAME', 'DN_VOICE_ID', 'DN_BODY', 'DN_MODEL', 'DN_TEMPO', 'DN_GAP', 'DN_LUFS', 'DN_PAUSE_MODE', 'DN_SPLIT_GAP', 'DN_PAUSE_MARK', 'DN_EMOTION', 'DN_DAY_MAX', 'DN_CODE_DAY_MAX', 'DN_PEAK_MAX', 'DN_LUFS_TOL'];
var DN_CFG_TAB = '설정 넣기';
function dnConfigSetMe() { _requireAdmin();   // [DN_CFG_SET_1205] 편집기 · 인자 없음
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(DN_CFG_TAB), p = PropertiesService.getScriptProperties();
  if (!sh) { sh = ss.insertSheet(DN_CFG_TAB); sh.getRange('A:B').setNumberFormat('@'); sh.getRange(1, 1, 1, 3).setValues([['키', '값', '결과']]); console.log('[DN_CFG_SET_1205] «' + DN_CFG_TAB + '» 탭을 만들었어요 · A 키 | B 값을 적고 다시 돌려 주세요'); return { ok: true, made: true, put: [], skip: [], state: _dnCfgState_() }; }
  sh.getRange('A:B').setNumberFormat('@');   // [DN_CFG_SET_1205 7-0 ②] 일반 텍스트 — 0.90 · 12-05 · = 로 시작하는 글을 시트가 숫자 · 날짜 · 수식으로 바꾸지 않게(손으로 만든 탭도 다음 줄부터)
  var last = sh.getLastRow(), put = [], skip = [], at = fmtKST(new Date());
  if (last >= 2) {
    var rows = sh.getRange(2, 1, last - 1, 2).getDisplayValues();   // [DN_CFG_SET_1205 7-0 ②] 적은 그대로(getValues 는 0.90 → 0.9 · 날짜 → Date)
    for (var i = 0; i < rows.length; i++) {
      var k = String(rows[i][0] == null ? '' : rows[i][0]).trim(), v = String(rows[i][1] == null ? '' : rows[i][1]).replace(/^\s+|\s+$/g, ''), row = i + 2, msg;
      if (!v) continue;   // 값이 빈 줄은 건드리지 않는다(지난 결과 그대로)
      if (DN_CFG_KEYS.indexOf(k) < 0) { msg = '허용 밖 키 · 안 넣음'; skip.push({ row: row, why: 'notAllowed' }); /* [DN_CFG_SET_1205 7-0 ①] 허용 밖 키는 이름도 안 싣는다(키 칸에 비밀값을 잘못 넣어도 안 샘) · 줄 번호만 */ }
      else if (v === '지움') { p.deleteProperty(k); msg = '지움'; put.push({ key: k, len: 0, del: true }); }
      else if (k === 'DN_BODY' && !_dnCfgJsonOk_(v)) { msg = 'JSON 이 아니라 안 넣음'; skip.push({ row: row, key: k, why: 'badJson' }); }
      else { p.setProperty(k, v); msg = '넣음 · 길이 ' + v.length; put.push({ key: k, len: v.length }); }
      sh.getRange(row, 2).clearContent(); sh.getRange(row, 3).setValue(msg + ' · ' + at);   // 값 칸은 어느 경우든 바로 비운다
      console.log('[DN_CFG_SET_1205] ' + (k && DN_CFG_KEYS.indexOf(k) > -1 ? k : '(허용 밖 키)') + ' — ' + msg);   // 값 · 허용 밖 키 이름은 로그에 안 남긴다
    }
  }
  return { ok: true, put: put, skip: skip, state: _dnCfgState_() };
}
function _dnCfgJsonOk_(v) { _gsr_(); try { var o = JSON.parse(v); return !!o && typeof o === 'object' && !Array.isArray(o); } catch (e) { return false; } }   // [DN_CFG_SET_1205]
function _dnCfgState_() { _gsr_();   // [DN_CFG_SET_1205] 허용 키마다 있음/없음 · 길이만
  var p = PropertiesService.getScriptProperties(), o = {}; DN_CFG_KEYS.forEach(function (k) { var v = p.getProperty(k); o[k] = v ? { has: true, len: String(v).length } : { has: false, len: 0 }; }); return o; }

/* ★★[FIT_1205 2026-12-05 J-1205-06 · 대표님 «전부 진행시켜»(COO 18:17) · 0-S 명세 · 3-0 나눔(화면 3-10 · 서버 7-0)] «우리 예식 맞추기» — 결제 뒤 첫 열림 네 질문의 저장 · 내려주기.
   - 스위치 FIT_ON 은 꺼진 채 들어간다(대표님 시안 확인 뒤 켬) · 꺼져 있으면 getMyState 에 fit 이 없고 saveFit 은 거절(S3) — 지금 동작 한 글자도 안 바뀐다
   - 저장 자리(새 시트 칸 없음 · 제작_meta 안 fit 열쇠 하나 + 이미 있는 초안 칸):
       1 진행 방식 mc  '없음' | '지인 사회자'(J-1205-03 ME_MC 두 말) → fit.mc · 식순 초안(_v3)이 이미 있으면 그 꼭대기 rd.mc 에도(관리 화면 admMcLabel · 엔진이 읽는 칸)
         ★초안이 없으면 만들지 않는다 — 빌더는 «초안은 있는데 _v3 가 아님»을 «예전 식순 초안은 이어지지 않아요»로 읽는다(order-preview 2875)
       2 꼭 넣을 순서 order  FIT_ORDER 중 고른 것 → fit.order(빌더가 새 식순을 열 때 S.on 기본값으로 받음 · 3-9) · S.on 을 서버가 바로 쓰지 않는다(축사 · 축가 둘 중 하나 · 담기 상한 같은 빌더 규칙)
       3 화면 참석 digital  'Y' | 'N' → 청첩장 초안 digitalOn(7-8 DIGITAL_ON_SET_1205 의 열쇠 그대로) · 스위치가 켜지면 'Y' 켬 · 'N' 끔이 method 와 상관없이(_invCouplesFields FIT_DIGITAL_1205)
       4 청첩장 invite  online | offline | both | self | none → 청첩장 초안 method(종이 디자인 · QR 은 청첩장 단계에서)
   - 보낸 열쇠만 쓴다 — 빠진 질문(«나중에 정할게요»)은 지금 값 그대로 · skip:true(«나중에 할게요»)는 아무것도 안 쓰고 firstOpenAt 만
   - fit = { firstOpenAt, changedAt, set:{ mc|order|digital|invite: 시각 }, mc?, order? } · 시각은 fmtKST · 누가 바꿨는지는 모른다(로그인 하나)
   - 첫 열림을 띄우는 때(show) = 스위치 켜짐 · 진행단계가 제작 단계(입금완료 · 제작중) · firstOpenAt 없음 · 계약서 서명이 FIT_FROM 이후(지금 계약 고객은 요약 카드만)
   - D-14(lockFrom) 는 화면이 «바꾸기»를 숨기는 날짜만 준다 · 서버 잠금은 넣지 않는다(명세 3 · 관리자는 계속 바꿈)
   - 가격 · 계약에 닿지 않는다 · 예식 확인서는 실제로 바뀐 칸이 있을 때만 풀린다(다른 저장과 같은 규칙) */
var FIT_ON = false;   /* [FIT_ON] 켜기는 대표님 시안 확인 뒤 — 켤 때 FIT_FROM 에 그 시각을 함께 넣는다 */
var FIT_FROM = '';    /* 'YYYY-MM-DD HH:mm' — 이 시각 전에 계약서에 서명한 고객 = 지금 계약 고객(첫 열림 없이 요약 카드만) · 비어 있으면 아무에게도 띄우지 않는다 */
var FIT_MC = ['없음', '지인 사회자'];
var FIT_ORDER = ['declare', 'candle', 'song', 'free', 'letter'];   // 성혼선언 · 화촉 점화 · 축가 · 축사 · 부모님께 드리는 편지(이름은 빌더 S.on 과 맞춘다 · 3-9)
var FIT_INVITE = ['online', 'offline', 'both', 'self', 'none'];
var FIT_CAP = 30;     // 한 고객 6시간 저장 횟수(밖에서 누를 수 있는 동작 · B19)
var FIT_LOCK_DAYS = 14;

function _fitClean(src) { _gsr_();   // [FIT_1205] 받은 답 거르기 — 정해진 말 밖은 버린다(빠진 것으로 본다)
  src = (src && typeof src === 'object') ? src : {};
  var o = {};
  if (FIT_MC.indexOf(String(src.mc)) !== -1) o.mc = String(src.mc);
  if (Object.prototype.toString.call(src.order) === '[object Array]') {
    var seen = {}, ord = [];
    src.order.forEach(function (k) { k = String(k); if (FIT_ORDER.indexOf(k) !== -1 && !seen[k]) { seen[k] = 1; ord.push(k); } });
    o.order = ord;   // 빈 배열 = «하나도 안 넣음»으로 고른 것
  }
  if (src.digital === 'Y' || src.digital === 'N') o.digital = src.digital;
  if (FIT_INVITE.indexOf(String(src.invite)) !== -1) o.invite = String(src.invite);
  return o;
}
function _fitMemoDigital_(code) { _gsr_();   // [FIT_1205] 신청서 «디지털 참석»(예약 시트 디지털참석 칸) — 3번 설명 두 갈래 · 'Y' 희망함 · 'N' 희망하지 않음 · '' 모름
  try { var cr = findRowByPersonalCode(String(code || '').trim()); var v = cr ? String(cr.get('디지털참석') || '').trim() : ''; return v === '희망하지 않음' ? 'N' : (v === '희망함' ? 'Y' : ''); } catch (e) { return ''; }
}
function _fitLockFrom(wedYmd) { _gsr_();   // [FIT_1205] 예식 2주 전 날짜(YYYY-MM-DD) · 예식일을 모르면 ''
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(wedYmd || ''));
  if (!m) return '';
  var t = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]) - FIT_LOCK_DAYS * 86400000);
  return t.getUTCFullYear() + '-' + ('0' + (t.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + t.getUTCDate()).slice(-2);
}
function _fitView(r, d, code) { _gsr_();   // [FIT_1205] getMyState · saveFit 응답이 같은 모양을 쓴다
  d = d || {};
  var f = (d.fit && typeof d.fit === 'object') ? d.fit : {}, rd = d.ritualDraft || {}, inv = d.invitationDraft || {};
  var stage = String(r.get('현재단계') || '').trim();
  var signed = ''; try { signed = String(((_parseJsonSafe(r.get('동의기록')) || {}).계약 || {}).signedAt || '').trim(); } catch (e) {}
  var b = d.base || {}, wed = _ymdOf(r.get('예식일')) || String(b.weddingDate || '');
  var mc = (FIT_MC.indexOf(String(rd.mc)) !== -1) ? String(rd.mc) : (FIT_MC.indexOf(String(f.mc)) !== -1 ? String(f.mc) : '');
  return {
    show: !!(PRODUCTION_STAGES.indexOf(stage) !== -1 && !f.firstOpenAt && FIT_FROM && signed && signed >= FIT_FROM),
    firstOpenAt: String(f.firstOpenAt || ''),
    changedAt: String(f.changedAt || ''),
    set: (f.set && typeof f.set === 'object') ? f.set : {},
    now: {
      mc: mc,
      order: (Object.prototype.toString.call(f.order) === '[object Array]') ? f.order : null,
      digital: (inv.digitalOn === 'Y' || inv.digitalOn === 'N') ? inv.digitalOn : '',
      invite: (FIT_INVITE.indexOf(String(inv.method)) !== -1) ? String(inv.method) : ''
    },
    memoDigital: _fitMemoDigital_(code),
    lockFrom: _fitLockFrom(wed)
  };
}
function buildFitState(r) { _gsr_();   // [FIT_1205] getMyState d.fit — 스위치가 꺼져 있거나 제작 단계 전이면 null(화면이 아무것도 안 그림)
  if (!FIT_ON || !r) return null;
  if (PRODUCTION_STAGES.indexOf(String(r.get('현재단계') || '').trim()) === -1) return null;
  try { return _fitView(r, _prodLoad(r), String(r.get('개인코드') || '').trim()); } catch (e) { return null; }
}
function handleSaveFit(body) { _gsr_();   // [FIT_1205] 동작 saveFit { token, fit:{mc?,order?,digital?,invite?}, skip? }
  if (!FIT_ON) return { ok: false, ecode: 'S3', error: '아직 준비 중이에요', _why: '[SWITCH_OFF] FIT_ON' };   // [ERR_SWITCH_OFF_QUIET] 스위치 꺼짐은 오류기록 한 줄만 · 관리자 메일 없음
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  var cc = CacheService.getScriptCache(), ck = 'fitN_' + code + '_' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd'), cn = Number(cc.get(ck)) || 0;
  if (cn >= FIT_CAP) return { ok: false, ecode: 'S0', error: '잠시 뒤 다시 눌러 주세요' };
  cc.put(ck, String(cn + 1), 21600);
  var skip = !!(body && body.skip === true), a = skip ? {} : _fitClean(body && body.fit);
  var _nq = [];
  var lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (e) { try { lockBusySignal(); } catch (_e) {} return { ok: false, error: '잠시 후 다시 시도해 주세요.' }; }
  try {
    var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet);
    var cust = findCustomerByCode(code);
    if (!cust) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
    if (PRODUCTION_STAGES.indexOf(String(cust.get('현재단계') || '').trim()) === -1) return { ok: false, error: '아직 제작 단계가 아닙니다.' };
    var _cm = _prodColsMissingError(colOf, code, _nq); if (_cm) return _cm;
    var needI = (a.digital !== undefined || a.invite !== undefined);
    var _dl = _prodDraftLoadSafe(cust, code, _nq, a.mc !== undefined ? 'ritual' : (needI ? 'invitation' : '')); if (!_dl.ok) return _dl.res;   // 손상 칸 위에 쓰지 않는다
    if (needI && a.mc !== undefined) { var _dl2 = _prodDraftLoadSafe(cust, code, _nq, 'invitation'); if (!_dl2.ok) return _dl2.res; }
    var d = _dl.d, now = fmtKST(new Date());
    var f = (d.fit && typeof d.fit === 'object') ? d.fit : {}; f.set = (f.set && typeof f.set === 'object') ? f.set : {};
    var rev0 = _prodStateRev(d), touchR = false, touchI = false;
    if (a.mc !== undefined) {
      f.mc = a.mc; f.set.mc = now;
      var rd = d.ritualDraft;
      if (rd && rd._v === 3 && rd.S && rd.mc !== a.mc) { rd.mc = a.mc; touchR = true; }   // 초안이 있을 때만 · 없으면 만들지 않는다(위 주석)
    }
    if (a.order !== undefined) { f.order = a.order; f.set.order = now; }
    if (needI) {
      d.invitationDraft = d.invitationDraft || {};
      if (a.digital !== undefined) { if (d.invitationDraft.digitalOn !== a.digital) { d.invitationDraft.digitalOn = a.digital; touchI = true; } f.set.digital = now; }
      if (a.invite !== undefined) { if (d.invitationDraft.method !== a.invite) { d.invitationDraft.method = a.invite; touchI = true; } f.set.invite = now; }
    }
    if (!f.firstOpenAt) f.firstOpenAt = now;
    if (!skip) f.changedAt = now;
    d.fit = f;
    if (touchR || touchI) { if (_prodStateRev(d) !== rev0) _prodConfirmVoid(d); }   // 실제로 바뀐 칸이 있을 때만 확인서를 푼다
    var upd = {}, opts = { cust: cust };
    if (touchR) { opts.track = 'ritual'; var e1 = _prodSizeError(d, opts); if (e1) return { ok: false, error: e1 }; _prodStoreCols(d, upd, { track: 'ritual', cust: cust }); }
    if (touchI) { var e2 = _prodSizeError(d, { track: 'invitation', cust: cust }); if (e2) return { ok: false, error: e2 }; _prodStoreCols(d, upd, { track: 'invitation', cust: cust }); }
    if (!touchR && !touchI) { var e3 = _prodSizeError(d, { cust: cust }); if (e3) return { ok: false, error: e3 }; _prodStoreCols(d, upd, { cust: cust }); }   // 메타만(fit)
    touchCustomer(sheet, colOf, cust.num, upd);
    if (touchI) { var eid = d.eventId || String(cust.get('eventId') || '').trim(); if (eid && typeof _ltBustCouple === 'function') _ltBustCouple(eid); }   // 하객 쪽 라이브 판정 캐시
    try { _recordHandler(code, '우리 예식 맞추기 ' + (skip ? '나중에' : '저장') + ' · ' + Object.keys(a).join(',')); } catch (e) {}
    return { ok: true, fit: _fitView(cust, d, code) };
  } finally { try { lock.releaseLock(); } catch (e) {} _nq.forEach(function (fn) { try { fn(); } catch (e) {} }); }
}

/* ★★[MC_FRIEND_1205 2026-12-05 J-1205-03 · 7-0 · 값은 3-9 확정] 지인 사회자 — 관리 할 일 · 대본 링크 · 30일 정리
   rd.mc(식순 초안 맨 위 칸) 값은 이 상수 하나만 본다: '없음' / '지인 사회자' / 열쇠 없음(안내 목소리). S.mc 는 빌더 복원용이라 읽지 않는다.
   관리 할 일(admin adminHome) · 관리 상세(adminDetail → d.mc) · 대본 링크(handleMcScriptLink) · 보기 입구(handleMcScriptView)가 모두 _mcFriendOf_ 를 읽는다 —
   값 이름이 바뀌면 MC_FRIEND_VALUES 한 줄만 바꾼다. 사회자 이름 = S.mcName(20자 · 선택). */
var MC_FRIEND_VALUES = ['지인 사회자'];
var MC_SCRIPT_DAYS = 30;        // 대본 링크가 닫히는 날 = 예식일 + 30일(그날부터 닫힘) · 같은 날 사회자 이름 · «확인했음» 기록을 지운다(70_journey _pgMc_)
var MC_LINK_CAP = 20;           // 부부 한 쌍 · 링크 받기 상한(CacheService 6시간 = 실제로 «6시간마다 20번»)
var MC_VIEW_CAP = 60;           // 링크 하나 · 보기 상한(6시간)
var MC_VIEW_BAD_CAP = 200;      // 맞지 않는 링크 · 한 시간 상한(시트를 읽는 길이라 막는다)
function _mcFriendOf_(rd) { _gsr_();   // [MC_FRIEND_1205] 지인 사회자를 골랐나 — 읽는 곳은 여기 하나
  return !!rd && typeof rd === 'object' && MC_FRIEND_VALUES.indexOf(String(rd.mc == null ? '' : rd.mc).trim()) > -1;
}
function _mcNameOf_(rd) { _gsr_();   // [MC_FRIEND_1205] 사회자 이름(선택) — 빈 글이면 ''
  var S = (rd && rd.S && typeof rd.S === 'object') ? rd.S : {};
  return String(S.mcName == null ? '' : S.mcName).replace(/\s+/g, ' ').trim().slice(0, 20);
}
function _mcWedOf_(row, d) { _gsr_();   // [MC_FRIEND_1205] 예식일 — 시트 «예식일» 먼저 · 없으면 초안 base(PREP_MISS 와 같은 차례)
  var w = _ymdOf(row && row.get ? row.get('예식일') : '');
  if (w) return w;
  try { return _ymdOf((((d || _prodLoad(row)) || {}).base || {}).weddingDate); } catch (e) { return ''; }
}
function _mcClosesAt_(wed) { _gsr_();   // [MC_FRIEND_1205] 'YYYY-MM-DD' 예식일 + MC_SCRIPT_DAYS
  var m = String(wed || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) return '';
  var t = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]) + MC_SCRIPT_DAYS * 86400000);
  return t.getUTCFullYear() + '-' + ('0' + (t.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + t.getUTCDate()).slice(-2);
}
function _mcSig_(code, closesAt) {   // [MC_FRIEND_1205] 비밀값 서명 · 서버 코드 안에서만(이름 끝 _) — 코드는 주소에 싣지 않는다
  var raw = Utilities.computeHmacSha256Signature('mcscript:' + code + ':' + closesAt, getSecret_());
  return Utilities.base64EncodeWebSafe(raw).replace(/=+$/, '').slice(0, 24);
}
function _mcToken_(code, closesAt) { return String(closesAt).replace(/-/g, '') + '.' + _mcSig_(code, closesAt); }   // [MC_FRIEND_1205] 같은 부부 · 같은 예식일 = 같은 주소
function _mcAckOk_(ack, wed) { _gsr_();   // [MC_FRIEND_1205] «확인했음»(MCACK_ = 확인한 날짜 하나)이 이번 예식 창(D-7 ~ 예식일)의 것인가 — 예식일이 미뤄지면 다시 뜬다
  var a = _ymdOf(ack), dd = (a && wed) ? _dayDiff(wed, a) : null;
  return dd != null && dd >= 0 && dd <= 7;
}
function _mcCapHit_(key, cap, ttl) { _gsr_();   // [MC_FRIEND_1205] 횟수 상한 — 넘었으면 true(이번 것은 세지 않음)
  var cc = CacheService.getScriptCache(), n = Number(cc.get(key)) || 0;
  if (n >= cap) return true;
  cc.put(key, String(n + 1), ttl || 21600); return false;
}
/* [MC_FRIEND_1205 · 7-0 12/5 · 3-9 실측 61개 − 2] 공개 보기 입구가 돌려주는 식순 초안 S 열쇠 — 대본 짜는 함수(빌더와 같은 브라우저 엔진)가 읽는 것만 · 공개 링크라 최소로
   up(올린 녹음 파일 표시) · mk(녹음 상태)는 처음부터 뺀다 · S 를 통째로 주지 않는다 · 목록이 바뀌면 3-9 함수 빼기 PR 이 알려 준다 */
var MC_SCRIPT_S_KEYS = ['bless', 'blessN', 'blessProxy', 'candleWho', 'course', 'ctSplit', 'declBless', 'declHow', 'declPick', 'declRef', 'declTitle', 'declare', 'declareWho', 'digital', 'entry', 'entryScene', 'entryVoice', 'extra', 'exv', 'flash', 'freeLen', 'freeWhat', 'growth', 'growthLink', 'guestVoice', 'letter', 'letterText', 'mClose', 'mPeak', 'meal', 'midLen', 'mkc', 'mood', 'narEx', 'off', 'on', 'ord', 'pvVoice', 'ring', 'ringwarm', 'song', 'tableN', 'toast', 'touched', 'tribHug', 'tribute', 'tributeSay', 'tributeText', 'tune', 'tx', 'txLn', 'valley', 'vow', 'vowHow', 'vowText', 'welcome', 'welcomeKind', 'welcomeText', 'wine'];
function _mcPickS_(rd) { _gsr_();   // [MC_FRIEND_1205] 허용 목록 열쇠만 새 그릇에 옮긴다
  var S = (rd && rd.S && typeof rd.S === 'object' && !Array.isArray(rd.S)) ? rd.S : {}, out = {};
  MC_SCRIPT_S_KEYS.forEach(function (k) { if (Object.prototype.hasOwnProperty.call(S, k) && S[k] !== undefined) out[k] = S[k]; });
  return out;
}
/* 부부 → 대본 링크 받기(로그인 토큰 · 그 부부 것만 · 읽기만) — {ok, url, closesAt} · 지인 사회자가 아니면 거절 */
function handleMcScriptLink(body) { _gsr_();   // [MC_FRIEND_1205]
  var s = resolveSession(String((body && body.token) || '').trim());
  if (!s.ok) return { ok: false, reason: s.reason, error: _sessionMsg(s.reason) };
  var code = String(s.row.get('개인코드') || '').trim().toUpperCase();
  if (!code) return { ok: false, error: '고객 정보를 찾을 수 없습니다.' };
  if (_mcCapHit_('mcL_' + code + '_' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMdd'), MC_LINK_CAP)) return { ok: false, ecode: 'L1', error: '잠시 뒤 다시 눌러 주세요' };
  if (STAGE_EXCEPTIONS.indexOf(String(s.row.get('현재단계') || '').trim()) > -1) return { ok: false, ecode: 'L0', error: '대본 링크를 열 수 없는 예약이에요' };
  var d = _prodLoad(s.row) || {}, rd = d.ritualDraft;
  if (!_mcFriendOf_(rd)) return { ok: false, ecode: 'L0', error: '지인 사회자를 고른 식순에서 열 수 있어요' };
  var wed = _mcWedOf_(s.row, d), closesAt = _mcClosesAt_(wed);
  if (!closesAt) return { ok: false, ecode: 'L0', error: '예식 날짜가 정해지면 열 수 있어요' };
  if (_kstYmd(new Date()) >= closesAt) return { ok: false, ecode: 'L0', error: '링크가 닫혔어요' };   // closesAt = 닫히는 날(그날부터 닫힘 · 이름도 그날 지움)
  return { ok: true, url: 'https://www.momentedit.kr/mc-script.html?t=' + _mcToken_(code, closesAt), closesAt: closesAt };
}
/* 사회자 → 대본 보기(로그인 없음 · 서명 확인 · 읽기만) — 닫힌 날 지나면 «링크가 닫혔어요» 한 줄 */
function handleMcScriptView(body) { _gsr_();   // [MC_FRIEND_1205]
  var t = String((body && body.t) || '').trim(), m = t.match(/^(\d{4})(\d{2})(\d{2})\.([A-Za-z0-9_-]{24})$/);
  var bad = function () { _mcCapHit_('mcVbad_' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMddHH'), MC_VIEW_BAD_CAP, 3600); return { ok: false, ecode: 'G0', error: '링크를 열 수 없어요 · 받은 주소를 다시 확인해 주세요' }; };
  if (Number(CacheService.getScriptCache().get('mcVbad_' + Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyyMMddHH'))) >= MC_VIEW_BAD_CAP) return { ok: false, ecode: 'G1', error: '잠시 뒤 다시 열어 주세요' };
  if (!m) return bad();
  var closesAt = m[1] + '-' + m[2] + '-' + m[3], sig = m[4];
  if (_kstYmd(new Date()) >= closesAt) return { ok: false, closed: true, ecode: 'G0', error: '링크가 닫혔어요' };   // 시트를 읽기 전에 닫는다 · 닫히는 날 당일부터
  if (_mcCapHit_('mcV_' + sig, MC_VIEW_CAP)) return { ok: false, ecode: 'G1', error: '잠시 뒤 다시 열어 주세요' };
  var sheet = getCustomersSheet(), colOf = buildHeaderIndex(sheet), last = sheet.getLastRow();
  if (last < P.DATA_START_ROW) return bad();
  var vals = sheet.getRange(P.DATA_START_ROW, 1, last - P.DATA_START_ROW + 1, sheet.getLastColumn()).getValues();
  for (var i = 0; i < vals.length; i++) {
    var r = rowFromValues(colOf, vals[i], P.DATA_START_ROW + i);
    var code = String(r.get('개인코드') || '').trim().toUpperCase(); if (!code) continue;
    var w0 = _ymdOf(r.get('예식일')); if (w0 && _mcClosesAt_(w0) !== closesAt) continue;   // 예식일이 다른 줄은 서명을 셈하지 않는다
    var d = null; if (!w0) { try { d = _prodLoad(r) || {}; } catch (e) { continue; } if (_mcClosesAt_(_mcWedOf_(r, d)) !== closesAt) continue; }
    if (_mcSig_(code, closesAt) !== sig) continue;
    if (STAGE_EXCEPTIONS.indexOf(String(r.get('현재단계') || '').trim()) > -1) return { ok: false, closed: true, ecode: 'G0', error: '링크가 닫혔어요' };
    d = d || _prodLoad(r) || {}; var rd = d.ritualDraft;
    if (!_mcFriendOf_(rd)) return { ok: false, closed: true, ecode: 'G0', error: '링크가 닫혔어요' };   // 지인 사회자를 뺀 식순
    var nm = function (v) { return String(v == null ? '' : v).trim(); };
    return { ok: true, cust: { groom: nm(r.get('신랑이름')), bride: nm(r.get('신부이름')), weddingDate: _mcWedOf_(r, d) }, mcName: _mcNameOf_(rd), closesAt: closesAt, S: _mcPickS_(rd) };   // [MC_FRIEND_1205] 대본은 화면이 엔진으로 짠다(7-0 · 3-9)
  }
  return bad();
}
/* 관리 «사회 대본 전달 확인» — MCACK_<코드> = 확인한 날짜 하나(이름 · 연락처 없음) · 지인 사회자 · D-7 ~ 예식 전날에만 받는다 */
function adminMcAck(code) { _requireAdmin();   // [MC_FRIEND_1205]
  code = String(code || '').trim().toUpperCase();
  var cust = code ? findCustomerByCode(code) : null;
  if (!cust) return { ok: false, error: '고객을 찾을 수 없습니다.' };
  var d = _prodLoad(cust) || {}, wed = _mcWedOf_(cust, d), today = _kstYmd(new Date()), dd = wed ? _dayDiff(wed, today) : null;
  if (!_mcFriendOf_(d.ritualDraft)) return { ok: false, error: '지인 사회자를 고른 식순이 아니에요' };
  if (dd == null || dd < 1 || dd > 7) return { ok: false, error: '예식 7일 전부터 전날까지 확인할 수 있어요' };
  PropertiesService.getScriptProperties().setProperty('MCACK_' + code, today);
  try { if (typeof _recordHandler === 'function') _recordHandler(code, '사회 대본 전달 확인'); } catch (e) {}
  return { ok: true, ack: today };
}
