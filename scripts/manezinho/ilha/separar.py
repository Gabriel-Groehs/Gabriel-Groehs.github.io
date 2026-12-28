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
NOVOS = {'ilha-lugares.js': ['ilha-predios.js', 'ilha/referencias.js', 'ilha-referencias.js'], 'ilha-motor.js': ['ilha/postos.js', 'ilha/passagens.js', 'ilha/mata.js', 'ilha-obras.js', 'ilha-batidas.js', 'ilha/casas.js', 'ilha-casas.js', 'ilha-terreos.js', 'ilha-gente.js', 'ilha-postos.js', 'ilha-fachadas.js', 'ilha/moveis.js', 'ilha-moveis.js', 'ilha-leve.js'], 'ilha-mar.js': ['ilha-banhistas.js']}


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
    for antes, nomes in NOVOS.items():
        for nome in nomes:
            v = hashlib.sha256((RAIZ / 'assets/manezinho' / nome).read_bytes().replace(b'\r\n', b'\n')).hexdigest()[:12]
            s = troca(s, r'<script src="assets/manezinho/' + re.escape(antes) + r'\?', lambda m: f'<script src="assets/manezinho/{nome}?v={v}"></script>{nl}{m.group(0)}')
    (RAIZ / 'floripa_gta.html').write_bytes(s.encode('utf-8'))
    print(f'floripa_gta.html: {len(s) / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
