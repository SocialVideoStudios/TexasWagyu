// TWA's membership year is the fiscal year July 1 – June 30. Every yearly membership runs through
// June 30, whenever in the year it was bought, and all memberships renew on July 1.
// Dates are worked out in Texas time (America/Chicago).
export function fiscalYearEnd(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: 'numeric' }).formatToParts(now);
  const y = +parts.find((p) => p.type === 'year').value, m = +parts.find((p) => p.type === 'month').value;
  return (m >= 7 ? y + 1 : y) + '-06-30';
}
export const fiscalEndLabel = (now) => new Date(fiscalYearEnd(now) + 'T12:00:00-06:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago' });
