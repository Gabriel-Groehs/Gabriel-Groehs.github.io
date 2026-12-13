"""Relatórios IF.data 7, 10, 11 e 13 dos trimestres anteriores."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fetch_ifdata import valores
from periods import QS

SP = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(SP, "data")
for am in reversed(QS[:-1]):
    for rel in ["7", "10", "11", "13"]:
        p = os.path.join(D, "v_%s_t1_r%s.json" % (am, rel))
        if os.path.exists(p) and os.path.getsize(p) > 100:
            continue
        try:
            v = valores(am, 1, rel)
        except Exception as e:
            print("FAIL", am, rel, e, flush=True); continue
        json.dump(v, open(p, "w", encoding="utf-8"), ensure_ascii=False)
        print("ifdata", am, rel, len(v), flush=True)
print("fim", flush=True)
