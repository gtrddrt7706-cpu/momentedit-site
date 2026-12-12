// «가족 · 친구 스냅» — 친구들과 자유롭게 · 구도는 가족만 [PHOTO_FRIEND] [PHOTO_FAMILY_ONLY] (2026-09-26 사장님 G1·G2·G3)
//   사장님 원문: «단체사진 계획된거 전부 가족들과 찍고 후에 친구들과 자유스럽게 찍데 촬영작가님에게 도움요청 그걸 대략적으로 적을수있게만»
//   화면 · 저장 · 통과 · 확인서 · 관리자 · 당일 콘솔이 같은 칸(photoFriend)을 말하는지 잰다. 서버 동작은 automation/tests/photo-friend.test.js.
//   ★guideinfo 는 트랙 통째 교체다 — 한 곳이라도 빠지면 «저장됐어요»인데 지워진다(photoWish · photoCaller 가 겪은 사고).
//   ★[SERVED_OURS] 원천을 못 찾으면 «틀렸다(1)»가 아니라 «못 쟀다(2)».
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (r) => { try { return fs.readFileSync(path.join(ROOT, r), 'utf8'); } catch (e) { return null; } };
const my = read('mypage.html'), adm = read('admin.html'), con = read('console.html'), gs = read('automation/platform/80_production.gs');
if (!my || !adm || !con || !gs) { console.log('━━ photo-friend — 원천 파일을 못 찾았습니다 · 재지 못했습니다'); process.exit(2); }
const bad = [], okn = [];
const t = (c, m) => (c ? okn : bad).push(m);
const slice = (src, a, b) => { const i = src.indexOf(a); if (i < 0) return ''; const j = src.indexOf(b, i + a.length); return j < 0 ? '' : src.slice(i, j); };

// G3 — 구도 목록은 가족만
const presets = slice(my, 'var PHOTO_PRESETS=[', '];');
t(!!presets, '구도 목록(PHOTO_PRESETS)을 찾았다');
t(presets.indexOf("n:'친구들과'") === -1 && presets.indexOf("n:'직장·지인과'") === -1, '구도 목록에 «친구들과»·«직장·지인과»가 없다(계획된 구도는 전부 가족 · G3)');
t(my.indexOf('placeholder="직접 추가 (예: 대학 동기)"') === -1, '«직접 추가» 예시가 친구 무리가 아니다');

