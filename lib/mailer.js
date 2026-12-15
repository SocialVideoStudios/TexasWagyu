// Sending email (password resets for now). Staff connect an email service in Admin → Settings → Email.
// The API key is encrypted the same way as the Stripe keys and is never sent back to the browser.
import { getSetting, unseal } from './stripe.js';

export const PROVIDERS = {
  resend: { name: 'Resend', keyHint: 're_…', url: 'https://api.resend.com/emails' },
  postmark: { name: 'Postmark', keyHint: 'Server API token', url: 'https://api.postmarkapp.com/email' },
  sendgrid: { name: 'SendGrid', keyHint: 'SG.…', url: 'https://api.sendgrid.com/v3/mail/send' },
  mandrill: { name: 'Mailchimp Transactional', keyHint: 'Mandrill API key', url: 'https://mandrillapp.com/api/1.0/messages/send' },
};

// For local testing only: send every request to a mock server instead.
function target(url) {
  const base = process.env.MAIL_API_BASE;
  if (!base) return url;
  const u = new URL(url);
  return base.replace(/\/$/, '') + '/' + u.hostname + u.pathname;
}

// Returns { provider, key, from, fromName, replyTo } or null when email isn't connected (or the key can't be read).
export async function mailConfig() {
  const v = await getSetting('email');
  if (!v || !v.key || !PROVIDERS[v.provider]) return null;
  let key = '';
  try { key = unseal(v.key); } catch (e) { return null; }
  if (!key || !v.from) return null;
  return { provider: v.provider, key, from: v.from, fromName: v.fromName || 'Texas Wagyu Association', replyTo: v.replyTo || '' };
}

// Sends one email. Throws an Error with a readable message if the service refuses it.
export async function sendMail({ to, subject, html, text }, cfg) {
  cfg = cfg || (await mailConfig());
  if (!cfg) throw new Error('Email isn\'t connected.');
  const p = cfg.provider, fromLine = cfg.fromName ? `${cfg.fromName.replace(/[<>"]/g, '')} <${cfg.from}>` : cfg.from;
  let headers = { 'content-type': 'application/json', accept: 'application/json' }, body;
  if (p === 'resend') {
    headers.authorization = 'Bearer ' + cfg.key;
    body = { from: fromLine, to: [to], subject, html, text };
    if (cfg.replyTo) body.reply_to = cfg.replyTo;
  } else if (p === 'postmark') {
    headers['x-postmark-server-token'] = cfg.key;
    body = { From: fromLine, To: to, Subject: subject, HtmlBody: html, TextBody: text, MessageStream: 'outbound' };
    if (cfg.replyTo) body.ReplyTo = cfg.replyTo;
  } else if (p === 'sendgrid') {
    headers.authorization = 'Bearer ' + cfg.key;
    body = { personalizations: [{ to: [{ email: to }] }], from: { email: cfg.from, name: cfg.fromName || undefined }, subject, content: [{ type: 'text/plain', value: text }, { type: 'text/html', value: html }] };
    if (cfg.replyTo) body.reply_to = { email: cfg.replyTo };
  } else if (p === 'mandrill') {
    body = { key: cfg.key, message: { from_email: cfg.from, from_name: cfg.fromName || undefined, to: [{ email: to, type: 'to' }], subject, html, text } };
    if (cfg.replyTo) body.message.headers = { 'Reply-To': cfg.replyTo };
  } else throw new Error('Unknown email service.');

  let r;
  try {
    r = await fetch(target(PROVIDERS[p].url), { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });
  } catch (e) { throw new Error('Couldn\'t reach ' + PROVIDERS[p].name + '. Try again in a minute.'); }
  const raw = await r.text();
  let d = null; try { d = JSON.parse(raw); } catch (e) {}
  if (!r.ok) {
    const msg = d && (d.message || d.Message || (d.errors && d.errors[0] && (d.errors[0].message || d.errors[0])) || d.error);
    throw new Error(PROVIDERS[p].name + ' refused the email' + (msg ? ': ' + String(msg).slice(0, 200) : ' (status ' + r.status + ').'));
  }
  if (p === 'mandrill' && Array.isArray(d) && d[0] && /rejected|invalid/.test(d[0].status)) {
    throw new Error('Mailchimp Transactional refused the email (' + (d[0].reject_reason || d[0].status) + ').');
  }
  return true;
}

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// A simple branded email. links: [{ label, url, note }]
export function layout({ heading, intro, links, outro }) {
  const btns = (links || []).map((l) => `<tr><td style="padding:6px 0 14px">${l.note ? `<div style="font:600 13px Arial,sans-serif;color:#5b6670;margin:0 0 8px">${esc(l.note)}</div>` : ''}<a href="${esc(l.url)}" style="display:inline-block;background:#af102c;color:#ffffff;text-decoration:none;font:700 14px Arial,sans-serif;padding:13px 22px;border-radius:8px">${esc(l.label)}</a></td></tr>`).join('');
  const html = `<!doctype html><html><body style="margin:0;background:#f4f1e9;padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:#fffdf8;border:1px solid #e2ded5;border-radius:14px;overflow:hidden">
<tr><td style="background:#09225a;padding:18px 26px;font:700 17px Georgia,serif;color:#ffffff">Texas Wagyu Association</td></tr>
<tr><td style="height:4px;background:#af102c;line-height:4px;font-size:0">&nbsp;</td></tr>
<tr><td style="padding:26px 26px 8px"><h1 style="margin:0 0 12px;font:400 26px/1.2 Georgia,serif;color:#09225a">${esc(heading)}</h1>
<p style="margin:0 0 18px;font:15px/1.55 Arial,sans-serif;color:#253846">${esc(intro)}</p>
<table role="presentation" cellpadding="0" cellspacing="0">${btns}</table>
<p style="margin:6px 0 22px;font:13px/1.55 Arial,sans-serif;color:#66727a">${esc(outro)}</p></td></tr>
<tr><td style="padding:14px 26px 20px;border-top:1px solid #ece7dc;font:12px/1.5 Arial,sans-serif;color:#7b8585">Texas Wagyu Association · info@texaswagyuassociation.org · (817) 200-8555</td></tr>
</table></td></tr></table></body></html>`;
  const txt = [heading, '', intro, '', ...(links || []).map((l) => (l.note ? l.note + '\n' : '') + l.label + ': ' + l.url + '\n'), outro, '', 'Texas Wagyu Association · info@texaswagyuassociation.org · (817) 200-8555'].join('\n');
  return { html, text: txt };
}
