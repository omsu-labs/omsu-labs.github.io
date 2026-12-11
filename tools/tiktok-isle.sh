#!/bin/sh
# tools/tiktok.js kayıtlarını paylaşıma hazır videoya çevirir: 1080x1920, H.264 + AAC, ses seviyesi TikTok'a uygun (-14 LUFS).
# Ses, kaydın "segs" listesindeki parçalardan birleştirilir: kayıtsız geçen anların sesi atılır, ses görüntüyle eşleşir.
# Kullanım: sh tools/tiktok-isle.sh [hedef-klasör] [video-adı ...]   (varsayılan tmp/tiktok, hepsi)
set -e
cd "$(dirname "$0")/.."; HEDEF=${1:-tmp/tiktok}; mkdir -p "$HEDEF"; [ $# -gt 0 ] && shift
for j in tmp/tiktok/*.json; do
  ad=$(basename "$j" .json)
  if [ $# -gt 0 ]; then case " $* " in *" $ad "*) ;; *) continue;; esac; fi
  kare=$(node -e "console.log(require('./$j').frames)")
  sure=$(node -e "console.log(($kare/30).toFixed(3))"); son=$(node -e "console.log(($kare/30-0.6).toFixed(3))")
  ses=$(node -e "const j=require('./$j'),s=j.segs||[[j.audioStart,j.audioStart+j.frames/30]];console.log(s.map((x,i)=>'[1:a]atrim='+x[0].toFixed(4)+':'+x[1].toFixed(4)+',asetpts=PTS-STARTPTS[s'+i+']').join(';')+';'+s.map((x,i)=>'[s'+i+']').join('')+'concat=n='+s.length+':v=0:a=1[c]')")
  ffmpeg -v error -y -framerate 30 -i tmp/tiktok/$ad/%05d.jpg -i tmp/tiktok/$ad.wav \
    -filter_complex "[0:v]scale=1080:1920:flags=lanczos,format=yuv420p[v];$ses;[c]loudnorm=I=-14:TP=-1.5:LRA=11,afade=t=in:d=0.05,afade=t=out:st=$son:d=0.6,aresample=44100[a]" \
    -map "[v]" -map "[a]" -c:v libx264 -preset slow -crf 18 -profile:v high -r 30 -c:a aac -b:a 160k -movflags +faststart -t "$sure" "$HEDEF/$ad.mp4"
  echo "$HEDEF/$ad.mp4 ($sure sn)"
done
