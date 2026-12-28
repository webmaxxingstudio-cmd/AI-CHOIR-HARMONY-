#!/bin/bash
# m.sh modèle "options" : regénère et capture
cd "$(dirname "$0")/../modeling" && python3 $1.py ../../assets/models && cd ../.. && node tools/dev/view.js "$2" /tmp/claude-0/s/929486081553/scratchpad/v.png
