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


  // Contextual navigation for the standalone applications.
  // These links are rendered as real anchors so visitors and crawlers can follow them.
  const appDirectory = {
    pacecalc: { name: 'PaceCalc', related: ['splitcheck', 'raceplan', 'tracktimer'] },
    splitcheck: { name: 'SplitCheck', related: ['pacecalc', 'raceplan', 'warmup'] },
    raceplan: { name: 'RacePlan', related: ['pacecalc', 'splitcheck', 'tracktimer'] },
    tracktimer: { name: 'TrackTimer', related: ['splitcheck', 'pacecalc', 'warmup'] },
    warmup: { name: 'WarmUp', related: ['trainingcheck', 'tracktimer', 'recoverycheck'] },
    trainingcheck: { name: 'TrainingCheck', related: ['warmup', 'racebag', 'meetcheck'] },
    racebag: { name: 'RaceBag', related: ['trainingcheck', 'meetcheck', 'recoverycheck'] },
    meetcheck: { name: 'MeetCheck', related: ['racebag', 'trainingcheck', 'raceplan'] },
    recoverycheck: { name: 'RecoveryCheck', related: ['warmup', 'trainingcheck', 'tracktimer'] },
    tripcheck: { name: 'TripCheck', related: ['traveldocs', 'packcheck', 'citystarter'] },
    citystarter: { name: 'CityStarter', related: ['tripcheck', 'weatherpack', 'hotelcheck'] },
    traveldocs: { name: 'TravelDocs', related: ['tripcheck', 'packcheck', 'homecheck'] },
    packcheck: { name: 'PackCheck', related: ['weatherpack', 'tripcheck', 'traveldocs'] },
    weatherpack: { name: 'WeatherPack', related: ['packcheck', 'citystarter', 'tripcheck'] },
    hotelcheck: { name: 'HotelCheck', related: ['citystarter', 'tripcheck', 'homecheck'] },
    onedaycheck: { name: 'OneDayCheck', related: ['packcheck', 'citystarter', 'weatherpack'] },
    homecheck: { name: 'HomeCheck', related: ['traveldocs', 'housereset', 'hotelcheck'] },
    focustimer: { name: 'FocusTimer', related: ['taskflow', 'dayplan', 'habitcheck'] },
    taskflow: { name: 'TaskFlow', related: ['dayplan', 'weekplan', 'habitcheck'] },
    dayplan: { name: 'DayPlan', related: ['weekplan', 'taskflow', 'focustimer'] },
    weekplan: { name: 'WeekPlan', related: ['dayplan', 'taskflow', 'habitcheck'] },
    habitcheck: { name: 'HabitCheck', related: ['dayplan', 'weekplan', 'focustimer'] },
    choreflow: { name: 'ChoreFlow', related: ['cleanplan', 'housereset', 'movecheck'] },
    cleanplan: { name: 'CleanPlan', related: ['choreflow', 'housereset', 'fridgecheck'] },
    housereset: { name: 'HouseReset', related: ['cleanplan', 'choreflow', 'movecheck'] },
    movecheck: { name: 'MoveCheck', related: ['traveldocs', 'homecheck', 'housereset'] },
    fridgecheck: { name: 'FridgeCheck', related: ['grocerycheck', 'stockcheck', 'cleanplan'] },
    grocerycheck: { name: 'GroceryCheck', related: ['fridgecheck', 'stockcheck', 'cleanplan'] },
    stockcheck: { name: 'StockCheck', related: ['grocerycheck', 'fridgecheck', 'housereset'] },
    fontpair: { name: 'FontPair', related: ['tools', 'pacecalc', 'weekplan'] },
    tipcalc: { name: 'TipCalc', related: ['discountcalc', 'recipescaler', 'timezonecalc'] },
    discountcalc: { name: 'DiscountCalc', related: ['tipcalc', 'recipescaler', 'timezonecalc'] },
    timezonecalc: { name: 'TimeZoneCalc', related: ['tripcheck', 'citystarter', 'tipcalc'] },
    recipescaler: { name: 'RecipeScaler', related: ['grocerycheck', 'fridgecheck', 'tipcalc'] },
    textdiff: { name: 'TextDiff', related: ['tools', 'htmlpreview', 'metadataviewer'] },
    colorpicker: { name: 'ColorPicker', related: ['fontpair', 'imageconverter', 'screentest'] },
    screentest: { name: 'ScreenTest', related: ['keyboardtest', 'mousetest', 'audiotest'] },
    keyboardtest: { name: 'KeyboardTest', related: ['mousetest', 'screentest', 'audiotest'] },
    mousetest: { name: 'MouseTest', related: ['keyboardtest', 'screentest', 'audiotest'] },
    audiotest: { name: 'AudioTest', related: ['mousetest', 'keyboardtest', 'screentest'] },
    imageconverter: { name: 'ImageConverter', related: ['colorpicker', 'metadataviewer', 'qrscanner'] },
    qrscanner: { name: 'QRScanner', related: ['tools', 'imageconverter', 'metadataviewer'] },
    metadataviewer: { name: 'MetadataViewer', related: ['imageconverter', 'colorpicker', 'textdiff'] },
    htmlpreview: { name: 'HTMLPreview', related: ['textdiff', 'fontpair', 'tools'] },
    reactiontest: { name: 'ReactionTest', related: ['pacecalc', 'tracktimer', 'warmup'] }
  };
  const appLabels = Object.fromEntries(
    Object.entries(appDirectory).map(([slug, details]) => [slug, details.name])
  );
  appLabels.tools = 'Outils gratuits';
  const currentSlug = window.location.pathname.replace(/\/+$/, '').split('/').pop();
  const currentApp = appDirectory[currentSlug];
  const appMain = document.querySelector('main');

  if (currentApp && appMain) {
    const canonicalLink = document.querySelector('link[rel="canonical"]');
    const pageUrl = canonicalLink ? canonicalLink.href : 'https://www.loouis.xyz/' + currentSlug + '/';

    if (!document.querySelector('.app-breadcrumb')) {
      const breadcrumb = document.createElement('nav');
      breadcrumb.className = 'app-breadcrumb';
      breadcrumb.setAttribute('aria-label', 'Fil d’Ariane');

      const homeLink = document.createElement('a');
      homeLink.href = '/';
      homeLink.textContent = 'Accueil';
      breadcrumb.appendChild(homeLink);

      const separator = document.createElement('span');
      separator.setAttribute('aria-hidden', 'true');
      separator.textContent = ' / ';
      breadcrumb.appendChild(separator);

      const currentLabel = document.createElement('span');
      currentLabel.setAttribute('aria-current', 'page');
      currentLabel.textContent = currentApp.name;
      breadcrumb.appendChild(currentLabel);

      appMain.parentNode.insertBefore(breadcrumb, appMain);

      const breadcrumbSchema = document.createElement('script');
      breadcrumbSchema.type = 'application/ld+json';
      breadcrumbSchema.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Accueil', item: 'https://www.loouis.xyz/' },
          { '@type': 'ListItem', position: 2, name: currentApp.name, item: pageUrl }
        ]
      });
      document.head.appendChild(breadcrumbSchema);
    }

    if (currentApp.related && !document.querySelector('.related-tools')) {
      const section = document.createElement('section');
      section.className = 'related-tools';
      section.setAttribute('aria-labelledby', 'related-apps-title');

      const heading = document.createElement('h2');
      heading.id = 'related-apps-title';
      heading.textContent = 'Applications complémentaires';
      section.appendChild(heading);

      const intro = document.createElement('p');
      intro.textContent = 'Poursuis avec ces outils gratuits qui répondent à des besoins proches.';
      section.appendChild(intro);

      const list = document.createElement('ul');
      currentApp.related.forEach((slug) => {
        if (!appLabels[slug]) return;
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = '/' + slug + '/';
        link.textContent = appLabels[slug];
        item.appendChild(link);
        list.appendChild(item);
      });
      section.appendChild(list);

      const allTools = document.createElement('a');
      allTools.href = '/';
      allTools.className = 'related-home';
      allTools.textContent = 'Voir toutes les applications';
      section.appendChild(allTools);

      appMain.parentNode.insertBefore(section, appMain.nextSibling);
    }
  }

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
