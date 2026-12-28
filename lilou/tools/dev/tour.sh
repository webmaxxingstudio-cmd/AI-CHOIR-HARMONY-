#!/bin/bash
# tour.sh "niveaux" "temps" sortie.png [q] : capture plusieurs niveaux en parallèle, une ligne chacun
S=/tmp/claude-0/s/929486081553/scratchpad; for l in $1; do timeout 110 node $(dirname $0)/play.js $l $S/t$l.png $2 960 540 ${4:-2} > $S/t$l.log 2>&1 & done; wait; for l in $1; do echo "== $l"; cat $S/t$l.log; done
python3 - "$1" "$2" "$3" <<'P'
import sys,os
from PIL import Image
S='/tmp/claude-0/s/929486081553/scratchpad/'; L=sys.argv[1].split(); n=len(sys.argv[2].split(',')); im=Image.new('RGB',(960*n,540*len(L)))
for r,l in enumerate(L):
    for i in range(n):
        f=f"{S}t{l}{'_'+str(i) if i else ''}.png"
        if os.path.exists(f): im.paste(Image.open(f).convert('RGB'),(960*i,540*r))
im.save(sys.argv[3])
P