// G1·G2 — 친구들과 자유롭게 한 칸 · 서버가 알 때만
const rp = slice(my, 'function renderPhoto(box){', '\nfunction ');
t(/if\(PHOTOFLOW\.friendOk\)\{[\s\S]{0,400}(친구들과 자유롭게|사진작가에게 부탁할 것)[\s\S]{0,900}id="mp_photoFriend"/.test(rp), '화면 — «친구들과 자유롭게» 칸은 서버가 알 때만(friendOk) 그린다');
t((rp.match(/<textarea|<input/g) || []).length > 0 && (rp.match(/id="mp_photoFriend"/g) || []).length === 1, '친구 칸은 하나(G2 «대략 적을 수 있게만»)');
t(rp.indexOf('mp_pcBride') > -1 && rp.indexOf('mp_photoFriend') > rp.indexOf('mp_pcBride'), '자리 — «불러 모아 주실 분» 뒤(가족 → 친구 순서)');
t(/!!p\.photoFriendOk[,)]/.test(my) && /function startPhotoFlow\(gi, rd, dig, fok(, meal)?\)/.test(my) && /friendOk:!!fok/.test(my), '여는 곳이 서버 표시(photoFriendOk)를 넘긴다');
t(/data:function\(\)\{ return \{s:PHOTOFLOW\.sel, w:PHOTOFLOW\.wish, u:PHOTOFLOW\.share, c:PHOTOFLOW\.caller, f:PHOTOFLOW\.friend\}; \}/.test(my), '«바뀐 게 있나» 판정에 친구 칸이 들어 있다');
const sp = slice(my, 'function savePhoto(){', '\n}');
t(/photoFriend:PHOTOFLOW\.friendOk \? /.test(sp), '사진 화면 저장 — 서버가 알 때만 싣는다(옛 서버엔 undefined → 빠진다)');
const gc = slice(my, 'function wireGuideInfoEditor(box, gi){', '// 공개 방식');
t(/photoFriend: gi\.photoFriend \? String\(gi\.photoFriend\) : undefined/.test(gc), '좌석 화면 저장 — 친구 부탁을 그대로 실어 보낸다(트랙 통째 교체로 지워지지 않게)');
const cf = slice(my, 'function prodConfirmHtml(', '\nfunction ');
t(/var _phF=String\(gi\.photoFriend\|\|''\)\.trim\(\)/.test(cf) && /\|\|_phF\|\|_phCg\|\|_phCb\|\|_phS\)\{ var _pv='전체 하객'/.test(cf) && /불러 모아 주실 분 · /.test(cf) && /추가 촬영 · /.test(cf), '예식 확인서 — 친구 부탁 · 불러 모아 주실 분이 «가족 · 친구 스냅» 줄에 붙는다(그것만 있어도 줄이 선다 · [PHOTO_EMPTY_SAVE])');
// [PHOTO_FRIEND_ROW] 2026-09-26 통합 점검 L2 — 예식 준비 행도 같은 판정: 부탁만 적은 부부가 확인서엔 적히는데 행은 «구도 고르기»(✓ 없음)였다
const pd = slice(my, 'function productionDashHtml(', '\nfunction ');
// [PHOTO_EMPTY_SAVE 2026-09-27 지시문 6편 3부 2] 구도가 없으면 요청 · 친구 부탁 · 불러 모아 주실 분 · 하객 사진 링크 무엇이든 «완료 · 수정» + ✓ (종전 «요청 N개» 갈래는 뺐다)
t(/_frB2=!!String\(_gpB2\.photoFriend\|\|''\)\.trim\(\)/.test(pd) && /done: !!\(_phB2\|\|_fxB2\|\|_frB2\|\|_ocB2\)/.test(pd)
  && /_any=!!\(_fxB2\|\|_frB2\|\|_ocB2\)/.test(pd) && /\(_any\?TRK_DONE_LBL:'구도 고르기'\)/.test(pd) && /\(_ph\.length\|\|_any\)\?'완료':''/.test(pd) && pd.indexOf("('요청 '+_wc+'개')") === -1,
  '예식 준비 행 — 친구 부탁 · 요청 · 불러 모아 주실 분 · 링크만 적어도 ✓ · 「완료 · 수정」(확인서와 같은 판정 · 버튼 122px 레일 안)');

