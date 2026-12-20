"""Checa o enquadramento do estúdio TS: em cada passo, nada do diagrama sai do plano completo.
uso: python qa_frame_ts.py <html> <port> [ids]"""
import json, sys, pathlib
HERE = pathlib.Path(r'G:/Meu Drive/02-PDF Faculdade/Gabriel-Groehs.github.io.git/scripts/video_modelos')
sys.path.insert(0, str(HERE))
import vidcap

JS = r"""(()=>{const q=window.__TSQA; if(!q) return JSON.stringify({err:'sem __TSQA'});
const F=q.full, n=q.L.def.steps.length, sel='rect,circle,ellipse,path,line,polyline,polygon,text,image,foreignObject';
const all=()=>[...q.svg.querySelectorAll(sel)].filter(e=>!e.closest('defs,marker,clipPath,mask,pattern'));
const over=b=>Math.max(F.x-b.x, F.y-b.y, (b.x+b.w)-(F.x+F.w), (b.y+b.h)-(F.y+F.h));
const out=[];
for(let k=0;k<n;k++){ LAB.apply(q.L,k); const b=STUDIO.bboxOf(all()); if(b){const o=over(b); if(o>1) out.push([k+1,+o.toFixed(1)]);} }
const dH=getComputedStyle(STUDIO.root||document.querySelector('.v')).getPropertyValue('--dH');
return JSON.stringify({W:+F.w.toFixed(0),H:+F.h.toFixed(0),dH,out});})()"""

html, port = sys.argv[1], int(sys.argv[2])
ids = sys.argv[3].split(',') if len(sys.argv) > 3 else [m['id'] for m in json.load(open(HERE / 'atlas/i18n/ts.pt.src.json', encoding='utf-8'))]
b = vidcap.Browser(port)
bad = 0
try:
    for mid in ids:
        b.load(pathlib.Path(html).resolve().as_uri() + f'?m={mid}')
        r = json.loads(b.c.ev(JS))
        errs = list(b.c.errors)
        flag = r.get('out') or r.get('err') or errs
        bad += bool(flag)
        print(('!! ' if flag else 'ok ') + mid, r, errs[:2] if errs else '')
finally:
    b.close()
print('labs com problema:', bad)
