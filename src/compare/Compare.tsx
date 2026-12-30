import React from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faArrowUpFromBracket, faWandMagicSparkles } from '@fortawesome/free-solid-svg-icons';
import usePageTitle from '../usePageTitle';
import NotFound from '../NotFound';
import IconButton from '../IconButton';
import ListenControl from './ListenControl';
import comparisons from './comparisons.json';
import backgroundColors from '../backgroundColor';
import '../Hardback.css';
import './Compare.css';

const API_BASE = 'https://philosophersapi.com';

// The page's words live in comparisons.json, which the server also reads to write the same page for crawlers
// (server/meta.js). Every passage is quoted as its book in the library prints it.
interface Side { name: string; handle: string; life: string; portrait: string; color: keyof typeof backgroundColors }
/** Keeps "part 2" or "section VII" on one line. */
const keepNumbers = (text: string) => text.replace(/ (?=(\d+|[IVX]+(-[IVX]+)?)(,|\)|$))/g, '\u00a0');

/** A hyphenated word ('self-interest') stays on one line of a heading. */
const keepWords = (text: string) => text.split(/(\S+-\S+)/).map((part, i) => (i % 2 ? <span key={i} style={{ whiteSpace: 'nowrap' }}>{part}</span> : part));

interface Passage {
  side: number;
  work: string;
  place: string;
  text: string;
  /** Set when the work's own recording leaves this part out and another recording has it. */
  audiobookId?: string;
}
interface Dispute {
  id: string;
  title: string;
  question: string;
  passages: Passage[];
  engagement: string;
  engagementNote: string;
  stake: string;
}
interface Work {
  slug: string;
  side: number;
  title: string;
  translator?: string;
  bookId: number;
  /** Left out while the library has no recording of the book: its quotes then show no Audiobook link. */
  audiobookId?: string;
}
export interface Comparison {
  slug: string;
  title: string;
  headline: string;
  description: string;
  /** The page read aloud, public/audio/compare/<slug>.mp3. Written by scripts/compare/narrate.py. */
  audio?: { seconds: number; version: string };
  sides: Side[];
  intro: string[];
  facts: string[][];
  disputes: Dispute[];
  debate: { first: string; second: string; question: string };
  works: Work[];
}

/** The reader finds a passage by its opening words; a short run keeps the link readable. */
export function readerLink(bookId: number, text: string): string {
  const opening = text.split(/\s+/).slice(0, 12).join(' ');
  return `/read/${bookId}?find=${encodeURIComponent(opening)}`;
}

export function debateLink({ first, second, question }: Comparison['debate']): string {
  return '/philosophize?' + new URLSearchParams({ first, second, q: question }).toString();
}

/** Each side has its own colour, chosen in comparisons.json, behind its portrait and beside its passages. */
export const sideColor = (side: Side) => ({ '--side': backgroundColors[side.color] }) as React.CSSProperties;

const Portrait: React.FC<{ side: Side; size: number }> = ({ side, size }) => (
  <img className="cmp-portrait" src={API_BASE + side.portrait} alt="" width={size} height={size} loading="lazy" />
);

/** The same bar as the app's other detail pages: back, the title, share. `up` is where back goes with no page before. */
export const Bar: React.FC<{ title: string; up: string; share?: boolean }> = ({ title, up, share }) => {
  const navigate = useNavigate();
  const location = useLocation();
  // Someone who arrived straight from a search engine has nothing on this site to go back to, so back goes up a
  // page instead, and says so, or back from there would only return here.
  const back = () => location.key === 'default' || location.state?.wentUp
    ? navigate(up, { replace: true, state: { wentUp: true } })
    : navigate(-1);
  const handleShare = () => {
    const url = window.location.href;
    if (navigator.share) navigator.share({ title, url }).catch(() => undefined);
    else navigator.clipboard?.writeText(url).catch(() => undefined);
  };
  return (
    <header className="cmp-bar">
      <IconButton onClick={back} accessibilityLabel="Back">
        <FontAwesomeIcon icon={faArrowLeft} size="lg" />
      </IconButton>
      <strong className={title.length > 20 ? 'is-long' : undefined}>{title}</strong>
      {share && (
        <IconButton onClick={handleShare} accessibilityLabel="Share">
          <FontAwesomeIcon icon={faArrowUpFromBracket} size="lg" />
        </IconButton>
      )}
    </header>
  );
};

