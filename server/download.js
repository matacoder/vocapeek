// Stable download links: /download/<target> redirects to the matching file of the latest
// GitHub release, so the landing page never needs the version number.
const RELEASES = 'https://github.com/matacoder/vocapeek/releases/latest';
const API = 'https://api.github.com/repos/matacoder/vocapeek/releases/latest';
const CACHE_MS = 10 * 60 * 1000;
const SUFFIXES = {
  'mac-arm64': '-mac-arm64.dmg',
  'mac-x64': '-mac-x64.dmg',
  windows: '-win-x64.exe',
};

let cached = { at: 0, assets: null };

async function latestAssets() {
  if (cached.assets && Date.now() - cached.at < CACHE_MS) return cached.assets;
  const res = await fetch(API, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'vocapeek-web' },
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
  const { assets } = await res.json();
  cached = { at: Date.now(), assets };
  return assets;
}

function downloadRoutes(app) {
  app.get('/download/:target', async (req, res) => {
    const suffix = SUFFIXES[req.params.target];
    if (!suffix) return res.redirect(302, RELEASES);
    try {
      const asset = (await latestAssets()).find((a) => a.name.endsWith(suffix));
      return res.redirect(302, asset ? asset.browser_download_url : RELEASES);
    } catch (err) {
      console.error(`download ${req.params.target}: ${err.message}`);
      return res.redirect(302, cached.assets?.find((a) => a.name.endsWith(suffix))?.browser_download_url || RELEASES);
    }
  });
}

module.exports = { downloadRoutes };
