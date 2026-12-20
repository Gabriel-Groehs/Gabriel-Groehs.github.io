# Briefing dos agentes de diagrama (padrão V05, aprovado)

Você vai escrever arquivos `DL.model({...})` que viram vídeos verticais de 60 s (9:16, tema claro, bilíngue).
Leia, nesta ordem:
1. `scripts/video_modelos/AUTORIA_VIDEO.md` (regras de campos, tamanhos, câmera e QA). **Exceção:** o vídeo
   agora é **claro** (V05), não escuro; continue sem cores fixas no SVG (use as classes).
2. `scripts/deep_learning/AUTHORING.md` e o cabeçalho de `scripts/deep_learning/src/engine.js` (API `D.*`, `DL.C.*`).
3. **Barra de qualidade (obrigatória):** `scripts/deep_learning/src/models/70_ts_tft.js` (TFT) e as duas amostras
   aprovadas do LLM: `scripts/video_modelos/atlas/llm/models/31_inf_attention.js` e `25_llm_llm_core.js`.
   O usuário quer "coisas bem detalhadas e lindas como esses": diagrama principal com estrutura interna real
   (componentes repetidos, filas, caches, tensores com formas, réplicas, contratos), subpainéis que abrem os
   blocos internos, mini gráficos/heatmaps dentro do diagrama com os números do exemplo, legenda, e fórmula
   termo a termo com exemplo trabalhado. Fluxograma de caixinhas genéricas NÃO serve.
4. A fonte do tópico na página do atlas (veja "Fontes por atlas" no AUTORIA_VIDEO.md).

## Se o arquivo já existir
Há rascunhos antigos não revisados em `atlas/<slug>/models/`. Trate-os como rascunho: reescreva o que não
atingir a barra acima (mantenha o nome do arquivo e o `id`).

## Números
Todo número do diagrama, legenda, fórmula e gráfico sai de uma única fonte (constantes/`run()` no topo do
arquivo) e é coerente entre si. Confira as contas com Python antes de escrever. Gráfico `calc` quando é conta
exata das fórmulas; `sim` quando é ilustração (diga na `note`); `paper` só com números publicados (cite).
Não invente DOI.

## Legenda em inglês (obrigatória, o vídeo é bilíngue)
Para cada modelo, escreva `scripts/video_modelos/atlas/i18n/parts/<slug>/<id>.en.json` com a forma de
`atlas/i18n/llm.en.json` → entrada `"attention"`:
`{name, full, diaTitle, summary (≤170 visíveis), summary_pt (≤140), steps:[{t ≤20, d (TeX igual), cap ≤190 visíveis
com 1–2 <b>, pt ≤160}], chart:{name, note ≤190, pt ≤150}, intuicao ≤150, intuicao_pt ≤120}`.
Mesmo número de passos do modelo; números em notação inglesa no EN (1,234.5) e vírgula decimal no PT.

## QA (obrigatório, em Bash)
```
cd "G:/Meu Drive/02-PDF Faculdade/Gabriel-Groehs.github.io.git"
PYLIB="C:/Users/bwgab/AppData/Local/Temp/claude/s/638457488951/scratchpad/pylib" VTHEME=light PYTHONIOENCODING=utf-8 \
VQA_DIR=<sua pasta de QA> python scripts/video_modelos/qa_model.py --atlas <slug> --ids <ids> --port <sua porta>
```
Abra cada prancha PNG com Read e corrija sobreposição, texto cortado, zoom vazio, gráfico vazio, fórmula
minúscula. Meta: `TOTAL avisos: 0`. Não renderize vídeos; não edite motor/estúdio nem arquivos de outros
agentes. Use a ferramenta Write para JS (nunca heredoc: colapsa `\\`).

## Relatório final
Ids concluídos, avisos restantes e por quê, refs sem DOI confirmado, suspeitas de defeito do motor. Curto.
