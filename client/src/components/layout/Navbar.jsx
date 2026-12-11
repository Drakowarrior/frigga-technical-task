import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { useToast } from '../../hooks/useToast.js';
import { Avatar, Button } from '../ui/index.js';
import './Navbar.css';

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 8);
    }
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  async function handleLogout() {
    await logout();
    addToast('Signed out. See you next chai run.');
    navigate('/login');
  }

  return (
    <header className={`km-nav ${scrolled ? 'km-nav--scrolled' : ''}`}>
      <a href="#main-content" className="km-skip-link">
        Skip to content
      </a>
      <div className="container km-nav-inner">
        <Link to={isAuthenticated ? '/groups' : '/'} className="km-brand">
          <span className="km-brand-dot" aria-hidden="true" />
          KhataMate
        </Link>

        <nav className="km-nav-actions" aria-label="Main navigation">
          {isAuthenticated ? (
            <>
              <Link to="/groups" className="km-nav-link">
                Groups
              </Link>
              <span className="km-nav-user">
                <Avatar name={user.name} size={32} />
                <span className="km-nav-username">{user.name}</span>
              </span>
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Link to="/login" className="km-nav-link">
                Sign in
              </Link>
              <Link to="/register" className="km-btn km-btn--primary km-btn--sm">
                Start a group
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
