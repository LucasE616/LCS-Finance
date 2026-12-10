// Aba "Devedores": quem te deve, quanto, se já pagou, valor e data do pagamento, OBS.
// Aceita pagamentos parciais (a planilha anotava "1 pag / 2 pag..." na OBS).
import * as store from "../store.js";
import { html, raw, icon, field, moneyInput, options, openForm, confirmDialog, toast } from "../ui.js";
import { money, parseMoney, dateLabel, todayISO } from "../format.js";

const ui = { status: "open", personId: "" };

const person = (id) => store.get().people.find((p) => p.id === id);

function status(d) {
  const paid = store.debtPaid(d);
  if (paid >= d.amount) return { key: "paid", label: "Pago", cls: "pill-ok" };
  if (paid > 0) return { key: "partial", label: "Parcial", cls: "pill-warn" };
  return { key: "open", label: "Em aberto", cls: "pill-bad" };
}

export default {
  render() {
    const s = store.get();
    const openTotal = s.debts.reduce((a, d) => a + store.debtOpen(d), 0);
    const received = s.debts.reduce((a, d) => a + Math.min(d.amount, store.debtPaid(d)), 0);
    const byPerson = s.people
      .map((p) => {
        const ds = s.debts.filter((d) => d.personId === p.id);
        return { p, open: ds.reduce((a, d) => a + store.debtOpen(d), 0), count: ds.filter((d) => store.debtOpen(d) > 0).length };
      })
      .filter((x) => x.open > 0)
      .sort((a, b) => b.open - a.open);

    const list = s.debts
      .filter((d) => (!ui.personId || d.personId === ui.personId) && (ui.status === "all" || (ui.status === "open" ? store.debtOpen(d) > 0 : store.debtOpen(d) === 0)))
      .sort((a, b) => b.date.localeCompare(a.date));

    return html`
      <header class="paper-intro">
        <div>
          <h1 class="reveal">Devedores</h1>
          <p class="paper-lead">Dinheiro emprestado e contas que alguém ficou de te pagar.</p>
        </div>
        <div class="intro-actions">
          <button type="button" class="btn btn-primary" data-new>${icon("plus")}Novo</button>
        </div>
      </header>
      <div class="paper-body">
        <div class="stats">
          <div class="stat"><span class="stat-label">A receber</span><span class="stat-value">${money(openTotal)}</span></div>
          <div class="stat"><span class="stat-label">Pessoas</span><span class="stat-value">${byPerson.length}</span><span class="stat-hint">com valor em aberto</span></div>
          <div class="stat"><span class="stat-label">Já recebido</span><span class="stat-value pos">${money(received)}</span></div>
          <div class="stat"><span class="stat-label">Registros</span><span class="stat-value">${s.debts.length}</span><span class="stat-hint">${s.debts.filter((d) => store.debtOpen(d) > 0).length} em aberto</span></div>
        </div>

        <div class="grid-2">
          <section class="paper-section">
            <h2 class="section-title">Por pessoa</h2>
            ${byPerson.length
              ? html`<ul class="items">${byPerson.map(
                  (x) => html`<li class="clickable" data-person="${x.p.id}" tabindex="0" role="button">
                    <div class="item-main"><span class="item-name">${x.p.name}</span><span class="item-tag">${x.count} em aberto</span></div>
                    <span class="item-value num">${money(x.open)}</span>
                  </li>`
                )}</ul>`
              : html`<p class="empty">Ninguém te deve nada. 🎉</p>`}
          </section>
          <section class="paper-section">
            <h2 class="section-title">Registros</h2>
            <div class="toolbar" style="margin-top:0">
              <div class="view-toggle" role="group" aria-label="Situação">
                ${[["open", "Em aberto"], ["paid", "Pagos"], ["all", "Todos"]].map(
                  ([v, l]) => html`<button type="button" data-status="${v}" aria-pressed="${ui.status === v}">${l}</button>`
                )}
              </div>
              <select data-filter="person" aria-label="Pessoa">
                <option value="">Todas as pessoas</option>
                ${options(s.people.map((p) => ({ value: p.id, label: p.name })), ui.personId)}
              </select>
            </div>
            ${list.length
              ? html`<ul class="items" style="margin-top:.5rem">${list.map((d) => {
                  const st = status(d);
                  const paid = store.debtPaid(d);
                  return html`<li class="${st.key === "paid" ? "is-muted" : ""}">
                    <div class="item-main clickable-area" data-debt="${d.id}" tabindex="0" role="button" aria-label="Editar ${d.description}">
                      <span class="item-name">${d.description}</span>
                      <span class="item-tag">#${person(d.personId)?.name ?? "?"} · ${dateLabel(d.date)}${paid > 0 && st.key !== "paid" ? ` · pagou ${money(paid)}` : ""}${st.key === "paid" && d.payments.length ? ` · pago em ${dateLabel(d.payments.at(-1).date)}` : ""}${d.note ? ` · ${d.note}` : ""}</span>
                    </div>
                    <div class="item-value">
                      <span class="num">${money(st.key === "paid" ? d.amount : store.debtOpen(d))}</span>
                      <span class="item-tag"><span class="pill ${st.cls}">${st.label}</span></span>
                    </div>
                    ${st.key !== "paid"
                      ? html`<button type="button" class="icon-btn" data-pay="${d.id}" title="Registrar pagamento" aria-label="Registrar pagamento de ${d.description}">${icon("cash")}</button>`
                      : ""}
                  </li>`;
                })}</ul>`
              : html`<p class="empty">Nada por aqui com esse filtro.</p>`}
          </section>
        </div>
      </div>`;
  },

  mount(root) {
    const rerender = () => {
      root.innerHTML = this.render().s;
      this.mount(root);
    };
    root.querySelector("[data-new]").addEventListener("click", () => openDebtForm());
    root.querySelectorAll("[data-status]").forEach((b) =>
      b.addEventListener("click", () => {
        ui.status = b.dataset.status;
        rerender();
      })
    );
    root.querySelector('[data-filter="person"]').addEventListener("change", (e) => {
      ui.personId = e.target.value;
      rerender();
    });
    const body = root.querySelector(".paper-body");
    const act = (e) => {
      const debts = store.get().debts;
      const pay = e.target.closest("[data-pay]");
      if (pay) return openPaymentForm(debts.find((d) => d.id === pay.dataset.pay));
      const deb = e.target.closest("[data-debt]");
      if (deb) return openDebtForm(debts.find((d) => d.id === deb.dataset.debt));
      const per = e.target.closest("[data-person]");
      if (per) {
        ui.personId = per.dataset.person;
        ui.status = "open";
        rerender();
      }
    };
    body.addEventListener("click", act);
    body.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-debt], [data-person]")) {
        e.preventDefault();
        act(e);
      }
    });
  },
};

