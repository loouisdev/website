(() => {
  'use strict';

  const checklist = document.querySelector('#checklist');
  if (!checklist) return;

  const style = document.createElement('style');
  style.textContent = `
    .suite-link{display:inline-flex;align-items:center;gap:5px;margin-top:7px;color:#0b63f6;text-decoration:none;font-size:.76rem;font-weight:850}
    .suite-link:hover{text-decoration:underline}
    .check-item .suite-link{position:relative;z-index:2}
    .suite-city-link{display:inline-flex;margin-top:10px;padding:8px 10px;border-radius:9px;background:#eaf2ff;color:#0b63f6;text-decoration:none;font-size:.78rem;font-weight:850}
    .suite-city-link:hover{background:#dceaff}
  `;
  document.head.appendChild(style);

  const val = (id) => document.getElementById(id)?.value?.trim() || '';
  const destinationName = () => {
    const title = document.querySelector('#tripTitle')?.textContent || '';
    const parts = title.split('→');
    return (parts[1] || val('destination')).trim();
  };
  const qs = (extra = {}) => {
    const p = new URLSearchParams();
    const destination = destinationName();
    if (destination) p.set('destination', destination);
    if (val('departDate')) p.set('start', val('departDate'));
    if (val('returnDate')) p.set('end', val('returnDate'));
    Object.entries(extra).forEach(([k, v]) => v && p.set(k, v));
    return p.toString();
  };
  const currentTripKey = () => {
    const title = document.querySelector('#tripTitle')?.textContent || '';
    const [origin = val('origin'), destination = val('destination')] = title.split('→').map((x) => x.trim());
    return `tripcheck:${origin}|${destination}|${val('departDate')}|${val('returnDate')}`.toLowerCase();
  };

  const links = {
    entry: () => ({ label:'Préparer avec TravelDocs →', href:`/traveldocs/?${qs()}` }),
    baggage: () => ({ label:'Préparer avec PackCheck →', href:`/packcheck/?${qs()}` }),
    stay: () => ({ label:'Vérifier avec HotelCheck →', href:`/hotelcheck/?${qs()}` }),
    home: () => ({ label:'Préparer avec HomeCheck →', href:'/homecheck/' })
  };

  function addToolLinks() {
    Object.entries(links).forEach(([taskId, get]) => {
      const item = checklist.querySelector(`input[data-task="${taskId}"]`)?.closest('.check-item');
      if (!item || item.querySelector('.suite-link')) return;
      const data = get();
      const anchor = document.createElement('a');
      anchor.className = 'suite-link';
      anchor.href = data.href;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.textContent = data.label;
      anchor.addEventListener('click', (event) => event.stopPropagation());
      item.querySelector('.check-copy')?.appendChild(anchor);
    });
  }

  function addClothesTask() {
    if (checklist.querySelector('input[data-task="clothes"]')) return;
    const baggage = checklist.querySelector('input[data-task="baggage"]')?.closest('.check-item');
    if (!baggage) return;

    let checked = false;
    try {
      const saved = JSON.parse(localStorage.getItem(currentTripKey()) || '{}');
      checked = Boolean(saved.clothes);
    } catch {}

    const label = document.createElement('label');
    label.className = `check-item${checked ? ' done' : ''}`;
    label.dataset.suiteClothes = 'true';
    label.innerHTML = `
      <input type="checkbox" data-task="clothes" ${checked ? 'checked' : ''}>
      <span class="check-copy">
        <strong>Préparer mes vêtements avec WeatherPack</strong>
        <p>Utilise la destination, les dates et la météo disponible pour savoir quoi emporter.</p>
        <a class="suite-link" href="/weatherpack/?${qs()}" target="_blank" rel="noopener noreferrer">Ouvrir WeatherPack →</a>
      </span>
      <span class="priority normal">À FAIRE</span>
    `;
    label.querySelector('.suite-link')?.addEventListener('click', (event) => event.stopPropagation());
    baggage.insertAdjacentElement('afterend', label);

    const input = label.querySelector('input');
    input?.dispatchEvent(new Event('change', { bubbles:true }));
  }

  function addCityStarter() {
    const card = document.querySelector('.destination-card');
    if (!card || card.querySelector('.suite-city-link') || !destinationName()) return;
    const a = document.createElement('a');
    a.className = 'suite-city-link';
    a.href = `/citystarter/?${new URLSearchParams({ destination:destinationName() })}`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = 'Ouvrir dans CityStarter →';
    card.appendChild(a);
  }

  let running = false;
  function enhance() {
    if (running || !checklist.children.length) return;
    running = true;
    addClothesTask();
    addToolLinks();
    addCityStarter();
    running = false;
  }

  const observer = new MutationObserver(() => queueMicrotask(enhance));
  observer.observe(checklist, { childList:true, subtree:true });
  enhance();
})();
