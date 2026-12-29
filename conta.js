"use strict";

// Tudo o que vem do servidor entra na página como texto, nunca como HTML: nome de sala é escrito por qualquer um.

const main = document.getElementById("conteudo");
const corner = document.getElementById("pessoa");
const zone = -new Date().getTimezoneOffset();

const ERRORS = {
  desligado: "O login ainda não está ligado. Volte mais tarde.",
  expirou: "O login demorou demais ou foi aberto em outra janela. Tente de novo.",
  cancelado: "Você cancelou no Discord. Quando quiser, é só entrar de novo.",
  discord: "O Discord não confirmou o login. Tente de novo.",
  bloqueada: "Esta conta está bloqueada. Para saber o motivo ou pedir a exclusão dos seus dados, escreva no suporte do nosso Discord.",
  espere: "Muitas tentativas seguidas. Espere um minuto.",
  servidor: "Algo deu errado do nosso lado. Tente de novo em instantes.",
};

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

const num = (n) => n.toLocaleString("pt-BR");
const rate = (n) => n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const many = (n, one, more) => `${num(n)} ${n === 1 ? one : more}`;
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
  const hour = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  if (days === 0) return `hoje, ${hour}`;
  if (days === 1) return `ontem, ${hour}`;
  return `${d.toLocaleDateString("pt-BR", { day: "numeric", month: "short", ...(days > 300 && { year: "numeric" }) }).replace(".", "")}, ${hour}`;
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
    throw new Refused(0, "Sem conexão com o servidor. Confira sua internet e tente de novo.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Refused(res.status, data.error ?? "Não deu certo. Tente de novo.");
  return data;
}

const title = (text, id) => h("h2", { class: "card-title", id }, text);
const card = (props, ...kids) => h("section", { ...props, class: `card ${props.class ?? ""}` }, ...kids);
const note = (text, tone = "") => h("p", { class: `note ${tone}`, role: tone === "bad" ? "alert" : "status" }, text);
/** Roda uma ação de botão. Se falhar, mostra o motivo no topo; se a sessão acabou, volta para o login. */
async function act(button, work) {
  button.disabled = true;
  try {
    await work();
  } catch (e) {
    if (e.status === 401) return gate("Sua sessão terminou. Entre de novo.");
    main.querySelector(".note.bad")?.remove();
    main.prepend(note(e.message, "bad"));
    main.firstChild.scrollIntoView({ block: "center" });
  } finally {
    button.disabled = false;
  }
}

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

function ask(question, text, action, work) {
  const go = h("button", { type: "button", class: "btn-primary btn-sm" }, action);
  const box = h("dialog", { class: "toco-dialog", "aria-labelledby": "pergunta" }, h("h2", { class: "toco-dialog-title", id: "pergunta" }, question), ...text.map((t) => h("p", {}, t)),
    h("div", { class: "toco-dialog-actions" }, h("button", { type: "button", class: "btn-secondary btn-sm", onclick: () => box.close() }, "Cancelar"), go));
  go.addEventListener("click", () => act(go, async () => {
    try {
      await work();
    } finally {
      box.close();
    }
  }));
  box.addEventListener("close", () => box.remove());
  document.body.append(box);
  box.showModal();
}

// ---------- Entrar ----------

const kicker = (text) => h("div", { class: "kicker" }, h("span", { class: "kicker-bar", "aria-hidden": "true" }), h("span", {}, text));

