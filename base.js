"use strict";

// Peças que a conta, o perfil público e a página de um clipe usam.
// Tudo o que vem do servidor entra na página como texto, nunca como HTML: nome de sala é escrito por qualquer um.

const main = document.getElementById("conteudo");
const zone = -new Date().getTimezoneOffset();

// O que o site lembra neste navegador. Quem bloqueia os cookies fica sem isso, e o resto da página tem que abrir igual.
const saved = {
  get(name) { try { return localStorage.getItem(name); } catch { return null; } },
  set(name, value) { try { localStorage.setItem(name, value); } catch { /* bloqueado */ } },
  drop(name) { try { localStorage.removeItem(name); } catch { /* bloqueado */ } },
};

// `movimento.js` já decidiu se a página se mexe. As páginas montadas pelo servidor não o carregam, e valem o mesmo aqui.
const calm = (() => {
  const root = document.documentElement.classList;
  if (!root.contains("moves") && !root.contains("calm")) {
    const chosen = saved.get("animacoes");
    root.add((chosen ? chosen === "sim" : !matchMedia("(prefers-reduced-motion: reduce)").matches) ? "moves" : "calm");
  }
  return root.contains("calm");
})();
function setMotion(on) {
  saved.set("animacoes", on ? "sim" : "nao");
  location.reload();
}

// ---------- Idioma ----------

// Em português para quem está no Brasil ou usa o navegador em português. O resto do mundo vê em inglês, e o botão troca.
// `movimento.js` decide antes de a página aparecer. As páginas montadas pelo servidor não o carregam, e valem o mesmo aqui.
const english = (() => {
  const root = document.documentElement;
  if (!root.dataset.idioma) {
    const asked = new URLSearchParams(location.search).get("lang");
    const chosen = asked === "en" || asked === "pt" ? asked : saved.get("idioma");
    const brazil = /^(Brazil\/|America\/(Araguaina|Bahia|Belem|Boa_Vista|Campo_Grande|Cuiaba|Eirunepe|Fortaleza|Maceio|Manaus|Noronha|Porto_Acre|Porto_Velho|Recife|Rio_Branco|Santarem|Sao_Paulo)$)/;
    const here = brazil.test(Intl.DateTimeFormat().resolvedOptions().timeZone) || /^pt/i.test(navigator.language) || /bot|crawl|spider|inspection/i.test(navigator.userAgent);
    root.dataset.idioma = (chosen ? chosen === "en" : !here) ? "en" : "pt";
  }
  return root.dataset.idioma === "en";
})();
const LOCALE = english ? "en" : "pt-BR";
// As páginas do site têm um endereço em cada idioma. O da outra língua está no topo de cada uma, em `hreflang`.
const HOME = /^\/en(\/|$)/.test(location.pathname) ? "/en" : "/";
const inOther = (lang) => document.querySelector(`link[rel="alternate"][hreflang^="${lang}"]`)?.href;
function setLanguage(lang) {
  saved.set("idioma", lang);
  const to = new URL(location.href);
  if (inOther(lang)) to.pathname = new URL(inOther(lang)).pathname;
  to.searchParams.delete("lang");
  // Sem poder guardar a escolha, ela vai no endereço.
  if (saved.get("idioma") !== lang) to.searchParams.set("lang", lang);
  if (to.pathname !== location.pathname) return location.assign(to);
  history.replaceState(null, "", to);
  location.reload();
}

