#!/usr/bin/env bash
# Optional: regenerate high resolution fallback loops. Only the visible stage
# uses a video decoder and only on a device with no WebGL 2.
set -euo pipefail
cd "$(dirname "$0")/.."
bin=$(mktemp)
trap 'rm -f "$bin"' EXIT
g++ -std=c++17 -O2 scripts/bake.cpp -o "$bin" -l:libEGL.so.1 -l:libGLESv2.so.2 -l:libwebp.so.7
mkdir -p public/vfx
frames=(0 0 198 114 276 255 219 147 318)
for i in 8 4 3 2 5 6 7; do
  echo "Rendering $i"
  "$bin" "$i" 960 420 "${frames[$i]}" 1 2.285714 0 - | ffmpeg -y -v error -f rawvideo -pix_fmt rgba -s 960x420 -r 30 -i pipe:0 -vf vflip -an -c:v libvpx-vp9 -b:v 0 -crf 26 -pix_fmt yuv420p -speed 4 -row-mt 1 -threads 4 -deadline realtime -g 90 "public/vfx/stage-$i.webm"
  du -h "public/vfx/stage-$i.webm"
done
