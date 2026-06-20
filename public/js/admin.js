let movies = [];
let series = [];
let scrapedItems = [];
let currentScrapeType = 'movies';
let currentViewerTmdbId = null;
let currentViewerImdbId = null;

// --- Tab switching ---
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
  });
});

// --- Toast ---
function showToast(msg, isError = false) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = 'toast' + (isError ? ' error' : '');
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// --- Modal ---
function showModal(id) {
  document.getElementById(id).style.display = 'flex';
}

function hideModal(id) {
  document.getElementById(id).style.display = 'none';
}

// --- API helpers ---
async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  return res.json();
}

// --- Load data ---
async function loadMovies() {
  movies = await api('/api/movies');
  renderMovies(movies);
}

async function loadSeries() {
  series = await api('/api/series');
  renderSeries(series);
}

// --- Render movies ---
function renderMovies(list) {
  const grid = document.getElementById('movies-grid');
  if (!list.length) {
    grid.innerHTML = '<p style="color:var(--text-secondary);grid-column:1/-1;text-align:center;padding:40px">No movies added yet. Click "+ Add Movie" or go to Scrape tab.</p>';
    return;
  }
  grid.innerHTML = list.map(m => `
    <div class="card">
      <div class="card-poster">
        ${m.poster ? `<img src="${m.poster}" alt="${m.title}" onerror="this.parentElement.innerHTML='🎬'">` : '🎬'}
      </div>
      <div class="card-info">
        <div class="card-title" title="${m.title}">${m.title_ar || m.title}</div>
        <div class="card-meta">
          <span>${m.year || 'N/A'}</span>
          <span class="card-rating">★ ${m.rating || '-'}</span>
        </div>
        <div class="card-actions">
          <button class="btn btn-primary" onclick="previewMovie('${m.tmdb_id || ''}','${m.imdb_id || ''}')">Play</button>
          <button class="btn btn-danger" onclick="deleteMovie('${m.id}')">Delete</button>
        </div>
      </div>
    </div>
  `).join('');
}

// --- Render series ---
function renderSeries(list) {
  const grid = document.getElementById('series-grid');
  if (!list.length) {
    grid.innerHTML = '<p style="color:var(--text-secondary);grid-column:1/-1;text-align:center;padding:40px">No series added yet. Click "+ Add Series" or go to Scrape tab.</p>';
    return;
  }
  grid.innerHTML = list.map(s => `
    <div class="card">
      <div class="card-poster">
        ${s.poster ? `<img src="${s.poster}" alt="${s.title}" onerror="this.parentElement.innerHTML='📺'">` : '📺'}
      </div>
      <div class="card-info">
        <div class="card-title" title="${s.title}">${s.title_ar || s.title}</div>
        <div class="card-meta">
          <span>${s.year || 'N/A'}</span>
          <span class="card-rating">★ ${s.rating || '-'}</span>
          <span>${s.total_seasons || '?'}S</span>
        </div>
        <div class="card-actions">
          <button class="btn btn-primary" onclick="openEpisodeViewer('${s.tmdb_id || ''}','${s.imdb_id || ''}','${(s.title_ar||s.title).replace(/'/g,"\\'")}')">Play</button>
          <button class="btn btn-danger" onclick="deleteSeries('${s.id}')">Delete</button>
        </div>
      </div>
    </div>
  `).join('');
}

// --- Filter ---
function filterMovies() {
  const q = document.getElementById('movie-search').value.toLowerCase();
  const filtered = movies.filter(m =>
    (m.title || '').toLowerCase().includes(q) ||
    (m.title_ar || '').toLowerCase().includes(q) ||
    (m.genre || '').toLowerCase().includes(q)
  );
  renderMovies(filtered);
}

function filterSeries() {
  const q = document.getElementById('series-search').value.toLowerCase();
  const filtered = series.filter(s =>
    (s.title || '').toLowerCase().includes(q) ||
    (s.title_ar || '').toLowerCase().includes(q) ||
    (s.genre || '').toLowerCase().includes(q)
  );
  renderSeries(filtered);
}