const COMMON = {
  "Início": "Home",
  "Pular para o conteúdo": "Skip to content",
  "TOCO, página inicial": "TOCO, home page",
  "TOCO, início da página": "TOCO, top of the page",
  "Perguntas": "Questions",
  "O TOCO não é um produto oficial do HaxBall.": "TOCO is not an official HaxBall product.",
  "Privacidade": "Privacy",
  "Minha conta": "My account",
  "Carregando…": "Loading…",
  "Esta página precisa de JavaScript ligado no navegador.": "This page needs JavaScript turned on in your browser.",
  "Ir para o início": "Go to the home page",
  "Navegação principal": "Main navigation",
  "O programa": "The app",
  "Trailer": "Trailer",
  "Cores": "Colors",
  "Estatísticas": "Stats",
  "Comunidades": "Communities",
  "Novidades": "What's new",
  "Partida": "Match",
  "Camisas, placar e chat": "Kits, scoreboard and chat",
  "Salas": "Rooms",
  "Busca, filtros e favoritas": "Search, filters and favorites",
  "Avisos": "Notices",
  "Eventos e jogos marcados": "Events and scheduled matches",
  "Treinar": "Train",
  "Lições de SpaceBounce": "SpaceBounce lessons",
  "Replays": "Replays",
  "Reveja quadro a quadro": "Watch frame by frame",
  "Clipes": "Clips",
  "Seus gols guardados": "Your goals, saved",
  "Criar vídeo": "Make a video",
  "Corte e câmera lenta": "Cuts and slow motion",
  "Controles": "Controls",
  "As teclas que você quiser": "Any keys you like",
  "Discord do TOCO": "TOCO Discord",
  "Novidades, suporte e conversa": "News, support and chat",
  "SpaceBounce com os clubes brasileiros": "SpaceBounce with Brazilian clubs",
  "Vôlei e futevôlei, 4 contra 4": "Volleyball and footvolley, 4v4",
  "SpaceBounce, Roulette e Despacito": "SpaceBounce, Roulette and Despacito",
  "Abrir menu": "Open menu",
  "Fechar menu": "Close menu",
  "Menu": "Menu",
  "Telas do programa": "App screens",
  "Baixar TOCO": "Download TOCO",
  "Baixar": "Download",
  "Entrar": "Sign in",
  "Entre com o Discord": "Sign in with Discord",
  "Entrar com o Discord": "Sign in with Discord",
  "Seus gols, vitórias e partidas guardados": "Your goals, wins and matches, saved",
  "Um link para mandar cada clipe aos amigos": "A link to send each clip to your friends",
  "Sem senha nova: não vemos a sua nem as suas mensagens": "No new password: we never see yours or your messages",
  "Quem cria a conta entra também no servidor do TOCO no Discord. Dá para sair de lá quando quiser.": "Creating an account also adds you to the TOCO server on Discord. You can leave it anytime.",
  "O que fica guardado": "What we keep",
  "Conectado pelo Discord": "Signed in with Discord",
  "Minhas estatísticas": "My stats",
  "Partidas": "Matches",
  "Abrir painel": "Open the panel",
  "Sair": "Sign out",
  "Ligar animações": "Turn on animations",
  "Desligar animações": "Turn off animations",
  "Sem conexão com o servidor. Confira sua internet e tente de novo.": "No connection to the server. Check your internet and try again.",
  "Não deu certo. Tente de novo.": "It did not work. Try again.",
  "Copiado": "Copied",
  "Copiar link": "Copy link",
  "Copie o link:": "Copy the link:",
  "hoje, {}": "today, {}",
  "ontem, {}": "yesterday, {}",
  "Dia": "Day",
  "Mês": "Month",
  "Gols": "Goals",
  "Assistências": "Assists",
  "Vitórias": "Wins",
  "Bumps": "Bumps",
  "Passes": "Passes",
  "Chutes": "Kicks",
  "gol": "goal",
  "gols": "goals",
  "assistência": "assist",
  "assistências": "assists",
  "partida": "match",
  "partidas": "matches",
  "vitória": "win",
  "vitórias": "wins",
  "empate": "draw",
  "empates": "draws",
  "derrota": "loss",
  "derrotas": "losses",
  "bump": "bump",
  "bumps": "bumps",
  "passe": "pass",
  "passes": "passes",
  "chute": "kick",
  "chutes": "kicks",
  "{} {} por partida": "{} {} per match",
  "em {}": "in {}",
  "{} por partida ao longo do período. Use as setas para ler cada valor.": "{} per match over the period. Use the arrow keys to read each value.",
  "{} ao longo do período. Use as setas para ler cada valor.": "{} over the period. Use the arrow keys to read each value.",
  "O que mostrar": "What to show",
  "Evolução": "Progress",
  "Total ou média": "Total or average",
  "Total": "Total",
  "Por partida": "Per match",
  "Ver gráfico": "See the chart",
  "Ver em tabela": "See as a table",
  "V": "W",
  "E": "D",
  "D": "L",
  "S": "Q",
  "Vitória": "Win",
  "Empate": "Draw",
  "Derrota": "Loss",
  "Saiu antes": "Left early",
  "{}, {} a {}": "{}, {} to {}",
  "Goleiro": "Goalkeeper",
  "Defensor": "Defender",
  "Meio-campo": "Midfielder",
  "Atacante": "Striker",
  "Vermelho": "Red",
  "Laranja": "Orange",
  "Verde": "Green",
  "Azul": "Blue",
  "Roxo": "Purple",
  "Cinza": "Gray",
  "Partes do perfil": "Parts of the profile",
  "Período": "Period",
  "7 dias": "7 days",
  "30 dias": "30 days",
  "90 dias": "90 days",
  "Tudo": "All",
  "Última partida": "Last match",
  "Últimas {}": "Last {}",
  "Gols por partida": "Goals per match",
  "Perfil de {}": "{}'s profile",
  "No TOCO desde {}": "On TOCO since {}",
  "Assist.": "Assists",
  "Posse": "Possession",
  "Tempo": "Time",
  "Últimas partidas": "Last matches",
  "Placar": "Score",
  "Sala": "Room",
  "Resultados": "Results",
  "{} de fora: saída antes do fim.": "{} not counted: you left before the end.",
  "partida ficou": "match",
  "partidas ficaram": "matches",
  "Gols contra": "Own goals",
  "Números": "Numbers",
  "Número": "Number",
  "Mais gols em uma partida": "Most goals in a match",
  "Vitórias seguidas": "Wins in a row",
  "Mais gols em um dia": "Most goals in a day",
  "Posse de bola": "Ball possession",
  "Tempo em campo": "Time on the pitch",
  "Marcas": "Records",
  "Clipes em destaque": "Featured clips",
  "Ver o clipe {}": "Watch the clip {}",
  "Destaque": "Featured",
  "Some em {}": "{} left",
  "Visão geral": "Overview",
  "Clipes ({})": "Clips ({})",
  "Ver todos": "See all",
  "Nenhuma partida nos últimos {} dias.": "No matches in the last {} days.",
  "{} ainda não tem partida guardada.": "{} has no saved matches yet.",
  "Este clipe saiu do ar": "This clip is no longer online",
  "No ar por até 24 horas": "Online for up to 24 hours",
  "Clipe de {}": "Clip by {}",
  "Conteúdo ofensivo ou assédio": "Offensive content or harassment",
  "Mostra dados pessoais de alguém": "Shows someone's personal data",
  "Usa algo meu sem permissão": "Uses something of mine without permission",
  "Outro motivo": "Another reason",
  "Motivo": "Reason",
  "Denunciar": "Report",
  "Denunciar este clipe": "Report this clip",
  "A equipe do TOCO recebe a denúncia e decide se tira o clipe do ar.": "The TOCO team gets the report and decides whether to take the clip down.",
  "Fechar": "Close",
  "Denúncia enviada. Obrigado por avisar.": "Report sent. Thanks for telling us.",
  "Seu navegador não mostra este vídeo.": "Your browser cannot show this video.",
  "Gravado no TOCO": "Recorded with TOCO",
  ", o programa para jogar HaxBall no PC. Ele salva a jogada, corta o vídeo e manda o link.": ", the app to play HaxBall on PC. It saves the play, cuts the video and sends the link.",
  "Conhecer o TOCO": "Get to know TOCO",
  "Atualize a página e tente de novo": "Refresh the page and try again",
  "Espere um minuto e tente de novo": "Wait a minute and try again",
  "Escolha um motivo": "Choose a reason",
  "Esse item não existe mais": "This no longer exists",
  "O servidor acabou de ligar. Tente de novo em instantes": "The server has just started. Try again in a moment",
  "Sua conta não abre o painel": "Your account cannot open the panel",
  "Entre de novo com o Discord para abrir o painel": "Sign in with Discord again to open the panel",
  "Você já destacou 4 clipes. Tire um para pôr outro no lugar": "You already have 4 featured clips. Remove one to add another",
  "Escolha uma posição e uma cor da lista": "Choose a position and a color from the list",
  "Abra esta página pelo botão do TOCO": "Open this page with the button in TOCO",
  "Algo deu errado": "Something went wrong",
  "O problema é do nosso lado. Tente de novo em instantes.": "The problem is on our side. Try again in a moment.",
  "Este clipe não está mais no ar": "This clip is no longer online",
  "Cada clipe fica no ar por 24 horas. Peça para quem mandou enviar de novo pelo TOCO.": "Each clip stays online for 24 hours. Ask whoever sent it to send it again from TOCO.",
  "Esse perfil não está aberto": "This profile is not public",
  "O dono desligou o perfil público ou o link está errado.": "The owner turned off the public profile or the link is wrong.",
  "Esse perfil não existe ou não é público": "This profile does not exist or is not public",
  "Entre com o Discord para continuar": "Sign in with Discord to continue",
};
const WORDS = typeof ENGLISH === "undefined" ? COMMON : { ...COMMON, ...ENGLISH };

/** Texto que a pessoa lê. O código traz o português, e no site em inglês sai a tradução: tr`Salas`, tr`Últimas ${n}` ou tr(texto). */
function tr(text, ...values) {
  const key = typeof text === "string" ? text : text.join("{}");
  const bare = key.trim();
  const out = english && Object.hasOwn(WORDS, bare) ? key.replace(bare, () => WORDS[bare]) : key;
  let next = 0;
  return values.length ? out.replace(/\{\}/g, () => values[next++]) : out;
}

