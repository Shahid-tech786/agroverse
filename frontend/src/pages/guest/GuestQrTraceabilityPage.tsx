import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, QrCode, ShieldCheck } from 'lucide-react';
import { GuestLayout } from './GuestLayout';

export function GuestQrTraceabilityPage() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim();
    if (!cleaned) {
      setError('Enter a Farm ID (AGV-...) or Crop Batch ID (AGVB-...) to look up traceability records.');
      return;
    }
    setError('');

    // If user pasted a full permanent URL containing /traceability/:id, extract the ID
    const traceMatch = cleaned.match(/\/traceability\/([^/?#]+)/i);
    if (traceMatch) {
      navigate(`/traceability/${encodeURIComponent(traceMatch[1])}`);
      return;
    }
    const batchMatch = cleaned.match(/\/batches\/([^/?#]+)/i);
    if (batchMatch) {
      navigate(`/explore/batches/${encodeURIComponent(batchMatch[1])}`);
      return;
    }

    if (cleaned.toUpperCase().startsWith('AGVB-')) {
      navigate(`/explore/batches/${encodeURIComponent(cleaned.toUpperCase())}`);
      return;
    }

    navigate(`/traceability/${encodeURIComponent(cleaned.toUpperCase())}`);
  };

  return (
    <GuestLayout>
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        <span className="gp-kicker"><QrCode size={14} aria-hidden="true" /> Farm-to-Family QR Traceability</span>
        <h1 className="gp-title" style={{ fontSize: 'clamp(28px, 4vw, 42px)' }}>Verify a farm or crop batch</h1>
        <p className="gp-subtitle">
          Scan any AGROVERSE QR code with your phone camera to open its permanent public traceability URL directly, or enter the code below.
        </p>

        <form onSubmit={handleSubmit} className="gp-panel" style={{ marginTop: 24 }}>
          <label htmlFor="qr-code-input" style={{ display: 'block', fontWeight: 600, marginBottom: 8 }}>
            Farm ID, Crop Batch ID, or QR URL
          </label>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input
              id="qr-code-input"
              type="text"
              className="gp-input gp-input--grow"
              placeholder="e.g. AGV-1234ABCD... or AGVB-5678EFGH..."
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
            <button type="submit" className="gp-btn gp-btn--primary">
              Lookup Record <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
          {error && <p role="alert" style={{ color: '#9a2f2f', marginTop: 10, fontSize: 13 }}>{error}</p>}
        </form>

        <div className="gp-grid" style={{ marginTop: 20 }}>
          <div className="gp-card">
            <h3><ShieldCheck size={17} style={{ verticalAlign: 'middle', marginRight: 6 }} aria-hidden="true" /> Backend-validated</h3>
            <p>Every Farm ID and Batch ID is validated against the backend database. Only explicitly approved public records are returned.</p>
          </div>
          <div className="gp-card">
            <h3>Browse instead?</h3>
            <p>Don&apos;t have a QR code handy? Explore all farmer-approved public farms and crop batches directly.</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 'auto' }}>
              <Link className="gp-btn gp-btn--secondary" to="/explore/farms">Public Farms</Link>
              <Link className="gp-btn gp-btn--secondary" to="/explore/produce">Produce Explorer</Link>
            </div>
          </div>
        </div>
      </div>
    </GuestLayout>
  );
}
