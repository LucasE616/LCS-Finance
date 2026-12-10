// Aba "Cartões": valor da fatura de cada cartão, mês a mês, com total e OBS.
import * as store from "../store.js";
import { html, icon } from "../ui.js";
import { money, monthsOfYear, monthLabel, monthShort } from "../format.js";
import { sheetView, initialYear } from "./sheet.js";
import { lineChart, wireCharts } from "../charts.js";

const ui = { year: initialYear() };

const sheet = sheetView(
  {
    key: "cards",
    valuesKey: "invoices",
    notesKey: "invoiceNotes",
    noun: "cartão",
    forecast: false,
    payDay: () => 10,
    payCategory: () => "cartao",
    payLabel: (name) => `Fatura ${name}`,
  },
  ui
);

export default {
  render() {
    const s = store.get();
    const { html: table, grand, colTotals } = sheet.table();
    const months = monthsOfYear(ui.year);
    const totals = months.map((m) => ({ m, v: store.invoiceTotal(m) }));
    const filled = totals.filter((t) => t.v > 0);
    const top = filled.reduce((a, b) => (b.v > (a?.v ?? -1) ? b : a), null);
    const topCard = colTotals.reduce((best, v, i) => (v > (best?.v ?? -1) ? { v, i } : best), null);
    return html`
      <header class="paper-intro">
        <div>
          <h1 class="reveal">Cartões</h1>
          <p class="paper-lead">Fatura de cada cartão por mês. Toque numa célula para editar ou marcar como paga.</p>
        </div>
        <div class="intro-actions">
          ${sheet.yearNav()}
          <button type="button" class="btn btn-primary" data-add-col-top>${icon("plus")}Cartão</button>
        </div>
      </header>
      <div class="paper-body">
        <div class="stats">
          <div class="stat"><span class="stat-label">Total no ano</span><span class="stat-value">${money(grand)}</span></div>
          <div class="stat"><span class="stat-label">Média mensal</span><span class="stat-value">${money(filled.length ? Math.round(grand / filled.length) : 0)}</span><span class="stat-hint">${filled.length} meses com fatura</span></div>
          <div class="stat"><span class="stat-label">Maior fatura</span><span class="stat-value">${money(top?.v ?? 0)}</span><span class="stat-hint">${top ? monthLabel(top.m) : "—"}</span></div>
          <div class="stat"><span class="stat-label">Cartão mais usado</span><span class="stat-value" style="font-size:1.1rem">${topCard && topCard.v > 0 ? s.cards[topCard.i].name : "—"}</span><span class="stat-hint">${topCard && topCard.v > 0 ? money(topCard.v) : ""}</span></div>
        </div>
        ${filled.length > 1
          ? html`<section class="paper-section">
              <h2 class="section-title">Total das faturas <small>${ui.year}</small></h2>
              ${lineChart(
                totals.filter((t) => t.v > 0).map((t) => ({ label: monthShort(t.m).slice(0, 3), value: t.v, tip: `${monthLabel(t.m)}\nTotal ${money(t.v)}` })),
                { label: "Total das faturas", height: 200 }
              )}
            </section>`
          : ""}
        <h2 class="section-title">${ui.year} <small>${s.cards.length} cartões</small></h2>
        ${table}
        <p class="field-hint">✓ indica fatura já lançada nas saídas. Toque no nome do cartão para renomear ou excluir. <button type="button" class="link-btn" data-add-col>Adicionar cartão</button></p>
      </div>`;
  },
  mount(root) {
    const rerender = () => {
      root.innerHTML = this.render().s;
      this.mount(root);
      wireCharts(root);
    };
    sheet.bind(root, rerender);
    root.querySelector("[data-add-col-top]").addEventListener("click", () => root.querySelector("[data-add-col]").click());
  },
};
