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

/** The comparisons' place on Explore: the first two, and the way to all of them. */
export default function CompareEntry() {
  return <section className="compare-entries">
    <header>
      <h2>Comparisons</h2>
      <Link to="/search/compare">View all</Link>
    </header>
    {(comparisons as Comparison[]).slice(0, SHOWN).map(page => (
      <Link key={page.slug} to={`/search/compare/${page.slug}`} className="compare-entry">
        <span className="compare-entry-faces">
          {page.sides.map(side => <img key={side.handle} src={API_BASE + side.portrait} alt="" width={40} height={40} style={{ background: backgroundColors[side.color] }} />)}
        </span>
        <span className="compare-entry-words">
          <strong>{page.title}</strong>
          <small>{page.disputes.length} disagreements, in their own words</small>
        </span>
        <FontAwesomeIcon color="var(--text-muted)" icon={faChevronRight} />
      </Link>
    ))}
  </section>;
}
