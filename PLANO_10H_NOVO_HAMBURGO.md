# Vale dos Sinos GTA: plano de 10 horas em lotes

Jogo: `vale_dos_sinos_gta.html` (o endereço antigo, `novo_hamburgo_gta.html`, leva para ele). Motor, carros, armas, pessoas e texturas vêm de `floripa_gta.html`. Ruas, relevo, prédios e endereços são de Novo Hamburgo, São Leopoldo, Campo Bom, Estância Velha e Ivoti.

| Lote | Entrega | Situação |
|---|---|---|
| N1 | Ruas reais, relevo, marcos, trem, homem comum e Dudunews | pronto |
| N2 | Lotes separados no Centro, calçadão aberto, horizonte de morros | pronto |
| N3 | McDonald's, Burger King e Unicred por dentro; Havan | pronto |
| N4 | Trem, estações, postos, arroio e BR-116 | pronto |
| N5 | Direção, armas, polícia, hospital e helicóptero | pronto |
| N6 | Parcão, praças, academias e Banco do Brasil | pronto |
| V1 | Novo nome e mapa com cinco cidades (1.850 ladrilhos, 3.387 km de ruas, 205 mil prédios) | pronto |
| V2 | Pontos turísticos modelados a partir de fotos | pronto; lista abaixo |
| V3 | Ponte do Imperador com os três arcos livres, Rio dos Sinos barrento | pronto |
| V4 | Oito missões em lugares reais e álbum com 32 cartões-postais | pronto |
| V5 | Câmpus II da Feevale (12 prédios nas cores reais) e Teatro Feevale | pronto |
| V7 | Entrar andando nas lojas, igrejas, bancos, hospitais e shoppings, sem tecla e sem teletransporte | pronto |
| V8 | Fluidez: shaders em paralelo, oclusão por prédios, cortina de chegada | pronto |
| V9 | Perfil Ultra, ajustes finos dos gráficos, controle automático e painel de diagnóstico (F4) | pronto |
| V6 | Unisinos (o mapa termina logo antes do campus) e Câmpus I da Feevale | a fazer |

## Pontos turísticos modelados a partir de fotos

- **Novo Hamburgo:** Catedral São Luiz Gonzaga, Santuário das Mães, Três Reis Magos, Ascensão, Nossa Senhora da Piedade, Fundação Scheffel, Casa Schmitt-Presser, Casa das Artes, Centro Municipal de Cultura, Swan Tower, Monumento ao Sapateiro, Câmpus II da Feevale, Teatro Feevale.
- **São Leopoldo:** Matriz Nossa Senhora da Conceição, Museu do Trem, Casa do Imigrante, Museu Visconde de São Leopoldo, Monumento do Centenário da Imigração, Antiga Sede da Unisinos, Faculdades EST, Ponte 25 de Julho.
- **Campo Bom:** Largo Irmãos Vetter (fachada e colunata), Mirante, Palco, Cinema Imperial, Villa Ella.
- **Ivoti:** Igreja São Pedro Apóstolo, seis casas do Núcleo Enxaimel, Ponte do Imperador, Belvedere.
- **Estância Velha:** Monumento ao Curtidor.

## Como refazer

1. `python -X utf8 scripts/novohamburgo/gerar_cidade.py` gera os ladrilhos (cerca de 15 min). Com nomes de blocos como argumento, refaz só esses blocos.
2. `python -X utf8 scripts/novohamburgo/marcos_nh.py` gera marcos, lojas, trem e postos. Rodar sempre depois do passo 1.
3. `python -X utf8 scripts/novohamburgo/montar_jogo.py` monta o HTML. Rodar sempre que um módulo mudar.

Os modelos feitos por foto ficam em `assets/novohamburgo/vs-modelos.js`. As fotos do Wikimedia Commons serviram só de referência e não vão no jogo.

## Módulos de desempenho e interiores

