#!/bin/sh
# tools/tiktok.js kayıtlarını paylaşıma hazır videoya çevirir: 1080x1920, H.264 + AAC, ses seviyesi TikTok'a uygun (-14 LUFS).
# Kullanım: sh tools/tiktok-isle.sh [hedef-klasör]   (varsayılan tmp/tiktok)
set -e
cd "$(dirname "$0")/.."; HEDEF=${1:-tmp/tiktok}; mkdir -p "$HEDEF"
for j in tmp/tiktok/*.json; do
  ad=$(basename "$j" .json)
  bas=$(node -e "console.log(require('./$j').audioStart)"); kare=$(node -e "console.log(require('./$j').frames)")
  sure=$(node -e "console.log(($kare/30).toFixed(3))"); son=$(node -e "console.log(($kare/30-0.6).toFixed(3))")
  ffmpeg -v error -y -framerate 30 -i tmp/tiktok/$ad/%05d.jpg -ss "$bas" -t "$sure" -i tmp/tiktok/$ad.wav \
    -filter_complex "[0:v]scale=1080:1920:flags=lanczos,format=yuv420p[v];[1:a]loudnorm=I=-14:TP=-1.5:LRA=11,afade=t=in:d=0.15,afade=t=out:st=$son:d=0.6,aresample=44100[a]" \
    -map "[v]" -map "[a]" -c:v libx264 -preset slow -crf 18 -profile:v high -r 30 -c:a aac -b:a 160k -movflags +faststart -shortest "$HEDEF/$ad.mp4"
  echo "$HEDEF/$ad.mp4 ($sure sn)"
done
