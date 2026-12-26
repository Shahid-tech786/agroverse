import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, Search, Sprout } from 'lucide-react';
import { guestApi, type PublicBatchSummary } from '../../api/guestApi';
import { GuestLayout } from './GuestLayout';

const fmtDate = (value: string | null) =>
  value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value)) : 'Information not publicly available';

export function GuestProducePage() {
  const [batches, setBatches] = useState<PublicBatchSummary[]>([]);
  const [crops, setCrops] = useState<string[]>([]);
  const [locations, setLocations] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const [crop, setCrop] = useState('');
  const [location, setLocation] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('recent');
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
      .getBatches({
        q: q.trim() || undefined,
        crop: crop || undefined,
        location: location || undefined,
        status: status || undefined,
        sort,
        page,
        limit: 12,
      })
      .then((res) => {
        if (!active) return;
        setBatches(res.batches);
        setTotal(res.total);
        setTotalPages(res.totalPages);
        setCrops(res.filters.crops);
        setLocations(res.filters.locations);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load public crop batches.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [q, crop, location, status, sort, page]);

  const clearFilters = () => {
    setQ('');
    setCrop('');
    setLocation('');
    setStatus('');
    setSort('recent');
    setPage(1);
  };

  return (
    <GuestLayout>
      <div style={{ marginBottom: 22 }}>
        <span className="gp-kicker"><Sprout size={14} aria-hidden="true" /> Public Produce Explorer</span>
        <h1 className="gp-title" style={{ fontSize: 'clamp(26px, 3.5vw, 38px)' }}>Approved crop batches</h1>
        <p className="gp-subtitle">
          Read-only view of farmer-approved crop batches from public farms. Ordering and private buyer negotiations require an authenticated account.
        </p>
      </div>

      <div className="gp-toolbar" role="search" aria-label="Filter approved crop batches">
        <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
          <Search size={16} aria-hidden="true" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6b7c73' }} />
          <input
            type="search"
            className="gp-input gp-input--grow"
            style={{ width: '100%', paddingLeft: 36 }}
            placeholder="Search crop, batch ID, farm, or location..."
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            aria-label="Search crop batches"
          />
        </div>
        <select className="gp-select" value={crop} onChange={(e) => { setCrop(e.target.value); setPage(1); }} aria-label="Filter by crop">
          <option value="">All crops</option>
          {crops.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="gp-select" value={location} onChange={(e) => { setLocation(e.target.value); setPage(1); }} aria-label="Filter by location">
          <option value="">All locations</option>
          {locations.map((loc) => <option key={loc} value={loc}>{loc}</option>)}
        </select>
        <select className="gp-select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status">
          <option value="">All statuses</option>
          <option value="PLANNED">Planned</option>
          <option value="GROWING">Growing</option>
          <option value="HARVESTED">Harvested</option>
          <option value="ARCHIVED">Archived</option>
        </select>
        <select className="gp-select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort batches">
          <option value="recent">Sort: Most recent</option>
          <option value="name_asc">Sort: Name (A–Z)</option>
          <option value="name_desc">Sort: Name (Z–A)</option>
        </select>
        {(q || crop || location || status || sort !== 'recent') && (
          <button type="button" className="gp-btn gp-btn--secondary" onClick={clearFilters}>Clear</button>
        )}
      </div>

      {loading ? (
        <div className="gp-empty"><p>Loading approved crop batches…</p></div>
      ) : error ? (
        <div className="gp-empty" role="alert"><p><strong>Unable to load produce:</strong> {error}</p></div>
      ) : batches.length === 0 ? (
        <div className="gp-empty">
          <h3 style={{ marginTop: 0 }}>No public crop batches found</h3>
          <p>{q || crop || location || status ? 'Try clearing your search filters.' : 'No crop batches have been approved for public display yet.'}</p>
        </div>
      ) : (
        <>
          <p style={{ fontSize: 13, color: '#556b5f', marginBottom: 14 }}>
            Showing {batches.length} of {total} approved crop {total === 1 ? 'batch' : 'batches'}
          </p>
          <div className="gp-grid">
            {batches.map((batch) => (
              <article key={batch.batchId} className="gp-card">
                <div className="gp-card__meta">
                  <span className="gp-badge">{batch.status}</span>
                  <span className="gp-badge gp-badge--muted">{batch.batchId}</span>
                </div>
                <h3>{batch.cropName}</h3>
                <p><strong>Farm:</strong> {batch.farm.name}</p>
                <p style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <MapPin size={14} aria-hidden="true" />
                  {batch.farm.location.length > 0 ? batch.farm.location.join(', ') : 'Information not publicly available.'}
                </p>
                <p>
                  <strong>Harvest:</strong>{' '}
                  {batch.actualHarvest ? `Harvested ${fmtDate(batch.actualHarvest)}` : `Expected ${fmtDate(batch.expectedHarvest)}`}
                </p>
                {batch.quantity != null && (
                  <p><strong>Publicly disclosed quantity:</strong> {batch.quantity} {batch.quantityUnit || 'units'}</p>
                )}
                <div style={{ marginTop: 'auto', paddingTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <Link className="gp-btn gp-btn--primary" to={`/explore/batches/${encodeURIComponent(batch.batchId)}`} style={{ flex: 1, justifyContent: 'center' }}>
                    Batch Details <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                  <Link className="gp-btn gp-btn--secondary" to={`/traceability/${encodeURIComponent(batch.farm.farmId)}`}>
                    Farm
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
