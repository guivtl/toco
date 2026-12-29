"use strict";

// Peças que a conta, o perfil público e a página de um clipe usam.
// Tudo o que vem do servidor entra na página como texto, nunca como HTML: nome de sala é escrito por qualquer um.

const main = document.getElementById("conteudo");
const zone = -new Date().getTimezoneOffset();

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
  const before = button.textContent;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = "Link copiado";
  } catch {
    // Alguns navegadores bloqueiam a cópia. A pessoa ainda consegue copiar à mão.
    prompt("Copie o link:", text);
  }
  setTimeout(() => (button.textContent = before), 2000);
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

// ---------- Gráfico ----------

const dayDate = (day, options) => new Date(day * 86400000).toLocaleDateString("pt-BR", { timeZone: "UTC", ...options }).replaceAll(".", "");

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

const METRICS = {
  goals: ["Gols", "gol", "gols"], assists: ["Assistências", "assistência", "assistências"], games: ["Partidas", "partida", "partidas"],
  wins: ["Vitórias", "vitória", "vitórias"], bumps: ["Bumps", "bump", "bumps"], passes: ["Passes", "passe", "passes"], kicks: ["Chutes", "chute", "chutes"],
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
  const label = (v) => (Number.isInteger(v) ? num(v) : v.toLocaleString("pt-BR", { maximumFractionDigits: 2 }));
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
        h("strong", {}, average ? `${rate(value(d))} ${more} por partida` : many(d[metric], one, more)),
        metric !== "games" && h("span", {}, `em ${many(d.games, "partida", "partidas")}`));
      box.append(tip);
      tip.style.left = `${mid(i) > width / 2 ? mid(i) - tip.offsetWidth - 16 : mid(i) + 16}px`;
    };
    const step = (way) => {
      if (!average) return near((on ?? list.length - 1) + way);
      const at = known.indexOf(on ?? known.at(-1));
      return known[Math.max(0, Math.min(known.length - 1, at + way))];
    };
    box.replaceChildren(svg(() => h("svg", {
      width, height: HEIGHT, role: "img", tabindex: 0, "aria-label": `${name}${average ? " por partida" : ""} ao longo do período. Use as setas para ler cada valor.`,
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

/** Cartão de gráfico com a escolha do que mostrar e a troca para tabela. */
function chartCard(name, list, unit, average, metrics) {
  let metric = metrics[0];
  let table = false;
  const place = h("div");
  const cell = (d, k) => (average && k !== "games" ? rate(d[k] / d.games) : num(d[k]));
  const paint = () => {
    const shown = ["games", ...metrics.filter((k) => k !== "games")];
    place.replaceChildren(table
      ? h("div", { class: "scroll tall", tabindex: 0, role: "region", "aria-label": name }, h("table", {},
        h("thead", {}, h("tr", {}, h("th", {}, unit), shown.map((k) => h("th", { class: "n" }, METRICS[k][0])))),
        h("tbody", {}, list.filter((d) => d.games).reverse().map((d) => h("tr", {}, h("td", {}, d.long), shown.map((k) => h("td", { class: "n" }, cell(d, k))))))))
      : plot(list, metric, average));
  };
  const pick = choice("O que mostrar", metrics.map((k) => [k, METRICS[k][0]]), metric, (v) => {
    metric = v;
    paint();
  });
  const swap = swapper((on) => {
    table = on;
    pick.hidden = on;
    paint();
  });
  paint();
  return card({}, h("div", { class: "card-head" }, title(name), swap), pick, place);
}
function swapper(change) {
  let table = false;
  const button = h("button", { type: "button", class: "plain", onclick: () => {
    table = !table;
    button.textContent = table ? "Ver gráfico" : "Ver em tabela";
    change(table);
  } }, "Ver em tabela");
  return button;
}

// ---------- Números ----------

function summary(t) {
  const facts = [
    ["Gols por partida", rate(t.goals / t.games)], ["Assistências", num(t.assists)], ["Bumps", num(t.bumps)], ["Recorde de gols", num(t.best)],
    ["Passes", num(t.passes)], ["Chutes", num(t.kicks)], ["Posse de bola", `${t.ball_share}%`], ["Tempo em campo", time(t.seconds)],
  ];
  return card({ class: "total", "aria-label": "Resumo" },
    h("div", {}, h("p", { class: `goals${num(t.goals)[0] === "1" ? " one" : ""}` }, num(t.goals)), h("p", {}, `${t.goals === 1 ? "gol" : "gols"} em ${many(t.games, "partida", "partidas")}`)),
    h("dl", { class: "facts" }, facts.map(([name, value]) => h("div", {}, h("dt", {}, name), h("dd", {}, value)))));
}

const RESULTS = { win: ["V", "Vitória"], draw: ["E", "Empate"], loss: ["D", "Derrota"], left: ["S", "Saiu antes"] };
const resultOf = (g) => (!g.finished ? "left" : g.mine > g.theirs ? "win" : g.mine < g.theirs ? "loss" : "draw");

function results(t, recent) {
  const ended = t.wins + t.draws + t.losses;
  const parts = [["is-win", t.wins, "vitória", "vitórias"], ["is-draw", t.draws, "empate", "empates"], ["is-loss", t.losses, "derrota", "derrotas"]];
  const bar = h("div", { class: "result", "aria-hidden": "true" }, parts.filter((p) => p[1]).map(([tone, n]) => {
    const e = h("span", { class: tone });
    e.style.flexGrow = n;
    return e;
  }));
  return card({ class: "stack" }, h("div", { class: "card-head" }, title(ended ? `${Math.round((t.wins / ended) * 100)}% de vitórias` : "Resultados")),
    ended > 0 && bar,
    ended > 0 && h("p", { class: "keys" }, parts.map(([tone, n, one, more]) => h("span", {}, h("i", { class: tone }), many(n, one, more)))),
    t.games > ended && h("p", { class: "muted" }, `${many(t.games - ended, "partida ficou", "partidas ficaram")} de fora da conta: saída antes do fim.`),
    h("div", { class: "form" }, h("h3", {}, recent.length === 1 ? "Última partida" : `Últimas ${recent.length} partidas`),
      h("ol", {}, recent.map((g) => {
        const [letter, name] = RESULTS[resultOf(g)];
        const text = `${name}, ${g.mine} a ${g.theirs}. ${many(g.goals, "gol", "gols")} e ${many(g.assists, "assistência", "assistências")}`;
        return h("li", { class: resultOf(g), title: text }, h("span", { "aria-hidden": "true" }, letter), h("span", { class: "sr" }, text));
      })),
      h("p", { class: "muted" }, "Da mais antiga para a mais nova.")));
}

/** Os dois gráficos ao longo do tempo. */
function timeline(data, days) {
  const { unit, list } = series(data, days);
  return [
    chartCard(unit === "Dia" ? "Dia a dia" : "Mês a mês", list, unit, false, ["goals", "assists", "games", "wins", "bumps"]),
    chartCard("Média por partida", list, unit, true, ["goals", "assists", "passes", "bumps"]),
  ];
}

// ---------- Clipes ----------

const left = (s) => (s >= 3600 ? `${Math.floor(s / 3600)} h` : `${Math.max(1, Math.floor(s / 60))} min`);

/** `tools` são os botões de quem é dono. Sem eles, o cartão só abre o clipe. */
function clipCard(c, now, tools) {
  const img = h("img", { src: c.cover, alt: "", loading: "lazy", referrerpolicy: "no-referrer" });
  img.addEventListener("error", () => img.remove());
  return h("li", { class: "clip" },
    h("a", { class: "clip-cover", href: `/c/${c.id}`, "aria-label": `Ver o clipe ${c.title}` }, img, h("span", { class: "clip-time" }, clock(Math.round(c.seconds)))),
    h("div", { class: "clip-info" }, h("strong", {}, c.title), h("p", { class: "muted" }, `Some em ${left(c.expires_at - now)}`)),
    tools && h("div", { class: "clip-tools" }, tools));
}

/** Todo gráfico tem 220 de altura, então dois lado a lado ficam alinhados. */
const pair = (...cards) => h("div", { class: "duo" }, cards.filter(Boolean));
