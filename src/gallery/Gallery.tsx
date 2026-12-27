import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faArrowRight, faCamera } from '@fortawesome/free-solid-svg-icons';
import catalog from './catalog.json';
import Viewer from './Viewer';
import { ARIcon, Exhibit, people, poster } from './Entry';
import { filtersPath, filtersSlug, masks } from './faces/masks';
import LoadingBounce from '../LoadingBounce';
import './Gallery.css';

const FaceFilters = React.lazy(() => import('./faces/FaceFilters'));
const scenes = catalog.filter(piece => piece.kind === 'object');
const portraits = catalog.filter(piece => piece.kind === 'statue');
const route = (item: Exhibit) => '/gallery/' + item.slug;

function Card({item}: {item: Exhibit}) {
  return <Link className="gallery-card" to={route(item)}>
    <img src={poster(item)} width="320" height="320" loading="lazy" alt="" />
    <strong>{item.title}</strong>
    {item.kind === 'object' && <small>{people(item).map(person => person.name).join(', ')}</small>}
  </Link>;
}

function Overview() {
  return <div className="gallery-content">
    <Link className="gallery-lead" to={route(scenes[0])} aria-label="Explore Leviathan by Thomas Hobbes in 3D">
      <img src="/gallery/leviathan.webp" alt="" width="1240" height="640" />
      <div>
        <small>Thomas Hobbes</small>
        <h2>Leviathan</h2>
        <p>A king made of the people he rules.</p>
        <span><ARIcon /> View in 3D</span>
      </div>
    </Link>
    <Link className="gallery-filters" to={filtersPath}>
      <div>
        <h2><FontAwesomeIcon icon={faCamera} /> Face filters</h2>
        <span>Try on {masks.length} masks <FontAwesomeIcon icon={faArrowRight} /></span>
      </div>
      <div className="gallery-faces">
        {['debeauvoir', 'socrates', 'fanon'].map(id =>
          <img key={id} src={'/gallery/faces/' + id + '.webp'} alt="" />)}
      </div>
    </Link>
    <h2>Scenes</h2>
    <div className="gallery-grid">{scenes.slice(1).map(item => <Card key={item.file} item={item} />)}</div>
    <h2>Portraits</h2>
    <div className="gallery-grid portraits">{portraits.map(item => <Card key={item.file} item={item} />)}</div>
  </div>;
}

function Description({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const block = useRef<HTMLParagraphElement>(null);
  // Keep short entries complete. Break longer entries at a sentence boundary.
  const end = text.search(/[.!?](?=\s|$)/);
  const collapsible = text.length > 300 && end > 0 && end < text.length - 50;
  function toggle() {
    if (expanded && block.current && block.current.getBoundingClientRect().top < 72) {
      block.current.scrollIntoView({block: 'start'});
    }
    setExpanded(!expanded);
  }
  return <p className="gallery-reading" ref={block}>
    <span id="ar-description">{collapsible && !expanded ? text.slice(0,end+1) : text}</span>
    {collapsible && <>{' '}<button onClick={toggle} type="button"
      aria-expanded={expanded} aria-controls="ar-description">{expanded ? 'Less' : 'More'}</button></>}
  </p>;
}

function Detail({item}: {item: Exhibit}) {
  return <article className="gallery-content gallery-article">
    <div className="gallery-heading">
      <h2>{item.title}</h2>
      {people(item).map(person => <Link key={person.handle} to={'/profile/' + person.handle}>
        {item.kind === 'statue' ? 'View profile' : person.name} <FontAwesomeIcon icon={faArrowRight} />
      </Link>)}
    </div>
    <Viewer key={item.file} item={item} />
    {item.description && <Description text={item.description} />}
    <p className="gallery-info">
      {item.file === 'duckRabbit' ? 'Drag or use the slider to turn' : 'Drag to rotate · Pinch or scroll to zoom'}
    </p>
  </article>;
}

export default function Gallery({ covered = false, filters = false }: { covered?: boolean; filters?: boolean }) {
  const params = useParams<{slug: string}>();
  // The face filters are mounted at their own address, outside /gallery/:slug.
  const slug = filters ? filtersSlug : params.slug;
  const isFilters = slug === filtersSlug;
  const item = catalog.find(x => x.slug===slug);
  const container = useRef<HTMLElement>(null);
  useEffect(() => {
    const original = document.title;
    document.title = (isFilters ? 'Face filters · ' : item ? item.title + ' · ' : '') + '3D Gallery · Philosophers';
    const el = container.current;
    if (el) el.scrollTop = slug ? 0 : Number(sessionStorage.getItem('gallery-scroll') || '0');
    return () => {document.title = original;};
  },[slug,item,isFilters]);
  return <main className="gallery" ref={container}
    onScroll={event => { if (!slug) sessionStorage.setItem('gallery-scroll', String(event.currentTarget.scrollTop)); }}>
    <div className="gallery-bar">
      <Link to={slug ? '/gallery' : '/search'} aria-label={slug ? 'Back to gallery' : 'Back to Explore'}>
        <FontAwesomeIcon icon={faArrowLeft} />
      </Link>
      <h1>{isFilters ? 'Face filters' : '3D Gallery'}</h1>
    </div>
    {isFilters ? <React.Suspense fallback={<LoadingBounce />}><FaceFilters covered={covered} /></React.Suspense> :
      !slug ? <Overview /> : item ? <Detail item={item} key={item.file} /> :
      <div className="gallery-content"><p>This piece isn’t in the gallery.</p><Link to="/gallery">Browse the gallery</Link></div>}
  </main>;
}
