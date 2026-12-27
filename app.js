(function () {
  const data = window.REVISION_DATA || { questions: [], practice: [] };
  const stateKey = 'revision_mediterranee_v2';
  let state = JSON.parse(localStorage.getItem(stateKey) || '{}');
  let statusFilter = 'all';
  let view = 'annales';
  const mapSeas = [
    { id: 'alboran', label: 'Mer d’Alboran' },
    { id: 'baleares', label: 'Mer des Baléares' },
    { id: 'ligure', label: 'Mer Ligure' },
    { id: 'tyrrhenienne', label: 'Mer Tyrrhénienne' },
    { id: 'adriatique', label: 'Mer Adriatique' },
    { id: 'ionienne', label: 'Mer Ionienne' },
    { id: 'egee', label: 'Mer Égée' },
    { id: 'levant', label: 'Mer du Levant' },
    { id: 'marmara', label: 'Mer de Marmara' },
    { id: 'noire', label: 'Mer Noire' }
  ];
  let shuffledSeas = [];
  let mapPlacements = {};
  let selectedSea = null;

  const cards = document.getElementById('cards');
  const search = document.getElementById('search');
  const year = document.getElementById('year');
  const tag = document.getElementById('tag');
  const empty = document.getElementById('empty');
  const studyContent = document.getElementById('studyContent');
  const mapGame = document.getElementById('mapGame');
  const seaBank = document.getElementById('seaBank');
  const mapProgress = document.getElementById('mapProgress');
  const mapFeedback = document.getElementById('mapFeedback');
  const mapTargets = [...document.querySelectorAll('.map-target')];

  function escapeHtml(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  function save() {
    localStorage.setItem(stateKey, JSON.stringify(state));
  }

  function populateSelect(select, values) {
    values.forEach(value => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      select.appendChild(option);
    });
  }

  function refreshFilters() {
    const selectedYear = year.value;
    const selectedTag = tag.value;
    year.replaceChildren(new Option('Toutes les années', ''));
    tag.replaceChildren(new Option('Tous les thèmes', ''));
    populateSelect(year, [...new Set(data.questions.map(item => item.year))]);
    populateSelect(tag, [...new Set(data.questions.map(item => item.tag))]);
    year.value = selectedYear;
    tag.value = selectedTag;
  }

  refreshFilters();

  function getVisibleItems() {
    const source = view === 'annales' ? data.questions : data.practice;
    const query = search.value.trim().toLowerCase();
    return source.filter(item => {
      const matchesSearch = !query || `${item.question} ${item.answer} ${item.tag} ${item.year}`.toLowerCase().includes(query);
      const matchesYear = view !== 'annales' || !year.value || item.year === year.value;
      const matchesTag = view !== 'annales' || !tag.value || item.tag === tag.value;
      const matchesStatus = view !== 'annales' || statusFilter === 'all' || state[item.id] === statusFilter;
      return matchesSearch && matchesYear && matchesTag && matchesStatus;
    });
  }

  function cardTemplate(item, index) {
    const status = item.id ? state[item.id] : undefined;
    const answerId = `answer-${view}-${item.id || index}`;
    const meta = view === 'annales'
      ? `<span>${escapeHtml(item.year)}</span><span class="tag">${escapeHtml(item.tag)}</span>`
      : `<span>Exercice ${index + 1}</span><span class="tag">${escapeHtml(item.tag)}</span>`;
    return `
      <article class="card ${status === 'known' ? 'known' : ''} ${status === 'review' ? 'review' : ''}" data-id="${item.id || ''}">
        <div class="card__meta">${meta}</div>
        <h3>${escapeHtml(item.question)}</h3>
        <div class="answer" id="${answerId}">
          <strong>Correction / méthode</strong>
          <p>${escapeHtml(item.answer)}</p>
          ${item.visual ? `<div class="visual">${escapeHtml(item.visual)}</div>` : ''}
        </div>
        <div class="card__actions">
          <button type="button" class="reveal" data-answer="${answerId}" aria-expanded="false">Révéler la correction</button>
          ${view === 'annales' ? `
            <button type="button" class="known-button" data-status="known" data-id="${item.id}">Je maîtrise ✓</button>
            <button type="button" class="review-button" data-status="review" data-id="${item.id}">À revoir ↻</button>
          ` : ''}
        </div>
      </article>`;
  }

  function render() {
    const isPractice = view === 'practice';
    mapGame.hidden = !isPractice;
    studyContent.hidden = false;
    if (isPractice) renderMap();
    const visible = getVisibleItems();
    cards.innerHTML = visible.map((item, index) => cardTemplate(item, isPractice ? index + 1 : index)).join('');
    empty.hidden = visible.length !== 0;
    document.getElementById('listTitle').textContent = view === 'annales' ? 'Toutes les annales' : 'Exercices d’entraînement';
    updateStats();
  }

  function renderMap() {
    const placedSeas = Object.values(mapPlacements);
    seaBank.innerHTML = shuffledSeas
      .filter(sea => !placedSeas.includes(sea.id))
      .map(sea => `<button class="sea-chip ${selectedSea === sea.id ? 'is-selected' : ''}" type="button" draggable="true" data-sea="${sea.id}" aria-pressed="${selectedSea === sea.id}">${sea.label}</button>`)
      .join('');

    mapTargets.forEach(target => {
      const seaId = mapPlacements[target.dataset.location];
      const sea = mapSeas.find(item => item.id === seaId);
      const number = target.querySelector('.map-target__number');
      const label = target.querySelector('.map-target__label');
      target.classList.toggle('is-placed', Boolean(sea));
      number.hidden = Boolean(sea);
      label.textContent = sea ? sea.label : '';
      target.setAttribute('aria-label', sea ? `${target.getAttribute('aria-label').split(',')[0]}, ${sea.label}` : `Emplacement ${number.textContent}`);
    });

    mapProgress.textContent = `${placedSeas.length} / ${mapSeas.length} mers placées`;
  }

  function shuffleMapSeas() {
    shuffledSeas = [...mapSeas];
    for (let index = shuffledSeas.length - 1; index > 0; index--) {
      const otherIndex = Math.floor(Math.random() * (index + 1));
      [shuffledSeas[index], shuffledSeas[otherIndex]] = [shuffledSeas[otherIndex], shuffledSeas[index]];
    }
  }

  function placeSea(location, seaId) {
    if (seaId !== location) {
      mapFeedback.textContent = 'Ce n’est pas le bon emplacement. Réessaie.';
      return;
    }

    mapPlacements[location] = seaId;
    selectedSea = null;
    const count = Object.keys(mapPlacements).length;
    mapFeedback.textContent = count === mapSeas.length
      ? 'Bravo ! Tu as replacé toutes les mers.'
      : `Bien placé ! ${count} sur ${mapSeas.length}. Choisis le nom suivant.`;
    renderMap();
  }

  function updateStats() {
    const known = data.questions.filter(item => state[item.id] === 'known').length;
    const review = data.questions.filter(item => state[item.id] === 'review').length;
    const total = data.questions.length;
    const percent = total ? Math.round((known / total) * 100) : 0;
    document.getElementById('countAll').textContent = total;
    document.getElementById('countReview').textContent = review;
    document.getElementById('countKnown').textContent = known;
    document.getElementById('countPractice').textContent = data.practice.length + 1;
    document.getElementById('progressValue').textContent = `${percent}%`;
    document.getElementById('progressBar').style.width = `${percent}%`;
    document.getElementById('progressLabel').textContent = `${known} carte${known > 1 ? 's' : ''} maîtrisée${known > 1 ? 's' : ''}`;
  }

  cards.addEventListener('click', event => {
    const reveal = event.target.closest('[data-answer]');
    if (reveal) {
      const answer = document.getElementById(reveal.dataset.answer);
      const isShown = answer.classList.toggle('show');
      reveal.textContent = isShown ? 'Cacher la correction' : 'Révéler la correction';
      reveal.setAttribute('aria-expanded', String(isShown));
      return;
    }
    const statusButton = event.target.closest('[data-status]');
    if (statusButton) {
      state[statusButton.dataset.id] = statusButton.dataset.status;
      save();
      render();
    }
  });

  search.addEventListener('input', render);
  year.addEventListener('change', render);
  tag.addEventListener('change', render);

  document.querySelectorAll('[data-filter]').forEach(button => {
    button.addEventListener('click', () => {
      statusFilter = button.dataset.filter;
      document.querySelectorAll('[data-filter]').forEach(item => item.classList.toggle('active', item === button));
      render();
    });
  });

  document.querySelectorAll('[data-view]').forEach(button => {
    button.addEventListener('click', () => {
      view = button.dataset.view;
      document.querySelectorAll('[data-view]').forEach(item => item.classList.toggle('active', item === button));
      render();
    });
  });

  document.querySelector('[data-start]').addEventListener('click', () => {
    document.getElementById('revision').scrollIntoView({ behavior: 'smooth' });
  });
  document.querySelector('[data-scroll-practice]').addEventListener('click', () => {
    view = 'practice';
    document.querySelectorAll('[data-view]').forEach(item => item.classList.toggle('active', item.dataset.view === 'practice'));
    render();
    document.getElementById('revision').scrollIntoView({ behavior: 'smooth' });
  });
  document.getElementById('resetProgress').addEventListener('click', () => {
    if (confirm('Réinitialiser toutes les cartes maîtrisées et à revoir ?')) {
      state = {};
      save();
      render();
    }
  });

  seaBank.addEventListener('click', event => {
    const chip = event.target.closest('[data-sea]');
    if (!chip) return;
    selectedSea = selectedSea === chip.dataset.sea ? null : chip.dataset.sea;
    mapFeedback.textContent = selectedSea
      ? 'Nom sélectionné. Touche son emplacement sur la carte.'
      : 'Sélection annulée.';
    renderMap();
  });

  seaBank.addEventListener('dragstart', event => {
    const chip = event.target.closest('[data-sea]');
    if (!chip) return;
    event.dataTransfer.setData('text/plain', chip.dataset.sea);
    event.dataTransfer.effectAllowed = 'move';
  });

  mapTargets.forEach(target => {
    target.addEventListener('click', () => {
      const location = target.dataset.location;
      if (mapPlacements[location]) {
        selectedSea = mapPlacements[location];
        delete mapPlacements[location];
        mapFeedback.textContent = 'Nom replacé dans la liste. Choisis un emplacement.';
        renderMap();
        return;
      }
      if (!selectedSea) {
        mapFeedback.textContent = 'Choisis d’abord un nom dans la liste.';
        return;
      }
      placeSea(location, selectedSea);
    });

    target.addEventListener('dragover', event => {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
    });

    target.addEventListener('drop', event => {
      event.preventDefault();
      const seaId = event.dataTransfer.getData('text/plain');
      if (seaId && shuffledSeas.some(sea => sea.id === seaId)) placeSea(target.dataset.location, seaId);
    });
  });

  document.getElementById('resetMap').addEventListener('click', () => {
    mapPlacements = {};
    selectedSea = null;
    shuffleMapSeas();
    mapFeedback.textContent = 'Nouvelle partie ! Choisis un nom, puis son emplacement.';
    renderMap();
  });

  shuffleMapSeas();
  renderMap();
  render();
})();
