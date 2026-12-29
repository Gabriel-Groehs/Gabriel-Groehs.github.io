"""Endereços reais para a busca do jogo: rua, número, bairro e CEP, do Cadastro Nacional de Endereços do Censo 2022 (CNEFE, IBGE).

Uso: python -X utf8 scripts/novohamburgo/enderecos_nh.py        (~40 s; rodar depois de gerar_cidade.py e antes de montar_jogo.py)

Fonte: ftp.ibge.gov.br/Cadastro_Nacional_de_Enderecos_para_Fins_Estatisticos/Censo_Demografico_2022, um .zip por município em ~/mgta-fontes/cnefe.
O cadastro não tem nome de morador; daqui saem só rua, número, CEP, bairro e posição (as colunas de estabelecimento e complemento são ignoradas).
Grava dados/cidades.js (cidades, bairros e a grade que diz em que cidade se está; carrega com o jogo) e dados/enderecos.js (carrega na primeira busca).
"""
import csv
import difflib
import io
import json
import math
import re
import statistics
import unicodedata
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
from pyproj import Transformer

DADOS = Path(__file__).resolve().parents[2] / 'assets/novohamburgo/dados'
CNEFE = Path.home() / 'mgta-fontes/cnefe'
UTM = Transformer.from_crs(4326, 32722, always_xy=True)
VALE, MAR = (487000.0, 6716000.0), (579200.0, 6706900.0)          # as mesmas origens de fontes_nh.py
CIDADES = [('Novo Hamburgo', 'NOVO_HAMBURGO'), ('São Leopoldo', 'SAO_LEOPOLDO'), ('Sapucaia do Sul', 'SAPUCAIA_DO_SUL'), ('Esteio', 'ESTEIO'), ('Campo Bom', 'CAMPO_BOM'), ('Estância Velha', 'ESTANCIA_VELHA'),
           ('Ivoti', 'IVOTI'), ('Tramandaí', 'TRAMANDAI'), ('Imbé', 'IMBE')]
CENTRO = {'Novo Hamburgo': (417, -53), 'São Leopoldo': (-1288, 8217), 'Sapucaia do Sul': (-1430, 15440), 'Esteio': (-3880, 18190), 'Campo Bom': (7323, -859), 'Estância Velha': (-3806, -3867), 'Ivoti': (-2589, -10317),
          'Tramandaí': (4210, 24350), 'Imbé': (5020, 23330)}
GRADE, TOLERA = 250, 10
UNIDADES = 'zero um dois tres quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove'.split()
NUMERO = {p: k for k, p in enumerate(UNIDADES) if k} | {'primeiro': 1, 'primeira': 1, 'catorze': 14, 'uma': 1, 'duas': 2, 'vinte': 20, 'trinta': 30}
MIUDO = {'de', 'da', 'do', 'das', 'dos', 'e', 'a', 'o'}


def plano(t):
    return re.sub(r'[^a-z0-9]+', ' ', unicodedata.normalize('NFD', t.lower()).encode('ascii', 'ignore').decode()).strip()


def chave(t):
    """Nome sem acento, com os números escritos em algarismos: 'Rua Vinte e Cinco de Julho' -> 'rua 25 de julho'. vs-viagem.js faz a mesma conta."""
    p, s, k = plano(t).split(), [], 0
    while k < len(p):
        if p[k] in ('vinte', 'trinta') and k + 2 < len(p) and p[k + 1] == 'e' and NUMERO.get(p[k + 2], 99) < 10:
            s.append(str(NUMERO[p[k]] + NUMERO[p[k + 2]]))
            k += 3
            continue
        s.append(str(NUMERO.get(p[k], p[k])))
        k += 1
    return ' '.join(s)


def essencial(t):
    return ' '.join(q for q in chave(t).split() if q not in MIUDO)


ACENTO = {'Maua': 'Mauá', 'Operaria': 'Operária', 'Irma': 'Irmã', 'Lucia': 'Lúcia', 'Uniao': 'União', 'Tramandai': 'Tramandaí', 'Joao': 'João', 'Jose': 'José', 'Sao': 'São', 'Antonio': 'Antônio', 'Julio': 'Júlio', 'Getulio': 'Getúlio',
          'Mauricio': 'Maurício', 'Colonia': 'Colônia', 'Goncalves': 'Gonçalves', 'Conceicao': 'Conceição', 'Praca': 'Praça', 'Acude': 'Açude', 'Marco': 'Março', 'Independencia': 'Independência', 'Ines': 'Inês', 'Osorio': 'Osório',
          'Brasilia': 'Brasília', 'Parana': 'Paraná', 'Ceara': 'Ceará', 'Goias': 'Goiás', 'Amapa': 'Amapá', 'Para': 'Pará', 'Piaui': 'Piauí', 'Rondonia': 'Rondônia', 'Vitoria': 'Vitória', 'Gloria': 'Glória', 'Monica': 'Mônica'}


