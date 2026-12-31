#!/bin/bash
# Im Emulator: installieren, starten, einen Zettel schreiben, Zurück-Taste, neu starten, Zettel noch da. Gelesen wird die Oberfläche über die Bedienhilfen von Android.
set -euo pipefail
P=de.familyprojekt.notizblock.debug; mkdir -p bilder
adb install -r ausgabe/*.apk; adb shell settings put global notizblock_probe 1
# Meldungen von Android über andere Apps („Pixel Launcher isn't responding“ auf dem langsamen Baurechner) legen sich sonst über den Notizblock. Abstürze der App selbst findet die letzte Zeile im Protokoll.
adb shell settings put global hide_error_dialogs 1; adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS > /dev/null 2>&1 || true
bild() { adb exec-out screencap -p > "bilder/$1.png"; }
# Immer frisch: das alte Abbild kommt vorher weg. Gelingt kein neues, ist nichts zu sehen (nie das von vorhin).
sicht() { adb shell rm -f /sdcard/s.xml; adb shell uiautomator dump /sdcard/s.xml > /dev/null 2>&1 || true; adb exec-out 'cat /sdcard/s.xml 2>/dev/null' || true; }
warte() { for _ in $(seq 40); do if sicht | grep -q "$1"; then return 0; fi; sleep 1.5; done; bild "fehlt"; adb logcat -d -t 300 | grep -i 'chromium\|capacitor\|AndroidRuntime' | tail -40; echo "Nicht gesehen: $1. Zu sehen war:"; sicht | grep -o 'text="[^"]\+"' | head -40; return 1; }
# Mitte des ersten Felds dieser Art; die WebView meldet ihre Eingabefelder als EditText
ort() { sicht | tr '>' '\n' | grep "$1" | head -1 | sed 's/.*bounds="\[\([0-9]*\),\([0-9]*\)\]\[\([0-9]*\),\([0-9]*\)\]".*/\1 \2 \3 \4/' | awk '{print int(($1+$3)/2), int(($2+$4)/2)}'; }
# In der Seite selbst nachsehen (nur in der Prüf-App, eingeschaltet oben über adb)
seite() { node "$(dirname "$0")/seite.mjs" "$P" "$1"; }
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
seite '(async () => { const { TUN } = await import("./app/lage.mjs"); await TUN.schweben(); return "Schalter"; })()'; warte 'Eingeschaltet'; adb shell input keyevent 3
da || { bild fehlt; adb logcat -d -t 400 | grep -i 'notizblock\|AndroidRuntime' | tail -30; echo 'Der Knopf über anderen Apps fehlt'; exit 1; }; sleep 1; bild 06-knopf; k=$(fenster)
adb shell dumpsys activity services "$P" | grep -i 'types=' | head -2
f=$(echo "$k" | tr -c '0-9\n' ' ' | awk '{print int(($1+$3)/2), int(($2+$4)/2)}'); adb shell input tap $f; sleep 1.5; bild 07-feld; b=$(fenster); echo "Knopf $k, Feld $b"
test "$(echo "$b" | tr -c '0-9\n' ' ' | awk '{print $3-$1}')" -gt "$(( 2 * $(echo "$k" | tr -c '0-9\n' ' ' | awk '{print $3-$1}') ))" || { echo 'Das Feld klappt nicht auf'; exit 1; }
adb shell am start -W -n "$P/de.familyprojekt.notizblock.MainActivity" > /dev/null; weg || { bild fehlt; echo 'Zurück in der App steht der Knopf noch da'; exit 1; }; echo 'Mikrofon über anderen Apps: in Ordnung'
# Große Systemschrift: die App folgt ihr, der Kalender bleibt so groß wie in der Privaten Akte, und auf dem Notizblatt ändert sich nichts
MASS='(async () => { const r = (q) => Math.round(document.querySelector(q).getBoundingClientRect().height * 10) / 10; __nb.buehne.geh("start"); await new Promise((g) => setTimeout(g, 400)); const start = r("#main h1"); __nb.buehne.geh("kalender"); await new Promise((g) => setTimeout(g, 400)); const t = document.createRange(); t.selectNodeContents(document.querySelector(".kalkopf b")); const kal = Math.round(t.getBoundingClientRect().width); const d = document.createElement("div"); d.style.cssText = "position:absolute;width:300px"; d.innerHTML = "<div class=papier><div class=st style=\"width:80%\"><div class=bt>Ein Satz, der auf dem Blatt immer an derselben Stelle umbricht.</div></div></div>"; document.body.append(d); const blatt = r(".papier .bt"); d.remove(); __nb.buehne.geh("start"); return [start, kal, blatt]; })()'
klein=$(seite "$MASS"); adb shell settings put system font_scale 1.45; sleep 5; gross=$(seite "$MASS"); bild 08-grosse-schrift; adb shell settings put system font_scale 1.0; sleep 4
echo "Überschrift, Kalender, Blatt bei 100 %: $klein, bei 145 %: $gross"
node -e 'const [k, g] = process.argv.slice(1).map((x) => JSON.parse(x)); if (!(g[0] > k[0] * 1.35 && g[0] < k[0] * 1.55)) throw new Error("die App folgt der Systemschrift nicht genau"); if (Math.abs(g[1] - k[1]) > 2) throw new Error("der Kalender wächst mit"); if (Math.abs(g[2] - k[2]) > 1) throw new Error("das Notizblatt wächst mit");' "$klein" "$gross"; echo 'Große Schrift: in Ordnung'
# A··A vergrößert die ganze App: die wirksame Breite wird kleiner
BREIT='(async () => { const m = async (v) => { localStorage.setItem("nb_schrift", v); __nbSchrift(); await new Promise((g) => setTimeout(g, 900)); return [innerWidth, Math.round(visualViewport.scale * 100)]; }; const a = await m(100), b = await m(130), c = await m(100); localStorage.removeItem("nb_schrift"); return [a, b, c]; })()'
g=$(seite "$BREIT"); echo "A··A 100, 130, 100 %: $g"; node -e 'const [a, b, c] = JSON.parse(process.argv[1]); if (Math.abs(a[0] / b[0] - 1.3) > 0.03 || Math.abs(c[0] - a[0]) > 2) throw new Error("A··A vergrößert die App nicht");' "$g"; echo 'A··A: in Ordnung'
# Markieren mit echter Berührung: ein Wisch über ein Wort markiert es, mit „Malen“ gibt er einen Strich; das Blatt rollt dabei nicht mit
w=$(sicht | tr '>' '\n' | grep 'class="android.webkit.WebView"' | head -1 | sed 's/.*bounds="\[\([0-9]*\),\([0-9]*\)\].*/\1 \2/'); test -n "$w"
ORT='(async () => { const { TUN } = await import("./app/lage.mjs"), ruhe = (n) => new Promise((g) => setTimeout(g, n)); __nb.Z.blaetter = [{ id: "e", neu: 1, geaendert: 1, st: [{ id: "k", a: "t", x: 7, y: 6, b: 86, t: "Emulatorblatt" }] }]; __nb.S.blatt = "e"; __nb.buehne.geh("blatt"); await ruhe(700); await TUN.markieren(); await ruhe(500); TUN.mkwerk({ dataset: { w: "m" } }); await ruhe(200); const t = document.createRange(); t.selectNodeContents(document.querySelector("#papier .bt")); const r = t.getBoundingClientRect(), p = document.querySelector("#papier").getBoundingClientRect(), d = devicePixelRatio * visualViewport.scale; return [r.left + 4, r.top + r.height / 2, r.right - 4, p.left + 40, p.top + p.height * 0.4, p.left + p.width - 60, p.top + p.height * 0.6].map((v) => Math.round(v * d)); })()'
m=$(seite "$ORT"); read -r x1 y1 x2 a1 b1 a2 b2 <<< "$(echo "$m" | tr -c '0-9\n' ' ')"; read -r wx wy <<< "$w"
adb shell input swipe $((x1+wx)) $((y1+wy)) $((x2+wx)) $((y1+wy)) 500; sleep 1; seite '(async () => { const { TUN } = await import("./app/lage.mjs"); TUN.mkwerk({ dataset: { w: "z" } }); return "Malen"; })()' > /dev/null; adb shell input swipe $((a1+wx)) $((b1+wy)) $((a2+wx)) $((b2+wy)) 500; sleep 1; bild 11-markieren
s=$(seite '[(__nb.Z.blaetter[0].mk || []).map((m) => m.a + ":" + (m.bis ? "Emulatorblatt".slice(m.von, m.bis) : m.p.length > 6)).join(), Math.round(scrollY)]'); echo "Markieren: $s"; test "$s" = '["m:Emulatorblatt,z:true",0]' || { echo 'Markieren mit dem Finger geht nicht'; exit 1; }
adb shell input keyevent 4; sleep 1; test "$(seite '[!!__nb.S.mk, __nb.S.ansicht]')" = '[false,"blatt"]' || { echo 'Zurück beendet das Markieren nicht'; exit 1; }; adb shell input keyevent 4; sleep 1; echo 'Markieren: in Ordnung'
# Der Kalender des Geräts, mit echten Android-Kalendern: zwei Kalender, einer davon mit einer Serie; hin, her, dort geändert, hier gelöscht; ein fremder Termin lässt sich nicht löschen
adb shell pm grant "$P" android.permission.READ_CALENDAR; adb shell pm grant "$P" android.permission.WRITE_CALENDAR
kal() { adb shell "content insert --uri 'content://com.android.calendar/calendars?caller_is_syncadapter=true&account_name=probe&account_type=LOCAL' --bind account_name:s:probe --bind account_type:s:LOCAL --bind name:s:$1 --bind calendar_displayName:s:$1 --bind calendar_color:i:$2 --bind calendar_access_level:i:$3 --bind ownerAccount:s:probe --bind visible:i:1 --bind sync_events:i:1"; }
kal Privat -13668429 700; kal Familie -5739982 700; kal Feiertage -4684277 200
nr() { adb shell "content query --uri content://com.android.calendar/calendars --projection _id:calendar_displayName" | grep "=$1" | sed 's/.*_id=\([0-9]*\).*/\1/' | head -1; }
f=$(nr Familie); g=$(nr Feiertage); t=$(( ($(date +%s) + 172800) * 1000 )); vor=$(( ($(date +%s) - 864000) * 1000 ))
adb shell "content insert --uri content://com.android.calendar/events --bind calendar_id:i:$f --bind title:s:Chorprobe --bind dtstart:l:$t --bind dtend:l:$((t + 5400000)) --bind eventTimezone:s:UTC"
adb shell "content insert --uri content://com.android.calendar/events --bind calendar_id:i:$f --bind title:s:Elternabend --bind dtstart:l:$vor --bind dtend:l:$((vor + 3600000)) --bind eventTimezone:s:UTC"
adb shell "content insert --uri content://com.android.calendar/events --bind calendar_id:i:$f --bind title:s:Training --bind dtstart:l:$t --bind duration:s:PT1H --bind 'rrule:s:FREQ=WEEKLY;COUNT=5' --bind eventTimezone:s:UTC"
adb shell "content insert --uri 'content://com.android.calendar/events?caller_is_syncadapter=true&account_name=probe&account_type=LOCAL' --bind calendar_id:i:$g --bind title:s:Feiertag --bind dtstart:l:$t --bind dtend:l:$((t + 3600000)) --bind eventTimezone:s:UTC"
s=$(seite '(async () => { const M = await import("./app/kalender-geraet.mjs"), { ablegen } = await import("./app/notizen.mjs"), { iso, plusTage } = await import("./app/basis.mjs"); await M.erlauben(); ablegen({ art: "Termin", t: "Friseur\nPasse Str. 4", tag: iso(plusTage(3)), zeit: "11:00" }); await M.waehlen(M.LAGE.kalender.find((k) => k.name === "Privat").id); const l = __nb.Z.notizen.filter((n) => n.geraet && !n.weg).map((n) => n.t); return [M.LAGE.fehler, M.LAGE.kalender.filter((k) => /Privat|Familie|Feiertage/.test(k.name)).map((k) => k.name + k.schreibbar).sort().join(), ["Chorprobe", "Elternabend", "Training", "Feiertag"].map((t) => l.filter((x) => x === t).length).join(), Object.keys(__nb.Z.wahl.geraetekal.eintraege).length > 0]; })()')
echo "Kalender verbunden: $s"; test "$s" = '["","Familietrue,Feiertagefalse,Privattrue","1,1,5,1",true]' || { bild fehlt; echo 'Die Termine aus mehreren Kalendern kommen nicht herein'; exit 1; }
# Eine Beschreibung geht über mehrere Zeilen: je Eintrag eine Zeile daraus machen
zeilen() { adb shell "content query --uri content://com.android.calendar/events --projection $1" | tr '\r\n' '  ' | sed 's/Row: /\nRow: /g'; }
e=$(zeilen _id:title:description | grep 'title=Friseur'); echo "$e" | grep -q 'Aus dem Notizblock. Kennung [0-9a-f]\{16\}' || { echo "Der eigene Eintrag fehlt: $e"; exit 1; }; e=$(echo "$e" | sed 's/.*_id=\([0-9]*\).*/\1/')
adb shell "content update --uri content://com.android.calendar/events/$e --bind title:s:Friseurin --bind dtstart:l:$((t + 432000000)) --bind dtend:l:$((t + 435600000))"
s=$(seite '(async () => { const M = await import("./app/kalender-geraet.mjs"), { ablegen } = await import("./app/notizen.mjs"), P = Capacitor.Plugins.FamilienakteKalender; const c = __nb.Z.notizen.find((n) => n.t === "Chorprobe"); ablegen({ id: c.id, zeit: "19:00" }); await M.abgleichen(); await M.abgleichen(); const n = __nb.Z.notizen.find((x) => /Friseurin/.test(x.t)); const v = await P.entfernen({ eintragId: c.geraet, kennungen: ["0123456789abcdef"] }); return [!!n && /Passe/.test(n.t), v.entfernt, M.LAGE.fehler]; })()'); echo "Dort geändert, hier geändert: $s"; test "$s" = '[true,false,""]' || { bild fehlt; echo 'Der Abgleich in beide Richtungen geht nicht'; exit 1; }
zeilen _id:title:dtstart:dtend | grep 'title=Chorprobe' | tr -c '0-9=\n' ' ' | awk '{ split($0, a, "="); s = a[4] + 0; e = a[5] + 0; exit !(e - s == 5400000) }' || { echo 'Der fremde Termin hat seine Länge verloren'; exit 1; }
# Eine falsche Nummer: auch mit „altbestand“ fasst der Baustein einen fremden Termin nicht an
s=$(seite '(async () => { const P = Capacitor.Plugins.FamilienakteKalender, c = __nb.Z.notizen.find((n) => n.t === "Chorprobe"), v = await P.entfernen({ eintragId: c.geraet, kennungen: ["0123456789abcdef"], altbestand: true, altTitel: "Anderer Titel", altBeginn: 1 }); const r = await P.schreiben({ kalenderId: c.kal, eintragId: c.geraet, titel: "Falsch", beginn: 4e12, ende: 4e12 + 36e5, zeitzone: "UTC", beschreibung: "x", uid: "x@notizblock", kennungen: ["0123456789abcdef"], erinnerungen: [], altbestand: true, altTitel: "Anderer Titel", altBeginn: 1 }); await P.entfernen({ eintragId: r.eintragId, kennungen: [] }); return [v.entfernt, r.eintragId !== c.geraet]; })()'); echo "Falsche Nummer: $s"; test "$s" = '[false,true]' || { echo 'Der Baustein fasst einen fremden Termin an'; exit 1; }
seite '(async () => { const M = await import("./app/kalender-geraet.mjs"), { wegwerfen } = await import("./app/notizen.mjs"); wegwerfen(__nb.Z.notizen.find((x) => /Friseurin/.test(x.t)), __nb.Z.notizen.find((x) => x.t === "Chorprobe")); await M.abgleichen(); await M.abgleichen(); __nb.buehne.geh("kalender"); return "weg"; })()' > /dev/null; bild 12-kalender
e=$(zeilen title:deleted | grep 'deleted=0' | grep -o 'title=[A-Za-z]*' | sort | uniq | paste -sd,); echo "Noch im Kalender: $e"; test "$e" = 'title=Chorprobe,title=Elternabend,title=Feiertag,title=Training' || { echo 'Gelöscht wurde das Falsche'; exit 1; }
seite '(async () => { const M = await import("./app/kalender-geraet.mjs"); __nb.Z.wahl.geraetekal.eintraege = {}; await M.trennen(); return [await (async () => (await Capacitor.Plugins.Geraet.ablage()).text !== undefined)(), 1]; })()'; echo 'Kalender in beide Richtungen: in Ordnung'
# Aus einer anderen App geteilt: ein Text wird ein neuer Zettel
adb shell "am start -W -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT 'Aus einer anderen App' -n $P/de.familyprojekt.notizblock.MainActivity" > /dev/null; warte 'Aus einer anderen App'; bild 10-geteilt; echo 'Teilen: in Ordnung'; adb shell input keyevent 4; sleep 1; adb shell input keyevent 4
# Die Seite stürzt ab oder bleibt stehen: nie ein schwarzes Fenster, das Gespeicherte ist wieder da
seite absturz; sleep 3; warte 'Emulatorzettel'; echo 'Nach einem Absturz der Seite: wieder da'
seite fest; for _ in 1 2 3 4 5 6 7 8; do adb shell input tap 500 1200; sleep 2.5; if sicht | grep -qi 'reagiert nicht'; then break; fi; done; warte 'reagiert nicht'; bild 09-reagiert-nicht; o=$(ort 'text="Neu laden"\|text="NEU LADEN"'); test -n "$o"; adb shell input tap $o; sleep 3; warte 'Emulatorzettel'; echo 'Nach einem Stillstand: gefragt, neu geladen, wieder da'
# Gegenprobe: ohne Speicher darf der Zettel nicht mehr zu sehen sein, sonst misst die Probe oben nichts
adb shell am force-stop "$P"; adb shell pm clear "$P"; sleep 4; start 'Geleert'; if sicht | grep -q 'Emulatorzettel'; then echo 'Gegenprobe: der Zettel ist nach dem Leeren noch zu sehen, die Probe taugt nichts'; exit 1; fi; bild 05-geleert; echo 'Gegenprobe: in Ordnung'
test -n "$(adb shell pidof $P)"; # Nur Abstürze der App selbst: das Lesewerkzeug von Android stürzt beim Beenden manchmal ab
if adb logcat -d | grep -q "Process: $P"; then adb logcat -d | grep -A 20 "Process: $P"; exit 1; fi
echo 'Emulator: starten, schreiben, zurück, neu starten in Ordnung'
