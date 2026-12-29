'use strict';
// Serves the built website: static files, the MapKit token, and index.html for every app route, with the
// page's own preview tags written in (see meta.js). No dependencies beyond Node itself.

const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { SITE, hasOwnMeta, staticMetaFor, gallerySlugs, compareSlugs, enrichProfileMeta, isAppRoute, missingMeta, DEFAULT_META, inject } = require('./meta');

const PORT = Number(process.env.PORT || 80);
const ROOT = path.resolve(process.env.STATIC_ROOT || path.join(__dirname, '..', 'build'));
const META_API = process.env.META_API || 'https://philosophersapi.com/api/meta';
const SITEMAP_API = process.env.SITEMAP_API || 'https://philosophersapi.com/api/sitemap/app.xml';
const GRAPHQL_API = process.env.GRAPHQL_API || 'https://philosophersapi.com/graphql';
const META_TIMEOUT_MS = 1500;
const SITEMAP_TIMEOUT_MS = 5000;
const META_TTL_MS = 10 * 60 * 1000;
const SITEMAP_TTL_MS = 60 * 60 * 1000;
const META_CACHE_MAX = 5000;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.wasm': 'application/wasm',
  '.task': 'application/octet-stream',
  '.tflite': 'application/octet-stream',
  '.glb': 'model/gltf-binary',
  '.usdz': 'model/vnd.usdz+zip',
  '.webmanifest': 'application/manifest+json',
};
const PRECOMPRESSED = new Set(['.wasm', '.task', '.tflite']);
const COMPRESSIBLE = new Set(['.html', '.js', '.mjs', '.css', '.json', '.map', '.txt', '.xml', '.svg', '.webmanifest', ...PRECOMPRESSED]);

const indexPath = path.join(ROOT, 'index.html');
let indexHtml = null;
const readIndex = () => {
  if (indexHtml === null) indexHtml = fs.readFileSync(indexPath, 'utf8');
  return indexHtml;
};

// ---- page metadata ----
const metaCache = new Map(); // pathname -> { at, meta }

/**
 * Whether the API says outright that no philosopher has this profile address. Its plain default tags are not enough to
 * go on: it sends those when a lookup fails too, and a real philosopher must never be marked as missing.
 */
async function profileIsMissing(pathname) {
  const match = /^\/profile\/([^/]+)\/?$/.exec(pathname);
  if (!match) return false;
  try {
    const response = await fetch(GRAPHQL_API, {
      method: 'POST',
      signal: AbortSignal.timeout(META_TIMEOUT_MS),
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        query: 'query ($name: String!) { philosopherByUsername(name: $name) { id } }',
        variables: { name: decodeURIComponent(match[1]) },
      }),
    });
    const { errors } = await response.json();
    return Array.isArray(errors) && errors.some((error) => String(error.message).startsWith('Abort.404'));
  } catch {
    return false;
  }
}

async function fetchMeta(pathname) {
  const cached = metaCache.get(pathname);
  if (cached && Date.now() - cached.at < META_TTL_MS) return cached.meta;
  let meta = null;
  try {
    const response = await fetch(`${META_API}?path=${encodeURIComponent(pathname)}`, {
      signal: AbortSignal.timeout(META_TIMEOUT_MS),
      headers: { accept: 'application/json' },
    });
    if (response.ok) meta = await response.json();
    if (meta && meta.title === DEFAULT_META.title && (await profileIsMissing(pathname))) meta = missingMeta(pathname);
  } catch (error) {
    meta = null; // A page is never held up or failed by its preview tags.
  }
  if (meta) {
    if (metaCache.size >= META_CACHE_MAX) metaCache.delete(metaCache.keys().next().value);
    metaCache.set(pathname, { at: Date.now(), meta });
  }
  return meta;
}

// ---- responses ----
const gzipCache = new Map(); // file path -> { mtimeMs, body }

