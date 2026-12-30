'use strict';
// The tags a link preview and search crawler read. The website is a client-side app, so the server writes
// each page's own title, description, canonical URL, Open Graph tags, Schema.org JSON-LD, and minimal
// semantic fallback HTML into index.html before sending it.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SITE = 'https://philosophers.app';
// Marker tags around the replaceable block in index.html (tags, because the build strips comments).
const START = /<meta name="page-meta" content="start"\s*\/?>/;
const END = /<meta name="page-meta" content="end"\s*\/?>/;
const ROOT_DIV = /<div id="root"><\/div>/;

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

/** Pages whose preview comes from the API; other pages use staticMetaFor(). */
const hasOwnMeta = (pathname) => /^\/(quote|profile|keyIdea|category|read|library)\/[^/]/.test(pathname) || pathname === '/library';

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const isHttpUrl = (value) => typeof value === 'string' && /^https?:\/\/[^\s"'<>]+$/.test(value);

function safeJsonLd(value) {
  if (!value) return null;
  let str;
  if (typeof value === 'string') {
    try {
      JSON.parse(value);
      str = value;
    } catch {
      return null;
    }
  } else if (typeof value === 'object') {
    str = JSON.stringify(value);
  } else {
    return null;
  }
  // Escape "<" so embedded JSON-LD can never break out of a <script> tag.
  return str.replace(/</g, '\\u003c');
}

function fallbackBody({ heading, paragraphs = [], links = [] }) {
  const parts = [`<main><article><h1>${escapeHtml(heading)}</h1>`];
  for (const p of paragraphs) {
    if (typeof p === 'string' && p.trim()) parts.push(`<p>${escapeHtml(p.trim())}</p>`);
  }
  if (links.length) {
    parts.push(
      '<nav><ul>' +
        links.map(([label, href]) => `<li><a href="${escapeHtml(href)}">${escapeHtml(label)}</a></li>`).join('') +
        '</ul></nav>'
    );
  }
  parts.push('</article></main>');
  return parts.join('');
}

// Load gallery catalog once for per-item metadata and sitemap generation.
let galleryItems = null;
function loadGalleryCatalog() {
  if (galleryItems !== null) return galleryItems;
  for (const candidate of [
    path.join(__dirname, 'gallery-catalog.json'),
    path.join(__dirname, '..', 'src', 'gallery', 'catalog.json'),
  ]) {
    try {
      const parsed = JSON.parse(fs.readFileSync(candidate, 'utf8'));
      if (Array.isArray(parsed)) {
        galleryItems = parsed;
        return galleryItems;
      }
    } catch {
      // Try next location.
    }
  }
  galleryItems = [];
  return galleryItems;
}

function gallerySlugs() {
  return loadGalleryCatalog()
    .map((item) => item && typeof item.slug === 'string' ? item.slug.trim() : '')
    .filter(Boolean);
}

// Comparison pages (/search/compare/:slug, part of Explore). The same file the page itself is built from (src/compare/Compare.tsx).
let comparisons = null;
function loadComparisons() {
  if (comparisons !== null) return comparisons;
  comparisons = [];
  for (const candidate of [
    path.join(__dirname, 'comparisons.json'),
    path.join(__dirname, '..', 'src', 'compare', 'comparisons.json'),
  ]) {
    try {
      const parsed = JSON.parse(fs.readFileSync(candidate, 'utf8'));
      if (Array.isArray(parsed)) {
        comparisons = parsed;
        break;
      }
    } catch {
      // Try next location.
    }
  }
  return comparisons;
}

function compareSlugs() {
  return loadComparisons()
    .map((page) => (page && typeof page.slug === 'string' ? page.slug.trim() : ''))
    .filter(Boolean);
}

/** Mirrors readerLink() in src/compare/Compare.tsx: the reader finds a passage by its opening words. */
const readerLink = (bookId, text) =>
  `/read/${bookId}?find=${encodeURIComponent(String(text).split(/\s+/).slice(0, 12).join(' '))}`;

/** The picture for a shared comparison, drawn by scripts/compare/cards.py; nothing if it has none, which leaves the site's own. */
function cardImage(name, imageAlt) {
  for (const folder of ['build', 'public']) {
    try {
      const file = fs.readFileSync(path.join(__dirname, '..', folder, 'compare', 'cards', `${name}.png`));
      const version = crypto.createHash('sha256').update(file).digest('hex').slice(0, 12);
      return { image: `${SITE}/compare/cards/${name}.png?v=${version}`, imageWidth: 1200, imageHeight: 630, imageAlt };
    } catch {
      // Try next location.
    }
  }
  return {};
}

/** ISO-8601 duration (e.g. PT7M25S) for AudioObject structured data. */
function isoDuration(seconds) {
  const total = Math.max(1, Math.round(Number(seconds) || 0));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `PT${mins ? `${mins}M` : ''}${secs || !mins ? `${secs}S` : ''}`;
}

/** The years its two philosophers were born, the elder's first; those before year 1 are negative. */
function births(page) {
  return page.sides.map(({ life }) => Number(life.match(/\d+/)?.[0]) * (/BC/.test(life) ? -1 : 1)).sort((a, b) => a - b);
}

/** The page listing every comparison, oldest first (src/compare/Comparisons.tsx). */
function allComparisonsMeta() {
  const pages = [...loadComparisons()].sort((a, b) => {
    const [x, y] = [births(a), births(b)];
    return x[0] - y[0] || x[1] - y[1];
  });
  const canonical = `${SITE}/search/compare`;
  const title = 'Philosophers compared, in their own words';
  const description = `${pages.map((page) => page.title).slice(0, 3).join(', ')}: what each of them wrote on the questions they disagree on. Every quotation is cited and opens in a free ebook.`;
  const card = cardImage('all', 'Six philosophers side by side under the question “Who do you agree with?”');
  return {
    title,
    description,
    canonical,
    ...card,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: title,
        url: canonical,
        description,
        ...(card.image && { image: card.image }),
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: pages.map((page, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: page.title,
            url: `${canonical}/${encodeURIComponent(page.slug)}`,
          })),
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Philosophers', item: SITE },
          { '@type': 'ListItem', position: 2, name: 'Explore', item: `${SITE}/search` },
          { '@type': 'ListItem', position: 3, name: 'Comparisons', item: canonical },
        ],
      },
    ],
    bodyHTML:
      `<main><h1>${escapeHtml(title)}</h1>` +
      '<p>Two philosophers, the questions they disagree on, and what each of them wrote. Every passage opens in its book.</p>' +
      pages
        .map(
          (page) =>
            `<section><h2><a href="/search/compare/${escapeHtml(page.slug)}">${escapeHtml(page.title)}</a></h2><ul>` +
            page.disputes.map((dispute) => `<li>${escapeHtml(dispute.question)}</li>`).join('') +
            '</ul></section>'
        )
        .join('') +
      '</main>',
  };
}

