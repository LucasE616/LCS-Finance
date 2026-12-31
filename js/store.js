// Estado do app, guardado só no localStorage deste navegador. Nada sai do aparelho.
// A estrutura segue as abas da planilha de controle:
//   Entradas e Saídas  -> transactions
//   Fixos-Previstos    -> bills + billValues (+ billNotes)
//   Cartões            -> cards + invoices (+ invoiceNotes)
//   Dinheiro Guardado  -> accounts + snapshots
//   Devedores          -> people + debts (com pagamentos parciais)
// Fora da planilha: metas de economia -> goals (com aportes ou ligadas a uma conta do Guardado)
// Os cadastros (categorias, contas fixas, cartões, bancos e pessoas) e as preferências
// ficam editáveis na tela Ajustes.
import { seed } from "./seed.js";

const KEY = "lcs-finance:data";
export const VERSION = 1;

let state = null;
const listeners = new Set();

export const uid = () => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36);

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const data = JSON.parse(raw);
      // Dados de exemplo da primeira versão do protótipo são descartados
      if (isValid(data) && !data.example) return (state = normalize(data));
    }
  } catch {}
  state = normalize(seed());
  persist();
  return state;
}

export const get = () => state;

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function onChange(fn) {
  listeners.add(fn);
}

// Toda mudança passa por aqui: altera, salva e redesenha a tela
export function commit(mutate) {
  mutate(state);
  const ok = persist();
  listeners.forEach((fn) => fn(ok));
}

export function isValid(d) {
  return (
    d &&
    d.version === VERSION &&
    ["categories", "transactions", "bills", "cards", "accounts", "snapshots", "people", "debts"].every((k) => Array.isArray(d[k])) &&
    ["billValues", "invoices"].every((k) => d[k] && typeof d[k] === "object") &&
    // As metas vieram depois: arquivos exportados antes delas continuam valendo
    (d.goals == null || Array.isArray(d.goals))
  );
}

export function replaceAll(data) {
  commit((s) => {
    Object.keys(s).forEach((k) => delete s[k]);
    Object.assign(s, normalize(data));
  });
}

export const ACCOUNT_TYPES = {
  corrente: "Conta corrente",
  digital: "Conta digital",
  poupanca: "Poupança",
  investimento: "Investimentos",
  dinheiro: "Dinheiro em espécie",
  outro: "Outro",
};

// Completa campos que versões anteriores não tinham, sem perder nada do que já existe
export function normalize(d) {
  d.settings ??= {};
  d.settings.billDay ??= d.billDay ?? 26;
  d.settings.hideValues ??= false;
  delete d.billDay;
  d.billNotes ??= {};
  d.invoiceNotes ??= {};
  const fixedCat = { academia: "saude", cabelo: "saude", dentista: "saude" };
  d.categories.forEach((c) => (c.kind ??= "both"));
  d.bills.forEach((b) => {
    b.categoryId ??= fixedCat[b.id] ?? "moradia";
    b.dueDay ??= d.settings.billDay;
    b.defaultAmount ??= null;
    b.archived ??= false;
  });
  d.cards.forEach((c) => {
    c.closingDay ??= null;
    c.dueDay ??= 10;
    c.limit ??= null;
    c.archived ??= false;
  });
  const accType = { xp: "investimento", xpi: "investimento", dinheiro: "dinheiro" };
  d.accounts.forEach((a) => {
    a.type ??= accType[a.id] ?? "digital";
    a.archived ??= false;
  });
  d.goals ??= [];
  d.goals.forEach((g) => {
    g.deadline ??= null;
    g.accountId ??= null;
    g.note ??= "";
    g.deposits ??= [];
  });
  return d;
}

// Coluna aparece se está ativa ou se ainda tem algum valor guardado (arquivar não apaga histórico)
export const visibleCols = (list, hasValue) => list.filter((x) => !x.archived || hasValue(x.id));

export function resetAll() {
  replaceAll(seed());
}

// --- Consultas usadas por várias telas ---------------------------------

export const category = (id) => state.categories.find((c) => c.id === id);

export function monthTotals(monthKey) {
  let income = 0;
  let expense = 0;
  for (const t of state.transactions) {
    if (!t.date.startsWith(monthKey)) continue;
    if (t.type === "in") income += t.amount;
    else expense += t.amount;
  }
  return { income, expense, balance: income - expense };
}

export const debtPaid = (debt) => debt.payments.reduce((sum, p) => sum + p.amount, 0);
export const debtOpen = (debt) => Math.max(0, debt.amount - debtPaid(debt));

export function snapshotTotal(snap) {
  return state.accounts.reduce((sum, a) => sum + (snap.values[a.id] || 0), 0);
}

export const sortedSnapshots = () => [...state.snapshots].sort((a, b) => a.date.localeCompare(b.date));

// Progresso da meta: soma dos aportes ou último saldo registrado da conta ligada a ela
export function goalSaved(goal, s = state) {
  if (!goal.accountId) return goal.deposits.reduce((sum, d) => sum + d.amount, 0);
  const last = [...s.snapshots].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  return last?.values[goal.accountId] || 0;
}

export function invoiceTotal(monthKey) {
  const row = state.invoices[monthKey] || {};
  const amount = (v) => (typeof v === "object" ? v.amount : v || 0);
  return state.cards.reduce((sum, c) => sum + amount(row[c.id]), 0);
}

export function billsTotal(monthKey) {
  const row = state.billValues[monthKey] || {};
  return state.bills.reduce((sum, b) => sum + (row[b.id]?.amount || 0), 0);
}

