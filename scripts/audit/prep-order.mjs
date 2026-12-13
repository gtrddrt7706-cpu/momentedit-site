// «예식 준비» 카드의 행 순서 [PREP_ORDER_0926 2026-09-26 사장님 지시]
//   사장님 원문: «위에서부터 청첩장, 좌석·음료, 예식 후 식사, 식순, 단체사진 순으로 하자»
//   순서는 mypage.html productionDashHtml 의 _prepRows 배열 하나가 정한다(그 순서대로 이어 붙인다).
//   식순 아래 접힘 두 줄(준비 목록 _ritPrepFold · 부케 _bouquetFold)은 식순에 딸린 것이라 식순 바로 뒤에 있어야 한다.
//   [CF_ORDER_0926] 예식 확인서(prodConfirmHtml)의 줄도 같은 순서로 붙어야 한다(좌석 배치는 좌석 · 음료 바로 뒤).
//   ★[SERVED_OURS] 배열을 못 찾으면 «틀렸다(1)»가 아니라 «못 쟀다(2)».
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
let my = '';
try { my = fs.readFileSync(path.join(ROOT, 'mypage.html'), 'utf8'); } catch (e) { console.log('━━ prep-order — mypage.html 이 없습니다 · 재지 못했습니다'); process.exit(2); }
const a = my.indexOf('  var _prepRows=[');
if (a < 0) { console.log('━━ prep-order — _prepRows 배열을 못 찾았습니다 · 재지 못했습니다'); process.exit(2); }
const b = my.indexOf('\n  ]', a);   // [PREP_MAP_B_1213] 배열 끝은 «].filter(…)»
const blk = my.slice(a, b);
const want = [["nm:'청첩장'", '청첩장'], ["nm:'좌석 · 음료'", '좌석 · 음료'], ["nm:'예식 후 식사'", '예식 후 식사'], ['_ritRow,', '식순'],   /* ★[PREP_MAP_B_1213] 줄은 이제 이름 · 날짜 묶음({id, nm, ymd …}) · 식순 줄(_ritRow)은 배열 밖에서 만든다 · 부케 접힘은 식순 줄 아래(_ritRow.after) */
  /* [PR_PREP_ONE 2026-10-07] 식순 준비 목록 행은 연습 화면으로 옮겼다(사장님 «연습 · 준비 하나로») */
  /* [PV_CAT_1031 2026-10-31] 식전 영상 — 개식 선언 뒤 · 입장 전 상영이라 식순 · 부케 바로 뒤(줄은 배열 밖에서 만든 _pvRow) */ ['_pvRow,', '식전 영상'], /* [MID_VIDEO_1106 2026-11-06] 식중 영상(선택)은 식전 영상 바로 뒤 */ ['_mvRow,', '식중 영상'], ["nm:PM_SNAP_NM,", '사진 구도(PM_SNAP_NM · PREP_MAP_LINE_1214)']];
const pos = want.map(([k, n]) => [blk.indexOf(k), n]);
const bad = [];
pos.forEach(([p, n]) => { if (p < 0) bad.push(`«${n}» 행을 배열에서 못 찾았다`); });
// ★★[PREP_MAP_1213 2026-12-13 대표님 승인 · J-1213-03] 목록은 마감 순(청첩장 맨 위)으로 바뀌었다 — 화면 순서는 날짜가 정하고 scripts/audit/prep-map.mjs 가 실제 화면으로 잰다.
//   옛 배열 순서 기대(PREP_ORDER_0926)는 목록에서 은퇴(RULES_SLIM ⑧) · 줄이 배열에 다 있는지 · 확인서 · 내 완성물 순서는 그대로 잰다.
const PM_SORT = my.indexOf("_prepRows=_prepRows.map(function(r, i){") > -1;
if (!PM_SORT) bad.push('마감 순 정렬([PREP_MAP_1213])이 사라졌다 — 예식 준비 목록은 날짜 순');

