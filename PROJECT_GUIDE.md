# دليل شرح مشروع ZOYA Portal

هذا الملف يشرح بنية مشروع `zoya-portal`، والتقنيات المستخدمة فيه، وطريقة عمل البناء والنشر، ووظيفة كل ملف داخل المشروع.

---

## 1. التقنيات والأدوات المستخدمة (Tech Stack)

المشروع مبني بأسلوب **Zero-Dependency** (بدون أي مكتبات أو أطر عمل خارجية في `node_modules`) ليظل خفيفًا وسريع التحميل:

- **HTML5 & Vanilla CSS (`src/css/*.css`)**:
  - تصميم متجاوب بالكامل يدعم العربية (`dir="rtl"`) والإنجليزية (`dir="ltr"`) باستخدام خصائص CSS المنطقية (`inline-size`, `block-size`, `padding-inline`, `margin-block-start`).
  - ملفات CSS مقسمة حسب الأقسام داخل `src/css/` وتُجمع وتُضغط في `dist/styles.css` وقت البناء.
  - ارتفاع شاشة كاملة (`min-block-size: 100svh`) للأقسام الرئيسية، مع أقسام `Full-Width` متوافقة مع محاذاة أول كارت على خط العناوين.
  - نظام ألوان مزدوج (`Dark Mode` افتراضي + `Light Mode` هادئ بأزرار بنفسجية، مع إبقاء أقسام العرض البصري والـ 3D داكنة في الوضع الفاتح بأسلوب Apple).
- **Vanilla JavaScript (ES Modules)**:
  - ملفات JS مقسمة بنظام الوحدات (`type="module"`) في `src/js/` وتُنسخ إلى `dist/js/` بدون Webpack أو Vite.
- **Three.js (مستضاف محليًا)**:
  - موجود داخل `public/vendor/three.module.min.js` و `three.core.min.js` (ويُنسخ إلى `dist/assets/vendor/`).
  - يُستخدم لبناء ورسم مجسم البوث ثلاثي الأبعاد إجرائيًا (Procedural 3D Booth) عبر `WebGL2` مع إضاءة وظلال و`InstancedMesh` لتحسين الأداء.
- **Node.js (v20+)**:
  - يُستخدم لتشغيل سكربت البناء (`scripts/build.mjs`)، وفحص الروابط والأصول (`scripts/check.mjs`)، وخادم المعاينة المحلي (`scripts/preview.mjs`) بالاعتماد على وحدات Node الأساسية فقط.
- **الخطوط والأصول المحلية (`public/`)**:
  - الخط العربي: `public/the-year-of-handicrafts-regular.otf` مع بديل `public/noto-arabic.woff2`.
  - الخط اللاتيني: `public/roboto.woff2` (Roboto).
  - الصور: مضغوطة بصيغة `WebP` (وأيقونات الشعارات بصيغة `PNG` شفافة).
- **الاستضافة والنشر (Vercel)**:
  - يتم النشر كموقع ثابت (Static Site) من مجلد `dist/` باستخدام `vercel.json` مع ترويسات الأمان والتخزين المؤقت (`Cache-Control`).

---

## 2. كيف المشروع مبني ويعمل (Architecture & Build Flow)

المشروع يفصل تمامًا بين **الكود المصدري (`src/` و`public/`)** وبين **مخرجات البناء (`dist/`)**:

1. **`src/page.template.html`**: يحتوي على هيكل HTML العام مع متغيرات مثل `{{heroTitle}}` و `{{steps}}` و `{{portal}}`.
2. **`src/content/`**: يحتوي على النصوص العربية (`ar.mjs`) والإنجليزية (`en.mjs`)، والمشاريع (`projects.mjs`)، وشعارات العملاء (`clients.mjs`)، ويتم تجميعها في `index.mjs`.
3. **`src/config.mjs`**: يحتوي على رابط البوابة (`portalUrl`) ورابط الموقع الأساسي (`siteOrigin`)، ويُستورد في البناء ويُنسخ إلى `dist/js/config.js` للمتصفح.
4. **`scripts/build.mjs`**: يحذف `dist/` ويعيد إنشاءها في كل بناء:
   - ينسخ `public/` إلى `dist/assets/` (وينسخ `public/robots.txt` إلى `dist/robots.txt`).
   - ينسخ `src/js/` إلى `dist/js/` و`src/config.mjs` إلى `dist/js/config.js`.
   - يجمع ملفات `src/css/*.css` بترتيب ثابت ويضغطها في `dist/styles.css`.
   - يولّد `dist/index.html` و`dist/ar/index.html` و`dist/en/index.html`.
5. **`scripts/check.mjs`**: يتحقق تلقائيًا في نهاية `npm run build` من وجود كل الملفات المشار إليها في `src` و`href` و`srcset` و`gallery-data` داخل `dist/**/*.html`، وكذلك `url(...)` داخل `dist/**/*.css` و`import`/`from` داخل `dist/**/*.js`.

---

## 3. شرح كل ملفات المشروع (File-by-File)

### أ) ملفات الجذر في `zoya-portal/`

| الملف | الوظيفة |
| :--- | :--- |
| `package.json` | يعرّف المشروع كـ ES Module ويحتوي على أوامر `build` (`node scripts/build.mjs && node scripts/check.mjs`) و `start` (`node scripts/preview.mjs`) و `check`. |
| `vercel.json` | إعدادات النشر على Vercel: أمر البناء، مجلد `dist`، وترويسات `Cache-Control` (`immutable` لـ `/assets/*` و`must-revalidate` لـ `/js/*` و`/styles.css`) مع `X-Content-Type-Options` و`Referrer-Policy`. |
| `.gitignore` | يستبعد `dist/` و`.vercel` و`.openai` من Git. |
| `README.md` | التوثيق الأساسي للمشروع. |
| `PROJECT_GUIDE.md` | هذا الملف الذي يشرح بنية المشروع وملفاته. |

