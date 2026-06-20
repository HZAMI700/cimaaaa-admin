const { supabase } = require('../lib/supabase');

function buildTvEmbedUrl(tmdbId) {
  return `https://vidsrc-embed.ru/embed/tv?tmdb=${tmdbId}&ds_lang=ar`;
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('series')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const { title, title_ar, tmdb_id, imdb_id, poster, backdrop, overview, year, genre, rating, total_seasons, total_episodes } = req.body;

      if (!tmdb_id && !imdb_id) {
        return res.status(400).json({ error: 'tmdb_id or imdb_id is required' });
      }

      const show = {
        title: title || '',
        title_ar: title_ar || '',
        tmdb_id: tmdb_id || null,
        imdb_id: imdb_id || null,
        poster: poster || '',
        backdrop: backdrop || '',
        overview: overview || '',
        year: year || '',
        genre: genre || '',
        rating: rating || 0,
        total_seasons: total_seasons || 0,
        total_episodes: total_episodes || 0,
        embed_url: tmdb_id ? buildTvEmbedUrl(tmdb_id) : `https://vidsrc-embed.ru/embed/tv?imdb=${imdb_id}&ds_lang=ar`
      };

      const { data, error } = await supabase.from('series').insert(show).select().single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    if (req.method === 'DELETE') {
      const id = req.query.id;
      if (!id) return res.status(400).json({ error: 'id required' });

      const { error } = await supabase.from('series').delete().eq('id', id);
      if (error) throw error;
      return res.status(200).json({ success: true });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
