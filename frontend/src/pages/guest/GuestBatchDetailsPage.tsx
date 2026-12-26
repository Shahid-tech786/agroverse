import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, MapPin, PackageCheck, Sprout } from 'lucide-react';
import { guestApi, type PublicBatchSummary } from '../../api/guestApi';
import { GuestLayout } from './GuestLayout';

const fmtDate = (value: string | null) =>
  value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value)) : null;

export function GuestBatchDetailsPage() {
  const { batchId = '' } = useParams();
  const [batch, setBatch] = useState<PublicBatchSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    guestApi
      .getBatchById(batchId)
      .then((res) => {
        if (active) setBatch(res.batch);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'This public crop batch record is unavailable.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [batchId]);

  return (
    <GuestLayout>
      <Link to="/explore/produce" className="gp-btn gp-btn--secondary" style={{ marginBottom: 18 }}>
        <ArrowLeft size={14} aria-hidden="true" /> Back to Produce Explorer
      </Link>

      {loading ? (
        <div className="gp-empty"><p>Loading approved crop batch details…</p></div>
      ) : error || !batch ? (
        <div className="gp-empty" role="alert">
          <h2 style={{ marginTop: 0 }}>Crop batch unavailable</h2>
          <p>{error || 'This public crop batch record is unavailable.'}</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 20 }}>
          <section className="gp-panel">
            <div className="gp-card__meta" style={{ marginBottom: 10 }}>
              <span className="gp-badge">{batch.status}</span>
              <span className="gp-badge gp-badge--muted">{batch.batchId}</span>
            </div>
            <h1 className="gp-title" style={{ marginTop: 0 }}>{batch.cropName}</h1>
            <p>
              <strong>Farm:</strong>{' '}
              <Link to={`/traceability/${encodeURIComponent(batch.farm.farmId)}`} style={{ color: '#183d2d', fontWeight: 600 }}>
                {batch.farm.name}
              </Link>{' '}
              ({batch.farm.farmId})
            </p>
            <p><strong>Farmer:</strong> {batch.farm.farmerDisplayName}</p>
            <p style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <MapPin size={15} aria-hidden="true" />
              {batch.farm.location.length > 0 ? batch.farm.location.join(', ') : 'Information not publicly available.'}
            </p>
            <p>
              <strong>Publicly disclosed quantity:</strong>{' '}
              {batch.quantity != null ? `${batch.quantity} ${batch.quantityUnit || 'units'}` : 'Information not publicly available.'}
            </p>
            <p>
              <strong>Notes:</strong>{' '}
              {batch.notes || 'Information not publicly available.'}
            </p>
          </section>

          <section>
            <h2 style={{ margin: '0 0 8px' }}>Recorded Traceability Timeline</h2>
            <p style={{ margin: 0, fontSize: 13, color: '#566b60' }}>
              Only stages supported by actual database records are shown below.
            </p>
            <div className="gp-timeline">
              <div className="gp-timeline__step">
                <span className="gp-timeline__icon"><MapPin size={17} aria-hidden="true" /></span>
                <div>
                  <strong>Farm Origin</strong>
                  <p style={{ margin: '4px 0 0', fontSize: 14, color: '#4f6459' }}>
                    {batch.farm.name} — {batch.farm.location.length > 0 ? batch.farm.location.join(', ') : 'Information not publicly available.'}
                  </p>
                </div>
              </div>

              {fmtDate(batch.plantedAt) && (
                <div className="gp-timeline__step">
                  <span className="gp-timeline__icon"><Sprout size={17} aria-hidden="true" /></span>
                  <div>
                    <strong>Cultivation / Planted</strong>
                    <p style={{ margin: '4px 0 0', fontSize: 14, color: '#4f6459' }}>Recorded planting date: {fmtDate(batch.plantedAt)}</p>
                  </div>
                </div>
              )}

              {fmtDate(batch.expectedHarvest) && (
                <div className="gp-timeline__step">
                  <span className="gp-timeline__icon"><Calendar size={17} aria-hidden="true" /></span>
                  <div>
                    <strong>Expected Harvest</strong>
                    <p style={{ margin: '4px 0 0', fontSize: 14, color: '#4f6459' }}>Planned date: {fmtDate(batch.expectedHarvest)}</p>
                  </div>
                </div>
              )}

              {fmtDate(batch.actualHarvest) && (
                <div className="gp-timeline__step">
                  <span className="gp-timeline__icon"><PackageCheck size={17} aria-hidden="true" /></span>
                  <div>
                    <strong>Harvest Recorded</strong>
                    <p style={{ margin: '4px 0 0', fontSize: 14, color: '#4f6459' }}>Actual harvest date: {fmtDate(batch.actualHarvest)}</p>
                  </div>
                </div>
              )}

              <div className="gp-timeline__step">
                <span className="gp-timeline__icon"><CheckCircle2 size={17} aria-hidden="true" /></span>
                <div>
                  <strong>Public Record Status</strong>
                  <p style={{ margin: '4px 0 0', fontSize: 14, color: '#4f6459' }}>
                    Current batch status: {batch.status}. Approved by the farm owner for public viewing.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}
    </GuestLayout>
  );
}
