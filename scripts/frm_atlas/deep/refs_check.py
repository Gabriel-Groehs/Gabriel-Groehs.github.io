import json,glob,re,os,sys,time,unicodedata,urllib.parse,urllib.request
from concurrent.futures import ThreadPoolExecutor
R=sys.argv[1]; out=sys.argv[2]
nk=lambda s: re.sub(r'[^a-z0-9]+','',unicodedata.normalize('NFKD',s.lower()))
cites={}
for f in glob.glob(R+'/study/out_?.json')+[R+'/study/fund.json']+glob.glob(R+'/deep/data/*.json'):
    for r in json.load(open(f,encoding='utf-8')) if 'data' not in f.replace('\\','/').split('/')[-2] else [json.load(open(f,encoding='utf-8'))]:
        for x in r.get('refs',[]): cites.setdefault(x['cite'],[]).append(r.get('code') or r.get('id'))
old=json.load(open(out,encoding='utf-8')) if os.path.exists(out) else {}
def q(c):
    if c in old: return c,old[c]
    m=re.match(r'(.+?)\((\d{4})\)\.?\s*(.+)$',c)
    if not m: return c,None
    au,yr,rest=m.groups()
    for _ in range(3):
        try:
            u='https://api.crossref.org/works?rows=6&select=title,author,issued,container-title,DOI,type&query.bibliographic='+urllib.parse.quote(rest+' '+au)
            it=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'ref-check/1.0'}),timeout=15))['message']['items']; break
        except Exception: it=None; time.sleep(6)
    if it is None: return c,{'err':1}
    time.sleep(.6); best=None
    for i in it:
        t=nk((i.get('title') or [''])[0]); y=((i.get('issued') or {}).get('date-parts') or [[0]])[0][0] or 0; a=[nk(z.get('family','')) for z in i.get('author',[])]
        if len(t)>8 and (t in nk(rest) or nk(rest).startswith(t[:45])):
            s=dict(doi=i['DOI'],title=i['title'][0],year=y,journal=(i.get('container-title') or [''])[0],au=bool(a) and a[0] in nk(au),dy=abs(y-int(yr)))
            if s['au'] and s['dy']<=1 and (best is None or s['dy']<best['dy']): best=s
    return c,best
with ThreadPoolExecutor(1) as ex: res=dict(ex.map(q,cites))
json.dump({k:v for k,v in res.items() if v and 'doi' in v},open(out,'w',encoding='utf-8'),ensure_ascii=False,indent=0)
print(len(cites),'refs únicas; confirmadas',sum(1 for v in res.values() if v and 'doi' in v))
for c,v in sorted(res.items()):
    if not v or 'doi' not in v: print(' ?',cites[c][:3],c, 'ERRO REDE' if v else '')
    elif v['dy']: print(' ano',v['year'],c)
