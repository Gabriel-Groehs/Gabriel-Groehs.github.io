import json,re,sys
STOP=set('the and of to a in for between their its explain describe calculate compare including how each with or an as by on that are be is from used apply interpret identify evaluate assess discuss distinguish define this these which can using under'.split())
toks=lambda s:{w for w in re.findall(r'[a-z]{4,}',s.lower()) if w not in STOP}
tot=0;bad=[]
for k in sys.argv[1]:
    inp={r['code']:r for r in json.load(open(f'in_{k}.json',encoding='utf-8'))}
    out=json.load(open(f'out_{k}.json',encoding='utf-8'))
    assert set(out)==set(inp),k
    for c,r in inp.items():
        assert len(out[c])==len(r['los']),(c)
        for i,(lo,n) in enumerate(zip(r['los'],out[c])):
            tot+=1
            assert n.get('pt') and n.get('en'),(c,i)
            a=toks(lo);ov=len(a&toks(n['en']))/max(1,len(a))
            if ov<0.2: bad.append((round(ov,2),c,i+1,lo[:90],n['en'][:110]))
print('notes',tot,'low-overlap',len(bad))
for x in bad: print(x)
