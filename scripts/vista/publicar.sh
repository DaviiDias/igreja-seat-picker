#!/bin/sh
# Builds the seat-view media folder served at /tambore/ from the Blender renders.
# Only seats with all three (preview, glide, 360°) are published and listed. The preview is the
# glide's last frame: level, facing the stage, the same framing the 360° opens with.
# They are listed in lugares.json; the app shows "Ver do seu lugar" only for those.
# Usage: scripts/vista/publicar.sh <renders folder with cube/<seat>/ and gl/glide/<seat>/> <output folder> [seat list]
# Needs cwebp, ffmpeg and ImageMagick (magick).
set -eu

source_dir=$1
output=$2
list=${3:-}
mkdir -p "$output/vista" "$output/miniatura" "$output/360" "$output/voo"

if [ -n "$list" ]; then
  seats=$(cat "$list")
else
  seats=$(ls "$source_dir/cube")
fi

published=""
for seat in $seats; do
  cube="$source_dir/cube/$seat"
  frames="$source_dir/gl/glide/$seat"
  [ -f "$cube/d.png" ] && [ -f "$frames/089.jpg" ] || continue
  if [ ! -f "$output/voo/$seat.mp4" ] || [ "$frames/089.jpg" -nt "$output/voo/$seat.mp4" ]; then
    mkdir -p "$output/360/$seat"
    for face in f b l r; do
      cwebp -quiet -q 90 "$cube/$face.png" -o "$output/360/$seat/$face.webp"
    done
    # The viewer's cube map wants the ceiling and floor turned half a turn.
    for face in u d; do
      magick "$cube/$face.png" -rotate 180 "$output/.turn.png"
      cwebp -quiet -q 90 "$output/.turn.png" -o "$output/360/$seat/$face.webp"
    done
    rm -f "$output/.turn.png"
    cwebp -quiet -q 86 -resize 1920 1080 "$frames/089.jpg" -o "$output/vista/$seat.webp"
    cwebp -quiet -q 80 -resize 768 432 "$frames/089.jpg" -o "$output/miniatura/$seat.webp"
    ffmpeg -loglevel error -y -framerate 30 -i "$frames/%03d.jpg" -c:v libx264 -pix_fmt yuv420p \
      -crf 16 -preset slow -tune film -movflags +faststart -an "$output/voo/$seat.mp4"
  fi
  published="$published \"$seat\""
done

list_json=$(echo "$published" | sed 's/^ //; s/ /, /g')
printf '{ "seats": [%s] }\n' "$list_json" > "$output/lugares.json"
echo "Published $(echo "$published" | wc -w | tr -d ' ') seats"
