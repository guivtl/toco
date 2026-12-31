"use strict";

const ERRORS = {
  desligado: tr`O login ainda não está ligado. Volte mais tarde.`,
  expirou: tr`O login demorou demais ou foi aberto em outra janela. Tente de novo.`,
  cancelado: tr`Você cancelou no Discord. Quando quiser, é só entrar de novo.`,
  discord: tr`O Discord não confirmou o login. Tente de novo.`,
  bloqueada: tr`Esta conta está bloqueada. Para saber o motivo ou pedir a exclusão dos seus dados, abra um ticket no canal suporte do nosso Discord.`,
  espere: tr`Muitas tentativas seguidas. Espere um minuto.`,
  servidor: tr`Algo deu errado do nosso lado. Tente de novo em instantes.`,
};

// ---------- Apoio ----------

/** Roda uma ação de botão. Se falhar, mostra o motivo no topo; se a sessão acabou, volta para o login. */
async function act(button, work) {
  button.disabled = true;
  try {
    await work();
  } catch (e) {
    if (e.status === 401) return gate(tr`Sua sessão terminou. Entre de novo.`);
    main.querySelector(".note.bad")?.remove();
    main.prepend(note(e.message, "bad"));
    main.firstChild.scrollIntoView({ block: "center" });
  } finally {
    button.disabled = false;
  }
}

function ask(question, text, action, work) {
  const go = h("button", { type: "button", class: "btn-primary btn-sm" }, action);
  const box = h("dialog", { class: "toco-dialog", "aria-labelledby": "pergunta" }, h("h2", { class: "toco-dialog-title", id: "pergunta" }, question), ...text.map((t) => (typeof t === "string" ? h("p", {}, t) : t)),
    h("div", { class: "toco-dialog-actions" }, h("button", { type: "button", class: "btn-secondary btn-sm", onclick: () => box.close() }, tr`Cancelar`), go));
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
  return box;
}

// ---------- Entrar ----------

const kicker = (text) => h("div", { class: "kicker" }, h("span", { class: "kicker-bar", "aria-hidden": "true" }), h("span", {}, text));

function gate(message) {
  menu.who(false);
  main.replaceChildren(h("section", { class: "gate" },
    kicker(tr`Minha conta`),
    message && note(message, "bad"),
    h("h1", { class: "section-title" }, linking() ? tr`Entre para conectar o ` : tr`Entre para ver suas `, h("span", { class: "text-accent" }, linking() ? "TOCO" : tr`estatísticas`)),
    h("p", {}, tr`O login é pelo Discord. Ele nos conta seu nome, sua foto e o número da sua conta. Não recebemos sua senha, seu e-mail nem suas mensagens.`),
    h("p", {}, tr`Quem cria a conta entra também no servidor do TOCO no Discord. Se não quiser ficar, é só sair de lá: a conta continua.`),
    h("a", { class: "btn-discord btn-lg", href: "/api/entrar" }, label("discord", tr`Entrar com o Discord`)),
    h("p", { class: "muted" }, tr`Veja o que fica guardado em `, h("a", { href: "/privacidade" }, tr`Privacidade`), ".")));
}

// ---------- Conectar o programa ----------

/** O TOCO abre `/conta#ligar=porta.desafio`. O pedido espera aqui enquanto a pessoa entra com o Discord. */
function linking() {
  const [port, challenge] = (sessionStorage.getItem("ligar") ?? "").split(".");
  return Number(port) >= 1024 && Number(port) <= 65535 && /^[\w-]{43}$/.test(challenge ?? "") ? { port: Number(port), challenge } : null;
}
function connect(me, request) {
  sessionStorage.removeItem("ligar");
  ask(tr`Conectar o TOCO a esta conta?`, [tr`As partidas jogadas neste computador vão aparecer na conta de ${me.account.name}.`, tr`Só continue se foi você que clicou em Entrar com o Discord dentro do TOCO.`], tr`Conectar`, async () => {
    const { codigo } = await call("POST", "/ligar", { desafio: request.challenge });
    location.assign(`http://127.0.0.1:${request.port}/volta?codigo=${encodeURIComponent(codigo)}`);
  });
}

// ---------- Estatísticas ----------

