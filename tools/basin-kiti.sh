#!/bin/sh
# Basın kiti zip'ini üretir: sh tools/basin-kiti.sh  (PATI ortam değişkeni oyun deposunu gösterir, varsayılan ../pati-yolu)
set -e; cd "$(dirname "$0")/.."; P=${PATI:-../pati-yolu}; T=tmp/presskit; rm -rf $T; mkdir -p $T/screenshots $T/clips $T/friends
cp $P/assets/icon-1024.png $T/icon-1024.png; cp $P/assets/one-cikan-1024x500.png $T/banner-1024x500.png
cp $P/docs/magaza/en-*.png $P/docs/magaza/tr-*.png $T/screenshots/; cp assets/video/*.mp4 $T/clips/
for f in assets/img/dostlar/*.webp; do convert $f $T/friends/$(basename ${f%.webp}).png; done
cat > $T/README.txt <<'TXT'
Homeward Tails (Turkish: Pati Yolu) - press kit
Developer: Omsu Labs (Türkiye) - omsulabs@gmail.com - https://omsu-labs.github.io/homewardtails/
A cozy path puzzle: turn the tiles and bring 16 cute friends home. No lives, no timers.
Free to play in your browser. Android coming soon.
You may use these files in articles and videos about the game.
TXT
rm -f homewardtails/presskit/homewardtails-presskit.zip; (cd $T && zip -qr -9 ../../homewardtails/presskit/homewardtails-presskit.zip .)
ls -la homewardtails/presskit
