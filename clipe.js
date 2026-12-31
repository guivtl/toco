"use strict";

const clip = document.getElementById("clipe");
const share = document.getElementById("copiar");
const report = document.getElementById("denunciar");
share.addEventListener("click", () => copy(share, location.origin + location.pathname));

const by = clip.querySelector(".clip-text .muted > span");
if (by.textContent.startsWith("Clipe de ")) by.textContent = tr`Clipe de ${by.textContent.slice(9)}`;

function deadline() {
  const s = Number(clip.dataset.vence) - Date.now() / 1000;
  document.getElementById("prazo").textContent = s > 0 ? tr`Some em ${left(s)}` : tr`Este clipe saiu do ar`;
}
deadline();
setInterval(deadline, 60000);

const REASONS = [["ofensivo", tr`Conteúdo ofensivo ou assédio`], ["dados", tr`Mostra dados pessoais de alguém`], ["direitos", tr`Usa algo meu sem permissão`], ["outro", tr`Outro motivo`]];
report.addEventListener("click", () => {
  const send = h("button", { type: "button", class: "btn-primary btn-sm" }, tr`Denunciar`);
  const say = h("p", { role: "status" });
  const list = h("fieldset", { class: "reasons" }, h("legend", { class: "sr" }, tr`Motivo`),
    REASONS.map(([value, text], i) => h("label", {}, h("input", { type: "radio", name: "motivo", value, checked: i === 0 }), text)));
  const box = h("dialog", { class: "toco-dialog", "aria-labelledby": "pergunta" }, h("h2", { class: "toco-dialog-title", id: "pergunta" }, tr`Denunciar este clipe`),
    h("p", {}, tr`A equipe do TOCO recebe a denúncia e decide se tira o clipe do ar.`), list, say,
    h("div", { class: "toco-dialog-actions" }, h("button", { type: "button", class: "btn-secondary btn-sm", onclick: () => box.close() }, tr`Fechar`), send));
  send.addEventListener("click", async () => {
    send.disabled = true;
    try {
      await call("POST", "/denunciar", { clipe: clip.dataset.id, motivo: box.querySelector("input:checked").value });
      list.remove();
      send.remove();
      say.textContent = tr`Denúncia enviada. Obrigado por avisar.`;
    } catch (e) {
      say.textContent = e.message;
      send.disabled = false;
    }
  });
  box.addEventListener("close", () => box.remove());
  document.body.append(box);
  box.showModal();
});
