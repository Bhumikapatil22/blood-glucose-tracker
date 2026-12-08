const pad = (n) => String(n).padStart(2, '0');

/** Today's date (browser local time) as 'YYYY-MM-DD'. */
export function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** '2026-10-15' -> '15 Oct 2026' */
export function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** '2026-10-15' -> '15 Oct' (for chart axes) */
export function formatShortDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/** Single date, or 'from – to' for a range. */
export function formatRange(from, to) {
  return from === to ? formatDate(from) : `${formatDate(from)} – ${formatDate(to)}`;
}
