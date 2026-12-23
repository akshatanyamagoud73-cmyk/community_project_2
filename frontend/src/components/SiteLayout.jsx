import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function SiteLayout() {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const leave = () => { signOut(); navigate('/'); };

  return <>
    <header className="site-header">
      <div className="nav-wrap">
        <Link to="/" className="brand"><span className="brand-mark">✳</span><span>Clean<span className="brand-light">Street</span><small>COMMUNITY CLEAN, TOGETHER</small></span></Link>
        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/" end>Home</NavLink>
          {(!user || user.role === 'citizen') && <NavLink to={user ? '/report' : '/login'}>Report waste</NavLink>}
          <NavLink to="/map">Community map</NavLink>
          {user && <NavLink to={user.role === 'admin' ? '/admin' : '/dashboard'}>{user.role === 'admin' ? 'Admin desk' : 'Dashboard'}</NavLink>}
          {user && user.role === 'citizen' && <NavLink to="/track">My reports</NavLink>}
          {!user && <NavLink to="/login">Track report</NavLink>}
        </nav>
        <div className="nav-actions">
          <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}>{theme === 'light' ? '☾' : '☀'} <span>{theme === 'light' ? 'Dark' : 'Light'}</span></button>
          {user ? <><span className="nav-user">Hi, {user.name.split(' ')[0]}</span><button type="button" className="button button-outline button-small" onClick={leave}>Sign out</button></> : <><Link className="nav-login" to="/login">Log in</Link><Link className="button button-primary button-small" to="/register">Join the effort <span>↗</span></Link></>}
        </div>
      </div>
    </header>
    <main><Outlet /></main>
    <footer className="site-footer"><div className="footer-inner"><Link to="/" className="brand footer-brand"><span className="brand-mark">✳</span><span>Clean<span className="brand-light">Street</span></span></Link><p>Small reports. Cleaner streets. Stronger communities.</p><div><Link to="/map">Explore the map</Link><span>For collection help, contact your local municipal sanitation office.</span><span>© {new Date().getFullYear()} CleanStreet</span></div></div></footer>
  </>;
}