/** A comparison page as plain HTML, for crawlers and link previews: every passage, citation and link. */
function compareMeta(page) {
  const e = escapeHtml;
  const canonical = `${SITE}/search/compare/${encodeURIComponent(page.slug)}`;
  const card = cardImage(page.slug, `${page.sides[0].name} and ${page.sides[1].name} under the question “${page.debate.question}”`);
  const works = new Map(page.works.map((work) => [work.slug, work]));
  const parts = [`<main><article><h1>${e(page.headline)}</h1>`];
  for (const paragraph of page.intro) parts.push(`<p>${e(paragraph)}</p>`);
  parts.push(
    '<nav><ul>' +
      page.sides.map((side) => `<li><a href="/profile/${e(side.handle)}">${e(side.name)} (${e(side.life)})</a></li>`).join('') +
      '</ul></nav>'
  );
  for (const dispute of page.disputes) {
    parts.push(`<section id="${e(dispute.id)}"><h2>${e(dispute.title)}: ${e(dispute.question)}</h2>`);
    for (const passage of dispute.passages) {
      const side = page.sides[passage.side];
      const work = works.get(passage.work);
      if (!side || !work) continue;
      const audiobookId = passage.audiobookId || work.audiobookId;
      parts.push(
        `<figure><blockquote>${e(passage.text)}</blockquote><figcaption>${e(side.name)}, ` +
          `<a href="/library/${e(work.slug)}"><cite>${e(work.title)}</cite></a>, ${e(passage.place)}. ` +
          (work.translator ? `Translated by ${e(work.translator)}. ` : '') +
          `<a href="${e(readerLink(work.bookId, passage.text))}">Read in context</a>` +
          (audiobookId ? ` · <a href="/profile/${e((page.sides[work.side] || side).handle)}/audiobooks/${e(audiobookId)}">Listen</a>` : '') +
          '</figcaption></figure>'
      );
    }
    parts.push(`<p>${e(dispute.engagementNote)}</p><p>${e(dispute.stake)}</p></section>`);
  }
  parts.push(
    '<section><h2>At a glance</h2><table><thead><tr><td></td>' +
      page.sides.map((side) => `<th scope="col">${e(side.name)}</th>`).join('') +
      '</tr></thead><tbody>' +
      [['Lived', ...page.sides.map((side) => side.life)], ...page.facts]
        .map(([label, ...cells]) => `<tr><th scope="row">${e(label)}</th>${cells.map((cell) => `<td>${e(cell)}</td>`).join('')}</tr>`)
        .join('') +
      '</tbody></table></section>'
  );
  parts.push(
    `<section><h2>${page.works.some((work) => work.audiobookId) ? 'Read and hear' : 'Read'} the sources</h2><ul>` +
      page.works
        .map((work) => `<li><a href="/library/${e(work.slug)}">${e(work.title)}, ${e(page.sides[work.side].name)}</a></li>`)
        .join('') +
      '</ul></section>'
  );
  const pageHandles = new Set(page.sides.map((side) => side.handle.toLowerCase()));
  const related = loadComparisons()
    .filter((other) => other && other.slug !== page.slug)
    .sort((a, b) => {
      const aShared = a.sides.some((side) => pageHandles.has(side.handle.toLowerCase())) ? 1 : 0;
      const bShared = b.sides.some((side) => pageHandles.has(side.handle.toLowerCase())) ? 1 : 0;
      return bShared - aShared;
    });
  if (related.length) {
    parts.push(
      '<section><h2>More comparisons</h2><ul>' +
        related.map((other) => `<li><a href="/search/compare/${e(other.slug)}">${e(other.title)}</a></li>`).join('') +
        '</ul><p><a href="/search/compare">All comparisons</a></p></section>'
    );
  }
  parts.push('</article></main>');
  return {
    title: page.headline,
    shareTitle: `${page.title}, in their own words`,
    description: page.description,
    canonical,
    type: 'article',
    ...card,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: page.headline,
        description: page.description,
        url: canonical,
        mainEntityOfPage: canonical,
        ...(card.image && { image: card.image }),
        datePublished: page.updated,
        dateModified: page.updated,
        isAccessibleForFree: true,
        author: { '@type': 'Organization', name: 'Philosophers', url: SITE },
        publisher: { '@type': 'Organization', name: 'Philosophers', url: SITE },
        about: page.sides.map((side) => ({ '@type': 'Person', name: side.name, url: `${SITE}/profile/${side.handle}` })),
        citation: page.works.map((work) => ({
          '@type': 'Book',
          name: work.title,
          author: { '@type': 'Person', name: page.sides[work.side].name },
          ...(work.translator && { translator: { '@type': 'Person', name: work.translator } }),
          url: `${SITE}/library/${work.slug}`,
        })),
        ...(page.audio && {
          audio: {
            '@type': 'AudioObject',
            name: `${page.title} — narrated comparison`,
            contentUrl: `${SITE}/audio/compare/${encodeURIComponent(page.slug)}.mp3?v=${encodeURIComponent(page.audio.version)}`,
            encodingFormat: 'audio/mpeg',
            duration: isoDuration(page.audio.seconds),
          },
        }),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Philosophers', item: SITE },
          { '@type': 'ListItem', position: 2, name: 'Explore', item: `${SITE}/search` },
          { '@type': 'ListItem', position: 3, name: 'Comparisons', item: `${SITE}/search/compare` },
          { '@type': 'ListItem', position: 4, name: page.title, item: canonical },
        ],
      },
    ],
    bodyHTML: parts.join(''),
  };
}

