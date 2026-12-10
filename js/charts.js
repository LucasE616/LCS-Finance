// Gráficos em SVG puro, sem biblioteca. Cores vêm das variáveis do CSS (--in, --out, --accent),
// validadas para daltonismo nos dois temas. Cada marca tem área de toque maior que ela e mostra
// um aviso (tooltip) no mouse e no foco do teclado.
import { html, raw, esc } from "./ui.js";
import { moneyShort } from "./format.js";

const W = 640;
const PAD = { l: 46, r: 8, t: 12, b: 26 };

// Passo "redondo" do eixo (1, 2, 2,5 ou 5 vezes uma potência de 10), para rótulos como 1 mil, 2 mil...
function niceStep(raw) {
  if (!(raw > 0)) return 10000;
  const p = 10 ** Math.floor(Math.log10(raw));
  const f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
}

function grid(min, max, h, steps = 4) {
  const lines = [];
  for (let i = 0; i <= steps; i++) {
    const v = min + ((max - min) * i) / steps;
    const y = PAD.t + (h - PAD.t - PAD.b) * (1 - i / steps);
    lines.push(
      `<line class="grid-line" x1="${PAD.l}" x2="${W - PAD.r}" y1="${y}" y2="${y}"/>` +
        `<text class="axis-text" x="${PAD.l - 8}" y="${y + 4}" text-anchor="end">${esc(moneyShort(v))}</text>`
    );
  }
  return lines.join("");
}

