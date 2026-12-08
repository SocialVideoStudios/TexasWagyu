import { json, fail } from '../../../../lib/auth.js';
export const dynamic = 'force-dynamic';
// Replaced by /api/pay/checkout { kind: 'partner', action: 'renew' }, which charges the partner fee.
export async function POST() { return fail('Please refresh the page and try again.', 410); }
