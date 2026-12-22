import catalog from '../catalog.json';

export const filtersSlug = 'face-filters';
export const filtersPath = '/gallery/' + filtersSlug;

// Keep the app's picker order. Several masks share a setting.
const settings = {
  socrates: 'athens',
  nietzsche: 'alps',
  debeauvoir: 'salon',
  fanon: 'martinique',
  goldman: 'tenements',
  sartre: 'salon',
  plato: 'athens',
  bentham: 'panopticon',
  foucault: 'panopticon',
  descartes: 'fireside',
  mill: 'westminster',
  heidegger: 'forest',
  hobbes: 'shire',
} as const;

const places = {
  athens: 'Ancient Athens', alps: 'Sils Maria', salon: 'Parisian salon',
  martinique: 'Martinique', tenements: 'Lower East Side', panopticon: 'Panopticon',
  fireside: 'By the fire', westminster: 'Westminster', forest: 'Black Forest', shire: 'The Shire',
};

export const masks = Object.entries(settings).flatMap(([id, background]) => {
  const slug = id === 'bentham' ? 'auto-icon' : id + '-portrait';
  const entry = catalog.find(item => item.slug === slug);
  if (!entry) return [];
  return { id, name: entry.person, handle: entry.handle, thumbnail: '/gallery/faces/' + id + '.webp',
    background, place: places[background] };
});

export type Mask = typeof masks[number];
export const filterLink = (mask: Mask) => filtersPath + '?mask=' + mask.id;
