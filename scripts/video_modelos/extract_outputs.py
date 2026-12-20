"""Extrai o OUTPUT real (previsão) dos labs do Time Series Atlas para os vídeos V03.

Para os modelos de deep learning que também têm lab de previsão no Time Series Atlas,
roda o `run()` do lab no navegador (o mesmo código JS do atlas) e salva só os números
necessários ao gráfico de projeção: histórico recente, previsão, real do teste e a
régua sazonal ingênua, com as métricas.

Uso:  python extract_outputs.py --html <studio_ts.html> [--ids lstm]
Saída: atlas/outputs/dl.json  ({id_dl: {...}})
"""
import argparse, json, pathlib, sys
sys.stdout.reconfigure(encoding='utf-8')
HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import vidcap  # noqa: E402

# id no Deep Learning Atlas → (lab do Time Series Atlas, unidade, passo, grandeza EN, grandeza PT)
# TFT fica de fora: o lab trabalha com quantis de 3 lojas, sem uma série única para desenhar.
MAP = {
    'lstm': ('lstm', 'MW', 'h', 'hourly load', 'carga horária'),
    'rnn': ('rnn', 'MW', 'h', 'hourly load', 'carga horária'),
    'gru': ('gru', 'units', 'd', 'daily sales', 'vendas diárias'),
    'seq2seq': ('seq2seq', 'MW', 'h', 'hourly load', 'carga horária'),
    'transformer': ('transformer', 'MW', 'h', 'hourly load', 'carga horária'),
    'nbeats': ('nbeats', 'MW', 'h', 'hourly demand', 'demanda horária'),
    'wavenet': ('wavenet', 'kW', 'h', 'hourly generation', 'geração horária'),
}

JS = r"""((id, unit, step, qEN, qPT) => {
  const d = LAB.byId[id]; if (!d) return null;
  const R = d.run(), T = R.T, H = R.H, P = step === 'd' ? 7 : 24, back = Math.min(T, step === 'd' ? 56 : 96);
  const r = v => Math.round(v * 1000) / 1000;
  /* seq2seq: a previsão honesta é a autorregressiva (fcAR); o sazonal ingênuo repete o último ciclo */
  const fc = R.fc || R.fcAR, mae = R.mae != null ? R.mae : R.mAR, maeN = typeof R.maeN === 'number' ? R.maeN : R.mN;
  const sn = R.snaive || Array.from({length:H}, (_, h) => R.y[T - P + (h % P)]);
  return {lab:id, name:d.name, exec:d.exec, unit, step, qEN, qPT, T, H, back,
    hist:R.y.slice(T - back, T).map(r), fc:fc.map(r), test:R.test.map(r), snaive:sn.map(r),
    mae:r(mae), maeN:r(maeN), hd:R.Hd || null, seed:R.seed || null};
})"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--html', required=True)
    ap.add_argument('--ids', default='')
    ap.add_argument('--port', type=int, default=9793)
    a = ap.parse_args()
    ids = [i for i in a.ids.split(',') if i] or list(MAP)
    out = HERE / 'atlas' / 'outputs' / 'dl.json'
    out.parent.mkdir(parents=True, exist_ok=True)
    data = json.loads(out.read_text(encoding='utf-8')) if out.exists() else {}
    b = vidcap.Browser(a.port)
    try:
        b.load(pathlib.Path(a.html).resolve().as_uri() + '?m=' + MAP[ids[0]][0])
        for i in ids:
            r = b.c.ev(f'({JS})(...{json.dumps(list(MAP[i]))})')
            if not r:
                print('sem lab para', i); continue
            data[i] = r
            print(i, '→', r['lab'], 'MAE', r['mae'], 'vs sazonal', r['maeN'], 'H', r['H'])
    finally:
        b.close()
    out.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print('salvo', out)


if __name__ == '__main__':
    main()
