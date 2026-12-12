(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const form = $('#tripForm');
  const results = $('#results');
  const errorBox = $('#formError');
  const checklist = $('#checklist');
  const sockets = {
    BE:'C / E', FR:'C / E', NL:'C / F', LU:'C / F', DE:'C / F', ES:'C / F', IT:'C / F / L',
    PT:'C / F', CH:'C / J', GB:'G', IE:'G', US:'A / B', CA:'A / B', JP:'A / B', KR:'C / F',
    AU:'I', NZ:'I', AE:'G', TR:'C / F', MA:'C / E'
  };
  const emergency = {
    BE:'112', FR:'112', NL:'112', LU:'112', DE:'112', ES:'112', IT:'112', PT:'112', CH:'112',
    GB:'999 / 112', US:'911', CA:'911', JP:'110 police / 119 secours', AU:'000', NZ:'111', TR:'112'
  };

  let tripKey = '';
  let tasks = [];
  const selectedPlaces = {};
  const autocompleteState = {};

  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[c]);
  const iso = (d) => d.toISOString().slice(0, 10);
  const now = new Date();
  const dep = new Date(now);
  dep.setDate(dep.getDate() + 14);
  const ret = new Date(now);
  ret.setDate(ret.getDate() + 20);

  $('#departDate').value = iso(dep);
  $('#returnDate').value = iso(ret);
  $('#departDate').min = iso(now);
  $('#returnDate').min = iso(now);

  const formatDate = (s) => new Intl.DateTimeFormat('fr-BE', {
    day:'numeric', month:'short', year:'numeric'
  }).format(new Date(`${s}T12:00:00`));

  const days = (a, b) => Math.max(
    1,
    Math.round((new Date(`${b}T12:00:00`) - new Date(`${a}T12:00:00`)) / 86400000) + 1
  );

  const flag = (code) => code
    ? code.toUpperCase().replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt()))
    : '🌍';

  async function searchPlaces(name, count = 6) {
    const query = name.trim();
    if (query.length < 2) return [];
    const r = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=${count}&language=fr&format=json`
    );
    if (!r.ok) return [];
    const d = await r.json();
    return d.results || [];
  }

  async function geocode(name, fieldId = 'destination') {
    const selected = selectedPlaces[fieldId];
    if (selected && selected.inputValue === name.trim()) return selected.place;
    const places = await searchPlaces(name, 1);
    if (!places[0]) throw new Error(`Destination introuvable : ${name}`);
    return places[0];
  }

  function placeLabel(place) {
    return [place.name, place.admin1, place.country].filter(Boolean).join(', ');
  }

  function setupAutocomplete(fieldId) {
    const input = document.getElementById(fieldId);
    const box = document.getElementById(`${fieldId}Suggestions`);
    if (!input || !box) return;

    let timer;
    let controller;
    let active = -1;

    const close = () => {
      box.hidden = true;
      box.innerHTML = '';
      active = -1;
      input.removeAttribute('aria-activedescendant');
    };

    const markActive = () => {
      const buttons = [...box.querySelectorAll('.suggestion')];
      buttons.forEach((button, index) => button.classList.toggle('active', index === active));
      if (buttons[active]) {
        const id = `${fieldId}-suggestion-${active}`;
        buttons[active].id = id;
        input.setAttribute('aria-activedescendant', id);
        buttons[active].scrollIntoView({ block:'nearest' });
      } else {
        input.removeAttribute('aria-activedescendant');
      }
    };

    const choose = (place) => {
      input.value = place.name;
      selectedPlaces[fieldId] = { inputValue: place.name, place };
      close();
      input.focus();
    };

    const render = (places) => {
      if (!places.length) {
        box.innerHTML = '<div class="suggestion-empty">Aucune ville trouvée. Essaie avec une autre orthographe.</div>';
        box.hidden = false;
        return;
      }
      box.innerHTML = places.map((place, index) => `
        <button class="suggestion" type="button" role="option" data-index="${index}">
          <span class="suggestion-main">${esc(place.name)}</span>
          <span class="suggestion-sub">${esc([place.admin1, place.country].filter(Boolean).join(', '))}</span>
        </button>
      `).join('');
      box.hidden = false;

      [...box.querySelectorAll('.suggestion')].forEach((button, index) => {
        button.addEventListener('mousedown', (event) => event.preventDefault());
        button.addEventListener('click', () => choose(places[index]));
      });

      autocompleteState[fieldId] = places;
      active = -1;
    };

    input.addEventListener('input', () => {
      delete selectedPlaces[fieldId];
      clearTimeout(timer);
      const query = input.value.trim();
      if (query.length < 2) {
        close();
        return;
      }

      timer = setTimeout(async () => {
        if (controller) controller.abort();
        controller = new AbortController();
        try {
          const r = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=6&language=fr&format=json`,
            { signal: controller.signal }
          );
          if (!r.ok) return close();
          const data = await r.json();
          if (input.value.trim() !== query) return;
          render(data.results || []);
        } catch (error) {
          if (error.name !== 'AbortError') close();
        }
      }, 220);
    });

    input.addEventListener('keydown', (event) => {
      if (box.hidden) return;
      const buttons = [...box.querySelectorAll('.suggestion')];
      if (!buttons.length) return;

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        active = Math.min(active + 1, buttons.length - 1);
        markActive();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        active = Math.max(active - 1, 0);
        markActive();
      } else if (event.key === 'Enter' && active >= 0) {
        event.preventDefault();
        const places = autocompleteState[fieldId] || [];
        if (places[active]) choose(places[active]);
      } else if (event.key === 'Escape') {
        close();
      }
    });

    input.addEventListener('blur', () => setTimeout(close, 120));
  }

  ['origin', 'destination', 'stopover'].forEach(setupAutocomplete);

  async function country(code) {
    try {
      const r = await fetch(
        `https://restcountries.com/v3.1/alpha/${code}?fields=name,capital,currencies,languages,idd,car,timezones,cca2`
      );
      return r.ok ? await r.json() : null;
    } catch {
      return null;
    }
  }

  async function weather(place, start, end) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const s = new Date(`${start}T00:00:00`);
    const diff = Math.round((s - today) / 86400000);
    if (diff < 0 || diff > 15) return null;

    const max = new Date(today);
    max.setDate(max.getDate() + 15);
    const e = new Date(`${end}T00:00:00`);
    const final = e > max ? iso(max) : end;

    try {
      const q = new URLSearchParams({
        latitude:place.latitude,
        longitude:place.longitude,
        daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
        timezone:'auto',
        start_date:start,
        end_date:final
      });
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`);
      return r.ok ? await r.json() : null;
    } catch {
      return null;
    }
  }

  function currency(c) {
    if (!c) return '—';
    return Object.keys(c).join(', ');
  }

  function lang(l) {
    return l ? Object.values(l).slice(0, 3).join(', ') : '—';
  }

  function phone(i) {
    return i?.root ? `${i.root}${i.suffixes?.[0] || ''}` : '—';
  }

  function passport(expiry, returnDate) {
    if (!expiry) {
      return [
        'Expiration du passeport à renseigner',
        'Ajoute la date pour recevoir une alerte automatique.',
        'normal'
      ];
    }
    const e = new Date(`${expiry}T12:00:00`);
    const r = new Date(`${returnDate}T12:00:00`);
    const six = new Date(r);
    six.setMonth(six.getMonth() + 6);

    if (e < r) {
      return ['Passeport expiré pendant le voyage', 'La date indiquée est antérieure à ton retour.', 'critical'];
    }
    if (e < six) {
      return [
        'Validité du passeport à vérifier',
        'Il reste moins de 6 mois après ton retour. Certains pays exigent davantage.',
        'critical'
      ];
    }
    return ['Passeport : validité confortable', 'Plus de 6 mois de validité après le retour.', 'normal'];
  }

  function makeTasks(data, c, p, code) {
    const pass = passport(data.passportExpiry, data.returnDate);
    const arr = [
      { id:'passport', title:pass[0], detail:pass[1], level:pass[2] },
      {
        id:'entry',
        title:'Vérifier les documents nécessaires',
        detail:`Passeport/carte d’identité, visa ou autorisation éventuelle pour ${c?.name?.common || p.country}.`,
        level:'critical'
      },
      {
        id:'insurance',
        title:'Vérifier ton assurance voyage',
        detail:'Soins médicaux, hospitalisation, rapatriement et activités prévues.',
        level:'critical'
      },
      {
        id:'health',
        title:'Préparer santé et médicaments',
        detail:'Traitement habituel, ordonnance utile et besoins spécifiques pendant le séjour.',
        level:'normal'
      },
      {
        id:'tickets',
        title:'Télécharger billets et réservations',
        detail:'Garde une copie accessible hors ligne.',
        level:'normal'
      },
      {
        id:'checkin',
        title:'Vérifier l’ouverture du check-in',
        detail:'Note quand l’enregistrement en ligne devient disponible.',
        level:'normal'
      },
      {
        id:'baggage',
        title:'Contrôler les règles bagages',
        detail:'Dimensions, poids, bagage cabine/soute et objets interdits par le transporteur.',
        level:'normal'
      },
      {
        id:'seat',
        title:'Vérifier siège et options du trajet',
        detail:'Siège, repas, assistance ou autres options nécessaires.',
        level:'normal'
      },
      {
        id:'stay',
        title:'Enregistrer l’hébergement',
        detail:'Adresse complète, contact, horaires et instructions d’arrivée.',
        level:'normal'
      },
      {
        id:'arrival',
        title:'Préparer le trajet à l’arrivée',
        detail:'Aéroport/gare → hébergement, horaires et solution de secours.',
        level:'normal'
      },
      {
        id:'transport',
        title:'Préparer les transports sur place',
        detail:'Cartes, tickets, abonnements ou application locale utile.',
        level:'normal'
      },
      {
        id:'mobile',
        title:'Préparer internet sur place',
        detail:'Roaming, eSIM/SIM, Wi-Fi et cartes disponibles hors ligne.',
        level:'normal'
      },
      {
        id:'maps',
        title:'Télécharger les cartes hors ligne',
        detail:'Destination, hébergement, gare/aéroport et lieux importants.',
        level:'normal'
      },
      {
        id:'payment',
        title:'Préparer les moyens de paiement',
        detail:`Devise locale : ${currency(c?.currencies)}. Prévois une solution de secours.`,
        level:'normal'
      },
      {
        id:'bank',
        title:'Vérifier ta carte bancaire à l’étranger',
        detail:'Paiements internationaux, retraits, plafonds et blocages éventuels.',
        level:'normal'
      },
      {
        id:'adapter',
        title:'Vérifier chargeurs et prises',
        detail:`Type de prises : ${sockets[code] || 'à vérifier'}.`,
        level:'normal'
      },
      {
        id:'copies',
        title:'Faire une copie des documents',
        detail:'Identité, assurance, billets et réservations dans un endroit séparé.',
        level:'normal'
      },
      {
        id:'contacts',
        title:'Enregistrer les contacts importants',
        detail:`Urgences locales : ${emergency[code] || 'à vérifier localement'}. Ajoute aussi tes proches et l’hébergement.`,
        level:'normal'
      },
      {
        id:'share',
        title:'Partager ton itinéraire à un proche',
        detail:'Dates, hébergements et moyens de te joindre si nécessaire.',
        level:'normal'
      },
      {
        id:'home',
        title:'Préparer ce qui reste à la maison',
        detail:'Clés, courrier, animaux, plantes, poubelles et appareils à couper si besoin.',
        level:'normal'
      }
    ];

    if (data.stopover) {
      arr.splice(2, 0, {
        id:'stopover',
        title:`Préparer l’escale à ${data.stopover}`,
        detail:'Terminal, temps de correspondance, transfert des bagages et formalités de transit.',
        level:'critical'
      });
    }

    return arr;
  }

  function renderTasks() {
    const saved = JSON.parse(localStorage.getItem(tripKey) || '{}');
    checklist.innerHTML = tasks.map((t) => `
      <label class="check-item${saved[t.id] ? ' done' : ''}">
        <input type="checkbox" data-task="${esc(t.id)}" ${saved[t.id] ? 'checked' : ''}>
        <span class="check-copy">
          <strong>${esc(t.title)}</strong>
          <p>${esc(t.detail)}</p>
        </span>
        <span class="priority ${t.level}">${t.level === 'critical' ? 'IMPORTANT' : 'À FAIRE'}</span>
      </label>
    `).join('');
    updateScore();
  }

  function updateScore() {
    const all = [...checklist.querySelectorAll('input')];
    const done = all.filter((x) => x.checked).length;
    const score = all.length ? Math.round(done / all.length * 100) : 0;

    $('#scoreRing').style.setProperty('--score', score);
    $('#scoreValue').textContent = `${score}%`;
    $('#taskCounter').textContent = `${done}/${all.length}`;
    $('#scoreLabel').textContent =
      score === 100 ? 'Prêt à partir' :
      score >= 70 ? 'Presque prêt' :
      score >= 35 ? 'En bonne voie' :
      'À préparer';
    $('#scoreDetail').textContent =
      score === 100 ? 'Toutes les vérifications sont cochées.' : 'Coche les éléments au fur et à mesure.';
  }

  function renderWeather(w) {
    if (!w?.daily?.time?.length) {
      $('#weatherContent').innerHTML =
        '<p class="weather-empty">Prévisions disponibles environ 15 jours avant le départ.</p>';
      return;
    }

    const hi = w.daily.temperature_2m_max;
    const lo = w.daily.temperature_2m_min;
    const rain = w.daily.precipitation_probability_max.map((v) => v ?? 0);
    const avgHi = Math.round(hi.reduce((x, y) => x + y, 0) / hi.length);
    const avgLo = Math.round(lo.reduce((x, y) => x + y, 0) / lo.length);
    const maxRain = Math.max(...rain);

    const cards = w.daily.time.slice(0, 4).map((d, i) => `
      <div class="weather-day">
        <span>${new Intl.DateTimeFormat('fr-BE', { weekday:'short' }).format(new Date(`${d}T12:00:00`))}</span>
        <strong>${Math.round(lo[i])}° / ${Math.round(hi[i])}°</strong>
      </div>
    `).join('');

    $('#weatherContent').innerHTML = `
      <div class="weather-summary">
        <div>
          <div class="weather-temp">${avgLo}° → ${avgHi}°</div>
          <p>Risque de pluie max ${Math.round(maxRain)}%</p>
        </div>
        <span class="weather-icon" aria-hidden="true">${maxRain >= 50 ? '🌧️' : avgHi >= 24 ? '☀️' : '🌤️'}</span>
      </div>
      <div class="weather-days">${cards}</div>
    `;
  }

  function renderPacking(duration, w, code) {
    const list = [
      'Passeport / carte d’identité',
      'Téléphone + chargeur',
      'Médicaments personnels',
      'Documents hors ligne',
      'Sous-vêtements',
      'Tenues quotidiennes',
      'Trousse de toilette',
      'Batterie externe'
    ];

    if (duration >= 5) list.push('Sac pour le linge');
    if (sockets[code] && !['C / E', 'C / F'].includes(sockets[code])) {
      list.push(`Adaptateur ${sockets[code]}`);
    }

    if (w?.daily?.temperature_2m_max?.length) {
      const max = Math.max(...w.daily.temperature_2m_max);
      const min = Math.min(...w.daily.temperature_2m_min);
      const rain = Math.max(...w.daily.precipitation_probability_max.map((v) => v ?? 0));
      if (max >= 26) list.push('Crème solaire', 'Lunettes de soleil');
      if (min <= 10) list.push('Veste chaude');
      if (rain >= 40) list.push('Imperméable / parapluie');
    } else {
      list.push('Tenue adaptée au climat');
    }

    $('#packingList').innerHTML = [...new Set(list)]
      .map((x) => `<span class="pack-item">${esc(x)}</span>`)
      .join('');
  }

  function read() {
    return {
      origin:$('#origin').value.trim(),
      destination:$('#destination').value.trim(),
      departDate:$('#departDate').value,
      returnDate:$('#returnDate').value,
      nationality:$('#nationality').value,
      passportExpiry:$('#passportExpiry').value,
      stopover:$('#stopover').value.trim()
    };
  }

  function validate(d) {
    if (!d.origin || !d.destination || !d.departDate || !d.returnDate) {
      return 'Complète le départ, la destination et les dates.';
    }
    if (new Date(d.returnDate) < new Date(d.departDate)) {
      return 'La date de retour doit être après la date de départ.';
    }
    return '';
  }

  async function generate(data, { scroll = true } = {}) {
    const validationError = validate(data);
    if (validationError) throw new Error(validationError);

    const p = await geocode(data.destination, 'destination');
    const [c, w] = await Promise.all([
      country(p.country_code),
      weather(p, data.departDate, data.returnDate)
    ]);
    const duration = days(data.departDate, data.returnDate);
    const code = c?.cca2 || p.country_code || '';

    $('#tripTitle').textContent = `${data.origin} → ${p.name}`;
    $('#tripMeta').textContent =
      `${formatDate(data.departDate)} → ${formatDate(data.returnDate)} · ${duration} jour${duration > 1 ? 's' : ''}` +
      `${data.stopover ? ` · escale : ${data.stopover}` : ''}`;

    $('#countryFlag').textContent = flag(code);
    $('#countryName').textContent = c?.name?.common || p.country || 'Destination';
    $('#destinationResolved').textContent = placeLabel(p);

    $('#quickFacts').innerHTML = [
      ['Devise', currency(c?.currencies)],
      ['Langue', lang(c?.languages)],
      ['Téléphone', phone(c?.idd)],
      ['Conduite', c?.car?.side === 'left' ? 'À gauche' : c?.car?.side === 'right' ? 'À droite' : '—']
    ].map(([a, b]) => `
      <div class="fact">
        <span>${esc(a)}</span>
        <strong>${esc(b)}</strong>
      </div>
    `).join('');

    $('#notesGrid').innerHTML = [
      ['Fuseau horaire', p.timezone || c?.timezones?.[0] || '—'],
      ['Prises', sockets[code] || 'À vérifier'],
      ['Urgences', emergency[code] || 'À vérifier localement'],
      ['Capitale', c?.capital?.[0] || '—']
    ].map(([a, b]) => `
      <div class="note">
        <span>${esc(a)}</span>
        <strong>${esc(b)}</strong>
      </div>
    `).join('');

    renderWeather(w);
    renderPacking(duration, w, code);
    tasks = makeTasks(data, c, p, code);
    tripKey = `tripcheck:${data.origin}|${p.name}|${data.departDate}|${data.returnDate}`.toLowerCase();
    renderTasks();

    results.hidden = false;

    const q = new URLSearchParams();
    Object.entries(data).forEach(([k, v]) => v && q.set(k, v));
    history.replaceState(null, '', `${location.pathname}?${q}`);
    if (scroll) results.scrollIntoView({ behavior:'smooth' });
  }

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    errorBox.hidden = true;

    const btn = $('#submitBtn');
    btn.disabled = true;
    btn.firstElementChild.textContent = 'Analyse du voyage…';

    try {
      await generate(read());
    } catch (err) {
      errorBox.textContent = err.message || 'Impossible de générer TripCheck.';
      errorBox.hidden = false;
    } finally {
      btn.disabled = false;
      btn.firstElementChild.textContent = 'Vérifier mon voyage';
    }
  });

  checklist.addEventListener('change', (ev) => {
    const input = ev.target.closest('input[data-task]');
    if (!input) return;

    const saved = JSON.parse(localStorage.getItem(tripKey) || '{}');
    saved[input.dataset.task] = input.checked;
    localStorage.setItem(tripKey, JSON.stringify(saved));
    input.closest('.check-item').classList.toggle('done', input.checked);
    updateScore();
  });

  $('#printBtn').addEventListener('click', () => window.print());

  $('#shareBtn').addEventListener('click', async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title:'TripCheck',
          text:$('#tripTitle').textContent,
          url:location.href
        });
      } else {
        await navigator.clipboard.writeText(location.href);
        $('#shareBtn').textContent = 'Lien copié ✓';
        setTimeout(() => $('#shareBtn').textContent = 'Partager', 1600);
      }
    } catch {}
  });

  const q = new URLSearchParams(location.search);
  ['origin', 'destination', 'departDate', 'returnDate', 'nationality', 'passportExpiry', 'stopover']
    .forEach((k) => {
      const value = q.get(k);
      const el = document.getElementById(k);
      if (value && el) el.value = value;
    });

  if (q.get('destination')) generate(read(), { scroll:false }).catch(() => {});
})();
