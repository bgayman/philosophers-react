import React from 'react';
import { NavLink } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import colors from './color';
import theme from './theme';
import { navigation } from './navigation';

const MobileTabBar = () => (
  <nav aria-label="Main" style={{
    position: 'fixed',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.bgFrosted,
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    borderTop: `1px solid ${theme.borderSubtle}`,
    padding: '8px 0 calc(8px + env(safe-area-inset-bottom))',
    zIndex: 1000,
    height: '45px',
    display: 'flex',
  }}>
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

export default MobileTabBar;
