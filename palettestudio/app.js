(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const STORAGE_KEY = 'palettestudio:saved:v1';
  let colors = [];
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const validHex = (value) => /^#?(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(value).trim());
  function normalizeHex(value) {
    let hex = String(value).trim().replace(/^#/, '');
    if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
    return '#' + hex.toUpperCase();
  }
  function hexToRgb(hex) {
    const h = normalizeHex(hex).slice(1);
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function rgbToHex(rgb) {
    return '#' + rgb.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  }
  function rgbToHsl(rgb) {
    let r = rgb[0] / 255, g = rgb[1] / 255, b = rgb[2] / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (delta) {
      s = delta / (1 - Math.abs(2 * l - 1));
      if (max === r) h = 60 * (((g - b) / delta) % 6);
      else if (max === g) h = 60 * ((b - r) / delta + 2);
      else h = 60 * ((r - g) / delta + 4);
    }
    return [(h + 360) % 360, s * 100, l * 100];
  }
  function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360; s = clamp(s, 0, 100) / 100; l = clamp(l, 0, 100) / 100;
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
    let rgb;
    if (h < 60) rgb = [c, x, 0]; else if (h < 120) rgb = [x, c, 0]; else if (h < 180) rgb = [0, c, x];
    else if (h < 240) rgb = [0, x, c]; else if (h < 300) rgb = [x, 0, c]; else rgb = [c, 0, x];
    return rgbToHex(rgb.map((v) => (v + m) * 255));
  }
  function makePalette(seed, mode, count) {
    const [h, s, l] = rgbToHsl(hexToRgb(seed));
    const hueOffsets = {
      analogous: [-36, -18, 0, 18, 36, 54],
      complementary: [0, 180, 0, 180, 0, 180],
      triadic: [0, 120, 240, 0, 120, 240],
      split: [0, 150, 210, 0, 150, 210],
      random: Array.from({ length: count }, () => Math.random() * 360)
    };
    const offsets = hueOffsets[mode] || hueOffsets.analogous;
    return Array.from({ length: count }, (_, i) => {
      if (mode === 'monochromatic') {
        const levels = count === 1 ? [l] : Array.from({ length: count }, (_, j) => 18 + j * (64 / (count - 1)));
        return hslToHex(h, clamp(s + (i % 2 ? -8 : 4), 28, 95), levels[i]);
      }
      const offset = mode === 'random' ? offsets[i] : offsets[i % offsets.length];
      const hue = h + offset + (mode === 'complementary' && i > 1 ? (i % 2 ? -8 : 8) : 0);
      const light = clamp(l + (i % 3 === 0 ? 12 : i % 3 === 1 ? -8 : 0), 24, 82);
      return hslToHex(hue, clamp(s + (i % 2 ? -8 : 4), 35, 96), light);
    });
  }
  function contrastRatio(a, b) {
    const luminance = (hex) => {
      const rgb = hexToRgb(hex).map((v) => v / 255).map((v) => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
      return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
    };
    const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (values[0] + 0.05) / (values[1] + 0.05);
  }
  function notify(message) {
    const status = $('#imageStatus');
    if (status) status.textContent = message;
  }
  async function copyText(value) {
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(value);
      else {
        const area = document.createElement('textarea'); area.value = value; area.style.position = 'fixed'; area.style.opacity = '0';
        document.body.appendChild(area); area.select(); document.execCommand('copy'); area.remove();
      }
      notify('Copié dans le presse-papiers.');
    } catch { notify('Copie impossible dans ce navigateur.'); }
  }
  function buildColorUI() {
    const preview = $('#palettePreview'), editor = $('#colorEditor');
    preview.replaceChildren(); editor.replaceChildren();
    colors.forEach((hex, index) => {
      const swatch = document.createElement('button');
      swatch.type = 'button'; swatch.className = 'd-swatch'; swatch.style.backgroundColor = hex;
      swatch.setAttribute('aria-label', 'Copier ' + hex); swatch.title = 'Copier ' + hex;
      swatch.innerHTML = '<span>' + hex + '</span>';
      swatch.addEventListener('click', () => copyText(hex));
      preview.appendChild(swatch);
      const row = document.createElement('div'); row.className = 'd-color-row';
      const picker = document.createElement('input'); picker.type = 'color'; picker.value = hex; picker.setAttribute('aria-label', 'Modifier la couleur ' + (index + 1));
      const text = document.createElement('input'); text.type = 'text'; text.value = hex; text.maxLength = 7; text.setAttribute('aria-label', 'Code HEX couleur ' + (index + 1));
      const copy = document.createElement('button'); copy.type = 'button'; copy.className = 'd-mini-btn'; copy.textContent = 'Copier';
      picker.addEventListener('input', () => { colors[index] = picker.value.toUpperCase(); text.value = colors[index]; buildColorUI(); });
      text.addEventListener('change', () => { if (!validHex(text.value)) { text.value = colors[index]; return; } colors[index] = normalizeHex(text.value); buildColorUI(); });
      copy.addEventListener('click', () => copyText(colors[index]));
      row.append(picker, text, copy); editor.appendChild(row);
    });
    updateExports();
  }
  function updateExports() {
    const css = ':root {\n' + colors.map((hex, i) => '  --color-' + (i + 1) + ': ' + hex + ';').join('\n') + '\n}';
    $('#exportOutput').value = css;
  }
  function generate() {
    if (!validHex($('#seedHex').value)) { notify('Le code HEX de départ est invalide.'); return; }
    const seed = normalizeHex($('#seedHex').value);
    $('#seedColor').value = seed;
    $('#seedHex').value = seed;
    colors = makePalette(seed, $('#harmony').value, Number($('#paletteSize').value));
    buildColorUI();
  }
  function updateContrast(fromPicker) {
    const fields = [['contrastText', 'contrastTextHex'], ['contrastBg', 'contrastBgHex']];
    fields.forEach(([pickerId, textId]) => {
      const picker = $('#' + pickerId), text = $('#' + textId);
      if (fromPicker === pickerId) text.value = picker.value.toUpperCase();
      else if (fromPicker === textId && validHex(text.value)) picker.value = normalizeHex(text.value);
    });
    if (!validHex($('#contrastTextHex').value) || !validHex($('#contrastBgHex').value)) return;
    const fg = normalizeHex($('#contrastTextHex').value), bg = normalizeHex($('#contrastBgHex').value);
    $('#contrastSample').style.color = fg; $('#contrastSample').style.backgroundColor = bg;
    const ratio = contrastRatio(fg, bg);
    $('#contrastRatio').textContent = ratio.toFixed(2) + ':1';
    const normal = ratio >= 4.5, large = ratio >= 3, aaa = ratio >= 7;
    $('#contrastGrade').textContent = (aaa ? 'AAA' : normal ? 'AA' : large ? 'AA grand texte' : 'Non conforme') + ' · ' + (normal ? 'Texte normal conforme' : large ? 'Grand texte uniquement' : 'Contraste insuffisant');
    $('#contrastGrade').dataset.pass = normal ? 'true' : 'false';
  }
  function getSaved() {
    try { const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); return Array.isArray(data) ? data : []; } catch { return []; }
  }
  function renderSaved() {
    const root = $('#savedPalettes'), saved = getSaved();
    $('#savedCount').textContent = saved.length + (saved.length > 1 ? ' sauvegardées' : ' sauvegardée');
    root.replaceChildren();
    if (!saved.length) { const p = document.createElement('p'); p.className = 'd-muted'; p.textContent = 'Tes palettes enregistrées apparaîtront ici.'; root.appendChild(p); return; }
    saved.forEach((item, index) => {
      const row = document.createElement('div'); row.className = 'd-saved-item';
      const copy = document.createElement('div'); copy.className = 'd-saved-copy';
      const title = document.createElement('strong'); title.textContent = item.name || 'Palette sans nom';
      const meta = document.createElement('small'); meta.textContent = (item.colors || []).join(' · ');
      const chips = document.createElement('div'); chips.className = 'd-saved-chips';
      (item.colors || []).forEach((hex) => { const chip = document.createElement('span'); chip.style.backgroundColor = hex; chip.title = hex; chips.appendChild(chip); });
      copy.append(title, meta, chips);
      const actions = document.createElement('div'); actions.className = 'd-saved-actions';
      const load = document.createElement('button'); load.type = 'button'; load.className = 'd-mini-btn'; load.textContent = 'Charger'; load.addEventListener('click', () => { colors = item.colors.slice(); $('#paletteName').value = item.name || ''; $('#paletteSize').value = String(colors.length); buildColorUI(); });
      const del = document.createElement('button'); del.type = 'button'; del.className = 'd-mini-btn d-danger-text'; del.textContent = 'Supprimer'; del.addEventListener('click', () => { const list = getSaved(); list.splice(index, 1); localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); renderSaved(); });
      actions.append(load, del); row.append(copy, actions); root.appendChild(row);
    });
  }
  function savePalette() {
    if (!colors.length) return;
    const name = $('#paletteName').value.trim().slice(0, 48) || 'Palette ' + new Date().toLocaleDateString('fr-BE');
    const list = getSaved(); list.unshift({ name, colors: colors.slice(), createdAt: new Date().toISOString() });
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 30))); renderSaved(); notify('Palette enregistrée sur cet appareil.'); }
    catch { notify('Stockage indisponible ou saturé.'); }
  }
  function extractImage(file) {
    if (!file || !file.type.startsWith('image/')) { notify('Sélectionne un fichier image.'); return; }
    if (file.size > 12 * 1024 * 1024) { notify('Image trop volumineuse : maximum 12 Mo.'); return; }
    const url = URL.createObjectURL(file), image = new Image();
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');\n        const scale = Math.min(1, 160 / image.naturalWidth, 160 / image.naturalHeight);\n        const width = Math.max(1, Math.round(image.naturalWidth * scale));\n        const height = Math.max(1, Math.round(image.naturalHeight * scale));
        canvas.width = width; canvas.height = height;
        const context = canvas.getContext('2d', { willReadFrequently: true }); context.drawImage(image, 0, 0, width, height);
        const pixels = context.getImageData(0, 0, width, height).data, buckets = new Map();
        for (let i = 0; i < pixels.length; i += 4 * 3) {
          if (pixels[i + 3] < 160) continue;
          const r = Math.round(pixels[i] / 32) * 32, g = Math.round(pixels[i + 1] / 32) * 32, b = Math.round(pixels[i + 2] / 32) * 32;
          const hex = rgbToHex([r, g, b]); buckets.set(hex, (buckets.get(hex) || 0) + 1);
        }
        colors = [...buckets.entries()].sort((a, b) => b[1] - a[1]).slice(0, Number($('#paletteSize').value)).map((entry) => entry[0]);
        if (colors.length < 2) colors = makePalette($('#seedColor').value, 'analogous', Number($('#paletteSize').value));
        $('#paletteSize').value = String(colors.length); buildColorUI(); notify('Palette extraite de « ' + file.name + ' ».');
      } catch { notify('Impossible de lire cette image. Essaie un autre fichier.'); }
      URL.revokeObjectURL(url);
    };
    image.onerror = () => { URL.revokeObjectURL(url); notify('Image illisible ou format non pris en charge.'); };
    image.src = url;
  }
  $('#seedColor').addEventListener('input', () => { $('#seedHex').value = $('#seedColor').value.toUpperCase(); });
  $('#seedHex').addEventListener('change', () => { if (validHex($('#seedHex').value)) $('#seedColor').value = normalizeHex($('#seedHex').value); else $('#seedHex').value = $('#seedColor').value.toUpperCase(); });
  $('#generate').addEventListener('click', generate); $('#randomize').addEventListener('click', generate);
  $('#copyAll').addEventListener('click', () => copyText(colors.join('\n')));
  $('#exportCss').addEventListener('click', () => { const css = ':root {\n' + colors.map((hex, i) => '  --color-' + (i + 1) + ': ' + hex + ';').join('\n') + '\n}'; $('#exportOutput').value = css; copyText(css); });
  $('#exportJson').addEventListener('click', () => { const json = JSON.stringify({ name: $('#paletteName').value.trim() || 'Palette', colors }, null, 2); $('#exportOutput').value = json; copyText(json); });
  $('#savePalette').addEventListener('click', savePalette);
  $('#imageFile').addEventListener('change', (event) => extractImage(event.target.files && event.target.files[0]));
  [['contrastText','contrastTextHex'],['contrastBg','contrastBgHex']].forEach(([p,t]) => { $('#'+p).addEventListener('input', () => updateContrast(p)); $('#'+t).addEventListener('change', () => updateContrast(t)); });
  generate(); updateContrast(); renderSaved();
})();