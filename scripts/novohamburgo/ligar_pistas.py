"""Conserta retornos em que as duas pistas de uma estrada viraram um trecho só, de mão única, e isolaram um pedaço do mapa.

Uso: python scripts/novohamburgo/ligar_pistas.py     (depois de gerar_cidade.py; altera dados/grafo.js; rodar de novo não muda nada)
Abre nos dois sentidos o trecho de mão única que, sozinho, devolve o acesso a mais de 40 cruzamentos.
"""
import collections
import json
from pathlib import Path

ARQ = Path(__file__).resolve().parents[2] / 'assets/novohamburgo/dados/grafo.js'


def alcance(trechos, inicio, volta=False):
    sai = collections.defaultdict(list)
    for a, b, _, _, mao, *_ in trechos:
        for d in (1, -1):
            if not mao or mao == d:
                p, q = (a, b) if d > 0 else (b, a)
                sai[q if volta else p].append(p if volta else q)
    visto, fila = {inicio}, [inicio]
    while fila:
        for n in sai[fila.pop()]:
            if n not in visto:
                visto.add(n)
                fila.append(n)
    return visto


def main():
    texto = ARQ.read_text(encoding='utf-8')
    k = texto.index('=', texto.index('MTAIlhaDados')) + 1
    corpo = texto[k:].rstrip()
    g = json.loads(corpo.rstrip(';'))
    T, nos = g['trechos'], g['nos']
    centro = min((t[0] for t in T if t[3] == 0), key=lambda n: (nos[n][0] - 350) ** 2 + (nos[n][1] + 150) ** 2)
    abertos = []
    for volta in (False, True):
        while True:
            v = alcance(T, centro, volta)
            melhor = None
            for i, t in enumerate(T):
                de, para = (t[0], t[1]) if (t[4] == 1) != volta else (t[1], t[0])
                if t[4] and de not in v and para in v:                 # a mão contrária abriria caminho
                    antes, t[4] = t[4], 0
                    ganho = len(alcance(T, centro, volta)) - len(v)
                    t[4] = antes
                    if ganho > 40 and (melhor is None or ganho > melhor[0]):
                        melhor = (ganho, i)
            if not melhor:
                break
            T[melhor[1]][4] = 0
            abertos.append((melhor, [round(q) for q in nos[T[melhor[1]][0]][:2]]))
        print('volta' if volta else 'ida', len(v), 'de', len(nos))
    print('abertos:', abertos)
    if abertos:
        with open(ARQ, 'w', encoding='utf-8', newline='') as f:
            f.write(texto[:k] + json.dumps(g, separators=(',', ':'), ensure_ascii=False) + (';' if corpo.endswith(';') else '') + '\n')


if __name__ == '__main__':
    main()