- `vs-fluidez.js`: nenhum material novo é desenhado antes de o shader ficar pronto; cortina de até 4,5 s na chegada.
- `vs-portas.js`: a sala é montada a 26 m da porta e vista por ela; a colisão troca conforme a posição.
- `vs-oclusao.js`: carros e pedestres atrás de prédios não são desenhados.
- `vs-graficos.js`: perfis, ajustes finos, controle automático e painel F4.
- Para comparar: `?fluidez=0`, `?portas=0` e `?oclusao=0` desligam cada um.
- A situação das 70 técnicas das diretrizes está em `TECNICAS_VALE_DOS_SINOS.md`.

## Litoral, túnel e Platinum (28/12/2026)

- A mesma base atende duas regiões. Para o litoral: `REGIAO=mar PROCESSOS=2 python -X utf8 scripts/novohamburgo/gerar_cidade.py`, depois `REGIAO=mar python -X utf8 scripts/novohamburgo/marcos_nh.py` e `montar_jogo.py`. Cada região grava a sua parte em `proc/` e as duas são reunidas em `dados/grafo.js` e `dados/marcos.js`.
- `vs-tunel.js`: túnel de 810 m sob o morro na divisa. `vs-litoral.js`: orla, Plataforma Marítima, letreiros, monumentos, Pórtico, aerogeradores e botos. `vs-outlet.js`: Shopping Platinum / I Fashion Outlet.
- Testado: BR-116 nos dois sentidos, trem até São Leopoldo com desembarque, sete linhas de ônibus, lanches, escada rolante do 2º ao 3º andar do Bourbon, travessia do túnel de carro.

## O que é aproximação

- O túnel, o morro e a distância até o mar são invenção: na vida real são cerca de 100 km de estrada.
- Farol, Iemanjá, Monumento ao Peixe, Janela para o Futuro e Pórtico de Tramandaí estão no lugar do mapa, mas a forma é interpretação, sem foto de referência. Quiosques e posição das guaritas são reconstrução.
- Platinum: tratar o Shopping Platinum como o atual I Fashion Outlet é dedução; posição das lojas reconstruída e cerca de 19 nomes inventados.
- O interior de lojas, igrejas, bancos, hospitais e shoppings é inventado de forma plausível; não é a planta real.
- Os marcos seguem fotos na forma, nas cores e nas aberturas. As medidas vêm do contorno no mapa; as alturas foram estimadas.
- Lado da torre da Piedade e frente do Santuário das Mães: estimados.
- Campo Bom: prédio do Cinema Imperial e posições do letreiro de pedra, do mosaico e da bicicleta são aproximados.
- Feevale: número de andares e ordem das cores conferidos em fotos gerais do câmpus; os prédios Cinza, Marrom, Arenito e Convivência foram estimados.
- Padre Reus foi desenhado sem foto de referência.
- A Havan aparece no mapa só como um ponto; tamanho e posição são aproximados.
- Só uma agência da Unicred consta no OpenStreetMap.
- O Arroio Feitoria foi aprofundado cerca de 4 m perto da Ponte do Imperador, porque o relevo de satélite não mostra o vale sob os arcos.
- A "Praça das Pombas" é a Praça do Imigrante, confirmado pelo Gabriel em 28/12/2026. Ela tem o bando grande (320 pombas, `vs-praca.js`).

## Ficaram de fora por falta de posição ou foto confirmada

Clube Oriente, segunda chaminé da fábrica Vetter, Igreja Evangélica de Campo Bom, monumento de 2025 em São Leopoldo, casas rosa e bordô de Hamburgo Velho e Monumento ao Expedicionário.

## Lote de 28/12/2026 (noite): linhas de ônibus, fãs realistas e letreiros legíveis

