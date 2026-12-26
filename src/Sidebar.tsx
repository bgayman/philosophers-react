import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { navigation } from './navigation';
import colors from './color';
import theme from './theme';
import Spacer from './Spacer';
import { useAccount } from './account/AccountContext';

interface SidebarProps {
    compact?: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({ compact = false }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const { isSignedIn, session, signOut } = useAccount();
    const handlePost = () => {
        navigate("/compose/post", {
            state: {
                backgroundLocation: location
            }
        });
    };

    const handleLogout = async () => {
        await signOut();
        navigate('/profile');
    };

    return (
        <nav aria-label="Main"
            style={{
                width: compact ? '60px' : '275px',
                height: '100vh',
                boxSizing: 'border-box',
                overflowY: 'auto',
                backgroundColor: theme.bgSidebar,
                padding: '20px 0px',
                display: 'flex',
                flexDirection: 'column',
                gap: '0px',
                position: 'sticky',
                top: '0',
                marginBlockStart: 'auto',
                alignItems: compact ? 'center' : 'start',
                transition: 'width 0.3s ease',
                borderRight: compact ? `0.5px solid ${theme.divider}` : 'none'
            }}
        >
            <NavLink
                to="/"
                end
                style={({ isActive }) => ({
                    ...navLinkStyle,
                    ...(isActive ? activeStyle : {}),
                    margin: compact ? '10px 0' : '10px 30px',
                })}
            >
                <img
                    src="/icStone@100x.svg"
                    alt="stone logo"
                    width={compact ? "40px" : "80px"}
                    height={compact ? "40px" : "80px"}
                />
            </NavLink>
            {navigation.map(({ path, label, end, icon, activeIcon, also }) => (
                <NavLink
                    key={path}
                    to={path}
                    end={end}
                    aria-label={label}
                    title={compact ? label : undefined}
                    className="nav-link"
                    style={({ isActive }) => ({
                        ...navLinkStyle,
                        ...(isActive || (also && location.pathname.startsWith(also)) ? activeStyle : {}),
                        // Keep Post and account controls within reach on shorter screens.
                        margin: compact ? '8px 0' : 'clamp(0px, 5vh - 36px, 8px) 14px',
                        padding: compact ? '12px 6px' : '12px 16px',
                        justifyContent: 'center',
                        gap: '10px',
                    })}
                >
                    {({ isActive }) => (
                        <>
                            <FontAwesomeIcon icon={isActive ? activeIcon : icon} />
                            {!compact && label}
                        </>
                    )}
                </NavLink>
            ))}
            {!compact && (
                <button
                    style={{
                        marginTop: '10px',
                        marginBottom: '10px',
                        padding: '15px 15px',
                        backgroundColor: colors.blue,
                        color: colors.white,
                        border: 'none',
                        borderRadius: '30px',
                        cursor: 'pointer',
                        fontSize: '1.5em',
                        fontWeight: 800,
                        width: '90%',
                    }}
                    onClick={handlePost}
                >
                    Post
                </button>
            )}

            <Spacer />

            {!compact && isSignedIn && session && (
                <>
                    <NavLink
                        to="/profile"
                        className={"nav-link"}
                        style={{
                            margin: '0 20px 10px 20px',
                            padding: '10px 14px',
                            textDecoration: 'none',
                            color: theme.textNav,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '2px',
                        }}
                    >
                        <span style={{ fontWeight: 700, fontSize: '0.95em', color: theme.textPrimary }}>
                            {session.user.displayName}
                        </span>
                        <span style={{ fontSize: '0.75em', color: theme.textMuted }}>
                            Synced with Passkey
                        </span>
                    </NavLink>
                    <div style={{ margin: '0 30px 20px 30px' }}>
                        <button
                            onClick={handleLogout}
                            style={{
                                width: '100%',
                                padding: '10px 15px',
                                backgroundColor: colors.blue,
                                color: colors.white,
                                border: 'none',
                                borderRadius: '30px',
                                cursor: 'pointer',
                                fontSize: '1em',
                                fontWeight: 700,
                            }}
                        >
                            Sign Out
                        </button>
                    </div>
                </>
            )}

            {!compact && !isSignedIn && (
                <div style={{ margin: '0 30px 40px 30px' }}>
                    <button
                        onClick={() => navigate('/auth')}
                        style={{
                            width: '100%',
                            padding: '10px 15px',
                            backgroundColor: colors.blue,
                            color: colors.white,
                            border: 'none',
                            borderRadius: '30px',
                            cursor: 'pointer',
                            fontSize: '1em',
                            fontWeight: 700,
                        }}
                    >
                        Sign In
                    </button>
                </div>
            )}
        </nav>
    );
};

const navLinkStyle: React.CSSProperties = {
    textDecoration: 'none',
    color: theme.textNav,
    fontSize: '1.5em',
    display: 'flex',
    alignItems: 'center',
    fontWeight: 600,
};

const activeStyle: React.CSSProperties = {
    fontWeight: 900,
    fontSize: '1.625em',
    color: theme.accentStrong,
};

export default Sidebar;
