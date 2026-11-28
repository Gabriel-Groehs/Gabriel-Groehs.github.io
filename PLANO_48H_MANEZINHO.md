# Plano de 48 horas do Manezinho TA — cidade maior, mais viva e mais leve

**Meta:** ampliar o Continente, São José, a Beira-Mar Norte e o Sul da Ilha com base na geografia real. A rua ganha destruição, serviços de emergência, gangues fictícias, militares, skatistas, corredores e muito mais fauna. Entram Harley, jet skis, navio de cruzeiro e cargueiro. O jogo precisa ficar **mais leve** do que hoje, mesmo com todo esse conteúdo novo.

**Referência de qualidade:** a **Ferrari 458** é o padrão aprovado pelo usuário. Os outros carros sobem até o nível de acabamento dela: pintura, vidro, faróis, rodas e cabine. Ela fica congelada como controle de regressão e não sofre alterações neste ciclo.

**Regra de ouro:** nenhum conteúdo entra sem orçamento. Primeiro vem a infraestrutura de desempenho, nas horas 0–8. Depois, cada sistema novo declara quanto consome no Leve, no Médio e no Lindão e respeita esse limite.

---

## 1. Diagnóstico do código atual (24/11/2026)

| Tema | O que já existe | Lacuna |
| --- | --- | --- |
| Dano de veículo | `addDamage()` acumula de 0 a 1. Acima de 0,85 sai fumaça e a velocidade máxima cai. Em 1, o carro "funde o motor" | Não há fogo, explosão, deformação ou peças soltas. O carro morto fica inteiro na rua |
| Explosão | `bB()` gera faíscas, fumaça, tremor de câmera, empurrão em carros e pedestres e pânico. É usada por tanque e avião | Não lança destroços, não deixa marca no chão nem casco queimado e não alcança fachadas |
| Vidro e vitrines | Só existem materiais de vidro de veículos | Nenhuma vitrine é objeto quebrável |
| Polícia | Nível de procurado, viaturas e perseguição com `Tt.crime()` | Não há bombeiros, ambulância nem gangues |
| Militares | 6 grupos de `soldado` parados (`pose:"idle"`) no quartel e na base da Marinha | Ninguém patrulha ou marcha pela rua |
| Skate | Veículo `skate` com cerca de 14 vagas no mapa | Não há NPCs andando de skate nem corredores com rota |
| Gaivotas | `IB`: 8 bandos no Leve e 12 nos outros perfis, com mergulho e grito | Não andam na areia nem no trapiche, os bandos são pequenos e não há urubus |
| Animais | `dB`: 4–6 capivaras e 3–5 cães. `gB`: golfinhos | Não há gatos nem baleias. Os cães usam geometria procedural simples |
| Mapa do Continente | `continente.js` tem 5 ruas de Kobrasol e Capoeiras e 4 rótulos (Capoeiras, Kobrasol, Campinas e São José) | Faltam Barreiros, Coqueiros, Balneário, Itaguaçu, Abraão, Jardim Atlântico, Coloninha, Praia Comprida, Ponta de Baixo, Roçado, Forquilhinhas e outros bairros. A escala comprimida é ≈ 0,56 × 0,56 |
| Pontes | HL com tabuleiro a y = 12, Colombo Salles a y = 7 e Pedro Ivo a y = 7,25, todas com cerca de 280–300 m | Lanchas e jet skis não têm canal livre garantido sob os vãos |
| Embarcações | Lancha, iate, catamarãs, traineira, baleeira, canoa e navio-patrulha | Não há jet ski, navio de cruzeiro nem cargueiro |
| Motos | Biguá 160, Gaivota 600, bicicleta, skate e motoneta | Não há moto cruiser no estilo Harley |
| Desempenho | Presets `baixa`, `media` e `alta` (`ah`) com carros, pedestres, árvores e sombras. O documento já tem LOD e Meshopt | Cerca de **41 MB de JS em `<script>` síncrono**: `pessoas-modelos.js` com 19 MB, `frota-modelos.js` com 13,4 MB e `pessoas-regionais-modelos.js` com 8,9 MB. Tudo é baixado e decodificado antes de jogar |

