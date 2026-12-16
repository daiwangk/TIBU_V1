# Tibu domain cutover

## Approval and baseline

The site is live at `https://tibu-app.pages.dev`. Release 1 is verified on `srsffetceelvlciscfat` at ledger 19 with private backup `49600207088`. DNS for `thetibu.in` is on Cloudflare. The apex has yet to be attached to `tibu-app`.

Start only after the release owner gives the OK. The owner handles Cloudflare Pages custom domains. Record the current Production deployment and the previous Supabase Auth URL, SMTP and CORS settings for rollback. Keep sensitive settings in the provider dashboards. The domain change adds no database migration. DNS must be ready before the canonical URL becomes active in the app.

## 1. Merge and verify both Edge Functions

After approval and green PR checks, merge the domain PR. Record the actual merge commit and use an isolated, clean checkout of that full SHA. The new Edge code accepts the existing single origin, so Pages continues working while both functions deploy. Set the three-origin secret only after both new sources are verified, because the older code treats a comma-separated value as one literal origin.

Before setting the origin list, confirm **Supabase → Edge Functions → Secrets** for `tibu-prod` shows `CORS_ALLOWED_ORIGIN_PATTERN` unset.

```bash
set -euo pipefail
PROD_REF=srsffetceelvlciscfat
MERGED_SHA=$(git rev-parse HEAD)
printf '%s\n' "$PROD_REF"
supabase functions deploy submit-complaint delete-account \
  --remote="$PROD_REF" --use-api --no-verify-jwt --yes

node scripts/verify-edge-source.mjs "$PROD_REF" "$MERGED_SHA"

printf '%s\n' "$PROD_REF"
supabase secrets set --remote="$PROD_REF" --yes \
  'CORS_ALLOWED_ORIGIN=https://thetibu.in,https://www.thetibu.in,https://tibu-app.pages.dev'

node scripts/verify-edge-source.mjs "$PROD_REF" "$MERGED_SHA"
node scripts/verify-edge-functions.mjs "$PROD_REF" --domain-cutover
```

The origin CSV is shared by `submit-complaint` and `delete-account`. An empty, missing or malformed list denies requests. The production list permits exact matches only. Both function entry points and their shared CORS dependency must match the merged Git source by SHA-256. The live preflight must return 204 with the matching CORS response header for each configured origin, and 403 without that header for preview, unknown, null, and missing origins. The probe also checks rejected POSTs without creating complaints. Stop on any mismatch.

Stop after the two source and origin checks pass. The release owner will activate the custom domain.

## 2. Connect HTTPS and the www redirect

The release owner can do this after approval.

