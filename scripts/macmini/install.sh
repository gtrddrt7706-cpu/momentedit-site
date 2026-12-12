#!/bin/bash
# 맥미니 «바로 6» 설치 스크립트 — [MACMINI_SETUP_1205] (6-0 · 2026-12-05 초안)
#
# 무엇을 하나(차례대로 9단계 · 단계마다 «성공 / 이미 됨 / 실패» 한 줄):
#   1 확인          macOS · Apple 칩 · 관리자 계정 · FileVault · 자동 로그인 꺼짐
#   2 잠자기        pmset sleep 0 · disksleep 0 · autorestart 1 (정전 뒤 자동 켜기)
#   3 업데이트      자동 «설치»만 끔 · 확인은 켜 둠 → 야간 점검이 «업데이트 있음»을 알림
#   4 검사 사용자   «runner» 일반 사용자(관리자 아님 · 로그인 창에 안 보임)
#   5 도구          Homebrew · ffmpeg(소리 크기 측정) · 검사용 GNU 도구
#   6 러너 받기     GitHub 공식 러너 · SHA-256 대조 · 러너 3개(ME_RUNNERS 로 바꿈 · 한 기계에서 검사 칸을 나란히)
#   7 러너 등록     등록 토큰은 지금 이 창에서만 입력(화면에 안 보임 · 어디에도 저장 안 함)
#   8 서비스        LaunchDaemon(로그인 없이 · 실행 사용자 = runner · FileVault 유지 · 자동 로그인 안 함)
#   9 마무리        밤 백업 폴더 · 설치 기록
#
# 지키는 것:
#   - 등록 토큰(약 1시간 만료)과 관리자 비밀번호는 실행 때만 입력하고, 스크립트 · 대화 · 파일에 남기지 않는다.
#   - 다시 돌려도 안전하다 — 이미 된 단계는 바꾸지 않고 «이미 됨»으로 넘어간다.
#   - 바꾸기 전 설정은 처음 한 번만 적어 두고(되돌리기용), 되돌리기는 uninstall.sh.
#   - 공개 저장소인 동안에는 검사를 이 러너로 보내지 않는다 — 예약 검사는 저장소 변수 MACMINI_ON=1 일 때만 돈다.
#
# 쓰는 법(대표님 · 맥미니 «터미널» 앱에 붙여 넣기 한 번):
#   curl -fsSLo /tmp/me-install.sh https://raw.githubusercontent.com/gtrddrt7706-cpu/momentedit-site/main/scripts/macmini/install.sh && bash /tmp/me-install.sh
#
# 맥의 /bin/bash 는 3.2 다 — 연관 배열 · ${v,,} · mapfile 같은 4.x 문법을 쓰지 않는다.
# ME_ROOT · ME_TTY · ME_RUNNER_VERSION 은 시험(scripts/macmini/test/mock-run.sh)과 판 고정에만 쓴다.

# shellcheck disable=SC2015,SC2024,SC2317
#   SC2015: «A && B || fail» — fail 은 늘 멈추니 if-then-else 처럼 써도 된다
#   SC2024: 입력 · 출력 돌리기는 일부러 «내 계정» 쪽에 둔다(내 임시 파일 · 내 화면)
#   SC2317: cleanup 은 trap 으로 불린다
set -u

REPO_URL="https://github.com/gtrddrt7706-cpu/momentedit-site"
RUNNER_USER="runner"
RUNNER_NAME="macmini"
# 러너 수 — 한 PR 의 merge-guard 는 10칸 · 칸 합 약 137분 · 가장 긴 칸 약 22분(12/5 실측 5회).
# 러너 하나는 한 번에 한 칸만 돌아 하나면 PR 마다 2시간이 넘는다 → 기본 3(약 50분 · 어림). 4-1 이 첫 실측 뒤 정한다.
RUNNERS="${ME_RUNNERS:-3}"
RUNNER_LABELS="macmini"
SVC_LABEL="kr.momentedit.actions-runner"

