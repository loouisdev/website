(() => {
  'use strict';

  const checklist = document.querySelector('#checklist');
  if (!checklist) return;

  const style = document.createElement('style');
  style.textContent = `
    .suite-link{display:inline-flex;align-items:center;gap:5px;margin-top:7px;color:#068266;text-decoration:none;font-size:.76rem;font-weight:800}
    .suite-link:hover{text-decoration:underline;color:#046B55}
    .check-item .suite-link{position:relative;z-index:2}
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
    baggage: () => ({ label:'Préparer avec PackCheck →', href:`/packcheck/?${qs()}` })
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
        <strong>Préparer mes vêtements avec PackCheck</strong>
        <p>Utilise la destination et les dates pour préparer une valise adaptée.</p>
        <a class="suite-link" href="/packcheck/" target="_blank" rel="noopener noreferrer">Ouvrir PackCheck →</a>
      </span>
      <span class="priority normal">À FAIRE</span>
    `;
    label.querySelector('.suite-link')?.addEventListener('click', (event) => event.stopPropagation());
    baggage.insertAdjacentElement('afterend', label);

    const input = label.querySelector('input');
    input?.dispatchEvent(new Event('change', { bubbles:true }));
  }


  let running = false;
  function enhance() {
    if (running || !checklist.children.length) return;
    running = true;
    addClothesTask();
    addToolLinks();
    running = false;
  }

  const observer = new MutationObserver(() => queueMicrotask(enhance));
  observer.observe(checklist, { childList:true, subtree:true });
  enhance();
})();
