#!/bin/bash
# 맥미니 설치 · 되돌리기 «맥 명령 흉내» 시험 — [MACMINI_MOCK_1205] (6-0 · 2026-12-05)
#
# 리눅스(클라우드 방 · CI)에서 install.sh · uninstall.sh 를 그대로 돌린다. 맥 전용 명령(pmset · defaults ·
# sysadminctl · dscl · createhomedir · launchctl · fdesetup · plutil · brew)과 sudo · curl 은 가짜로 바꿔
# «무엇을 어떤 순서로 불렀나»를 적고, 그 기록으로 판정한다.
#
# 보는 것:
#   A 첫 실행      9단계 모두 성공 · 순서(잠자기 → 사용자 → 도구 → 러너 받기 → 등록 → 서비스)
#   B 토큰         등록 토큰이 출력 · 호출 기록 · 남은 파일 어디에도 없다 · 명령줄로 넘어가지 않는다
#   C 두 번째 실행 바꾸는 호출 0 · 토큰을 다시 묻지 않는다 · 9단계 모두 «이미 됨»
#   D 서비스 파일  LaunchDaemon · UserName=runner · RunAtLoad · KeepAlive (plist 문법 검사)
#   E 되돌리기     서비스 내림 · 등록 지움 · 사용자 지움 · pmset · 업데이트 설정이 설치 전 값으로
#   F 되돌리기 두 번 안전하게 끝남
#   G 실패 길      SHA-256 이 다르면 6단계에서 멈추고 등록 · 서비스로 가지 않는다
#   H 실패 길      macOS 가 아니면 1단계에서 멈춘다
#
# 쓰는 법: bash scripts/macmini/test/mock-run.sh   (끝 줄 «MOCK PASS n/n» 이면 통과 · 아니면 exit 1)

set -u
HERE=$(cd "$(dirname "$0")/.." && pwd)
INSTALL="$HERE/install.sh"
UNINSTALL="$HERE/uninstall.sh"
if [ -n "${MOCK_KEEP:-}" ]; then W=$MOCK_KEEP; mkdir -p "$W"; else W=$(mktemp -d); trap 'rm -rf "$W"' EXIT; fi   # MOCK_KEEP=폴더 → 기록을 남겨 본다
TOKEN="AAAAMOCKREGTOKEN7f3c9e"
RMTOKEN="BBBBMOCKREMOVETOKEN2a1"
PASS=0; FAILN=0
pass() { PASS=$((PASS + 1)); printf 'ok   %s\n' "$1"; }
bad()  { FAILN=$((FAILN + 1)); printf 'FAIL %s\n' "$1"; }
check() { if eval "$2"; then pass "$1"; else bad "$1"; fi; }

# ── 가짜 맥 만들기 ──────────────────────────────────────────
setup_mac() {  # setup_mac DIR
  local M=$1
  mkdir -p "$M/bin" "$M/root" "$M/st/pmset" "$M/st/def" "$M/st/users" "$M/st/brew" "$M/st/launchd"
  : > "$M/calls.log"
  printf '1\n' > "$M/st/pmset/sleep"; printf '10\n' > "$M/st/pmset/disksleep"; printf '0\n' > "$M/st/pmset/autorestart"
  local B="$M/bin"
  cat > "$B/_log" <<'EOF'
#!/bin/bash
printf '%s\n' "$*" >> "$MOCK/calls.log"
EOF
  cat > "$B/uname" <<'EOF'
#!/bin/bash
case "$1" in -s) echo "${MOCK_OS:-Darwin}";; -m) echo arm64;; *) echo Darwin;; esac
EOF
  cat > "$B/id" <<'EOF'
#!/bin/bash
if [ "$1" = "-u" ]; then echo 501; exit 0; fi
if [ "$1" = "-Gn" ] && [ -z "${2:-}" ]; then echo "staff everyone admin"; exit 0; fi
u=${2:-$1}
[ -d "$MOCK/st/users/$u" ] || exit 1
[ "$1" = "-Gn" ] && echo "staff everyone" || echo "uid=502($u)"
EOF
  cat > "$B/fdesetup" <<'EOF'
#!/bin/bash
echo "FileVault is On."
EOF
  cat > "$B/sudo" <<'EOF'
