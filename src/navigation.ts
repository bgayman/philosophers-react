import { faBell, faBookOpen, faCommentDots, faCube, faHome, faMap, faSearch, faTimeline, faUser } from '@fortawesome/free-solid-svg-icons';
import { faBell as bell, faCommentDots as comment, faMap as map, faUser as user } from '@fortawesome/free-regular-svg-icons';

export const navigation = [
  { path: '/', label: 'Home', icon: faHome, activeIcon: faHome, mobile: true, end: true },
  { path: '/search', label: 'Explore', icon: faSearch, activeIcon: faSearch, mobile: true },
  { path: '/library', label: 'Library', icon: faBookOpen, activeIcon: faBookOpen },
  { path: '/philosophize', label: 'Philosophize', icon: comment, activeIcon: faCommentDots, mobile: true },
  { path: '/notifications', label: 'Notifications', icon: bell, activeIcon: faBell, mobile: true },
  { path: '/profile', label: 'Profile', icon: user, activeIcon: faUser, mobile: true, end: true },
  { path: '/map', label: 'Map', icon: map, activeIcon: faMap, end: true },
  { path: '/timeline', label: 'Timeline', icon: faTimeline, activeIcon: faTimeline, end: true },
  { path: '/gallery', label: 'AR Gallery', icon: faCube, activeIcon: faCube },
];
