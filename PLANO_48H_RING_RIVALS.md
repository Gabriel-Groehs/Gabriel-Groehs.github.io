# Plano de 48 horas do Ring Rivals — de protótipo a jogo de boxe profissional

**Ponto de partida:** `Ring_Rivals_Tyson_vs_Holyfield_v2.html`, um arquivo único de 3,2 MB: 21 linhas, sprites em base64, 2 lutadores e 1 round de 99 s.

**Meta:** um jogo de boxe arcade no navegador com cara de transmissão de TV. Golpes com peso, quedas críveis, elenco variado, regras de boxe de verdade e polimento de produto comercial. Tudo isso a 60 fps no notebook e no celular.

**Referência de qualidade:** os sprites pintados de Tyson e Holyfield ditam o padrão visual. Todo lutador novo precisa ficar bem lado a lado com eles: contorno escuro, luz de cima e volume.

**Regra de ouro:** cada bloco termina com o QA automático passando (`python scripts/ring_rivals/qa.py <saída> menu fight rigs human balance mobile perf`), zero erro de JS e capturas revisadas.

---

## 1. Diagnóstico da v2 (25/11/2026)

| Tema | Como estava | Lacuna |
| --- | --- | --- |
| Código | Tudo minificado numa linha de 3,2 MB, assets em base64 | Impossível evoluir ou revisar; cada edição reescrevia 3 MB |
| Elenco | Tyson e Holyfield, 12 frames laterais cada | Ninguém mais; os 16 frames de rotação só apareciam na galeria |
| Animação | Troca seca de frame, com rotação e translação simples | Sem antecipação, sem follow-through e sem arco do swing. O tronco não gira |
| Queda | O sprite inteiro gira como uma tábua e quica | Joelho não dobra, ninguém levanta, não há árbitro nem contagem |
| Regras | 1 round de 99 s, vence quem tiver mais vida | Sem rounds, juízes, knockdown, TKO ou decisão |
| Defesa | Esquiva baixa, pêndulo e guarda | Sem bloqueio no tempo certo, sem contra-golpe e sem golpe no corpo |
| Câmera e luz | Fundo fixo e sombra elíptica | Sem zoom, paralaxe, luz de arena, sombra projetada ou câmera lenta |
| IA | Aleatória com 3 níveis | Todos lutam igual; sem estilo, combos ou leitura do jogador |
| Áudio | Síntese simples | Sem reação da plateia, sem sino de 3 toques, sem contagem falada |

---

## 2. Ciclo de 48 horas (12 blocos de 4 h)

Legenda: ✅ entregue nesta rodada · 🔶 parcial · ⬜ a fazer

### Bloco 1 · h0–4 · Fundação ✅
- Assets extraídos para `assets/ring-rivals/img/` (46 imagens WebP, 2,3 MB) por `scripts/ring_rivals/extrair_assets.py`.
- O script também detecta a **posição da luva em cada frame** pela cor (vermelho no Tyson, roxo no Holyfield) e grava tudo em `sprites.js`.
- Código reescrito em módulos legíveis: `rig.js` (boxeador 3D), `game.js` (motor) e `ring_rivals.html` (página e HUD).
- Harness de QA em Chrome headless via CDP (`scripts/ring_rivals/qa.py`), com ganchos `window.__rr` para avançar quadro a quadro.

### Bloco 2 · h4–8 · Rig 3D procedural e elenco novo ✅
- Esqueleto 3D com **cinemática inversa** de dois ossos em braços e pernas, projeção com perspectiva leve e ordenação das partes por profundidade.
- Cada membro é pintado com volume: gradiente de luz, bíceps e panturrilha, contorno escuro e brilho na luva. O tronco é o casco convexo de anéis 3D, então gira de verdade.
- **6 boxeadores fictícios novos** (8 no total), cada um com estilo, atributos e IA próprios:

| Lutador | País | Estilo | Destaque |
| --- | --- | --- | --- |
| Rodrigo "Marreta" Bastos | BRA | Slugger | Maior força, swing devastador, lento |
| Kenji "Raio" Tanaka | JPN | Contra-golpeador | O mais rápido, queixo frágil |
| Viktor "Muralha" Nowak | POL | Jab longo | Maior alcance, postura ereta |
| Dante "Sombra" Reyes | MEX | Corpo a corpo | Trabalha a linha de cintura, fôlego infinito |
| Kwame "Leão" Mensah | GHA | Canhoto completo | Base invertida (o rig espelha o esqueleto) |
| Marcus "Gelo" Cole | EUA | Técnico defensivo | Mão da frente baixa, defesa 96 |

- A tela de seleção tem uma **plataforma giratória**: o rig gira 360° e os sprites usam os 8 frames de rotação que antes só ficavam na galeria.

### Bloco 3 · h8–12 · Golpes com peso ✅
- Golpes do rig como **trajetórias de Bézier da luva no espaço**:
  - jab e direto retos;
  - hook em arco lateral, com o cotovelo alto;
  - swing (overhand) carregado por cima e por trás;
  - uppercut com afundamento do corpo antes de subir.
