(() => {
  'use strict';

  // Vercel Speed Insights for this static HTML site.
  if (!window.__loouisVercelSpeedInsightsLoaded) {
    window.__loouisVercelSpeedInsightsLoaded = true;
    window.si = window.si || function () {
      (window.siq = window.siq || []).push(arguments);
    };
    const speedInsightsScript = document.createElement('script');
    speedInsightsScript.defer = true;
    speedInsightsScript.src = '/_vercel/speed-insights/script.js';
    document.head.appendChild(speedInsightsScript);
  }

  // Vercel Web Analytics for this static HTML site.
  if (!window.__loouisVercelAnalyticsLoaded) {
    window.__loouisVercelAnalyticsLoaded = true;
    window.va = window.va || function () {
      (window.vaq = window.vaq || []).push(arguments);
    };
    const analyticsScript = document.createElement('script');
    analyticsScript.defer = true;
    analyticsScript.src = '/_vercel/insights/script.js';
    document.head.appendChild(analyticsScript);
  }

  // Apply the supplied Uiverse .fancy markup to every native/button-style action.
  document.querySelectorAll('button, a.open-app, a.sport-btn, a.tool-btn, a.btn, a.seo-tool-cta, a.d-primary, a.legal-home, a.back, a.tool-back').forEach((element) => {
    if (element.classList.contains('fancy')) return;
    element.classList.add('fancy');
    const label = document.createElement('span');
    label.className = 'text';
    while (element.firstChild) label.appendChild(element.firstChild);
    element.appendChild(label);
    ['top-key', 'bottom-key-1', 'bottom-key-2'].forEach((className) => {
      const key = document.createElement('span');
      key.className = className;
      key.setAttribute('aria-hidden', 'true');
      element.appendChild(key);
    });
  });

  document.querySelectorAll('a[target="_blank"]').forEach((link) => {
    const rel = new Set((link.getAttribute('rel') || '').split(/\s+/).filter(Boolean));
    rel.add('noopener');
    rel.add('noreferrer');
    link.setAttribute('rel', [...rel].join(' '));
  });

  if (document.querySelector('.app-legal-links')) return;

  let footer = document.querySelector('footer');
  if (!footer) {
    footer = document.createElement('footer');
    footer.className = 'app-legal-footer';
    document.body.appendChild(footer);
  }

  const nav = document.createElement('nav');
  nav.className = 'app-legal-links';
  nav.setAttribute('aria-label', 'Informations légales');

  [
    ['/legal/', 'Mentions légales'],
    ['/privacy/', 'Confidentialité'],
    ['/cookies/', 'Cookies'],
    ['/terms/', 'Conditions d’utilisation']
  ].forEach(([href, label]) => {
    const link = document.createElement('a');
    link.href = href;
    link.textContent = label;
    nav.appendChild(link);
  });

  footer.appendChild(nav);
})();
