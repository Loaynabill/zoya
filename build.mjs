import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { copy, projects } from './content.mjs';
import { config } from './dist/js/config.js';

const template = await readFile(new URL('./page.template', import.meta.url), 'utf8');
const origin = config.siteOrigin.replace(/\/$/, '');
const icons = {
  check: '<path d="m5 12 4 4L19 6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  left: '<path d="m14 6-6 6 6 6"/>',
  right: '<path d="m10 6 6 6-6 6"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5"/>',
  cube: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm-8 4.5 8 4.5 8-4.5M12 12v9"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Zm3 5h6m-6 4h6"/>',
  expand: '<path d="M9 4H4v5m11-5h5v5m0 6v5h-5m-6 0H4v-5"/>',
};

const icon = (name) => `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
const escape = (text) => String(text).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const serialize = (object) => JSON.stringify(object).replace(/</g, '\\u003c');

const navigation = ['how-it-works', 'design-methods', 'our-work', 'pricing'];
const methods = ['components', 'smart', 'studio', 'templates'];

function renderPage(lang, local, assetBase) {
  const rtl = local.direction === 'rtl';
  const otherLang = rtl ? 'en' : 'ar';
  const asset = (path) => `${assetBase}assets/${path}`;
  const nav = local.nav.map((name, i) => `<a href="#${navigation[i]}">${escape(name)}</a>`).join('');
  const photos = projects.map((project) => {
    const [title, category, ...alts] = project[lang];
    return { id: project.id, title, category, photos: alts.map((alt, index) => ({ alt, src: asset(`work/${project.id}-${index + 1}.webp`) })) };
  });

  const fields = {
    ...Object.fromEntries(Object.entries(local).filter(([, value]) => typeof value === 'string').map(([key, value]) => [key, escape(value)])),
    lang, assetBase, origin: escape(origin), canonical: escape(`${origin}/${lang}/`), portal: escape(config.portalUrl),
    otherLang, other: `${assetBase}${otherLang}/index.html`,
    check: icon('check'), sun: icon('sun'), close: icon('close'),
    chevronPrev: icon(rtl ? 'right' : 'left'), chevronNext: icon(rtl ? 'left' : 'right'),
    nav,
    footerLinks: `${nav}<a href="#faq">${escape(local.faqLink)}</a>`,
    schema: serialize({ '@context': 'https://schema.org', '@type': 'Organization', name: 'ZOYA', url: `${origin}/`, logo: `${origin}/assets/mark.webp` }),
    benefits: local.benefits.map((label, i) => `<li>${icon(['layers', 'cube', 'receipt'][i])}<span>${escape(label)}</span></li>`).join(''),
    steps: local.steps.map(([title, text, stage], i) => `<li data-stage="${escape(stage)}"><span class="step-number" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><div><h3>${escape(title)}</h3><p>${escape(text)}</p></div></li>`).join(''),
    methods: local.methods.map(([title, text], i) => `<article class="method-card"><div class="method-image"><img src="${asset(`method-${methods[i]}.webp`)}" alt="" width="680" height="424" loading="lazy" decoding="async"></div><div class="method-copy"><h3>${escape(title)}</h3><p>${escape(text)}</p></div></article>`).join(''),
    projects: photos.map((project) => {
      const cover = asset(`work/${project.id}-cover.webp`);
      const small = asset(`work/${project.id}-cover-small.webp`);
      return `<article class="work-card" data-reveal><a href="${project.photos[0].src}" data-project="${project.id}"><div class="work-image"><img src="${cover}" srcset="${small} 560w, ${cover} 960w" sizes="(max-width: 620px) 92vw, 48vw" alt="${escape(project.photos[0].alt)}" width="960" height="672" loading="lazy" decoding="async"></div><div class="work-copy"><div><p>${escape(project.category)}</p><h3>${escape(project.title)}</h3></div><span class="work-open">${icon('expand')}</span></div></a></article>`;
    }).join(''),
    photos: serialize(photos),
    catalog: local.catalog.map((label) => `<li>${escape(label)}</li>`).join(''),
    formula: local.formula.map((label) => `<span>${escape(label)}</span>`).join('<span aria-label="×" class="multiply">×</span>'),
    charges: local.charges.map((label) => `<li>${escape(label)}</li>`).join(''),
    orders: local.orders.map(([title, text]) => `<li><h3>${escape(title)}</h3><p>${escape(text)}</p></li>`).join(''),
    faq: local.faq.map(([question, answer]) => `<details><summary>${escape(question)}<span aria-hidden="true"></span></summary><p>${escape(answer)}</p></details>`).join(''),
  };

  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!(key in fields)) throw new Error(`Missing ${lang} field: ${key}`);
    return fields[key];
  });
}

for (const [lang, local] of Object.entries(copy)) {
  const directory = new URL(`./dist/${lang}/`, import.meta.url);
  await mkdir(directory, { recursive: true });
  await writeFile(new URL('index.html', directory), renderPage(lang, local, '../'));
}
await writeFile(new URL('./dist/index.html', import.meta.url), renderPage('ar', copy.ar, './'));
