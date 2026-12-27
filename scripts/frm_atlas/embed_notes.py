import json,os
# fonte: notes.json (notas dos LOs, pt/en/fórmula). Depois rode deep/embed_deep.py
H=os.path.dirname(os.path.abspath(__file__)); P=os.environ['FRM_HTML']
notes=json.load(open(os.path.join(H,'notes.json'),encoding='utf-8'))
s=open(P,encoding='utf-8',newline='').read()
a='<script type="application/json" id="frm27-notes">'; i=s.index(a)+len(a); j=s.index('</script>',i)
js=json.dumps(notes,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
s=s[:i]+js+s[j:]
open(P,'w',encoding='utf-8',newline='').write(s)
print('readings',len(notes),'notes',sum(len(v) for v in notes.values()),'KB',len(js.encode())//1024)