// As páginas de /en chegam prontas.
if (english && document.documentElement.lang !== "en") {
  const root = document.documentElement;
  root.lang = "en";
  document.title = tr(document.title);
  const about = document.querySelector('meta[name="description"]');
  if (about) about.content = tr(about.content);
  // O endereço em inglês é outro. Este, visto por alguém de fora, continua sendo a página em português.
  const main = document.querySelector('link[rel="canonical"]');
  if (main && inOther("en") && new URLSearchParams(location.search).get("lang") === "en") main.href = inOther("en");
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) {
      // O título de um clipe e o nome de uma pessoa foram escritos por alguém, e ficam como estão.
      if (n.data.trim() && !n.parentElement.closest(".clip-text h1, #perfil h1")) n.data = tr(n.data.replace(/\s+/g, " "));
    } else {
      for (const name of ["alt", "aria-label"]) if (n.hasAttribute(name)) n.setAttribute(name, tr(n.getAttribute(name)));
    }
  }
}
document.documentElement.classList.remove("traduzindo");

// ---------- Apoio ----------

function h(tag, props, ...kids) {
  const e = tag === "svg" || h.svg ? document.createElementNS("http://www.w3.org/2000/svg", tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...kids.flat(Infinity).filter((k) => k !== null && k !== undefined && k !== false));
  return e;
}
/** Desenha dentro de um SVG. */
function svg(draw) {
  h.svg = true;
  try {
    return draw();
  } finally {
    h.svg = false;
  }
}

const num = (n) => n.toLocaleString(LOCALE);
const rate = (n) => n.toLocaleString(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const many = (n, one, more) => `${num(n)} ${tr(n === 1 ? one : more)}`;
function time(s) {
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  const min = Math.floor((s % 3600) / 60);
  return `${num(Math.floor(s / 3600))} h${min ? ` ${min} min` : ""}`;
}
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
function when(t) {
  const d = new Date(t * 1000);
  const start = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((start(new Date()) - start(d)) / 86400000);
  const hour = d.toLocaleTimeString(LOCALE, { hour: english ? "numeric" : "2-digit", minute: "2-digit" });
  if (days === 0) return tr`hoje, ${hour}`;
  if (days === 1) return tr`ontem, ${hour}`;
  return `${d.toLocaleDateString(LOCALE, { day: "numeric", month: "short", ...(days > 300 && { year: "numeric" }) }).replace(".", "")}, ${hour}`;
}

class Refused extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
let csrf = "";
async function call(method, path, body) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: method === "GET" ? {} : { "Content-Type": "application/json", "X-Csrf": csrf },
      body: method === "GET" ? undefined : JSON.stringify(body ?? {}),
    });
  } catch {
    throw new Refused(0, tr`Sem conexão com o servidor. Confira sua internet e tente de novo.`);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Refused(res.status, tr(data.error ?? "Não deu certo. Tente de novo."));
  return data;
}

/** Desenho de `imgs/icones.svg`. Vai sempre ao lado de um texto, porque sozinho não diz nada a um leitor de tela. */
const icon = (name) => svg(() => h("svg", { class: "icon", "aria-hidden": "true" }, h("use", { href: `/imgs/icones.svg#${name}` })));
const label = (name, text) => [icon(name), h("span", {}, text)];
const title = (name, text) => h("h2", { class: "card-title" }, label(name, text));
const card = (props, ...kids) => h("section", { ...props, class: `card ${props.class ?? ""}` }, ...kids);
const note = (text, tone = "") => h("p", { class: `note ${tone}`, role: tone === "bad" ? "alert" : "status" }, text);
function choice(label, options, value, pick) {
  const box = h("div", { class: "choice", role: "group", "aria-label": label });
  for (const [v, text] of options) {
    box.append(h("button", { type: "button", "aria-pressed": String(v === value), onclick: (e) => {
      for (const b of box.children) b.setAttribute("aria-pressed", String(b === e.currentTarget));
      pick(v);
    } }, text));
  }
  return box;
}

async function copy(button, text) {
  try {
    await navigator.clipboard.writeText(text);
    button.replaceChildren(...label("certo", tr`Copiado`));
  } catch {
    // Alguns navegadores bloqueiam a cópia. A pessoa ainda consegue copiar à mão.
    prompt(tr`Copie o link:`, text);
  }
  setTimeout(() => button.replaceChildren(...label("link", tr`Copiar link`)), 2000);
}

/** Foto do Discord, com a letra do nome enquanto ela não chega. */
function face(name, photo, big) {
  const box = h("span", { class: `face ${big ? "big" : ""}`, "aria-hidden": "true" }, [...name][0].toUpperCase());
  if (photo?.startsWith("https://cdn.discordapp.com/avatars/")) {
    const img = h("img", { src: photo, alt: "", width: big ? 72 : 34, height: big ? 72 : 34, referrerpolicy: "no-referrer" });
    img.addEventListener("load", () => box.replaceChildren(img));
  }
  return box;
}

// ---------- Menu ----------
// O mesmo cabeçalho em todas as páginas. O HTML traz só a marca e um link para a conta, que bastam se o JavaScript falhar.

const SCREENS = [
  ["partida", "campo", tr`Partida`, tr`Camisas, placar e chat`],
  ["salas", "sala", tr`Salas`, tr`Busca, filtros e favoritas`],
  ["avisos", "sino", tr`Avisos`, tr`Eventos e jogos marcados`],
  ["treinar", "alvo", tr`Treinar`, tr`Lições de SpaceBounce`],
  ["replays", "replay", tr`Replays`, tr`Reveja quadro a quadro`],
  ["clipes", "filme", tr`Clipes`, tr`Seus gols guardados`],
  ["video", "tesoura", tr`Criar vídeo`, tr`Corte e câmera lenta`],
  ["controles", "teclado", tr`Controles`, tr`As teclas que você quiser`],
];
const DISCORD = "https://discord.gg/Rv3KaHn9qe";
const SERVERS = [
  ["toco", tr`Discord do TOCO`, tr`Novidades, suporte e conversa`, DISCORD],
  ["fsb", "FSB", tr`SpaceBounce com os clubes brasileiros`, "https://discord.gg/CnJsDEpt9Y"],
  ["voltra", "Voltra", tr`Vôlei e futevôlei, 4 contra 4`, "https://discord.gg/KhjmVpRjze"],
  ["hostmers", "Hostmers", tr`SpaceBounce, Roulette e Despacito`, "https://discord.gg/JHQYHh3XQd"],
];

