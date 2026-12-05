# Decisions

Each entry says what was decided and why.

1. **Leads come from Overture Maps, not Google Places.** Google's terms forbid copying
   and saving business names, addresses and reviews. Overture is openly licensed and
   includes websites, phones and emails. It is queried with DuckDB straight from its
   public S3 bucket, so no API key is needed.
2. **Chains are left out.** Places with a brand, websites shared by several locations, and
   social or delivery-app pages are dropped: they won't buy a $149 site.
3. **Only businesses with a website are kept, and the email draft needs an email.** The
   owner can't make US phone calls; emails offer a Google Meet or Zoom call instead.
4. **US only, any city.** Cold email to businesses is opt-out in the US (CAN-SPAM). UK, EU
   and Canadian rules are stricter.
5. **Hosted on Vercel's free plan**, the owner's choice; they already use it.
6. **Managed from a dashboard, not the command line.** The owner doesn't want to touch code.
7. **Website checks run as a queue in the browser.** Vercel's free plan stops a function
   after 300 s and allows cron once a day, so each lead is checked in its own short
   request, three at a time. Closing the tab pauses; nothing is lost.
8. **Postgres: Neon on Vercel, PGlite locally.** Same SQL in both places, no install.
9. **Emails are never sent by the system.** The dashboard opens a Gmail draft; the owner
   reviews and sends it. Every draft has an opt-out line and the owner's postal address.
10. **Copy comes from templates filled with real data**, editable in the dashboard. There
    is no AI API key.
11. **Sites that block automated visits are not judged.** If a site answers 401/403/429 or
    a bot challenge, only PageSpeed results are used and the lead page says so.
12. **TypeScript 6.0, not 7.** `eslint-config-next` supports TypeScript below 6.1.
13. **No photos in demos.** Copying a business's photos needs permission.
14. **Preview slugs end in a short hash**, and demos of suppressed leads return 404.
15. **`noindex` header and meta, but no disallow-all `robots.txt`**, so crawlers and
    link previewers can see the noindex and fetch the preview image.
16. **Studio name lives in Settings**, with "Pixel Awning" as the placeholder.
