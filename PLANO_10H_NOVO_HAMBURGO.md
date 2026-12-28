# Novo Hamburgo GTA: plano de 10 horas em lotes

Jogo: `novo_hamburgo_gta.html`. Motor, carros, armas, pessoas e texturas vêm de `floripa_gta.html`. Ruas, relevo, prédios e endereços são de Novo Hamburgo, São Leopoldo e Estância Velha.

| Lote | Entrega | Situação |
|---|---|---|
| N1 | Ruas reais, relevo, 1.064 ladrilhos, marcos, trem, homem comum e Dudunews | pronto, commit local |
| N2 | Lotes separados no Centro, calçadão aberto, horizonte de morros | em geração |
| N3 | McDonald's, Burger King e Unicred por dentro; Havan | interiores testados; falta ver a Havan |
| N4 | Teste do trem, estações, postos, arroio e BR-116 | a fazer |
| N5 | Teste de direção, armas, polícia, hospital e helicóptero | a fazer |
| N6 | Parcão, praças, academias e Banco do Brasil | a fazer |
| N7 | Campi da Feevale, São Leopoldo e Estância Velha | a fazer |
| N8 | Mapa, textos, missões e falas sem restos de Floripa | a fazer |
| N9 | Desempenho, memória e noite | a fazer |
| N10 | Revisão geral e entrega na pasta principal | a fazer |

## Como refazer

1. `python -X utf8 scripts/novohamburgo/gerar_cidade.py` gera os ladrilhos. Com nomes de blocos como argumento, refaz só esses blocos.
2. `python -X utf8 scripts/novohamburgo/marcos_nh.py` gera marcos, lojas, trem e postos. Rodar sempre depois do passo 1.
3. `python -X utf8 scripts/novohamburgo/montar_jogo.py` monta o HTML. Rodar sempre que um módulo mudar.

## O que é interpretação

- As fachadas da Catedral, do Santuário das Mães e da igreja dos Três Reis Magos foram desenhadas sem descrição publicada.
- A Havan aparece no mapa só como um ponto; tamanho e posição exata da loja são aproximados.
- Nenhuma fonte consultada identifica a "Praça das Pombas". Há pombas em seis praças até isso ser confirmado.
- Só uma agência da Unicred consta no OpenStreetMap.
