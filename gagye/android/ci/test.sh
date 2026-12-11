#!/bin/bash
# 에뮬레이터에서 실제 앱을 띄워 점검해요: 실행 → 카드 알림 받기 → 보관함 → 영수증 글자 읽기
APK="$1"; OUT="$2"; mkdir -p "$OUT"
P=com.bitnalhee.gagye
log(){ echo "$@" | tee -a "$OUT/log.txt"; }
adb install -r "$APK" && log "ok 설치" || log "XX 설치"
adb shell pm grant $P android.permission.POST_NOTIFICATIONS
adb shell cmd notification allow_listener $P/$P.CardListener && log "ok 알림 접근 허용"
sleep 2
adb shell am start -W -n $P/.MainActivity >/dev/null; sleep 10
adb exec-out screencap -p > "$OUT/1_home.png"
adb shell "cmd notification post -S bigtext -t '신한카드' card1 '[Web발신] 신한카드(1234)승인 홍*동 4,500원(일시불)12/10 14:30 카페 다온 누적312,000원'"
sleep 3
adb shell "cmd notification post -S bigtext -t '현대카드' card2 '홍*동님 12,000원 일시불 승인 무신사'"
sleep 3
adb shell "cmd notification post -S bigtext -t '쿠팡' ad1 '(광고) 신한카드 결제 시 5,000원 할인 이벤트'"
sleep 2
adb shell "cmd notification post -S bigtext -t '신한카드' dec1 '신한카드(1234)승인거절 김*동님 12,500원 잔액부족 12/11 14:30 스타벅스'"
sleep 3
adb shell dumpsys notification --noredact > "$OUT/notif_all.txt"
grep -c "카드 결제" "$OUT/notif_all.txt" | xargs -I{} echo "물어보기 알림 {}개 (2개면 정상, 광고는 빼요)" | tee -a "$OUT/log.txt"
adb shell cmd statusbar expand-notifications; sleep 2
adb exec-out screencap -p > "$OUT/2_notif.png"
adb shell cmd statusbar collapse; sleep 1
adb shell am start -n $P/.MainActivity -a pending >/dev/null; sleep 5
adb exec-out screencap -p > "$OUT/3_pending.png"
adb shell input keyevent KEYCODE_BACK; sleep 2
adb exec-out screencap -p > "$OUT/4_back.png"
# 영수증 글자 읽기
D=/storage/emulated/0/Android/data/$P/files
adb shell mkdir -p $D
adb push "$(dirname "$0")/receipt.png" $D/receipt.png >/dev/null
adb shell am start -n $P/.MainActivity -a ocrtest -d "file://$D/receipt.png" >/dev/null; sleep 12
adb exec-out screencap -p > "$OUT/5_receipt.png"
adb shell pidof $P >/dev/null && log "ok 앱이 살아 있어요" || log "XX 앱이 꺼졌어요"
adb logcat -d | grep -E "AndroidRuntime|chromium|GagyeTest|FATAL" | tail -120 > "$OUT/logcat.txt"