// Barra com cantos de 4px só na ponta de cima, presa na base
function barPath(x, y, w, h, r = 4) {
  if (h <= 0.5) return "";
  r = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

const tipAttrs = (tip, x, y) => `data-tip="${esc(tip)}" data-tx="${x.toFixed(1)}" data-ty="${y.toFixed(1)}" tabindex="0"`;

/** Barras agrupadas: entradas x saídas por mês. data = [{ label, a, b, tip }] (centavos) */
export function groupedBars(data, { height = 230, labels = ["Entradas", "Saídas"] } = {}) {
  const top = Math.max(...data.flatMap((d) => [d.a, d.b]), 0);
  const step = niceStep(top / 4);
  const max = Math.max(step, Math.ceil(top / step) * step);
  const plotH = height - PAD.t - PAD.b;
  const groupW = (W - PAD.l - PAD.r) / data.length;
  const barW = Math.max(4, Math.min(16, groupW / 2 - 6));
  const y = (v) => PAD.t + plotH * (1 - v / max);

  const groups = data
    .map((d, i) => {
      const cx = PAD.l + groupW * i + groupW / 2;
      const xa = cx - barW - 1;
      const xb = cx + 1;
      const top = Math.min(y(d.a), y(d.b));
      return `<g class="col" ${tipAttrs(d.tip, cx, top)} aria-label="${esc(d.tip.replace(/\n/g, ", "))}">
        <rect class="hit" x="${cx - groupW / 2}" y="${PAD.t}" width="${groupW}" height="${plotH}"/>
        <path class="mark bar-in" d="${barPath(xa, y(d.a), barW, plotH + PAD.t - y(d.a))}"/>
        <path class="mark bar-out" d="${barPath(xb, y(d.b), barW, plotH + PAD.t - y(d.b))}"/>
        <text class="axis-text" x="${cx}" y="${height - 8}" text-anchor="middle">${esc(d.label)}</text>
      </g>`;
    })
    .join("");

  return html`<ul class="legend">
      <li><i class="k-in"></i>${labels[0]}</li>
      <li><i class="k-out"></i>${labels[1]}</li>
    </ul>
    <div class="chart">
      <svg viewBox="0 0 ${W} ${height}" role="img" aria-label="${labels[0]} e ${labels[1]} por mês">${raw(grid(0, max, height, Math.round(max / step)) + groups)}</svg>
    </div>`;
}

/** Linha com área: evolução de um total. data = [{ label, value, tip }] */
export function lineChart(data, { height = 230, label = "Total", reference = null } = {}) {
  if (data.length === 0) return html``;
  const values = data.map((d) => d.value);
  const lo = Math.min(...values, reference ?? Infinity);
  const hi = Math.max(...values, reference ?? -Infinity);
  const step = niceStep((hi - lo) / 4 || hi / 4);
  const min = Math.max(0, Math.floor(lo / step) * step);
  const max = Math.max(min + step, Math.ceil(hi / step) * step);
  const plotH = height - PAD.t - PAD.b;
  const stepX = data.length > 1 ? (W - PAD.l - PAD.r - 24) / (data.length - 1) : 0;
  const x = (i) => PAD.l + 12 + stepX * i;
  const y = (v) => PAD.t + plotH * (1 - (v - min) / (max - min));

  const pts = data.map((d, i) => [x(i), y(d.value)]);
  const line = pts.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)},${py.toFixed(1)}`).join("");
  const area = `${line}L${pts.at(-1)[0]},${PAD.t + plotH}L${pts[0][0]},${PAD.t + plotH}Z`;
  const ref =
    reference != null
      ? `<line class="ref-line" x1="${PAD.l}" x2="${W - PAD.r}" y1="${y(reference)}" y2="${y(reference)}"/>
         <text class="axis-text" x="${PAD.l + 6}" y="${y(reference) - 6}">referência (maior valor)</text>`
      : "";
  const cols = data
    .map((d, i) => {
      const [px, py] = pts[i];
      const w = stepX || 40;
      return `<g class="col" ${tipAttrs(d.tip, px, py)} aria-label="${esc(d.tip.replace(/\n/g, ", "))}">
        <rect class="hit" x="${px - w / 2}" y="${PAD.t}" width="${w}" height="${plotH}"/>
        <line class="xhair" x1="${px}" x2="${px}" y1="${PAD.t}" y2="${PAD.t + plotH}"/>
        <circle class="dot" cx="${px}" cy="${py}" r="4.5"/>
        ${i % Math.ceil(data.length / 8) === 0 || i === data.length - 1 ? `<text class="axis-text" x="${px}" y="${height - 8}" text-anchor="middle">${esc(d.label)}</text>` : ""}
      </g>`;
    })
    .join("");
  const [ex, ey] = pts.at(-1);

  return html`<div class="chart">
    <svg viewBox="0 0 ${W} ${height}" role="img" aria-label="${label} ao longo do tempo">
      ${raw(grid(min, max, height, Math.round((max - min) / step)))}${raw(ref)}
      <path class="area" d="${area}"/>
      <path class="line" d="${line}"/>
      <circle class="dot-end" cx="${ex}" cy="${ey}" r="4.5"/>
      ${raw(cols)}
    </svg>
  </div>`;
}

// Liga os avisos de todos os gráficos dentro de root
export function wireCharts(root) {
  root.querySelectorAll(".chart").forEach((chart) => {
    const tip = document.createElement("div");
    tip.className = "tooltip";
    tip.hidden = true;
    chart.append(tip);
    const showFor = (el) => {
      const scale = chart.clientWidth / W;
      tip.replaceChildren(
        ...el.dataset.tip.split("\n").map((line, i) => {
          const div = document.createElement("div");
          div.textContent = line;
          if (i === 0) div.className = "tooltip-head";
          return div;
        })
      );
      tip.hidden = false;
      tip.style.left = `${Number(el.dataset.tx) * scale}px`;
      tip.style.top = `${Number(el.dataset.ty) * scale}px`;
    };
    chart.querySelectorAll("[data-tip]").forEach((el) => {
      el.addEventListener("pointerenter", () => showFor(el));
      el.addEventListener("focus", () => showFor(el));
      el.addEventListener("pointerleave", () => (tip.hidden = true));
      el.addEventListener("blur", () => (tip.hidden = true));
    });
  });
}
