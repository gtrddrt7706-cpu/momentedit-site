#!/usr/bin/env node
/* ★[FNS_FULL 2026-09-05] deploy-marks.json 에 «파일별 최상위 함수 전체 목록»을 채운다.
 *
 * 왜 필요했나 — 실측(2026-09-05):
 *   점검이 파일마다 «센티넬 함수 1개 + 표식 몇 개»만 보다 보니, 그 지점보다 아래는 안 봤다.
 *   90_test-utils 는 343줄 중 19줄(6%)까지만, 40_signup 7%, 50_auth-handlers 8%, 10_customers-setup 9%.
 *   → 붙여넣다 뒷부분이 잘려도 「누락 0건」이 나왔다. 사용자가 물은 «누락 없는지»의 사각지대가 여기였다.
 *
 * 무엇을 하나 — 각 .gs 의 `^function 이름(` 을 전부 모아 fns 에 넣는다.
 *   GAS 쪽 deployCheck 가 이름마다 typeof 로 확인하니, 파일 «어느 줄이 잘려도» 그 아래 함수가 사라져 잡힌다.
 *   ★목록은 사이트(deploy-marks.json)에 있으므로 99_deployCheck.gs 를 다시 붙여넣을 필요는 없다.
 *
 * 쓰는 법
 *
 * ★[FNS_MORE 2026-09-05 사용자 "이 테스트의 완성도를 체크해 빈틈과 …"]
 *   함수만 보던 것을 넷으로 넓혔다 — 함수·최상위 var·트리거·시트 컬럼.
 *   ★못 싣는 것도 적어 둔다(빈칸을 «통과»로 읽지 않게):
 *     · consultation-booking 의 const 5개(CONFIG·SYS·HEADERS·ST·LOCKED_STATES)
 *       — const 는 전역 속성이 아니라 렉시컬 바인딩이라, 시뮬레이터(node vm)가 파일을 따로 올리는 순간
 *         파일 밖에서 안 보인다(실측). 진짜 GAS 에서는 보일 수 있지만 «여기서 확인할 수 없는 검사»는
 *         넣지 않는다 — 틀리면 있지도 않은 누락을 쫓게 만든다. 그 파일은 함수 130개로 덮인다.
 *     · (2026-09-25) 옛 별도 GAS 프로젝트(Letter System)는 본 프로젝트 87_letter 로 합쳐 이제 점검 안이다.
 *
 *   node scripts/gen-deploy-fns.mjs          → deploy-marks.json 갱신
 *   node scripts/gen-deploy-fns.mjs --check  → 낡았으면 종료코드 1 (감사·CI 용)
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const SRC = {};
for (const f of fs.readdirSync(path.join(ROOT, 'automation/platform')))
  if (f.endsWith('.gs')) SRC[f.replace(/\.gs$/, '')] = 'automation/platform/' + f;
SRC['admin'] = 'automation/admin/admin.gs';
SRC['consultation-booking'] = 'automation/consultation/consultation-booking.gs';

/* 99_deployCheck 자신은 뺀다 — 점검 도구라 «올렸는지»의 대상이 아니고,
   이 파일이 돌고 있다는 사실 자체가 존재 증명이다. */
delete SRC['99_deployCheck'];

const fns = {};
for (const [name, rel] of Object.entries(SRC)) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const list = [...src.matchAll(/^function\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/gm)].map(m => m[1]);
  if (list.length) fns[name] = list;
}

/* ── 최상위 var — GAS·vm 모두 전역 속성이 된다(그래서 확인도 되고 시뮬레이션도 된다).
   CUSTOMER_HEADERS·STAGE_FLOW·PRICING·NOTIFY_EVENTS 같은 표가 여기 있다. */
const vars = {};
for (const [name, rel] of Object.entries(SRC)) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const list = [...src.matchAll(/^var\s+([A-Za-z_$][A-Za-z0-9_$]*)/gm)].map((m) => m[1]);
  if (list.length) vars[name] = list;
}

/* ── 트리거 — 코드를 붙이고 재배포해도 «예약 실행»은 안 걸린다. setupAllTriggers 를 사람이 돌려야 한다.
   그 사실을 점검이 안 봐서, 새 일일 작업이 영영 안 도는데 「누락 0건」이 나올 수 있었다. */
