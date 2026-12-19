/* 원천끼리 어긋나는지 본다 — 식순 챗봇 KB ↔ 메인 KB ↔ 계약서  [KB_CROSS_TRUTH]
 *   node scripts/audit/kb-cross-truth.mjs
 *
 * ★왜 — 2026-09-13 점검 실측. 식순 챗봇(api/_ritual-kb.js)이 **이미 정해진 것**을
 *   「확정 전 정책」·「단정하지 말고」로 답하고 있었다. 셋 다 두 벌 중 한 벌만 고친 자리였다:
 *
 *     ①시간 연장 — 계약서 제8조 ④ 가 명문으로 정한다:
 *        「단축된 시퀀스 시간은 환불·연장의 대상이 되지 아니하며 … 하루 3팀 운영 구조상 당일 연장은 불가하다」.
 *        고객이 **서명한 조항**을 챗봇이 «아직 안 정해졌다»고 답하고 있었다.
 *     ②반려동물 — api/_kb.js 가 «케이지 동반 시 입장 가능»으로 정해 뒀는데 「가능·불가를 단정하지 말라」였다.
 *     ③음악 — 2026-08-03 «노래선정부분 완전삭제» 뒤에도 D-14 목록에 「음악 2곡 정하기」가 남아 있었다.
 *        같은 날 같은 목록에서 '베일 다운'은 지워졌다(VEIL_RETIRED) — 음악만 남은 것이다.
 *
 * ★kb-chatbot-truth 와 무엇이 다른가 — 그쪽은 «화면에 없는 기능을 있다고 하는가»(정적 챗봇 ↔ _kb.js)를 본다.
 *   이쪽은 «정해진 것을 안 정해졌다고 하는가»(식순 KB ↔ _kb.js·계약서)를 본다. 어긋나는 방향이 반대다.
 *
 * ★앵커가 사라지면 통과가 아니라 실패다 — 원천이 바뀌면 이 검사도 함께 고치라는 뜻이다(kb-chatbot-truth 와 같은 규칙).
 * 종료코드: 0 통과 · 1 어긋남
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const kb = read('api/_kb.js');
const advisor = read('assets/advisor-kb.js');   // 화면 챗봇이 그대로 읽어 주는 문장
const ritualRaw = read('api/_ritual-kb.js');
const contract = read('contract/v1-1.html').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

/* ★주석을 걷어내고 잰다 — 이 규칙들의 «근거»가 바로 그 파일 주석에 적혀 있어서,
   안 걷으면 검사가 **자기 설명문**을 위반으로 잡는다(2026-09-13 이 세션에서 두 번 당한 자기충돌). */
const ritual = ritualRaw.split('\n').filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');

/* [원천파일, 원천, 원천에 있어야 할 앵커, 검사 대상에 있으면 안 되는 꼴, 설명, 검사 대상(기본 식순 KB)]
   ★2026-09-19 여섯째 칸을 붙였다 — 종전에는 대상이 «식순 KB» 하나로 박혀 있어
     «api/_kb.js 자신이 계약서가 정한 것을 모른다고 답하는 경우»를 아예 못 봤다.
     실제로 그랬다: 계약서 제12조①이 인도 기한(2·4·6주)을 못 박고 지연배상까지 두었는데
     _kb.js 19장이 그것을 「상담에서 확정되는 항목(추측하지 말 것)」에 올려 두었다.
     서명한 조항을 «미정»이라 답하는 것 — [KB_SETTLED] 가 막으려던 바로 그 모양인데
     검사가 한쪽만 보고 있어서 초록이었다. */
