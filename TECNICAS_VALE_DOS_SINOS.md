# Vale dos Sinos GTA: as 70 técnicas

Leitura de 28/12/2026, feita no código de `vale_dos_sinos_gta.html`. Referência: `DIRETRIZES_MUNDO_ABERTO.md`, seção 6.

"Já existia" e "Parcial" querem dizer que o trecho está no código e ligado ao jogo; o efeito de cada um não foi medido em separado. Para os itens 03, 06, 13, 45, 52, 55, 69 e outros herdados da Floripa, a base é a leitura registrada em `ADERENCIA_70_TECNICAS_FLORIPA.md`.

| Situação | Técnicas |
|---|---|
| Feito nesta etapa | 5 |
| Já existia | 27 |
| Parcial | 14 |
| Não tem | 19 |
| Não conferido | 5 |

## Lista

| Nº | Técnica | Situação | Observação |
|---|---|---|---|
| 01 | Modelos 3D | Já existia | Carros, pessoas e marcos com modelo próprio; interiores com móveis modelados |
| 02 | Ruído procedural | Parcial | Variação de casas e texturas por sorteio fixo |
| 03 | Normal maps | Já existia | Frota e fachadas |
| 04 | Bump | Parcial | Só em alguns modelos de lojas |
| 05 | Rugosidade | Já existia | Materiais padrão do motor |
| 06 | PBR | Já existia | Rua, fachadas, frota e interiores |
| 07 | Parallax | Não tem | Cara para o ganho; baixa prioridade |
| 08 | Decalques | Parcial | Pintura das ruas; faltam manchas e desgaste |
| 09 | Trim sheets | Parcial | Fachadas reaproveitam faixas do atlas |
| 10 | Atlas de texturas | Já existia | Fachadas e placas |
| 11 | Texturas comprimidas (KTX2) | Não tem | Candidata para poupar memória de vídeo |
| 12 | Compressão de malha | Não conferido | Há simplificador Meshopt; falta confirmar a compressão dos modelos |
| 13 | Quantização | Já existia | Ladrilhos em inteiros |
| 14 | Mipmaps | Já existia | nh-motor.js |
| 15 | Filtro anisotrópico | Já existia | 8x no chão e nas fachadas |
| 16 | Céu HDRI | Parcial | O reflexo vem de um céu gerado |
| 17 | Luzes práticas | Parcial | Janelas acesas à noite; lojas com luz de teto simulada no shader |
| 18 | Sombras suaves | Já existia | PCF suave |
| 19 | Oclusão ambiente | Parcial | Sombra de contato no canto das salas; nada na rua |
| 20 | Reflexo planar | Não tem | Só valeria no piso dos shoppings |
| 21 | Refração da água | Parcial | Cor muda com a profundidade; não há refração de verdade |
| 22 | Subsurface scattering | Não tem | Baixa prioridade |
| 23 | Luz volumétrica | Não tem | Baixa prioridade |
| 24 | SSR | Não tem | Descartada por ora: pesada nesta placa |
| 25 | Iluminação global | Não tem | Depende de luz pré-calculada |
| 26 | Sombras em cascata | Não tem | Há um mapa só, em volta do jogador |
| 27 | Atmosfera | Parcial | Céu, névoa e hora do dia |
| 28 | Light baking | Não tem | Candidata para os interiores |
| 29 | Reflection probes | Parcial | Um reflexo único para o mapa todo |
| 30 | Light probes | Não tem | Depende do item 28 |
| 31 | Partículas | Já existia | Fumaça e faíscas |
| 32 | Distribuição por instâncias | Já existia | Árvores, capim e mobiliário |
| 33 | Profundidade de campo | Não tem | Só faria sentido em modo foto |
| 34 | Motion blur | Não tem | Descartado: atrapalha a direção |
| 35 | Bloom | Já existia | Agora com controle próprio no menu |
| 36 | Color grading | Não tem | Nenhum passo próprio encontrado |
| 37 | TAA | Não tem | Usa o antisserrilhado do WebGL |
| 38 | Upscaling temporal | Não tem | Sem suporte pronto neste motor |
| 39 | Exposição automática | Feito nesta etapa | Muda aos poucos ao entrar e sair de um prédio (vs-portas.js) |
| 40 | Tone mapping | Já existia | No renderizador |
| 41 | Frustum culling | Já existia | Do motor |
| 42 | Occlusion culling | Feito nesta etapa | Carros e pedestres atrás de prédios não são desenhados (vs-oclusao.js); prédio atrás de prédio ainda é |
| 43 | Batching | Já existia | Peças paradas juntas por material |
| 44 | LOD | Já existia | Prédios, casas, pessoas e frota; distância agora ajustável |
| 45 | Impostores | Parcial | A silhueta de carros existe, mas está desligada a seu pedido |
| 46 | Instancing | Já existia | Árvores, capim, postes |
| 47 | HLOD | Parcial | Ladrilho distante simplificado; quarteirões não são juntados |
| 48 | Resolução dinâmica | Já existia | Agora com limite escolhido no menu |
| 49 | GPU culling | Não tem | Exigiria outra API gráfica |
| 50 | Variantes de shader | Feito nesta etapa | Compilação em paralelo; o objeto só aparece quando o shader está pronto (vs-fluidez.js) |
| 51 | Sombra adaptativa | Feito nesta etapa | O controle automático reduz a sombra quando os quadros pesam (vs-graficos.js) |
| 52 | Object pooling | Já existia | Pessoas, partículas e interiores |
| 53 | Tree shaking | Não conferido | Falta medir quanto do arquivo principal não é usado |
| 54 | Streaming do mundo | Já existia | Ladrilhos de 500 m, pedidos 6 s à frente conforme a velocidade |
| 55 | Partição espacial | Já existia | Grades por célula |
| 56 | Lazy loading | Já existia | Agora também os interiores, a 26 m da porta |
| 57 | Web Workers | Já existia | Um worker monta os ladrilhos |
| 58 | Portais e salas | Feito nesta etapa | A porta recorta a fachada e mostra só a sala do outro lado (vs-portas.js) |
| 59 | Carga assíncrona | Já existia | Interiores montados em partes; o pior passo caiu de 180 para 80 ms |
| 60 | Origem flutuante | Não tem | Só se aparecer tremor na borda do mapa |
| 61 | Síntese de áudio | Já existia | Motores, vento e ruído gerados |
| 62 | Geração procedural | Já existia | Casas e fachadas sobre plantas reais |
| 63 | LOD de física | Não conferido | Conferir carros distantes |
| 64 | Passo fixo de física | Não tem | Nenhum acumulador encontrado; o passo acompanha o quadro |
| 65 | LOD de animação | Não conferido | Conferir separado do item 69 |
| 66 | Cinemática inversa | Não tem | Nenhum ajuste do pé ao chão encontrado |
| 67 | Transição de animação | Não conferido | Poses por código; falta conferir as trocas |
| 68 | NavMesh | Parcial | Pedestres seguem calçadas; dentro das lojas ficam em pontos fixos |
| 69 | LOD de IA | Já existia | Pedestre distante atualiza menos vezes |
| 70 | Áudio espacial e oclusão | Parcial | O som da rua abafa dentro dos prédios; ainda não há posição em 3D |

