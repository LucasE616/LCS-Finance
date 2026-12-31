// Ajustes: o painel administrativo. Cadastros (categorias, contas fixas, cartões, bancos e pessoas),
// preferências e dados. Arquivar esconde um item das telas sem apagar o histórico dele.
import * as store from "../store.js";
import { html, raw, icon, field, moneyInput, options, openForm, confirmDialog, toast } from "../ui.js";
import { money, parseMoney, todayISO } from "../format.js";

const SECTIONS = [
  ["categorias", "Categorias"],
  ["fixos", "Contas fixas"],
  ["cartoes", "Cartões"],
  ["bancos", "Bancos e contas"],
  ["pessoas", "Pessoas"],
  ["preferencias", "Preferências"],
  ["dados", "Dados"],
];
const KIND = { out: "Saída", in: "Entrada", both: "Entrada e saída" };

const sectionFromHash = () => {
  const sub = location.hash.replace(/^#\/?/, "").split("/")[1];
  return SECTIONS.some(([id]) => id === sub) ? sub : "categorias";
};

// --- Uso de cada cadastro (para avisar antes de excluir) ----------------------

function usage(key, id) {
  const s = store.get();
  if (key === "categories")
    return { tx: s.transactions.filter((t) => t.categoryId === id).length, bills: s.bills.filter((b) => b.categoryId === id).length };
  if (key === "bills") return { months: Object.values(s.billValues).filter((r) => r[id]).length };
  if (key === "cards") return { months: Object.values(s.invoices).filter((r) => r[id] != null).length };
  if (key === "accounts") return { snaps: s.snapshots.filter((x) => x.values[id] != null).length, goal: s.goals.find((g) => g.accountId === id) };
  if (key === "people") return { debts: s.debts.filter((d) => d.personId === id).length };
  return {};
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const dayInput = (name, value, required = false) =>
  html`<input type="number" name="${name}" min="1" max="31" step="1" inputmode="numeric" value="${value ?? ""}" ${required ? raw("required") : ""} />`;
const readDay = (input, required) => {
  const t = input.value.trim();
  if (!t) return required ? undefined : null;
  const n = Number(t);
  return Number.isInteger(n) && n >= 1 && n <= 31 ? n : undefined;
};
const archivedCheck = (item) =>
  html`<label class="check"><input type="checkbox" name="archived" ${item?.archived ? raw("checked") : ""} /> Arquivado (some das telas, mantém o histórico)</label>`;

function duplicate(list, id, name) {
  return list.some((x) => x.id !== id && x.name.trim().toLowerCase() === name.toLowerCase());
}

function saveItem(key, item, data, label) {
  store.commit((st) => {
    if (item) Object.assign(st[key].find((x) => x.id === item.id), data);
    else st[key].push({ id: store.uid(), ...data });
  });
  toast(item ? `${label} salvo.` : `${label} cadastrado.`);
}

async function removeItem(key, item, message, cleanup) {
  if (!(await confirmDialog(message, { title: `Excluir “${item.name}”` }))) return;
  store.commit((st) => {
    st[key] = st[key].filter((x) => x.id !== item.id);
    cleanup?.(st);
  });
  toast(`“${item.name}” excluído.`);
}

// --- Formulários (usados aqui e nas outras telas) ---------------------------------

export function openCategoryForm(cat = null) {
  const s = store.get();
  openForm({
    title: cat ? "Editar categoria" : "Nova categoria",
    body: html`
      ${field("Nome", html`<input type="text" name="name" value="${cat?.name ?? ""}" maxlength="40" required placeholder="Ex.: Pets" />`)}
      ${field("Usada em", html`<select name="kind">${options(Object.entries(KIND).map(([value, label]) => ({ value, label })), cat?.kind ?? "out")}</select>`)}`,
    extra: cat && { label: raw(`${icon("trash").s} Excluir`), onClick: (dlg) => (dlg.close(), deleteCategory(cat)) },
    onSubmit(f) {
      const name = f.name.value.trim();
      if (!name) return "Informe um nome.";
      if (duplicate(s.categories, cat?.id, name)) return "Já existe uma categoria com esse nome.";
      saveItem("categories", cat, { name, kind: f.kind.value }, "Categoria");
    },
  });
}

function deleteCategory(cat) {
  const s = store.get();
  const u = usage("categories", cat.id);
  const others = s.categories.filter((c) => c.id !== cat.id);
  if (!u.tx && !u.bills) return removeItem("categories", cat, "A categoria não é usada em nenhum lançamento.");
  if (!others.length) return toast("Cadastre outra categoria antes de excluir esta.");
  openForm({
    title: `Excluir “${cat.name}”`,
    body: html`
      <p class="field-hint" style="margin:0">Ela é usada em ${plural(u.tx, "lançamento", "lançamentos")}${u.bills ? ` e ${plural(u.bills, "conta fixa", "contas fixas")}` : ""}. Para onde eles vão?</p>
      ${field("Mover para", html`<select name="target">${options(others.map((c) => ({ value: c.id, label: c.name })), others.find((c) => c.id === "outros")?.id)}</select>`)}`,
    submitLabel: "Mover e excluir",
    onSubmit(f) {
      const target = f.target.value;
      store.commit((st) => {
        st.transactions.forEach((t) => t.categoryId === cat.id && (t.categoryId = target));
        st.bills.forEach((b) => b.categoryId === cat.id && (b.categoryId = target));
        st.categories = st.categories.filter((c) => c.id !== cat.id);
      });
      toast(`Categoria excluída; itens movidos para “${store.category(target)?.name}”.`);
    },
  });
}

export function openBillForm(bill = null) {
  const s = store.get();
  const cats = s.categories.filter((c) => c.kind !== "in");
  openForm({
    title: bill ? "Editar conta fixa" : "Nova conta fixa",
    body: html`
      ${field("Nome", html`<input type="text" name="name" value="${bill?.name ?? ""}" maxlength="40" required placeholder="Ex.: Aluguel" />`)}
      ${field("Categoria", html`<select name="categoryId">${options(cats.map((c) => ({ value: c.id, label: c.name })), bill?.categoryId ?? "moradia")}</select>`)}
      <div class="fields-2">
        ${field("Dia de vencimento", dayInput("dueDay", bill?.dueDay ?? s.settings.billDay, true))}
        ${field("Valor padrão", moneyInput("defaultAmount", bill?.defaultAmount), "Usado para preencher as previsões.")}
      </div>
      ${bill ? archivedCheck(bill) : ""}`,
    extra: bill && {
      label: raw(`${icon("trash").s} Excluir`),
      onClick: (dlg) => {
        dlg.close();
        const n = usage("bills", bill.id).months;
        removeItem(
          "bills",
          bill,
          n ? `Os valores dela em ${plural(n, "mês", "meses")} também serão apagados. Para só esconder, use “Arquivado”.` : "A conta não tem valores lançados.",
          (st) => Object.values(st.billValues).forEach((r) => delete r[bill.id])
        );
      },
    },
    onSubmit(f) {
      const name = f.name.value.trim();
      if (!name) return "Informe um nome.";
      if (duplicate(s.bills, bill?.id, name)) return "Já existe uma conta fixa com esse nome.";
      const dueDay = readDay(f.dueDay, true);
      if (dueDay === undefined) return "Dia de vencimento entre 1 e 31.";
      const t = f.defaultAmount.value.trim();
      const defaultAmount = t ? parseMoney(t) : null;
      if (t && (defaultAmount == null || defaultAmount < 0)) return "Valor padrão inválido.";
      saveItem("bills", bill, { name, categoryId: f.categoryId.value, dueDay, defaultAmount, archived: !!f.archived?.checked }, "Conta fixa");
    },
  });
}

export function openCardForm(card = null) {
  const s = store.get();
  openForm({
    title: card ? "Editar cartão" : "Novo cartão",
    body: html`
      ${field("Nome", html`<input type="text" name="name" value="${card?.name ?? ""}" maxlength="40" required placeholder="Ex.: Nubank" />`)}
      <div class="fields-2">
        ${field("Dia de fechamento", dayInput("closingDay", card?.closingDay), "Opcional.")}
        ${field("Dia de vencimento", dayInput("dueDay", card?.dueDay ?? 10, true))}
      </div>
      ${field("Limite", moneyInput("limit", card?.limit), "Opcional. Mostra quanto da fatura usa do limite.")}
      ${card ? archivedCheck(card) : ""}`,
    extra: card && {
      label: raw(`${icon("trash").s} Excluir`),
      onClick: (dlg) => {
        dlg.close();
        const n = usage("cards", card.id).months;
        removeItem(
          "cards",
          card,
          n ? `As faturas dele em ${plural(n, "mês", "meses")} também serão apagadas. Para só esconder, use “Arquivado”.` : "O cartão não tem faturas lançadas.",
          (st) => Object.values(st.invoices).forEach((r) => delete r[card.id])
        );
      },
    },
    onSubmit(f) {
      const name = f.name.value.trim();
      if (!name) return "Informe um nome.";
      if (duplicate(s.cards, card?.id, name)) return "Já existe um cartão com esse nome.";
      const closingDay = readDay(f.closingDay, false);
      const dueDay = readDay(f.dueDay, true);
      if (closingDay === undefined || dueDay === undefined) return "Dias entre 1 e 31.";
      const t = f.limit.value.trim();
      const limit = t ? parseMoney(t) : null;
      if (t && (limit == null || limit <= 0)) return "Limite inválido.";
      saveItem("cards", card, { name, closingDay, dueDay, limit, archived: !!f.archived?.checked }, "Cartão");
    },
  });
}

export function openAccountForm(acc = null) {
  const s = store.get();
  openForm({
    title: acc ? "Editar banco ou conta" : "Novo banco ou conta",
    body: html`
      ${field("Nome", html`<input type="text" name="name" value="${acc?.name ?? ""}" maxlength="40" required placeholder="Ex.: Caixa" />`)}
      ${field("Tipo", html`<select name="type">${options(Object.entries(store.ACCOUNT_TYPES).map(([value, label]) => ({ value, label })), acc?.type ?? "digital")}</select>`)}
      ${acc ? archivedCheck(acc) : ""}`,
    extra: acc && {
      label: raw(`${icon("trash").s} Excluir`),
      onClick: (dlg) => {
        dlg.close();
        const { snaps: n, goal } = usage("accounts", acc.id);
        removeItem(
          "accounts",
          acc,
          (n ? `Os saldos dela em ${plural(n, "registro", "registros")} do Guardado também serão apagados. Para só esconder, use “Arquivado”.` : "A conta não tem saldos registrados.") +
            (goal ? ` A meta “${goal.name}” passa a ser acompanhada por aportes, começando do saldo atual.` : ""),
          (st) => {
            st.goals.forEach((g) => {
              if (g.accountId !== acc.id) return;
              const amount = store.goalSaved(g, st);
              Object.assign(g, { accountId: null, deposits: amount > 0 ? [{ id: store.uid(), date: todayISO(), amount }] : [] });
            });
            st.snapshots.forEach((x) => delete x.values[acc.id]);
          }
        );
      },
    },
    onSubmit(f) {
      const name = f.name.value.trim();
      if (!name) return "Informe um nome.";
      if (duplicate(s.accounts, acc?.id, name)) return "Já existe uma conta com esse nome.";
      saveItem("accounts", acc, { name, type: f.type.value, archived: !!f.archived?.checked }, "Conta");
    },
  });
}

export function openPersonForm(person = null) {
  const s = store.get();
  openForm({
    title: person ? "Editar pessoa" : "Nova pessoa",
    body: field("Nome", html`<input type="text" name="name" value="${person?.name ?? ""}" maxlength="40" required />`),
    extra: person && {
      label: raw(`${icon("trash").s} Excluir`),
      onClick: (dlg) => {
        dlg.close();
        const n = usage("people", person.id).debts;
        removeItem(
          "people",
          person,
          n ? `${plural(n, "registro", "registros")} de dívida dessa pessoa também serão apagados.` : "Não há registros de dívida dessa pessoa.",
          (st) => (st.debts = st.debts.filter((d) => d.personId !== person.id))
        );
      },
    },
    onSubmit(f) {
      const name = f.name.value.trim();
      if (!name) return "Informe um nome.";
      if (duplicate(s.people, person?.id, name)) return "Já existe uma pessoa com esse nome.";
      saveItem("people", person, { name }, "Pessoa");
    },
  });
}

const FORMS = { categories: openCategoryForm, bills: openBillForm, cards: openCardForm, accounts: openAccountForm, people: openPersonForm };

// --- Lista de cadastro com editar e reordenar ---------------------------------------

function list(key, items, tags, empty) {
  if (!items.length) return html`<p class="empty">${empty}</p>`;
  return html`<ul class="items">
    ${items.map(
      (x, i) => html`<li class="${x.archived ? "is-muted" : ""}">
        <div class="item-main clickable-area" data-edit="${key}|${x.id}" tabindex="0" role="button" aria-label="Editar ${x.name}">
          <span class="item-name">${x.name}${x.archived ? html` <span class="pill">arquivado</span>` : ""}</span>
          <span class="item-tag">${tags(x)}</span>
        </div>
        <button type="button" class="icon-btn" data-move="${key}|${x.id}|-1" aria-label="Subir ${x.name}" ${i === 0 ? raw("disabled") : ""}>${icon("up")}</button>
        <button type="button" class="icon-btn" data-move="${key}|${x.id}|1" aria-label="Descer ${x.name}" ${i === items.length - 1 ? raw("disabled") : ""}>${icon("down")}</button>
        <button type="button" class="icon-btn" data-edit="${key}|${x.id}" aria-label="Editar ${x.name}">${icon("edit")}</button>
      </li>`
    )}
  </ul>`;
}

const head = (title, lead, key, addLabel) => html`
  <h2 class="section-title">${title}${key ? html`<button type="button" class="btn btn-small" data-add="${key}">${icon("plus")}${addLabel}</button>` : ""}</h2>
  <p class="paper-lead settings-lead">${lead}</p>`;

function sectionHtml(id) {
  const s = store.get();
  const catName = (cid) => store.category(cid)?.name ?? "sem categoria";
  switch (id) {
    case "categorias":
      return html`${head("Categorias", "Usadas nos lançamentos e nas contas fixas. A ordem aqui é a ordem das listas.", "categories", "Categoria")}
        ${list("categories", s.categories, (c) => `${KIND[c.kind]} · ${plural(usage("categories", c.id).tx, "lançamento", "lançamentos")}`, "Nenhuma categoria.")}`;
    case "fixos":
      return html`${head("Contas fixas", "Viram as colunas da tela Fixos. O valor padrão preenche as previsões dos próximos meses.", "bills", "Conta fixa")}
        ${list(
          "bills",
          s.bills,
          (b) => `#${catName(b.categoryId)} · vence dia ${b.dueDay}${b.defaultAmount ? ` · padrão ${money(b.defaultAmount)}` : ""}`,
          "Nenhuma conta fixa cadastrada."
        )}`;
    case "cartoes":
      return html`${head("Cartões", "Viram as colunas da tela Cartões. O vencimento define a data do pagamento lançado nas saídas.", "cards", "Cartão")}
        ${list(
          "cards",
          s.cards,
          (c) => [c.closingDay ? `fecha dia ${c.closingDay}` : null, `vence dia ${c.dueDay}`, c.limit ? `limite ${money(c.limit)}` : null].filter(Boolean).join(" · "),
          "Nenhum cartão cadastrado."
        )}`;
    case "bancos":
      return html`${head("Bancos e contas", "Onde o dinheiro fica guardado. Viram as colunas da tela Guardado.", "accounts", "Banco ou conta")}
        ${list("accounts", s.accounts, (a) => `${store.ACCOUNT_TYPES[a.type] ?? "Outro"} · ${plural(usage("accounts", a.id).snaps, "registro", "registros")}`, "Nenhuma conta cadastrada.")}`;
    case "pessoas":
      return html`${head("Pessoas", "Quem aparece na tela Devedores. Também dá para cadastrar direto ao registrar um empréstimo.", "people", "Pessoa")}
        ${list(
          "people",
          s.people,
          (p) => {
            const open = s.debts.filter((d) => d.personId === p.id).reduce((a, d) => a + store.debtOpen(d), 0);
            return `${plural(usage("people", p.id).debts, "registro", "registros")}${open ? ` · deve ${money(open)}` : ""}`;
          },
          "Nenhuma pessoa cadastrada."
        )}`;
    case "preferencias":
      return html`${head("Preferências", "Ajustes gerais do app, guardados neste navegador.")}
        <form class="settings-form" data-prefs novalidate>
          <div class="fields-2">
            ${field("Vencimento padrão das contas fixas", dayInput("billDay", s.settings.billDay, true), "Dia sugerido ao cadastrar uma conta fixa nova.")}
          </div>
          <label class="check"><input type="checkbox" name="applyAll" /> Aplicar esse dia a todas as contas fixas já cadastradas</label>
          <label class="check"><input type="checkbox" name="hideValues" ${s.settings.hideValues ? raw("checked") : ""} /> Ocultar valores na tela (borrados até passar o mouse)</label>
          <p class="form-error" role="alert" hidden></p>
          <div><button type="submit" class="btn btn-primary">Salvar preferências</button></div>
        </form>
        <p class="field-hint">O tema (claro, escuro ou do sistema) fica no botão de sol/lua do cabeçalho.</p>`;
    case "dados": {
      const counts = [
        [s.transactions.length, "lançamentos"],
        [Object.values(s.billValues).reduce((a, r) => a + Object.keys(r).length, 0), "valores de contas fixas"],
        [Object.values(s.invoices).reduce((a, r) => a + Object.keys(r).length, 0), "faturas"],
        [s.snapshots.length, "registros de saldo"],
        [s.goals.length, "metas"],
        [s.debts.length, "registros de devedores"],
      ];
      return html`${head("Dados", "Tudo fica só neste navegador. Exporte de vez em quando para ter uma cópia ou levar para outro aparelho.")}
        <ul class="items">${counts.map(([n, l]) => html`<li class="is-muted"><div class="item-main"><span class="item-name">${l}</span></div><span class="num">${n}</span></li>`)}</ul>
        <div class="toolbar">
          <button type="button" class="btn" data-run="export">${icon("download")}Exportar (JSON)</button>
          <button type="button" class="btn" data-run="import">Importar</button>
          <button type="button" class="btn btn-ghost btn-danger" data-run="reset">${icon("trash")}Apagar tudo</button>
        </div>`;
    }
  }
}

export default {
  render() {
    const current = sectionFromHash();
    return html`
      <header class="paper-intro">
        <div>
          <h1 class="reveal">Ajustes</h1>
          <p class="paper-lead">Cadastros, preferências e dados do LCS Finance.</p>
        </div>
      </header>
      <div class="paper-body settings">
        <nav class="toc settings-nav" aria-label="Seções dos ajustes">
          <ul>${SECTIONS.map(([id, label]) => html`<li><a href="#/ajustes/${id}" ${id === current ? raw('aria-current="true"') : ""}>${label}</a></li>`)}</ul>
        </nav>
        <section class="paper-section settings-content">${sectionHtml(current)}</section>
      </div>`;
  },

  mount(root) {
    const body = root.querySelector(".settings-content");
    const find = (key, id) => store.get()[key].find((x) => x.id === id);
    body.addEventListener("click", (e) => {
      const add = e.target.closest("[data-add]");
      if (add) return FORMS[add.dataset.add]();
      const edit = e.target.closest("[data-edit]");
      if (edit) {
        const [key, id] = edit.dataset.edit.split("|");
        return FORMS[key](find(key, id));
      }
      const move = e.target.closest("[data-move]");
      if (move) {
        const [key, id, dir] = move.dataset.move.split("|");
        store.commit((st) => {
          const i = st[key].findIndex((x) => x.id === id);
          const j = i + Number(dir);
          if (i < 0 || j < 0 || j >= st[key].length) return;
          [st[key][i], st[key][j]] = [st[key][j], st[key][i]];
        });
        return;
      }
      const run = e.target.closest("[data-run]");
      if (run) document.querySelector(`[data-action="${run.dataset.run}"]`)?.click();
    });
    body.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && e.target.matches(".clickable-area[data-edit]")) {
        e.preventDefault();
        e.target.click();
      }
    });
    body.querySelector("[data-prefs]")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const f = e.target;
      const day = readDay(f.billDay, true);
      if (day === undefined) {
        const err = f.querySelector(".form-error");
        err.textContent = "Dia entre 1 e 31.";
        err.hidden = false;
        return;
      }
      store.commit((st) => {
        st.settings.billDay = day;
        st.settings.hideValues = f.hideValues.checked;
        if (f.applyAll.checked) st.bills.forEach((b) => (b.dueDay = day));
      });
      toast("Preferências salvas.");
    });
  },
};