def titulo(t):
    return ' '.join(q.lower() if k and q.lower() in MIUDO else q.upper() if re.fullmatch(r'[IVX]+', q) and k else ACENTO.get(q.capitalize(), q.capitalize()) for k, q in enumerate(t.split()))


def bairro(t):
    return re.sub(r'^(BAIRRO|LOTEAMENTO|VILA (?=NOVA SAPUCAIA)) ', '', t.strip())


def juntar_bairros(local, cidade):
    """O cadastro foi digitado em campo: 'CAANUDOS' vira 'CANUDOS' e 'BAIRRO FEITORIA' vira 'FEITORIA'. Devolve {nome digitado: nome certo}."""
    conta, para = Counter(), {}
    for n, k in local.items():
        conta[bairro(n)] += k
    grandes = []
    for n, k in conta.most_common():
        igual = difflib.get_close_matches(n, grandes, 1, .86) if len(n) > 5 and not re.search(r'\b(I+|SUL|NORTE|LESTE|OESTE)$', n) else []
        ruim = not re.search('[A-Z]{3}', n) or 'ZONEAMENTO' in n or 'COOJAVIT' in n or plano(n) == plano(cidade)
        para[n] = '' if ruim else igual[0] if igual else n
        if not ruim and not igual:
            grandes.append(n)
    return {n: para[bairro(n)] for n in local}


def enxuga(p):
    """Douglas-Peucker em posição por número: guarda só os números em que a numeração dobra a esquina ou muda de passo."""
    if len(p) < 3:
        return p
    a, b = p[0], p[-1]
    pior, onde = 0, 0
    for k in range(1, len(p) - 1):
        f = (p[k][0] - a[0]) / ((b[0] - a[0]) or 1)
        d = math.hypot(a[1] + (b[1] - a[1]) * f - p[k][1], a[2] + (b[2] - a[2]) * f - p[k][2])
        if d > pior:
            pior, onde = d, k
    return [a, b] if pior <= TOLERA else enxuga(p[:onde + 1])[:-1] + enxuga(p[onde:])


def grupos(pts, raio=350):
    """Ruas de mesmo nome em lugares diferentes ('Rua 1' aparece em vários loteamentos) viram ruas separadas."""
    cel = defaultdict(list)
    for q in pts:
        cel[(round(q[1] / raio), round(q[2] / raio))].append(q)
    falta, saida = set(cel), []
    while falta:
        fila, g = [falta.pop()], []
        while fila:
            c = fila.pop()
            g += cel[c]
            for v in [(c[0] + i, c[1] + j) for i in (-1, 0, 1) for j in (-1, 0, 1)]:
                if v in falta:
                    falta.remove(v)
                    fila.append(v)
        saida.append(g)
    return saida


