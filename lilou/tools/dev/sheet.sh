#!/bin/bash
# sheet.sh sortie "q1" "q2" ... : captures en parallèle puis assemblage (largeur max 2000)
S=/tmp/claude-0/s/929486081553/scratchpad; o=$1; shift; i=0; cd "$(dirname "$0")/../.."
for q in "$@"; do timeout 58 node tools/dev/view.js "$q" $S/p$i.png & i=$((i+1)); done; wait
python3 - $o $i <<'P'
import cv2,numpy as np,sys
S='/tmp/claude-0/s/929486081553/scratchpad/';a=[cv2.imread(S+f'p{i}.png') for i in range(int(sys.argv[2]))];h=max(x.shape[0] for x in a)
m=np.hstack([cv2.copyMakeBorder(x,0,h-x.shape[0],0,6,0) for x in a]);k=min(1,1900/m.shape[1],1500/m.shape[0]);cv2.imwrite(S+sys.argv[1],cv2.resize(m,None,fx=k,fy=k,interpolation=3))
P
