# ZOYA Portal landing page

Vanilla JavaScript, CSS, and static HTML. The default page is Arabic with right-to-left layout. English is available at `/en/`. No framework or package installation is required.

## Run locally

Open `dist/index.html` for a static preview with styles and images. To use the gallery controls and 3D animations, run the local server with Node.js 20 or later from the `zoya-portal` directory.

```sh
npm run build
npm start
```

Open `http://127.0.0.1:4173`. Deploy the complete `dist` directory to a static host with directory-index support. Run `npm run build` after changing `src/page.template.html`, `src/content/*`, `src/css/*`, `src/js/*`, `public/*`, or the portal or site URLs in `src/config.mjs`.

## Portal and campaign tracking

`src/config.mjs` (copied to `dist/js/config.js` on build) contains the onboarding link from the ZOYA project documents. Every design CTA and sign-in link uses that URL. It opens the portal’s email verification flow. The landing page forwards the six standard `utm_` campaign parameters when present.

Bind these events through Google Tag Manager, or initialize Google Analytics and Meta Pixel through the site's consent flow. `src/js/analytics.js` sends events through available `gtag` and `fbq` functions, with `dataLayer` available for Tag Manager and `zoya:analytics` available as a browser event. Configure your own approved IDs and vendor initialization. No tracking scripts or IDs are bundled.

| Event | Purpose |
| --- | --- |
| `zoya_design_cta_click` | Primary CTA activated, with its placement |
| `zoya_sign_in_click` | Sign-in link activated |
| `zoya_portal_transition` | Outbound portal activation, with placement and destination |
| `zoya_gallery_open` | Portfolio project opened |
| `zoya_section_view` | Pricing or FAQ enters the viewport |
| `zoya_language_change`, `zoya_theme_change` | Language or appearance selected |

If the campaign conversion is a verified registration or a started design, fire that event from the portal after the action succeeds. The outbound landing-page event measures intent.

## Motion and assets

- The hero opens with the finished Coffee & Chocolate Exhibition booth from the company profile. **Explore in 3D** loads an illustrative model. A dedicated preview section adds front, side, and overhead views. The How It Works section continues to map native scroll progress to the same five assembly stages.
- The procedural booth includes a reception counter, product shelving, a branded display, a meeting area, a kiosk, and integrated lighting. Repeated parts such as floor tiles and wall slats are batched with Three.js instancing.
- Touch layouts and reduced-motion settings show the full process. The dedicated preview loads WebGL on demand on supported devices. WebGL context loss restores the still. The methods strip scrolls natively using touch, trackpad, or keyboard and includes previous and next controls.
- The brand mark comes from `Zoya Brand Guidelines.pdf`. The design-method illustrations and six portfolio stories come from `CP ZOYA.pdf`. The four photographs per story are sourced from the company profile. Riyadh Season is on pages 30 and 31.
- Built-in ImageGen created the concept still for the illustrative 3D preview. The brief specified a photoreal modular exhibition booth with charcoal framing, lime trim, violet lighting, a stone reception counter, and a dark studio. WebP variants are in `public/hero.webp` and `public/hero-small.webp` (copied to `dist/assets/` on build).
- Roboto is the brand's Latin typeface. Noto Sans Arabic is the Arabic fallback because a usable webfont for the specified Year of Handicrafts typeface was unavailable. Fonts and Three.js are self-hosted with their license files.

## Content awaiting confirmation

The section order and copy follow `Landing Page Structure.md`. The current landing page uses the available project photographs and confirmed product details. The client strip and client grid require approved logos and publishing permissions. The figures and testimonial sections require verified figures and approved quotes. Contact and WhatsApp links require official destinations, and a contact form requires a receiving endpoint. Catalog photos and counts, portal recordings, and approved legal copy also remain open in the brief.

Confirm portfolio image permissions before a public campaign. Update `siteOrigin` and rebuild if the campaign uses a different public domain.
