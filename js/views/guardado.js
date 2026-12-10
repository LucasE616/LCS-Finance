// Aba "Dinheiro Guardado": foto dos saldos de cada conta numa data, com Total,
// comparação com o registro anterior e OBS. O maior total vira a referência.
import * as store from "../store.js";
import { html, raw, icon, field, moneyInput, openForm, confirmDialog, toast } from "../ui.js";
import { lineChart } from "../charts.js";
import { money, moneyPlain, parseMoney, dateLabel, todayISO, monthShort } from "../format.js";

export default {
  render() {
    const s = store.get();
    const snaps = store.sortedSnapshots();
    const totals = snaps.map((x) => store.snapshotTotal(x));
    const last = totals.at(-1) ?? 0;
    const prev = totals.at(-2);
    const ref = totals.length ? Math.max(...totals) : 0;
    const refIdx = totals.indexOf(ref);
    const delta = prev == null ? null : last - prev;

    const rows = snaps
      .map((snap, i) => {
        const total = totals[i];
        const d = i === 0 ? null : total - totals[i - 1];
        const isRef = i === refIdx;
        return html`<tr>
          <td><button type="button" class="th-btn" data-snap="${snap.id}" aria-label="Editar registro de ${dateLabel(snap.date)}">${dateLabel(snap.date)}</button></td>
          ${s.accounts.map((a) => html`<td class="num">${snap.values[a.id] ? moneyPlain(snap.values[a.id]) : "—"}</td>`)}
          <td class="num"><strong>${moneyPlain(total)}</strong></td>
          <td>${d == null
            ? html`<span class="muted">Referência inicial</span>`
            : html`<span class="delta ${d >= 0 ? "up" : "down"}">${d >= 0 ? "▲ +" : "▼ −"}${moneyPlain(Math.abs(d))}</span>`}${isRef
            ? html` <span class="pill pill-ok" title="O maior valor vira referência">ref.</span>`
            : ""}</td>
          <td class="note">${snap.note}</td>
        </tr>`;
      })
      .reverse();

    return html`
      <header class="paper-intro">
        <div>
          <h1 class="reveal">Dinheiro guardado</h1>
          <p class="paper-lead">Saldo de cada conta e investimento numa data. O maior total vira a referência.</p>
        </div>
        <div class="intro-actions">
          <button type="button" class="btn" data-accounts>Contas</button>
          <button type="button" class="btn btn-primary" data-new>${icon("plus")}Registrar saldos</button>
        </div>
      </header>
      <div class="paper-body">
        <div class="stats">
          <div class="stat"><span class="stat-label">Total atual</span><span class="stat-value">${money(last)}</span><span class="stat-hint">${snaps.length ? dateLabel(snaps.at(-1).date) : "sem registro"}</span></div>
          <div class="stat"><span class="stat-label">Vs. anterior</span><span class="stat-value ${delta == null ? "" : delta >= 0 ? "pos" : "neg"}">${delta == null ? "—" : `${delta >= 0 ? "+" : "−"}${money(Math.abs(delta))}`}</span></div>
          <div class="stat"><span class="stat-label">Referência</span><span class="stat-value">${money(ref)}</span><span class="stat-hint">maior valor${refIdx >= 0 ? ` · ${dateLabel(snaps[refIdx].date)}` : ""}</span></div>
          <div class="stat"><span class="stat-label">Falta p/ referência</span><span class="stat-value">${money(Math.max(0, ref - last))}</span><span class="stat-hint">${last >= ref && snaps.length ? "você está na referência" : ""}</span></div>
        </div>
        ${snaps.length > 1
          ? html`<section class="paper-section">
              <h2 class="section-title">Evolução do total</h2>
              ${lineChart(
                snaps.map((x, i) => ({
                  label: monthShort(x.date.slice(0, 7)).slice(0, 3),
                  value: totals[i],
                  tip: `${dateLabel(x.date)}\nTotal ${money(totals[i])}${i ? `\n${totals[i] - totals[i - 1] >= 0 ? "+" : "−"}${money(Math.abs(totals[i] - totals[i - 1]))} vs. anterior` : ""}`,
                })),
                { label: "Dinheiro guardado", reference: ref }
              )}
            </section>`
          : ""}
        <h2 class="section-title">Registros <small>${snaps.length}</small></h2>
        ${snaps.length
          ? html`<div class="table-wrap"><table class="sheet">
              <thead><tr>
                <th scope="col">Data</th>
                ${s.accounts.map((a) => html`<th scope="col">${a.name}</th>`)}
                <th scope="col">Total</th>
                <th scope="col" style="text-align:left">Vs. mês anterior</th>
                <th scope="col" style="text-align:left">OBS</th>
              </tr></thead>
              <tbody>${rows}</tbody>
            </table></div>`
          : html`<p class="empty">Nenhum registro. Use “Registrar saldos” para começar.</p>`}
      </div>`;
  },
  mount(root) {
    root.querySelector("[data-new]").addEventListener("click", () => openSnapshotForm());
    root.querySelector("[data-accounts]").addEventListener("click", openAccountsForm);
    root.querySelectorAll("[data-snap]").forEach((b) =>
      b.addEventListener("click", () => openSnapshotForm(store.get().snapshots.find((x) => x.id === b.dataset.snap)))
    );
  },
};

