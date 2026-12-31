// Ponto de entrada: rotas por hash (#/resumo...), tema, paleta Ctrl K, atalhos e PWA.
import * as store from "./store.js";
import { toast, confirmDialog, html } from "./ui.js";
import { wireCharts } from "./charts.js";
import { fold, todayISO } from "./format.js";
import resumo from "./views/resumo.js";
import lancamentos, { openTransactionForm } from "./views/lancamentos.js";
import fixos from "./views/fixos.js";
import cartoes from "./views/cartoes.js";
import guardado, { openSnapshotForm } from "./views/guardado.js";
import devedores, { openDebtForm } from "./views/devedores.js";
import metas, { openGoalForm } from "./views/metas.js";
import ajustes, { openCategoryForm, openBillForm, openCardForm, openAccountForm } from "./views/ajustes.js";

const ROUTES = { resumo, lancamentos, fixos, cartoes, guardado, metas, devedores, ajustes };
const TITLES = {
  resumo: "Resumo",
  lancamentos: "Lançamentos",
  fixos: "Fixos e previstos",
  cartoes: "Cartões",
  guardado: "Dinheiro guardado",
  metas: "Metas",
  devedores: "Devedores",
  ajustes: "Ajustes",
};

const view = document.getElementById("view");
let current = null;

function currentRoute() {
  const name = location.hash.replace(/^#\/?/, "").split(/[?/]/)[0];
  return ROUTES[name] ? name : "resumo";
}

function render({ keepScroll = false } = {}) {
  const name = currentRoute();
  const changed = name !== current;
  current = name;
  const y = window.scrollY;
  document.body.classList.toggle("hide-values", !!store.get().settings?.hideValues);
  view.innerHTML = ROUTES[name].render().s;
  ROUTES[name].mount?.(view);
  wireCharts(view);
  document.title = `${TITLES[name]} — LCS Finance`;
  document.querySelectorAll("[data-route]").forEach((a) => {
    if (a.dataset.route === name) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  if (changed) {
    window.scrollTo(0, 0);
    view.focus({ preventScroll: true });
  } else if (keepScroll) window.scrollTo(0, y);
}

store.load();
store.onChange((saved) => {
  if (!saved) toast("Não foi possível salvar neste navegador (armazenamento cheio ou bloqueado).");
  render({ keepScroll: true });
});
window.addEventListener("hashchange", () => render());
render();

// --- Tema: Claro / Escuro / Sistema (mesmo seletor do site) -------------
const THEME_KEY = "lcs-finance:theme";
const toggle = document.querySelector(".theme-toggle");
const menu = document.getElementById("theme-menu");
const themeColor = document.querySelector('meta[name="theme-color"]');
const media = window.matchMedia?.("(prefers-color-scheme: light)");

function getPref() {
  try {
    return localStorage.getItem(THEME_KEY) || "system";
  } catch {
    return "system";
  }
}

function applyTheme(pref) {
  const light = pref === "light" || (pref === "system" && media?.matches);
  document.documentElement.dataset.theme = light ? "light" : "dark";
  themeColor.content = light ? "#faf7f0" : "#08070b";
  menu.querySelectorAll("[data-theme-choice]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.themeChoice === pref)));
}

export function setTheme(pref) {
  try {
    if (pref === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, pref);
  } catch {}
  applyTheme(pref);
}

applyTheme(getPref());
media?.addEventListener?.("change", () => getPref() === "system" && applyTheme("system"));

function closeMenu() {
  menu.hidden = true;
  toggle.setAttribute("aria-expanded", "false");
}
toggle.addEventListener("click", () => {
  const open = menu.hidden;
  menu.hidden = !open;
  toggle.setAttribute("aria-expanded", String(open));
  if (open) (menu.querySelector('[aria-checked="true"]') || menu.querySelector("button")).focus();
});
menu.addEventListener("click", (e) => {
  const b = e.target.closest("[data-theme-choice]");
  if (!b) return;
  setTheme(b.dataset.themeChoice);
  closeMenu();
  toggle.focus();
});
menu.addEventListener("keydown", (e) => {
  const items = [...menu.querySelectorAll("button")];
  const i = items.indexOf(document.activeElement);
  if (e.key === "ArrowDown") items[(i + 1) % items.length].focus();
  else if (e.key === "ArrowUp") items[(i - 1 + items.length) % items.length].focus();
  else if (e.key === "Escape") {
    closeMenu();
    toggle.focus();
  } else return;
  e.preventDefault();
});
document.addEventListener("click", (e) => {
  if (!e.target.closest(".theme-switch")) closeMenu();
});

// --- Paleta de comandos (Ctrl K) ------------------------------------------
const palette = document.querySelector(".palette");
const pInput = palette.querySelector(".palette-input");
const pList = palette.querySelector(".palette-list");
let pItems = [];
let pIndex = 0;

const go = (route) => () => (location.hash = `#/${route}`);
const COMMANDS = [
  ...Object.entries(TITLES).map(([route, label]) => ({ label, group: "Ir para", run: go(route) })),
  { label: "Nova saída", group: "Lançar", run: () => openTransactionForm(null, { type: "out" }) },
  { label: "Nova entrada", group: "Lançar", run: () => openTransactionForm(null, { type: "in" }) },
  { label: "Registrar saldos guardados", group: "Lançar", run: () => openSnapshotForm() },
  { label: "Novo devedor / empréstimo", group: "Lançar", run: () => openDebtForm() },
  { label: "Nova meta", group: "Cadastrar", run: () => openGoalForm() },
  { label: "Nova categoria", group: "Cadastrar", run: () => openCategoryForm() },
  { label: "Nova conta fixa", group: "Cadastrar", run: () => openBillForm() },
  { label: "Novo cartão", group: "Cadastrar", run: () => openCardForm() },
  { label: "Novo banco ou conta", group: "Cadastrar", run: () => openAccountForm() },
  { label: "Ocultar / mostrar valores", group: "Preferências", run: () => store.commit((s) => (s.settings.hideValues = !s.settings.hideValues)) },
  { label: "Tema claro", group: "Tema", run: () => setTheme("light") },
  { label: "Tema escuro", group: "Tema", run: () => setTheme("dark") },
  { label: "Tema do sistema", group: "Tema", run: () => setTheme("system") },
  { label: "Exportar dados (JSON)", group: "Dados", run: exportData },
  { label: "Importar dados (JSON)", group: "Dados", run: importData },
  { label: "Apagar todos os dados", group: "Dados", run: resetData },
];

function drawPalette() {
  const q = fold(pInput.value.trim());
  pItems = COMMANDS.filter((c) => !q || fold(`${c.group} ${c.label}`).includes(q));
  pIndex = Math.min(pIndex, Math.max(0, pItems.length - 1));
  pList.innerHTML = pItems.length
    ? pItems
        .map(
          (c, i) =>
            html`<li role="option" id="cmd-${i}" data-i="${i}" aria-selected="${i === pIndex}"><span>${c.label}</span><span class="group">${c.group}</span></li>`.s
        )
        .join("")
    : '<li aria-disabled="true" class="muted">Nada encontrado</li>';
  pInput.setAttribute("aria-activedescendant", pItems.length ? `cmd-${pIndex}` : "");
  pList.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
}

let lastFocus = null;
function openPalette() {
  if (document.getElementById("modal").open) return;
  lastFocus = document.activeElement;
  palette.hidden = false;
  pInput.value = "";
  pIndex = 0;
  drawPalette();
  pInput.focus();
}
function closePalette() {
  palette.hidden = true;
  lastFocus?.focus?.();
}
function runPalette(i) {
  const cmd = pItems[i];
  if (!cmd) return;
  palette.hidden = true;
  cmd.run();
}

document.querySelectorAll("[data-open-palette]").forEach((b) => b.addEventListener("click", openPalette));
palette.querySelector("[data-close-palette]").addEventListener("click", closePalette);
pInput.addEventListener("input", () => {
  pIndex = 0;
  drawPalette();
});
pInput.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") pIndex = Math.min(pIndex + 1, pItems.length - 1);
  else if (e.key === "ArrowUp") pIndex = Math.max(pIndex - 1, 0);
  else if (e.key === "Enter") return runPalette(pIndex);
  else if (e.key === "Escape") return closePalette();
  else return;
  e.preventDefault();
  drawPalette();
});
pList.addEventListener("click", (e) => {
  const li = e.target.closest("[data-i]");
  if (li) runPalette(Number(li.dataset.i));
});

// Mac mostra ⌘ no lugar de Ctrl
if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) {
  document.querySelectorAll(".key-mod").forEach((k) => (k.textContent = "⌘"));
}

// --- Atalhos de teclado (como no site: uma letra por seção) --------------
const KEYS = { r: "resumo", l: "lancamentos", f: "fixos", c: "cartoes", g: "guardado", m: "metas", d: "devedores", a: "ajustes" };
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    palette.hidden ? openPalette() : closePalette();
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.target.closest("input, select, textarea, [contenteditable], dialog") || !palette.hidden) return;
  const k = e.key.toLowerCase();
  if (KEYS[k]) location.hash = `#/${KEYS[k]}`;
  else if (k === "n") openTransactionForm();
  else if (k === "/") openPalette();
  else return;
  // Sem isso a letra do atalho cai dentro do campo que acabou de receber foco
  e.preventDefault();
});

