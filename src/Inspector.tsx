import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTerminal } from '@fortawesome/free-solid-svg-icons';
import { Hashtag } from './Hashtag';
import SearchBar from './SearchBar';
import { useNavigate, useLocation } from 'react-router-dom';
import TrendingTopics from './TrendingTopics';
import YouMightLike from './YouMightLike';
import theme from './theme';

// Inspector Component to wrap Search and TrendingTopics
const Inspector: React.FC = () => {
    const [trendingHashtags, setTrendingHashtags] = useState<Hashtag[]>(Hashtag.getRandomHashtags(5));  // State to track filtered hashtags
    const navigate = useNavigate();
    const location = useLocation();
    const isSearchPath = location.pathname.startsWith('/search');

    // Handler to filter hashtags based on search input
    const handleSearch = (query: string) => {
        if (query.trim()) {
            navigate(`/search/${query.trim()}`);
        }
    };

    return (
        <div style={{
            width: '275px',
            height: '100vh',
            boxSizing: 'border-box',
            backgroundColor: theme.bgSidebar,
            borderRadius: '10px',
            display: 'flex',
            flexDirection: 'column',
            position: 'sticky', // Makes the sidebar sticky
            top: '0',
            marginBlockStart: 'auto',
            padding: 0,
        }}>
            <div
                className='inspector-content-wrapper'
                style={{
                    flex: 1,
                    minHeight: 0,
                    maxHeight: '100%',
                    overflowY: 'auto',
                    display: 'flex',
                    flexDirection: 'column',
                }}
            >
                {!isSearchPath ? (
                    <div
                        style={{
                            position: 'sticky',
                            top: 0,
                            zIndex: 20,
                            padding: '20px 0px 2px 0px',
                            backgroundColor: theme.bgFrostedSidebar,
                            backdropFilter: 'blur(20px)',
                            WebkitBackdropFilter: 'blur(20px)',
                        }}
                    >
                        <SearchBar onSearch={handleSearch} resetOnSubmit={true} />
                    </div>
                ) : (
                    <div style={{ height: '20px', flexShrink: 0 }} />
                )}
                <div style={{ flex: 1 }}>
                    <YouMightLike />
                    <TrendingTopics hashtags={trendingHashtags} />
                </div>
                <div
                    style={{
                        position: 'sticky',
                        bottom: 0,
                        zIndex: 10,
                        flexShrink: 0,
                        padding: '10px 16px 14px 16px',
                        backgroundColor: theme.bgFrostedSidebar,
                        backdropFilter: 'blur(20px)',
                        WebkitBackdropFilter: 'blur(20px)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '10px',
                    }}
                >
                    <a
                        href="https://apps.apple.com/app/id962077332"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Download Philosophers on the App Store"
                        title="Download Philosophers on the App Store"
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            padding: '7px 14px',
                            borderRadius: '10px',
                            backgroundColor: theme.bgCard,
                            border: `1px solid ${theme.borderCard}`,
                            boxShadow: theme.shadowCard,
                            color: theme.textPrimary,
                            textDecoration: 'none',
                            lineHeight: 1.1,
                            fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", sans-serif',
                        }}
                    >
                        <svg
                            width="20"
                            height="24"
                            viewBox="0 0 384 512"
                            fill="currentColor"
                            aria-hidden="true"
                            style={{ flexShrink: 0, marginTop: '-1px' }}
                        >
                            <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
                        </svg>
                        <span style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                            <span style={{ fontSize: '9px', fontWeight: 500, letterSpacing: '0.01em' }}>
                                Download on the
                            </span>
                            <span style={{ fontSize: '15.5px', fontWeight: 600, letterSpacing: '-0.02em' }}>
                                App Store
                            </span>
                        </span>
                    </a>
                    <div
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            fontSize: '11.5px',
                            fontWeight: 500,
                            color: theme.textMuted,
                            opacity: 0.9,
                        }}
                    >
                        <a
                            href="https://philosophersapi.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Free Philosophy REST & GraphQL API — No Key Required"
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                color: theme.textMuted,
                                textDecoration: 'none',
                            }}
                        >
                            <FontAwesomeIcon icon={faTerminal} style={{ fontSize: '10px' }} />
                            <span>Free API</span>
                        </a>
                        <span aria-hidden="true" style={{ opacity: 0.5 }}>·</span>
                        <a
                            href="https://philosophersapi.com/mcp"
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Remote MCP Server for Claude, Cursor & AI Agents"
                            style={{
                                color: theme.textMuted,
                                textDecoration: 'none',
                            }}
                        >
                            MCP
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Inspector;