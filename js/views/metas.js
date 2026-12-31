// Metas de economia: objetivo com valor e, se quiser, prazo. O progresso vem de aportes lançados
// aqui ou do saldo de uma conta do Guardado (último registro).
import * as store from "../store.js";
import { html, raw, icon, field, moneyInput, options, openForm, confirmDialog, toast } from "../ui.js";
import { money, parseMoney, dateLabel, todayISO, currentMonth } from "../format.js";

const ui = { status: "open" };

const find = (id) => store.get().goals.find((g) => g.id === id);
const accountName = (id) => store.get().accounts.find((a) => a.id === id)?.name ?? "conta excluída";

const monthsUntil = (iso) => {
  const [y, m] = iso.split("-").map(Number);
  const [cy, cm] = currentMonth().split("-").map(Number);
  return (y - cy) * 12 + (m - cm);
};

// Situação da meta: quanto tem, quanto falta e quanto guardar por mês até o prazo
export function goalInfo(g) {
  const saved = store.goalSaved(g);
  const left = Math.max(0, g.target - saved);
  const done = left === 0;
  const late = !done && !!g.deadline && g.deadline < todayISO();
  return {
    saved,
    left,
    done,
    late,
    // Arredonda para baixo: 99,9% não pode aparecer como 100%
    percent: Math.min(100, Math.max(0, Math.floor((saved / g.target) * 100))),
    perMonth: !done && g.deadline && !late ? Math.ceil(left / Math.max(1, monthsUntil(g.deadline))) : null,
  };
}

