import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../api/client';
import { getReport } from '../api/reports';
import ReportCard from '../components/ReportCard';
import { todayIso } from '../utils/date';

const REPORTS = [
  { type: 'daily', title: 'Daily report' },
  { type: 'month-to-date', title: 'Month-to-date report' },
  { type: 'monthly', title: 'Previous month report' },
];

export default function ReportsPage() {
  const [date, setDate] = useState(todayIso());
  const [reports, setReports] = useState(null);

  useEffect(() => {
    if (!date) return;
    let ignore = false; // drop the response if the date changed again while loading

    Promise.all(REPORTS.map(({ type }) => getReport(type, date)))
      .then((results) => {
        if (!ignore) setReports(results);
      })
      .catch((err) => {
        if (!ignore) toast.error(getErrorMessage(err), { id: 'report-error' });
      });

    return () => {
      ignore = true;
    };
  }, [date]);

  return (
    <>
      <section className="card report-header">
        <div>
          <h2>Reports</h2>
          <p className="muted">Pick a date to see the daily, month-to-date and previous month reports.</p>
        </div>
        <label>
          Selected date
          <input type="date" value={date} max={todayIso()} onChange={(e) => setDate(e.target.value)} />
        </label>
      </section>

      <p className="disclaimer">
        Target range: 70–130 mg/dl fasting and 70–180 mg/dl after meals (below 70 is low). Estimated A1c is calculated
        from your average and is only an estimate. This is general guidance, not medical advice.
      </p>

      {!reports && <p className="muted">Loading…</p>}

      {reports && (
        <div className="report-grid">
          {REPORTS.map(({ type, title }, index) => (
            <ReportCard key={type} title={title} report={reports[index]} />
          ))}
        </div>
      )}
    </>
  );
}
