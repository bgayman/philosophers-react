import catalog from '../catalog.json';

export const filtersSlug = 'face-filters';
// The filters have their own short address. They used to live under the gallery; that address redirects.
export const filtersPath = '/' + filtersSlug;
export const oldFiltersPath = '/gallery/' + filtersSlug;

// Keep the app's picker order. Every mask has its own set and label.
const settings = {
  socrates: ['athens', 'Above the Agora'],
  nietzsche: ['alps', 'Lake Sils'],
  debeauvoir: ['salon', 'Paris literary salon'],
  fanon: ['martinique', 'Fort-de-France'],
  goldman: ['tenements', 'Lower East Side'],
  sartre: ['cafe', 'Left Bank café'],
  plato: ['academy', 'Academy grove'],
  bentham: ['garden', 'London garden'],
  foucault: ['lecture', 'Paris lecture theatre'],
  descartes: ['fireside', 'By the fire'],
  mill: ['westminster', 'Westminster Bridge'],
  heidegger: ['forest', 'Black Forest hut'],
  hobbes: ['leviathan', 'The Commonwealth'],
} as const;

export const masks = Object.entries(settings).flatMap(([id, [background, place]]) => {
  const slug = id === 'bentham' ? 'auto-icon' : id + '-portrait';
  const entry = catalog.find(item => item.slug === slug);
  if (!entry) return [];
  return { id, name: entry.person, handle: entry.handle, thumbnail: '/gallery/faces/' + id + '.webp',
    background, place };
});

export type Mask = typeof masks[number];
export const filterLink = (mask: Mask) => filtersPath + '?mask=' + mask.id;
