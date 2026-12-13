// 고객용 미리듣기 스킨 실렌더 검증 [GUEST_SKIN_RENDER]
//
// ★★[NO_GATE 2026-08-10] **이 검사는 어떤 게이트도 돌리지 않는다.**
//   화면을 고쳤으면 푸시 전에 손으로 돌린다. 0/1/2 는 사람이 읽는 값이다.
//   merge-guard 는 이 파일을 grep 으로 마커만 센다(merge-guard.sh 969행이 그렇게 적어 두었다).
//   ★「종료 코드 2 도 0 이 아니라 게이트가 막는다」는 말은 여기서 성립하지 않는다 —
//     막을 게이트가 애초에 없다. 없는 방벽을 근거로 안심하지 말 것.
//
//   1) 저장소 루트에서 정적 서버를 띄운다:  python3 -m http.server 8895  (다른 포트면 PORT=… · 야간 서버와 같은 8895 [GUEST_SKIN_PORT_1213])
//   2) node scripts/check-guest-skin.mjs         → 6조합 × 390/1280 (푸시 전엔 이걸 돌린다)
//      node scripts/check-guest-skin.mjs quick   → 2조합 × 390 · 배지 전수 단정은 건너뜀
//
// ★merge-guard 는 이걸 자동으로 돌리지 않는다 — 브라우저와 로컬 서버가 필요해서다.
//   화면(console.html · ritual-story.js · ritual-cue.js)을 고쳤으면 푸시 전에 손으로 한 번 돌린다.
//
// ★왜 조합을 쓸어야 하나
//   디렉터 문구 누출은 '어느 화면에 무엇이 뜨느냐'의 문제다. 코스·옵션이 바뀌면 뜨는 큐가 통째로
//   바뀌므로, 한 조합만 보고 "누출 0"이라 말하면 나머지를 안 본 것이다.
//   특히 own:(두 분 목소리) 경로는 기본 S 로는 단 한 큐도 타지 않는다.
//
// ★가상시계 — 13분짜리 미리듣기를 실시간으로 기다릴 수 없다. Date.now 와 타이머 지연을
//   같은 배수 K 로 묶어 빠르게 돌린다(둘을 따로 건드리면 시계와 타이머가 서로 어긋난다).
//
// ★수집이 0인 검사는 '통과'가 아니라 '안 본 것'이다 — 스냅 수를 항상 찍고, 너무 적으면 실패시킨다.
//   (2026-08-02 실사고: MutationObserver 를 body 없이 붙여 터졌는데 "누출 0"이 떴다)
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(ROOT, 'package.json'));
/* ★★[PW_FIND 2026-08-09] playwright 를 찾는 자리를 넓힌다 — 옛 판은 한 곳(`/home/claude/.npm-global/...`)을
   박아 두어, 그 경로가 아닌 세션에서는 **조용히 SKIP 하고 exit 0** 이었다.
   실측: 이 검사가 지키는 GUEST_CTL_EMPTY(고객 화면에 디렉터 도구가 새는지)가
   다른 세션에서는 한 번도 돌지 않은 채 초록이었다. merge-guard 도 이 파일은 실행하지 않는다(브라우저 필요).
   → 검사가 있다는 것과 검사가 돈다는 것은 다르다. `npm root -g` 로 실제 자리를 묻는다.
   ★그래도 없으면 '안 쟀다'고 밝히고 넘어간다 — SYL_RATE 와 같은 모양이다.
     '없으면 통과'가 아니라 '없으면 안 쟀다고 말하기'. */
