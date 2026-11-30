import { currentAdmin, json, fail } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
export const dynamic = 'force-dynamic';
export const GET = handler(async () => { const a = await currentAdmin(); return a ? json(a) : fail('Not signed in', 401); });