function gate(message) {
  localStorage.removeItem("entrou");
  corner.replaceChildren();
  main.replaceChildren(h("section", { class: "gate" },
    kicker("Minha conta"),
    message && note(message, "bad"),
    h("h1", { class: "section-title" }, linking() ? "Entre para conectar o " : "Entre para ver suas ", h("span", { class: "text-accent" }, linking() ? "TOCO" : "estatísticas")),
    h("p", {}, "O login é pelo Discord. Ele nos conta seu nome, sua foto e o número da sua conta. Não recebemos sua senha, seu e-mail nem suas mensagens."),
    h("p", {}, "Quem cria a conta entra também no servidor do TOCO no Discord. Se não quiser ficar, é só sair de lá: a conta continua."),
    h("a", { class: "btn-discord btn-lg", href: "/api/entrar" }, "Entrar com o Discord"),
    h("p", { class: "muted" }, "Veja o que fica guardado em ", h("a", { href: "/privacidade" }, "Privacidade"), ".")));
}

// ---------- Conectar o programa ----------

/** O TOCO abre `/conta#ligar=porta.desafio`. O pedido espera aqui enquanto a pessoa entra com o Discord. */
function linking() {
  const [port, challenge] = (sessionStorage.getItem("ligar") ?? "").split(".");
  return Number(port) >= 1024 && Number(port) <= 65535 && /^[\w-]{43}$/.test(challenge ?? "") ? { port: Number(port), challenge } : null;
}
function connect(me, request) {
  sessionStorage.removeItem("ligar");
  ask("Conectar o TOCO a esta conta?", [`As partidas jogadas neste computador vão aparecer na conta de ${me.account.name}.`, "Só continue se foi você que clicou em Conectar no TOCO."], "Conectar", async () => {
    const { codigo } = await call("POST", "/ligar", { desafio: request.challenge });
    location.assign(`http://127.0.0.1:${request.port}/volta?codigo=${encodeURIComponent(codigo)}`);
  });
}

// ---------- Gráfico ----------

const dayDate = (day, options) => new Date(day * 86400000).toLocaleDateString("pt-BR", { timeZone: "UTC", ...options }).replaceAll(".", "");

