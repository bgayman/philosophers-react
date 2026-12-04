import { useEffect, useState } from 'react';

export const theme = {
  bg: 'var(--bg)',
  bgSidebar: 'var(--bg-sidebar)',
  bgFrosted: 'var(--bg-frosted)',
  bgFrostedSidebar: 'var(--bg-frosted-sidebar)',
  bgFrostedPlayer: 'var(--bg-frosted-player)',
  bgCard: 'var(--bg-card)',
  bgInput: 'var(--bg-input)',
  bgSubtle: 'var(--bg-subtle)',
  bgHover: 'var(--bg-hover)',
  bgActive: 'var(--bg-active)',
  bgPill: 'var(--bg-pill)',
  borderBar: 'var(--border-bar)',
  borderSubtle: 'var(--border-subtle)',
  borderCard: 'var(--border-card)',
  borderInput: 'var(--border-input)',
  divider: 'var(--divider)',
  textPrimary: 'var(--text-primary)',
  textStrong: 'var(--text-strong)',
  textNav: 'var(--text-nav)',
  textSecondary: 'var(--text-secondary)',
  textMuted: 'var(--text-muted)',
  textFaint: 'var(--text-faint)',
  textOnAccent: 'var(--text-on-accent)',
  accent: 'var(--accent)',
  accentStrong: 'var(--accent-strong)',
  menuHover: 'var(--menu-hover)',
  shadowCard: 'var(--shadow-card)',
  shadowPopover: 'var(--shadow-popover)',
  shadowMenu: 'var(--shadow-menu)',
  modalBackdrop: 'var(--modal-backdrop)',
  errorBg: 'var(--error-bg)',
  errorText: 'var(--error-text)',
  successText: 'var(--success-text)',
  segmentBg: 'var(--segment-bg)',
  segmentActive: 'var(--segment-active)',
} as const;

export function usePrefersDarkMode(): boolean {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setIsDark(e.matches);
    setIsDark(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isDark;
}

export default theme;
