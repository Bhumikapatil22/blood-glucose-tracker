import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../api/client';
import { createReading, deleteReading, listReadings, updateReading } from '../api/readings';
import ReadingForm from '../components/ReadingForm';
import ReadingTable from '../components/ReadingTable';
import { SLOT_LABELS } from '../constants/readings';
import { confirmToast } from '../utils/confirmToast';
import { formatDate } from '../utils/date';

export default function DashboardPage() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ readings: [], pagination: { page: 1, totalPages: 1 } });
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    try {
      const result = await listReadings(page);
      // The last reading on this page was deleted: go back one page.
      if (result.readings.length === 0 && page > 1) return setPage(page - 1);
      setData(result);
    } catch (err) {
      toast.error(getErrorMessage(err), { id: 'load-error' });
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(reading) {
    await createReading(reading);
    toast.success('Reading added.');
    if (page === 1) await load();
    else setPage(1);
  }

  async function handleUpdate(reading) {
    await updateReading(editing.id, reading);
    toast.success('Reading updated.');
    setEditing(null);
    await load();
  }

  async function handleDelete(reading) {
    const label = `${SLOT_LABELS[reading.slot]} reading on ${formatDate(reading.date)}`;
    if (!(await confirmToast(`Delete the ${label}?`))) return;
    try {
      await deleteReading(reading.id);
      toast.success('Reading deleted.');
      if (editing?.id === reading.id) setEditing(null);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const { readings, pagination } = data;

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <section className="card">
          <h2>{editing ? 'Edit reading' : 'Add a reading'}</h2>
          {/* `key` resets the form's state when switching between add and edit. */}
          <ReadingForm
            key={editing?.id ?? 'new'}
            initial={editing ?? undefined}
            onSubmit={editing ? handleUpdate : handleCreate}
            onCancel={editing ? () => setEditing(null) : undefined}
          />
        </section>

        <section className="card tips">
          <h2>Good to know</h2>
          <ul>
            <li>One reading per time slot each day.</li>
            <li>Up to 4 readings per day.</li>
            <li>Values must be whole numbers from 40 to 600 mg/dl.</li>
            <li>Dates in the future can't be added.</li>
          </ul>
        </section>
      </aside>

      <section className="card readings-card">
        <h2>Your readings</h2>
        {loading ? (
          <p className="muted">Loading…</p>
        ) : readings.length === 0 ? (
          <p className="empty-state">No readings yet. Add your first one on the left.</p>
        ) : (
          <>
            <ReadingTable readings={readings} onEdit={setEditing} onDelete={handleDelete} />
            {pagination.totalPages > 1 && (
              <div className="pagination">
                <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  ← Previous
                </button>
                <span>Page {pagination.page} of {pagination.totalPages}</span>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