---

## 2. Triagem dos pedidos

| Pedido | Decisão | Observação |
| --- | --- | --- |
| Vitrines quebrando na batida | **Entra** | Vidro como painel quebrável com pool de cacos e troca para moldura vazia |
| Carro explodir após muito dano e voar pedaços | **Entra** | Dano em estágios: fumaça → fogo → explosão → casco queimado. Os destroços usam peças reais do GLB |
| Gangues | **Entra com ajuste** | Grupos **fictícios** com nomes manezinhos, como "Bonde do Berbigão" e "Turma da Tainha". Não usar facções reais de SC nem símbolos reais |
| Bombeiros | **Entra** | Quartel, caminhão e equipe que apagam carro em chamas. A ambulância do SAMU entra junto no mesmo sistema de emergência |
| Militares andando na rua | **Entra** | Patrulha a pé, pelotão em marcha e jipe em ronda, sem combate gratuito |
| Skatistas e corredores | **Entra** | NPCs com rota na Beira-Mar Norte, Beira-Mar Continental e na praça |
| Muitas gaivotas andando e voando | **Entra** | Bandos instanciados com animação no shader e centenas de aves sem custo de esqueleto |
| Urubus | **Entra** | Planam em térmicas sobre morros e mangue e pousam em postes |
| Gatos | **Entra** | Muros, telhados, portas de casa e Mercado Público |
| Cães mais reais | **Entra** | Novo modelo com pelagem caramelo e malhada, trote, sentar e farejar |
| Golfinhos e baleias saltando | **Entra** | Botos na Baía Norte. **Baleia-franca** no Sul da Ilha em temporada (jul–nov no calendário do jogo) |
| Mapa de São José e Continente realista | **Entra** | OSM (ODbL) e cartografia municipal como **dados**. Google Earth e Maps servem só como **referência visual**, porque os termos do Google não permitem extrair geometria ou imagens para o jogo |
| Casas mais realistas no Sul da Ilha | **Entra** | Casario açoriano do Ribeirão, casas de pescador no Pântano do Sul e no Campeche |
| Beira-Mar Norte fiel | **Entra** | Traçado, calçadão, ciclovia, trapiche, palmeiras, prédios e vista para a ponte |
| Harley | **Entra como interpretação** | Cruiser V-twin no padrão das interpretações de Porsche e BMW, sem logotipo registrado |
| Muitos jet skis muito rápidos | **Entra** | Vagas em várias praias e na beira das baías, com saltos sobre ondas e esteira de espuma |
| Navio de cruzeiro e cargueiro | **Entra com ajuste** | Rotas de IA nas baías e ao largo. O vão real das pontes não comporta navio de cruzeiro. Por isso **lanchas, jet skis, escunas e o navio-patrulha passam sob as três pontes**, e o cruzeiro fundeia ao norte com barcos de apoio |
| Mais leve e sem travar | **Entra primeiro** | Fase 1 inteira, mais as metas da seção 4 |

---

## 3. Execução em 24 blocos de 2 horas

Cada bloco termina com uma mudança executável e um aceite verificado. Se um bloco terminar antes, o seguinte começa. Se um bloco estourar, ele é dividido e o item de menor valor da fase cai para a lista "depois".

### Fase 1 · Desempenho e base (00h–08h)

