#!/bin/bash
# Im Emulator: installieren, starten, einen Zettel schreiben, Zurück-Taste, neu starten, Zettel noch da. Gelesen wird die Oberfläche über die Bedienhilfen von Android.
set -euo pipefail
P=de.familyprojekt.notizblock.debug; mkdir -p bilder
adb install -r ausgabe/*.apk
bild() { adb exec-out screencap -p > "bilder/$1.png"; }
# Immer frisch: das alte Abbild kommt vorher weg. Gelingt kein neues, ist nichts zu sehen (nie das von vorhin).
sicht() { adb shell rm -f /sdcard/s.xml; adb shell uiautomator dump /sdcard/s.xml > /dev/null 2>&1 || true; adb exec-out 'cat /sdcard/s.xml 2>/dev/null' || true; }
warte() { for _ in $(seq 40); do if sicht | grep -q "$1"; then return 0; fi; sleep 1.5; done; bild "fehlt"; adb logcat -d -t 300 | grep -i 'chromium\|capacitor\|AndroidRuntime' | tail -40; echo "Nicht gesehen: $1. Zu sehen war:"; sicht | grep -o 'text="[^"]\+"' | head -40; return 1; }
# Mitte des ersten Felds dieser Art; die WebView meldet ihre Eingabefelder als EditText
ort() { sicht | tr '>' '\n' | grep "$1" | head -1 | sed 's/.*bounds="\[\([0-9]*\),\([0-9]*\)\]\[\([0-9]*\),\([0-9]*\)\]".*/\1 \2 \3 \4/' | awk '{print int(($1+$3)/2), int(($2+$4)/2)}'; }
adb shell am start -W -n "$P/de.familyprojekt.notizblock.MainActivity"
warte 'Was möchtest du festhalten'; bild 01-start
o=$(ort 'class="android.widget.EditText"'); test -n "$o" || { sicht | tr '>' '\n' | cut -c1-300; exit 1; }; adb shell input tap $o; sleep 1; adb shell input text 'Emulatorzettel'; sleep 1; bild 02-tastatur; adb shell input keyevent 66
warte 'Notiz gespeichert\|Emulatorzettel'; bild 03-notizen; echo 'Schreiben: in Ordnung'
# Das erste Zurück schließt nur die Tastatur, wenn sie offen ist
adb shell input keyevent 4; sleep 2; sicht | grep -q 'Was möchtest du festhalten' || adb shell input keyevent 4
warte 'Was möchtest du festhalten'; echo 'Zurück: in Ordnung'
# Wie lange ist die Seite leer? Ein leeres Bild ist als PNG viel kleiner als eines mit Inhalt; die Größen stehen mit der Zeit im Protokoll.
verlauf() { local t0; t0=$(date +%s%N); for _ in $(seq 14); do adb exec-out screencap -p > /tmp/v.png; echo -n "$(( ($(date +%s%N) - t0) / 1000000 ))ms:$(( $(stat -c %s /tmp/v.png) / 1024 ))K "; sleep 0.2; done; echo; }
start() { adb shell am force-stop "$P"; sleep 2; adb shell am start -W -n "$P/de.familyprojekt.notizblock.MainActivity" | grep -i 'status\|TotalTime' | tr '\n' ' '; echo; verlauf; warte 'Was möchtest du festhalten' || { adb logcat -d -t 2000 | grep "$P" | grep -i 'ActivityManager\|ActivityTaskManager\|died\|crash' | tail -15; return 1; }; echo "$1: Startseite zu sehen"; }
start 'Neustart'; s=$(sicht); echo "$s" | grep -q 'Was möchtest du festhalten' && echo "$s" | grep -q 'Emulatorzettel' || { bild fehlt; echo 'Nach dem Neustart fehlt der Zettel'; exit 1; }
! echo "$s" | grep -q 'Installieren' || { bild fehlt; echo 'Der Installieren-Knopf ist in der App zu sehen'; exit 1; }
echo "Auf dem Bildschirm nach dem Neustart: $(echo "$s" | grep -o '\(text\|content-desc\)="[^"]\+"' | cut -d'"' -f2 | awk '!x[$0]++' | head -40 | paste -sd'|')"
bild 04-neustart
# Update-Fähnchen: erst sagt die App, dass ihr Internet aus ist; eingeschaltet antwortet das echte Plugin
o=$(ort 'Fassung: antippen'); test -n "$o"; adb shell input tap $o; warte 'ist für die App ausgeschaltet'
o=$(ort 'Internet für die App: aus'); test -n "$o"; adb shell input tap $o; warte 'Internet für die App: an'; sleep 2; o=$(ort 'Fassung: antippen'); adb shell input tap $o
warte 'noch keine gültige Fassung\|ist aktuell\|ist da\|nicht nachsehen'; echo "Fassung antippen: $(sicht | grep -o 'text="[^"]*\(gültige Fassung\|ist aktuell\|ist da\|nicht nachsehen\)[^"]*"' | head -1)"
# Das Mikrofon über anderen Apps: einschalten, die App verlassen, Knopf da; antippen klappt das Feld auf; zurück in der App ist es weg
fenster() { adb shell dumpsys window windows | grep -A 40 'Notizblock-Mikrofon}' | grep -o 'frame=\[[0-9,-]*\]\[[0-9,-]*\]' | head -1; }
da() { for _ in $(seq 20); do if test -n "$(fenster)"; then return 0; fi; sleep 0.5; done; return 1; }; weg() { for _ in $(seq 20); do if ! adb shell dumpsys window windows | grep -q 'Notizblock-Mikrofon}'; then return 0; fi; sleep 0.5; done; return 1; }
adb shell pm grant "$P" android.permission.RECORD_AUDIO; adb shell appops set "$P" SYSTEM_ALERT_WINDOW allow
if adb shell dumpsys window windows | grep -q 'Notizblock-Mikrofon}'; then echo 'Der Knopf steht schon da, obwohl er aus ist'; exit 1; fi
o=$(ort '"Sprechen"'); test -n "$o"; adb shell input tap $o; warte 'Eingeschaltet'; adb shell input keyevent 3
da || { bild fehlt; adb logcat -d -t 400 | grep -i 'notizblock\|AndroidRuntime' | tail -30; echo 'Der Knopf über anderen Apps fehlt'; exit 1; }; sleep 1; bild 06-knopf; k=$(fenster)
adb shell dumpsys activity services "$P" | grep -i 'types=' | head -2
f=$(echo "$k" | tr -c '0-9\n' ' ' | awk '{print int(($1+$3)/2), int(($2+$4)/2)}'); adb shell input tap $f; sleep 1.5; bild 07-feld; b=$(fenster); echo "Knopf $k, Feld $b"
test "$(echo "$b" | tr -c '0-9\n' ' ' | awk '{print $3-$1}')" -gt "$(( 2 * $(echo "$k" | tr -c '0-9\n' ' ' | awk '{print $3-$1}') ))" || { echo 'Das Feld klappt nicht auf'; exit 1; }
adb shell am start -W -n "$P/de.familyprojekt.notizblock.MainActivity" > /dev/null; weg || { bild fehlt; echo 'Zurück in der App steht der Knopf noch da'; exit 1; }; echo 'Mikrofon über anderen Apps: in Ordnung'
# Gegenprobe: ohne Speicher darf der Zettel nicht mehr zu sehen sein, sonst misst die Probe oben nichts
adb shell am force-stop "$P"; adb shell pm clear "$P"; sleep 4; start 'Geleert'; if sicht | grep -q 'Emulatorzettel'; then echo 'Gegenprobe: der Zettel ist nach dem Leeren noch zu sehen, die Probe taugt nichts'; exit 1; fi; bild 05-geleert; echo 'Gegenprobe: in Ordnung'
test -n "$(adb shell pidof $P)"; # Nur Abstürze der App selbst: das Lesewerkzeug von Android stürzt beim Beenden manchmal ab
if adb logcat -d | grep -q "Process: $P"; then adb logcat -d | grep -A 20 "Process: $P"; exit 1; fi
echo 'Emulator: starten, schreiben, zurück, neu starten in Ordnung'