// --- Add movie ---
async function addMovie(e) {
  e.preventDefault();
  const form = e.target;
  const data = Object.fromEntries(new FormData(form));
  data.tmdb_id = data.tmdb_id || null;
  data.imdb_id = data.imdb_id || null;
  data.rating = parseFloat(data.rating) || 0;

  await api('/api/movies', { method: 'POST', body: data });
  form.reset();
  hideModal('add-movie-modal');
  showToast('Movie added successfully!');
  loadMovies();
  return false;
}

// --- Add series ---
async function addSeries(e) {
  e.preventDefault();
  const form = e.target;
  const data = Object.fromEntries(new FormData(form));
  data.tmdb_id = data.tmdb_id || null;
  data.imdb_id = data.imdb_id || null;
  data.rating = parseFloat(data.rating) || 0;
  data.total_seasons = parseInt(data.total_seasons) || 0;
  data.total_episodes = parseInt(data.total_episodes) || 0;

  await api('/api/series', { method: 'POST', body: data });
  form.reset();
  hideModal('add-series-modal');
  showToast('Series added successfully!');
  loadSeries();
  return false;
}

// --- Delete ---
async function deleteMovie(id) {
  if (!confirm('Delete this movie?')) return;
  await api(`/api/movies?id=${id}`, { method: 'DELETE' });
  showToast('Movie deleted');
  loadMovies();
}

async function deleteSeries(id) {
  if (!confirm('Delete this series?')) return;
  await api(`/api/series?id=${id}`, { method: 'DELETE' });
  showToast('Series deleted');
  loadSeries();
}

// --- Preview movie ---
function previewMovie(tmdbId, imdbId) {
  let url;
  if (tmdbId) {
    url = `https://vidsrc-embed.ru/embed/movie?tmdb=${tmdbId}&ds_lang=ar`;
  } else if (imdbId) {
    url = `https://vidsrc-embed.ru/embed/movie?imdb=${imdbId}&ds_lang=ar`;
  } else {
    showToast('No TMDB/IMDB ID available', true);
    return;
  }
  window.open(url, '_blank');
}

// --- Episode viewer ---
function openEpisodeViewer(tmdbId, imdbId, title) {
  currentViewerTmdbId = tmdbId || null;
  currentViewerImdbId = imdbId || null;
  document.getElementById('episode-viewer-title').textContent = title || 'Episode Viewer';
  document.getElementById('viewer-season').value = 1;
  document.getElementById('viewer-episode').value = 1;
  updateEpisodeEmbed();
  showModal('episode-viewer-modal');
}

function updateEpisodeEmbed() {
  const season = document.getElementById('viewer-season').value;
  const episode = document.getElementById('viewer-episode').value;
  let url;
  if (currentViewerTmdbId) {
    url = `https://vidsrc-embed.ru/embed/tv?tmdb=${currentViewerTmdbId}&season=${season}&episode=${episode}&ds_lang=ar`;
  } else if (currentViewerImdbId) {
    url = `https://vidsrc-embed.ru/embed/tv?imdb=${currentViewerImdbId}&season=${season}&episode=${episode}&ds_lang=ar`;
  }
  document.getElementById('viewer-iframe').src = url || '';
}

function closeEpisodeViewer() {
  document.getElementById('viewer-iframe').src = '';
  hideModal('episode-viewer-modal');
}

// --- Scrape ---
function switchScrapeType(type) {
  currentScrapeType = type;
  scrapedItems = [];
  document.querySelectorAll('[data-scrape]').forEach(b => {
    b.classList.toggle('active', b.dataset.scrape === type);
  });
  document.getElementById('scrape-results').innerHTML = '';
}

