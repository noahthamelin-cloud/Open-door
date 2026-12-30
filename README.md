# Saarah Hanney-Kampos · The Open Door quiz (English and French)

XPLR Realtor Home Match, built from the Holly Walker engine.

## Deploy
1. Netlify: new site from this folder (through GitHub, so the functions install). No build command, publish directory `.`
2. Name the site `saarah-opendoor`. If you use another address, change `og:image` in index.html to match.
3. Environment variables: `ADMIN_PIN` (pick one, never put it in the code) and `SITE_SLUG` = `saarah-hanney-kampos`
4. Quiz at `/`, admin at `/admin`, privacy at `/privacy/`. French link: `/?lang=fr`. Track a source with `?src=instagram`.
5. Do one full quiz in each language and check both leads in /admin.

## Email alert for every new lead (do this before sharing the quiz)
1. Netlify, Forms, turn on form detection, then redeploy.
2. Forms, Submission notifications, add an email notification for the form `new-lead`. Add one for Saarah and one for you. An address outside the Netlify team gets a confirmation email first.
Leads save to /admin whether or not this is on.

## Admin (/admin)
Leads (follow-up list, tappable counts, filters, CSV), Clients (call booked, client, deal closed), Results (quiz to closed deal, by source), Funnel (where people drop off), Links (one per place she posts).
- The first message for each lead is in `script()` in admin/index.html, English and French.
- Hot: moving within 3 months and not starting from zero with a lender, or within 6 months and pre-approved or paying cash, or anyone who tapped Text, Call, Book, DM or asked for a value report.
- Signed with another realtor: no message or contact buttons are shown.
- Links can skip question 1: `&start=sell` or `&start=buy`.

## Where things are
- Words, questions, areas, benchmarks: `data.js`. Matching, score, tags, calculators: `app.js`. Guides: `/guides/`.
- Listings: `listings` in data.js is empty on purpose. The field list is in the comment above it. Photos go in `assets/img/listings/`. Cards appear by themselves once homes are added, and set `listingsAsOf` to the date you checked them.
- Homes open inside the quiz. "I’m interested" saves the home on the lead, makes them Hot, rewrites the first message and sends an email alert. The "send me homes" buttons save what they asked for. Nothing in the results links to an MLS search.

## Tags
Hot, Warm or Nurture (or Has an agent), then Buyer, Seller or Double, Needs lender, New build, Relocator, FR.

## Before launch
- Saarah approves the wording, proofreads the French and confirms the brokerage name exactly as licensed.
- Refresh CREB benchmarks monthly and the yearly fees every spring.