ROOT="${ME_ROOT:-}"
TTY="${ME_TTY:-/dev/tty}"
LAUNCHD_DIR="$ROOT/Library/LaunchDaemons"
STATE_DIR="$ROOT/Library/Application Support/MomentEdit"
BEFORE="$STATE_DIR/before.env"
RUNNER_HOME="$ROOT/Users/$RUNNER_USER"
BACKUP_DIR="$RUNNER_HOME/backup"
BREW_PREFIX="$ROOT/opt/homebrew"
SU_PLIST="$ROOT/Library/Preferences/com.apple.SoftwareUpdate"
LW_PLIST="$ROOT/Library/Preferences/com.apple.loginwindow"

TOTAL=9
CUR=0
TMP_WORK=""
SUDO_KEEP=""

say()  { printf '%s\n' "$*"; }
# runner 홈은 남이 못 읽을 수 있다 — runner 파일의 있음/없음은 늘 sudo 로 본다(안 그러면 다시 돌릴 때 토큰을 또 묻는다).
rtest() { sudo test "$@"; }
rdir()  { printf '%s/actions-runner-%s' "$RUNNER_HOME" "$1"; }
step() { CUR=$1; printf '\n[%s/%s] %s\n' "$1" "$TOTAL" "$2"; }
ok()   { printf '  [%s/%s] 성공 · %s\n' "$CUR" "$TOTAL" "$*"; }
done_already() { printf '  [%s/%s] 이미 됨 · %s\n' "$CUR" "$TOTAL" "$*"; }
note() { printf '  주의 · %s\n' "$*"; }
fail() {
  printf '  [%s/%s] 실패 · %s\n' "$CUR" "$TOTAL" "$1"
  [ -n "${2:-}" ] && printf '  할 일 · %s\n' "$2"
  printf '\n여기서 멈췄어요. 고친 뒤 같은 줄을 다시 붙여 넣으면 이미 된 단계는 건너뛰고 이어서 합니다.\n'
  exit 1
}

cleanup() {
  [ -n "$SUDO_KEEP" ] && kill "$SUDO_KEEP" 2>/dev/null
  [ -n "$TMP_WORK" ] && rm -rf "$TMP_WORK"
}
trap cleanup EXIT

# 바꾸기 전 값을 처음 한 번만 적는다(두 번째 실행은 «바꾼 뒤 값»을 덮어쓰지 않는다).
remember() {  # remember KEY VALUE
  if ! grep -q "^$1=" "$BEFORE" 2>/dev/null; then
    printf '%s=%s\n' "$1" "$2" | sudo tee -a "$BEFORE" >/dev/null
  fi
}

pm_get() {  # pm_get sleep → 지금 값(없으면 빈칸)
  pmset -g 2>/dev/null | awk -v k="$1" '$1==k {print $2; exit}'
}

su_get() {  # su_get Key → 1 / 0 / unset
  local v
  v=$(defaults read "$SU_PLIST" "$1" 2>/dev/null) || { echo unset; return; }
  echo "$v"
}

# ─────────────────────────────────────────────────────────────
step 1 "확인 · macOS · Apple 칩 · 관리자 · FileVault"
[ "$(uname -s)" = "Darwin" ] || fail "macOS 가 아니에요($(uname -s))" "맥미니의 «터미널» 앱에서 실행해 주세요"
ARCH=$(uname -m)
case "$ARCH" in
  arm64)  RUNNER_PKG="osx-arm64" ;;
  x86_64) RUNNER_PKG="osx-x64" ;;
  *) fail "알 수 없는 칩($ARCH)" ;;
esac
[ "$(id -u)" != "0" ] || fail "sudo 없이 실행해야 해요(Homebrew 가 root 실행을 막아요)" "앞에 sudo 를 빼고 다시 붙여 넣기"
id -Gn | tr ' ' '\n' | grep -qx admin || fail "이 계정이 관리자가 아니에요" "대표님 관리자 계정으로 로그인한 뒤 다시"
( : < "$TTY" ) 2>/dev/null || fail "입력 창을 열 수 없어요" "«터미널» 앱에 직접 붙여 넣어 실행해 주세요(다른 프로그램을 거치지 않게)"
FV=$(fdesetup status 2>/dev/null)
case "$FV" in
  *"FileVault is On"*) FV_TXT="FileVault 켜짐" ;;
  *) FV_TXT="FileVault 꺼짐"; note "FileVault 가 꺼져 있어요(대표님 결정은 «유지») · 설치는 이어서 하고, 대표님 한 장의 FileVault 단계를 먼저 끝내 주세요" ;;
