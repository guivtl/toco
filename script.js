const REPO = 'guivtl/toco-releases';
const RELEASES_API = `https://api.github.com/repos/${REPO}/releases`;
const FALLBACK_URL = `https://github.com/${REPO}/releases/latest`;

// Release & Download elements
const pillTextEl = document.getElementById('pill-text');
const metaSizeEl = document.getElementById('meta-size');
const metaDateEl = document.getElementById('meta-date');
const downloadLabelEl = document.getElementById('download-label');
const closeDownloadLabelEl = document.getElementById('close-download-label');
const dialogVersionTagEl = document.getElementById('dialog-version-tag');
const dialogVersionSizeEl = document.getElementById('dialog-version-size');
const confirmDownloadBtnEl = document.getElementById('confirm-download-btn');
const confirmDownloadLabelEl = document.getElementById('confirm-download-label');
const altDownloadsEl = document.getElementById('alt-downloads');
const zipDownloadLinkEl = document.getElementById('zip-download-link');
const shaDownloadLinkEl = document.getElementById('sha-download-link');

// Modals
const downloadModalEl = document.getElementById('download-modal');
const closeDownloadModalBtn = document.getElementById('close-download-modal-btn');
const cancelDownloadBtn = document.getElementById('cancel-download-btn');

const changelogModalEl = document.getElementById('changelog-modal');
const changelogListEl = document.getElementById('changelog-list');
const closeModalBtn = document.getElementById('close-modal-btn');

// Mobile menu
const menuToggleBtn = document.getElementById('menu-toggle');
const mobileMenuEl = document.getElementById('mobile-menu');

// Video player & chapters
const videoEl = document.getElementById('toco-video');
const playOverlayBtn = document.getElementById('video-play-overlay');
const watchTrailerCta = document.getElementById('watch-trailer-cta');
const chapterBtns = Array.from(document.querySelectorAll('.chapter-btn'));

// App UI Tabs
const tabBtns = Array.from(document.querySelectorAll('.app-tab'));
const tabPanels = Array.from(document.querySelectorAll('.showcase-panel'));

// Nav spy links
const navLinks = Array.from(document.querySelectorAll('.header-pill-nav .pill-link'));
const spySections = navLinks
  .map((link) => {
    const id = link.getAttribute('href')?.slice(1);
    const el = id ? document.getElementById(id) : null;
    return el ? { link, el } : null;
  })
  .filter(Boolean);

let lastFocusedBeforeModal = null;

function formatBytesToMB(bytes) {
  if (!bytes || Number.isNaN(bytes)) return '—';
  return `${(bytes / (1024 * 1024)).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`;
}

function formatDatePtBR(isoDate) {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function normalizeTag(tag) {
  if (!tag) return '';
  return tag.startsWith('v') ? tag : `v${tag}`;
}

function pickAssets(assets = []) {
  const exe = assets.find((a) => a.name && a.name.toLowerCase().endsWith('.exe')) || null;
  const zip = assets.find((a) => a.name && a.name.toLowerCase().endsWith('.zip')) || null;
  const sha =
    assets.find((a) => a.name && a.name.toLowerCase().includes('sha256')) || null;
  const primary = exe || zip || assets[0] || null;
  return { primary, exe, zip, sha };
}

function cleanMarkdownNotes(body) {
  if (!body) return 'Esta versão saiu sem lista de mudanças.';
  return body
    .replace(/^#{1,4}\s*/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*[-*]\s+/gm, '• ')
    .trim();
}

function changelogNote(text, ...more) {
  const line = document.createElement('p');
  line.className = 'loading-state';
  line.append(text, ...more);
  changelogListEl.replaceChildren(line);
}

function renderChangelogs(releases) {
  if (!releases || releases.length === 0) {
    changelogNote('Ainda não tem nada aqui.');
    return;
  }

  changelogListEl.replaceChildren();

  releases.forEach((rel, index) => {
    const tag = normalizeTag(rel.tag_name || rel.name || '');
    const dateStr = formatDatePtBR(rel.published_at || rel.created_at);
    const notes = cleanMarkdownNotes(rel.body);

    const entry = document.createElement('div');
    entry.className = 'release-entry';

    const head = document.createElement('div');
    head.className = 'release-entry-head';

    const tagWrap = document.createElement('div');
    tagWrap.className = 'release-tag-wrap';

    const tagEl = document.createElement('span');
    tagEl.className = 'release-tag';
    tagEl.textContent = `TOCO ${tag}`;
    tagWrap.appendChild(tagEl);

    if (index === 0) {
      const badge = document.createElement('span');
      badge.className = 'release-badge';
      badge.textContent = 'Atual';
      tagWrap.appendChild(badge);
    }

    const dateEl = document.createElement('span');
    dateEl.className = 'release-date';
    dateEl.textContent = dateStr;

    head.appendChild(tagWrap);
    head.appendChild(dateEl);

    const notesEl = document.createElement('div');
    notesEl.className = 'release-notes';
    notesEl.textContent = notes;

    entry.appendChild(head);
    entry.appendChild(notesEl);
    changelogListEl.appendChild(entry);
  });
}

/* ==========================================================================
   Trailer Player + Chapter Navigation
   ========================================================================== */
function setActiveChapterByTime(seconds) {
  let active = chapterBtns[0];
  for (const btn of chapterBtns) {
    const start = Number(btn.dataset.seek || 0);
    if (seconds >= start - 0.2) {
      active = btn;
    }
  }
  chapterBtns.forEach((btn) => {
    btn.classList.toggle('is-active', btn === active);
  });
}

function playTrailerAt(seconds) {
  if (!videoEl) return;
  videoEl.controls = true;
  const startPlayback = () => {
    if (typeof seconds === 'number') {
      videoEl.currentTime = seconds;
      setActiveChapterByTime(seconds);
    }
    const playPromise = videoEl.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {});
    }
  };

  if (videoEl.readyState >= 1 || typeof seconds !== 'number') {
    startPlayback();
  } else {
    videoEl.addEventListener('loadedmetadata', startPlayback, { once: true });
    videoEl.load();
  }
}