- **Ônibus de verdade** (`vs-onibus.js`, `dados/paradas.js` gerado por `paradas_nh.py`): 564 pontos reais do OpenStreetMap, com abrigo e placa. No ponto, `E` abre a lista de destinos; o ônibus vem pela rua, encosta, o jogador embarca, pede parada (`E`), pula até o próximo ponto (`B`) e desce. Os pontos do Paradão e da rodoviária chamam o ônibus em vez de teleportar.
- **Dirigir a linha**: ônibus "RESERVADO" no Paradão, na rodoviária e em outros lugares do mapa; `B` assume uma linha, com paradas, passageiros, passagem (R$ 5,50) e bônus no fim.
- Rota própria (A* por trecho e sentido, sem contramão). `ligar_pistas.py` abriu dois trechos do litoral que isolavam Tramandaí na ida; **rodar depois de `gerar_cidade.py`, junto com `paradas_nh.py`**.
- **Fãs do Dudu News** com as mulheres prontas do Manezinho (malha com esqueleto): correm abanando, acenam, estendem caderno ou celular e comemoram. Quem traz pauta e quem dança na rua também usa modelo pronto.
- **Lojas comuns**: 64 letreiros legíveis (nomes inventados) e vitrines por ramo, no lugar dos blocos brancos.
- Rio dos Sinos sem os riscos brancos; parque eólico de Osório visível da estrada.
- Medição (mesma máquina, mesma hora): 10,9/12,4 ms por quadro antes e 11,7/12,0 ms depois, no Centro.
- Números das linhas e empresas nos ônibus são do jogo; onde o mapa não tem ponto por mais de 600 m, a parada foi criada no meio da quadra.

## Lote de 28/12/2026 (madrugada): aulas na Feevale, apartamentos, térreos abertos e ruas cheias de carros

- **Feevale** (`vs-plantas.js`): 12 prédios com hall, duas salas de aula, laboratório próprio, biblioteca e cantina. `E` senta na carteira; o professor explica em quatro passos, faz uma pergunta e a resposta certa rende bolsa. São 24 aulas e um diploma.
- **Rua Cinco de Abril, 200**: as seis escadas levam ao primeiro andar; apartamento de três quartos de cada lado, com piso de taco, cozinha, serviço e banheiro.
- **Faccentro** (nº 287), **West Coast / Grupo Priority** (Ivoti) e **três casas geminadas** da Av. Rubem Berta: fachada própria (`vs-fachadas.js`) e interior.
- **Portarias**: os edifícios sem loja têm saguão, escada e apartamento no primeiro andar.
- **Térreos comuns** (`vs-terreos.js`): cada loja pintada na fachada virou uma loja em que se entra, com o mesmo nome na porta. O worker mede as fachadas; oito ramos com mobília, atendente e algo para fazer. São uns 13 mil endereços carregados em volta do Centro.
- **Carros estacionados** (`vs-estacionados.js`): centenas de vagas junto ao meio-fio, desenhadas como instâncias; perto do jogador entra o carro de verdade, que se pode levar. O trânsito desvia para o outro lado da rua (`e.vsLado` em `faixa`). `?estacionados=0` desliga. Trânsito em movimento 25% maior.
- Falas de Floripa que vinham dos módulos compartilhados são trocadas no balão (`nh-falas.js`).
- Desenhar os carros parados não mudou o tempo de quadro na comparação alternada (27 a 31 ms com e sem, máquina ocupada). Os poucos carros de verdade ao lado do jogador custam alguns milissegundos.

Aproximações deste lote: divisão interna do apartamento deduzida das escadas, das janelas e de fotos de anúncio; fachadas e interiores do Faccentro, da West Coast e das casas geminadas sem foto de referência; posição das casas geminadas provisória, falta o número; aulas, professores e curso de cada prédio em parte inventados; nomes das lojas comuns inventados.

## Lote de 28/12/2026 (tarde): Centro, Bancas da Praça do Imigrante e Escola Oswaldo Cruz

- **Praça do Imigrante** (`vs-praca.js`): as oito Bancas com balcão, cardápio, cobertura azul, mesas e compra em cada uma; piso em ondas, caminhos, chafariz, chimarródromo, Café do Largo, carrinho de milho e 320 pombas que andam, bicam, fogem em bando e voltam atrás do milho.
- **Calçadão Osvaldo Cruz** (`vs-calcadao.js`): Galeria Hamburguesa, sobrados amarelo e rosa, casarão com pórtico, torre de sacadas curvas, loja branca e vinho, paver cinza com faixa tátil, floreiras, bancos e postes como nas fotos.
- **Escola Oswaldo Cruz**: sede de 1929 na esquina com a Bento Gonçalves (salão nobre e sala de aula da época) e a escola atual, IENH, na Bento Gonçalves, 2391 (portão amarelo, pátio, duas aulas com pergunta).
- **Primeiro de Março e Pedro Adams**: Royal Park e Móveis Veneza, Aldo, lojas em frente à praça, galpões, Magazine Luiza, Benoit, Claro, Colombo. São 52 portas novas em que se entra andando.
- Pessoas sentadas passaram a usar os modelos realistas, com as pernas dobradas nos ossos (`senta`, em `vs-plantas.js`); antes apareciam em pé ou como bonecos simples. Vale também para as salas da Feevale.
- Quintais do Centro viraram piso (eram areia) e as palmeiras de praia saíram do Vale.

