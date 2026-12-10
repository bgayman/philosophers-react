import React, { useEffect, useRef } from 'react';
import {
  ConcreteReaderThemeId,
  READER_FONT_OPTIONS,
  READER_SIZES,
  READER_THEMES,
  ReaderFont,
  ReaderLayout,
  ReaderPageTurn,
  ReaderLineSpacing,
  ReaderMargins,
  ReaderSettings,
  ReaderTheme,
  ReaderThemeId,
  doesHyphenate,
  getPointSize,
} from './readerSettings';

interface ReaderSettingsPopoverProps {
  settings: ReaderSettings;
  theme: ReaderTheme;
  hasPageNumbers: boolean;
  triggerRef?: React.RefObject<HTMLElement | null>;
  onChange: (next: ReaderSettings) => void;
  onClose: () => void;
}

const CONCRETE_THEMES: ConcreteReaderThemeId[] = ['light', 'paper', 'sepia', 'dark'];

export const ReaderSettingsPopover: React.FC<ReaderSettingsPopoverProps> = ({
  settings,
  theme,
  hasPageNumbers,
  triggerRef,
  onChange,
  onClose,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (panelRef.current?.contains(target)) return;
      if (triggerRef?.current?.contains(target)) return;
      onClose();
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose, triggerRef]);

  const update = <K extends keyof ReaderSettings>(key: K, value: ReaderSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  const pointSize = getPointSize(settings);
  const hyphenateActive = doesHyphenate(settings);

  const sectionLabelStyle: React.CSSProperties = {
    fontSize: '11px',
    fontWeight: 700,
    letterSpacing: '0.07em',
    textTransform: 'uppercase',
    color: theme.mutedText,
    marginBottom: '8px',
  };

  const segmentGroupStyle: React.CSSProperties = {
    display: 'grid',
    gap: '4px',
    padding: '3px',
    borderRadius: '10px',
    backgroundColor: theme.background,
    border: `1px solid ${theme.border}`,
  };

  const segmentBtnStyle = (active: boolean): React.CSSProperties => ({
    border: 'none',
    borderRadius: '7px',
    padding: '6px 8px',
    fontSize: '13px',
    fontWeight: active ? 600 : 500,
    cursor: 'pointer',
    backgroundColor: active ? theme.highlight : 'transparent',
    color: active ? theme.text : theme.mutedText,
    boxShadow: active ? `0 1px 2px ${theme.shadow}` : 'none',
    transition: 'all 0.14s ease',
  });

  const toggleRowStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '7px 0',
    fontSize: '14px',
    color: theme.text,
  };

  const renderSwitch = (checked: boolean, disabled: boolean, onToggle: () => void, label: string) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
      style={{
        width: '42px',
        height: '24px',
        borderRadius: '12px',
        border: 'none',
        padding: '2px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.55 : 1,
        backgroundColor: checked ? theme.highlightSolid : theme.border,
        display: 'flex',
        alignItems: 'center',
        justifyContent: checked ? 'flex-end' : 'flex-start',
        transition: 'background-color 0.16s ease',
      }}
    >
      <span
        style={{
          width: '20px',
          height: '20px',
          borderRadius: '50%',
          backgroundColor: '#FFFFFF',
          boxShadow: '0 1px 3px rgba(0,0,0,0.22)',
          display: 'block',
        }}
      />
    </button>
  );

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Reader typography settings"
      style={{
        position: 'fixed',
        top: '56px',
        right: '16px',
        width: 'min(330px, calc(100vw - 32px))',
        maxHeight: 'calc(100vh - 76px)',
        overflowY: 'auto',
        backgroundColor: theme.pageBackground,
        color: theme.text,
        border: `1px solid ${theme.border}`,
        borderRadius: '14px',
        boxShadow: `0 16px 40px ${theme.shadow}, 0 2px 10px ${theme.shadow}`,
        padding: '16px',
        zIndex: 500,
      }}
    >
      {/* Theme Swatches */}
      <div style={{ marginBottom: '16px' }}>
        <div style={sectionLabelStyle}>Theme</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '6px' }}>
          <button
            type="button"
            onClick={() => onChange({ ...settings, theme: 'auto', themeChosen: true })}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
              padding: '8px 2px',
              borderRadius: '10px',
              border: settings.theme === 'auto' ? `2px solid ${theme.accent}` : `1px solid ${theme.border}`,
              background: `linear-gradient(135deg, ${READER_THEMES.light.pageBackground} 50%, ${READER_THEMES.dark.pageBackground} 50%)`,
              color: theme.text,
              cursor: 'pointer',
            }}
          >
            <span
              style={{
                fontFamily: 'ui-serif, Georgia, serif',
                fontSize: '15px',
                fontWeight: 600,
                backgroundColor: theme.chromeBackground,
                padding: '0 4px',
                borderRadius: '4px',
              }}
            >
              Aa
            </span>
            <span
              style={{
                fontSize: '10.5px',
                backgroundColor: theme.chromeBackground,
                padding: '0 4px',
                borderRadius: '4px',
              }}
            >
              Auto
            </span>
          </button>
          {CONCRETE_THEMES.map((id) => {
            const t = READER_THEMES[id];
            const active = settings.theme === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChange({ ...settings, theme: id as ReaderThemeId, themeChosen: true })}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '8px 2px',
                  borderRadius: '10px',
                  border: active ? `2px solid ${theme.accent}` : `1px solid ${theme.border}`,
                  backgroundColor: t.pageBackground,
                  color: t.text,
                  cursor: 'pointer',
                }}
              >
                <span style={{ fontFamily: 'ui-serif, Georgia, serif', fontSize: '15px', fontWeight: 600 }}>
                  Aa
                </span>
                <span style={{ fontSize: '10.5px', opacity: 0.85 }}>{t.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Text Size */}
      <div style={{ marginBottom: '16px' }}>
        <div style={sectionLabelStyle}>Text Size</div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto 1fr',
            alignItems: 'center',
            gap: '8px',
            padding: '4px',
            borderRadius: '10px',
            backgroundColor: theme.background,
            border: `1px solid ${theme.border}`,
          }}
        >
          <button
            type="button"
            disabled={settings.sizeIndex <= 0}
            onClick={() => update('sizeIndex', Math.max(0, settings.sizeIndex - 1))}
            aria-label="Decrease text size"
            style={{
              border: 'none',
              borderRadius: '7px',
              padding: '7px 0',
              backgroundColor: theme.pageBackground,
              color: theme.text,
              fontSize: '13px',
              fontWeight: 600,
              cursor: settings.sizeIndex <= 0 ? 'not-allowed' : 'pointer',
              opacity: settings.sizeIndex <= 0 ? 0.4 : 1,
            }}
          >
            A−
          </button>
          <span style={{ fontSize: '13px', fontWeight: 600, color: theme.mutedText, padding: '0 8px' }}>
            {pointSize} pt
          </span>
          <button
            type="button"
            disabled={settings.sizeIndex >= READER_SIZES.length - 1}
            onClick={() => update('sizeIndex', Math.min(READER_SIZES.length - 1, settings.sizeIndex + 1))}
            aria-label="Increase text size"
            style={{
              border: 'none',
              borderRadius: '7px',
              padding: '7px 0',
              backgroundColor: theme.pageBackground,
              color: theme.text,
              fontSize: '16px',
              fontWeight: 600,
              cursor: settings.sizeIndex >= READER_SIZES.length - 1 ? 'not-allowed' : 'pointer',
              opacity: settings.sizeIndex >= READER_SIZES.length - 1 ? 0.4 : 1,
            }}
          >
            A+
          </button>
        </div>
      </div>

      {/* Typeface */}
      <div style={{ marginBottom: '16px' }}>
        <div style={sectionLabelStyle}>Typeface</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px' }}>
          {READER_FONT_OPTIONS.map((opt) => {
            const active = settings.font === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => update('font', opt.id as ReaderFont)}
                style={{
                  textAlign: 'left',
                  padding: '8px 10px',
                  borderRadius: '8px',
                  border: active ? `1.5px solid ${theme.accent}` : `1px solid ${theme.border}`,
                  backgroundColor: active ? theme.background : 'transparent',
                  color: theme.text,
                  fontFamily: opt.cssFamily,
                  fontSize: '14px',
                  fontWeight: active ? 600 : 400,
                  cursor: 'pointer',
                }}
              >
                {opt.displayName}
              </button>
            );
          })}
        </div>
      </div>

      {/* Layout */}
      <div style={{ marginBottom: '14px' }}>
        <div style={sectionLabelStyle}>Layout</div>
        <div style={{ ...segmentGroupStyle, gridTemplateColumns: 'repeat(2, 1fr)' }}>
          {(['pages', 'scroll'] as ReaderLayout[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => update('layout', mode)}
              style={segmentBtnStyle(settings.layout === mode)}
            >
              {mode === 'pages' ? 'Pages' : 'Scroll'}
            </button>
          ))}
        </div>
      </div>

      {/* Page Turn */}
      {settings.layout === 'pages' && (
        <div style={{ marginBottom: '14px' }}>
          <div style={sectionLabelStyle}>Page Turn</div>
          <div style={{ ...segmentGroupStyle, gridTemplateColumns: 'repeat(2, 1fr)' }}>
            {(['curl', 'slide'] as ReaderPageTurn[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => update('pageTurn', mode)}
                style={segmentBtnStyle(settings.pageTurn === mode)}
              >
                {mode === 'curl' ? 'Curl' : 'Slide'}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Line Spacing */}
      <div style={{ marginBottom: '14px' }}>
        <div style={sectionLabelStyle}>Line Spacing</div>
        <div style={{ ...segmentGroupStyle, gridTemplateColumns: 'repeat(3, 1fr)' }}>
          {(['tight', 'normal', 'loose'] as ReaderLineSpacing[]).map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => update('lineSpacing', sp)}
              style={segmentBtnStyle(settings.lineSpacing === sp)}
            >
              {sp[0].toUpperCase() + sp.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Margins */}
      <div style={{ marginBottom: '14px' }}>
        <div style={sectionLabelStyle}>Margins</div>
        <div style={{ ...segmentGroupStyle, gridTemplateColumns: 'repeat(3, 1fr)' }}>
          {(['narrow', 'normal', 'wide'] as ReaderMargins[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => update('margins', m)}
              style={segmentBtnStyle(settings.margins === m)}
            >
              {m[0].toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Toggles */}
      <div style={{ borderTop: `1px solid ${theme.border}`, paddingTop: '10px' }}>
        <div style={toggleRowStyle}>
          <span>Justify Text</span>
          {renderSwitch(settings.justified, false, () => update('justified', !settings.justified), 'Justify text')}
        </div>
        <div style={toggleRowStyle}>
          <div>
            <div>Hyphenate</div>
            {settings.justified && (
              <div style={{ fontSize: '11px', color: theme.mutedText }}>Required when justified</div>
            )}
          </div>
          {renderSwitch(
            hyphenateActive,
            settings.justified,
            () => update('hyphenation', !settings.hyphenation),
            'Hyphenate'
          )}
        </div>
        {hasPageNumbers && (
          <div style={toggleRowStyle}>
            <span>Print Page Numbers</span>
            {renderSwitch(
              settings.showsPageNumbers,
              false,
              () => update('showsPageNumbers', !settings.showsPageNumbers),
              'Show print page numbers'
            )}
          </div>
        )}
      </div>
    </div>
  );
};