#!/bin/bash
_log "sudo $*"
while [ $# -gt 0 ]; do
  case "$1" in
    -v) exit 0;;
    -n|-H|-E) shift;;
    -u) shift 2;;
    *) break;;
  esac
done
[ $# -eq 0 ] && exit 0
exec "$@"
EOF
  cat > "$B/pmset" <<'EOF'
#!/bin/bash
if [ "$1" = "-g" ]; then
  for k in sleep disksleep autorestart; do printf ' %-20s %s\n' "$k" "$(cat "$MOCK/st/pmset/$k")"; done; exit 0
fi
_log "pmset $*"
shift
while [ $# -ge 2 ]; do printf '%s\n' "$2" > "$MOCK/st/pmset/$1"; shift 2; done
EOF
  cat > "$B/defaults" <<'EOF'
#!/bin/bash
op=$1; f=$(printf '%s' "$2" | tr '/ ' '__'); k=$3; d="$MOCK/st/def/$f"; mkdir -p "$d"
case "$op" in
  read) [ -f "$d/$k" ] || exit 1; cat "$d/$k";;
  write) _log "defaults write $2 $k $4 $5"; [ "$5" = "true" ] && echo 1 > "$d/$k" || echo 0 > "$d/$k";;
  delete) _log "defaults delete $2 $k"; rm -f "$d/$k";;
esac
EOF
  cat > "$B/sysadminctl" <<'EOF'
#!/bin/bash
_log "sysadminctl $1 $2"
case "$1" in
  -addUser) mkdir -p "$MOCK/st/users/$2";;
  -deleteUser) rm -rf "$MOCK/st/users/$2" "$ME_ROOT/Users/$2";;
esac
EOF
  cat > "$B/createhomedir" <<'EOF'
#!/bin/bash
_log "createhomedir $*"
mkdir -p "$ME_ROOT/Users/$3"
EOF
  cat > "$B/dscl" <<'EOF'
#!/bin/bash
_log "dscl $*"
EOF
  cat > "$B/chown" <<'EOF'
#!/bin/bash
_log "chown $*"
EOF
  cat > "$B/sleep" <<'EOF'
#!/bin/bash
exit 0
EOF
  cat > "$B/plutil" <<'EOF'
#!/bin/bash
python3 -c 'import plistlib,sys; plistlib.load(open(sys.argv[1],"rb"))' "$2"
EOF
  cat > "$B/launchctl" <<'EOF'
#!/bin/bash
L="$MOCK/st/launchd"
case "$1" in
  print) n=${2#system/}; [ -f "$L/$n" ] || exit 113; echo "	state = running";;
  bootstrap) _log "launchctl bootstrap $2"; n=$(basename "$3" .plist); touch "$L/$n";;
  bootout) _log "launchctl bootout $2"; rm -f "$L/${2#system/}";;
esac
EOF
  cat > "$B/curl" <<'EOF'
#!/bin/bash
out=""; url=""
while [ $# -gt 0 ]; do case "$1" in -o) out=$2; shift 2;; -*) shift;; *) url=$1; shift;; esac; done
_log "curl $url"
case "$url" in
  *Homebrew/install*) printf '%s\n' 'mkdir -p "$ME_ROOT/opt/homebrew/bin"; cp "$MOCK/bin/_brew" "$ME_ROOT/opt/homebrew/bin/brew"';;
  *api.github.com/repos/actions/runner/releases/latest) cat "$MOCK/release.json";;
  *actions-runner-osx-arm64-*) cp "$MOCK/runner.tgz" "$out";;
  *) exit 22;;
esac
EOF
  cat > "$B/_brew" <<'EOF'
#!/bin/bash
case "$1" in
  list) [ -f "$MOCK/st/brew/$3" ];;
  install) shift; _log "brew install $*"; for p in "$@"; do touch "$MOCK/st/brew/$p"; done
           printf '#!/bin/bash\nexit 0\n' > "$ME_ROOT/opt/homebrew/bin/ffmpeg"; chmod +x "$ME_ROOT/opt/homebrew/bin/ffmpeg";;