Aproximações deste lote: preços e o que cada banca vende; fachadas do Royal Park, da Aldo, da Primeiro de Março e da Pedro Adams sem foto; nomes das lojas sem fonte; interiores; uso atual do casarão. Nenhuma fonte confirma a restauração da sede de 1929.

## Plano de 8 horas (28/12/2026, noite): fachadas das avenidas, Sapucaia do Sul e gente na rua

| Lote | O que era | Situação |
|---|---|---|
| L1 | Fachadas das avenidas | feito |
| L2 | Marcos da Maurício Cardoso | feito em parte: Hospital Regina e Colégio Santa Catarina, sem foto; Madero e King's não foram refeitos |
| L3 | Bourbon e Feevale | feito em parte: fundos do Bourbon; Feevale só conferida |
| L4 | Mais gente e conversas | feito |
| L5 | Missões novas | feito |
| L6 | Mais marcos em São Leopoldo e Campo Bom | feito em parte: Colégio São José, a partir de foto (alpendre, escadaria dupla, letreiro ♥CSJ; número de pisos, telhado e posição do alpendre são reconstrução); em Campo Bom, só as fachadas do L1 |
| L7 | Unisinos | feito; o Câmpus I da Feevale ficou de fora |
| Pedido no meio | Adicionar Sapucaia | feito, com Esteio de brinde |
| L8 | Auditoria | feita |

- **Avenidas** (`vs-avenidas.js`, `dados/avenidas.js` gerado por `avenidas.py`): prédios de comércio com fachada própria em 36 ruas de Novo Hamburgo, São Leopoldo, Campo Bom, Sapucaia e Esteio, com portas em que se entra. `?avenidas=0` desliga.
- **Mapa 5 km maior para o sul**: a divisa com o litoral passou de z = 14000 para z = 19000, e o túnel agora sai da BR-116 depois de Esteio. Trensurb com 10 estações, até Esteio.
- **Zoológico** (`vs-zoo.js`, `dados/zoo.js` gerado por `zoo_nh.py`): 19 recintos no contorno do OpenStreetMap, 101 animais, pavilhão de entrada, pórtico da BR-116 e safári fotográfico.
- **Unisinos** (`vs-sapucaia.js`): 40 prédios, a baleia e quatro prédios com hall e aulas.
- **Marcos** (`vs-marcos-sul.js`): Igreja Nossa Senhora da Conceição, Banrisul e Banco do Brasil de Sapucaia a partir de fotos; Hospital Regina e Colégio Santa Catarina. Entra-se nos cinco.
- **Rodas de conversa** (`vs-gente.js`): 30 grupos com chimarrão em frente aos marcos, com diálogos em balão. `E` entra na roda e recupera vida.
- **Missões**: Plantão animal, A greve das pombas, Merenda atrasada e O doutor perdeu o trem. São 14 no total, e 48 cartões-postais.

Ordem para regenerar tudo: `gerar_cidade.py` → `REGIAO=mar gerar_cidade.py` → `ligar_pistas.py` → `marcos_nh.py` → `REGIAO=mar marcos_nh.py` → `paradas_nh.py` → `avenidas.py` → `zoo_nh.py` → `montar_jogo.py`, com `python -X utf8` e sem `-P`.

