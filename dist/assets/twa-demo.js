/* TWA TEST MODE
   Lets the site be clicked through end to end with no logins and no database.
   - Runs ONLY on preview/test hosts (never on wagyunational.com).
   - Answers the site's /api/* calls in the browser with made-up sample data
     (fictional members and partners, no real member data), saved in this browser only.
   - Turn off for a browser with ?test=off, back on with ?test=on.
   Load this before any other site script. */
(function () {
  var host = location.hostname.toLowerCase();
  var LIVE = /(^|\.)wagyunational\.com$/.test(host) || /(^|\.)texaswagyu(association)?\.(org|com)$/.test(host);
  if (LIVE) return;
  // On by default only on the HerdYard preview (no database there). Elsewhere it must be switched on with ?test=on.
  var PREVIEW = /(^|\.)herdyardsite\.com$/.test(host);
  var q = new URLSearchParams(location.search);
  // Opening the test links page always turns test mode back on.
  if (/\/test(\.html)?$/.test(location.pathname) && q.get('test') !== 'off') q.set('test', 'on');
  try {
    if (q.get('test') === 'off') { localStorage.setItem('twa-test-off', '1'); localStorage.removeItem('twa-test-on'); }
    if (q.get('test') === 'on') { localStorage.removeItem('twa-test-off'); localStorage.setItem('twa-test-on', '1'); }
    if (localStorage.getItem('twa-test-off') === '1') return;
    if (!PREVIEW && localStorage.getItem('twa-test-on') !== '1') return;
  } catch (e) { if (!PREVIEW) return; }
  window.TWA_TEST = true;

  var KEY = 'twa-test-db-v1';
  function seed() {
    var people = [
      ['Cedar Creek Wagyu', 'Avery Collins', 'Giddings', 'TX', '78942', 30.18, -96.94, 'Active'],
      ['Lone Oak Cattle Co.', 'Jordan Hale', 'Brenham', 'TX', '77833', 30.17, -96.40, 'Active'],
      ['Red Mesa Ranch', 'Casey Morgan', 'Fredericksburg', 'TX', '78624', 30.27, -98.87, 'Active'],
      ['Bluebonnet Fullbloods', 'Riley Parker', 'Waco', 'TX', '76701', 31.55, -97.15, 'Active'],
      ['Pecan Bottom Wagyu', 'Taylor Brooks', 'Tyler', 'TX', '75701', 32.35, -95.30, 'Active'],
      ['Silver Spur Genetics', 'Morgan Reed', 'Amarillo', 'TX', '79101', 35.22, -101.83, 'Active'],
      ['Twin Creeks Cattle', 'Jamie Ellis', 'Weatherford', 'TX', '76086', 32.76, -97.80, 'Active'],
      ['High Plains Wagyu', 'Drew Foster', 'Lubbock', 'TX', '79401', 33.58, -101.86, 'Active'],
      ['Gulf Coast Wagyu', 'Sam Rivera', 'Victoria', 'TX', '77901', 28.81, -97.00, 'Active'],
      ['Hill Country Beef', 'Quinn Hayes', 'Kerrville', 'TX', '78028', 30.05, -99.14, 'Check status'],
      ['Brazos River Ranch', 'Blake Turner', 'Bryan', 'TX', '77801', 30.67, -96.37, 'Check status'],
      ['Piney Woods Wagyu', 'Reese Coleman', 'Lufkin', 'TX', '75901', 31.34, -94.73, 'Check status'],
      ['Mustang Draw Cattle', 'Kendall Price', 'Abilene', 'TX', '79601', 32.45, -99.73, 'Expired'],
      ['Live Oak Legacy', 'Hayden Ward', 'Seguin', 'TX', '78155', 29.57, -97.96, 'Expired'],
      ['Caprock Fullblood', 'Peyton Long', 'Post', 'TX', '79356', 33.19, -101.38, 'Expired'],
      ['Trinity Trail Ranch', 'Rowan Bell', 'Corsicana', 'TX', '75110', 32.10, -96.47, 'Expired'],
      ['Sabine Valley Wagyu', 'Emerson Gray', 'Marshall', 'TX', '75670', 32.54, -94.37, 'Expired'],
      ['Red River Genetics', 'Skyler James', 'Gainesville', 'TX', '76240', 33.63, -97.13, 'Active'],
      ['Oklahoma Black Wagyu', 'Parker Lee', 'Ardmore', 'OK', '73401', 34.17, -97.14, 'Active'],
      ['Ozark Wagyu Farm', 'Logan Fisher', 'Springfield', 'MO', '65806', 37.21, -93.29, 'Expired']
    ];
    var members = people.map(function (p, i) {
      var first = p[1].split(' ')[0].toLowerCase();
      return { id: i + 1, company: p[0], name: p[1], address1: (100 + i * 7) + ' Sample Ranch Rd', address2: '', city: p[2], state: p[3], zip: p[4],
        email: first + '@example.com', phone: '(555) 01' + String(10 + i).slice(-2) + '-' + String(1000 + i * 37).slice(-4), status: p[7], lat: p[5], lng: p[6],
        membership: i % 5 === 0 ? 'Preferred Plus' : 'Preferred', inviteToken: 'test-invite-token-' + String(i + 1).padStart(4, '0') + '-sample',
        activatedAt: i < 6 ? '2026-11-2' + (i % 9) + 'T15:00:00Z' : null, listed: true, contact: i % 4 !== 3, statusAnswer: '', hasPassword: i < 6 };
    });
    var now = Date.now(), yr = 365 * 864e5;
    var partners = [
      { id: 'partner-test-1', memberId: 2, company: 'Lone Star Feed & Supply', logo: '', logoStatus: '', website: 'https://example.com/feed', category: 'Feed & nutrition',
        ein: '12-3456789', contactName: 'Jordan Hale', email: 'jordan@example.com', phone: '(555) 010-2000', description: 'Custom Wagyu rations and mineral programs.',
        paidAt: new Date(now - 30 * 864e5).toISOString(), paidUntil: new Date(now + yr - 30 * 864e5).toISOString(), createdAt: new Date(now - 30 * 864e5).toISOString(),
        offerings: [
          { id: 'offer-test-1', title: '10% off Wagyu finishing ration', description: 'Our high-marbling finishing ration for Wagyu.', link: 'https://example.com/feed', hasDiscount: true, discountType: 'percent', discountValue: '10', code: 'TWA10', redeem: 'Mention TWA when ordering.', estSavings: '400', expires: '', status: 'approved', inCheckout: true, order: 1, submittedAt: new Date(now - 20 * 864e5).toISOString() },
          { id: 'offer-test-2', title: 'Free mineral consultation', description: 'One free on-ranch mineral program review.', link: '', hasDiscount: true, discountType: 'free', discountValue: 'Mineral consultation', code: '', redeem: 'Call to book.', estSavings: '150', expires: '', status: 'pending', inCheckout: false, order: 2, submittedAt: new Date(now - 2 * 864e5).toISOString() }
        ] },
      { id: 'partner-test-2', memberId: 6, company: 'Prairie Vet Services', logo: '', logoStatus: '', website: 'https://example.com/vet', category: 'Animal health',
        ein: '98-7654321', contactName: 'Morgan Reed', email: 'morgan@example.com', phone: '(555) 010-3000', description: 'Large-animal veterinary care across the Panhandle.',
        paidAt: new Date(now - 90 * 864e5).toISOString(), paidUntil: new Date(now + yr - 90 * 864e5).toISOString(), createdAt: new Date(now - 90 * 864e5).toISOString(),
        offerings: [
          { id: 'offer-test-3', title: '$50 off herd health visits', description: 'Applies to scheduled herd health and preg-check visits.', link: 'https://example.com/vet', hasDiscount: true, discountType: 'amount', discountValue: '50', code: 'TWAVET', redeem: 'Give code when booking.', estSavings: '200', expires: '', status: 'approved', inCheckout: true, order: 1, submittedAt: new Date(now - 80 * 864e5).toISOString() }
        ] }
    ];
    return { members: members, partners: partners, me: 1,
      memberOut: false, staffOut: false,
      staff: [{ id: 1, name: 'Test Admin', email: 'admin@example.com', created_at: '2026-11-30T12:00:00Z' }], invites: [], nextStaff: 2, nextInvite: 1 };
  }
  var db;
  try { db = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { db = null; }
  if (!db || !db.members) db = seed();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} }
  if (q.get('test') === 'reset') { db = seed(); save(); try { localStorage.removeItem('twa-test-subs-v1'); } catch (e) {} }

  function prof(m) {
    return { id: m.id, status: m.status, name: m.name, company: m.company, address1: m.address1, address2: m.address2, city: m.city, state: m.state, zip: m.zip,
      email: m.email, phone: m.phone, activatedAt: m.activatedAt, directory: { listed: m.listed, contact: m.contact }, statusAnswer: m.statusAnswer, hasPassword: !!m.hasPassword };
  }
  function adminM(m) {
    return { id: m.id, name: m.name, company: m.company, address1: m.address1, address2: m.address2, city: m.city, state: m.state, zip: m.zip, email: m.email, phone: m.phone,
      status: m.status, lat: m.lat, lng: m.lng, inviteToken: m.inviteToken,
      activation: m.activatedAt ? { activatedAt: m.activatedAt, changes: {}, directory: { listed: m.listed, contact: m.contact }, statusAnswer: m.statusAnswer } : null };
  }
  function pub(p) { var c = JSON.parse(JSON.stringify(p)); ['ein', 'contactName', 'email', 'phone'].forEach(function (k) { delete c[k]; });
    c.offerings = c.offerings.filter(function (o) { return o.status === 'approved'; }).map(function (o) { o.code = ''; o.redeem = ''; return o; }); return c; }
  function me() { return db.members.filter(function (m) { return m.id === db.me; })[0] || db.members[0]; }
  function mine() { var m = me(); return db.partners.filter(function (p) { return p.memberId === m.id; })[0] || null; }

  // ---- events (fictional sample sign-ups for test mode)
  function evSeed() {
    var sp = [['Lanyard Partner',2000,'Conference partnership · on every delegate'],['Bronze annual partner',4000,'2 registrations, 3-month banner, ¼-page ads'],['Morning Tea Break Partner',5000,'Conference partnership · 5-minute speaking opportunity'],['Lunch Break Partner',5000,'Conference partnership · 5-minute speaking opportunity'],['Charging Station Partner',5000,'Conference partnership · 2 registrations'],['Lounge Partner',6000,'Conference partnership · 2 registrations, 10×10 trade site'],['Silver annual partner',7000,'3 registrations, 10×10 trade site, 6-month banner'],['Gold annual partner',10000,'4 registrations, 10×20 trade site, 12-month banner on WagyuConX, AWA & TWA sites'],['Welcome Function Partner',12000,'Signature partnership · naming rights, welcome address, 4 registrations, Gold benefits'],["Cattleman's Dinner Partner",15000,'Signature partnership · naming rights, VIP table for four, 4 registrations, Gold benefits']];
    var ev = { key: 'connection', title: 'WagyuConX 2027', tagline: 'Global conference · AWA × TWA', when: '2027 · dates to be announced', startsOn: null, endsOn: null,
      where: 'Fort Worth, Texas', description: "The global meeting place for the world's luxury beef industry. Breeders, producers, feedlots, brands, processors, chefs, researchers and international buyers come together to connect, exchange ideas, experience the best of Wagyu and shape what's next.",
      status: 'interest', capacity: null, tba: true, photo: 'assets/wagyuconx-2027.webp', link: 'https://wagyuconx.com',
      options: { admissions: [{ name: 'Delegate registration', price: 0, details: 'Pricing and dates to be announced · Notify me when registration opens' }], addons: [{ name: "Cattleman's Dinner", price: 0, details: 'Ticketing to be announced · notify me' }],
        sponsors: sp.map(function (x) { return { name: x[0], price: x[1], details: x[2] }; }) } };
    var people = [['Sample Rancher One','sample.one@example.com','Example Creek Ranch',['Delegate registration',"Cattleman's Dinner"],'no_charge'],
      ['Sample Rancher Two','sample.two@example.com','Test Hill Wagyu',['Delegate registration','Gold annual partner'],'paid'],
      ['Sample Partner Co','partners@example.com','Example Feed Supply',['Lanyard Partner'],'unpaid'],
      ['Sample Rancher Three','sample.three@example.com','',['Delegate registration'],'no_charge'],
      ['Sample Brand Ltd','brand@example.com','Example Beef Brand',['Delegate registration','Lounge Partner'],'unpaid'],
      ['Sample Rancher Four','sample.four@example.com','Fictional Valley Cattle',['Delegate registration',"Cattleman's Dinner Partner"],'paid']];
    var all = ev.options.admissions.concat(ev.options.addons).map(function (o) { return Object.assign({ group: 'admissions' }, o); }).concat(ev.options.sponsors.map(function (o) { return Object.assign({ group: 'sponsors' }, o); }));
    var regs = people.map(function (p, i) {
      var items = p[3].map(function (n) { var o = all.filter(function (x) { return x.name === n; })[0]; return { name: o.name, group: o.group, price: o.price }; });
      var at = new Date(Date.now() - (i + 1) * 2.7 * 864e5).toISOString();
      return { id: i + 1, ref: 'TWA-TEST' + (i + 1), event: 'connection', name: p[0], email: p[1], ranch: p[2], items: items, total: items.reduce(function (t, x) { return t + x.price; }, 0),
        paymentStatus: p[4], paidAt: p[4] === 'paid' ? at : null, notes: '', isMember: i % 2 === 1, createdAt: at, updatedAt: at };
    });
    return { events: [ev], regs: regs, next: regs.length + 1 };
  }
  function evDb() { if (!db.ev) { db.ev = evSeed(); save(); } return db.ev; }
  function route(method, path, body, url) {
    var m, seg = path.replace(/^\/api\//, '').split('/');
    // ---- public
    if (path === '/api/subscribe') return [200, { ok: true }];
    if (path === '/api/pay/config') return [200, { enabled: false, mode: null }];
    if (seg[0] === 'events' && seg[1]) {
      var E = evDb(), ev0 = E.events.filter(function (x) { return x.key === seg[1]; })[0];
      if (!ev0 || ev0.status === 'draft') return [404, { error: 'Event not found' }];
      if (seg[2] === 'register' && method === 'POST') {
        var opts = ev0.options, pool = [];
        ['admissions', 'addons', 'sponsors'].forEach(function (g) { (opts[g] || []).forEach(function (o) { pool.push(Object.assign({ group: g }, o)); }); });
        var its = (body.items || []).map(function (n) { return pool.filter(function (o) { return o.name === n; })[0]; }).filter(Boolean).map(function (o) { return { name: o.name, group: o.group, price: o.price }; });
        if (!its.length) return [400, { error: 'Please choose at least one option.' }];
        var tot = its.reduce(function (t, x) { return t + x.price; }, 0), ref = 'TWA-TEST' + E.next;
        E.regs.unshift({ id: E.next++, ref: ref, event: ev0.key, name: body.name || '', email: body.email || '', ranch: body.ranch || '', items: its, total: tot, paymentStatus: tot ? 'unpaid' : 'no_charge', paidAt: null, notes: '', isMember: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
        save(); return [200, { ok: true, ref: ref, total: tot, items: its }];
      }
      return [200, ev0];
    }

    if (path === '/api/health') return [200, { server: 'ok', database: 'test mode (sample data)' }];
    if (path === '/api/directory') return [200, db.members.filter(function (x) { return x.listed; }).map(function (x) {
      var live = x.status === 'Active' || x.status === 'Check status', e = { NAME: x.name, COMPANY: x.company, MEMBERSHIP: x.membership, ACTIVE: live };
      if (live) { var city = [x.city, x.state].filter(Boolean).join(', ');
        Object.assign(e, x.contact ? { ADDRESS1: x.address1, ADDRESS2: x.address2, CITY: city, ZIP: x.zip, EMAIL: x.email, PHONE: x.phone } : { ADDRESS1: '', ADDRESS2: '', CITY: city, ZIP: '', EMAIL: '', PHONE: '' }); }
      if (x.status === 'Active' && x.lat != null && x.lng != null) { e.LAT = Math.round(x.lat * 100) / 100; e.LNG = Math.round(x.lng * 100) / 100; }
      return e; })];
    if (path === '/api/benefits') return [200, { partners: db.partners.map(pub) }];
    if (seg[0] === 'logo') return [404, { error: 'No logo' }];
    // ---- staff
    if (seg[0] === 'admin') {
      if (path === '/api/admin/stripe') {
        var hook = location.origin + '/api/stripe/webhook';
        if (method === 'PUT') { if (!/^pk_(test|live)_/.test(body.publishableKey || '')) return [400, { error: 'The publishable key should start with pk_live_ or pk_test_.' }];
          db.stripe = { connected: true, mode: /_live_/.test(body.publishableKey) ? 'live' : 'test', publishableKey: body.publishableKey, secretKey: '…' + String(body.secretKey || 'test').slice(-4), webhookSet: !!body.webhookSecret || !!(db.stripe && db.stripe.webhookSet), account: { id: 'acct_TEST', name: 'Texas Wagyu Association (sample)' }, connectedAt: new Date().toISOString() }; save(); }
        if (method === 'DELETE') { db.stripe = null; save(); }
        return [200, Object.assign({ connected: false, mode: null, publishableKey: '', secretKey: '', webhookSet: false, account: null }, db.stripe || {}, { webhookUrl: hook })];
      }
      if (path === '/api/admin/payments') {
        var now = Date.now(), d = function (n) { return new Date(now - n * 864e5).toISOString(); };
        return [200, { payments: [
          { id: 6, kind: 'event', ref: 'TWA-TEST2', description: 'WagyuConX 2027 · Delegate registration, Gold annual partner', name: 'Sample Rancher Two', email: 'sample.two@example.com', amount: 10000, status: 'paid', mode: 'test', paymentIntent: 'pi_test_sample6', createdAt: d(2), paidAt: d(2) },
          { id: 5, kind: 'membership', ref: 'MEM-preferred', description: 'Preferred membership', name: 'Sample Member A', email: 'member.a@example.com', amount: 150, status: 'paid', mode: 'test', paymentIntent: 'pi_test_sample5', createdAt: d(4), paidAt: d(4) },
          { id: 4, kind: 'membership', ref: 'MEM-lifetime', description: 'Lifetime membership', name: 'Sample Member B', email: 'member.b@example.com', amount: 1500, status: 'pending', mode: 'test', paymentIntent: null, createdAt: d(5), paidAt: null },
          { id: 3, kind: 'partner', ref: 'PARTNER-12', description: 'TWA Industry Partner · 1 year', name: 'Sample Feed Supply', email: 'partner@example.com', amount: 1000, status: 'paid', mode: 'test', paymentIntent: 'pi_test_sample3', createdAt: d(9), paidAt: d(9) },
          { id: 2, kind: 'membership', ref: 'MEM-preferred-plus', description: 'Preferred Plus membership', name: 'Sample Member C', email: 'member.c@example.com', amount: 433, status: 'refunded', mode: 'test', paymentIntent: 'pi_test_sample2', createdAt: d(14), paidAt: d(14) },
          { id: 1, kind: 'event', ref: 'TWA-TEST5', description: 'WagyuConX 2027 · Lounge Partner', name: 'Sample Brand Ltd', email: 'brand@example.com', amount: 6000, status: 'expired', mode: 'test', paymentIntent: null, createdAt: d(20), paidAt: null }] }];
      }
      if (seg[1] === 'events') {
        var E2 = evDb();
        if (!seg[2]) return [200, { events: E2.events.map(function (e) { var rs = E2.regs.filter(function (r) { return r.event === e.key; });
          return Object.assign({}, e, { signups: rs.filter(function (r) { return r.paymentStatus !== 'cancelled'; }).length, paid: rs.filter(function (r) { return r.paymentStatus === 'paid'; }).length,
            unpaid: rs.filter(function (r) { return r.paymentStatus === 'unpaid'; }).length, collected: rs.filter(function (r) { return r.paymentStatus === 'paid'; }).reduce(function (t, r) { return t + r.total; }, 0) }); }) }];
        var e2 = E2.events.filter(function (x) { return x.key === seg[2]; })[0];
        if (!e2) return [404, { error: 'Event not found' }];
        if (!seg[3]) { if (method === 'PUT') { ['title','tagline','status','when','startsOn','endsOn','where','description','link','options'].forEach(function (k) { if (body[k] !== undefined) e2[k] = body[k] || (k === 'startsOn' || k === 'endsOn' ? null : body[k]); });
          e2.tba = !!body.tba; e2.capacity = parseInt(body.capacity, 10) || null; save(); } return [200, e2]; }
        if (seg[3] === 'registrations') {
          if (method === 'PATCH') { var rr = E2.regs.filter(function (r) { return r.id === body.id; })[0]; if (!rr) return [404, { error: 'Sign-up not found' }];
            if (body.paymentStatus) { rr.paymentStatus = body.paymentStatus; rr.paidAt = body.paymentStatus === 'paid' ? (rr.paidAt || new Date().toISOString()) : (body.paymentStatus === 'unpaid' || body.paymentStatus === 'no_charge' ? null : rr.paidAt); }
            if (body.notes != null) rr.notes = body.notes; save(); return [200, rr]; }
          return [200, { registrations: E2.regs.filter(function (r) { return r.event === e2.key; }) }];
        }
      }
      if (path === '/api/admin/me') return db.staffOut ? [401, { error: 'Not signed in' }] : [200, db.staff[0]];
      if (path === '/api/admin/logout') { db.staffOut = true; save(); return [200, { ok: true }]; }
      if (path === '/api/admin/login') { db.staffOut = false; save(); return [200, { ok: true }]; }
      if (path === '/api/admin/setup') return method === 'GET' ? [200, { needsSetup: false }] : [200, { ok: true }];
      if (path === '/api/admin/login' || path === '/api/admin/logout' || path === '/api/admin/password') return [200, { ok: true }];
      if (path === '/api/admin/members') return [200, db.members.map(adminM)];
      if (seg[1] === 'members' && seg[2] && method === 'PATCH') { m = db.members.filter(function (x) { return String(x.id) === seg[2]; })[0];
        if (!m) return [404, { error: 'Member not found' }]; if (body.status) m.status = body.status; save(); return [200, adminM(m)]; }
      if (path === '/api/admin/subscribers') {
        var SK = 'twa-test-subs-v1', subs = null;
        try { subs = JSON.parse(localStorage.getItem(SK) || 'null'); } catch (e) {}
        if (!subs) {
          var fn = ['Avery','Blake','Casey','Dana','Emery','Finley','Gray','Harper','Jordan','Kendall','Logan','Morgan','Parker','Quinn','Reese','Riley','Sawyer','Taylor'];
          var ln = ['Hale','Brooks','Carter','Dalton','Ellis','Foster','Garrett','Hayes','Irwin','Jensen','Keller','Lawson','Mercer','Nolan'];
          var src = ['Embed Form','Embed Form','Embed Form','List Import from Copy/Pasted File','API','Admin Add','Hosted Signup Form'];
          var cc = [['US','TX'],['US','TX'],['US','TX'],['US','OK'],['US','CA'],['AU','QLD'],['CA','AB'],['BR','MG'],['ZA','GP'],['US','VA']];
          var reasons = ['', '', 'Marked as spam', 'Unsubscribed', 'Said they never signed up'];
          var camps = ['TWA- Monthly Newsletter: September 2026', 'TWA- Monthly Newsletter: June 2026', 'Wagyu Sale & Networking Reception announcement'];
          subs = [];
          for (var i = 0; i < 64; i++) {
            var st = i % 8 === 6 ? 'unsubscribed' : (i % 8 === 7 ? 'cleaned' : 'subscribed'), named = i % 3 !== 2, c = cc[i % cc.length];
            var d = new Date(Date.UTC(2021 + (i % 6), (i * 5) % 12, 1 + (i * 7) % 27));
            subs.push({ id: i + 1, email: (named ? (fn[i % fn.length] + '.' + ln[i % ln.length]) : 'rancher' + (100 + i)).toLowerCase() + '@example.com',
              first_name: named ? fn[i % fn.length] : '', last_name: named ? ln[i % ln.length] : '', status: st,
              rating: st === 'cleaned' ? 1 : 1 + (i * 3) % 5, source: src[i % src.length], country: c[0], region: c[1], tags: i % 13 === 0 ? '2025' : '',
              is_member: i % 9 === 0, opted_in_at: d.toISOString(), status_changed_at: st === 'subscribed' ? null : new Date(d.getTime() + 2e10).toISOString(),
              reason: st === 'unsubscribed' ? reasons[i % reasons.length] : '', campaign: st === 'subscribed' ? '' : camps[i % camps.length], imported_at: new Date().toISOString() });
          }
        }
        if (method === 'POST') {
          var counts = { subscribed: 0, unsubscribed: 0, cleaned: 0, skipped: 0 }, byEmail = {};
          subs.forEach(function (x) { byEmail[x.email] = x; });
          (body.rows || []).forEach(function (r) { var e = String(r.email || '').trim().toLowerCase();
            if (!/^\S+@\S+\.\S+$/.test(e) || !counts.hasOwnProperty(r.status)) { counts.skipped++; return; }
            byEmail[e] = Object.assign({ id: e }, r, { email: e, imported_at: new Date().toISOString() }); counts[r.status]++; });
          subs = Object.keys(byEmail).map(function (k) { return byEmail[k]; });
          try { localStorage.setItem(SK, JSON.stringify(subs)); } catch (e) {}
          return [200, { ok: true, counts: counts }];
        }
        return [200, { subscribers: subs, importedAt: subs.length ? subs[0].imported_at : null }];
      }
      if (path === '/api/admin/staff' && method === 'GET') return [200, { me: 1, staff: db.staff.map(function (s) { return Object.assign({}, s, { isMe: s.id === 1 }); }),
        invites: db.invites }];
      if (path === '/api/admin/staff' && method === 'POST') { var inv = { id: db.nextInvite++, email: body.email || 'new@example.com', name: body.name || '', invited_by: 'Test Admin',
          expires_at: new Date(Date.now() + 7 * 864e5).toISOString(), created_at: new Date().toISOString() };
        db.invites.push(inv); save(); return [200, { ok: true, token: 'test-staff-invite-' + inv.id + '-sampletoken', email: inv.email, name: inv.name }]; }
      if (seg[1] === 'staff' && seg[2] === 'invites' && method === 'DELETE') { db.invites = db.invites.filter(function (i) { return String(i.id) !== seg[3]; }); save(); return [200, { ok: true }]; }
      if (seg[1] === 'staff' && seg[2] && method === 'DELETE') { if (seg[2] === '1') return [400, { error: 'You cannot remove your own account.' }];
        db.staff = db.staff.filter(function (s) { return String(s.id) !== seg[2]; }); save(); return [200, { ok: true }]; }
      if (path === '/api/admin/invite') { if (method === 'GET') return [200, { email: 'new.staff@example.com', name: 'New Staff' }];
        db.staff.push({ id: db.nextStaff++, name: body.name || 'New Staff', email: 'new.staff@example.com', created_at: new Date().toISOString() }); save(); return [200, { ok: true }]; }
      if (path === '/api/admin/partners') return [200, { partners: db.partners }];
      if (seg[1] === 'partners' && seg[2]) { var p = db.partners.filter(function (x) { return x.id === seg[2]; })[0]; if (!p) return [404, { error: 'Partner not found' }];
        if (body.logoStatus) p.logoStatus = body.logoStatus; save(); return [200, { partner: p }]; }
      if (seg[1] === 'offerings' && seg[2]) { var found = null; db.partners.forEach(function (x) { x.offerings.forEach(function (o) { if (o.id === seg[2]) found = o; }); });
        if (!found) return [404, { error: 'Offering not found' }];
        if (body.status !== undefined) found.status = body.status; if (body.inCheckout !== undefined) found.inCheckout = !!body.inCheckout; if (body.order !== undefined) found.order = Number(body.order) || 0;
        save(); return [200, { ok: true }]; }
    }
    // ---- members
    if (path === '/api/member/me') return db.memberOut ? [401, { error: 'Not signed in' }] : [200, prof(me())];
    if (path === '/api/member/logout') { db.memberOut = true; save(); return [200, { ok: true }]; }
    if (path === '/api/member/login') { db.memberOut = false; save(); return [200, { ok: true }]; }
    if (path === '/api/dm' && method === 'GET') return [200, { threads: [], unread: 0 }];
    if (path.indexOf('/api/dm') === 0) return method === 'GET' ? [200, { people: [] }] : [400, { error: 'Messages aren\'t available in test mode.' }];
    if (path === '/api/admin/badges') return [200, method === 'GET' ? { partners: 0, members: 0, billing: 0, events: 0, 'email-list': 0, messages: 0 } : { ok: true }];
    if (path === '/api/me/roles') return [200, { admin: true, member: true, memberAccount: true, adminAccount: true }];
    if (path === '/api/admin/member-view') { db.memberOut = false; save(); return [200, { ok: true }]; }
    if (path === '/api/member/join') { db.memberOut = false; save(); return [200, { ok: true, setup: 'demo-setup', paymentsLive: false }]; }
    if (path === '/api/member/join/password') { me().hasPassword = true; db.memberOut = false; save(); return [200, { ok: true }]; }
    if (path === '/api/member/login' || path === '/api/member/logout' || path === '/api/member/password') { if (path === '/api/member/password') { me().hasPassword = true; save(); } return [200, { ok: true }]; }
    if (path === '/api/member/invite') { var t = url.searchParams.get('t') || ''; m = db.members.filter(function (x) { return x.inviteToken === t; })[0] || me(); return [200, prof(m)]; }
    if (path === '/api/member/activate') { m = db.members.filter(function (x) { return x.inviteToken === body.t; })[0] || me();
      ['name', 'company', 'address1', 'address2', 'city', 'state', 'zip', 'email', 'phone'].forEach(function (k) { if (body[k] !== undefined) m[k] = String(body[k]); });
      m.listed = body.listed !== false; m.contact = m.listed && body.contact !== false; m.statusAnswer = body.statusAnswer || ''; m.activatedAt = m.activatedAt || new Date().toISOString();
      if (body.password) m.hasPassword = true; db.me = m.id; db.memberOut = false; save(); return [200, prof(m)]; }
    if (seg[0] === 'partner') {
      var mm = me(), mp = mine();
      if (path === '/api/partner/stripe') { if (method === 'DELETE') { db.pstripe = null; save(); } return [200, Object.assign({ available: false, partner: !!mp, mode: null, connected: false, account: null }, db.pstripe || {})]; }
      if (path === '/api/partner/mine' && method === 'GET') return [200, { member: { id: mm.id, name: mm.name, company: mm.company, email: mm.email }, partner: mp }];
      if (path === '/api/partner/optin') { if (!mp) { mp = { id: 'partner-test-' + Date.now(), memberId: mm.id, company: mm.company, logo: '', logoStatus: '', website: '', category: '', ein: '',
          contactName: mm.name, email: mm.email, phone: '', description: '', paidAt: new Date().toISOString(), paidUntil: new Date(Date.now() + 365 * 864e5).toISOString(),
          createdAt: new Date().toISOString(), offerings: [] }; db.partners.push(mp); save(); } return [200, { partner: mp }]; }
      if (path === '/api/partner/renew') { if (mp) { var base = Math.max(Date.parse(mp.paidUntil) || 0, Date.now()); mp.paidUntil = new Date(base + 365 * 864e5).toISOString(); save(); } return [200, { partner: mp }]; }
      if (path === '/api/partner/mine' && method === 'PUT') { if (!mp) return [404, { error: 'Become an Industry Partner first.' }];
        ['company', 'ein', 'website', 'category', 'contactName', 'email', 'phone', 'description'].forEach(function (k) { if (body[k] !== undefined) mp[k] = String(body[k]); });
        if (typeof body.logo === 'string' && body.logo.indexOf('data:image/') === 0) { mp.logo = body.logo; mp.logoStatus = 'pending'; } else if (body.logo === '') { mp.logo = ''; mp.logoStatus = ''; }
        if (Array.isArray(body.offerings)) mp.offerings = body.offerings.map(function (o, i) { var cur = mp.offerings.filter(function (x) { return x.id === o.id; })[0];
          var st = o.status === 'pending' ? 'pending' : 'draft'; if (cur && cur.status === 'approved' && JSON.stringify([cur.title, cur.discountValue, cur.description]) === JSON.stringify([o.title, o.discountValue, o.description])) st = 'approved';
          return Object.assign({}, o, { id: o.id || 'offer-' + Date.now() + i, status: st, inCheckout: cur ? cur.inCheckout : false, order: cur ? cur.order : i + 1 }); });
        save(); return [200, { partner: mp }]; }
    }
    return [404, { error: 'Not available in test mode' }];
  }

  var realFetch = window.fetch ? window.fetch.bind(window) : null;
  window.fetch = function (input, init) {
    var u;
    try { u = new URL(typeof input === 'string' ? input : input.url, location.href); } catch (e) { return realFetch(input, init); }
    if (u.origin !== location.origin || u.pathname.indexOf('/api/') !== 0) return realFetch(input, init);
    var method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase(), body = {};
    try { if (init && typeof init.body === 'string') body = JSON.parse(init.body); } catch (e) {}
    var r = route(method, u.pathname.replace(/\/+$/, ''), body, u);
    return new Promise(function (res) { setTimeout(function () {
      res(new Response(JSON.stringify(r[1]), { status: r[0], headers: { 'content-type': 'application/json' } })); }, 120); });
  };

  // Small banner so it's always clear this is test mode
  function banner() {
    if (document.getElementById('twa-test-bar')) return;
    var b = document.createElement('div'); b.id = 'twa-test-bar';
    b.innerHTML = '<b>TEST MODE</b><span>Sample data · no logins · nothing is saved or charged</span><a href="/test.html">All test links</a><a href="?test=reset">Reset data</a>';
    var st = document.createElement('style');
    st.textContent = '#twa-test-bar{position:fixed;left:12px;bottom:12px;z-index:2147483000;display:flex;align-items:center;gap:10px;flex-wrap:wrap;max-width:calc(100vw - 24px);padding:8px 12px;border-radius:10px;background:#2e2e2e;color:#fff;font:600 12px "DM Sans",Arial,sans-serif;box-shadow:0 8px 20px rgba(0,0,0,.3)}#twa-test-bar b{padding:2px 7px;border-radius:5px;background:#f2c66d;color:#2e2e2e;letter-spacing:.08em}#twa-test-bar span{opacity:.8;font-weight:500}#twa-test-bar a{color:#9fe0bf;text-decoration:underline}@media(max-width:600px){#twa-test-bar span{display:none}}';
    document.head.appendChild(st); document.body.appendChild(b);
  }
  if (document.body) banner(); else document.addEventListener('DOMContentLoaded', banner);
})();
