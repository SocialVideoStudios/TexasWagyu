// WagyuConX 2027 partnership catalogue, from the AWA/TWA 2027 Partnership Prospectus.
// The pop-up (dist/assets/twa-conx.js) shows these; requests are re-priced here on the server.
// Prices are as listed in the prospectus (no currency stated; shown as $). price null = in-kind.
export const CONX_ITEMS = [
  { id: 'cattlemans-dinner', group: 'signature', name: "Cattleman's Dinner Partner", price: 15000 },
  { id: 'welcome-function', group: 'signature', name: 'Welcome Function Partner', price: 12000 },
  { id: 'gold', group: 'annual', name: 'Gold Annual Partner', price: 10000 },
  { id: 'silver', group: 'annual', name: 'Silver Annual Partner', price: 7000 },
  { id: 'bronze', group: 'annual', name: 'Bronze Annual Partner', price: 4000 },
  { id: 'lounge', group: 'conference', name: 'Lounge Partner', price: 6000 },
  { id: 'morning-break', group: 'conference', name: 'Morning Break Partner', price: 5000 },
  { id: 'lunch-break', group: 'conference', name: 'Lunch Break Partner', price: 5000 },
  { id: 'charging-station', group: 'conference', name: 'Charging Station Partner', price: 5000 },
  { id: 'lanyard', group: 'conference', name: 'Lanyard Partner', price: 2000 },
  { id: 'event-meat', group: 'conference', name: 'Event Meat Partner', price: null },
];
export function priceItems(ids) {
  const seen = new Set(), items = [];
  let annual = false;
  for (const id of Array.isArray(ids) ? ids : []) {
    const it = CONX_ITEMS.find((x) => x.id === id);
    if (!it || seen.has(id)) continue;
    if (it.group === 'annual') { if (annual) continue; annual = true; } // one annual tier per partner
    seen.add(id); items.push(it);
  }
  return { items, total: items.reduce((s, x) => s + (x.price || 0), 0) };
}