| Janela | Execução | Aceite |
| --- | --- | --- |
| 00–02 | Commit de segurança da versão atual. Rota fixa de medição: Centro → HL → Estreito → Kobrasol, Beira-Mar Norte à noite com chuva e trânsito denso. Medir tempo de quadro (mediana e p95), chamadas de desenho, triângulos, memória e tempo até o menu | Planilha de base com os 3 presets. Capturas de referência, incluindo a Ferrari 458 |
| 02–04 | **Carregamento sob demanda.** Trocar os 3 pacotes gigantes por `import()` dinâmico ou fetch por prioridade. Menu e Centro primeiro. Pessoas regionais e frota rara depois do primeiro controle | Menu sem esperar os 41 MB. Sem erro no console. Modelo pedido antes de chegar usa substituto e troca sem salto |
| 04–06 | **Governador de quadro.** Resolução dinâmica guiada pelo p95, densidade de NPC e trânsito ajustável em tempo real e sombra atualizada a cada N quadros no Leve e no Médio | Cena densa sem quedas longas. O governador reduz e recupera a qualidade sem oscilar |
| 06–08 | **Infraestrutura compartilhada:** pools (destroços, cacos, fogo, aves), `InstancedMesh` com animação em vertex shader para multidões de bichos e pessoas distantes, células de mundo com carga e descarga por distância e orçamento por preset (seção 4) | Testes sintéticos: 500 gaivotas, 200 destroços e 300 cacos, cada teste dentro do orçamento do Médio |

### Fase 2 · Cidade maior e fiel (08h–20h)

| Janela | Execução | Aceite |
| --- | --- | --- |
| 08–10 | Pipeline OSM → `continente.js` v2: script em `scripts/manezinho/` baixa eixos e quadras por bairro, projeta com a mesma fórmula, grava amostras e registra atribuição. Decidir a escala: manter ≈ 0,56 ou subir o Continente para ≈ 0,7 com ônibus e viagem rápida | Saída determinística. Validador aponta trecho isolado ou cruzamento inválido |
| 10–12 | **Estreito, Balneário, Coqueiros, Itaguaçu, Abraão, Bom Abrigo e Capoeiras.** Beira-Mar Continental, Av. Ivo Silveira e cabeceiras das pontes | Rota contínua da cabeceira até Itaguaçu e Abraão. Rótulos no mapa e no HUD |
| 12–14 | **São José: Barreiros, Campinas, Kobrasol, Praia Comprida, Centro Histórico e Ponta de Baixo.** BR-101 e Via Expressa como eixos | Uma corrida sai do Centro de Florianópolis e chega a Barreiros e ao Centro Histórico pelas vias certas |
| 14–16 | São José residencial: Roçado, Forquilhinhas, Areias, Serraria e Ipiranga, em densidade "cenário + rua principal". Geração de **casas por lote**: térreas, sobrados e muros com portão, com variação de telhado, cor e janela, instanciadas por tipo | Bairro com centenas de casas mantém o orçamento de chamadas de desenho. As casas não se repetem lado a lado |
| 16–18 | **Beira-Mar Norte fiel:** curvatura da orla, calçadão, ciclovia, canteiro com palmeiras, trapiche, prédios altos no perfil real e iluminação noturna. Referência visual em fotos e Street View, geometria pelo OSM | Comparação lado a lado com fotos de 4 pontos. Skatistas e corredores têm onde circular (fase 4) |
| 18–20 | **Sul da Ilha:** casario açoriano do Ribeirão (fachadas coloridas, portas e janelas em arco, beiral), casas de pescador no Pântano do Sul e no Campeche, ranchos de canoa. Mais densidade de casas no Campeche e no Rio Tavares | Três capturas do Sul de dia e uma à noite. Leitura clara de "vila açoriana" sem legenda |

### Fase 3 · Destruição e emergência (20h–26h)

| Janela | Execução | Aceite |
| --- | --- | --- |
| 20–22 | **Dano em estágios:** amassado por vértice no LOD próximo, perto do ponto de impacto, depois fumaça, fogo no capô aos 90% e **explosão** após poucos segundos em chamas. O GLB solta capô, portas, para-choques e rodas como corpos simples com quique e atrito. Fica um casco queimado com material escuro que some após X s. Reaproveitar `bB()` | 10 colisões fortes seguidas sem queda de quadro além do orçamento. Peças voam e somem pelo pool. A Ferrari 458 continua igual quando não sofre dano |
| 22–24 | **Vitrines quebráveis:** painéis de vidro nas lojas do Centro, do Estreito, do Kobrasol e da Beira-Mar. Batida acima do limiar ou explosão por perto solta cacos instanciados, troca para moldura vazia, toca som e aciona alarme. A loja se recompõe fora da vista | Bater de carro em 5 vitrines. Os cacos caem na calçada e a vitrine volta ao sair e retornar |
| 24–26 | **Bombeiros e SAMU:** quartel no Centro e no Estreito, caminhão vermelho com sirene, equipe com mangueira que apaga carro em chamas e ambulância para pedestre atropelado. Eles usam o grafo de vias e abrem passagem no trânsito | Carro em chamas recebe o caminhão em menos de 60 s de jogo e o fogo apaga. Funciona com nível de procurado ativo |

