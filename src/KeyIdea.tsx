import React from 'react';
import { useQuery, gql } from '@apollo/client';
import { useParams, NavLink, useNavigate } from 'react-router-dom';
import colors from './color';
import theme from './theme';
import QuoteImage from './QuoteImage';
import LoadingBounce from './LoadingBounce';
import Divider from './Divider';
import { KeyIdeaQuery, KeyIdeaQueryVariables } from './gql/graphql';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft, faArrowUpFromBracket } from '@fortawesome/free-solid-svg-icons';
import IconButton from './IconButton';
import Spacer from './Spacer';
import KeyIdeaRow, {
    KEY_IDEA_TEXT_INSET,
    comparePhilosophersChronologically,
    useKeyIdeaConnections,
} from './KeyIdeaRow';
import usePageTitle from './usePageTitle';

const KEY_IDEA_QUERY = gql`
  query KeyIdea($idString: String!) {
    keyIdea(idString: $idString) {
      id
      text
      philosopher {
        id
        name 
        username
        life
        birthYear
        deathYear
        images {
          thumbnailIllustrations {
            thumbnailIll150x150
          }
        }
      }
      agreeingKeyIdeas {
        id
        text
        philosopher {
          id
          name
          username
          life
          birthYear
          deathYear
          images {
            thumbnailIllustrations {
              thumbnailIll150x150
            }
          }
        }
      }
      disagreeingKeyIdeas {
        id
        text
        philosopher {
          id
          name
          username
          life
          birthYear
          deathYear
          images {
            thumbnailIllustrations {
              thumbnailIll150x150
            }
          }
        }
      }
    }
  }
`;

type KeyIdeaType = NonNullable<KeyIdeaQuery['keyIdea']>;
type PhilosopherType = KeyIdeaType['philosopher'];
type RelatedKeyIdeaType = NonNullable<NonNullable<KeyIdeaType['agreeingKeyIdeas']>[number]>;

interface IdeaWithType extends Omit<RelatedKeyIdeaType, '__typename'> {
    type: 'main' | 'agreeing' | 'disagreeing';
    hasPositive: boolean;
    hasNegative: boolean;
}

interface PhilosopherSection {
    philosopher: PhilosopherType;
    ideas: IdeaWithType[];
}

const sortPhilosophers = (ideas: RelatedKeyIdeaType[]) => {
    return [...ideas].sort((a, b) =>
        comparePhilosophersChronologically(a.philosopher, b.philosopher)
    );
};

