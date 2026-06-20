const { supabase } = require('../lib/supabase');

function buildMovieEmbedUrl(tmdbId) {
  return `https://vidsrc-embed.ru/embed/movie?tmdb=${tmdbId}&ds_lang=ar`;
}

function buildTvEmbedUrl(tmdbId) {
  return `https://vidsrc-embed.ru/embed/tv?tmdb=${tmdbId}&ds_lang=ar`;
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const { type, page } = req.query;
    const pageNum = parseInt(page) || 1;

    if (req.method === 'GET') {
      let data;
      if (type === 'movies') {
        data = await fetchJson(`https://vidsrc-embed.ru/movies/latest/page-${pageNum}.json`);
      } else if (type === 'tvshows') {
        data = await fetchJson(`https://vidsrc-embed.ru/tvshows/latest/page-${pageNum}.json`);
      } else if (type === 'episodes') {
        data = await fetchJson(`https://vidsrc-embed.ru/episodes/latest/page-${pageNum}.json`);
      } else {
        return res.status(400).json({ error: 'type must be movies, tvshows, or episodes' });
      }
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const { action, items, scrape_type } = req.body;

      if (action === 'add-movies' && Array.isArray(items)) {
        const { data: existing } = await supabase.from('movies').select('tmdb_id');
        const existingIds = new Set(existing.map(m => String(m.tmdb_id)));
        let added = 0;

        for (const item of items) {
          const tmdbId = item.tmdb_id || item.id;
          if (existingIds.has(String(tmdbId))) continue;

          const { error } = await supabase.from('movies').insert({
            title: item.title || item.name || '',
            title_ar: item.title_ar || '',
            tmdb_id: tmdbId || null,
            imdb_id: item.imdb_id || null,
            poster: item.poster || '',
            backdrop: item.backdrop || '',
            overview: item.overview || '',
            year: item.year || '',
            genre: item.genre || '',
            rating: item.rating || 0,
            embed_url: tmdbId ? buildMovieEmbedUrl(tmdbId) : ''
          });

          if (!error) {
            existingIds.add(String(tmdbId));
            added++;
          }
        }

        return res.status(200).json({ success: true, added });
      }

      if (action === 'add-series' && Array.isArray(items)) {
        const { data: existing } = await supabase.from('series').select('tmdb_id');
        const existingIds = new Set(existing.map(s => String(s.tmdb_id)));
        let added = 0;

        for (const item of items) {
          const tmdbId = item.tmdb_id || item.id;
          if (existingIds.has(String(tmdbId))) continue;

          const { error } = await supabase.from('series').insert({
            title: item.title || item.name || '',
            title_ar: item.title_ar || '',
            tmdb_id: tmdbId || null,
            imdb_id: item.imdb_id || null,
            poster: item.poster || '',
            backdrop: item.backdrop || '',
            overview: item.overview || '',
            year: item.year || '',
            genre: item.genre || '',
            rating: item.rating || 0,
            total_seasons: item.total_seasons || 0,
            total_episodes: item.total_episodes || 0,
            embed_url: tmdbId ? buildTvEmbedUrl(tmdbId) : ''
          });

          if (!error) {
            existingIds.add(String(tmdbId));
            added++;
          }
        }

        return res.status(200).json({ success: true, added });
      }

      return res.status(400).json({ error: 'Invalid action or items' });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