const menu = (() => {
  const header = document.querySelector(".site-header");
  const bar = header.querySelector(".header-inner");
  const corner = header.querySelector(".person") ?? bar.appendChild(h("div", { class: "person" }));
  const canHover = matchMedia("(hover: hover) and (pointer: fine)").matches;

  // ----- Painéis que abrem embaixo da barra -----
  const drop = h("div", { class: "drop", hidden: true });
  const triggers = {};
  const panels = {};
  let open = null;
  let pinned = 0;
  let timer = 0;

  function show(id, byKey) {
    clearTimeout(timer);
    if (open === id) return;
    const first = open === null;
    const order = Object.keys(panels);
    const way = first ? 0 : order.indexOf(id) > order.indexOf(open) ? 40 : -40;
    if (open) triggers[open].setAttribute("aria-expanded", "false");
    open = id;
    drop.hidden = false;
    for (const [key, panel] of Object.entries(panels)) panel.classList.toggle("is-on", key === id);
    triggers[id].setAttribute("aria-expanded", "true");
    // Na primeira vez a caixa nasce no lugar. Depois ela desliza e muda de tamanho até o próximo item.
    drop.classList.toggle("jump", first);
    const [inner, at] = [bar.getBoundingClientRect(), triggers[id].getBoundingClientRect()];
    const [w, tall] = [panels[id].offsetWidth, panels[id].offsetHeight];
    // As bordas do painel param na mesma linha do texto da página.
    const side = header.classList.contains("is-floating") ? 0 : parseFloat(getComputedStyle(bar).paddingLeft);
    const x = Math.max(inner.left + side, Math.min(inner.right - side - w - 2, at.left + at.width / 2 - w / 2));
    drop.style.width = `${w + 2}px`;
    drop.style.height = `${tall + 2}px`;
    drop.style.setProperty("--x", `${Math.round(x)}px`);
    drop.style.setProperty("--tip", `${Math.round(at.left + at.width / 2 - x)}px`);
    void drop.offsetWidth;
    drop.classList.remove("jump");
    drop.classList.add("is-open");
    if (way && !calm) panels[id].animate([{ transform: `translateX(${way}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    if (byKey) panels[id].querySelector("a, button")?.focus();
  }
  function hide(focus) {
    clearTimeout(timer);
    if (!open) return;
    const was = triggers[open];
    was.setAttribute("aria-expanded", "false");
    open = null;
    drop.classList.remove("is-open");
    timer = setTimeout(() => (drop.hidden = true), 200);
    if (focus) was.focus();
  }
  const later = () => {
    clearTimeout(timer);
    timer = setTimeout(() => hide(), 220);
  };

  /** Liga um botão a um painel. `hover` abre também ao passar o mouse. */
  function pair(id, trigger, panel, hover) {
    panel.classList.add("drop-panel");
    panel.id = `menu-${id}`;
    panels[id]?.remove();
    triggers[id] = trigger;
    panels[id] = panel;
    drop.append(panel);
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-controls", panel.id);
    trigger.addEventListener("click", (e) => {
      // Quem abriu passando o mouse e clicou logo em seguida não quer fechar.
      if (open === id && Date.now() - pinned > 500) hide();
      else show(id, e.detail === 0);
    });
    if (!hover || !canHover) return;
    trigger.addEventListener("pointerenter", () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        pinned = Date.now();
        show(id);
      }, open ? 0 : 70);
    });
    trigger.addEventListener("pointerleave", () => (open ? later() : clearTimeout(timer)));
  }
  drop.addEventListener("pointerenter", () => clearTimeout(timer));
  drop.addEventListener("pointerleave", () => canHover && open !== "conta" && later());
  drop.addEventListener("click", (e) => e.target.closest("a") && hide());
  header.addEventListener("focusout", (e) => open && e.relatedTarget && !header.contains(e.relatedTarget) && hide());
  document.addEventListener("pointerdown", (e) => open && !header.contains(e.target) && hide());

  // ----- Itens -----
  const arrow = () => svg(() => h("svg", { class: "icon chevron", "aria-hidden": "true" }, h("use", { href: "/imgs/icones.svg#abrir" })));
  const glow = h("span", { class: "nav-glow", "aria-hidden": "true" });
  const nav = h("nav", { class: "nav", "aria-label": tr`Navegação principal` }, glow);
  const item = (text, href, spy) => nav.appendChild(href ? h("a", { class: "nav-item", href, "data-spy": spy }, text) : h("button", { type: "button", class: "nav-item", "data-spy": spy }, h("span", {}, text), arrow()));

  const preview = h("div", { class: "drop-view", "aria-hidden": "true" });
  /** Mostra a tela do item em que o mouse ou o teclado está. As imagens só são pedidas quando o painel abre. */
  function peek(id) {
    if (preview.dataset.now === id) return;
    preview.dataset.now = id;
    const img = h("img", { src: `/imgs/tela-${id}-p.webp`, alt: "", width: 960, height: 540 });
    img.addEventListener("load", () => {
      if (preview.dataset.now !== id) return;
      preview.append(img);
      while (preview.children.length > 2) preview.firstChild.remove();
    });
  }
  const screens = item(tr`O programa`, null, "por-dentro recursos");
  pair("programa", screens, h("div", { class: "drop-program" },
    h("ul", { class: "drop-list two" }, SCREENS.map(([id, pic, name, text]) => h("li", {}, h("a", { href: `${HOME}#tela-${id}`, onpointerenter: () => peek(id), onfocus: () => peek(id) }, h("span", { class: "drop-icon" }, icon(pic)), h("span", {}, h("strong", {}, name), h("small", {}, text)))))),
    preview), true);
  screens.addEventListener("pointerenter", () => peek(SCREENS[0][0]));
  screens.addEventListener("click", () => peek(preview.dataset.now ?? SCREENS[0][0]));
  item(tr`Trailer`, `${HOME}#trailer`, "trailer");
  item(tr`Cores`, `${HOME}#cores`, "cores");
  item(tr`Estatísticas`, `${HOME}#estatisticas`, "estatisticas");
  pair("discord", item(tr`Comunidades`, null, "comunidades"), h("ul", { class: "drop-list" }, SERVERS.map(([id, name, text, href]) => h("li", {}, h("a", { href, target: "_blank", rel: "noopener noreferrer" }, h("span", { class: `drop-icon server-${id}` }, icon("discord")), h("span", {}, h("strong", {}, name), h("small", {}, text)))))), true);
  item(tr`Novidades`, `${HOME}#novidades`);

  // A marca vermelha desliza até o item com o mouse e volta para a parte da página em que a pessoa está.
  let here = null;
  function slide(to) {
    glow.classList.toggle("is-on", Boolean(to));
    if (!to) return;
    glow.style.width = `${to.offsetWidth}px`;
    glow.style.transform = `translateX(${to.offsetLeft}px)`;
  }
  function mark(section) {
    here = section ? [...nav.children].find((n) => n.dataset.spy?.split(" ").includes(section)) : null;
    for (const n of nav.children) n.classList.toggle("is-active", n === here);
    if (!nav.matches(":hover")) slide(here);
  }
  nav.addEventListener("pointerover", (e) => canHover && slide(e.target.closest(".nav-item") ?? here));
  nav.addEventListener("pointerleave", () => slide(here));

  // ----- O outro idioma -----
  const other = (props) => h("button", { type: "button", lang: english ? "pt-BR" : "en", onclick: () => setLanguage(english ? "pt" : "en"), ...props }, label("mundo", english ? "Português" : "English"));

  // ----- Celular: o menu ocupa a tela toda -----
  const burger = h("button", { type: "button", class: "menu-toggle", "aria-expanded": "false", "aria-controls": "menu-celular", "aria-label": tr`Abrir menu` }, h("span"), h("span"));
  const sheetWho = h("div", { class: "sheet-who" });
  const sheet = h("div", { class: "sheet", id: "menu-celular", hidden: true },
    h("nav", { class: "sheet-nav", "aria-label": tr`Menu` }, [[tr`Telas do programa`, `${HOME}#por-dentro`], [tr`Trailer`, `${HOME}#trailer`], [tr`Cores`, `${HOME}#cores`], [tr`Estatísticas`, `${HOME}#estatisticas`], [tr`Comunidades`, `${HOME}#comunidades`], [tr`Novidades`, `${HOME}#novidades`]].map(([text, href]) => h("a", { href }, h("span", {}, text), icon("seta")))),
    sheetWho,
    other({ class: "btn-secondary btn-lg" }),
    h("a", { class: "btn-primary btn-lg", href: `${HOME}#baixar` }, label("baixar", tr`Baixar TOCO`)));
  function full(on) {
    if (sheet.hidden === !on) return;
    sheet.hidden = !on;
    burger.setAttribute("aria-expanded", String(on));
    burger.setAttribute("aria-label", on ? tr`Fechar menu` : tr`Abrir menu`);
    document.documentElement.classList.toggle("is-locked", on);
  }
  burger.addEventListener("click", () => {
    hide();
    full(sheet.hidden);
  });
  sheet.addEventListener("click", (e) => e.target.closest("a") && full(false));
  matchMedia("(min-width: 1041px)").addEventListener("change", (e) => e.matches && full(false));
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!sheet.hidden) {
      full(false);
      burger.focus();
    }
    hide(true);
  });

  // ----- Quem está conectado -----
  const loginCard = () => h("div", { class: "login-card" },
    h("h2", {}, tr`Entre com o Discord`),
    h("ul", { class: "ticks" }, [tr`Seus gols, vitórias e partidas guardados`, tr`Um link para mandar cada clipe aos amigos`, tr`Sem senha nova: não vemos a sua nem as suas mensagens`].map((t) => h("li", {}, icon("certo"), t))),
    h("a", { class: "btn-discord btn-lg shine", href: "/api/entrar" }, label("discord", tr`Entrar com o Discord`)),
    h("p", { class: "muted" }, tr`Quem cria a conta entra também no servidor do TOCO no Discord. Dá para sair de lá quando quiser. `, h("a", { href: "/privacidade" }, tr`O que fica guardado`)));

  function accountCard({ account, photo }) {
    const link = (href, pic, text) => h("a", { href }, icon(pic), h("span", {}, text));
    const run = (button, work) => async () => {
      button.disabled = true;
      try {
        await work();
      } catch (e) {
        card.querySelector(".note")?.remove();
        card.append(note(e.message, "bad"));
      }
      button.disabled = false;
    };
    const card = h("div", { class: "account-card" },
      h("div", { class: "account-head" }, face(account.name, photo), h("div", {}, h("strong", {}, account.name), h("small", {}, tr`Conectado pelo Discord`))),
      link("/conta", "grafico", tr`Minhas estatísticas`), link("/conta#partidas", "lista", tr`Partidas`), link("/conta#clipes", "filme", tr`Clipes`), link("/conta#conta", "ajustes", tr`Minha conta`));
    if (account.admin) {
      const panel = h("button", { type: "button" }, icon("escudo"), h("span", {}, tr`Abrir painel`));
      panel.addEventListener("click", run(panel, async () => {
        try {
          location.assign((await call("POST", "/painel")).url);
        } catch (e) {
          // Login antigo: o painel pede um novo, e o Discord resolve em um clique.
          if (e.status !== 409) throw e;
          location.assign("/api/entrar");
        }
      }));
      card.append(panel);
    }
    const out = h("button", { type: "button", class: "leave" }, icon("sair"), h("span", {}, tr`Sair`));
    out.addEventListener("click", run(out, async () => {
      await call("POST", "/sair");
      who(null);
      dispatchEvent(new Event("toco-saiu"));
    }));
    card.append(out);
    return card;
  }

  /** `null`: ninguém entrou. `false`: a página já mostra o login. Com dados, aparecem a foto e o menu da conta. */
  function who(me) {
    if (open === "conta") hide();
    if (me) saved.set("entrou", "1");
    else saved.drop("entrou");
    header.classList.toggle("is-in", Boolean(me));
    const button = me
      ? h("button", { type: "button", class: "account-button" }, face(me.account.name, me.photo), h("span", { class: "name" }, me.account.name), arrow())
      : h("button", { type: "button", class: "btn-discord btn-sm shine login-button" }, label("discord", tr`Entrar`));
    corner.replaceChildren(...(me === false ? [] : [button]));
    sheetWho.replaceChildren(...(me === false ? [] : [me ? accountCard(me) : loginCard()]));
    if (me === false) return;
    pair("conta", button, me ? accountCard(me) : loginCard(), false);
    dispatchEvent(new CustomEvent("toco-conta", { detail: me }));
  }

  document.querySelector(".footer-links")?.prepend(h("a", { href: DISCORD, target: "_blank", rel: "noopener noreferrer" }, tr`Discord do TOCO`));
  document.querySelector(".footer-links")?.append(other({ class: "footer-link-btn" }), h("button", { type: "button", class: "footer-link-btn", onclick: () => setMotion(calm) }, calm ? tr`Ligar animações` : tr`Desligar animações`));

  bar.insertBefore(nav, corner);
  corner.before(other({ class: "lang-switch" }));
  corner.after(h("a", { class: "btn-primary btn-sm header-get", href: `${HOME}#baixar` }, label("baixar", tr`Baixar`)), burger);
  header.append(drop, sheet);
  addEventListener("scroll", () => header.classList.toggle("is-floating", scrollY > 12), { passive: true });
  header.classList.toggle("is-floating", scrollY > 12);
  addEventListener("resize", () => {
    hide();
    slide(here);
  });
  document.fonts?.ready.then(() => slide(here));

  // A página da conta cuida do próprio login. Nas outras, só pergunta ao servidor quem já entrou neste navegador.
  if (!document.getElementById("pessoa")) {
    if (!saved.get("entrou")) who(null);
    else {
      call("GET", "/eu").then((me) => {
        csrf = me.csrf;
        who(me);
      }, (e) => (e.status === 401 ? who(null) : undefined));
    }
  }
  return { who, mark, hide, header };
})();

