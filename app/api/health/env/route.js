// TEMPORARY diagnostic: lists only the NAMES (never values) of settings Champion
// provides that look email- or Champion-related. Remove after checking.
export const dynamic = 'force-dynamic';
export async function GET() {
  const names = Object.keys(process.env)
    .filter((k) => /MAIL|SMTP|POSTMARK|SENDGRID|RESEND|EMAIL|CHAMPION|^CC_|API_KEY|TOKEN|SECRET|STUDIO/i.test(k))
    .filter((k) => !/^npm_|^NEXT_RUNTIME$/i.test(k))
    .sort();
  return Response.json({ names, totalSettings: Object.keys(process.env).length }, { headers: { 'cache-control': 'no-store' } });
}