const KeyIdea = () => {
    const containerRef = React.useRef<HTMLDivElement>(null);
    const { keyIdeaId } = useParams();
    const { loading, error, data } = useQuery<KeyIdeaQuery, KeyIdeaQueryVariables>(
        KEY_IDEA_QUERY,
        {
            variables: { idString: keyIdeaId ?? '' }
        }
    );
    usePageTitle(data?.keyIdea?.philosopher?.name ? `${data.keyIdea.philosopher.name} key idea` : null);
    const svgRef = React.useRef<SVGSVGElement>(null);
    const [curves, setCurves] = React.useState<{ agreeing: string[], disagreeing: string[] }>({
        agreeing: [],
        disagreeing: []
    });

    const relatedIds = React.useMemo(
        () => [
            ...(data?.keyIdea?.agreeingKeyIdeas ?? []).map(idea => idea?.id),
            ...(data?.keyIdea?.disagreeingKeyIdeas ?? []).map(idea => idea?.id),
        ],
        [data]
    );
    const relatedConnections = useKeyIdeaConnections(relatedIds);

    const navigate = useNavigate();
    const handleBack = () => {
        navigate(-1);
    };

    const handleShare = () => {
        // Share functionality
    };

    React.useEffect(() => {
        const computeCurves = () => {
            if (!data?.keyIdea || !svgRef.current || !containerRef.current) return;

            const svgRect = svgRef.current.getBoundingClientRect();
            const mainPosDot = document.getElementById(`idea-pos-${data.keyIdea.id}`);
            const mainNegDot = document.getElementById(`idea-neg-${data.keyIdea.id}`);

            const agreeingPaths: string[] = [];
            const disagreeingPaths: string[] = [];

            // Handle agreeing ideas - arc from left green dot of main idea to left green dot of related idea
            if (mainPosDot) {
                const mainRect = mainPosDot.getBoundingClientRect();
                const startX = mainRect.left - svgRect.left + mainRect.width / 2;
                const startY = mainRect.top - svgRect.top + mainRect.height / 2;

                (data.keyIdea.agreeingKeyIdeas || []).forEach(idea => {
                    if (!idea?.id) return;
                    const targetDot = document.getElementById(`idea-pos-${idea.id}`);
                    if (!targetDot) return;
                    const rect = targetDot.getBoundingClientRect();
                    const endX = rect.left - svgRect.left + rect.width / 2;
                    const endY = rect.top - svgRect.top + rect.height / 2;
                    const distY = Math.abs(endY - startY);
                    const minX = Math.min(startX, endX);
                    const maxGutter = Math.max(0, minX - 4);
                    const midX = minX - Math.min(maxGutter, Math.max(14, distY * 0.45));
                    const midY = (startY + endY) / 2;

                    agreeingPaths.push(`
                        M ${startX} ${startY}
                        Q ${midX} ${startY} ${midX} ${midY}
                        Q ${midX} ${endY} ${endX} ${endY}
                    `);
                });
            }

            // Handle disagreeing ideas - arc from right red dot of main idea to right red dot of related idea
            if (mainNegDot) {
                const mainRect = mainNegDot.getBoundingClientRect();
                const startX = mainRect.left - svgRect.left + mainRect.width / 2;
                const startY = mainRect.top - svgRect.top + mainRect.height / 2;

                (data.keyIdea.disagreeingKeyIdeas || []).forEach(idea => {
                    if (!idea?.id) return;
                    const targetDot = document.getElementById(`idea-neg-${idea.id}`);
                    if (!targetDot) return;
                    const rect = targetDot.getBoundingClientRect();
                    const endX = rect.left - svgRect.left + rect.width / 2;
                    const endY = rect.top - svgRect.top + rect.height / 2;
                    const distY = Math.abs(endY - startY);
                    const maxX = Math.max(startX, endX);
                    const maxGutter = Math.max(0, svgRect.width - maxX - 4);
                    const midX = maxX + Math.min(maxGutter, Math.max(14, distY * 0.45));
                    const midY = (startY + endY) / 2;

                    disagreeingPaths.push(`
                        M ${startX} ${startY}
                        Q ${midX} ${startY} ${midX} ${midY}
                        Q ${midX} ${endY} ${endX} ${endY}
                    `);
                });
            }

            setCurves({
                agreeing: agreeingPaths,
                disagreeing: disagreeingPaths
            });
        };

        const frameId = window.requestAnimationFrame(computeCurves);
        const container = containerRef.current;
        let observer: ResizeObserver | null = null;
        if (container && typeof ResizeObserver !== 'undefined') {
            observer = new ResizeObserver(computeCurves);
            observer.observe(container);
        }
        window.addEventListener('resize', computeCurves);

        return () => {
            window.cancelAnimationFrame(frameId);
            observer?.disconnect();
            window.removeEventListener('resize', computeCurves);
        };
    }, [data]);

    if (loading) return <LoadingBounce />;
    if (error) return <div>Error: {error.message}</div>;
    if (!data?.keyIdea) return <div>Key idea not found</div>;

    const mainIdea = data.keyIdea;
    const sortedAgreeingIdeas = sortPhilosophers(mainIdea.agreeingKeyIdeas ?? []);
    const sortedDisagreeingIdeas = sortPhilosophers(mainIdea.disagreeingKeyIdeas ?? []);

    const allIdeasMap = new Map<string, IdeaWithType>();
    const addOrMergeIdea = (item: IdeaWithType) => {
        const key = item.id ?? item.text;
        const existing = allIdeasMap.get(key);
        if (existing) {
            existing.hasPositive = existing.hasPositive || item.hasPositive;
            existing.hasNegative = existing.hasNegative || item.hasNegative;
        } else {
            allIdeasMap.set(key, item);
        }
    };

    addOrMergeIdea({
        id: mainIdea.id,
        text: mainIdea.text,
        philosopher: mainIdea.philosopher,
        type: 'main',
        hasPositive: sortedAgreeingIdeas.length > 0,
        hasNegative: sortedDisagreeingIdeas.length > 0,
    });

    sortedAgreeingIdeas.forEach(idea => {
        const extra = idea.id ? relatedConnections.get(idea.id) : undefined;
        addOrMergeIdea({
            id: idea.id,
            text: idea.text,
            philosopher: idea.philosopher,
            type: 'agreeing',
            hasPositive: true,
            hasNegative: extra?.hasNegative ?? false,
        });
    });

    sortedDisagreeingIdeas.forEach(idea => {
        const extra = idea.id ? relatedConnections.get(idea.id) : undefined;
        addOrMergeIdea({
            id: idea.id,
            text: idea.text,
            philosopher: idea.philosopher,
            type: 'disagreeing',
            hasPositive: extra?.hasPositive ?? false,
            hasNegative: true,
        });
    });

    const allIdeas: IdeaWithType[] = Array.from(allIdeasMap.values());

    const renderPhilosopherSection = (philosopher: PhilosopherType, ideas: IdeaWithType[]) => (
        <div className="philosopher-section" key={philosopher.id}>
            <div style={{
                height: '10px',
            }} />
            <NavLink
                to={`/profile/${philosopher.username}`}
                style={{
                    textDecoration: 'none',
                    color: 'inherit',
                    display: 'block',
                    margin: `8px ${KEY_IDEA_TEXT_INSET}px`
                }}
            >
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                }}>
                    <QuoteImage
                        philosopher={philosopher}
                        width="48px"
                        height="48px"
                    />
                    <div>
                        <div style={{
                            fontSize: '18px',
                            fontWeight: 800,
                            opacity: 0.75,
                            color: theme.textPrimary,
                        }}>{philosopher.name}</div>
                        <div style={{
                            fontSize: '14px',
                            color: theme.textPrimary,
                            opacity: 0.7
                        }}>{philosopher.life}</div>
                    </div>
                </div>
            </NavLink>

            <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
            }}>
                {ideas.map(idea => (
                    <KeyIdeaRow
                        key={idea.id ?? idea.text}
                        id={idea.id ?? ''}
                        text={idea.text}
                        hasPositive={idea.hasPositive}
                        hasNegative={idea.hasNegative}
                        isCurrent={idea.type === 'main'}
                        rowId={`idea-${idea.id}`}
                        positiveDotId={`idea-pos-${idea.id}`}
                        negativeDotId={`idea-neg-${idea.id}`}
                    />
                ))}
            </div>
            <div style={{
                height: '10px',
            }} />
            <div style={{ padding: `0 ${KEY_IDEA_TEXT_INSET}px` }}>
                <Divider />
            </div>
        </div>
    );

    // Group ideas by philosopher and sort philosopher sections chronologically (matching iOS)
    const ideasByPhilosopher = allIdeas.reduce<Record<string, PhilosopherSection>>((acc, idea) => {
        const philosopherId = idea.philosopher.id ?? '';
        if (!acc[philosopherId]) {
            acc[philosopherId] = {
                philosopher: idea.philosopher,
                ideas: []
            };
        }
        acc[philosopherId].ideas.push(idea);
        return acc;
    }, {});

    const chronologicalSections = Object.values(ideasByPhilosopher).sort((a, b) =>
        comparePhilosophersChronologically(a.philosopher, b.philosopher)
    );

    return (
        <div style={{
            width: '100%',
            maxWidth: '600px',
        }}>
            {/* Navigation Bar */}
            <div style={{
                position: 'sticky',
                top: 0,
                backgroundColor: theme.bgFrosted,
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                zIndex: 100,
                height: '60px',
                width: '100%',
                borderBottomColor: theme.borderBar,
                borderBottomWidth: '4px',
                borderBottomStyle: 'solid',
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                gap: '8px',
                padding: '-20px',
            }}>
                <IconButton onClick={handleBack} accessibilityLabel='Go back'>
                    <FontAwesomeIcon icon={faArrowLeft} size="lg" />
                </IconButton>
                <div style={{
                    fontWeight: 700,
                    fontSize: '1.4em',
                    color: theme.textPrimary,
                }}>
                    {loading ? 'Loading...' : 'Key Idea'}
                </div>
                <Spacer />
                <IconButton onClick={handleShare} accessibilityLabel='Share'>
                    <FontAwesomeIcon icon={faArrowUpFromBracket} size="lg" />
                </IconButton>
            </div>
            <div ref={containerRef} style={{
                position: 'relative',
                margin: '0 auto',
                padding: '0px 24px',
                overflow: 'visible',
            }}>
                <svg
                    ref={svgRef}
                    style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        pointerEvents: 'none',
                        zIndex: 1,
                        overflow: 'visible',
                    }}
                >
                    {curves.agreeing.map((path, i) => (
                        <path
                            key={`agreeing-${i}`}
                            d={path}
                            stroke={colors.green}
                            strokeWidth="2"
                            fill="none"
                            opacity={0.55}
                        />
                    ))}
                    {curves.disagreeing.map((path, i) => (
                        <path
                            key={`disagreeing-${i}`}
                            d={path}
                            stroke={colors.darkRed}
                            strokeWidth="2"
                            fill="none"
                            opacity={0.55}
                        />
                    ))}
                </svg>

                <div style={{
                    position: 'relative',
                    zIndex: 2,
                    padding: '12px 0px',
                }}>
                    {chronologicalSections.map(({ philosopher, ideas }) =>
                        renderPhilosopherSection(philosopher, ideas)
                    )}
                </div>
            </div>
        </div>
    );
};

export default KeyIdea;