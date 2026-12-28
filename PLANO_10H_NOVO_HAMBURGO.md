# Novo Hamburgo GTA: plano de 10 horas em lotes

Jogo: `novo_hamburgo_gta.html`. Motor, carros, armas, pessoas e texturas vêm de `floripa_gta.html`. Ruas, relevo, prédios e endereços são de Novo Hamburgo, São Leopoldo e Estância Velha.

| Lote | Entrega | Situação |
|---|---|---|
| N1 | Ruas reais, relevo, 1.064 ladrilhos, marcos, trem, homem comum e Dudunews | pronto, commit local |
| N2 | Lotes separados no Centro, calçadão aberto, horizonte de morros | pronto |
| N3 | McDonald's, Burger King e Unicred por dentro; Havan | pronto |
| N4 | Teste do trem, estações, postos, arroio e BR-116 | pronto: trem, água do arroio e painéis da BR-116 testados |
| N5 | Teste de direção, armas, polícia, hospital e helicóptero | pronto: carro, pistola, polícia, hospital e helicóptero testados |
| N6 | Parcão, praças, academias e Banco do Brasil | praças prontas; academias e bancos com interior |
| N7 | Campi da Feevale, São Leopoldo e Estância Velha | ruas, totens e praças prontos; faltam prédios próprios dos campi |
| N8 | Mapa, textos, missões e falas sem restos de Floripa | menus, mapa e falas prontos; missões próprias a fazer |
| N9 | Desempenho, memória e noite | 50 a 96 quadros por segundo no computador de teste; noite conferida |
| N10 | Revisão geral e entrega na pasta principal | cópia na pasta principal |

## Como refazer

1. `python -X utf8 scripts/novohamburgo/gerar_cidade.py` gera os ladrilhos. Com nomes de blocos como argumento, refaz só esses blocos.
2. `python -X utf8 scripts/novohamburgo/marcos_nh.py` gera marcos, lojas, trem e postos. Rodar sempre depois do passo 1.
3. `python -X utf8 scripts/novohamburgo/montar_jogo.py` monta o HTML. Rodar sempre que um módulo mudar.

## O que é interpretação

- As fachadas da Catedral, do Santuário das Mães e da igreja dos Três Reis Magos foram desenhadas sem descrição publicada.
- A Havan aparece no mapa só como um ponto; tamanho e posição exata da loja são aproximados.
- Nenhuma fonte consultada identifica a "Praça das Pombas". Há pombas em seis praças até isso ser confirmado.
- Só uma agência da Unicred consta no OpenStreetMap.
