"""OBSOLETO desde 26/12/2026: o banco agora vive em qbank.json e entra no candidato por build_candidate.py. Mantido so como referencia da validacao."""
raise SystemExit("obsoleto: use build_candidate.py")
import json,glob,math,sys,collections,os
D='C:/Users/bwgab/AppData/Local/Temp/claude/s/413858378372/scratchpad/'
P='G:/Meu Drive/02-PDF Faculdade/Gabriel-Groehs.github.io.git/frm_atlas_v2.html'
cov=json.load(open(D+'frm27.json',encoding='utf-8'))
nlo={r['c']:len(r['o']) for r in cov['readings']}
bank={};probs=[];stats=collections.Counter()
KEEP=('stem_en','stem_pt','options','correct','why','steps_en','steps_pt','kind','difficulty','time_s','check','ans','tol')
for f in [D+'qbank/out_%s.json'%k for k in (sys.argv[1] if len(sys.argv)>1 else 'ABCDEFGHIJKL')]:
    if not os.path.exists(f): continue
    for c,arr in json.load(open(f,encoding='utf-8')).items():
        if c not in nlo: probs.append((c,'unknown code'));continue
        if len(arr)!=nlo[c]: probs.append((c,'len %d != %d'%(len(arr),nlo[c])))
        out=[]
        for i,it in enumerate(arr):
            tag='%s#%d'%(c,i+1); bad=None
            if len(it.get('options',[]))!=4 or len(it.get('why',[]))!=4: bad='needs 4 options/why'
            elif it.get('correct') not in (0,1,2,3): bad='bad correct'
            elif not all(o.get('en') and o.get('pt') for o in it['options']+it['why']): bad='missing en/pt'
            elif not (it.get('stem_en') and it.get('stem_pt')): bad='missing stem'
            elif it.get('kind')=='calc':
                ch=str(it.get('check',''));
                if not ch or '__' in ch or 'import' in ch: bad='calc without safe check'
                else:
                    try:
                        v=eval(ch,{'__builtins__':{},'math':math,'abs':abs,'min':min,'max':max,'sum':sum,'round':round,'range':range})
                        a=float(it['ans']); tol=float(it.get('tol',0.005) or 0.005)
                        if abs(v-a)>max(tol*abs(a),1e-9): bad='check %.6g != ans %.6g'%(v,a)
                        else: stats['calc_ok']+=1
                    except Exception as e: bad='check error %s'%e
            if bad: probs.append((tag,bad)); out.append(None); stats['rejected']+=1; continue
            stats[it.get('kind','?')]+=1
            out.append({k:it[k] for k in KEEP if k in it})
        bank[c]=out
s=open(P,encoding='utf-8',newline='').read()
a='<script type="application/json" id="frm27-qbank">'; i=s.index(a)+len(a); j=s.index('</script>',i)
js=json.dumps(bank,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
s=s[:i]+js+s[j:]
open(P,'w',encoding='utf-8',newline='').write(s)
pos=collections.Counter(it['correct'] for a in bank.values() for it in a if it)
print('readings',len(bank),'items',sum(1 for a in bank.values() for it in a if it),'KB',len(js.encode())//1024,dict(stats),'correct-pos',dict(pos))
for p in probs[:40]: print('PROBLEM',p)
