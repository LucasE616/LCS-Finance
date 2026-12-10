// Dinheiro sempre em centavos (inteiros) para não acumular erro de ponto flutuante.
// Datas em texto ISO "AAAA-MM-DD" e meses em "AAAA-MM", no fuso do aparelho.

const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const NUM = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const money = (cents) => BRL.format((cents || 0) / 100);
export const moneyPlain = (cents) => NUM.format((cents || 0) / 100);
export const moneyShort = (cents) => {
  const v = Math.abs(cents || 0) / 100;
  const sign = cents < 0 ? "-" : "";
  if (v >= 1000) return `${sign}${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`;
  return `${sign}${Math.round(v)}`;
};

// Aceita "1.234,56", "1234,56", "1234.56", "R$ 12" e "12,5"
export function parseMoney(text) {
  let s = String(text ?? "").trim().replace(/[R$\s ]/g, "");
  if (!s) return null;
  const negative = s.startsWith("-");
  s = s.replace(/^[-+]/, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if ((s.match(/\./g) || []).length > 1 || /^\d{1,3}\.\d{3}$/.test(s)) s = s.replace(/\./g, "");
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const cents = Math.round(Number(s) * 100);
  return negative ? -cents : cents;
}

export const toInput = (cents) => (cents == null ? "" : NUM.format(cents / 100).replace(/\./g, ""));

export const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const WEEKDAYS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

const pad = (n) => String(n).padStart(2, "0");
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export const currentMonth = () => todayISO().slice(0, 7);
export const monthOf = (iso) => iso.slice(0, 7);
export const yearOf = (key) => Number(key.slice(0, 4));

export function addMonths(key, n) {
  const [y, m] = key.split("-").map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${pad((t % 12) + 1)}`;
}

export function monthsOfYear(year) {
  return MONTHS.map((_, i) => `${year}-${pad(i + 1)}`);
}

export function daysInMonth(key) {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m, 0).getDate();
}

export function monthLabel(key) {
  const [y, m] = key.split("-").map(Number);
  return cap(`${MONTHS[m - 1]} de ${y}`);
}
export const monthName = (key) => cap(MONTHS[Number(key.slice(5, 7)) - 1]);
export const monthShort = (key) => `${MONTHS[Number(key.slice(5, 7)) - 1].slice(0, 3)}/${key.slice(2, 4)}`;

export function dateLabel(iso) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function dayHeading(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const wd = WEEKDAYS[new Date(y, m - 1, d).getDay()];
  return `${cap(wd)}, ${d} de ${MONTHS[m - 1]}`;
}

// Normaliza texto para busca: sem acento e em minúsculas
export const fold = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
