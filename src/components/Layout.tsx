import {useEffect, useMemo, useState} from 'react';
import {
  Activity,
  BarChart3,
  CalendarCheck2,
  CalendarDays,
  ChevronDown,
  Database,
  Home,
  Layers3,
  LogOut,
  Menu,
  Plus,
  Settings,
  Shield,
  Star,
  UsersRound,
  UserRound,
  X,
  Zap,
  CircleHelp,
} from 'lucide-react';
import {NavLink, Outlet, useLocation, useNavigate} from 'react-router-dom';
import {cn} from '../lib/utils';
import {useGroup, canManage, isSystemAdmin} from '../hooks/useGroup';
import {useAuth} from '../contexts/AuthContext';
import PlayerAvatar from './PlayerAvatar';
import AppInstallBanner from './AppInstallBanner';
import NotificationCenter from './NotificationCenter';
import {useRealtimeInvalidation} from '../hooks/useRealtime';
import {syncExistingPushSubscription} from '../lib/pushNotifications';
import RouteMotion from './RouteMotion';
import MatchJourneyBar from './MatchJourneyBar';
import ThemeToggle from './ThemeToggle';
import {launchTutorial} from './Onboarding';

const base = [
  ['/', 'בית', Home],
  ['/matches', 'משחקים', CalendarDays],
  ['/availability', 'זמינות', CalendarCheck2],
  ['/squad', 'סגל', UsersRound],
  ['/groups', 'הקבוצות שלי', Layers3],
  ['/stats', 'סטטיסטיקות', BarChart3],
  ['/ratings', 'דירוגים', Star],
  ['/activity', 'פעילות', Activity],
] as const;

const primaryMobilePaths = ['/', '/matches', '/stats', '/squad'];

