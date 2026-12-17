// GET /api/instagram  ->  post, follower and following counts
//
// Vercel Serverless Function. The Instagram token stays on the server,
// so it never appears in the HTML page.
//
// Settings: Vercel project > Settings > Environment Variables
//   IG_TOKEN       required, the Instagram access token
//   IG_USER_ID     optional, default "me"
//   GRAPH_VERSION  optional, default "v21.0"

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');

  const token = process.env.IG_TOKEN;
  if (!token) {
    return res.status(500).json({ error: 'IG_TOKEN is not set' });
  }

  const version = process.env.GRAPH_VERSION || 'v21.0';
  const user = process.env.IG_USER_ID || 'me';
  const base = 'https://graph.instagram.com/' + version;

  try {
    const profileRes = await fetch(
      base + '/' + user + '?fields=id,username,followers_count,follows_count,media_count&access_token=' + token
    );
    const profile = await profileRes.json();
    if (!profileRes.ok) {
      return res.status(502).json({ error: profile });
    }

    return res.status(200).json({
      posts_count: profile.media_count,
      followers_count: profile.followers_count,
      follows_count: profile.follows_count,
    });
  } catch (error) {
    return res.status(500).json({ error: String(error) });
  }
};
