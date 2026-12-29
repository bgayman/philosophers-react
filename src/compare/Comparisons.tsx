import React from 'react';
import { Link } from 'react-router-dom';
import usePageTitle from '../usePageTitle';
import { API_BASE } from '../account/passkeyApi';
import { Bar, Comparison, sideColor } from './Compare';
import comparisons from './comparisons.json';
import './Compare.css';
import './Comparisons.css';

/** The years its two philosophers were born, the elder's first. "c. 427–347 BCE" and "c. 4 BC – AD 65" both start before year 1. */
const births = (page: Comparison) =>
  page.sides.map(({ life }) => Number(life.match(/\d+/)?.[0]) * (/BC/.test(life) ? -1 : 1)).sort((a, b) => a - b);

/** Oldest first, by the elder philosopher and then the younger. The server lists them the same way (server/meta.js). */
const pages = (comparisons as Comparison[])
  .map(page => ({ page, born: births(page) }))
  .sort((a, b) => a.born[0] - b.born[0] || a.born[1] - b.born[1])
  .map(({ page }) => page);

/** Every comparison, as a card: the two philosophers on their colours, and the questions they disagree on. */
const Comparisons: React.FC = () => {
  usePageTitle('Philosophers compared, in their own words');
  return (
    <main className="compare">
      <Bar title="Comparisons" up="/search" share />
      <div className="cmp-body">
        <h1>Philosophers compared, in their own words</h1>
        <p className="cmp-intro">
          Two philosophers, the questions they disagree on, and what each of them wrote. Every passage opens in its book.
        </p>
        <ul className="cmp-all">
          {pages.map(page => (
            <li key={page.slug}>
              <Link to={`/search/compare/${page.slug}`}>
                <span className="cmp-all-sides">
                  {page.sides.map(side => (
                    <span key={side.handle} style={sideColor(side)}>
                      <img src={API_BASE + side.portrait} alt="" width={132} height={132} />
                    </span>
                  ))}
                </span>
                <span className="cmp-all-words">
                  <strong>{page.title}</strong>
                  {page.audio && <small>{Math.max(1, Math.round(page.audio.seconds / 60))} min listen</small>}
                  <span className="cmp-all-questions">
                    {page.disputes.map(dispute => <span key={dispute.id}>{dispute.question}</span>)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
};

export default Comparisons;
