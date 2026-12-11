'use strict';
// The tags a link preview reads. The website is a client-side app, and preview crawlers don't run scripts, so
// the server writes each page's own title, description and image into index.html before sending it.

const SITE = 'https://philosophers.app';
// Marker tags around the replaceable block in index.html (tags, because the build strips comments).
const START = /<meta name="page-meta" content="start"\s*\/?>/;
const END = /<meta name="page-meta" content="end"\s*\/?>/;

const DEFAULT_META = {
  title: 'Philosophers',
  description: 'Quotes, key ideas, ebooks and audiobooks from history’s great philosophers.',
  image: `${SITE}/og-default.png`,
  imageWidth: 1200,
  imageHeight: 630,
  imageAlt: 'Philosophers',
  type: 'website',
  canonical: SITE,
};

/** Pages whose preview comes from the API; every other page keeps the defaults in index.html. */
const hasOwnMeta = (pathname) => /^\/(quote|profile|keyIdea|category|read)\/[^/]/.test(pathname);

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const isHttpUrl = (value) => typeof value === 'string' && /^https?:\/\/[^\s"'<>]+$/.test(value);

/** Fills gaps in what the API sent with the site defaults, and drops anything that isn't the expected shape. */
function normalize(meta, pathname) {
  const source = meta && typeof meta === 'object' ? meta : {};
  const text = (value, fallback) => (typeof value === 'string' && value.trim() ? value.trim() : fallback);
  const number = (value) => (Number.isInteger(value) && value > 0 ? value : null);
  const image = isHttpUrl(source.image) ? source.image : DEFAULT_META.image;
  const ownImage = image === source.image;
  return {
    title: text(source.title, DEFAULT_META.title),
    description: text(source.description, DEFAULT_META.description),
    image,
    imageWidth: ownImage ? number(source.imageWidth) : DEFAULT_META.imageWidth,
    imageHeight: ownImage ? number(source.imageHeight) : DEFAULT_META.imageHeight,
    imageAlt: text(source.imageAlt, DEFAULT_META.imageAlt),
    type: /^[a-z.]+$/.test(source.type || '') ? source.type : DEFAULT_META.type,
    canonical: isHttpUrl(source.canonical) ? source.canonical : SITE + (pathname === '/' ? '' : pathname),
    card: source.card === 'summary' || source.card === 'summary_large_image' ? source.card : null,
    activity: isHttpUrl(source.activity) ? source.activity : null,
  };
}

/** The tags between the markers in index.html. */
function renderTags(meta) {
  const m = normalize(meta, '/');
  const e = escapeHtml;
  // A wide picture gets the large card; portraits and covers get the small one, which doesn't crop them badly.
  // The API can name the card itself.
  const wide = m.imageWidth && m.imageHeight && m.imageWidth / m.imageHeight >= 1.5;
  const card = m.card || (wide ? 'summary_large_image' : 'summary');
  const lines = [
    `<meta name="description" content="${e(m.description)}" />`,
    `<link rel="canonical" href="${e(m.canonical)}" />`,
    `<meta property="og:site_name" content="Philosophers" />`,
    `<meta property="og:type" content="${e(m.type)}" />`,
    `<meta property="og:url" content="${e(m.canonical)}" />`,
    `<meta property="og:title" content="${e(m.title)}" />`,
    `<meta property="og:description" content="${e(m.description)}" />`,
    `<meta property="og:image" content="${e(m.image)}" />`,
    m.imageWidth ? `<meta property="og:image:width" content="${m.imageWidth}" />` : null,
    m.imageHeight ? `<meta property="og:image:height" content="${m.imageHeight}" />` : null,
    `<meta property="og:image:alt" content="${e(m.imageAlt)}" />`,
    `<meta name="twitter:card" content="${card}" />`,
    `<meta name="twitter:title" content="${e(m.title)}" />`,
    `<meta name="twitter:description" content="${e(m.description)}" />`,
    `<meta name="twitter:image" content="${e(m.image)}" />`,
    `<meta name="twitter:image:alt" content="${e(m.imageAlt)}" />`,
    // Messages shows a page with this link as a post, with the description as its text (Apple TN3156).
    m.activity ? `<link rel="alternate" type="application/activity+json" href="${e(m.activity)}" />` : null,
  ];
  return lines.filter(Boolean).join('');
}

/** index.html with a page's tags and title in place of the defaults. Returns the html unchanged if it has no markers. */
function inject(html, meta, pathname) {
  const start = START.exec(html);
  const end = END.exec(html);
  if (!start || !end || end.index < start.index) return html;
  const m = normalize(meta, pathname);
  const title = m.title === DEFAULT_META.title ? m.title : `${m.title} — Philosophers`;
  const withTags = html.slice(0, start.index + start[0].length) + renderTags(m) + html.slice(end.index);
  // A function, so "$" in a title is not read as a replacement pattern.
  return withTags.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(title)}</title>`);
}

module.exports = { SITE, START, END, DEFAULT_META, hasOwnMeta, escapeHtml, normalize, renderTags, inject };
