# دليل شرح مشروع ZOYA Portal

هذا الملف يشرح بنية مشروع `zoya-portal`، والتقنيات المستخدمة فيه، وطريقة عمل البناء والنشر، ووظيفة كل ملف داخل المشروع.

---

## 1. التقنيات والأدوات المستخدمة (Tech Stack)

المشروع مبني بأسلوب **Zero-Dependency** (بدون أي مكتبات أو أطر عمل خارجية في `node_modules`) ليظل خفيفًا وسريع التحميل:

- **HTML5 & Vanilla CSS (`styles.css`)**:
  - تصميم متجاوب بالكامل يدعم العربية (`dir="rtl"`) والإنجليزية (`dir="ltr"`) باستخدام خصائص CSS المنطقية (`inline-size`, `block-size`, `padding-inline`, `margin-block-start`).
  - دعم متغيرات CSS (`--page`, `--surface`, `--accent`, `--lime`, إلخ) وتجاوب مع تفضيلات النظام (`prefers-reduced-motion`).
- **Vanilla JavaScript (ES Modules)**:
  - ملفات JS مقسمة بنظام الوحدات (`type="module"`) في `dist/js/` بدون Webpack أو Vite.
- **Three.js (مستضاف محليًا)**:
  - موجود داخل `dist/assets/vendor/three.module.min.js` و `three.core.min.js`.
  - يُستخدم لبناء ورسم مجسم البوث ثلاثي الأبعاد إجرائيًا (Procedural 3D Booth) عبر `WebGL2` مع إضاءة وظلال و`InstancedMesh` لتحسين الأداء.
- **Node.js (v20+)**:
  - يُستخدم فقط لتشغيل سكربت البناء (`build.mjs`) وخادم المعاينة المحلي (`preview.mjs`) بالاعتماد على وحدات Node الأساسية فقط (`node:fs/promises`, `node:http`, `node:path`, `node:url`).
- **الخطوط والأصول المحلية**:
  - الخط العربي: `noto-arabic.woff2` (Noto Sans Arabic).
  - الخط اللاتيني: `roboto.woff2` (Roboto).
  - الصور: جميع الصور مضغوطة بصيغة `WebP` بأحجام مناسبة للويب والموبايل.
- **الاستضافة والنشر (Vercel)**:
  - يتم النشر كموقع ثابت (Static Site) من مجلد `dist/` باستخدام `vercel.json`.

---

## 2. كيف المشروع مبني ويعمل (Architecture & Build Flow)

المشروع يعتمد على **توليد صفحات HTML ثابتة (Static Site Generation)** من قالب واحد ومحتوى ثنائي اللغة:

1. **`page.template`**: يحتوي على هيكل HTML العام مع متغيرات مثل `{{heroTitle}}` و `{{steps}}` و `{{portal}}`.
2. **`content.mjs`**: يحتوي على جميع النصوص العربية (`ar`) والإنجليزية (`en`) وبيانات المشاريع الستة (`projects`).
3. **`dist/js/config.js`**: يحتوي على رابط البوابة (`portalUrl`) ورابط الموقع الأساسي (`siteOrigin`).
4. **`build.mjs`**: يقرأ القالب والمحتوى والإعدادات، ويحقن أيقونات SVG وبيانات `Schema.org`، ثم يولّد 3 صفحات جاهزة داخل `dist/`:
   - `dist/index.html` (العربية — الصفحة الرئيسية الافتراضية)
   - `dist/ar/index.html` (النسخة العربية)
   - `dist/en/index.html` (النسخة الإنجليزية)

عند النشر على **Vercel**:
- يقرأ Vercel ملف `vercel.json`، ويشغّل `npm run build` (`node build.mjs`)، ثم ينشر محتويات مجلد `dist/` مباشرة.

---

## 3. شرح كل ملفات المشروع (File-by-File)

### أ) ملفات الجذر في `zoya-portal/`

| الملف | الوظيفة |
| :--- | :--- |
| `package.json` | يعرّف المشروع كـ ES Module (`"type": "module"`) ويحتوي على أوامر `build` (`node build.mjs`) و `start` (`node preview.mjs`). |
| `vercel.json` | إعدادات النشر على Vercel: يحدد أمر البناء (`npm run build`) ومجلد المخرجات (`dist`). |
| `page.template` | القالب الأساسي لصفحة الهبوط (Header, Hero, Comparison, How It Works, Methods, Booth Preview, Order Process, Our Work, Catalog, Why Zoya, Pricing, FAQ, Footer, Gallery Dialog). |
| `content.mjs` | ملف البيانات والمحتوى الكامل باللغتين العربية (`ar`) والإنجليزية (`en`) بالإضافة إلى مصفوفة `projects` الخاصة بمعرض الأعمال. |
| `build.mjs` | سكربت البناء الذي يحوّل `page.template` + `content.mjs` + `config.js` + أيقونات SVG إلى ملفات HTML النهائية داخل `dist/`. |
| `preview.mjs` | خادم HTTP محلي بسيط لتجربة مجلد `dist/` على `http://127.0.0.1:4173` مع دعم MIME types الصحيحة. |
| `README.md` | ملف التوثيق الأولي للمشروع (تشغيل محلي، تتبع الأحداث، ملاحظات الأصول والمحتوى). |
| `PROJECT_GUIDE.md` | هذا الملف الذي يشرح بنية المشروع وملفاته. |

