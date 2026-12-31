"use strict";

// Roda antes de a página aparecer, para nada piscar. Vale o que a pessoa escolheu no site; sem escolha, o que o sistema dela pede.
(() => {
  let chosen = null;
  try { chosen = localStorage.getItem("animacoes"); } catch { /* cookies bloqueados */ }
  const on = chosen ? chosen === "sim" : !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  root.classList.add(on ? "moves" : "calm");

  // O idioma. A mesma regra está explicada em `base.js`, que traduz a página.
  let lang = new URLSearchParams(location.search).get("lang");
  try {
    if (lang === "en" || lang === "pt") localStorage.setItem("idioma", lang);
    else lang = localStorage.getItem("idioma");
  } catch { /* cookies bloqueados */ }
  // As páginas em /en já nascem em inglês, para qualquer um. O `scripts/site.py` da `toco-platform` monta essas páginas.
  if (/^\/en(\/|$)/.test(location.pathname)) lang = "en";
  const brazil = /^(Brazil\/|America\/(Araguaina|Bahia|Belem|Boa_Vista|Campo_Grande|Cuiaba|Eirunepe|Fortaleza|Maceio|Manaus|Noronha|Porto_Acre|Porto_Velho|Recife|Rio_Branco|Santarem|Sao_Paulo)$)/;
  const here = brazil.test(Intl.DateTimeFormat().resolvedOptions().timeZone) || /^pt/i.test(navigator.language) || /bot|crawl|spider|inspection/i.test(navigator.userAgent);
  root.dataset.idioma = (lang ? lang === "en" : !here) ? "en" : "pt";
  // Segura a página até a tradução entrar. Se ela falhar, o português aparece sozinho.
  if (root.dataset.idioma === "en" && root.lang !== "en") root.classList.add("traduzindo");
})();
