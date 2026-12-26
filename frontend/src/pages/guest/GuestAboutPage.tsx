import { Link } from 'react-router-dom';
import { Building2, Droplets, Info, Leaf, QrCode, ShieldCheck, ShoppingBasket, Tractor } from 'lucide-react';
import { GuestLayout } from './GuestLayout';

const roles = [
  {
    title: 'Farmer Portal',
    icon: Tractor,
    description: 'Manage farms, zones, crops, smart irrigation plans, weather-aware recommendations, buyer discovery, and QR traceability approvals.',
    login: '/farmer/login',
    register: '/farmer/register',
  },
  {
    title: 'Business Buyer Portal',
    icon: Building2,
    description: 'Maintain a business profile, specify produce categories and preferred regions, and connect with farmers.',
    login: '/buyer/login',
    register: '/buyer/register',
  },
  {
    title: 'Consumer Portal',
    icon: ShoppingBasket,
    description: 'Create a consumer profile with preferred location and explore approved farm origins and produce journeys.',
    login: '/consumer/login',
    register: '/consumer/register',
  },
];

const topics = [
  {
    title: 'Smart Irrigation & Water Stewardship',
    icon: Droplets,
    text: 'General educational overview: Farmers in AGROVERSE can model irrigation plans using soil type, growth stage, moisture targets, and weather context.',
  },
  {
    title: 'Farm-to-Family QR Traceability',
    icon: QrCode,
    text: 'General educational overview: Farm owners explicitly choose which farms and crop batches are publicly visible via permanent QR URLs.',
  },
  {
    title: 'Agricultural Transparency',
    icon: Leaf,
    text: 'General educational overview: Only farmer-approved fields appear in Guest Mode. Private operational records, emails, phone numbers, and transactions stay protected.',
  },
  {
    title: 'Role-Based Security',
    icon: ShieldCheck,
    text: 'General educational overview: All mutating actions and private dashboards are enforced on the backend by authentication and role-based access control.',
  },
];

export function GuestAboutPage() {
  return (
    <GuestLayout>
      <div style={{ marginBottom: 24 }}>
        <span className="gp-kicker"><Info size={14} aria-hidden="true" /> About AGROVERSE</span>
        <h1 className="gp-title" style={{ fontSize: 'clamp(28px, 4vw, 42px)' }}>Connected agricultural ecosystem</h1>
        <p className="gp-subtitle">
          This page provides general educational information about how AGROVERSE portals work. It does not represent live sensor telemetry or fabricated farm records.
        </p>
      </div>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ marginBottom: 14 }}>How the Ecosystem Connects</h2>
        <div className="gp-grid">
          {roles.map(({ title, icon: Icon, description, login, register }) => (
            <article key={title} className="gp-card">
              <span className="gp-timeline__icon"><Icon size={18} aria-hidden="true" /></span>
              <h3>{title}</h3>
              <p>{description}</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 'auto', paddingTop: 6 }}>
                <Link className="gp-btn gp-btn--primary" to={login}>Sign In</Link>
                <Link className="gp-btn gp-btn--secondary" to={register}>Register</Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2 style={{ marginBottom: 14 }}>Core Platform Concepts (Educational Overview)</h2>
        <div className="gp-grid">
          {topics.map(({ title, icon: Icon, text }) => (
            <article key={title} className="gp-card">
              <span className="gp-badge"><Icon size={12} aria-hidden="true" /> Educational</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
    </GuestLayout>
  );
}