const roomName = (r) => r.room ?? tr`Sala privada`;
const partner = (r) => r.partner && h("span", { class: "tag" }, r.partner);

/** Em que horas da semana a pessoa joga. Mais claro é mais partida. */
function week(hours) {
  const names = [tr`Dom`, tr`Seg`, tr`Ter`, tr`Qua`, tr`Qui`, tr`Sex`, tr`Sáb`];
  const long = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"].map((day) => tr(day));
  const at = new Map(hours.map((x) => [`${x.week}-${x.hour}`, x.games]));
  const max = Math.max(...hours.map((x) => x.games));
  const level = (n) => (n ? Math.max(1, Math.ceil((n / max) * 4)) : 0);
  const best = hours.reduce((a, b) => (b.games > a.games ? b : a));
  const say = h("p", { class: "week-say", role: "status" });
  const rest = tr`Mais partidas: ${long[best.week]}, das ${best.hour} h às ${best.hour + 1} h.`;
  say.textContent = rest;
  let table = false;
  const place = h("div");
  const paint = () => place.replaceChildren(table
    ? h("div", { class: "scroll tall", tabindex: 0, role: "region", "aria-label": tr`Partidas por horário` }, h("table", {},
      h("thead", {}, h("tr", {}, h("th", {}, tr`Dia`), h("th", {}, tr`Horário`), h("th", { class: "n" }, tr`Partidas`))),
      h("tbody", {}, [...hours].sort((a, b) => b.games - a.games).map((x) => h("tr", {}, h("td", {}, long[x.week]), h("td", {}, tr`${x.hour} h às ${x.hour + 1} h`), h("td", { class: "n" }, num(x.games)))))))
    : h("div", { class: "week-box" }, h("div", { class: "week", role: "img", "aria-label": rest },
      names.map((name, d) => [h("span", { class: "week-day" }, name), Array.from({ length: 24 }, (_, hour) => {
        const n = at.get(`${d}-${hour}`) ?? 0;
        return h("i", { class: `level-${level(n)}`, onpointerenter: () => (say.textContent = tr`${long[d][0].toUpperCase()}${long[d].slice(1)}, das ${hour} h às ${hour + 1} h: ${n ? many(n, "partida", "partidas") : tr`nenhuma`}.`) });
      })]),
      h("span"), [0, 6, 12, 18].map((hour) => h("span", { class: "week-hour" }, `${hour} h`))),
      h("div", { class: "week-foot" }, say, h("span", { class: "week-scale", "aria-hidden": "true" }, tr`menos`, [0, 1, 2, 3, 4].map((n) => h("i", { class: `level-${n}` })), tr`mais`))));
  place.addEventListener("pointerleave", () => (say.textContent = rest));
  paint();
  return card({ class: "stack" }, h("div", { class: "card-head" }, title("relogio", tr`Quando você joga`), swapper((on) => {
    table = on;
    paint();
  })), place);
}

/** Salas da mais jogada para a menos. A barra compara as partidas; os outros números ficam na tabela. */
function rooms(list) {
  const top = list[0].games;
  const place = h("div");
  const rows = (some) => some.map((r) => {
    const bar = h("span", { class: "room-bar" });
    bar.style.width = `${Math.max(1.5, (r.games / top) * 100)}%`;
    return h("li", {}, h("span", { class: "room-name" }, h("span", {}, roomName(r)), partner(r)), h("span", { class: "room-n" }, many(r.games, "partida", "partidas")), h("span", { class: "room-track", "aria-hidden": "true" }, bar),
      h("span", { class: "muted room-more" }, tr`${many(r.wins, "vitória", "vitórias")}, ${many(r.goals, "gol", "gols")}. Última vez ${when(r.last)}`));
  });
  const paint = (table) => place.replaceChildren(table
    ? h("div", { class: "scroll tall", tabindex: 0, role: "region", "aria-label": tr`Salas` }, h("table", {},
      h("thead", {}, h("tr", {}, h("th", {}, tr`Sala`), h("th", { class: "n" }, tr`Partidas`), h("th", { class: "n" }, tr`Vitórias`), h("th", { class: "n" }, tr`Gols`), h("th", { class: "n" }, tr`Assistências`), h("th", { class: "n" }, tr`Última vez`))),
      h("tbody", {}, list.map((r) => h("tr", {}, h("td", {}, roomName(r), partner(r)), h("td", { class: "n" }, num(r.games)), h("td", { class: "n" }, num(r.wins)), h("td", { class: "n" }, num(r.goals)), h("td", { class: "n" }, num(r.assists)), h("td", { class: "n" }, when(r.last)))))))
    : h("ol", { class: "rooms" }, rows(list.slice(0, 5))));
  paint(false);
  return card({ class: "stack" }, h("div", { class: "card-head" }, title("sala", tr`Suas salas`), swapper(paint)), place);
}

