import React from 'react';
import { ApolloProvider } from '@apollo/client';
import client from './ApolloClient'; // Import the Apollo client you just created
import './App.css';
import ForYou from './ForYou';
import { BrowserRouter as Router, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import Sidebar from './Sidebar';
import Inspector from './Inspector';
import Search from './Search';
import PostInput from './PostInput';
import Profile from './Profile';
import Modal from './Modal';
import Category from './Category';
import Quote from './Quote';
import ScrollToTop from './ScrollToTop';
import { useMediaQuery } from 'react-responsive';
import MobileTabBar from './MobileTabBar';
import Notifications from './Notifications';
import EBooks from './EBooks';
import BookReader from './reader/BookReader';
import Audiobooks from './Audiobooks';
import Audiobook from './Audiobook';
import KeyIdea from './KeyIdea';
import NotFound, { PageAlone } from './NotFound';
import PhilosophersKeyIdeas from './PhilosophersKeyIdeas';
import PhilosophersMap from './PhilosophersMap';
import Timeline from './Timeline';
import LoadingBounce from './LoadingBounce';
import Auth from './Auth';
import { AccountProvider } from './account/AccountContext';
import { AudiobookPlayerProvider } from './audiobook/AudiobookPlayerContext';
import MyProfile from './account/MyProfile';
import { filtersPath, oldFiltersPath } from './gallery/faces/masks';

const Gallery = React.lazy(() => import('./gallery/Gallery'));
const Philosophize = React.lazy(() => import('./philosophize/Philosophize'));
const Library = React.lazy(() => import('./Library'));
const LibraryWork = React.lazy(() => import('./LibraryWork'));
const Compare = React.lazy(() => import('./compare/Compare'));
const Comparisons = React.lazy(() => import('./compare/Comparisons'));

function App() {
  return (
    <ApolloProvider client={client}>
      <AccountProvider>
        <AudiobookPlayerProvider>
          <Router>
            <ScrollToTop />
            <AppContent /> {/* Move all the route logic to a new component */}
          </Router>
        </AudiobookPlayerProvider>
      </AccountProvider>
    </ApolloProvider>
  );
}

/** A philosopher's picture or map opens over their profile; its address on its own goes to the profile. */
const ToProfile: React.FC = () => {
  const { username } = useParams<{ username: string }>();
  return <Navigate to={`/profile/${encodeURIComponent(username ?? '')}`} replace />;
};

// Create a new component for the app content
const AppContent: React.FC = () => {
  const isMobile = useMediaQuery({ query: '(max-width: 600px)' });
  const isTablet = useMediaQuery({ query: '(min-width: 601px) and (max-width: 900px)' });
  const isDesktop = useMediaQuery({ query: '(min-width: 901px)' });
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as { backgroundLocation?: Location };
  const handlePost = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    navigate('/', { state: { composePostText: trimmed, composeNonce: `${Date.now()}` } });
  };
  const isReaderRoute = /^\/(read\/\d+|profile\/[^/]+\/ebooks\/\d+)\/?$/.test(location.pathname);
  const isFilters = location.pathname.replace(/\/$/, '') === filtersPath;
  const shortLandscape = useMediaQuery({ query: '(orientation: landscape) and (max-height: 540px)' });
  const [alone, setAlone] = React.useState(false);
  const fullWidth = isReaderRoute || (isFilters && shortLandscape) || alone;
  const hasTabBar = !fullWidth && isMobile;

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'row',
      // With the tab bar, the page carries on behind it and the browser's toolbar (App.css).
      height: hasTabBar ? 'calc(100dvh + var(--overhang))' : '100vh',
      alignItems: hasTabBar ? 'flex-start' : undefined,
      overflowY: isReaderRoute ? 'hidden' : 'auto',
      margin: 'auto',
      justifyContent: 'space-around',
    }}>
      {!fullWidth && (isTablet || isDesktop) && <Sidebar compact={isTablet} />}
      <div style={{
        flex: 1,
        minWidth: 0,
        ...(hasTabBar ? { minHeight: '100dvh', paddingBottom: 'var(--overhang)' } : { height: '100vh' }),
        width: '100%',
        maxWidth: fullWidth ? 'none' : '600px',
      }}>
        <PageAlone.Provider value={setAlone}>
        <Routes location={state?.backgroundLocation || location}>
          <Route path="/" element={<ForYou />} />
          <Route path="/library" element={
            <React.Suspense fallback={<LoadingBounce />}>
              <Library />
            </React.Suspense>
          } />
          <Route path="/library/:slug" element={
            <React.Suspense fallback={<LoadingBounce />}>
              <LibraryWork />
            </React.Suspense>
          } />
          <Route path="/search/compare" element={
            <React.Suspense fallback={<LoadingBounce />}>
              <Comparisons />
            </React.Suspense>
          } />
          <Route path="/search/compare/:slug" element={
            <React.Suspense fallback={<LoadingBounce />}>
              <Compare />
            </React.Suspense>
          } />
          <Route path="/search/:searchTerm" element={<Search />} />
          <Route path="/search" element={<Search />} />
          <Route path="/map" element={<PhilosophersMap />} />
          <Route path="/philosophize" element={
            <React.Suspense fallback={<LoadingBounce />}>
              <Philosophize />
            </React.Suspense>
          } />
          <Route path={oldFiltersPath} element={<Navigate to={filtersPath + location.search} replace />} />
          <Route path={filtersPath} element={
            <React.Suspense fallback={<LoadingBounce />}>
              <Gallery filters covered={!!state?.backgroundLocation} />
            </React.Suspense>
          } />
          <Route path="/gallery/:slug?" element={
            <React.Suspense fallback={<LoadingBounce />}>
              <Gallery covered={!!state?.backgroundLocation} />
            </React.Suspense>
          } />
          <Route path="/timeline" element={<Timeline />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/profile" element={<MyProfile />} />
          <Route path="/profile/:username" element={<Profile />} />
          <Route path="/profile/:username/ebooks" element={<EBooks />} />
          <Route path="/profile/:username/ebooks/:bookId" element={<BookReader />} />
          <Route path="/read/:bookId" element={<BookReader />} />
          <Route path="/profile/:username/keyIdeas" element={<PhilosophersKeyIdeas />} />
          <Route path="/profile/:username/audiobooks" element={<Audiobooks />} />
          <Route path="/profile/:username/audiobooks/:audiobookId" element={<Audiobook />} />
          <Route path="/category/:categoryId" element={<Category />} />
          <Route path="/quote/:quoteId" element={<Quote />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/keyIdea/:keyIdeaId" element={<KeyIdea />} />
          <Route path="/profile/:username/full-image" element={<ToProfile />} />
          <Route path="/profile/:username/illustration" element={<ToProfile />} />
          <Route path="/profile/:username/map" element={<ToProfile />} />
          <Route path="/compose/post" element={<Navigate to="/" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </PageAlone.Provider>

        {/* Modal route - Changed the path and conditional rendering */}
        {state?.backgroundLocation && (
          <Routes>
            <Route
              path="/compose/post"  // Remove the wildcard *
              element={
                <Modal>
                  <PostInput onPost={handlePost} />
                </Modal>
              }
            />
            <Route path="/profile/:username/*" element={<Profile />} />
          </Routes>
        )}
      </div>
      {/* Only show Inspector on desktop */}
      {!fullWidth && ((isTablet && !isFilters) || isDesktop) && <Inspector />}
      
      {/* Show TabBar only on mobile */}
      {hasTabBar && <MobileTabBar />}
    </div>
  );
};

export default App;