// --- Exportar / importar / restaurar -----------------------------------
function exportData() {
  const blob = new Blob([JSON.stringify(store.get(), null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `lcs-finance-${todayISO()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast("Arquivo de dados exportado.");
}

const fileInput = document.getElementById("import-file");
function importData() {
  fileInput.value = "";
  fileInput.click();
}
fileInput.addEventListener("change", async () => {
  const file = fileInput.files?.[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!store.isValid(data)) throw new Error("formato");
    const ok = await confirmDialog("Os dados atuais deste navegador serão substituídos pelos do arquivo.", {
      title: "Importar dados",
      confirmLabel: "Importar",
    });
    if (!ok) return;
    store.replaceAll(data);
    toast("Dados importados.");
  } catch {
    toast("Arquivo inválido: use um JSON exportado pelo LCS Finance.");
  }
});

async function resetData() {
  const ok = await confirmDialog("Tudo que você lançou neste navegador será apagado e o app volta zerado. Exporte antes se quiser guardar. Não dá para desfazer.", {
    title: "Apagar tudo",
    confirmLabel: "Apagar tudo",
  });
  if (!ok) return;
  store.resetAll();
  toast("Dados apagados.");
}

document.querySelector('[data-action="export"]').addEventListener("click", exportData);
document.querySelector('[data-action="import"]').addEventListener("click", importData);
document.querySelector('[data-action="reset"]').addEventListener("click", resetData);

// --- PWA ---------------------------------------------------------------
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
