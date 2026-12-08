import * as reportService from '../services/report.service.js';

/** GET /api/reports/:type?date=YYYY-MM-DD  (date defaults to the user's today) */
export async function getReport(req, res) {
  const date = req.query.date || req.today;
  res.json({ report: await reportService.getReport(req.userId, req.params.type, date) });
}