- Todo golpe tem **antecipação** (o quadril carrega para o lado oposto), **giro de quadril e ombro**, **transferência de peso** (o calcanhar de trás sobe) e **follow-through**.
- A luva mira a cabeça real do adversário. Se ele esquivar, o soco passa no vazio.
- Os sprites ganharam **deformação por faixas** (16 fatias): inclinação do tronco que cresce com a altura, giro dos ombros e cabeça que chicoteia no impacto. Isso dá movimento entre os 12 frames.
- **Rastro do golpe** desenhado pela trajetória real da luva: dourado nos golpes de força, azulado nos retos.
- **Hit-stop** de 35 a 180 ms, faísca em estrela, anel de choque e gotas de suor na direção do golpe.
- Flash branco no lutador atingido.

### Bloco 4 · h12–16 · Quedas, árbitro e contagem ✅
- A queda tem três fases: **joelhos cedem → corpo tomba para trás → quica no tablado e levanta poeira**. A câmera entra em câmera lenta (30%), aproxima e aplica letterbox de cinema.
- **Árbitro** (rig com camisa, gravata-borboleta e calça) entra no ringue, conta de 1 a 10 com o braço e fala a contagem em pt-BR pela síntese de voz.
- O atacante vai para o canto neutro durante a contagem.
- O jogador levanta **apertando os golpes sem parar**, com uma barra na tela. A CPU levanta numa contagem que depende de dano acumulado, queixo e número de quedas.
- Levantar tem animação própria. O árbitro diz "Box!" e sai.
- Na vitória o lutador ergue os braços; nos sprites, entra o frame frontal.

### Bloco 5 · h16–20 · Regras de boxe ✅
- 1, 3 ou 5 rounds de 45, 60 ou 90 s. **Três juízes** pontuam cada round no sistema de 10 pontos. Quem cai perde um ponto, e cada juiz tem um viés próprio.
- **Três quedas no round = TKO**. Ao fim, decisão unânime, dividida ou majoritária, ou empate.
- O **dano acumulado** (faixa listrada na barra) limita quanto da vida volta no intervalo. A barra branca mostra o dano recente.
- Tela de intervalo com os cartões dos juízes e as estatísticas, avançando sozinha em 8 s. A tela final mostra método, round, tempo, cartões e 8 estatísticas comparadas.

### Bloco 6 · h20–24 · Câmera e luz de transmissão ✅
- A **câmera** segue os lutadores, faz zoom pela distância entre eles, dá um tranco curto nos golpes fortes e fecha no lutador caído e no vencedor.
- **Paralaxe**: plateia a 55% e tablado a 100%.
- Uma **corda da frente desfocada** dá profundidade de campo.
- O **compositor de iluminação** é o mesmo para sprite e rig:
  - gradação vertical (luz quente em cima, azul na base);
  - *rim light* azulado vindo dos refletores;
  - **sombra projetada** da silhueta no tablado.
- Cena da arena: fachos de luz em movimento, poça de luz sob os lutadores, flashes de fotógrafos (mais intensos em golpe forte e knockdown) e vinheta.

### Bloco 7 · h24–28 · IA com estilo e balanceamento ✅ (1ª passada)
- A IA lê o golpe do adversário e escolhe a defesa certa:
  - pêndulo contra uppercut;
  - esquiva baixa contra hook e swing;
  - recuo contra golpe no corpo.
- **Aprende** os golpes que o jogador mais usa e às vezes tenta o bloqueio perfeito.
- Mantém a distância preferida do estilo e pune quem fica atordoado.
- Encadeia 12 combos ponderados pelos golpes favoritos e administra o fôlego, recuando e fechando a guarda quando cansa.
- **Balanceamento por simulação**: 8 lutas CPU × CPU de 3 rounds no modo Normal. Resultado da 3ª passada:

| Luta | Resultado | Knockdowns | Precisão |
| --- | --- | --- | --- |
| Tyson × Holyfield | Decisão majoritária | 1–1 | 39% / 38% |
| Holyfield × Nowak | TKO no R3 | 1–5 | 42% / 54% |
| Bastos × Cole | TKO no R3 | 0–4 | 29% / 52% |
| Tanaka × Bastos | TKO no R3 | 4–0 | 52% / 34% |
| Nowak × Reyes | Decisão unânime | 2–1 | 50% / 44% |
| Reyes × Tyson | Decisão unânime | 2–1 | 41% / 34% |
| Mensah × Tanaka | TKO no R3 | 4–3 | 47% / 42% |
| Cole × Mensah | Decisão unânime | 2–1 | 43% / 38% |

- ⬜ Falta calibrar o Fácil e o Difícil contra um humano: precisão de 15% para o jogador no Difícil e de 60% no Fácil.

### Bloco 8 · h28–32 · Áudio de arena 🔶
- ✅ Já entregue:
  - compressor no master;
  - plateia em duas camadas (murmúrio e rugido) que cresce com a "empolgação";
  - golpes diferentes para jab, golpe forte, corpo e bloqueio, mais o som do bloqueio perfeito;
  - chiado de passo no tablado, baque da queda;
  - sino de 1, 3 e 5 toques;
  - contagem e anúncio do round falados.
