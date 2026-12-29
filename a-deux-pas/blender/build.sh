#!/bin/sh
# Reconstruit public/assets/models.js sur 4 coeurs. Usage : blender/build.sh [noms à refaire]
cd "$(dirname "$0")/.." && PY=${PY:-python3}
for i in 0 1 2 3; do SHARD=$i/4 $PY blender/build_assets.py "$@" & done; wait
REUSE=1 $PY blender/build_assets.py