function game(g) {
  const [red, blue] = g.team === "red" ? [g.mine, g.theirs] : [g.theirs, g.mine];
  const [tone, how] = !g.finished ? ["draw", tr`Saiu antes`] : g.mine > g.theirs ? ["win", tr`Vitória`] : g.mine < g.theirs ? ["loss", tr`Derrota`] : ["draw", tr`Empate`];
  const did = [g.goals && many(g.goals, "gol", "gols"), g.assists && many(g.assists, "assistência", "assistências")].filter(Boolean).join(", ") || tr`Sem gols`;
  const facts = [[tr`Você jogou de`, g.team === "red" ? tr`vermelho` : tr`azul`], [tr`Tempo`, clock(g.seconds)], bounces(g) && [tr`Bumps`, num(g.bumps)], [tr`Passes`, num(g.passes)], [tr`Chutes`, num(g.kicks)], [tr`Posse`, `${g.ball_share}%`], g.own_goals && [tr`Gols contra`, num(g.own_goals)], [tr`Jogadores`, num(g.players)]];
  return h("details", {},
    h("summary", {},
      h("span", { class: "board", role: "img", "aria-label": tr`Vermelho ${red}, azul ${blue}` }, h("span", {}, String(red)), h("span", {}, String(blue))),
      h("span", { class: "where" }, h("strong", {}, roomName(g)), h("span", {}, when(g.started_at), g.partner && `, ${g.partner}`)),
      h("span", { class: "did" }, did), h("span", { class: `how ${tone}` }, how)),
    h("dl", {}, facts.filter(Boolean).map(([name, value]) => h("div", {}, h("dt", {}, name), h("dd", {}, value)))));
}

/** Mostra dez por vez. O servidor manda trinta, então quase sempre o próximo clique não espera nada. */
function matches(first, days) {
  let waiting = first.games;
  let rest = first.more;
  const list = h("div", { class: "matches" });
  const show = () => {
    list.append(...waiting.slice(0, 10).map(game));
    waiting = waiting.slice(10);
    more.hidden = !waiting.length && !rest;
  };
  let last = first.games.at(-1)?.started_at;
  const more = h("button", { type: "button", class: "btn-secondary btn-sm", onclick: () => act(more, async () => {
    if (!waiting.length) {
      const next = await call("GET", `/partidas?dias=${days}&fuso=${zone}&antes=${last}`);
      waiting = next.games;
      rest = next.more;
      last = next.games.at(-1)?.started_at;
    }
    show();
  }) }, label("relogio", tr`Ver mais antigas`));
  show();
  return card({ class: "stack" }, h("div", { class: "card-head" }, title("lista", tr`Todas as partidas`)), h("p", { class: "muted" }, tr`Clique em uma partida para ver os detalhes.`), list, more);
}

function empty(days) {
  if (days) return card({}, h("p", {}, tr`Nenhuma partida nos últimos ${days} dias. Escolha um período maior.`));
  const step = (n, name, text) => h("li", {}, h("span", { class: "step-n", "aria-hidden": "true" }, n), h("div", {}, h("strong", {}, name), h("p", { class: "muted" }, text)));
  return card({ class: "stack" }, h("div", { class: "card-head" }, title("lista", tr`Ainda não tem partida aqui`)),
    h("ol", { class: "steps" },
      step("1", tr`Atualize o TOCO`, tr`As partidas são guardadas a partir da 2.51.0. Se o seu é mais antigo, feche e abra de novo.`),
      step("2", tr`Entre com o Discord`, tr`O TOCO pede o login ao abrir. Use a mesma conta deste site.`),
      step("3", tr`Jogue`, tr`Conta toda partida com gente nos dois times por pelo menos 1 minuto. Treino, replay e sala vazia ficam de fora.`)));
}

