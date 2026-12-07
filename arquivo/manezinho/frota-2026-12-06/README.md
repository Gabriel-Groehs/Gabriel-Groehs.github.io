# Frota arquivada em 6 de dezembro de 2026

Estes 21 veículos saíram da frota ativa após a seleção no catálogo. Os números correspondem às pranchas usadas na seleção.

| Nº | Modelo | Chave |
|---:|---|---|
| 13 | Chevrolet Camaro ZL1 · V8 | `camaro_zl1` |
| 14 | Ford Mustang GT · V8 | `mustang_gt` |
| 15 | Ford Mustang Mach 1 · pista | `mustang_mach` |
| 16 | Ford Mustang Shelby GT500 · V8 | `mustang_shelby` |
| 18 | Ford F-150 Raptor R · off-road elevado | `f150_monster` |
| 19 | Ford Ranger Raptor · 4×4 | `ranger_raptor` |
| 20 | Ford Ranger Raptor · expedição | `ranger_exped` |
| 21 | Lamborghini Aventador SVJ · V12 | `aventador` |
| 24 | Ferrari 488 · GT | `ferrari` |
| 25 | Koenigsegg Regera · híbrido V8 | `regera` |
| 26 | Porsche 911 GT3 · flat-six | `porsche` |
| 27 | Porsche 718 Cayman · cupê | `porsche_cayman` |
| 28 | Porsche 911 Touring · flat-six | `porsche_touring` |
| 29 | Nissan Skyline GT-R · cupê | `skyline` |
| 30 | Audi RS 5 · cupê | `audi` |
| 31 | BMW M4 · cupê | `bmw` |
| 32 | Mercedes-AMG GT · cupê | `mercedes` |
| 36 | Siri 4x4 | `siri` |
| 40 | Arraia Rossa | `arraia` |
| 41 | Espadarte LP | `espadarte` |
| 42 | Baiacu Turbo | `baiacu` |

## Conteúdo

- `frota-anterior.js` guarda o registro, as paletas, as vagas e a geometria procedural que existiam antes da seleção.
- `referencias-do-mapa.txt` guarda as definições de base e as referências de estacionamento e trânsito vindas do HTML, além do carro anterior da Turma da Tainha.
- `modelos/classic-coupe.glb` e `modelos/rally-car.glb` guardam as malhas exclusivas do Mustang GT e do Baiacu Turbo, transferidas do pacote principal. São modelos da [Tevy](https://tevy.dev/models) sob [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
- As malhas compartilhadas com os carros mantidos continuam em `assets/manezinho/frota-modelos.js` e seus vínculos originais estão em `frota-anterior.js`.

Para restaurar um carro, recupere seu registro, suas referências de aparição e, quando aplicável, a malha no pacote ativo. O baseline publicado também está no commit `4ec292366db92c73ce1e2f12339cfdb305c96f0a`.
