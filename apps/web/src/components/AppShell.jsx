import { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity, Bell, Building2, ChevronDown, ClipboardList, LayoutDashboard,
  LogOut, Menu, Plus, Search, Settings2, ShieldCheck, Users, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { ThemeToggle } from './ThemeToggle.jsx';
import { api } from '../lib/api.js';

const links = {
  student: [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/complaints', label: 'My complaints', icon: ClipboardList },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ],
  faculty: [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/complaints', label: 'Assigned to me', icon: ClipboardList },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ],
  admin: [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/complaints', label: 'All complaints', icon: ClipboardList },
    { to: '/users', label: 'People', icon: Users },
    { to: '/settings', label: 'Campus setup', icon: Settings2 },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ],
};

export function AppShell({ children }) {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [noticeCount, setNoticeCount] = useState(0);
  const [noticeError, setNoticeError] = useState('');
  const [apiStatus, setApiStatus] = useState('checking');
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    api('/notifications?unread=true')
      .then((r) => {
        if (active) {
          setNoticeCount(r.notifications.length);
          setNoticeError('');
        }
      })
      .catch((error) => {
        if (active) setNoticeError(error.message);
      });
    return () => { active = false; };
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    async function checkApi() {
      try {
        await api('/health');
        if (active) setApiStatus('online');
      } catch {
        if (active) setApiStatus('offline');
      }
    }
    checkApi();
    const timer = window.setInterval(checkApi, 30000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  const name = user?.name || 'Campus member';
  const initials = name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase();
  const roleName = user?.role === 'admin' ? 'Administrator' : user?.role === 'faculty' ? 'Faculty member' : 'Student';

  return (
    <div className="app-frame">
      {menuOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand-lockup">
          <div className="brand-mark"><Building2 size={19} strokeWidth={2.2} /></div>
          <div><strong>smart campus</strong><span>Campus care, connected</span></div>
          <button className="icon-btn sidebar-close" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={18} /></button>
        </div>

        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav">
          {links[user?.role]?.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
              {label === 'Notifications' && noticeCount > 0 && <span className="nav-count">{noticeCount}</span>}
            </NavLink>
          ))}
        </nav>

        {user?.role === 'student' && (
          <div className="sidebar-cta">
            <div className="cta-spark">✳</div>
            <strong>Something needs attention?</strong>
            <p>Let’s get it to the right people.</p>
            <button className="button button-primary button-small" onClick={() => navigate('/complaints/new')}><Plus size={15} /> New complaint</button>
          </div>
        )}

        <div className="sidebar-bottom">
          <div className="status-line"><span className={`online-dot ${apiStatus === 'offline' ? 'offline-dot' : ''}`} />{apiStatus === 'online' ? 'API connected' : apiStatus === 'offline' ? 'API unavailable' : 'Checking API…'}</div>
          <button className="profile-card" onClick={() => navigate('/profile')}>
            <span className="avatar">{initials}</span>
            <span className="profile-copy"><strong>{name}</strong><small>{roleName}</small></span>
            <ChevronDown size={16} className="profile-chevron" />
          </button>
          <button className="signout-link" onClick={() => { logout(); navigate('/'); }}><LogOut size={15} /> Sign out</button>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <button className="icon-btn mobile-menu" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
          <div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>{pageTitle(location.pathname)}</strong></div>
          <div className="topbar-actions">
            <div className="topbar-status"><span className={`online-dot ${apiStatus === 'offline' ? 'offline-dot' : ''}`} />{apiStatus === 'online' ? 'Updates every 30 sec' : apiStatus === 'offline' ? 'Connection issue' : 'Connecting…'}</div>
            <button className="icon-btn search-action" onClick={() => navigate('/complaints')} aria-label="Search complaints"><Search size={18} /></button>
            <ThemeToggle />
            <button className="icon-btn notification-action" onClick={() => navigate('/notifications')} aria-label="Notifications">
              <Bell size={18} />{noticeCount > 0 && <i />}
            </button>
            <button className="avatar topbar-avatar" onClick={() => navigate('/profile')} aria-label="Open profile">{initials}</button>
          </div>
        </header>
        {noticeError && <div className="alert-error notification-alert" role="status">Couldn’t refresh notifications: {noticeError}</div>}
        <motion.div key={location.pathname} className="page-content" initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
          {children}
        </motion.div>
        <footer className="app-footer"><span>© 2026 Smart Campus</span><span><ShieldCheck size={13} /> A better campus starts with listening.</span><span><Activity size={13} /> Campus operations</span></footer>
      </main>
    </div>
  );
}

function pageTitle(path) {
  if (path === '/dashboard') return 'Overview';
  if (path === '/complaints/new') return 'New complaint';
  if (path.startsWith('/complaints/')) return 'Complaint details';
  if (path === '/complaints') return 'Complaints';
  if (path === '/notifications') return 'Notifications';
  if (path === '/users') return 'People';
  if (path === '/settings') return 'Campus setup';
  if (path === '/profile') return 'Profile & settings';
  return 'Workspace';
}
