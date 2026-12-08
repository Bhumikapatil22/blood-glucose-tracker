import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { SLOTS } from '../constants/readings';

/** Bar chart of one day's readings, one bar per time slot. `readings` comes from the daily report. */
export default function DayChart({ readings }) {
  const valueBySlot = Object.fromEntries(readings.map((r) => [r.slot, r.value]));
  // Always show all 4 slots so a missing reading is visible as an empty slot.
  const data = SLOTS.map((slot) => ({ name: slot.short, value: valueBySlot[slot.value] ?? null, color: slot.color }));

  return (
    <div className="chart" role="img" aria-label="Bar chart of the day's glucose readings">
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 20, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12 }} domain={[0, (max) => Math.ceil(max / 50) * 50 + 50]} />
          <Tooltip formatter={(value) => [`${value} mg/dl`, 'Reading']} cursor={{ fill: 'rgba(148,163,184,0.12)' }} />
          <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={48}>
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
            <LabelList dataKey="value" position="top" style={{ fontSize: 12, fontWeight: 600 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