Aproximações deste lote: as fachadas das avenidas são geradas sobre contorno e altura reais, sem foto; a maioria dos nomes de loja é inventada. No zoológico, lugar e espécies vêm do OpenStreetMap e do Wikimedia Commons; cercas, abrigos e a divisão dos felinos são reconstrução. As duas prefeituras, o Hospital Regina e o Colégio Santa Catarina não têm foto livre da frente. A posição da igreja de Sapucaia foi deduzida da foto e da altura do prédio. Aulas da Unisinos e falas das rodas são inventadas.

## Segundo plano de 8 horas (28/12/2026): Câmpus I, São Leopoldo, Campo Bom e detalhes de Novo Hamburgo

| Lote | O que era | Situação |
|---|---|---|
| M1 | Tranco ao chegar às avenidas | feito: a pintura das placas saiu de um quadro só; pior etapa de 183 ms para 8 ms |
| M2 | Feevale Câmpus I | feito: fachada, pátio, ginásio, Escola de Aplicação com duas aulas, Salão de Atos e Museu Nacional do Calçado |
| M3 | São Leopoldo | feito: torre de vidro e torre amarela da Rua Presidente Roosevelt |
| M4 | Campo Bom | feito: rodoviária, dinossauro-escorregador, túnel de brincar e fonte da espiral |
| M5 | Detalhes de Novo Hamburgo | feito: pilares pintados do Trensurb, coreto da Praça da Bandeira, obelisco da Praça 20 de Setembro, rosa de Lutero, Monumento ao Imigrante e entrada do Grupo Sinos |
| M6 | Redação do jornal | feito: recepção, mesas, estúdio do Dudu News e impressão |

- **Módulos novos**: `vs-campus1.js`, `vs-marcos-vale.js` e `vs-detalhes-nh.js`. A planta `redacao` está em `vs-plantas.js`.
- **Na redação**: escolher a manchete de capa (R$ 220 por dia), entrar no ar no estúdio e pegar o jornal do dia.
- **Missão "Fecha a capa!"**: coreto, obelisco, Monumento ao Imigrante e volta à redação. São 15 missões, 57 cartões-postais e 34 rodas de conversa.
- **Grama**: não nasce mais dentro da sala aberta (`nh-motor.js`).

Aproximações deste plano: a cor do Câmpus I do lado da avenida, as janelas dos fundos e o interior; a profundidade, os fundos e os nomes nas portas das torres de São Leopoldo; a Praça Fernando Ferrari como lugar do túnel de brincar e da fonte. Em Novo Hamburgo, quais pilares são pintados (usei a curva depois da estação), o ponto do coreto na praça, o lugar do Monumento ao Imigrante no quarteirão do clube (o jornal dá Rua Oscar Emílio Müller, 49) e a posição da marquise do Grupo Sinos. O monumento está com as cores das fotos, anteriores ao restauro. O interior da redação é inventado.

Medição: com outra sessão usando o computador e pouca memória livre, os quadros por segundo não servem de prova. O tempo de montagem serve: cada pilar leva até 1,3 ms e o Monumento ao Imigrante, o mais pesado dos novos, 33 ms.


## Lote extra (29/12/2026): barreiras no ar e Av. Maurício Cardoso

- **Barreiras transparentes**: as caixas de colisão dos prédios desenhados à mão não tinham topo (3.519 de 4.391 iam a 200 m ou mais). `nh-motor.js` agora mede o que foi desenhado e a colisão acaba no telhado, em degraus. Teste em 9 áreas: 4 toques sem prédio em 1.279, em peças finas perto do chão. Voo real: livre 5 m acima, bate no corpo, pousa no telhado.
- **Pedaços de prédio na rua**: `falsos_nh.py` retira contornos falsos (entre pistas, sobre o asfalto e lascas na calçada): 141 na região das cidades e 20 no litoral.
- **Canteiro central**: `canteiro_nh.py` + `vs-mauricio.js`: 744 m com grama, passeio contínuo e 52 árvores, sem construções. A calçada das pistas não invade mais o meio.
- **17 torres** refeitas pela foto aérea (Esri, só referência). Supostos: portarias, faces que a foto não mostra, tons exatos e espécies das árvores.
- Ordem de geração: … zoo_nh.py → falsos_nh.py → canteiro_nh.py → montar_jogo.py.
