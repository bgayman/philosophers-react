import React from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCamera, faChevronRight } from '@fortawesome/free-solid-svg-icons';
import catalog from './catalog.json';
import { filterLink, masks } from './faces/masks';
import './ARIcon.css';

export function ARIcon() {
  return <span className="gallery-ar-icon" aria-hidden="true" />;
}

export type Exhibit = typeof catalog[number];
export const people = (item: Exhibit) =>
  item.people ?? [{ name: item.person, handle: item.handle }];
const folder = { glb: 'models', usdz: 'ar', webp: 'posters' };
export const assetURL = (item: Exhibit, type: keyof typeof folder) =>
  '/gallery/' + folder[type] + '/' + item.file + '.' + type + '?v=' + item.version;
export const poster = (item: Exhibit) => assetURL(item, 'webp');

/** The gallery's place at the top of Explore: three exhibits side by side, over its name. */
export function GalleryEntry() {
  return <Link to="/gallery" style={{ display: 'block', marginBottom: 24, color: 'var(--text-primary)', textDecoration: 'none' }}>
    <span style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 3, borderRadius: 18, overflow: 'hidden' }}>
      {catalog.slice(0, 3).map(item => <img key={item.slug} src={poster(item)} alt=""
        style={{ display: 'block', width: '100%', aspectRatio: '1', objectFit: 'cover', background: 'var(--bg-subtle)' }} />)}
    </span>
    <span style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 12 }}>
      <span style={{ flex: 1 }}>
        <strong style={{ fontSize: '1.3em' }}><ARIcon /> 3D Gallery</strong>
        <span style={{ display: 'block', marginTop: 4, color: 'var(--text-muted)' }}>Scenes, portraits and face filters</span>
      </span>
      <FontAwesomeIcon color="var(--text-muted)" icon={faChevronRight} />
    </span>
  </Link>;
}

export function GalleryLinks({ username }: { username: string }) {
  const items = catalog.filter(item => people(item).some(person => person.handle === username));
  const mask = masks.find(mask => mask.handle === username);
  return items.length || mask ? <div style={{ margin: '8px 0', display: 'flex', alignItems: 'baseline', gap: '6px 16px', flexWrap: 'wrap' }}>
    {items.map(item => <Link key={item.slug} to={'/gallery/' + item.slug}
      style={{ color:'var(--accent-strong)', fontWeight: 650, textDecoration:'none', padding: '4px 0' }}>
      <ARIcon /> {item.kind === 'statue' ? 'Portrait' : item.title} in 3D
    </Link>)}
    {mask && <Link to={filterLink(mask)}
      style={{ color:'var(--accent-strong)', fontWeight: 650, textDecoration:'none', padding: '4px 0' }}>
      <FontAwesomeIcon icon={faCamera} /> Try face filter
    </Link>}
  </div> : null;
}
