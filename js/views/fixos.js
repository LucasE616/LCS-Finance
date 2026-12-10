// Aba "Fixos-Previstos": contas do mês (vencendo no dia 26), com valores previstos para os próximos meses.
import * as store from "../store.js";
import { html, icon, toast } from "../ui.js";
import { money, monthsOfYear, currentMonth } from "../format.js";
import { sheetView, initialYear } from "./sheet.js";
import { openBillForm } from "./ajustes.js";

const ui = { year: initialYear() };

const sheet = sheetView(
  {
    key: "bills",
    valuesKey: "billValues",
    notesKey: "billNotes",
    forecast: true,
    payDay: (bill) => bill.dueDay,
    payCategory: (bill) => bill.categoryId,
    editCol: openBillForm,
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
        <h2 class="section-title">${ui.year} <small>${s.bills.filter((b) => !b.archived).length} contas</small></h2>
        ${table}
        <p class="field-hint">Toque no nome de uma conta para editar o cadastro (vencimento, categoria, valor padrão).
          <button type="button" class="link-btn" data-add-col>Adicionar conta</button> ·
          <button type="button" class="link-btn" data-fill>Preencher previsões com o valor padrão</button> ·
          <a class="link-btn" href="#/ajustes/fixos">Gerenciar em Ajustes</a></p>
      </div>`;
  },
  mount(root) {
    const rerender = () => {
      root.innerHTML = this.render().s;
      this.mount(root);
    };
    sheet.bind(root, rerender);
    root.querySelector("[data-add-col-top]").addEventListener("click", () => root.querySelector("[data-add-col]").click());
    root.querySelector("[data-fill]").addEventListener("click", () => {
      // Meses a partir do atual, no ano aberto, que ainda não têm valor: recebem o valor padrão como previsão
      const from = currentMonth();
      let n = 0;
      store.commit((st) => {
        monthsOfYear(ui.year)
          .filter((m) => m >= from)
          .forEach((m) =>
            st.bills.forEach((b) => {
              if (b.archived || !b.defaultAmount || st.billValues[m]?.[b.id]) return;
              (st.billValues[m] ??= {})[b.id] = { amount: b.defaultAmount, forecast: true };
              n++;
            })
          );
      });
      toast(n ? `${n} ${n === 1 ? "previsão preenchida" : "previsões preenchidas"}.` : "Nada a preencher: cadastre um valor padrão nas contas fixas em Ajustes.");
    });
  },
};
