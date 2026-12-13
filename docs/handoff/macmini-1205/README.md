# 맥미니 «바로 6» · 설치 스크립트 초안 (6-0 · 2026-12-05)

> [MACMINI_SETUP_1205] · 범위 CEO 12/5 15:27 «12/20 바로 6개» · 일정 0-S 일정표(12/9 초안 · 12/12 시험 · 12/19 준비 끝 · 12/20 켬 · 12/21 재부팅)
> 맥미니 방(대표님 방)은 12/20 전까지 읽지도 건드리지도 않는다 · 공개 저장소인 동안 검사를 맥미니로 보내지 않는다(비공개 전환과 같은 날) · Claude 사용량을 쓰는 일은 없다.

## 파일

| 파일 | 하는 일 |
|---|---|
| `scripts/macmini/install.sh` | 설치 9단계(단계마다 «성공 / 이미 됨 / 실패» 한 줄 · 다시 돌려도 안전) |
| `scripts/macmini/uninstall.sh` | 되돌리기 6단계(설치 전 값으로 · 다시 돌려도 안전) |
| `scripts/macmini/test/mock-run.sh` | 리눅스에서 맥 명령을 흉내 내 두 스크립트를 그대로 돌리는 시험(29칸 · 몇 초) · merge-guard 가 PR 마다 돌린다 |
| `scripts/macmini/issue.cjs` | 예약 검사의 알림 이슈 한 건(처음만 열고 주인을 부름 · 같은 문제는 본문만 고침 · 정상이면 닫음) |
| `.github/workflows/macmini-heartbeat.yml` | ② 심장박동(맥미니 · 매시) + 설치 날 «첫 초록» 수동 시험 |
| `.github/workflows/macmini-watch.yml` | ② «맥미니 로그인 필요» 알림(GitHub 러너 · 4시간마다 · 2시간 넘게 심장박동 없으면) |
| `.github/workflows/macmini-nightly.yml` | ③ 야간 점검(디스크 · 업데이트 있음 · 러너 판 · 백업 성공) + ⑤ 밤 백업(git bundle 7일치) |
| `.github/workflows/macmini-site-watch.yml` | ④ 사이트 감시(30분마다 넷 · 연속 2번 실패 때만) |
| `.github/workflows/merge-guard.yml` | ① 되돌림 스위치 — `runs-on` 두 줄이 저장소 변수 `CI_RUNNER` 를 본다(없거나 `github` = 지금 그대로) |

스위치 둘(둘 다 저장소 변수 · 지금은 없음 = 꺼짐):
- `MACMINI_ON=1` → 예약 검사 넷(②~⑤)이 돈다. 없으면 아무 일도 없다(심장박동 수동 시험만 누를 수 있음).
- `CI_RUNNER=macmini` → PR 검사(merge-guard 두 잡)가 맥미니로 간다. 없애거나 `github` 로 두면 10초 만에 GitHub 러너로 돌아온다.
- 두 변수 모두 **비공개로 바꾼 뒤에만** 켠다. 예약 · 수동 실행은 기본 가지 코드만 돌고 협업자만 누를 수 있어, 공개인 동안에도 남의 포크 PR 은 맥미니에 닿지 않는다.

## 꼭 넣을 것 3 — 어디에 들어갔나

| 0-S 확인 | 스크립트 자리 |
|---|---|
| ① 러너는 LaunchDaemon(로그인 없이 · 실행 사용자 = 검사 전용 · FileVault 유지 · 자동 로그인 안 함) | 8단계 `/Library/LaunchDaemons/kr.momentedit.actions-runner.N.plist` · `UserName=runner` · 4단계 runner = 일반 사용자 · 로그인 창 숨김 · 1단계가 FileVault 꺼짐 · 자동 로그인 켜짐을 «주의»로 알림(설치는 막지 않음) |
| ② 등록 토큰(약 1시간 만료)과 관리자 비밀번호는 실행 때만 입력하고, 스크립트 · 대화에 남기지 않음 | 1단계 `sudo -v`(터미널에 직접) · 7단계 `read -rs`(화면에 안 보임) → 표준 입력으로만 `config.sh` 에(명령줄 · `ps` 에 안 실림) → 바로 `unset` · 시험 B 가 출력 · 호출 기록 · 남은 파일에서 토큰 0을 잰다 |
| ③ pmset sleep 0 · autorestart 1. 자동 업데이트는 «설치 끔 + 야간 점검이 알림» | 2단계 `pmset -a sleep 0 disksleep 0 autorestart 1` · 3단계 자동 설치 · 긴급 보안 응답 · 자동 다운로드 끔 / 확인 · 보안 정의 파일 켬 · 야간 점검이 `softwareupdate -l` 로 알림 |

