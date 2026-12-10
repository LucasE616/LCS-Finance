// Peças de interface compartilhadas: HTML com escape, ícones, diálogo, confirmação e aviso.
import { toInput } from "./format.js";

// --- HTML seguro: tudo que entra em ${} é escapado, menos o que vier de html`` ou raw() ---
class Raw {
  constructor(s) {
    this.s = s;
  }
  toString() {
    return this.s;
  }
}
export const raw = (s) => new Raw(String(s));
const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
const part = (v) => (v instanceof Raw ? v.s : Array.isArray(v) ? v.map(part).join("") : v === false || v == null ? "" : esc(v));
export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((v, i) => (out += part(v) + strings[i + 1]));
  return new Raw(out);
}

// --- Ícones (traço de 1.8, como os do site) -----------------------------
const PATHS = {
  plus: "M12 5v14M5 12h14",
  edit: "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  left: "m15 18-6-6 6-6",
  right: "m9 18 6-6-6-6",
  close: "M6 6l12 12M18 6 6 18",
  check: "m5 12 5 5L20 7",
  cash: "M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6 10v4M18 10v4",
  download: "M12 4v11m-5-5 5 5 5-5M5 20h14",
  up: "m6 15 6-6 6 6",
  down: "m6 9 6 6 6-6",
};
export const icon = (name) => raw(`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`);

// --- Campos de formulário -------------------------------------------------
export const field = (label, control, hint = "") =>
  html`<label class="field"><span class="field-label">${label}</span>${control}${hint ? html`<span class="field-hint">${hint}</span>` : ""}</label>`;

export const moneyInput = (name, cents, attrs = "") =>
  html`<div class="money"><span>R$</span><input type="text" inputmode="decimal" name="${name}" value="${cents == null ? "" : toInput(cents)}" placeholder="0,00" autocomplete="off" ${raw(attrs)} /></div>`;

export const options = (list, selected) =>
  list.map((o) => html`<option value="${o.value}" ${o.value === selected ? raw("selected") : ""}>${o.label}</option>`);

// --- Diálogo -------------------------------------------------------------
const dialog = () => document.getElementById("modal");

/**
 * Abre um formulário no diálogo. onSubmit(form) devolve uma mensagem de erro (texto) ou nada para fechar.
 */
export function openForm({ title, body, submitLabel = "Salvar", onSubmit, extra }) {
  const dlg = dialog();
  dlg.innerHTML = html`
    <div class="modal-head">
      <h2 id="modal-title">${title}</h2>
      <button type="button" class="icon-btn" data-close aria-label="Fechar">${icon("close")}</button>
    </div>
    <form novalidate>
      ${body}
      <p class="form-error" role="alert" hidden></p>
      <div class="modal-foot">
        ${extra ? html`<button type="button" class="btn btn-ghost btn-danger left" data-extra>${extra.label}</button>` : ""}
        <button type="button" class="btn btn-ghost" data-close>Cancelar</button>
        <button type="submit" class="btn btn-primary">${submitLabel}</button>
      </div>
    </form>`.s;

  const form = dlg.querySelector("form");
  const error = dlg.querySelector(".form-error");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const message = onSubmit(form);
    if (message) {
      error.textContent = message;
      error.hidden = false;
      return;
    }
    dlg.close();
  });
  dlg.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => dlg.close()));
  if (extra) dlg.querySelector("[data-extra]").addEventListener("click", () => extra.onClick(dlg));
  show(dlg);
  return form;
}

// Confirmação dentro da página (no lugar do window.confirm)
export function confirmDialog(message, { title = "Confirmar", confirmLabel = "Excluir" } = {}) {
  return new Promise((resolve) => {
    const dlg = dialog();
    let answer = false;
    dlg.innerHTML = html`
      <div class="modal-head"><h2 id="modal-title">${title}</h2></div>
      <div class="modal-content">
        <p style="margin:0">${message}</p>
        <div class="modal-foot">
          <button type="button" class="btn btn-ghost" data-no>Cancelar</button>
          <button type="button" class="btn btn-primary" data-yes>${confirmLabel}</button>
        </div>
      </div>`.s;
    dlg.querySelector("[data-no]").addEventListener("click", () => dlg.close());
    dlg.querySelector("[data-yes]").addEventListener("click", () => {
      answer = true;
      dlg.close();
    });
    dlg.addEventListener("close", () => resolve(answer), { once: true });
    show(dlg);
    dlg.querySelector("[data-no]").focus();
  });
}

function show(dlg) {
  if (dlg.open) dlg.close();
  dlg.showModal();
  const first = dlg.querySelector("form input:not([type=hidden]):not([type=checkbox]), form select, form textarea");
  if (first) {
    first.focus();
    if (first.select && first.type === "text") first.select();
  }
}

// --- Aviso rápido -------------------------------------------------------
let toastTimer;
export function toast(message) {
  const el = document.querySelector(".toast");
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 3200);
}
