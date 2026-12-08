#!/bin/sh
# tmp/ham/ içindeki kare dizilerini site videolarına çevirir (H.264 mp4, her tarayıcıda ve iPhone'da oynar) + kapak görseli (webp).
# Kullanım: sh tools/kesit-isle.sh
set -e
cd "$(dirname "$0")/.."; mkdir -p assets/video
for l in tr en; do for c in cozum kopru koy sapka; do
  d=tmp/ham/$l-$c
  ffmpeg -v error -y -framerate 30 -i $d/%05d.png -vf "scale=520:-2:flags=lanczos,format=yuv420p" -c:v libx264 -preset slow -crf 27 -profile:v high -movflags +faststart -an assets/video/$l-$c.mp4
  convert $d/00012.png -resize 520x -quality 80 assets/video/$l-$c.webp
done; done
ls -la assets/video
