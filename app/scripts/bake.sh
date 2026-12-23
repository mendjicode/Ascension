#!/usr/bin/env bash
# Optional regeneration on Linux. All runtime assets are included in the release.
set -eu
cd "$(dirname "$0")/.."
bin=$(mktemp)
trap 'rm -f "$bin"' EXIT
g++ -std=c++17 -O2 scripts/bake.cpp -o "$bin" -l:libEGL.so.1 -l:libGLESv2.so.2 -l:libwebp.so.7
mkdir -p public/vfx
for i in {2..8}; do
  "$bin" "$i" 1280 560 1 1 2.285714 94 "public/vfx/$i.webp"
done
if [ "$#" = 0 ]; then
  for i in {2..8}; do
    "$bin" "$i" 256 112 72 8 2.285714 78 "public/vfx/loop-$i.webp"
  done
fi