// ---------- Clipes ----------

const link = (path) => `${location.origin}${path}`;

function clipsCard(first, me, changed) {
  const box = card({ class: "stack" });
  const paint = (data) => {
    const { hours, clips } = data.plan;
    box.replaceChildren(h("div", { class: "card-head" }, title("filme", tr`Seus clipes`), data.clips.length > 0 && h("span", { class: "muted" }, tr`${data.clips.length} de ${clips}`)),
      h("p", { class: "muted" }, tr`Cada clipe fica ${hours} horas no ar e depois some sozinho. Quem tem o link consegue ver. Destaque até 4 para eles abrirem o seu perfil.`),
      data.clips.length ? h("ul", { class: "clips" }, data.clips.map((c) => clipCard(c, data.now, tools(c)))) : h("p", { class: "blank" }, tr`Nenhum clipe no ar. No TOCO, abra Clipes, escolha um e clique em Enviar ao site.`));
  };
  const reload = async () => {
    const data = await call("GET", "/clipes");
    paint(data);
    changed(data);
  };
  const tools = (c) => {
    const share = h("button", { type: "button", class: "btn-secondary btn-sm", onclick: () => copy(share, link(`/c/${c.id}`)) }, label("link", tr`Copiar link`));
    const show = me.account.public && h("button", { type: "button", class: "plain", "aria-pressed": String(c.listed), onclick: () => act(show, async () => {
      await call("PATCH", `/clipes/${c.id}`, { listed: !c.listed });
      await reload();
    }) }, c.listed ? label("olho-fechado", tr`Tirar do perfil`) : label("olho", tr`Pôr no perfil`));
    const pin = h("button", { type: "button", class: "plain", "aria-pressed": String(c.pinned), onclick: () => act(pin, async () => {
      await call("PATCH", `/clipes/${c.id}`, { pinned: !c.pinned });
      await reload();
    }) }, c.pinned ? label("estrela-cheia", tr`Tirar destaque`) : label("estrela", tr`Destacar`));
    return [share, pin, show, h("button", { type: "button", class: "plain", onclick: () => rename(c, reload) }, label("lapis", tr`Renomear`)),
      h("button", { type: "button", class: "plain", onclick: () => ask(tr`Apagar este clipe?`, [tr`“${c.title}” sai do ar agora e o link para de funcionar. O vídeo no seu computador continua lá.`], tr`Apagar`, async () => {
        await call("DELETE", `/clipes/${c.id}`);
        await reload();
      }) }, label("lixeira", tr`Apagar`))];
  };
  paint(first);
  return box;
}
function rename(c, reload) {
  const field = h("input", { type: "text", class: "text", maxlength: 80, value: c.title, "aria-label": tr`Nome do clipe` });
  const box = ask(tr`Renomear clipe`, [field], tr`Salvar`, async () => {
    await call("PATCH", `/clipes/${c.id}`, { title: field.value });
    await reload();
  });
  field.addEventListener("keydown", (e) => e.key === "Enter" && box.querySelector(".btn-primary").click());
  field.select();
}

// ---------- Minha conta ----------

/** Endereço do perfil, se ele estiver aberto. O Discord e o WhatsApp cortam o ponto no fim de um link; a barra segura ele. */
function profileLink({ account }) {
  return account.public && account.code ? link(`/u/${account.code}${account.code.endsWith(".") ? "/" : ""}`) : null;
}

