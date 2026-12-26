import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  MapPin,
  Menu,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBasket,
  Sprout,
  Tractor,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../api/client';
import { BrandLogo } from '../../components/BrandLogo';
import '../../styles/farmer-dashboard.css';

interface ConsumerProduct {
  batchId: string;
  cropName: string;
  status: string;
  quantity: number | null;
  quantityUnit: string;
  plantedAt: string | null;
  expectedHarvest: string | null;
  actualHarvest: string | null;
  notes: string | null;
  farmId: string;
  farmName: string;
  farmerName: string;
  location: string;
}

interface ConsumerFarm {
  farmId: string;
  name: string;
  farmerName: string;
  location: string;
  acreage: number | null;
  approvedBatchCount: number;
}

interface ConsumerOverviewResponse {
  portal: string;
  profile: { id: string; preferredLocation: string | null } | null;
  stats: {
    availableProduce: number;
    publicFarms: number;
  };
  products: ConsumerProduct[];
  farms: ConsumerFarm[];
}

type TabId = 'overview' | 'produce' | 'farms' | 'profile';

const navItems: Array<{ id: TabId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'produce', label: 'Browse Produce', icon: Sprout },
  { id: 'farms', label: 'Public Farms', icon: Tractor },
  { id: 'profile', label: 'My Profile', icon: User },
];

const fmtDate = (value: string | null) =>
  value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value)) : 'Not provided';