esac
if defaults read "$LW_PLIST" autoLoginUser >/dev/null 2>&1; then
  note "자동 로그인이 켜져 있어요(대표님 결정은 «안 함») · 시스템 설정 → 사용자 및 그룹 → 자동 로그인 «끔»"
fi
say "  관리자 비밀번호를 한 번 입력해 주세요(화면에 글자가 안 보이는 것이 정상이에요)."
sudo -v < "$TTY" || fail "관리자 비밀번호 확인이 안 됐어요" "다시 붙여 넣고 비밀번호를 천천히 입력"
# 설치하는 동안 sudo 가 풀리지 않게 잡아 둔다(비밀번호를 저장하는 것이 아니라 시간만 늘린다).
( while true; do sudo -n true 2>/dev/null; sleep 50; kill -0 "$$" 2>/dev/null || exit; done ) &
SUDO_KEEP=$!
sudo mkdir -p "$STATE_DIR" && sudo touch "$BEFORE" || fail "기록 폴더를 만들 수 없어요"
ok "macOS · $ARCH · 관리자 · $FV_TXT"

# ─────────────────────────────────────────────────────────────
step 2 "잠자기 끄기 · 정전 뒤 자동 켜기 (pmset)"
S0=$(pm_get sleep); D0=$(pm_get disksleep); A0=$(pm_get autorestart)
if [ "$S0" = "0" ] && [ "$D0" = "0" ] && [ "$A0" = "1" ]; then
  done_already "sleep 0 · disksleep 0 · autorestart 1"
else
  remember PM_SLEEP "${S0:-unset}"
  remember PM_DISKSLEEP "${D0:-unset}"
  remember PM_AUTORESTART "${A0:-unset}"
  sudo pmset -a sleep 0 disksleep 0 autorestart 1 || fail "pmset 이 거절했어요"
  [ "$(pm_get sleep)" = "0" ] && [ "$(pm_get autorestart)" = "1" ] || fail "설정이 남지 않았어요(pmset -g 확인)"
  ok "sleep 0 · disksleep 0 · autorestart 1"
fi

