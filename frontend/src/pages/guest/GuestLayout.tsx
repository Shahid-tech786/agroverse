import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ArrowLeft, Compass, Eye, Info, MapPin, QrCode, Sprout } from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import '../../styles/guest-portal.css';

interface GuestLayoutProps {
  children: ReactNode;
}

const navItems = [
  { to: '/explore', label: 'Home', icon: Compass, end: true },
  { to: '/explore/farms', label: 'Farms', icon: MapPin },
  { to: '/explore/produce', label: 'Produce', icon: Sprout },
  { to: '/explore/traceability', label: 'QR Traceability', icon: QrCode },
  { to: '/explore/about', label: 'About', icon: Info },
];

export function GuestLayout({ children }: GuestLayoutProps) {
  return (
    <div className="gp-shell">
      <header className="gp-header">
        <div className="gp-header__inner">
          <Link to="/explore" style={{ textDecoration: 'none' }} aria-label="AGROVERSE Guest Home">
            <BrandLogo />
          </Link>

          <nav className="gp-nav" aria-label="Guest portal navigation">
            {navItems.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => `gp-nav__link${isActive ? ' is-active' : ''}`}
              >
                <Icon size={15} aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="gp-status" title="Read-only public access">
              <Eye size={14} aria-hidden="true" />
              Welcome, Guest
            </span>
            <Link to="/" className="gp-btn gp-btn--secondary" style={{ padding: '7px 12px', fontSize: 13 }}>
              <ArrowLeft size={14} aria-hidden="true" />
              Portals
            </Link>
          </div>
        </div>
      </header>

      <main className="gp-main">{children}</main>

      <footer className="gp-footer">
        <div className="gp-footer__inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <BrandLogo />
            <span>Smart Agriculture. Connected Future.</span>
          </div>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <Link to="/explore/farms" style={{ color: 'inherit', textDecoration: 'none' }}>Public Farms</Link>
            <Link to="/explore/produce" style={{ color: 'inherit', textDecoration: 'none' }}>Produce Explorer</Link>
            <Link to="/explore/traceability" style={{ color: 'inherit', textDecoration: 'none' }}>QR Traceability</Link>
            <Link to="/" style={{ color: 'inherit', textDecoration: 'none', fontWeight: 600 }}>Choose Account Portal</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