// ---------- Gráfico ----------

const dayDate = (day, options) => new Date(day * 86400000).toLocaleDateString(LOCALE, { timeZone: "UTC", ...options }).replaceAll(".", "");

/** Um item por dia, com os dias vazios. Período longo vira um item por mês. */
function series(data, days) {
  const first = days ? data.today - days + 1 : (data.days[0]?.day ?? data.today);
  const zero = () => Object.fromEntries(KEYS.map((k) => [k, 0]));
  const add = (to, d) => KEYS.forEach((k) => (to[k] += d[k]));
  if (data.today - first < 92) {
    const out = Array.from({ length: Math.max(7, data.today - first + 1) }, (_, i) => {
      const day = data.today - Math.max(6, data.today - first) + i;
      return { ...zero(), day, short: dayDate(day, { day: "numeric", month: "short" }).replace(" de ", " "), long: dayDate(day, { weekday: "long", day: "numeric", month: "long" }) };
    });
    for (const d of data.days) add(out[d.day - out[0].day] ?? zero(), d);
    return { unit: tr`Dia`, list: out };
  }
  const out = [];
  const date = (day) => new Date(day * 86400000);
  const last = date(data.today);
  for (const m = date(first); m.setUTCDate(1) <= last; m.setUTCMonth(m.getUTCMonth() + 1)) {
    const day = m.getTime() / 86400000;
    out.push({ ...zero(), key: `${m.getUTCFullYear()}-${m.getUTCMonth()}`, short: dayDate(day, { month: "short", year: "2-digit" }).replace(" de ", " "), long: dayDate(day, { month: "long", year: "numeric" }) });
  }
  for (const d of data.days) {
    const m = date(d.day);
    add(out.find((o) => o.key === `${m.getUTCFullYear()}-${m.getUTCMonth()}`), d);
  }
  return { unit: tr`Mês`, list: out };
}