## 대표님이 하실 것(12/20 · 맥미니 «터미널» 앱 · 붙여 넣기 한 번)

```bash
curl -fsSLo /tmp/me-install.sh https://raw.githubusercontent.com/gtrddrt7706-cpu/momentedit-site/main/scripts/macmini/install.sh && bash /tmp/me-install.sh
```

- 묻는 것 둘: 관리자 비밀번호(1단계) · GitHub 등록 토큰(7단계 · Settings → Actions → Runners → New self-hosted runner 화면의 `--token` 뒤 글자). 둘 다 화면에 안 보이는 것이 정상.
- Claude 앱(맥미니 방)이 대신 실행하지 않는다 — 토큰이 대화에 들어가지 않게 대표님이 터미널에 직접 붙여 넣는다(스크립트도 터미널 입력 창이 없으면 1단계에서 멈춘다).
- 중간에 멈추면 같은 줄을 다시 붙여 넣는다 · 이미 된 단계는 건너뛴다(토큰이 1시간 지났으면 새 토큰).
- 시간: Homebrew · ffmpeg 설치가 대부분(어림 10 ~ 20분 · 인터넷 속도).

### 12/20 순서 — 공개 창 동안 검사를 맥미니로 보내지 않는다(0-S 결정 2 · 3 · 0-S 12/05 15:46 ㉠㉡㉢)

1. (저장소 공개 · 위 주소가 공개일 때만 열림) 대표님이 위 한 줄을 붙여 넣는다 → 9단계 끝.
2. ㉠ 공개 창 동안 저장소 변수 `CI_RUNNER` · `MACMINI_ON` 은 **만들지 않는다**(클라우드 그대로). PR · push 검사는 하나도 맥미니로 가지 않는다.
3. ㉡ 첫 초록은 조직이 «macmini 심장박동 · 시험»을 **수동 실행(workflow_dispatch) 한 건**으로만 본다. 수동 실행은 협업자만 누를 수 있어 바깥 사람 PR 은 이걸 켜지 못한다.
4. ㉢ 첫 초록 → **같은 자리에서 몇 분 안에** 대표님 비공개 클릭(Settings → General → 맨 아래 Change visibility → Private).
5. 그다음에야 조직이 `MACMINI_ON=1` · `CI_RUNNER=macmini` 를 만든다(4-2 검사 옮김 PR 과 같은 때).
- 확인 한 줄(대표님 · 1분): Settings → Actions → General → «Approval for running fork pull request workflows from contributors» 가 «Require approval for all external contributors»(바깥 기여자는 모두 승인 뒤 실행)인지 본다. 화면 이름은 그날 GitHub 화면으로 다시 확인(이 방에서 GitHub 문서가 열리지 않아 원문 대조 전).

## 1단계 · 검사 목록(잡마다 맥에서 그대로 / 고쳐야 함 / GitHub 에 남김)

12/5 실측: PR 하나의 merge-guard = 잡 10개 · 합 약 137분 · 가장 긴 잡 약 22분(성공 PR 5회 · 편차 2분 안).
러너 하나는 한 번에 잡 하나라 **러너 1개면 PR 마다 2시간이 넘는다** → 설치 스크립트는 러너 3개(`ME_RUNNERS` 로 바꿈 · 어림 약 50분). 소리 타이밍 검사가 한 기계에서 CPU 를 다투는지는 12/20 첫 실측으로 4-1 이 정한다(BGM_SOUND_SPLIT_1101 이 걱정한 자리).

| 워크플로 · 잡 | 판정 | 까닭 · 할 일 |
|---|---|---|
| merge-guard · guard | 맥에서 그대로(어림) | `sh` + node 20 + python3. GNU 전용은 `timeout` 4곳뿐 → 러너 길 맨 앞에 GNU coreutils(5단계) |
| merge-guard · bgm-sound (9칸) | 고쳐야 함(작음) | `playwright install --with-deps` 는 맥에서 그대로 · 칸 9개가 러너 3개를 나눠 씀 → 시간 · CPU 다툼 실측 필요 |
| nightly-screen | 고쳐야 함(작음) | `sudo apt-get install -y ffmpeg` 한 줄이 맥에 없음(ffmpeg 는 이미 깔림) → `if: runner.os == 'Linux'` |
| ai-safety (매일 · 비밀값 3) | 맥에서 그대로 | node 만 |
| ai-live-sim (수동 · 파일 신호) | 맥에서 그대로 | node 만 · 드묾 |
| deploy-check (수동 · 파일 신호) | 맥에서 그대로 | curl · grep 만 · 드묾 |
| gas-deploy (main push · clasp 비밀값) | GitHub 에 남김 추천 | 짧고 드묾 · GAS 배포 비밀값을 집 맥 디스크에 두지 않기 |

