import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, QrCode, Search, Sprout } from 'lucide-react';
import { guestApi, type PublicFarmSummary } from '../../api/guestApi';
import { GuestLayout } from './GuestLayout';

export function GuestFarmsPage() {
  const [farms, setFarms] = useState<PublicFarmSummary[]>([]);
  const [locations, setLocations] = useState<string[]>([]);
  const [crops, setCrops] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const [location, setLocation] = useState('');
  const [crop, setCrop] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    guestApi
      .getFarms({ q: q.trim() || undefined, location: location || undefined, crop: crop || undefined, page, limit: 12 })
      .then((res) => {
        if (!active) return;
        setFarms(res.farms);
        setTotal(res.total);
        setTotalPages(res.totalPages);
        setLocations(res.filters.locations);
        setCrops(res.filters.crops);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load public farms.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [q, location, crop, page]);

  const clearFilters = () => {
    setQ('');
    setLocation('');
    setCrop('');
    setPage(1);
  };

  return (
    <GuestLayout>
      <div style={{ marginBottom: 22 }}>
        <span className="gp-kicker"><MapPin size={14} aria-hidden="true" /> Public Farm Directory</span>
        <h1 className="gp-title" style={{ fontSize: 'clamp(26px, 3.5vw, 38px)' }}>Farmer-approved public farms</h1>
        <p className="gp-subtitle">
          Only farms explicitly approved for public visibility by their owner appear here. Private farm records remain protected.
        </p>
      </div>

      <div className="gp-toolbar" role="search" aria-label="Filter public farms">
        <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
          <Search size={16} aria-hidden="true" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6b7c73' }} />
          <input
            type="search"
            className="gp-input gp-input--grow"
            style={{ width: '100%', paddingLeft: 36 }}
            placeholder="Search by farm name, ID, location, or crop..."
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            aria-label="Search public farms"
          />
        </div>
        <select className="gp-select" value={location} onChange={(e) => { setLocation(e.target.value); setPage(1); }} aria-label="Filter by location">
          <option value="">All locations</option>
          {locations.map((loc) => <option key={loc} value={loc}>{loc}</option>)}
        </select>
        <select className="gp-select" value={crop} onChange={(e) => { setCrop(e.target.value); setPage(1); }} aria-label="Filter by crop">
          <option value="">All crops</option>
          {crops.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        {(q || location || crop) && (
          <button type="button" className="gp-btn gp-btn--secondary" onClick={clearFilters}>Clear</button>
        )}
      </div>

      {loading ? (
        <div className="gp-empty"><p>Loading approved public farms…</p></div>
      ) : error ? (
        <div className="gp-empty" role="alert">
          <p><strong>Unable to load farms:</strong> {error}</p>
        </div>
      ) : farms.length === 0 ? (
        <div className="gp-empty">
          <h3 style={{ marginTop: 0 }}>No public farms found</h3>
          <p>{q || location || crop ? 'Try clearing your search filters.' : 'No farms have been approved for public visibility yet.'}</p>
        </div>
      ) : (
        <>
          <p style={{ fontSize: 13, color: '#556b5f', marginBottom: 14 }}>
            Showing {farms.length} of {total} approved public {total === 1 ? 'farm' : 'farms'}
          </p>
          <div className="gp-grid">
            {farms.map((farm) => (
              <article key={farm.farmId} className="gp-card">
                <div className="gp-card__meta">
                  <span className="gp-badge"><QrCode size={12} aria-hidden="true" /> Public Traceability</span>
                  <span className="gp-badge gp-badge--muted">{farm.farmId}</span>
                </div>
                <h3>{farm.name}</h3>
                <p><strong>Farmer:</strong> {farm.farmerDisplayName}</p>
                <p style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <MapPin size={14} aria-hidden="true" />
                  {farm.location.length > 0 ? farm.location.join(', ') : 'Information not publicly available.'}
                </p>
                <div className="gp-card__meta">
                  <span className="gp-badge gp-badge--muted">
                    <Sprout size={12} aria-hidden="true" />
                    {farm.approvedBatchCount} approved {farm.approvedBatchCount === 1 ? 'batch' : 'batches'}
                  </span>
                  {farm.crops.slice(0, 3).map((c) => (
                    <span key={c} className="gp-badge">{c}</span>
                  ))}
                </div>
                <div style={{ marginTop: 'auto', paddingTop: 8 }}>
                  <Link className="gp-btn gp-btn--primary" to={`/traceability/${encodeURIComponent(farm.farmId)}`} style={{ width: '100%', justifyContent: 'center' }}>
                    View Farm Traceability <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="gp-pagination">
              <button type="button" className="gp-btn gp-btn--secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
              <span>Page {page} of {totalPages}</span>
              <button type="button" className="gp-btn gp-btn--secondary" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
            </div>
          )}
        </>
      )}
    </GuestLayout>
  );
}
