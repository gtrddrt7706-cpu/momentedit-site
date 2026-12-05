#!/bin/bash
# 맥미니 «바로 6» 되돌리기 — [MACMINI_SETUP_1205] install.sh 의 짝 (6-0 · 2026-12-05 초안)
#
# 차례대로 6단계 · 단계마다 «성공 / 이미 됨 / 건너뜀 / 실패» 한 줄 · 다시 돌려도 안전.
#   1 확인          macOS · 관리자 비밀번호(지금만 입력)
#   2 서비스 끄기   LaunchDaemon 내리고 파일 지움
#   3 등록 지우기   GitHub «지우기 토큰»을 지금만 입력 · Enter 만 누르면 GitHub 화면에서 지우라고 안내
#   4 사용자 지우기 runner 사용자 · 러너 · 밤 백업(묻고 나서)
#   5 설정 되돌리기 잠자기 · 업데이트 설정을 설치 전 값으로(install.sh 가 처음 적어 둔 값)
#   6 마무리        기록 폴더 지움 · Homebrew · ffmpeg 는 그대로 둠(지우려면 brew uninstall ffmpeg)
#
# 쓰는 법(맥미니 «터미널»):
#   curl -fsSLo /tmp/me-uninstall.sh https://raw.githubusercontent.com/gtrddrt7706-cpu/momentedit-site/main/scripts/macmini/uninstall.sh && bash /tmp/me-uninstall.sh
#   (저장소가 비공개가 된 뒤에는 install 때 받은 폴더의 uninstall.sh 를 쓰거나, 조직이 파일로 전달)
#
# shellcheck disable=SC2015,SC2024,SC2317
#   SC2015: «A && B || fail» — fail 은 늘 멈춘다 · SC2024: 돌리기는 일부러 내 계정 쪽 · SC2317: cleanup 은 trap
set -u

RUNNER_USER="runner"
SVC_LABEL="kr.momentedit.actions-runner"

ROOT="${ME_ROOT:-}"
TTY="${ME_TTY:-/dev/tty}"
LAUNCHD_DIR="$ROOT/Library/LaunchDaemons"
STATE_DIR="$ROOT/Library/Application Support/MomentEdit"
BEFORE="$STATE_DIR/before.env"
RUNNER_HOME="$ROOT/Users/$RUNNER_USER"
SU_PLIST="$ROOT/Library/Preferences/com.apple.SoftwareUpdate"

TOTAL=6
CUR=0
SUDO_KEEP=""

say()  { printf '%s\n' "$*"; }
rtest() { sudo test "$@"; }
step() { CUR=$1; printf '\n[%s/%s] %s\n' "$1" "$TOTAL" "$2"; }
ok()   { printf '  [%s/%s] 성공 · %s\n' "$CUR" "$TOTAL" "$*"; }
done_already() { printf '  [%s/%s] 이미 됨 · %s\n' "$CUR" "$TOTAL" "$*"; }
skip() { printf '  [%s/%s] 건너뜀 · %s\n' "$CUR" "$TOTAL" "$*"; }
fail() {
  printf '  [%s/%s] 실패 · %s\n' "$CUR" "$TOTAL" "$1"
  [ -n "${2:-}" ] && printf '  할 일 · %s\n' "$2"
  printf '\n여기서 멈췄어요. 고친 뒤 같은 줄을 다시 붙여 넣으면 이미 된 단계는 건너뛰고 이어서 합니다.\n'
  exit 1
}
cleanup() { [ -n "$SUDO_KEEP" ] && kill "$SUDO_KEEP" 2>/dev/null; }
trap cleanup EXIT

before_get() {  # before_get KEY → 설치 전 값(없으면 빈칸)
  sudo cat "$BEFORE" 2>/dev/null | sed -n "s/^$1=//p" | head -n 1
}

# ─────────────────────────────────────────────────────────────
step 1 "확인 · macOS · 관리자"
[ "$(uname -s)" = "Darwin" ] || fail "macOS 가 아니에요($(uname -s))"
[ "$(id -u)" != "0" ] || fail "sudo 없이 실행해 주세요"
( : < "$TTY" ) 2>/dev/null || fail "입력 창을 열 수 없어요" "«터미널» 앱에 직접 붙여 넣어 실행해 주세요"
say "  관리자 비밀번호를 한 번 입력해 주세요(화면에 글자가 안 보이는 것이 정상이에요)."
sudo -v < "$TTY" || fail "관리자 비밀번호 확인이 안 됐어요"
( while true; do sudo -n true 2>/dev/null; sleep 50; kill -0 "$$" 2>/dev/null || exit; done ) &
SUDO_KEEP=$!
ok "확인"

# ─────────────────────────────────────────────────────────────
step 2 "서비스 끄기 ($SVC_LABEL.번호)"
CHANGED=0
for P in "$LAUNCHD_DIR/$SVC_LABEL".*.plist; do
  [ -f "$P" ] || continue
  L=$(basename "$P" .plist)
  if sudo launchctl print "system/$L" >/dev/null 2>&1; then
    sudo launchctl bootout "system/$L" || fail "서비스를 끄지 못했어요($L)"
  fi
  sudo rm -f "$P" || fail "서비스 파일을 못 지웠어요($L)"
  CHANGED=$((CHANGED + 1))
done
if [ "$CHANGED" -gt 0 ]; then ok "서비스 ${CHANGED}개 끔 · 파일 지움"; else done_already "서비스 없음"; fi