export default function Layout() {
  const {data: g, memberships, setActiveGroupId} = useGroup();
  const navigate = useNavigate();
  const location = useLocation();
  const {profile, signOut, user} = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);
  const [groupOpen, setGroupOpen] = useState(false);
  useRealtimeInvalidation(`active-group-permissions-${g?.member.user_id}`, ['group_members', 'member_permissions'], [['my-groups']], !!g);
  useEffect(() => {
    if (user?.id) void syncExistingPushSubscription().catch(() => undefined);
  }, [user?.id]);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const requestedGroup = params.get('group');
    if (!requestedGroup || !memberships.length) return;
    if (memberships.some((membership) => membership.group.id === requestedGroup)) setActiveGroupId(requestedGroup);
    params.delete('group');
    navigate({pathname: location.pathname, search: params.toString() ? `?${params}` : ''}, {replace: true});
  }, [location.pathname, location.search, memberships, navigate, setActiveGroupId]);

  const links = useMemo(() => {
    const next: any[] = [...base];
    if (canManage(g)) next.push(['/admin', 'ניהול קבוצה', Shield]);
    if (canManage(g, 'manage_members')) next.push(['/group-settings', 'הגדרות קבוצה', Settings]);
    if (isSystemAdmin(profile)) next.push(['/system-admin', 'מערכת', Database]);
    next.push(['/help', 'עזרה והדרכה', CircleHelp]);
    return next;
  }, [g, profile]);

  const primaryMobile = primaryMobilePaths.map((path) => links.find(([to]) => to === path)).filter(Boolean) as any[];
  const moreMobile = links.filter(([to]) => !primaryMobilePaths.includes(to));
  const moreIsActive = moreMobile.some(([to]) => location.pathname === to || location.pathname.startsWith(`${to}/`));
  const navSections = [
    {label: 'המגרש', paths: ['/', '/matches', '/availability']},
    {label: 'הקבוצה', paths: ['/squad', '/stats', '/ratings', '/activity', '/groups']},
    {label: 'ניהול', paths: ['/admin', '/group-settings', '/system-admin', '/help']},
  ].map((section) => ({...section, links: links.filter(([to]) => section.paths.includes(to))})).filter((section) => section.links.length);

  useEffect(() => {
    setMoreOpen(false);
    setGroupOpen(false);
  }, [location.pathname]);
  useEffect(() => {
    if (!moreOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [moreOpen]);

  const chooseGroup = (id: string) => {
    setActiveGroupId(id);
    setGroupOpen(false);
    navigate('/');
  };

  return (
    <div className="app-shell">
      <aside className="desktop-sidebar">
        <div className="brand-mark">
          <span><img src="/brand/teamup-logo-128.png" alt="" /></span>
          <div>
            <strong>TEAMUP</strong>
            <small>קבוצות, משחקים ואנשים</small>
          </div>
        </div>
        <nav data-tour="navigation" aria-label="ניווט ראשי">
          {navSections.map((section) => <section className="sidebar-nav-section" key={section.label}>
            <small>{section.label}</small>
            {section.links.map(([to, label, Icon]) => (
              <NavLink key={to} to={to} end={to === '/'} className={({isActive}) => cn('side-link', isActive && 'active')}>
                <Icon size={19} />
                <span>{label}</span>
              </NavLink>
            ))}
          </section>)}
        </nav>
        <div className="sidebar-profile">
          <NavLink to="/profile">
            <UserRound size={20} />
            <span>{profile?.first_name || 'פרופיל'}</span>
          </NavLink>
          <button onClick={signOut} title="יציאה מהחשבון">
            <LogOut size={19} />
          </button>
        </div>
      </aside>

      <div className="content-shell">
        <header className="desktop-topbar">
          <div>
            <p>הקבוצה הפעילה</p>
            <div className="topbar-group-row">
              <span className="group-color-dot" style={{background: g?.group.theme_color || '#2563eb'}} />
              <h2>{g?.group.name || 'הקבוצה שלי'}</h2>
              {memberships.length > 1 && (
                <select value={g?.group.id || ''} onChange={(e) => setActiveGroupId(e.target.value)}>
                  {memberships.map((x) => (
                    <option key={x.group.id} value={x.group.id}>
                      {x.group.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
          <div className="topbar-actions">
            <ThemeToggle inline />
            <span data-tour="notifications"><NotificationCenter /></span>
            <NavLink to="/profile" className="profile-chip">
              <UserRound size={19} />
              {profile?.first_name || 'פרופיל'}
            </NavLink>
          </div>
        </header>

        <header className="mobile-topbar safe-top">
          <button className="mobile-group-button" onClick={() => setGroupOpen((v) => !v)} aria-expanded={groupOpen}>
            <span className="mobile-group-logo" style={{'--group-color': g?.group.theme_color || '#2563eb'} as React.CSSProperties}><img src="/brand/teamup-logo-128.png" alt="" /></span>
            <span>
              <small>הקבוצה הפעילה</small>
              <strong>{g?.group.name || 'בחירת קבוצה'}</strong>
            </span>
            {memberships.length > 1 && <ChevronDown size={18} className={cn(groupOpen && 'rotate-180')} />}
          </button>
          <div className="mobile-top-actions">
            <ThemeToggle inline />
            <span data-tour="notifications"><NotificationCenter /></span>
            <NavLink to="/profile" className="mobile-avatar" aria-label="פרופיל">
              <PlayerAvatar profile={profile} className="avatar-fill"/>
            </NavLink>
          </div>
          {groupOpen && memberships.length > 1 && (
            <div className="mobile-group-menu card">
              <div className="mobile-group-menu-head">
                <strong>מעבר קבוצה</strong>
                <NavLink to="/groups">ניהול קבוצות</NavLink>
              </div>
              {memberships.map((x) => (
                <button key={x.group.id} onClick={() => chooseGroup(x.group.id)} className={cn(x.group.id === g?.group.id && 'active')}>
                  <span className="group-color-dot" style={{background: x.group.theme_color || '#2563eb'}} />
                  <span>
                    <strong>{x.group.name}</strong>
                    <small>{x.member.role === 'admin' ? 'מנהל קבוצה' : 'שחקן'}</small>
                  </span>
                  {x.group.id === g?.group.id && <span className="active-check">פעילה</span>}
                </button>
              ))}
            </div>
          )}
        </header>

        <div data-tour="install"><AppInstallBanner /></div>
        <MatchJourneyBar />
        <button className="context-help" onClick={() => { const map: Record<string,string> = {"/":"dashboard","/matches":"registration","/availability":"availability","/squad":"squad","/stats":"stats","/ratings":"ratings","/admin":"admin-matches","/group-settings":"admin-group"}; launchTutorial(map[location.pathname] || "start"); }} aria-label="הדרכה למסך זה" title="הדרכה למסך זה"><CircleHelp size={18}/></button>
        <main className="page-wrap" data-tour="page">
          <RouteMotion routeKey={location.pathname}>
            <Outlet />
          </RouteMotion>
        </main>
        {canManage(g) && (
          <div className="quick-fab">
            <button title="פעולות מהירות" onClick={() => navigate('/admin')}>
              <Zap size={20} />
              <span>פעולות מהירות</span>
              <Plus size={17} />
            </button>
          </div>
        )}
      </div>

      <nav data-tour="mobile-navigation" className="mobile-nav safe-bottom">
        {primaryMobile.map(([to, label, Icon]) => (
          <NavLink key={to} to={to} end={to === '/'} className={({isActive}) => cn('mobile-link', isActive && 'active')}>
            <Icon size={21} />
            <span>{label}</span>
          </NavLink>
        ))}
        <button className={cn('mobile-link mobile-more-button', moreIsActive && 'active')} onClick={() => setMoreOpen(true)}>
          <Menu size={22} />
          <span>עוד</span>
        </button>
      </nav>

      {moreOpen && (
        <div className="mobile-sheet-layer" role="dialog" aria-modal="true" aria-label="תפריט נוסף">
          <button className="mobile-sheet-backdrop" aria-label="סגירת תפריט" onClick={() => setMoreOpen(false)} />
          <section className="mobile-more-sheet safe-bottom">
            <div className="sheet-handle" />
            <div className="mobile-sheet-head">
              <div>
                <small>TEAMUP</small>
                <h2>כל הכלים שלך</h2>
              </div>
              <button onClick={() => setMoreOpen(false)} aria-label="סגירה">
                <X size={21} />
              </button>
            </div>
            <div className="mobile-sheet-user">
              <NavLink to="/profile">
                <PlayerAvatar profile={profile} className="mobile-sheet-avatar"/>
                <span>
                  <strong>{profile?.first_name || 'הפרופיל שלי'}</strong>
                  <small>פרופיל, עמדות והגדרות</small>
                </span>
              </NavLink>
              <button onClick={signOut}>
                <LogOut size={19} />
                <span>יציאה</span>
              </button>
            </div>
            <div className="mobile-more-grid">
              {moreMobile.map(([to, label, Icon]) => (
                <NavLink key={to} to={to} className={({isActive}) => cn('mobile-more-card', isActive && 'active')}>
                  <span className="mobile-more-icon">
                    <Icon size={23} />
                  </span>
                  <strong>{label}</strong>
                  <small>{mobileDescription(to)}</small>
                </NavLink>
              ))}
            </div>
          </section>
        </div>
      )}

    </div>
  );
}

function mobileDescription(path: string) {
  const descriptions: Record<string, string> = {
    '/': 'המשחק הבא והמשימות שלך',
    '/matches': 'המשחקים הקרובים שלך',
    '/availability': 'בחירת הימים שמתאימים לך',
    '/squad': 'כל השחקנים והפרופילים',
    '/groups': 'מעבר וניהול קבוצות',
    '/stats': 'דירוגים, הישגים ומובילים',
    '/ratings': 'דירוג שחקנים ובחירת MVP',
    '/profile': 'פרטים, עמדות והתראות',
    '/activity': 'כל מה שקרה בקבוצה',
    '/admin': 'משחקים, סקרים ופעולות',
    '/group-settings': 'חברים, הזמנות והרשאות',
    '/system-admin': 'ניהול פלטפורמת TEAMUP',
  };
  return descriptions[path] || 'פתיחת המסך';
}