let chromium;
{
  let g = '';
  try { g = (await import('node:child_process')).execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { /* npm 이 없을 수도 */ }
  const tries = [process.env.PW, 'playwright', 'playwright-core',
    g && `${g}/playwright/index.js`, '/home/claude/.npm-global/lib/node_modules/playwright/index.js',
    '/usr/lib/node_modules/playwright/index.js'].filter(Boolean);
  for (const t of tries) {
    try { chromium = require(t).chromium; break; } catch { /* 다음 */ }
    try { const m = await import(t); chromium = (m.default ?? m).chromium; if (chromium) break; } catch { /* 다음 */ }
  }
  if (!chromium) {
    console.log('· playwright 를 못 찾아 이 검사는 이번에 아무것도 재지 않았습니다 (npm i -g playwright)');
    process.exit(0);
  }
}

const K = 40;
const CLOCK = `(() => {
  const K = ${K}, realNow = Date.now.bind(Date), t0 = realNow();
  Date.now = () => t0 + (realNow() - t0) * K;
  const st = window.setTimeout.bind(window), si = window.setInterval.bind(window);
  window.setTimeout = (f, d) => st(f, Math.max(0, (d||0)/K));
  window.setInterval = (f, d) => si(f, Math.max(4, (d||0)/K));
})();`;

// ★addInitScript 는 document.body 보다 먼저 돈다 — body 를 그냥 잡으면 터지고,
//   그러면 수집이 0인 채로 "누출 0"이 나온다(수집 0은 통과가 아니라 안 본 것이다).
const SNAP = `(() => {
  window.__snaps = []; window.__pills = [];
  const start = () => {
    const grab = () => {
      const r = document.querySelector('#run');
      if (!r || !r.classList.contains('on')) return;
      const t = r.innerText.replace(/[ \\t]+\\n/g,'\\n').trim();
      const a = window.__snaps;
      if (!a.length || a[a.length-1] !== t) a.push(t);
      document.querySelectorAll('#nTag .pill').forEach(p => {
        const s = p.textContent.trim();
        if (s && window.__pills.indexOf(s) < 0) window.__pills.push(s);
      });
    };
    new MutationObserver(grab).observe(document.body, {subtree:true, childList:true, characterData:true, attributes:true});
    setInterval(grab, 25);
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();`;

// 이름 · 정규식. 이름은 사람이 읽는 말, 정규식은 기계가 보는 말.
const FORBID = [
  ['전각 줄표(문구 규칙)','—'],
  ['디렉터','디렉터'],['핸드마이크','핸드마이크'],['막히면','막히면'],['녹음 없음','녹음 없음'],
  ['문안 자동 교체','문안 자동 교체'],['문안 카드','문안 카드'],['길어짐 대응','길어짐 대응'],
  // ★fireLabel() 출력만 잡는다 — 이 셋은 뒤에 반드시 ' · '가 붙는다(console.html up()).
  //   낱말 자체를 막으면 "이어서 함께 건배해요" 같은 멀쩡한 장면 지문이 걸려, 검사가 늑대를 부른다.
  ['발사방식 손으로','손으로 ·'],['발사방식 이어서','이어서 ·'],['발사방식 시각에','시각에 ·'],
  // 디렉터 배지(console.html:875)만. 고객 선택지 라벨 '두 분 목소리로 녹음'은 정상 문구다
  ['디렉터 배지 두 분 목소리','^두 분 목소리$'],
  ['클립번호 N번','[0-9]+번'],['큐','큐'],['대기 클립','대기 클립'],['전체 정지','전체 정지'],['되돌','되돌'],
  ['지금 바로','지금 바로'],['기다리지 않고','기다리지 않고'],
  // 장면 레이어가 큐를 못 찾으면 화면이 비거나 키 원문이 새어 나온다
  ['화살표(내부 동선 표기)','→'],
];

/* ★PREVIEW_BED — 배경 음악 고지 줄이 '한 번이라도' 섰는지 본다.
   끝나면 음악이 pause 되면서 줄도 내려가므로, 마지막 한 장면만 보면 늘 false 로 읽힌다. */
const BED = `(() => {
  window.__bedOn = false;
  /* ★[BGM_PLAYED_1213 · PREVIEW_BGM2_1122 · RULES_SLIM_1107 ⑧] 소리 쪽 원천 — 배경 음악 재생기(aBgm · aBgm2 · aBgm3)가 실제로 흘렀나.
     ★'playing' 이벤트로 세지 않는다 — 시작 직후 재생기를 깨우는 짧은 play→pause(0.7초 실측 · aBgm2)가 있어 늘 «흐름»으로 읽혔다.
       그래서 0.5초마다 들여다보고, 멈추지 않은 채 0.5초 넘게 나아간 재생기가 있을 때만 «흘렀다»로 센다. */
  window.__bgmPlayed = false;
  setInterval(() => { for (const id of ['aBgm', 'aBgm2', 'aBgm3']) { const t = document.getElementById(id); if (t && !t.paused && t.currentTime > 0.5) window.__bgmPlayed = true; } }, 500);
  const wire = () => {
    const el = document.querySelector('#gBed');
    if (!el) return false;
    const see = () => { if (el.classList.contains('on')) window.__bedOn = true; };
    new MutationObserver(see).observe(el, { attributes: true, attributeFilter: ['class'] });
    see();
    return true;
  };
  if (!wire()) document.addEventListener('DOMContentLoaded', wire);
})();`;

/* ★[BGM_PLAYED_1213 · PREVIEW_BGM2_1122 · RULES_SLIM_1107 ⑧ 은퇴 길 · 6-0 12/13] 옛 기대(BED_FILE = preview-bed.mp3 파일이 있나)는 은퇴.
   11/22 PREVIEW_BGM2_1122 부터 미리듣기 음악은 예시 파일이 아니라 두 분이 고른 곡이다 — 파일 유무로는 «소리가 났나»를 알 수 없다.
   새 기대: 배경 음악 재생기가 실제로 흘렀으면 고지 줄(#gBed)이 섰고, 안 흘렀으면 서지 않았다(소리와 고지가 같이 간다). */

// [GUEST_SKIN_BED_FAKE_1213] 곡 받기 흉내에 돌려줄 짧은 소리(저장소에 이미 있는 파일 · 내용은 재지 않는다)
const FAKE_BED_B64 = fs.readFileSync(path.join(ROOT, 'assets', 'audio', 'narration-draft', 'rev1010', 'narr-free-in.mp3')).toString('base64');
const SNAPDIR = process.env.GUEST_SNAP_DIR || '/tmp/guest-skin';
fs.mkdirSync(SNAPDIR, { recursive: true });
const b64 = (o) => Buffer.from(JSON.stringify(o), 'utf8').toString('base64');
// ★[GUEST_SKIN_PORT_1213] 옛 8765 고정이라 야간 서버(8895)에 못 붙어 9월부터 «못 쟀다(2)»로만 끝났다 · 다른 검사와 같은 PORT || 8895
const PORT = process.env.PORT || 8895;
const BASE = `http://localhost:${PORT}/console.html?mode=preview&embed=1`;

// ★기본 S 로는 own: 경로가 한 큐도 안 걸린다 — 두 분 목소리 조합을 반드시 따로 돈다
const COMBOS = [
  ['A 담백 기본',   null],
  ['B 담백 두분목소리', {course:'damback', guestVoice:'couple', entryVoice:'couple'}],
  // [VEIL_RETIRED 2026-08-03] 베일 다운 폐지 — 전 예식 동시입장이라 실행 불가. 되살리지 말 것.
  ['C 감동 풀옵션', {course:'gamdong', entry:'D', declareWho:'family', letter:'both', bless:'on', valley:'wine', guestVoice:'couple', entryVoice:'couple', digital:true}],
  ['D 가족',        {course:'family', entry:'B', declareWho:'ask', letter:'each', bless:'on', valley:'cake'}],
  ['E 미니멀',      {course:'minimal', entry:'F', declareWho:'chorus'}],
  ['F 축하',        {course:'festive', entry:'C', letter:'both', valley:'cake', guestVoice:'couple'}],
];
const QUICK = process.argv[2] === 'quick';
const RUNS = QUICK ? COMBOS.slice(0, 2) : COMBOS;
const SIZES = QUICK ? [[390,844,'m']] : [[390,844,'m'],[1280,860,'d']];

let bad = 0;
const bedSeen = [];   // [BGM_PLAYED_1213] 조합마다 흘렀나(보고용)
const pillsAll = new Set();

// ★서버가 없으면 조용히 통과시키지 않는다 — 안 본 것을 통과로 세면 검사가 거짓말을 시작한다
try {
  const r = await fetch(BASE, { method: 'GET' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
} catch (e) {
  /* ★★[CANT_LOOK 2026-08-10 · 코워크 제안] **못 잰 것은 2, 재서 틀린 것은 1.**
     왜 — 코워크가 tap-targets 를 서버 없이 돌려 "✗ 겹침·작다 1건"을 보고 **없는 화면 결함을
     고칠 뻔했다.** 실제로는 페이지를 못 연 것이었다. 색(빨강)만 보면 둘이 구분되지 않는다.
     ★자를 늘리는 것이 아니다 — '못 잰 것'과 '재서 틀린 것'을 갈라 놓는 일이다.
       둘을 같은 코드로 내면, 검사가 말할 수 있는 두 가지 다른 사실이 하나로 뭉개진다.
     ★그래도 0 은 아니다. 못 본 것을 통과로 세면 검사가 거짓말을 시작한다. */
  console.log(`✗ 로컬 서버에 못 붙었습니다(${String(e.message || e)}).`);
  console.log(`  저장소 루트에서 \`python3 -m http.server ${PORT}\` 를 띄운 뒤 다시 실행하세요.`);
  console.log('  ※ 종료 코드 2 = 재지 못했다(화면 결함 아님) · 1 = 재서 틀렸다');
  process.exit(2);
}

for (const [w, h, tag] of SIZES) {
  const b = await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});
  for (const [label, S] of RUNS) {
    const url = BASE + (S ? '&S=' + encodeURIComponent(b64(S)) : '');
    const p = await b.newPage({viewport:{width:w, height:h}});
    const errs = [];
    p.on('pageerror', e => errs.push(String(e)));
    p.on('console', m => { if (m.type()==='error' && !/404|Failed to load resource/.test(m.text())) errs.push('console:'+m.text()); });
    await p.addInitScript(CLOCK); await p.addInitScript(SNAP); await p.addInitScript(BED);
    /* ★[GUEST_SKIN_BED_FAKE_1213 · 6-0 12/13 판단] 검사 서버에는 로그인 · GAS 가 없어 고른 곡을 못 받고
       «곡을 불러오지 못했어요 (코드 L8)» 빨간 줄(#bedErr)이 매번 섰다 — 화면 결함이 아니라 검사 환경 탓.
       그래서 곡 받기(ritualFileGet)만 흉내 낸다: 가짜 로그인 표 + 저장소의 짧은 mp3 를 돌려준다.
       다른 동작은 흉내 내지 않는다(받기 실패 = {ok:false} · 화면이 실패를 정직하게 보이는지는 그대로 남는다). */
    await p.addInitScript(() => { window.__ME_PREVIEW_GUARD_TEST_OFF = true; try { localStorage.setItem('me_token', 'guest-skin-check'); } catch (e) {} });   // [PREVIEW_GUARD_TEST_OFF] 다른 점검과 같은 길 · 요청은 아래 route 가 받아 밖으로 안 나간다
    await p.route(/script\.google\.com\/macros\/s\/[^/]+\/exec/, (rt) => {
      let a = ''; try { a = JSON.parse(rt.request().postData() || '{}').action || ''; } catch (e) {}
      const body = a === 'ritualFileGet' ? { ok: true, data: FAKE_BED_B64, mime: 'audio/mpeg' } : { ok: false };
      return rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    });
    await p.goto(url, {waitUntil:'networkidle'});
    await p.waitForTimeout(400);
    const intro = await p.evaluate(() => document.querySelector('#gIntro').innerText.trim());
    const slug = tag + '-' + label.slice(0,1);
    if (tag === 'm') await p.screenshot({path:path.join(SNAPDIR, `${slug}-1-intro.png`)});
    await p.click('#giGo');
    await p.waitForTimeout(900);
    let ended = false;
    for (let i=0;i<140;i++){
      await p.waitForTimeout(350);
      ended = await p.evaluate(() => /다 들으셨어요/.test(document.querySelector('#nName').textContent));
      if (ended) break;
    }
    if (tag === 'm') await p.screenshot({path:path.join(SNAPDIR, `${slug}-4-end.png`)});
    const snaps = await p.evaluate(() => window.__snaps);
    const pills = await p.evaluate(() => window.__pills);
    const bedOn = await p.evaluate(() => window.__bedOn);   // ★PREVIEW_BED 고지 줄
    const bgmPlayed = await p.evaluate(() => window.__bgmPlayed);   // ★BGM_PLAYED_1213 실제 소리
    /* ★★[GUEST_CTL_EMPTY 2026-08-09] 조작부에 고객이 볼 것은 「다음 순서로」 하나뿐이다.
       왜 글자 블랙리스트로는 못 잡았나 — 위 FORBID 는 **미리 적어 둔 낱말**을 찾는다.
       2026-08-08 에 촬영 안내 판(#pcBoard)이 조작부에 새로 생겼는데, 그 판의 글자
       (「촬영 안내 골라 틀기」)는 아무 목록에도 없었다. 그래서 고객 미리듣기 맨 아래에
       **검은 막대**로 서 있는 채 검사는 전부 초록이었다(390px 실렌더로 사용자가 발견).
       ★그래서 낱말이 아니라 **구조**를 본다 — 조작부에 mBtn 말고 무엇이든 보이면 실패다.
         앞으로 디렉터 도구가 또 늘어도, 목록을 고치지 않아도 여기서 걸린다.
         '감출 것을 손으로 적는 명단'은 새로 생기는 것을 영영 못 본다. */
    const ctlLeak = await p.evaluate(() => {
      const inner = document.querySelector('.ctl .inner');
      if (!inner) return ['조작부(.ctl .inner)를 못 찾았습니다 — 화면 구조가 바뀌었습니다(통과 아님)'];
      /* 고객이 조작부에서 봐도 되는 것 — **이름을 적은 것만.** 넓히려면 여기 한 줄을 늘리고
         왜 고객 것인지를 적는다. 조건을 '버튼이면 통과' 같은 꼴로 바꾸지 말 것 —
         그 순간 앞으로 생길 디렉터 버튼이 전부 통과한다(이 검사가 막으려던 바로 그것).
           mBtn  : 다음 순서로
           gPrev : 이전 순서 [GUEST_PREV 2026-08-10 사용자 지시] — 되돌아 듣는 길
           gPause: 잠시 멈춤·이어듣기 [GUEST_PAUSE 2026-08-15 사용자 지시] — 전화가 오면 설 자리
        ★gPause 를 빠뜨린 채 버튼만 화면에 올라가, 2026-08-15 이후 이 검사는 **줄곧 빨강**이었다
          (실측: 변경 전후 모두 `rect.[object SVGAnimatedString]` 2건으로 exit 1).
          빨강이 고정되면 검사는 아무것도 못 잡는다 — 새 누출이 생겨도 색이 안 바뀐다.
          ★고객 버튼을 새로 만들면 **같은 커밋에서** 이 줄에 이름과 이유를 함께 적을 것.
           bedErr: 곡을 못 열었을 때의 상태 한 줄 [DETAIL_R3_1101 ②] — 조작기가 아니다(누를 수 없다) ·
                   실패하면 고객에게도 정직하게 보여야 하는 줄이라 숨길 대상이 아니다 [GUEST_SKIN_BED_FAKE_1213 · 6-0 12/13]
                   ★이름 하나만 더한다 — «p 면 통과» 같은 꼴로 넓히지 않는다. */
      const OK = ['mBtn', 'gPrev', 'gPause', 'bedErr'];
      /* ★★[OK_SUBTREE 2026-08-10 · 코드 세션 실측] 허용된 이름은 **자기 자신만** 면제된다.
         옛 판은 `continue` 로 그 **자식까지 통째로** 건너뛰었다. 실측으로 확인한 구멍:
           gPrev 안에 중립적인 글자 상자를 넣으면 exit 0(못 봄)
           같은 것을 조작부 직속으로 옮기면 exit 1(잡음)
         디렉터 도구 이름이 들어 있었으면 문구 검사(FORBID)가 대신 잡아 줬을 뿐이다 —
         그건 이 검사가 잡은 것이 아니다. 남의 그물에 걸린 것을 내 그물이 튼튼한 증거로 쓰지 않는다.
         ★그렇다고 자식을 전부 훑으면 mBtn 의 <small>·gPrev 의 <span> 이 매번 걸린다.
           그래서 **조작할 수 있는 것**만 본다 — 글자 장식은 통과, 버튼·링크·입력은 신고.
           디렉터 도구는 예외 없이 이 중 하나다(누를 수 없으면 도구가 아니다). */
      const TOOL = 'button,a,input,select,textarea,details,summary,[role="button"]';
      const out = [];
      const walk = (el) => {
        for (const c of el.children) {
          if (OK.indexOf(c.id) >= 0) {
            for (const d of c.querySelectorAll(TOOL)) {
              const dr = d.getBoundingClientRect();
              if (dr.width > 0 && dr.height > 0) {
                out.push(`${c.id} 안에 조작기가 숨어 있다 → ` + d.tagName.toLowerCase()
                  + (d.id ? '#' + d.id : '') + (d.className ? '.' + String(d.className).trim().split(/\s+/).join('.') : ''));
              }
            }
            continue;
          }
          const r = c.getBoundingClientRect();
          if (r.width <= 0 || r.height <= 0) continue;                 // 안 보이면 통과
          if (c.children.length && c.tagName !== 'DETAILS') { walk(c); continue; }   // 껍데기는 지나가고 실물만 짚는다
          out.push(c.tagName.toLowerCase() + (c.id ? '#' + c.id : '') + (c.className ? '.' + String(c.className).trim().split(/\s+/).join('.') : ''));
        }
      };
      walk(inner);
      return out;
    });
    await p.close();

    pills.forEach(x => pillsAll.add(x));
    const all = [intro, ...snaps].join('\n@@@\n');
    fs.writeFileSync(path.join(SNAPDIR, `${slug}-snaps.txt`), all);

    const hits = FORBID.filter(([,re]) => new RegExp(re, 'm').test(all)).map(([n,re]) => {
      const m = all.match(new RegExp('.{0,45}'+re+'.{0,45}', 'm'));
      return n+' → …'+(m?m[0].replace(/\n/g,'⏎'):'')+'…';
    });
    // 수집 0 = 안 본 것. 통과로 세지 않는다.
    if (snaps.length < 5) { hits.push(`수집 ${snaps.length}개 — 화면을 못 봤습니다(통과 아님)`); }
    // ★GUEST_CTL_EMPTY — 조작부에 「다음 순서로」 말고 보이는 것이 있으면 디렉터 도구가 샌 것이다
    if (ctlLeak.length) hits.push('조작부에 디렉터 도구가 보입니다 → ' + ctlLeak.join(' , '));
    // ★PREVIEW_BED — 소리와 고지가 같이 가야 한다. 어긋나면 화면이 거짓말을 한 것이다.
    if (bedOn !== bgmPlayed) {
      hits.push(bgmPlayed
        ? '배경 음악이 흘렀는데 고지 줄이 한 번도 안 섰습니다(고객이 곡을 당일 곡으로 오해한다) [BGM_PLAYED_1213]'
        : '배경 음악이 안 흘렀는데 고지 줄이 섰습니다(안 나는 소리를 설명하고 있다) [BGM_PLAYED_1213]');
    }
    bedSeen.push(`${tag}${w} ${label.slice(0,1)} ${bgmPlayed ? '흐름' : '무음'}`);
    if (hits.length || errs.length || !ended) bad = 1;
    console.log(`${tag}${w} ${label.padEnd(16)} 완주=${String(ended).padEnd(5)} 스냅 ${String(snaps.length).padStart(3)} 배지 ${String(pills.length).padStart(2)} JS오류 ${errs.length} ${hits.length ? '✗ LEAK '+hits.length : '✓'}`);
    if (errs.length) console.log('    ERR ' + errs.slice(0,3).join('\n    ERR '));
    hits.forEach(x => console.log('    ' + x));
  }
  await b.close();
}

console.log('\n── 배경 음악 [PREVIEW_BED · BGM_PLAYED_1213] — 흐르면 고지 줄이 서고 무음이면 안 선다 · ' + bedSeen.join(' / '));
console.log('\n── 화면에 실제로 뜬 배지 ' + pillsAll.size + '종');
[...pillsAll].sort().forEach(x => console.log('   · ' + x));

// ★배지 ① 정확성 — 두 사람이 말하는 자리에서 첫 사람만 남으면 화면이 나머지를 지운다
/* ★이 단정은 '전 조합을 다 돌았을 때'만 성립한다 — quick 은 A·B(담백) 두 조합만 도는데
   담백 기본은 bless:'off' 라 부모님 덕담 큐가 아예 안 나온다. 전수 단정을 부분 실행에 걸면
   멀쩡한 화면에 대고 검사가 늑대를 부르고, 그러면 사람이 검사를 안 믿게 된다.
   그래서 quick 에서는 '안 본 것'이라고 말할 뿐 실패시키지 않는다. */
const pj = [...pillsAll].join('\n');
if (QUICK) {
  console.log('  · 배지 ① 전수 단정은 건너뜁니다(quick = A·B 담백 2조합 · 덕담·편지 큐가 안 나옴).');
  console.log('    푸시 전에는 인자 없이 한 번 돌려 6조합을 전부 확인하세요.');
} else {
  /* ★[BADGE_PAIR_MOVED 2026-08-03] 합쳐진 문구(「두 분이 직접 말해요」·「부모님이 직접
     말씀하세요」)를 여기 DOM 스윕에서 찾던 단정을 걷어냈다. 배역 15클립이 실제로 놓이고 나니
     **영영 못 찾는 단정**이 됐기 때문이다 — 그 자리에 음원이 있으면 큐가 시작되는 순간부터
     castNow 가 잡혀서, 화면은 처음부터 「신랑님이 직접 말해요」→「신부님이…」로 번갈아 뜬다.
     합쳐진 문구가 뜰 '재생 전' 창이 아예 없다. 음원이 없던 시절에만 뜨던 문구를 계속 찾으면,
     멀쩡한 화면에 대고 검사가 늑대를 부르고 사람이 검사를 안 믿게 된다.
     합쳐진 문구 자체는 사라지지 않았다 — scripts/build-course-story.mjs 의 CAST_COVER 가
     전 코스·전 자리(16/16)를 돌며 배지 6종을 뽑아 두 문구를 **전수로** 확인한다. 규칙은 거기 산다.
     여기 DOM 검사에는 화면만 답할 수 있는 것을 남긴다 — 원래 걱정이 「화면이 나머지 한 사람을
     지운다」였으니, 두 사람이 말하는 자리에서 **두 이름이 다 불렸는지**를 본다. */
  /* ★[CAST_MUTE · RULES_SLIM_1107 ⑧ 은퇴 길 · 6-0 12/13] 옛 기대 «두 사람 자리에서 두 이름이 다 불린다» 네 줄은 은퇴.
     11/22 CAST_MUTE(assets/ritual-story.js castLivePlayOf)로 두 분 · 가족이 식장에서 직접 말하는 자리의 대역 목소리
     12클립을 틀지 않는다 → 그 목소리가 흐를 때만 뜨던 한 사람 배지(«당일엔 신랑님이 직접 말해요» 등)도 뜨지 않는 게 맞다.
     새 기대: CAST_MUTE 자리에서는 이름 배지가 뜨지 않는다(뜨면 막아 둔 대역 목소리가 다시 흐른 것). */
  const mute = [
    ['CAST_MUTE 자리에서 신랑 이름 배지가 뜨지 않는다', /당일엔 신랑님이 직접 말해요/],
    ['CAST_MUTE 자리에서 신부 이름 배지가 뜨지 않는다', /당일엔 신부님이 직접 말해요/],
    ['CAST_MUTE 자리에서 아버님 이름 배지가 뜨지 않는다', /당일엔 아버님이 직접 말씀하세요/],
    ['CAST_MUTE 자리에서 어머님 이름 배지가 뜨지 않는다', /당일엔 어머님이 직접 말씀하세요/],
  ];
  const need = [
    ['녹음 자리 문구 보존(own:)', /녹음한 목소리가 나와요/],
  ];
  let miss = 0;
  mute.forEach(([n, re]) => { if (re.test(pj)) { miss = 1; console.log('  ✗ 떴음(막아 둔 대역 목소리가 흐름): ' + n); } });
  need.forEach(([n, re]) => { if (!re.test(pj)) { miss = 1; console.log('  ✗ 안 뜸: ' + n); } });
  /* ★한 사람 배지(신랑님·아버님…)가 화면에 뜨는 것 자체는 정상이다 —
     그 예시 음성이 '지금 흐르는 동안'은 castNow 가 그 사람의 배지를 띄운다(누구 목소리인지 알려야 한다).
     문제는 '재생 전' 자리 배지가 첫 사람만 쓰는 경우인데, 그건 DOM 만 봐서는 둘을 못 가른다.
     그래서 그 판정은 scripts/build-course-story.mjs 의 CAST_COVER 가 전 조합에서 직접 한다. */
  if (miss) bad = 1; else console.log('  ✓ 배지 ① 문구 정확 — CAST_MUTE 자리에서 이름 배지가 안 뜨고 녹음 자리는 그대로'
    + '\n    (합쳐진 문구 「두 분이 직접 말해요」·「부모님이 직접 말씀하세요」는 build-course-story.mjs CAST_COVER 가 전수로 봅니다)');
}

console.log(bad ? '\n✗ 검증 실패' : (QUICK ? '\n✓ 빠른 확인 통과 — 전수는 아닙니다(인자 없이 한 번 더)' : '\n✓ 전 조합 실렌더 통과'));
process.exit(bad);