/** Appends matching comparison links to a philosopher profile's SSR fallback HTML (mirrors ProfileComparisons). */
function enrichProfileMeta(meta, pathname) {
  if (!meta || typeof meta !== 'object') return meta;
  const match = /^\/profile\/([^/]+)$/.exec(cleanPath(pathname));
  if (!match) return meta;
  let handle;
  try {
    handle = decodeURIComponent(match[1]).replace(/^@/, '').toLowerCase();
  } catch {
    return meta;
  }
  const matches = loadComparisons().filter(
    (page) => page && Array.isArray(page.sides) && page.sides.some((side) => side.handle.toLowerCase() === handle)
  );
  if (!matches.length || typeof meta.bodyHTML !== 'string' || !meta.bodyHTML.trim()) return meta;
  const e = escapeHtml;
  const section =
    '<section><h2>Comparisons</h2><ul>' +
    matches.map((page) => `<li><a href="/search/compare/${e(page.slug)}">${e(page.title)}</a></li>`).join('') +
    '</ul></section>';
  const bodyHTML = meta.bodyHTML.includes('</article>')
    ? meta.bodyHTML.replace('</article>', `${section}</article>`)
    : meta.bodyHTML + section;
  return { ...meta, bodyHTML };
}

// The questions answered on the face filters page (src/gallery/faces/FaceFilters.tsx shows the same words).
const FACE_QUESTIONS = [
  ['Do I need an account?', 'No. Open the page and start the camera.'],
  ['Is my camera or photo uploaded?', 'No. Face tracking runs in your browser, and photos stay on your device unless you share them.'],
  ['Does it work on a phone?', 'Yes, in Safari and Chrome on recent phones, and on a laptop with a webcam.'],
  ['Who can I become?', 'Socrates, Friedrich Nietzsche, Simone de Beauvoir, Frantz Fanon, Emma Goldman, Jean-Paul Sartre, Plato, Jeremy Bentham, Michel Foucault, René Descartes, John Stuart Mill, Martin Heidegger, Thomas Hobbes, Niccolò Machiavelli, John Rawls, Jean-Jacques Rousseau and Georg Wilhelm Friedrich Hegel.'],
];