/** Editar o perfil. O topo da página mostra na hora como vai ficar, e só o botão guarda. */
function editor(me, top) {
  const saved = () => ({ name: me.account.name, bio: me.account.bio, position: me.account.position, color: me.account.color });
  const draft = saved();
  const name = h("input", { type: "text", class: "text", id: "nome", maxlength: 24, value: draft.name, placeholder: me.account.discord_name, autocomplete: "off" });
  const bio = h("input", { type: "text", class: "text", id: "frase", maxlength: 160, value: draft.bio, placeholder: tr`Ex.: Jogo toda noite no x3`, autocomplete: "off" });
  const count = h("span", { class: "muted" });
  const send = h("button", { type: "submit", class: "btn-primary btn-sm" }, label("certo", tr`Salvar perfil`));
  const undo = h("button", { type: "button", class: "btn-secondary btn-sm", onclick: () => form.replaceWith(editor(me, top)) }, label("desfazer", tr`Desfazer`));
  const paint = () => {
    [draft.name, draft.bio] = [name.value.trim() || me.account.discord_name, bio.value.trim()];
    count.textContent = tr`${bio.value.length} de ${160}`;
    const old = saved();
    send.disabled = undo.disabled = Object.keys(old).every((k) => old[k] === draft[k]);
    top.look(draft);
  };
  for (const field of [name, bio]) field.addEventListener("input", paint);
  const pick = (label, options, key) => choice(label, options, draft[key], (v) => {
    draft[key] = v;
    paint();
  });
  const colors = pick(tr`Cor do topo`, Object.entries(COLORS), "color");
  colors.classList.add("colors");
  Object.keys(COLORS).forEach((c, i) => colors.children[i].prepend(h("i", { class: `tone-${c}`, "aria-hidden": "true" })));
  const row = (label, field, more) => h("div", { class: "field" }, h("div", { class: "field-head" }, label, more), field);
  const form = h("form", { class: "card stack", onsubmit: (e) => {
    e.preventDefault();
    act(send, async () => {
      // Nome igual ao do Discord vai vazio: se ele mudar lá, muda aqui também.
      const wanted = { ...draft, name: draft.name === me.account.discord_name ? "" : draft.name };
      Object.assign(me.account, await call("PATCH", "/eu", wanted));
      menu.who(me);
      const fresh = editor(me, top);
      form.replaceWith(fresh);
      fresh.querySelector(".editor-foot").append(h("span", { class: "saved", role: "status" }, label("certo", tr`Perfil salvo`)));
    });
  } }, h("div", { class: "card-head" }, title("lapis", tr`Editar perfil`), h("span", { class: "muted" }, tr`O topo mostra como fica`)),
    h("div", { class: "fields" }, row(h("label", { for: "nome" }, tr`Nome`), name), row(h("label", { for: "frase" }, tr`Frase`), bio, count)),
    row(h("span", {}, tr`Posição`), pick(tr`Posição`, [["", tr`Não mostrar`], ...Object.entries(POSITIONS)], "position")),
    row(h("span", {}, tr`Cor do topo`), colors),
    h("p", { class: "muted" }, tr`A foto é a do seu Discord. Para trocar, mude por lá e entre aqui de novo. Este nome não muda o seu apelido nas salas.`),
    h("div", { class: "editor-foot" }, send, undo));
  paint();
  return form;
}

