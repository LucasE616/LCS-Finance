// Aba "Cartões": valor da fatura de cada cartão, mês a mês, com total e OBS.
import * as store from "../store.js";
import { html, icon } from "../ui.js";
import { money, monthsOfYear, monthLabel, monthShort, currentMonth } from "../format.js";
import { sheetView, initialYear } from "./sheet.js";
import { lineChart, wireCharts } from "../charts.js";
import { openCardForm } from "./ajustes.js";

const ui = { year: initialYear() };

const sheet = sheetView(
  {
    key: "cards",
    valuesKey: "invoices",
    notesKey: "invoiceNotes",
    forecast: false,
    payDay: (card) => card.dueDay,
    payCategory: () => "cartao",
    editCol: openCardForm,
    payLabel: (name) => `Fatura ${name}`,
  },
  ui
);

// Uso do limite na fatura do mês atual, para os cartões com limite cadastrado
function limitsPart(s) {
  const m = currentMonth();
  const withLimit = s.cards.filter((c) => c.limit && !c.archived);
  if (!withLimit.length) return "";
  const amount = (v) => (typeof v === "object" && v ? v.amount : v || 0);
  return html`<section class="paper-section">
    <h2 class="section-title">Uso do limite <small>${monthLabel(m)}</small></h2>
    <ul class="bars">${withLimit.map((c) => {
      const used = amount(s.invoices[m]?.[c.id]);
      const pct = Math.min(100, (used / c.limit) * 100);
      return html`<li>
        <div class="bar-label"><span>${c.name} <span class="muted">· ${Math.round((used / c.limit) * 100)}%</span></span><span class="num">${money(used)} de ${money(c.limit)}</span></div>
        <div class="bar-track"><div class="bar-fill ${pct >= 90 ? "is-high" : ""}" style="width:${pct.toFixed(1)}%"></div></div>
      </li>`;
    })}</ul>
  </section>`;
}

export default {
  render() {
    const s = store.get();
    const { html: table, grand, colTotals, cols } = sheet.table();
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
          <div class="stat"><span class="stat-label">Média mensal</span><span class="stat-value">${money(filled.length ? Math.round(grand / filled.length) : 0)}</span><span class="stat-hint">${filled.length} ${filled.length === 1 ? "mês" : "meses"} com fatura</span></div>
          <div class="stat"><span class="stat-label">Maior fatura</span><span class="stat-value">${money(top?.v ?? 0)}</span><span class="stat-hint">${top ? monthLabel(top.m) : "—"}</span></div>
          <div class="stat"><span class="stat-label">Cartão mais usado</span><span class="stat-value" style="font-size:1.1rem">${topCard && topCard.v > 0 ? cols[topCard.i].name : "—"}</span><span class="stat-hint">${topCard && topCard.v > 0 ? money(topCard.v) : ""}</span></div>
        </div>
        ${limitsPart(s)}
        ${filled.length > 1
          ? html`<section class="paper-section">
              <h2 class="section-title">Total das faturas <small>${ui.year}</small></h2>
              ${lineChart(
                totals.filter((t) => t.v > 0).map((t) => ({ label: monthShort(t.m).slice(0, 3), value: t.v, tip: `${monthLabel(t.m)}\nTotal ${money(t.v)}` })),
                { label: "Total das faturas", height: 200 }
              )}
            </section>`
          : ""}
        <h2 class="section-title">${ui.year} <small>${s.cards.filter((c) => !c.archived).length} cartões</small></h2>
        ${table}
        <p class="field-hint">✓ indica fatura já lançada nas saídas. Toque no nome do cartão para editar o cadastro (fechamento, vencimento, limite).
          <button type="button" class="link-btn" data-add-col>Adicionar cartão</button> ·
          <a class="link-btn" href="#/ajustes/cartoes">Gerenciar em Ajustes</a></p>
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
