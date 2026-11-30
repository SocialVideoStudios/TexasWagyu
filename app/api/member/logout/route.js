import { endSession, json } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
export const dynamic = 'force-dynamic';
export const POST = handler(async () => { await endSession('member'); return json({ ok: true }); });
