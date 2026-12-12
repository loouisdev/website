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

  // Keep buttons native and simple; no injected decoration or animation.

  document.querySelectorAll('a[target="_blank"]').forEach((link) => {
    const rel = new Set((link.getAttribute('rel') || '').split(/\s+/).filter(Boolean));
    rel.add('noopener');
    rel.add('noreferrer');
    link.setAttribute('rel', [...rel].join(' '));
  });


  // Contextual navigation for the standalone applications.
  // These links are rendered as real anchors so visitors and crawlers can follow them.
  const appDirectory = {
    les1: { name: 'LES1 — Loouis Elovi Snake 1', related: ['tictactoe', 'reactiontest', 'keytrainer'] },
    pacecalc: { name: 'PaceCalc', related: ['splitcheck', 'raceplan', 'tracktimer'] },
    splitcheck: { name: 'SplitCheck', related: ['pacecalc', 'raceplan', 'warmup'] },
    raceplan: { name: 'RacePlan', related: ['pacecalc', 'splitcheck', 'tracktimer'] },
    tracktimer: { name: 'TrackTimer', related: ['splitcheck', 'pacecalc', 'warmup'] },
    warmup: { name: 'WarmUp', related: ['trainingcheck', 'tracktimer', 'recoverycheck'] },
    trainingcheck: { name: 'TrainingCheck', related: ['warmup', 'meetcheck', 'recoverycheck'] },
    meetcheck: { name: 'MeetCheck', related: ['raceplan', 'trainingcheck', 'recoverycheck'] },
    recoverycheck: { name: 'RecoveryCheck', related: ['warmup', 'trainingcheck', 'tracktimer'] },
    tripcheck: { name: 'TripCheck', related: ['packcheck'] },
    packcheck: { name: 'PackCheck', related: ['tripcheck'] },
    focustimer: { name: 'FocusTimer', related: ['taskflow', 'dayplan', 'habitcheck'] },
    taskflow: { name: 'TaskFlow', related: ['dayplan', 'weekplan', 'habitcheck'] },
    dayplan: { name: 'DayPlan', related: ['weekplan', 'taskflow', 'focustimer'] },
    weekplan: { name: 'WeekPlan', related: ['dayplan', 'taskflow', 'habitcheck'] },
    habitcheck: { name: 'HabitCheck', related: ['dayplan', 'weekplan', 'focustimer'] },
    grocerycheck: { name: 'GroceryCheck', related: ['fridgecheck', 'cleanplan'] },
    fridgecheck: { name: 'FridgeCheck', related: ['grocerycheck', 'cleanplan'] },
    cleanplan: { name: 'CleanPlan', related: ['fridgecheck', 'grocerycheck'] },
    qrstudio: { name: 'QRStudio', related: ['jsoncheck', 'colorstudio'] },
    jsoncheck: { name: 'JSONCheck', related: ['markdownview', 'gradientmaker'] },
    convertcheck: { name: 'ConvertCheck', related: ['pricecalc', 'textcheck'] },
    passwordforge: { name: 'PasswordForge', related: ['qrstudio', 'jsoncheck'] },
    textcheck: { name: 'TextCheck', related: ['markdownview', 'jsoncheck'] },
    colorstudio: { name: 'ColorStudio', related: ['gradientmaker', 'contrastcheck'] },
    imagelab: { name: 'ImageLab', related: ['qrstudio', 'colorstudio'] },
    markdownview: { name: 'MarkdownView', related: ['jsoncheck', 'textcheck'] },
    gradientmaker: { name: 'GradientMaker', related: ['colorstudio', 'contrastcheck'] },
    responsivecheck: { name: 'ResponsiveCheck', related: ['contrastcheck', 'gradientmaker'] },
    quicktimer: { name: 'QuickTimer', related: ['textcheck', 'pricecalc'] },
    pricecalc: { name: 'PriceCalc', related: ['convertcheck', 'quicktimer'] },
    contrastcheck: { name: 'ContrastCheck', related: ['colorstudio', 'responsivecheck'] },
    multitimer: { name: 'MultiTimer', related: ["quicktimer","textcheck"] },
    datediff: { name: 'DateDiff', related: ["quicktimer","textcheck"] },
    randompick: { name: 'RandomPick', related: ["quicktimer","textcheck"] },
    percentcheck: { name: 'PercentCheck', related: ["quicktimer","textcheck"] },
    timezone: { name: 'TimeZone', related: ["quicktimer","textcheck"] },
    faviconmaker: { name: 'FaviconMaker', related: ["quicktimer","textcheck"] },
    shadowmaker: { name: 'ShadowMaker', related: ["quicktimer","textcheck"] },
    fontpair: { name: 'FontPair', related: ["quicktimer","textcheck"] },
    pacecompare: { name: 'PaceCompare', related: ["pacecalc","splitcheck"] },
    reactiontest: { name: 'ReactionTest', related: ["quicktimer","textcheck"] },
    yesorno: { name: 'YesOrNo', related: ["quicktimer","textcheck"] },
    typingtest: { name: 'TypingTest', related: ["quicktimer","textcheck"] },
    noisemixer: { name: 'NoiseMixer', related: ["quicktimer","textcheck"] },
    vatcheck: { name: 'VATCheck', related: ['pricecalc','percentcheck','filesize'] },
    qrscanner: { name: 'QRScanner', related: ['qrstudio','imagelab','filesize'] },
    filesize: { name: 'FileSize', related: ['convertcheck','imagelab','vatcheck'] },
    passwordcheck: { name: 'PasswordCheck', related: ['passwordforge','jsoncheck','textcheck'] },
    radiusmaker: { name: 'RadiusMaker', related: ['shadowmaker','gradientmaker','fontpair'] },
    tictactoe: { name: 'TicTacToe', related: ['yesorno','reactiontest','randompick'] },
    flashcards: { name: 'FlashCards', related: ['taskflow','dayplan','typingtest'] },
    keytrainer: { name: 'KeyTrainer', related: ['typingtest','reactiontest','quicktimer'] },
    workoutrandom: { name: 'WorkoutRandom', related: ['warmup','trainingcheck','recoverycheck'] },
  };
  const appLabels = Object.fromEntries(
    Object.entries(appDirectory).map(([slug, details]) => [slug, details.name])
  );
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
