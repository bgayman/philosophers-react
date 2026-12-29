import { GalleryEntry } from './gallery/Entry';
import CompareEntry from './compare/CompareEntry';
// Search.tsx
import React, { useEffect } from 'react';
import SearchBar from './SearchBar';
import SegmentedControl from './SegmentedControl';
import QuoteList from './QuoteList';
import PhilosopherList from './PhilosopherList';
import { useParams } from 'react-router-dom';
import theme from './theme';
import CategoryList from './CategoryList';
import SuggestedSearch from './SuggestedSearch';
import SuggestedCategories from './SuggestedCategories';
import SuggestedPhilosophers from './SuggestedPhilosophers';
import KeyIdeaList from './KeyIdeaList';
import BookSearchList from './BookSearchList';

const Search: React.FC = () => {
    const { searchTerm } = useParams<{ searchTerm: string }>();
    const routeTerm = searchTerm?.trim() ?? '';
    const [currentSearchTerm, setCurrentSearchTerm] = React.useState(routeTerm);
    const [currentSegment, setCurrentSegment] = React.useState("Quotes");

    useEffect(() => {
        setCurrentSearchTerm(routeTerm);
    }, [routeTerm]);

    return (
        <div style={{
            width: '100%',
            maxWidth: '600px',
            margin: 'auto',
            paddingBottom: 'calc(24px + var(--tab-bar-height))',
            display: 'flex',
            flexDirection: 'column',
        }}>
            {/* Sticky container */}
            <div style={{
                position: 'sticky',
                top: 0,
                backgroundColor: theme.bgFrosted,
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                zIndex: 10,
                paddingTop: '20px'
            }}>
                <SearchBar onSearch={setCurrentSearchTerm} initialSearchTerm={routeTerm} liveSearch />
                <div hidden={!currentSearchTerm}>
                    <SegmentedControl segments={[
                        "Quotes",
                        "Philosophers",
                        "Categories",
                        "Key Ideas",
                        "Ebooks",
                        "Audiobooks",
                    ]} onSelect={setCurrentSegment} />
                </div>
            </div>

            <div style={{
                padding: '20px',
                flex: 1
            }}>
                {!currentSearchTerm ? (
                    <>
                        <GalleryEntry />
                        <CompareEntry />
                        <SuggestedSearch />
                        <SuggestedCategories />
                        <SuggestedPhilosophers />
                    </>
                ) : (
                    <>
                        {currentSegment === "Quotes" && <QuoteList searchTerm={currentSearchTerm} />}
                        {currentSegment === "Philosophers" && <PhilosopherList searchTerm={currentSearchTerm} />}
                        {currentSegment === "Categories" && <CategoryList searchTerm={currentSearchTerm} />}
                        {currentSegment === "Key Ideas" && <KeyIdeaList searchTerm={currentSearchTerm} />}
                        {currentSegment === "Ebooks" && <BookSearchList kind="ebooks" searchTerm={currentSearchTerm} />}
                        {currentSegment === "Audiobooks" && <BookSearchList kind="audiobooks" searchTerm={currentSearchTerm} />}
                    </>
                )}
            </div>
        </div>
    );
};

export default Search;