const METRICS = {
  goals: [tr`Gols`, "gol", "gols"], assists: [tr`Assistências`, "assistência", "assistências"], games: [tr`Partidas`, "partida", "partidas"],
  wins: [tr`Vitórias`, "vitória", "vitórias"], bumps: [tr`Bumps`, "bump", "bumps"], passes: [tr`Passes`, "passe", "passes"], kicks: [tr`Chutes`, "chute", "chutes"],
};
const KEYS = Object.keys(METRICS);

/** Divisões do eixo em números redondos. */
function ticks(max) {
  const ten = 10 ** Math.floor(Math.log10(max / 4));
  const step = [1, 2, 5, 10].map((n) => n * ten).find((n) => n >= max / 4);
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

/** Refaz o desenho quando a largura muda, para letra e traço ficarem sempre do mesmo tamanho. */
function fitted(box, draw) {
  new ResizeObserver(([e]) => {
    const width = Math.floor(e.contentRect.width);
    if (width > 0 && box.dataset.width !== String(width)) {
      box.dataset.width = width;
      draw(width);
    }
  }).observe(box);
  return box;
}

/**
 * Colunas (total do dia) ou linha (média por partida). Os dois leem igual: passar o mouse, tocar ou usar as setas.
 * Na linha, dia sem partida não tem ponto; o traço liga o anterior ao próximo.
 */
function plot(list, metric, average) {
  const box = h("div", { class: "chart" });
  const [name, one, more] = METRICS[metric];
  const HEIGHT = 220;
  const [top, right, bottom, left] = [10, 6, 26, 38];
  const value = (d) => (average ? (d.games ? d[metric] / d.games : null) : d[metric]);
  const lines = ticks(Math.max(average ? 1 : 4, ...list.map((d) => value(d) ?? 0)));
  const label = (v) => (Number.isInteger(v) ? num(v) : v.toLocaleString(LOCALE, { maximumFractionDigits: 2 }));
  const y = (v) => HEIGHT - bottom - (v / lines.at(-1)) * (HEIGHT - bottom - top);
  const known = list.map((d, i) => (value(d) === null ? -1 : i)).filter((i) => i >= 0);
  let on = null;

  return fitted(box, (width) => {
    const slot = (width - left - right) / list.length;
    const wide = Math.max(1, Math.min(26, slot - 2));
    const x = (i) => left + slot * i + (slot - wide) / 2;
    const mid = (i) => left + slot * (i + 0.5);
    const every = Math.ceil(62 / slot);
    const marks = [];
    const near = (i) => (average ? known.reduce((a, b) => (Math.abs(b - i) < Math.abs(a - i) ? b : a), known[0]) : Math.max(0, Math.min(list.length - 1, i)));
    const point = (i) => {
      if (on !== null) marks[on]?.classList.remove("on");
      box.querySelector(".tip")?.remove();
      on = i ?? null;
      if (on === null) return;
      marks[i]?.classList.add("on");
      const d = list[i];
      const tip = h("div", { class: "tip", role: "status" }, h("span", {}, d.long),
        h("strong", {}, average ? tr`${rate(value(d))} ${tr(more)} por partida` : many(d[metric], one, more)),
        metric !== "games" && h("span", {}, tr`em ${many(d.games, "partida", "partidas")}`));
      box.append(tip);
      tip.style.left = `${mid(i) > width / 2 ? mid(i) - tip.offsetWidth - 16 : mid(i) + 16}px`;
    };
    const step = (way) => {
      if (!average) return near((on ?? list.length - 1) + way);
      const at = known.indexOf(on ?? known.at(-1));
      return known[Math.max(0, Math.min(known.length - 1, at + way))];
    };
    box.replaceChildren(svg(() => h("svg", {
      width, height: HEIGHT, role: "img", tabindex: 0, "aria-label": average ? tr`${name} por partida ao longo do período. Use as setas para ler cada valor.` : tr`${name} ao longo do período. Use as setas para ler cada valor.`,
      onpointermove: (e) => point(near(Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left - left) / slot))),
      onpointerleave: () => point(null),
      onfocus: (e) => e.currentTarget.matches(":focus-visible") && point(near(list.length - 1)),
      onblur: () => point(null),
      onkeydown: (e) => {
        const way = { ArrowLeft: -1, ArrowRight: 1, Home: -list.length, End: list.length }[e.key];
        if (!way) return;
        e.preventDefault();
        point(step(way));
      },
    },
    lines.map((v) => [h("line", { x1: left, x2: width - right, y1: Math.round(y(v)) + 0.5, y2: Math.round(y(v)) + 0.5 }), h("text", { x: left - 10, y: y(v) + 4, "text-anchor": "end" }, label(v))]),
    average && h("path", { class: "line", d: known.map((i, n) => `${n ? "L" : "M"}${mid(i).toFixed(1)} ${y(value(list[i])).toFixed(1)}`).join("") }),
    list.map((d, i) => {
      const v = value(d);
      if (average ? v === null : !v) return (marks.push(null), null);
      const [px, py, r] = [x(i), y(v), Math.min(4, wide / 2)];
      marks.push(average ? h("circle", { class: "dot", cx: mid(i), cy: py, r: known.length > 40 ? 2.5 : 4 })
        : h("path", { class: "col", d: `M${px} ${y(0)}V${py + r}q0 ${-r} ${r} ${-r}h${wide - 2 * r}q${r} 0 ${r} ${r}V${y(0)}Z` }));
      return marks.at(-1);
    }),
    // As datas contam a partir da última e nunca encostam na borda.
    list.map((d, i) => (list.length - 1 - i) % every === 0 && mid(i) > left + 14 && h("text", { x: Math.min(width - 24, mid(i)), y: HEIGHT - 6, "text-anchor": "middle" }, d.short)))));
  });
}

/** Quem escolhe não mostrar os bumps não recebe esse número do servidor. */
const bounces = (numbers) => numbers?.bumps !== undefined;

