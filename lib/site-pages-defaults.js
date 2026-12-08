// Default text for Support, Privacy Policy and Terms of Service (no imports, so the page builder can read it).
const EMAIL = 'info@texaswagyuassociation.org';
const PHONE = '(817) 200-8555';

export const SITE_PAGES = {
  support: {
    file: 'support.html', label: 'Customer support',
    title: 'Customer Support',
    intro: 'Help with your membership, payments, events and the member dashboard.',
    body: `## Contact the TWA office

The fastest way to reach us is by phone or email. We usually reply within one to two business days.

- **Phone:** [${PHONE}](tel:+18172008555)
- **Email:** [${EMAIL}](mailto:${EMAIL})
- **Signed-in members:** use **Messages** in your member dashboard to write to the TWA office.

## Membership

### Joining or renewing

Join or renew online from any **Join TWA** button on this site, or call the office and we can sign you up over the phone. Your membership becomes active as soon as your payment goes through.

### Signing in

Members sign in at [Member login](/member-login.html) with the email address on their membership. If you joined by phone or haven't set up your login yet, ask the office to send you your sign-in link.

### Updating your details

Signed-in members can update their contact details, ranch profile, photo and directory choices under **Profile & ranch contacts** in the member dashboard. You can also call or email the office and we'll update them for you.

## Payments and receipts

Card payments are processed securely by Stripe, and Stripe emails a receipt to the address used at checkout. Your past purchases are listed under **Purchases** in your member dashboard.

If you were charged by mistake, were charged twice, or need a refund, contact the office with the date and amount and we'll look into it.

## Events

Event sign-ups, including WagyuConX, show under **My events** in your member dashboard. Some events are run with partner organizations, and payment for those may go directly to the partner; the receipt shows who you paid. For changes or cancellations, contact the office.

## Industry Partners

Businesses that want to become TWA Industry Partners, or partners who need help with their listing, offers or Stripe account, can contact the office or use **Messages** in the member dashboard.

## Report a problem with the website

If something on the site isn't working, email us at [${EMAIL}](mailto:${EMAIL}) with the page you were on and what happened. A screenshot helps.`,
  },

  privacy: {
    file: 'privacy-policy.html', label: 'Privacy policy',
    title: 'Privacy Policy',
    intro: 'What information the Texas Wagyu Association collects, how we use and share it, and how we keep it safe.',
    body: `**Effective December 7, 2026**

The Texas Wagyu Association ("TWA", "we", "us") runs this website for its members, Industry Partners and the public. This policy explains the information we collect, how we use it, who we share it with and how, and how we protect it.

## Information we collect

### Information you give us

- **Membership details:** your name, ranch or organization, email address, phone number, mailing address and membership type.
- **Member profile (optional):** a profile photo, website, a short description of your operation, and additional ranch contacts.
- **Sign-in details:** your email address and the password you choose. We store passwords only in a scrambled (hashed) form that can't be read back, even by TWA staff.
- **Event sign-ups:** the name, email, organization and options you choose when you register for an event such as WagyuConX.
- **Industry Partner details:** business name, contact details, logo, offer descriptions and how members redeem your offers.
- **Messages:** messages you send through the member dashboard to the TWA office or to other members.

### Payment information

Card payments are handled by our payment processor, Stripe. Your card number goes directly to Stripe and is never seen or stored by TWA. We receive a record of each payment, such as the amount, date, what it was for and whether it succeeded.

### Information collected automatically

- **Cookies:** we use a cookie to keep you signed in. We don't use advertising or tracking cookies.
- **Saved preferences:** your browser may remember simple settings, such as whether the member map is shown.
- **Server logs:** like most websites, our hosting provider records basic technical information such as IP addresses and the pages requested, which we use for security and troubleshooting.

## How we use your information

- To run your membership: sign-ups, renewals, dues, receipts and member records.
- To communicate with you by email about your membership, billing, events, newsletters and association news.
- To publish the member directory and member map, as described below.
- To process event registrations and payments.
- To let members and the TWA office message each other.
- To operate the Industry Partner program and show partner offers to members.
- To keep the site secure, prevent fraud and fix problems.

We do not sell your personal information.

## Who we share it with

### The public member directory and map

Active members are listed in the public [member directory](/member-directory.html) and map with their name, ranch or organization, city and state. Your email, phone number and address are shown only if you choose to show them, and your photo, website and description only if you turn on your directory profile. You can change these choices in your member dashboard, or ask the office to remove your listing.

### Service providers

- **Stripe** processes card payments and payouts. Stripe's use of your information is covered by the [Stripe Privacy Policy](https://stripe.com/privacy).
- **Our website hosting and database providers** store and serve the site and its data on our behalf.

### Partner organizations

- **Australian Wagyu Association (AuWA):** if you choose Preferred Plus membership, we share your name and contact details with AuWA so they can set up your AuWA membership, and part of your payment is sent to them.
- **Event partners:** when an event is run with a partner organization, your registration details are shared with that organization, and your payment may go directly to them through Stripe.
- **Industry Partners:** if you redeem a partner offer, the partner receives the details you give them to redeem it.

### Legal reasons

We may disclose information if required by law, or to protect the rights, safety and property of TWA, our members or others.

### How we share it

Information is shared through the services' secure systems (for example, Stripe's payment system), by secure email, or through the public directory pages described above.

## How we protect your information

- The whole site uses encrypted HTTPS connections.
- Passwords are stored only in hashed form.
- Payment card details are handled by Stripe and never stored by TWA.
- Payment account keys are stored encrypted.
- Only signed-in TWA staff can see member records in the admin dashboard.

No system is perfectly secure, but we work to protect your information and will notify affected members if we learn of a breach that affects them.

## Keeping and deleting information

We keep membership and payment records for as long as you are a member and as long as needed afterward for accounting, tax and legal purposes. You can ask us to update your information, remove your directory listing, or delete your account by contacting the office.

## Children

This site is meant for adults. We don't knowingly collect personal information from children under 13.

## Changes to this policy

We may update this policy from time to time. The effective date at the top shows when it was last changed.

## Contact us

Questions about this policy or your information: email [${EMAIL}](mailto:${EMAIL}) or call [${PHONE}](tel:+18172008555).`,
  },

  terms: {
    file: 'terms-of-service.html', label: 'Terms of service',
    title: 'Terms of Service',
    intro: 'The terms for using the Texas Wagyu Association website, memberships, events and payments.',
    body: `**Effective December 7, 2026**

These terms apply to your use of this website, run by the Texas Wagyu Association ("TWA", "we", "us"). By using the site, joining TWA, registering for an event or making a payment, you agree to these terms. Members also agree to the [Membership Rules](/membership-rules.html) and [Association Bylaws](/association-bylaws.html).

## Membership

- Memberships run for the term shown when you join (for example, one year), and dues must be paid to keep a membership active.
- TWA is a private association and may decline or end a membership as described in the Membership Rules and Bylaws.
- You're responsible for keeping your contact information accurate.

## Your account

- Keep your sign-in details private. You're responsible for activity under your account.
- Tell us right away if you think someone else has used your account.

## Payments

- Prices are shown in U.S. dollars at checkout. Card payments are processed by Stripe.
- Some payments, such as certain event registrations, are paid directly to a partner organization through Stripe. The checkout page and your receipt show who you are paying.
- Preferred Plus membership includes an Australian Wagyu Association membership, and part of the payment is passed to that association.
- Refund requests are reviewed case by case. Contact the office with the date and amount of the payment.

## Events

- Event details such as dates, locations and programs may change. We'll let registered attendees know about significant changes.
- Events run with partner organizations may also be subject to that organization's own terms.

## Member directory and messages

- The member directory and messaging are for genuine association, business and networking purposes.
- Don't use member contact details or messages to send spam, harass anyone, or for any unlawful purpose. We may remove content or suspend access when these terms are broken.
- You're responsible for the content you post, such as your profile, photo, description and messages, and you confirm you have the right to share it.

## Industry Partners and offers

- Industry Partner offers are provided by the partner, not by TWA. TWA doesn't guarantee partner products or services, and any purchase is between you and the partner.
- Partners agree to keep their offers accurate and to honor them as described.

## Website content

The site's content, including text, logos and images, belongs to TWA or its licensors. You may view and share it for personal and association purposes, but may not copy it for commercial use without permission.

## Disclaimers and limits of liability

The site and its information are provided "as is." Educational content about Wagyu cattle and beef is general information, not professional advice. To the extent the law allows, TWA isn't liable for indirect or consequential losses arising from use of the site, and our total liability for any claim is limited to the amount you paid TWA in the twelve months before the claim.

## Governing law

These terms are governed by the laws of the State of Texas.

## Changes to these terms

We may update these terms from time to time. The effective date at the top shows when they were last changed. Continuing to use the site after a change means you accept the updated terms.

## Contact us

Questions about these terms: email [${EMAIL}](mailto:${EMAIL}) or call [${PHONE}](tel:+18172008555).`,
  },
};

