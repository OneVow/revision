(function () {
  const data = window.REVISION_DATA || { questions: [], practice: [] };
  const stateKey = 'revision_mediterranee_v2';
  const config = window.SUPABASE_CONFIG || {};
  const supabaseUrl = String(config.url || '').replace(/\/+$/, '');
  const publishableKey = String(config.publishableKey || '');
  const supabaseConfigured = Boolean(supabaseUrl && publishableKey);
  let state = JSON.parse(localStorage.getItem(stateKey) || '{}');
  let adminToken = null;
  let adminUsername = '';
  let statusFilter = 'all';
  let view = 'annales';

  const cards = document.getElementById('cards');
  const search = document.getElementById('search');
  const year = document.getElementById('year');
  const tag = document.getElementById('tag');
  const empty = document.getElementById('empty');
  const adminPanel = document.getElementById('adminPanel');
  const adminStatus = document.getElementById('adminStatus');
  const adminLogin = document.getElementById('adminLogin');
  const questionForm = document.getElementById('questionForm');
  const adminLogout = document.getElementById('adminLogout');
  const adminToggle = document.getElementById('adminToggle');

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

  function setAdminStatus(message, isError = false) {
    adminStatus.textContent = message;
    adminStatus.classList.toggle('is-error', isError);
  }

  async function supabaseRequest(path) {
    const headers = {
      apikey: publishableKey,
      Authorization: `Bearer ${publishableKey}`
    };
    const response = await fetch(`${supabaseUrl}/${path}`, { headers });
    const responseText = await response.text();
    let result = null;
    if (responseText) {
      try {
        result = JSON.parse(responseText);
      } catch {
        result = responseText;
      }
    }
    if (!response.ok) {
      const message = result && (result.message || result.msg || result.error_description || result.error);
      throw new Error(message || `Erreur Supabase (${response.status}).`);
    }
    return result;
  }

  function isAdmin() {
    return Boolean(adminToken);
  }

  function updateAdminPanel() {
    const signedInAsAdmin = isAdmin();
    adminLogin.hidden = signedInAsAdmin;
    questionForm.hidden = !signedInAsAdmin;
    adminLogout.hidden = !signedInAsAdmin;
    if (!supabaseConfigured) {
      setAdminStatus('Configurez l’URL et la clé publique dans supabase-config.js pour activer cette fonction.', true);
    } else if (signedInAsAdmin) {
      setAdminStatus(`Connecté en tant que ${adminUsername}.`);
    }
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
    const visible = getVisibleItems();
    cards.innerHTML = visible.map(cardTemplate).join('');
    empty.hidden = visible.length !== 0;
    document.getElementById('listTitle').textContent = view === 'annales' ? 'Toutes les annales' : 'Exercices d’entraînement';
    updateStats();
  }

  function updateStats() {
    const known = data.questions.filter(item => state[item.id] === 'known').length;
    const review = data.questions.filter(item => state[item.id] === 'review').length;
    const total = data.questions.length;
    const percent = total ? Math.round((known / total) * 100) : 0;
    document.getElementById('countAll').textContent = total;
    document.getElementById('countReview').textContent = review;
    document.getElementById('countKnown').textContent = known;
    document.getElementById('countPractice').textContent = data.practice.length;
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

  adminToggle.addEventListener('click', () => {
    adminPanel.hidden = !adminPanel.hidden;
    adminToggle.setAttribute('aria-expanded', String(!adminPanel.hidden));
    if (!adminPanel.hidden) adminPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  adminLogin.addEventListener('submit', async event => {
    event.preventDefault();
    if (!supabaseConfigured) {
      updateAdminPanel();
      return;
    }
    const formData = new FormData(adminLogin);
    const submitButton = adminLogin.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    setAdminStatus('Connexion en cours…');
    try {
      const payload = await adminApiRequest({
        action: 'login',
        username: String(formData.get('username') || '').trim(),
        password: String(formData.get('password') || '')
      });
      adminToken = payload.token;
      adminUsername = String(formData.get('username') || '').trim();
      adminLogin.reset();
      updateAdminPanel();
      setAdminStatus(`Connecté en tant que ${adminUsername}.`);
    } catch (error) {
      setAdminStatus(`Connexion impossible : ${error.message}`, true);
    } finally {
      submitButton.disabled = false;
    }
  });

  adminLogout.addEventListener('click', () => {
    adminToken = null;
    adminUsername = '';
    updateAdminPanel();
    setAdminStatus('Vous êtes déconnecté.');
  });

  questionForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (!isAdmin()) {
      setAdminStatus('Connectez-vous avec le compte administrateur pour ajouter une question.', true);
      return;
    }
    const submitButton = questionForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    setAdminStatus('Enregistrement de la question…');
    try {
      const formData = new FormData(questionForm);
      const payload = await adminApiRequest({
        action: 'add-question',
        question: {
          year: String(formData.get('year')).trim(),
          tag: String(formData.get('tag')).trim(),
          question: String(formData.get('question')).trim(),
          answer: String(formData.get('answer')).trim(),
          visual: String(formData.get('visual') || '').trim()
        }
      }, adminToken);
      if (!payload.question || !payload.question.id) throw new Error('Supabase n’a pas confirmé l’enregistrement.');
      data.questions.push(payload.question);
      refreshFilters();
      questionForm.reset();
      render();
      setAdminStatus('Question ajoutée et publiée pour tous les visiteurs.');
    } catch (error) {
      if (error.status === 401) {
        adminToken = null;
        adminUsername = '';
        updateAdminPanel();
      }
      setAdminStatus(`Ajout impossible : ${error.message}`, true);
    } finally {
      submitButton.disabled = false;
    }
  });

  async function loadCustomQuestions() {
    if (!supabaseConfigured) return;
    try {
      const rows = await supabaseRequest('rest/v1/custom_questions?select=id,year,tag,question,answer,visual&order=created_at.desc');
      if (!Array.isArray(rows)) throw new Error('Réponse Supabase inattendue.');
      data.questions.push(...rows);
      refreshFilters();
      render();
      if (!adminToken) setAdminStatus(`${rows.length} question${rows.length === 1 ? '' : 's'} ajoutée${rows.length === 1 ? '' : 's'} chargée${rows.length === 1 ? '' : 's'}.`);
    } catch (error) {
      setAdminStatus(`Chargement des questions ajoutées impossible : ${error.message}`, true);
    }
  }

  async function adminApiRequest(body, token) {
    const headers = {
      apikey: publishableKey,
      Authorization: `Bearer ${token || publishableKey}`,
      'Content-Type': 'application/json'
    };
    const response = await fetch(`${supabaseUrl}/functions/v1/admin-api`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    });
    const responseText = await response.text();
    let result = null;
    if (responseText) {
      try {
        result = JSON.parse(responseText);
      } catch {
        result = responseText;
      }
    }
    if (!response.ok) {
      const message = result && (result.error || result.message);
      const error = new Error(message || `Erreur Supabase (${response.status}).`);
      error.status = response.status;
      throw error;
    }
    return result;
  }

  updateAdminPanel();
  render();
  loadCustomQuestions();
})();
