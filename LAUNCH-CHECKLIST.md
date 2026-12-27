# O'walesman launch checklist

Last updated 27 December 2026. The site deploys to Vercel from `main`, but it is not launched: the content below is still placeholder.

## Placeholder content that must be replaced or approved

Everything here is editable in `/admin`.

- [ ] 8 product names and prices (made up). When done, tick "Product names and prices are confirmed" in Settings, Payment and delivery. Prices stay out of Google's product data until then.
- [ ] Product descriptions, including fabric and care (written from the photos)
- [ ] Size chart numbers (these are in the code: `app/(site)/size-guide/page.tsx`)
- [ ] About page text
- [ ] FAQs
- [ ] Shipping, returns, privacy and terms pages
- [ ] Booking days and times (Monday to Friday, 10:00 to 16:00)
- [ ] Homepage slide text and the "Made to Measure" tile

## Needed from the client

- [ ] Original logo file, if the designer has it (the current SVG was redrawn from a small image)
- [ ] One sentence: "O'walesman is a ... in [city], specialised in ..."
- [ ] Brand story: when it started and why
- [ ] Exact address, checked against a document, and the Google Maps pin
- [ ] Opening hours for each day, and holidays
- [ ] Public email, and a call number if it differs from WhatsApp
- [ ] Links to social accounts that really exist
- [x] Price rule: show prices on the site (decided 15 December 2026). The real prices are still needed.
- [ ] Lead time for each type of garment
- [ ] Deposit, rush order, alteration, delivery and cancellation rules
- [ ] Written confirmation that they own the photos and the people in them agree
- [ ] Original video files from the phone, one or two to start with, and the OK of anyone who appears in them
- [ ] Which videos have music in them (those must stay silent on the site)
- [ ] List of anything they don't want shown
- [ ] Real client quotes with permission, if they want testimonials (there are none on the site)

## Not built or not connected

- Emails: no confirmations, reminders or newsletters are sent
- Alerts: new orders, bookings and messages only show in `/admin`
- WhatsApp orders sent straight from a product page are not saved in `/admin`
- Admin sign-in is by email through Supabase, but everyone listed has full access. There are no separate owner, manager or tailor roles
- No AI style assistant
- Product videos work on this computer only. They are converted with ffmpeg and kept in `data/videos`
- No bot check such as Turnstile (forms have a hidden trap field and a limit on attempts)
- No IndexNow

## Before going live

- [ ] Move product videos to online storage such as Cloudinary, in an account the client owns. The code to change is `lib/video.ts`
- [ ] Domain and all accounts owned by the client, with two-factor sign-in
- [ ] Set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `DATABASE_URL`, `ADMIN_EMAILS` and `SITE_URL` on the host
- [ ] Supabase email templates: in "Invite user" and "Reset password", make the link `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite` (use `type=recovery` for reset)
- [ ] Supabase: turn off new sign-ups, set the Site URL and redirect URLs to the live address, and connect a real email service for password resets
- [ ] SPF, DKIM and DMARC records, domain lock and DNSSEC
- [ ] Email forwarding for the public address

## Launch day

- [ ] Submit every form on a phone, find it in `/admin`, then remove the test entries
- [ ] Tap the WhatsApp button on a real phone and check the number and message
- [ ] Share a product link on WhatsApp and check the preview picture
- [ ] Open `/admin` signed out and confirm it asks for the password
- [ ] Google Search Console: add the domain and submit `/sitemap.xml`
- [ ] Bing Webmaster Tools: import from Search Console
- [ ] Google Business Profile: claim it, then add hours, photos and the website
- [ ] Put the website link on every social account
- [ ] Client approves every photo, name and price
