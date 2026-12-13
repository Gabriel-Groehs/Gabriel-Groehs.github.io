"""Agrega os arquivos mensais do SCR.data v2 para o Radar."""

import csv
import io
import re
from collections import defaultdict
from zipfile import ZipFile


AMOUNTS = (
    "carteira_ativa", "carteira_inadimplencia", "ativo_problematico",
    "vencido_de_15_ate_90_dias", "vencido_acima_de_90_dias",
    "a_vencer_ate_90_dias", "a_vencer_de_91_ate_360_dias",
    "a_vencer_de_361_ate_1080_dias", "a_vencer_de_1081_ate_1800_dias",
    "a_vencer_de_1801_ate_5400_dias", "a_vencer_acima_de_5400_dias",
)
SEGMENTS = ("Banco", "Cooperativa", "Financeira", "Fintech")


def aggregate_month(rows, month, result):
    totals = [0.0] * len(AMOUNTS)
    segments = defaultdict(lambda: [0.0] * 6)
    modalities = defaultdict(lambda: [0.0] * 6)
    operations = 0
    for row in rows:
        if row["data_base"][:7].replace("-", "") != month:
            raise ValueError(f"Data-base divergente no arquivo SCR.data de {month}")
        amounts = [float(row[field].replace(",", ".")) for field in AMOUNTS]
        # A origem informa -1 quando a contagem de operações está suprimida.
        count = max(0, int(row["numero_de_operacoes"]))
        operations += count
        segment = segments[row["segmento"]]
        modality = modalities[f'{row["cliente"]} | {row["modalidade"]}']
        for i, amount in enumerate(amounts):
            totals[i] += amount
            if i < 5:
                segment[i] += amount
                modality[i] += amount
        segment[5] += count
        modality[5] += count

    if any(segments[name][0] <= 0 for name in SEGMENTS):
        raise ValueError(f"Segmentos incompletos no SCR.data de {month}")
    result["meses"].append(month)
    result["tot"][month] = {field: round(amount / 1e6) for field, amount in zip(AMOUNTS, totals)}
    result["tot"][month]["ops"] = operations
    for group, names, target in ((segments, SEGMENTS, "seg"), (modalities, sorted(modalities), "mod")):
        for name in names:
            amounts = group[name]
            result[target].setdefault(name, {})[month] = [
                *(round(value / 1e6) for value in amounts[:5]), int(amounts[5])
            ]


def aggregate_scr(paths):
    """Retorna os saldos em R$ milhões e o número de operações."""
    result = {"meses": [], "tot": {}, "seg": {}, "mod": {}}
    for path in paths:
        with ZipFile(path) as archive:
            for name in sorted(archive.namelist()):
                match = re.fullmatch(r"scrdata_(\d{6})\.csv", name, re.IGNORECASE)
                if not match:
                    continue
                if match[1] in result["tot"]:
                    raise ValueError(f"Mês duplicado no SCR.data: {match[1]}")
                with archive.open(name) as raw, io.TextIOWrapper(raw, encoding="utf-8-sig", newline="") as csv_file:
                    aggregate_month(csv.DictReader(csv_file, delimiter=";"), match[1], result)
    if not result["meses"]:
        raise ValueError("Nenhum CSV mensal encontrado nos ZIPs do SCR.data")
    result["meses"].sort()
    return result