### Fase 4 · Pessoas na rua (26h–32h)

| Janela | Execução | Aceite |
| --- | --- | --- |
| 26–28 | **Skatistas e corredores:** NPCs no skate, com o modelo existente, e corredores em roupa esportiva com rotas na Beira-Mar Norte, na Continental e na Praça XV. Desviam de pedestres e reagem à buzina | 6+ skatistas e 10+ corredores no Médio sem atravessar pessoas |
| 28–30 | **Militares:** patrulha a pé em duplas, pelotão em marcha ("Um, dois!") perto do quartel e da base da Marinha e jipe e caminhão em ronda. Reagem ao crime como a polícia, num degrau acima | Pelotão marcha em formação e faz curva. Atirar perto do quartel aciona resposta militar |
| 30–32 | **Gangues fictícias:** 3 grupos com cores e bairros (por exemplo, Barreiros, Ponta de Baixo e Capoeiras), carros tunados próprios, rivalidade entre eles e território marcado no mapa. Missões curtas de recuperar carro e fugir do bonde | Entrar em território mostra aviso. Uma briga entre gangues começa e termina sem travar a IA |

### Fase 5 · Fauna (32h–38h)

| Janela | Execução | Aceite |
| --- | --- | --- |
| 32–34 | **Gaivotas em massa:** bandos instanciados voando em espiral, pousando, **caminhando na areia, no trapiche e no Mercado** e levantando voo quando o jogador chega. Densidade por horário e praia. **Urubus** em térmicas sobre os morros, pousados em postes e telhados | 300+ aves visíveis no Médio dentro do orçamento. Levantam voo ao correr ou buzinar |
| 34–36 | **Cães novos** com pelagem caramelo e malhada, focinho, orelhas e rabo animado, trote, sentar, farejar e latir. **Gatos** em muros, telhados e portas de casa e do Mercado, com pulo e fuga | Close de cão e gato de dia e à noite. Pés sem deslizar visivelmente |
| 36–38 | **Golfinhos** com saltos em grupo na Baía Norte. **Baleia-franca** no Sul da Ilha (Pântano do Sul e Armação): respiro, cauda e salto completo com espirro de água, sazonal no calendário do jogo. Fotografar baleia vira postal colecionável | Salto visível da praia e de lancha. A baleia evita o jet ski e não tem colisão injusta |

### Fase 6 · Veículos (38h–44h)

| Janela | Execução | Aceite |
| --- | --- | --- |
| 38–40 | **Jet skis:** veículo novo muito rápido, com salto em onda, esteira, inclinação na curva e 2 a 3 vagas em cada praia e beira de baía. **Canal livre sob as três pontes** com pilares como colisores e altura conferida | Ir de jet ski de Coqueiros ao Centro passando sob HL, Colombo Salles e Pedro Ivo sem colisão fantasma |
| 40–42 | **Navio de cruzeiro e cargueiro:** malhas grandes com LOD agressivo e silhueta de longe. O cruzeiro fundeia em Canasvieiras e Jurerê com barcos de apoio até o trapiche. O cargueiro percorre a rota ao largo e na Baía Norte. Esteira e buzina grave. O jogador pode subir de lancha | Ambos visíveis a quilômetros sem pico de quadro. Lancha encosta no costado sem atravessar o casco |
| 42–44 | **Cruiser estilo Harley:** posição relaxada do piloto, ronco V-twin, guidão alto e cromados. **Frota rumo ao padrão 458:** aplicar à frota de maior circulação o mesmo pacote de pintura com verniz, vidro e faróis com emissivo da 458 | Comparação lado a lado com a 458 em 6 carros. A Harley anda, empina pouco e aparece no trânsito com baixa frequência |

