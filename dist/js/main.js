import { setupPortalLinks, track } from './analytics.js';
import { setupMotion } from './motion.js';

const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const rtl = root.dir === 'rtl';

function setupHeader() {
  const theme = document.querySelector('.theme-toggle');
  const menu = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.main-nav');
  const phone = matchMedia('(max-width: 840px)');
  const themeColor = document.querySelector('meta[name="theme-color"]');

  function applyTheme(mode) {
    root.dataset.theme = mode;
    theme.setAttribute('aria-pressed', String(mode === 'light'));
    themeColor.content = mode === 'light' ? '#faf8fd' : '#100a1c';
  }

  try { applyTheme(localStorage.getItem('zoya-theme') === 'light' ? 'light' : 'dark'); } catch { applyTheme('dark'); }
  theme.hidden = false;
  theme.addEventListener('click', () => {
    const mode = root.dataset.theme === 'light' ? 'dark' : 'light';
    applyTheme(mode);
    try { localStorage.setItem('zoya-theme', mode); } catch { /* Storage may be unavailable. */ }
    track('zoya_theme_change', { theme: mode });
  });

  function showMenu(open, returnFocus = false) {
    menu.setAttribute('aria-expanded', String(open));
    nav.dataset.open = String(open);
    if (returnFocus) menu.focus();
  }

  const mobileLogin = document.querySelector('.login').cloneNode(true);
  mobileLogin.classList.add('mobile-login');
  nav.append(mobileLogin);
  function syncMenu() {
    menu.hidden = !phone.matches;
    mobileLogin.hidden = !phone.matches;
    showMenu(false);
  }
  syncMenu();
  root.classList.add('menu-ready');
  phone.addEventListener('change', syncMenu);
  menu.addEventListener('click', () => showMenu(menu.getAttribute('aria-expanded') === 'false'));
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a') && phone.matches) showMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.dataset.open === 'true') showMenu(false, true);
  });
}

function setupCarousel(track, controls) {
  if (!track || !controls) return;
  const previous = controls.querySelector('[data-carousel-prev], [data-method-prev]');
  const next = controls.querySelector('[data-carousel-next], [data-method-next]');
  if (!previous || !next) return;

  function update() {
    const position = Math.abs(track.scrollLeft);
    controls.hidden = track.scrollWidth <= track.clientWidth + 2;
    previous.disabled = position <= 2;
    next.disabled = position >= track.scrollWidth - track.clientWidth - 2;
  }

  function move(direction) {
    const space = parseFloat(getComputedStyle(track).columnGap) || 0;
    const step = track.firstElementChild.getBoundingClientRect().width + space;
    track.scrollBy({ left: step * direction * (rtl ? -1 : 1), behavior: reduced.matches ? 'instant' : 'smooth' });
  }

  track.addEventListener('scroll', update, { passive: true });
  track.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move((event.key === 'ArrowRight') !== rtl ? 1 : -1);
  });
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  if ('ResizeObserver' in window) new ResizeObserver(update).observe(track);
  else window.addEventListener('resize', update);
  update();
}

function setupCarousels() {
  setupCarousel(document.querySelector('.method-track'), document.querySelector('[data-method-controls]'));
  setupCarousel(document.querySelector('#testimonial-track'), document.querySelector('[data-testimonial-controls]'));
}

function setupOrderTrack() {
  const track = document.querySelector('[data-order-track]');
  const steps = [...track.children];
  const details = steps.map((step) => step.querySelector('details'));
  const hover = matchMedia('(hover: hover) and (pointer: fine)');
  let selected = null;
  let hovered = null;

  function update() {
    const active = hovered ?? selected;
    details.forEach((disclosure, index) => {
      disclosure.open = index === active;
      steps[index].classList.toggle('is-passed', active !== null && index < active);
    });
  }

  steps.forEach((step, index) => {
    step.addEventListener('pointerenter', (event) => {
      if (!hover.matches || event.pointerType !== 'mouse') return;
      hovered = index;
      update();
    });
    step.addEventListener('pointerleave', () => {
      if (hovered !== index) return;
      hovered = null;
      update();
    });
    details[index].querySelector('summary').addEventListener('click', (event) => {
      event.preventDefault();
      if (event.detail === 0) hovered = null;
      selected = selected === index ? null : index;
      update();
    });
  });

  hover.addEventListener('change', () => {
    hovered = null;
    update();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const inside = track.contains(event.target);
    if (hovered === null && (selected === null || !inside)) return;
    if (inside) event.preventDefault();
    selected = hovered = null;
    update();
  });
}

