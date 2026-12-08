import { render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import ReportCard from './ReportCard';

// The chart components are lazy-loaded and need a real layout engine; stub them out.
vi.mock('./DayChart', () => ({ default: () => <div data-testid="day-chart" /> }));
vi.mock('./TrendChart', () => ({ default: () => <div data-testid="trend-chart" /> }));

const base = { from: '2026-10-15', to: '2026-10-15', count: 2, highest: 171, lowest: 110, average: 140.5, inRangePercent: 50 };

describe('ReportCard', () => {
  it('shows an empty state when there are no readings', () => {
    render(<ReportCard title="Daily report" report={{ ...base, count: 0, highest: null, lowest: null, average: null, inRangePercent: null, readings: [] }} />);
    expect(screen.getByText('No readings for this period yet.')).toBeInTheDocument();
  });

  it('shows stats, in-range % and a status badge per reading on the daily report', async () => {
    const readings = [
      { id: 1, slot: 'morning', value: 110, status: 'in_range' },
      { id: 2, slot: 'after_lunch', value: 171, status: 'in_range' },
      { id: 3, slot: 'after_dinner', value: 250, status: 'high' },
    ];
    render(<ReportCard title="Daily report" report={{ ...base, readings }} />);

    expect(screen.getByText('140.5')).toBeInTheDocument();
    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(screen.queryByText('Estimated A1c')).not.toBeInTheDocument(); // month reports only
    expect(screen.getAllByText('In range')).toHaveLength(2);
    expect(screen.getByText('High')).toBeInTheDocument();
    expect(await screen.findByTestId('day-chart')).toBeInTheDocument();
  });

  it('shows the estimated A1c and the trend chart on a month report', async () => {
    const report = { ...base, from: '2026-10-01', estimatedA1c: 6.5, trend: [] };
    render(<ReportCard title="Month-to-date report" report={report} />);

    expect(screen.getByText('6.5%')).toBeInTheDocument();
    expect(await screen.findByTestId('trend-chart')).toBeInTheDocument();
  });
});