1. In **Cloudflare → Workers & Pages → tibu-app → Custom domains → Set up a custom domain**, enter `thetibu.in` and confirm Pages' proposed DNS record for the zone on the same Cloudflare account. Wait until the domain is **Active** and serves a valid certificate. [Cloudflare Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/)
2. In the Cloudflare account's **Bulk Redirects**, create a list and enable its rule. Set source `www.thetibu.in`, target `https://thetibu.in`, and HTTP status **301**. Enable **Subpath matching**, **Preserve path suffix**, and **Preserve query string**. In **thetibu.in → DNS → Records → Add record**, use a proxied `A` record named `www` with `192.0.2.1` for the redirect and TTL **Auto**. Review any existing `www` record for conflicts before editing. Wait for a valid HTTPS certificate for `www`. [Cloudflare's www-to-apex setup](https://developers.cloudflare.com/pages/how-to/www-redirect/)
3. Confirm the Pages hostname still serves the app directly, including paths from old shares and emails.

Wait for the owner to say `domain active` before checking apex HTTPS, the certificates, the www redirect and the live app console. Stop after those read-only checks.

## 3. Authorize the new addresses in Supabase

In **Supabase → tibu-prod → Authentication → URL Configuration**, add the four exact redirect URLs below and save. Keep the existing Site URL during preparation. Once the apex has active HTTPS and both Edge Functions pass verification, set **Site URL** to `https://thetibu.in` without a trailing slash.

| Setting | Value |
|---|---|
| Site URL after cutover | `https://thetibu.in` |
| Redirect URL for signup and resend | `https://thetibu.in/auth/callback` |
| Redirect URL for recovery | `https://thetibu.in/reset-password` |
| Redirect URL for Pages signup and resend | `https://tibu-app.pages.dev/auth/callback` |
| Redirect URL for Pages recovery | `https://tibu-app.pages.dev/reset-password` |

Add the new exact paths before updating any settings that emit new links. Keep the two Pages paths for already-sent emails and rollback. The app sends new signup and recovery emails to the configured site URL. The browser keeps separate sessions for each hostname. The `www` hostname forwards to the apex before the app starts, so its callback URLs are unnecessary. [Supabase redirect URL guidance](https://supabase.com/docs/guides/auth/redirect-urls)

## 4. Make the apex canonical in Cloudflare Production

Go to **Cloudflare → Workers & Pages → tibu-app → Settings → Variables and Secrets → Production**, then use **Add** or edit the existing variables. Use text values.

| Variable | Value | Consumer |
|---|---|---|
| `VITE_SITE_URL` | `https://thetibu.in` | Browser bundle, signup and recovery links, WhatsApp product and business links |
| `SITE_URL` | `https://thetibu.in` | Pages Functions, canonical tags and Open Graph URLs |

Save, then open **Deployments → the intended Production deployment → Retry deployment** to rebuild the merged commit with the saved variables, or use the project's Production build flow. Confirm the resulting deployment shows **Production**, the merged commit and **Success**. The build log should contain no production target guard error. The production target continues to be `srsffetceelvlciscfat`. Read the effective HTML and a real share link to verify runtime and build-time values separately. [Cloudflare Pages variables and secrets](https://developers.cloudflare.com/pages/functions/bindings/) · [Build details and logs](https://developers.cloudflare.com/pages/configuration/debugging-pages/)

The home, product and business HTML use the canonical origin. The sitemap lists the stable public pages and `robots.txt` points at `https://thetibu.in/sitemap.xml`. Laiba’s approval is required before changing Privacy or Terms. Review the domain and publication changes at 390px and 1280px. Wait for the owner’s OK before publication.

## 5. Set up Resend for `mail.thetibu.in`

### DNS

In **Resend → Domains → Add Domain**, enter `mail.thetibu.in`. Use North Virginia (`us-east-1)) with the default `send` return-path label for the following plan. In **Cloudflare → thetibu.in → DNS → Records → Add record**, enter names relative to the zone as shown. TTL is **Auto**. Leave email receiving off for this sending-only setup.

| Type | Cloudflare Name | Full DNS name | Value | Priority |
|---|---|---|---|---:|
| TXT | `resend._domainkey.mail` | `resend._domainkey.mail.thetibu.in` | Copy the entire DKIM TXT value generated for this domain from Resend | |
| MX | `send.mail` | `send.mail.thetibu.in` | `feedback-smtp.us-east-1.amazonses.com` | 10 |
| TXT | `send.mail` | `send.mail.thetibu.in` | `v=spf1 include:amazonses.com ~all` | |
| TXT | `_dmarc.mail` | `_dmarc.mail.thetibu.in` | `v=DMARC1; p=none` | |

The MX and SPF rows reflect the specified region and return path. Use the actual rows shown on the Resend **DNS Records** panel if it provisions different values or record types. The DKIM value is domain-specific. Add the DMARC record only if there is no existing policy for this sender subdomain, and review the parent policy before introducing a subdomain policy. Leave other mail records in place. Return to Resend, verify the domain, and leave click tracking off for auth mail. [Resend Cloudflare DNS instructions](https://resend.com/docs/guides/dns/cloudflare) · [Resend DMARC guidance](https://resend.com/docs/dashboard/domains/dmarc)

### Supabase SMTP

In **Supabase → tibu-prod → Authentication → Notifications → Email → SMTP Settings**, turn on custom SMTP once Resend shows Verified. Create a domain-scoped **Sending access** key in **Resend → API Keys**. Paste the key into Supabase directly.

| Field | Value |
|---|---|
| Sender email | `no-reply@mail.thetibu.in` |
| Sender name | `Tibu` |
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | The domain-scoped Resend sending key |
| Minimum interval per user, if prompted | `60` seconds |

Keep the key in the dashboard or approved secret store. Review the Auth email rate limits separately before testing. [Resend's Supabase SMTP setup](https://resend.com/docs/send-with-supabase-smtp) · [Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)

### Branded templates

In **Supabase → tibu-prod → Authentication → Notifications → Email → Templates**, use the entries **Confirm signup** and **Reset password**. These templates use Supabase's verification link and keep the redirect selected by the app.

**Confirm signup subject** `Confirm your email for Tibu`

```html
<div style="font-family:Arial,sans-serif;color:#242024;max-width:520px;margin:auto;padding:24px">
  <p style="color:#71244f;font-size:22px;font-weight:bold">Tibu</p>
  <h1 style="font-size:24px">Confirm your email</h1>
  <p>Welcome to Tibu. Confirm your email to discover homegrown businesses and get in touch with sellers.</p>
  <p><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#71244f;color:#fff;padding:12px 20px;border-radius:8px">Confirm email</a></p>
  <p>If you didn’t sign up for Tibu, you can ignore this email.</p>
  <p>Need help? <a href="mailto:hey.tibu@gmail.com">Contact Tibu support</a>.</p>
</div>
```

**Reset password subject** `Reset your Tibu password`

```html
<div style="font-family:Arial,sans-serif;color:#242024;max-width:520px;margin:auto;padding:24px">
  <p style="color:#71244f;font-size:22px;font-weight:bold">Tibu</p>
  <h1 style="font-size:24px">Reset your password</h1>
  <p>Use this link to choose a new password for your Tibu account.</p>
  <p><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#71244f;color:#fff;padding:12px 20px;border-radius:8px">Reset password</a></p>
  <p>If you didn’t request a reset, you can ignore this email.</p>
  <p>Need help? <a href="mailto:hey.tibu@gmail.com">Contact Tibu support</a>.</p>
</div>
```

[Supabase email template variables](https://supabase.com/docs/guides/auth/auth-email-templates)

## 6. Post-switch checks

Wait for `urls set` before running app checks. Run email delivery checks after `smtp set`.

- **HTTPS and routing.** Confirm HTTP 200 on `https://thetibu.in/` and `https://tibu-app.pages.dev/`. Confirm `https://www.thetibu.in/search?q=tibu` returns 301 and preserves the full path and query. Check the TLS chain for apex and www. Verify that app network calls go to `srsffetceelvlciscfat.supabase.co`.
- **Metadata and sharing.** Fetch home, a public business, and a public product as a link-preview crawler. Verify one canonical and one `og:url` per page with the apex host and the correct item path. Open `/sitemap.xml` and `/robots.txt` and confirm that the advertised URLs use the apex. Verify a shared product message contains the apex product link and that WhatsApp shows the title, price and public product image. Use a disposable listing if there is no existing public fixture.
- **Auth and delivery.** With disposable accounts controlled by the tester, do one signup and one password reset at both Gmail and Outlook. Check inbox and spam or junk, sender display and SPF, DKIM and DMARC results. Check the corresponding Resend delivery events when the message is delayed or missing. Open a fresh confirmation link and check `/auth/callback`, then log in with a protected `next` path and verify the return. Open a fresh recovery link and check `/reset-password`, change the password and sign in with it. Test an expired unused link and an invalid or already-used link in a signed-out session. Expect the invalid-link screen and the appropriate retry path. Test a previously issued Pages-host callback if one is available. For an expired link, use its configured expiry and a disposable test account. Keep confirmation links, reset links and tokens out of evidence and chat.
- **Cross-origin flows.** From the apex in a fresh browser, make one report about a disposable listing and delete a disposable account with its password and confirmation. Verify the Auth user, profile and any Storage fixtures are gone, the test account's retained complaint has been redacted, and the old session is rejected. Remove the remaining synthetic data using the release runbook. Keep all five existing products in their current publication states.
- **Evidence.** Record the merged SHA, successful Production deployment ID and both source checks, the HTTP outcomes, and pass or fail from each mail provider. Stop on a failure and keep the working Pages hostname available.

## Rollback

Use the recorded Pages deployment and restore the previous `VITE_SITE_URL`, `SITE_URL`, Supabase Site URL, and previous SMTP and templates as needed for the affected flow. Keep exact redirects for previously issued links until they expire. If rolling back the function code, first restore `CORS_ALLOWED_ORIGIN=https://tibu-app.pages.dev` and then deploy the previous source so the old parser can still allow Pages. Confirm the Pages host works and repeat its origin, login, and link-preview checks. The release owner decides if a Cloudflare DNS or redirect change also needs rollback.
