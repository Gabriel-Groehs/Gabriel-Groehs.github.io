import json,random,math,sys
exec(open('refs.py',encoding='utf-8').read())
F={x['id']:x for x in json.load(open('f281.json',encoding='utf-8'))}
random.seed(7); pts=[]
REF['bootstrap-risk']=lambda i,j,k: sum([-2,1,3,5,10][int(x)-1] for x in (i,j,k))
for lid,fn in REF.items():
    v=F[lid]['v']; sets=[[x[1] for x in v]]
    for _ in range(12 if lid in('futures-margin','barrier-path','historical-var','historical-es','risk-coherence','bootstrap-risk') else 6):
        s=[]
        for sym,val,mn,mx in v:
            r=mn+(mx-mn)*random.uniform(.1,.9)
            if lid in('bond-price','ytm','macaulay-calc','expected-loss-term','poisson','binomial') and sym in('n','k','T'): r=round(r)
            if lid=='bootstrap-risk': r=round(r)
            s.append(r)
        sets.append(s)
    for s in sets:
        try: ref=fn(*s)
        except Exception as e: ref=None
        pts.append({'id':lid,'x':s,'ref':ref})
json.dump(pts,open('refpts.json','w'),indent=0)
print(len(pts))
