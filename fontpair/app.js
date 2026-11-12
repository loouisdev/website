(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const STORAGE_KEY = 'fontpair:favorites:v1';
  const fontNames = ['DM Sans', 'Inter', 'Lora', 'Merriweather', 'Montserrat', 'Nunito Sans', 'Oswald', 'Playfair Display', 'Poppins', 'Roboto', 'Source Sans 3', 'Space Grotesk'];
  const pairs = [
    { name: 'Éditorial', heading: 'Playfair Display', body: 'DM Sans', note: 'Élégant et affirmé' },
    { name: 'Moderne', heading: 'Space Grotesk', body: 'Inter', note: 'Net et contemporain' },
    { name: 'Minimaliste', heading: 'DM Sans', body: 'Inter', note: 'Simple et très lisible' },
    { name: 'Classique', heading: 'Merriweather', body: 'Source Sans 3', note: 'Confortable pour la lecture' },
    { name: 'Créatif', heading: 'Montserrat', body: 'Lora', note: 'Contraste entre moderne et chaleureux' },
    { name: 'Impact', heading: 'Oswald', body: 'Roboto', note: 'Titres forts et texte neutre' },
    { name: 'Doux', heading: 'Lora', body: 'Nunito Sans', note: 'Chaleureux et accessible' },
    { name: 'Polyvalent', heading: 'Poppins', body: 'Roboto', note: 'Adapté aux interfaces' }
  ];
  let fontLink;
  let loadedFontKey = '';
  const quote = (value) => '"' + String(value).replace(/["\\]/g, '') + '"';
  function loadFonts() {
    const heading = $('#headingFont').value, body = $('#bodyFont').value;
    const unique = [...new Set([heading, body])];
    const key = unique.join('|');
    if (key === loadedFontKey) return;
    loadedFontKey = key;
    if (fontLink) fontLink.remove();
    fontLink = document.createElement('link'); fontLink.rel = 'stylesheet';
    fontLink.href = 'https://fonts.googleapis.com/css2?' + unique.map((name) => 'family=' + encodeURIComponent(name).replace(/%20/g, '+') + ':wght@400;500;600;700').join('&') + '&display=swap';
    fontLink.onerror = () => { $('#fontLoadStatus').textContent = 'Polices web indisponibles · aperçu système'; };
    fontLink.onload = () => { $('#fontLoadStatus').textContent = 'Polices chargées'; };
    document.head.appendChild(fontLink);
  }
  function renderPreview() {
    const heading = $('#headingFont').value, body = $('#bodyFont').value;
    $('#previewTitle').textContent = $('#titleText').value || 'Ton titre apparaîtra ici';
    $('#previewBody').textContent = $('#bodyText').value || 'Ton paragraphe apparaîtra ici.';
    $('#previewTitle').style.fontFamily = quote(heading) + ', Georgia, serif';
    $('#previewBody').style.fontFamily = quote(body) + ', Arial, sans-serif';
    $('#previewTitle').style.fontSize = $('#titleSize').value + 'px';
    $('#previewBody').style.fontSize = $('#bodySize').value + 'px';
    $('#previewTitle').style.fontWeight = $('#titleWeight').value;
    $('#previewBody').style.fontWeight = $('#bodyWeight').value;
    $('#titleSizeValue').textContent = $('#titleSize').value + ' px';
    $('#bodySizeValue').textContent = $('#bodySize').value + ' px';
    updateCss(); loadFonts();
  }
  function cssOutput() {
    const heading = $('#headingFont').value, body = $('#bodyFont').value;
    const imports = [...new Set([heading, body])].map((name) => 'family=' + encodeURIComponent(name).replace(/%20/g, '+') + ':wght@400;500;600;700').join('&');
    return '@import url(\'https://fonts.googleapis.com/css2?family=' + imports + '&display=swap\');\n\n:root {\n  --font-heading: ' + quote(heading) + ', Georgia, serif;\n  --font-body: ' + quote(body) + ', Arial, sans-serif;\n}\n\nh1, h2, h3 {\n  font-family: var(--font-heading);\n  font-size: ' + $('#titleSize').value + 'px;\n  font-weight: ' + $('#titleWeight').value + ';\n}\n\nbody, p {\n  font-family: var(--font-body);\n  font-size: ' + $('#bodySize').value + 'px;\n  font-weight: ' + $('#bodyWeight').value + ';\n}';
  }
  function updateCss() { $('#fontCss').value = cssOutput(); }
  function applyPair(pair) {
    $('#headingFont').value = pair.heading; $('#bodyFont').value = pair.body; renderPreview();
  }
  function renderSuggestions() {
    const root = $('#pairSuggestions'); root.replaceChildren();
    pairs.forEach((pair) => {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'd-pair-chip';
      button.innerHTML = '<strong></strong><span></span>';
      button.querySelector('strong').textContent = pair.name;
      button.querySelector('span').textContent = pair.heading + ' + ' + pair.body;
      button.title = pair.note;
      button.addEventListener('click', () => applyPair(pair));
      root.appendChild(button);
    });
  }
  function getFavorites() {
    try { const list = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); return Array.isArray(list) ? list : []; } catch { return []; }
  }
  function saveFavorite() {
    const pair = { heading: $('#headingFont').value, body: $('#bodyFont').value, titleSize: Number($('#titleSize').value), bodySize: Number($('#bodySize').value), titleWeight: $('#titleWeight').value, bodyWeight: $('#bodyWeight').value };
    const list = getFavorites();
    if (list.some((item) => item.heading === pair.heading && item.body === pair.body)) { $('#fontLoadStatus').textContent = 'Cette association est déjà enregistrée.'; return; }
    list.unshift(pair);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 24))); renderFavorites(); $('#fontLoadStatus').textContent = 'Association enregistrée sur cet appareil.'; }
    catch { $('#fontLoadStatus').textContent = 'Stockage local indisponible.'; }
  }
  function renderFavorites() {
    const root = $('#savedPairs'), list = getFavorites(); root.replaceChildren();
    if (!list.length) { const p = document.createElement('p'); p.className = 'd-muted'; p.textContent = 'Enregistre tes associations préférées sur cet appareil.'; root.appendChild(p); return; }
    list.forEach((pair, index) => {
      const row = document.createElement('div'); row.className = 'd-saved-item';
      const copy = document.createElement('div'); copy.className = 'd-saved-copy';
      const title = document.createElement('strong'); title.textContent = pair.heading + ' + ' + pair.body;
      const meta = document.createElement('small'); meta.textContent = 'Titre ' + pair.titleSize + ' px · Texte ' + pair.bodySize + ' px';
      copy.append(title, meta);
      const actions = document.createElement('div'); actions.className = 'd-saved-actions';
      const load = document.createElement('button'); load.type = 'button'; load.className = 'd-mini-btn'; load.textContent = 'Charger'; load.addEventListener('click', () => {
        $('#headingFont').value = pair.heading; $('#bodyFont').value = pair.body; $('#titleSize').value = pair.titleSize || 40; $('#bodySize').value = pair.bodySize || 16;
        $('#titleWeight').value = pair.titleWeight || '600'; $('#bodyWeight').value = pair.bodyWeight || '400'; renderPreview();
      });
      const del = document.createElement('button'); del.type = 'button'; del.className = 'd-mini-btn d-danger-text'; del.textContent = 'Supprimer'; del.addEventListener('click', () => { const current = getFavorites(); current.splice(index, 1); localStorage.setItem(STORAGE_KEY, JSON.stringify(current)); renderFavorites(); });
      actions.append(load, del); row.append(copy, actions); root.appendChild(row);
    });
  }
  async function copyText(value) {
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(value);
      else { const area = document.createElement('textarea'); area.value = value; area.style.position = 'fixed'; area.style.opacity = '0'; document.body.appendChild(area); area.select(); document.execCommand('copy'); area.remove(); }
      $('#fontLoadStatus').textContent = 'CSS copié.';
    } catch { $('#fontLoadStatus').textContent = 'Copie impossible dans ce navigateur.'; }
  }
  function downloadCss() {
    const blob = new Blob([cssOutput()], { type: 'text/css;charset=utf-8' }), url = URL.createObjectURL(blob);
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'fontpair.css'; anchor.click(); URL.revokeObjectURL(url);
  }
  ['headingFont','bodyFont','titleText','bodyText','titleSize','bodySize','titleWeight','bodyWeight'].forEach((id) => {
    $('#' + id).addEventListener('input', renderPreview); $('#' + id).addEventListener('change', renderPreview);
  });
  $('#copyFontCss').addEventListener('click', () => copyText(cssOutput()));
  $('#downloadFontCss').addEventListener('click', downloadCss);
  $('#savePair').addEventListener('click', saveFavorite);
  renderSuggestions(); renderFavorites(); renderPreview();
})();