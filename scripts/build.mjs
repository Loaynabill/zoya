import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { copy, projects, clientLogos } from '../src/content/index.mjs';
import { config } from '../src/config.mjs';
import { icon } from '../src/icons.mjs';

const rootDir = new URL('..', import.meta.url);
const srcDir = new URL('../src/', import.meta.url);
const publicDir = new URL('../public/', import.meta.url);
const distDir = new URL('../dist/', import.meta.url);

const template = await readFile(new URL('page.template.html', srcDir), 'utf8');
const origin = config.siteOrigin.replace(/\/$/, '');

const escape = (text) => String(text).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const serialize = (object) => JSON.stringify(object).replace(/</g, '\\u003c');

const navigation = ['clients', 'why-zoya', 'how-it-works', 'our-work', 'booth-journey', 'design-methods', 'pricing', 'faq', 'final-title'];
const footerExplore = ['how-it-works', 'our-work', 'design-methods', 'pricing'];
const socialPlatforms = [
  ['facebook', 'Facebook'],
  ['whatsapp', 'WhatsApp'],
  ['instagram', 'Instagram'],
  ['tiktok', 'TikTok'],
  ['x', 'X'],
];
const methods = ['components', 'smart', 'studio', 'templates'];
const methodIcons = ['layers', 'spark', 'cube', 'layout'];
const catalogIcons = ['seat', 'screen', 'light', 'sign', 'frame', 'wall', 'layers', 'spark', 'scale'];
const views = ['perspective', 'front', 'side', 'top'];
const cssOrder = ['base', 'header', 'hero', 'process', 'methods', 'work', 'journey', 'clients', 'pricing', 'testimonials', 'faq', 'footer', 'responsive'];

function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

function renderPage(lang, local, assetBase) {
  const rtl = local.direction === 'rtl';
  const otherLang = rtl ? 'en' : 'ar';
  const asset = (path) => `${assetBase}assets/${path}`;
  const nav = local.nav.map((name, i) => `<a href="#${navigation[i]}">${escape(name)}</a>`).join('');
  const footerNav = footerExplore.map((id) => {
    const idx = navigation.indexOf(id);
    return `<a href="#${id}">${escape(local.nav[idx])}</a>`;
  }).join('');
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
    footerLinks: `${footerNav}<a href="#catalog">${escape(local.catalogLabel)}</a><a href="#why-zoya">${escape(local.whyLabel)}</a>`,
    socialLinks: socialPlatforms.map(([key, label]) => `<a href="${escape(config.social[key])}" target="_blank" rel="noopener noreferrer" aria-label="${label}">${icon(key)}</a>`).join(''),
    whatsappUrl: escape(config.social.whatsapp),
    whatsappIcon: icon('whatsapp'),
    phoneIcon: icon('phone'),
    mailIcon: icon('mail'),
    pinIcon: icon('pin'),
    contactNeedPills: local.contactNeeds.map((label, i) => `<button type="button" class="need-pill" data-need-pill aria-pressed="${i === 0}">${escape(label)}</button>`).join(''),
    contactAreaOptions: local.contactAreas.map((label) => `<option value="${escape(label)}">${escape(label)}</option>`).join(''),
    locationTabs: local.locations.map(([id, name, address, query], i) => `<button type="button" class="location-tab" data-location-tab="${escape(id)}" data-address="${escape(address)}" data-query="${escape(query)}" aria-pressed="${i === 0}">${escape(name)}</button>`).join(''),
    defaultLocationAddress: escape(local.locations[0][2]),
    defaultLocationQuery: escape(encodeURIComponent(local.locations[0][3])),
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
    journeyChapters: local.journeyStages.map(([tag, title, text], index) => `<article class="journey-chapter" data-journey-chapter="${index}"${index === 0 ? ' data-active="true"' : ''}><span class="journey-tag">${String(index + 1).padStart(2, '0')} · ${escape(tag)}</span><h3>${escape(title)}</h3><p>${escape(text)}</p></article>`).join(''),
    journeyDots: local.journeyStages.map(([tag], index) => `<button type="button" class="journey-dot" data-journey-step="${index}" aria-pressed="${index === 0}"><span>${String(index + 1).padStart(2, '0')}</span><span>${escape(tag)}</span></button>`).join(''),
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
    testimonials: local.testimonials.map(([quote, author, role, projectName, projectId]) => `<article class="testimonial-card" data-reveal>
            <blockquote><p>“${escape(quote)}”</p></blockquote>
            <footer class="testimonial-meta">
              <div><cite>${escape(author)}</cite><span>${escape(role)}</span></div>
              <a class="testimonial-project" href="#our-work" data-project="${escape(projectId)}">${escape(projectName)}</a>
            </footer>
          </article>`).join('\n          '),
    faq: local.faq.map(([question, answer]) => faq(question, escape(answer))).join('') + faq(local.previousWorkQuestion, `${escape(local.previousWorkAnswer)} <a href="#our-work">${escape(local.seeWork)}</a>`),
  };

  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!(key in fields)) throw new Error(`Missing ${lang} field: ${key}`);
    return fields[key];
  });
}

await rm(distDir, { recursive: true, force: true });
await mkdir(distDir, { recursive: true });

await cp(publicDir, new URL('assets/', distDir), {
  recursive: true,
  filter: (src) => !src.endsWith('robots.txt'),
});
await cp(new URL('robots.txt', publicDir), new URL('robots.txt', distDir));
await cp(new URL('js/', srcDir), new URL('js/', distDir), { recursive: true });
await cp(new URL('config.mjs', srcDir), new URL('js/config.js', distDir));

const cssChunks = await Promise.all(
  cssOrder.map((name) => readFile(new URL(`css/${name}.css`, srcDir), 'utf8'))
);
await writeFile(new URL('styles.css', distDir), minifyCss(cssChunks.join('\n')));

for (const [lang, local] of Object.entries(copy)) {
  const directory = new URL(`${lang}/`, distDir);
  await mkdir(directory, { recursive: true });
  await writeFile(new URL('index.html', directory), renderPage(lang, local, '../'));
}
await writeFile(new URL('index.html', distDir), renderPage('ar', copy.ar, './'));