- 위 «고쳐야 함»은 검사 옮김 PR(12/20 비공개 뒤 · 4-2 병합)에서 함께 고친다 — 지금 고치면 공개 상태에서 바뀌는 것이 없어 확인할 길이 없다.

## raw 주소 바꿀 곳(비공개 뒤 열리지 않는 것)

| 자리 | 판정 |
|---|---|
| `automation/archive/guest-letter-email.gs` 로고(`raw.githubusercontent.com/.../email-logo-gold.png`) | 안 바꿈 · 은퇴한 옛 레터 GAS([LETTER_GAS_IDLE]) · 다시 쓰면 `https://www.momentedit.kr/assets/preview/email-logo-gold.png` 로 |
| `docs/handoff/insta-find.md` 자기 주소 · claude.ai 방들이 `docs/handoff/` 를 raw 로 읽는 길 | **정함(COO 12/05 15:53)** · 넘길 글은 아티팩트로 · 비공개 뒤 claude.ai 방은 docs/handoff 를 raw 로 읽지 않는다 |
| `automation/consultation/조회기능_설계서.md` 로고 언급 | 문서 속 설명뿐 · 안 바꿈 |
| GAS · 사이트 코드가 GitHub 을 읽는 곳 | 없음(`.gs` · `.js` · `.html` 전수 grep · 12/5) |
| Vercel 배포 | GitHub 앱 연결이라 비공개여도 그대로(12/20 첫 병합 뒤 배포 기록으로 확인) |

## 맥 전용 줄 · 공식 문서 근거표 (12/5 첫 판 · 12/12 에 빈칸 채움)

이 방에서 `support.apple.com` · `docs.github.com` 은 열리지 않았고, Apple 옛 man 페이지 주소는 404 였다. 원문을 받아 인용한 것만 «확인», 못 단 칸은 «미확인»(COO 12/05 15:53). ★[MACMINI_EVIDENCE_1213] 12/13 4-1 이 공식 문서 · 원본 코드로 다시 채움 — 남은 미확인은 맥에서만 볼 수 있는 두 줄(launchctl 새 하위 명령 · sysadminctl/createhomedir).

