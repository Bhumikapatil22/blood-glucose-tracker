import { useState } from 'react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../api/client';
import { MAX_VALUE, MIN_VALUE, SLOTS } from '../constants/readings';
import { todayIso } from '../utils/date';
import { validateReading } from '../utils/validateReading';

/**
 * Add / edit form. `onSubmit(reading)` should return a promise; validation problems
 * and API errors are shown as error toasts.
 */
export default function ReadingForm({ initial, onSubmit, onCancel }) {
  const isEditing = Boolean(initial);
  const [values, setValues] = useState(initial ?? { date: todayIso(), slot: SLOTS[0].value, value: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setValues({ ...values, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    const validationError = validateReading(values);
    if (validationError) return toast.error(validationError, { id: 'reading-error' });

    setSubmitting(true);
    try {
      await onSubmit({ ...values, value: Number(values.value) });
      if (!isEditing) setValues((prev) => ({ ...prev, value: '' }));
    } catch (err) {
      toast.error(getErrorMessage(err), { id: 'reading-error' }); // same id: a new error replaces the old toast
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="reading-form" onSubmit={handleSubmit} noValidate>
      <div className="form-row">
        <label>
          Date
          <input type="date" name="date" value={values.date} max={todayIso()} onChange={handleChange} />
        </label>
        <label>
          Time slot
          <select name="slot" value={values.slot} onChange={handleChange}>
            {SLOTS.map((slot) => (
              <option key={slot.value} value={slot.value}>{slot.label}</option>
            ))}
          </select>
        </label>
        <label>
          Value (mg/dl)
          <input
            type="number"
            name="value"
            inputMode="numeric"
            min={MIN_VALUE}
            max={MAX_VALUE}
            placeholder={`${MIN_VALUE}–${MAX_VALUE}`}
            value={values.value}
            onChange={handleChange}
          />
        </label>
      </div>

      <div className="form-actions">
        <button className="btn" disabled={submitting}>
          {submitting ? 'Saving…' : isEditing ? 'Save changes' : 'Add reading'}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        )}
      </div>
    </form>
  );
}
