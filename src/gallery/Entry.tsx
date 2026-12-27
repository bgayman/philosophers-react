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

export function GalleryEntry() {
  return <Link to="/gallery" style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24,
    color: 'var(--text-primary)', textDecoration: 'none' }}>
    <img width="66" height="66" style={{ borderRadius: 12 }} src={poster(catalog[0])} alt="" />
    <div style={{ flex: 1 }}>
      <strong style={{fontSize:'1.16em'}}><ARIcon /> 3D Gallery</strong>
      <div style={{ marginTop: 4, color: 'var(--text-muted)' }}>Scenes, portraits and face filters</div>
    </div>
    <FontAwesomeIcon color="var(--text-muted)" icon={faChevronRight} />
  </Link>;
}

export function GalleryLinks({ username }: { username: string }) {
  const items = catalog.filter(item => people(item).some(person => person.handle === username));
  const mask = masks.find(mask => mask.handle === username);
  return items.length || mask ? <div style={{ margin: '8px 0', display: 'flex', gap: '6px 16px', flexWrap: 'wrap' }}>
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
