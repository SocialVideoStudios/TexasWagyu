// Wraps API handlers: consistent errors, and a clear message when the database isn't reachable.
import { fail } from './auth.js';
export function handler(fn) {
  return async (req, ctx) => {
    try { return await fn(req, ctx); }
    catch (e) {
      console.error('[api]', e);
      if (/not configured|ECONNREFUSED|ENOTFOUND|timeout/i.test(String(e && e.message))) return fail('The database is unavailable. Please try again shortly.', 503);
      return fail('Something went wrong. Please try again.', 500);
    }
  };
}
