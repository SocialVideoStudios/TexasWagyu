// Wraps API handlers: consistent errors, and a clear message when the database isn't reachable.
import { fail } from './auth.js';
import { maybeRollover } from './fiscal.js';
export function handler(fn) {
  return async (req, ctx) => {
    maybeRollover().catch((e) => console.error('[fiscal rollover]', e && e.message)); // July 1: expire unrenewed yearly members (once a year)
    try { return await fn(req, ctx); }
    catch (e) {
      console.error('[api]', e);
      if (/not configured|ECONNREFUSED|ENOTFOUND|timeout/i.test(String(e && e.message))) return fail('The database is unavailable. Please try again shortly.', 503);
      return fail('Something went wrong. Please try again.', 500);
    }
  };
}
