'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { hasOwnMeta, staticMetaFor, gallerySlugs, escapeHtml, normalize, renderTags, inject, DEFAULT_META } = require('./meta');

const html = '<head><title>Philosophers</title><meta name="page-meta" content="start"/><meta name="description" content="old"/>' +
  '<meta name="page-meta" content="end"/><meta name="viewport" content="x"/></head>';

test('only entity pages ask the API', () => {
  for (const p of ['/quote/abc', '/profile/Stoa', '/profile/Stoa/ebooks/12', '/keyIdea/1', '/category/1', '/category/ethics', '/category/existentialism', '/read/1497', '/library', '/library/the-republic-plato']) {
    assert.ok(hasOwnMeta(p), p);
  }
  for (const p of ['/', '/timeline', '/search/kant', '/profile', '/profile/', '/quotes/1', '/static/js/main.js']) {
    assert.ok(!hasOwnMeta(p), p);
  }
});

test('the server knows every page the app has, and no others', () => {
  const { APP_ROUTES, isAppRoute } = require('./meta');
  const app = require('fs').readFileSync(require('path').join(__dirname, '../src/App.tsx'), 'utf8');
  const routes = [...app.matchAll(/<Route\s+path="([^"]+)"/g)].map((match) => match[1]).filter((route) => !route.includes('*'));
  assert.ok(routes.length > 20);
  for (const route of routes) assert.ok(APP_ROUTES.includes(route.replace(/\/:slug\?$/, '/:slug')), `${route} is missing from APP_ROUTES`);
  for (const path of ['/', '/map/', '/profile/Plato', '/Profile/Plato', '/face-filters', '/gallery/plato-bust', '/read/1497']) assert.ok(isAppRoute(path), path);
  for (const path of ['/this-is-not-a-page', '/profile/Plato/nonsense', '/read/1/2', '/mapp']) {
    assert.ok(!isAppRoute(path), path);
    const meta = staticMetaFor(path);
    assert.strictEqual(meta.status, 404);
    assert.strictEqual(meta.robots, 'noindex');
  }
  assert.strictEqual(staticMetaFor('/notifications').status, undefined);
});

test('a profile is a 404 only when the API says so outright', async () => {
  const { handle } = require('./server');
  const real = global.fetch;
  const fs = require('fs');
  const read = fs.readFileSync;
  fs.readFileSync = (file, ...rest) => (String(file).endsWith('index.html') ? html : read(file, ...rest));
  const run = (url) => new Promise((resolve, reject) => {
    const res = { writeHead(code) { this.code = code; }, end() { resolve(this.code); } };
    handle({ method: 'GET', url, headers: {} }, res).catch(reject);
  });
  const answer = (title, graphql) => {
    global.fetch = async (url) => ({ ok: true, json: async () => (String(url).includes('graphql') ? graphql : { title }) });
  };
  try {
    answer('Philosophers', { errors: [{ message: 'Abort.404: Not Found' }] });
    assert.strictEqual(await run('/profile/nobody'), 404);
    answer('Philosophers', { errors: [{ message: 'Abort.500: Database unavailable' }] });
    assert.strictEqual(await run('/profile/unlucky'), 200);
    answer('Philosophers', { data: { philosopherByUsername: { id: '1' } } });
    assert.strictEqual(await run('/profile/hiccup'), 200);
    answer('Plato (@Plato)', { errors: [{ message: 'Abort.404: Not Found' }] });
    assert.strictEqual(await run('/profile/Plato'), 200);
  } finally {
    global.fetch = real;
    fs.readFileSync = read;
  }
});

test('values are escaped for attributes', () => {
  assert.strictEqual(escapeHtml(`"><script>alert('x')</script>&`), '&quot;&gt;&lt;script&gt;alert(&#39;x&#39;)&lt;/script&gt;&amp;');
});

test('bad or missing fields fall back to the defaults', () => {
  const m = normalize({ title: ' ', image: 'javascript:alert(1)', imageWidth: 'wide', type: 'x"y', canonical: 'nope' }, '/quote/1');
  assert.strictEqual(m.title, DEFAULT_META.title);
  assert.strictEqual(m.image, DEFAULT_META.image);
  assert.strictEqual(m.imageWidth, 1200);
  assert.strictEqual(m.type, 'website');
  assert.strictEqual(m.canonical, 'https://philosophers.app/quote/1');
  assert.deepStrictEqual(normalize(null, '/').canonical, 'https://philosophers.app');
});