function settings(me, reload) {
  const keep = h("input", { type: "checkbox", role: "switch", id: "guardar", "aria-describedby": "guardar-texto" });
  keep.checked = me.account.keep_games;
  keep.addEventListener("change", () => act(keep, async () => {
    const wanted = keep.checked;
    keep.checked = !wanted; // Só muda de vez quando o servidor confirma.
    await call("PATCH", "/eu", { keep_games: wanted });
    keep.checked = wanted;
  }));
  const bumps = h("input", { type: "checkbox", role: "switch", id: "bumps", "aria-describedby": "bumps-texto" });
  bumps.checked = me.account.show_bumps;
  bumps.addEventListener("change", () => act(bumps, async () => {
    const wanted = bumps.checked;
    bumps.checked = !wanted;
    await call("PATCH", "/eu", { show_bumps: wanted });
    bumps.checked = me.account.show_bumps = wanted;
    await reload();
  }));
  const open = h("input", { type: "checkbox", role: "switch", id: "publico", "aria-describedby": "publico-texto" });
  open.checked = me.account.public;
  open.addEventListener("change", () => act(open, async () => {
    const wanted = open.checked;
    open.checked = !wanted;
    await call("PATCH", "/eu", { public: wanted });
    await start();
  }));
  const address = profileLink(me);
  const share = address && h("button", { type: "button", class: "btn-secondary btn-sm", onclick: () => copy(share, address) }, label("link", tr`Copiar link`));
  const others = me.devices.filter((d) => !d.current);
  const names = others.slice(0, 4).map((d) => tr`${d.kind === "toco" ? "TOCO" : tr`Navegador`}, usado ${when(d.seen_at)}`).join("; ");
  const end = h("button", { type: "button", class: "btn-secondary btn-sm", onclick: () => act(end, async () => {
    await call("POST", "/sair-dos-outros");
    await start();
  }) }, label("sair", tr`Desconectar os outros`));
  return card({ class: "stack" }, h("div", { class: "card-head" }, title("ajustes", tr`Minha conta`)), h("div", { class: "settings" },
    h("div", {}, icon("mundo"), h("div", {}, h("label", { for: "publico" }, h("strong", {}, tr`Perfil público`)), h("p", { class: "muted", id: "publico-texto" }, tr`Ligado, qualquer pessoa vê seu nome, sua foto, sua frase, sua posição, seus números e seus clipes. O link usa seu nome de usuário do Discord. As salas e os horários em que você joga nunca aparecem.`)), open),
    address && h("div", {}, icon("link"), h("div", {}, h("strong", {}, tr`Link do perfil`), h("p", { class: "muted" }, h("a", { href: address }, address.replace(/^https?:\/\//, "")))), share),
    // O servidor antigo não conhece esta escolha.
    me.account.show_bumps !== undefined && h("div", {}, icon("numeros"), h("div", {}, h("label", { for: "bumps" }, h("strong", {}, tr`Mostrar bumps`)), h("p", { class: "muted", id: "bumps-texto" }, tr`Desligado, os bumps somem do seu perfil, desta página e do cartão no TOCO. Eles continuam guardados e voltam se você ligar de novo.`)), bumps),
    h("div", {}, icon("guardar"), h("div", {}, h("label", { for: "guardar" }, h("strong", {}, tr`Guardar minhas partidas`)), h("p", { class: "muted", id: "guardar-texto" }, tr`Desligado, nenhuma partida nova é guardada. As antigas continuam aqui.`)), keep),
    h("div", {}, icon("aparelhos"), h("div", {}, h("strong", {}, tr`Aparelhos conectados`), h("p", { class: "muted" }, others.length ? tr`Este navegador e mais ${others.length}: ${names}${others.length > 4 ? "…" : "."}` : tr`Só este navegador.`)), others.length > 0 && end),
    h("div", {}, icon("baixar"), h("div", {}, h("strong", {}, tr`Baixar meus dados`), h("p", { class: "muted" }, tr`Um arquivo com tudo o que temos sobre você.`)), h("a", { class: "btn-secondary btn-sm", href: "/api/eu/dados", download: "meus-dados-toco.json" }, label("baixar", tr`Baixar`))),
    h("div", {}, icon("refazer"), h("div", {}, h("strong", {}, tr`Zerar minhas estatísticas`), h("p", { class: "muted" }, tr`Apaga todas as partidas e começa do zero. Seus clipes e seu perfil continuam.`)),
      h("button", { type: "button", class: "btn-secondary btn-sm danger", onclick: () => ask(tr`Zerar suas estatísticas?`, [tr`Todas as suas partidas, gols, assistências e bumps serão apagados agora. Não dá para desfazer.`, tr`Se quiser guardar uma cópia, cancele e clique antes em Baixar meus dados.`], tr`Zerar para sempre`, async () => {
        await call("DELETE", "/partidas", { zerar: true });
        await start();
        main.prepend(note(tr`Suas estatísticas foram zeradas. A próxima partida já conta.`, "good"));
      }) }, label("refazer", tr`Zerar`))),
    h("div", {}, icon("lixeira"), h("div", {}, h("strong", {}, tr`Excluir minha conta`), h("p", { class: "muted" }, tr`Apaga a conta, as partidas e os clipes. Não dá para desfazer.`)),
      h("button", { type: "button", class: "btn-secondary btn-sm danger", onclick: () => ask(tr`Excluir sua conta?`, [tr`Sua conta, todas as suas partidas, seus clipes no ar e os aparelhos conectados serão apagados agora. Não dá para desfazer.`, tr`Isso não tira você do nosso servidor no Discord. Se quiser sair de lá, saia pelo próprio Discord.`], tr`Excluir para sempre`, async () => {
        await call("DELETE", "/eu", { excluir: true });
        gate();
        main.firstChild.prepend(note(tr`Sua conta foi excluída.`, "good"));
      }) }, label("lixeira", tr`Excluir conta`)))));
}

// ---------- Página ----------

let turn = 0;
function page(me, clips, welcome) {
  menu.who(me);
  const [body, games, mine, picked] = [h("div", { class: "account" }), h("div", { class: "account" }), h("div", { class: "account" }), h("div")];
  const place = (g) => [h("strong", {}, roomName(g)), h("span", {}, when(g.started_at))];
  const all = h("button", { type: "button", class: "plain", onclick: () => top.go("partidas") }, tr`Ver todas`);
  const pick = h("button", { type: "button", class: "plain", onclick: () => top.go("clipes") }, tr`Escolher`);
  // O mesmo topo de clipes que os outros veem no perfil.
  const spot = (data) => picked.replaceChildren(...[spotlight(data, pick)].filter(Boolean));
  let period = 0;
  const load = async (days) => {
    const asked = ++turn;
    period = days;
    for (const box of [body, games]) box.classList.add("busy");
    try {
      const query = `dias=${days}&fuso=${zone}`;
      const [data, first] = await Promise.all([call("GET", `/resumo?${query}`), call("GET", `/partidas?${query}`)]);
      if (asked !== turn) return; // Trocou de período antes da resposta.
      top.fill(data.totals, data.recent);
      if (data.totals.games) {
        body.replaceChildren(picked, columns([gameTable(first.games.slice(0, 8), place, all), evolution(data, days), week(data.hours)], [outcome(data.totals), numbers(data.totals), records(data.totals, data), rooms(data.rooms)]));
        games.replaceChildren(matches(first, days));
      } else {
        body.replaceChildren(picked, empty(days));
        games.replaceChildren(empty(days));
      }
    } catch (e) {
      if (e.status === 401) return gate(tr`Sua sessão terminou. Entre de novo.`);
      if (asked === turn) body.replaceChildren(note(e.message, "bad"));
    }
    for (const box of [body, games]) box.classList.remove("busy");
  };
  const address = profileLink(me);
  const share = address && h("button", { type: "button", class: "btn-secondary btn-sm", onclick: () => copy(share, address) }, label("link", tr`Copiar link`));
  const edit = h("button", { type: "button", class: "btn-secondary btn-sm", onclick: () => {
    top.go("conta");
    document.getElementById("nome").focus();
  } }, label("lapis", tr`Editar perfil`));
  const { name, code: user, bio, position, color, created_at: since } = me.account;
  const top = player({ name, user, bio, position, color, since, photo: me.photo, tools: [edit, share].filter(Boolean) }, [
    ["geral", tr`Visão geral`, body, true], ["partidas", tr`Partidas`, games, true],
    ["clipes", tr`Clipes`, clipsCard(clips, me, spot), false], ["conta", tr`Conta`, mine, false],
  ], load);
  mine.append(editor(me, top), settings(me, () => load(period)));
  main.replaceChildren(...[welcome && note(welcome, "good"), top.box, ...top.panels].filter(Boolean));
  spot(clips);
  void load(0);
}

async function start() {
  const query = new URLSearchParams(location.search);
  const asked = location.hash.match(/^#ligar=(\d+\.[\w-]+)$/);
  if (asked) sessionStorage.setItem("ligar", asked[1]);
  // O programa manda o navegador de volta para cá quando termina, com um destes dois avisos.
  const back = { "#pronto": [tr`Pronto! O TOCO está conectado. Pode voltar para o programa.`, "good"], "#falhou": [tr`O TOCO não conseguiu terminar o login. Volte para o programa e tente de novo.`, "bad"] }[location.hash];
  if (location.search || asked || back) history.replaceState(null, "", "/conta");
  const joined = query.get("nova") === "servidor" ? tr`Conta criada. Você já está no servidor do TOCO no Discord.` : query.get("nova") === "" ? tr`Conta criada.` : "";
  try {
    const [me, clips] = await Promise.all([call("GET", "/eu"), call("GET", "/clipes")]);
    csrf = me.csrf;
    page(me, clips, joined);
    if (back) main.prepend(note(...back));
    const request = linking();
    if (request) connect(me, request);
  } catch (e) {
    const known = Object.hasOwn(ERRORS, query.get("erro") ?? "") ? ERRORS[query.get("erro")] : "";
    gate(e.status === 401 ? known : e.message);
  }
}
addEventListener("toco-saiu", () => gate());
void start();