## Medições de 28/12/2026

RTX 3050 Laptop, 1280 x 720, perfil alto, ordem alternada. A máquina tinha outros programas abertos, então valem as comparações, não os números absolutos.

| Situação | Antes | Depois |
|---|---|---|
| Dirigindo, sem os módulos novos e com eles | 27,8 e 33,9 fps | 42,4 fps (uma rodada) |
| Dirigindo, só a última correção de shaders | 16,8 e 16,8 fps; p99 903 e 1.432 ms | 31,1 e 32,5 fps; p99 261 e 260 ms |
| Desenhos por quadro, parado (oclusão) | 1.230 | 438 |
| Desenhos por quadro, dirigindo (oclusão) | 1.120 | 392 |
| Pior passo ao montar um interior | 180 ms | 80 ms |

Limite conhecido: ainda aparecem quadros isolados de 0,3 a 1,5 s, em momentos que mudam a cada rodada. Neles o jogo e a thread principal da placa ficam parados. Com o jogo aberto a RAM livre caiu a cerca de 230 MB, e um desses quadros coincidiu com um pico de leitura do disco; a causa provável é falta de memória, ainda não provada.

## Interiores são aproximações

Fachada, posição e contorno vêm do mapa e de fotos. O que há dentro de lojas, bancos, igrejas, hospitais e shoppings foi inventado de forma plausível: não é a planta real desses lugares.

## Próximas melhorias, em ordem

1. Juntar as peças dos carros e reduzir desenhos por quadro: o gargalo hoje é a CPU.
2. Passo fixo de física (64), para a direção não depender dos quadros por segundo.
3. Escadas rolantes, elevadores e pessoas circulando nos shoppings.
4. Som com posição em 3D (70).
5. Sombras em cascata (26) e luz pré-calculada nos interiores (28).
6. Texturas comprimidas (11).