const Compare: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const page = (comparisons as Comparison[]).find(entry => entry.slug === slug);
  usePageTitle(page?.headline);

  if (!page) return <NotFound />;

  const works = new Map(page.works.map(work => [work.slug, work]));
  const jump = (event: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <main className="compare">
      <Bar title={page.title} up="/search/compare" share />
      <article className="cmp-body">
        <div className="cmp-faces">
          {page.sides.map(side => (
            <Link key={side.handle} to={`/profile/${side.handle}`} style={sideColor(side)}>
              <Portrait side={side} size={84} />
              <strong>{side.name}</strong>
              <small>{side.life}</small>
            </Link>
          ))}
        </div>
        <h1>{page.headline.replace(/: (\w+) /, ': $1\u00a0')}</h1>{/* Keeps "five disagreements" on one line. */}
        {page.audio && (
          <ListenControl src={`/audio/compare/${page.slug}.mp3?v=${page.audio.version}`} seconds={page.audio.seconds} />
        )}
        {page.intro.map(paragraph => <p key={paragraph} className="cmp-intro">{paragraph}</p>)}

        <nav className="cmp-jump" aria-label="The five disagreements">
          <ol>
            {page.disputes.map(dispute => (
              <li key={dispute.id}>
                <a href={`#${dispute.id}`} onClick={event => jump(event, dispute.id)}>
                  <strong>{dispute.title}</strong>
                  <span>{dispute.question}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {page.disputes.map((dispute, index) => (
          <section key={dispute.id} id={dispute.id} className="cmp-dispute">
            <p className="cmp-kicker">{index + 1}. {dispute.title}</p>
            <h2>{keepWords(dispute.question)}</h2>
            {dispute.passages.map(passage => {
              const side = page.sides[passage.side];
              const work = works.get(passage.work);
              if (!side || !work) return null;
              const audiobookId = passage.audiobookId ?? work.audiobookId;
              return (
                <figure key={passage.text} className="cmp-passage" style={sideColor(side)}>
                  <blockquote>{passage.text}</blockquote>
                  <figcaption>
                    <Portrait side={side} size={32} />
                    <span>
                      <strong>{side.name}</strong>, <Link to={`/library/${work.slug}`}><cite>{keepNumbers(work.title)}</cite></Link>, {keepNumbers(passage.place)}
                      {work.translator && <small>Translated by {work.translator}</small>}
                    </span>
                  </figcaption>
                  <div className="cmp-actions">
                    <Link to={readerLink(work.bookId, passage.text)}>Read in context</Link>
                    {/* The recording is on the profile of the book's author, who may not be the person quoted. */}
                    {audiobookId && <Link to={`/profile/${(page.sides[work.side] ?? side).handle}/audiobooks/${audiobookId}`}>Audiobook</Link>}
                  </div>
                </figure>
              );
            })}
            <p className="cmp-note">
              <em className={dispute.engagement === 'direct' ? 'is-direct' : undefined}>
                {dispute.engagement === 'direct' ? 'A direct reply' : 'Not a direct reply'}
              </em>
              {dispute.engagementNote}
            </p>
            <p className="cmp-stake">{dispute.stake}</p>
          </section>
        ))}

        <section>
          <h2>At a glance</h2>
          <table className="cmp-facts">
            <thead>
              <tr><td></td>{page.sides.map(side => <th key={side.handle} scope="col">{side.name}</th>)}</tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Lived</th>
                {page.sides.map(side => <td key={side.handle}>{side.life}</td>)}
              </tr>
              {page.facts.map(([label, ...cells]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {cells.map(cell => <td key={cell}>{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h2>{page.works.some(work => work.audiobookId) ? 'Read and hear the sources' : 'Read the sources'}</h2>
          <p className="cmp-intro">
            {page.works.every(work => work.audiobookId)
              ? 'Every book quoted above is free to read here, with an audiobook that follows the text.'
              : !page.works.some(work => work.audiobookId) ? 'Every book quoted above is free to read here.'
              : `Every book quoted above is free to read here, ${page.works.filter(work => work.audiobookId).length * 2 > page.works.length ? 'most' : 'some'} with an audiobook that follows the text.`}
          </p>
          <ul className="cmp-works">
            {page.works.map(work => (
              <li key={work.slug}>
                <Link to={`/library/${work.slug}`}>
                  <span className="hardback">
                    <img src={`${API_BASE}/Images/Gutenberg/Thumbnails/600/${work.bookId}.jpg`} alt="" loading="lazy" />
                  </span>
                  <strong>{keepNumbers(work.title)}</strong>
                  <small>{page.sides[work.side]?.name}</small>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="cmp-debate">
          <h2>Stage this debate</h2>
          <p>Philosophize writes a dialogue between the two on a question you choose. It is AI-generated, unlike the passages above.</p>
          <Link to={debateLink(page.debate)}>
            <FontAwesomeIcon icon={faWandMagicSparkles} />{page.debate.first} and {page.debate.second} on “{page.debate.question.replace(/“/g, '‘').replace(/”/g, '’')}”
          </Link>
        </section>

        <p className="cmp-more"><Link to="/search/compare">More comparisons</Link></p>
      </article>
    </main>
  );
};

export default Compare;
