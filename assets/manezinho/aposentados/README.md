# Aposentados do Manezinho GTA

Aqui ficam os modelos, personagens, veículos e sistemas que saíram do jogo. Nada é apagado.

O jogo não carrega nada desta pasta. Para tirar um item, o arquivo (ou o trecho de dados) vem para cá e a referência sai do jogo. Para voltar, o caminho é o inverso.

## Como funciona

1. Abra `manezinho_inventario.html`, desmarque o que deve sair e clique em **Copiar o que sai**.
2. Cole o texto no chat.
3. Cada item listado é movido para cá, numa subpasta com a data (`AAAA-MM-DD/`), e ganha uma linha na tabela abaixo.

## Registro

| Data | Item | Chave | De onde saiu | Motivo | Como voltar |
|------|------|-------|--------------|--------|-------------|
| 2026-12-19 | Cães e gatos de rua (geometria) | caes-geometria | vida.js (cães de rua com geometria) | Peso de RAM e de chamadas de desenho | Remover a chave do conjunto `others` em `aposentados.js` |
| 2026-12-19 | Cruze / Garoupa (sedã) | family-sedan | frota-modelos.js | Peso | Carregar `2026-12-19/frota-modelos-aposentados.js` depois de `frota-modelos.js` e tirar a chave de `models` |
| 2026-12-19 | Viatura da PM | police-car | frota-modelos.js | Agora a viatura é o Grand Tourer branco com sirene | Igual ao anterior; em `frota.js`, `visualKeys.viatura` volta a ser `"police-car"` |
| 2026-12-19 | Camaro Z28 (muscle) | muscle-car | frota-modelos.js | Peso | Igual ao anterior |
| 2026-12-19 | Huracán (supercarro) | supercar | frota-modelos.js | Peso | Igual ao anterior |
| 2026-12-19 | Scooter | motor-scooter | frota-modelos.js | Peso | Igual ao anterior |
| 2026-12-19 | Moto esportiva | sport-motorcycle | frota-modelos.js | Peso | Igual ao anterior |
| 2026-12-19 | Helicóptero de patrulha policial | police-helicopter | modelos-extras/exp-police-helicopter-v1.js | Peso | Mover o arquivo de volta para `modelos-extras/` e tirar a chave de `models` |
| 2026-12-19 | Garoupa | garoupa | trânsito (frota.js) | Peso | Tirar do mapa `swap` em `aposentados.js`; hoje vira `blue-sedan-car` |
| 2026-12-19 | Viatura da Polícia da Ilha (visual antigo) | viatura | frota.js `visualKeys` | Agora é o Grand Tourer branco com sirene | Restaurar `visualKeys.viatura` |
| 2026-12-19 | Viatura clássica | viatura_classica | trânsito | Peso | Tirar do `swap`; hoje vira `viatura` |
| 2026-12-19 | Anchova GT | anchova | trânsito | Peso | Tirar do `swap`; hoje vira `jdm-tuner-sports-car` |
| 2026-12-19 | Bernúncia (van) | bernuncia | trânsito | Peso | Tirar do `swap`; hoje vira `berbigao` |
| 2026-12-19 | Caminhão do Exército | caminhao | trânsito | Peso | Tirar do `swap`; hoje vira `army-cargo-truck` |
| 2026-12-19 | Golfinho conversível | golfinho | trânsito | Peso | Tirar do `swap`; hoje vira `1990s-pop-up-headlight-car` |
| 2026-12-19 | Jipe do Exército | jipe | trânsito | Peso | Tirar do `swap`; hoje vira `military-utility-truck` |
| 2026-12-19 | Marlim SUV | marlim | trânsito | Peso | Tirar do `swap`; hoje vira `all-terrain-station-wagon` |
| 2026-12-19 | Moreia GT-R | moreia | trânsito | Peso | Tirar do `swap`; hoje vira `camaro_ss` |
| 2026-12-19 | Tubarão V8 | tubarao | trânsito | Peso | Tirar do `swap`; hoje vira `muscle_coupe` |
| 2026-12-19 | Harley | harley | trânsito e garagens | Peso | Tirar do `swap`; hoje vira `chopper-motorcycle` |
| 2026-12-19 | Boeing 737 | boeing_737 | aeroporto | Peso | Tirar do `swap`; hoje vira `airliner` |
| 2026-12-19 | Jumbo da Ilha | jumbo_ilha | aeroporto | Peso | Tirar do `swap`; hoje vira `airliner` |
| 2026-12-19 | Biguá (moto em blocos) | bigua | garagens e trânsito | Pedido: “não quero a moto do print 2” | Tirar do `swap`; hoje vira `cafe-racer-motorcycle` |
| 2026-12-19 | Gaivota (moto em blocos) | gaivota | garagens e trânsito | Mesmo pedido | Tirar do `swap`; hoje vira `chopper-motorcycle` |

Para desligar todas as aposentadorias de uma vez e testar o jogo como era: `manezinhogta.html?aposentados=0`. Os modelos GLB das linhas de `frota-modelos.js` só voltam se o arquivo de `2026-12-19/` também for carregado.
