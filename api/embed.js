module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { type, tmdb_id, imdb_id, season, episode, ds_lang, autoplay } = req.query;
  const lang = ds_lang || 'ar';
  const auto = autoplay !== undefined ? autoplay : '1';

  let url = 'https://vidsrc-embed.ru/embed/';

  if (type === 'movie') {
    url += 'movie?';
    url += tmdb_id ? `tmdb=${tmdb_id}` : `imdb=${imdb_id}`;
    url += `&ds_lang=${lang}`;
    url += `&autoplay=${auto}`;
  } else if (type === 'tv') {
    url += 'tv?';
    url += tmdb_id ? `tmdb=${tmdb_id}` : `imdb=${imdb_id}`;
    url += `&ds_lang=${lang}`;
  } else if (type === 'episode') {
    url += 'tv?';
    url += tmdb_id ? `tmdb=${tmdb_id}` : `imdb=${imdb_id}`;
    url += `&season=${season}&episode=${episode}`;
    url += `&ds_lang=${lang}`;
    url += `&autoplay=${auto}`;
    url += '&autonext=1';
  } else {
    return res.status(400).json({ error: 'type must be movie, tv, or episode' });
  }

  res.status(200).json({ embed_url: url });
};
