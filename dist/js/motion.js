import { track } from './analytics.js';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function setupMotion(reduced) {
  const header = document.querySelector('.site-header');
  const progressBar = document.querySelector('.scroll-progress span');
  const hero = document.querySelector('[data-hero-visual]');
  const view = hero.querySelector('[data-view-toggle]');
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
  let heroScene;
  let heroFailed = false;
  let assemblyScene;
  let assemblyPending = false;
  let assemblyFailed = false;
  let heroInView = true;
  let processNear = false;
  let lastStage = -1;
  let scheduled = 0;
  let currentProgress = 0;

  function loadScene() {
    sceneModule ??= import('./scene.js');
    return sceneModule;
  }

  function heroMode(live) {
    hero.classList.toggle('is-live', live);
    view.textContent = live ? view.dataset.static : view.dataset.live;
    heroScene?.setVisible(live && heroInView && !document.hidden);
  }

  view.removeAttribute('aria-pressed');
  view.addEventListener('click', async () => {
    if (hero.classList.contains('is-live')) {
      heroMode(false);
      return;
    }

    view.disabled = true;
    view.setAttribute('aria-busy', 'true');
    try {
      if (!heroScene) {
        const { createBoothScene } = await loadScene();
        heroScene = createBoothScene(hero.querySelector('[data-hero-canvas]'), {
          onLoss: () => { heroFailed = true; heroMode(false); view.hidden = true; },
        });
      }
      if (!reduced.matches && wide.matches) heroMode(true);
    } catch {
      heroFailed = true;
      view.hidden = true;
    } finally {
      view.disabled = false;
      view.removeAttribute('aria-busy');
    }
  });

  hero.addEventListener('pointermove', (event) => {
    if (reduced.matches || !finePointer.matches) return;
    const bounds = hero.getBoundingClientRect();
    const x = clamp((event.clientX - bounds.left) / bounds.width * 2 - 1, -1, 1);
    const y = clamp((event.clientY - bounds.top) / bounds.height * 2 - 1, -1, 1);
    heroScene?.setPointer(x, y);
    hero.style.setProperty('--hero-x', `${x * 4}px`);
    hero.style.setProperty('--hero-y', `${y * 4}px`);
  }, { passive: true });
  hero.addEventListener('pointerleave', () => {
    heroScene?.setPointer(0, 0);
    hero.style.removeProperty('--hero-x');
    hero.style.removeProperty('--hero-y');
  });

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
    view.hidden = heroFailed || !supportsWebGL || !wide.matches || reduced.matches;
    if (view.hidden) heroMode(false);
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
    new IntersectionObserver(([entry]) => {
      heroInView = entry.isIntersecting;
      heroScene?.setVisible(heroInView && hero.classList.contains('is-live') && !document.hidden);
    }).observe(hero);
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
    heroScene?.setVisible(heroInView && hero.classList.contains('is-live') && !document.hidden);
    queueUpdate();
  });
  syncMotion();
}