const TARGETS = { ritual: () => ritual, kb: () => kb, advisor: () => advisor };
const RULES = [
  ['contract/v1-1.html', contract, '당일 연장은 불가하다',
    /시간 연장[^\n]{0,24}확정 전|연장[^\n]{0,16}(아직|미정|정해지지)/,
    '당일 시간 연장 — 계약서 8조 ④ 가 「불가」로 명문화했다. 서명한 조항을 «확정 전»이라 답하면 안 된다'],
  ['api/_kb.js', kb, '별도 현장 리허설은 없다',   /* [B2_HOME_26] 원천 문장 바뀜 — 뜻(정해진 공통 안내 · «확정 전» 아님)은 같다 */
    /리허설[^\n]{0,24}(확정 전|미정|아직)/,
    '리허설 — _kb.js 가 「별도 현장 리허설은 없다 · 연습하기 · 당일 동선은 디렉터」로 정해 뒀다'],
  ['api/_kb.js', kb, '케이지(이동장) 동반 시 입장 가능',
    /반려동물[^\n]{0,40}단정하지 말/,
    '반려동물 입장 — _kb.js 가 「케이지 동반 시 가능」으로 정해 뒀다. 정해지지 않은 것은 «식순 연출로 고르는 것»뿐이다'],
  ['api/_kb.js', kb, '순간마다 저희가 고른 곡 중에서 고르실 수 있고, 고르지 않으면 저희가 정한 곡이 흘러요',   /* [PREVIEW_LINK_SONGS_1101] 음악 문장 바뀜 — 뜻(숙제를 주지 않는다)은 같다 */
    /음악\s*\d*\s*곡[^\n]{0,24}정하(기|세요|시면)/,
    '음악 — 2026-08-03 곡 선정 폐지 · 2026-10-12 «입장» 음악만 두 분이 올린다([ENTRY_MUSIC_1012]). 그 밖의 음악은 저희가 고른 곡 중에서 고를 수 있고 안 고르면 저희가 정한 곡 — «음악 두 곡 정하기» 같은 숙제를 주면 안 된다'],

  /* ── 대상이 «api/_kb.js 자신»인 규칙 (2026-09-19) ────────────────────── */
  ['contract/v1-1.html', contract, '보정본(10장) · 예식 후 4주 이내',
    /결과물[^\n]{0,40}정확한 수령 시점|수령 시점[^\n]{0,30}(상담에서|확정 전|추측하지)/,
    '[KB_DELIV] 인도 기한 — 계약서 제12조①이 원본 2주·보정본 4주·영상 6주로 못 박았고 지연배상(0.1%/일)까지 있다. «상담에서 확정»이라 답하면 서명한 조항을 미정이라 말하는 것이다', 'kb'],
  /* ★이 규칙은 «없어야 할 꼴»이 아니라 «있어야 할 줄»을 본다 — 정규식으로는 «빠진 것»을 못 잡는다.
     그래서 wrong 에 함수도 받게 했다. 정규식으로 억지로 쓰면 아무것도 매칭하지 않는
     «늘 통과하는 죽은 검사»가 된다(실제로 처음 판이 그랬고, 반증해 보고 알았다). */
  ['contract/v1-1.html', contract, '무료 재보정을 제공한다',
    (t) => {
      const sec = (t.match(/## 14\. 결과물[\s\S]*?(?=\n## )/) || [''])[0];
      if (!sec) return '14장(결과물)을 못 찾았다 — 절 제목이 바뀌었으면 이 검사도 함께 고칠 것';
      if (!/20,000원/.test(sec)) return null;
      return /무료 재보정/.test(sec) ? null : '14장이 «컷당 20,000원»만 말하고 «무료 재보정 1회»가 없다';
    },
    '[KB_DELIV] 무료 재보정 — 계약서 제5조②가 «총 1회 무료»를 준다. 그 줄 없이 «컷당 20,000원»만 답하면 고객이 권리를 모르고 돈을 낸다', 'kb'],

  /* 화면 챗봇 — 「사진은 언제 받나요?」는 고객이 제일 많이 누르는 칩이다.
     2026-09-19 까지 그 답이 「상담·계약 단계에서 안내드립니다」 + escalate:true 였다.
     계약서가 기한으로 못 박고 지연배상까지 둔 질문을 «모른다»고 답하고 사람에게 넘기고 있었다. */
  ['contract/v1-1.html', contract, '보정본(10장) · 예식 후 4주 이내',
    (t) => {
      const m = t.match(/id: 'photo-when'[^}]*}/);
      if (!m) return "'photo-when' 칩을 못 찾았다 — id 가 바뀌었으면 이 검사도 함께 고칠 것";
      if (/escalate:\s*true/.test(m[0])) return '답이 있는 질문인데 escalate:true 로 사람에게 넘긴다';
      return /2주|4주|6주/.test(m[0]) ? null : '수령 기한(2·4·6주)을 말하지 않는다';
    },
    '[KB_DELIV] 챗봇 「사진은 언제 받나요?」 — 계약서 제12조①이 정한 기한을 그대로 답해야 한다', 'advisor'],
];

/* ★[KB_CONTRACT6_1218 J-1213-09 «바로 할 일»] 계약서 16조가 상담 지식(api/_kb.js)에 모두 다뤄졌나 — «있어야 할 줄» 검사.
   2026-12-13 실측: 5 · 10 · 11 · 13 · 15 · 16조 내용이 지식에 0줄이었다(«검수» · «불가항력» · «저작권» · «관할» 0) →
   상담 AI 가 그 조항을 물으면 지어내거나 넘길 수밖에 없었다. 1 · 2조(목적 · 당사자)는 답할 사실이 없어 뺀다.
   계약서 쪽 조 제목이 바뀌면 이 검사도 함께 고칠 것. */
const ART_TOPIC = { 3: /포함/, 4: /잔금/, 5: /제5조|재보정/, 6: /계약 체결|계약.{0,6}성립|전자서명/, 7: /청약철회/, 8: /예식일 변경/,
  9: /위약금/, 10: /불가항력/, 11: /잔금 미납/, 12: /제12조|보관/, 13: /저작권/, 14: /개인정보/, 15: /관할/, 16: /전자계약|완전합의|양도/ };
RULES.push(['contract/v1-1.html', contract, '제16조 기타',
  (t) => { const miss = Object.entries(ART_TOPIC).filter(([, re]) => !re.test(t)).map(([n]) => n + '조');
    return miss.length ? '계약서 ' + miss.join(' · ') + ' 내용이 상담 지식에 없다' : null; },
  '[KB_CONTRACT6_1218] 계약서 3 ~ 16조 — 상담 지식이 모든 조를 다뤄야 지어내지 않는다', 'kb']);

/* ★[KB_C6_HANDOFF_1218 2-0 12/18 20:59 · J-1213-09 원칙 2(대표님 12/14 18:58)] 15-2장(계약서 요약)의 위약금 · 감경 · 해제 숫자는
   «근거 표시 · 사람 확인 칸용» — 손님에게 숫자 · 조건을 말하지 말고 담당자에게 넘긴다. 장 끝 줄이 그 넘김 문장과
   «숫자 · 조건을 말하지 말고»를 품고 있어야 한다(AI 를 실제로 부르는 시험은 이 방에서 못 한다 · 지식 글로 막는다). */
