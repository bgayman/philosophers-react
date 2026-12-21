import catalog from '../catalog.json';

export const filtersSlug = 'face-filters';
export const filtersPath = '/gallery/' + filtersSlug;

// Same thirteen masks as ARViewController. Reuse the gallery's names and profile handles.
export const masks = [
  'socrates', 'nietzsche', 'debeauvoir', 'fanon', 'goldman', 'sartre', 'plato',
  'bentham', 'foucault', 'descartes', 'mill', 'heidegger', 'hobbes',
].flatMap(id => {
  const slug = id === 'bentham' ? 'auto-icon' : id + '-portrait';
  const entry = catalog.find(item => item.slug === slug);
  if (!entry) return [];
  return { id, name: entry.person, handle: entry.handle, thumbnail: '/gallery/faces/' + id + '.webp' };
});

export type Mask = typeof masks[number];
export const filterLink = (mask: Mask) => filtersPath + '?mask=' + mask.id;
