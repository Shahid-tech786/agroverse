import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Building2,
  CheckCircle2,
  Clock3,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  MapPin,
  Menu,
  Package,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  Tractor,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../api/client';
import { BrandLogo } from '../../components/BrandLogo';
import '../../styles/farmer-dashboard.css';

interface BuyerProfileData {
  id: string;
  businessName: string | null;
  buyerCategory: string | null;
  contactPerson: string | null;
  businessLocation: string | null;
  preferredRegions: string | null;
  produceCategories: string | null;
  minQuantity: number | null;
  maxQuantity: number | null;
  preferredUnit: string | null;
  qualityRequirements: string | null;
  supplyFrequency: string | null;
  verificationStatus: string;
}

interface BuyerOrder {
  id: string;
  farmerName: string;
  farmName: string;
  publicFarmId: string | null;
  farmLocation: string;
  cropName: string;
  batchId: string | null;
  quantity: number;
  quantityUnit: string;
  agreedPrice: number | null;
  currency: string | null;
  transactionDate: string;
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED' | string;
  notes: string | null;
}

interface BuyerProduct {
  batchId: string;
  cropName: string;
  status: string;
  quantity: number | null;
  quantityUnit: string;
  expectedHarvest: string | null;
  actualHarvest: string | null;
  farmId: string;
  farmName: string;
  farmerName: string;
  location: string;
}

interface BuyerFarm {
  farmId: string;
  name: string;
  farmerName: string;
  location: string;
  acreage: number | null;
  approvedBatchCount: number;
}

interface BuyerOverviewResponse {
  portal: string;
  profile: BuyerProfileData | null;
  stats: {
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    totalPurchaseValue: number;
    primaryCurrency: string | null;
    availableProducts: number;
    publicFarms: number;
  };
  orders: BuyerOrder[];
  products: BuyerProduct[];
  farms: BuyerFarm[];
}

type TabId = 'overview' | 'orders' | 'produce' | 'farms' | 'profile';

const navItems: Array<{ id: TabId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders & Transactions', icon: ShoppingBag },
  { id: 'produce', label: 'Available Produce', icon: Sprout },
  { id: 'farms', label: 'Public Farms', icon: Tractor },
  { id: 'profile', label: 'Business Profile', icon: Building2 },
];

const fmtDate = (value: string | null) =>
  value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value)) : 'Not provided';

const fmtMoney = (amount: number, currency: string | null) => {
  if (!currency) return amount.toLocaleString(undefined, { maximumFractionDigits: 2 });
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  }
};

