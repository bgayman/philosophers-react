import React from 'react';
import { createHash } from 'crypto';
import { existsSync, readFileSync } from 'fs';
import { MemoryRouter } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import catalog from './catalog.json';
import { assetURL, GalleryLinks, people } from './Entry';

const pieces = [
  { slug: 'black-swan', title: 'The Black Swan', names: ['David Hume', 'John Stuart Mill', 'Karl Popper'] },
  { slug: 'trolley-problem', title: 'The Trolley Problem', names: ['Jeremy Bentham', 'John Stuart Mill', 'Immanuel Kant'] },
];

test.each(pieces)('$title links from each philosopher’s profile', ({ slug, title, names }) => {
  const piece = catalog.find(item => item.slug === slug)!;
  expect(people(piece).map(person => person.name)).toEqual(names);
  for (const { handle } of people(piece)) {
    const { unmount } = render(<MemoryRouter><GalleryLinks username={handle} /></MemoryRouter>);
    expect(screen.getByRole('link', { name: title + ' in 3D' })).toHaveAttribute('href', '/gallery/' + slug);
    unmount();
  }
});

test.each(pieces)('$title cache key covers its web model, AR file and preview', ({ slug }) => {
  const piece = catalog.find(item => item.slug === slug)!;
  const digest = createHash('sha256');
  for (const type of ['glb', 'usdz', 'webp'] as const) {
    const [path, version] = assetURL(piece, type).split('?v=');
    expect(version).toBe(piece.version);
    digest.update(readFileSync('public' + path));
  }
  expect(piece.version).toBe(digest.digest('hex').slice(0, 12));
});

test('other pieces keep their single author', () => {
  const cave = catalog.find(item => item.slug === 'the-cave')!;
  expect(people(cave)).toEqual([{ name: 'Plato', handle: '@plato' }]);
});

test('every piece has its model, AR file and poster', () => {
  for (const item of catalog) {
    for (const path of ['models/' + item.file + '.glb', 'ar/' + item.file + '.usdz', 'posters/' + item.file + '.webp']) {
      expect(existsSync('public/gallery/' + path)).toBe(true);
    }
  }
});