export function openDebtForm(debt = null) {
  const s = store.get();
  const NEW = "__new__";
  const form = openForm({
    title: debt ? "Editar registro" : "Novo devedor",
    body: html`
      <div class="fields-2">
        ${field(
          "Pessoa",
          html`<select name="personId">
            ${options(s.people.map((p) => ({ value: p.id, label: p.name })), debt?.personId ?? ui.personId)}
            <option value="${NEW}" ${s.people.length ? "" : raw("selected")}>+ Nova pessoa…</option>
          </select>`
        )}
        ${field("Nome da nova pessoa", html`<input type="text" name="newPerson" maxlength="40" />`)}
      </div>
      <div class="fields-2">
        ${field("Valor", moneyInput("amount", debt?.amount))}
        ${field("Data", html`<input type="date" name="date" value="${debt?.date ?? todayISO()}" required />`)}
      </div>
      ${field("Descrição", html`<input type="text" name="description" value="${debt?.description ?? ""}" maxlength="120" placeholder="Ex.: Dinheiro emprestado" />`)}
      ${field("OBS", html`<input type="text" name="note" value="${debt?.note ?? ""}" maxlength="200" placeholder="Opcional" />`)}
      ${debt?.payments.length
        ? html`<div class="field"><span class="field-label">Pagamentos</span>
            ${debt.payments.map(
              (p) => html`<label class="check"><input type="checkbox" name="rm-${p.id}" /> Remover ${money(p.amount)} de ${dateLabel(p.date)}</label>`
            )}</div>`
        : ""}
      ${!debt ? html`<label class="check"><input type="checkbox" name="launch" /> Lançar nas saídas como “Emprestado”</label>` : ""}`,
    submitLabel: debt ? "Salvar" : "Adicionar",
    extra: debt && {
      label: raw(`${icon("trash").s} Excluir`),
      onClick: async (dlg) => {
        dlg.close();
        if (await confirmDialog(`Excluir “${debt.description}” de ${person(debt.personId)?.name}?`)) {
          store.commit((st) => (st.debts = st.debts.filter((d) => d.id !== debt.id)));
          toast("Registro excluído.");
        }
      },
    },
    onSubmit(f) {
      const amount = parseMoney(f.amount.value);
      if (!amount || amount <= 0) return "Informe um valor maior que zero.";
      if (!f.date.value) return "Informe a data.";
      let personId = f.personId.value;
      const newName = f.newPerson.value.trim();
      if (personId === NEW && !newName) return "Informe o nome da nova pessoa.";
      const description = f.description.value.trim() || "Dinheiro emprestado";
      store.commit((st) => {
        if (personId === NEW) {
          const existing = st.people.find((p) => p.name.toLowerCase() === newName.toLowerCase());
          personId = existing?.id ?? store.uid();
          if (!existing) st.people.push({ id: personId, name: newName });
        }
        const data = { personId, amount, date: f.date.value, description, note: f.note.value.trim() };
        if (debt) {
          const d = st.debts.find((x) => x.id === debt.id);
          Object.assign(d, data);
          d.payments = d.payments.filter((p) => !f[`rm-${p.id}`]?.checked);
        } else {
          st.debts.push({ id: store.uid(), payments: [], ...data });
          if (f.launch.checked) {
            const name = st.people.find((p) => p.id === personId).name;
            st.transactions.unshift({ id: store.uid(), type: "out", amount, date: data.date, categoryId: "emprestado", description: `Emprestei para ${name}`, note: description });
          }
        }
      });
      toast(debt ? "Registro salvo." : "Devedor adicionado.");
    },
  });

  // O campo de nome novo só aparece quando "+ Nova pessoa…" está escolhido
  const sel = form.personId;
  const newField = form.newPerson.closest(".field");
  const sync = () => (newField.hidden = sel.value !== NEW);
  sel.addEventListener("change", () => {
    sync();
    if (sel.value === NEW) form.newPerson.focus();
  });
  sync();
}