# ─────────────────────────────────────────────────────────────
step 3 "자동 업데이트 «설치 끔» · 확인은 켜 둠"
# 설치 끔: macOS 업데이트 · 긴급 보안 응답(재시작을 부를 수 있음) · 다운로드
# 켜 둠: 업데이트 확인 · 보안 정의 파일(XProtect · 재시작 없음)
SU_WANT="AutomaticallyInstallMacOSUpdates=0 CriticalUpdateInstall=0 AutomaticDownload=0 AutomaticCheckEnabled=1 ConfigDataInstall=1"
SU_CHANGED=0
for kv in $SU_WANT; do
  k=${kv%%=*}; v=${kv#*=}
  if [ "$(su_get "$k")" != "$v" ]; then
    remember "SU_$k" "$(su_get "$k")"
    if [ "$v" = "1" ]; then b=true; else b=false; fi
    sudo defaults write "$SU_PLIST" "$k" -bool "$b" || fail "업데이트 설정 $k 를 못 바꿨어요"
    [ "$(su_get "$k")" = "$v" ] || fail "업데이트 설정 $k 가 남지 않았어요"
    SU_CHANGED=1
  fi
done
if [ "$SU_CHANGED" = "0" ]; then done_already "설치 끔 · 확인 켬"; else ok "설치 끔 · 확인 켬(야간 점검이 «업데이트 있음»을 알림)"; fi

# ─────────────────────────────────────────────────────────────
step 4 "검사 전용 사용자 «$RUNNER_USER» (관리자 아님)"
if id "$RUNNER_USER" >/dev/null 2>&1; then
  if id -Gn "$RUNNER_USER" | tr ' ' '\n' | grep -qx admin; then
    fail "«$RUNNER_USER» 가 관리자예요" "시스템 설정 → 사용자 및 그룹 → $RUNNER_USER → «관리자» 끔 뒤 다시"
  fi
  rtest -d "$RUNNER_HOME" || fail "«$RUNNER_USER» 의 홈 폴더가 없어요($RUNNER_HOME)" "sudo createhomedir -c -u $RUNNER_USER 뒤 다시"
  done_already "«$RUNNER_USER» 있음 · 관리자 아님"
else
  # 비밀번호는 이 자리에서 만들고 바로 버린다(이 사용자로는 아무도 로그인하지 않는다 · 서비스만 이 이름으로 돈다).
  PW=$(LC_ALL=C tr -dc 'A-Za-z0-9' < /dev/urandom | head -c 32)
  sudo sysadminctl -addUser "$RUNNER_USER" -fullName "MomentEdit CI" -password "$PW" -home "/Users/$RUNNER_USER" >/dev/null 2>&1
  unset PW
  id "$RUNNER_USER" >/dev/null 2>&1 || fail "사용자를 만들지 못했어요" "시스템 설정 → 사용자 및 그룹에서 «$RUNNER_USER»(일반) 를 만든 뒤 다시"
  sudo createhomedir -c -u "$RUNNER_USER" >/dev/null 2>&1
  sudo dscl . create "/Users/$RUNNER_USER" IsHidden 1
  rtest -d "$RUNNER_HOME" || fail "«$RUNNER_USER» 의 홈 폴더를 만들지 못했어요($RUNNER_HOME)"
  ok "«$RUNNER_USER» 만듦 · 일반 사용자 · 로그인 창에 안 보임"
fi

# ─────────────────────────────────────────────────────────────
step 5 "도구 · Homebrew · ffmpeg(소리 크기) · 검사용 GNU 도구"
BREW="$BREW_PREFIX/bin/brew"
[ "$RUNNER_PKG" = "osx-x64" ] && BREW_PREFIX="$ROOT/usr/local" && BREW="$BREW_PREFIX/bin/brew"
if [ ! -x "$BREW" ]; then
  say "  Homebrew 설치 중(몇 분 걸려요 · Xcode 명령어 도구도 함께 깔려요)"
  BREW_SH=$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh) || fail "Homebrew 설치 파일을 못 받았어요" "인터넷 연결 확인 뒤 다시"
  NONINTERACTIVE=1 /bin/bash -c "$BREW_SH" < /dev/null || fail "Homebrew 설치가 실패했어요" "위 출력의 마지막 줄을 6-0 에 전달"
  [ -x "$BREW" ] || fail "Homebrew 가 $BREW 에 없어요"
fi
BREW_PKGS="ffmpeg coreutils gnu-sed grep findutils gawk jq"
MISSING=""
for p in $BREW_PKGS; do "$BREW" list --formula "$p" >/dev/null 2>&1 || MISSING="$MISSING $p"; done
if [ -n "$MISSING" ]; then
  # shellcheck disable=SC2086  # 이름 목록을 낱말로 나눠 넘긴다
  "$BREW" install $MISSING || fail "brew install$MISSING 가 실패했어요"
fi
FF="$BREW_PREFIX/bin/ffmpeg"
"$FF" -hide_banner -nostats -f lavfi -i "sine=frequency=1000:duration=1" -af ebur128 -f null - >/dev/null 2>&1 \
  || fail "ffmpeg 소리 크기 측정(ebur128) 시험이 실패했어요"
if [ -z "$MISSING" ]; then done_already "ffmpeg · GNU 도구 있음 · 크기 측정 시험 통과"; else ok "설치:$MISSING · 크기 측정 시험 통과"; fi

