// Australian Wagyu Association (AuWA) applications taken with the joint TWA + AuWA membership (Preferred Plus).
// Stored as settings rows "awaapp:<id>" (the live DB user can't add tables). Settings row "awa_cfg" holds
// { to } = the AuWA address that receives each application by email.
// Life of an application: submitted (form sent, nothing paid) → awa_paid (AuWA's share paid; AuWA is emailed)
// → complete (TWA's part paid too).
import { randomBytes } from 'node:crypto';
import { q } from './db.js';

export const AWA_DEFAULT_TO = 'office@wagyu.org.au';

export const AWA_TEXT = {
  desire: 'I / We desire to be admitted as a member of the Australian Wagyu Association (AWA). In support of this application the particulars provided are certified to be true and correct.',
  board: 'I acknowledge that the Board of Directors may in its absolute discretion admit or reject this application for membership.',
  privacy: 'I acknowledge that the AWA collects my personal information to contact me, send me important information, maintain its herd database and help promote my Wagyu business, and that the AWA may disclose this information to members and the public through its website, public directories and other means.',
  constitution: 'I agree to abide by the AWA Constitution and AWA By-Laws as are in force from time to time.',
  memberId: 'Your Member ID is 3 letters or numbers. It identifies your membership and your animals (for example on freeze brands) and becomes part of your animal identifiers once animals are registered. The digits 0 and 1 can\u2019t be used. Your Member ID cannot be changed once your membership has been created.',
  herdPrefix: 'Your Herd Prefix is the name or code the AWA records to identify your herd: 2 to 20 letters or numbers, spaces allowed between words, and it must be unique. Your Herd Prefix cannot be changed once your membership has been created.',
  gst: 'All fees are exclusive of GST, and where GST is applicable it will be applied at 10% and stated separately on invoices.',
  year: 'The AWA Membership year is the financial year from 1 July to 30 June. Membership renewal subscriptions are invoiced on 1 July each year (refer AWA Fee Schedule on our website).',
};

const clip = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const emailOk = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

function addr(a) {
  a = a || {};
  return { line1: clip(a.line1, 160), line2: clip(a.line2, 160), city: clip(a.city, 80), state: clip(a.state, 80), zip: clip(a.zip, 20), country: clip(a.country, 60) || 'United States' };
}
const addrOk = (a) => a.line1 && a.city && a.state && a.zip && a.country;
export const addrText = (a) => a ? [a.line1, a.line2, [a.city, a.state, a.zip].filter(Boolean).join(' '), a.country].filter(Boolean).join(', ') : '';

