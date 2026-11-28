import { config } from './config.js';

const campaignKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id'];

export function track(event, details = {}) {
  const data = { ...details, language: document.documentElement.lang };
  window.dispatchEvent(new CustomEvent('zoya:analytics', { detail: { event, ...data } }));

  // Tags can be installed by a consent manager before and after consent changes.
  if (typeof window.gtag === 'function') window.gtag('event', event, data);
  else (window.dataLayer ??= []).push({ event, ...data });
  if (typeof window.fbq === 'function') window.fbq('trackCustom', event, data);
}

export function setupPortalLinks() {
  const campaign = new URLSearchParams(location.search);
  const decorate = (url) => {
    const destination = new URL(url, document.baseURI);
    campaignKeys.forEach((key) => {
      const value = campaign.get(key);
      if (value && value.length <= 150 && !destination.searchParams.has(key)) destination.searchParams.set(key, value);
    });
    return destination;
  };

  document.querySelectorAll('[data-portal]').forEach((link) => {
    const destination = decorate(config.portalUrl);
    link.href = destination.href;
    const activate = (event) => {
      if (event.type === 'auxclick' && event.button !== 1) return;
      const placement = link.dataset.portal;
      track(placement === 'sign_in' ? 'zoya_sign_in_click' : 'zoya_design_cta_click', { placement });
      track('zoya_portal_transition', { placement, destination: destination.origin + destination.pathname });
    };
    link.addEventListener('click', activate);
    link.addEventListener('auxclick', activate);
  });
  document.querySelectorAll('a[hreflang]').forEach((link) => {
    link.href = decorate(link.href).href;
    link.addEventListener('click', () => track('zoya_language_change', { destination_language: link.hreflang }));
  });
}
