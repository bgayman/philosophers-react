'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { hasOwnMeta, escapeHtml, normalize, renderTags, inject, DEFAULT_META } = require('./meta');

const html = '<head><title>Philosophers</title><meta name="page-meta" content="start"/><meta name="description" content="old"/>' +
  '<meta name="page-meta" content="end"/><meta name="viewport" content="x"/></head>';

test('only entity pages ask the API', () => {
  for (const p of ['/quote/abc', '/profile/Stoa', '/profile/Stoa/ebooks/12', '/keyIdea/1', '/category/1', '/read/1497']) {
    assert.ok(hasOwnMeta(p), p);
  }
  for (const p of ['/', '/timeline', '/search/kant', '/profile', '/profile/', '/quotes/1', '/static/js/main.js']) {
    assert.ok(!hasOwnMeta(p), p);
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