// [PHOTO_FLOW_LINE] 첫눈에 뼈대 · [PHOTO_FRIEND_EX] 누르면 담기는 예시(칸은 하나 그대로)
// ★[PHOTO_DAY_STEPS 2026-09-27 사장님] 흐름 줄(알약 셋)은 그날 차례 번호 줄로 바뀌었다 — 차례 순서가 엔진(ritual-cue 단체 사진 큐)과 같은지 잰다
{
  const ord = [/* ★[CLOSE_C_GO_1122] 화면 차례 «온라인 인사» 걷음 */ "_stepHd('전체 단체 사진'",   /* [B2_MA_66 2026-11-06] 제목 «전체 단체 사진» · «가족 사진» */ 'id="mp_wishAdd"', "_stepHd('촬영 후 안내'", "_stepHd('가족 사진'", 'data-pmv', 'mp_pcBride', "_stepHd('추가 촬영'", 'id="mp_photoFriend"', "h+='</ol>';", 'ph-sec">예식 순서에서 남는 사진', 'id="mp_phGuest"'];
  const pos = ord.map((x) => rp.indexOf(x)), miss = ord.filter((x, i) => pos[i] < 0), sorted = pos.every((p, i) => i === 0 || p > pos[i - 1]);
  t(!miss.length && sorted, '차례 — [END_FLOW_1030 검토 167 · CLOSE_C_GO_1122] 전체 하객 + 꼭 담고 싶은 사진 → 촬영 후 안내(AFTER_BEFORE_FAMILY_200) → 가족 구도(+ 불러 모아 주실 분) → 추가 촬영(친구 부탁 칸 · POST_FLOW_200) → 예식 순서에서 남는 사진 → 하객 사진 모으기 · 감사 인사 차례 없음' + (miss.length ? ' — 못 찾음: ' + miss.join(' · ') : (sorted ? '' : ' — 순서가 어긋남')));
  t(rp.indexOf('class="snp-flow"') === -1 && !/var _flw=/.test(rp), '흐름 줄(알약)은 없다 — 번호 줄이 곧 흐름(같은 말 두 번 금지)');
  const cue = read('assets/ritual-cue.js') || '';
  const eng = [/* ★[CLOSE_C_GO_1122] 새 코스 62(온라인 인사) 걷음 — 엔진 순서는 마무리 멘트부터 */ 'slug: _ppre', "actId: 'photo-all'", "name: '촬영 후 안내'", "actId: 'photo-family'", "actId: 'photo-free', name: _px.n"].map((x) => cue.indexOf(x));   // ★[CLOSING_LINE_1031] 마무리 멘트 → 소리 없는 사진 큐(전체 하객 → 가족 구도 → 자유 사진)
  t(eng.every((p, i) => p > -1 && (i === 0 || p > eng[i - 1])) && rp.indexOf("_stepHd('감사 인사 · 남아 주실 분 안내'") === -1, '엔진 새 코스 큐 순서가 화면 차례와 같다(마무리 멘트 → 전체 하객 → 촬영 후 안내 → 가족 구도 → 추가 촬영 · AFTER_BEFORE_FAMILY_200 · END_FLOW_1030 · POST_FLOW_200 · CLOSING_LINE_1031) · 감사 인사 차례는 걷었다');
}
t(/고른 구도와 순서대로 찍어요\./.test(rp), '«고른 구도와 순서대로 찍어요.» — [B2_MA_66 2026-11-06 2차 판정] 가족 사진 차례 설명(옛 «사진작가가 불러 드리고…»는 판정본 문구로 바뀌었다)');
// [PHOTO_EX_VIEW] 예시 목록 이름 = 화면 목록 이름(이름으로 찾는다) · 3장씩 · 전각 줄표 없음(머리 주석 제외)
{
  const refs = read('assets/photo-refs.js') || '';
  const names = [...refs.matchAll(/name: '([^']+)'/g)].map((m) => m[1]);
  const pn = [...presets.matchAll(/n:'([^']+)'/g)].map((m) => m[1]);
  const fm = my.match(/var PHOTO_FRIEND_EX=\[([^\]]+)\]/), fx = fm ? [...fm[1].matchAll(/'([^']+)'/g)].map((m) => m[1]) : [];
  const lack = ['전체 하객', ...pn, ...fx].filter((n) => names.indexOf(n) < 0);
  const items = [...refs.matchAll(/ex: \[([\s\S]*?)\] \}/g)];
  const three = items.length === 12 && items.every((m) => (m[1].match(/\{ t: '/g) || []).length === 3);
  const txt = [...refs.matchAll(/t: '([^']*)'/g)].map((m) => m[1]).join('\n');
  t(!!refs && !lack.length && names.length === 12 && three && txt.indexOf('—') === -1, '예시 목록 12개(전체 하객 · 가족 구도 7 · 친구 예시 4) · 이름이 화면 목록과 같다 · 3장씩 · 설명에 전각 줄표 없음' + (lack.length ? ' — 없음: ' + lack.join(' · ') : ''));
}
t(/var PHOTO_FRIEND_EX=\['대기실처럼 편하게 모여서','친구들 폰으로도 몇 장','다 같이 셀카 한 장','부케 받는 친구와 한 장'\];/.test(my) && /<button type="button" class="ph-chip ph-ex'\+\(_on\?' on':''\)\+'" data-pfex=/.test(rp), '친구 칸 예시 칩 넷(단추 · 44px 칩)');
t(/if\(cur\.indexOf\(t\)>-1\) return;/.test(rp) && /dispatchEvent\(new Event\('input',\{bubbles:true\}\)\)/.test(rp), '칩은 이미 있는 말을 다시 안 붙이고 · input 을 흘려 저장 손잡이가 따라온다');

// [GROUP_TIME_WORD] «본식 뒤 단체 사진 시간이» (코워크 명세 ③ · 최종판 2-6 고침)
const capNote = slice(my, 'function photoCapNote(sel){', '\n}');
t(capNote.indexOf("'두 분 식순이면 본식 뒤 단체 사진 시간이 약&nbsp;'") > -1 && my.indexOf("'두 분 식순이면 단체 사진이 약") === -1, '«두 분 식순이면 본식 뒤 단체 사진 시간이 약 A~B분이에요»');

// [WISH_MIN_SAME] «지금 N컷 · 약 M분» = 단체 사진 줄(photoCapOf)과 같은 셈 — 진짜 함수를 꺼내 돌린다(사본을 재지 않는다)
{
  const cm = my.match(/var PHOTO_DAY=(\d+), PHOTO_PRE=(\d+), PHOTO_ALL=(\d+), PHOTO_PER=(\d+), PHOTO_ONLINE=(\d+), PHOTO_THANKS=(\d+);/);   // [PHOTO_THANKS 2026-09-26] 감사 인사 1분이 상수 줄 끝에 붙었다
  const wm = my.match(/var PHOTO_WISH_MAX=(\d+);/), xm = my.match(/var PHOTO_MAX=(\d+)/);
  const src = (a) => slice(my, a, '\n}') + '\n}';
  const fns = ['function photoMinNote(sel){', 'function photoCapOf(rd, dig, wishN){', 'function photoWishN(){', 'function wishClean(list){'];
  const miss = fns.filter((a) => my.indexOf(a) < 0);
  const pm = (my.match(/function photoMins\(sel, w\)\{[^\n]*\}/) || [''])[0];
  if (!cm || !wm || !xm || miss.length || !pm) t(false, '«약 M분» 셈을 꺼내지 못했다 — ' + (miss.join(' · ') || '상수/photoMins'));
  else {
    const one = (a) => a === 'function photoWishN(){' || a === 'function wishClean(list){' ? (my.match(new RegExp(a.replace(/[()[\]{}]/g, '\\$&') + '[^\\n]*'))[0]) : src(a);
    const body = [pm, ...fns.map(one)].join('\n');
    const mk = new Function('PHOTO_DAY', 'PHOTO_PRE', 'PHOTO_ALL', 'PHOTO_PER', 'PHOTO_ONLINE', 'PHOTO_THANKS', 'PHOTO_WISH_MAX', 'PHOTO_MAX', 'PHOTOFLOW', 'wishNorm',
      body + '\nreturn { note: photoMinNote, cap: photoCapOf, mins: photoMins };');
    const PF = { wish: [] };
    const F = mk(+cm[1], +cm[2], +cm[3], +cm[4], +cm[5], +cm[6], +wm[1], +xm[1], PF, (w) => ({ what: String((w && w.what) || '').trim() }));
    const wrong = [];
    // 약 M분 = 전체 하객 + 3분 × 구도 + 1분 × 글 있는 요청(둘까지) — 상한 셈의 all(= PHOTO_ALL + 요청)과 같은 상수
    for (const n of [0, 1, 3]) for (const w of [0, 1, 2, 3]) {
      const got = F.mins(new Array(n).fill('x'), w), want = +cm[3] + n * +cm[4] + Math.min(w, +wm[1]);
      if (got !== want) wrong.push(`구도 ${n} · 요청 ${w}: ${got} ≠ ${want}`);
    }
    // 같은 식순에서 «약 M분 ≤ 단체 사진 − 숨 고르기 − 감사 인사»이면 그 구도 수가 «알맞은 수» 안이다(두 줄이 서로 어긋나지 않는다)
    for (const w of [0, 2]) for (const late of [900, 1200, 1500]) {
      const c = F.cap({ summary: { sec: [late - 300, late] } }, false, w), room = +cm[1] - late / 60 - +cm[2] - +cm[6];   // [PHOTO_THANKS] 감사 인사 1분도 뺀다(photoCapOf 의 pre 와 같게)
      for (let n = 0; n <= 5; n++) { const fit = F.mins(new Array(n).fill('x'), w) <= room; if (fit !== (n <= c.k)) { wrong.push(`본식 ${late / 60}분 · 요청 ${w} · 구도 ${n}: «약 ${F.mins(new Array(n).fill('x'), w)}분» 과 k ${c.k} 가 어긋남`); break; } }
    }
    // 글 있는 칸만 센다 — 빈 요청 칸은 분도 개수도 잡지 않는다
    PF.wish = [{ what: '할머니 옆 한 컷' }, { what: '' }];
    const note = F.note(['양가 부모님']);
    if (note !== '지금 <b>전체 하객 + 가족 구도 1컷 · 약 10분</b>이에요 · <b>요청 1개</b>') wrong.push('한 줄: ' + note);   // [PHOTO_UNIT_ONE] 행의 말(전체 하객 + N컷)로
    PF.wish = []; const n0 = F.note([]); if (n0 !== '지금 <b>전체 하객 · 약 6분</b>이에요') wrong.push('구도 없음: ' + n0);   // [NO_ZERO_SHOT] «0컷» 없음
    PF.wish = [{ what: '할머니 옆 한 컷' }, { what: '' }];
    t(!wrong.length, '«지금 N컷 · 약 M분» = 단체 사진 줄과 같은 셈(요청 하나 1분 · 둘까지 · 글 있는 칸만)' + (wrong.length ? ' — ' + wrong.join(' / ') : ''));
  }
}
t(/var mn=document\.getElementById\('mp_photoMin'\); if\(mn\) mn\.innerHTML=photoMinNote\(sel\);/.test(rp), '요청 칸에 칠 때 «약 M분» 줄도 함께 고친다(다시 그리지 않는다 · 커서 그대로)');

// 관리자 · 당일 콘솔 · 서버
t(/row\('추가 촬영 부탁',_pfr\)/.test(adm) && /\|\|_pfr\) h\+=/.test(adm), '관리자 고객 상세 — «친구들과 자유롭게» 줄');
t(/_cS\.photoFriend=String\(gi\.photoFriend\)\.slice\(0,200\)/.test(adm), '관리자 «당일 콘솔» 단추가 친구 부탁을 넘긴다');
t(/S && S\.photoFriend[\s\S]{0,200}textContent = '추가 촬영 · '/.test(con), '당일 콘솔 판 머리에 친구 부탁(textContent 로만)');
t(/var _pfr = String\(gir\.photoFriend \|\| ''\)\.replace\(\/\[<>\]\/g, ''\)\.slice\(0, 200\)\.trim\(\);\s*\n\s*if \(_pfr\) body\.draft\.photoFriend = _pfr;/.test(gs), '서버 화이트리스트에 photoFriend(200자 · <> 지움 · 비면 키 없음)');
t(/photoFriendOk: true,/.test(gs), '서버가 photoFriendOk 표시를 준다');

if (bad.length) { console.log('━━ photo-friend — 빨강 ' + bad.length + '건'); bad.forEach((b) => console.log('   · ' + b)); process.exit(1); }
console.log(`━━ photo-friend OK — ${okn.length}항목 · 구도는 가족만 · 친구들과 자유롭게 한 칸(화면·저장·좌석 통과·확인서·관리자·당일 콘솔·서버)`);
process.exit(0);