---

### ب) مجلد المصدر `src/`

| المسار | الوظيفة |
| :--- | :--- |
| `src/page.template.html` | القالب الأساسي لصفحة الهبوط. |
| `src/config.mjs` | الإعدادات العامة (`portalUrl` و `siteOrigin`). |
| `src/icons.mjs` | خريطة أيقونات SVG ودالة `icon()`. |
| `src/content/ar.mjs` | المحتوى العربي الكامل. |
| `src/content/en.mjs` | المحتوى الإنجليزي الكامل. |
| `src/content/projects.mjs` | مصفوفة المشاريع الستة لمعرض الأعمال. |
| `src/content/clients.mjs` | قائمة شعارات العملاء والشركاء الـ 38. |
| `src/content/index.mjs` | يعيد تصدير `copy` و `projects` و `clientLogos`. |
| `src/css/*.css` | ملفات التنسيقات مقسمة: `base`, `header`, `hero`, `process`, `methods`, `work`, `journey`, `clients`, `pricing`, `testimonials`, `faq`, `footer`, `responsive`. |
| `src/js/analytics.js` | تمرير معاملات `utm_*` وإرسال أحداث التتبع. |
| `src/js/main.js` | إدارة الهيدر، قائمة الموبايل، طرق التصميم، خطوات الطلب، نافذة المعرض، نموذج التواصل، وخريطة المواقع (الرياض / القاهرة). |
| `src/js/motion.js` | حركات التمرير، سكشن «خطوات تصميم الجناح عبر زويا»، تحريك «أجنحتنا» أفقياً مع التمرير، التحكم في «من الفكرة إلى جناح المعرض»، وتشغيل المجسمات التفاعلية. |
| `src/js/scene.js` | محرك الـ 3D المبني بـ Three.js لثلاثة مجسمات مختلفة: الهيرو (`makeBooth` مع `introBuild`)، خطوات التصميم (`makeAssemblyBooth`)، والمعاينة (`makePreviewBooth`). |
| `src/js/journey.js` | مشهد Three.js المربوط بالتمرير لقصة «من الفكرة إلى جناح المعرض» (مخطط Wireframe ← مجسّم 3D ← تفكيك معماري للقطع ← تطابق مع الجناح الفعلي). |

---

### ج) مجلد الأصول `public/` والسكربتات `scripts/`

- **`public/`**: يحتوي على `robots.txt` والخطوط والصور ومجلدات `vendor/` (Three.js) و`work/` و`clients/`.
- **`scripts/build.mjs`**: سكربت البناء الكامل لمجلد `dist/`.
- **`scripts/preview.mjs`**: خادم المعاينة المحلي على `http://127.0.0.1:4173`.
- **`scripts/check.mjs`**: سكربت فحص الروابط والأصول داخل `dist/` (HTML وCSS وJS).

---

## 4. ترتيب أقسام الصفحة الحالية

1. `section.hero` — القسم الرئيسي مع مجسم الـ 3D الذي يُبنى تلقائيًا عند فتح الصفحة ثم يدور تلقائيًا مع السحب بالماوس
2. `div.benefit-rail.hero-categories` — شريط الفئات السريع
3. `#clients` — شريط الشركاء والعملاء المتحرك (شعارات أبيض وأسود - Double Infinite Marquee)
4. `#problem-solution` — تجهيز جناح المعرض (مقارنة التجهيز التقليدي مع بوابة زويا)
5. `#why-zoya` — لماذا زويا
6. `#how-it-works` — خطوات تصميم الجناح عبر زويا مع مجسم الجناح الدائري التفاعلي (`makeAssemblyBooth`) و`aside.inline-cta` بعده
7. `#booth-preview` — المعاينة ثلاثية الأبعاد بمجسم مميز (`makePreviewBooth`) يظهر ثابتًا أولًا ثم يتحول لنموذج تفاعلي مع تبديل الزوايا
8. `#our-work` — معرض أعمال زويا بكروت **Landscape (`16/10`)** بأسلوب Apple وعرض أفقي متحرك مع التمرير (`Sticky Horizontal Showcase`)
9. `#booth-journey` — قصة «من الفكرة إلى جناح المعرض» بأسلوب Apple Vision Pro Scrollytelling (تصور، تصميم، تصنيع، تركيب) متناسقة على الديسكتوب والموبايل، و`aside.inline-cta.work-band` بعده
10. `#design-methods` — طرق التصميم الأربع (كروت عرض كاملة بأسلوب Apple وكاروسيل Full-Width)
11. `#catalog` — كتالوج المكونات
12. `#pricing` — الأسعار وحساب التكلفة
13. `#order-process` — خطوات متابعة الطلب
14. `#testimonials` — آراء وتجارب العملاء (كاروسيل أفقي Full-Width)
15. `#faq` — الأسئلة الشائعة (مع عنوان `sticky` أثناء التمرير)
16. `section.final-cta` — قسم التواصل المتكامل (نموذج الطلب التفاعلي مع أزرار الاحتياج والمساحة + قنوات التواصل السريع + خريطة الرياض/القاهرة التفاعلية)

---

## 5. الأوامر الأساسية

من داخل مجلد `zoya-portal`:

```sh
# بناء الموقع في dist/ وفحص جميع الروابط والأصول
npm run build

# تشغيل المعاينة المحلية على http://127.0.0.1:4173
npm start

# فحص ملفات dist/ فقط
npm run check

# النشر المباشر على Vercel
vercel --prod --yes
```