if (videoEl && playOverlayBtn) {
  playOverlayBtn.addEventListener('click', () => {
    playTrailerAt();
  });

  videoEl.addEventListener('play', () => {
    playOverlayBtn.classList.add('is-hidden');
  });

  videoEl.addEventListener('ended', () => {
    playOverlayBtn.classList.remove('is-hidden');
  });

  videoEl.addEventListener('timeupdate', () => {
    setActiveChapterByTime(videoEl.currentTime);
  });
}

chapterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const targetSec = Number(btn.dataset.seek || 0);
    playTrailerAt(targetSec);
  });
});

if (watchTrailerCta) {
  watchTrailerCta.addEventListener('click', () => {
    setTimeout(() => {
      playTrailerAt();
    }, 520);
  });
}

/* ==========================================================================
   Smooth Scroll Engine (Inércia 60–240Hz, âncoras suaves, progresso e reveal)
   ========================================================================== */
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const hasFinePointer = window.matchMedia('(pointer: fine)').matches;
const scrollProgressEl = document.getElementById('scroll-progress');
const backdropCurvesEl = document.querySelector('.backdrop-curves');
const headerEl = document.querySelector('.site-header');

function getMaxScroll() {
  return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function updateScrollVisuals(scrollY) {
  const max = getMaxScroll();
  const ratio = max > 0 ? clamp(scrollY / max, 0, 1) : 0;

  if (scrollProgressEl) {
    scrollProgressEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
  }

  if (backdropCurvesEl && !prefersReducedMotion) {
    const shiftY = -ratio * 34;
    backdropCurvesEl.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0)`;
  }
}

let smoothCurrentY = window.scrollY;
let smoothTargetY = window.scrollY;
let smoothRafId = null;
let smoothLastTs = 0;
let anchorAnimId = null;

function stopAnchorAnim() {
  if (anchorAnimId !== null) {
    cancelAnimationFrame(anchorAnimId);
    anchorAnimId = null;
  }
}

function stopWheelAnim() {
  if (smoothRafId !== null) {
    cancelAnimationFrame(smoothRafId);
    smoothRafId = null;
    smoothLastTs = 0;
  }
}

function stepSmoothWheel(ts) {
  const dt = smoothLastTs ? Math.min(0.05, (ts - smoothLastTs) / 1000) : 1 / 60;
  smoothLastTs = ts;

  // Amortecimento exponencial independente de taxa de atualização (60Hz–240Hz)
  const alpha = 1 - Math.exp(-10.5 * dt);
  smoothCurrentY += (smoothTargetY - smoothCurrentY) * alpha;

  if (Math.abs(smoothTargetY - smoothCurrentY) < 0.45) {
    smoothCurrentY = smoothTargetY;
    window.scrollTo(0, smoothCurrentY);
    updateScrollVisuals(smoothCurrentY);
    smoothRafId = null;
    smoothLastTs = 0;
    return;
  }

  window.scrollTo(0, smoothCurrentY);
  updateScrollVisuals(smoothCurrentY);
  smoothRafId = requestAnimationFrame(stepSmoothWheel);
}

function smoothScrollToY(destY, duration = 680) {
  const target = clamp(destY, 0, getMaxScroll());
  if (prefersReducedMotion) {
    window.scrollTo(0, target);
    smoothCurrentY = target;
    smoothTargetY = target;
    updateScrollVisuals(target);
    return;
  }

  stopWheelAnim();
  stopAnchorAnim();

  const startY = window.scrollY;
  const distance = target - startY;
  if (Math.abs(distance) < 2) return;

  const startTime = performance.now();
  const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);

  function tick(now) {
    const elapsed = now - startTime;
    const progress = clamp(elapsed / duration, 0, 1);
    const nextY = startY + distance * easeOutQuart(progress);
    window.scrollTo(0, nextY);
    smoothCurrentY = nextY;
    smoothTargetY = nextY;
    updateScrollVisuals(nextY);

    if (progress < 1) {
      anchorAnimId = requestAnimationFrame(tick);
    } else {
      anchorAnimId = null;
    }
  }

  anchorAnimId = requestAnimationFrame(tick);
}

function hasScrollableAncestor(node) {
  let el = node instanceof Element ? node : null;
  while (el && el !== document.body && el !== document.documentElement) {
    const style = window.getComputedStyle(el);
    const overflowY = style.overflowY;
    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      el.scrollHeight > el.clientHeight + 2
    ) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

if (!prefersReducedMotion && hasFinePointer) {
  document.documentElement.classList.add('has-smooth-scroll');

  window.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      if (!downloadModalEl.hidden || !changelogModalEl.hidden) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (hasScrollableAncestor(e.target)) return;

      e.preventDefault();
      stopAnchorAnim();

      let delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 36;
      else if (e.deltaMode === 2) delta *= window.innerHeight * 0.85;

      // Mantém sincronizado caso o usuário tenha rolado pela barra ou teclado
      if (smoothRafId === null) {
        smoothCurrentY = window.scrollY;
        smoothTargetY = window.scrollY;
      }

      smoothTargetY = clamp(smoothTargetY + delta, 0, getMaxScroll());

      if (smoothRafId === null) {
        smoothLastTs = 0;
        smoothRafId = requestAnimationFrame(stepSmoothWheel);
      }
    },
    { passive: false }
  );

  // Interrompe inércia se usuário interagir com barra de rolagem, toque ou teclado
  window.addEventListener('pointerdown', () => {
    stopWheelAnim();
    stopAnchorAnim();
  });

  window.addEventListener('keydown', (e) => {
    if (
      ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(
        e.key
      )
    ) {
      stopWheelAnim();
      stopAnchorAnim();
    }
  });
}

// Links de âncora (#trailer, #por-dentro, #recursos, #comunidades, #top)
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', (e) => {
    const href = anchor.getAttribute('href');
    if (!href || href === '#') return;
    const targetEl = document.getElementById(href.slice(1));
    if (!targetEl) return;

    e.preventDefault();
    const headerOffset = headerEl ? headerEl.offsetHeight + 8 : 80;
    const destY =
      href === '#top'
        ? 0
        : targetEl.getBoundingClientRect().top + window.scrollY - headerOffset;

    smoothScrollToY(destY, 720);
    if (history.replaceState) {
      history.replaceState(null, '', href);
    }
  });
});

let scrollVisualRaf = null;
window.addEventListener(
  'scroll',
  () => {
    if (smoothRafId === null && anchorAnimId === null) {
      smoothCurrentY = window.scrollY;
      smoothTargetY = window.scrollY;
    }
    if (scrollVisualRaf === null) {
      scrollVisualRaf = requestAnimationFrame(() => {
        scrollVisualRaf = null;
        updateScrollVisuals(window.scrollY);
      });
    }
  },
  { passive: true }
);

window.addEventListener('resize', () => {
  smoothTargetY = clamp(smoothTargetY, 0, getMaxScroll());
  smoothCurrentY = clamp(window.scrollY, 0, getMaxScroll());
  updateScrollVisuals(window.scrollY);
});

updateScrollVisuals(window.scrollY);

// Scroll Reveal suave por seção e cards
if (!prefersReducedMotion && 'IntersectionObserver' in window) {
  const revealTargets = [];
  const registerReveal = (selector, staggerMs = 0) => {
    const nodes = Array.from(document.querySelectorAll(selector));
    nodes.forEach((node, idx) => {
      node.classList.add('scroll-reveal');
      if (staggerMs > 0) {
        node.style.setProperty('--sr-delay', `${Math.min(idx, 5) * staggerMs}ms`);
      }
      revealTargets.push(node);
    });
  };

  registerReveal('.section-head');
  registerReveal('.cinema-shell');
  registerReveal('.app-nav-wrap');
  registerReveal('.showcase-panels');
  registerReveal('.feature-card', 55);
  registerReveal('.stats-copy');
  registerReveal('.stats-stage');
  registerReveal('.community-card', 80);
  registerReveal('.close-cta');

  document.documentElement.classList.add('js-scroll-ready');

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -36px 0px' }
  );

  revealTargets.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.94) {
      el.classList.add('is-in');
    } else {
      revealObserver.observe(el);
    }
  });
}

/* ==========================================================================
   App Showcase Pill Tabs (ARIA + Keyboard Arrow Support)
   ========================================================================== */
function activateTab(targetBtn, shouldFocus = false) {
  const key = targetBtn.dataset.tab;
  tabBtns.forEach((btn) => {
    const selected = btn === targetBtn;
    btn.classList.toggle('is-active', selected);
    btn.setAttribute('aria-selected', selected ? 'true' : 'false');
    btn.tabIndex = selected ? 0 : -1;
  });

  tabPanels.forEach((panel) => {
    const matches = panel.id === `panel-${key}`;
    panel.hidden = !matches;
    panel.classList.toggle('is-active', matches);
  });

  if (shouldFocus) {
    targetBtn.focus();
  }
}

tabBtns.forEach((btn, idx) => {
  btn.addEventListener('click', () => activateTab(btn, false));
  btn.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      activateTab(tabBtns[(idx + 1) % tabBtns.length], true);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      activateTab(tabBtns[(idx - 1 + tabBtns.length) % tabBtns.length], true);
    } else if (e.key === 'Home') {
      e.preventDefault();
      activateTab(tabBtns[0], true);
    } else if (e.key === 'End') {
      e.preventDefault();
      activateTab(tabBtns[tabBtns.length - 1], true);
    }
  });
});

/* ==========================================================================
   Header Active Section Highlight
   ========================================================================== */
if (spySections.length > 0 && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const match = spySections.find((item) => item.el === entry.target);
        if (!match) return;
        navLinks.forEach((link) => {
          link.classList.toggle('is-active', link === match.link);
        });
      });
    },
    { rootMargin: '-32% 0px -56% 0px', threshold: 0 }
  );

  spySections.forEach(({ el }) => observer.observe(el));
}

/* ==========================================================================
   Mobile Menu
   ========================================================================== */
function setMobileMenu(open) {
  if (!menuToggleBtn || !mobileMenuEl) return;
  menuToggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  menuToggleBtn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  mobileMenuEl.hidden = !open;
}

if (menuToggleBtn && mobileMenuEl) {
  menuToggleBtn.addEventListener('click', () => {
    const isOpen = menuToggleBtn.getAttribute('aria-expanded') === 'true';
    setMobileMenu(!isOpen);
  });

  mobileMenuEl.querySelectorAll('a, button').forEach((el) => {
    el.addEventListener('click', () => setMobileMenu(false));
  });
}

/* ==========================================================================
   Modals (Download & Changelogs)
   ========================================================================== */
function openModal(modalEl, focusTarget) {
  lastFocusedBeforeModal = document.activeElement;
  modalEl.hidden = false;
  document.body.style.overflow = 'hidden';
  if (focusTarget) {
    focusTarget.focus();
  }
}

function closeModal(modalEl) {
  modalEl.hidden = true;
  if (downloadModalEl.hidden && changelogModalEl.hidden) {
    document.body.style.overflow = '';
  }
  if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
    lastFocusedBeforeModal.focus();
  }
}

document.querySelectorAll('[data-open-download]').forEach((btn) => {
  btn.addEventListener('click', () => {
    setMobileMenu(false);
    openModal(downloadModalEl, confirmDownloadBtnEl);
  });
});

document.querySelectorAll('[data-open-changelog]').forEach((btn) => {
  btn.addEventListener('click', () => {
    setMobileMenu(false);
    openModal(changelogModalEl, closeModalBtn);
  });
});

closeDownloadModalBtn.addEventListener('click', () => closeModal(downloadModalEl));
cancelDownloadBtn.addEventListener('click', () => closeModal(downloadModalEl));
confirmDownloadBtnEl.addEventListener('click', () => {
  setTimeout(() => closeModal(downloadModalEl), 150);
});
downloadModalEl.addEventListener('click', (e) => {
  if (e.target === downloadModalEl) closeModal(downloadModalEl);
});

closeModalBtn.addEventListener('click', () => closeModal(changelogModalEl));
changelogModalEl.addEventListener('click', (e) => {
  if (e.target === changelogModalEl) closeModal(changelogModalEl);
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!downloadModalEl.hidden) closeModal(downloadModalEl);
  if (!changelogModalEl.hidden) closeModal(changelogModalEl);
  if (mobileMenuEl && !mobileMenuEl.hidden) setMobileMenu(false);
});

/* ==========================================================================
   GitHub Releases Loader (guivtl/toco-releases)
   ========================================================================== */
async function loadReleases() {
  try {
    const response = await fetch(`${RELEASES_API}?per_page=15`, {
      headers: { Accept: 'application/vnd.github+json' },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const releases = await response.json();
    const published = Array.isArray(releases)
      ? releases.filter((r) => !r.draft)
      : [];
    const latest = published[0];

    if (!latest) {
      throw new Error('Nenhuma release encontrada');
    }

    const tag = normalizeTag(latest.tag_name || latest.name || '');
    const { primary, exe, zip, sha } = pickAssets(latest.assets);
    const publishedDate =
      primary?.updated_at || latest.published_at || latest.created_at;
    const sizeText = primary ? formatBytesToMB(primary.size) : '—';
    const dateText = formatDatePtBR(publishedDate);

    if (tag) {
      pillTextEl.textContent = `TOCO ${tag} para Windows`;
      downloadLabelEl.textContent = `Baixar TOCO ${tag}`;
      closeDownloadLabelEl.textContent = `Baixar TOCO ${tag}`;
      confirmDownloadLabelEl.textContent = exe
        ? `Baixar ${tag} (.exe)`
        : `Baixar ${tag}`;
      dialogVersionTagEl.textContent = `TOCO ${tag}`;
    }

    if (primary) {
      confirmDownloadBtnEl.href = primary.browser_download_url;
      metaSizeEl.textContent = sizeText;
      dialogVersionSizeEl.textContent = `${sizeText} · ${dateText}`;
    } else {
      confirmDownloadBtnEl.href = latest.html_url || FALLBACK_URL;
      metaSizeEl.textContent = '—';
      dialogVersionSizeEl.textContent = dateText;
    }

    // Secondary portable .zip & SHA256 links if available alongside primary .exe
    let hasAlt = false;
    if (zip && primary && zip.name !== primary.name) {
      zipDownloadLinkEl.href = zip.browser_download_url;
      zipDownloadLinkEl.textContent = `Baixar em .zip (${formatBytesToMB(zip.size)})`;
      zipDownloadLinkEl.hidden = false;
      hasAlt = true;
    } else {
      zipDownloadLinkEl.hidden = true;
    }

    if (sha) {
      shaDownloadLinkEl.href = sha.browser_download_url;
      shaDownloadLinkEl.hidden = false;
      hasAlt = true;
    } else {
      shaDownloadLinkEl.hidden = true;
    }

    altDownloadsEl.hidden = !hasAlt;

    metaDateEl.textContent = dateText;
    renderChangelogs(published);
  } catch (err) {
    console.error('Erro ao carregar releases:', err);
    metaSizeEl.textContent = '—';
    metaDateEl.textContent = '—';
    confirmDownloadBtnEl.href = FALLBACK_URL;
    const link = document.createElement('a');
    link.className = 'alt-link';
    link.href = FALLBACK_URL;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Ver no GitHub';
    changelogNote('Não deu para carregar a lista agora. ', link);
  }
}

loadReleases();

// Quem abre pelo celular não consegue usar o arquivo.
document.getElementById('sem-windows').hidden = /Windows/.test(navigator.userAgent);

// Quem já entrou neste navegador vê o caminho direto para a página dele. A própria página confere o login.
if (localStorage.getItem('entrou')) {
  document.querySelectorAll('[data-entrar]').forEach((el) => {
    el.textContent = el.dataset.entrar || 'Minha conta';
  });
}
