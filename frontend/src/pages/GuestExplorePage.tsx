import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Compass, Eye, LockKeyhole, QrCode, Sprout } from 'lucide-react';
import { apiFetch } from '../api/client';
import { BrandLogo } from '../components/BrandLogo';

export function GuestExplorePage() {
  const [overview, setOverview] = useState<{ publicFeatures: string[] } | null>(null);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [promptVisible, setPromptVisible] = useState(false);

  useEffect(() => {
    apiFetch<{ publicFeatures: string[] }>('/api/public/overview')
      .then(setOverview)
      .catch((error: unknown) => {
        setOverview({ publicFeatures: [] });
        setOverviewError(error instanceof Error ? error.message : 'Could not load public AGROVERSE information.');
      });
  }, []);

  return (
    <div className="guest-page">
      <header className="guest-header">
        <div className="guest-header__inner">
          <BrandLogo />
          <nav className="guest-nav" aria-label="Guest navigation">
            <span className="guest-mode"><Eye aria-hidden="true" /> Guest Mode</span>
            <Link to="/" className="guest-back"><ArrowLeft aria-hidden="true" /> Portal Selection</Link>
          </nav>
        </div>
      </header>

      <main className="guest-main">
        <section className="guest-hero">
          <div className="guest-hero__copy">
            <span className="guest-kicker"><span /> Public access</span>
            <h1>Explore AGROVERSE,<br /><span>at your own pace.</span></h1>
            <p>Get to know the connected agriculture ecosystem and the public information it shares. You can look around without creating an account.</p>
            <div className="guest-hero__actions">
              <a href="#guest-features" className="guest-primary-link">Explore public features <ArrowRight aria-hidden="true" /></a>
              <Link to="/" className="guest-secondary-link">Choose an account portal</Link>
            </div>
          </div>
          <div className="guest-hero__visual" role="img" aria-label="Sunlit green farmland with smart agriculture technology" />
          <div className="guest-hero__badge"><Compass aria-hidden="true" /><span>Welcome, guest</span></div>
        </section>

        <section id="guest-features" className="guest-content">
          {overviewError && <p role="alert"><strong>Public information unavailable:</strong> {overviewError}</p>}
          <div className="guest-section-heading">
            <span>Discover what is open to everyone</span>
            <h2>A clearer view from farm to family</h2>
          </div>

          <div className="guest-feature-grid">
            <article className="guest-feature-card guest-feature-card--journey">
              <div className="guest-feature-card__icon"><QrCode aria-hidden="true" /></div>
              <span className="guest-coming-soon">Farmer approved</span>
              <h3>Farm-to-Family QR Journey</h3>
              <p>Farmers can share permanent QR links to public farm information and approved crop batches.</p>
              <div className="guest-feature-card__foot"><Sprout aria-hidden="true" /> Transparent produce journeys</div>
            </article>
            <article className="guest-feature-card guest-feature-card--overview">
              <div className="guest-feature-card__icon"><Compass aria-hidden="true" /></div>
              <h3>AGROVERSE overview</h3>
              <p>Learn how farmers, buyers and consumers connect through one agriculture platform.</p>
              {overview && overview.publicFeatures.length > 0 && (
                <ul>{overview.publicFeatures.map((feature) => <li key={feature}><Check aria-hidden="true" />{feature}</li>)}</ul>
              )}
            </article>
            <article className="guest-feature-card guest-feature-card--read-only">
              <div className="guest-feature-card__icon"><LockKeyhole aria-hidden="true" /></div>
              <h3>Browse with confidence</h3>
              <p>Guest access is read-only. Private records and account actions stay protected.</p>
              <button type="button" className="guest-protected-button" onClick={() => setPromptVisible(true)} aria-expanded={promptVisible} aria-controls="guest-auth-prompt">
                See protected actions <ArrowRight aria-hidden="true" />
              </button>
            </article>
          </div>

          {promptVisible && (
            <section id="guest-auth-prompt" className="guest-auth-prompt" role="region" aria-label="Sign in required">
              <button type="button" className="guest-prompt-dismiss" onClick={() => setPromptVisible(false)} aria-label="Dismiss">×</button>
              <div>
                <span className="guest-prompt-icon"><LockKeyhole aria-hidden="true" /></span>
                <div>
                  <h3>Some actions need an account</h3>
                  <p>Sign in to manage a farm or access private records, or create an account to get started.</p>
                </div>
              </div>
              <nav aria-label="Choose an account portal">
                <Link to="/farmer/login">Farmer sign in</Link>
                <Link to="/farmer/register">Farmer registration</Link>
                <Link to="/buyer/login">Buyer sign in</Link>
                <Link to="/buyer/register">Buyer registration</Link>
                <Link to="/consumer/login">Consumer sign in</Link>
                <Link to="/consumer/register">Consumer registration</Link>
              </nav>
            </section>
          )}
        </section>
      </main>

      <footer className="guest-footer">
        <div><BrandLogo /><span className="guest-footer__tagline">A connected future for agriculture.</span></div>
        <Link to="/">Return to portal selection <ArrowRight aria-hidden="true" /></Link>
      </footer>
    </div>
  );
}
