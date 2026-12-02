// Light brute-force protection for sign-in: after 8 failed tries for one
// email (or 30 from one address) in 15 minutes, further tries wait.
const hits = new Map();
const WINDOW = 15 * 60 * 1000;
function bump(key) {
  const now = Date.now(), h = hits.get(key);
  if (!h || now - h.start > WINDOW) { hits.set(key, { start: now, n: 1 }); return; }
  h.n++;
}
function count(key) {
  const h = hits.get(key);
  if (!h || Date.now() - h.start > WINDOW) return 0;
  return h.n;
}
export function blocked(email, ip) { return count('e:' + email) >= 8 || count('i:' + ip) >= 30; }
export function failed(email, ip) { bump('e:' + email); bump('i:' + ip); if (hits.size > 5000) hits.clear(); }
export function cleared(email) { hits.delete('e:' + email); }