// Novo registro já vem com os saldos do último, para só ajustar o que mudou
export function openSnapshotForm(snap = null) {
  const s = store.get();
  const base = snap ?? store.sortedSnapshots().at(-1);
  openForm({
    title: snap ? `Registro de ${dateLabel(snap.date)}` : "Registrar saldos",
    body: html`
      ${field("Data", html`<input type="date" name="date" value="${snap?.date ?? todayISO()}" required />`)}
      <div class="fields-2">${s.accounts.map((a) => field(a.name, moneyInput(`acc-${a.id}`, base?.values[a.id] ?? null)))}</div>
      ${field("OBS", html`<input type="text" name="note" value="${snap?.note ?? ""}" maxlength="200" placeholder="Opcional" />`)}
      ${!snap && base ? html`<p class="field-hint" style="margin:0">Valores copiados do último registro; ajuste o que mudou.</p>` : ""}`,
    submitLabel: snap ? "Salvar" : "Registrar",
    extra: snap && {
      label: raw(`${icon("trash").s} Excluir`),
      onClick: async (dlg) => {
        dlg.close();
        if (await confirmDialog(`Excluir o registro de ${dateLabel(snap.date)}?`)) {
          store.commit((st) => (st.snapshots = st.snapshots.filter((x) => x.id !== snap.id)));
          toast("Registro excluído.");
        }
      },
    },
    onSubmit(f) {
      if (!f.date.value) return "Informe a data.";
      const values = {};
      for (const a of s.accounts) {
        const text = f[`acc-${a.id}`].value.trim();
        if (!text) continue;
        const v = parseMoney(text);
        if (v == null) return `Valor inválido em ${a.name}.`;
        values[a.id] = v;
      }
      const data = { date: f.date.value, values, note: f.note.value.trim() };
      store.commit((st) => {
        if (snap) Object.assign(st.snapshots.find((x) => x.id === snap.id), data);
        else st.snapshots.push({ id: store.uid(), ...data });
      });
      toast(snap ? "Registro salvo." : `Saldos registrados: ${money(Object.values(values).reduce((a, b) => a + b, 0))}.`);
    },
  });
}

// Lista de contas (colunas): renomear, adicionar, remover
function openAccountsForm() {
  const s = store.get();
  openForm({
    title: "Contas e investimentos",
    body: html`
      ${s.accounts.map(
        (a) => html`<div class="fields-2" style="grid-template-columns:1fr auto;align-items:end">
          ${field("Nome", html`<input type="text" name="acc-${a.id}" value="${a.name}" maxlength="40" />`)}
          <label class="check" style="min-height:38px"><input type="checkbox" name="del-${a.id}" /> Remover</label>
        </div>`
      )}
      ${field("Nova conta", html`<input type="text" name="new" maxlength="40" placeholder="Ex.: Poupança" />`)}
      <p class="field-hint" style="margin:0">Remover uma conta apaga os saldos dela em todos os registros.</p>`,
    onSubmit(f) {
      const next = [];
      for (const a of s.accounts) {
        if (f[`del-${a.id}`].checked) continue;
        const name = f[`acc-${a.id}`].value.trim();
        if (!name) return "Toda conta precisa de um nome.";
        next.push({ id: a.id, name });
      }
      const extra = f.new.value.trim();
      if (extra) next.push({ id: store.uid(), name: extra });
      store.commit((st) => {
        const keep = new Set(next.map((a) => a.id));
        st.accounts = next;
        st.snapshots.forEach((x) => Object.keys(x.values).forEach((k) => !keep.has(k) && delete x.values[k]));
      });
      toast("Contas atualizadas.");
    },
  });
}
