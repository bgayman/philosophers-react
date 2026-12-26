import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { faBell, faBookOpen, faCommentDots, faCube, faHome, faMap, faSearch, faTimeline, faUser } from '@fortawesome/free-solid-svg-icons';
import { faBell as bell, faCommentDots as comment, faMap as map, faUser as user } from '@fortawesome/free-regular-svg-icons';

// Font Awesome's free outline set has no open book, so the unselected icon is the solid one with its two pages
// hollowed out: the same silhouette, selected or not.
const book: IconDefinition = {
  prefix: 'far',
  iconName: 'book-open',
  icon: [faBookOpen.icon[0], faBookOpen.icon[1], [], '', faBookOpen.icon[4] +
    'M44 91C76 81 110 76 144 76C176 76 205 83 228 94L228 420C202 411 171 404 144 404C110 404 74 411 44 421Z' +
    'M348 94C371 83 400 76 432 76C466 76 500 81 532 91L532 421C502 411 466 404 432 404C405 404 374 411 348 420Z'],
};

type Item = { path: string; label: string; icon: IconDefinition; activeIcon: IconDefinition; mobile?: boolean; end?: boolean;
  /** Another address this item is lit for. */
  also?: string };

export const navigation: Item[] = [
  { path: '/', label: 'Home', icon: faHome, activeIcon: faHome, mobile: true, end: true },
  { path: '/search', label: 'Explore', icon: faSearch, activeIcon: faSearch, mobile: true },
  { path: '/library', label: 'Library', icon: book, activeIcon: faBookOpen },
  { path: '/philosophize', label: 'Philosophize', icon: comment, activeIcon: faCommentDots, mobile: true },
  { path: '/notifications', label: 'Notifications', icon: bell, activeIcon: faBell, mobile: true },
  { path: '/profile', label: 'Profile', icon: user, activeIcon: faUser, mobile: true, end: true },
  { path: '/map', label: 'Map', icon: map, activeIcon: faMap, end: true },
  { path: '/timeline', label: 'Timeline', icon: faTimeline, activeIcon: faTimeline, end: true },
  // The face filters have their own address but still belong to the gallery.
  { path: '/gallery', label: 'AR Gallery', icon: faCube, activeIcon: faCube, also: '/face-filters' },
];