/** Um item por dia, com os dias vazios. Período longo vira um item por mês. */
function series(data, days) {
  const first = days ? data.today - days + 1 : (data.days[0]?.day ?? data.today);
  const zero = () => ({ games: 0, goals: 0, assists: 0 });
  const add = (to, d) => ["games", "goals", "assists"].forEach((k) => (to[k] += d[k]));
  if (data.today - first < 92) {
    const out = Array.from({ length: Math.max(7, data.today - first + 1) }, (_, i) => {
      const day = data.today - Math.max(6, data.today - first) + i;
      return { ...zero(), day, short: dayDate(day, { day: "numeric", month: "short" }).replace(" de ", " "), long: dayDate(day, { weekday: "long", day: "numeric", month: "long" }) };
    });
    for (const d of data.days) add(out[d.day - out[0].day] ?? zero(), d);
    return { unit: "Dia", list: out };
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
  return { unit: "Mês", list: out };
}

const METRICS = { goals: ["Gols", "gol", "gols"], assists: ["Assistências", "assistência", "assistências"], games: ["Partidas", "partida", "partidas"] };

function columns(list, metric) {
  const box = h("div", { class: "chart" });
  const [name, one, more] = METRICS[metric];
  const HEIGHT = 220;
  const [top, right, bottom, left] = [8, 4, 26, 34];
  const max = Math.max(4, ...list.map((d) => d[metric]));
  const ten = 10 ** Math.floor(Math.log10(max / 4));
  const step = [1, 2, 5, 10].map((n) => n * ten).find((n) => n >= max / 4);
  const lines = Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
  const y = (v) => HEIGHT - bottom - (v / lines.at(-1)) * (HEIGHT - bottom - top);
  let on = null;

  function draw(width) {
    const slot = (width - left - right) / list.length;
    const wide = Math.max(1, Math.min(26, slot - 2));
    const x = (i) => left + slot * i + (slot - wide) / 2;
    const every = Math.ceil(58 / slot);
    const bars = [];
    const point = (i) => {
      if (on !== null) bars[on]?.classList.remove("on");
      box.querySelector(".tip")?.remove();
      on = i;
      if (i === null) return;
      bars[i]?.classList.add("on");
      const d = list[i];
      const tip = h("div", { class: "tip", role: "status" }, h("span", {}, d.long), h("strong", {}, many(d[metric], one, more)),
        metric !== "games" && h("span", {}, `em ${many(d.games, "partida", "partidas")}`));
      box.append(tip);
      const at = x(i) + wide / 2;
      tip.style.left = `${at > width / 2 ? at - tip.offsetWidth - 16 : at + 16}px`;
    };
    const chart = svg(() => h("svg", {
      width, height: HEIGHT, role: "img", tabindex: 0, "aria-label": `${name} ao longo do período. Use as setas para ler cada valor.`,
      onpointermove: (e) => point(Math.max(0, Math.min(list.length - 1, Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left - left) / slot)))),
      onpointerleave: () => point(null),
      onfocus: (e) => e.currentTarget.matches(":focus-visible") && point(list.length - 1),
      onblur: () => point(null),
      onkeydown: (e) => {
        const jump = { ArrowLeft: -1, ArrowRight: 1, Home: -list.length, End: list.length }[e.key];
        if (!jump) return;
        e.preventDefault();
        point(Math.max(0, Math.min(list.length - 1, (on ?? list.length - 1) + jump)));
      },
    },
    lines.map((v) => [h("line", { x1: left, x2: width - right, y1: Math.round(y(v)) + 0.5, y2: Math.round(y(v)) + 0.5 }), h("text", { x: left - 8, y: y(v) + 4, "text-anchor": "end" }, num(v))]),
    list.map((d, i) => {
      if (!d[metric]) return (bars.push(null), null);
      const [px, py, r] = [x(i), y(d[metric]), Math.min(4, wide / 2)];
      bars.push(h("path", { class: "col", d: `M${px} ${y(0)}V${py + r}q0 ${-r} ${r} ${-r}h${wide - 2 * r}q${r} 0 ${r} ${r}V${y(0)}Z` }));
      return bars.at(-1);
    }),
    list.map((d, i) => (list.length - 1 - i) % every === 0 && x(i) > left + 8 && h("text", { x: Math.min(width - 22, x(i) + wide / 2), y: HEIGHT - 6, "text-anchor": "middle" }, d.short))));
    box.replaceChildren(chart);
  }
  new ResizeObserver(([e]) => {
    const width = Math.floor(e.contentRect.width);
    if (width > 0 && box.dataset.width !== String(width)) {
      box.dataset.width = width;
      draw(width);
    }
  }).observe(box);
  return box;
}

function chartSection(data, days) {
  const { unit, list } = series(data, days);
  let metric = "goals";
  let table = false;
  const place = h("div");
  const paint = () => {
    place.replaceChildren(table
      ? h("div", { class: "scroll tall", tabindex: 0, role: "region", "aria-label": "Números do período" }, h("table", {},
        h("thead", {}, h("tr", {}, h("th", {}, unit), h("th", { class: "n" }, "Partidas"), h("th", { class: "n" }, "Gols"), h("th", { class: "n" }, "Assistências"))),
        h("tbody", {}, list.filter((d) => d.games).reverse().map((d) => h("tr", {}, h("td", {}, d.long), h("td", { class: "n" }, num(d.games)), h("td", { class: "n" }, num(d.goals)), h("td", { class: "n" }, num(d.assists)))))))
      : columns(list, metric));
  };
  const pick = choice("O que mostrar", Object.entries(METRICS).map(([k, v]) => [k, v[0]]), metric, (v) => {
    metric = v;
    paint();
  });
  const swap = h("button", { type: "button", class: "plain", onclick: () => {
    table = !table;
    pick.hidden = table;
    swap.textContent = table ? "Ver gráfico" : "Ver em tabela";
    paint();
  } }, "Ver em tabela");
  paint();
  return card({}, h("div", { class: "head" }, title(unit === "Dia" ? "Dia a dia" : "Mês a mês"), h("div", { class: "head" }, pick, swap)), place);
}

