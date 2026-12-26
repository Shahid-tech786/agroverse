import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Calendar, MapPin, QrCode, Sprout } from 'lucide-react';
import { guestApi, type PublicFarmDetail } from '../api/guestApi';
import { GuestLayout } from './guest/GuestLayout';

const fmtDate = (value: string | null) =>
  value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value)) : 'Information not publicly available';

export function PublicFarmTraceability() {
  const { farmPublicId = '' } = useParams();
  const [farm, setFarm] = useState<PublicFarmDetail | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    guestApi
      .getFarmByPublicId(farmPublicId)
      .then((data) => {
        if (active) setFarm(data.farm);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'This public farm record is unavailable.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [farmPublicId]);

  return (
    <GuestLayout>
      <Link to="/explore/farms" className="gp-btn gp-btn--secondary" style={{ marginBottom: 18 }}>
        <ArrowLeft size={14} aria-hidden="true" /> Public Farm Directory
      </Link>

      {loading ? (
        <div className="gp-empty"><p>Loading approved farm information…</p></div>
      ) : error || !farm ? (
        <div className="gp-empty" role="alert">
          <h1 style={{ marginTop: 0 }}>Farm page unavailable</h1>
          <p>{error || 'This public farm record is unavailable.'}</p>
          <Link to="/explore/traceability" className="gp-btn gp-btn--primary" style={{ marginTop: 12 }}>
            Try another QR ID
          </Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 24 }}>
          <section className="gp-panel">
            <span className="gp-kicker"><QrCode size={14} aria-hidden="true" /> Public Farm Traceability</span>
            <h1 className="gp-title" style={{ marginBottom: 8 }}>{farm.name}</h1>
            <p style={{ margin: '0 0 6px' }}><strong>Farm ID:</strong> {farm.farmId}</p>
            <p style={{ display: 'flex', gap: 8, alignItems: 'center', margin: 0, color: '#4f6459' }}>
              <MapPin size={16} aria-hidden="true" />
              {farm.location.length > 0 ? farm.location.join(', ') : 'Information not publicly available.'}
            </p>
          </section>

          <section>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <Sprout size={22} aria-hidden="true" /> Approved crop batches
            </h2>
            {farm.batches.length > 0 ? (
              <div className="gp-grid">
                {farm.batches.map((batch) => (
                  <article key={batch.batchId} className="gp-card">
                    <div className="gp-card__meta">
                      <span className="gp-badge">{batch.status}</span>
                      <span className="gp-badge gp-badge--muted">{batch.batchId}</span>
                    </div>
                    <h3>{batch.cropName}</h3>
                    <p style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Calendar size={14} aria-hidden="true" />
                      Planted: {fmtDate(batch.plantedAt)}
                    </p>
                    <p>
                      {batch.actualHarvest
                        ? `Harvested: ${fmtDate(batch.actualHarvest)}`
                        : `Expected harvest: ${fmtDate(batch.expectedHarvest)}`}
                    </p>
                    <p>
                      <strong>Quantity:</strong>{' '}
                      {batch.quantity != null ? `${batch.quantity} ${batch.quantityUnit || 'units'}` : 'Information not publicly available'}
                    </p>
                    {batch.notes && <p>{batch.notes}</p>}
                    <Link
                      to={`/explore/batches/${encodeURIComponent(batch.batchId)}`}
                      className="gp-btn gp-btn--secondary"
                      style={{ marginTop: 'auto', justifyContent: 'center' }}
                    >
                      View Journey Timeline <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </article>
                ))}
              </div>
            ) : (
              <div className="gp-empty">
                <p>No crop batches have been approved for public display yet.</p>
              </div>
            )}
          </section>

          <p style={{ color: '#64736a', fontSize: 13 }}>
            This page shows only information the farm owner explicitly approved for public viewing.
          </p>
        </div>
      )}
    </GuestLayout>
  );
}