export function ConsumerWorkspace() {
  const { user, refreshUser, logout } = useAuth();
  const [tab, setTab] = useState<TabId>('overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [data, setData] = useState<ConsumerOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [preferredLocation, setPreferredLocation] = useState(user?.consumerProfile?.preferredLocation || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');
  const [profileError, setProfileError] = useState('');

  async function loadOverview() {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<ConsumerOverviewResponse>('/api/consumer/overview');
      setData(res);
      setPreferredLocation(res.profile?.preferredLocation || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load consumer dashboard.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadOverview();
  }, []);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  }, []);

  const products = data?.products ?? [];
  const farms = data?.farms ?? [];
  const currentLocation = data?.profile?.preferredLocation ?? user?.consumerProfile?.preferredLocation ?? '';

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLocaleLowerCase();
    return products.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (!q) return true;
      return [p.cropName, p.batchId, p.farmName, p.farmerName, p.location].join(' ').toLocaleLowerCase().includes(q);
    });
  }, [products, searchTerm, statusFilter]);

  const filteredFarms = useMemo(() => {
    const q = searchTerm.trim().toLocaleLowerCase();
    if (!q) return farms;
    return farms.filter((f) =>
      [f.name, f.farmId, f.farmerName, f.location].join(' ').toLocaleLowerCase().includes(q)
    );
  }, [farms, searchTerm]);

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMessage('');
    setProfileError('');
    try {
      await apiFetch('/api/consumer/profile', {
        method: 'PUT',
        body: JSON.stringify({ preferredLocation: preferredLocation.trim() || null }),
      });
      await refreshUser();
      await loadOverview();
      setProfileMessage('Your consumer profile has been updated.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Could not update your profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  const go = (next: TabId) => {
    setTab(next);
    setSearchTerm('');
    setStatusFilter('ALL');
    setMobileOpen(false);
  };

  const tabLabel = navItems.find((item) => item.id === tab)?.label ?? 'Overview';

  return (
    <div className="farmer-app">
      {mobileOpen && <button className="fd-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}

      <aside className={`fd-sidebar ${mobileOpen ? 'fd-sidebar--open' : ''}`}>
        <div className="fd-brand">
          <BrandLogo to="/" />
        </div>

        <div className="fd-side-label">CONSUMER WORKSPACE</div>
        <nav className="fd-nav" aria-label="Consumer navigation">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`fd-nav-item ${tab === id ? 'is-active' : ''}`}
              onClick={() => go(id)}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="fd-side-label fd-side-label--spaced">TRANSPARENCY</div>
        <nav className="fd-nav" aria-label="Traceability links">
          <Link className="fd-nav-item" to="/explore/traceability" style={{ textDecoration: 'none' }}>
            <QrCode size={18} />
            <span>QR Traceability</span>
          </Link>
        </nav>

        <div className="fd-sidebar-bottom">
          <div className="fd-account">
            <span className="fd-avatar">{(user?.fullName || 'C').slice(0, 1).toUpperCase()}</span>
            <div className="fd-account-copy">
              <strong>{user?.fullName || 'Consumer'}</strong>
              <span>Consumer account</span>
            </div>
            <button
              type="button"
              title="Sign out"
              aria-label="Sign out"
              className="fd-icon-button"
              onClick={() => void logout()}
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>

      <div className="fd-main-wrap">
        <header className="fd-topbar">
          <button type="button" className="fd-mobile-menu" aria-label="Open navigation" onClick={() => setMobileOpen(true)}>
            <Menu size={21} />
          </button>
          <div className="fd-breadcrumb">
            <span>Consumer</span>
            <span>/</span>
            <strong>{tabLabel}</strong>
          </div>
          <div className="fd-top-actions">
            <button
              type="button"
              className="fd-secondary-button"
              style={{ padding: '6px 10px', fontSize: 12 }}
              onClick={() => void loadOverview()}
              disabled={loading}
              aria-label="Refresh dashboard"
            >
              <RefreshCw size={14} className={loading ? 'fd-spin' : ''} /> Refresh
            </button>
            <span className="fd-secure"><ShieldCheck size={15} /> Secure consumer portal</span>
            <span className="fd-top-avatar">{(user?.fullName || 'C').slice(0, 1).toUpperCase()}</span>
          </div>
        </header>

        <main className="fd-content">
          {error && (
            <div role="alert" className="fd-alert">
              <span>{error}</span>
              <button type="button" onClick={() => void loadOverview()}>Try again</button>
              <button type="button" aria-label="Dismiss error" onClick={() => setError('')}><X size={16} /></button>
            </div>
          )}

          {tab === 'overview' && (
            <>
              <div className="fd-welcome-row">
                <div>
                  <div className="fd-eyebrow"><span className="fd-eyebrow-dot" /> FARM-TO-FAMILY DISCOVERY</div>
                  <h1>{greeting}, {user?.fullName?.split(' ')[0] || 'Consumer'}</h1>
                  <p>Discover farmer-approved produce, explore farm origins, and verify QR produce journeys.</p>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button type="button" className="fd-primary-button" onClick={() => go('produce')}>
                    <Sprout size={16} /> Browse Produce
                  </button>
                  <Link className="fd-secondary-button" to="/explore/traceability" style={{ textDecoration: 'none' }}>
                    <QrCode size={16} /> Scan / Lookup QR
                  </Link>
                </div>
              </div>

              <section className="fd-profile-banner">
                <div className="fd-profile-mark"><ShoppingBasket size={23} /></div>
                <div className="fd-profile-main">
                  <span className="fd-profile-label">YOUR CONSUMER PROFILE</span>
                  <h2>{user?.fullName || 'Consumer'}</h2>
                  <div className="fd-profile-location">
                    <MapPin size={15} />
                    {currentLocation || 'Set your preferred location in My Profile'}
                  </div>
                </div>
                <div className="fd-profile-details">
                  <div><span>EMAIL</span><b>{user?.email || '—'}</b></div>
                  <div><span>ACCOUNT</span><b>Consumer</b></div>
                </div>
                <span className="fd-verified"><ShieldCheck size={15} /> Active</span>
              </section>

              {loading && !data ? (
                <div className="fd-loading"><LoaderCircle className="fd-spin" size={22} /> Loading your consumer dashboard…</div>
              ) : (
                <>
                  <div className="fd-stat-grid" style={{ marginTop: 22 }}>
                    <StatCard icon={Sprout} tone="green" label="Approved Produce" value={String(data?.stats.availableProduce ?? 0)} detail="Farmer-approved public batches" />
                    <StatCard icon={Tractor} tone="sage" label="Public Farms" value={String(data?.stats.publicFarms ?? 0)} detail="Traceability-enabled farms" />
                    <StatCard icon={MapPin} tone="gold" label="Preferred Location" value={currentLocation || 'Not set'} detail="Update anytime in My Profile" />
                  </div>

                  <div className="fd-section-heading" style={{ marginTop: 28 }}>
                    <div>
                      <h2>Featured Agricultural Produce</h2>
                      <p>Actual farmer-approved crop batches available for public traceability.</p>
                    </div>
                    <button type="button" className="fd-text-button" onClick={() => go('produce')}>
                      View all <ArrowRight size={15} />
                    </button>
                  </div>

                  {products.length === 0 ? (
                    <div className="fd-empty">
                      <p>No farmer-approved crop batches are published yet.</p>
                    </div>
                  ) : (
                    <div className="fd-feature-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))' }}>
                      {products.slice(0, 4).map((p) => (
                        <article key={p.batchId} className="fd-feature-card fd-feature-green">
                          <div className="fd-feature-top">
                            <span className="fd-feature-icon"><Sprout size={18} /></span>
                            <span className="fd-badge fd-badge--live">{p.status}</span>
                          </div>
                          <h3>{p.cropName}</h3>
                          <p>{p.farmName}{p.location ? ` · ${p.location}` : ''}</p>
                          <p style={{ fontSize: 12, color: '#5c6e64' }}>
                            Batch: {p.batchId}{p.quantity != null ? ` · ${p.quantity} ${p.quantityUnit}` : ''}
                          </p>
                          <Link to={`/explore/batches/${encodeURIComponent(p.batchId)}`} className="fd-feature-action" style={{ textDecoration: 'none' }}>
                            View journey <ArrowRight size={14} />
                          </Link>
                        </article>
                      ))}
                    </div>
                  )}

                  <div className="fd-section-heading" style={{ marginTop: 28 }}>
                    <div>
                      <h2>Public Farm Origins</h2>
                      <p>Farms sharing approved origin and crop batch information.</p>
                    </div>
                    <button type="button" className="fd-text-button" onClick={() => go('farms')}>
                      View all <ArrowRight size={15} />
                    </button>
                  </div>

                  {farms.length === 0 ? (
                    <div className="fd-empty"><p>No public farms are available yet.</p></div>
                  ) : (
                    <div className="fd-feature-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))' }}>
                      {farms.slice(0, 4).map((farm) => (
                        <article key={farm.farmId} className="fd-feature-card fd-feature-sage">
                          <div className="fd-feature-top">
                            <span className="fd-feature-icon"><Tractor size={18} /></span>
                            <span className="fd-badge fd-badge--live">{farm.farmId}</span>
                          </div>
                          <h3>{farm.name}</h3>
                          <p>{farm.farmerName}{farm.location ? ` · ${farm.location}` : ''}</p>
                          <p style={{ fontSize: 12, color: '#5c6e64' }}>
                            {farm.approvedBatchCount} approved {farm.approvedBatchCount === 1 ? 'batch' : 'batches'}
                          </p>
                          <Link to={`/traceability/${encodeURIComponent(farm.farmId)}`} className="fd-feature-action" style={{ textDecoration: 'none' }}>
                            View farm <ArrowRight size={14} />
                          </Link>
                        </article>
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {tab === 'produce' && (
            <>
              <div className="fd-page-title-row">
                <div>
                  <div className="fd-eyebrow"><span className="fd-eyebrow-dot" /> PRODUCE DISCOVERY</div>
                  <h1>Browse Produce</h1>
                  <p>Farmer-approved crop batches open for Farm-to-Family origin exploration.</p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
                <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
                  <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6b7c73' }} />
                  <input
                    type="search"
                    placeholder="Search crop, farm, farmer, or location..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px 10px 36px', borderRadius: 10, border: '1px solid #d5cec0', background: '#fff' }}
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid #d5cec0', background: '#fff' }}
                  aria-label="Filter produce status"
                >
                  <option value="ALL">All statuses</option>
                  <option value="PLANNED">Planned</option>
                  <option value="GROWING">Growing</option>
                  <option value="HARVESTED">Harvested</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="fd-empty"><p>No matching public crop batches found.</p></div>
              ) : (
                <div className="fd-feature-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
                  {filteredProducts.map((p) => (
                    <article key={p.batchId} className="fd-feature-card fd-feature-green">
                      <div className="fd-feature-top">
                        <span className="fd-feature-icon"><Sprout size={18} /></span>
                        <span className="fd-badge fd-badge--live">{p.status}</span>
                      </div>
                      <h3>{p.cropName}</h3>
                      <p><strong>{p.farmName}</strong> · {p.farmerName}</p>
                      <p style={{ fontSize: 12, color: '#5c6e64' }}>
                        {p.location || 'Location not disclosed'} · {p.quantity != null ? `${p.quantity} ${p.quantityUnit}` : 'Quantity not disclosed'}
                      </p>
                      <p style={{ fontSize: 12, color: '#5c6e64' }}>
                        {p.actualHarvest ? `Harvested ${fmtDate(p.actualHarvest)}` : `Expected ${fmtDate(p.expectedHarvest)}`}
                      </p>
                      <Link to={`/explore/batches/${encodeURIComponent(p.batchId)}`} className="fd-feature-action" style={{ textDecoration: 'none' }}>
                        View batch journey <ArrowRight size={14} />
                      </Link>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'farms' && (
            <>
              <div className="fd-page-title-row">
                <div>
                  <div className="fd-eyebrow"><span className="fd-eyebrow-dot" /> FARM ORIGINS</div>
                  <h1>Public Farms</h1>
                  <p>Explore farms approved for public traceability across AGROVERSE.</p>
                </div>
              </div>

              <div style={{ position: 'relative', marginBottom: 18, maxWidth: 460 }}>
                <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6b7c73' }} />
                <input
                  type="search"
                  placeholder="Search farm name, ID, farmer, or location..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px 10px 36px', borderRadius: 10, border: '1px solid #d5cec0', background: '#fff' }}
                />
              </div>

              {filteredFarms.length === 0 ? (
                <div className="fd-empty"><p>No matching public farms found.</p></div>
              ) : (
                <div className="fd-feature-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
                  {filteredFarms.map((farm) => (
                    <article key={farm.farmId} className="fd-feature-card fd-feature-sage">
                      <div className="fd-feature-top">
                        <span className="fd-feature-icon"><Tractor size={18} /></span>
                        <span className="fd-badge fd-badge--live">{farm.farmId}</span>
                      </div>
                      <h3>{farm.name}</h3>
                      <p>Farmer: {farm.farmerName}</p>
                      <p style={{ fontSize: 12, color: '#5c6e64' }}>
                        {farm.location || 'Location not disclosed'} · {farm.approvedBatchCount} approved {farm.approvedBatchCount === 1 ? 'batch' : 'batches'}
                      </p>
                      <Link to={`/traceability/${encodeURIComponent(farm.farmId)}`} className="fd-feature-action" style={{ textDecoration: 'none' }}>
                        Open traceability <ArrowRight size={14} />
                      </Link>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'profile' && (
            <>
              <div className="fd-page-title-row">
                <div>
                  <div className="fd-eyebrow"><span className="fd-eyebrow-dot" /> ACCOUNT SETTINGS</div>
                  <h1>My Consumer Profile</h1>
                  <p>View your account details and update your preferred location.</p>
                </div>
              </div>

              <section style={{ background: '#fffefa', border: '1px solid #e8e2d7', borderRadius: 16, padding: 24, maxWidth: 640 }}>
                <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', marginBottom: 20 }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7c73', textTransform: 'uppercase' }}>Full Name</div>
                    <div style={{ marginTop: 4, fontSize: 15, fontWeight: 600 }}>{user?.fullName || '—'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7c73', textTransform: 'uppercase' }}>Email (read-only)</div>
                    <div style={{ marginTop: 4, fontSize: 15, fontWeight: 500 }}>{user?.email || '—'}</div>
                  </div>
                </div>

                {profileMessage && (
                  <div role="status" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 12, borderRadius: 10, background: '#eef5e9', color: '#2f5a38', marginBottom: 14, fontSize: 14 }}>
                    <Check size={16} /> {profileMessage}
                  </div>
                )}
                {profileError && (
                  <div role="alert" style={{ padding: 12, borderRadius: 10, background: '#fff1f1', color: '#8a2b2b', marginBottom: 14, fontSize: 14 }}>
                    {profileError}
                  </div>
                )}

                <form onSubmit={(e) => void handleSaveProfile(e)} style={{ display: 'grid', gap: 14 }}>
                  <label style={{ display: 'grid', gap: 6, fontSize: 14, fontWeight: 600 }}>
                    Preferred Location
                    <input
                      type="text"
                      value={preferredLocation}
                      onChange={(e) => setPreferredLocation(e.target.value)}
                      maxLength={120}
                      placeholder="e.g. Bengaluru, Karnataka"
                      style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid #d5cec0', fontWeight: 400 }}
                    />
                  </label>
                  <div>
                    <button type="submit" className="fd-primary-button" disabled={savingProfile}>
                      {savingProfile && <LoaderCircle size={15} className="fd-spin" />}
                      {savingProfile ? 'Saving…' : 'Save Profile'}
                    </button>
                  </div>
                </form>
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  tone,
  label,
  value,
  detail,
}: {
  icon: typeof Sprout;
  tone: string;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="fd-stat-card">
      <span className={`fd-stat-icon fd-tone-${tone}`}><Icon size={19} /></span>
      <div className="fd-stat-label">{label}</div>
      <div className="fd-stat-value" style={{ fontSize: 'clamp(20px, 2.2vw, 28px)' }}>{value}</div>
      <div className="fd-stat-detail">{detail}</div>
    </div>
  );
}
