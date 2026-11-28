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
  seat: '<path d="M5 12V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v5M4 12h16v5H4zm2 5v3m12-3v3"/>',
  screen: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v3m-4 0h8"/>',
  light: '<path d="M8.5 15c0-2-2.5-2.8-2.5-6a6 6 0 1 1 12 0c0 3.2-2.5 4-2.5 6zm.5 3h6m-5 3h4"/>',
  sign: '<rect x="4" y="5" width="16" height="9" rx="1"/><path d="M8 14v6m8-6v6M8 9.5h8"/>',
  frame: '<path d="M4 20V5h16v15m-13 0V8h10v12M4 5l3 3m13-3-3 3"/>',
  wall: '<path d="M3 5h18v14H3zM3 12h18M8 5v7m8 0v7"/>',
  spark: '<path d="m12 3 2 7 7 2-7 2-2 7-2-7-7-2 7-2 2-7Z"/>',
  scale: '<circle cx="8" cy="6" r="2"/><path d="M5 20v-5H4v-3a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v3h-1v5m5-15h4v15h-4m0-10h2m-2 5h2"/>',
  layout: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18m-7 0v11"/>',
};

const icon = (name) => `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
const escape = (text) => String(text).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const serialize = (object) => JSON.stringify(object).replace(/</g, '\\u003c');

const navigation = ['how-it-works', 'design-methods', 'our-work', 'pricing'];
const methods = ['components', 'smart', 'studio', 'templates'];
const methodIcons = ['layers', 'spark', 'cube', 'layout'];
const catalogIcons = ['seat', 'screen', 'light', 'sign', 'frame', 'wall', 'layers', 'spark', 'scale'];
const views = ['perspective', 'front', 'side', 'top'];
const clientLogos = [
  ['sa-01.png', 'Creatives'], ['sa-02.png', 'National eLearning Center'], ['sa-03.png', 'Hyundai'], ['sa-04.png', 'Ministry of Human Resources and Social Development'],
  ['sa-05.png', 'IPA Business Center'], ['sa-06.png', 'Academy for Developing Administrative Leaders'], ['sa-07.png', 'Jouf University'], ['sa-08.png', 'King Salman Global Academy for Arabic Language'],
  ['sa-09.png', 'Jazan Principality'], ['sa-10.png', 'King Abdulaziz University'], ['sa-11.png', 'Hail Principality'], ['sa-12.png', 'King Saud University'],
  ['int-01.png', 'Bovet 1822'], ['int-02.png', 'Ex Nihilo Paris'], ['int-03.png', 'Qatar Social Work'], ['int-04.png', 'VCUarts Qatar'],
  ['int-05.png', 'Rule Fragrances'], ['int-06.png', 'Pasabahce'], ['int-07.png', 'Al Furqan'], ['int-08.png', 'Qatar University'],
  ['int-09.png', 'Doha Festival City'], ['int-10.png', 'Parfums de Marly'], ['int-11.png', 'Wafra Trade'], ['int-12.png', 'Toys 4 Me'],
  ['int-13.png', 'Louis Moinet'], ['int-14.png', 'Rolls-Royce'], ['int-15.png', 'M7'], ['int-16.png', 'Salling Group'],
  ['int-17.png', 'Secret Notes'], ['int-18.png', 'Qatar Central Bank'], ['int-19.png', 'Qatar Investment Authority'], ['int-20.png', 'Blue Salon'],
  ['int-21.png', 'Simit Sarayi'], ['int-22.png', 'Moja'], ['int-23.png', 'Ministry of Education Qatar'], ['int-24.png', 'La Maison Martinez'],
  ['int-25.png', 'Alfa Romeo'], ['int-26.png', 'Godiva'],
];

function renderPage(lang, local, assetBase) {
  const rtl = local.direction === 'rtl';
  const otherLang = rtl ? 'en' : 'ar';
  const asset = (path) => `${assetBase}assets/${path}`;
  const nav = local.nav.map((name, i) => `<a href="#${navigation[i]}">${escape(name)}</a>`).join('');
  const photos = projects.map((project) => {
    const [title, category, ...alts] = project[lang];
    return { id: project.id, title, category, photos: alts.map((alt, index) => ({ alt, src: asset(`work/${project.id}-${index + 1}.webp`) })) };
  });
  const featuredBooth = photos.find(({ id }) => id === 'coffee');
  const exhibition = photos.find(({ id }) => id === 'cultures');
  const category = (label, index) => `<li>${icon(catalogIcons[index])}<span>${escape(label)}</span></li>`;
  const faq = (question, answer) => `<details><summary>${escape(question)}<span aria-hidden="true"></span></summary><p>${answer}</p></details>`;

  const fields = {
    ...Object.fromEntries(Object.entries(local).filter(([, value]) => typeof value === 'string').map(([key, value]) => [key, escape(value)])),
    lang, assetBase, year: new Date().getUTCFullYear(), origin: escape(origin), canonical: escape(`${origin}/${lang}/`), portal: escape(config.portalUrl),
    fontFile: rtl ? 'the-year-of-handicrafts-regular.otf' : 'roboto.woff2',
    fontMime: rtl ? 'font/otf' : 'font/woff2',
    otherLang, other: `${assetBase}${otherLang}/index.html`,
    check: icon('check'), sun: icon('sun'), close: icon('close'),
    chevronPrev: icon(rtl ? 'right' : 'left'), chevronNext: icon(rtl ? 'left' : 'right'),
    nav,
    footerLinks: `${nav}<a href="#catalog">${escape(local.catalogLabel)}</a><a href="#why-zoya">${escape(local.whyLabel)}</a>`,
    schema: serialize({ '@context': 'https://schema.org', '@type': 'Organization', name: 'ZOYA', url: `${origin}/`, logo: `${origin}/assets/mark.webp` }),
    heroAlt: escape(featuredBooth.photos[0].alt),
    heroCaption: escape(featuredBooth.title),
    whyImageAlt: escape(exhibition.photos[1].alt),
    whyImageCaption: escape(exhibition.title),
    heroCategories: local.catalog.slice(0, 5).map(category).join(''),
    comparison: local.comparison.map(([title, ...points], index) => `<article class="comparison-card${index === 1 ? ' comparison-zoya' : ''}"><h3>${escape(title)}</h3><ul>${points.map((point) => `<li>${index === 1 ? icon('check') : ''}<span>${escape(point)}</span></li>`).join('')}</ul></article>`).join(''),
    steps: local.steps.map(([title, text, stage], i) => `<li data-stage="${escape(stage)}"><span class="step-number" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><div><h3>${escape(title)}</h3><p>${escape(text)}</p></div></li>`).join(''),
    methods: local.methods.map(([title, text, audience], i) => {
      const method = methods[i];
      const badge = i === 0 ? `<span class="method-recommended">${escape(local.recommended)}</span>` : '';
      return `<article class="method-card" data-method="${method}">
          <div class="method-image">
            <img src="${asset(`method-${method}.webp`)}" alt="" width="680" height="424" loading="lazy" decoding="async">
            <span class="method-symbol">${icon(methodIcons[i])}</span>${badge}
          </div>
          <div class="method-copy"><h3>${escape(title)}</h3><p>${escape(text)}</p></div>
          <p class="method-audience">${escape(audience)}</p>
        </article>`;
    }).join('\n        '),
    views: local.views.map((label, index) => `<button type="button" data-camera="${views[index]}" aria-pressed="${index === 0}">${escape(label)}</button>`).join(''),
    previewFeatures: local.previewFeatures.map((label) => `<li>${icon('check')}<span>${escape(label)}</span></li>`).join(''),
    projects: photos.map((project) => {
      const cover = asset(`work/${project.id}-cover.webp`);
      const small = asset(`work/${project.id}-cover-small.webp`);
      return `<article class="work-card" data-reveal><a href="${project.photos[0].src}" data-project="${project.id}"><div class="work-image"><img src="${cover}" srcset="${small} 560w, ${cover} 960w" sizes="(max-width: 620px) 92vw, (max-width: 840px) 45vw, 31vw" alt="${escape(project.photos[0].alt)}" width="960" height="672" loading="lazy" decoding="async"><span class="work-details" aria-hidden="true">${escape(local.workDetails)}</span></div><div class="work-copy"><div><p>${escape(project.category)}</p><h3>${escape(project.title)}</h3></div><span class="work-open">${icon('expand')}</span></div></a></article>`;
    }).join(''),
    photos: serialize(photos),
    clientsRow1: clientLogos.slice(0, 19).map(([file, name]) => `<div class="marquee-logo"><img src="${asset(`clients/${file}`)}" alt="${escape(name)}" loading="lazy" decoding="async"></div>`).join(''),
    clientsRow2: clientLogos.slice(19).map(([file, name]) => `<div class="marquee-logo"><img src="${asset(`clients/${file}`)}" alt="${escape(name)}" loading="lazy" decoding="async"></div>`).join(''),
    catalog: local.catalog.map(category).join(''),
    whyReasons: local.whyReasons.map(([title, description], i) => `<li>${icon(['layers', 'cube', 'receipt', 'check'][i])}<div><h3>${escape(title)}</h3><p>${escape(description)}</p></div></li>`).join(''),
    formula: local.formula.map((label) => `<span>${escape(label)}</span>`).join('<span aria-label="×" class="multiply">×</span>'),
    charges: local.charges.map((label) => `<li>${escape(label)}</li>`).join(''),
    priceOptions: local.priceOptions.map(([id, title, description]) => `<article class="price-option" data-reveal><h3>${escape(title)}</h3><p>${escape(description)}</p><a class="button" href="${escape(config.portalUrl)}" data-portal="pricing_${id}" data-magnetic>${escape(local.cta)}</a></article>`).join(''),
    orders: local.orders.map(([title, description, outcome], index) => `<li class="order-step">
            <details class="order-details">
              <summary class="order-summary">
                <span class="order-marker" aria-hidden="true">${String(index + 1).padStart(2, '0')}</span>
                <span class="order-step-copy"><strong>${escape(title)}</strong><span>${escape(description)}</span></span>
                <span class="order-disclosure" aria-hidden="true"></span>
              </summary>
              <div class="order-outcome"><span>${escape(local.orderOutcome)}</span><strong>${escape(outcome)}</strong></div>
            </details>
          </li>`).join('\n          '),
    faq: local.faq.map(([question, answer]) => faq(question, escape(answer))).join('') + faq(local.previousWorkQuestion, `${escape(local.previousWorkAnswer)} <a href="#our-work">${escape(local.seeWork)}</a>`),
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
