# Plano de 10 horas do Manezinho GTA

O ciclo prioriza dirigir e explorar Florianópolis com resposta previsível dos controles e transições suaves entre bairros. Os visuais já desenvolvidos são a linha de base para a comparação.

| Janela de trabalho | Entrega | Critério de aceite |
| --- | --- | --- |
| 00h–01h | Registrar a linha de base no Centro, na Beira-Mar e em tela pequena | Repetir os mesmos trajetos e separar inicialização, geração do mundo e renderização |
| 01h–03h | Refinar condução e controles | Confirmar curvas, soltura da direção, frenagem e entrada e saída de motocicleta, usando teclado e controles de toque quando disponíveis |
| 03h–05h | Distribuir a construção do casario e a leitura de modelos ao longo dos quadros | Ver a quadra próxima aparecer cedo, manter a colisão alinhada com a casa pronta e impedir que tráfego distante dispare a leitura de ativos |
| 05h–07h | Conferir mapa, guarda-roupa, clima e retomada do jogo | Recuperar as preferências após recarga, abrir e fechar os menus e dirigir sob chuva |
| 07h–09h | Testar variações de qualidade e transições entre bairros | Verificar desempenho e erros no modo Leve e em qualidade alta, cobrindo cenário, veículos e personagens |
| 09h–10h | Corrigir regressões e consolidar os resultados | Repetir os testes afetados e registrar as verificações que dependerem de celular físico ou GPU real |

As janelas indicam a estimativa de trabalho por etapa.

## Execução local em 4 de dezembro de 2026

As entregas abaixo foram implementadas e verificadas na sessão iniciada às 20h40, no horário de Brasília. As dez horas são o orçamento do plano. A implementação e os testes desta sessão ocuparam cerca de 20 minutos.

| Área | Resultado verificado |
| --- | --- |
| Motocicletas | A Biguá 160 girou menos em velocidade alta e voltou ao centro ao soltar a direção. No temporal, segurou parada com freio e acelerador pressionados. A ré só entrou depois de soltar e reapertar o freio. Entrada e saída da moto testadas. |
| Controles e menus | Tab, setas e Espaço ficaram disponíveis para os controles nativos do menu. O foco voltou ao jogo após fechar os menus. O acesso ao mapa liberou o acelerador e o joystick em uso. Os atalhos de depósito e saída do banco funcionaram. |
| Casario | No primeiro comparativo do Centro, a primeira quadra saiu da 21ª para a 2ª atualização. O maior tempo observado em uma chamada à rotina do mundo baixou de 140,8 para 31,4 ms. Em outro teste, 820 lotes receberam 820 colisores junto com a publicação visual, com até uma quadra publicada por atualização. A composição dos lotes varia entre partidas. |
| Modelos de personagens | Um policial distante permaneceu com o visual básico e sem solicitar o arquivo. A oito metros, o jogo solicitou o arquivo uma vez e instalou o modelo texturizado. |
| Ônibus e retomada | Dois acionamentos seguidos consumiram uma única passagem de R$ 25. Após o ajuste no ponto, o desembarque ocorreu na Lagoa da Conceição e a posição foi salva. A roupa Beira-Mar e o temporal de vento sul voltaram após a recarga. |
| Qualidade gráfica | Centro, Beira-Mar Norte e Lagoa da Conceição renderizaram no Chrome em Leve e Lindão durante o temporal, sem falhas nos diagnósticos do jogo. Na tela emulada de 390 × 690, o ponto morto do joystick ignorou um pequeno desvio e respondeu a um movimento intencional. Mapas e pausa ficaram acessíveis. |

Os tempos acima medem a rotina do mundo no Chrome de teste. A medição de FPS em GPU real e o teste em celular físico seguem pendentes.

### Retomada do teste de troca de bairro

A fila do casario agora recalcula a prioridade quando o jogador se desloca cerca de 96 m. Cada quadra aguarda as vias que podem alimentá-la, e a quadra pronta mais próxima é publicada primeiro.

No trajeto do Centro de Florianópolis para o Centro Histórico de São José, a versão inicial passou 50 atualizações sem publicar uma quadra a menos de 150 m do destino. Com a fila atualizada, a primeira quadra chegou na 5ª atualização em Lindão e na 7ª em Leve. Foram publicados 827 lotes em Lindão e 776 em Leve, todos com os colisores correspondentes e com até uma quadra publicada por atualização. Os dois testes terminaram sem falhas registradas pelo jogo.

Na amostra em Lindão, a maior chamada à rotina completa do mundo passou de 65,9 para 85,3 ms. Esse dado inclui a inicialização de outros sistemas do mundo. A validação da retomada mediu a ordem de publicação por bairro.

### Revisão visual dos esportivos

As prévias de dianteira e traseira mostraram que Aventador, Huracán e Ferrari 488 compartilhavam a mesma malha de carroceria e a mesma asa. Cada um recebeu proporções próprias, entradas de ar, faróis moldados ao capô e lanternas diferentes. Os detalhes em plástico usam um material com menos brilho para preservar a leitura sob luz forte.

