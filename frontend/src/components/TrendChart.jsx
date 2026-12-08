import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { SLOTS } from '../constants/readings';
import { formatDate, formatShortDate } from '../utils/date';

/** Line chart of readings over a month - one line per time slot. `data` comes from report.trend. */
export default function TrendChart({ data }) {
  return (
    <div className="chart" role="img" aria-label="Line chart of glucose readings by day and time slot">
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="date" tickFormatter={formatShortDate} tick={{ fontSize: 12 }} minTickGap={24} />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 12 }}
            domain={[(min) => Math.floor(min / 10) * 10 - 10, (max) => Math.ceil(max / 10) * 10 + 10]}
          />
          <Tooltip labelFormatter={formatDate} formatter={(value) => [`${value} mg/dl`]} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
          {SLOTS.map((slot) => (
            <Line
              key={slot.value}
              type="monotone"
              dataKey={slot.value}
              name={slot.short}
              stroke={slot.color}
              strokeWidth={2}
              dot={{ r: 2.5 }}
              activeDot={{ r: 5 }}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
