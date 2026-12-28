"""Gera floripa_gta.html (Floripa Completa) a partir de manezinhogta.html (Ilha das Missões).

O motor do jogo é o mesmo, então só manezinhogta.html é editado à mão ou por aplicar_ganchos.py;
esta página é refeita a cada mudança. Uso: python scripts/manezinho/ilha/separar.py
"""
import pathlib
import re

RAIZ = pathlib.Path(__file__).resolve().parents[3]
LIGA = ('<script>document.documentElement.dataset.jogo="floripa";'
        '{const u=new URL(location.href);if(!u.searchParams.has("ilha")){u.searchParams.set("ilha","");'
        'try{history.replaceState(null,"",u)}catch{}if(!new URLSearchParams(location.search).has("ilha"))location.replace(u)}}</script>')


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
    (RAIZ / 'floripa_gta.html').write_bytes(s.encode('utf-8'))
    print(f'floripa_gta.html: {len(s) / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
