import { currentMember, json, fail } from '../../../../lib/auth.js';
import { handler } from '../../../../lib/handler.js';
import { ownProfile } from '../../../../lib/member-profile.js';
export const dynamic = 'force-dynamic';
export const GET = handler(async () => { const m = await currentMember(); return m ? json(ownProfile(m)) : fail('Not signed in', 401); });