// ---------- Estatísticas ----------

function numbers(t) {
  const ended = t.wins + t.draws + t.losses;
  const facts = [
    ["Gols por partida", rate(t.goals / t.games)], ["Assistências", num(t.assists)], ["Bumps", num(t.bumps)], ["Recorde de gols", num(t.best)],
    ["Passes", num(t.passes)], ["Chutes", num(t.kicks)], ["Posse de bola", `${t.ball_share}%`], ["Tempo em campo", time(t.seconds)],
  ];
  const parts = [["is-win", t.wins, "vitória", "vitórias"], ["is-draw", t.draws, "empate", "empates"], ["is-loss", t.losses, "derrota", "derrotas"]];
  const bar = h("div", { class: "result", "aria-hidden": "true" }, parts.filter((p) => p[1]).map(([tone, n]) => {
    const e = h("span", { class: tone });
    e.style.flexGrow = n;
    return e;
  }));
  return [
    card({ class: "total", "aria-label": "Resumo" },
      h("div", {}, h("p", { class: "goals" }, num(t.goals)), h("p", {}, `${t.goals === 1 ? "gol" : "gols"} em ${many(t.games, "partida", "partidas")}`)),
      h("dl", { class: "facts" }, facts.map(([name, value]) => h("div", {}, h("dt", {}, name), h("dd", {}, value))))),
    ended > 0 && card({}, title(`${Math.round((t.wins / ended) * 100)}% de vitórias`), bar,
      h("p", { class: "keys" }, parts.map(([tone, n, one, more]) => h("span", {}, h("i", { class: tone }), many(n, one, more)))),
      t.games > ended && h("p", { class: "muted" }, `${many(t.games - ended, "partida não entra", "partidas não entram")} aqui porque você saiu antes do fim.`)),
  ];
}

const roomName = (r) => r.room ?? "Sala privada";
const partner = (r) => r.partner && h("span", { class: "tag" }, r.partner);

function rooms(list) {
  return card({}, title("Últimas salas"), h("div", { class: "scroll" }, h("table", {},
    h("thead", {}, h("tr", {}, h("th", {}, "Sala"), h("th", { class: "n" }, "Partidas"), h("th", { class: "n" }, "Vitórias"), h("th", { class: "n" }, "Gols"), h("th", { class: "n" }, "Assistências"), h("th", { class: "n" }, "Última vez"))),
    h("tbody", {}, list.map((r) => h("tr", {}, h("td", {}, roomName(r), partner(r)), h("td", { class: "n" }, num(r.games)), h("td", { class: "n" }, num(r.wins)), h("td", { class: "n" }, num(r.goals)), h("td", { class: "n" }, num(r.assists)), h("td", { class: "n" }, when(r.last))))))));
}

function game(g) {
  const [red, blue] = g.team === "red" ? [g.mine, g.theirs] : [g.theirs, g.mine];
  const [tone, how] = !g.finished ? ["draw", "Saiu antes"] : g.mine > g.theirs ? ["win", "Vitória"] : g.mine < g.theirs ? ["loss", "Derrota"] : ["draw", "Empate"];
  const did = [g.goals && many(g.goals, "gol", "gols"), g.assists && many(g.assists, "assistência", "assistências")].filter(Boolean).join(", ") || "Sem gols";
  const facts = [["Você jogou de", g.team === "red" ? "vermelho" : "azul"], ["Tempo", clock(g.seconds)], ["Bumps", num(g.bumps)], ["Passes", num(g.passes)], ["Chutes", num(g.kicks)], ["Posse", `${g.ball_share}%`], g.own_goals && ["Gols contra", num(g.own_goals)], ["Jogadores", num(g.players)]];
  return h("details", {},
    h("summary", {},
      h("span", { class: "board", role: "img", "aria-label": `Vermelho ${red}, azul ${blue}` }, h("span", {}, String(red)), h("span", {}, String(blue))),
      h("span", { class: "where" }, h("strong", {}, roomName(g)), h("span", {}, when(g.started_at), g.partner && `, ${g.partner}`)),
      h("span", { class: "did" }, did), h("span", { class: `how ${tone}` }, how)),
    h("dl", {}, facts.filter(Boolean).map(([name, value]) => h("div", {}, h("dt", {}, name), h("dd", {}, value)))));
}