const CORE_LINKS = [
  ['Free Library & Read-Along', '/library'],
  ['Philosophy Timeline', '/timeline'],
  ['World Map of Philosophers', '/map'],
  ['3D Busts & Gallery', '/gallery'],
  ['Philosopher Face Filters', '/face-filters'],
  ['Philosophize Debate', '/philosophize'],
  ['Philosophers Compared', '/search/compare'],
  ['Plato vs Aristotle', '/search/compare/plato-vs-aristotle'],
  ['Hobbes vs Locke', '/search/compare/hobbes-vs-locke'],
  ['Kant vs Mill', '/search/compare/kant-vs-mill'],
  ['Hume vs Kant', '/search/compare/hume-vs-kant'],
  ['Nietzsche vs Schopenhauer', '/search/compare/nietzsche-vs-schopenhauer'],
  ['Augustine vs Aquinas', '/search/compare/augustine-vs-aquinas'],
  ['Bentham vs Mill', '/search/compare/bentham-vs-mill'],
  ['Hobbes vs Rousseau', '/search/compare/hobbes-vs-rousseau'],
  ['Marx vs Adam Smith', '/search/compare/marx-vs-adam-smith'],
  ['Wollstonecraft vs Burke', '/search/compare/wollstonecraft-vs-burke'],
  ['Marcus Aurelius vs Seneca', '/search/compare/marcus-aurelius-vs-seneca'],
  ['Jung vs Freud', '/search/compare/jung-vs-freud'],
  ['Descartes vs Nietzsche', '/search/compare/descartes-vs-nietzsche'],
  ['Leibniz vs Spinoza', '/search/compare/leibniz-vs-spinoza'],
  ['Thoreau vs Emerson', '/search/compare/thoreau-vs-emerson'],
  ['Spencer vs William James', '/search/compare/spencer-vs-william-james'],
  ['Kierkegaard vs Hegel', '/search/compare/kierkegaard-vs-hegel'],
  ['Marx vs Hegel', '/search/compare/marx-vs-hegel'],
  ['Weber vs Marx', '/search/compare/weber-vs-marx'],
  ['Weber vs Machiavelli', '/search/compare/weber-vs-machiavelli'],
  ['Dante vs Machiavelli', '/search/compare/dante-vs-machiavelli'],
  ['Conway vs Descartes', '/search/compare/conway-vs-descartes'],
  ['Du Bois vs Cooper', '/search/compare/du-bois-vs-cooper'],
  ['Heraclitus vs Parmenides', '/search/compare/heraclitus-vs-parmenides'],
  ['Russell vs William James', '/search/compare/russell-vs-william-james'],
  ['Search Library & Quotes', '/search'],
  ['Free Philosophy API (No Key)', 'https://philosophersapi.com'],
  ['Remote MCP Server', 'https://philosophersapi.com/mcp'],
];