### Fase 7 · Fechamento (44h–48h)

| Janela | Execução | Aceite |
| --- | --- | --- |
| 44–46 | Regressão completa: menu, save antigo, troca de personagem, mapa, interiores, polícia, direção, voo, barco, toque 390 × 844. Repetir a rota de medição da hora 0 | O tempo de quadro p95 fica **igual ou melhor** que na base nos 3 presets, mesmo com todo o conteúdo novo |
| 46–48 | Corrigir os 5 problemas de maior impacto. Atualizar créditos (OSM, modelos CC0 e CC BY) e notas da versão. Commit em branch e PR | Capturas antes e depois, tabela de medições, lista do que ficou para depois |

---

## 4. Orçamentos por preset

| Item | Leve | Médio | Lindão |
| --- | --- | --- | --- |
| Destroços de veículo ativos | 40 | 120 | 250 |
| Cacos de vidro | 80 | 250 | 600 |
| Carros em chamas ao mesmo tempo | 1 | 2 | 4 |
| Aves (gaivotas e urubus) | 120 | 350 | 700 |
| Gatos e cães | 4 + 3 | 8 + 6 | 12 + 10 |
| Skatistas e corredores | 4 | 12 | 20 |
| Militares e gangues próximos | 6 | 12 | 20 |
| Jet skis em IA | 2 | 5 | 8 |
| Navios grandes | 1 (LOD) | 2 | 2 |
| Meta de quadro | 30 FPS no celular | 60 FPS no desktop médio | 60 FPS no desktop |

Os números são o ponto de partida e mudam conforme a medição dos blocos 00–08.

## 5. Técnicas para ficar leve

- **Carga sob demanda** dos 41 MB de modelos. Hoje esse é o maior gargalo de abertura.
- **Instanciamento com animação na GPU** para aves, gatos distantes, corredores distantes, casas e vidros, em vez de um esqueleto por bicho.
- **Pools** para destroços, cacos, fogo e partículas, sem criar ou destruir objetos durante o jogo.
- **Células de mundo:** bairro fora de alcance descarrega física, IA e malhas próximas. O que está longe vira silhueta mesclada.
- **Governador de quadro** que mexe primeiro em resolução, sombra e densidade e só depois em distância de visão.
- **Atualização escalonada:** IA distante a 5–10 Hz e esqueletos distantes a meia taxa (isso já existe para pedestres e será estendido à fauna).
- **Texturas KTX2** e atlas de fachadas para as casas novas.

## 6. Fica para depois

Interiores das casas novas em massa, missões longas das gangues, embarque a pé no navio de cruzeiro, dano de vidro em prédios altos e ciclo completo de migração das baleias.

---

## 7. Execução — rodada 1 (25/11/2026)

### O que entrou no jogo

