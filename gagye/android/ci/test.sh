#!/bin/bash
# 에뮬레이터에서 실제 앱을 띄워 점검해요: 설치 → 실행 → 직접 입력 화면 · 영수증 화면 열기
APK="$1"; OUT="$2"; mkdir -p "$OUT"
P=com.bitnalhee.gagye
log(){ echo "$@" | tee -a "$OUT/log.txt"; }
adb install -r "$APK" && log "ok 설치" || log "XX 설치"
adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 10
adb exec-out screencap -p > "$OUT/1_home.png"
adb shell am start -n $P/.MainActivity -a add >/dev/null; sleep 4
adb exec-out screencap -p > "$OUT/2_add.png"
adb shell input keyevent KEYCODE_BACK; sleep 2
adb exec-out screencap -p > "$OUT/3_back.png"
adb shell pidof $P >/dev/null && log "ok 앱이 살아 있어요" || log "XX 앱이 꺼졌어요"
adb shell dumpsys package $P | grep -c "BIND_NOTIFICATION_LISTENER" | xargs -I{} echo "알림 읽기 서비스 {}개 (0이면 정상)" | tee -a "$OUT/log.txt"
adb logcat -d | grep -E "AndroidRuntime|GagyeTest|FATAL" | tail -120 > "$OUT/logcat.txt"