// Checks the form. Returns { app } or { error, field }.
export function cleanApplication(b) {
  b = b || {};
  const a = {
    firstName: clip(b.firstName, 60), lastName: clip(b.lastName, 60), company: clip(b.company, 160),
    address: addr(b.address), postalSame: b.postalSame !== false, postal: null,
    phone: clip(b.phone, 40), email: clip(b.email, 200).toLowerCase(),
    accountsSame: b.accountsSame !== false, accountsEmail: '',
    memberId: [clip(b.memberId1, 3).toUpperCase(), clip(b.memberId2, 3).toUpperCase()],
    herdPrefix: [clip(b.herdPrefix1, 20), clip(b.herdPrefix2, 20)],
    agree: { board: !!b.agreeBoard, privacy: !!b.agreePrivacy, constitution: !!b.agreeConstitution },
    signature: clip(b.signature, 120),
  };
  if (!a.firstName) return { error: 'Please enter the first name of the person applying (one person only).', field: 'aw-first' };
  if (!a.lastName) return { error: 'Please enter the last name.', field: 'aw-last' };
  if (/&|\band\b/i.test(a.firstName + ' ' + a.lastName)) return { error: 'The AuWA membership is in one person\u2019s name. Enter just one person (for example Jim Doe, not Jim & Anne Doe).', field: 'aw-first' };
  if (!a.company) return { error: 'Please enter the company or membership name.', field: 'aw-company' };
  if (!addrOk(a.address)) return { error: 'Please complete the address (street, city, state, ZIP and country).', field: 'aw-a1' };
  if (!a.postalSame) { a.postal = addr(b.postal); if (!addrOk(a.postal)) return { error: 'Please complete the postal address, or tick that it\u2019s the same as the address above.', field: 'aw-p1' }; }
  if (a.phone.replace(/\D/g, '').length < 7) return { error: 'Please enter a contact number.', field: 'aw-phone' };
  if (!emailOk(a.email)) return { error: 'Please enter a valid email address.', field: 'aw-email' };
  if (!a.accountsSame) { a.accountsEmail = clip(b.accountsEmail, 200).toLowerCase(); if (!emailOk(a.accountsEmail)) return { error: 'Please enter the accounts email, or tick that it\u2019s the same.', field: 'aw-acct' }; }
  else a.accountsEmail = a.email;
  for (let i = 0; i < 2; i++) {
    if (!/^[A-Z2-9]{3}$/.test(a.memberId[i])) return { error: 'Member ID ' + (i ? 'second' : 'first') + ' choice: exactly 3 letters or numbers, and no 0 or 1.', field: 'aw-mid' + (i + 1) };
  }
  if (a.memberId[0] === a.memberId[1]) return { error: 'Please give two different Member ID choices.', field: 'aw-mid2' };
  for (let i = 0; i < 2; i++) {
    if (!/^[A-Za-z0-9]+( [A-Za-z0-9]+)*$/.test(a.herdPrefix[i]) || a.herdPrefix[i].length < 2) return { error: 'Herd Prefix ' + (i ? 'second' : 'first') + ' choice: 2 to 20 letters or numbers (spaces between words are fine).', field: 'aw-hp' + (i + 1) };
  }
  if (a.herdPrefix[0].toLowerCase() === a.herdPrefix[1].toLowerCase()) return { error: 'Please give two different Herd Prefix choices.', field: 'aw-hp2' };
  if (!a.agree.board || !a.agree.privacy || !a.agree.constitution) return { error: 'Please tick all three AuWA agreements.', field: 'aw-ag1' };
  if (a.signature.length < 3) return { error: 'Please sign by typing your full name.', field: 'aw-sign' };
  return { app: a };
}

export async function saveApplication(app, extra) {
  const id = Date.now().toString(36) + '-' + randomBytes(5).toString('hex');
  const v = Object.assign({ id, status: 'submitted', submittedAt: new Date().toISOString(), text: AWA_TEXT }, extra || {}, app);
  await q(`INSERT INTO settings (key, value, updated_at) VALUES ($1, $2, now())`, ['awaapp:' + id, JSON.stringify(v)]);
  return v;
}
export async function getApplication(id) {
  if (!/^[\w-]{6,40}$/.test(String(id || ''))) return null;
  const r = (await q(`SELECT value FROM settings WHERE key = $1`, ['awaapp:' + id]))[0];
  return r ? r.value : null;
}
export async function patchApplication(id, patch) {
  await q(`UPDATE settings SET value = value || $2::jsonb, updated_at = now() WHERE key = $1`, ['awaapp:' + id, JSON.stringify(patch)]);
}
export async function awaConfig() {
  const r = (await q(`SELECT value FROM settings WHERE key = 'awa_cfg'`))[0];
  return Object.assign({ to: AWA_DEFAULT_TO }, r ? r.value : {});
}

const e = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function applicationRows(a) {
  return [
    ['Membership', 'Joint TWA + AWA membership (' + (a.package || 'Preferred Plus') + ') \u2014 membership type not required'],
    ['Name (primary contact)', a.firstName + ' ' + a.lastName],
    ['Company / membership name', a.company],
    ['Address', addrText(a.address)],
    ['Postal address', a.postalSame ? 'Same as address' : addrText(a.postal)],
    ['Contact number', a.phone],
    ['Email', a.email],
    ['Accounts email', a.accountsSame ? a.email + ' (same)' : a.accountsEmail],
    ['Member ID \u2014 1st choice', a.memberId && a.memberId[0]],
    ['Member ID \u2014 2nd choice', a.memberId && a.memberId[1]],
    ['Herd Prefix \u2014 1st choice', a.herdPrefix && a.herdPrefix[0]],
    ['Herd Prefix \u2014 2nd choice', a.herdPrefix && a.herdPrefix[1]],
    ['Agreed: Board may admit or reject', a.agree && a.agree.board ? 'Yes' : 'No'],
    ['Agreed: use of information (privacy)', a.agree && a.agree.privacy ? 'Yes' : 'No'],
    ['Agreed: AWA Constitution and By-Laws', a.agree && a.agree.constitution ? 'Yes' : 'No'],
    ['Signed (typed name)', a.signature + ' \u00b7 ' + new Date(a.submittedAt).toUTCString()],
    ['AWA share paid', a.awaPaidAt ? '$' + Number(a.awaAmount || 0).toFixed(2) + ' USD on ' + new Date(a.awaPaidAt).toUTCString() + ' (Stripe, paid to AWA directly)' : 'Not yet'],
  ];
}

