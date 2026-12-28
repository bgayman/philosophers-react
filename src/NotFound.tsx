import React, { useContext, useLayoutEffect } from 'react';
import { Link } from 'react-router-dom';
import usePageTitle from './usePageTitle';
import './NotFound.css';

/** Tells the app to put its sidebars and tab bar away while this page shows. */
export const PageAlone = React.createContext<(alone: boolean) => void>(() => {});

/** Shown for an address with nothing behind it. The server answers these with a 404 (see isAppRoute in server/meta.js). */
const NotFound: React.FC = () => {
  usePageTitle('Page not found');
  const setAlone = useContext(PageAlone);
  useLayoutEffect(() => {
    setAlone(true);
    return () => setAlone(false);
  }, [setAlone]);
  return (
    <main className="not-found">
      <picture>
        <source media="(prefers-reduced-motion: reduce)" srcSet="/not-found/diogenes-still.svg" />
        <img src="/not-found/diogenes.svg" width={440} height={440}
          alt="Diogenes at night, holding up a lantern and shading his eyes. The stars above him spell 404." />
      </picture>
      <h1>Diogenes looked everywhere.</h1>
      <p>No honest man. No page, either.</p>
      <Link to="/">Back to daylight</Link>
    </main>
  );
};

export default NotFound;
