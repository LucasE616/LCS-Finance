// Grade mês x coluna, igual às abas "Fixos-Previstos" e "Cartões" da planilha:
// uma linha por mês, uma coluna por conta (ou cartão), TOTAL embaixo, Total e OBS à direita.
import * as store from "../store.js";
import { html, raw, icon, field, moneyInput, openForm, confirmDialog, toast } from "../ui.js";
import { money, moneyPlain, parseMoney, monthName, monthLabel, monthsOfYear, currentMonth, yearOf, daysInMonth } from "../format.js";

/**
 * cfg: {
 *   key: "bills" | "cards", valuesKey, notesKey, noun ("conta" | "cartão"), forecast (bool),
 *   payCategory (categoria do lançamento ao marcar como pago), payLabel(colName, monthKey), payDay
 * }
 */
export function sheetView(cfg, ui) {
  const cellOf = (s, m, colId) => {
    const v = s[cfg.valuesKey][m]?.[colId];
    if (v == null) return null;
    return typeof v === "number" ? { amount: v } : v;
  };

  function table() {
    const s = store.get();
    const cols = s[cfg.key];
    const months = monthsOfYear(ui.year);
    const now = currentMonth();
    const colTotals = cols.map(() => 0);
    let grand = 0;

    const rows = months.map((m) => {
      let rowTotal = 0;
      let any = false;
      const cells = cols.map((c, ci) => {
        const cell = cellOf(s, m, c.id);
        if (cell) {
          any = true;
          rowTotal += cell.amount;
          colTotals[ci] += cell.amount;
        }
        const label = cell ? moneyPlain(cell.amount) : "—";
        const cls = !cell ? "is-empty" : cell.forecast ? "is-forecast" : "";
        return html`<td><button type="button" class="cell-btn ${cls}" data-cell="${m}|${c.id}"
            aria-label="${c.name}, ${monthLabel(m)}: ${cell ? money(cell.amount) + (cell.forecast ? " previsto" : "") : "vazio"}">${cell?.paid ? html`<span class="paid-mark" aria-hidden="true">✓</span>` : ""}${label}</button></td>`;
      });
      grand += rowTotal;
      const note = s[cfg.notesKey]?.[m] || "";
      return html`<tr class="${m === now ? "is-current" : ""}">
        <td>${monthName(m)}${cfg.forecast ? html` <span class="cell-date">${String(Math.min(s.billDay || 26, daysInMonth(m))).padStart(2, "0")}/${m.slice(5)}</span>` : ""}</td>
        ${cells}
        <td class="num"><strong>${any ? moneyPlain(rowTotal) : "—"}</strong></td>
        <td class="note"><button type="button" class="cell-btn note-btn" data-note="${m}" aria-label="OBS de ${monthLabel(m)}">${note || html`<span class="muted">+ obs</span>`}</button></td>
      </tr>`;
    });

    return {
      grand,
      colTotals,
      html: html`<div class="table-wrap">
        <table class="sheet">
          <thead><tr>
            <th scope="col">Mês</th>
            ${cols.map((c) => html`<th scope="col"><button type="button" class="th-btn" data-col="${c.id}" title="Renomear ou excluir">${c.name}</button></th>`)}
            <th scope="col">Total</th>
            <th scope="col" style="text-align:left">OBS</th>
          </tr></thead>
          <tbody>${rows}</tbody>
          <tfoot><tr>
            <td>TOTAL</td>
            ${colTotals.map((v) => html`<td class="num">${moneyPlain(v)}</td>`)}
            <td class="num">${moneyPlain(grand)}</td>
            <td></td>
          </tr></tfoot>
        </table>
      </div>`,
    };
  }

  function editCell(m, colId) {
    const s = store.get();
    const col = s[cfg.key].find((c) => c.id === colId);
    const cell = cellOf(s, m, colId);
    openForm({
      title: `${col.name} · ${monthLabel(m)}`,
      body: html`
        ${field("Valor", moneyInput("amount", cell?.amount), "Deixe vazio para apagar.")}
        ${cfg.forecast ? html`<label class="check"><input type="checkbox" name="forecast" ${cell?.forecast ? raw("checked") : ""} /> Valor previsto (ainda não chegou a conta)</label>` : ""}
        ${!cell?.paid
          ? html`<label class="check"><input type="checkbox" name="pay" /> Marcar como pago e lançar nas saídas</label>`
          : html`<p class="field-hint" style="margin:0">✓ Já lançado nas saídas.</p>`}`,
      onSubmit(f) {
        const text = f.amount.value.trim();
        const amount = text ? parseMoney(text) : null;
        if (text && (amount == null || amount < 0)) return "Valor inválido.";
        const pay = f.pay?.checked && amount > 0;
        store.commit((st) => {
          st[cfg.valuesKey][m] ??= {};
          if (amount == null) delete st[cfg.valuesKey][m][colId];
          else
            st[cfg.valuesKey][m][colId] = cfg.forecast
              ? { amount, ...(f.forecast?.checked && !pay ? { forecast: true } : {}), ...(cell?.paid || pay ? { paid: true } : {}) }
              : cell?.paid || pay
                ? { amount, paid: true }
                : amount;
          if (pay) {
            const day = String(Math.min(cfg.payDay(st), daysInMonth(m))).padStart(2, "0");
            st.transactions.unshift({
              id: store.uid(),
              type: "out",
              amount,
              date: `${m}-${day}`,
              categoryId: cfg.payCategory(colId),
              description: cfg.payLabel(col.name, m),
              note: "",
            });
          }
        });
        toast(pay ? `${col.name}: ${money(amount)} lançado nas saídas.` : "Valor salvo.");
      },
    });
  }

  function editNote(m) {
    const s = store.get();
    openForm({
      title: `OBS · ${monthLabel(m)}`,
      body: field("Observação", html`<textarea name="note" rows="3" maxlength="300">${s[cfg.notesKey]?.[m] || ""}</textarea>`),
      onSubmit(f) {
        store.commit((st) => {
          st[cfg.notesKey] ??= {};
          const v = f.note.value.trim();
          if (v) st[cfg.notesKey][m] = v;
          else delete st[cfg.notesKey][m];
        });
      },
    });
  }

  function editCol(colId) {
    const s = store.get();
    const col = colId ? s[cfg.key].find((c) => c.id === colId) : null;
    openForm({
      title: col ? `Editar ${cfg.noun}` : `Nova ${cfg.noun === "cartão" ? "coluna de cartão" : cfg.noun}`,
      body: field("Nome", html`<input type="text" name="name" value="${col?.name ?? ""}" maxlength="40" required />`),
      extra: col && {
        label: raw(`${icon("trash").s} Excluir`),
        onClick: async (dlg) => {
          dlg.close();
          const ok = await confirmDialog(`Excluir a coluna “${col.name}” e todos os valores dela? Os lançamentos já feitos continuam.`);
          if (!ok) return;
          store.commit((st) => {
            st[cfg.key] = st[cfg.key].filter((c) => c.id !== col.id);
            Object.values(st[cfg.valuesKey]).forEach((row) => delete row[col.id]);
          });
          toast("Coluna excluída.");
        },
      },
      onSubmit(f) {
        const name = f.name.value.trim();
        if (!name) return "Informe um nome.";
        if (s[cfg.key].some((c) => c.id !== colId && c.name.toLowerCase() === name.toLowerCase())) return "Já existe uma coluna com esse nome.";
        store.commit((st) => {
          if (col) st[cfg.key].find((c) => c.id === col.id).name = name;
          else st[cfg.key].push({ id: store.uid(), name });
        });
      },
    });
  }

  function bind(root, rerender) {
    root.querySelectorAll("[data-year]").forEach((b) =>
      b.addEventListener("click", () => {
        ui.year += Number(b.dataset.year);
        rerender();
      })
    );
    const body = root.querySelector(".paper-body");
    body.addEventListener("click", (e) => {
      const cell = e.target.closest("[data-cell]");
      if (cell) return editCell(...cell.dataset.cell.split("|"));
      const note = e.target.closest("[data-note]");
      if (note) return editNote(note.dataset.note);
      const col = e.target.closest("[data-col]");
      if (col) return editCol(col.dataset.col);
      if (e.target.closest("[data-add-col]")) editCol(null);
    });
  }

  const yearNav = () => html`<div class="month-nav">
      <button type="button" class="icon-btn" data-year="-1" aria-label="Ano anterior">${icon("left")}</button>
      <span class="month-label" style="min-width:5rem" aria-live="polite">${ui.year}</span>
      <button type="button" class="icon-btn" data-year="1" aria-label="Próximo ano">${icon("right")}</button>
    </div>`;

  return { table, bind, yearNav };
}

export const initialYear = () => yearOf(currentMonth());
