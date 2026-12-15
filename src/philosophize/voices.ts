import { gql } from '@apollo/client';
import { PhilosophizeVoicesQuery } from '../gql/graphql';
import { API_BASE } from '../account/passkeyApi';

export const VOICES = gql`
  query PhilosophizeVoices {
    allPhilosophers {
      id
      name
      school
      images {
        thumbnailIllustrations { thumbnailIll150x150 }
        illustrations { ill500x500 }
      }
    }
  }
`;

export type CatalogVoice = PhilosophizeVoicesQuery['allPhilosophers'][number];

export interface Voice {
  id: string;
  name: string;
  short: string;
  school: string;
  portrait: string;
  sharePortrait: string;
}

export interface Turn {
  speaker: Voice;
  text: string;
}

// Keep the iOS picker’s featured order.
const featured = [
  'Martin Heidegger', 'Immanuel Kant', 'Georg Wilhelm Friedrich Hegel', 'Friedrich Nietzsche',
  'Socrates', 'Plato', 'Aristotle', 'René Descartes', 'Søren Kierkegaard', 'Jean-Paul Sartre',
  'Albert Camus', 'Ludwig Wittgenstein', 'Marcus Aurelius',
];
// Snapshot of SymposiumPairing.suggestedPairings from the app's two catalogs and links.json.
// The web API exposes individual idea details but no complete graph. Avoid fetching every idea here.
const pairings = [
  ['Plato', 'Aristotle', 'Rivals'],
  ['Socrates', 'Plato', 'Kindred'],
  ['Georg Wilhelm Friedrich Hegel', 'Søren Kierkegaard', 'Rivals'],
  ['Martin Heidegger', 'Jean-Paul Sartre', 'Kindred'],
  ['Friedrich Nietzsche', 'Jean-Paul Sartre', 'Kindred'],
  ['Socrates', 'Marcus Aurelius', 'Rivals'],
  ['Søren Kierkegaard', 'Friedrich Nietzsche', 'Rivals'],
  ['Immanuel Kant', 'Ludwig Wittgenstein', 'Kindred'],
  ['Immanuel Kant', 'Martin Heidegger', 'Rivals'],
  ['Aristotle', 'Ludwig Wittgenstein', 'Kindred'],
  ['Georg Wilhelm Friedrich Hegel', 'Karl Marx', 'Kindred'],
  ['René Descartes', 'George Berkeley', 'Rivals'],
] as const;

function shortName(name: string) {
  if (name === 'W. E. B. Du Bois') return 'Du Bois';
  if (name.includes(' of ')) return name.split(' of ')[0];
  return name.split(' ').pop() || name;
}

export function voiceCatalog(rows: CatalogVoice[]) {
  const byName = new Map<string, Voice>();
  const voices = [...rows]
    .sort((a, b) => shortName(a.name).localeCompare(shortName(b.name), 'en'))
    .map(({ id, name, school, images }) => {
      const path = images.thumbnailIllustrations.thumbnailIll150x150;
      const voice = {
        id: id ?? name, name, school: school ?? '', short: shortName(name),
        portrait: new URL(path, API_BASE).href,
        sharePortrait: new URL(images.illustrations.ill500x500, API_BASE).href,
      };
      byName.set(name, voice);
      return voice;
    });
  const rank = (voice: Voice) => featured.includes(voice.name) ? featured.indexOf(voice.name) : featured.length;
  voices.sort((a, b) => rank(a) - rank(b));
  const suggestions = pairings.flatMap(([a, b, relation]) => {
    const first = byName.get(a), second = byName.get(b);
    return first && second ? [{ first, second, relation }] : [];
  });
  return { voices, byName, suggestions };
}

function normalize(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ø/g, 'o');
}

export function filterVoices(voices: Voice[], search: string): Voice[] {
  const query = normalize(search.trim());
  return query ? voices.filter(v => normalize(v.name).includes(query) || normalize(v.school).includes(query)) : voices;
}
