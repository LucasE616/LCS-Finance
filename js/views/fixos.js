// Aba "Fixos-Previstos": contas do mês (vencendo no dia 26), com valores previstos para os próximos meses.
import * as store from "../store.js";
import { html, icon } from "../ui.js";
import { money, monthsOfYear } from "../format.js";
import { sheetView, initialYear } from "./sheet.js";

const ui = { year: initialYear() };
const FIXED_CATEGORY = { academia: "saude", cabelo: "saude", dentista: "saude" };

const sheet = sheetView(
  {
    key: "bills",
    valuesKey: "billValues",
    notesKey: "billNotes",
    noun: "conta",
    forecast: true,
    payDay: (s) => s.billDay || 26,
    payCategory: (id) => FIXED_CATEGORY[id] || "moradia",
    payLabel: (name, m) => `${name} ${m.slice(5)}/${m.slice(2, 4)}`,
  },
  ui
);

export default {
  render() {
    const s = store.get();
    const { html: table, grand } = sheet.table();
    let paid = 0;
    let forecast = 0;
    monthsOfYear(ui.year).forEach((m) =>
      Object.values(s.billValues[m] || {}).forEach((v) => (v.forecast ? (forecast += v.amount) : (paid += v.amount)))
    );
    const monthsWith = monthsOfYear(ui.year).filter((m) => Object.values(s.billValues[m] || {}).some((v) => !v.forecast)).length;
    return html`
      <header class="paper-intro">
        <div>
          <h1 class="reveal">Fixos e previstos</h1>
          <p class="paper-lead">Contas que se repetem todo mês. Valores em itálico são previsões; toque numa célula para editar.</p>
        </div>
        <div class="intro-actions">
          ${sheet.yearNav()}
          <button type="button" class="btn btn-primary" data-add-col-top>${icon("plus")}Conta</button>
        </div>
      </header>
      <div class="paper-body">
        <div class="stats">
          <div class="stat"><span class="stat-label">Total no ano</span><span class="stat-value">${money(grand)}</span></div>
          <div class="stat"><span class="stat-label">Já pago</span><span class="stat-value">${money(paid)}</span></div>
          <div class="stat"><span class="stat-label">Previsto</span><span class="stat-value">${money(forecast)}</span></div>
          <div class="stat"><span class="stat-label">Média mensal</span><span class="stat-value">${money(monthsWith ? Math.round(paid / monthsWith) : 0)}</span><span class="stat-hint">dos meses pagos</span></div>
        </div>
        <h2 class="section-title">${ui.year} <small>${s.bills.length} contas · vencimento dia ${s.billDay || 26}</small></h2>
        ${table}
        <p class="field-hint">Toque no nome de uma conta para renomear ou excluir. <button type="button" class="link-btn" data-add-col>Adicionar conta</button></p>
      </div>`;
  },
  mount(root) {
    const rerender = () => {
      root.innerHTML = this.render().s;
      this.mount(root);
    };
    sheet.bind(root, rerender);
    root.querySelector("[data-add-col-top]").addEventListener("click", () => root.querySelector("[data-add-col]").click());
  },
};
