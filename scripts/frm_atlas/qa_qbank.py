import json,re,sys
D='C:/Users/bwgab/AppData/Local/Temp/claude/s/413858378372/scratchpad/qbank/'
for k in sys.argv[1]:
    try: d=json.load(open(D+f'out_{k}.json',encoding='utf-8'))
    except FileNotFoundError: print(k,'missing'); continue
    nc=lc=sc=bare=calc=nomatch=thr=0; ex=[]; import collections; tails=collections.Counter()
    for c,a in d.items():
        for i,it in enumerate(a):
            L=[len(o['en']) for o in it['options']]; co=it['correct']
            if it.get('kind')!='calc':
                nc+=1
                if L[co]==max(L) and L.count(max(L))==1: lc+=1
                if L[co]==min(L) and L.count(min(L))==1: sc+=1
                if sum(1 for x in L if x<0.4*max(L))>=2: thr+=1
            for kk,o in enumerate(it['options']):
                w6=' '.join(o['en'].lower().split()[-6:])
                if len(o['en'].split())>=8: tails[w6]+=1
            w=it['why'][co]['en'].strip()
            if len(w)<25: bare+=1
            if it.get('kind')=='calc':
                calc+=1; a_=float(it['ans']); txt=it['options'][co]['en'].replace(',','').replace('\u2212','-')
                nums=[float(x) for x in re.findall(r'-?\d+(?:\.\d+)?',txt)]
                if not any(abs(n-a_)<=max(0.006*abs(a_),0.006) or abs(n-100*a_)<=0.006*abs(100*a_)+0.006 or abs(n*100-a_)<=0.006*abs(a_)+0.006 for n in nums): nomatch+=1; ex.append((c,i+1,txt[:50],a_))
    mt=tails.most_common(1)[0] if tails else ('',0)
    print(k,'items',nc+calc,'| longest %.0f%% shortest %.0f%%'%(100*lc/max(1,nc),100*sc/max(1,nc)),'| throwaway %.0f%%'%(100*thr/max(1,nc)),'| max-tail-rep',mt[1],repr(mt[0][:50]),'| bare-correct-why',bare,'| calc',calc,'ans-not-in-option',nomatch, ex[:4])