| Item | Onde | Situação verificada em teste |
| --- | --- | --- |
| Gancho por quadro, classes do motor e utilidades expostas (`__mtaDebug.T3`, `makeActor`, `hurtPlayer`, `terrainAt`, `quality`, `dyn`) | `manezinhogta.html` (patch idempotente) | Sem erros no console |
| Dano em estágios: fogo no capô → explosão → rodas e painéis voando → casco carbonizado ancorado | `assets/manezinho/vida.js` · Destruição | Carro a 95% pegou fogo, explodiu em ~6 s e soltou 11 a 13 destroços. Explosões em cadeia atingem carros vizinhos |
| Vitrines quebráveis em 192 lojas (vidro, moldura e produtos expostos), com cacos, som e reposição fora da vista | `vida.js` · Vitrines | Batida a 16 m/s quebrou a vitrine e reduziu a velocidade do carro. Explosões também quebram |
| Bombeiros (Auto Bomba com escada, faixas e giroflex) e SAMU com sirene, rota por Dijkstra e ultrapassagem | `vida.js` · Emergência e `frota.js` | O caminhão chegou a 24 m, a equipe apagou o fogo com mangueira e o caminhão foi embora |
| Gaivotas (até 440, pousam, andam, bicam e levantam voo) e urubus planando em térmicas | `vida.js` · Aves | 1 chamada de desenho por espécie |
| Gatos e cães novos (peito, focinho, coxas, rabo curvo, marcha diagonal, fuga). Os cães antigos foram ocultados | `vida.js` · Pets | Sem erro. As cores foram calibradas para o tone mapping |
| Baleia-franca (respiro, salto, batida de cauda) no Sul e golfinhos saltando na Baía Norte | `vida.js` · Mar | Salto forçado em teste e espirro de água verificados |
| Navio de cruzeiro fundeado ao norte e porta-contêineres em rota pelo leste, com colisão para barcos do jogador | `vida.js` · Mar | Ambos visíveis de longe |
| Jet ski Tainha 300 (37 m/s) e jet skis na IA da Baía Norte, Norte e Campeche | `frota.js` + patch das zonas de barcos | O jogador montou e o jet ski flutuou |
| Harley-Davidson Fat Boy (interpretação, sem logotipo): V-twin com aletas, alforjes, escapamentos duplos | `frota.js` · `buildCruiser` | Aparece no trânsito com baixa frequência |
| Skatistas e corredores na Beira-Mar e patrulhas militares em fila | `vida.js` · Rua | 7 skatistas na Beira-Mar Norte no teste |
| Gangues fictícias (Bonde do Berbigão, Turma da Tainha, Crew da Bernúncia) com território, carro e revide | `vida.js` · Gangues | 5 membros em Capoeiras e aviso de território |
| Governador de quadro: reduz densidade e LOD e libera resolução < 1× quando o FPS cai | `vida.js` · Governador | — |
| Barreiros, Jardim Atlântico, Balneário, Coqueiros, Itaguaçu/Abraão/Bom Abrigo, Praia Comprida e Ponta de Baixo com ruas reais do OSM | `scripts/manezinho/osm_continente.py` → `continente-bairros.js` | Vias: 191 → 452 trechos. O HUD identifica os bairros |
| Casario: açoriano no Sul da Ilha e no Centro Histórico de SJ; casas, sobrados com muro e predinhos no Continente, com colisão | `assets/manezinho/casario.js` | Cerca de 470 a 900 casas, conforme o preset. Uma malha por quadrante de 160 m |

### Medições (Chrome headless, WebGL por software, 1262 × 704)

| Ponto | Chamadas antes → depois | Triângulos antes → depois |
| --- | --- | --- |
| Centro | 1.590 → 1.521 | 3,04 M → 3,28 M |
| Ponte HL | 1.527 → 1.650 | 3,40 M → 3,52 M |
| Estreito | 326 → 367 | 0,80 M → 0,91 M |
| Kobrasol (agora enxerga Barreiros e Praia Comprida) | 693 → 986 | 1,99 M → 2,23 M |
| Beira-Mar Norte | 616 → 612 | 1,98 M → 1,86 M |

Os sistemas novos somam menos de 0,3 ms por quadro de CPU. Os tempos de quadro por software oscilam demais para comparar FPS. A validação em GPU real e em celular continua pendente.

### Pendências para a rodada 2

- Converter os pacotes Base64 (~32 MB) em `.glb` binários carregados por prioridade.
- Beira-Mar Norte: conferir a curvatura da orla, o trapiche e o perfil dos prédios com a referência visual.
- Ligar Ponta de Baixo aos nós `hist*` do Centro Histórico, que são criados depois do Continente.
- Coqueiros ficou com poucas ruas por falta de área livre entre o Scarpelli e o quartel.
- Pelotão marchando em formação no quartel. Brigas entre gangues rivais.
- Estações físicas dos Bombeiros e do SAMU no mapa.
