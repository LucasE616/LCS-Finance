// Resumo do mês: junta as cinco abas da planilha numa tela só.
import * as store from "../store.js";
import { html, icon } from "../ui.js";
import { groupedBars, wireCharts } from "../charts.js";
import { money, monthLabel, monthShort, addMonths, currentMonth } from "../format.js";
import { openGoals, goalInfo, goalBar } from "./metas.js";
import { monthNav, txItem, bindTxList, openTransactionForm } from "./lancamentos.js";

const ui = { month: currentMonth() };

const stat = (label, value, hint = "", cls = "") =>
  html`<div class="stat"><span class="stat-label">${label}</span><span class="stat-value ${cls}">${value}</span>${hint ? html`<span class="stat-hint">${hint}</span>` : ""}</div>`;

function guardadoAt(monthKey) {
  const snaps = store.sortedSnapshots().filter((s) => s.date.slice(0, 7) <= monthKey);
  const last = snaps.at(-1);
  const prev = snaps.at(-2);
  return { last, total: last ? store.snapshotTotal(last) : 0, prevTotal: prev ? store.snapshotTotal(prev) : null };
}

export default {
  render() {
    const s = store.get();
    const m = ui.month;
    const t = store.monthTotals(m);
    const g = guardadoAt(m);
    const delta = g.prevTotal == null ? null : g.total - g.prevTotal;
    const open = s.debts.reduce((sum, d) => sum + store.debtOpen(d), 0);
    const openCount = s.debts.filter((d) => store.debtOpen(d) > 0).length;
    const billsRow = s.billValues[m] || {};
    const forecast = Object.values(billsRow).some((v) => v.forecast);

    const months = Array.from({ length: 12 }, (_, i) => addMonths(m, i - 11));
    const series = months.map((k) => {
      const mt = store.monthTotals(k);
      return {
        label: monthShort(k).slice(0, 3),
        a: mt.income,
        b: mt.expense,
        tip: `${monthLabel(k)}\nEntradas ${money(mt.income)}\nSaídas ${money(mt.expense)}\nSaldo ${money(mt.balance)}`,
      };
    });

    const byCat = new Map();
    s.transactions
      .filter((x) => x.type === "out" && x.date.startsWith(m))
      .forEach((x) => byCat.set(x.categoryId, (byCat.get(x.categoryId) || 0) + x.amount));
    const cats = [...byCat].sort((a, b) => b[1] - a[1]);
    const maxCat = cats[0]?.[1] || 1;

    const goals = openGoals().slice(0, 3);

    const recent = s.transactions.filter((x) => x.date.startsWith(m)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);

    return html`
      <header class="paper-intro">
        <div>
          <h1 class="reveal">Resumo</h1>
          <p class="paper-lead">Entradas, saídas, contas fixas, cartões, dinheiro guardado e quem te deve.</p>
        </div>
        <div class="intro-actions">
          ${monthNav(monthLabel(m))}
          <button type="button" class="btn btn-primary" data-new>${icon("plus")}Lançar</button>
        </div>
      </header>
      <div class="paper-body">
        ${!s.transactions.length && !s.snapshots.length && !s.debts.length && !s.goals.length
          ? html`<p class="paper-note"><strong>Tudo zerado.</strong> Comece pelo botão “Lançar” ou pelas abas Fixos, Cartões, Guardado, Metas e Devedores.
              Os dados ficam só neste navegador; no rodapé dá para exportar e importar.</p>`
          : ""}
        <div class="stats">
          ${stat("Entradas", money(t.income), "", "pos")}
          ${stat("Saídas", money(t.expense))}
          ${stat("Saldo do mês", money(t.balance), "", t.balance < 0 ? "neg" : "")}
          ${stat(
            "Guardado",
            money(g.total),
            delta == null ? (g.last ? "primeiro registro" : "sem registro") : `${delta >= 0 ? "▲" : "▼"} ${money(Math.abs(delta))} no mês`,
            ""
          )}
          ${stat("Fixos do mês", money(store.billsTotal(m)), forecast ? "previsto" : `${Object.keys(billsRow).length} contas`)}
          ${stat("Faturas do mês", money(store.invoiceTotal(m)), `${s.cards.length} cartões`)}
          ${stat("A receber", money(open), `${openCount} em aberto`)}
          ${stat("Lançamentos", String(s.transactions.filter((x) => x.date.startsWith(m)).length), "no mês")}
        </div>

        <section class="paper-section">
          <h2 class="section-title">Entradas e saídas <small>últimos 12 meses</small></h2>
          ${series.some((x) => x.a || x.b) ? groupedBars(series) : html`<p class="empty">O gráfico aparece quando houver lançamentos.</p>`}
        </section>

        <div class="grid-2">
          <section class="paper-section">
            <h2 class="section-title">Gastos por categoria <small>${monthLabel(m)}</small></h2>
            ${cats.length
              ? html`<ul class="bars">
                  ${cats.map(
                    ([id, v]) => html`<li>
                      <div class="bar-label"><span>${store.category(id)?.name ?? "Sem categoria"}</span><span class="num">${money(v)}</span></div>
                      <div class="bar-track"><div class="bar-fill" style="width:${((v / maxCat) * 100).toFixed(1)}%"></div></div>
                    </li>`
                  )}
                </ul>`
              : html`<p class="empty">Nenhuma saída neste mês.</p>`}
          </section>
          <section class="paper-section">
            <h2 class="section-title">Últimos lançamentos <a class="btn btn-small btn-ghost" href="#/lancamentos">Ver todos</a></h2>
            <div data-part="recent">
              ${recent.length ? html`<ul class="items">${recent.map((x) => txItem(x, { showDate: true }))}</ul>` : html`<p class="empty">Nada lançado neste mês.</p>`}
            </div>
          </section>
        </div>

        ${goals.length
          ? html`<section class="paper-section">
              <h2 class="section-title">Metas <a class="btn btn-small btn-ghost" href="#/metas">Ver todas</a></h2>
              <ul class="bars">
                ${goals.map((x) => {
                  const i = goalInfo(x);
                  return html`<li>
                    <div class="bar-label"><span>${x.name} · ${i.percent}%</span><span class="num">${money(i.saved)} de ${money(x.target)}</span></div>
                    ${goalBar(x)}
                  </li>`;
                })}
              </ul>
            </section>`
          : ""}
      </div>`;
  },

  mount(root) {
    root.querySelectorAll("[data-nav]").forEach((b) =>
      b.addEventListener("click", () => {
        ui.month = addMonths(ui.month, Number(b.dataset.nav));
        root.innerHTML = this.render().s;
        this.mount(root);
        wireCharts(root);
      })
    );
    root.querySelector("[data-new]").addEventListener("click", () => openTransactionForm());
    bindTxList(root.querySelector('[data-part="recent"]'));
  },
};
