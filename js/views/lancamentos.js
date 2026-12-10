// Aba "Entradas e Saídas": Data, Entradas, Saídas, Categoria, Descrição e OBS.
import * as store from "../store.js";
import { html, raw, icon, field, moneyInput, options, openForm, confirmDialog, toast } from "../ui.js";
import { money, parseMoney, monthLabel, addMonths, currentMonth, todayISO, dayHeading, fold, dateLabel } from "../format.js";

const ui = { month: currentMonth(), type: "all", categoryId: "", query: "" };

export const monthNav = (label, prevLabel = "Mês anterior", nextLabel = "Próximo mês") => html`
  <div class="month-nav">
    <button type="button" class="icon-btn" data-nav="-1" aria-label="${prevLabel}">${icon("left")}</button>
    <span class="month-label" aria-live="polite">${label}</span>
    <button type="button" class="icon-btn" data-nav="1" aria-label="${nextLabel}">${icon("right")}</button>
  </div>`;

function filtered() {
  const q = fold(ui.query.trim());
  return store
    .get()
    .transactions.filter(
      (t) =>
        t.date.startsWith(ui.month) &&
        (ui.type === "all" || t.type === ui.type) &&
        (!ui.categoryId || t.categoryId === ui.categoryId) &&
        (!q || fold(`${t.description} ${t.note} ${store.category(t.categoryId)?.name}`).includes(q))
    )
    .sort((a, b) => b.date.localeCompare(a.date) || a.description.localeCompare(b.description));
}

export function txItem(t, { showDate = false } = {}) {
  const cat = store.category(t.categoryId);
  return html`<li class="clickable ${t.type === "in" ? "is-in" : ""}" data-tx="${t.id}" tabindex="0" role="button"
      aria-label="Editar ${t.description}">
    <div class="item-main">
      <span class="item-name">${t.description || "(sem descrição)"}</span>
      <span class="item-tag">#${cat?.name ?? "sem categoria"}${showDate ? ` · ${dateLabel(t.date)}` : ""}${t.note ? ` · ${t.note}` : ""}</span>
    </div>
    <span class="item-value num ${t.type === "in" ? "pos" : ""}">${t.type === "in" ? "+" : "−"} ${money(t.amount)}</span>
  </li>`;
}

function listPart() {
  const list = filtered();
  if (!list.length) return html`<p class="empty">Nenhum lançamento ${ui.query || ui.categoryId || ui.type !== "all" ? "com esses filtros" : "neste mês"}.</p>`;
  const days = new Map();
  list.forEach((t) => (days.has(t.date) ? days.get(t.date).push(t) : days.set(t.date, [t])));
  return html`${[...days].map(
    ([d, items]) => html`<h3 class="day-head">${dayHeading(d)}</h3>
      <ul class="items">${items.map((t) => txItem(t))}</ul>`
  )}`;
}

function statsPart() {
  const list = filtered();
  const income = list.filter((t) => t.type === "in").reduce((s, t) => s + t.amount, 0);
  const expense = list.filter((t) => t.type === "out").reduce((s, t) => s + t.amount, 0);
  const bal = income - expense;
  return html`
    <div class="stat"><span class="stat-label">Entradas</span><span class="stat-value pos">${money(income)}</span></div>
    <div class="stat"><span class="stat-label">Saídas</span><span class="stat-value">${money(expense)}</span></div>
    <div class="stat"><span class="stat-label">Saldo</span><span class="stat-value ${bal < 0 ? "neg" : ""}">${money(bal)}</span></div>
    <div class="stat"><span class="stat-label">Lançamentos</span><span class="stat-value">${list.length}</span></div>`;
}

