import { SLOT_LABELS } from '../constants/readings';
import { formatDate } from '../utils/date';
import StatusBadge from './StatusBadge';

export default function ReadingTable({ readings, onEdit, onDelete }) {
  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Time slot</th>
            <th>Value (mg/dl)</th>
            <th>Status</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {readings.map((reading) => (
            <tr key={reading.id}>
              <td>{formatDate(reading.date)}</td>
              <td>{SLOT_LABELS[reading.slot]}</td>
              <td><strong>{reading.value}</strong></td>
              <td><StatusBadge status={reading.status} /></td>
              <td className="row-actions">
                <button className="btn btn-secondary btn-sm" onClick={() => onEdit(reading)}>Edit</button>
                <button className="btn btn-danger btn-sm" onClick={() => onDelete(reading)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