# ─────────────────────────────────────────────────────────────
step 3 "GitHub 등록 지우기"
# runner 홈은 남이 못 읽을 수 있어 목록도 sudo 로 본다.
REG=$(sudo find "$RUNNER_HOME" -maxdepth 2 -path '*/actions-runner-*/.runner' 2>/dev/null | sed 's#/\.runner$##' | tr '\n' ' ')
if [ -z "${REG// /}" ]; then
  done_already "등록 기록 없음"
else
  say "  GitHub → site 저장소 → Settings → Actions → Runners → macmini-1 → Remove 화면의 토큰을 붙여 넣고 Enter(하나로 모두 지워요)."
  say "  (Enter 만 누르면 건너뛰어요 · 그때는 같은 화면에서 «Force remove» 를 눌러 주세요)"
  printf '  지우기 토큰: '
  IFS= read -rs TOKEN < "$TTY" || TOKEN=""
  printf '\n'
  if [ -z "$TOKEN" ]; then
    skip "GitHub 화면에서 «macmini-번호» 를 직접 지워 주세요(Settings → Actions → Runners)"
  else
    BAD=0
    for D in $REG; do
      printf '%s\n' "$TOKEN" | sudo -u "$RUNNER_USER" -H /bin/bash -c '
        IFS= read -r ACTIONS_RUNNER_INPUT_TOKEN; export ACTIONS_RUNNER_INPUT_TOKEN
        cd "$1" && exec ./config.sh remove
      ' _ "$D" >/dev/null 2>&1 || BAD=$((BAD + 1))
    done
    unset TOKEN
    if [ "$BAD" -eq 0 ]; then ok "GitHub 에서 지움"; else skip "${BAD}개가 거절됐어요 · GitHub 화면에서 «macmini-번호» 를 직접 지워 주세요"; fi
  fi
fi

# ─────────────────────────────────────────────────────────────
step 4 "검사 사용자 «$RUNNER_USER» · 러너 · 밤 백업 지우기"
if ! id "$RUNNER_USER" >/dev/null 2>&1; then
  done_already "사용자 없음"
else
  printf '  «%s» 와 그 안의 밤 백업(7일치)까지 지울까요? 지우려면 yes 입력, 그대로 두려면 Enter: ' "$RUNNER_USER"
  IFS= read -r ANS < "$TTY" || ANS=""
  if [ "$ANS" = "yes" ]; then
    sudo sysadminctl -deleteUser "$RUNNER_USER" >/dev/null 2>&1
    id "$RUNNER_USER" >/dev/null 2>&1 && fail "사용자를 지우지 못했어요" "시스템 설정 → 사용자 및 그룹에서 «$RUNNER_USER» 지우기"
    rtest -d "$RUNNER_HOME" && sudo rm -rf "$RUNNER_HOME"
    ok "«$RUNNER_USER» · 러너 · 백업 지움"
  else
    sudo /bin/sh -c 'rm -rf "$1"/actions-runner-*' _ "$RUNNER_HOME" || fail "러너 폴더를 못 지웠어요"
    skip "사용자와 백업은 남김 · 러너 폴더만 지움"
  fi
fi

# ─────────────────────────────────────────────────────────────
step 5 "잠자기 · 업데이트 설정 되돌리기 (설치 전 값)"
if ! rtest -f "$BEFORE"; then
  done_already "설치 전 기록 없음(이미 되돌렸거나 바꾼 적 없음)"
else
  N=0
  PS=$(before_get PM_SLEEP); PD=$(before_get PM_DISKSLEEP); PA=$(before_get PM_AUTORESTART)
  ARGS=""
  [ -n "$PS" ] && [ "$PS" != "unset" ] && ARGS="$ARGS sleep $PS"
  [ -n "$PD" ] && [ "$PD" != "unset" ] && ARGS="$ARGS disksleep $PD"
  [ -n "$PA" ] && [ "$PA" != "unset" ] && ARGS="$ARGS autorestart $PA"
  if [ -n "$ARGS" ]; then
    # shellcheck disable=SC2086  # «이름 값» 짝을 낱말로 나눠 넘긴다
    sudo pmset -a $ARGS || fail "pmset 되돌리기가 거절됐어요"
    N=$((N + 1))
  fi
  for k in AutomaticallyInstallMacOSUpdates CriticalUpdateInstall AutomaticDownload AutomaticCheckEnabled ConfigDataInstall; do
    v=$(before_get "SU_$k")
    [ -z "$v" ] && continue
    if [ "$v" = "unset" ]; then
      sudo defaults delete "$SU_PLIST" "$k" 2>/dev/null
    else
      if [ "$v" = "1" ]; then b=true; else b=false; fi
      sudo defaults write "$SU_PLIST" "$k" -bool "$b" || fail "업데이트 설정 $k 되돌리기 실패"
    fi
    N=$((N + 1))
  done
  ok "설치 전 값으로 되돌림(${N}곳)"
fi

# ─────────────────────────────────────────────────────────────
step 6 "마무리"
if rtest -d "$STATE_DIR"; then sudo rm -rf "$STATE_DIR"; ok "기록 폴더 지움"; else done_already "기록 폴더 없음"; fi
say ""
say "되돌리기 끝 · Homebrew · ffmpeg 는 그대로 뒀어요(다른 데 쓰여도 해가 없어요)."
say "검사를 GitHub 러너로 돌리는 것은 저장소 변수 CI_RUNNER 를 지우거나 github 로 두면 됩니다(조직이 합니다)."
exit 0
