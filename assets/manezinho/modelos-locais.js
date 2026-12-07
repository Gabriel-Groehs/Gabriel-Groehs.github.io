/* Modelos locais CC0 carregados sob demanda. Os arquivos de dados também funcionam com file://. */
window.MTALocalModels = (() => {
  "use strict";
  const requests = new Map(), sources = new Map();
  let loader, decode;

  function define(name, payload) {
    sources.set(name, payload);
  }

  async function loadPayload(name) {
    if (!sources.has(name)) {
      await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        const revised=new Set(["exp-police-helicopter","exp-cyberpunk-sports-car","exp-electric-pickup-truck",
          "exp-futuristic-electric-pickup","exp-electric-convertible","exp-armored-black-suv","exp-gt-race-car"]);
        const revision=revised.has(name)?"?v=2":"";
        script.src = "assets/manezinho/modelos-extras/" + name + "-v1.js" + revision;
        script.onload = () => { script.remove(); resolve(); };
        script.onerror = () => { script.remove(); reject(new Error("Arquivo de modelo indisponível")); };
        document.head.append(script);
      });
    }
    const payload = sources.get(name);
    sources.delete(name);
    if (!payload) throw new Error("Arquivo de modelo vazio");
    if (typeof payload === "string") return (await loader.parseAsync(decode(payload).buffer, "")).scene;
    return Promise.all(payload.map(async source => (await loader.parseAsync(decode(source).buffer, "")).scene));
  }

  function load(name) {
    if (!loader) return Promise.resolve(null);
    if (!requests.has(name)) requests.set(name, loadPayload(name).catch(error => {
      console.warn("Modelo local indisponível:", name, error.message);
      return null;
    }));
    return requests.get(name);
  }

  return Object.freeze({
    define, load,
    configure(glbLoader, decodeBytes) { loader = glbLoader; decode = decodeBytes; },
  });
})();
