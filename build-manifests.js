/**
 * build-manifests.js
 * ------------------------------------------------------------
 * Cloudflare Pages runs this before every build (`npm run build`).
 *
 * For each collection folder under /data, we scan for .json files and
 * write an /data/<name>/index.json manifest listing them. The browser
 * fetches that manifest first, then fans out to fetch each entry —
 * because static hosting can't list a directory at runtime.
 *
 * Decap CMS commits new photo JSON files into /data/<collection>/
 * automatically; this script just keeps the manifest in sync.
 */

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const COLLECTIONS = ['concerts', 'nightlife', 'portraits', 'sports', 'product', 'film'];

for (const c of COLLECTIONS) {
  const dir = path.join(DATA_DIR, c);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const entries = fs.readdirSync(dir)
    .filter(f => f.endsWith('.json') && f !== 'index.json')
    .sort();
  const manifest = { entries };
  fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify(manifest, null, 2));
  console.log(`Manifest for ${c}: ${entries.length} entries`);
}
