"""Liga o motor da ilha real (assets/manezinho/ilha-motor.js) ao bundle manezinhogta.html.

Uso: python scripts/manezinho/ilha/aplicar_ganchos.py
Idempotente: cada troca exige exatamente uma ocorrência, ou que já esteja aplicada.
Todos os ganchos dependem de window.MTAIlha, que só existe com ?ilha.
"""
from pathlib import Path

ALVO = Path(__file__).resolve().parents[3] / 'manezinhogta.html'

TROCAS = [
    # carregamento só com ?ilha (as versões ?v= são atualizadas pelo bump)
    ('<script>\n/*! Manezinho TA (c) 2026',
     '<script>\nif (new URLSearchParams(location.search).has("ilha")) document.write(\'<script src="assets/manezinho/ilha/grafo.js?v=0"><\\/script><script src="assets/manezinho/ilha-visual.js?v=0"><\\/script><script src="assets/manezinho/ilha-motor.js?v=0"><\\/script>\');\n</script>\n<script>\n/*! Manezinho TA (c) 2026'),
    # relevo e máscara de rua
    ('function Qa(i,A,e){let t=', 'function Qa(i,A,e){if(A>1e4&&window.MTAIlha)return i===gi?window.MTAIlha.height(A,e):window.MTAIlha.road(A,e);let t='),
    ('function visualTerrainHeight(x,z){\n', 'function visualTerrainHeight(x,z){\n  if(x>1e4&&window.MTAIlha)return window.MTAIlha.height(x,z);\n'),
    # limites do mundo
    ('function hi(i,A,e=60){return ', 'function hi(i,A,e=60){return i>1e4&&window.MTAIlha?window.MTAIlha.inside(i,A,e):'),
    # ruas vizinhas (trânsito, pedestres, polícia, nome da rua)
    ('function en(i,A){let e=', 'function en(i,A){if(i>1e4&&window.MTAIlha)return window.MTAIlha.near(i,A);let e='),
    ('spawnFleeing(A,e,t){let s=null,n=1e9;for(let M of nt){', 'spawnFleeing(A,e,t){let s=null,n=1e9;for(let M of A>1e4?en(A,e):nt){'),
    # mão única: só existe nos trechos da ilha
    ('extendPath(A){let e=0;for(;A.path.length<10&&e++<4;){let t=A.e,s=A.dir,n=7,', 'extendPath(A){let e=0;for(;A.path.length<10&&e++<4;){let t=A.e,s=A.dir,n=7,mao=E=>!E.oneway||(E.a===(s>0?t.b:t.a)?1:-1)===E.oneway,'),
    ('M=w.edges.filter(E=>E!==t&&(!A.military||this.militaryRoad(E)))', 'M=w.edges.filter(E=>E!==t&&mao(E)&&(!A.military||this.militaryRoad(E)))'),
    ('M=o.length&&w<20?Sa(o,this.rng()):o8(this.rng()),r=this.rng()<.5?1:-1,', 'M=o.length&&w<20?Sa(o,this.rng()):o8(this.rng()),r=M.oneway||(this.rng()<.5?1:-1),'),
    # nome do lugar
    ('{let v=window.MTAV2?.zone(i,A,e)??', '{let v=window.MTAIlha?.zone(i,A)??window.MTAV2?.zone(i,A,e)??'),
    # radar
    ('t.drawImage(this.mapCanvas,-r,-B)', '(A.px>1e4&&window.MTAIlha?window.MTAIlha.radar(t,A.px,A.pz,tn):t.drawImage(this.mapCanvas,-r,-B))'),
    # quadro
    ('function VB(){\n', 'function VB(){\n  window.MTAIlha?.frame();\n'),
]


def main():
    texto = ALVO.read_bytes().decode('utf-8')
    crlf = '\r\n' in texto
    feitas = 0
    for velho, novo in TROCAS:
        if crlf:
            velho, novo = velho.replace('\n', '\r\n'), novo.replace('\n', '\r\n')
        if novo in texto or ('has("ilha")' in novo and 'has("ilha")' in texto):
            continue
        n = texto.count(velho)
        if n != 1:
            raise SystemExit(f'{n} ocorrências de: {velho[:90]!r}')
        texto = texto.replace(velho, novo)
        feitas += 1
    ALVO.write_bytes(texto.encode('utf-8'))
    print(f'{feitas} ganchos aplicados, {len(TROCAS) - feitas} já estavam lá')


if __name__ == '__main__':
    main()
