import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import CompareEntry, { ProfileComparisons } from './CompareEntry';
import Comparisons from './Comparisons';
import Compare, { Comparison, debateLink, readerLink } from './Compare';
import * as player from '../audiobook/AudiobookPlayerContext';
import comparisons from './comparisons.json';
import backgroundColors from '../backgroundColor';

const pages = comparisons as Comparison[];
const setPlaybackRate = jest.fn();
const togglePlayPause = jest.fn();
let bookPlaying = false;
beforeEach(() => {
  bookPlaying = false;
  jest.spyOn(player, 'useAudiobookPlayer').mockImplementation(() =>
    ({ isPlaying: bookPlaying, togglePlayPause, playbackRate: 1.5, setPlaybackRate }) as any);
});
afterEach(() => jest.restoreAllMocks());

const open = (path: string) => render(
  <MemoryRouter initialEntries={[path]}>
    <Routes><Route path="/search/compare/:slug" element={<Compare />} /><Route path="/search/compare" element={<Comparisons />} /><Route path="/search" element={<CompareEntry />} /></Routes>
  </MemoryRouter>);

test('every passage names a book on the page and a philosopher', () => {
  for (const page of pages) {
    const works = new Set(page.works.map(work => work.slug));
    for (const dispute of page.disputes) {
      expect(new Set(dispute.passages.map(passage => passage.side)).size).toBe(page.sides.length);
      for (const passage of dispute.passages) {
        expect(works.has(passage.work)).toBe(true);
        expect(page.sides[passage.side]).toBeDefined();
      }
    }
  }
});

test('each side has a palette colour, and no two comparisons share a pair', () => {
  const pairs = pages.map(page => page.sides.map(side => side.color).sort());
  for (const pair of pairs) {
    expect(new Set(pair).size).toBe(pair.length);
    for (const color of pair) expect(backgroundColors[color]).toBeDefined();
  }
  expect(new Set(pairs.map(String)).size).toBe(pages.length);
});

test('a passage opens in its book, and the debate opens with both speakers seated', () => {
  open('/search/compare/plato-vs-aristotle');
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Plato vs Aristotle');
  expect(screen.getByText(/the idea of good appears last of all/)).toBeInTheDocument();
  const links = screen.getAllByRole('link', { name: 'Read in context' }).map(link => link.getAttribute('href'));
  expect(links).toContain('/read/1497?find=in%20the%20world%20of%20knowledge%20the%20idea%20of%20good%20appears%20last%20of');
  expect(readerLink(1643, 'one  two\nthree')).toBe('/read/1643?find=one%20two%20three');
  expect(debateLink(pages[0].debate)).toBe('/philosophize?first=Plato&second=Aristotle&q=Is+there+one+Good+behind+every+good+thing%3F');
});

test('all comparisons are listed by when the elder philosopher was born', () => {
  open('/search/compare');
  const listed = screen.getAllByRole('link').map(link => link.getAttribute('href')!.split('/compare/')[1]);
  const early = ['plato-vs-aristotle', 'marcus-aurelius-vs-seneca', 'augustine-vs-aquinas', 'hobbes-vs-locke', 'hobbes-vs-rousseau', 'descartes-vs-nietzsche', 'hume-vs-kant'];
  expect(listed.filter(slug => early.includes(slug))).toEqual(early);
  expect(listed.filter(Boolean)).toHaveLength(pages.length);
});

test('an unknown address says so', () => {
  open('/search/compare/nobody-vs-no-one');
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Diogenes looked everywhere.');
  expect(screen.getByRole('link', { name: 'Back to daylight' })).toHaveAttribute('href', '/');
});

test('with no page before, back goes up to all comparisons, then to Explore', () => {
  open('/search/compare/plato-vs-aristotle');
  fireEvent.click(screen.getByRole('button', { name: 'Back' }));
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Philosophers compared');
  fireEvent.click(screen.getByRole('button', { name: 'Back' }));
  expect(screen.getByRole('link', { name: 'View all' })).toBeInTheDocument();
});

test('Explore shows two comparisons at most, and View all shows every one', () => {
  open('/search');
  const shown = () => screen.getAllByRole('link').map(link => link.getAttribute('href')).filter(href => href?.startsWith('/search/compare/'));
  expect(shown()).toEqual(pages.slice(0, 2).map(page => `/search/compare/${page.slug}`));
  fireEvent.click(screen.getByRole('link', { name: 'View all' }));
  expect(shown().sort()).toEqual(pages.map(page => `/search/compare/${page.slug}`).sort());
});

test('Listen plays at the chosen speed and stops an audiobook', () => {
  const play = jest.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
  bookPlaying = true;
  jest.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
  open('/search/compare/plato-vs-aristotle');
  fireEvent.click(screen.getByRole('button', { name: 'Listen' }));
  expect(togglePlayPause).toHaveBeenCalledTimes(1);
  expect(play).toHaveBeenCalledTimes(1);
  expect((play.mock.instances[0] as unknown as HTMLAudioElement).playbackRate).toBe(1.5);
  fireEvent.change(screen.getByLabelText('Playback speed'), { target: { value: '2' } });
  expect(setPlaybackRate).toHaveBeenCalledWith(2);
});

test('a profile lists the comparisons its philosopher is in, and nothing for anyone else', () => {
  const rows = (username: string) => {
    const { container, unmount } = render(<MemoryRouter><ProfileComparisons username={username} /></MemoryRouter>);
    const links = Array.from(container.querySelectorAll('.compare-entry')).map(link => link.getAttribute('href'));
    unmount();
    return links;
  };
  for (const side of pages.flatMap(page => page.sides)) {
    const expected = pages.filter(page => page.sides.some(other => other.handle === side.handle)).map(page => `/search/compare/${page.slug}`);
    expect(rows('@' + side.handle)).toEqual(expected);
  }
  expect(rows('@cynical')).toEqual([]);
});
