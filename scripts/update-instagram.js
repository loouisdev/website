// Writes data/instagram.json from the Instagram API.
//
// Runs in GitHub Actions every hour, and by hand with `node scripts/update-instagram.js`.
// Settings:
//   IG_TOKEN      required, the Instagram access token (repo secret)
//   IG_USER_ID    optional, default "me"
//   GRAPH_VERSION optional, default "v21.0"
//   IG_API_BASE   optional, only for tests: another API address

const fs = require('node:fs/promises');
const path = require('node:path');

const token = process.env.IG_TOKEN;
const user = process.env.IG_USER_ID || 'me';
const version = process.env.GRAPH_VERSION || 'v21.0';
const base = process.env.IG_API_BASE || 'https://graph.instagram.com/' + version;
const outFile = path.join(__dirname, '..', 'data', 'instagram.json');

async function getJson(url) {
  const res = await fetch(url);
  const body = await res.json();
  if (!res.ok) throw new Error(res.status + ' ' + JSON.stringify(body));
  return body;
}

async function main() {
  if (!token) {
    console.error('IG_TOKEN is not set. Add it to the repository secrets.');
    process.exit(1);
  }

  const profile = await getJson(
    base + '/' + user + '?fields=id,username,followers_count,follows_count,media_count&access_token=' + token
  );

  const data = {
    updated_at: new Date().toISOString(),
    posts_count: profile.media_count,
    followers_count: profile.followers_count,
    follows_count: profile.follows_count,
  };

  await fs.mkdir(path.dirname(outFile), { recursive: true });
  await fs.writeFile(outFile, JSON.stringify(data, null, 2) + '\n');
  console.log('Wrote ' + outFile + '.');
}

main().catch((error) => {
  console.error('Could not update the Instagram data: ' + error.message);
  process.exit(1);
});
