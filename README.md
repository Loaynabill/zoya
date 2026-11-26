# ZOYA Portal landing page

Vanilla JavaScript, CSS, and static HTML. The default page is Arabic with right-to-left layout. English is available at `/en/`. No framework or package installation is required.

## Run locally

Open `dist/index.html` for a static preview with styles and images. To use the gallery controls and 3D animations, run the local server with Node.js 20 or later from the `zoya-portal` directory.

```sh
npm run build
npm start
```

Open `http://127.0.0.1:4173`. Deploy the complete `dist` directory to a static host with directory-index support. Run `npm run build` after changing `page.template`, `content.mjs`, or the portal or site URLs in `dist/js/config.js`.

## Portal and campaign tracking

`dist/js/config.js` contains the onboarding link from the ZOYA project documents. Every design CTA and sign-in link uses that URL. It opens the portal’s email verification flow. The landing page forwards the six standard `utm_` campaign parameters when present.

Bind these events through Google Tag Manager, or initialize Google Analytics and Meta Pixel through the site's consent flow. `dist/js/analytics.js` sends events through available `gtag` and `fbq` functions, with `dataLayer` available for Tag Manager and `zoya:analytics` available as a browser event. Configure your own approved IDs and vendor initialization. No tracking scripts or IDs are bundled.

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

- The desktop hero starts with a WebP concept render. **Explore in 3D** loads a procedural Three.js model with a pointer-controlled camera. The process section loads the same module as it approaches the viewport and maps native scroll progress to assembly stages.
- Touch layouts and reduced-motion settings use stills with the full process visible. WebGL context loss restores the still. The methods strip scrolls natively using touch, trackpad, or keyboard and includes previous and next controls.
- The brand mark comes from `Zoya Brand Guidelines.pdf`. The design-method illustrations and five portfolio stories come from `CP ZOYA.pdf`. The four photographs per story are sourced from the company profile. Method art illustrates the approaches and is separate from the live portal interface.
- Built-in ImageGen created the hero concept. The brief specified a photoreal modular exhibition booth with charcoal framing, lime trim, violet lighting, a stone reception counter, and a dark studio. WebP variants are in `dist/assets/hero.webp` and `dist/assets/hero-small.webp`.
- Roboto is the brand's Latin typeface. Noto Sans Arabic is the Arabic fallback because a usable webfont for the specified Year of Handicrafts typeface was unavailable. Fonts and Three.js are self-hosted with their license files.

Confirm portfolio image permissions before a public campaign. The project documents leave client-logo approvals, official contact channels, testimonials, and approved legal copy open. Those sections can be added when the final materials are supplied. Update `siteOrigin` and rebuild if the campaign uses a different public domain.