export function BusinessBuyerDashboard() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState<TabId>('overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [data, setData] = useState<BuyerOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  async function loadOverview() {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<BuyerOverviewResponse>('/api/buyer/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load buyer dashboard data.');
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

  const profile = data?.profile ?? user?.buyerProfile ?? null;
  const stats = data?.stats;
  const orders = data?.orders ?? [];
  const products = data?.products ?? [];
  const farms = data?.farms ?? [];

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLocaleLowerCase();
    return orders.filter((order) => {
      if (orderStatusFilter !== 'ALL' && order.status !== orderStatusFilter) return false;
      if (!q) return true;
      return [order.cropName, order.farmName, order.farmerName, order.batchId ?? '', order.farmLocation]
        .join(' ')
        .toLocaleLowerCase()
        .includes(q);
    });
  }, [orders, orderStatusFilter, searchTerm]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLocaleLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      [p.cropName, p.batchId, p.farmName, p.farmerName, p.location].join(' ').toLocaleLowerCase().includes(q)
    );
  }, [products, searchTerm]);

  const filteredFarms = useMemo(() => {
    const q = searchTerm.trim().toLocaleLowerCase();
    if (!q) return farms;
    return farms.filter((f) =>
      [f.name, f.farmId, f.farmerName, f.location].join(' ').toLocaleLowerCase().includes(q)
    );
  }, [farms, searchTerm]);

  const notifications = useMemo(() => {
    const items: Array<{ id: string; title: string; detail: string; type: 'info' | 'warn' | 'ok' }> = [];
    if (stats && stats.pendingOrders > 0) {
      items.push({
        id: 'pending-orders',
        title: `${stats.pendingOrders} pending ${stats.pendingOrders === 1 ? 'order' : 'orders'}`,
        detail: 'Review your pending farmer transactions in Orders & Transactions.',
        type: 'warn',
      });
    }
    if (!profile?.produceCategories) {
      items.push({
        id: 'profile-categories',
        title: 'Complete produce categories',
        detail: 'Adding produce categories helps farmers match with your business requirements.',
        type: 'info',
      });
    }
    if (stats && stats.availableProducts > 0) {
      items.push({
        id: 'available-produce',
        title: `${stats.availableProducts} approved crop ${stats.availableProducts === 1 ? 'batch' : 'batches'} available`,
        detail: 'Browse farmer-approved produce listings and verify QR traceability.',
        type: 'ok',
      });
    }
    return items;
  }, [stats, profile]);

  const go = (next: TabId) => {
    setTab(next);
    setSearchTerm('');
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

        <div className="fd-side-label">BUYER WORKSPACE</div>
        <nav className="fd-nav" aria-label="Business buyer navigation">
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

        <div className="fd-side-label fd-side-label--spaced">PUBLIC ECOSYSTEM</div>
        <nav className="fd-nav" aria-label="Public links">
          <Link className="fd-nav-item" to="/explore/traceability" style={{ textDecoration: 'none' }}>
            <QrCode size={18} />
            <span>QR Traceability</span>
          </Link>
        </nav>

        <div className="fd-sidebar-bottom">
          <div className="fd-account">
            <span className="fd-avatar">{(user?.fullName || 'B').slice(0, 1).toUpperCase()}</span>
            <div className="fd-account-copy">
              <strong>{user?.fullName || 'Business Buyer'}</strong>
              <span>{profile?.businessName || 'Buyer account'}</span>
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
          <button
            type="button"
            className="fd-mobile-menu"
            aria-label="Open navigation"
            onClick={() => setMobileOpen(true)}
          >
            <Menu size={21} />
          </button>
          <div className="fd-breadcrumb">
            <span>Business Buyer</span>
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
            <span className="fd-secure">
              <ShieldCheck size={15} /> Secure buyer portal
            </span>
            <span className="fd-top-avatar">{(user?.fullName || 'B').slice(0, 1).toUpperCase()}</span>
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
                  <div className="fd-eyebrow"><span className="fd-eyebrow-dot" /> PROCUREMENT &amp; SOURCING</div>
                  <h1>{greeting}, {user?.fullName?.split(' ')[0] || 'Buyer'}</h1>
                  <p>Track your orders, explore farmer-approved produce, and manage your sourcing profile.</p>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button type="button" className="fd-primary-button" onClick={() => go('produce')}>
                    <Sprout size={16} /> Browse Produce
                  </button>
                  <button type="button" className="fd-secondary-button" onClick={() => go('orders')}>
                    <ShoppingBag size={16} /> View Orders
                  </button>
                </div>
              </div>

              <section className="fd-profile-banner">
                <div className="fd-profile-mark"><Building2 size={23} /></div>
                <div className="fd-profile-main">
                  <span className="fd-profile-label">BUSINESS PROFILE</span>
                  <h2>{profile?.businessName || 'Business account'}</h2>
                  <div className="fd-profile-location">
                    <MapPin size={15} />
                    {profile?.businessLocation || 'Add your business location in onboarding/profile settings'}
                  </div>
                </div>
                <div className="fd-profile-details">
                  <div><span>CATEGORY</span><b>{profile?.buyerCategory || '—'}</b></div>
                  <div><span>EMAIL</span><b>{user?.email || '—'}</b></div>
                </div>
                <span className="fd-verified">
                  <ShieldCheck size={15} />
                  {profile?.verificationStatus === 'PLATFORM_VERIFIED' ? 'Verified' : 'Active'}
                </span>
              </section>

              {loading && !data ? (
                <div className="fd-loading"><LoaderCircle className="fd-spin" size={22} /> Loading your buyer dashboard…</div>
              ) : (
                <>
                  <div className="fd-section-heading">
                    <div>
                      <h2>Dashboard overview</h2>
                      <p>Live metrics derived from your account transactions and public farm records.</p>
                    </div>
                  </div>

                  <div className="fd-stat-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))' }}>
                    <KpiCard icon={ShoppingBag} tone="green" label="Total Orders" value={String(stats?.totalOrders ?? 0)} detail="All recorded transactions" />
                    <KpiCard icon={Clock3} tone="gold" label="Pending Orders" value={String(stats?.pendingOrders ?? 0)} detail="Awaiting completion" />
                    <KpiCard icon={CheckCircle2} tone="sage" label="Completed Orders" value={String(stats?.completedOrders ?? 0)} detail="Fulfilled transactions" />
                    <KpiCard
                      icon={Wallet}
                      tone="green"
                      label="Total Purchase Value"
                      value={fmtMoney(stats?.totalPurchaseValue ?? 0, stats?.primaryCurrency ?? null)}
                      detail={stats?.primaryCurrency ? `Non-cancelled (${stats.primaryCurrency})` : 'Non-cancelled priced orders'}
                    />
                    <KpiCard icon={Package} tone="sage" label="Available Produce" value={String(stats?.availableProducts ?? 0)} detail="Approved public crop batches" />
                    <KpiCard icon={Tractor} tone="gold" label="Public Farms" value={String(stats?.publicFarms ?? 0)} detail="Traceability-enabled farms" />
                  </div>

                  <div className="fd-feature-grid" style={{ marginTop: 26, gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
                    <section className="fd-panel" style={{ background: '#fffefa', border: '1px solid #e8e2d7', borderRadius: 16, padding: 20 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                        <h3 style={{ margin: 0, fontSize: 17 }}>Recent Orders &amp; Transactions</h3>
                        <button type="button" className="fd-text-button" onClick={() => go('orders')}>
                          View all <ArrowRight size={14} />
                        </button>
                      </div>
                      {orders.length === 0 ? (
                        <p style={{ color: '#64736a', fontSize: 14, margin: 0 }}>
                          No orders or transactions have been recorded for your buyer account yet.
                        </p>
                      ) : (
                        <div style={{ display: 'grid', gap: 10 }}>
                          {orders.slice(0, 4).map((order) => (
                            <div
                              key={order.id}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 12,
                                padding: 12,
                                borderRadius: 12,
                                border: '1px solid #ece7dc',
                                background: '#faf9f5',
                              }}
                            >
                              <div>
                                <strong style={{ fontSize: 14 }}>{order.cropName}</strong>
                                <div style={{ fontSize: 12, color: '#5c6e64' }}>
                                  {order.farmName} · {order.quantity} {order.quantityUnit} · {fmtDate(order.transactionDate)}
                                </div>
                              </div>
                              <span className="fd-badge fd-badge--live">{order.status}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>

                    <section style={{ background: '#fffefa', border: '1px solid #e8e2d7', borderRadius: 16, padding: 20 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                        <Bell size={17} />
                        <h3 style={{ margin: 0, fontSize: 17 }}>Updates &amp; Notifications</h3>
                      </div>
                      {notifications.length === 0 ? (
                        <p style={{ color: '#64736a', fontSize: 14, margin: 0 }}>You&apos;re all caught up. No new updates.</p>
                      ) : (
                        <div style={{ display: 'grid', gap: 10 }}>
                          {notifications.map((note) => (
                            <div
                              key={note.id}
                              style={{
                                padding: 12,
                                borderRadius: 12,
                                border: '1px solid #ece7dc',
                                background: '#faf9f5',
                              }}
                            >
                              <strong style={{ fontSize: 14 }}>{note.title}</strong>
                              <p style={{ margin: '4px 0 0', fontSize: 13, color: '#5c6e64' }}>{note.detail}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  </div>

                  <div className="fd-section-heading" style={{ marginTop: 28 }}>
                    <div>
                      <h2>Recommended Agricultural Produce</h2>
                      <p>Latest farmer-approved crop batches open for traceability and sourcing discovery.</p>
                    </div>
                    <button type="button" className="fd-text-button" onClick={() => go('produce')}>
                      Explore all <ArrowRight size={15} />
                    </button>
                  </div>

                  {products.length === 0 ? (
                    <div className="fd-empty">
                      <p>No farmer-approved crop batches are currently published.</p>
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
                          <Link
                            to={`/explore/batches/${encodeURIComponent(p.batchId)}`}
                            className="fd-feature-action"
                            style={{ textDecoration: 'none' }}
                          >
                            View traceability <ArrowRight size={14} />
                          </Link>
                        </article>
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {tab === 'orders' && (
            <>
              <div className="fd-page-title-row">
                <div>
                  <div className="fd-eyebrow"><span className="fd-eyebrow-dot" /> TRANSACTIONS</div>
                  <h1>Orders &amp; Transactions</h1>
                  <p>All transaction records linked to your authenticated buyer account.</p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
                <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
                  <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6b7c73' }} />
                  <input
                    type="search"
                    placeholder="Search crop, farm, farmer, or batch ID..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px 10px 36px', borderRadius: 10, border: '1px solid #d5cec0', background: '#fff' }}
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  style={{ padding: '10px 12px', borderRadius: 10, border: '1px solid #d5cec0', background: '#fff' }}
                  aria-label="Filter order status"
                >
                  <option value="ALL">All statuses</option>
                  <option value="PENDING">Pending</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="fd-empty">
                  <span><ShoppingBag size={22} /></span>
                  <h2>No orders found</h2>
                  <p>{orders.length === 0 ? 'No farmer transactions have been recorded for your account yet.' : 'No orders match your current filters.'}</p>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 12 }}>
                  {filteredOrders.map((order) => (
                    <article key={order.id} className="fd-record-card">
                      <span className="fd-record-icon fd-tone-green"><ShoppingBag size={19} /></span>
                      <div className="fd-record-main">
                        <div className="fd-record-title">
                          <h3>{order.cropName}</h3>
                          <span className="fd-badge fd-badge--live">{order.status}</span>
                        </div>
                        <p>{order.farmName} · Farmer: {order.farmerName}{order.farmLocation ? ` · ${order.farmLocation}` : ''}</p>
                        <div className="fd-record-meta">
                          <span>Qty: {order.quantity} {order.quantityUnit}</span>
                          <span>Date: {fmtDate(order.transactionDate)}</span>
                          {order.agreedPrice != null && <span>Agreed: {fmtMoney(order.agreedPrice, order.currency)}</span>}
                          {order.batchId && <span>Batch: {order.batchId}</span>}
                        </div>
                      </div>
                      {order.publicFarmId && (
                        <Link to={`/traceability/${encodeURIComponent(order.publicFarmId)}`} className="fd-secondary-button" style={{ textDecoration: 'none' }}>
                          <QrCode size={14} /> Farm QR
                        </Link>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'produce' && (
            <>
              <div className="fd-page-title-row">
                <div>
                  <div className="fd-eyebrow"><span className="fd-eyebrow-dot" /> SOURCING DISCOVERY</div>
                  <h1>Available Agricultural Produce</h1>
                  <p>Farmer-approved public crop batches ready for origin verification.</p>
                </div>
              </div>

              <div style={{ position: 'relative', marginBottom: 18, maxWidth: 460 }}>
                <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6b7c73' }} />
                <input
                  type="search"
                  placeholder="Search crops, farms, or locations..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px 10px 36px', borderRadius: 10, border: '1px solid #d5cec0', background: '#fff' }}
                />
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
                        View batch details <ArrowRight size={14} />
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
                  <div className="fd-eyebrow"><span className="fd-eyebrow-dot" /> FARM DIRECTORY</div>
                  <h1>Farmer &amp; Farm Listings</h1>
                  <p>Farms explicitly approved for public traceability in AGROVERSE.</p>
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
                  <div className="fd-eyebrow"><span className="fd-eyebrow-dot" /> ACCOUNT &amp; REQUIREMENTS</div>
                  <h1>Business Profile</h1>
                  <p>Details registered for your AGROVERSE Business Buyer account.</p>
                </div>
              </div>

              <section style={{ background: '#fffefa', border: '1px solid #e8e2d7', borderRadius: 16, padding: 24, display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
                <ProfileRow label="Full Name" value={user?.fullName} />
                <ProfileRow label="Email" value={user?.email} />
                <ProfileRow label="Phone" value={user?.phone} />
                <ProfileRow label="Business Name" value={profile?.businessName} />
                <ProfileRow label="Buyer Category" value={profile?.buyerCategory} />
                <ProfileRow label="Contact Person" value={profile?.contactPerson} />
                <ProfileRow label="Business Location" value={profile?.businessLocation} />
                <ProfileRow label="Preferred Regions" value={profile?.preferredRegions} />
                <ProfileRow label="Produce Categories" value={profile?.produceCategories} />
                <ProfileRow label="Preferred Quantity" value={profile?.minQuantity != null || profile?.maxQuantity != null ? `${profile?.minQuantity ?? '—'} to ${profile?.maxQuantity ?? '—'} ${profile?.preferredUnit || ''}`.trim() : null} />
                <ProfileRow label="Supply Frequency" value={profile?.supplyFrequency} />
                <ProfileRow label="Quality Requirements" value={profile?.qualityRequirements} />
                <ProfileRow label="Verification Status" value={profile?.verificationStatus} />
              </section>
              <div style={{ marginTop: 18, display: 'flex', alignItems: 'center', gap: 8, color: '#4f6459', fontSize: 13 }}>
                <UserCheck size={16} />
                <span>Authenticated role: <strong>BUYER</strong>. Profile visibility and farmer matching are controlled by backend role-based access rules.</span>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function KpiCard({
  icon: Icon,
  tone,
  label,
  value,
  detail,
}: {
  icon: typeof ShoppingBag;
  tone: string;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="fd-stat-card">
      <span className={`fd-stat-icon fd-tone-${tone}`}><Icon size={19} /></span>
      <div className="fd-stat-label">{label}</div>
      <div className="fd-stat-value" style={{ fontSize: 'clamp(22px, 2.5vw, 30px)' }}>{value}</div>
      <div className="fd-stat-detail">{detail}</div>
    </div>
  );
}

function ProfileRow({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.05em', color: '#6b7c73', textTransform: 'uppercase' }}>{label}</div>
      <div style={{ marginTop: 4, fontSize: 15, color: '#183d2d', fontWeight: 500 }}>{value || 'Not provided'}</div>
    </div>
  );
}
