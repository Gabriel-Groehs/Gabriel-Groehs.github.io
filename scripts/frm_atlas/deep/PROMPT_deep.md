# Lição dissertativa FRM 2027: especificação

Escreva UM arquivo `data/<CODE>.json` por leitura atribuída. **Leia `data/VRM-1.json` inteiro antes: é o padrão aprovado** de profundidade, voz e formato. As entradas estão em `../study/in_<BLOCO>.json` (LOs oficiais, notas existentes) e `../study/out_<BLOCO>.json` (resumo, exemplo e armadilhas já feitos: não os repita com as mesmas palavras). Blocos: VRM-1..8 = E, VRM-9..16 = F, QA = B, FRM = A.

## Leitor
Candidato ao FRM que quer ENTENDER, não decorar. Texto dissertativo que explica de onde a ideia vem, por que a fórmula tem essa forma, o que cada operação significa (por que soma, por que divide, por que multiplica, por que há raiz) e o que acontece quando as hipóteses falham. Dê mais espaço aos LOs com verbo *calculate/compute/apply*.

## Conteúdo
- `intro`: 2 parágrafos, 80–130 palavras por idioma.
- `sections`: 5–8 seções em ordem de raciocínio. **Todo LO aparece em `los` de pelo menos uma seção e é realmente respondido no corpo dela.** Agrupe LOs vizinhos. `body`: 180–380 palavras por idioma, parágrafos separados por `\n\n`.
- `exam`: 1–3 frases sobre como o verbo do LO tende a ser cobrado e qual o erro típico. Nunca invente estatística de frequência ou "caiu na prova".
- `formulas`: 0–2 por seção; toda fórmula que um LO manda calcular ganha uma. Passos (3–6) **remontam** a fórmula do pedaço mais simples ao resultado, explicando o termo e a operação que o liga ao resto. Cada `@id{...}` do `tex` precisa aparecer em `on` de algum passo.
- `calc`: números redondos; `ans` igual ao resultado; `shock` realista por variável; `read` interpreta a curva e a sensibilidade (não só descreve). `compare` (até 2) quando houver contraste útil: erro comum, aproximação, medida vizinha.
- `figs`: pelo menos 2 na lição. Tipos: `xy` (curvas em `x` e parâmetros), `bars`, `table`, `flow` (sequência causal ou processo). Só curvas analíticas ou números calculados por você; se for ilustrativo, o texto diz. Prefira figura que mostre um mecanismo.
- `optional: true` marca seção de aprofundamento fora dos LOs (no máximo 1, sem `los`, `exam` opcional).
- `refs`: 3–6 trabalhos seminais, `cite` como no modelo: `Autor, I., Autor, I. (ano). Título exato. Periódico.` Sem página nem DOI. **Confirme cada artigo na Crossref** (`curl -s "https://api.crossref.org/works?rows=3&select=title,author,issued,container-title,DOI&query.bibliographic=<título autor>"`), sem mandar nenhum outro dado; o que não confirmar, omita, exceto livros e documentos de Basileia que você conheça com certeza. `why`: o que o leitor encontra lá.
- Total por lição: 2.000–3.200 palavras EN, equivalente em PT. O PT é escrito naturalmente, não traduzido palavra por palavra; use vírgula decimal no PT e ponto no EN.

## Sintaxe
- Prosa: `**negrito**` (3–6 por seção, conceitos centrais), `*itálico*`, matemática inline entre `$...$`. Cifrão monetário não pode aparecer: escreva "USD 10 million".
- Matemática (`tex`, `$...$`, `num`, `sym`): só `\frac{}{}`, `\sqrt{}`, `\text{}`, `\sum`, `\int`, `\prod`, `\hat{}`, `\bar{}`, `_{}`, `^{}` e Unicode (σ μ α β ρ Δ ≤ ≈ × · ∞ ∂). Letras coladas viram uma palavra só: separe variáveis com espaço (`S N(d_1)`, `r T`). No JSON a barra é dupla: `\\frac`.
- Expressões (`expr`, `ans`): válidas em Python E JS. Funções: `N n Ninv exp ln sqrt abs max min floor pi iff(cond,a,b)`. Potência `**`, nunca com menos unário colado na base (`exp(-(x**2))`, não `-x**2`). Sem `and/or/if/for/math`. `x` é a variável do gráfico; ids das variáveis são letras simples que não colidam com essas funções (não use `n` nem `N`).
- `f:"pct"` mostra fração como percentual (valor 0.2 = 20%), `d` = casas decimais. `num` usa `{{id}}`, `{{out}}` e `aux`.
- Eixo começa em zero automaticamente quando faz sentido. No máximo 3 curvas ou séries.

## Voz
Frases diretas, uma ideia por frase, sem enchimento e sem abertura cenográfica. Nada de "é importante notar", "em resumo", "neste capítulo", "não é só X, é Y", nem travessão como muleta. Nada de elogio à própria explicação.

## Rigor
- Confira toda afirmação numérica do texto em Python. Perdas positivas para VaR/ES. Não copie texto da GARP; não invente dados de mercado, datas ou casos. Regulação: diga qual documento e distinga de cálculo didático.
- Se achar erro em `existing_notes_pt` ou em `out_*`, não edite: relate.

## Entrega
Rode `python -P embed_deep.py --check CODE1 CODE2` (na pasta `deep`) até não sobrar nenhum `!`. **Não rode sem `--check`** e não toque em nenhum outro arquivo do repositório. Scripts auxiliares só no scratchpad, em pasta própria. Responda com: leituras, palavras, erros encontrados em notas antigas, referências que não conseguiu confirmar e dúvidas de conteúdo.
