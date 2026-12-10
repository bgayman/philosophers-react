import React from 'react';

type Props = {
  /** Rendered size in pixels (the icon is square). */
  size?: number;
  style?: React.CSSProperties;
};

/**
 * Icon for "View Text": lines of text with a play marker on the line being read,
 * so it says "read along with the narration" rather than just "book".
 * Drawn in currentColor so it follows the button's text colour in both themes.
 */
const FollowTextIcon: React.FC<Props> = ({ size = 16, style }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill="none"
    aria-hidden="true"
    focusable="false"
    style={{ flexShrink: 0, display: 'block', ...style }}
  >
    <g stroke="currentColor" strokeLinecap="round">
      <path d="M3 4.25h14" strokeWidth="1.9" opacity="0.55" />
      <path d="M10.25 10h7.25" strokeWidth="2.3" />
      <path d="M3 15.75h10.5" strokeWidth="1.9" opacity="0.55" />
    </g>
    <path
      d="M2.6 7.35c0-.5.54-.8.97-.55l4.1 2.65c.4.26.4.84 0 1.1l-4.1 2.65a.63.63 0 0 1-.97-.55v-5.3Z"
      fill="currentColor"
    />
  </svg>
);

export default FollowTextIcon;
