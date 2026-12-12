/* [CANT_LOOK] 0=통과 1=재서 틀림 2=못 잼 — 가격이 한 몸으로 움직이는가 [PRICE_SYNC]
 *
 * ★왜 만드나 (2026-08-14 인상 작업)
 *   같은 가격이 화면·계약서·AI 지식·관리자 드롭다운·구조화 데이터에 **열 곳 넘게** 사본으로 산다.
 *   한 곳만 고치면 고객은 280만을 보고 계약서는 330만을 말하거나, AI 상담사가 옛 가격을 답한다.
 *   금액은 조용히 틀리면 안 되는 값이라, 사람 기억 대신 게이트가 대조한다.
 *
 * ★단일 출처 = automation/platform/70_journey.gs 의 PRICING. 여기서 읽어 나머지를 맞춰 본다.
 * ★인상 전 금액(구가)이 남아 있어도 되는 곳은 둘뿐이다 — 계약서 보존본(archive/)과
 *   관리자 드롭다운의 '(인상 전)' 항목. 그 밖에서 구가가 보이면 옮겨 적기를 빠뜨린 것이다.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const R = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const bad = [];

/* ── 단일 출처에서 읽는다 ── */
const src = R('automation/platform/70_journey.gs');
const m = src.match(/'시그니처':\s*\{\s*평일:\s*(\d+),\s*주말:\s*(\d+)\s*\}/);
if (!m) { console.log('못 잼: 70_journey.gs 에서 PRICING 을 못 읽었다'); process.exit(2); }
const WD = Number(m[1]), WE = Number(m[2]);
const man = (n) => String(n / 10000);                       // 2400000 → '240'
const comma = (n) => n.toLocaleString('en-US');             // 2400000 → '2,400,000'
/* ★★[DEPOSIT_ONE 2026-09-20 점검 라운드 2] 예약금 100,000 이 «세 상수»에 따로 살고 있었다.
     consultation-booking.gs  CONFIG.DEPOSIT        ← 상담 화면이 청구하는 값
     70_journey.gs            PAYMENT.예약금         ← 계약·정산 엔진이 차감하는 값
     70_journey.gs            FITTING_CONSENT.예약금 ← 시착동의서가 «지금» 표시하는 값
   그리고 이 검사 자신도 `n/10 - 100000` 으로 그 숫자를 손으로 박아 두고 있었다.
   ★그래서 예약금을 올리면 한 곳만 고쳐도 이 검사가 「가격 사본 전부 일치」라고 답한다 —
     기준선이 함께 낡기 때문이다. 검사가 틀린 값을 «확인해 주는» 모양이라 가장 나쁘다.
   이제 PAYMENT.예약금 을 단일 출처로 읽고, 나머지 둘이 그것과 같은지 본다.
   ★FITTING_CONSENT 의 «이력»(FITTING_TERMS_BY_VERSION v1~v3 의 200,000)은 건드리지 않는다 —
     서명 시점 스냅샷이라 구서명자는 그 값을 그대로 유지하는 것이 맞다([OLD_SIGNER_TERMS]). */