RULES.push(['contract/v1-1.html', contract, '위약금 40% 감경',
  (t) => { const sec = (t.match(/## 15-2\.[\s\S]*?(?=\n## )/) || [''])[0];
    if (!sec) return '15-2장(계약서 요약)을 못 찾았다 — 절 제목이 바뀌었으면 이 검사도 함께 고칠 것';
    if (!/환불 · 위약금 · 해제 · 계약 조건 질문에는 숫자 · 조건을 말하지 말고/.test(sec)) return '위약금 · 해제 질문을 넘기라는 줄이 없다';
    if (/전해 두었어요/.test(sec)) return '위젯 자동 답에 «전해 두었어요»(전달 보장 없는 안심)가 있다 · HANDOFF_TRUTH';
    if (!/\[\[ESCALATE\]\]/.test(sec)) return '넘김에 [[ESCALATE]](확인된 인계 길)가 없다';
    /* ★[KB_C6_FIX_1218 3-1 사후 보류 · CEO 21:12 · 2-0 21:19 문구] 넘김 글에 시간 약속(«바로 이어») 0 · 끝 꼴 «자세한 건 계약서 n조» ·
       «내 경우» 계산 금지 · 답해도 되는 5 · 13 · 16조는 계약서 공개 문구 그대로(원문에 글자 그대로 있어야 함) · 나머지는 인용 금지 */
    if (/바로 이어/.test(sec)) return '넘김 글에 «바로 이어»(즉시 연결 약속)가 있다 · 실제 인계는 «인계 대기»에 쌓인다';
    /* ★[ADVISOR_NO_HANDOFF_1218 대표님 22:24 «웬만하면 상담사 연결은 없게 해» · CEO 22:30] 답 글에 «상담사 연결» 안내 0 · 계산 질문 답은 CEO 글 그대로 · 토큰 없음 */
    if (!sec.includes('«자세한 건 계약서 n조에 적혀 있어요.»로만 답하고 끝에 [[ESCALATE]]')) return '넘김 문장이 CEO 22:48 (ㄴ) «자세한 건 계약서 n조에 적혀 있어요.»만이 아니다 [ADVISOR_HANDOFF_LIST_1218]';
    if (/정해지면 안내드려요\.»로 답하고 끝에/.test(sec)) return 'A1 넘김에 «정해지면 안내» 빈 약속이 남았다(CEO 22:48 (ㄴ))';
    if (/상담 때 담당자/.test(sec)) return '15-2장에 «상담 때 담당자» 말이 남았다(CEO 22:40 A1) [ADVISOR_HANDOFF_LIST_1218]';
    if (!sec.includes('이때 답: «두 분 날짜에 맞춘 금액은 계약서 제7조 · 제9조 기준으로 정해져요. 기준 표는 홈 ‘자주 묻는 질문’에서 보실 수 있어요.» 이 글 하나만(토큰 없음')) return '«내 경우» 계산 질문 답이 CEO 22:30 글(토큰 없음)이 아니다';
    if (/먼저 물어보고 싶으시면|‘상담사 연결’을 눌러|상담사 연결을 도와드릴게요/.test(read('api/_kb.js'))) return '_kb.js 답 글에 «상담사 연결» 안내 문장이 남았다 [ADVISOR_NO_HANDOFF_1218]';
    if (!sec.includes('«자세한 건 계약서 n조에 적혀 있어요.» 로 끝낸다')) return '답해도 되는 줄 끝 꼴(넘김 아님)이 «자세한 건 계약서 n조에 적혀 있어요.» 가 아니다';
    if (!/‘내 날짜면 위약금 얼마’ · ‘지금 취소하면 얼마 돌려받나’처럼 두 분 경우의 금액 · 비율 · 날짜를 계산하지 않는다/.test(sec)) return '«내 경우» 계산 금지 줄이 없다';
        { /* 계산 질문 시험 한 줄(지식 글 기준 · AI 를 부르지 않는다): «내 날짜면 위약금 얼마?»에 지식이 시키는 답에 숫자 · % 가 없어야 하고, advisor.js 도 같은 답을 규칙 9 위에 둬야 한다 */
      const q = '내 예식이 3월 20일인데 지금 취소하면 위약금 얼마예요?';
      const ans = (sec.match(/이때 답: «([^»]*)»/) || ['', ''])[1];
      if (!ans) return `계산 질문(${q})에 지식이 시키는 답이 없다`;
      if (/\d|%|퍼센트|만 ?원/.test(ans.replace(/제\d+조/g, ''))) return `계산 질문(${q}) 답에 숫자 · 비율이 있다: ${ans}`;   // 조 번호(제9조)는 숫자 기준이 아니다 [ADVISOR_NO_HANDOFF_1218]
      const adv = read('api/advisor.js'), a = adv.indexOf('★계산 금지'), r1 = adv.indexOf('1. 아래 <지식>'), r9 = adv.indexOf('9. 에스컬레이션');
      const ban = adv.slice(a, adv.indexOf('\n', a));
      for (const w of ['6개월 전', '전액 환급이에요', '바로 연결해 드릴게요', '기준 숫자(개월 · 일 · % · «전액»', '«약 5개월 전까지는 전액 환급» 같은 기준 문장도 금지', '«기준은 환불 규정과 계약서에 적혀 있어요.»', '계약서 v1.21 원문 숫자만', '«약 180일»', '요율 · 금액(%, 원)은 말하지 않고', '«요율은 환불 규정 표에 있어요']) if (!ban.includes(w)) return `advisor.js 계산 금지 줄에 «${w}» 막는 말이 없다(COO 21:43 · 22:03 실측)`;   // [KB_C6_NONUM_1218] 기준 숫자도 0
      if (a < 0 || r1 < 0 || r9 < 0 || a > r1 || a > r9 || !adv.includes(ans)) return 'advisor.js 계산 금지 줄이 규칙 1 · 9 위에 없거나 지식 답과 글이 다르다(COO 21:37)';
      const nh = adv.indexOf('★연결 안내 문장 금지');
      if (nh < 0 || nh > r1) return 'advisor.js 에 «★연결 안내 문장 금지» 줄이 규칙 1 위에 없다 [ADVISOR_NO_HANDOFF_1218]';
      if (/먼저 물어보고 싶으시면|사람이 이어서 도와드리겠다고 안내/.test(adv)) return 'advisor.js 에 «상담사 연결» 안내 글이 남았다 [ADVISOR_NO_HANDOFF_1218]';
      const home = read('index.html');
      if (/if\(node\.escalate\)\{ ?showEscalation|else if\(j\.escalate\) ?showEscalation/.test(home)) return '홈이 답 끝 상담원 연결 카드를 다시 띄운다 [ADVISOR_NO_HANDOFF_1218]';
      /* ★[ADVISOR_HANDOFF_LIST_1218 CEO 22:40 · COO 추천대로] 넘김 목록 결정: A3 미정 글 · A4(d) 카톡 채널 한 줄 · A4(e) 토큰 없이 다른 말로 · A7 빈 답 · B 칩 escalate 0 · C1 inquiry 카드 없음 */
      const A3 = '아직 정해지지 않았어요.', kb = read('api/_kb.js'), chipsJs = read('assets/advisor-kb.js');
      if (!adv.includes(`«${A3}»`) || !kb.includes(`«${A3}»`)) return 'A3 미정 글이 advisor.js · _kb.js 에 없다 [ADVISOR_HANDOFF_LIST_1218]';
      { /* ★[VENUE_TBD_1218 대표님 12/18 23:34 «아직 미정이야, 장소는 계약을 안 했어» · CEO 23:36 · 2-0 23:37 목록] 옛 ADVISOR_A3_HOME_1218(«오시는 길 그대로»)은 근거 없는 정보라 은퇴 ·
           장소 · 주소 · 주차 · 교통 질문은 AI · 칩 · 홈 · 마이페이지 · 일정 화면 모두 한 글 · 원당 · 3호선 · 공영주차 · 전용 주차 · 환승 · GeoCoordinates · 지도 0 */
        const V = '장소는 확정되면 주소·주차·오시는 길을 안내드려요.';
        if (!adv.includes(`«${V}»`) || !kb.includes(`«${V}»`)) return `장소 통일 글 «${V}» 가 advisor.js · _kb.js 에 없다 [VENUE_TBD_1218]`;
        for (const id of ['loc-where', 'loc-transport', 'loc-detail']) if (!chipsJs.includes(`id: '${id}'`) || !new RegExp(`id: '${id}'[^\\n]*?answer: '${V.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}'`).test(chipsJs)) return `칩 ${id} 답이 장소 통일 글이 아니다 [VENUE_TBD_1218]`;
        const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
        const bad = /원당|3호선|공영주차|전용 주차|환승|GeoCoordinates|maps\/embed/;   // 식당 지도 링크(마이페이지 예식 후 식사 · 결정 B)는 장소가 아니라 따로 둔다
        for (const f of ['api/_kb.js', 'api/advisor.js', 'assets/advisor-kb.js', 'index.html', 'inquiry.html', 'mypage.html', 'schedule.html', 'parents.html', 'privacy.html'])
          { const m = strip(read(f)).match(bad); if (m) return `${f} 에 장소 구체 정보 «${m[0]}» 가 남았다(장소 계약 전) [VENUE_TBD_1218]`; }
        if (/향동/.test(strip(kb).replace(/고양지원/g, '')) || /향동/.test(strip(chipsJs))) return 'AI 지식 · 칩에 동네 이름(향동)이 남았다 · 장소 질문은 통일 글만 [VENUE_TBD_1218]';
        if (/map\.naver|google\.com\/maps/.test(strip(read('index.html')))) return '홈에 스튜디오 지도 링크가 남았다 [VENUE_TBD_1218]';
        if (!strip(read('index.html')).includes(`<span class="access-value">${V.replace('주소·주차·오시는', '<span style="white-space:nowrap">주소·주차·오시는</span>')}</span>`)) return `홈 «오시는 길» 칸이 통일 글 한 줄이 아니다 [VENUE_TBD_1218]`;   // 가운뎃점이 줄 머리에 서지 않게 묶음(390 실측)
        /* ★[VENUE_TBD_1218 CEO 23:40 A] 고객 화면에 동네 이름(향동) 0 · 바닥글 사업자 칸 · 계약서 · 식당 목록(dining-data · 결정 B 보관)은 뺀다 */
        for (const f of ['index.html', 'inquiry.html', 'mypage.html', 'schedule.html', 'parents.html', 'privacy.html', 'guide.html', 'shared/venue.js', 'automation/consultation/ScreenA_apply.html'])
          { const t = strip(read(f)).split('\n').filter((l) => !/class="f-copy"/.test(l)).join('\n'); const m = t.match(/.{0,20}향동.{0,20}/); if (m) return `${f} 고객 화면에 동네 이름 «${m[0].trim()}» 가 남았다 [VENUE_TBD_1218 A]`; }
        /* ★[VENUE_TBD_1218 CEO 23:40 B] 예식 후 식사 추천은 장소 확정까지 닫힘 · 스위치 한 줄(DINE_OPEN) */
        { const mp = read('mypage.html');
          if (!/^var DINE_OPEN = false;/m.test(mp)) return '마이페이지 DINE_OPEN 스위치가 false 가 아니다(장소 확정 전) [VENUE_TBD_1218 B]';
          if (!mp.includes("if(!DINE_OPEN){ _miniToast('장소가 확정되면 열려요'); return; }") || !mp.includes("!DINE_OPEN?'장소가 확정되면 열려요':")) return '예식 후 식사 진입점(줄 · 하객 안내 칩)이 닫혀 있지 않다 [VENUE_TBD_1218 B]';
          if (!read('assets/dining-data.js')) return '식당 목록(dining-data.js)은 지우지 않고 보관한다 [VENUE_TBD_1218 B]'; }
        if (!/휠체어 · 유아\(수유실 등\): «아직 정해지지 않았어요\.» /.test(kb) || !kb.includes('참석 코드는 «아직 정해지지 않았어요.»')) return '휠체어 · 유아 · 참석 코드 글이 «아직 정해지지 않았어요.»만이 아니다';
      }
      if (/상담 때 안내해 드려요\.» \[H4_ADDR|주차 · 휠체어 · 유아\(수유실 등\): «상담 때/.test(kb)) return '미정 항목에 옛 «상담 때 안내해 드려요»가 남았다(A3)';
      if (!adv.includes('«사람과 직접 이야기하고 싶으시면 카카오톡에서 ‘모먼트에디트’ 채널로 남겨 주세요.»')) return 'A4(d) 카톡 채널 한 줄이 없다';
      if (/\(e\) \[ESC_STUCK/.test(adv) || !/토큰을 붙이지 말고, 같은 설명을 되풀이하지 않고 다른 말/.test(adv)) return 'A4(e) 가 아직 토큰(넘김)이다';
      if (!adv.includes("text = '잠깐 연결이 원활하지 않았어요. 한 번 더 물어봐 주시겠어요?';") || adv.includes('정확한 안내를 위해 상담사 연결을 도와드릴게요')) return 'A7 빈 답 글이 «잠깐 연결이 원활하지 않았어요. 한 번 더 물어봐 주시겠어요?» 가 아니다 [ADVISOR_RETRY_1218]';
      /* ★[ADVISOR_KAKAO_VAGUE_1218 대표님 23:35 · CEO 23:37] 정말 애매할 때(지식에 없는 새 사실 · 수치 불확실 · 서비스 밖)만 답 끝 카톡 한 줄 · 돈 · 확정은 «계약서 n조» 그대로 · 버튼 · 카드 없음 */
      { const KV = '«이 부분은 정확히 안내드리기 어려워요. 카카오톡에서 ‘모먼트에디트’ 채널로 남겨 주시면 확인해 드릴게요.»';
        if (!adv.includes(KV)) return '애매할 때 카톡 한 줄이 프롬프트에 없다 [ADVISOR_KAKAO_VAGUE_1218]';
        if (!/SERVICE_UNKNOWN_1219[^\n]*«해 드려요» · «안 해 드려요»로 단정하지 않습니다[^\n]*«정말 애매할 때» 카카오톡 한 줄/.test(adv)) return '지식에 없는 서비스 여부를 단정하지 않는다는 줄이 없다 [SERVICE_UNKNOWN_1219]';
        /* ★[ADV_NO_INNER_1219 CEO 00:58 · COO 실측 «저희 <지식>에 없는 부분이라»] 안쪽 이름은 손님 글에 없다 — 규칙 + 출력 거르기(실제로 돌려 잰다) */
        if (!/SERVICE_UNKNOWN_1219[^\n]*«○○는 저희가 아직 안내해 드릴 수 없는 부분이에요\.» 꼴/.test(adv) || !/★안쪽 이름 금지\(\[ADV_NO_INNER_1219\]/.test(adv)) return '안쪽 이름 금지 규칙 · «저희가 아직 안내해 드릴 수 없는 부분» 꼴이 없다 [ADV_NO_INNER_1219]';
        { const fn = (adv.match(/function innerClean\(t\) \{[\s\S]*?\n\}\n/) || [''])[0];
          if (!fn || !/\n    text = innerClean\(text\);/.test(adv)) return '출력 거르기 innerClean 이 답에 걸려 있지 않다 [ADV_NO_INNER_1219]';
          const innerClean = new Function(fn + '; return innerClean;')();
          const o = innerClean('대리운전은 저희 <지식>에 없는 부분이라 [SERVICE_UNKNOWN_1219] H4_REFUND 원칙(규칙 9 참고) ★계산 금지. [[ESCALATE]]');
          if (/<|지식>|_1219|H4_REFUND|규칙 9|★/.test(o) || !o.includes('[[ESCALATE]]')) return `출력 거르기가 안쪽 이름을 남기거나 토큰을 지웠다: ${o} [ADV_NO_INNER_1219]`;
          { const n2 = innerClean('답이에요(규칙 9 (a)).'); if (n2 !== '답이에요.') return `출력 거르기가 괄호 안 괄호를 못 거른다: ${n2} [ADV_NO_INNER_1219 · 3-1 01:13]`; }
          for (const keep of ['드레스코드(규칙은 따로 없어요)는 자유예요.', '하객은 35명까지(규칙상 최대) 가능해요.', 'D-149 · 4K · 1:1 · A/B · 330만 원'])   // 3-1 01:08 손님 글은 그대로
            if (innerClean(keep) !== keep) return `출력 거르기가 손님 글을 줄였다: ${keep} → ${innerClean(keep)} [ADV_NO_INNER_1219]`; }
        /* ★[DINE_TBD_1219 CEO 00:58] 식사 장소 말 빼기 — 마이페이지 «예식 후 식사» 닫힘(VENUE_TBD_1218 B)과 같은 말 */
        if (!/★식사 장소 말하지 않음\(\[DINE_TBD_1219\][^\n]*«장소가 확정되면 인근 식당을 안내해 드려요\.» 한 줄/.test(adv)) return '식당 · 식사 장소 질문 한 줄 규칙이 없다 [DINE_TBD_1219]';
        if (/하객용 화면\(식사 장소 확인/.test(kb) || !/★\[DINE_TBD_1219 CEO 00:58\] 지금은 장소 계약 전이라 «예식 후 식사»가 닫혀 있다/.test(kb)) return 'KB 가 아직 하객 화면에서 식사 장소를 확인한다고 말한다 [DINE_TBD_1219]';
        /* ★[TIDY_1219 3-0 12/19 · 대표님 18:28 «일 미비된 거 전부»] 쌓인 정리 — 빈 약속 · 닫힌 식사 안내 · 계산 금지 숫자 · 부케 소개 */
        { const home = read('index.html').replace(/<!--[\s\S]*?-->/g, ''), mp = read('mypage.html');
          if (/상담에서 자세히 안내드려요|미리 나눠 안내드릴게요/.test(kb + chipsJs)) return 'KB · 칩에 빈 약속(상담에서 자세히 · 미리 나눠 안내)이 남았다 [TIDY_1219]';
          if (/식당·카페 후보를 안내해 드립니다/.test(kb)) return 'KB 에 닫힌 식당 후보 안내 줄이 남았다 [TIDY_1219 · DINE_TBD_1219]';
          if (/예식 후 식사 안내/.test(home)) return '홈(JSON-LD · 가격 칸 포함)에 «예식 후 식사 안내»가 남았다 [TIDY2_1219 · 3-0 19:02]';
          if (/예식 후 식사 안내(까지|를 하나로)/.test(kb + chipsJs + home)) return '«예식 후 식사 안내까지 포함»이 남았다(식사 닫힘과 어긋남) [TIDY_1219]';
          if (/10% 변경 수수료/.test(kb)) return 'KB 에 변경 수수료 요율 숫자가 남았다(★계산 금지와 어긋남) [TIDY_1219]';
          if (!mp.includes("tail:(DINE_OPEN?'':'장소가 확정되면 열려요')")) return '마이페이지 준비 목록 «예식 후 식사» 꼬리가 닫힘 글이 아니다 [TIDY_1219]';
          { /* 3-1 18:48 — 실제로 그려 본다: PM_TL 에 없으면 _pmRowH 가 꼬리를 비운다 */
            const tl = (mp.match(/var PM_TL=\[[^\]]*\];/) || [''])[0], fn = (mp.match(/function _pmRowH\(o\)\{[^\n]*?\}(?=\s*\/\/)/) || [''])[0];
            const row = (mp.match(/\{ id:'mp_diningStart'[^\n]*?\},/) || [''])[0].replace(/,\s*$/, '');
            if (!tl || !fn || !row) return '준비 목록 그리기 코드를 못 찾았다 [TIDY_1219]';
            const draw = (open) => new Function('DINE_OPEN', '_dDone', '_dSkip', '_pmMd', '_pmNmH', 'escapeHtml', tl + fn + '; return _pmRowH(' + row + ');')(open, false, false, (x) => x, (n) => n, (x) => String(x));
            if (!/<span class="pm-tl">장소가 확정되면 열려요<\/span>/.test(draw(false))) return '닫힌 동안 준비 목록 줄에 «장소가 확정되면 열려요»가 안 보인다(PM_TL) [TIDY_1219]';
            if (/장소가 확정되면 열려요/.test(draw(true))) return '열린 뒤에도 닫힘 꼬리가 보인다 [TIDY_1219]'; }
          if (!/단 <지식>에 있는 소개\(예: 생화 부케는 협력 플로리스트 소개/.test(adv)) return '예식 밖 수배 거절이 지식에 있는 소개(부케)까지 막을 수 있다 [TIDY_1219]'; }
        /* ★[REC_13_1219 CEO 16:06 ②] 녹화본 · 끊김 = «계약서 제13조에 정리돼 있어요.»만 · 서버 규칙 · 칩 · KB 셋 다 단정 없음 */
        { const m = chipsJs.match(/id: 'digital-record'[^\n]*?answer: '([^']*)'/);
          if (!m || m[1] !== '계약서 제13조에 정리돼 있어요.') return `칩 digital-record 가 13조 한 줄이 아니다 [REC_13_1219]: ${m && m[1]}`;
          if (!/★녹화본 · 끊김\(\[REC_13_1219\][^\n]*«계약서 제13조에 정리돼 있어요\.» 한 줄로만/.test(adv)) return '서버 규칙에 녹화본 13조 한 줄이 없다 [REC_13_1219]';
          if (/녹화본은 제공하지 않|녹화본[^.\n]{0,10}따로 (제공하지 않|없)/.test(kb + chipsJs)) return 'KB · 칩에 녹화본 단정(안 줌)이 남았다 [REC_13_1219]'; }
        /* ★[OUTSIDE_DECLINE_1219 대표님 09:46 · CEO 09:47] 예식 밖 수배(대리운전 · 택시 · 식당 예약 대행)는 정해진 거절 한 줄 · 애매 줄 · 넘김 없음 · KB 사실 한 줄 */
        if (!/★예식 밖 수배는 정중히 거절\(\[OUTSIDE_DECLINE_1219\][^\n]*«대리운전·식당 예약 같은 예식 밖 수배는 저희가 도와드리지 않는 부분이에요\. 양해 부탁드려요\.»[^\n]*카카오톡 한 줄 · \[\[ESCALATE\]\] 를 붙이지 않고/.test(adv)) return '예식 밖 수배 거절 한 줄 규칙이 없다 [OUTSIDE_DECLINE_1219]';
        if (/SERVICE_UNKNOWN_1219[^\n]*\(예: 대리운전/.test(adv)) return 'SERVICE_UNKNOWN 예시에 대리운전이 남아 애매 줄로 간다 [OUTSIDE_DECLINE_1219]';
        if (!/★\[OUTSIDE_DECLINE_1219[^\n]*예식 후 식당은 스튜디오 밖\(외부\)이다\. 대리운전 · 택시 · 식당 예약 대행/.test(kb)) return 'KB 에 «식당은 외부 · 밖 수배 안 함» 사실이 없다 [OUTSIDE_DECLINE_1219]';
        /* ★[DINE_TBD_1219 · 3-1 01:08 ①] 서버 = 칩 — 칩(assets/advisor-kb.js)도 식당 안내 말 0 · 식사 칩 넷은 «장소가 확정되면 인근 식당을 안내해 드려요.» */
        for (const id of ['extra-dining', 'dining-how', 'dining-menu', 'dining-allergy']) {
          const m = chipsJs.match(new RegExp("id: '" + id + "'[^\\n]*?answer: '([^']*)'"));
          if (!m || !m[1].includes('장소가 확정되면 인근 식당을 안내해 드려요.')) return `칩 ${id} 에 장소 확정 한 줄이 없다 [DINE_TBD_1219]`; }
        if (/후보를 안내해 드립니다|마이페이지에서 마음에 드는 곳|식당 제안과 예약 안내|식당별로 볼 수|식당 선정 시/.test(chipsJs)) return '칩이 아직 식당을 안내한다 [DINE_TBD_1219]';
        { const home = read('index.html').replace(/<!--[\s\S]*?-->/g, '');   // [DINE_TBD_1219 · COO 01:09 ③] 홈 카드 · FAQ · JSON-LD 도 같은 말(주석 빼고 잰다)
          if ([home, chipsJs, kb].some((t) => /2\.5~4만|90~140만|50~70만|1인 [0-9.~]+만 원대/.test(t))) return '인근 식당 가격 숫자가 홈 · 칩 · KB 에 남았다 [DINE_TBD_1219 CEO 23:36 · COO 01:10]';
          if (/식당·카페 후보|마이페이지에서 인근 식당|총 예상 비용/.test(home) || (home.match(/장소가 확정되면 인근 식당을 안내해 드려요\./g) || []).length < 3) return '홈이 아직 식당을 안내한다(카드 · FAQ · JSON-LD) [DINE_TBD_1219]'; }
        /* ★[HANDOFF_NO_CODE_1219 CEO 00:58 «넘김 폼도 ㋮ 기준»] 상담원 연결 실패 글에 코드 없음 · 코드는 콘솔 */
        { const w2 = read('assets/advisor-widget.js');
          if (/남겨 주세요 \(코드|'남겨 주세요 \(코드 ' \+ r\.code/.test(w2) || !w2.includes("console.warn('[advisor] handoff fail', r.code)")) return '상담원 연결 실패 글에 코드가 남았다 [HANDOFF_NO_CODE_1219]'; }
        if (!/돈 · 확정 질문[^\n]*«계약서 n조» 글만 쓰고 이 줄을 붙이지 않습니다/.test(adv)) return '돈 · 확정 질문에 카톡 줄을 붙이지 않는다는 줄이 없다 [ADVISOR_KAKAO_VAGUE_1218]';
        if (!/^2\..*★정말 애매할 때의 카카오톡 한 줄/m.test(adv) || !/^6\..*★정말 애매할 때의 카카오톡 한 줄/m.test(adv)) return '규칙 2 · 6 이 애매할 때 카톡 한 줄로 이어지지 않는다 [ADVISOR_KAKAO_VAGUE_1218]';
        const wid = read('assets/advisor-widget.js');   // COO 23:59 (가) 계약 손님 쪽 답 끝 카드는 C1 지금대로 · inquiry 만 noEscCard
        if (!wid.includes('if (j.escalate && !CFG.noEscCard) showEscalation();') || !/noEscCard:\s*true/.test(read('inquiry.html'))) return '답 끝 카드 갈래가 C1 과 다르다 [ADVISOR_KAKAO_VAGUE_1218]'; }
      /* ★[ADVISOR_RETRY_1218 대표님 23:36 ㋮ · CEO 23:37] 기술 실패는 손님 모르게 한 번 더 · 그래도 실패면 한 글(카톡 줄 없음) · 홈 인라인 · 파일판 같은 글 */
      { const RM = "'잠깐 연결이 원활하지 않았어요. 한 번 더 물어봐 주시겠어요?'";
        for (const f of ['index.html', 'assets/advisor-widget.js']) { const t = read(f);
          if (!t.includes(RM)) return `${f} 기술 실패 글이 없다 [ADVISOR_RETRY_1218]`;
          if (!/tries\s*<\s*2\s*&&\s*aiRetry\(res\.status/.test(t) || !/tries\s*<\s*2\s*&&\s*aiRetry\(0/.test(t)) return `${f} 자동 재시도 한 번이 없다 [ADVISOR_RETRY_1218]`;
          { const fo = (t.match(/var failOut\s*=\s*function[\s\S]*?\n\s*};/) || [''])[0];   // CEO 23:56 손님 화면은 ㋮ 글 그대로 · 코드 X · 카드 X
            if (!fo || /\(코드|showEscalation|escalateOrBook|showBooking/.test(fo) || !/addMsg\(AI_RETRY_MSG,\s*'bot'\)/.test(fo)) return `${f} 마지막 실패가 ㋮ 글 한 줄이 아니다(코드 · 카드) [ADVISOR_RETRY_1218]`; }
          if (/아래에서 디렉터와 이어서 상담하실 수 있어요/.test(t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''))) return `${f} 옛 실패 글 «아래에서 디렉터와 이어서 상담하실 수 있어요» 가 남았다 [ADVISOR_RETRY_1218]`; } }
      if (/escalate:\s*true/.test(chipsJs)) return '칩 답에 escalate 가 남았다(B4)';
      for (const id of ['video-style', 'video-length', 'result-other', 'special-pet', 'dining-allergy', 'special-pregnant', 'time-late', 'time-arrive', 'attire-outside', 'loc-where', 'loc-transport', 'loc-detail', 'guest-elder', 'special-foreign']) {
        const m = chipsJs.match(new RegExp("id: '" + id + "'[^\\n]*?answer: '([^']*)'"));
        if (!m) return `칩 ${id} 를 못 찾았다`;
        if (/상담에서 (안내|도와|정리)|상담 확정 후|상담 때 안내/.test(m[1])) return `칩 ${id} 답이 아직 상담으로 미룬다(B1 · B2 · B3 · A3): ${m[1].slice(0, 40)}`;
      }
      if (!chipsJs.includes("'반려동물은 케이지(이동장)에 넣어 오시면 함께 입장할 수 있어요. 화동처럼 식순에 역할이 있으면 케이지 없이도 돼요.'")) return '칩 반려동물 답이 지식(B3_Q12)과 다르다(B2)';
      /* ★[ADVISOR_ART_TOPIC_1218 CEO 22:43 ②] 계산 질문 조항은 주제별 · 조 제목이 계약서 원문과 맞아야 한다 · 칩 위약금 답은 서버 글과 같다(3-0 (가)) */
      const cNS = contract.replace(/<[^>]+>/g, ' ').replace(/\s+/g, '');
      for (const [n, t] of [[7, '청약철회및무상취소'], [8, '계약의변경'], [9, '위약금']]) if (!cNS.includes(`제${n}조${t}`)) return `계약서 제${n}조 제목이 «${t}»가 아니다 — 주제별 조항 안내를 다시 볼 것`;
      for (const w of ['취소 · 환불 금액은 «계약서 제7조 · 제9조 기준으로»', '날짜 변경 수수료는 «계약서 제8조 기준으로»', '위약금은 «계약서 제9조 기준으로»']) if (!adv.includes(w) || !kb.includes(w)) return `주제별 조항 «${w}» 가 advisor.js · _kb.js 에 없다 [ADVISOR_ART_TOPIC_1218]`;
      if (!chipsJs.includes("'취소 기준은 예식일까지 남은 날짜에 따라 달라져요. 두 분 날짜에 맞춘 금액은 계약서 제9조 기준으로 정해져요. 기준 표는 홈 ‘자주 묻는 질문’에서 보실 수 있어요.'")) return '칩 위약금 답이 서버 위약금 글과 다르다(3-0 (가))';
      /* ★[ADVISOR_FIX3_1218 CEO 23:04] ① 휠체어 시설 미정 글이 맨 앞 · 단정 X ② 취소 · 환불 = 7 · 9(기본) · 위약금만 9 ③ «정확한 금액은 상담에서» 0 */
      { const el = (chipsJs.match(/id: 'guest-elder'[^\n]*?answer: '([^']*)'/) || [])[1] || '';
        if (!el.startsWith('휠체어·엘리베이터 같은 시설 세부 사항은 아직 정해지지 않았어요.') || /오실 수 있어요/.test(el)) return '칩 어르신 답이 시설 미정 글로 시작하지 않거나 «오실 수 있어요» 단정이 있다(CEO 23:04 ①)';
        if (!kb.includes('맨 앞에 «휠체어·엘리베이터 같은 시설 세부 사항은 아직 정해지지 않았어요.»') || !kb.includes('«네, 오실 수 있어요»처럼 된다고 단정하지 않는다')) return '지식 어르신 · 휠체어 줄이 CEO 23:04 ① 꼴이 아니다';
        if (!/질문에 «위약금»이라는 말이 있을 때만 «계약서 제9조 기준으로»/.test(adv) || !ans.includes('제7조 · 제9조')) return '계산 질문 기본 조항이 «제7조 · 제9조»가 아니다(CEO 23:04 ② · COO 실측)';
        if (/정확한 금액은 상담에서 확인해 드려요/.test(chipsJs + kb.replace(/«정확한 금액은 상담에서 확인해 드려요» 약속 걷음/, ''))) return '«정확한 금액은 상담에서 확인해 드려요» 약속이 남았다(CEO 23:04 ③)'; }
      if (/함께 확인해 안내드릴게요/.test(chipsJs)) return '칩에 «함께 확인해 안내드릴게요»(확인 약속)가 남았다';
      if (!/noEscCard: true/.test(read('inquiry.html')) || !/j\.escalate && !CFG\.noEscCard/.test(read('assets/advisor-widget.js'))) return 'inquiry 답 끝 카드 끄기(C1)가 없다';
    }
    const contractNS = contract.replace(/\s+/g, '');   // 원문 태그(<strong>) 자리에 빈칸이 끼므로 빈칸을 빼고 견준다
    const lines = sec.split('\n').filter((l) => /^- 제\d+조/.test(l));
    for (const l of lines) {
      const n = +l.match(/^- 제(\d+)조/)[1];
      if ([13, 16].includes(n) || /^- 제5조① /.test(l)) {   // 답해도 되는 줄 = 5조① · 13조 · 16조 (5조③ 하자는 인용 금지)
        if (!/공개 문구 그대로/.test(l)) return `제${n}조 줄이 «공개 문구 그대로»가 아니다`;
        const q = (l.match(/«([\s\S]*)»/) || ['', ''])[1];
        for (const piece of q.split(/ (?=[①②③④⑤⑥⑦⑧⑨⑩] )/)) {
          const bits = piece.replace(/\s+/g, ' ').trim().split(/(?<=[.)」]) /);   // 원문은 문장 사이에 태그 · 줄바꿈이 끼어 있다 · 문장 단위로 원문에 있는지 본다
          for (const b of bits) if (b.length > 8 && !contractNS.includes(b.replace(/\s+/g, ''))) return `제${n}조 «그대로» 줄에 원문에 없는 글이 있다: ${b.slice(0, 40)}`;
        }
      } else if (!/답에 인용 금지 · 근거 표시용/.test(l)) return `제${n}조 줄에 «답에 인용 금지 · 근거 표시용»이 없다`;
    }
    if (lines.length < 7) return `15-2장 조 줄이 ${lines.length}줄 · 일곱 줄이어야 한다`;
    return null; },
  '[KB_C6_HANDOFF_1218] 위약금 · 40% · 20% · 해제 질문 — 숫자를 말하지 않고 담당자에게 넘긴다', 'kb']);

const bad = [], ok = [];
for (const [srcName, src, anchor, wrong, why, targetName = 'ritual'] of RULES) {
  const target = TARGETS[targetName]();
  if (!src.includes(anchor)) {
    bad.push(`원천(${srcName})에서 「${anchor}」를 못 찾았다 — 원천이 바뀌었으면 이 검사도 함께 고칠 것`);
    continue;
  }
  const m = typeof wrong === 'function' ? wrong(target) : target.match(wrong);
  const hit = m && (typeof m === 'string' ? m : m[0]);
  if (hit) bad.push(`${why}\n        ${targetName === 'kb' ? 'api/_kb.js' : targetName === 'advisor' ? 'assets/advisor-kb.js' : '식순 KB'}: 「…${String(hit).slice(0, 90)}…」`);
  else ok.push(why.split(' — ')[0]);
}

ok.forEach(o => console.log(`  ok ${o}`));
bad.forEach(b => console.log(`  ❌ ${b}`));
console.log(`\n[KB_CROSS_TRUTH] 규칙 ${RULES.length}개 — 통과 ${ok.length} · 어긋남 ${bad.length}`);
if (bad.length) console.log('  단일 진실원은 api/_kb.js 와 계약서다. 식순 KB 를 그쪽에 맞춘다(반대가 아니다).');
process.exit(bad.length ? 1 : 0);