function openPaymentForm(debt) {
  const name = person(debt.personId)?.name ?? "";
  openForm({
    title: `Pagamento de ${name}`,
    body: html`
      <p class="field-hint" style="margin:0">${debt.description} · em aberto: <strong class="num">${money(store.debtOpen(debt))}</strong></p>
      <div class="fields-2">
        ${field("Valor pago", moneyInput("amount", store.debtOpen(debt)))}
        ${field("Data do pagamento", html`<input type="date" name="date" value="${todayISO()}" required />`)}
      </div>
      <label class="check"><input type="checkbox" name="launch" checked /> Lançar como entrada (“Recebimento de Dívida”)</label>`,
    submitLabel: "Registrar",
    onSubmit(f) {
      const amount = parseMoney(f.amount.value);
      if (!amount || amount <= 0) return "Informe um valor maior que zero.";
      if (!f.date.value) return "Informe a data.";
      store.commit((st) => {
        st.debts.find((d) => d.id === debt.id).payments.push({ id: store.uid(), date: f.date.value, amount });
        if (f.launch.checked)
          st.transactions.unshift({ id: store.uid(), type: "in", amount, date: f.date.value, categoryId: "divida", description: `${name} pagou: ${debt.description.toLowerCase()}`, note: "" });
      });
      toast(`Pagamento de ${money(amount)} registrado.`);
    },
  });
}