// Abertas primeiro, pelo prazo mais próximo; sem prazo vão para o fim
const byDeadline = (a, b) => (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999") || a.name.localeCompare(b.name);
export const openGoals = () => store.get().goals.filter((g) => !goalInfo(g).done).sort(byDeadline);

export const goalBar = (g) => {
  const i = goalInfo(g);
  return html`<div class="bar-track" role="progressbar" aria-label="Progresso de ${g.name}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${i.percent}">
    <div class="bar-fill ${i.done ? "is-done" : ""}" style="width:${i.percent}%"></div>
  </div>`;
};

function goalItem(g) {
  const i = goalInfo(g);
  const hints = [
    g.accountId ? `saldo de ${accountName(g.accountId)}` : null,
    g.deadline ? `até ${dateLabel(g.deadline)}` : "sem prazo",
    g.note || null,
  ].filter(Boolean);
  return html`<li class="goal ${i.done ? "is-muted" : ""}">
    <div class="goal-top">
      <div class="item-main clickable-area" data-goal="${g.id}" tabindex="0" role="button" aria-label="Editar ${g.name}">
        <span class="item-name">${g.name}
          ${i.done ? html` <span class="pill pill-ok">Concluída</span>` : i.late ? html` <span class="pill pill-bad">Atrasada</span>` : ""}</span>
        <span class="item-tag">${hints.join(" · ")}</span>
      </div>
      ${g.accountId
        ? ""
        : html`<button type="button" class="icon-btn" data-move="${g.id}" title="Guardar ou retirar" aria-label="Guardar ou retirar de ${g.name}">${icon("cash")}</button>`}
    </div>
    ${goalBar(g)}
    <div class="goal-foot">
      <span><span class="num">${money(i.saved)}</span> de <span class="num">${money(g.target)}</span> · ${i.percent}%</span>
      <span>${i.done
        ? ""
        : html`falta <span class="num">${money(i.left)}</span>${i.perMonth ? html` · <span class="num">${money(i.perMonth)}</span> por mês` : ""}`}</span>
    </div>
  </li>`;
}

export default {
  render() {
    const all = store.get().goals;
    const infos = all.map(goalInfo);
    const openCount = infos.filter((i) => !i.done).length;
    const sum = (key) => infos.reduce((a, i) => a + (i[key] ?? 0), 0);
    const next = openGoals().find((g) => g.deadline && !goalInfo(g).late);
    const list = all.filter((g) => ui.status === "all" || goalInfo(g).done === (ui.status === "done")).sort(byDeadline);

    return html`
      <header class="paper-intro">
        <div>
          <h1 class="reveal">Metas</h1>
          <p class="paper-lead">Quanto você quer juntar, até quando e quanto falta.</p>
        </div>
        <div class="intro-actions">
          <button type="button" class="btn btn-primary" data-new>${icon("plus")}Meta</button>
        </div>
      </header>
      <div class="paper-body">
        <div class="stats">
          <div class="stat"><span class="stat-label">Já guardado</span><span class="stat-value">${money(sum("saved"))}</span><span class="stat-hint">somando todas as metas</span></div>
          <div class="stat"><span class="stat-label">Falta juntar</span><span class="stat-value">${money(sum("left"))}</span><span class="stat-hint">${openCount} em andamento</span></div>
          <div class="stat"><span class="stat-label">Guardar por mês</span><span class="stat-value">${money(sum("perMonth"))}</span><span class="stat-hint">para cumprir os prazos</span></div>
          <div class="stat"><span class="stat-label">Próximo prazo</span><span class="stat-value stat-text">${next ? dateLabel(next.deadline) : "—"}</span><span class="stat-hint">${next?.name ?? "nenhuma meta com prazo"}</span></div>
        </div>
        <section class="paper-section">
          <h2 class="section-title">Suas metas <small>${all.length}</small></h2>
          ${all.length
            ? html`<div class="toolbar" style="margin-top:0">
                  <div class="view-toggle" role="group" aria-label="Situação">
                    ${[["open", "Em andamento"], ["done", "Concluídas"], ["all", "Todas"]].map(
                      ([v, l]) => html`<button type="button" data-status="${v}" aria-pressed="${ui.status === v}">${l}</button>`
                    )}
                  </div>
                </div>
                ${list.length ? html`<ul class="items goals">${list.map(goalItem)}</ul>` : html`<p class="empty">Nada por aqui com esse filtro.</p>`}`
            : html`<p class="empty">Nenhuma meta. Use o botão “Meta” para criar a primeira.</p>`}
        </section>
      </div>`;
  },

  mount(root) {
    root.querySelector("[data-new]").addEventListener("click", () => openGoalForm());
    const body = root.querySelector(".paper-body");
    body.addEventListener("click", (e) => {
      const st = e.target.closest("[data-status]");
      if (st) {
        ui.status = st.dataset.status;
        root.innerHTML = this.render().s;
        this.mount(root);
        root.querySelector(`[data-status="${ui.status}"]`).focus();
        return;
      }
      const move = e.target.closest("[data-move]");
      if (move) return openMoveForm(find(move.dataset.move));
      const goal = e.target.closest("[data-goal]");
      if (goal) openGoalForm(find(goal.dataset.goal));
    });
    body.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-goal]")) {
        e.preventDefault();
        e.target.click();
      }
    });
  },
};

