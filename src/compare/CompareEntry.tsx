import React from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronRight } from '@fortawesome/free-solid-svg-icons';
import comparisons from './comparisons.json';
import { Comparison } from './Compare';
import backgroundColors from '../backgroundColor';
import { API_BASE } from '../account/passkeyApi';
import './CompareEntry.css';

const SHOWN = 2;

const Row = ({ page }: { page: Comparison }) => (
  <Link to={`/search/compare/${page.slug}`} className="compare-entry">
    <span className="compare-entry-faces">
      {page.sides.map(side => <img key={side.handle} src={API_BASE + side.portrait} alt="" width={40} height={40} style={{ background: backgroundColors[side.color] }} />)}
    </span>
    <span className="compare-entry-words">
      <strong>{page.title}</strong>
      <small>{page.disputes.length} disagreements, in their own words</small>
    </span>
    <FontAwesomeIcon color="var(--text-muted)" icon={faChevronRight} />
  </Link>
);

const Section = ({ pages, className = '' }: { pages: Comparison[]; className?: string }) => (
  <section className={`compare-entries ${className}`.trim()}>
    <header>
      <h2>Comparisons</h2>
      <Link to="/search/compare">View all</Link>
    </header>
    {pages.map(page => <Row key={page.slug} page={page} />)}
  </section>
);

/** The comparisons a philosopher is in, at the foot of their profile. */
export function ProfileComparisons({ username }: { username: string }) {
  const handle = username.replace(/^@/, '').toLowerCase();
  const pages = (comparisons as Comparison[]).filter(page => page.sides.some(side => side.handle.toLowerCase() === handle));
  return pages.length ? <div className="profile-comparisons"><Section pages={pages} className="on-profile" /></div> : null;
}

/** The comparisons' place on Explore: the first two, and the way to all of them. */
export default function CompareEntry() {
  return <Section pages={(comparisons as Comparison[]).slice(0, SHOWN)} />;
}
