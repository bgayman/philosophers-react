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
  { slug: 'berkeleys-tree', title: 'Berkeley’s Tree', names: ['George Berkeley'] },
  { slug: 'owl-of-minerva', title: 'The Owl of Minerva', names: ['Georg Wilhelm Friedrich Hegel'] },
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

const rousseau = catalog.find(item => item.slug === 'rousseau-portrait')!;

test.each([...pieces, rousseau])('$title cache key covers its web model, AR file and preview', ({ slug }) => {
  const piece = catalog.find(item => item.slug === slug)!;
  const digest = createHash('sha256');
  for (const type of ['glb', 'usdz', 'webp'] as const) {
    const [path, version] = assetURL(piece, type).split('?v=');
    expect(version).toBe(piece.version);
    digest.update(readFileSync('public' + path));
  }
  expect(piece.version).toBe(digest.digest('hex').slice(0, 12));
});

test('Rousseau’s portrait is a static model grounded at its catalog height', () => {
  const glb = readFileSync('public/gallery/models/' + rousseau.file + '.glb');
  const { animations, meshes, accessors } = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  expect(animations).toBeUndefined();
  expect(meshes).toHaveLength(1);
  expect(meshes[0].primitives).toHaveLength(1);
  const [surface] = meshes[0].primitives;
  expect(surface.targets).toBeUndefined();
  const bounds = accessors[surface.attributes.POSITION];
  expect(bounds.min[1]).toBeCloseTo(0, 5);
  expect(bounds.max[1] * 100).toBeCloseTo(rousseau.height, 2);
});

test('Berkeley’s Tree uses the same still geometry from every viewpoint', () => {
  const tree = catalog.find(item => item.slug === 'berkeleys-tree')!;
  expect(tree.handle).toBe('@BishopBerkeley');
  const glb = readFileSync('public/gallery/models/' + tree.file + '.glb');
  const { animations, meshes, accessors } = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  expect(animations).toBeUndefined();
  expect(meshes).toHaveLength(1);
  const bounds = meshes[0].primitives.map(({ attributes }: { attributes: { POSITION: number } }) =>
    accessors[attributes.POSITION]);
  expect(Math.min(...bounds.map((box: { min: number[] }) => box.min[1]))).toBeCloseTo(0, 5);
  expect(Math.max(...bounds.map((box: { max: number[] }) => box.max[1])) * 100).toBeCloseTo(tree.height, 2);
});

test('the owl’s head, wings, eyelids and breathing share one 16-second loop', () => {
  const owl = catalog.find(item => item.slug === 'owl-of-minerva')!;
  const glb = readFileSync('public/gallery/models/' + owl.file + '.glb');
  const { animations, accessors } = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  expect(animations).toHaveLength(1);
  const [loop] = animations;
  expect(loop.channels).toHaveLength(8);
  for (const { sampler } of loop.channels) {
    const times = accessors[loop.samplers[sampler].input];
    expect(times.min).toEqual([0]);
    expect(times.max).toEqual([16]);
  }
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