function send(req, res, status, headers, body) {
  res.writeHead(status, { 'content-length': Buffer.byteLength(body), ...headers });
  res.end(req.method === 'HEAD' ? undefined : body);
}

function sendCompressed(req, res, status, headers, body) {
  const accepts = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  const out = accepts ? zlib.gzipSync(body) : Buffer.from(body);
  send(req, res, status, { ...headers, vary: 'Accept-Encoding', ...(accepts ? { 'content-encoding': 'gzip' } : {}) }, out);
}

/** The file a URL path names under ROOT, or null if there is none (or the path tries to leave ROOT). */
function resolveFile(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch (error) {
    return null;
  }
  if (decoded.includes('\0')) return null;
  const file = path.join(ROOT, path.normalize('/' + decoded));
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return null;
  try {
    const stat = fs.statSync(file);
    return stat.isFile() ? { file, stat } : null;
  } catch (error) {
    return null;
  }
}

function serveFile(req, res, pathname, { file, stat }) {
  const ext = path.extname(file).toLowerCase();
  const etag = `"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;
  const headers = {
    'content-type': TYPES[ext] || 'application/octet-stream',
    etag,
    'last-modified': stat.mtime.toUTCString(),
    'cache-control': pathname.startsWith('/static/') ? 'public, max-age=31536000, immutable' : 'public, max-age=300',
  };
  // The camera worker only needs the site's own runtime and model.
  if (pathname === '/gallery/faces/tracker.js') headers['content-security-policy'] = "connect-src 'self'";
  // Safari plays audio only from a server that answers for part of a file.
  const ranged = ext === '.glb' || ext === '.usdz' || ext === '.mp3';
  if (ranged) headers['accept-ranges'] = 'bytes';
  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, headers);
    return res.end();
  }
  const range = req.headers.range;
  if (ranged && req.method === 'GET' && range && (!req.headers['if-range'] || req.headers['if-range'] === etag)) {
    const bounds = /^bytes=([0-9]*)-([0-9]*)$/.exec(range.trim());
    if (bounds && (bounds[1] || bounds[2])) {
      const first = bounds[1] ? Number(bounds[1]) : Math.max(0, stat.size - Number(bounds[2]));
      const last = !bounds[1] || !bounds[2] ? stat.size - 1 : Math.min(stat.size - 1, Number(bounds[2]));
      if (first > last || first >= stat.size) {
        res.writeHead(416, { ...headers, 'content-range': 'bytes */' + stat.size });
        return res.end();
      }
      res.writeHead(206, {
        ...headers, 'content-length': last - first + 1,
        'content-range': 'bytes ' + first + '-' + last + '/' + stat.size,
      });
      return fs.createReadStream(file, { start: first, end: last }).on('error', () => res.destroy()).pipe(res);
    }
  }
  if (COMPRESSIBLE.has(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
    let entry = gzipCache.get(file);
    if (!entry || entry.mtimeMs !== stat.mtimeMs) {
      const precompressed = PRECOMPRESSED.has(ext) && fs.existsSync(file + '.gz');
      entry = {
        mtimeMs: stat.mtimeMs,
        body: precompressed ? fs.readFileSync(file + '.gz') : zlib.gzipSync(fs.readFileSync(file)),
      };
      gzipCache.set(file, entry);
    }
    return send(req, res, 200, { ...headers, vary: 'Accept-Encoding', 'content-encoding': 'gzip' }, entry.body);
  }
  res.writeHead(200, { ...headers, 'content-length': stat.size, ...(COMPRESSIBLE.has(ext) ? { vary: 'Accept-Encoding' } : {}) });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
}

// ---- sitemap ----
let sitemapCache = null; // { at, xml }

const escapeXml = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

// Pages the site itself knows about and the API's sitemap does not: gallery exhibits and comparison pages.
const ownUrls = () => [
  ...gallerySlugs().map((slug) => `${SITE}/gallery/${encodeURIComponent(slug)}`),
  `${SITE}/search/compare`,
  ...compareSlugs().map((slug) => `${SITE}/search/compare/${encodeURIComponent(slug)}`),
];

function mergeGalleryUrls(xml) {
  const galleryEntries = ownUrls()
    .filter((url) => !xml.includes(`<loc>${escapeXml(url)}</loc>`))
    .map((url) => `  <url><loc>${escapeXml(url)}</loc></url>`)
    .join('\n');
  if (!galleryEntries) return xml;
  return xml.replace(/<\/urlset>\s*$/, `${galleryEntries}\n</urlset>\n`);
}

function fallbackSitemapXml() {
  const urls = [
    SITE,
    `${SITE}/library`,
    `${SITE}/timeline`,
    `${SITE}/map`,
    `${SITE}/philosophize`,
    `${SITE}/gallery`,
    `${SITE}/face-filters`,
    `${SITE}/search`,
    ...ownUrls(),
  ];
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => `  <url><loc>${escapeXml(u)}</loc></url>`).join('\n') +
    '\n</urlset>\n'
  );
}

async function fetchSitemap() {
  if (sitemapCache && Date.now() - sitemapCache.at < SITEMAP_TTL_MS) return sitemapCache.xml;
  try {
    const response = await fetch(SITEMAP_API, {
      signal: AbortSignal.timeout(SITEMAP_TIMEOUT_MS),
      headers: { accept: 'application/xml' },
    });
    if (response.ok) {
      const raw = await response.text();
      if (raw.includes('</urlset>')) {
        const xml = mergeGalleryUrls(raw);
        sitemapCache = { at: Date.now(), xml };
        return xml;
      }
    }
  } catch {
    // Fall back to cached or static sitemap below.
  }
  return sitemapCache ? sitemapCache.xml : fallbackSitemapXml();
}

async function serveApp(req, res, pathname) {
  let html = readIndex();
  const rawMeta = hasOwnMeta(pathname) && isAppRoute(pathname) ? (await fetchMeta(pathname)) || staticMetaFor(pathname) : staticMetaFor(pathname);
  const meta = enrichProfileMeta(rawMeta, pathname);
  if (meta) html = inject(html, meta, pathname);
  const status = meta && Number.isInteger(meta.status) ? meta.status : 200;
  sendCompressed(req, res, status, { 'content-type': TYPES['.html'], 'cache-control': 'no-cache' }, html);
}

async function handle(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return send(req, res, 405, { allow: 'GET, HEAD', 'content-type': 'text/plain' }, 'Method Not Allowed');
  }
  const pathname = (req.url || '/').split('?')[0].split('#')[0] || '/';

  // The face filters moved out from under the gallery; keep old links and their ?mask= working.
  if (pathname.replace(/\/$/, '') === '/gallery/face-filters') {
    const query = (req.url || '').split('#')[0].split('?').slice(1).join('?');
    return send(req, res, 301, { location: '/face-filters' + (query ? '?' + query : ''), 'content-type': 'text/plain' }, 'Moved');
  }

  // Shorthand /compare and /compare/:slug links permanently redirect to /search/compare...
  const cleanCompare = pathname.replace(/\/$/, '');
  if (cleanCompare === '/compare' || /^\/compare\/[^/]+$/.test(cleanCompare)) {
    const query = (req.url || '').split('#')[0].split('?').slice(1).join('?');
    return send(req, res, 301, { location: '/search' + cleanCompare + (query ? '?' + query : ''), 'content-type': 'text/plain' }, 'Moved');
  }

  // Legacy UUID category links (/category/<UUID>) permanently redirect to readable slugs (/category/ethics).
  if (/^\/category\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/?$/i.test(pathname)) {
    const meta = await fetchMeta(pathname);
    if (meta && typeof meta.canonical === 'string' && meta.canonical.startsWith(`${SITE}/category/`)) {
      const target = meta.canonical.slice(SITE.length);
      if (target && target !== pathname.replace(/\/$/, '')) {
        const query = (req.url || '').split('#')[0].split('?').slice(1).join('?');
        return send(req, res, 301, { location: target + (query ? '?' + query : ''), 'content-type': 'text/plain' }, 'Moved');
      }
    }
  }

  // Removed Project Gutenberg audio-only entries redirect permanently to their proper text editions.
  const removedBookRedirects = {
    '20685': '1974',
    '22978': '575',
    '26228': '19942',
    '26289': '205',
  };
  const removedLibrarySlugRedirects = {
    '/library/poetics-aristotle': '/library/the-poetics-of-aristotle',
    '/library/the-essays-of-francis-bacon': '/library/the-essays-or-counsels-civil-and-moral-francis-bacon',
    '/library/candide-voltaire-26228': '/library/candide-voltaire',
    '/library/walden-henry-david-thoreau': '/library/walden-and-on-the-duty-of-civil-disobedience-henry-david-thoreau',
  };
  const cleanPath = pathname.replace(/\/$/, '');
  const query = (req.url || '').split('#')[0].split('?').slice(1).join('?');
  if (removedLibrarySlugRedirects[cleanPath]) {
    return send(req, res, 301, { location: removedLibrarySlugRedirects[cleanPath] + (query ? '?' + query : ''), 'content-type': 'text/plain' }, 'Moved');
  }
  const removedReadMatch = /^\/read\/(\d+)$/.exec(cleanPath);
  if (removedReadMatch && removedBookRedirects[removedReadMatch[1]]) {
    return send(req, res, 301, { location: `/read/${removedBookRedirects[removedReadMatch[1]]}` + (query ? '?' + query : ''), 'content-type': 'text/plain' }, 'Moved');
  }
  const removedShelfMatch = /^\/profile\/([^/]+)\/ebooks\/(\d+)$/.exec(cleanPath);
  if (removedShelfMatch && removedBookRedirects[removedShelfMatch[2]]) {
    return send(req, res, 301, { location: `/profile/${removedShelfMatch[1]}/ebooks/${removedBookRedirects[removedShelfMatch[2]]}` + (query ? '?' + query : ''), 'content-type': 'text/plain' }, 'Moved');
  }

  if (pathname === '/sitemap.xml') {
    const xml = await fetchSitemap();
    return sendCompressed(req, res, 200, { 'content-type': TYPES['.xml'], 'cache-control': 'public, max-age=3600' }, xml);
  }

  if (pathname === '/mapkit-token') {
    const host = (req.headers.host || '').split(':')[0].toLowerCase();
    const token = host === 'philosophers.app' ? process.env.MAPKIT_JS_TOKEN_APP : process.env.MAPKIT_JS_TOKEN;
    return send(req, res, 200, { 'content-type': 'text/plain', 'cache-control': 'no-store' }, token || '');
  }

  const found = pathname === '/' || pathname === '/index.html' ? null : resolveFile(pathname);
  if (found) return serveFile(req, res, pathname, found);

  // A missing asset is a 404, not the app: otherwise a stale script URL would be answered with HTML.
  if (pathname.startsWith('/static/') || /\.(js|mjs|css|map|png|jpe?g|gif|webp|svg|ico|woff2?|ttf|wasm|task|tflite|json|txt|xml|glb|usdz)$/i.test(pathname)) {
    return send(req, res, 404, { 'content-type': 'text/plain' }, 'Not Found');
  }
  return serveApp(req, res, pathname);
}

const server = http.createServer((req, res) => {
  handle(req, res).catch((error) => {
    console.error(error);
    if (!res.headersSent) res.writeHead(500, { 'content-type': 'text/plain' });
    res.end('Internal Server Error');
  });
});

if (require.main === module) {
  readIndex(); // Fail at boot, not on the first request, if the build is missing.
  server.listen(PORT, () => console.log(`Serving ${ROOT} on :${PORT}`));
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
}

module.exports = { server, handle, resolveFile };
