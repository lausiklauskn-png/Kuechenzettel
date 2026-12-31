#!/bin/bash
# Update-Server der Android-App, benutzt von .github/workflows/android-signiert.yml. Läuft im Ordner des Repos; die APK liegt in ausgabe/.
#   vorbereiten  Update-Datei bauen, unterschreiben und gegen den Schlüssel in der App prüfen (UPDATE_SIGNING_KEY)
#   anmelden     am Server anmelden und das Hochladen durchspielen, ohne etwas zu ändern (UPDATE_UPLOAD_KEY)
#   hochladen    hochladen und von außen nachlesen (UPDATE_UPLOAD_KEY)
set -euo pipefail
umask 077
Z=${UPDATE_ZIEL:-./paket/android/update-ziel.json}; feld() { node -p "JSON.parse(require('fs').readFileSync(process.argv[1], 'utf8'))[process.argv[2]]" "$Z" "$1"; }
PUB=$(feld schluessel); APP=$(feld app); DATEI=$(feld datei); V=$(node -p "require('./package.json').version"); APK="$DATEI-$V.apk"; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
fehlt() { echo "::error::$1"; exit 1; }
if [ -z "$PUB" ]; then echo "::warning::Updates sind noch nicht eingerichtet (docs/UPDATES.md), der Update-Server wird übersprungen"; exit 0; fi
hin() {
  test -n "${UPDATE_UPLOAD_KEY:-}" || fehlt "Geheimnis UPDATE_UPLOAD_KEY fehlt (Umgebung android-production)"; test -f hoch/aktuell-android.json.sig || fehlt "Erst vorbereiten"
  printf '%s\n' "$UPDATE_UPLOAD_KEY" > "$T/upload"; echo '167.233.204.72 ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIIhzSmN0kY2Vk2oem2u6dH8rq04A8UXVZyay2WWRjOmR' > "$T/known_hosts"
  rsync "$@" -rt --delete-after --delay-updates --include='aktuell-android.json' --include='aktuell-android.json.sig' --include="$DATEI-*.apk" --exclude='*' \
    -e "ssh -i $T/upload -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile=$T/known_hosts -o ConnectTimeout=20" hoch/ "root@167.233.204.72:$APP/"
}
case "${1:-}" in
vorbereiten)
  test -n "${UPDATE_SIGNING_KEY:-}" || fehlt "Geheimnis UPDATE_SIGNING_KEY fehlt (Umgebung android-production)"; test -f "ausgabe/$APK" || fehlt "ausgabe/$APK fehlt"
  mkdir -p hoch; cp "ausgabe/$APK" hoch/; node paket/android/update-feed.mjs "hoch/$APK" hoch/aktuell-android.json
  printf '%s\n' "$UPDATE_SIGNING_KEY" > "$T/sig.pem"; openssl pkeyutl -sign -rawin -inkey "$T/sig.pem" -in hoch/aktuell-android.json -out "$T/sig.bin" || fehlt "UPDATE_SIGNING_KEY ist kein lesbarer Schlüssel"
  printf -- '-----BEGIN PUBLIC KEY-----\n%s\n-----END PUBLIC KEY-----\n' "$PUB" > "$T/pub.pem"; openssl pkeyutl -verify -rawin -pubin -inkey "$T/pub.pem" -in hoch/aktuell-android.json -sigfile "$T/sig.bin" || fehlt "UPDATE_SIGNING_KEY passt nicht zum Schlüssel in der App"
  { base64 -w0 "$T/sig.bin"; echo; } > hoch/aktuell-android.json.sig; chmod 644 hoch/*; echo "Update-Datei für $V ist unterschrieben und passt zur App" ;;
anmelden) hin --dry-run || fehlt "Der Update-Server nimmt die Anmeldung nicht an (UPDATE_UPLOAD_KEY, Ordner $APP)"; echo "Anmeldung am Update-Server: in Ordnung, nichts geändert" ;;
hochladen)
  hin; B="https://family-projekt.de/updates/$APP"; curl -fsS "$B/aktuell-android.json" | cmp - hoch/aktuell-android.json; curl -fsS "$B/aktuell-android.json.sig" | cmp - hoch/aktuell-android.json.sig
  curl -fsS "$B/$APK" | cmp - "hoch/$APK"; echo "Auf dem Update-Server: $B/$APK" ;;
*) echo "Aufruf: update-server.sh vorbereiten | anmelden | hochladen"; exit 2 ;;
esac