const STATIC_ROUTES = {
  '/library': {
    title: 'Free Classic Philosophy Ebooks & Synced Audiobooks',
    description: 'Read and listen to classic philosophy books and word-synced audiobooks free online — from Plato, Marcus Aurelius, and Kant to Nietzsche, Schopenhauer, and Bertrand Russell.',
    canonical: `${SITE}/library`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Free Classic Philosophy Ebooks & Synced Audiobooks',
      url: `${SITE}/library`,
      description: 'Browse free classic philosophy ebooks and word-synced read-along audiobooks.',
    },
    bodyHTML: fallbackBody({
      heading: 'Free Classic Philosophy Ebooks & Synced Audiobooks',
      paragraphs: ['Read classic philosophy texts and listen along with word-level synced narration free in your browser.'],
      links: CORE_LINKS,
    }),
  },
  '/': {
    title: 'Philosophers',
    description: 'Quotes, key ideas, free classic ebooks, and word-synced audiobooks from history’s great philosophers.',
    canonical: SITE,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Philosophers',
      url: SITE,
      description: 'Quotes, key ideas, free classic ebooks, and word-synced audiobooks from history’s great philosophers.',
      potentialAction: {
        '@type': 'SearchAction',
        target: `${SITE}/search/{search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    bodyHTML: fallbackBody({
      heading: 'Philosophers — Quotes, Key Ideas, Free Ebooks & Synced Audiobooks',
      paragraphs: [
        'Explore history’s great thinkers through primary quotes, concise key ideas, free public-domain ebooks, and 350+ audiobooks with word-level read-along highlighting.',
      ],
      links: CORE_LINKS,
    }),
  },
  '/timeline': {
    title: 'Philosophy Timeline',
    description: 'Explore history’s great philosophers chronologically from Ancient Greece to modern philosophy.',
    canonical: `${SITE}/timeline`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Philosophy Timeline',
      url: `${SITE}/timeline`,
      description: 'Chronological timeline of philosophers from antiquity to the modern era.',
    },
    bodyHTML: fallbackBody({
      heading: 'Philosophy Timeline',
      paragraphs: ['Browse philosophers chronologically from Pre-Socratic Greece through Enlightenment and modern thought.'],
      links: CORE_LINKS,
    }),
  },
  '/map': {
    title: 'World Map of Philosophers',
    description: 'Interactive world map showing the birthplaces and intellectual centers of history’s philosophers.',
    canonical: `${SITE}/map`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'World Map of Philosophers',
      url: `${SITE}/map`,
      description: 'Interactive world map of philosophers by birthplace.',
    },
    bodyHTML: fallbackBody({
      heading: 'World Map of Philosophers',
      paragraphs: ['Explore where history’s great thinkers were born and worked across the globe.'],
      links: CORE_LINKS,
    }),
  },
  '/philosophize': {
    title: 'Philosophize — Debate Any Question with Great Thinkers',
    description: 'Ask any question and watch history’s philosophers debate it from their own traditions and writings.',
    canonical: `${SITE}/philosophize`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'Philosophize',
      url: `${SITE}/philosophize`,
      applicationCategory: 'EducationalApplication',
      isAccessibleForFree: true,
      description: 'Stage a philosophical dialogue between great thinkers on any question.',
    },
    bodyHTML: fallbackBody({
      heading: 'Philosophize',
      paragraphs: ['Pose a question and read an interactive dialogue grounded in the works of history’s philosophers.'],
      links: CORE_LINKS,
    }),
  },
  '/gallery': {
    title: '3D Philosophy Busts & Interactive Gallery',
    description: 'Inspect interactive 3D busts and historical artifacts of Socrates, Plato, Nietzsche, Kant, Simone de Beauvoir, and more.',
    canonical: `${SITE}/gallery`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: '3D Philosophy Busts & Interactive Gallery',
      url: `${SITE}/gallery`,
      description: 'Interactive 3D gallery of philosopher portraits, busts, and artifacts.',
    },
    bodyHTML: fallbackBody({
      heading: '3D Philosophy Busts & Interactive Gallery',
      paragraphs: ['Rotate and inspect 3D busts, portraits, and iconic philosophical objects in your browser.'],
      links: CORE_LINKS,
    }),
  },
  '/face-filters': {
    title: 'Philosopher Face Filters — Try On Socrates, Nietzsche and 15 More',
    description: 'Free live camera face filters in your browser, with no sign-up. Become Socrates, Nietzsche, Plato, Simone de Beauvoir, Sartre or Descartes, then save a Polaroid, photo booth strip or postcard.',
    canonical: `${SITE}/face-filters`,
    image: `${SITE}/gallery/faces/share.jpg`,
    imageWidth: 1200,
    imageHeight: 630,
    imageAlt: 'A portrait beside the same portrait wearing the Socrates face filter above the Agora',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'Philosopher Face Filters',
        url: `${SITE}/face-filters`,
        image: `${SITE}/gallery/faces/share.jpg`,
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'Any',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        description: 'Live browser face filters that put a philosopher’s face over yours. Nothing is uploaded.',
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: FACE_QUESTIONS.map(([name, text]) => ({
          '@type': 'Question',
          name,
          acceptedAnswer: { '@type': 'Answer', text },
        })),
      },
    ],
    bodyHTML: fallbackBody({
      heading: 'Philosopher Face Filters',
      paragraphs: [
        'Try on Socrates, Nietzsche, Simone de Beauvoir and 14 more, right in your browser. Free, with no sign-up. Your camera never leaves your device.',
        'Pick a philosopher, start your camera, and take a photo. Save it plain, or as a Polaroid, a photo booth strip or a postcard.',
        ...FACE_QUESTIONS.map(([question, answer]) => `${question} ${answer}`),
      ],
      links: CORE_LINKS,
    }),
  },
  '/search': {
    title: 'Search Philosophers, Quotes, Ebooks & Audiobooks',
    description: 'Search across philosophers, primary quotes, key ideas, free ebooks, and word-synced audiobooks.',
    canonical: `${SITE}/search`,
    bodyHTML: fallbackBody({
      heading: 'Search Philosophers',
      paragraphs: ['Find philosophers, quotes, key ideas, free classic ebooks, and synced audiobooks.'],
      links: CORE_LINKS,
    }),
  },
};

// Every address the app has a page for: the routes in src/App.tsx (meta.test.js checks that the two agree).
const APP_ROUTES = [
  '/', '/library', '/library/:slug', '/search', '/search/:searchTerm', '/search/compare', '/search/compare/:slug', '/map',
  '/philosophize', '/gallery', '/gallery/:slug', '/gallery/face-filters', '/face-filters', '/timeline', '/auth', '/profile', '/profile/:username',
  '/profile/:username/ebooks', '/profile/:username/ebooks/:bookId', '/read/:bookId', '/profile/:username/keyIdeas',
  '/profile/:username/audiobooks', '/profile/:username/audiobooks/:audiobookId', '/profile/:username/full-image',
  '/profile/:username/illustration', '/profile/:username/map', '/category/:categoryId', '/quote/:quoteId', '/notifications',
  '/keyIdea/:keyIdeaId', '/compose/post',
];
// The app's router ignores case, so this does too.
const ROUTE_PATTERNS = APP_ROUTES.map((route) => new RegExp(`^${route.replace(/:[^/]+/g, '[^/]+')}$`, 'i'));
const isAppRoute = (pathname) => ROUTE_PATTERNS.some((pattern) => pattern.test(cleanPath(pathname)));

/** What a page that isn't there is sent with. */
const missingMeta = (pathname) => ({
  ...DEFAULT_META, title: 'Page not found', canonical: SITE + cleanPath(pathname), status: 404, robots: 'noindex',
});

function cleanPath(pathname) {
  let clean = (pathname || '/').split('?')[0].split('#')[0] || '/';
  if (!clean.startsWith('/')) clean = '/' + clean;
  while (clean.length > 1 && clean.endsWith('/')) clean = clean.slice(0, -1);
  return clean;
}

/** Returns dedicated SEO metadata for static app routes and /gallery/:slug items. */
function staticMetaFor(pathname) {
  const clean = cleanPath(pathname);
  if (STATIC_ROUTES[clean]) return STATIC_ROUTES[clean];

  const galleryMatch = /^\/gallery\/([^/]+)$/.exec(clean);
  if (galleryMatch) {
    const slug = decodeURIComponent(galleryMatch[1]);
    const item = loadGalleryCatalog().find((entry) => entry && entry.slug === slug);
    if (item) {
      const title = !item.people && item.person && item.title && !item.title.includes(item.person)
        ? `${item.title} — ${item.person} (3D Gallery)`
        : `${item.title || item.person} (3D Gallery)`;
      const desc = (item.description || `Interactive 3D view of ${item.title || item.person}.`).replace(/\s+/g, ' ').trim();
      const canonical = `${SITE}/gallery/${encodeURIComponent(slug)}`;
      const bareHandle = typeof item.handle === 'string' ? item.handle.replace(/^@/, '') : '';
      const people = item.people ?? [{ name: item.person, handle: bareHandle }];
      const subjects = people.filter(p => p.name).map(p => ({ '@type': 'Person', name: p.name }));
      const image = item.alt ? `${SITE}/gallery/posters/${item.file}.webp?v=${item.version}` : undefined;
      const links = [
        ...people.filter(p => p.handle).map(p => [`${p.name} profile`, `/profile/${p.handle}`]),
        ['All 3D Gallery Exhibits', '/gallery'],
        ['Philosopher Face Filters', '/face-filters'],
      ];
      return {
        title,
        description: desc.length > 300 ? desc.slice(0, 297).replace(/\s+\S*$/, '') + '…' : desc,
        canonical,
        ...(image && { image, imageAlt: item.alt, imageWidth: 740, imageHeight: 740 }),
        type: 'article',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'VisualArtwork',
          name: item.title || item.person,
          description: desc,
          url: canonical,
          image,
          about: subjects.length > 1 ? subjects : subjects[0],
        },
        bodyHTML: fallbackBody({
          heading: item.title || item.person,
          paragraphs: [desc],
          links,
        }),
      };
    }
  }

  if (clean === '/search/compare') return allComparisonsMeta();
  const compareMatch = /^\/search\/compare\/([^/]+)$/.exec(clean);
  if (compareMatch) {
    const page = loadComparisons().find((entry) => entry && entry.slug === compareMatch[1]);
    if (page) return compareMeta(page);
    return missingMeta(clean);
  }

  if (!isAppRoute(clean)) return missingMeta(clean);
  return { ...DEFAULT_META, canonical: SITE + (clean === '/' ? '' : clean) };
}

/** Fills gaps in what the API sent with the site defaults, and drops anything that isn't the expected shape. */
function normalize(meta, pathname) {
  const source = meta && typeof meta === 'object' ? meta : {};
  const text = (value, fallback) => (typeof value === 'string' && value.trim() ? value.trim() : fallback);
  const number = (value) => (Number.isInteger(value) && value > 0 ? value : null);
  const image = isHttpUrl(source.image) ? source.image : DEFAULT_META.image;
  const ownImage = image === source.image;
  const clean = cleanPath(pathname);
  return {
    title: text(source.title, DEFAULT_META.title),
    // The name on a link's card, where the page's own title is too long for one line of it.
    shareTitle: text(source.shareTitle, text(source.title, DEFAULT_META.title)),
    description: text(source.description, DEFAULT_META.description),
    image,
    imageWidth: ownImage ? number(source.imageWidth) : DEFAULT_META.imageWidth,
    imageHeight: ownImage ? number(source.imageHeight) : DEFAULT_META.imageHeight,
    imageAlt: text(source.imageAlt, DEFAULT_META.imageAlt),
    type: /^[a-z.]+$/.test(source.type || '') ? source.type : DEFAULT_META.type,
    canonical: isHttpUrl(source.canonical) ? source.canonical : SITE + (clean === '/' ? '' : clean),
    card: source.card === 'summary' || source.card === 'summary_large_image' ? source.card : null,
    robots: typeof source.robots === 'string' && /^[a-z,\s-]+$/i.test(source.robots.trim()) ? source.robots.trim() : null,
    activity: isHttpUrl(source.activity) ? source.activity : null,
    jsonLd: safeJsonLd(source.jsonLd),
    bodyHTML: typeof source.bodyHTML === 'string' && source.bodyHTML.trim() ? source.bodyHTML.trim() : null,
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
    m.robots ? `<meta name="robots" content="${e(m.robots)}" />` : null,
    `<link rel="canonical" href="${e(m.canonical)}" />`,
    `<meta property="og:site_name" content="Philosophers" />`,
    `<meta property="og:type" content="${e(m.type)}" />`,
    `<meta property="og:url" content="${e(m.canonical)}" />`,
    `<meta property="og:title" content="${e(m.shareTitle)}" />`,
    `<meta property="og:description" content="${e(m.description)}" />`,
    `<meta property="og:image" content="${e(m.image)}" />`,
    m.imageWidth ? `<meta property="og:image:width" content="${m.imageWidth}" />` : null,
    m.imageHeight ? `<meta property="og:image:height" content="${m.imageHeight}" />` : null,
    `<meta property="og:image:alt" content="${e(m.imageAlt)}" />`,
    `<meta name="twitter:card" content="${card}" />`,
    `<meta name="twitter:title" content="${e(m.shareTitle)}" />`,
    `<meta name="twitter:description" content="${e(m.description)}" />`,
    `<meta name="twitter:image" content="${e(m.image)}" />`,
    `<meta name="twitter:image:alt" content="${e(m.imageAlt)}" />`,
    // Messages shows a page with this link as a post, with the description as its text (Apple TN3156).
    m.activity ? `<link rel="alternate" type="application/activity+json" href="${e(m.activity)}" />` : null,
    m.jsonLd ? `<script type="application/ld+json">${m.jsonLd}</script>` : null,
  ];
  return lines.filter(Boolean).join('');
}

/** index.html with a page's tags, title, JSON-LD, and crawler fallback body in place of the defaults. */
function inject(html, meta, pathname) {
  const start = START.exec(html);
  const end = END.exec(html);
  if (!start || !end || end.index < start.index) return html;
  const m = normalize(meta, pathname);
  const title = m.title === DEFAULT_META.title ? m.title : `${m.title} — Philosophers`;
  const withTags = html.slice(0, start.index + start[0].length) + renderTags(m) + html.slice(end.index);
  // A function, so "$" in a title is not read as a replacement pattern.
  let out = withTags.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(title)}</title>`);
  if (m.bodyHTML && ROOT_DIV.test(out)) {
    out = out.replace(ROOT_DIV, () => `<div id="root">${m.bodyHTML}</div>`);
  }
  return out;
}

module.exports = {
  SITE,
  START,
  END,
  DEFAULT_META,
  hasOwnMeta,
  staticMetaFor,
  gallerySlugs,
  compareSlugs,
  enrichProfileMeta,
  APP_ROUTES,
  isAppRoute,
  missingMeta,
  escapeHtml,
  normalize,
  renderTags,
  inject,
};