test('a wide image gets the large card and a portrait the small one', () => {
  assert.match(renderTags({ image: 'https://a.example/i.png', imageWidth: 1200, imageHeight: 630 }), /twitter:card" content="summary_large_image"/);
  assert.match(renderTags({ image: 'https://a.example/i.jpg', imageWidth: 1200, imageHeight: 1600 }), /twitter:card" content="summary"/);
  assert.match(renderTags({ image: 'https://a.example/i.jpg' }), /twitter:card" content="summary"/);
  assert.doesNotMatch(renderTags({ image: 'https://a.example/i.jpg' }), /og:image:width/);
});

test('inject replaces the block and the title, and nothing else', () => {
  const out = inject(html, { title: 'Kant: “Dare $1 & <know>”', description: 'He said "x"', image: 'https://a.example/i.png', imageWidth: 1200, imageHeight: 630, type: 'article', canonical: 'https://philosophers.app/quote/1' }, '/quote/1');
  assert.match(out, /<title>Kant: “Dare \$1 &amp; &lt;know&gt;” — Philosophers<\/title>/);
  assert.match(out, /og:description" content="He said &quot;x&quot;"/);
  assert.doesNotMatch(out, /content="old"/);
  assert.match(out, /<meta name="page-meta" content="end"\/><meta name="viewport" content="x"\/><\/head>$/);
  assert.strictEqual((out.match(/og:title/g) || []).length, 1);
});

test('html without markers is returned unchanged', () => {
  assert.strictEqual(inject('<head><title>x</title></head>', { title: 'y' }, '/quote/1'), '<head><title>x</title></head>');
});

test('a post page names its card and links its activity object', () => {
  const post = renderTags({
    image: 'https://a.example/i.png', imageWidth: 1200, imageHeight: 630, card: 'summary',
    activity: 'https://api.example/activity/1',
  });
  assert.match(post, /twitter:card" content="summary"/);
  assert.match(post, /<link rel="alternate" type="application\/activity\+json" href="https:\/\/api\.example\/activity\/1" \/>/);
  const plain = renderTags({ card: 'huge', activity: 'javascript:alert(1)' });
  assert.doesNotMatch(plain, /activity\+json|huge/);
});

test('top-level feature routes and gallery slugs get dedicated titles, canonicals, JSON-LD, and fallback HTML', () => {
  const tl = staticMetaFor('/timeline');
  assert.match(tl.title, /Timeline/);
  assert.strictEqual(tl.canonical, 'https://philosophers.app/timeline');
  assert.ok(tl.jsonLd && tl.bodyHTML);
  assert.match(tl.bodyHTML, /https:\/\/philosophersapi\.com\/mcp/);

  const filters = staticMetaFor('/face-filters');
  assert.match(filters.title, /Face Filters .*Nietzsche and 15 More/);
  assert.strictEqual(filters.canonical, 'https://philosophers.app/face-filters');
  assert.strictEqual(filters.image, 'https://philosophers.app/gallery/faces/share.jpg');
  assert.ok(filters.jsonLd.some((entry) => entry['@type'] === 'FAQPage' && entry.mainEntity.length === 4));
  assert.match(filters.bodyHTML, /Do I need an account\?/);
  assert.match(filters.bodyHTML, /Niccolò Machiavelli, John Rawls, Jean-Jacques Rousseau and Georg Wilhelm Friedrich Hegel/);
  // The masks are cartoon heads, not marble busts.
  assert.doesNotMatch(JSON.stringify(filters), /marble/i);

  const slugs = gallerySlugs();
  assert.ok(slugs.length > 0);
  const item = staticMetaFor(`/gallery/${slugs[0]}`);
  assert.strictEqual(item.canonical, `https://philosophers.app/gallery/${encodeURIComponent(slugs[0])}`);
  assert.strictEqual(item.jsonLd['@type'], 'VisualArtwork');
});

test('shared gallery pieces preview their own models and link every related profile', () => {
  for (const slug of ['black-swan', 'trolley-problem']) {
    const item = staticMetaFor('/gallery/' + slug);
    assert.strictEqual(item.title, item.jsonLd.name + ' (3D Gallery)');
    assert.match(item.image, /^https:\/\/philosophers\.app\/gallery\/posters\/\w+\.webp\?v=[a-f0-9]{12}$/);
    assert.strictEqual(item.jsonLd.image, item.image);
    assert.strictEqual(item.jsonLd.about.length, 3);
    for (const person of item.jsonLd.about) {
      assert.ok(item.bodyHTML.includes(person.name + ' profile'));
    }
  }
});

test('inject embeds JSON-LD safely and populates crawler fallback inside #root', () => {
  const fullHtml = html + '<body><div id="root"></div></body>';
  const out = inject(
    fullHtml,
    {
      title: 'The Republic — Plato',
      description: 'Read The Republic by Plato.',
      canonical: 'https://philosophers.app/read/1497',
      jsonLd: JSON.stringify({ '@context': 'https://schema.org', '@type': 'Book', name: '</script><alert>' }),
      bodyHTML: '<main><h1>The Republic</h1></main>',
    },
    '/read/1497'
  );
  assert.match(out, /<script type="application\/ld\+json">/);
  assert.doesNotMatch(out, /<\/script><alert>/);
  assert.match(out, /\\u003c\/script>/);
  assert.match(out, /<div id="root"><main><h1>The Republic<\/h1><\/main><\/div>/);
});

test('the page of all comparisons links to each one', () => {
  const { compareSlugs } = require('./meta');
  const meta = staticMetaFor('/search/compare/');
  assert.strictEqual(meta.canonical, 'https://philosophers.app/search/compare');
  for (const slug of compareSlugs()) assert.ok(meta.bodyHTML.includes(`href="/search/compare/${slug}"`), slug);
});

test('the page of all comparisons goes by when the elder philosopher was born', () => {
  const listed = [...staticMetaFor('/search/compare').bodyHTML.matchAll(/href="\/search\/compare\/([^"]+)"/g)].map((match) => match[1]);
  const early = ['plato-vs-aristotle', 'marcus-aurelius-vs-seneca', 'augustine-vs-aquinas', 'hobbes-vs-locke', 'hobbes-vs-rousseau', 'descartes-vs-nietzsche', 'hume-vs-kant'];
  assert.deepStrictEqual(listed.filter((slug) => early.includes(slug)), early);
});

test('every comparison is shared with its own card and a short title', () => {
  const { compareSlugs } = require('./meta');
  for (const slug of compareSlugs()) {
    const tags = renderTags(staticMetaFor(`/search/compare/${slug}`));
    assert.match(tags, new RegExp(`og:image" content="https://philosophers\\.app/compare/cards/${slug}\\.png\\?v=[0-9a-f]{12}"`), `${slug}: run scripts/compare/cards.py`);
    assert.match(tags, /og:title" content="[^":]+, in their own words"/);
    assert.ok(tags.includes('summary_large_image'));
  }
  assert.match(renderTags(staticMetaFor('/search/compare')), /compare\/cards\/all\.png\?v=/);
});

test('a comparison page is written out whole for crawlers', () => {
  const { compareSlugs } = require('./meta');
  assert.ok(compareSlugs().includes('plato-vs-aristotle'));
  const meta = staticMetaFor('/search/compare/plato-vs-aristotle/');
  assert.strictEqual(meta.canonical, 'https://philosophers.app/search/compare/plato-vs-aristotle');
  assert.strictEqual(meta.type, 'article');
  // Every passage with its citation, a link into the book at that passage, and the recording.
  assert.ok(meta.bodyHTML.includes('the idea of good appears last of all'));
  assert.ok(meta.bodyHTML.includes('<cite>Nicomachean Ethics</cite></a>, Book I, chapter 6, 1096a. Translated by Thomas Taylor.'));
  assert.ok(meta.bodyHTML.includes('href="/read/1497?find=in%20the%20world%20of%20knowledge'));
  assert.ok(meta.bodyHTML.includes('href="/profile/notOnassis/audiobooks/1360"'));
  const out = inject(html + '<div id="root"></div>', meta, '/search/compare/plato-vs-aristotle');
  assert.ok(out.includes('"@type":"Article"') && out.includes('"@type":"BreadcrumbList"'));
  assert.ok(out.includes('<title>Plato vs Aristotle: five disagreements, in their own words — Philosophers</title>'));
  // An address with no page behind it gets the site's defaults, 404 status, and noindex.
  const missing = staticMetaFor('/search/compare/nobody-vs-no-one');
  assert.strictEqual(missing.bodyHTML, undefined);
  assert.strictEqual(missing.status, 404);
  assert.strictEqual(missing.robots, 'noindex');
  assert.match(renderTags(missing), /<meta name="robots" content="noindex" \/>/);
});

test('comparisons expose complete Article/AudioObject JSON-LD and cross-links', () => {
  const { enrichProfileMeta } = require('./meta');
  const meta = staticMetaFor('/search/compare/kant-vs-mill');
  const article = meta.jsonLd.find((entry) => entry['@type'] === 'Article');
  assert.ok(article.image && article.image.includes('/compare/cards/kant-vs-mill.png?v='));
  assert.strictEqual(article.datePublished, article.dateModified);
  assert.strictEqual(article.author.name, 'Philosophers');
  assert.strictEqual(article.audio['@type'], 'AudioObject');
  assert.match(article.audio.contentUrl, /\/audio\/compare\/kant-vs-mill\.mp3\?v=/);
  assert.match(article.audio.duration, /^PT\d+M\d*S?$/);
  // Shared-philosopher comparison (Hume vs Kant) appears first in More comparisons.
  const moreIdx = meta.bodyHTML.indexOf('<h2>More comparisons</h2>');
  assert.ok(moreIdx > 0);
  const moreHtml = meta.bodyHTML.slice(moreIdx);
  assert.ok(moreHtml.includes('href="/search/compare"'));
  assert.ok(moreHtml.indexOf('/search/compare/hume-vs-kant') < moreHtml.indexOf('/search/compare/plato-vs-aristotle'));

  const indexMeta = staticMetaFor('/search/compare');
  const collection = indexMeta.jsonLd.find((entry) => entry['@type'] === 'CollectionPage');
  assert.ok(collection.image && collection.image.includes('/compare/cards/all.png?v='));

  // Profile SSR HTML receives matching comparison links.
  const kantProfile = enrichProfileMeta(
    { title: 'Immanuel Kant', bodyHTML: '<main><article><h1>Immanuel Kant</h1></article></main>' },
    '/profile/immaculateImmanuel'
  );
  assert.ok(kantProfile.bodyHTML.includes('href="/search/compare/kant-vs-mill"'));
  assert.ok(kantProfile.bodyHTML.includes('href="/search/compare/hume-vs-kant"'));
  const otherProfile = enrichProfileMeta(
    { title: 'Seneca', bodyHTML: '<main><article><h1>Seneca</h1></article></main>' },
    '/profile/Stoa'
  );
  assert.ok(!otherProfile.bodyHTML.includes('/search/compare/'));
});

test('/compare and /compare/:slug permanently redirect to /search/compare', async () => {
  const { handle } = require('./server');
  const run = (url) => new Promise((resolve) => {
    let status = null;
    let headers = {};
    const res = {
      writeHead(code, hdrs) { status = code; headers = hdrs; },
      end() { resolve({ status, headers }); },
    };
    handle({ method: 'GET', url, headers: {} }, res);
  });
  const root = await run('/compare');
  assert.strictEqual(root.status, 301);
  assert.strictEqual(root.headers.location, '/search/compare');

  const item = await run('/compare/plato-vs-aristotle/?utm=1');
  assert.strictEqual(item.status, 301);
  assert.strictEqual(item.headers.location, '/search/compare/plato-vs-aristotle?utm=1');
});

test('removed Gutenberg audio-only books permanently redirect to their text editions', async () => {
  const { handle } = require('./server');
  const run = (url) => new Promise((resolve) => {
    let status = null;
    let headers = {};
    const res = {
      writeHead(code, hdrs) { status = code; headers = hdrs; },
      end() { resolve({ status, headers }); },
    };
    handle({ method: 'GET', url, headers: {} }, res);
  });

  for (const [from, to] of [
    ['/library/poetics-aristotle', '/library/the-poetics-of-aristotle'],
    ['/library/the-essays-of-francis-bacon/', '/library/the-essays-or-counsels-civil-and-moral-francis-bacon'],
    ['/library/candide-voltaire-26228', '/library/candide-voltaire'],
    ['/library/walden-henry-david-thoreau', '/library/walden-and-on-the-duty-of-civil-disobedience-henry-david-thoreau'],
    ['/read/20685', '/read/1974'],
    ['/read/22978?find=truth', '/read/575?find=truth'],
    ['/read/26228', '/read/19942'],
    ['/read/26289', '/read/205'],
    ['/profile/notOnassis/ebooks/20685', '/profile/notOnassis/ebooks/1974'],
    ['/profile/bacon/ebooks/22978', '/profile/bacon/ebooks/575'],
  ]) {
    const res = await run(from);
    assert.strictEqual(res.status, 301, from);
    assert.strictEqual(res.headers.location, to, from);
  }
});
