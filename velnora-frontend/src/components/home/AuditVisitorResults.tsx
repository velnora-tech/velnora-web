import { formatVital, webVitals, type FieldReport, type WebVital } from '@/lib/auditVitals';

function statusFor(vital: WebVital, value?: number) {
  if (value === undefined) return 'No data';
  if (value <= vital.good) return 'Good';
  return value <= vital.poor ? 'Needs improvement' : 'Poor';
}

export default function AuditVisitorResults({ report }: { report: FieldReport }) {
  return (
    <details className="studio-audit-visitor-report" open>
      <summary>Real mobile visitors</summary>
      {report.state === 'available' ? <>
        <p className="studio-audit-caption studio-field-address">
          {report.scope === 'page' ? 'Page-level data' : 'Site-wide data'} · {report.address}
        </p>
        <dl className="studio-field-metrics">
          {webVitals.map((vital) => {
            const value = report.values[vital.id];
            const status = statusFor(vital, value);
            return <div key={vital.id}>
              <dt>{vital.title} <span>({vital.acronym})</span></dt>
              <dd><strong>{formatVital(vital, value)}</strong><span data-status={status}>{status}</span></dd>
            </div>;
          })}
        </dl>
        <p className="studio-audit-caption">These values show what 75% of measured Chrome visits met or beat over the past 28 days.</p>
      </> : <p className="studio-audit-caption">Google has no published mobile visitor metrics for this page or site. You can use the simulated test above to prioritize fixes.</p>}
    </details>
  );
}
