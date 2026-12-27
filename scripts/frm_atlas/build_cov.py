import json,re,math
from collections import Counter
exec(open('readmap.py',encoding='utf-8').read())
R=json.load(open('lobs.json',encoding='utf-8')); A=json.load(open('areas.json',encoding='utf-8'))
L={l['id']:l for l in json.loads(open('lessons.json',encoding='utf-8').read())}
en=lambda s:(s or '').split('~')[-1]
STOP=set('the a an and or of to in for on with by as is are be its their this that from at into how between including use using such other each which can explain describe compare evaluate calculate interpret apply assess identify discuss define summarize differentiate distinguish analyze estimate understand key different various within under over both following given'.split())
def toks(s):
    ac=[x.lower() for x in re.findall(r'\b[A-Z][A-Za-z0-9]*[A-Z][A-Za-z0-9]*\b',s)]  # acronyms: VaR, ES, CVA, LGD, DV01
    w=[x for x in re.findall(r'[a-zA-Z][a-zA-Z\-]+',s.lower()) if x not in STOP and len(x)>2]
    return [x[:-1] if x.endswith('s') and len(x)>4 else x for x in w]+['#'+a for a in ac]
def ltext(l): return ' '.join([en(l['t'])]*2+[en(l['th']),en(l['m']),en(l['i']),en(l['c'])])
QV=re.compile(r'\b(calculate|compute|estimate|construct|derive the|determine the|value a|value the|apply the .* (model|formula|approach)|using the .* model)\b',re.I)
def split_title(t):
    m=re.search(r'(Chapter \d+[a-z]?\..*)$',t)
    if m: return m.group(1).strip(), t[:m.start()].strip()
    return t.strip(), ''
out=[];stat=Counter()
for r in R:
    ids=MAP[r['code']].split()
    ltoks=Counter(w for i in ids for w in set(toks(ltext(L[i]))))
    title,book=split_title(r['title'])
    if not book and r.get('book') and r['code'].split('-')[0] in ('FRM','QA','FMP','VRM'): book=r['book']
    los=[]
    for lo in r['los']:
        tw=[w for w in set(toks(lo)) if len(w)>3 or w.startswith('#')]
        hit=sum(1 for w in tw if ltoks[w]) / max(1,len(tw))
        st='gap' if not ids else ('ok' if hit>=.5 else 'part' if hit>=.25 else 'gap')
        q=bool(QV.search(lo))
        stat[st]+=1
        los.append({'t':lo,'s':st,'q':q,'h':round(hit,2)})
    out.append({'c':r['code'],'t':title,'b':book,'p':r['page'],'l':ids,'o':los})
print(stat, sum(stat.values()))
areas=[{'n':a['area'],'w':a['weight'],'p':a['page'],'k':a['points']} for a in A]
json.dump({'areas':areas,'readings':out},open('frm27.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print(len(open('frm27.json',encoding='utf-8').read()))
for r in out[:2]:
    for o in r['o']: print(r['c'],o['s'],o['h'],o['t'][:90])
