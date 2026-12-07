(() => {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";
  const icons = {
    entrada: "M4 8h8m-4-4 4 4-4 4",
    processo: "M3 5h10M3 8h6M3 11h10",
    saida: "M3 12V4m0 8h10M5 9l3-3 2 1 3-3"
  };

  function svg(tag, attributes, content) {
    const result = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attributes)) result.setAttribute(key, value);
    if (content != null) result.textContent = content;
    return result;
  }

  function port(node, side) {
    const horizontal = side === "esquerda" || side === "direita";
    const offset = side === "baixo" || side === "direita" ? 1 : -1;
    return horizontal
      ? [node.x + offset * node.width / 2, node.y]
      : [node.x, node.y + offset * node.height / 2];
  }

  function pointsFor(edge, nodes) {
    const a = port(nodes.get(edge.from), edge.out || "direita");
    const b = port(nodes.get(edge.to), edge.into || "esquerda");
    if (edge.points) return [a, ...edge.points, b];
    if (a[0] === b[0] || a[1] === b[1]) return [a, b];
    const lane = edge.lane ?? (a[0] + b[0]) / 2;
    return [a, [lane, a[1]], [lane, b[1]], b];
  }

  function roundedLine(rawPoints) {
    const points = rawPoints.filter(([x, y], i) => !i || x !== rawPoints[i - 1][0] || y !== rawPoints[i - 1][1]);
    const move = (a, b, radius) => {
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const d = Math.hypot(dx, dy);
      return [a[0] + radius * dx / d, a[1] + radius * dy / d];
    };
    const last = points.length - 1;
    const d = ["M" + points[0].join(" ")];
    for (let i = 1; i < last; i++) {
      const a = points[i - 1], b = points[i], c = points[i + 1];
      const r = Math.min(12, Math.hypot(a[0] - b[0], a[1] - b[1]) / 2, Math.hypot(c[0] - b[0], c[1] - b[1]) / 2);
      d.push("L" + move(b, a, r).join(" "), "Q" + b.join(" ") + " " + move(b, c, r).join(" "));
    }
    d.push("L" + points[last].join(" "));
    return d.join(" ");
  }

  function boardFrame(drawing) {
    const defs = svg("defs", {});
    for (let i = 0; i < 3; i++) {
      const marker = svg("marker", { id: "prancha-seta-" + i, class: "fase-" + i, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" });
      marker.append(svg("path", { class: "ponta", d: "M0 0 L10 5 L0 10 L3 5Z" }));
      defs.append(marker);
    }
    drawing.append(defs);
    drawing.append(svg("path", { class: "regua-prancha", d: "M21 42H915 M290 54V390 M644 54V390" }));
    const bands = [[28, "ENTRADAS"], [311, "TRANSFORMAÇÕES"], [665, "SAÍDAS"]];
    for (const [x, label] of bands) drawing.append(svg("text", { x, y: 29, class: "cabecalho-prancha" }, label));
    for (const [x, y, hx, vy] of [[12, 12, 13, 13], [924, 12, -13, 13], [12, 422, 13, -13], [924, 422, -13, -13]]) {
      drawing.append(svg("path", { class: "canto-prancha", d: "M" + (x + hx) + " " + y + "H" + x + "v" + vy }));
    }
  }

  function traceEdge(edge, nodes, delay) {
    const d = roundedLine(pointsFor(edge, nodes));
    const group = svg("g", { class: "fio fase-" + edge.phase + (edge.feedback ? " retorno" : "") });
    const line = svg("path", { d, class: "trilha", "marker-end": "url(#prancha-seta-" + edge.phase + ")" });
    const pulse = svg("circle", { class: "pulso", r: 4, opacity: 0 });
    const motion = svg("animateMotion", { path: d, dur: "1.15s", begin: "indefinite" });
    const fade = svg("animate", { attributeName: "opacity", values: "0;1;1;0", keyTimes: "0;0.12;0.84;1", dur: "1.15s", begin: "indefinite" });
    pulse.append(motion, fade);
    group.append(svg("path", { d, class: "aura-fio" }), line, pulse);
    return { group, phase: edge.phase, motion, fade, delay };
  }

  function rect(x, y, width, height, radius, className) {
    return svg("rect", { x, y, width, height, rx: radius, class: className });
  }

  function component(node) {
    const { x, y, width, height, type, title, formula, value, phase } = node;
    const group = svg("g", { class: "no fase-" + phase + " no-" + type, "data-componente": node.id });
    if (type === "operador") {
      group.append(
        svg("circle", { cx: x, cy: y, r: width / 2 + 6, class: "anel-operador" }),
        svg("circle", { cx: x, cy: y, r: width / 2, class: "corpo-no" }),
        svg("text", { x, y: y + 7, class: "sinal-operador" }, title)
      );
      return { group, phase };
    }
    const left = x - width / 2;
    const top = y - height / 2;
    const titleX = left + 38;
    group.append(
      rect(left, top, width, height, 8, "corpo-no"),
      svg("path", { d: "M" + (left + 1) + " " + (top + 16) + "v" + (height - 32), class: "acento-no" }),
      rect(left + 11, top + 11, 18, 18, 4, "placa-icone"),
      svg("path", { d: icons[type], transform: "translate(" + (left + 12) + " " + (top + 12) + ")", class: "icone-no" }),
      svg("text", { x: titleX, y: top + 24, class: "nome-no" }, title),
      svg("text", { x: left + 12, y: top + 46, class: "detalhe-no" }, formula)
    );
    let readout;
    if (value) {
      group.append(svg("path", { d: "M" + (left + 12) + " " + (top + 55) + "h" + (width - 24), class: "separador-no" }));
      readout = svg("text", { x: left + 12, y: top + 73, class: "valor-no" });
      group.append(readout);
    }
    return { group, phase, readout, value };
  }

  function render(host, ref) {
    const model = window.JornadaPranchas[ref];
    const drawing = svg("svg", { viewBox: "0 0 936 434", role: "img", "aria-label": model.name + ". " + model.desc });
    boardFrame(drawing);
    const nodes = new Map(model.nodes.map(node => [node.id, node]));
    const depths = new Map();
    const edges = model.wires.map(wire => {
      const start = wire.phase + ":" + wire.from;
      const end = wire.phase + ":" + wire.to;
      const depth = depths.get(start) || 0;
      if (!wire.feedback) depths.set(end, Math.max(depth + 1, depths.get(end) || 0));
      return traceEdge(wire, nodes, wire.feedback ? .42 : Math.min(.42, .14 * depth));
    });
    const boxes = model.nodes.map(component);
    const labels = (model.labels || []).map(([x, y, text, phase]) => ({
      group: svg("text", { x, y, class: "legenda-fio fase-" + phase }, text), phase
    }));
    for (const { group } of [...edges, ...boxes, ...labels]) drawing.append(group);
    host.replaceChildren(drawing);
    host.scrollLeft = 0;

    function setStage(index, animate) {
      for (const { phase, group, motion, fade, delay } of [...edges, ...boxes, ...labels]) {
        group.classList.toggle("aceso", phase === index);
        group.classList.toggle("futuro", phase > index);
        if (animate && phase === index) {
          if (motion?.beginElementAt) {
            motion.beginElementAt(delay);
            fade.beginElementAt(delay);
          } else {
            motion?.beginElement?.();
            fade?.beginElement?.();
          }
        }
      }
      if (host.scrollWidth > host.clientWidth) {
        const centers = model.nodes.filter(node => node.phase === index).map(node => node.x).sort((a, b) => a - b);
        const focus = index === 2 ? centers.at(-1) : centers[Math.floor(centers.length / 2)];
        const left = index === 0 ? 0 : focus / 936 * drawing.clientWidth - host.clientWidth / 2;
        host.scrollTo({ left, behavior: animate ? "smooth" : "instant" });
      }
      return model.hints[index];
    }

    function setValues(parameter, trace) {
      for (const { readout, value } of boxes) {
        if (readout) readout.textContent = value === "T" ? parameter : (trace[value] || "");
      }
    }

    return { setStage, setValues };
  }

  window.JornadaDiagramas = { render };
})();