// Emails the application to AuWA. Records emailedAt / emailError on the application. Never throws.
export async function emailApplication(id) {
  const a = await getApplication(id);
  if (!a) return { ok: false, error: 'Application not found.' };
  const cfg = await awaConfig();
  const rows = applicationRows(a);
  const subject = 'New joint TWA + AWA member application: ' + a.firstName + ' ' + a.lastName + (a.company ? ' (' + a.company + ')' : '');
  const html = '<div style="font-family:Arial,sans-serif;color:#1d2a35"><h2 style="color:#09225a">New AWA application through the Texas Wagyu Association</h2>' +
    '<p>This applicant chose the joint TWA + AWA membership on the TWA website and paid the AWA share to your Stripe account.</p>' +
    '<table cellpadding="6" style="border-collapse:collapse;font-size:14px">' + rows.map(([k, v]) => '<tr><td style="border-bottom:1px solid #eee;color:#5b6a72;vertical-align:top">' + e(k) + '</td><td style="border-bottom:1px solid #eee"><b>' + e(v) + '</b></td></tr>').join('') + '</table>' +
    '<h3 style="color:#09225a">Statements the applicant agreed to</h3><ul style="font-size:13px">' + ['desire', 'board', 'privacy', 'constitution', 'memberId', 'herdPrefix', 'gst', 'year'].map((k) => '<li>' + e((a.text || AWA_TEXT)[k]) + '</li>').join('') + '</ul>' +
    '<p style="font-size:12px;color:#5b6a72">Application ' + e(a.id) + ' \u00b7 also recorded in the TWA dashboard under AuWA.</p></div>';
  const text = rows.map(([k, v]) => k + ': ' + v).join('\n') + '\n\nApplication ' + a.id;
  try {
    const { sendMail, mailConfig } = await import('./mailer.js');
    const mc = await mailConfig();
    if (!mc) throw new Error('Email isn\u2019t connected yet (Admin \u2192 Settings \u2192 Email).');
    await sendMail({ to: cfg.to, subject, html, text }, mc);
    await patchApplication(id, { emailedAt: new Date().toISOString(), emailedTo: cfg.to, emailError: null });
    return { ok: true, to: cfg.to };
  } catch (err) {
    await patchApplication(id, { emailError: String(err.message || err).slice(0, 300), emailTriedAt: new Date().toISOString() });
    return { ok: false, error: err.message };
  }
}

// Called by markPaid. Joint step 1 paid → mark the application and email AuWA. TWA part paid → complete.
export async function onJointPaid(p) {
  const id = p.meta && p.meta.awaApp;
  if (!id) return;
  await patchApplication(id, { status: 'awa_paid', awaPaidAt: new Date().toISOString(), awaAmount: (p.amount_cents || 0) / 100, awaPaymentId: p.id });
  await emailApplication(id);
}
export async function onTwaPartPaid(p) {
  if (!(p.meta && p.meta.jointPaid)) return;
  const jp = (await q(`SELECT meta FROM payments WHERE id = $1`, [p.meta.jointPaid]))[0];
  const id = jp && jp.meta && jp.meta.awaApp;
  if (id) await patchApplication(id, { status: 'complete', twaPaidAt: new Date().toISOString(), twaAmount: (p.amount_cents || 0) / 100, twaPaymentId: p.id });
}
