#!/bin/sh
# SPDX-License-Identifier: AGPL-3.0-or-later
# Renders every scene by night and by day into art/out, then publishes them.
# Usage: art/render.sh [samples] [threads]. 40 samples are what the site uses.
set -eu
cd "$(dirname "$0")"
samples=${1:-40}
threads=${2:-$(($(nproc) / 2))}
mkdir -p out
for scene in 0 1 2 3 4 5 6; do
	for day in 0 1; do
		[ "$day" = 0 ] && time=night || time=day
		clang++ -O3 -march=native -ffast-math -DSCENE="$scene" -DDAY="$day" render.cpp -o out/render
		nice -n 19 out/render 1920 1080 "$samples" "$threads" "out/$scene-$time.ppm"
	done
done
python3 publish.py