async function loadScrapedContent() {
  const page = document.getElementById('scrape-page').value;
  const loading = document.getElementById('scrape-loading');
  const results = document.getElementById('scrape-results');

  loading.style.display = 'block';
  results.innerHTML = '';

  try {
    const data = await api(`/api/scrape?type=${currentScrapeType}&page=${page}`);

    loading.style.display = 'none';

    let items = [];
    if (Array.isArray(data)) {
      items = data;
    } else if (data && Array.isArray(data.results)) {
      items = data.results;
    } else if (data && typeof data === 'object') {
      items = data.movies || data.tvshows || data.episodes || Object.values(data).find(v => Array.isArray(v)) || [];
    }

    scrapedItems = items;

    if (!items.length) {
      results.innerHTML = '<p style="color:var(--text-secondary);grid-column:1/-1;text-align:center;padding:40px">No content found on this page.</p>';
      return;
    }

    results.innerHTML = items.map((item, i) => {
      const tmdbId = item.tmdb_id || item.id || '';
      const title = item.title || item.name || `Item ${i + 1}`;
      const poster = item.poster || item.poster_path || '';
      const year = item.year || item.release_date || '';
      const rating = item.rating || item.vote_average || '';

      return `
        <div class="card scrape-card">
          <input type="checkbox" class="card-select" data-index="${i}" checked>
          <div class="card-poster">
            ${poster ? `<img src="${poster}" alt="${title}" onerror="this.parentElement.innerHTML='🎬'">` : '🎬'}
          </div>
          <div class="card-info">
            <div class="card-title" title="${title}">${title}</div>
            <div class="card-meta">
              <span>TMDB: ${tmdbId}</span>
              <span>${year}</span>
              ${rating ? `<span class="card-rating">★ ${rating}</span>` : ''}
            </div>
          </div>
        </div>
      `;
    }).join('');

  } catch (err) {
    loading.style.display = 'none';
    results.innerHTML = `<p style="color:#e74c3c;grid-column:1/-1;text-align:center;padding:40px">Error: ${err.message}</p>`;
  }
}

async function addSelectedScraped() {
  const checkboxes = document.querySelectorAll('.card-select:checked');
  if (!checkboxes.length) {
    showToast('No items selected', true);
    return;
  }

  const selected = [];
  checkboxes.forEach(cb => {
    const idx = parseInt(cb.dataset.index);
    if (scrapedItems[idx]) selected.push(scrapedItems[idx]);
  });

  if (!selected.length) return;

  const action = currentScrapeType === 'movies' ? 'add-movies' : 'add-series';

  const data = await api('/api/scrape', {
    method: 'POST',
    body: { action, items: selected }
  });

  showToast(`Added ${data.added} items!`);
  loadMovies();
  loadSeries();
}

// --- Embed tester ---
function generateEmbedUrl() {
  const type = document.getElementById('embed-type').value;
  const tmdb = document.getElementById('embed-tmdb').value.trim();
  const imdb = document.getElementById('embed-imdb').value.trim();
  const dsLang = document.getElementById('embed-ds-lang').value;
  const autoplay = document.getElementById('embed-autoplay').value;

  if (!tmdb && !imdb) {
    showToast('Enter TMDB ID or IMDB ID', true);
    return;
  }

  let url = 'https://vidsrc-embed.ru/embed/';

  if (type === 'movie') {
    url += 'movie?';
  } else {
    url += 'tv?';
  }

  if (tmdb) url += `tmdb=${tmdb}`;
  else url += `imdb=${imdb}`;

  if (dsLang) url += `&ds_lang=${dsLang}`;
  if (type !== 'episode' && autoplay) url += `&autoplay=${autoplay}`;

  if (type === 'episode') {
    const season = document.getElementById('embed-season').value;
    const episode = document.getElementById('embed-episode').value;
    url += `&season=${season}&episode=${episode}`;
    if (autoplay) url += `&autoplay=${autoplay}`;
    url += '&autonext=1';
  }

  document.getElementById('embed-url-text').textContent = url;
  document.getElementById('embed-iframe').src = url;
  document.getElementById('embed-output').style.display = 'block';
}

function updateEmbedFields() {
  const type = document.getElementById('embed-type').value;
  document.getElementById('episode-fields').style.display = type === 'episode' ? 'block' : 'none';
}

function copyEmbedUrl() {
  const url = document.getElementById('embed-url-text').textContent;
  navigator.clipboard.writeText(url);
  showToast('URL copied!');
}

// --- Init ---
loadMovies();
loadSeries();
