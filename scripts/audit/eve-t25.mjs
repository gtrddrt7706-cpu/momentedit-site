// ★[EVE_T25_1130 2026-11-30 부장 J-1129-151 · 솔라피 T25 «내일 예식» 15:04 승인] 보내는 코드를 진짜로 불러 잰다(_gasworld 가짜 세계 · 가명 · 발송은 가로챔).
//   ① 꺼짐(NOTIFY_EVENTS['cust.eveReminder'].off) — 내일 예식 고객이 있어도 0건 · 기록(EVE_ 속성)도 0
//   ② 켬 — 예식 하루 전만 1건 · 당일 · 이틀 전은 0 · 같은 고객 같은 예식에 두 번 안 감 · 예식일이 바뀌면 새 예식이라 그날 한 번
//   ③ 대상 — 서명 안 함 · 웨딩스냅 · 입금 전 단계는 0 · 도착 시각이 없으면 0 + 관리자 메일 한 줄
//   ④ 변수 — #{이름} · #{도착}(12:20 → «오후 12시 20분» · 09:00 → «오전 9시») · #{남은}(챙길 것 · 두 개 + «외 n개» · 없으면 «· 준비 체크는 모두 마치셨어요»)
//      신청문안 T25 칸의 #{…} 와 코드 변수가 같다 · 승인 본문(줄바꿈 그대로)이 문안 칸에 1:1 로 있다 · 전각 줄표 없음
//   ⑤ 18시 예약 실행 줄(setupAllTriggers) · T2E 25 → cust.eveReminder
//   종료 코드 0 통과 · 1 실패
import fs from 'node:fs'; import path from 'node:path';
import { openWorld, kstAhead } from './_gasworld.mjs';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
let fail = 0; const ok = (m, c, d) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 300)}`); if (!c) fail++; };

const { G, world } = openWorld();
const sent = [], adminLines = [];
G.notifyKakao = (ev, code, x) => { sent.push({ ev, code, x }); return true; };
G._nfAdminLineEmail = (t) => { adminLines.push(String(t)); };
const props = G.PropertiesService.getScriptProperties();
const clearEve = () => { const all = props.getProperties ? props.getProperties() : {}; Object.keys(all || {}).forEach((k) => { if (/^EVE_/.test(k)) props.deleteProperty(k); }); };
const eveKeys = () => Object.keys((props.getProperties && props.getProperties()) || {}).filter((k) => /^EVE_/.test(k));
const S0 = { on: { ring: 1, song: 1, bless: 1 }, mkc: {} };
const PREP = [{ k: 'ring', cat: 'bring', who: 'couple', what: '반지 두 개 · 평소 끼던 반지여도 괜찮아요' }, { k: 'song', cat: 'ask', who: 'couple', what: '신랑 친구께 축가 부탁드리기' }, { k: 'bless', cat: 'bring', who: 'parents', what: '덕담 원고' }];
let draft = { S: S0, summary: { prep: PREP } }, files = {};
G._prodLoad = () => ({ ritualDraft: draft });
const spy = () => { G.notifyKakao = (ev, code, x) => { sent.push({ ev, code, x }); return true; }; G._nfAdminLineEmail = (t) => { adminLines.push(String(t)); }; G._prodLoad = () => ({ ritualDraft: draft }); G._rfPrepPub = () => files; };   // world() 가 부를 때마다 제 발송 가로채기로 덮는다 — 고객을 세운 뒤 다시 건다
const cust0 = (wed, over) => world(Object.assign({ 신랑이름: '김희준', 신부이름: '이미쿠', 상품타입: '시그니처', 개인코드: 'ME-EVE', 이메일: 't@example.com', 연락처: '01012345678', 현재단계: '제작중', 계약상태: '서명완료', 계약서버전: 'v1', 예식일: wed,
  동의기록: JSON.stringify({ 계약정보: { weddingDate: wed, weddingTime: '12:20' } }) }, over || {}), { 상태: '확정', 입금확인: '확인', 선택날짜: kstAhead(-150), 선택시간: '14:50', 토큰: 'BKTOK' });   // 가명
const cust = (wed, over) => { const w = cust0(wed, over); spy(); return w; };
const run = () => { sent.length = 0; adminLines.length = 0; return G.sendEveReminders(); };
const TOM = kstAhead(1);

// ① 스위치 — 기본값은 켬(12/4) · 끄면 0 건
cust(TOM); clearEve();
ok('① 켬(12/4 · 준비 체크 켜는 날 off 뗌 [PREPCHK_T24_1204]) — NOTIFY_EVENTS cust.eveReminder off:false', G.NOTIFY_EVENTS['cust.eveReminder'] && G.NOTIFY_EVENTS['cust.eveReminder'].off === false);
G.NOTIFY_EVENTS['cust.eveReminder'].off = true;   // 스위치 길은 그대로 잰다(되돌리기 한 줄이 0 건이 되는지)
let r = run();
ok('① 꺼짐 — 내일 예식 고객이 있어도 보냄 0 · 기록 0', sent.length === 0 && eveKeys().length === 0 && r && r.skipped === 'off', { r, sent: sent.length, keys: eveKeys() });

// ② 켬
G.NOTIFY_EVENTS['cust.eveReminder'].off = false;
cust(TOM); clearEve(); r = run();
ok('② 하루 전 — 1건 · 이벤트 cust.eveReminder · 기록 EVE_<코드>_<예식일>', sent.length === 1 && sent[0].ev === 'cust.eveReminder' && sent[0].code === 'ME-EVE' && eveKeys().join() === `EVE_ME-EVE_${TOM}`, { sent, keys: eveKeys() });
ok('④ #{도착} 12:20 → «오후 12시 20분» · #{남은} 두 분이 챙길 것만(부탁 · 부모님 것 빼고) «· 챙기실 것: 반지 두 개»', sent[0] && sent[0].x.arrive === '오후 12시 20분' && sent[0].x.left === '· 챙기실 것: 반지 두 개', sent[0] && sent[0].x);
r = run(); ok('② 같은 날 다시 돌려도 0(같은 예식에 한 번)', sent.length === 0, sent.length);
for (const [nm, d] of [['당일', kstAhead(0)], ['이틀 전', kstAhead(2)], ['지난 예식', kstAhead(-1)]]) { cust(d); clearEve(); run(); ok(`② ${nm} — 0`, sent.length === 0, sent.length); }
cust(TOM); clearEve(); run(); const d2 = kstAhead(1);
cust(d2, { 예식일: d2 }); run(); ok('② 이미 보낸 예식 — 다음 날 시트를 다시 읽어도 0', sent.length === 0, sent.length);
props.setProperty('EVE_ME-EVE_2099-01-01', 'x');   // 예식일이 바뀐 옛 예식 기록이 남아 있어도
cust(TOM); props.deleteProperty(`EVE_ME-EVE_${TOM}`); run(); ok('② 예식일이 바뀌면 새 예식 — 그날 한 번(옛 예식 기록과 따로)', sent.length === 1, sent.length);

// ③ 대상
for (const [nm, over] of [['서명 안 함', { 계약상태: '발송됨' }], ['웨딩스냅', { 상품타입: '웨딩스냅' }], ['입금 전 단계', { 현재단계: '계약완료' }]]) { cust(TOM, over); clearEve(); run(); ok(`③ ${nm} — 0`, sent.length === 0, sent.length); }
cust(TOM, { 현재단계: '입금완료' }); clearEve(); run(); ok('③ 입금완료 단계도 대상 — 1', sent.length === 1, sent.length);
cust(TOM, { 동의기록: JSON.stringify({ 계약정보: { weddingDate: TOM, weddingTime: '' } }) }); clearEve(); run();
ok('③ 도착 시각이 없으면 0 · 기록 0 · 관리자 메일 한 줄(코드만)', sent.length === 0 && eveKeys().length === 0 && adminLines.length === 1 && /ME-EVE/.test(adminLines[0]) && !/김희준|이미쿠/.test(adminLines[0]), { sent: sent.length, adminLines });

// ④ 변수 값
cust(TOM, { 동의기록: JSON.stringify({ 계약정보: { weddingDate: TOM, weddingTime: '09:00' } }) }); clearEve(); run();
ok('④ #{도착} 09:00 → «오전 9시»', sent[0] && sent[0].x.arrive === '오전 9시', sent[0] && sent[0].x);
const REST = '· 남은 준비는 마이페이지에서 확인해 주세요', NONE = '· 준비 체크는 모두 마치셨어요';
const PR2 = [{ k: 'ring', cat: 'bring', who: 'couple', what: '반지 두 개' }, { k: 'song', cat: 'ask', who: 'couple', what: '신랑 친구께 축가 부탁드리기' }];
const leftOf = (S, f) => { draft = { S, summary: { prep: PR2 } }; files = f || {}; cust(TOM); clearEve(); run(); return sent[0] && sent[0].x.left; };
let L;
L = leftOf({ on: { ring: 1, song: 1 }, mkc: { 'p:ring:0': 1 } });
ok(`④ (가) 물건은 다 챙겼는데 부탁(축가)이 남음 → «${REST}»`, L === REST, L);
L = leftOf({ on: { ring: 1, song: 1 }, mkc: { 'p:ring:0': 1, 'p:song:0': 1 } });
ok(`④ (가) 물건 · 부탁은 다 했는데 보낼 파일(축가 반주)이 안 옴 → «${REST}»`, L === REST, L);
L = leftOf({ on: { ring: 1, song: 1 }, mkc: { 'p:ring:0': 1, 'p:song:0': 1 } }, { mr: { id: 'F1', name: 'mr.mp3' } });
ok(`④ (가) 남은 것 0(물건 · 부탁 · 파일 다) → «${NONE}»`, L === NONE, L);
L = leftOf({ on: { ring: 1, song: 1 }, mkc: { 'p:ring:0': 1, 'p:song:0': 1 }, guestVoice: 'couple' }, { mr: { id: 'F1', name: 'mr.mp3' } });
ok(`④ (가) 서버가 다 셀 수 없는 줄(두 분 목소리)을 고른 분은 «모두 마치셨어요»를 말하지 않는다 → «${REST}»`, L === REST, L);
L = leftOf({ on: { ring: 1, song: 1 }, mkc: { 'p:song:0': 1 } }, { mr: { id: 'F1', name: 'mr.mp3' } });
ok('④ (가) 물건이 남았으면 물건 이름(다른 것이 다 끝났어도)', L === '· 챙기실 것: 반지 두 개', L);
L = leftOf({ on: { ring: 1, song: 1 }, mkc: { 'p:ring:0': 1, 'p:song:0': 1 }, mu: { src: 'up' } }, { mr: { id: 'F1', name: 'mr.mp3' } });
ok(`④ (가) 직접 올리기로 한 입장 곡이 안 옴 → «${REST}»`, L === REST, L);
const P4 = ['반지 두 개', '혼인 서약서', '부케', '구두'].map((w, i) => ({ k: 'm' + i, cat: 'bring', who: 'couple', what: w }));
draft = { S: { on: { m0: 1, m1: 1, m2: 1, m3: 1 }, mkc: {} }, summary: { prep: P4 } };
cust(TOM); clearEve(); run();
ok('④ 챙길 것 넷 → 두 개 + «외 2개» 한 줄', sent[0] && sent[0].x.left === '· 챙기실 것: 반지 두 개 · 혼인 서약서 외 2개', sent[0] && sent[0].x);
const msg = G._nfCustomerMsg('cust.eveReminder', '희준·미쿠', { arrive: '오후 12시 20분', left: '· 챙기실 것: 반지 두 개' });
ok('④ 빌더 변수 = #{이름} · #{도착} · #{남은}', JSON.stringify(Object.keys(msg.vars).sort()) === JSON.stringify(['#{남은}', '#{도착}', '#{이름}']) && msg.vars['#{도착}'] === '오후 12시 20분', msg.vars);
const msg0 = G._nfCustomerMsg('cust.eveReminder', '희준·미쿠', {});
ok('④ 빌더 — 값이 비어 와도 승인 본문 줄이 비지 않는다(#{남은} 빈 날 값)', msg0.vars['#{남은}'] === '· 준비 체크는 모두 마치셨어요' && !!msg0.vars['#{도착}'], msg0.vars);
ok('④ 대체 메일 글에 전각 줄표 없음', msg.text.indexOf('—') < 0, msg.text);
const mN = G._nfCustomerMsg('cust.eveReminder', '희준·미쿠', { arrive: '오전 9시', left: NONE }).text, mR = G._nfCustomerMsg('cust.eveReminder', '희준·미쿠', { arrive: '오전 9시', left: REST }).text, mD = G._nfCustomerMsg('cust.eveReminder', '희준·미쿠', { arrive: '오전 9시', left: '· 메모.' }).text;
ok('② 대체 메일 — #{남은} 뒤 마침표 한 번(«마치셨어요. 준비는») · 이미 마침표면 두 번 안 붙음 · 줄머리 «· » 없음 · «남은 준비는…» 날은 뒷 문장 없음 [EVE_REST_ONCE]', /마치셨어요\. 준비는/.test(mN) && /확인해 주세요\. /.test(mR) && !/준비는 마이페이지에서 확인하실 수 있어요/.test(mR) && /메모\. 준비는/.test(mD) && !/\.\./.test(mD) && !/ · 준비 체크/.test(mN), [mN, mD]);
const md = fs.readFileSync(path.join(ROOT, 'automation/알림톡_템플릿_신청문안.md'), 'utf8');
const APPROVED = '#{이름}님, 모먼트에디트와 계약하신 예식이 내일이에요.\n\n· 두 분 도착: #{도착}\n#{남은}\n\n본 메시지는 모먼트에디트와 예식 계약을 하신 고객님께, 예식 하루 전에 발송되는 정보성 메시지입니다.\n';
const sec1 = md.split('## 1. 등록 템플릿')[1].split('## 2. 승인 후')[0];
ok('④ 신청문안 «1. 등록 템플릿» 칸에 T25 승인 본문이 줄바꿈까지 그대로 · 버튼 «준비 확인하기»', /### T25 · 내일 예식 — `cust\.eveReminder`/.test(sec1) && sec1.indexOf('```\n' + APPROVED + '```') > -1 && /버튼: `준비 확인하기`/.test(sec1));
ok('④ «신청 대기» 칸에는 T25 가 없다(T24 만)', !/### T25 \(신청 대기/.test(md));

// ⑤ 예약 실행 · 매핑
const j70 = fs.readFileSync(path.join(ROOT, 'automation/platform/70_journey.gs'), 'utf8'), n95 = fs.readFileSync(path.join(ROOT, 'automation/platform/95_notify.gs'), 'utf8');
ok("⑤ setupAllTriggers 에 매일 18시 sendEveReminders", /\{ fn: 'sendEveReminders',\s+hour: 18,/.test(j70));
ok("⑤ importKakaoTemplates T2E '25' → cust.eveReminder", /'25': \['cust\.eveReminder'\]/.test(n95));
ok('⑤ 예약 실행 함수 첫 줄 _trigIn_(arguments[0]) [B19_LOCK]', /function sendEveReminders\(\) \{ _trigIn_\(arguments\[0\]\);/.test(j70));

console.log(fail ? `\nEVE T25 FAIL ${fail}` : '\nEVE T25 OK'); process.exit(fail ? 1 : 0);