- ⬜ A fazer:
  - trilha de entrada curta em loop, gerada por síntese;
  - "ooh" da plateia nos quase-nocautes;
  - locutor na apresentação ("No corner azul…"), via voz sintetizada ou áudio gravado;
  - mixagem por distância da câmera.

### Bloco 9 · h32–36 · Modo carreira ⬜
- Escada de 7 lutas contra o elenco em ordem de dificuldade, com cinturão animado no fim.
- Cartel V-D-E salvo no navegador.
- Entre as lutas, o jogador distribui 3 pontos de treino entre força, velocidade, fôlego e queixo.
- Cutscene curta de entrada: o lutador caminha de roupão até o ringue, com o nome anunciado.

### Bloco 10 · h36–40 · Dois jogadores e treino 🔶
- ✅ Já entregue: gamepad para o jogador 1, com analógico, d-pad, golpes, guarda, mão oposta e pausa.
- ⬜ 2 jogadores no mesmo teclado (J/L/I/K + U/O/7/8/9) e 2 gamepads.
- ⬜ Modo treino:
  - saco de pancada e sparring passivo;
  - exibição dos frames de cada golpe (início, ativo e recuperação), dano e alcance;
  - lista de combos com desafio.

### Bloco 11 · h40–44 · Replay do nocaute ⬜
- Buffer circular com os estados dos últimos 4 s.
- Replay automático do golpe decisivo em câmera lenta, com dois ângulos: lateral fechado e vista invertida.
- Foto final do vencedor com moldura e botão de baixar PNG.

### Bloco 12 · h44–48 · Polimento e publicação 🔶
- ✅ Já entregue:
  - layout para celular, com arena mais alta nos menus e botões de toque;
  - tela cheia;
  - pausa com Esc ou P;
  - configurações salvas;
  - respeito a `prefers-reduced-motion`, que remove o tremor de tela;
  - QA automatizado;
  - ~1 ms por quadro (atualização + desenho) no Chrome headless.
- ⬜ A fazer:
  - inchaço e corte progressivos no rosto do rig (o campo `hurt` já existe e escurece o olho);
  - cotovelada leve de clinch e o árbitro separando os lutadores;
  - legendas e textos ARIA para os eventos da luta;
  - orçamento de desempenho em celular de entrada (meta de 60 fps num Moto G);
  - link no portfólio.

---

## 3. Backlog de ideias para o nível "hiper profissional"

1. **Personalização**:
   - um criador de boxeador usando os parâmetros do rig (altura, massa, alcance, pele, cabelo, barba, cores de calção, luvas e botas, base);
   - código curto para compartilhar o boxeador.
2. **Clinch**: quando os dois ficam colados por muito tempo, eles se abraçam, o árbitro separa e o fôlego se recupera.
3. **Golpes especiais por estilo**: o peekaboo do Tyson, o "bolo punch" do Bastos e o jab duplo do Nowak, com barra de momento.
4. **Corner entre rounds**: um minigame de 5 s em que o cutman reduz o inchaço e o treinador dá uma dica tática gerada pelas estatísticas do round ("ele baixa a mão depois do jab").
5. **Placar de transmissão**: gráfico de golpes por round e mapa de calor de onde os golpes acertaram (cabeça e corpo).
6. **Física de corda**: o lutador empurrado contra as cordas faz a corda ceder e quicar (mola), e o canto prende quem recua.
7. **Clima de arena**: luz de plateia que pulsa, bandeiras dos países na arquibancada e anunciador de anel.
8. **Sprites novos para o rig**: renderizar o rig em folhas de sprite pintadas, com pós-processamento de pintura e contorno, para unificar ainda mais o estilo com os sprites originais.

---

## 4. Registro de execução

| Data | Bloco | Entrega | QA |
| --- | --- | --- | --- |
| 25/11/2026 | 1–7, 8🔶, 10🔶, 12🔶 | v3 completa: `ring_rivals.html` + `assets/ring-rivals/` (rig.js, game.js, sprites.js, img/) + scripts de extração e QA | Cenários menu, fight, rigs, full, human, balance, mobile e perf: zero erro de JS. Balanceamento de 8 lutas registrado no Bloco 7 |

**Arquivos**
- `ring_rivals.html`: página, HUD, menus e controles de toque.
- `assets/ring-rivals/game.js`: motor (combate, regras, IA, câmera, compositor de luz, áudio, entrada e ganchos de teste `window.__rr`).
- `assets/ring-rivals/rig.js`: boxeador 3D procedural (esqueleto, IK, poses e desenho).
- `assets/ring-rivals/sprites.js` e `img/`: frames originais, com metadados e posição das luvas (gerados).
- `scripts/ring_rivals/extrair_assets.py`: extrai os assets do HTML original.
- `scripts/ring_rivals/qa.py`: QA em Chrome headless.

**Como testar**
```
python -P scripts/ring_rivals/extrair_assets.py <Ring_Rivals_v2.html>   # só se os sprites mudarem
python scripts/ring_rivals/qa.py <pasta_saida> menu fight rigs human balance mobile perf
```