export function openGoalForm(goal = null) {
  const s = store.get();
  // Uma conta serve a uma meta só: senão o mesmo dinheiro contaria duas vezes
  const taken = new Set(s.goals.filter((g) => g.id !== goal?.id).map((g) => g.accountId));
  const accounts = s.accounts.filter((a) => a.id === goal?.accountId || (!a.archived && !taken.has(a.id)));
  const form = openForm({
    title: goal ? "Editar meta" : "Nova meta",
    body: html`
      ${field("Nome", html`<input type="text" name="name" value="${goal?.name ?? ""}" maxlength="60" required placeholder="Ex.: Reserva de emergência" />`)}
      <div class="fields-2">
        ${field("Valor da meta", moneyInput("target", goal?.target))}
        ${field("Prazo", html`<input type="date" name="deadline" value="${goal?.deadline ?? ""}" />`, "Opcional. Mostra quanto guardar por mês.")}
      </div>
      ${field(
        "Como acompanhar",
        html`<select name="accountId">
          <option value="">Aportes lançados nesta tela</option>
          ${options(accounts.map((a) => ({ value: a.id, label: `Saldo de ${a.name} (Guardado)` })), goal?.accountId)}
        </select>`,
        "Pelo Guardado, o progresso é o último saldo registrado da conta."
      )}
      ${goal ? "" : field("Já tenho guardado", moneyInput("initial", null), "Opcional.")}
      ${field("OBS", html`<input type="text" name="note" value="${goal?.note ?? ""}" maxlength="200" placeholder="Opcional" />`)}
      ${goal?.deposits.length
        ? html`<div class="field"><span class="field-label">Movimentos</span>
            ${goal.deposits.map(
              (d) => html`<label class="check"><input type="checkbox" name="rm-${d.id}" /> Remover ${d.amount < 0 ? "retirada" : "aporte"} de ${money(Math.abs(d.amount))} em ${dateLabel(d.date)}</label>`
            )}</div>`
        : ""}`,
    submitLabel: goal ? "Salvar" : "Criar meta",
    extra: goal && {
      label: raw(`${icon("trash").s} Excluir`),
      onClick: async (dlg) => {
        dlg.close();
        if (await confirmDialog("A meta e os movimentos dela serão apagados. Lançamentos e saldos do Guardado não mudam.", { title: `Excluir “${goal.name}”` })) {
          store.commit((st) => (st.goals = st.goals.filter((g) => g.id !== goal.id)));
          toast("Meta excluída.");
        }
      },
    },
    onSubmit(f) {
      const name = f.name.value.trim();
      if (!name) return "Informe um nome.";
      const target = parseMoney(f.target.value);
      if (!target || target <= 0) return "Informe um valor maior que zero.";
      if (f.deadline.validity.badInput) return "Prazo inválido.";
      const accountId = f.accountId.value || null;
      const initialText = accountId ? "" : f.initial?.value.trim() ?? "";
      const initial = initialText ? parseMoney(initialText) : 0;
      if (initial == null || initial < 0) return "Valor já guardado inválido.";
      const kept = goal?.deposits.filter((d) => !f[`rm-${d.id}`]?.checked) ?? [];
      if (kept.reduce((a, d) => a + d.amount, 0) < 0) return "Sem esse aporte, as retiradas ficam maiores que o valor guardado.";
      const data = { name, target, deadline: f.deadline.value || null, accountId, note: f.note.value.trim(), deposits: kept };
      if (initial) data.deposits.push({ id: store.uid(), date: todayISO(), amount: initial });
      store.commit((st) => {
        if (goal) Object.assign(st.goals.find((g) => g.id === goal.id), data);
        else st.goals.push({ id: store.uid(), ...data });
      });
      toast(goal ? "Meta salva." : "Meta criada.");
    },
  });

  // "Já tenho guardado" só vale para meta acompanhada por aportes
  if (form.initial) {
    const box = form.initial.closest(".field");
    const sync = () => (box.hidden = !!form.accountId.value);
    form.accountId.addEventListener("change", sync);
    sync();
  }
}

function openMoveForm(goal) {
  const i = goalInfo(goal);
  openForm({
    title: goal.name,
    body: html`
      <p class="field-hint" style="margin:0">Guardado: <strong class="num">${money(i.saved)}</strong> · falta: <strong class="num">${money(i.left)}</strong></p>
      ${field("Movimento", html`<select name="kind"><option value="in">Guardar</option><option value="out">Retirar</option></select>`)}
      <div class="fields-2">
        ${field("Valor", moneyInput("amount", i.perMonth ?? null))}
        ${field("Data", html`<input type="date" name="date" value="${todayISO()}" required />`)}
      </div>
      <p class="field-hint" style="margin:0">Não vira entrada nem saída: o dinheiro continua sendo seu.</p>`,
    submitLabel: "Registrar",
    onSubmit(f) {
      const amount = parseMoney(f.amount.value);
      if (!amount || amount <= 0) return "Informe um valor maior que zero.";
      if (!f.date.value) return "Informe a data.";
      const out = f.kind.value === "out";
      if (out && amount > i.saved) return `Só há ${money(i.saved)} guardados nesta meta.`;
      store.commit((st) => st.goals.find((g) => g.id === goal.id).deposits.push({ id: store.uid(), date: f.date.value, amount: out ? -amount : amount }));
      const reached = !i.done && goalInfo(find(goal.id)).done;
      toast(reached ? `Meta “${goal.name}” concluída! 🎉` : `${out ? "Retirada" : "Aporte"} de ${money(amount)} registrad${out ? "a" : "o"}.`);
    },
  });
}
