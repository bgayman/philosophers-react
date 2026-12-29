import React, { useLayoutEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import colors from './color';
import theme from './theme';
import { navigation } from './navigation';

/** Nothing but the page's own container should scroll while the tab bar shows; see .tab-bar in App.css. */
const useStillWindow = () => useLayoutEffect(() => {
  const root = document.documentElement;
  const settle = () => {
    // Typing may move the window to clear the keyboard.
    if (window.scrollY && !document.activeElement?.matches('input, textarea, [contenteditable]')) window.scrollTo(0, 0);
  };
  const settleSoon = () => setTimeout(settle, 100);
  root.classList.add('has-tab-bar');
  window.addEventListener('scroll', settle);
  document.addEventListener('focusout', settleSoon);
  return () => {
    root.classList.remove('has-tab-bar');
    window.removeEventListener('scroll', settle);
    document.removeEventListener('focusout', settleSoon);
  };
}, []);

const MobileTabBar = () => {
  useStillWindow();
  return (
  <nav aria-label="Main" className="tab-bar">
    {navigation.filter(item => item.mobile).map(({ path, label, end, icon, activeIcon }) => (
      <NavLink key={path} to={path} end={end} aria-label={label} title={label} style={({ isActive }) => ({
        display: 'flex',
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        color: isActive ? colors.blue : theme.textPrimary,
        textDecoration: 'none',
        fontSize: '1.2em',
      })}>
        {({ isActive }) => <FontAwesomeIcon icon={isActive ? activeIcon : icon} size="lg" />}
      </NavLink>
    ))}
  </nav>
  );
};

export default MobileTabBar;
