import client from './client';

export const REPORT_TYPES = ['daily', 'month-to-date', 'monthly'];

export const getReport = (type, date) =>
  client.get(`/reports/${type}`, { params: { date } }).then((res) => res.data.report);
