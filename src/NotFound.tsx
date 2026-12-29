import React, { useContext, useEffect, useLayoutEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import usePageTitle from './usePageTitle';
import './NotFound.css';

/** Tells the app to put its sidebars and tab bar away while this page shows. */
export const PageAlone = React.createContext<(alone: boolean) => void>(() => {});

// Each has a looping public/not-found/<name>.svg and a <name>-still.svg.
export const scenes = [
  {
    name: 'diogenes', title: 'Diogenes looked everywhere.', line: 'No honest man. No page, either.', home: 'Back to daylight',
    alt: 'Diogenes at night, holding up a lantern and shading his eyes. The stars above him spell 404.',
  },
  {
    name: 'sisyphus', title: 'This page rolled back down the hill.', line: 'One must imagine you happy.', home: 'Give up and go home',
    alt: 'Sisyphus pushing a boulder marked 404 up a hill.',
  },
  {
    name: 'plato', title: 'You’re looking at the shadow of a page.', line: 'The real one is in the world of Forms.', home: 'Leave the cave',
    alt: 'Plato in a cave, pointing to the shadow of a page marked 404 on the wall. Outside, an olive tree stands in the sun.',
  },
  {
    name: 'sartre', title: 'No exit.', line: 'Hell is other people’s links.', home: 'Actually, there’s an exit',
    alt: 'Jean-Paul Sartre glances at the rattling handle of door 404. The door stays shut under a No Exit sign.',
  },
  {
    name: 'nietzsche', title: 'You gazed into the 404.', line: 'It gazed back.', home: 'Back away slowly',
    alt: 'Nietzsche stands beside a chasm that forms the zero in 404. Two eyes in the darkness look back at you.',
  },
];

// Question marks in the empty space: [across, down, size, turn]. On a wide window they stand either side, measured in
// pixels from the middle and per cent of the height; on a narrow one, above and below, in per cent of the width and
// pixels from the top (or, below zero, from the bottom).
const wideMarks = [
  [-250, 5, 54, -14], [-420, 13, 120, 12], [-560, 30, 64, -20], [-400, 42, 44, 18], [-500, 56, 150, -10], [-390, 76, 70, 16],
  [-560, 86, 52, -24], [-330, 91, 40, 8], [-700, 10, 90, -8], [-760, 44, 110, 20], [-690, 72, 60, 10], [-880, 24, 56, -16], [-900, 66, 130, -12], [-820, 90, 74, 14],
  [260, 7, 46, 16], [400, 8, 70, -12], [530, 20, 130, 14], [390, 36, 56, -18], [560, 48, 48, 10], [440, 62, 110, 18],
  [560, 78, 72, -14], [350, 85, 60, -8], [460, 93, 42, 22], [700, 8, 60, 18], [720, 36, 100, -14], [700, 64, 54, 12], [860, 18, 120, 10], [900, 52, 66, -20], [840, 84, 96, 8],
];
const narrowMarks = [
  [10, 44, 62, -14], [31, 84, 34, 12], [50, 36, 44, -8], [71, 80, 40, 18], [89, 46, 70, 14], [6, 142, 36, 16], [95, 138, 34, -18],
  [9, -52, 66, 12], [30, -92, 36, -16], [50, -40, 48, 10], [70, -94, 34, -10], [90, -54, 62, -14], [6, -138, 34, -20], [94, -140, 40, 16],
];
const Marks: React.FC = () => (
  <div aria-hidden="true" className="not-found-marks">
    {wideMarks.map(([x, y, size, turn]) => (
      <span key={`${x} ${y}`} className="is-wide" style={{ left: `calc(50% + ${x}px)`, top: `${y}%`, fontSize: size, rotate: `${turn}deg` }}>?</span>
    ))}
    {narrowMarks.map(([x, y, size, turn]) => (
      <span key={`${x} ${y}`} className={y < 0 ? 'is-narrow is-low' : 'is-narrow'}
        style={{ left: `${x}%`, top: y < 0 ? `calc(100% - ${-y}px)` : y, fontSize: size, rotate: `${turn}deg` }}>?</span>
    ))}
  </div>
);

const NEXT = 'notFoundScene';
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const nextScene = () => {
  try {
    return (Number(localStorage.getItem(NEXT)) || 0) % scenes.length;
  } catch {
    return 0; // Storage can be switched off.
  }
};

/**
 * Shown for an address with nothing behind it, a different scene each time. The server answers these with a 404 (see
 * isAppRoute in server/meta.js).
 */
const NotFound: React.FC = () => {
  usePageTitle('Page not found');
  const setAlone = useContext(PageAlone);
  useLayoutEffect(() => {
    setAlone(true);
    return () => setAlone(false);
  }, [setAlone]);

  const [index] = useState(nextScene);
  useEffect(() => {
    try {
      localStorage.setItem(NEXT, String((index + 1) % scenes.length));
    } catch {
      // The same scene next time, then.
    }
  }, [index]);
  const scene = scenes[index];
  const animated = `/not-found/${scene.name}.svg`;
  const still = `/not-found/${scene.name}-still.svg`;
  // WebKit can fetch img.src before React attaches it to <picture>. Match that
  // first request to the preference, then let the sources handle any changes.
  const initialSrc = window.matchMedia?.(REDUCED_MOTION).matches ? still : animated;

  return (
    <main className="not-found">
      <Marks />
      <picture>
        <source media={REDUCED_MOTION} srcSet={still} />
        <source srcSet={animated} />
        <img src={initialSrc} width={440} height={440} alt={scene.alt} />
      </picture>
      <h1>{scene.title}</h1>
      <p>{scene.line}</p>
      <Link to="/">{scene.home}</Link>
    </main>
  );
};

export default NotFound;
