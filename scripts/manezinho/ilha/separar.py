"""Gera floripa_gta.html (Floripa Completa) a partir de manezinhogta.html (Ilha das Missões).

O motor do jogo é o mesmo, então só manezinhogta.html é editado à mão ou por aplicar_ganchos.py;
esta página é refeita a cada mudança. Uso: python scripts/manezinho/ilha/separar.py
"""
import hashlib
import pathlib
import re

RAIZ = pathlib.Path(__file__).resolve().parents[3]
LIGA = ('<script>document.documentElement.dataset.jogo="floripa";'
        '{const u=new URL(location.href);if(!u.searchParams.has("ilha")){u.searchParams.set("ilha","");'
        'try{history.replaceState(null,"",u)}catch{}if(!new URLSearchParams(location.search).has("ilha"))location.replace(u)}}</script>')

# módulos só da Floripa: entram antes do arquivo indicado, sem tocar na página da Ilha das Missões
NOVOS = {'ilha-lugares.js': ['ilha-projetos.js', 'ilha-torres.js', 'ilha-predios.js', 'ilha-majestic.js', 'ilha/referencias.js', 'ilha-referencias.js', 'ilha-sao-jose.js', 'ilha/tuneis.js', 'ilha-tunel.js', 'ilha-medidor.js'], 'ilha-motor.js': ['ilha-socorro.js', 'ilha/postos.js', 'ilha/destinos.js', 'ilha-visitados.js', 'ilha/passagens.js', 'ilha/mata.js', 'ilha-obras.js', 'ilha-atlantis.js', 'ilha-batidas.js', 'ilha/casas.js', 'ilha-casas.js', 'ilha-terreos.js', 'ilha-gente.js', 'ilha-postos.js', 'ilha-fachadas.js', 'ilha/moveis.js', 'ilha-moveis.js', 'ilha-leve.js', 'ilha-aquece.js'], 'ilha-mar.js': ['ilha-banhistas.js']}


def troca(s, padrao, novo):
    s, n = re.subn(padrao, lambda m: novo(m) if callable(novo) else novo, s, count=1, flags=re.S)
    if n != 1:
        raise SystemExit('trecho não encontrado: ' + padrao)
    return s


def main():
    s = (RAIZ / 'manezinhogta.html').read_bytes().decode('utf-8')
    nl = '\r\n' if '\r\n' in s else '\n'
    s = troca(s, r'<title>[^<]*</title>', '<title>Floripa TA</title>' + nl + LIGA)
    s = troca(s, r'<span class="m">Manezinho</span>', '<span class="m">Floripa</span>')
    # os módulos da ilha entram direto, sem depender do endereço
    s = troca(s, r"<script>\s*if \(new URLSearchParams\(location\.search\)\.has\(\"ilha\"\)\) document\.write\('(.*?)'\);\s*</script>",
              lambda m: m.group(1).replace('<\\/script>', '</script>').replace('</script><script', '</script>' + nl + '<script'))
    # dentro do túnel o chão é a pista, não o morro (ilha-tunel.js)
    s = troca(s, r'function xA\(i,A,e=1e9,base=Qa\(gi,i,A\),skipCurbs=false\)\{',
              lambda m: m.group(0) + 'if(i>1e4&&window.MTAIlhaTunel){const h=window.MTAIlhaTunel.piso(i,A,e);if(h!==null)return h}')
    # carro do trânsito que nasce dentro do túnel fica na pista, não no morro em cima dela
    s = troca(s, r'let I=xA\(D\.x,D\.z\);if\(g<220&&this\.visible',
              lambda m: 'let I=xA(D.x,D.z);if(M.bridge&&D.x>1e4){const q=window.MTAIlhaTunel?.lance(D.x-window.MTAIlha.OX,D.z,-1);if(q)I=q.y}if(g<220&&this.visible')
    # polícia: nasce e persegue pelas curvas das ruas
    s = troca(s, r'M=a\.a\.x\+a\.dx\*w,r=a\.a\.z\+a\.dz\*w,B=Math\.hypot\(M-s\.x,r-s\.z\);if\(B<85',
              lambda m: 'q=a.eixo?window.MTAIlha.faixa(a,1,w,0):{x:a.a.x+a.dx*w,z:a.a.z+a.dz*w},M=q.x,r=q.z,B=Math.hypot(M-s.x,r-s.z);if(B<85')
    s = troca(s, r'l\.path=U\|\|\[\],l\.pi=0', lambda m: 'l.path=(U&&a.x>1e4?window.MTAIlhaSocorro.trilha(U,l.pos):U)||[],l.pi=0')
    for antes, nomes in NOVOS.items():
        for nome in nomes:
            v = hashlib.sha256((RAIZ / 'assets/manezinho' / nome).read_bytes().replace(b'\r\n', b'\n')).hexdigest()[:12]
            s = troca(s, r'<script src="assets/manezinho/' + re.escape(antes) + r'\?', lambda m: f'<script src="assets/manezinho/{nome}?v={v}"></script>{nl}{m.group(0)}')
    (RAIZ / 'floripa_gta.html').write_bytes(s.encode('utf-8'))
    print(f'floripa_gta.html: {len(s) / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
