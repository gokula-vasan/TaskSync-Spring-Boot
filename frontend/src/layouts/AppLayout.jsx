import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Activity, Bell, BriefcaseBusiness, CheckSquare2, ChevronDown, Command, LayoutDashboard, LogOut, Menu, Moon, Plus, Search, Settings, Sun, Users, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { notificationApi } from '../api/notificationApi';
import { queryKeys } from '../constants';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useWebSocket } from '../context/WebSocketContext';
import { Avatar, IconButton } from '../components/ui';

const navigation = [
  { group: 'WORKSPACE', items: [
    { label: 'Overview', path: '/dashboard', icon: LayoutDashboard },
    { label: 'My tasks', path: '/my-tasks', icon: CheckSquare2 },
    { label: 'Teams', path: '/teams', icon: Users },
    { label: 'Projects', path: '/projects', icon: BriefcaseBusiness },
  ] },
  { group: 'COLLABORATION', items: [
    { label: 'Notifications', path: '/notifications', icon: Bell, badge: true },
    { label: 'Activity', path: '/activity', icon: Activity },
  ] },
];

function titleFor(path) {
  if (path.startsWith('/teams/')) return 'Team workspace';
  if (path.startsWith('/projects/')) return 'Project workspace';
  return ({ '/dashboard': 'Overview', '/my-tasks': 'My tasks', '/teams': 'Teams', '/projects': 'Projects', '/notifications': 'Notifications', '/activity': 'Activity', '/profile': 'Profile', '/settings': 'Settings' })[path] || 'Workspace';
}

function ConnectionState({ status }) {
  const labels = { live: 'Live', connecting: 'Connecting', reconnecting: 'Reconnecting', offline: 'Offline' };
  return <span className={`connection connection-${status}`} title={`Real-time connection: ${labels[status]}`}><i />{labels[status]}</span>;
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { mode, setMode } = useTheme();
  const { status } = useWebSocket();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const unreadQuery = useQuery({ queryKey: queryKeys.unread, queryFn: notificationApi.unreadCount, refetchInterval: 60_000 });
  const unread = unreadQuery.data?.count || 0;
  const title = titleFor(location.pathname);

  function onSearch(event) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get('search')?.toString().trim();
    navigate(value ? `/my-tasks?search=${encodeURIComponent(value)}` : '/my-tasks');
  }

  function cycleTheme() {
    setMode(mode === 'light' ? 'dark' : mode === 'dark' ? 'system' : 'light');
  }

  function signOut() { logout(); navigate('/login', { replace: true }); }

  return <div className="app-shell">
    {mobileOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <div className="brand-row"><NavLink className="brand" to="/dashboard" onClick={() => setMobileOpen(false)}><span className="brand-mark"><Command size={18} /></span><span>Task<span>Sync</span></span></NavLink><IconButton className="mobile-close" label="Close navigation" onClick={() => setMobileOpen(false)}><X size={18} /></IconButton></div>
      <button className="workspace-switcher" type="button" onClick={() => navigate('/teams')}><span className="workspace-avatar">T</span><span className="workspace-copy"><strong>Personal workspace</strong><small>TaskSync</small></span><ChevronDown size={15} /></button>
      <nav className="sidebar-nav" aria-label="Main navigation">{navigation.map((section) => <div className="nav-section" key={section.group}><div className="nav-label">{section.group}</div>{section.items.map(({ label, path, icon: Icon, badge }) => <NavLink key={path} to={path} onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-link ${isActive || (path === '/projects' && location.pathname.startsWith('/projects/')) || (path === '/teams' && location.pathname.startsWith('/teams/')) ? 'nav-active' : ''}`}><Icon size={17} strokeWidth={1.8} /><span>{label}</span>{badge && unread > 0 && <span className="nav-badge">{unread > 99 ? '99+' : unread}</span>}</NavLink>)}</div>)}</nav>
      <div className="sidebar-bottom"><div className="nav-label">PREFERENCES</div><NavLink to="/profile" className={({ isActive }) => `nav-link ${isActive ? 'nav-active' : ''}`} onClick={() => setMobileOpen(false)}><Users size={17} /><span>Profile</span></NavLink><NavLink to="/settings" className={({ isActive }) => `nav-link ${isActive ? 'nav-active' : ''}`} onClick={() => setMobileOpen(false)}><Settings size={17} /><span>Settings</span></NavLink>
        <div className="account-menu"><Avatar name={user?.name} size="md" /><span className="account-copy"><strong>{user?.name || 'Workspace user'}</strong><small>{user?.email}</small></span><details className="user-menu"><summary aria-label="Account menu"><ChevronDown size={16} /></summary><div className="user-menu-popover"><NavLink to="/profile" onClick={() => setMobileOpen(false)}>Your profile</NavLink><button onClick={signOut}><LogOut size={15} /> Sign out</button></div></details></div>
      </div>
    </aside>
    <div className="app-main">
      <header className="topbar">
        <div className="topbar-left"><IconButton className="mobile-menu" label="Open navigation" onClick={() => setMobileOpen(true)}><Menu size={19} /></IconButton><div className="topbar-title"><span className="crumb-root">Workspace</span><span className="crumb-divider">/</span><strong>{title}</strong></div></div>
        <div className="topbar-actions"><form className="global-search" onSubmit={onSearch}><Search size={16} /><input name="search" aria-label="Search my tasks" placeholder="Search tasks…" /><kbd>↵</kbd></form>
          <ConnectionState status={status} />
          <button className="topbar-icon has-count" type="button" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} onClick={() => navigate('/notifications')}><Bell size={18} />{unread > 0 && <i>{unread > 9 ? '9+' : unread}</i>}</button>
          <button className="topbar-icon" type="button" aria-label={`Change theme, current ${mode}`} onClick={cycleTheme}>{mode === 'dark' ? <Moon size={18} /> : <Sun size={18} />}</button>
          <button className="quick-create" onClick={() => navigate('/projects', { state: { openCreate: true } })}><Plus size={16} /><span>Create</span></button>
        </div>
      </header>
      <main className="main-content"><Outlet /></main>
      <footer className="app-footer"><span>TaskSync</span><span>Work, in sync.</span></footer>
    </div>
  </div>;
}
