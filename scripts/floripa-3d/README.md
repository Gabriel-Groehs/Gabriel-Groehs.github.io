# Floripa 3D

A maquete abre em [`floripa_3d.html`](../../floripa_3d.html), com os arquivos de `assets/floripa-3d/` na mesma estrutura de pastas. O visualizador funciona localmente e no site, sem chave de API e sem consultar mapas ao abrir a página. Cada região carrega sua própria cartografia quando selecionada.

## Conteúdo

- Açores, Pântano do Sul, Costa de Dentro e arredores.
- Centro, Beira-Mar, centro histórico, cabeceiras e pontes.
- Jurerê, Jurerê Internacional, Praia do Forte, Canasvieiras e arredores.

Os volumes partem de contornos reais. As alturas usam `height` e `building:levels` do OpenStreetMap, a diferença entre MDS e MDT do SIGSC de 2012 ou uma estimativa por área do contorno. O terreno local é triangulado em uma grade de 12 m a partir do MDT e recortado na costa. A geometria das vias acompanha o eixo cadastrado, com larguras, pavimentos e número de faixas informados quando disponíveis. Telhados, fachadas, torres, elementos históricos, mobiliário complementar e vegetação têm aproximações visuais. As árvores são localizadas a partir de indícios de copas no levantamento de 2012, filtrados por contornos e fotografia, e de árvores mapeadas no OSM. A imagem aérea de 2016 é complementada por dados de 2012 onde o mosaico municipal não possui pixels.

## Possível integração ao Manezinho

`malha.js` é a fábrica de geometria. Não depende da interface do visualizador. O único requisito de execução é Three.js r159 ou uma versão compatível exposta em `window.THREE`.

Após carregar `malha.js` e os arquivos `<regiao>.js` e `<regiao>-fotos.js`, a cena pode ser criada assim:

```js
const dados = window.FloripaDados.norte;
const fotos = window.FloripaFotos.norte;
const malha = await window.FloripaMalha.create(dados, fotos, renderer);
scene.add(malha.root);

const altura = malha.ground(x, z);
const via = malha.nearestRoad(x, z, 30);
```

`malha.detail` contém as camadas locais exportáveis (terreno, vias, construção, cobertura do solo e vegetação). `malha.root` contém também o relevo distante e o mar do visualizador. `malha.layers` permite controlar a visibilidade. `malha.roads` contém os eixos densificados e perfis de altura. `malha.dispose()` libera as geometrias, materiais e texturas ao trocar de região.

O sistema de coordenadas é UTM 22S, EPSG:32722. Cada unidade representa um metro, com X para leste, Y para cima e Z para sul. A propriedade `coordinateSystem.originUtm` contém `[easting, northing]` de cada recorte. Para posicionar dois recortes em um sistema de jogo com origem UTM comum `(E0, N0)`, use:

```js
const [easting, northing] = dados.coordinateSystem.originUtm;
malha.root.position.set(easting - E0, 0, N0 - northing);
```

O botão **Exportar GLB** gera um arquivo glTF binário com as malhas locais, os materiais, as texturas (até 4096 px), instâncias e metadados da origem UTM. O botão **Dados JSON** entrega a cartografia utilizada pelo visualizador. A estrutura de dados permite reutilizar também a rede de vias, as elevações e os contornos para colisões e navegação. A integração com a física, colisões, tráfego e mundo do Manezinho fica para uma etapa própria.

## Regerar a cartografia

```powershell
python scripts/floripa-3d/gerar_malhas.py centro sul norte
```

O gerador reutiliza as rotinas geográficas do recorte piloto do Manezinho e requer Python 3.11, NumPy, Shapely 2.1+, pyproj, rasterio e Pillow. Os arquivos de origem são guardados em `%TEMP%/floripa-3d-fontes`. `--photos-only` atualiza as ortofotos e `--details-only` recalcula o terreno de detalhe, o mobiliário e os indícios de árvores a partir do cache. O visualizador e os dados gerados estão incluídos no repositório, portanto não é preciso executar o gerador para abrir a página.

## Fontes

- [OpenStreetMap](https://www.openstreetmap.org/copyright), © OpenStreetMap contributors, ODbL. Eixos viários, contornos de edifícios, elementos do espaço público, uso do solo e referências geográficas.
- [GeoPortal de Florianópolis](https://geoportal.pmf.sc.gov.br/), Prefeitura Municipal de Florianópolis. Cadastro de edificações e ortomosaico RGB de 2016, escala 1:1.000.
- [SIGSC](https://sigsc.sc.gov.br/), Governo de Santa Catarina. MDT e MDS de 2012, ortofoto de 2012 para contexto e preenchimento.
- [Copernicus DEM](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM), elevação do relevo distante.
- Referências arquitetônicas para as aproximações do [Centro histórico](https://strapi.redeplanejamento.pmf.sc.gov.br/uploads/20221028_Caderno_Centro_Leste_4416db4dbe.pdf), [Palácio Cruz e Sousa](https://periodicos.ufsc.br/index.php/ilha/article/download/2175-8034.2018v20n2p27/38403) e [Fortaleza de São José da Ponta Grossa](https://fortalezas.ufsc.br/fortaleza-ponta-grossa/guia-fortaleza-de-sao-jose-da-ponta-grossa/). A [Figueira da Praça XV](https://downloads.editoracientifica.com.br/books/978-65-5360-362-2.pdf#page=91) tem uma reconstrução própria a partir do ponto mapeado no OSM e da sua altura publicada.
- Three.js r159 e GLTFExporter, licença MIT em `assets/floripa-3d/three-LICENSE.txt`.
