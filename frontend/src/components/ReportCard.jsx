import { Suspense, lazy } from 'react';
import { SLOT_LABELS } from '../constants/readings';
import { formatRange } from '../utils/date';
import StatusBadge from './StatusBadge';

// Charts (and the recharts library) load only when a report with data is shown.
const DayChart = lazy(() => import('./DayChart'));
const TrendChart = lazy(() => import('./TrendChart'));

function Stat({ label, value, unit }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value">
        {value}
        {unit && <small> {unit}</small>}
      </span>
    </div>
  );
}

/**
 * One report: stats + a chart. The daily report (has `readings`) shows a bar chart and
 * the list of readings; month reports (have `trend`) show a line chart.
 */
export default function ReportCard({ title, report }) {
  return (
    <section className="card report-card">
      <h2>{title}</h2>
      <p className="muted">{formatRange(report.from, report.to)}</p>

      {report.count === 0 ? (
        <p className="empty-state">No readings for this period yet.</p>
      ) : (
        <>
          <div className="stats">
            <Stat label="Highest" value={report.highest} unit="mg/dl" />
            <Stat label="Lowest" value={report.lowest} unit="mg/dl" />
            <Stat label="Average" value={report.average.toFixed(1)} unit="mg/dl" />
            <Stat label="Readings" value={report.count} />
          </div>

          <div className="stats stats-extra">
            <Stat label="In target range" value={`${report.inRangePercent}%`} />
            {report.estimatedA1c != null && <Stat label="Estimated A1c" value={`${report.estimatedA1c.toFixed(1)}%`} />}
          </div>

          <Suspense fallback={<p className="muted">Loading chart…</p>}>
            {report.readings && <DayChart readings={report.readings} />}
            {report.trend && <TrendChart data={report.trend} />}
          </Suspense>

          {report.readings && (
            <ul className="reading-list">
              {report.readings.map((reading) => (
                <li key={reading.id}>
                  <span>{SLOT_LABELS[reading.slot]}</span>
                  <span className="reading-value">
                    <strong>{reading.value} mg/dl</strong>
                    <StatusBadge status={reading.status} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