/** Cartão da evolução: o que mostrar, total ou média por partida, e a troca para tabela. */
function evolution(data, days) {
  const { unit, list } = series(data, days);
  let [metric, average, table] = ["goals", false, false];
  const place = h("div");
  const cell = (d, k) => (average && k !== "games" ? rate(d[k] / d.games) : num(d[k]));
  // Média de partidas ou de vitórias por partida não diz nada.
  const metrics = () => (average ? ["goals", "assists", "bumps", "passes", "kicks"] : ["goals", "assists", "bumps", "games", "wins"]).filter((k) => k !== "bumps" || bounces(data.totals));
  const pick = h("div");
  const paint = () => {
    const shown = ["games", ...metrics().filter((k) => k !== "games")];
    if (!metrics().includes(metric)) metric = "goals";
    pick.replaceChildren(choice(tr`O que mostrar`, metrics().map((k) => [k, METRICS[k][0]]), metric, (v) => {
      metric = v;
      draw();
    }));
    draw(shown);
  };
  const draw = (shown) => place.replaceChildren(table
    ? h("div", { class: "scroll tall", tabindex: 0, role: "region", "aria-label": tr`Evolução` }, h("table", {},
      h("thead", {}, h("tr", {}, h("th", {}, unit), shown.map((k) => h("th", { class: "n" }, METRICS[k][0])))),
      h("tbody", {}, list.filter((d) => d.games).reverse().map((d) => h("tr", {}, h("td", {}, d.long), shown.map((k) => h("td", { class: "n" }, cell(d, k))))))))
    : plot(list, metric, average));
  const mode = choice(tr`Total ou média`, [[false, tr`Total`], [true, tr`Por partida`]], false, (v) => {
    average = v;
    paint();
  });
  const swap = swapper((on) => {
    table = on;
    pick.hidden = on;
    paint();
  });
  paint();
  return card({}, h("div", { class: "card-head" }, title("grafico", tr`Evolução`), swap), h("div", { class: "chart-tools" }, pick, mode), place);
}
function swapper(change) {
  let table = false;
  const words = () => (table ? label("grafico", tr`Ver gráfico`) : label("tabela", tr`Ver em tabela`));
  const button = h("button", { type: "button", class: "plain", onclick: () => {
    table = !table;
    button.replaceChildren(...words());
    change(table);
  } }, words());
  return button;
}

// ---------- Perfil ----------

const RESULTS = { win: [tr`V`, tr`Vitória`], draw: [tr`E`, tr`Empate`], loss: [tr`D`, tr`Derrota`], left: [tr`S`, tr`Saiu antes`] };
const resultOf = (g) => (!g.finished ? "left" : g.mine > g.theirs ? "win" : g.mine < g.theirs ? "loss" : "draw");
const winRate = (t) => {
  const ended = t.wins + t.draws + t.losses;
  return ended ? `${Math.round((t.wins / ended) * 100)}%` : "–";
};
function badge(g) {
  const [letter, name] = RESULTS[resultOf(g)];
  return h("span", { class: `badge ${resultOf(g)}`, title: tr`${name}, ${g.mine} a ${g.theirs}` }, h("span", { "aria-hidden": "true" }, letter), h("span", { class: "sr" }, tr`${name}, ${g.mine} a ${g.theirs}`));
}

const POSITIONS = { goleiro: tr`Goleiro`, defensor: tr`Defensor`, meio: tr`Meio-campo`, atacante: tr`Atacante` };
const TAB_ICONS = { geral: "grafico", partidas: "lista", clipes: "filme", conta: "ajustes" };
const COLORS = { vermelho: tr`Vermelho`, laranja: tr`Laranja`, verde: tr`Verde`, azul: tr`Azul`, roxo: tr`Roxo`, cinza: tr`Cinza` };

/**
 * Topo do perfil: quem é, as últimas partidas, os números principais e as abas.
 * `tabs` é uma lista de [nome, texto, conteúdo]. O topo é montado uma vez; `fill` troca só os números.
 */
function player({ name, user, photo, since, tools, ...rest }, tabs, change) {
  const last = h("div", { class: "player-last" });
  const strip = h("dl", { class: "player-stats" });
  const month = new Date(since * 1000).toLocaleDateString(LOCALE, { month: "long", year: "numeric" });
  const bar = h("div", { class: "tabs", role: "tablist", "aria-label": tr`Partes do perfil` });
  const show = (id) => {
    for (const [i, [tab, , panel]] of tabs.entries()) {
      bar.children[i].setAttribute("aria-selected", String(tab === id));
      bar.children[i].tabIndex = tab === id ? 0 : -1;
      panel.hidden = tab !== id;
    }
    period.hidden = !tabs.find(([tab]) => tab === id)[3];
  };
  const go = (id) => {
    show(id);
    history.replaceState(null, "", id === tabs[0][0] ? location.pathname : `#${id}`);
  };
  for (const [id, text, panel] of tabs) {
    panel.id = `aba-${id}`;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-label", text);
    bar.append(h("button", { type: "button", role: "tab", "aria-controls": panel.id, onclick: () => go(id), onkeydown: (e) => {
      const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!way) return;
      const next = (tabs.findIndex(([tab]) => tab === id) + way + tabs.length) % tabs.length;
      go(tabs[next][0]);
      bar.children[next].focus();
    } }, label(TAB_ICONS[id], text)));
  }
  const period = choice(tr`Período`, [[7, tr`7 dias`], [30, tr`30 dias`], [90, tr`90 dias`], [0, tr`Tudo`]], 0, change);
  const [picture, who] = [h("div"), h("div", { class: "player-who" })];
  const box = h("section", {},
    h("div", { class: "player-top" },
      picture, who,
      h("div", { class: "player-side" }, last, tools?.length > 0 && h("div", { class: "player-tools" }, tools))),
    strip,
    h("div", { class: "player-bar" }, bar, period));
  const byAddress = () => {
    const wanted = location.hash.slice(1);
    show(tabs.some(([id]) => id === wanted) ? wanted : tabs[0][0]);
  };
  byAddress();
  window.onhashchange = byAddress;
  const fill = (t, recent) => {
    const played = t.games > 0;
    const per = (n) => (played ? rate(n / t.games) : "–");
    last.replaceChildren(...(recent.length ? [h("span", {}, recent.length === 1 ? tr`Última partida` : tr`Últimas ${Math.min(10, recent.length)}`), h("div", {}, recent.slice(-10).map(badge))] : []));
    strip.replaceChildren(...[[tr`Partidas`, num(t.games)], [tr`Vitórias`, winRate(t)], [tr`Gols`, num(t.goals)], [tr`Gols por partida`, per(t.goals)], [tr`Assistências`, num(t.assists)], bounces(t) ? [tr`Bumps`, num(t.bumps)] : [tr`Passes`, num(t.passes)]]
      .map(([what, value]) => h("div", {}, h("dt", {}, what), h("dd", {}, value))));
  };
  /** Mostra o que a pessoa escreveu no perfil. A tela de editar usa isto como prévia. */
  const look = (p) => {
    // Só cor e posição da lista: o que vem de fora nunca vira classe nem texto solto.
    box.className = `player tone-${Object.hasOwn(COLORS, p.color) ? p.color : "vermelho"}`;
    box.setAttribute("aria-label", tr`Perfil de ${p.name}`);
    if (!photo || !picture.firstChild) picture.replaceChildren(face(p.name, photo, true));
    who.replaceChildren(h("h1", {}, p.name), h("p", {}, user && h("span", {}, `@${user}`), Object.hasOwn(POSITIONS, p.position) && h("span", {}, POSITIONS[p.position]), h("span", {}, tr`No TOCO desde ${month}`)), ...(p.bio ? [h("p", { class: "player-bio" }, p.bio)] : []));
  };
  look({ name, ...rest });
  return { box, fill, go, look, panels: tabs.map(([, , panel]) => panel) };
}

