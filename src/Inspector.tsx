import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTerminal } from '@fortawesome/free-solid-svg-icons';
import { Hashtag } from './Hashtag';
import SearchBar from './SearchBar';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import TrendingTopics from './TrendingTopics';
import YouMightLike from './YouMightLike';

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
            backgroundColor: '#f8f9fa',
            borderRadius: '10px',
            display: 'flex',
            flexDirection: 'column',
            position: 'sticky', // Makes the sidebar sticky
            top: '0',
            marginBlockStart: 'auto',
            padding: '20px 0px 12px 0px',
        }}>
            <div
                className='inspector-content-wrapper'
                style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}
            >
                {!isSearchPath && <SearchBar onSearch={handleSearch} resetOnSubmit={true} />}
                <YouMightLike />
                <TrendingTopics hashtags={trendingHashtags} />
            </div>
            <div
                style={{
                    flexShrink: 0,
                    padding: '8px 18px 0 18px',
                }}
            >
                <a
                    href="https://philosophersapi.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Developers — Philosophers API"
                    style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        fontSize: '11.5px',
                        fontWeight: 500,
                        color: '#6b7280',
                        textDecoration: 'none',
                        opacity: 0.85,
                    }}
                >
                    <FontAwesomeIcon icon={faTerminal} style={{ fontSize: '10px' }} />
                    <span>Developers</span>
                </a>
            </div>
        </div>
    );
};

export default Inspector;