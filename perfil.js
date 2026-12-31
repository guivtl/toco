"use strict";

// Perfil que qualquer pessoa vê. O servidor só responde quando o dono deixou o perfil público.

const place = document.getElementById("perfil");
const ask = (days) => call("GET", `/perfil/${place.dataset.codigo}?dias=${days}&fuso=${zone}`);

function overview(data, days, more) {
  const clips = spotlight(data, more);
  if (!data.totals.games) return [clips, card({}, h("p", {}, days ? tr`Nenhuma partida nos últimos ${days} dias.` : tr`${data.name} ainda não tem partida guardada.`))].filter(Boolean);
  return [clips, columns([gameTable([...data.recent].reverse().slice(0, 10)), evolution(data, days)], [outcome(data.totals), numbers(data.totals), records(data.totals, data)])].filter(Boolean);
}

async function start() {
  let first;
  try {
    first = await ask(0);
  } catch (e) {
    return place.replaceChildren(note(e.message, "bad"));
  }
  const body = h("div", { class: "account" });
  const tabs = [["geral", tr`Visão geral`, body, true]];
  if (first.clips.length > 1) tabs.push(["clipes", tr`Clipes (${first.clips.length})`, card({}, h("ul", { class: "clips" }, first.clips.map((c) => clipCard(c, first.now)))), false]);
  const more = tabs[1] && h("button", { type: "button", class: "plain", onclick: () => top.go("clipes") }, tr`Ver todos`);
  const paint = (data, days) => {
    top.fill(data.totals, data.recent);
    body.replaceChildren(...overview(data, days, more));
  };
  let turn = 0;
  const share = h("button", { type: "button", class: "btn-secondary btn-sm", onclick: () => copy(share, location.origin + location.pathname) }, label("link", tr`Copiar link`));
  const top = player({ ...first, tools: [share] }, tabs, async (days) => {
    const mine = ++turn;
    body.classList.add("busy");
    try {
      const data = await ask(days);
      if (mine === turn) paint(data, days);
    } catch (e) {
      if (mine === turn) body.replaceChildren(note(e.message, "bad"));
    }
    if (mine === turn) body.classList.remove("busy");
  });
  paint(first, 0);
  main.replaceChildren(top.box, ...top.panels);
}
void start();
