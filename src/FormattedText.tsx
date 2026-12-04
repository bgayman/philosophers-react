import React from 'react';
import theme from './theme';

interface FormattedTextProps {
  text: string;
  highlight?: string;
}

function renderHighlightedString(text: string, highlight?: string, keyPrefix = ''): React.ReactNode {
  if (!highlight || highlight.trim() === '') return text;
  const escaped = highlight.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <span
        key={`${keyPrefix}-h-${i}`}
        style={{ fontWeight: 700, color: theme.accentStrong }}
      >
        {part}
      </span>
    ) : (
      <React.Fragment key={`${keyPrefix}-t-${i}`}>{part}</React.Fragment>
    )
  );
}

function renderNode(node: ChildNode, key: string, highlight?: string): React.ReactNode {
  if (node.nodeType === Node.TEXT_NODE) {
    return renderHighlightedString(node.textContent ?? '', highlight, key);
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return null;

  const el = node as Element;
  const tag = el.tagName.toLowerCase();
  const children = Array.from(el.childNodes).map((child, idx) =>
    renderNode(child, `${key}-${idx}`, highlight)
  );

  switch (tag) {
    case 'i':
    case 'em':
      return <em key={key}>{children}</em>;
    case 'b':
    case 'strong':
      return <strong key={key}>{children}</strong>;
    case 'sup':
      return <sup key={key}>{children}</sup>;
    case 'sub':
      return <sub key={key}>{children}</sub>;
    case 'u':
      return <u key={key}>{children}</u>;
    case 'br':
      return <br key={key} />;
    default:
      return <React.Fragment key={key}>{children}</React.Fragment>;
  }
}

/**
 * Safely renders inline HTML formatting tags (`<i>`, `<em>`, `<b>`, `<strong>`, `<sup>`, `<sub>`)
 * found in Key Ideas and catalog descriptions as native React nodes (no `dangerouslySetInnerHTML`).
 */
const FormattedText: React.FC<FormattedTextProps> = ({ text, highlight }) => {
  if (!text) return null;
  if (!/[<&]/.test(text)) {
    return <>{renderHighlightedString(text, highlight, 'plain')}</>;
  }
  if (typeof DOMParser === 'undefined') {
    const stripped = text.replace(/<[^>]+>/g, '');
    return <>{renderHighlightedString(stripped, highlight, 'ssr')}</>;
  }
  const doc = new DOMParser().parseFromString(text, 'text/html');
  const nodes = Array.from(doc.body.childNodes).map((child, idx) =>
    renderNode(child, `n-${idx}`, highlight)
  );
  return <>{nodes}</>;
};

export default FormattedText;
