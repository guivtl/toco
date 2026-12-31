"use strict";

// Página inicial. Usa as peças de `base.js` (h, icon, label, menu), que carrega antes.
(() => {
  const $ = (q, from = document) => from.querySelector(q);
  const $$ = (q, from = document) => [...from.querySelectorAll(q)];
  const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const between = (v, min, max) => Math.max(min, Math.min(max, v));

  /** Avisa quando um elemento entra e sai da tela. */
  function seen(el, change, margin = "0px") {
    new IntersectionObserver((list) => list.forEach((e) => change(e.isIntersecting)), { rootMargin: margin }).observe(el);
  }

  // ---------- Download e novidades ----------

  const REPO = "guivtl/toco-releases";
  const LATEST = `https://github.com/${REPO}/releases/latest`;
  const megas = (bytes) => `${(bytes / 1048576).toLocaleString(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`;
  const date = (iso) => new Date(iso).toLocaleDateString(LOCALE, { day: "numeric", month: "short", year: "numeric" });
  const order = (tag) => (tag.match(/\d+/g) ?? []).slice(0, 3).reduce((n, part) => n * 1000 + Number(part), 0);
  const put = (what, text) => $$(`[data-info="${what}"]`).forEach((el) => (el.textContent = text));
  const plain = (text) => text.replace(/^#{1,4}\s*/gm, "").replace(/\*\*(.*?)\*\*/g, "$1").replace(/`([^`]+)`/g, "$1").replace(/^\s*[-*]\s+/gm, "• ").trim();
  const news = $("#changelog-list");

  async function github(path) {
    const res = await fetch(`https://api.github.com/repos/${REPO}/${path}`, { headers: { Accept: "application/vnd.github+json" } });
    if (!res.ok) throw new Error(`GitHub respondeu ${res.status}`);
    return res.json();
  }

  async function releases() {
    // O instalador fica em um release separado, sempre com a versão mais nova. Na lista ele cai no fim, por isso é pedido pelo nome.
    const [all, setup] = await Promise.all([github("releases?per_page=15"), github("releases/tags/instalador").catch(() => null)]);
    const list = all.filter((r) => !r.draft && !r.prerelease);
    const last = list[0];
    if (!last) throw new Error("Nenhuma versão encontrada");
    const file = (from, end) => from?.assets.find((a) => a.name.toLowerCase().endsWith(end));
    // Sem o instalador, vale o programa solto.
    const main = file(setup, "instalar.exe") ?? file(last, ".exe") ?? file(last, ".zip");
    const tag = last.tag_name;
    put("versao", `TOCO ${tag}`);
    put("baixar", tr`Baixar TOCO ${tag}`);
    put("tamanho", main ? megas(main.size) : "–");
    put("data", date(main?.updated_at ?? last.published_at));
    if (main) $("#confirm-download-btn").href = main.browser_download_url;
    const [zip, sha] = [file(last, ".zip"), last.assets.find((a) => a.name.toLowerCase().includes("sha256"))];
    for (const [id, asset, text] of [["#zip-download-link", zip !== main && zip, zip && tr`Baixar em .zip (${megas(zip.size)})`], ["#sha-download-link", sha, tr`Conferir o arquivo (SHA-256)`]]) {
      const a = $(id);
      a.hidden = !asset;
      if (asset) [a.href, a.textContent] = [asset.browser_download_url, text];
    }
    // Frases que só valem antes ou depois de uma versão sair trocam sozinhas.
    for (const el of $$("[data-ate]")) el.hidden = order(tag) >= order(el.dataset.ate);
    for (const el of $$("[data-desde]")) el.hidden = order(tag) < order(el.dataset.desde);
    news.replaceChildren(...(english ? [h("p", { class: "loading-state" }, "These notes are written in Portuguese.")] : []), ...list.map((r, i) => h("div", { class: "release-entry" },
      h("div", { class: "release-entry-head" }, h("div", { class: "release-tag-wrap" }, h("span", { class: "release-tag" }, `TOCO ${r.tag_name}`), i === 0 && h("span", { class: "release-badge" }, tr`Atual`)), h("span", { class: "release-date" }, date(r.published_at))),
      h("div", { class: "release-notes", lang: r.body ? "pt-BR" : null }, r.body ? plain(r.body) : tr`Esta versão saiu sem lista de mudanças.`))));
  }
  releases().catch((e) => {
    console.error("Lista de versões:", e);
    put("tamanho", "–");
    put("data", "–");
    news.replaceChildren(h("p", { class: "loading-state" }, tr`Não deu para carregar a lista agora. `, h("a", { class: "alt-link", href: LATEST, target: "_blank", rel: "noopener noreferrer" }, tr`Ver no GitHub`)));
  });
  // Quem abre pelo celular não consegue usar o arquivo.
  $("#sem-windows").hidden = /Windows/.test(navigator.userAgent);

  // Muita gente desliga as animações do Windows para jogar. O site respeita e oferece ligar só aqui.
  $("#sem-animacao").hidden = !calm || saved.get("animacoes") !== null;
  $("#sem-animacao button").addEventListener("click", () => setMotion(true));

  // ---------- Janelas ----------

  const modals = { "#baixar": $("#download-modal"), "#novidades": $("#changelog-modal") };
  const behind = $$(".site-header, main, .site-footer");
  let opener = null;
  function modal(box) {
    opener = document.activeElement;
    box.hidden = false;
    behind.forEach((el) => (el.inert = true));
    document.documentElement.classList.add("is-locked");
    $("[data-focus]", box).focus();
  }
  function shut() {
    const box = Object.values(modals).find((m) => !m.hidden);
    if (!box) return;
    box.hidden = true;
    behind.forEach((el) => (el.inert = false));
    document.documentElement.classList.remove("is-locked");
    if (/^#(baixar|novidades)$/.test(location.hash)) history.replaceState(null, "", location.pathname);
    opener?.focus?.();
  }
  for (const box of Object.values(modals)) box.addEventListener("click", (e) => (e.target === box || e.target.closest("[data-close]")) && shut());
  $("#confirm-download-btn").addEventListener("click", () => setTimeout(shut, 150));
  document.addEventListener("keydown", (e) => e.key === "Escape" && shut());

  // ---------- Rolagem ----------

  const root = document.documentElement;
  const limit = () => Math.max(0, root.scrollHeight - innerHeight);
  const watchers = [];
  let asked = 0;
  function paint() {
    asked = 0;
    for (const w of watchers) w();
  }
  const refresh = () => (asked ||= requestAnimationFrame(paint));
  addEventListener("scroll", refresh, { passive: true });
  addEventListener("resize", refresh);

  let move = 0;
  const stop = () => {
    cancelAnimationFrame(move);
    move = 0;
  };
  function glide(to, done) {
    stop();
    const target = between(to, 0, limit());
    if (calm) {
      scrollTo(0, target);
      return done?.();
    }
    const [from, start, time] = [scrollY, performance.now(), between(Math.abs(target - scrollY) * 0.45, 420, 900)];
    const step = (now) => {
      const t = Math.min(1, (now - start) / time);
      scrollTo(0, from + (target - from) * (1 - (1 - t) ** 4));
      if (t < 1) move = requestAnimationFrame(step);
      else {
        move = 0;
        done?.();
      }
    };
    move = requestAnimationFrame(step);
  }

  // A roda do mouse desliza em vez de pular. Listas com rolagem própria e o zoom do navegador ficam como são.
  if (!calm && mouse) {
    root.classList.add("has-smooth-scroll");
    const scrolls = (el) => {
      for (; el && el !== document.body && el !== root; el = el.parentElement) {
        if (el.scrollHeight > el.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true;
      }
      return false;
    };
    let [at, goal, wheel, last] = [scrollY, scrollY, 0, 0];
    const roll = (now) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      at += (goal - at) * (1 - Math.exp(-10.5 * dt));
      const end = Math.abs(goal - at) < 0.45;
      if (end) at = goal;
      scrollTo(0, at);
      wheel = end ? 0 : requestAnimationFrame(roll);
    };
    const halt = () => {
      cancelAnimationFrame(wheel);
      wheel = 0;
      stop();
    };
    addEventListener("wheel", (e) => {
      if (e.ctrlKey || e.metaKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (root.classList.contains("is-locked") || scrolls(e.target)) return;
      e.preventDefault();
      stop();
      if (!wheel) [at, goal, last] = [scrollY, scrollY, 0];
      goal = between(goal + e.deltaY * (e.deltaMode === 1 ? 36 : e.deltaMode === 2 ? innerHeight * 0.85 : 1), 0, limit());
      wheel ||= requestAnimationFrame(roll);
    }, { passive: false });
    addEventListener("pointerdown", halt);
    addEventListener("keydown", (e) => ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(e.key) && halt());
  }

  // Barra de leitura no topo.
  const progress = $("#scroll-progress");
  watchers.push(() => {
    const part = between(scrollY / (limit() || 1), 0, 1);
    progress.style.transform = `scaleX(${part.toFixed(4)})`;
  });

  // ---------- Endereços da página: #trailer, #cores, #baixar, #tela-clipes ----------

  function go(hash) {
    if (modals[hash]) return modal(modals[hash]);
    const screen = hash.match(/^#tela-(\w+)$/)?.[1];
    if (screen) pick(screen);
    const to = hash === "#top" ? null : document.getElementById(screen ? "por-dentro" : hash.slice(1));
    if (hash !== "#top" && !to) return;
    glide(to ? to.getBoundingClientRect().top + scrollY - menu.header.offsetHeight + 24 : 0, () => {
      if (hash === "#trailer" && wantsPlay) play();
      wantsPlay = false;
    });
    history.replaceState(null, "", hash === "#top" ? location.pathname : hash);
  }
  let wantsPlay = false;
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || a.origin !== location.origin || a.pathname !== location.pathname || a.getAttribute("href").startsWith("#") || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    wantsPlay = a.id === "watch-trailer-cta";
    // Espera o menu do celular fechar e devolver a rolagem.
    requestAnimationFrame(() => go(a.hash || "#top"));
  });
  for (const when of ["load", "hashchange"]) addEventListener(when, () => location.hash.length > 1 && go(location.hash));

  const middle = new IntersectionObserver((list) => {
    for (const e of list) if (e.isIntersecting) menu.mark(e.target.id);
  }, { rootMargin: "-40% 0px -58% 0px" });
  $$("main > section").forEach((s) => middle.observe(s));

  // ---------- Entradas ----------

  if (!calm) {
    root.classList.add("js-scroll-ready");
    const enter = new IntersectionObserver((list) => {
      for (const e of list) {
        if (!e.isIntersecting) continue;
        e.target.classList.add("is-in");
        enter.unobserve(e.target);
      }
    }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
    for (const [q, wait] of [[".section-head:not(.section-head--split) > *, .section-head--split > p, .section-head--split > div > *", 70], [".cinema-shell", 0], [".app-nav-wrap", 0], [".showcase-panels", 0], [".colors-copy > *", 60], [".colors-stage", 0], [".feature-card", 60], [".stats-copy > *", 60], [".stats-stage", 0], [".community-card", 80], [".close-cta", 0]]) {
      $$(q).forEach((el) => {
        el.classList.add("scroll-reveal");
        el.style.setProperty("--sr-delay", `${Math.min([...el.parentElement.children].indexOf(el), 5) * wait}ms`);
        enter.observe(el);
      });
    }
  }

  /** 0 quando o elemento aparece embaixo da tela e 1 quando chega ao ponto `end` da altura dela. */
  function arrival(el, end, change) {
    watchers.push(() => {
      const top = el.getBoundingClientRect().top;
      if (top < innerHeight * 1.2 && top > -el.offsetHeight - 200) change(between((innerHeight - top) / (innerHeight * (1 - end)), 0, 1));
    });
  }

  // ---------- Topo: a tela do TOCO em pé, que acompanha o mouse e se deita de frente ao rolar ----------

  const scene = $("#palco");
  if (!calm) {
    let [x, y, tx, ty, running] = [0, 0, 0, 0, 0];
    const flat = () => between(scrollY / (innerHeight * 0.75), 0, 1);
    const draw = () => {
      x += (tx - x) * 0.09;
      y += (ty - y) * 0.09;
      const rest = 1 - flat();
      scene.style.setProperty("--ry", `${(-15 * rest + x * 7).toFixed(2)}deg`);
      scene.style.setProperty("--rx", `${(7 * rest - y * 5).toFixed(2)}deg`);
      scene.style.setProperty("--grow", (1 + flat() * 0.05).toFixed(3));
      running = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(draw) : 0;
    };
    const wake = () => (running ||= requestAnimationFrame(draw));
    watchers.push(() => scrollY < innerHeight * 1.1 && wake());
    if (mouse) {
      $(".hero-section").addEventListener("pointermove", (e) => {
        [tx, ty] = [e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5];
        wake();
      });
      $(".hero-section").addEventListener("pointerleave", () => {
        [tx, ty] = [0, 0];
        wake();
      });
    }
    wake();
  }
  // A faixa de palavras roda sem emenda porque a lista aparece quatro vezes e anda uma por volta.
  const band = $(".ticker-row");
  if (!calm) {
    const words = [...band.children];
    for (let i = 0; i < 3; i++) band.append(...words.map((n) => n.cloneNode(true)));
    seen(band.parentElement, (on) => band.classList.toggle("is-rolling", on));
  }

  // ---------- Trailer ----------

  const video = $("#toco-video");
  const cover = $("#video-play-overlay");
  const chapters = $$(".chapter-btn");
  function chapter(seconds) {
    const now = chapters.findLast((b) => seconds >= Number(b.dataset.seek) - 0.2) ?? chapters[0];
    chapters.forEach((b) => b.classList.toggle("is-active", b === now));
  }
  function play(seconds) {
    video.controls = true;
    const start = () => {
      if (seconds !== undefined) video.currentTime = seconds;
      video.play().catch(() => {});
    };
    if (video.readyState >= 1 || seconds === undefined) return start();
    video.addEventListener("loadedmetadata", start, { once: true });
    video.load();
  }
  cover.addEventListener("click", () => play());
  video.addEventListener("play", () => cover.classList.add("is-hidden"));
  video.addEventListener("ended", () => cover.classList.remove("is-hidden"));
  video.addEventListener("timeupdate", () => chapter(video.currentTime));
  chapters.forEach((b) => b.addEventListener("click", () => {
    chapter(Number(b.dataset.seek));
    play(Number(b.dataset.seek));
  }));
  // O vídeo é um só. Quem lê em inglês recebe a legenda ligada, e os outros podem ligar no próprio vídeo.
  if (english) video.textTracks[0].mode = "showing";
  if (!calm) arrival($(".cinema-shell"), 0.3, (p) => $(".cinema-frame").style.setProperty("--in", p.toFixed(3)));

  // ---------- Telas ----------

  const tabs = $$(".app-tab");
  const slider = $(".tab-glow");
  function settle() {
    const on = tabs.find((t) => t.classList.contains("is-active"));
    slider.style.width = `${on.offsetWidth}px`;
    slider.style.transform = `translateX(${on.offsetLeft}px)`;
  }
  function pick(id, focus) {
    const next = tabs.find((t) => t.dataset.tab === id);
    const now = tabs.find((t) => t.classList.contains("is-active"));
    if (!next || next === now) return;
    const way = tabs.indexOf(next) > tabs.indexOf(now) ? 1 : -1;
    for (const t of tabs) {
      const on = t === next;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    }
    settle();
    // Rola só a barra de abas, nunca a página.
    const strip = $(".app-nav-wrap");
    strip.scrollTo({ left: next.offsetLeft - (strip.clientWidth - next.offsetWidth) / 2, behavior: calm ? "auto" : "smooth" });
    if (focus) next.focus({ preventScroll: true });
    const [old, panel] = [now, next].map((t) => document.getElementById(`panel-${t.dataset.tab}`));
    $$(".showcase-panel").forEach((p) => {
      p.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      p.hidden = p !== panel;
      p.classList.toggle("is-active", p === panel);
    });
    if (calm) return;
    old.hidden = false;
    const ease = "cubic-bezier(0.22, 1, 0.36, 1)";
    old.animate([{ opacity: 1 }, { opacity: 0, transform: `translateX(${way * -48}px) scale(0.985)` }], { duration: 260, easing: "ease-out" }).finished.then(() => (old.hidden = !old.classList.contains("is-active")), () => {});
    $(".screen-card", panel).animate([{ opacity: 0, transform: `perspective(1400px) translateX(${way * 90}px) rotateY(${way * -10}deg) scale(0.96)`, filter: "blur(6px)" }, { opacity: 1, transform: "perspective(1400px)", filter: "blur(0)" }], { duration: 620, easing: ease });
    [...$(".panel-summary", panel).children].forEach((el, i) => el.animate([{ opacity: 0, transform: `translateX(${way * 26}px)` }, { opacity: 1, transform: "none" }], { duration: 480, delay: 60 + i * 60, easing: ease, fill: "backwards" }));
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => pick(t.dataset.tab));
    t.addEventListener("keydown", (e) => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      pick(tabs[(to + tabs.length) % tabs.length].dataset.tab, true);
    });
  });
  settle();
  document.fonts?.ready.then(settle);
  addEventListener("resize", settle);

  // ---------- Cores ----------

  const colors = $("#cores");
  const stage = $(".colors-view");
  const swatches = $$(".swatch");
  let [shown, chosen, visible, tour] = ["toco", false, false, 0];
  async function wear(id, from) {
    if (id === shown) return;
    shown = id;
    const button = swatches.find((b) => b.dataset.cor === id);
    swatches.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    colors.dataset.tema = id;
    $("#cor-nome").textContent = button.textContent.trim();
    const img = h("img", { src: `/imgs/cor-${id}.webp`, alt: "", width: 1400, height: 788 });
    try {
      await img.decode();
    } catch {
      return;
    }
    if (shown !== id) return;
    stage.append(img);
    const clean = () => {
      while (stage.children.length > 1 && stage.lastElementChild === img) stage.firstElementChild.remove();
    };
    if (calm) return clean();
    // A cor nova se abre em círculo a partir do botão clicado.
    const [area, b] = [stage.getBoundingClientRect(), (from ?? button).getBoundingClientRect()];
    const [x, y] = [between(b.left + b.width / 2 - area.left, 0, area.width), between(b.top + b.height / 2 - area.top, 0, area.height)];
    const far = Math.hypot(Math.max(x, area.width - x), Math.max(y, area.height - y));
    img.animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${far}px at ${x}px ${y}px)` }], { duration: 900, easing: "cubic-bezier(0.65, 0, 0.35, 1)" }).finished.then(clean, () => {});
  }
  function next() {
    clearTimeout(tour);
    if (calm || chosen || !visible) return;
    tour = setTimeout(() => {
      const i = swatches.findIndex((b) => b.dataset.cor === shown);
      void wear(swatches[(i + 1) % swatches.length].dataset.cor);
      next();
    }, 2600);
  }
  swatches.forEach((b) => b.addEventListener("click", () => {
    chosen = true;
    clearTimeout(tour);
    void wear(b.dataset.cor);
  }));
  colors.addEventListener("focusin", (e) => {
    if (e.target.matches(".swatch:focus-visible")) chosen = true;
  });
  seen(stage, (on) => {
    visible = on;
    next();
  }, "-25% 0px");

  // ---------- Zoom: o campo de mentira obedece à barra ----------

  const zoom = $("#zoom");
  const camera = $("#zoom-camera");
  const STEPS = 100;
  const scaleOf = (v) => 0.15 * 40 ** (v / STEPS); // de 0,15x a 6x
  function look() {
    const z = scaleOf(Number(zoom.value));
    // O campo inteiro cabe com 1x. Quanto mais perto, mais a câmera olha para a bola.
    const near = between((z - 1) / 1.4, 0, 1);
    const [cx, cy] = [200 + (262 - 200) * near, 100 + (84 - 100) * near];
    camera.setAttribute("transform", `translate(200 100) scale(${z.toFixed(3)}) translate(${-cx} ${-cy})`);
    const text = `${z.toLocaleString(LOCALE, { minimumFractionDigits: z < 1 ? 2 : 1, maximumFractionDigits: z < 1 ? 2 : 1 })}x`;
    $("#zoom-valor").textContent = text;
    zoom.setAttribute("aria-valuetext", text);
    zoom.style.setProperty("--fill", `${(Number(zoom.value) / STEPS) * 100}%`);
  }
  let touched = false;
  zoom.addEventListener("input", () => {
    touched = true;
    look();
  });
  look();
  if (!calm) {
    // Uma aproximação sozinha, para mostrar que a barra mexe.
    const once = new IntersectionObserver((list) => {
      if (!list.some((e) => e.isIntersecting)) return;
      once.disconnect();
      const [from, start] = [Number(zoom.value), performance.now()];
      const step = (now) => {
        if (touched) return;
        const t = Math.min(1, (now - start) / 1600);
        zoom.value = from + (74 - from) * (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
        look();
        if (t < 1) requestAnimationFrame(step);
      };
      setTimeout(() => requestAnimationFrame(step), 500);
    }, { threshold: 0.7 });
    once.observe(zoom);
  }

  // ---------- FPS desta página, medido de verdade enquanto o quadro aparece ----------

  const graph = $("#fps-grafico");
  const pen = graph.getContext("2d");
  const times = [];
  let [counting, before, wrote] = [0, 0, 0];
  function tick(now) {
    // Pausa longa é a aba escondida, não a página lenta.
    if (now - before > 400) times.length = 0;
    else if (before) {
      times.push(now - before);
      if (times.length > 72) times.shift();
    }
    before = now;
    if (now - wrote > 250 && times.length > 8) {
      wrote = now;
      const sorted = [...times].sort((a, b) => a - b);
      const usual = sorted[sorted.length >> 1];
      $("#fps-valor").textContent = Math.round(1000 / usual);
      $("#fps-tempo").textContent = tr`${usual.toLocaleString(LOCALE, { maximumFractionDigits: 1 })} ms por quadro`;
      const dpr = Math.min(2, devicePixelRatio);
      const [w, tall] = [graph.clientWidth * dpr, graph.clientHeight * dpr];
      if (graph.width !== Math.round(w)) [graph.width, graph.height] = [Math.round(w), Math.round(tall)];
      pen.clearRect(0, 0, graph.width, graph.height);
      const wide = graph.width / 72;
      times.forEach((t, i) => {
        const size = between(t / (usual * 3), 0.05, 1) * graph.height;
        pen.fillStyle = t > usual * 1.8 ? "#F0A030" : "#46D48D";
        pen.fillRect(i * wide, graph.height - size, Math.max(1, wide * 0.62), size);
      });
    }
    counting = requestAnimationFrame(tick);
  }
  seen(graph, (on) => {
    cancelAnimationFrame(counting);
    [counting, before] = [on ? requestAnimationFrame(tick) : 0, 0];
  });

  // ---------- Estatísticas ----------

  const view = $(".browser-view");
  const page = $("img", view);
  watchers.push(() => {
    const box = view.getBoundingClientRect();
    if (calm || box.bottom < 0 || box.top > innerHeight) return;
    const p = between((innerHeight * 0.72 - box.top) / (innerHeight * 0.72 + box.height * 0.55), 0, 1);
    page.style.transform = `translate3d(0, ${(-p * (page.offsetHeight - box.height)).toFixed(1)}px, 0)`;
  });
  const numbersBox = $(".counts");
  const count = new IntersectionObserver((list) => {
    if (!list.some((e) => e.isIntersecting)) return;
    count.disconnect();
    if (calm) return;
    for (const el of $$("dd", numbersBox)) {
      const [, digits, end] = el.textContent.match(/^(\d+)(.*)$/);
      const start = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - start) / 1300);
        el.textContent = Math.round(Number(digits) * (1 - (1 - t) ** 4)) + end;
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }, { threshold: 0.6 });
  count.observe(numbersBox);
  // Quem já entrou não precisa do convite.
  function invite(inside) {
    $("#entrar-grande").replaceChildren(...label(inside ? "grafico" : "discord", inside ? tr`Ver minhas estatísticas` : tr`Entrar com o Discord`));
    $("#entrar-grande").href = inside ? "/conta" : "/api/entrar";
    $("#entrar-aviso").hidden = inside;
  }
  addEventListener("toco-conta", (e) => invite(Boolean(e.detail)));
  if (saved.get("entrou")) invite(true);

  // ---------- Mouse: luz nos cartões, telas que inclinam e botão que puxa ----------

  if (mouse && !calm) {
    for (const el of $$(".feature-card, .community-card, .close-cta")) {
      el.classList.add("spot");
      el.addEventListener("pointermove", (e) => {
        const box = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - box.left}px`);
        el.style.setProperty("--my", `${e.clientY - box.top}px`);
      });
    }
    for (const el of $$(".screen-card, .colors-frame, .browser")) {
      el.classList.add("lean");
      el.addEventListener("pointermove", (e) => {
        const box = el.getBoundingClientRect();
        el.style.setProperty("--ly", `${(((e.clientX - box.left) / box.width - 0.5) * 3.4).toFixed(2)}deg`);
        el.style.setProperty("--lx", `${((0.5 - (e.clientY - box.top) / box.height) * 2.6).toFixed(2)}deg`);
      });
      el.addEventListener("pointerleave", () => {
        el.style.setProperty("--ly", "0deg");
        el.style.setProperty("--lx", "0deg");
      });
    }
  }

  paint();
})();
