(() => {
  'use strict';
  const API = '/api/ideas';
  const list = document.getElementById('ideaList');
  const form = document.getElementById('ideaForm');
  const message = document.getElementById('ideaMessage');
  const search = document.getElementById('ideaSearch');
  const sort = document.getElementById('ideaSort');
  const total = document.getElementById('ideaTotal');
  const votes = document.getElementById('ideaVotes');
  const count = document.getElementById('ideaVisibleCount');
  const submit = document.getElementById('ideaSubmit');
  const filters = [...document.querySelectorAll('[data-idea-filter]')];
  const labels = {feature:'Fonctionnalité',tool:'Nouvel outil',design:'Design',bug:'Correction',other:'Autre'};
  const statuses = {review:'À étudier',planned:'Prévue',in_progress:'En développement',completed:'Terminée'};
  let ideas = [], filter = 'all', loading = false;

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  function notice(text, kind) {
    message.textContent = text || '';
    message.className = 'idea-message' + (kind ? ' is-' + kind : '');
  }
  function visible() {
    const q = search.value.trim().toLocaleLowerCase('fr-BE');
    return ideas.filter(item => (filter === 'all' || item.category === filter) &&
      (!q || (item.title + ' ' + item.description + ' ' + (labels[item.category] || '')).toLocaleLowerCase('fr-BE').includes(q)));
  }
  function render() {
    const items = visible();
    count.textContent = items.length + (items.length > 1 ? ' idées affichées' : ' idée affichée');
    if (loading) {
      list.innerHTML = '<div class="idea-empty"><span class="idea-loader" aria-hidden="true"></span><p>Chargement des idées…</p></div>';
      return;
    }
    if (!items.length) {
      list.innerHTML = '<div class="idea-empty"><strong>Aucune idée pour le moment</strong><p>Essaie une autre recherche ou propose la première idée.</p></div>';
      return;
    }
    list.innerHTML = items.map(item => {
      const voted = Boolean(item.has_voted);
      const status = statuses[item.status] || 'À étudier';
      return '<article class="idea-card" role="listitem">' +
        '<div class="idea-card-top"><span class="idea-category">' + escapeHtml(labels[item.category] || 'Autre') + '</span>' +
        '<span class="idea-status status-' + escapeHtml(item.status) + '">' + escapeHtml(status) + '</span></div>' +
        '<h3>' + escapeHtml(item.title) + '</h3><p class="idea-card-description">' + escapeHtml(item.description).replace(/\n/g,'<br>') + '</p>' +
        '<div class="idea-card-bottom"><span class="idea-date">' + escapeHtml(new Intl.DateTimeFormat('fr-BE',{day:'numeric',month:'short',year:'numeric'}).format(new Date(item.created_at))) + '</span>' +
        '<button class="idea-vote' + (voted ? ' is-voted' : '') + '" type="button" data-vote="' + escapeHtml(item.id) + '"' +
        (voted ? ' disabled aria-label="Tu as déjà voté"' : ' aria-label="Voter pour ' + escapeHtml(item.title) + '"') + '><span aria-hidden="true">↑</span> ' +
        (voted ? 'Voté' : 'Voter') + ' <strong>' + Number(item.vote_count || 0) + '</strong></button></div></article>';
    }).join('');
  }
  async function load() {
    loading = true; render();
    try {
      const response = await fetch(API + '?sort=' + encodeURIComponent(sort.value), {
        cache:'no-store', credentials:'same-origin', headers:{Accept:'application/json'}
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Impossible de charger les idées.');
      ideas = Array.isArray(data.ideas) ? data.ideas : [];
      total.textContent = Number(data.stats?.total || 0).toLocaleString('fr-BE');
      votes.textContent = Number(data.stats?.votes || 0).toLocaleString('fr-BE');
      notice('', '');
    } catch (error) {
      ideas = [];
      notice(error.message || 'Impossible de joindre le serveur.', 'error');
    } finally {
      loading = false; render();
    }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const data = new FormData(form);
    submit.disabled = true; submit.textContent = 'Publication…'; notice('', '');
    try {
      const response = await fetch(API, {
        method:'POST', credentials:'same-origin', cache:'no-store',
        headers:{'Content-Type':'application/json',Accept:'application/json'},
        body:JSON.stringify({action:'submit',title:String(data.get('title')||'').trim(),
          description:String(data.get('description')||'').trim(),category:String(data.get('category')||'other'),
          website:String(data.get('website')||'')})
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'La proposition n’a pas pu être publiée.');
      form.reset();
      document.getElementById('ideaDescriptionCount').textContent = '0 / 1 200';
      notice('Ton idée a été publiée. Merci pour ta contribution !', 'success');
      await load();
    } catch (error) { notice(error.message || 'Une erreur est survenue.', 'error'); }
    finally { submit.disabled = false; submit.textContent = 'Publier mon idée'; }
  });

  list.addEventListener('click', async event => {
    const button = event.target.closest('[data-vote]');
    if (!button || button.disabled) return;
    button.disabled = true;
    try {
      const response = await fetch(API, {
        method:'POST', credentials:'same-origin', cache:'no-store',
        headers:{'Content-Type':'application/json',Accept:'application/json'},
        body:JSON.stringify({action:'vote',ideaId:button.dataset.vote})
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Le vote a échoué.');
      notice(result.alreadyVoted ? 'Tu as déjà voté pour cette idée.' : 'Vote enregistré.', result.alreadyVoted ? '' : 'success');
      await load();
    } catch (error) { notice(error.message || 'Le vote a échoué.', 'error'); button.disabled = false; }
  });

  filters.forEach(button => button.addEventListener('click', () => {
    filter = button.dataset.ideaFilter;
    filters.forEach(item => {
      const selected = item === button;
      item.classList.toggle('is-active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    render();
  }));
  search.addEventListener('input', render);
  sort.addEventListener('change', load);
  document.getElementById('ideaDescription').addEventListener('input', event => {
    document.getElementById('ideaDescriptionCount').textContent = Array.from(event.target.value).length + ' / 1 200';
  });
  load();
})();