#!/bin/sh
# Instagram'ın keseceği her hali önizler: gönderi için akış (4:5), yüklemede kare (1:1), profil ızgarası (3:4);
# story için üst/alt arayüz bantları. Kullanım: sh tools/sosyal-onizleme.sh <görsel-klasörü> <önizleme-klasörü>
set -e; IN=$1; OUT=$2; mkdir -p "$OUT"; F=DejaVu-Sans-Bold
for f in "$IN"/gonderi-*.png; do n=$(basename "$f" .png)
  convert "$f" -resize 360x "$OUT/_a.png"
  convert "$f" -crop 1080x1080+0+135 +repage -resize 360x "$OUT/_b.png"
  convert "$f" -crop 1012x1350+34+0 +repage -resize 338x "$OUT/_c.png"
  montage -font $F -pointsize 15 -label "Akış (4:5)" "$OUT/_a.png" -label "Kare kesilirse (1:1)" "$OUT/_b.png" -label "Profil ızgarası (3:4)" "$OUT/_c.png" \
    -tile 3x1 -geometry +14+10 -background "#f3efe6" "$OUT/onizleme-$n.png"
done
for f in "$IN"/story-*.png; do n=$(basename "$f" .png)
  convert "$f" -fill "rgba(20,20,20,0.55)" -draw "rectangle 0,0 1080,250" -draw "rectangle 0,1580 1080,1920" \
    -font $F -fill white -pointsize 40 -gravity north -annotate +0+100 "Instagram: profil adı" -gravity south -annotate +0+140 "Instagram: yanıt çubuğu" -resize 360x "$OUT/onizleme-$n.png"
done
rm -f "$OUT"/_?.png; ls "$OUT"
