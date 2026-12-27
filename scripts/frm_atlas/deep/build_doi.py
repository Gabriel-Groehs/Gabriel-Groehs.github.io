"""Monta deep/doi.json (chave da citação -> link) a partir de:
 - refs_ok.json: citações confirmadas no Crossref (título, autor e ano), gerado por refs_check
 - refs_url.json: documentos oficiais e livros com página conferida à mão
Lista o que ficou sem link."""
import json,re,unicodedata,glob,os
H=os.path.dirname(os.path.abspath(__file__))
rk=lambda s: re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFKD',s.lower()))[:90]
L=lambda n: json.load(open(os.path.join(H,n),encoding='utf-8'))
ok,url=L('refs_ok.json'),L('refs_url.json')
C={}
for f in glob.glob(H+'/data/*.json'):
    for r in json.load(open(f,encoding='utf-8'))['refs']: C.setdefault(r['cite'],os.path.basename(f)[:-5])
for f in glob.glob(H+'/../study/out_?.json')+[H+'/../study/fund.json']:
    for r in json.load(open(f,encoding='utf-8')):
        for x in r.get('refs',[]): C.setdefault(x['cite'],r.get('code') or r.get('id'))
D={}; no=[]
for c in C:
    u=url.get(c) or ('https://doi.org/'+ok[c]['doi'] if c in ok else None)
    if u: D[rk(c)]=u
    else: no.append(c)
json.dump(D,open(os.path.join(H,'doi.json'),'w',encoding='utf-8',newline=''),ensure_ascii=False,indent=0)
print(len(C),'citações;',len(C)-len(no),'com link;',len(no),'sem link'); [print('  -',C[c],c) for c in no]