---

### ب) ملفات المخرجات والتنسيق في `dist/`

| الملف | الوظيفة |
| :--- | :--- |
| `dist/index.html` | الصفحة الرئيسية المولّدة باللغة العربية (`dir="rtl"`). |
| `dist/ar/index.html` | نسخة المسار `/ar/` باللغة العربية. |
| `dist/en/index.html` | نسخة المسار `/en/` باللغة الإنجليزية (`dir="ltr"`). |
| `dist/styles.css` | ملف التنسيقات الكامل للموقع: الألوان، الشبكة (Grid/Flex)، الأنيميشن، تنسيق الأقسام، واستعلامات الشاشات (`@media`) للديسكتوب والتابلت والموبايل. |

---

### ج) ملفات JavaScript في `dist/js/`

| الملف | الوظيفة |
| :--- | :--- |
| `dist/js/config.js` | الإعدادات العامة للموقع: `portalUrl` (رابط تسجيل الدخول/البداية في البوابة) و `siteOrigin`. |
| `dist/js/analytics.js` | مسؤول عن تمرير معاملات الحملات الإعلانية (`utm_*`) إلى روابط البوابة وتبديل اللغة، وإرسال أحداث التتبع (`gtag`, `fbq`, `dataLayer`, وحدث المتصفح `zoya:analytics`). |
| `dist/js/main.js` | نقطة الدخول الرئيسية (`setupHeader`, `setupMethods`, `setupOrderTrack`, `setupGallery`, `setupFaq`)؛ يدير قائمة الموبايل، شريط طرق التصميم، خطوات الطلب، نافذة معرض الأعمال (Modal)، الأسئلة الشائعة، وإخفاء زر تبديل الثيم مع تثبيت الوضع الداكن. |
| `dist/js/motion.js` | يدير الحركة والتفاعل في الصفحة: شريط التقدم عند التمرير، تثبيت وتحديث مراحل سكشن «كيف تعمل» (`#how-it-works`) على الديسكتوب والموبايل، تشغيل المجسم التلقائي في الهيرو (`data-always-live` و `data-auto-rotate`) مع التوقف عند الـ Hover، والتحكم في معاينة البوث ثلاثية الأبعاد (`#booth-preview`). |
| `dist/js/scene.js` | محرك الـ 3D المبني بـ Three.js (`createBoothScene`): يبني البوث هندسيًا (الأرضية، الإطار، الجدران، الأثاث الداخلي، الإضاءة، الشاشات، الرفوف، الظلال)، ويدعم التجميع التدريجي (`setProgress`)، تغيير زوايا الكاميرا (`perspective`, `front`, `side`, `top`)، والدوران التلقائي مع التوقف عند الـ Hover (`setHovered`). |

---

### د) مجلد الأصول `dist/assets/`

- **`dist/assets/vendor/`**:
  - `three.module.min.js`, `three.core.min.js`, `three-license.txt`: مكتبة Three.js مدمجة محليًا.
- **`dist/assets/work/`**:
  - صور المشاريع الستة في المعرض (`barbie`, `coffee`, `cultures`, `pfl`, `riyadh`, `taif`)، كل مشروع له غلاف (`-cover.webp` و `-cover-small.webp`) و4 صور تفصيلية (`-1.webp` إلى `-4.webp`).
- **ملفات جذر `dist/assets/`**:
  - `mark.webp`: شعار ZOYA.
  - `hero.webp`, `hero-small.webp`: صورة العرض الثابتة لقسم المعاينة.
  - `assembly.webp`: الصورة الثابتة الاحتياطية لسكشن «كيف تعمل».
  - `method-components.webp`, `method-smart.webp`, `method-studio.webp`, `method-templates.webp`: صور بطاقات طرق التصميم الأربع.
  - `noto-arabic.woff2`, `roboto.woff2` وملفات التراخيص الخاصة بها.

---

## 4. الأوامر الأساسية

من داخل مجلد `zoya-portal`:

```sh
# إعادة بناء صفحات HTML بعد تعديل page.template أو content.mjs أو config.js
npm run build

# تشغيل المعاينة المحلية على http://127.0.0.1:4173
npm start

# النشر المباشر على Vercel
vercel --prod --yes
```