esac
EOF
  chmod +x "$B"/*

  # 가짜 러너 묶음(config.sh 는 토큰을 환경 변수로만 받는다 · 명령줄 토큰은 거절)
  local R="$M/runner-src"; mkdir -p "$R/bin"
  cat > "$R/config.sh" <<'EOF'
#!/bin/bash
for a in "$@"; do case "$a" in --token) echo "명령줄 토큰 금지" >&2; exit 9;; esac; done
if [ "${1:-}" = "remove" ]; then
  [ "${ACTIONS_RUNNER_INPUT_TOKEN:-}" = "$MOCK_RMTOKEN" ] || exit 3
  _log "config.sh remove"; rm -f .runner; exit 0
fi
[ "${ACTIONS_RUNNER_INPUT_TOKEN:-}" = "$MOCK_TOKEN" ] || { echo "토큰 틀림" >&2; exit 3; }
case " $* " in *" --name ${MOCK_FAILNAME:-없음} "*) echo "토큰 만료" >&2; exit 4;; esac
_log "config.sh register $*"
printf '{"agentName":"macmini"}\n' > .runner
EOF
  printf '#!/bin/bash\nexit 0\n' > "$R/bin/runsvc.sh"
  printf '#!/bin/bash\necho 2.999.0\n' > "$R/bin/Runner.Listener"
  chmod +x "$R/config.sh" "$R/bin/"*
  tar -czf "$M/runner.tgz" -C "$R" .
  local SHA; SHA=$(shasum -a 256 "$M/runner.tgz" | awk '{print $1}')
  [ "${MOCK_BADSHA:-0}" = "1" ] && SHA=$(printf '%064d' 0)
  printf '{"tag_name": "v2.999.0", "body": "<!-- BEGIN SHA osx-arm64 -->%s<!-- END SHA osx-arm64 -->"}\n' "$SHA" > "$M/release.json"
}

run_mac() {  # run_mac DIR SCRIPT INPUT → 출력은 DIR/out.N
  local M=$1 S=$2 IN=$3
  RUNS=$((RUNS + 1))
  printf '%b' "$IN" | env MOCK="$M" ME_ROOT="$M/root" ME_TTY=/dev/stdin PATH="$M/bin:$PATH" \
    MOCK_TOKEN="$TOKEN" MOCK_RMTOKEN="$RMTOKEN" MOCK_OS="${MOCK_OS:-Darwin}" MOCK_FAILNAME="${MOCK_FAILNAME:-}" \
    bash "$S" > "$M/out.$RUNS" 2>&1
  echo $? > "$M/rc.$RUNS"
}
RUNS=0

# ── A · B · D 첫 실행 ───────────────────────────────────────
M="$W/mac1"; setup_mac "$M"
run_mac "$M" "$INSTALL" "$TOKEN\n"; R1=$RUNS
check "A 첫 실행 exit 0" "[ \"\$(cat $M/rc.$R1)\" = 0 ]"
check "A 러너 3개 등록 · 서비스 3개" "[ \"\$(grep -c '^config.sh register' $M/calls.log)\" = 3 ] && [ \"\$(grep -c '^launchctl bootstrap' $M/calls.log)\" = 3 ] && grep -q -- '--name macmini-3 ' $M/calls.log"
check "A 9단계 모두 성공/이미 됨" "[ \"\$(grep -cE '^  \[[1-9]/9\] (성공|이미 됨)' $M/out.$R1)\" = 9 ]"
ORDER=$(grep -oE '^(pmset -a|sysadminctl -addUser|brew install|curl .*actions-runner-osx|config.sh register|launchctl bootstrap)' "$M/calls.log" | awk '!s[$1]++ {print $1}' | tr '\n' ' ')
check "A 순서 · 잠자기 → 사용자 → 도구 → 러너 받기 → 등록 → 서비스 ($ORDER)" "[ \"$ORDER\" = 'pmset sysadminctl brew curl config.sh launchctl ' ]"
check "A pmset sleep 0 · disksleep 0 · autorestart 1" "[ \"\$(cat $M/st/pmset/sleep)\$(cat $M/st/pmset/disksleep)\$(cat $M/st/pmset/autorestart)\" = 001 ]"
SUD="$M/st/def/$(printf '%s' "$M/root/Library/Preferences/com.apple.SoftwareUpdate" | tr '/ ' '__')"
check "A 업데이트 자동 설치 끔 · 확인 켬" "[ \"\$(cat $SUD/AutomaticallyInstallMacOSUpdates)\$(cat $SUD/CriticalUpdateInstall)\$(cat $SUD/AutomaticCheckEnabled)\" = 001 ]"
check "B 토큰이 출력에 없음" "! grep -q '$TOKEN' $M/out.$R1"
check "B 토큰이 호출 기록(명령줄)에 없음" "! grep -q '$TOKEN' $M/calls.log"
check "B 토큰이 남은 파일에 없음" "! grep -rq '$TOKEN' $M/root"
check "B 등록은 표준 입력으로만(config.sh 가 --token 을 받지 않음)" "grep -q 'config.sh register --unattended' $M/calls.log && ! grep -q -- '--token' $M/calls.log"
P="$M/root/Library/LaunchDaemons/kr.momentedit.actions-runner.2.plist"
check "D LaunchDaemon 파일 있음 · plist 문법" "python3 -c 'import plistlib,sys; plistlib.load(open(sys.argv[1],\"rb\"))' '$P'"
check "D UserName=runner · RunAtLoad · KeepAlive · 로그인 창 숨김" "python3 - '$P' <<'PY'
import plistlib,sys
d=plistlib.load(open(sys.argv[1],'rb'))
assert d['UserName']=='runner' and d['RunAtLoad'] is True and d['KeepAlive'] is True
assert d['ProgramArguments']==['/Users/runner/actions-runner-2/runsvc.sh'] and d['Label']=='kr.momentedit.actions-runner.2'
assert d['EnvironmentVariables']['HOME']=='/Users/runner'
PY
grep -q 'dscl . create /Users/runner IsHidden 1' $M/calls.log"
check "D 러너 길에 GNU 도구가 맥 기본보다 앞" "head -c 60 $M/root/Users/runner/actions-runner-3/.path | grep -q '^/opt/homebrew/opt/coreutils/libexec/gnubin'"

# ── C 두 번째 실행 ──────────────────────────────────────────
cp "$M/calls.log" "$M/calls.1"
run_mac "$M" "$INSTALL" ""; R2=$RUNS
NEW=$(diff "$M/calls.1" "$M/calls.log" | sed 's/^> //' | grep -E '^(pmset -a|defaults write|sysadminctl|brew install|config\.sh |launchctl boot|curl )' || true)
check "C 두 번째 실행 exit 0 (토큰 입력 없이)" "[ \"\$(cat $M/rc.$R2)\" = 0 ]"
check "C 2~9단계 모두 «이미 됨»(1단계는 늘 확인)" "[ \"\$(grep -cE '^  \[[2-9]/9\] 이미 됨' $M/out.$R2)\" = 8 ]"
check "C 바꾸는 호출 0" "[ -z \"$NEW\" ]"
check "C 설치 전 값은 첫 값 그대로(sleep 1)" "grep -qx 'PM_SLEEP=1' '$M/root/Library/Application Support/MomentEdit/before.env'"

# ── E · F 되돌리기 ─────────────────────────────────────────
run_mac "$M" "$UNINSTALL" "$RMTOKEN\nyes\n"; R3=$RUNS
check "E 되돌리기 exit 0" "[ \"\$(cat $M/rc.$R3)\" = 0 ]"
check "E 서비스 3개 내림 · 파일 지움" "[ \"\$(grep -c '^launchctl bootout system/kr.momentedit.actions-runner.[123]$' $M/calls.log)\" = 3 ] && [ -z \"\$(ls $M/root/Library/LaunchDaemons)\" ]"
check "E GitHub 등록 3개 지움(토큰은 표준 입력)" "[ \"\$(grep -c '^config.sh remove' $M/calls.log)\" = 3 ] && ! grep -q '$RMTOKEN' $M/calls.log $M/out.$R3"
check "E runner 사용자 지움" "[ ! -d $M/st/users/runner ] && [ ! -d $M/root/Users/runner ]"
check "E pmset 설치 전 값(sleep 1 · disksleep 10 · autorestart 0)" "[ \"\$(cat $M/st/pmset/sleep)-\$(cat $M/st/pmset/disksleep)-\$(cat $M/st/pmset/autorestart)\" = 1-10-0 ]"
check "E 업데이트 설정 처음처럼(없던 키는 지움)" "[ -z \"\$(ls $SUD)\" ]"
run_mac "$M" "$UNINSTALL" "\n\n"; R4=$RUNS
check "F 되돌리기 두 번째도 exit 0 · 모두 «이미 됨»" "[ \"\$(cat $M/rc.$R4)\" = 0 ] && [ \"\$(grep -cE '^  \[[2-6]/6\] 이미 됨' $M/out.$R4)\" = 5 ]"

# ── G SHA 다름 ─────────────────────────────────────────────
M="$W/mac2"; MOCK_BADSHA=1 setup_mac "$M"
run_mac "$M" "$INSTALL" "$TOKEN\n"; R5=$RUNS
check "G SHA 다르면 6단계 실패 · exit 1" "[ \"\$(cat $M/rc.$R5)\" = 1 ] && grep -q '^  \[6/9\] 실패' $M/out.$R5"
check "G 등록 · 서비스로 가지 않음" "! grep -qE '^config\.sh |^launchctl bootstrap' $M/calls.log"

# ── H macOS 아님 ───────────────────────────────────────────
M="$W/mac3"; setup_mac "$M"
MOCK_OS=Linux run_mac "$M" "$INSTALL" "$TOKEN\n"; R6=$RUNS
check "H macOS 아니면 1단계 실패 · 아무것도 안 바꿈" "[ \"\$(cat $M/rc.$R6)\" = 1 ] && grep -q '^  \[1/9\] 실패' $M/out.$R6 && [ ! -s $M/calls.log ]"

# ── J 중간에 멈춘 뒤 다시 ───────────────────────────────────
M="$W/mac4"; setup_mac "$M"
MOCK_FAILNAME=macmini-2 run_mac "$M" "$INSTALL" "$TOKEN\n"; R7=$RUNS
run_mac "$M" "$INSTALL" "$TOKEN\n"; R8=$RUNS
check "J 2번 등록에서 멈춤(exit 1) → 다시 돌리면 2 · 3 만 등록하고 끝남" "[ \"\$(cat $M/rc.$R7)\" = 1 ] && grep -q '^  \[7/9\] 실패' $M/out.$R7 && [ \"\$(cat $M/rc.$R8)\" = 0 ] && [ \"\$(grep -c '^config.sh register' $M/calls.log)\" = 3 ] && grep -q '등록됨: 2 3 ' $M/out.$R8"

# ── I 알림 이슈(issue.cjs) · 가짜 GitHub ───────────────────────
IR=$(node -e '
const report = require(process.argv[1]);
const st = { issues: [], created: 0, updated: 0, comments: 0 };
const github = { rest: { issues: {
  listForRepo: async () => ({ data: st.issues.filter(i => i.state === "open") }),
  create: async (a) => { st.created++; const i = { number: st.issues.length + 1, title: a.title, body: a.body, state: "open", user: { type: "Bot" } }; st.issues.push(i); return { data: i }; },
  update: async (a) => { st.updated++; const i = st.issues.find(x => x.number === a.issue_number); if (a.state) i.state = a.state; if (a.body) i.body = a.body; },
  createComment: async () => { st.comments++; },
} } };
const context = { repo: { owner: "me", repo: "site" } };
const core = { info() {}, warning() {} };
(async () => {
  await report({ github, context, core }, { title: "T", problems: ["디스크 10GB", ""] });
  const calls = st.issues[0].body.startsWith("@me");
  await report({ github, context, core }, { title: "T", problems: ["디스크 9GB"] });
  const mid = [st.created, st.updated, calls, st.issues[0].body.includes("9GB")];
  await report({ github, context, core }, { title: "T", problems: [""] });
  console.log(JSON.stringify([...mid, st.comments, st.issues[0].state]));
})();
' "$HERE/issue.cjs" 2>&1)
check "I 알림 · 처음 한 번만 열고(주인 부름) · 같은 문제는 본문만 고침 · 정상이면 닫음 ($IR)" "[ '$IR' = '[1,1,true,true,1,\"closed\"]' ]"

echo
if [ "$FAILN" -eq 0 ]; then echo "MOCK PASS $PASS/$PASS"; exit 0; fi
echo "MOCK FAIL $FAILN · PASS $PASS"
for f in "$W"/mac*/out.*; do echo "── $f"; tail -n 8 "$f"; done
exit 1
