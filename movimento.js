"use strict";

// Roda antes de a página aparecer, para nada piscar. Vale o que a pessoa escolheu no site; sem escolha, o que o sistema dela pede.
(() => {
  let chosen = null;
  try { chosen = localStorage.getItem("animacoes"); } catch { /* cookies bloqueados */ }
  const on = chosen ? chosen === "sim" : !matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add(on ? "moves" : "calm");
})();
