import json,re
pages=json.load(open('frm27-lobs.json',encoding='utf-8'))
AREAS=[('FOUNDATIONS OF','FRM'),('QUANTITATIVE ANALYSIS','QA'),('FINANCIAL MARKETS','FMP'),('VALUATION AND','VRM'),('MARKET RISK','MR'),('CREDIT RISK','CR'),('OPERATIONAL RISK','OR'),('LIQUIDITY AND','LTR'),('RISK MANAGEMENT AND','IM'),('CURRENT ISSUES','CI')]
areas=[];readings=[];cur=None;area=None;weight=None;book=None;bul=None;pend=[]
for pi,t in enumerate(pages):
    pg=pi+1
    lines=t.split('\n')
    m=re.search(r'EXAM WEIGHT \| (\d+)%',t)
    if m: weight=int(m.group(1));
    for i,ln in enumerate(lines):
        s=ln.strip()
        if 'EXAM WEIGHT' in s:
            area=(lines[i-2].strip()+' '+lines[i-1].strip()).strip() if i>=2 else lines[i-1]
            pend=[]; cur=None; areas.append({'area':(lines[i-2].strip()+' '+lines[i-1].strip()).strip(),'weight':weight,'page':pg,'points':[]}); continue
        if s.endswith('as follows.') or s.startswith('The broad knowledge') or s.startswith('This area'): pend=[]; continue
        if s.startswith('2027 FRM Learning Objectives') or not s: continue
        mc=re.match(r'^(.*?)\s*\[([A-Z]+)\W(\d+[a-z]?)\]\s*$',s)
        if mc:
            title=mc.group(1)
            # title may have started on previous line
            if not re.match(r'^(Chapter|Reading)',title) and readings and False: pass
            cut=[j for j,x in enumerate(pend) if re.search(r'(following|as follows|readings that you|reading are:?$|reading are: )',x)]
            if cut: pend=pend[cut[-1]+1:]
            title=' '.join(pend+[title]).strip(); pend=[]
            cur={'code':mc.group(2)+'-'+mc.group(3),'title':title,'area':area,'weight':weight,'page':pg,'book':book,'los':[]}
            readings.append(cur);bul=None;continue
        if s.startswith('After completing'): continue
        if s.startswith('\ufffd') or s.startswith('•'):
            if cur is not None:
                cur['los'].append(s[1:].strip()); bul=True
            elif areas: areas[-1]['points'].append(s[1:].strip())
            continue
        if bul and cur is not None and cur['los'] and not cur['los'][-1].rstrip().endswith('.') and not s.startswith('Chapter'):
            cur['los'][-1]+=' '+s; continue
        if bul: pend=[]
        bul=None
        if 'Pearson' in s and 'Global Association' in s: book=s; pend=[]; continue
        if s.startswith('\ufffd') is False and not re.match(r'^[A-Z ]{6,}$',s): pend.append(s)
NAMES=['Foundations of Risk Management','Quantitative Analysis','Financial Markets and Products','Valuation and Risk Models','Market Risk Measurement and Management','Credit Risk Measurement and Management','Operational Risk and Resilience','Liquidity and Treasury Risk Measurement and Management','Risk Management and Investment Management','Current Issues in Financial Markets']
for a,n in zip(areas,NAMES): a['area']=n
for r in readings:
    import re as _r
    r['title']=_r.sub(r'^.*?reading are:\s*','',r['title'])
json.dump(areas,open('areas.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
json.dump(readings,open('lobs.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
from collections import Counter
print(len(readings), sum(len(r['los']) for r in readings))
c=Counter(r['code'].split('-')[0] for r in readings); print(c)
for r in readings[:3]+readings[-3:]: print(r['code'],r['page'],r['title'][:70],len(r['los']))
print([r['code'] for r in readings if not r['los']])
