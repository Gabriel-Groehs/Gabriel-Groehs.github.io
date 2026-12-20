/* Aposentados do Manezinho TA (lista enviada em 19/12/2026).
   Quem sai do jogo não aparece mais: no momento de criar um veículo, a chave aposentada
   vira um substituto leve. Os modelos 3D aposentados ficam em assets/manezinho/aposentados/.
   Para trazer alguém de volta: tirar a chave daqui e seguir o README da pasta. */
window.MTAAposentados = (() => {
  "use strict";
  const off = new URLSearchParams(location.search).get("aposentados") === "0";
  // veículo aposentado -> substituto que continua no jogo
  const swaps = {
    garoupa: "blue-sedan-car",
    cruze: "brown-sedan-car",
    camaro_z28: "camaro_ss",
    huracan: "vinish_supercar",
    viatura_classica: "viatura",
    anchova: "jdm-tuner-sports-car",
    bernuncia: "berbigao",
    caminhao: "army-cargo-truck",
    golfinho: "1990s-pop-up-headlight-car",
    jipe: "military-utility-truck",
    marlim: "all-terrain-station-wagon",
    moreia: "camaro_ss",
    tubarao: "muscle_coupe",
    harley: "chopper-motorcycle",
    boeing_737: "airliner",
    jumbo_ilha: "airliner",
    // Biguá e Gaivota ficaram "quadradas" sem a scooter e a moto Tevy: dão lugar às motos da expansão.
    bigua: "cafe-racer-motorcycle",
    gaivota: "chopper-motorcycle",
  };
  // modelos 3D que saíram do pacote (frota-modelos.js e modelos-extras)
  const models = new Set(["family-sedan", "police-car", "muscle-car", "supercar", "motor-scooter",
    "sport-motorcycle", "exp-police-helicopter"]);
  // itens que não são veículos
  const others = new Set(["caes-geometria"]);
  const stats = { swapped: 0, byKey: {} };
  function swap(key) {
    if (off || !Object.hasOwn(swaps, key)) return key;
    stats.swapped++;
    stats.byKey[key] = (stats.byKey[key] || 0) + 1;
    return swaps[key];
  }
  const has = key => !off && (Object.hasOwn(swaps, key) || models.has(key) || others.has(key));
  return Object.freeze({ active: !off, swaps, models, others, swap, has, stats });
})();
