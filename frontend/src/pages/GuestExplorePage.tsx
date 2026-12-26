import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Compass, Info, LockKeyhole, MapPin, QrCode, Search, Sprout } from 'lucide-react';
import { guestApi, type PublicSearchResponse } from '../api/guestApi';
import { GuestLayout } from './guest/GuestLayout';

export function GuestExplorePage() {
  const [publicFeatures, setPublicFeatures] = useState<string[]>([]);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [promptVisible, setPromptVisible] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PublicSearchResponse | null>(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    guestApi
      .getOverview()
      .then((data) => setPublicFeatures(data.publicFeatures || []))
      .catch((error: unknown) => {
        setOverviewError(error instanceof Error ? error.message : 'Could not load public AGROVERSE information.');
      });
  }, []);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults(null);
      setSearching(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setSearching(true);
      guestApi
        .search(trimmed)
        .then(setSearchResults)
        .catch(() => setSearchResults({ farms: [], batches: [] }))
        .finally(() => setSearching(false));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  return (
    <GuestLayout>
      <section className="gp-hero" aria-label="Welcome to AGROVERSE Guest Portal">
        <div>
          <span className="gp-kicker"><Compass size={14} aria-hidden="true" /> Public Agricultural Transparency</span>
          <h1 className="gp-title">Explore AGROVERSE,<br />at your own pace.</h1>
          <p className="gp-subtitle">
            Browse farmer-approved public farms, explore approved crop batches, and verify Farm-to-Family QR journeys without creating an account.
          </p>
          <div className="gp-actions">
            <Link to="/explore/farms" className="gp-btn gp-btn--primary">
              Discover Public Farms <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <Link to="/explore/traceability" className="gp-btn gp-btn--secondary">
              <QrCode size={15} aria-hidden="true" /> Lookup QR Code
            </Link>
            <Link to="/" className="gp-btn gp-btn--secondary">
              Choose Account Portal
            </Link>
          </div>
        </div>

        <div className="gp-panel" style={{ background: '#f7f6f0' }}>
          <label htmlFor="guest-unified-search" style={{ display: 'block', fontWeight: 700, fontSize: 14, marginBottom: 8 }}>
            Quick Public Search
          </label>
          <div style={{ position: 'relative' }}>
            <Search size={16} aria-hidden="true" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6b7c73' }} />
            <input
              id="guest-unified-search"
              type="search"
              className="gp-input"
              style={{ width: '100%', paddingLeft: 36 }}
              placeholder="Search farms, crops, or IDs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          {searching && <p style={{ fontSize: 13, color: '#556b5f', margin: '10px 0 0' }}>Searching public records…</p>}
          {searchResults && !searching && (
            <div style={{ marginTop: 12, display: 'grid', gap: 8 }}>
              {searchResults.farms.length === 0 && searchResults.batches.length === 0 ? (
                <p style={{ fontSize: 13, color: '#556b5f', margin: 0 }}>No matching public farms or batches found.</p>
              ) : (
                <>
                  {searchResults.farms.map((farm) => (
                    <Link
                      key={farm.farmId}
                      to={`/traceability/${encodeURIComponent(farm.farmId)}`}
                      style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', borderRadius: 10, background: '#fffefa', border: '1px solid #e8e2d7', textDecoration: 'none', color: '#183d2d', fontSize: 13 }}
                    >
                      <span><strong>{farm.name}</strong> ({farm.farmId})</span>
                      <span className="gp-badge">Farm</span>
                    </Link>
                  ))}
                  {searchResults.batches.map((batch) => (
                    <Link
                      key={batch.batchId}
                      to={`/explore/batches/${encodeURIComponent(batch.batchId)}`}
                      style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', borderRadius: 10, background: '#fffefa', border: '1px solid #e8e2d7', textDecoration: 'none', color: '#183d2d', fontSize: 13 }}
                    >
                      <span><strong>{batch.cropName}</strong> — {batch.farmName}</span>
                      <span className="gp-badge gp-badge--muted">Batch</span>
                    </Link>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      </section>

      {overviewError && (
        <p role="alert" style={{ marginTop: 18, padding: 12, borderRadius: 12, background: '#fff1f1', border: '1px solid #e9c2c2', color: '#8a2b2b' }}>
          <strong>Public information unavailable:</strong> {overviewError}
        </p>
      )}

      <section style={{ marginTop: 32 }}>
        <div style={{ marginBottom: 16 }}>
          <span className="gp-kicker">Discover what is open to everyone</span>
          <h2 style={{ margin: '6px 0 0', fontSize: 26 }}>A clearer view from farm to family</h2>
        </div>

        <div className="gp-grid">
          <article className="gp-card">
            <span className="gp-timeline__icon"><MapPin size={18} aria-hidden="true" /></span>
            <h3>Public Farm Directory</h3>
            <p>Browse farms explicitly approved for public visibility, filter by location or crop, and view farm traceability.</p>
            <Link to="/explore/farms" className="gp-btn gp-btn--secondary" style={{ marginTop: 'auto', justifyContent: 'center' }}>
              Explore Farms <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </article>

          <article className="gp-card">
            <span className="gp-timeline__icon"><Sprout size={18} aria-hidden="true" /></span>
            <h3>Produce Explorer</h3>
            <p>Inspect farmer-approved crop batches, planting/harvest dates, and publicly disclosed quantities in read-only mode.</p>
            <Link to="/explore/produce" className="gp-btn gp-btn--secondary" style={{ marginTop: 'auto', justifyContent: 'center' }}>
              Explore Produce <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </article>

          <article className="gp-card">
            <span className="gp-timeline__icon"><QrCode size={18} aria-hidden="true" /></span>
            <h3>Farm-to-Family QR Journey</h3>
            <p>Enter a Farm ID or Crop Batch ID, or scan a permanent QR code to view its actual recorded journey.</p>
            <Link to="/explore/traceability" className="gp-btn gp-btn--secondary" style={{ marginTop: 'auto', justifyContent: 'center' }}>
              Open QR Lookup <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </article>

          <article className="gp-card">
            <span className="gp-timeline__icon"><Info size={18} aria-hidden="true" /></span>
            <h3>AGROVERSE Overview</h3>
            <p>Learn how farmers, business buyers, and consumers connect across one agriculture platform.</p>
            {publicFeatures.length > 0 && (
              <ul style={{ margin: 0, paddingLeft: 0, listStyle: 'none', display: 'grid', gap: 6, fontSize: 13, color: '#4f6459' }}>
                {publicFeatures.map((feature) => (
                  <li key={feature} style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                    <Check size={14} aria-hidden="true" style={{ marginTop: 2, flexShrink: 0, color: '#466134' }} />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link to="/explore/about" className="gp-btn gp-btn--secondary" style={{ marginTop: 'auto', justifyContent: 'center' }}>
              About AGROVERSE <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </article>

          <article className="gp-card">
            <span className="gp-timeline__icon"><LockKeyhole size={18} aria-hidden="true" /></span>
            <h3>Browse with confidence</h3>
            <p>Guest access is strictly read-only. Creating records, ordering, and private dashboards require an account.</p>
            <button
              type="button"
              className="gp-btn gp-btn--primary"
              style={{ marginTop: 'auto', justifyContent: 'center' }}
              onClick={() => setPromptVisible((v) => !v)}
              aria-expanded={promptVisible}
              aria-controls="guest-auth-prompt"
            >
              See Protected Actions <ArrowRight size={14} aria-hidden="true" />
            </button>
          </article>
        </div>
      </section>

      {promptVisible && (
        <section id="guest-auth-prompt" className="gp-panel" role="region" aria-label="Sign in required" style={{ marginTop: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <div>
              <h3 style={{ margin: '0 0 6px' }}>This feature requires an AGROVERSE account.</h3>
              <p style={{ margin: 0, fontSize: 14, color: '#4f6459' }}>
                Please sign in or register to manage a farm, publish requirements, or access private records.
              </p>
            </div>
            <button type="button" className="gp-btn gp-btn--secondary" onClick={() => setPromptVisible(false)} aria-label="Dismiss">
              ×
            </button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 16 }}>
            <Link className="gp-btn gp-btn--primary" to="/farmer/login">Farmer Sign In</Link>
            <Link className="gp-btn gp-btn--secondary" to="/farmer/register">Farmer Registration</Link>
            <Link className="gp-btn gp-btn--primary" to="/buyer/login">Buyer Sign In</Link>
            <Link className="gp-btn gp-btn--secondary" to="/buyer/register">Buyer Registration</Link>
            <Link className="gp-btn gp-btn--primary" to="/consumer/login">Consumer Sign In</Link>
            <Link className="gp-btn gp-btn--secondary" to="/consumer/register">Consumer Registration</Link>
          </div>
        </section>
      )}
    </GuestLayout>
  );
}
