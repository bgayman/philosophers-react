import React, { useState } from 'react';
import colors from './color';
import theme from './theme';

interface SegmentedControlProps {
    segments: string[];
    defaultSelected?: string;
    onSelect: (segment: string) => void;
}

const SegmentedControl: React.FC<SegmentedControlProps> = ({ 
    segments, 
    defaultSelected = segments[0],
    onSelect 
}) => {
    const [selectedSegment, setSelectedSegment] = useState(defaultSelected);
    const [hoveredSegment, setHoveredSegment] = useState<string | null>(null);

    const handleSelect = (segment: string) => {
        setSelectedSegment(segment);
        onSelect(segment);
    };

    return (
        // Many segments don't fit a phone's width, so the row scrolls sideways instead of wrapping.
        <div className="hide-scrollbar" style={{
            overflowX: 'auto',
            marginTop: '20px',
            scrollbarWidth: 'none',
        }}>
        <div style={{
            display: 'flex',
            justifyContent: 'space-around',
            borderBottom: `4px solid ${theme.borderBar}`,
            position: 'relative',
            minWidth: 'max-content',
        }}>
            {segments.map((segment) => (
                <button
                    type="button"
                    aria-pressed={selectedSegment === segment}
                    key={segment}
                    onClick={(event) => {
                        handleSelect(segment);
                        // Bring a half-hidden segment fully into view when the row is scrolled.
                        event.currentTarget.scrollIntoView?.({ inline: 'center', block: 'nearest', behavior: 'smooth' });
                    }}
                    onMouseEnter={() => setHoveredSegment(segment)}
                    onMouseLeave={() => setHoveredSegment(null)}
                    style={{
                        font: 'inherit',
                        border: 'none',
                        background: 'transparent',
                        padding: segments.length > 4 ? '10px 12px' : '10px 20px',
                        whiteSpace: 'nowrap',
                        flex: '0 0 auto',
                        cursor: 'pointer',
                        position: 'relative',
                        fontWeight: selectedSegment === segment ? '600' : '400',
                        color: selectedSegment === segment 
                            ? theme.textPrimary 
                            : hoveredSegment === segment 
                                ? theme.accentStrong 
                                : theme.textFaint,
                        transition: 'all 0.3s ease',
                        borderBottom: selectedSegment === segment 
                            ? `6px solid ${colors.blue}` 
                            : '6px solid transparent',
                        // The selected segment's line covers the bar's own and stands a little above it.
                        marginBottom: '-4px',
                        userSelect: 'none',
                    }}
                >
                    {segment}
                </button>
            ))}
        </div>
        </div>
    );
};

export default SegmentedControl;