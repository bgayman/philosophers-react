import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { faBell, faBookOpen, faCommentDots, faCube, faHome, faMap, faSearch, faTimeline, faUser } from '@fortawesome/free-solid-svg-icons';
import { faBell as bell, faCommentDots as comment, faMap as map, faUser as user } from '@fortawesome/free-regular-svg-icons';

type Item = { path: string; label: string; icon: IconDefinition; activeIcon: IconDefinition; mobile?: boolean; end?: boolean;
  /** Another address this item is lit for. */
  also?: string };

export const navigation: Item[] = [
  { path: '/', label: 'Home', icon: faHome, activeIcon: faHome, mobile: true, end: true },
  { path: '/search', label: 'Explore', icon: faSearch, activeIcon: faSearch, mobile: true },
  { path: '/library', label: 'Library', icon: faBookOpen, activeIcon: faBookOpen },
  { path: '/philosophize', label: 'Philosophize', icon: comment, activeIcon: faCommentDots, mobile: true },
  { path: '/notifications', label: 'Notifications', icon: bell, activeIcon: faBell, mobile: true },
  { path: '/profile', label: 'Profile', icon: user, activeIcon: faUser, mobile: true, end: true },
  { path: '/map', label: 'Map', icon: map, activeIcon: faMap, end: true },
  { path: '/timeline', label: 'Timeline', icon: faTimeline, activeIcon: faTimeline, end: true },
  // The face filters have their own address but still belong to the gallery.
  { path: '/gallery', label: 'AR Gallery', icon: faCube, activeIcon: faCube, also: '/face-filters' },
];
