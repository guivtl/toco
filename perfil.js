"use strict";

// Perfil que qualquer pessoa com o link vê. O servidor só responde quando o dono deixou o perfil público.

const place = document.getElementById("perfil");

function month(t) {
  return new Date(t * 1000).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
}

let turn = 0;
async function load(days) {
  const mine = ++turn;
  const body = main.querySelector(".profile-body");
  body?.classList.add("busy");
  let data;
  try {
    data = await call("GET", `/perfil/${place.dataset.codigo}?dias=${days}&fuso=${zone}`);
  } catch (e) {
    if (mine === turn) (body ?? place).replaceChildren(note(e.message, "bad"));
    body?.classList.remove("busy");
    return;
  }
  if (mine !== turn) return;
  const sections = data.totals.games
    ? [summary(data.totals), results(data.totals, data.recent), ...timeline(data, days)]
    : [card({}, h("p", {}, days ? `Nenhuma partida nos últimos ${days} dias.` : `${data.name} ainda não tem partida guardada.`))];
  if (data.clips.length) sections.push(card({ class: "stack" }, h("div", { class: "card-head" }, title("Clipes")), h("ul", { class: "clips" }, data.clips.map((c) => clipCard(c, data.now)))));
  const filled = h("div", { class: "account profile-body" }, sections);
  if (body) return body.replaceWith(filled);
  main.replaceChildren(
    h("div", { class: "head" },
      h("div", { class: "hello" }, face(data.name, data.photo, true), h("div", {}, h("h1", { class: "section-title" }, data.name), h("p", { class: "muted" }, `No TOCO desde ${month(data.since)}`))),
      choice("Período", [[7, "7 dias"], [30, "30 dias"], [90, "90 dias"], [0, "Tudo"]], 0, load)),
    filled);
}
void load(0);