# ─────────────────────────────────────────────────────────────
step 6 "GitHub 러너 받기 · ${RUNNERS}개 (공식 배포 · SHA-256 대조)"
NEED=""
i=1; while [ "$i" -le "$RUNNERS" ]; do rtest -x "$(rdir "$i")/config.sh" || NEED="$NEED $i"; i=$((i + 1)); done
if [ -z "$NEED" ]; then
  done_already "러너 ${RUNNERS}개 있음($RUNNER_HOME/actions-runner-1 ~ $RUNNERS)"
else
  TMP_WORK=$(mktemp -d)
  REL=$(curl -fsSL https://api.github.com/repos/actions/runner/releases/latest) || fail "러너 판 정보를 못 받았어요" "인터넷 연결 확인 뒤 다시"
  VER="${ME_RUNNER_VERSION:-$(printf '%s' "$REL" | sed -n 's/.*"tag_name": *"v\([0-9.]*\)".*/\1/p' | head -n 1)}"
  [ -n "$VER" ] || fail "러너 판 번호를 못 읽었어요"
  # 공식 릴리스 본문에 <!-- BEGIN SHA osx-arm64 -->해시<!-- END SHA osx-arm64 --> 가 있다.
  WANT_SHA=$(printf '%s' "$REL" | grep -o "BEGIN SHA $RUNNER_PKG -->[0-9a-f]\{64\}" | head -n 1 | sed 's/.*-->//')
  [ -n "$WANT_SHA" ] || fail "공식 SHA-256 을 못 찾았어요(판 $VER)" "6-0 에 «러너 해시 없음» 전달"
  TGZ="$TMP_WORK/actions-runner-$RUNNER_PKG-$VER.tar.gz"
  curl -fsSL -o "$TGZ" "https://github.com/actions/runner/releases/download/v$VER/actions-runner-$RUNNER_PKG-$VER.tar.gz" \
    || fail "러너 파일을 못 받았어요(판 $VER)"
  GOT_SHA=$(shasum -a 256 "$TGZ" | awk '{print $1}')
  [ "$GOT_SHA" = "$WANT_SHA" ] || fail "러너 파일 SHA-256 이 공식 값과 달라요" "받은 파일을 쓰지 않았어요 · 잠시 뒤 다시"
  for i in $NEED; do
    D=$(rdir "$i")
    sudo mkdir -p "$D" && sudo chown "$RUNNER_USER" "$D" || fail "러너 폴더를 만들 수 없어요($D)"
    # 받은 파일은 내 임시 폴더(남이 못 읽음)에 있으니 표준 입력으로 넘겨 runner 가 푼다.
    sudo -u "$RUNNER_USER" -H tar -xzf - -C "$D" < "$TGZ" || fail "러너 파일을 풀지 못했어요($D)"
    rtest -x "$D/config.sh" || fail "풀었는데 config.sh 가 없어요($D)"
  done
  ok "판 $VER · SHA-256 일치 · 새로 푼 곳:$NEED"
fi
# 검사가 쓰는 길: Homebrew GNU 도구를 맥 기본 도구보다 앞에(리눅스용 검사 스크립트가 그대로 돌게).
RUN_PATH="$BREW_PREFIX/opt/coreutils/libexec/gnubin:$BREW_PREFIX/opt/gnu-sed/libexec/gnubin:$BREW_PREFIX/opt/grep/libexec/gnubin:$BREW_PREFIX/opt/findutils/libexec/gnubin:$BREW_PREFIX/bin:$BREW_PREFIX/sbin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
RUN_PATH="${RUN_PATH//$ROOT/}"
i=1; while [ "$i" -le "$RUNNERS" ]; do
  printf '%s\n' "$RUN_PATH" | sudo -u "$RUNNER_USER" -H tee "$(rdir "$i")/.path" >/dev/null
  printf 'LANG=en_US.UTF-8\nLC_ALL=en_US.UTF-8\n' | sudo -u "$RUNNER_USER" -H tee "$(rdir "$i")/.env" >/dev/null
  i=$((i + 1))
done

# ─────────────────────────────────────────────────────────────
step 7 "러너 등록 (등록 토큰은 지금만 · 화면에 안 보임)"
NEED=""
i=1; while [ "$i" -le "$RUNNERS" ]; do rtest -f "$(rdir "$i")/.runner" || NEED="$NEED $i"; i=$((i + 1)); done
if [ -z "$NEED" ]; then
  done_already "${RUNNERS}개 모두 등록됨($RUNNER_NAME-1 ~ $RUNNERS) · 토큰 필요 없음"
else
  say "  GitHub → site 저장소 → Settings → Actions → Runners → New self-hosted runner 화면의"
  say "  «--token» 뒤 글자(약 1시간 유효)를 복사해 붙여 넣고 Enter. 글자는 화면에 안 보여요."
  say "  (토큰 하나로 러너 ${RUNNERS}개를 모두 등록해요)"
  printf '  토큰: '
  IFS= read -rs TOKEN < "$TTY" || TOKEN=""
  printf '\n'
  [ -n "$TOKEN" ] || fail "토큰이 비었어요" "GitHub 화면에서 새 토큰을 받아 다시"
  TMP_WORK=${TMP_WORK:-$(mktemp -d)}
  CFG_LOG="$TMP_WORK/config.log"
  for i in $NEED; do
    # 토큰은 명령줄(ps 에 보임)에 싣지 않고 표준 입력으로만 넘긴다. 러너는 ACTIONS_RUNNER_INPUT_TOKEN 을 읽는다.
    printf '%s\n' "$TOKEN" | sudo -u "$RUNNER_USER" -H /bin/bash -c '
      IFS= read -r ACTIONS_RUNNER_INPUT_TOKEN; export ACTIONS_RUNNER_INPUT_TOKEN
      cd "$1" && exec ./config.sh --unattended --url "$2" --name "$3" --labels "$4" --work _work --replace
    ' _ "$(rdir "$i")" "$REPO_URL" "$RUNNER_NAME-$i" "$RUNNER_LABELS" > "$CFG_LOG" 2>&1
    RC=$?
    if [ "$RC" -ne 0 ] || ! rtest -f "$(rdir "$i")/.runner"; then
      unset TOKEN
      tail -n 5 "$CFG_LOG" 2>/dev/null | sed 's/^/    /'
      fail "등록이 거절됐어요($RUNNER_NAME-$i)" "토큰이 1시간 지났으면 GitHub 화면에서 새 토큰을 받아 다시(이미 된 러너는 건너뜀)"
    fi
  done
  unset TOKEN
  ok "등록됨:$NEED · 이름 $RUNNER_NAME-번호 · 라벨 self-hosted, macOS, $RUNNER_LABELS"
fi

# ─────────────────────────────────────────────────────────────
step 8 "서비스 · LaunchDaemon ${RUNNERS}개 (로그인 없이 · 실행 사용자 = $RUNNER_USER)"
# GitHub 기본(svc.sh)은 로그인해야 도는 LaunchAgent 다. FileVault 유지 · 자동 로그인 안 함 결정이라
# 시스템 서비스(LaunchDaemon)로 등록한다 → 정전 뒤 대표님이 자기 계정으로 한 번 로그인(디스크 잠금 풀기)하면
# runner 사용자로 로그인하지 않아도 러너가 돈다. 키는 러너 공식 틀(actions.runner.plist.template)과 같고 KeepAlive · HOME 만 더했다.
TMP_WORK=${TMP_WORK:-$(mktemp -d)}
H="/Users/$RUNNER_USER"
CHANGED=""
i=1; while [ "$i" -le "$RUNNERS" ]; do
  D=$(rdir "$i"); L="$SVC_LABEL.$i"; P="$LAUNCHD_DIR/$L.plist"
  RD="$H/actions-runner-$i"; LD="$H/Library/Logs/$L"
  rtest -f "$D/runsvc.sh" || sudo -u "$RUNNER_USER" -H cp "$D/bin/runsvc.sh" "$D/runsvc.sh" || fail "runsvc.sh 를 준비하지 못했어요($D)"
  sudo -u "$RUNNER_USER" -H mkdir -p "$RUNNER_HOME/Library/Logs/$L"
  NEW_PLIST="$TMP_WORK/$L.plist"
  cat > "$NEW_PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$L</string>
  <key>ProgramArguments</key><array><string>$RD/runsvc.sh</string></array>
  <key>UserName</key><string>$RUNNER_USER</string>
  <key>WorkingDirectory</key><string>$RD</string>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>30</integer>
  <key>ProcessType</key><string>Interactive</string>
  <key>SessionCreate</key><true/>
  <key>StandardOutPath</key><string>$LD/stdout.log</string>
  <key>StandardErrorPath</key><string>$LD/stderr.log</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>ACTIONS_RUNNER_SVC</key><string>1</string>
    <key>HOME</key><string>$H</string>
    <key>USER</key><string>$RUNNER_USER</string>
    <key>LANG</key><string>en_US.UTF-8</string>
  </dict>
</dict>
</plist>
EOF
  plutil -lint "$NEW_PLIST" >/dev/null || fail "서비스 설정 파일 문법이 틀렸어요($L)"
  LOADED=0; sudo launchctl print "system/$L" >/dev/null 2>&1 && LOADED=1
  if ! { [ -f "$P" ] && cmp -s "$NEW_PLIST" "$P" && [ "$LOADED" = "1" ]; }; then
    [ "$LOADED" = "1" ] && { sudo launchctl bootout "system/$L" 2>/dev/null; sleep 2; }
    sudo mkdir -p "$LAUNCHD_DIR"
    sudo cp "$NEW_PLIST" "$P" && sudo chown root:wheel "$P" && sudo chmod 644 "$P" || fail "서비스 파일을 놓지 못했어요($L)"
    sudo launchctl bootstrap system "$P" || fail "서비스를 켜지 못했어요($L)" "6-0 에 «launchctl bootstrap 실패» 전달"
    CHANGED="$CHANGED $i"
  fi
  n=0
  until sudo launchctl print "system/$L" 2>/dev/null | grep -q 'state = running'; do
    n=$((n + 1)); [ "$n" -ge 30 ] && fail "서비스가 30초 안에 «실행 중»이 되지 않았어요($L)" "로그: $LD/stderr.log"
    sleep 1
  done
  i=$((i + 1))
done
if [ -z "$CHANGED" ]; then done_already "서비스 ${RUNNERS}개 실행 중($SVC_LABEL.1 ~ $RUNNERS)"; else ok "서비스 켬:$CHANGED · ${RUNNERS}개 실행 중"; fi
say "  GitHub 화면에서 «$RUNNER_NAME-1» ~ «$RUNNER_NAME-$RUNNERS» 가 Idle(초록)로 보이면 정상이에요"

# ─────────────────────────────────────────────────────────────
step 9 "마무리 · 밤 백업 폴더 · 설치 기록"
if rtest -d "$BACKUP_DIR"; then
  done_already "백업 폴더 있음($BACKUP_DIR)"
else
  sudo -u "$RUNNER_USER" -H mkdir -p "$BACKUP_DIR" && sudo chmod 700 "$BACKUP_DIR" || fail "백업 폴더를 만들 수 없어요"
  ok "백업 폴더 만듦(7일치 · runner 만 읽음)"
fi
RV=$(sudo -u "$RUNNER_USER" -H "$(rdir 1)/bin/Runner.Listener" --version 2>/dev/null | head -n 1)
printf 'installed_at=%s\nrunners=%s\nsvc=%s\n' "$(date '+%Y-%m-%d %H:%M')" "$RUNNERS" "$SVC_LABEL" \
  | sudo tee "$STATE_DIR/installed.env" >/dev/null

say ""
say "끝났어요 · 9단계 모두 통과${RV:+ · 러너 $RV}"
say "다음 · 조직이 «macmini 심장박동 · 시험»을 수동 실행 한 건으로 첫 초록을 봅니다(대표님은 기다리시면 돼요)."
say "      첫 초록 뒤 몇 분 안에 대표님 비공개 클릭 → 그다음에 조직이 검사를 맥미니로 돌립니다(공개 동안은 클라우드 그대로)."
say "되돌리기 · bash /tmp/me-install.sh 대신 uninstall.sh 를 같은 방법으로 붙여 넣기"
exit 0