// [CF_ORDER_0926] 예식 확인서(prodConfirmHtml)도 같은 순서로 줄을 붙인다 — 카드만 바꾸면 채울 때와 훑어볼 때 순서가 달라진다
const ca = my.indexOf('function prodConfirmHtml('), cb = ca < 0 ? -1 : my.indexOf('\nfunction ', ca + 10);
if (ca < 0 || cb < 0) { console.log('━━ prep-order — prodConfirmHtml 을 못 찾았습니다 · 재지 못했습니다'); process.exit(2); }
const cblk = my.slice(ca, cb);
const cwant = [["L+=line('청첩장'", '확인서 청첩장'], ["L+=line('좌석 · 음료'", '확인서 좌석 · 음료'], ["L+=line('좌석 배치'", '확인서 좌석 배치'], ["L+=line('예식 후 식사'", '확인서 예식 후 식사'], ["L+=line('식순'", '확인서 식순'], ["L+=line(PM_SNAP_NM", '확인서 사진 구도(PM_SNAP_NM)']];
const cpos = cwant.map(([k, n]) => [cblk.indexOf(k), n, cblk.split(k).length - 1]);
cpos.forEach(([p, n, c]) => { if (p < 0) bad.push(`«${n}» 줄을 못 찾았다`); else if (c !== 1) bad.push(`«${n}» 줄이 ${c}번 붙는다(한 번이어야 한다)`); });
for (let i = 1; i < cpos.length; i++) if (cpos[i][0] >= 0 && cpos[i - 1][0] >= 0 && cpos[i][0] < cpos[i - 1][0]) bad.push(`«${cpos[i][1]}» 가 «${cpos[i - 1][1]}» 보다 앞에 붙는다`);
// [GROUP_SNAP_NAME 2026-09-26 사장님 선택] «단체 사진» → «가족 · 친구 스냅» — 옛 이름이 목록 줄·확인서 줄로 돌아오면 빨강
if (blk.indexOf("nm:'단체 사진'") > -1 || blk.indexOf("row('단체 사진'") > -1) bad.push('예식 준비 목록에 옛 이름 «단체 사진»이 돌아왔다 — «가족 · 친구 스냅»(사장님 선택 2026-09-26)');
if (cblk.indexOf("line('단체 사진'") > -1) bad.push('예식 확인서에 옛 이름 «단체 사진»이 돌아왔다 — «가족 · 친구 스냅»');
// ★[MYWORKS_ORDER 2026-09-27 사장님 «일관성»] 예식 뒤 «내 완성물»(_myWorksHtml)도 같은 이름 · 같은 순서 · 확인 · 전달(하객 안내)은 맨 뒤 · 여는 단추는 «보기» 하나
const wa = my.indexOf('function _myWorksHtml('), wb = wa < 0 ? -1 : my.indexOf('\nfunction ', wa + 10);
if (wa < 0 || wb < 0) { console.log('━━ prep-order — _myWorksHtml 을 못 찾았습니다 · 재지 못했습니다'); process.exit(2); }
const wblk = my.slice(wa, wb);
const wwant = [["line('청첩장'", '내 완성물 청첩장'], ["line('좌석 · 음료'", '내 완성물 좌석 · 음료'], ["line('예식 후 식사'", '내 완성물 예식 후 식사'], ["line('식순'", '내 완성물 식순'], ["line('하객 안내'", '내 완성물 하객 안내(맨 뒤)']];
const wpos = wwant.map(([k, n]) => [wblk.indexOf(k), n]);
wpos.forEach(([p, n]) => { if (p < 0) bad.push(`«${n}» 줄을 못 찾았다`); });
for (let i = 1; i < wpos.length; i++) if (wpos[i][0] >= 0 && wpos[i - 1][0] >= 0 && wpos[i][0] < wpos[i - 1][0]) bad.push(`«${wpos[i][1]}» 가 «${wpos[i - 1][1]}» 보다 앞에 붙는다`);
if (wblk.indexOf("line('좌석 배치'") > -1) bad.push('내 완성물에 옛 이름 «좌석 배치» — 예식 준비 카드와 같은 «좌석 · 음료»로');
if (wblk.indexOf("'열기')") > -1) bad.push('내 완성물 여는 단추에 «열기» — «보기» 하나로');
if (bad.length) { console.log('━━ prep-order — 빨강 ' + bad.length + '건'); bad.forEach((x) => console.log('   · ' + x)); process.exit(1); }
console.log('━━ prep-order OK — 예식 준비 목록 = 줄이 다 있고 마감 순(PREP_MAP_1213 · 화면은 prep-map.mjs) · 예식 확인서 · 내 완성물은 청첩장 › 좌석 · 음료 › 예식 후 식사 › 식순 순서 그대로');
process.exit(0);