def main():
    s = (DADOS / 'grafo.js').read_text(encoding='utf8')
    G = json.JSONDecoder().raw_decode(s[s.index('{'):])[0]
    tem = {tuple(q) for q in G['ladrilhos']}
    # só entra o endereço que tem rua do jogo por perto: sem ela a chegada cairia longe, às vezes em outra cidade
    perto_rua = set()
    for a, b, *_, in G['trechos']:
        (x0, y0), (x1, y1) = G['nos'][a][:2], G['nos'][b][:2]
        for k in range(m := int(math.hypot(x1 - x0, y1 - y0) // 40) + 1):
            i, j = math.floor((x0 + (x1 - x0) * k / m) / 100), math.floor((y0 + (y1 - y0) * k / m) / 100)
            perto_rua.update((i + u, j + v, y0 > 19000) for u in (-1, 0, 1) for v in (-1, 0, 1))
    grafia = {}
    for n in G['nomes'] + [m[0] for m in G['marcos']]:
        grafia.setdefault(essencial(n), n)
        grafia.setdefault(essencial(re.sub(r'^(Rua|Avenida|Travessa|Estrada|Rodovia|Beco|Alameda|Praça) ', '', n)), re.sub(r'^(Rua|Avenida|Travessa|Estrada|Rodovia|Beco|Alameda|Praça) ', '', n))
    bairros, ruas, grade, total = [], [], defaultdict(Counter), 0
    for c, (cidade, arq) in enumerate(CIDADES):
        z = zipfile.ZipFile(next(CNEFE.glob(f'*_{arq}.zip')))
        linhas = [(q['NOM_TIPO_SEGLOGR'], q['NOM_TITULO_SEGLOGR'], q['NOM_SEGLOGR'], q['NUM_ENDERECO'], q['CEP'], q['DSC_LOCALIDADE'], float(q['LONGITUDE'] or 0), float(q['LATITUDE'] or 0))
                  for q in csv.DictReader(io.TextIOWrapper(z.open(z.namelist()[0]), 'utf8'), delimiter=';') if q['NV_GEO_COORD'] in ('1', '2', '3')]
        E0, N0 = MAR if cidade in ('Tramandaí', 'Imbé') else VALE
        e, n = UTM.transform([q[6] for q in linhas], [q[7] for q in linhas])
        X, Z = np.array(e) - E0, N0 - np.array(n)
        certo = juntar_bairros(Counter(q[5] for q in linhas), cidade)
        por, local, dentro, escrito = defaultdict(list), defaultdict(list), 0, {}
        for q, x, y in zip(linhas, X.tolist(), Z.tolist()):
            if (math.floor(x / 500), math.floor(y / 500)) not in tem or (y > 19000) != (E0 == MAR[0]) or (math.floor(x / 100), math.floor(y / 100), y > 19000) not in perto_rua:
                continue
            dentro += 1
            grade[(math.floor(x / GRADE), math.floor(y / GRADE))][c] += 1
            local[certo[q[5]]].append((x, y))
            nome = ' '.join(t for t in q[:3] if t)
            por[escrito.setdefault(chave(nome), nome)].append((int(q[3] or 0), x, y, q[4], certo[q[5]]))
        meus = {}
        for nome, p in local.items():
            if len(p) >= 60 and nome:
                meus[nome] = len(bairros)
                x, y = statistics.median(q[0] for q in p), statistics.median(q[1] for q in p)
                x, y = min(p, key=lambda q: math.hypot(q[0] - x, q[1] - y))       # um endereço de verdade no meio do bairro
                bairros.append([(lambda n: n[0].upper() + ' '.join(ACENTO.get(q, q) for q in n.split())[1:])(grafia.get(essencial(nome), titulo(nome))), c, round(x), round(y), len(p)])
        for nome, p in por.items():
            bonito = grafia.get(essencial(nome)) or titulo(nome)
            if bonito == nome:
                bonito = titulo(nome)
            tipo = titulo(nome.split()[0])
            if not essencial(bonito).startswith(essencial(tipo)):
                bonito = tipo + ' ' + bonito
            for g in grupos(p):
                if len(g) < 2:
                    continue
                lados = []
                for par in (0, 1):
                    num = defaultdict(list)
                    for q in g:
                        if q[0] and q[0] % 2 == par:
                            num[q[0]].append(q)
                    l = enxuga([(k, statistics.median(q[1] for q in v), statistics.median(q[2] for q in v)) for k, v in sorted(num.items())])
                    plana, a = [], (0, 0, 0)
                    for q in l:
                        q = (q[0], round(q[1]), round(q[2]))
                        plana += [q[0] - a[0], q[1] - a[1], q[2] - a[2]]
                        a = q
                    lados.append(plana)
                x, y = statistics.median(q[1] for q in g), statistics.median(q[2] for q in g)
                x, y = min(((q[1], q[2]) for q in g), key=lambda q: math.hypot(q[0] - x, q[1] - y))
                ceps = defaultdict(list)
                for q in g:
                    ceps[q[3]].append(q)
                cep = []
                for k, v in sorted(ceps.items(), key=lambda q: -len(q[1])):
                    if len(v) > 1 or len(ceps) == 1:
                        a, b = statistics.median(q[1] for q in v), statistics.median(q[2] for q in v)
                        a, b = min(((q[1], q[2]) for q in v), key=lambda q: math.hypot(q[0] - a, q[1] - b))
                        cep += [int(k), round(a), round(b), meus.get(Counter(q[4] for q in v).most_common(1)[0][0], -1)]
                ruas.append([bonito, c, meus.get(Counter(q[4] for q in g).most_common(1)[0][0], -1), round(x), round(y), cep, *lados])
                total += len({q[0] for q in g})
        print(f'{cidade:16} {len(linhas):7d} endereços, {dentro:7d} dentro do mapa, {len(meus):3d} bairros, {len(por):5d} nomes de rua')
    ruas.sort(key=lambda q: (q[1], q[0]))
    # a grade: cidade mais comum por quadrado de 250 m; os vazios ficam com o vizinho mais perto, no jogo
    cel = sorted((i, j, k.most_common(1)[0][0]) for (i, j), k in grade.items())
    leve = {'cidades': [[n, *CENTRO[n]] for n, _ in CIDADES], 'bairros': bairros, 'passo': GRADE, 'grade': [v for q in cel for v in q]}
    fonte = '/* Endereços: IBGE, Cadastro Nacional de Endereços para Fins Estatísticos, Censo 2022. Gerado por scripts/novohamburgo/enderecos_nh.py */\n'
    j = lambda q: json.dumps(q, ensure_ascii=False, separators=(',', ':'))
    (DADOS / 'cidades.js').write_text(fonte + f'window.VSCidades={j(leve)};\n', encoding='utf8')
    (DADOS / 'enderecos.js').write_text(fonte + f'window.VSEnderecos={j(ruas)};\n', encoding='utf8')
    for n in ('cidades', 'enderecos'):
        print(n, round((DADOS / f'{n}.js').stat().st_size / 1e3), 'KB')
    print(len(ruas), 'ruas,', total, 'números,', len(bairros), 'bairros')
    for r in ruas:
        if essencial(r[0]) in ('rua 5 abril', 'avenida rubem berta', 'rua rubem berta'):
            print(r[:5], len(r[6]) // 3, len(r[7]) // 3)


if __name__ == '__main__':
    main()