const DEP = Number((src.match(/PAYMENT\s*=\s*\{[\s\S]{0,400}?예약금:\s*(\d+)/) || [])[1]);
if (!DEP) { console.log('못 잼: 70_journey.gs 에서 PAYMENT.예약금 을 못 읽었다'); process.exit(2); }
{
  const fit = Number((src.match(/FITTING_CONSENT\s*=\s*\{[\s\S]{0,600}?예약금:\s*(\d+)/) || [])[1]);
  const cfg = Number((R('automation/consultation/consultation-booking.gs').match(/DEPOSIT:\s*(\d+)/) || [])[1]);
  if (fit !== DEP) bad.push(`예약금이 갈렸다 — PAYMENT.예약금 ${comma(DEP)} vs FITTING_CONSENT.예약금 ${comma(fit)} [DEPOSIT_ONE]`);
  if (cfg !== DEP) bad.push(`예약금이 갈렸다 — PAYMENT.예약금 ${comma(DEP)} vs CONFIG.DEPOSIT ${comma(cfg)} [DEPOSIT_ONE]`);
}
const deposit = (n) => n / 10 - DEP;                        // 계약금 10% − 예약금(단일 출처)
console.log(`  · 단일 출처 — 주말 ${comma(WE)} / 평일 ${comma(WD)} · 계약 시 납입 ${comma(deposit(WE))} / ${comma(deposit(WD))}`);

/* ── 사본들 — [파일, 반드시 있어야 할 문자열들] ── */
const MUST = [
  /* ★[PRICE_MISS_INDEX 2026-08-15] 이 목록에 없던 자리 셋이 실제로 안 바뀐 채 라이브에 남았다 —
     게이트는 초록인데 화면엔 옛 가격이 보였다(390/1280 실렌더로 잡음). 세 자리는 꼴이 서로 달라
     한 패턴으로 안 걸린다: ①JSON-LD 의 `"price":"…"` (따옴표 사이 공백 없음)
     ②`&nbsp;` 가 낀 산문 ③`<strong>` 로 감싼 FAQ 본문. 셋 다 여기 박아 다시는 안 새게 한다. */
  ['index.html', [`평일 ${man(WD)}만·주말 ${man(WE)}만`, `"price": "${WE}"`, `"price": "${WD}"`,
    /* ★[CORE_PRICE_LINK 2026-08-16] 핵심 구성 카드의 이 산문은 「만」과 「원」 사이에도 nbsp 가 있다.
       좁은 칸에서 「원」 한 글자만 다음 줄로 떨어져 밑줄이 끊기던 것을 막는 조치다(1180px 실렌더).
       ★보이는 글자는 그대로 「250만 원」이다 — 이 검사가 보는 것은 **금액 값**이지 nbsp 자리가 아니다.
         가격이 바뀌면 여전히 여기서 걸린다. */
    `"price":"${WD}"`, `평일&nbsp;${man(WD)}만&nbsp;원&#8288;·주말&nbsp;${man(WE)}만&nbsp;원`,   /* [HOME_ORDER_C_1130] «원» 뒤 줄바꿈 막이(&#8288; 보이지 않음) · 금액 값은 그대로 */
    `평일결혼식 <strong>${man(WD)}만 원</strong>`,
    `&#8361;${comma(WE)}`, `&#8361;${comma(WD)}`,
    `주말·공휴일 ${man(WE)}만 원, 평일결혼식 ${man(WD)}만 원`,
    `주말·공휴일 ${comma(deposit(WE))}원 / 평일 ${comma(deposit(WD))}원`]],
  ['inquiry.html', [`&#8361;${comma(WE)}`, `&#8361;${comma(WD)}`, `주말 ₩${comma(WE)} / 평일 ₩${comma(WD)}`]],
  ['automation/consultation/ScreenA_apply.html', [`&#8361;${comma(WE)}`, `&#8361;${comma(WD)}`]],
  /* ★[PRICE_STAGE_TABLE 2026-08-16] 계약서 제4조② 단계별 지급 표 — 총액만 보고 표를 안 보면 어긋난다.
     실사고: v1.8(평일 250만) 문서인데 평일 열이 24만+96만+120만 = **240만** 그대로였다.
     서명하는 사람이 보는 숫자라 총액보다 이쪽이 더 중요하다. 10%·40%·50% 를 계산해 대조한다. */
  ['contract/v1-1.html', [
    `<td data-label="평일">${comma(Math.round(WD * 0.1))}원</td>`,
    `<td data-label="평일">${comma(Math.round(WD * 0.4))}원</td>`,
    `<td data-label="평일">${comma(Math.round(WD * 0.5))}원</td>`,
    `<td data-label="주말·공휴일">${comma(Math.round(WE * 0.1))}원</td>`,
    `<td data-label="주말·공휴일">${comma(Math.round(WE * 0.4))}원</td>`,
    `<td data-label="주말·공휴일">${comma(Math.round(WE * 0.5))}원</td>`]],
  ['contract/v1-1.html', [`주말·공휴일 ${man(WE)}만원 / 평일 ${man(WD)}만원`,
    `<strong>${comma(WE)}원</strong>`, `<strong>${comma(WD)}원</strong>`,
    `주말·공휴일 ${comma(deposit(WE))}원 · 평일 ${comma(deposit(WD))}원`]],
  ['api/_kb.js', [`주말·공휴일 올인원 구성: ${man(WE)}만원`, `평일결혼식 올인원 구성: ${man(WD)}만원`,   /* 2026-08-30 금지어 '패키지' 제거와 세트 */
    `주말·공휴일 ${comma(deposit(WE))}원`, `평일 ${comma(deposit(WD))}원`]],
  ['assets/advisor-kb.js', [`주말·공휴일 ${man(WE)}만원, 평일결혼식 ${man(WD)}만원`,
    `주말 ${comma(deposit(WE))}원·평일 ${comma(deposit(WD))}원`]],
  ['admin.html', [`value="${WE}"`, `value="${WD}"`]],
  // [ADMIN_BACKUP_RETIRE 2026-10-08] GAS 예비 관리 화면(Admin.html)은 은퇴했다 — 사본이 하나 줄었다
];
for (const [f, needles] of MUST) {
  let s; try { s = R(f); } catch { bad.push(`${f}: 파일을 못 읽었다`); continue; }
  for (const n of needles) if (s.indexOf(n) < 0) bad.push(`${f}: 「${n}」 가 없다 — 옮겨 적기를 빠뜨렸다`);
}

/* ── 구가가 남아 있으면 안 되는 곳 (보존본·'(인상 전)' 항목은 예외) ── */
/* ★[PRICE_OLD_TWO 2026-08-16] 인상이 두 번이라 구가도 둘이다 — 240 을 빼 두면 아무도 안 본다.
   실사고: ScreenA_apply 의 meta 셋(description·og·twitter)이 ₩2,400,000 인 채 남았는데
   게이트는 초록이었다. 그 파일은 엔티티 표기(&#8361;…)만 대조하고 있었고, 구가 목록엔 240 이 없었다.
   메타는 검색 결과·링크 미리보기로 나가는 «고객 노출 문구»다(문구 규칙이 '메타'를 명시). */
const OLD = [2800000, 2100000, 2400000].filter((v) => v !== WE && v !== WD);
const SCAN = ['index.html', 'inquiry.html', 'contract/v1-1.html', 'api/_kb.js', 'assets/advisor-kb.js',
  'automation/consultation/ScreenA_apply.html', 'docs/smartstore/상세페이지_원본.html', 'mypage.html'];
/* ★[PRICE_DERIVED 2026-08-30] 구가의 «파생 금액»(계약금 잔액 18만/14만/11만)도 잠복한다 —
   실사고 둘: mypage 미리보기 카드 140,000원 · _kb.js "14만원 그대로 인용" 지시 · ai-live-sim-ci 정답 잠금.
   총액 스캔은 admin.html 의 구가 계약 지원 UI(PRICE_2026_08 · 정당)를 봐줘야 하지만,
   파생 금액은 봐줄 정당한 자리가 없어 면제를 «같은 줄의 '인상 전' 명시»로만 좁힌다. */
const OLD_DEPOSIT = ['180,000원', '140,000원', '110,000원', '18만원', '14만원', '11만원', '140,000|14만'];
const SCAN_DEPOSIT = ['api/_kb.js', 'assets/advisor-kb.js', 'index.html', 'inquiry.html', 'mypage.html', 'scripts/ai-live-sim-ci.js'];
for (const f of SCAN) {
  let s; try { s = R(f); } catch { continue; }
  for (const o of OLD) {
    for (const form of [comma(o), String(o), `${man(o)}만`]) {
     /* ★첫 자리만 보지 않는다 — 한 파일에 사본이 여러 개라, 첫 개가 면제되면 나머지가 통째로 숨는다 */
     for (let i = s.indexOf(form); i >= 0; i = s.indexOf(form, i + 1)) {
      const line = s.slice(s.lastIndexOf('\n', i) + 1, s.indexOf('\n', i));
      /* 근거를 적어 둔 자리는 봐준다 — 근거 주석은 보통 **윗줄**에 있으므로 앞 400자까지 함께 본다.
         (그 줄만 보면 제 근거 주석을 제 발로 밟는다 — merge-guard 의 nochk 에서 두 번 겪은 일이다) */
      const around = s.slice(Math.max(0, i - 400), i + 120);
      if (/인상 전|PRICE_2026_08|보존|archive/.test(line) || /인상 전|PRICE_2026_08/.test(around)) continue;
      bad.push(`${f}: 인상 전 금액 「${form}」 이 남아 있다 — ${line.trim().slice(0, 90)}`);
     }
    }
  }
}

for (const f of SCAN_DEPOSIT) {   // [PRICE_DERIVED] 파생 금액 스캔 — 면제는 같은 줄 '인상 전' 명시뿐
  let s; try { s = R(f); } catch { continue; }
  for (const form of OLD_DEPOSIT) {
    for (let i = s.indexOf(form); i >= 0; i = s.indexOf(form, i + 1)) {
      const line = s.slice(s.lastIndexOf('\n', i) + 1, s.indexOf('\n', i));
      if (/인상 전/.test(line)) continue;
      bad.push(`${f}: 구가 파생 금액 「${form}」 이 남아 있다 — ${line.trim().slice(0, 90)}`);
    }
  }
}

/* ★★[AI_PRICE_LOCK 2026-09-05 /ai냄새 라운드 2 에서 잡음] AI «정답 잠금»은 맨숫자로 적힌다.
   이 게이트의 목적문은 「AI 상담사가 옛 가격을 답한다」를 막겠다고 적어 놓고, 정작 그것을 못 잡았다 —
   위 SCAN 은 «280만»·«2800000»·«2,800,000» 세 형태만 찾는데 정답 잠금은 /280/ · ['280'] 처럼
   **만 단위 없이** 적히기 때문이다. 실측으로 세 곳이 숨어 있었다:
     admin.html          /280/.test(r)          ← AI 가 «옳게» 330/250 을 답하면 실패하던 테스트
     ai-live-sim-ci L202 ['280']                ← #601 이 다섯을 고치며 놓친 한 줄
     ai-live-sim-ci L203 ['280', '25', …]
   ★구가를 정답으로 잠그면 «회귀했을 때 초록»이 된다. 검사가 거꾸로 서는 자리라 총액 스캔보다 위험하다.
   ★범위를 두 파일로 좁힌다 — 청첩장 SVG 의 width='280' 같은 무관한 맨숫자를 붉히지 않으려고. */
const SCAN_AILOCK = ['admin.html', 'scripts/ai-live-sim-ci.js'];
for (const f of SCAN_AILOCK) {
  let s2; try { s2 = R(f); } catch { continue; }
  s2.split('\n').forEach((line, i) => {
    /* ★표식·근거 주석은 «벗기고» 코드만 본다. 표식이 붙은 줄을 통째로 면제하면
       그 줄은 영영 안 보게 되어, 나중에 280 을 되돌려도 초록이 난다(내가 처음에 그렇게 짰다). */
    const code = line.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/.*$/, ' ');
    if (/인상 전|PRICE_2026_08/.test(code)) return;
    for (const o of OLD) {
      const bare = String(o / 10000);                       // 2800000 → '280'
      const lock = new RegExp(`(/${bare}[/|]|'${bare}'|'${bare}\\||\\|${bare}')`);
      if (lock.test(code)) bad.push(`${f}:${i + 1}: 구가 ${bare} 을 «AI 정답»으로 잠갔다 — ${line.trim().slice(0, 80)}`);
    }
  });
}

bad.forEach((b) => console.log('  ✖ ' + b));
console.log(bad.length ? `틀림 ${bad.length}건` : '가격 사본 전부 일치');
process.exit(bad.length ? 1 : 0);