function setupGallery() {
  const dialog = document.querySelector('[data-gallery]');
  if (typeof dialog.showModal !== 'function') return;
  const projects = JSON.parse(document.getElementById('project-photos').textContent);
  const title = dialog.querySelector('h2');
  const photo = dialog.querySelector('img');
  const caption = dialog.querySelector('figcaption');
  const close = dialog.querySelector('[data-gallery-close]');
  const count = dialog.querySelector('[data-gallery-count]');
  let project;
  let opener;
  let index = 0;
  let transition;

  function render() {
    const current = project.photos[index];
    photo.src = current.src;
    photo.alt = current.alt;
    caption.textContent = current.alt;
    count.textContent = `${index + 1} / ${project.photos.length}`;
    if (!reduced.matches && typeof photo.animate === 'function') {
      transition?.cancel();
      transition = photo.animate([{ opacity: .65 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
    }
  }

  function move(direction) {
    index = (index + direction + project.photos.length) % project.photos.length;
    render();
  }

  document.querySelectorAll('[data-project]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      project = projects.find(({ id }) => id === link.dataset.project);
      if (!project) return;
      event.preventDefault();
      index = 0;
      opener = link;
      title.textContent = project.title;
      render();
      dialog.showModal();
      close.focus();
      track('zoya_gallery_open', { project: project.id });
    });
  });

  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => opener?.focus({ preventScroll: true }));
  dialog.querySelector('[data-gallery-prev]').addEventListener('click', () => move(-1));
  dialog.querySelector('[data-gallery-next]').addEventListener('click', () => move(1));
  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move((event.key === 'ArrowRight') !== rtl ? 1 : -1);
  });
}

function setupContactForm() {
  const form = document.querySelector('[data-contact-form]');
  if (form) {
    const status = form.querySelector('[data-form-status]');
    const pills = [...form.querySelectorAll('[data-need-pill]')];
    const hiddenNeed = form.elements.need;
    const syncNeed = () => {
      if (!hiddenNeed) return;
      hiddenNeed.value = pills
        .filter((pill) => pill.getAttribute('aria-pressed') === 'true')
        .map((pill) => pill.textContent.trim())
        .join(', ');
    };
    pills.forEach((pill) => {
      pill.addEventListener('click', () => {
        pill.setAttribute('aria-pressed', String(pill.getAttribute('aria-pressed') !== 'true'));
        syncNeed();
      });
    });
    syncNeed();
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      track('zoya_contact_submit', {
        has_details: Boolean(form.elements.details?.value.trim()),
        need: hiddenNeed?.value || '',
      });
      form.reset();
      if (status) status.hidden = false;
    });
  }

  const locationCard = document.querySelector('[data-location-card]');
  if (locationCard) {
    const tabs = [...locationCard.querySelectorAll('[data-location-tab]')];
    const frame = locationCard.querySelector('[data-location-frame]');
    const address = locationCard.querySelector('[data-location-address]');
    const directions = locationCard.querySelector('[data-location-directions]');
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        tabs.forEach((other) => other.setAttribute('aria-pressed', String(other === tab)));
        const query = encodeURIComponent(tab.dataset.query || '');
        if (frame) frame.src = `https://maps.google.com/maps?q=${query}&t=&z=12&ie=UTF8&iwloc=&output=embed`;
        if (address) address.textContent = tab.dataset.address || '';
        if (directions) directions.href = `https://maps.google.com/?q=${query}`;
      });
    });
  }
}

setupHeader();
setupPortalLinks();
setupCarousels();
setupOrderTrack();
setupGallery();
setupContactForm();
setupMotion(reduced);
