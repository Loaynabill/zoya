import { track } from './analytics.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function setupBoothView(figure, { reduced, finePointer, wide, supportsWebGL, loadScene }) {
  const toggle = figure.querySelector('[data-view-toggle]');
  const caption = figure.querySelector('[data-view-caption]');
  const stillCaption = caption?.textContent;
  const controls = figure.querySelector('[data-view-controls]');
  let scene;
  let failed = false;
  let inView = true;

  const isLive = () => figure.classList.contains('is-live');
  const isAvailable = () => supportsWebGL && !failed && !reduced.matches && (wide.matches || !figure.hasAttribute('data-desktop-only'));
  const updateVisibility = () => scene?.setVisible(inView && isLive() && !document.hidden);

  function showLive(live) {
    figure.classList.toggle('is-live', live);
    toggle.textContent = live ? toggle.dataset.static : toggle.dataset.live;
    if (caption) caption.textContent = live ? caption.dataset.model : stillCaption;
    if (controls) controls.hidden = !live;
    updateVisibility();
  }

  toggle.addEventListener('click', async () => {
    if (isLive()) {
      showLive(false);
      return;
    }
    toggle.disabled = true;
    toggle.setAttribute('aria-busy', 'true');
    try {
      if (!scene) {
        const { createBoothScene } = await loadScene();
        if (!isAvailable()) return;
        scene = createBoothScene(figure.querySelector('[data-booth-canvas]'), {
          onLoss: () => { failed = true; showLive(false); toggle.hidden = true; },
        });
      }
      if (isAvailable()) showLive(true);
    } catch {
      failed = true;
      toggle.hidden = true;
    } finally {
      toggle.disabled = false;
      toggle.removeAttribute('aria-busy');
    }
  });

  controls?.addEventListener('click', (event) => {
    const selected = event.target.closest('[data-camera]');
    if (!selected || !scene) return;
    scene.setView(selected.dataset.camera);
    controls.querySelectorAll('[data-camera]').forEach((button) => button.setAttribute('aria-pressed', String(button === selected)));
  });

  figure.addEventListener('pointermove', (event) => {
    if (reduced.matches || !finePointer.matches) return;
    const bounds = figure.getBoundingClientRect();
    const x = clamp((event.clientX - bounds.left) / bounds.width * 2 - 1, -1, 1);
    const y = clamp((event.clientY - bounds.top) / bounds.height * 2 - 1, -1, 1);
    scene?.setPointer(x, y);
    figure.style.setProperty('--hero-x', `${x * 4}px`);
    figure.style.setProperty('--hero-y', `${y * 4}px`);
  }, { passive: true });
  figure.addEventListener('pointerleave', () => {
    scene?.setPointer(0, 0);
    figure.style.removeProperty('--hero-x');
    figure.style.removeProperty('--hero-y');
  });

  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    updateVisibility();
  }).observe(figure);

  return {
    sync() {
      toggle.hidden = !isAvailable();
      if (toggle.hidden) showLive(false);
    },
    updateVisibility,
  };
}