const jSrc = fs.readFileSync(path.join(ROOT, 'automation/platform/70_journey.gs'), 'utf8');
const planM = jSrc.match(/function setupAllTriggers\s*\(\)\s*\{\s*(?:_requireAdmin\(\);\s*)?var plan = \[([\s\S]*?)\];/);
if (!planM) { console.error('★setupAllTriggers 의 plan 배열을 못 찾았습니다 — 파싱이 깨졌습니다'); process.exit(2); }
const triggers = [...planM[1].matchAll(/fn:\s*'([^']+)'/g)].map((m) => m[1]);
if (triggers.length < 10) { console.error('★트리거가 ' + triggers.length + '개 — 파싱이 깨졌습니다'); process.exit(2); }

/* ── 시트 컬럼 — 헤더가 없으면 writeCell 이 조용히 건너뛰어 저장이 통째로 사라진다(화면엔 「저장됐어요」).
   ★리터럴을 베끼지 않는다. 진짜 add*Columns 를 «빈 시트»에 대고 실행해 무엇을 만들려 하는지 받아 적는다.
   베껴 두면 원본이 늘 때 조용히 어긋난다 — 이 저장소가 반복해 밟은 함정이다. */
const { loadGas } = await import('./audit/gas-lint.mjs');
const { sandbox: G, errors: gErr } = loadGas();
if (gErr.length) { console.error('★GAS 로드 실패 — ' + gErr[0].file + ': ' + gErr[0].message); process.exit(2); }
const ADDERS = ['addBalanceColumns', 'addProdTrackColumns', 'addGuideTokenColumn',
  'addGuestPhotoColumns', 'addResultSelectionColumns'];
const columns = [];
// [B19_LOCK 2026-10-09] add*Columns 는 편집기(소유자) 도구라 이제 _requireAdmin 으로 잠겨 있다 — 흉내에서는 소유자로 들어간다
G._AUTHED = true;
for (const fn of ADDERS) {
  if (typeof G[fn] !== 'function') { console.error('★' + fn + ' 이 없습니다 — 이름이 바뀌었습니다'); process.exit(2); }
  const got = [];
  let width = 0;
  G.getCustomersSheet = () => ({
    getLastRow: () => 1,
    getLastColumn: () => width,
    getRange: (r, c) => ({
      getValues: () => [got.slice()],
      setValue: (v) => { got[c - 1] = String(v); width = Math.max(width, c); },
    }),
  });
  try { G[fn](); } catch (e) { console.error('★' + fn + ' 실행 실패: ' + e.message); process.exit(2); }
  const made = got.filter(Boolean);
  if (!made.length) { console.error('★' + fn + ' 이 컬럼을 하나도 안 만들었습니다 — 흉내가 틀렸습니다'); process.exit(2); }
  columns.push({ fn, file: fn === 'addBalanceColumns' ? '70_journey' : '80_production', need: made });
}

/* ── GAS 안 HTML 4벌 — 종전엔 Admin.html 을 「화면 틀이라 코드로 확인 불가」로 비워 두었고,
   상담 화면 셋(ScreenA·B·C)은 아예 언급조차 없었다. 넷을 합쳐 361KB 가 통째로 점검 밖이었다.
   사실은 볼 수 있다 — 넷 다 HtmlService.createTemplateFromFile 로 읽히므로 getRawContent() 로 본문이 잡힌다.
   ★GAS 파일 이름(확장자 없음)으로 적는다 — createTemplateFromFile 이 그 이름을 쓴다. */
const HTMLS = [   // [ADMIN_BACKUP_RETIRE 2026-10-08] GAS 예비 관리 화면(Admin.html) 은퇴 — 넷이 셋이 됐다(Admin 은 serveAdmin 이 안내 한 장만 보인다)
  ['ScreenA_apply', 'automation/consultation/ScreenA_apply.html'],
  ['ScreenB_schedule', 'automation/consultation/ScreenB_schedule.html'],
  ['ScreenC_change', 'automation/consultation/ScreenC_change.html'],
];
const html = HTMLS.map(([name, rel]) => {
  const raw = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const marks = [...new Set([...raw.matchAll(/\[([A-Z][A-Z0-9_]{3,})\]/g)].map((m) => m[1]))];
  if (!marks.length) {
    console.error('★' + name + ' 에 표식이 하나도 없습니다 — 붙었는지 확인할 근거가 없습니다.');
    console.error('  그 파일 맨 위에 <!-- [이름] 설명 --> 한 줄을 넣고 다시 실행하세요.');
    process.exit(2);
  }
  return { file: name, marks, bytes: raw.length };
});
const htmlMarks = html.reduce((a, h) => a.concat(h.marks), []);

/* ── 스크립트 속성 — «비어 있어도 코드는 멀쩡해 보이고 기능만 조용히 안 도는» 자리.
   ★분류는 코드에서 기계적으로 못 뽑는다(무엇이 «필수»인지는 그 기능을 쓰느냐에 달렸다).
     그래서 표로 적되, «표에 없는 키가 생기면 게이트가 막는다» — 그래야 조용히 늘지 않는다.
   ★값은 절대 싣지 않는다. GAS 쪽도 «있음/없음»만 본다(비밀이 로그로 새지 않게).
   갈래
     state  코드가 스스로 쓴다 — 사람이 넣는 설정이 아니다(판정 대상 아님)
     switch 기능 스위치 — 비어 있음 = 그 기능 꺼짐(정상)
     tuning 기본값이 있다 — 비어 있어도 돈다(참고만)
     needs  어떤 스위치가 켜지면 반드시 있어야 한다 → 없으면 누락
     option 없어도 무해 — 그 곁가지 기능만 조용해진다(참고만)
     guard  공유 열쇠 — 비면 «조용해지는» 것이 아니라 키 없이 받는 입구가 된다 → ★ 줄로 알린다(누락은 아님) [SECRET_GUARD_KIND] */
const PROPS = {
  /* state */
  AIH_REMIND_AT: ['state'], AIH_REMIND_CNT: ['state'], AI_HANDOFF_NIGHT_PENDING: ['state'],
  AI_LAST_HANDOFF_ALERT: ['state'], AI_MONTH_BUDGET_KRW: ['state'], LOCK_BUSY_MAILED: ['state'],
  LOCK_BUSY_N: ['state'], NOTIFY_HOLD: ['state'], SOLAPI_BAL_CHK_AT: ['state'],
  TRIG_UID_OK: ['state'], TRIG_PROBE: ['state'], TRIG_PROBE_X: ['state'], TRIG_UID_MISS: ['state'],   // [TRIG_PROBE_SLOT] 예약 실행 모양 · 그 밖의 모양
  TEST_WED_PREV: ['state'],   // [TEST_WED_1204] 시험 고객 예식일 바꾸기 전 값(되돌리면 지움)
  NS_OVERFLOW: ['state'],   // [NOTICE_OVERFLOW] 시간당 상한을 넘어 메일로 못 보낸 실패 알림(아침 보고가 읽고 지운다)   // [TRIG_IN 2026-10-09] 예약 실행을 진짜 트리거로 알아봤는가 · 알아보기 전 모양(70_journey _trigIn_)
  TRIG_UIDS_KNOWN: ['state'], TRIG_LIST_FAIL: ['state'],   // [TRIG_LIST_KNOWN 2026-10-09] 진짜로 읽은 예약 실행 아이디(마지막으로 알던 목록) · 목록도 아는 목록도 없어 막은 적
  WEDDING_BLOCKS: ['state'], DEPLOY_CODE_FINGERPRINT: ['state'],
  REBOOK_OK_: ['state'],   /* [REBOOK_1130] 관리자 취소 뒤 «다시 예약 허용» 표시(개인코드가 뒤에 붙는 접두사 · 관리 화면이 넣고 다시 예약이 끝나면 지운다) */
  NOTIFY_FAIL_: ['state'], NOTIFY_FAILMAIL_: ['state'],   /* 날짜가 뒤에 붙는 접두사 */
  SNAPBRIEF_: ['state'],   /* [SNAP_BRIEF] 촬영 브리프 주소 → 개인코드(주소 토큰이 뒤에 붙는 접두사 · adminSnapBrief 가 만들고 purgeSnapRefs 가 지운다) */
  KAKAO_REST_KEY: ['state'], KAKAO_TEMPLATES: ['state'],  /* 설정 함수가 넣어 두는 값 */
  REC_PUT_FID: ['state'],   /* [REC_PUT_1013] 서버가 추천 곡 파일을 받아 넣는 폴더(ME_추천곡) id — 처음 받을 때 찾거나 만든다 */
  REC_FID: ['state'],   /* [REC_SONG_1012] 입장 «추천 곡» 드라이브 폴더(ME_추천곡 · songs.json 이 든 것) id — 서버가 처음 찾을 때 적고, 폴더가 사라지면 다시 찾는다 */
  BED_FID: ['state'],   /* [BGM_PREVIEW_1024] 구간 음악 드라이브 폴더(ME_구간곡) id — 서버가 처음 찾을 때 적는다 · 사장님이 그 폴더에 곡 파일을 올린다 */
  RFDN_: ['state'],   /* [DN_ADMIN_1204] 성혼 선언 이름판 기록(dn · dn2 · 만들 때 이름 원문 = 개인정보 · 30일 정리 · 고객 «모두 지우기» 때 지움) */
  RF_: ['state'], RFOK_: ['state'], RFGONE_: ['state'],   /* [RITUAL_FILE · REC_ADMIN · REC_PURGE] 두 분 목소리 — 코드별 드라이브 폴더 · 스튜디오 확인 ✓ · 30일 지운 날(코드가 뒤에 붙는 접두사) */

  /* switch */
  NOTIFY_ENABLED: ['switch', '알림 발송 (true 면 켜짐)'],
  PAY_CARD_ENABLED: ['switch', '카드결제 (true 면 켜짐)'],
  OPEN_NOTICE_ON: ['switch', '오픈 소식 받기(관심 등록) · true 면 받는다 · 켜기 전에 처리방침 · 문구 확인 [OPEN_NOTICE_1129]'],
  OPEN_NOTICE_SEND_LIVE: ['switch', '오픈 소식 메일(openNoticeSendAll) 실제 발송 · true 전에는 대상 수만 로그 [OPEN_NOTICE_MAIL_1129]'],
  OPEN_NOTICE_SUBJECT: ['option', '오픈 소식 메일 제목(앞의 «(광고) »는 코드가 붙인다) · 비면 «모먼트에디트가 문을 엽니다» [OPEN_NOTICE_MAIL_1129]', ''],
  OPEN_NOTICE_BODY_HTML: ['option', '오픈 소식 메일 본문 HTML · 끝의 보낸 곳 · 수신 거부 줄은 코드가 붙인다 [OPEN_NOTICE_MAIL_1129]', ''],
  ADMIN_NOTIFY_INFO: ['switch', '관리자 정보성 알림'],
  CUSTOMER_PURGE_OFF: ['switch', "미계약 개인정보 자동파기 정지 (Y 면 «꺼짐»)"],
  COUPLE_PURGE_OFF: ['switch', "청첩장·편지 개인정보 자동파기 정지 (Y 면 «꺼짐» · 87_letter)"],
  LEAD_CONFIRM_SMS: ['switch', '상담 접수 확인 문자 (N 면 «끔»)'],

  /* tuning */
  SOLAPI_LOW_BALANCE: ['tuning', '잔액 경고 임계 (기본 3000원)'],
  AIH_EXPIRE_DAYS: ['tuning', '인계 만료 일수 (기본 30일)'],
  CUSTOMER_PURGE_DAYS: ['tuning', '개인정보 파기 일수 (기본값 있음)'],
  COUPLE_PURGE_DAYS: ['tuning', '청첩장·편지 파기 일수 (기본 183일 · 87_letter)'],
  SOLAPI_PRICE: ['tuning', '문자 단가표 (기본 {})'],
  DBG_RESET: ['tuning', '디버그용'],

  /* needs — 조건부 필수 */
  SOLAPI_API_KEY: ['needs', 'NOTIFY_ENABLED', '문자·알림톡 발송 (95_notify 계열)'],
  SOLAPI_API_SECRET: ['needs', 'NOTIFY_ENABLED', '문자·알림톡 발송 (95_notify 계열)'],
  SOLAPI_SENDER: ['needs', 'NOTIFY_ENABLED', '발신번호 — 없으면 한 건도 안 나간다'],
  /* ★[SOLAPI_NAME_ALIAS 2026-09-06] 'needs' 로 두면 ⑦ 이 «없으면 기능이 오류 없이 안 돈다»고 말한다 — 사실이 아니다.
     50_auth-handlers 는 이 값이 없으면 false 를 돌려주고 호출부가 «메일로» 코드를 보낸다(고객은 코드를 받는다).
     게다가 이제 95_notify 의 SOLAPI_API_KEY/SECRET 를 폴백으로 읽으므로 이 이름들은 «옛 이름»일 뿐이다.
     늑대를 부르는 경고는 점검 전체를 안 믿게 만든다 — option 으로 낮추고 사실을 적는다. */
  SOLAPI_KEY: ['option', '개인코드 찾기 알림톡용 옛 이름 (지금은 95_notify 의 SOLAPI_API_KEY 로 폴백)', ''],
  SOLAPI_SECRET: ['option', '개인코드 찾기 알림톡용 옛 이름 (지금은 95_notify 의 SOLAPI_API_SECRET 로 폴백)', ''],
  TEST_SEND_CODE: ['option', '시험 발송 입구(testPrepCheckSendMe · testEveReminderSendMe · 70_journey)가 쓸 시험 고객 개인코드 하나 · 비면 그 입구가 멈춘다 [TEST_SEND_ME_1204]', ''],
  SOLAPI_TPL_FINDCODE: ['option', '개인코드 찾기 알림톡 템플릿 ID — 비면 메일로 나간다(고장 아님)', ''],
  TOSS_SECRET_KEY: ['needs', 'PAY_CARD_ENABLED', '카드결제 승인'],
  TOSS_CLIENT_KEY: ['needs', 'PAY_CARD_ENABLED', '카드결제 화면'],

  /* option */
  ADMIN_ALERT_EMAIL: ['option', '관리자 경고 메일 수신처'],
  ADMIN_LEGACY_ID_OK: ['option', 'N 이면 @ 없는 옛 관리자 아이디 로그인 끔(기본 = 받음 · 전환 기간) [ADMIN_LEGACY_ID_1205]'],
  ADMIN_PHONE: ['option', '관리자 테스트 문자 수신처 (관리자 알림은 메일 전용)'],
  ADMIN_OWNER_EMAILS: ['option', '편집기 소유자 메일(쉼표) — 비어도 소유자 본인 실행은 통과 · 값은 공개 글에 적지 않음 [OWNER_MAIL_PROP_1204]'],
  AI_HANDOFF_SECRET: ['guard', '문의 리드 · AI 인계 · 가능일 · AI 비용 기록이 키 없이 열린다(베르셀 HANDOFF_SECRET 과 같은 값)'],   // [SECRET_GUARD_KIND 2026-10-09 라운드 6]
  AI_SAFETY_SECRET: ['option', 'AI 안전점검 API 인증'],
  AI_WIDGET_SECRET: ['guard', 'AI 위젯이 고객 정보를 서명 없이 받는다(베르셀 같은 이름과 같은 값)'],   // [SECRET_GUARD_KIND]
  SOLAPI_PFID: ['option', '알림톡 채널 (50_auth-handlers 계열)'],
  SOLAPI_PF_ID: ['option', '알림톡 채널 (95_notify 계열)'],
  SOLAPI_TPL_FINDCODE: ['option', '코드찾기 알림톡 템플릿'],
  RITUAL_FILE_PURGE_DAYS: ['tuning', '두 분 목소리 파일 보관 일수(기본 30 · 예식 뒤)'],
  VOICE_CLONE_ENABLED: ['switch', 'AI 두 분 목소리(목소리 복제) — Y 일 때만 · 처음엔 비움(꺼짐) · 켜기는 사장님 결정 뒤 [VOICE_CLONE]'],
  PRACTICE_TTS_ENABLED: ['switch', '연습 공간 AI 읽기 — Y 일 때만 · 처음엔 비움(꺼짐) [VOICE_CLONE 4-2]'],
  VOICE_STUDIO_CODES: ['option', '두 분 목소리 시험 예식의 개인코드(쉼표로) — 날짜 문과 상관없이 새 칸이 열리고 · AI 스위치 studio 가 여기서만 켜진다 [VOICE_UP_FROM]'],
  VOICE_CLONE: ['switch', 'AI 두 분 목소리 스위치 off · studio · on(비우면 옛 VOICE_CLONE_ENABLED 를 따른다) [VOICE_UP_FROM]'],
  PRACTICE_READ: ['switch', '연습 AI 읽기 스위치 off · studio · on(비우면 옛 PRACTICE_TTS_ENABLED 를 따른다) [VOICE_UP_FROM]'],
  TYPECAST_API_KEY: ['needs', 'VOICE_CLONE', '타입캐스트 API 키 · AI 두 분 목소리(서버에만 · 브라우저에 두지 않는다)'],   /* ★[NEEDS_SWITCH 2026-10-09] 둘째 칸은 «켜는 스위치 이름»이다 — 종전엔 설명 글이 들어가 deployCheck ⑦ 이 스위치를 못 찾아 VOICE_CLONE=on 인데도 «꺼져 있어 지금은 필요 없음»이라 하고 키를 안 봤다 */
  VOICE_TARGET_LUFS: ['tuning', 'AI 목소리 소리 크기 목표(기본 -16 · 나레이션 실측)'],
  /* [DN_NAME_1201] 성혼 선언 이름판 만들기(80_production _dnMake_ · 스위치 DN_NAME = off · studio · on 은 admin 쪽 _vcMode) — 켜기 전에 DN_VOICE_ID · DN_BODY 를 넣는다 */
  DN_VOICE_ID: ['option', '이름판 성우 voice_id(없으면 «이름판 성우가 없어요» · DN_NAME 켤 때 필요)'], DN_BODY: ['option', '이름판 안 · 열쇠별 본문 순서 JSON(@name · @date · ~초 · 파일 id) · DN_NAME 켤 때 필요'],
  DN_MODEL: ['tuning', '이름판 모델(기본 VC_MODEL)'], DN_TEMPO: ['tuning', '이름 · 날짜 토막 빠르기(기본 0.90)'], DN_GAP: ['tuning', '이름 토막 뒤 무음 초(기본 0.16)'], DN_LUFS: ['tuning', '토막 크기 목표(기본 -19)'],
  DN_PAUSE_MODE: ['tuning', '«군,» 뒤 쉼 — mark(기본 · 글 속 쉼 표시) | split(두 토막 + 무음)'], DN_SPLIT_GAP: ['tuning', 'split 일 때 무음 초(기본 0.3)'], DN_PAUSE_MARK: ['option', 'mark 일 때 «군,» 뒤에 넣을 쉼 표시 글(4-1 확인 · 비면 쉼표만)'], DN_EMOTION: ['option', 'preset 이면 감정 칸을 싣는다(4-1 확인 · 예전 422)'],
  DN_DAY_MAX: ['tuning', '이름판 만들기 하루 전체 상한(기본 40 · 넘으면 V1) [DN_DAY_MAX_1205]'], DN_CODE_DAY_MAX: ['tuning', '이름판 만들기 부부당 하루 상한(기본 8 · 고침 3판 셈과 따로)'], DNDAY: ['state'], DN_LUFS_TOL: ['tuning', '이름판 조각 음량이 목표(DN_LUFS)보다 이만큼 넘게 작으면 실패(기본 2 LU · 키우지 않는다) [DN_LOUD_1205]'], DN_PEAK_MAX: ['tuning', '이름 · 날짜 토막 꼭대기 한도(기본 0.89 = −1 dBFS · 넘으면 실패) [DN_PEAK_1205]'],   /* 오늘 만든 수(전체 · 코드별 · 날이 바뀌면 새로) */
  TYPECAST_VOICE_GROOM: ['option', '연습 읽기 스튜디오 기본 목소리 · 신랑 쪽(voice_id)'], TYPECAST_VOICE_BRIDE: ['option', '연습 읽기 스튜디오 기본 목소리 · 신부 쪽'], TYPECAST_VOICE_FAMILY: ['option', '연습 읽기 스튜디오 기본 목소리 · 가족'],
  TYPECAST_VOICE_M: ['option', '연습 읽기 기본 목소리 · 남(tc_ voice_id · 7-2) [VOICE_CLONE_0928]'], TYPECAST_VOICE_F: ['option', '연습 읽기 기본 목소리 · 여'], TYPECAST_VOICE_OM: ['option', '연습 읽기 기본 목소리 · 윗세대 남'], TYPECAST_VOICE_OF: ['option', '연습 읽기 기본 목소리 · 윗세대 여'],
  SCRIPT_GONE_: ['state'], SCRIPT_PURGE_FROM: ['state'], RFPERMKEYS_: ['state'], RFPERM_: ['state'],   /* [SCRIPT_PURGE_1130] 원고 지운 날 · 원고 자동 삭제 켜진 첫날(그날 이미 지난 분 = +7일) */
  RFSTUDIO_: ['state'], RFPREP_: ['state'], VCCHARS_: ['state'], VCERR_: ['state'],   /* [B2_MA_82 · B2_MA_86] 하객 사진 다시 맞추기 표시 · 쌓인 용량(정수 바이트) — 뒤에 안내 토큰이 붙는 접두사 */
  GPRECOUNT_: ['state'], GPB_: ['state'], GPRCID_: ['state'],   /* [B2_FIX_MA_82] 다시 센 최근 파일 id */   /* [VC_WHY] 예식마다 AI 목소리 마지막 실패 한 건 */   /* [RF_STUDIO_UP] 스튜디오가 대신 올린 파일 · [VOICE_CLONE_0928] 이번 달 AI 글자 수(뒤에 코드 · 달이 붙는 접두사) */
  CTRESEND_: ['state'],   /* [CT_RESEND_ONCE 2026-10-09] 만료 계약서 «재발송 요청» 시각(코드가 뒤에 붙는 접두사 · 24시간 안 다시 누름은 알림 한 번) */
  RFQ_: ['state'], RFM_: ['state'],   /* [RF_MAIL_THROTTLE 2026-10-04] 직접 올린 파일 알림 줄 · 마지막 메일 시각(코드별) */
  VC_: ['state'],   /* [VOICE_CLONE] 코드별 동의 · voice_id · 한도 셈(코드가 뒤에 붙는 접두사) */
  VC_MONTH_CHARS: ['tuning', 'AI 목소리 이번 달 계정 글자 기준(기본 200000 · 70% 넘으면 관리자 메일 · VC_DEC_1030_6)'], VCWARN70_: ['state'],   /* [VC_DEC_1030_6] 70% 메일을 보낸 달(뒤에 yyyy-MM) */
  VC_ORPHAN_SEEN: ['state'],   /* [VC_ORPHAN 2026-10-30] 주인 없는 업체 목소리를 처음 본 날(voice_id → 날) · 다음 날에도 주인이 없으면 지운다 */
  LT_ERRMAIL: ['state'], ERRALERT_: ['state'], NSERR_: ['state'],   /* [ERR_CODE_GAS 2026-10-07] 편지 오류 메일 하루 한 통 · 고객 화면 오류 코드별 메일 하루 한 통(코드가 뒤에) · «⚠️오류» 알림 제목별 하루 한 통(해시가 뒤에) */
};

/* ★표가 저장소를 따라가는지 — getProperty 로 읽는 키가 표에 다 있는가.
   새 키를 넣고 표에 안 적으면 여기서 막힌다(조용히 늘지 않게). */
{
  const used = new Set();
  for (const rel of Object.values(SRC)) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    for (const m of src.matchAll(/getProperty\(\s*['"]([A-Z][A-Z0-9_]*)['"]/g)) used.add(m[1]);
  }
  const missing = [...used].filter((k) => !PROPS[k]);
  if (missing.length) {
    console.error('★스크립트 속성 표에 없는 키: ' + missing.join(', '));
    console.error('  scripts/gen-deploy-fns.mjs 의 PROPS 에 갈래를 적어 주세요 (state/switch/tuning/needs/option).');
    process.exit(2);
  }
}
const props = Object.keys(PROPS).sort().map((k) => ({ key: k, kind: PROPS[k][0], a: PROPS[k][1] || '', b: PROPS[k][2] || '' }));

/* ── 별도 GAS 프로젝트 — 이 저장소에 있지만 «다른 프로젝트»라 deployCheck 가 못 닿는다.
   한 프로젝트 안에서만 typeof 가 통하므로, 각자에게 자기 몫 목록을 주고 스스로 세게 한다
   (99_projectCheck.gs 를 세 곳에 붙여넣으면, 자기가 어느 프로젝트인지 알아보고 자기 것만 본다). */
/* ★[LETTER_MERGED 2026-09-25] 비었다 — 세 곳은 사실 한 프로젝트(Moment Edit Letter System)였고, 사이트가 쓰는 부분은
   본 프로젝트 87_letter 로 합쳤다(구글폼 부부폼·가족청첩장 빌드는 안 가져옴). 옛 파일과 99_projectCheck 는 은퇴.
   다시 별도 프로젝트가 생기면 [이름, 파일, 설명] 으로 여기에 적는다. */
const PROJECTS = [];
const projects = PROJECTS.map(([name, rel, why]) => {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const list = [...src.matchAll(/^function\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/gm)].map((m) => m[1]);
  const vlist = [...src.matchAll(/^var\s+([A-Za-z_$][A-Za-z0-9_$]*)/gm)].map((m) => m[1]);
  if (!list.length) { console.error('★' + name + ' 에 최상위 함수가 없습니다 — 파싱이 깨졌습니다'); process.exit(2); }
  /* ★기준 함수는 «이 프로젝트에만 있는» 이름이어야 한다 — 첫 함수를 그냥 쓰면 안 된다.
     guest-letter-webhook 의 첫 함수는 doGet 이고, 그건 본 프로젝트에도 있어 서로를 오인한다(실측). */
  const mine = new Set(Object.values(fns).reduce((a, b) => a.concat(b), []));
  const uniq = list.find((f) => !mine.has(f) && !PROJECTS.some(([n2, r2]) =>
    n2 !== name && new RegExp('^function\\s+' + f + '\\s*\\(', 'm').test(fs.readFileSync(path.join(ROOT, r2), 'utf8'))));
  if (!uniq) { console.error('★' + name + ' 에 «그 프로젝트에만 있는» 함수가 없습니다'); process.exit(2); }
  return { name, why, sentinel: uniq, fns: list, vars: vlist };
});
/* 세 프로젝트가 서로를 «자기»로 오인하면 안 된다 — 기준 함수가 겹치지 않아야 한다. */
{
  const sent = projects.map((p) => p.sentinel);
  if (new Set(sent).size !== sent.length) { console.error('★프로젝트 기준 함수가 겹칩니다: ' + sent.join(', ')); process.exit(2); }
  const mainFns = new Set(Object.values(fns).reduce((a, b) => a.concat(b), []));
  const clash = sent.filter((x) => mainFns.has(x));
  if (clash.length) { console.error('★기준 함수가 본 프로젝트에도 있습니다(오인식): ' + clash.join(', ')); process.exit(2); }
}

/* 같은 이름이 두 파일에 있으면 GAS 는 전역 하나뿐이라 한쪽이 조용히 덮인다 — 생성 단계에서 막는다. */
const seen = new Map(); const dup = [];
for (const [file, list] of Object.entries(fns))
  for (const fn of list) { if (seen.has(fn)) dup.push(`${fn} (${seen.get(fn)} · ${file})`); else seen.set(fn, file); }
if (dup.length) { console.error('★이름이 겹치는 함수 — GAS 전역이 하나라 한쪽이 덮입니다:\n  ' + dup.join('\n  ')); process.exit(2); }

const total = Object.values(fns).reduce((a, b) => a + b.length, 0);
const varN = Object.values(vars).reduce((a, b) => a + b.length, 0);
const colN = columns.reduce((a, c) => a + c.need.length, 0);
const PACK = { fns, vars, triggers, columns, html, props, projects };
const P = path.join(ROOT, 'deploy-marks.json');
const cur = JSON.parse(fs.readFileSync(P, 'utf8'));
/* ★★[MARKS_STAMP 2026-09-20] marks 는 «사람이 손으로 더하는» 배열이라 PACK 비교에 안 잡힌다.
   그래서 표식만 늘어난 커밋에서는 아래 _생성 이 갱신되지 않았다 — 목록 내용은 오늘 것인데
   「목록 만든 때」는 어제 것으로 남고, contractCheck 가 그 값으로 「최신입니다」를 말했다.
   ★더 나쁜 것은 막다른 빨강이다 — deploycheck-coverage 의 [LIST_AGE] 는 «_생성 이 최신 .gs 커밋보다
     낡으면» 빨강인데, 그 상태에서 생성기를 돌려도 fns 가 안 바뀌었으니 _생성 이 그대로다.
     처방이 듣지 않는 빨강은 사람이 손으로 자동생성 파일을 고치게 만든다(집 규칙이 금지한 짓이다).
   그래서 표식 내용의 서명을 파일에 남기고, 달라지면 «내용이 바뀐 것»으로 친다.
   [FILE_COVER] 가 .gs 커밋마다 표식 한 줄을 요구하니, 이 서명은 .gs 변경을 그대로 따라간다. */
/* ★★[GEN_NO_CONFLICT_1205 2026-12-05 0-E «PR 마다 생성물 충돌을 모든 방이 되풀이한다»] 서명(_표식서명)을 파일에서 뺐다.
   서명 줄과 «시각 · 해시»까지 찍던 _생성 줄은 marks 를 건드린 PR 이면 늘 둘 다 바뀌어, 나란한 두 PR 은 반드시 충돌했다
   (최근 main 40쌍 재현: 40쌍 모두 충돌 · 덩어리 95 중 _생성 40 · _표식서명 30).
   [MARKS_STAMP] 의 뜻(표식이 바뀌면 날짜를 새로)은 그대로 — 견줄 상대를 «파일 속 서명» 대신 «HEAD 에 커밋된 marks»로 바꿨다.
   [MARKS_STAMP] 가 막던 막다른 빨강(이미 커밋한 뒤 [LIST_AGE] 빨강)은 아래 stale 이 푼다 — 날짜가 최근 GAS 커밋보다 낡으면 찍는다. */
let headMarks = null;
try { headMarks = JSON.stringify(JSON.parse(execFileSync('git', ['show', 'HEAD:deploy-marks.json'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString()).marks || []); } catch (e) { headMarks = null; }
const marksSame = headMarks !== null && headMarks === JSON.stringify(cur.marks || []);
const kstDay = (t) => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);   /* [STAMP_KST] 찍기 · 견주기 같은 시계 */
let newestGas = '';
try {
  const iso = execFileSync('git', ['log', '-1', '--format=%aI', '--', 'automation/**/*.gs', 'automation/**/*.html'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  if (iso && !Number.isNaN(Date.parse(iso))) newestGas = kstDay(Date.parse(iso));
} catch (e) {}
const stale = !!newestGas && String(cur._생성 || '').slice(0, 10) < newestGas;   /* [LIST_AGE] 와 같은 잣대 */
const STAMP_RE = /^\d{4}-\d{2}-\d{2}$/;   /* [GEN_NO_CONFLICT_1205] 날짜만 — 같은 날 두 PR 은 같은 줄이라 안 겹친다 */
const same = !stale && STAMP_RE.test(String(cur._생성 || '')) && !('_표식서명' in cur) && ['fns', 'vars', 'triggers', 'columns', 'html', 'props', 'projects']
  .every((k) => JSON.stringify(cur[k] ?? null) === JSON.stringify(PACK[k]));

if (process.argv.includes('--check')) {
  if (same) { console.log(`✅ 목록 최신 — 함수 ${total} · var ${varN} · 트리거 ${triggers.length} · 컬럼 ${colN} · HTML ${html.length}벌 · 속성 ${props.length} · 별도프로젝트 ${projects.length}`); process.exit(0); }
  console.error('★deploy-marks.json 의 점검 목록이 낡았습니다 → node scripts/gen-deploy-fns.mjs 로 갱신하세요');
  if (stale) console.error(`  「목록 만든 때」(${String(cur._생성 || '').slice(0, 10)})가 최근 GAS 변경(${newestGas})보다 낡았습니다 [MARKS_STAMP] [LIST_AGE]`);
  if (!STAMP_RE.test(String(cur._생성 || '')) || '_표식서명' in cur) console.error('  _생성 은 날짜만 · _표식서명 줄은 없어야 합니다 [GEN_NO_CONFLICT_1205]');
  for (const k of ['vars', 'triggers', 'columns', 'html', 'props', 'projects'])
    if (JSON.stringify(cur[k] ?? null) !== JSON.stringify(PACK[k])) console.error(`  ${k} 가 다릅니다`);
  const before = cur.fns || {};
  for (const f of new Set([...Object.keys(before), ...Object.keys(fns)])) {
    const a = new Set(before[f] || []), b = new Set(fns[f] || []);
    const add = [...b].filter(x => !a.has(x)), del = [...a].filter(x => !b.has(x));
    if (add.length || del.length) console.error(`  ${f}: +${add.join(',') || '-'} / -${del.join(',') || '-'}`);
  }
  process.exit(1);
}

/* ★[MARKS_AGE] 목록이 «언제 것인지» 남긴다 — deployCheck 가 그대로 찍어 준다.
   사이트가 배포에 실패했거나 옛 판이 걸려 있으면, 사람이 날짜만 보고 안다.
   ★내용이 그대로면 날짜도 그대로 둔다 — 돌릴 때마다 바뀌면 커밋이 지저분해지고 아무도 안 본다. */
/* ★★[STAMP_FORCE 2026-09-22] --stamp 면 «내용이 그대로여도» 날짜를 새로 찍는다.
   왜 필요한가 — [LIST_AGE] 는 `_생성` 을 «가장 최근 .gs 커밋 날짜»와 견준다. 그런데 스쿼시 병합은
   내용을 하나도 안 바꾸면서 **커밋 날짜만 앞으로 옮긴다.** 병합이 자정을 넘기면 그날 main 은
   내용상 멀쩡한데 [LIST_AGE] 가 빨개지고, 생성기를 돌려도 `same` 이라 날짜가 안 바뀐다.
   바로 위 MARKS_STAMP 주석이 경고한 «처방이 듣지 않는 빨강»이 다른 경로로 또 생긴 것이다 —
   그 상태는 사람에게 «자동생성 파일을 손으로 고쳐라»를 시킨다(집 규칙이 금지한 짓이다).
   ★검사를 무르게 하지 않는다. 날짜를 새로 찍는 것은 사실을 적는 일이다 — 그 목록은 정말로
     그 시각의 저장소를 읽어 만든 것이다. 다만 «돌릴 때마다 바뀌면 커밋이 지저분해진다»는
     아래 원칙은 지킨다 — 그래서 자동이 아니라 --stamp 를 준 때만 찍는다. */
if (!same || !marksSame || !cur._생성 || process.argv.includes('--stamp')) {
  /* ★[STAMP_KST 2026-09-25] 한국 시각으로 찍는다. 종전엔 UTC(toISOString)였는데 [LIST_AGE] 가 견주는
     커밋 날짜(git %ad)는 저자 시각(+0900)이라, 한국 자정~09시에 병합된 .gs 가 있으면 --stamp 를 돌려도
     «9/25 < 9/26» 으로 빨강이 안 풀렸다(#843 · 00:10 KST 병합 뒤 실측). 사장님·GAS 도 한국 시각을 쓴다. */
  /* [GEN_NO_CONFLICT_1205] 날짜만 찍는다(시각 · 커밋 해시 뺌) — 99_contractCheck · [LIST_AGE] 는 원래 앞 10자만 읽었다.
     하루 안에 낡지 않는다 — 날짜는 오늘보다 앞설 수 없고, 낡은 날짜는 위 stale 이 잡는다. */
  cur._생성 = kstDay(Date.now());
}
delete cur._표식서명;   /* [GEN_NO_CONFLICT_1205] 서명 줄은 두지 않는다 — 견줄 상대는 HEAD 의 marks */
Object.assign(cur, PACK);
fs.writeFileSync(P, JSON.stringify(cur, null, 1) + '\n');
console.log(`✅ 갱신 — 함수 ${total} · var ${varN} · 트리거 ${triggers.length} · 컬럼 ${colN} · HTML ${html.length}벌 · 속성 ${props.length} · 별도프로젝트 ${projects.length} · ${(fs.statSync(P).size / 1024).toFixed(1)}KB`);
