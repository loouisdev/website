// GET /api/instagram  ->  follower counts and the last 6 posts
//
// Vercel Serverless Function. The Instagram token stays on the server,
// so it never appears in the HTML page.
//
// Settings: Vercel project > Settings > Environment Variables
//   IG_TOKEN       required, the Instagram access token
//   IG_USER_ID     optional, default "me"
//   GRAPH_VERSION  optional, default "v21.0"

const DEFAULT_POSTS = 6;
const MAX_POSTS = 50;

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');

  const token = process.env.IG_TOKEN;
  if (!token) {
    return res.status(500).json({ error: 'IG_TOKEN is not set' });
  }

  // ?limit=24 asks for more posts (the /posts page uses this).
  const asked = Number(req.query && req.query.limit);
  const count = Number.isFinite(asked) && asked > 0 ? Math.min(Math.floor(asked), MAX_POSTS) : DEFAULT_POSTS;

  const version = process.env.GRAPH_VERSION || 'v21.0';
  const user = process.env.IG_USER_ID || 'me';
  const base = 'https://graph.instagram.com/' + version;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const origin = 'https://' + host;

  try {
    const [profileRes, mediaRes] = await Promise.all([
      fetch(base + '/' + user + '?fields=id,username,followers_count,follows_count,media_count&access_token=' + token),
      fetch(
        base +
          '/' +
          user +
          '/media?fields=caption,media_type,permalink,thumbnail_url,media_url,timestamp,like_count,comments_count&limit=' +
          count +
          '&access_token=' +
          token
      ),
    ]);

    const profile = await profileRes.json();
    if (!profileRes.ok) {
      return res.status(502).json({ error: profile });
    }

    const media = await mediaRes.json();
    const items = mediaRes.ok && Array.isArray(media.data) ? media.data : [];
    const posts = items.map((item) => ({
      title: firstLine(item.caption),
      type: item.media_type,
      timestamp: item.timestamp,
      likes: item.like_count,
      comments: item.comments_count,
      permalink: item.permalink,
      thumbnail: item.thumbnail_url || item.media_url
        ? origin + '/api/thumb?u=' + encodeURIComponent(item.thumbnail_url || item.media_url)
        : null,
    }));

    return res.status(200).json({
      posts_count: profile.media_count,
      followers_count: profile.followers_count,
      follows_count: profile.follows_count,
      posts,
      latest: posts[0] || null,
    });
  } catch (error) {
    return res.status(500).json({ error: String(error) });
  }
};

// Keep only the first line of the caption, and stop at 90 characters.
function firstLine(caption) {
  if (!caption) return null;
  const line = caption.split('\n')[0].trim();
  if (!line) return null;
  return line.length > 90 ? line.slice(0, 87).trimEnd() + '...' : line;
}
