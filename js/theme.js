// Aplica o tema antes de desenhar a página, para não piscar o tema errado (igual ao lucasemanuel.com.br).
// Carregado no <head>, antes do style.css, sem defer: precisa rodar antes da primeira pintura.
(() => {
  let pref = null;
  try {
    pref = localStorage.getItem("lcs-finance:theme");
  } catch {}
  const light = pref === "light" || (pref !== "dark" && window.matchMedia?.("(prefers-color-scheme: light)").matches);
  document.documentElement.dataset.theme = light ? "light" : "dark";
})();
