// Writes data/instagram.json from the Instagram API.
//
// Runs in GitHub Actions every hour, and by hand with `node scripts/update-instagram.js`.
// Settings:
//   IG_TOKEN      required, the Instagram access token (repo secret)
//   IG_USER_ID    optional, default "me"
//   GRAPH_VERSION optional, default "v21.0"
//   POST_LIMIT    optional, default 12 (max 50)
//   IG_API_BASE   optional, only for tests: another API address

const fs = require('node:fs/promises');
const path = require('node:path');

const token = process.env.IG_TOKEN;
const user = process.env.IG_USER_ID || 'me';
const version = process.env.GRAPH_VERSION || 'v21.0';
const base = process.env.IG_API_BASE || 'https://graph.instagram.com/' + version;
const limit = Math.min(Math.max(Number(process.env.POST_LIMIT) || 12, 1), 50);
const outFile = path.join(__dirname, '..', 'data', 'instagram.json');

async function getJson(url) {
  const res = await fetch(url);
  const body = await res.json();
  if (!res.ok) throw new Error(res.status + ' ' + JSON.stringify(body));
  return body;
}

function firstLine(caption) {
  if (!caption) return null;
  const line = caption.split('\n')[0].trim();
  if (!line) return null;
  return line.length > 90 ? line.slice(0, 87).trimEnd() + '...' : line;
}

async function main() {
  if (!token) {
    console.error('IG_TOKEN is not set. Add it to the repository secrets.');
    process.exit(1);
  }

  const profile = await getJson(
    base + '/' + user + '?fields=id,username,followers_count,follows_count,media_count&access_token=' + token
  );
  const media = await getJson(
    base +
      '/' +
      user +
      '/media?fields=caption,media_type,permalink,thumbnail_url,media_url,timestamp,like_count,comments_count&limit=' +
      limit +
      '&access_token=' +
      token
  );

  const items = Array.isArray(media.data) ? media.data : [];
  const posts = items.map((item) => ({
    title: firstLine(item.caption),
    type: item.media_type,
    timestamp: item.timestamp,
    likes: item.like_count,
    comments: item.comments_count,
    permalink: item.permalink,
    thumbnail: item.thumbnail_url || item.media_url || null,
  }));

  const data = {
    updated_at: new Date().toISOString(),
    posts_count: profile.media_count,
    followers_count: profile.followers_count,
    follows_count: profile.follows_count,
    posts,
    latest: posts[0] || null,
  };

  await fs.mkdir(path.dirname(outFile), { recursive: true });
  await fs.writeFile(outFile, JSON.stringify(data, null, 2) + '\n');
  console.log('Wrote ' + outFile + ' with ' + posts.length + ' post(s).');
}

main().catch((error) => {
  console.error('Could not update the Instagram data: ' + error.message);
  process.exit(1);
});
