"""Baixa as séries reais usadas como variáveis exógenas nos laboratórios do atlas.

Fontes públicas:
  * SGS, Banco Central do Brasil (Selic, IPCA, dólar, crédito);
  * Tesouro Transparente (preços e taxas do Tesouro Direto), para a taxa prefixada de 2 anos.

Uso: python scripts/ts_atlas_lab/fetch_macro.py [pasta de cache]
Grava assets/ts-atlas-lab/dados-macro.js (window.LAB_MACRO), carregado antes dos modelos.
Meses são contados a partir de janeiro de 2012 (índice 0). Demora perto de um minuto por causa do arquivo do Tesouro.
"""
from collections import OrderedDict, defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from pathlib import Path
import csv, io, json, math, sys, time, urllib.request

SAIDA = Path(__file__).resolve().parents[2] / 'assets/ts-atlas-lab/dados-macro.js'
CACHE = Path(sys.argv[1]) if len(sys.argv) > 1 else None
INI = 2012
SERIES = {  # chave: (código SGS, nome oficial resumido, unidade)
    'selic': (4189, 'Selic acumulada no mês, anualizada base 252', '% a.a.'),
    'ipca': (433, 'IPCA, variação mensal', '%'),
    'ipca12': (13522, 'IPCA acumulado em 12 meses', '%'),
    'cambio': (3698, 'Dólar americano (venda), média do mês', 'R$/US$'),
    'inad': (21112, 'Inadimplência, recursos livres, pessoas físicas', '%'),
    'taxa': (20714, 'Taxa média de juros das operações de crédito, total', '% a.a.'),
}
TESOURO = ('https://www.tesourotransparente.gov.br/ckan/dataset/df56aa42-484a-4a59-8184-7676580c81e3/resource/'
           '796d2059-14e9-44e3-80c9-2d9e30b405c1/download/precotaxatesourodireto.csv')
mes = lambda d: (d.year - INI) * 12 + d.month - 1


def abre(url, nome):
    arq = CACHE / nome if CACHE else None
    if arq and arq.exists():
        return arq.read_bytes()
    for i in range(4):
        try:
            b = urllib.request.urlopen(url, timeout=90).read()
            if arq:
                arq.parent.mkdir(parents=True, exist_ok=True); arq.write_bytes(b)
            return b
        except Exception as e:
            print('  nova tentativa', nome, e); time.sleep(2)
    raise SystemExit('falha em ' + nome)


def sgs(cod, a0, a1):
    url = f'https://api.bcb.gov.br/dados/serie/bcdata.sgs.{cod}/dados?formato=json&dataInicial=01/01/{a0}&dataFinal=31/12/{a1}'
    return [(datetime.strptime(r['data'], '%d/%m/%Y'), float(r['valor'])) for r in json.loads(abre(url, f'sgs{cod}_{a0}.json'))]


def prefixado(tau=2.0):
    """taxa prefixada de prazo constante: interpola os vencimentos do Tesouro Prefixado a cada dia e tira a média do mês"""
    dias = defaultdict(list)
    for r in csv.reader(io.StringIO(abre(TESOURO, 'tesouro.csv').decode('latin-1')), delimiter=';'):
        if r[0] != 'Tesouro Prefixado':
            continue
        v, b = (datetime.strptime(x, '%d/%m/%Y') for x in r[1:3])
        tx = (float(r[3].replace(',', '.')) + float(r[4].replace(',', '.'))) / 2
        if b.year >= INI and tx > 0:
            dias[b].append(((v - b).days / 365.25, tx))
    m = defaultdict(list)
    for b, l in dias.items():
        l.sort()
        if tau <= l[0][0]: y = l[0][1]
        elif tau >= l[-1][0]: y = l[-1][1]
        else:
            k = next(i for i in range(1, len(l)) if l[i][0] >= tau); (x0, y0), (x1, y1) = l[k - 1], l[k]
            y = y0 + (y1 - y0) * (tau - x0) / (x1 - x0)
        m[mes(b)].append(y)
    return [round(sum(m[k]) / len(m[k]), 3) for k in range(max(m) + 1)]


def dolar_semanal(hoje):
    """retorno (%) e volatilidade realizada anualizada (%) de cada semana, a partir do dólar diário (SGS 1)"""
    d = sorted(sum((sgs(1, a, min(a + 4, hoje.year)) for a in range(INI, hoje.year + 1, 5)), []))
    sem = OrderedDict()
    for (_, p0), (d1, p1) in zip(d, d[1:]):
        sem.setdefault(d1.isocalendar()[:2], []).append((d1, 100 * math.log(p1 / p0)))
    s = [w for w in sem.values() if len(w) >= 3]
    return {'m': [mes(w[-1][0]) for w in s], 'r': [round(sum(v for _, v in w), 3) for w in s],
            'v': [round(math.sqrt(sum(v * v for _, v in w) / len(w) * 252), 3) for w in s]}


def main():
    hoje = datetime.now(); dados = {}
    with ThreadPoolExecutor(4) as ex:
        bruto = dict(zip(SERIES, ex.map(lambda s: sgs(s[0], INI, hoje.year), SERIES.values())))
    for k, r in bruto.items():
        m = {mes(d): v for d, v in r}; dados[k] = [m[t] for t in range(max(m) + 1)]   # falha se houver lacuna
        print(k, SERIES[k][0], len(dados[k]), 'meses')
    dados['pre2'] = prefixado(); dados['fxSem'] = dolar_semanal(hoje)
    print('pre2', len(dados['pre2']), 'meses · dólar', len(dados['fxSem']['r']), 'semanas')
    fontes = {k: f'{n} ({u}), SGS {c}' for k, (c, n, u) in SERIES.items()}
    fontes.update(pre2='Taxa prefixada de 2 anos (% a.a.), Tesouro Direto', fxSem='Dólar diário (venda), SGS 1, agregado por semana')
    j = lambda v: json.dumps(v, separators=(',', ':'), ensure_ascii=False)
    SAIDA.write_bytes((f'/* Séries reais: SGS (Banco Central do Brasil) e Tesouro Transparente. Índice 0 = janeiro de {INI}.\n'
                       f'   Gerado por scripts/ts_atlas_lab/fetch_macro.py em {hoje:%Y-%m-%d}. Não editar à mão. */\n'
                       f'window.LAB_MACRO = {{\n  ini:{INI},\n  fontes:{j(fontes)},\n' + ',\n'.join(f'  {k}:{j(v)}' for k, v in dados.items()) + '\n};\n').encode('utf-8'))
    print('gravado', SAIDA, SAIDA.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