function matches(first, days) {
  const list = h("div", { class: "matches" }, first.games.map(game));
  let last = first.games.at(-1)?.started_at;
  const more = first.more && h("button", { type: "button", class: "btn-secondary btn-sm", onclick: () => act(more, async () => {
    const next = await call("GET", `/partidas?dias=${days}&fuso=${zone}&antes=${last}`);
    list.append(...next.games.map(game));
    last = next.games.at(-1)?.started_at;
    more.hidden = !next.more;
  }) }, "Ver mais antigas");
  return card({}, title("Partidas"), h("p", { class: "muted" }, "Clique em uma partida para ver os detalhes."), list, more);
}

function empty(days) {
  if (days) return card({}, h("p", {}, `Nenhuma partida nos últimos ${days} dias. Escolha um período maior.`));
  return card({ class: "prose" }, title("Ainda não tem partida aqui"),
    h("p", {}, "As partidas começam a ser guardadas na próxima versão do TOCO. Quando ela sair, abra Configurações, clique em Conectar conta e jogue."),
    h("p", {}, "Conta toda partida com gente nos dois times por pelo menos 1 minuto. Treino, replay e sala em que você está sozinho ficam de fora."));
}

// ---------- Minha conta ----------

function settings(me) {
  const keep = h("input", { type: "checkbox", role: "switch", id: "guardar", "aria-describedby": "guardar-texto" });
  keep.checked = me.account.keep_games;
  keep.addEventListener("change", () => act(keep, async () => {
    const wanted = keep.checked;
    keep.checked = !wanted; // Só muda de vez quando o servidor confirma.
    await call("PATCH", "/eu", { keep_games: wanted });
    keep.checked = wanted;
  }));
  const others = me.devices.filter((d) => !d.current);
  const names = others.slice(0, 4).map((d) => `${d.kind === "toco" ? "TOCO" : "Navegador"}, usado ${when(d.seen_at)}`).join("; ");
  const end = h("button", { type: "button", class: "btn-secondary btn-sm", onclick: () => act(end, async () => {
    await call("POST", "/sair-dos-outros");
    await start();
  }) }, "Desconectar os outros");
  return card({ id: "conta" }, title("Minha conta"), h("div", { class: "settings" },
    h("div", {}, h("div", {}, h("label", { for: "guardar" }, h("strong", {}, "Guardar minhas partidas")), h("p", { class: "muted", id: "guardar-texto" }, "Desligado, nenhuma partida nova é guardada. As antigas continuam aqui.")), keep),
    h("div", {}, h("div", {}, h("strong", {}, "Aparelhos conectados"), h("p", { class: "muted" }, others.length ? `Este navegador e mais ${others.length}: ${names}${others.length > 4 ? "…" : "."}` : "Só este navegador.")), others.length > 0 && end),
    h("div", {}, h("div", {}, h("strong", {}, "Baixar meus dados"), h("p", { class: "muted" }, "Um arquivo com tudo o que temos sobre você.")), h("a", { class: "btn-secondary btn-sm", href: "/api/eu/dados", download: "meus-dados-toco.json" }, "Baixar")),
    h("div", {}, h("div", {}, h("strong", {}, "Excluir minha conta"), h("p", { class: "muted" }, "Apaga a conta e todas as partidas. Não dá para desfazer.")),
      h("button", { type: "button", class: "btn-secondary btn-sm danger", onclick: () => ask("Excluir sua conta?", ["Sua conta, todas as suas partidas e os aparelhos conectados serão apagados agora. Não dá para desfazer.", "Isso não tira você do nosso servidor no Discord. Se quiser sair de lá, saia pelo próprio Discord."], "Excluir para sempre", async () => {
        await call("DELETE", "/eu", { excluir: true });
        gate();
        main.firstChild.prepend(note("Sua conta foi excluída.", "good"));
      }) }, "Excluir conta"))));
}

