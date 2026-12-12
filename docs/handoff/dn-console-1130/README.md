# J-1129-201 성혼선언 이름판 · ⑦ 콘솔 진행자 화면 한 칸 · ⑧ 실패 안내 — 시안(6-0 · 2026-11-30)

코드 PR 아님 · 시안만. main 27c42e0 의 새 진행 화면(1280)에 아래 조각만 얹어 찍었다(가짜 이름 김○○ · 이○○).

## 자리
«다음» 칸 큐 이름 바로 아래 작은 한 줄(`.dnl`) · 성혼 선언 큐가 «다음»일 때만 · 그 큐가 나가면 사라짐.

| 상태 | 작은 글 | 단추 |
|---|---|---|
| A 받아 둠 | **이름판 · 받아 둠** 김○○ · 이○○ · 0:14 | «이름 없는 판으로»(그 큐 나가기 전만) |
| B 진행자가 바꿈 | **이름 없는 판** 진행자가 바꿈 · 다시 누르면 이름판 | «이름판으로» · 누르면 알림 «이름 없는 판으로 바꿨어요» |
| C 못 받음(⑧) | **이름 없는 판** 이름판을 받지 못했어요 (코드 V6) | 없음 · 시작 때 알림 한 번 «이름판 없음 · 이름 없는 판으로» |

## ⑧ 실패 안내 글(오류코드 규칙 · V = 목소리)
- 받기 끊김: «이름판을 받지 못했어요 (코드 V6)» → 이름 없는 판으로 저절로
- 아직 안 만들어짐 · 승인 전: «이름판이 아직 없어요» → 이름 없는 판(코드 없음 · 실패가 아니라 상태)
- 재생 실패(그 순간): 지금 콘솔 그대로 «소리를 재생하지 못했어요 (코드 M6/M7)» → 진행자 GO 로 이름 없는 판
- 진행 화면 글은 큐 글 그대로라 이름판 · 이름 없는 판 둘 다 «다음 멘트» 칸에 그 판 글이 나온다

## 조각(HTML · CSS · 새 진행 화면 토큰 그대로)
```html
<span class="dnl"><b>이름판 · 받아 둠</b> <span class="why">김○○ · 이○○ · 0:14</span><button type="button" class="dnb">이름 없는 판으로</button></span>
```
```css
body.nx .upc .dnl{display:block;margin:4px 0 0;font-size:12px;line-height:1.5;color:var(--sub)}
body.nx .upc .dnl b{font-weight:600;color:var(--gold-text)}
body.nx .upc .dnl.off b{color:var(--sub)}
body.nx .upc .dnl .why{color:var(--dim)}
body.nx .upc .dnb{margin-left:8px;font-size:11.5px;color:var(--sub);background:var(--bg2);border:1px solid var(--line);border-radius:99px;padding:2px 10px;line-height:1.5;cursor:pointer}
```
캡처: console-a-ready.png · console-b-plain.png · console-c-fail.png(1280 · 2배)
