// Estado do app, guardado só no localStorage deste navegador. Nada sai do aparelho.
// A estrutura segue as abas da planilha de controle:
//   Entradas e Saídas  -> transactions
//   Fixos-Previstos    -> bills + billValues (+ billNotes)
//   Cartões            -> cards + invoices (+ invoiceNotes)
//   Dinheiro Guardado  -> accounts + snapshots
//   Devedores          -> people + debts (com pagamentos parciais)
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
      if (isValid(data)) return (state = data);
    }
  } catch {}
  state = seed();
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
    ["billValues", "invoices"].every((k) => d[k] && typeof d[k] === "object")
  );
}

export function replaceAll(data) {
  commit((s) => {
    Object.keys(s).forEach((k) => delete s[k]);
    Object.assign(s, data);
  });
}

export function resetToExample() {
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

export function invoiceTotal(monthKey) {
  const row = state.invoices[monthKey] || {};
  const amount = (v) => (typeof v === "object" ? v.amount : v || 0);
  return state.cards.reduce((sum, c) => sum + amount(row[c.id]), 0);
}

export function billsTotal(monthKey) {
  const row = state.billValues[monthKey] || {};
  return state.bills.reduce((sum, b) => sum + (row[b.id]?.amount || 0), 0);
}

// Começar do zero: mantém categorias, contas fixas, cartões e contas (as colunas da planilha)
// e apaga lançamentos, valores, registros e devedores.
export function startEmpty() {
  commit((s) => {
    s.example = false;
    s.transactions = [];
    s.billValues = {};
    s.billNotes = {};
    s.invoices = {};
    s.invoiceNotes = {};
    s.snapshots = [];
    s.people = [];
    s.debts = [];
  });
}