function person({ account }) {
  localStorage.setItem("entrou", "1"); // Só muda o texto do botão na página inicial.
  const face = h("span", { class: "face", "aria-hidden": "true" }, [...account.name][0].toUpperCase());
  if (account.avatar && /^\d+$/.test(account.discord_id)) {
    const img = h("img", { src: `https://cdn.discordapp.com/avatars/${account.discord_id}/${account.avatar}.png?size=64`, alt: "", width: 34, height: 34, referrerpolicy: "no-referrer" });
    img.addEventListener("load", () => face.replaceChildren(img));
  }
  const panel = account.admin && h("button", { type: "button", class: "btn-secondary btn-sm", onclick: () => act(panel, async () => {
    try {
      location.assign((await call("POST", "/painel")).url);
    } catch (e) {
      // Login antigo: o painel pede um novo, e o Discord resolve em um clique.
      if (e.status !== 409) throw e;
      location.assign("/api/entrar");
    }
  }) }, "Abrir painel");
  const out = h("button", { type: "button", class: "btn-secondary btn-sm", onclick: () => act(out, async () => {
    await call("POST", "/sair");
    gate();
  }) }, "Sair");
  corner.replaceChildren(face, h("span", { class: "name" }, account.name), ...[panel, out].filter(Boolean));
}

// ---------- Página ----------

let turn = 0;
function page(me, welcome) {
  person(me);
  const body = h("div", { class: "account" });
  const load = async (days) => {
    const mine = ++turn;
    body.classList.add("busy");
    try {
      const query = `dias=${days}&fuso=${zone}`;
      const [data, first] = await Promise.all([call("GET", `/resumo?${query}`), call("GET", `/partidas?${query}`)]);
      if (mine !== turn) return; // Trocou de período antes da resposta.
      const sections = data.totals.games ? [...numbers(data.totals), chartSection(data, days), rooms(data.rooms), matches(first, days)] : [empty(days)];
      body.replaceChildren(...sections.filter(Boolean));
    } catch (e) {
      if (e.status === 401) return gate("Sua sessão terminou. Entre de novo.");
      if (mine === turn) body.replaceChildren(note(e.message, "bad"));
    }
    body.classList.remove("busy");
  };
  main.replaceChildren(...[welcome && note(welcome, "good"),
    h("div", { class: "head" }, h("div", {}, kicker("Minha conta"), h("h1", { class: "section-title" }, "Suas ", h("span", { class: "text-accent" }, "estatísticas"))), choice("Período", [[7, "7 dias"], [30, "30 dias"], [90, "90 dias"], [0, "Tudo"]], 0, load)),
    body, settings(me)].filter(Boolean));
  void load(0);
}

async function start() {
  const query = new URLSearchParams(location.search);
  const asked = location.hash.match(/^#ligar=(\d+\.[\w-]+)$/);
  if (asked) sessionStorage.setItem("ligar", asked[1]);
  if (location.search || asked) history.replaceState(null, "", "/conta");
  const joined = query.get("nova") === "servidor" ? "Conta criada. Você já está no servidor do TOCO no Discord." : query.has("nova") ? "Conta criada." : "";
  try {
    const me = await call("GET", "/eu");
    csrf = me.csrf;
    page(me, joined);
    const request = linking();
    if (request) connect(me, request);
  } catch (e) {
    const known = Object.hasOwn(ERRORS, query.get("erro") ?? "") ? ERRORS[query.get("erro")] : "";
    gate(e.status === 401 ? known : e.message);
  }
}
void start();