| 줄 | 근거 | 상태 |
|---|---|---|
| LaunchDaemon 은 `/Library/LaunchDaemons` · 로그인 없이 돈다 · `UserName` · `WorkingDirectory` · `KeepAlive` | Apple «Creating Launch Daemons and Agents»: "Property list files describing daemons are installed in /Library/LaunchDaemons" · "a daemon should not care whether a user is logged in" · 에이전트는 "executes only while that user is logged in" | 확인(12/5) |
| plist 키 `RunAtLoad` · `SessionCreate` · `ProcessType Interactive` · `EnvironmentVariables ACTIONS_RUNNER_SVC=1` · `ProgramArguments runsvc.sh` | actions/runner `src/Misc/layoutbin/actions.runner.plist.template`(GitHub 공식 러너 저장소 · svc.sh 가 쓰는 틀) — 같은 키를 그대로 씀 · 우리는 `KeepAlive` · `ThrottleInterval` · `HOME` 만 더함 | 확인(12/5) |
| 토큰을 `ACTIONS_RUNNER_INPUT_TOKEN` 환경 변수로 | actions/runner `CommandSettings.cs`: `string envPrefix = "ACTIONS_RUNNER_INPUT_";` | 앞머리 확인 · `TOKEN` 이름 맞춤은 12/12(Constants 파일) |
| 러너 묶음 SHA-256 | 공식 릴리스 본문 `<!-- BEGIN SHA osx-arm64 -->…<!-- END SHA osx-arm64 -->`(v2.338.2 · 2026-10-26) | 확인(12/5) |
| `runsvc.sh` 가 러너 서비스 본체를 띄움 | actions/runner `src/Misc/layoutbin/runsvc.sh`(Node 24) | 확인(12/5) |
| GitHub 기본 `svc.sh` 는 macOS 에서 LaunchAgent(로그인해야 돎) | actions/runner `src/Misc/layoutbin/darwin.svc.sh.template`: `LAUNCH_PATH="${HOME}/Library/LaunchAgents"` · `launchctl load -w` (main · 12/13 받음 · 파일 지문 4b03b3bec00f) · GitHub Docs «Configuring … as a service» 본문은 «default launchd service configuration»까지만 적음 | 확인(12/13 · 4-1 · 원본 코드) |
| 자체 러너는 비공개 저장소에만 권장 · 등록 토큰 약 1시간 | GitHub Docs «Adding self-hosted runners»: 자체 러너는 비공개 저장소에만 쓰라고 권함 · 토큰 «expires after one hour» · «Secure use reference»: «self-hosted runners should almost never be used for public repositories» | 확인(12/13 · 4-1) |
| `pmset -a sleep 0 disksleep 0 autorestart 1` | pmset(1) 원본 — apple-oss-distributions/PowerManagement `pmset/pmset.1`(main · 12/13 받음 · 지문 2c197bfcaec6): `sleep` · `disksleep` · `autorestart` 인자와 `-a`(모든 전원) | 확인(12/13 · 4-1 · 원본 man) |
| `launchctl bootstrap / bootout / print system/…` | launchctl(1) — 공개 원본(apple-oss-distributions/launchd `man/launchctl.1`)은 옛 판이라 `bootstrap` · `bootout` 하위 명령이 없음(12/13 4-1 확인) → 맥에서 `man launchctl` 로만 확인 가능 | 미확인(12/20 맥에서 `man launchctl` 한 번 · mock 29/29 는 흉내) |
| `com.apple.SoftwareUpdate` 키 다섯 | apple/device-management `mdm/profiles/com.apple.SoftwareUpdate.yaml`(release · 12/13 받음 · 지문 caa06a6930bc): `AutomaticallyInstallMacOSUpdates` · `CriticalUpdateInstall` · `AutomaticDownload` · `AutomaticCheckEnabled` · `ConfigDataInstall` 다섯 모두 정의됨 · install.sh 3단계 `SU_WANT` 와 이름 같음 | 확인(12/13 · 4-1 · 키 이름) |
| `sysadminctl -addUser / -deleteUser` · `createhomedir` · `dscl … IsHidden 1` | `dscl . create /Users/… IsHidden 1` = Apple 지원 «Hide a user account in macOS»(support.apple.com/en-us/102099 · 보관 문서)의 명령 그대로 · `sysadminctl` · `createhomedir` 는 공개 설명서 없음 | IsHidden 확인(12/13 · 4-1) · sysadminctl · createhomedir 미확인(12/20 맥에서 `sysadminctl -h` · `man createhomedir`) |
| FileVault 켜짐 → 재부팅 뒤 잠금 화면에서 기다림(데몬은 잠금이 풀린 뒤 시작) | Apple Platform Security «Volume encryption with FileVault in macOS»: «After a user turns on FileVault on a Mac, their credentials are required during the boot process.» | 확인(12/13 · 4-1 · 문서) · 데몬 시작 때는 12/21 재부팅 시험으로 |

## 시험 결과 (12/5 · 이 방)

- `bash -n` 통과 · `shellcheck 0.10.0` 경고 0(의도한 셋은 까닭을 적고 끔).
- `scripts/macmini/test/mock-run.sh` **29/29**: 첫 실행 순서 · 러너 3개 · 토큰 0 · 두 번째 실행 바꾸는 호출 0 · LaunchDaemon 키 · GNU 길 · 되돌리기(서비스 3 · 등록 3 · 사용자 · pmset · 업데이트 설정 처음처럼) · 되돌리기 두 번 · SHA 다르면 멈춤 · macOS 아니면 멈춤 · 2번 등록에서 멈춘 뒤 다시 → 2 · 3 만 · 알림 이슈 한 건.
- 일부러 깨 봄: 토큰을 명령줄로 · «이미 등록» 확인 빼기 · pmset 되돌리기 빼기 → 셋 다 빨강.

## 12/12 까지 남은 것(6-0)

1. 근거표 빈칸(위 «12/12») — 열리는 길로 원문을 받아 인용.
2. 맥 `/bin/bash` 3.2 로 문법 시험(지금은 bash 5 · 3.2 에 없는 문법은 쓰지 않음).
3. ~~raw · 다른 방 읽기 길~~ — 정함(COO 15:53 · 아티팩트로).
4. PR(이 가지) → 4-1 검토 → 4-2 병합(스위치 둘 다 꺼진 채 · 공개 상태에서 바뀌는 것 없음).