export default {
  render() {
    const cats = store.get().categories;
    return html`
      <header class="paper-intro">
        <div>
          <h1 class="reveal">Lançamentos</h1>
          <p class="paper-lead">Entradas e saídas do dia a dia, por categoria.</p>
        </div>
        <div class="intro-actions">
          <button type="button" class="btn" data-new="in">${icon("plus")}Entrada</button>
          <button type="button" class="btn btn-primary" data-new="out">${icon("plus")}Saída</button>
        </div>
      </header>
      <div class="paper-body">
        <div class="toolbar">
          ${monthNav(monthLabel(ui.month))}
          <div class="view-toggle" role="group" aria-label="Tipo">
            ${[["all", "Todos"], ["in", "Entradas"], ["out", "Saídas"]].map(
              ([v, l]) => html`<button type="button" data-type="${v}" aria-pressed="${ui.type === v}">${l}</button>`
            )}
          </div>
          <select data-filter="category" aria-label="Categoria">
            <option value="">Todas as categorias</option>
            ${options(cats.map((c) => ({ value: c.id, label: c.name })), ui.categoryId)}
          </select>
          <input class="grow" type="search" data-filter="query" placeholder="Buscar descrição ou OBS…" aria-label="Buscar" value="${ui.query}" />
        </div>
        <div class="stats" data-part="stats">${statsPart()}</div>
        <div data-part="list">${listPart()}</div>
      </div>`;
  },

  mount(root) {
    const refresh = () => {
      root.querySelector('[data-part="list"]').innerHTML = listPart().s;
      root.querySelector('[data-part="stats"]').innerHTML = statsPart().s;
    };
    root.querySelectorAll("[data-nav]").forEach((b) =>
      b.addEventListener("click", () => {
        ui.month = addMonths(ui.month, Number(b.dataset.nav));
        root.querySelector(".month-label").textContent = monthLabel(ui.month);
        refresh();
      })
    );
    root.querySelectorAll("[data-type]").forEach((b) =>
      b.addEventListener("click", () => {
        ui.type = b.dataset.type;
        root.querySelectorAll("[data-type]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        refresh();
      })
    );
    root.querySelector('[data-filter="category"]').addEventListener("change", (e) => {
      ui.categoryId = e.target.value;
      refresh();
    });
    root.querySelector('[data-filter="query"]').addEventListener("input", (e) => {
      ui.query = e.target.value;
      refresh();
    });
    root.querySelectorAll("[data-new]").forEach((b) =>
      b.addEventListener("click", () => openTransactionForm(null, { type: b.dataset.new, date: defaultDate() }))
    );
    bindTxList(root.querySelector(".paper-body"));
  },
};

// Data padrão ao lançar: hoje, ou o dia 1 do mês que está aberto na tela
function defaultDate() {
  const today = todayISO();
  return today.startsWith(ui.month) ? today : `${ui.month}-01`;
}

// Clique ou Enter num lançamento abre a edição (usado também no Resumo).
// Liga num elemento recriado a cada render, nunca no #view, para não acumular ouvintes.
export function bindTxList(root) {
  root.addEventListener("click", (e) => {
    const li = e.target.closest("[data-tx]");
    if (li) openTransactionForm(store.get().transactions.find((t) => t.id === li.dataset.tx));
  });
  root.addEventListener("keydown", (e) => {
    const li = e.target.closest("[data-tx]");
    if (li && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      li.click();
    }
  });
}

export function openTransactionForm(tx = null, defaults = {}) {
  const s = store.get();
  let type = tx?.type ?? defaults.type ?? "out";
  const catOptions = (t, selected) =>
    options(
      s.categories.filter((c) => c.kind === t || c.kind === "both").map((c) => ({ value: c.id, label: c.name })),
      selected
    );
  const firstCat = (t) => s.categories.find((c) => c.kind === t || c.kind === "both")?.id;

  const form = openForm({
    title: tx ? "Editar lançamento" : type === "in" ? "Nova entrada" : "Nova saída",
    body: html`
      <div class="segmented" role="group" aria-label="Tipo">
        <button type="button" data-kind="out" aria-pressed="${type === "out"}">Saída</button>
        <button type="button" data-kind="in" aria-pressed="${type === "in"}">Entrada</button>
      </div>
      <div class="fields-2">
        ${field("Valor", moneyInput("amount", tx?.amount ?? defaults.amount, "required"))}
        ${field("Data", html`<input type="date" name="date" value="${tx?.date ?? defaults.date ?? todayISO()}" required />`)}
      </div>
      ${field("Categoria", html`<select name="categoryId">${catOptions(type, tx?.categoryId ?? defaults.categoryId ?? firstCat(type))}</select>`)}
      ${field("Descrição", html`<input type="text" name="description" value="${tx?.description ?? defaults.description ?? ""}" maxlength="120" placeholder="Ex.: Mercado" />`)}
      ${field("OBS", html`<input type="text" name="note" value="${tx?.note ?? ""}" maxlength="200" placeholder="Opcional" />`)}`,
    submitLabel: tx ? "Salvar" : "Lançar",
    extra: tx && {
      label: raw(`${icon("trash").s} Excluir`),
      onClick: async (dlg) => {
        dlg.close();
        if (await confirmDialog(`Excluir “${tx.description}” de ${money(tx.amount)}?`)) {
          store.commit((st) => (st.transactions = st.transactions.filter((t) => t.id !== tx.id)));
          toast("Lançamento excluído.");
        }
      },
    },
    onSubmit(f) {
      const amount = parseMoney(f.amount.value);
      if (!amount || amount <= 0) return "Informe um valor maior que zero.";
      if (!f.date.value) return "Informe a data.";
      const data = {
        type,
        amount,
        date: f.date.value,
        categoryId: f.categoryId.value,
        description: f.description.value.trim(),
        note: f.note.value.trim(),
      };
      store.commit((st) => {
        if (tx) Object.assign(st.transactions.find((t) => t.id === tx.id), data);
        else st.transactions.unshift({ id: store.uid(), ...data });
      });
      toast(tx ? "Lançamento salvo." : `${type === "in" ? "Entrada" : "Saída"} de ${money(amount)} lançada.`);
    },
  });

  form.querySelectorAll("[data-kind]").forEach((b) =>
    b.addEventListener("click", () => {
      type = b.dataset.kind;
      form.querySelectorAll("[data-kind]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      const sel = form.categoryId;
      const keep = [...sel.options].some((o) => o.value === sel.value) && s.categories.find((c) => c.id === sel.value)?.kind === "both";
      sel.innerHTML = catOptions(type, keep ? sel.value : firstCat(type)).map((o) => o.s).join("");
      if (!tx) document.getElementById("modal-title").textContent = type === "in" ? "Nova entrada" : "Nova saída";
    })
  );
}
