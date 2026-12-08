import { STATUS_LABELS } from '../constants/readings';

/** Colour-coded label for a reading: low / in range / high. The text is always shown, not just the colour. */
export default function StatusBadge({ status }) {
  if (!STATUS_LABELS[status]) return null;
  return <span className={`badge badge-${status}`}>{STATUS_LABELS[status]}</span>;
}
