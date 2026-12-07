(() => {
  "use strict";

  const { labs, modules, topics, pt } = window.JornadaConteudo;
  const find = id => document.getElementById(id);
  const dom = Object.fromEntries([
    "expedicoes", "contagem", "progresso", "modulo-lab", "titulo-lab", "descricao-lab", "leitura",
    "dica", "fluxo", "diagrama", "etapa-atual", "etapa-voltar", "etapa-avancar", "formula", "nota-etapa", "reproduzir", "titulo-grafico", "metrica", "grafico",
    "legenda", "rotulo-parametro", "valor-parametro", "parametro", "leitura-grafico", "pergunta",
    "alternativas", "feedback", "anterior", "proxima", "grade-modulos", "laboratorio", "comecar"
  ].map(id => [id, find(id)]));
  const storeKey = "jornada-modelagem-concluidas-v1";
  const guide = id => "guia_estatistica_econometria.html#/cap/" + id;
  const route = lab => "#laboratorio/" + lab.ref;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const completed = new Set();
  const parameters = new Map();
  let current = 0;
  let stage = 0;
  let playback = 0;
  let plotMarks = [];
  let diagram;

  try {
    const saved = JSON.parse(localStorage.getItem(storeKey) || "[]");
    if (Array.isArray(saved)) {
      labs.forEach(({ ref }) => { if (saved.includes(ref)) completed.add(ref); });
    }
  } catch {
    // A sessão continua funcionando quando o armazenamento do navegador está indisponível.
  }

  function create(tag, text, cls) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }

  function renderMap() {
    return labs.map(lab => {
      const li = create("li");
      const link = create("a");
      link.href = route(lab);
      const icon = create("span", null, "simbolo");
      icon.append(create("span", lab.icon));
      icon.firstChild.setAttribute("aria-hidden", "true");
      const status = create("small");
      icon.append(status);
      link.append(icon, create("strong", lab.title), create("span", lab.short, "assunto"));
      li.append(link);
      dom.expedicoes.append(li);
      return { link, status };
    });
  }

  function updateMap() {
    cards.forEach(({ link, status }, i) => {
      if (current === i) link.setAttribute("aria-current", "step");
      else link.removeAttribute("aria-current");
      status.textContent = completed.has(labs[i].ref) ? "Concluída" : "";
    });
    dom.progresso.value = completed.size;
    dom.contagem.value = completed.size + " / " + labs.length;
    const next = labs.find(lab => !completed.has(lab.ref));
    dom.comecar.href = route(next || labs[0]);
    dom.comecar.firstChild.nodeValue = completed.size > 0 && next ? "Continuar a jornada " : "Começar a jornada ";
  }

  function renderGrade() {
    modules.forEach((label, i) => {
      const panel = create("details");
      const list = create("ul");
      topics.filter(topic => topic[1] === i + 1).forEach(([id, , title, subtitle]) => {
        const item = create("li");
        const link = create("a");
        link.href = guide(id);
        link.append(create("strong", title), create("small", subtitle));
        item.append(link);
        list.append(item);
      });
      panel.append(create("summary", (i + 1) + ". " + label), list);
      dom["grade-modulos"].append(panel);
    });
  }

  function stopPlayback() {
    clearTimeout(playback);
    playback = 0;
    dom.reproduzir.textContent = "Reproduzir etapas";
    dom.reproduzir.setAttribute("aria-pressed", "false");
  }

  function setStage(index, animate = true) {
    stage = index;
    const lab = labs[current];
    dom.laboratorio.dataset.fase = index;
    dom["etapa-atual"].value = "Etapa " + (index + 1) + " de " + lab.steps.length;
    dom["etapa-voltar"].disabled = index === 0;
    dom["etapa-avancar"].disabled = index === lab.steps.length - 1;
    dom.dica.textContent = diagram.setStage(index, animate && !reduced.matches);
    window.JornadaIris?.setStage(index);
    Array.from(dom.fluxo.children).forEach((item, i) => {
      item.firstChild.setAttribute("aria-pressed", String(i === index));
      item.classList.toggle("acessa", i === index && i > 0);
    });
    Array.from(dom.formula.children).forEach((item, i) => {
      item.classList.toggle("ativa", i === index);
    });
    dom["nota-etapa"].textContent = lab.steps[index][2];
    applyPlotStage(animate);
  }

  function renderSteps(lab) {
    dom.fluxo.replaceChildren();
    dom.formula.replaceChildren();
    lab.steps.forEach(([label, expression], i) => {
      const item = create("li");
      const button = create("button");
      button.type = "button";
      const number = create("span", String(i + 1).padStart(2, "0"));
      number.setAttribute("aria-hidden", "true");
      button.append(number, document.createTextNode(label));
      button.addEventListener("click", () => {
        stopPlayback();
        setStage(i);
      });
      item.append(button);
      dom.fluxo.append(item);
      dom.formula.append(create("p", expression));
    });
  }

  const svgNS = "http://www.w3.org/2000/svg";
  function svg(tag, attrs, content) {
    const node = document.createElementNS(svgNS, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    if (content != null) node.textContent = content;
    return node;
  }

  function ticks(lo, hi, segments) {
    return Array.from({ length: segments + 1 }, (_, i) => lo + (hi - lo) * i / segments);
  }

  function tickText(value) {
    return pt(value, Number.isInteger(value) ? 0 : 1);
  }

  function graph(lab, series, labels) {
    const [title, xTitle, yTitle, [xmin, xmax], [ymin, ymax]] = lab.chart;
    const left = 63, right = 506, top = 29, bottom = 219;
    const x = value => left + (right - left) * (value - xmin) / (xmax - xmin);
    const y = value => bottom - (bottom - top) * (value - ymin) / (ymax - ymin);
    const fig = svg("svg", { viewBox: "0 0 530 272", role: "img", "aria-label": title + ". " + xTitle + " no eixo horizontal. " + yTitle + " no eixo vertical." });
    const clip = svg("clipPath", { id: "recorte-grafico" });
    clip.append(svg("rect", { x: left - 6, y: top - 6, width: right - left + 12, height: bottom - top + 12 }));
    fig.append(clip);
    const xTicks = ticks(xmin, xmax, labels ? 1 : 4);
    xTicks.forEach((value, i) => {
      const u = x(value);
      fig.append(svg("line", { x1: u, x2: u, y1: top, y2: bottom, class: "grade-grafico" }));
      fig.append(svg("text", { x: u, y: bottom + 18, "text-anchor": "middle" }, labels ? labels[i] : tickText(value)));
    });
    ticks(ymin, ymax, 4).forEach(value => {
      const v = y(value);
      fig.append(svg("line", { x1: left, x2: right, y1: v, y2: v, class: "grade-grafico" }));
      fig.append(svg("text", { x: left - 9, y: v + 4, "text-anchor": "end" }, tickText(value)));
    });
    fig.append(svg("text", { x: (left + right) / 2, y: 258, "text-anchor": "middle", class: "eixo" }, xTitle));
    fig.append(svg("text", { x: left, y: 17, class: "eixo" }, yTitle));
    const group = svg("g", { "clip-path": "url(#recorte-grafico)" });
    plotMarks = series.map(({ p, step, color = "agua", marks, dash }) => {
      const layer = svg("g", { class: "destacavel " + color });
      let path = null;
      if (marks) {
        p.forEach(([a, b]) => layer.append(svg("circle", { cx: x(a), cy: y(b), r: 5, class: "marca-ponto" })));
      } else {
        const d = p.map(([a, b], i) => (i ? "L" : "M") + x(a).toFixed(2) + "," + y(b).toFixed(2)).join(" ");
        path = svg("path", { d, pathLength: 1, class: "serie" });
        if (dash) path.setAttribute("stroke-dasharray", "5 4");
        if (dash) path.removeAttribute("pathLength");
        layer.append(path);
      }
      group.append(layer);
      return { layer, path: dash ? null : path, step };
    });
    fig.append(group);
    dom.grafico.replaceChildren(fig);
  }

  function applyPlotStage(animate) {
    plotMarks.forEach(({ layer, path, step }) => {
      layer.style.opacity = step > stage ? ".28" : "1";
      if (!path) return;
      path.classList.remove("desenhar");
      if (animate && step === stage && !reduced.matches) {
        // A leitura do retângulo reinicia a animação ao voltar à mesma etapa.
        path.getBoundingClientRect();
        path.classList.add("desenhar");
      }
    });
  }

  function updateChart(animate = false) {
    const lab = labs[current];
    const value = Number(dom.parametro.value);
    const { series, metric, reading, trace, ticks: labels } = lab.sim(value);
    const formatted = lab.slider[5](value);
    dom["valor-parametro"].value = formatted;
    dom.parametro.setAttribute("aria-valuetext", formatted);
    diagram.setValues(formatted, trace);
    dom.metrica.value = metric;
    dom["leitura-grafico"].textContent = reading;
    graph(lab, series, labels);
    applyPlotStage(animate);
  }

  function renderQuiz(lab) {
    const [question, options, correct, explanation] = lab.quiz;
    dom.pergunta.textContent = question;
    dom.alternativas.replaceChildren();
    dom.feedback.className = "feedback";
    dom.feedback.textContent = completed.has(lab.ref) ? "Expedição concluída. Você pode refazer o desafio." : "";
    options.forEach((option, i) => {
      const button = create("button", option);
      button.type = "button";
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => {
        Array.from(dom.alternativas.children).forEach(child => child.setAttribute("aria-pressed", String(child === button)));
        const right = i === correct;
        dom.feedback.className = "feedback " + (right ? "correto" : "incorreto");
        dom.feedback.textContent = right ? "Expedição concluída. " + explanation : "Tente novamente. Revise as etapas com Íris.";
        if (right) {
          completed.add(lab.ref);
          try { localStorage.setItem(storeKey, JSON.stringify([...completed])); } catch { /* Progresso da sessão preservado. */ }
          updateMap();
        }
      });
      dom.alternativas.append(button);
    });
  }

  function renderLab(index) {
    stopPlayback();
    current = index;
    stage = 0;
    plotMarks = [];
    const lab = labs[index];
    dom["modulo-lab"].textContent = lab.short;
    dom["titulo-lab"].textContent = lab.title;
    dom["descricao-lab"].textContent = lab.intro;
    dom.leitura.href = guide(lab.ref);
    dom["titulo-grafico"].textContent = lab.chart[0];
    dom.legenda.textContent = lab.chart[5];
    const [label, min, max, step, value] = lab.slider;
    dom["rotulo-parametro"].textContent = label;
    Object.assign(dom.parametro, { min, max, step, value: parameters.get(lab.ref) ?? value });
    renderSteps(lab);
    diagram = window.JornadaDiagramas.render(dom.diagrama, lab.ref);
    setStage(0);
    updateChart(true);
    renderQuiz(lab);
    dom.anterior.disabled = index === 0;
    dom.proxima.disabled = index === labs.length - 1;
    updateMap();
  }

  function selectFromHash(scroll, initial = false) {
    const ref = location.hash.match(/^#laboratorio\/([a-z0-9]+)$/)?.[1];
    if (!ref) return false;
    const index = labs.findIndex(lab => lab.ref === ref);
    if (index === -1) return false;
    if (current !== index || !dom.fluxo.children.length) renderLab(index);
    if (scroll) {
      if (!initial) dom["titulo-lab"].focus({ preventScroll: true });
      dom.laboratorio.scrollIntoView({ block: "start", behavior: initial ? "instant" : "auto" });
    }
    return true;
  }

  function navigate(index) {
    const ref = route(labs[index]);
    if (location.hash === ref) selectFromHash(true);
    else location.hash = ref;
  }

  function follow(event, index) {
    if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(index);
  }

  const cards = renderMap();
  cards.forEach(({ link }, index) => link.addEventListener("click", event => follow(event, index)));
  dom.comecar.addEventListener("click", event => {
    const index = labs.findIndex(lab => !completed.has(lab.ref));
    follow(event, Math.max(0, index));
  });
  dom["titulo-lab"].tabIndex = -1;
  renderGrade();
  if (!selectFromHash(true, true)) renderLab(0);
  window.addEventListener("hashchange", () => selectFromHash(true));
  dom.parametro.addEventListener("input", () => {
    parameters.set(labs[current].ref, Number(dom.parametro.value));
    updateChart();
  });
  dom.anterior.addEventListener("click", () => navigate(current - 1));
  dom.proxima.addEventListener("click", () => navigate(current + 1));
  dom["etapa-voltar"].addEventListener("click", () => {
    stopPlayback();
    setStage(stage - 1);
  });
  dom["etapa-avancar"].addEventListener("click", () => {
    stopPlayback();
    setStage(stage + 1);
  });
  dom.reproduzir.addEventListener("click", () => {
    if (playback) {
      stopPlayback();
      return;
    }
    dom.reproduzir.textContent = "Pausar";
    dom.reproduzir.setAttribute("aria-pressed", "true");
    setStage(0);
    function next() {
      setStage(stage + 1);
      if (stage === labs[current].steps.length - 1) stopPlayback();
      else playback = setTimeout(next, 1600);
    }
    playback = setTimeout(next, 1600);
  });
})();