O Chrome confirmou entrada, aceleração, curva, frenagem e saída dos três carros em Leve e Lindão. Os diagnósticos de ativos ficaram sem falhas e os modelos do Camaro SS, Cruze LTZ e Ferrari 458 continuaram disponíveis. A nova montagem visível de cada esportivo tem cerca de 8,5 a 8,7 mil triângulos. A malha original compartilhada tinha cerca de 12 mil antes da redução por distância.

### Revisão do 911 GT3, 911 Touring e 718 Cayman

O GT3 recebeu uma asa elevada com suportes próprios e o Touring ganhou uma grelha traseira baixa. O Cayman recebeu um perfil mais compacto, entradas laterais e lanternas separadas. Os três passaram a ter capô esculpido, faróis em camadas, cabine curva e rodas com pneus arredondados e raios mais finos.

O jogo usa cerca de 11,5 a 11,8 mil triângulos por Porsche próximo, 7,7 a 7,9 mil na distância intermediária e 6,4 mil na distante. O Chrome confirmou que o carro dirigido conserva o detalhe próximo e que as lanternas reagem ao freio. Entrada, aceleração, curva, frenagem e saída passaram em Lindão e em Leve, incluindo toque em tela emulada de 390 × 690.

Referências de desenho consultadas no material oficial da Porsche. [911 GT3 e Touring](https://newsroom.porsche.com/en_US/2024/products/porsche-the-2025-911-gt3-double-premiere-37598.html) · [Catálogo 718](https://files.porsche.com/filestore/download/multimedia/en/model-series-718-models-downloads-catalogue/default/bcee981f-386e-11eb-80d0-005056bbdc38/718-models-catalogue.pdf#page=19)

### Tráfego dos favoritos e novas pinturas

Os 26 modelos da lista somam 365 partes no sorteio de tráfego comum. Os demais modelos das duas listas de trânsito dividem uma parte. A verificação em 36.600 amostras de cada lista confirmou os pesos indicados. Em ruas estreitas, a seleção retira a opção do ônibus e mantém a proporção dos demais veículos elegíveis.

O Cruze LTZ 2014 recebeu dez pinturas com faixas contrastantes. A Ferrari 458 recebeu doze. As duas paletas aparecem no tráfego e nas vagas existentes. A verificação confirmou cada pintura na carroceria próxima e na malha intermediária. O Huracán voltou a usar a carroceria da versão pública. O Aventador e a Ferrari 488 seguem com os desenhos revisados.

O 911 GT3 ganhou para-lamas dianteiros mais altos, faróis em relevo e difusor com aletas. O Skyline ganhou frente com detalhes do R34, lanternas circulares em camadas, rodas de seis raios e aerofólio próprio. Os dois usam malhas simplificadas à distância. [Referência oficial Nissan](https://www.nissan-global.com/EN/HERITAGE_COLLECTION/280_skyline_gt-r_v-spec_ii.html) · [Referência oficial Porsche](https://pnr-prd2-pub2.newsroom.porsche.com/en/press-kits/911-GT3/Aerodynamics-and-design.html)

No Chrome, o GT3, o Skyline e o Huracán passaram pelos testes de entrada, aceleração, curva, frenagem e saída em Lindão e em Leve com toque emulado. O tráfego foi exercitado no Centro, na Beira-Mar Norte e na Lagoa, sem falhas nos diagnósticos do jogo.

### Koenigsegg Regera

A versão local ganhou um Regera com carroceria original, seis cores, vaga no Centro e uma participação no grupo raro do tráfego premium. A carroceria foi modelada a partir das fotos e dimensões oficiais. O aerofólio baixa em repouso, sobe com a velocidade e inclina durante a frenagem. [Referências oficiais da Koenigsegg](https://www.koenigsegg.com/model/regera) · [Dimensões e especificações](https://www.koenigsegg.com/technical-specifications-regera)

O teste confirmou entrada pela porta na vaga do Centro, aceleração, curva, frenagem, movimento do aerofólio e saída em Lindão e em Leve com toque emulado. A montagem visível do carro sem ocupante tem 11.850 triângulos de perto, 7.971 na faixa intermediária e 6.686 à distância. O grupo de veículos raros continua valendo uma parte no sorteio total de 366.

### Modern Muscle Car, Muscle Coupe e Grand Tourer

Os três modelos aprovados entraram no tráfego com peso 60 cada. O peso total agora é 546 nas vias que aceitam ônibus. Os pesos anteriores foram conferidos no sorteio real e o grupo dos demais continua somando 1. Os três carros também ficam estacionados no Centro, depois do Regera.

O Modern Muscle Car da Mint recebeu rodas articuladas. Muscle Coupe e Grand Tourer conservaram os próprios pivôs e tiveram os materiais agrupados, com a cor das texturas recuperada. Os ativos finais têm 13, 21 e 20 partes de malha, respectivamente, e os créditos aparecem no menu. A condução, a frenagem, o giro das rodas e o embarque foram verificados em Lindão e em Leve com toque emulado.