export function setupMotion(reduced) {
  const header = document.querySelector('.site-header');
  const progressBar = document.querySelector('.scroll-progress span');
  const process = document.querySelector('.process');
  const layout = process.querySelector('.process-layout');
  const assembly = process.querySelector('[data-assembly]');
  const meter = assembly.querySelector('.assembly-meter span');
  const caption = assembly.querySelector('[data-stage-text]');
  const staticCaption = caption.textContent;
  const steps = [...process.querySelectorAll('[data-stage]')];
  const gallery = [...document.querySelectorAll('.work-card')];
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const wide = matchMedia('(min-width: 900px)');
  const desktop = matchMedia('(min-width: 900px) and (min-height: 700px)');
  const supportsWebGL = typeof WebGL2RenderingContext !== 'undefined';
  let sceneModule;
  let assemblyScene;
  let assemblyPending = false;
  let assemblyFailed = false;
  let processNear = false;
  let lastStage = -1;
  let scheduled = 0;
  let currentProgress = 0;

  function loadScene() {
    sceneModule ??= import('./scene.js');
    return sceneModule;
  }

  const boothViews = [...document.querySelectorAll('[data-booth-view]')].map((figure) => setupBoothView(figure, { reduced, finePointer, wide, supportsWebGL, loadScene }));

  async function prepareAssembly() {
    if (!processNear || !desktop.matches || reduced.matches || !supportsWebGL || assemblyScene || assemblyPending || assemblyFailed) return;
    assemblyPending = true;
    try {
      const { createBoothScene } = await loadScene();
      if (reduced.matches || !desktop.matches) return;
      assemblyScene = createBoothScene(assembly.querySelector('[data-assembly-canvas]'), {
        assembly: true,
        onLoss: () => {
          assemblyFailed = true;
          assemblyScene = undefined;
          assembly.classList.remove('has-scene');
          caption.textContent = staticCaption;
        },
      });
      assemblyScene.setProgress(currentProgress);
      queueUpdate();
    } catch {
      assemblyFailed = true;
    } finally {
      assemblyPending = false;
    }
  }

  function update() {
    scheduled = 0;
    const viewport = window.innerHeight;
    const max = document.documentElement.scrollHeight - viewport;
    progressBar.style.transform = `scaleX(${max > 0 ? clamp(window.scrollY / max, 0, 1) : 0})`;
    const pinned = process.classList.contains('is-pinned');
    const bounds = process.getBoundingClientRect();
    if (pinned) {
      const distance = Math.max(1, bounds.height - layout.offsetHeight);
      currentProgress = clamp((header.offsetHeight - bounds.top) / distance, 0, 1);
      meter.style.transform = `scaleX(${currentProgress})`;
      const stage = Math.min(Math.floor(currentProgress * steps.length), steps.length - 1);
      if (stage !== lastStage) {
        steps[lastStage]?.classList.remove('is-active');
        steps[stage].classList.add('is-active');
        lastStage = stage;
      }
      if (assemblyScene) {
        assembly.classList.add('has-scene');
        caption.textContent = steps[stage].dataset.stage;
        assemblyScene.setProgress(currentProgress);
      }
    }
    assemblyScene?.setVisible(pinned && bounds.top < viewport && bounds.bottom > header.offsetHeight && !document.hidden);

    if (!reduced.matches && finePointer.matches) {
      gallery.forEach((card) => {
        const rect = card.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > viewport) return;
        const offset = (rect.top + rect.height / 2 - viewport / 2) / (viewport / 2);
        card.style.setProperty('--photo-y', `${clamp(offset * -7, -8, 8)}px`);
      });
    }
  }

  function queueUpdate() {
    if (!scheduled) scheduled = requestAnimationFrame(update);
  }

  function syncMotion() {
    const pinned = desktop.matches && !reduced.matches;
    process.classList.toggle('is-pinned', pinned);
    if (!pinned) {
      meter.style.transform = '';
      assembly.classList.remove('has-scene');
      caption.textContent = staticCaption;
    }
    if (reduced.matches) gallery.forEach((card) => card.style.removeProperty('--photo-y'));
    boothViews.forEach((view) => view.sync());
    prepareAssembly();
    queueUpdate();
  }

  if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        target.classList.remove('will-reveal');
        target.classList.add('revealed');
        reveal.unobserve(target);
      });
    }, { rootMargin: '0px 0px -18px' });
    document.querySelectorAll('[data-reveal]').forEach((element) => {
      if (element.getBoundingClientRect().top > innerHeight && !reduced.matches) element.classList.add('will-reveal');
      reveal.observe(element);
    });
    new IntersectionObserver(([entry]) => {
      processNear = entry.isIntersecting;
      prepareAssembly();
    }, { rootMargin: '300px 0px' }).observe(process);
    const signals = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        track('zoya_section_view', { section: target.id });
        signals.unobserve(target);
      });
    }, { rootMargin: '0px 0px -30%' });
    document.querySelectorAll('#pricing, #faq').forEach((section) => signals.observe(section));
  } else {
    processNear = true;
  }

  gallery.forEach((card) => {
    const image = card.querySelector('.work-image');
    card.addEventListener('pointermove', (event) => {
      if (reduced.matches || !finePointer.matches) return;
      const bounds = card.getBoundingClientRect();
      image.style.setProperty('--rx', `${clamp((.5 - (event.clientY - bounds.top) / bounds.height) * 3, -1.5, 1.5)}deg`);
      image.style.setProperty('--ry', `${clamp(((event.clientX - bounds.left) / bounds.width - .5) * 3, -1.5, 1.5)}deg`);
    }, { passive: true });
    card.addEventListener('pointerleave', () => {
      image.style.removeProperty('--rx');
      image.style.removeProperty('--ry');
    });
  });

  document.querySelectorAll('[data-magnetic]').forEach((button) => {
    button.addEventListener('pointermove', (event) => {
      if (reduced.matches || !finePointer.matches) return;
      const rect = button.getBoundingClientRect();
      const x = clamp((event.clientX - rect.left - rect.width / 2) * .09, -6, 6);
      const y = clamp((event.clientY - rect.top - rect.height / 2) * .18, -4, 4);
      button.style.translate = `${x}px ${y}px`;
    }, { passive: true });
    button.addEventListener('pointerleave', () => { button.style.translate = ''; });
  });

  [desktop, wide, finePointer, reduced].forEach((query) => query.addEventListener('change', syncMotion));
  window.addEventListener('resize', queueUpdate, { passive: true });
  window.addEventListener('scroll', queueUpdate, { passive: true });
  document.addEventListener('visibilitychange', () => {
    boothViews.forEach((view) => view.updateVisibility());
    queueUpdate();
  });
  syncMotion();
}