/** Partidas em tabela, da mais nova para a mais antiga. `where` põe a sala e o horário, que só o dono vê. */
function gameTable(list, where, foot) {
  const cells = [[tr`Gols`, (g) => num(g.goals)], [tr`Assist.`, (g) => num(g.assists)], bounces(list[0]) && [tr`Bumps`, (g) => num(g.bumps)], [tr`Passes`, (g) => num(g.passes), "less"], [tr`Chutes`, (g) => num(g.kicks), "less"], [tr`Posse`, (g) => `${g.ball_share}%`, "less"], [tr`Tempo`, (g) => clock(g.seconds), "less"]].filter(Boolean);
  return card({ class: "stack" }, h("div", { class: "card-head" }, title("lista", list.length === 1 ? tr`Última partida` : tr`Últimas partidas`), foot),
    h("table", { class: `games ${where ? "with-room" : ""}` },
      h("thead", {}, h("tr", {}, h("th", {}, tr`Placar`), where && h("th", { class: "room" }, tr`Sala`), cells.map(([name, , less]) => h("th", { class: `n ${less ?? ""}` }, name)))),
      h("tbody", {}, list.map((g) => h("tr", { class: resultOf(g) }, h("td", {}, h("div", { class: "score" }, badge(g), h("strong", { "aria-hidden": "true" }, `${g.mine} : ${g.theirs}`))), where && h("td", { class: "room" }, where(g)),
        cells.map(([, value, less]) => h("td", { class: `n ${less ?? ""}` }, value(g))))))));
}

/** Rosca com a parte de vitórias, empates e derrotas. */
function outcome(t) {
  const ended = t.wins + t.draws + t.losses;
  const parts = [["is-win", t.wins, "vitória", "vitórias"], ["is-draw", t.draws, "empate", "empates"], ["is-loss", t.losses, "derrota", "derrotas"]];
  const [size, r] = [148, 62];
  const around = 2 * Math.PI * r;
  const gap = parts.filter((p) => p[1]).length > 1 ? 3 : 0;
  let from = 0;
  const ring = svg(() => h("svg", { width: size, height: size, viewBox: `0 0 ${size} ${size}`, "aria-hidden": "true" }, h("circle", { class: "ring", cx: size / 2, cy: size / 2, r }),
    parts.filter((p) => p[1]).map(([tone, n]) => {
      const long = (n / ended) * around;
      const arc = h("circle", { class: `ring ${tone}`, cx: size / 2, cy: size / 2, r, "stroke-dasharray": `${Math.max(1, long - gap)} ${around}`, "stroke-dashoffset": -from, transform: `rotate(-90 ${size / 2} ${size / 2})` });
      from += long;
      return arc;
    })));
  return card({ class: "stack" }, h("div", { class: "card-head" }, title("trofeu", tr`Resultados`)),
    h("div", { class: "outcome" }, h("div", { class: "donut" }, ring, h("p", {}, h("strong", {}, winRate(t)), h("span", {}, tr`vitórias`))),
      h("ul", {}, parts.map(([tone, n, one, more]) => h("li", {}, h("i", { class: tone }), h("strong", {}, num(n)), tr(n === 1 ? one : more))))),
    t.games > ended && h("p", { class: "muted" }, tr`${many(t.games - ended, "partida ficou", "partidas ficaram")} de fora: saída antes do fim.`));
}

/** Total e média de cada número. */
function numbers(t) {
  const rows = [[tr`Gols`, t.goals], [tr`Assistências`, t.assists], bounces(t) && [tr`Bumps`, t.bumps], [tr`Passes`, t.passes], [tr`Chutes`, t.kicks], t.own_goals > 0 && [tr`Gols contra`, t.own_goals]].filter(Boolean);
  return card({ class: "stack" }, h("div", { class: "card-head" }, title("numeros", tr`Números`)),
    h("table", { class: "numbers" }, h("thead", {}, h("tr", {}, h("th", {}, h("span", { class: "sr" }, tr`Número`)), h("th", { class: "n" }, tr`Total`), h("th", { class: "n" }, tr`Por partida`))),
      h("tbody", {}, rows.map(([name, n]) => h("tr", {}, h("td", {}, name), h("td", { class: "n" }, num(n)), h("td", { class: "n" }, rate(n / t.games)))))));
}

function records(t, data) {
  const top = data.days.reduce((a, b) => (b.goals > (a?.goals ?? 0) ? b : a), null);
  const rows = [[tr`Mais gols em uma partida`, num(t.best)], [tr`Vitórias seguidas`, num(t.streak)], top && [tr`Mais gols em um dia`, num(top.goals), dayDate(top.day, { day: "numeric", month: "short" })],
    [tr`Posse de bola`, `${t.ball_share}%`], [tr`Tempo em campo`, time(t.seconds)]].filter(Boolean);
  return card({ class: "stack" }, h("div", { class: "card-head" }, title("medalha", tr`Marcas`)),
    h("dl", { class: "records" }, rows.map(([name, value, more]) => h("div", {}, h("dt", {}, name, more && h("span", {}, more)), h("dd", {}, value)))));
}

const columns = (wide, side) => h("div", { class: "columns" }, h("div", { class: "column" }, wide.filter(Boolean)), h("aside", { class: "column" }, side.filter(Boolean)));

// ---------- Clipes ----------

const left = (s) => (s >= 3600 ? `${Math.floor(s / 3600)} h` : `${Math.max(1, Math.floor(s / 60))} min`);

/** Clipes no topo do perfil: os destacados ou, se não houver nenhum, os quatro mais novos. */
function spotlight(data, more) {
  const listed = data.clips.filter((c) => c.listed);
  const pinned = listed.filter((c) => c.pinned);
  const some = (pinned.length ? pinned : listed).slice(0, 4);
  return some.length > 0 && card({ class: "stack" }, h("div", { class: "card-head" }, title(pinned.length ? "estrela-cheia" : "filme", pinned.length ? tr`Clipes em destaque` : tr`Clipes`), more), h("ul", { class: `clips top top-${some.length}` }, some.map((c) => clipCard(c, data.now))));
}

/** `tools` são os botões de quem é dono. Sem eles, o cartão só abre o clipe. */
function clipCard(c, now, tools) {
  const img = h("img", { src: c.cover, alt: "", loading: "lazy", referrerpolicy: "no-referrer" });
  img.addEventListener("error", () => img.remove());
  return h("li", { class: "clip" },
    h("a", { class: "clip-cover", href: `/c/${c.id}`, "aria-label": tr`Ver o clipe ${c.title}` }, img, tools && c.pinned && h("span", { class: "clip-pin" }, label("estrela-cheia", tr`Destaque`)), h("span", { class: "clip-time" }, clock(Math.round(c.seconds)))),
    h("div", { class: "clip-info" }, h("strong", {}, c.title), h("p", { class: "muted" }, tr`Some em ${left(c.expires_at - now)}`)),
    tools && h("div", { class: "clip-tools" }, tools));
}
