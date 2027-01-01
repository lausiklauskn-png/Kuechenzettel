#!/bin/bash
# Standbilder eines Probelaufs (aufnahme.mjs --dev) als Bogen zum Ansehen.
#   hilfen/bogen.sh "<muster>" <ziel.jpg> [spalten] [breite je Bild]     z. B.  hilfen/bogen.sh "mikrofon-*.jpg" /tmp/mikrofon.jpg 4 640
EV="$(cd "$(dirname "$0")/.." && pwd)"
cd "$EV/_roh/dev" || exit 1
sp=${3:-3}; br=${4:-640}; liste="$EV/_roh/bogen-liste.txt"
ls $1 2>/dev/null | sort > "$liste"
n=$(wc -l < "$liste"); [ "$n" -gt 0 ] || { echo "keine Bilder: $1"; exit 1; }
args=(); i=0; f=""
while read d; do args+=(-i "$d"); f="$f[$i:v]scale=$br:-1,drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='${d%.jpg}':x=6:y=6:fontsize=15:fontcolor=white:box=1:boxcolor=black@0.65:boxborderw=4[v$i];"; i=$((i+1)); done < "$liste"
k=""; for j in $(seq 0 $((n-1))); do k="$k[v$j]"; done
lay=""; for j in $(seq 0 $((n-1))); do x=$(( (j % sp) * br )); y=$(( (j / sp) * (br*9/16) )); lay="$lay$x"_"$y|"; done; lay=${lay%|}
ffmpeg -y -loglevel error "${args[@]}" -filter_complex "$f${k}xstack=inputs=$n:layout=$lay:fill=white" -q:v 4 "$2" && echo "$n Bilder → $2"
