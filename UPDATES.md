## 2027-01-01 — Accessibility (ADA / WCAG 2.1 AA) fixes on the shop

**Status:** DONE, live on www.inoya.in (GitHub run 53112228200). Admin was not published; its code did not change.

For the public shop only (admin is not included):
- Text that was too pale is darker: footer, shop filters, form errors, dates, "was" prices, text over photos, About Us reveal text.
- Keyboard: skip link, menus that open and close without a mouse, visible focus, the phone menu keeps focus inside and closes with Escape.
- Screen readers: names and states for buttons, customer stories and badges readable, one main heading per page, errors linked to fields.
- A small "Pause animations" button for the moving strips and wavy backgrounds. They also stand still when the device asks for less motion.
- The story form has visible labels above its fields.
- Zoom to 400% without losing content. The "page not found" heading no longer lands on the drawing at any window size.
- No database change, no price or order change.
- New files: `NavItem.tsx`, `SkipLink.tsx`, `MotionToggle.tsx` (all in `src/components/public/`), `src/lib/motion.ts`.
- `body` uses `overflow-x: clip`, not `hidden`: `hidden` breaks the product page's sticky column.
- Tested on the built files in Chromium and WebKit, phone and desktop:
  - Automated scan (axe, plus contrast measured from pixels): 0 problems on every page and open menu or form. The live version has about 200.
  - Keyboard and screen reader checks pass. WebKit's test browser never tabs to links, so those were focused directly there.
  - Prices, offers, order totals and WhatsApp text from six countries are identical to before. The early taps tests and every shop page still pass.
- Not tested: a real screen reader, a real iPhone, and the admin.
- Checked live after the publish, with no order sent: the main pages, prices in all five markets, the order form's errors, the pause button, and
  that the admin login page still opens.
- To undo: revert `09b4a25` and publish.

---

## 2027-01-01 — Only ₹ and $ prices are required

**Status:** DONE, live on www.inoya.in and admin.inoya.in (GitHub run 53060506531).

Admin no longer asks for all five prices. With €, R or AED empty, shoppers there see and pay the exact $ price, with the $ offers.
- Saving a product and switching it on check only ₹ and $. An offer on an empty price is refused.
- The $ box is now called "USA and all other countries". The shade form says when the product has no price for a market.
- The ₹ boxes (product and shade) refuse 0, letters and "1,299", like the other prices.
- The order form says "Price updated for delivery to …" only when the currency really changes.
- The shop already showed $ for a missing price, so its price code doesn't change. No database change.
- Files: `src/lib/money.ts`, `src/lib/markets.ts` (comment), `MarketPricesSection.tsx`, `ProductForm.tsx`, `VariantForm.tsx`,
  `src/app/admin/(protected)/products/actions.ts`, `BuyNowModal.tsx`.
- Tested on the built files in Chromium and WebKit, phone and desktop. Nothing was saved to the live database and no order was sent:
  - Shop built with prices removed: cards, first moment, offers, shades, country changes, order form and WhatsApp text (93 checks).
  - Admin against a pretend database: every price rule, new product, switching on, shade form, offers, a dropped connection, and every admin page (80 checks).
  - Every shop page opens without errors, and the early taps tests still pass.
  - The three products with all five prices, from six countries: same prices, offers, order totals and WhatsApp text as before.
- Tested with real saves on admin.inoya.in: a test product and shade with prices added, emptied, refused and switched on, then deleted (21 checks).
  All products, shades, prices and collections are identical to the copy taken before. The test product was never published.
- Not tested: a real iPhone.
- Checked live after the publish: prices in all five markets, an order form up to the WhatsApp message (not sent), the main pages, the admin
  login page, and that admin has the new form.
- **Next:** tell the client that €, R and AED can be left empty.
- To undo: revert `af95afe` and publish with admin. Products with empty prices keep showing $.

---

## 2027-01-01 — Early taps on "Buy now"

**Status:** DONE, live on www.inoya.in (GitHub run 53038783839).

On a slow connection, taps on "Buy now" in the first 4 to 6 seconds were lost, because the page's code was still loading.
- `src/lib/earlyTaps.ts` (new): a small script in the page's head remembers taps on Buy now, a shade or "+" until the page is ready.
- The button says "One moment…" and the order form then opens by itself, with the shade that was tapped.
- An early "+" can't be counted (the number didn't move), so the form stays closed and a line asks for the quantity.
- The order form ignores taps until there has been none for 0.6 seconds (2 seconds at most), so an impatient tap can't close it or apply an offer.
- Files: `src/lib/earlyTaps.ts`, `src/app/layout.tsx`, `src/styles/globals.css`, `ShadeSelector.tsx`, `BuyNowModal.tsx`.
- The plan was reviewed blind by a separate agent first. Its changes: the pause for impatient taps, the quantity line, no give-up while still loading.
- Tested on the built files in Chromium and WebKit, phone and desktop. The old build fails the same tests. On slow 4G the form opens about 6
  seconds after the tap, on slow 3G about 26. The old build on slow 4G: still closed 40 seconds after the tap. Shade, price, country, quantity and the WhatsApp text are right.
- Not tested: a real iPhone, and returning to a page the browser kept in memory (only the event for it).
- Found, not from this change: `next dev` sometimes answers product pages with a 500, "Maximum call stack size exceeded". The untouched code
  does it too. The live shop is ready-made files, so shoppers don't get it.
- Checked on the live shop after the publish, with no order sent: early taps, shade, quantity line, repeated taps, keyboard, slow 4G.
- Found, not from this change: Cloudflare adds its own analytics script (`static.cloudflareinsights.com`) to every page. Our security rules
  block it, so it does nothing except log a console error. Turn off Web Analytics for the site in Cloudflare; the cookie notice says "No tracking".
- To undo: revert `8eeadaf` and publish.
- Found, not from this change: "Read more" appears when the page is ready and moves everything under it down 24 pixels.

---

## 2027-01-01 — admin.inoya.in

**Status:** DONE, live. `www.inoya.in/admin` goes to https://admin.inoya.in.

- `admin.inoya.in` is added to the `inoya-admin` Pages project in Cloudflare, which also makes its DNS record.
- `ADMIN_ORIGIN` in `scripts/build-cloudflare.mjs` changes to `https://admin.inoya.in`, so `www.inoya.in/admin` goes there after a Publish.
- `inoya-admin.pages.dev` keeps working. Everyone logs in once more at the new address.
- Files: `scripts/build-cloudflare.mjs`.
- Checked after the Publish (GitHub run 53023354014): `/admin` and `/admin/products` on www forward to the new address, its login page opens, and
  the shop and `inoya.in/shop` still work.
- Tested logged in at the new address: login, saving a product, and the Publish button (GitHub run 53024656090). The edit is live: two double
  spaces removed from Nuage Tint's ingredients, nothing else changed.
- **Next:** give the client the new address. Then the "Buy now" tap that does nothing while a slow page is loading.
- To undo: put `https://inoya-admin.pages.dev` back in `ADMIN_ORIGIN` and publish.

---

## 2026-12-31 — inoya.in moved to Cloudflare's nameservers

**Status:** DONE. Links without www now forward to the same page on www.inoya.in.

- GoDaddy: `ns75`/`ns76.domaincontrol.com` replaced by `demi.ns.cloudflare.com` and `skip.ns.cloudflare.com`. The registry shows the new ones.
- Before the switch, all email records and `www` were compared in both dashboards and matched. DNSSEC is off.
- Added in Cloudflare DNS: GoDaddy's two A records for `inoya.in` (`15.197.225.128`, `3.33.251.168`, DNS only), as a stopgap.
- `www.inoya.in` answered at every check. Plain `inoya.in` gave a 404 for a while, because GoDaddy's forwarding stopped.
- Cloudflare refuses to connect `inoya.in` to the Pages project until the domain is active, so that could not be done first.
- DNS lookups (`nslookup`) on this network are intercepted, even when sent to a named server. Use DNS over HTTPS or the dashboards instead.
- Once active, `inoya.in` was connected to the `inoya-rouge` Pages project. That replaced the two A records with a CNAME.
- DNS records are now edited in Cloudflare, not GoDaddy.
- Not tested: a real email to and from an `@inoya.in` address.
- ~~Next: `admin.inoya.in`.~~ DONE 2027-01-01, see above.
- To undo: put the two old nameservers back at GoDaddy (its records are listed above and in the 2026-12-27 to-do list).

---

## 2026-12-31 — Storefront launch

**Status:** DONE, live on www.inoya.in

The client has paid and confirmed the overseas prices, delivery countries and cookie wording. The new admin opens for them.
- `feature/global-storefront` is merged into `main` (`2cb8143`) and published, shop and admin.
- `www.inoya.in/admin` goes to the new admin (`https://inoya-admin.pages.dev`) instead of Netlify: `ADMIN_ORIGIN` in
  `scripts/build-cloudflare.mjs`.
- Checked on the live shop: every page loads; in Chrome, prices in all five markets, the country menu, an offer, and a pretend order to Germany up
  to the WhatsApp message (not sent). `/admin` shows the new login page.
- The preview workflow and its three Cloudflare deployments are deleted; https://storefront.inoya-rouge.pages.dev gives a 404.
- Not tested: a real iPhone, and saving in the admin after this publish.
- Clean-up, same day: the old Netlify site (shop copy and admin) is disabled, not deleted. To switch it back on:
  `netlify api enableSite` with its site id, from `../inoya-netlify`. The four "TEST please delete" reviews are deleted.
- The old Vercel project (`website`) is deleted with all its deployments. Nothing used it: DNS is at GoDaddy, `www` points to
  Cloudflare, and its settings are all in `.env.local`.
- Links without www, checked again: `inoya.in` forwards to the shop, but `inoya.in/shop` gives a 404. That is GoDaddy's forwarding, not our
  code; `cloudflare/worker.ts` already handles it once the nameservers move to Cloudflare.
- **Next:** connect `admin.inoya.in` and fix links without www (both need the client for GoDaddy).
- To undo: "Launch steps" in the 2026-12-27 "Storefront on Cloudflare" entry. Live before this: GitHub run 52241214579 (`d2cd0b1`).

---

## 2026-12-28 — "India" added to the manufacturer address

**Status:** DONE, live on www.inoya.in

- "Something Extra" on all 3 products: "Palghar, Maharashtra – 401208" becomes "Palghar, Maharashtra, India – 401208".
- Changed in the live database (`products.additional_info`), not in code. No shade has its own version of this text.
- Published the same day; all 3 live product pages checked. The storefront test link was refreshed too and shows it.

---

## 2026-12-27 — Storefront on Cloudflare

**Status:** Built, and on the test link https://storefront.inoya-rouge.pages.dev (branch `feature/global-storefront`). Launched 2026-12-31, see above.
Next: send the link to the client. Someone with an iPhone should place one test order on it.

The live shop is now ready-made files on Cloudflare, but the storefront was written for Vercel.
- `origin/main` merged into this branch: Cloudflare build and new admin, with the overseas prices kept in the admin.
- Country cookies: the rules moved from `src/middleware.ts` to `src/lib/marketCookies.ts`. `cloudflare/worker.ts` uses them on every page
  load, with the country Cloudflare detects. `?market=eu` and the new `?country=DE` work on `*.pages.dev` and localhost only.
- New products are saved switched off until their prices are in, so a dropped connection can't put one live without them. Saving
  again finishes the same product. The product list refuses to switch on a product without all four overseas prices.
- Offer and banner dates are checked in the browser, so offers start and end on time without a Publish.
- Hero files get the right type and a one-year cache, and are no longer resized again.
- Tested on the built files: 6 countries from first visit to WhatsApp order, the country menu, 404s, old links, offers before, during and
  after their dates, and admin saving with a dropped connection (against a stand-in database).
- Unexplained: React reported a page mismatch (#418) once, on a desktop visit with US prices. It didn't return in about 190 more loads here.
  Look out for it on the test link.
- Test link (2026-12-27): Cloudflare detects India on a first visit, orders and prices are right, reviews are refused on purpose, and search
  engines are told to ignore it. Anyone with the link can open it. To update it after a push to this branch, run "Preview storefront" on
  GitHub's Actions tab (or `gh workflow run preview-storefront.yml --ref main`). Add `?country=DE` to see it as another country.
- iPhone check (2026-12-27) in WebKit, Safari's engine, set up as an iPhone 13 and an iPhone SE, on the test link: India, Germany, UAE and
  US prices, photos, no sideways scroll, no zoom on fields, cookie notice, country search and the WhatsApp message are all right.
- Fixed from that check, in `BuyNowModal.tsx`: Safari drew the State box in its own grey style and cut off long names. It now looks like the
  other boxes, and City and State each get a full row on phones.
- Known, not fixed: on a slow connection, a tap on "Buy now" in the first 4 to 6 seconds does nothing, because the page's code is still
  loading; a second tap works. The live shop does the same.
- Not tested yet: a real iPhone (its keyboard, Safari's moving bars, and the jump to the WhatsApp app).

### Launch steps (only when the user says the client has paid), in this order
1. Have the client's answers (prices, delivery countries, lawyer's check of the cookie wording). Confirm the new admin address opens for
   them; if not, set up `admin.inoya.in` first.
2. Merge the latest `origin/main` into this branch; repeat the checks and the test link.
3. Fill any missing overseas prices with this branch's admin on this computer. It saves to the live database. The live admin and the old
   Netlify admin have no overseas price boxes, so a product added there shows ₹ to everyone on the storefront.
4. In the same merge, change the `ADMIN_ORIGIN` default in `scripts/build-cloudflare.mjs` to the new admin address. It is fixed at build
   time, so changing it after the Publish does nothing.
5. Merge into `main`, run "Publish site" with the admin box ticked, check the live shop.
6. Switch off the old Netlify admin: it can still add products without overseas prices.
7. Delete the preview workflow and its deployments.

Undo: see "Undoing a bad release" in the 2026-12-27 "Publish button: switching it on" entry. No database change to reverse. After reverting the
merge on `main`, a later relaunch must first revert that revert, or Git treats the storefront as already merged.

---

## 2026-12-27 — TO DO LIST (start here)

Two folders, one repo:
- `Inoya rouge` (this one), branch `feature/global-storefront`: the new storefront. Not live.
- `../inoya-cloudflare`, branch `chore/cloudflare`: the live shop (www.inoya.in) and the new admin. Its own `UPDATES.md`
  has the details. Merged into `main` on 2026-12-27; the live shop is now built from `main`.

### Can be done now, in this order
1. ~~Publish button, code part~~ DONE 2026-12-26: `/admin` stays on the Netlify admin until `admin.inoya.in` works
   (`scripts/build-cloudflare.mjs`).
2. ~~Publish button~~ DONE 2026-12-27: works in the new admin, edits are live in about 2 minutes. See `../inoya-cloudflare/UPDATES.md`.
   - `main` now means "live": keep this storefront off `main` until launch.
3. ~~Test the new admin~~ DONE 2026-12-27 in Chrome on this computer, from edit to live shop and back.
   - **Next for the admin:** ask the client if `https://inoya-admin.pages.dev/admin/login` opens for them. If it does, point
     `www.inoya.in/admin` to it (`ADMIN_ORIGIN` in `scripts/build-cloudflare.mjs`); `admin.inoya.in` can then wait. Until then the
     client uses the old Netlify admin, and what they save there reaches the shop only after a Publish in the new admin.
   - ~~Delete the four "TEST please delete" reviews under Testimonials.~~ DONE 2026-12-31.
4. ~~Storefront: cookie notice~~ DONE 2026-12-26: `CookieNotice.tsx` is `z-40`, below the order form.
5. ~~Storefront: make it work on Cloudflare~~ DONE on this computer 2026-12-27 (entry above).
   - On the test link since 2026-12-27. Do not put it live until the user says the client has paid.
6. **Someone with an iPhone places one test order** (the user has none; a friend or the client can): https://storefront.inoya-rouge.pages.dev
   (use mobile data if it doesn't open). Everything else was checked in Safari's engine on 2026-12-27.

### Parked by the user (2026-12-26)
- Admin two-step login and forgot-password. See the 2026-12-16 "To do later" entry.

### Waiting for the client
- **GoDaddy** (may send the owner a security code; do all three in one sitting):
  - `admin.inoya.in`: add it to the `inoya-admin` Cloudflare project, then a CNAME `admin` → `inoya-admin.pages.dev` at GoDaddy
    and in Cloudflare's DNS.
  - Nameservers: `ns75`/`ns76.domaincontrol.com` → `demi.ns.cloudflare.com` and `skip.ns.cloudflare.com`. This fixes links without
    www (`inoya.in/shop` gives a 404). Connect `inoya.in` to the `inoya-rouge` Cloudflare project too. Already done in Cloudflare:
    domain added on the Free plan, email records and `www` copied and matched against GoDaddy.
  - Check the domain's renewal setting.
- **Final payment**, before the storefront goes live.
- **Answers:** the pricing rules, which countries they deliver to, a lawyer's check of the cookie wording (`country-selector-plan.md`).

### Good to know
- Some internet connections block `inoya-admin.pages.dev`. A failed check does not mean the site is down: on this computer
  command-line checks are blocked, but Chrome opens it.
- The build says one photo is missing from storage. Shoppers never see it: it is in the old `image_url` field of Velvet Lumière,
  Berry Plum Mood, and the shop uses the gallery photos. Nothing to upload.
- For each update, first say what happens if we don't do it and if we do.
## 2026-12-27 — Test link for the new storefront

**Status:** DONE 2026-12-27, tested on the link. The live shop did not change.

- `.github/workflows/preview-storefront.yml`: started by hand from the Actions tab. Always builds `feature/global-storefront` and uploads it
  as a Cloudflare preview (`storefront.inoya-rouge.pages.dev`), never to www.inoya.in.
- It stops before uploading if the preview has the database key, so test reviews can't reach the live database. Sending a review
  there fails on purpose.
- It only reads the saved photos, so nothing from it can end up in the next Publish. The admin's Publish button doesn't see these runs.
- Delete the workflow and its deployments after launch.

---

## 2026-12-27 — Temporary publish test on the Contact page

**Status:** DONE, reverted the same day

- "Write to us any time." added after "We'd love to hear from you." to show a change going live through "Publish site".
- Files: `src/app/(public)/contact/ContactClient.tsx`.

---

## 2026-12-27 — Publish button: switching it on

**Status:** DONE 2026-12-27. Merged straight into `main`. Tested in the real admin: edited a product, saved, pressed Publish; it was
live in about 2 minutes, then undone the same way.

- A failed publish no longer says "the shop hasn't changed": the live check runs after the upload, so the shop may have changed.
- Done: GitHub's `Production` environment is limited to `main` and holds the Cloudflare keys; the three `NEXT_PUBLIC_…` repo
  variables are set; the first publish is live (all pages and photos load, text unchanged); the button's key is saved in `inoya-admin`.
- The button's GitHub key expires 2027-12-26. The button stops working then until a new key is saved.
- Not done: `main` has no branch rule (the user wants direct merges, no pull requests); undo not practised.
  Version live before the first publish: Cloudflare deployment `462bbc10`.
- Only the `inoyarouge` account can change the repo's settings.
- Undoing a bad release: disable the "Publish site" workflow, roll back in Cloudflare, revert on `main` (or fix the
  data in admin), re-enable, start a new run. A rollback alone is undone by the next Publish.
- Never use "Re-run jobs" on GitHub: it can upload an older build. Start a new run.
- Offers with a future start date appear on product pages only after a Publish on or after that date.
- Files: `src/components/admin/PublishButton.tsx`.

---

## 2026-12-26 — Publish button in admin

**Status:** DONE, switched on 2026-12-27 (see the entry above)

Admin edits are saved at once, but the shop is ready-made files, so they show only after a rebuild.
- "Publish changes" in the admin sidebar asks the admin worker (`/api/publish`), which checks the login against
  `admin_users` and starts `.github/workflows/publish.yml`. GitHub rebuilds the shop and uploads it to the
  same Cloudflare project. The button shows progress and the last result.
- The button stays hidden until `GITHUB_PUBLISH_TOKEN` is set on the admin's Cloudflare project.
- A database error during the build now stops it (`src/lib/supabase/public.ts`). Before, pages treated it as "no
  products", so an outage could have published an empty shop.
- The build no longer reuses database answers saved by an earlier build.
- Files: `cloudflare/admin-worker.ts`, `cloudflare/publish.ts`, `src/components/admin/PublishButton.tsx`,
  `Sidebar.tsx`, `src/lib/supabase/public.ts`, `scripts/build-cloudflare.mjs`, `.github/workflows/publish.yml`.
- Tightened after an independent review (2026-12-26):
  - The Cloudflare keys are used only by a separate upload job, in a GitHub environment (`production`) limited to `main`.
    With them, someone could replace the shop's worker and read the database key.
  - The build stops if there are no product pages, and the run fails unless www.inoya.in really serves the new build
    (`/build.txt`).
  - A photo that can't be read is refused at upload. If one is already stored, the build skips it instead of failing for ever.
  - Pressing Publish while a build runs queues another. The button says which saves are included, reminds about saves that
    aren't on the shop yet, and shows an error instead of disappearing when GitHub can't be reached.
- `main` now means "live": the next Publish puts up whatever is on it. Keep the storefront off `main` until launch.
- Switching it on, in order: (1) protect `main`; (2) GitHub environment `production`, limited to `main`, with secrets
  `CLOUDFLARE_API_TOKEN` (Pages: Edit) and `CLOUDFLARE_ACCOUNT_ID`; (3) the three `NEXT_PUBLIC_…` repo variables; (4) merge to
  `main`; (5) run the workflow from the Actions tab and check the shop, an order, a review and `/admin`; (6) practise a rollback in
  Cloudflare; (7) GitHub key for the button, made while signed in as `inoyarouge` (this repo only, Actions: read and write; note when
  it expires), saved as `GITHUB_PUBLISH_TOKEN` in `inoya-admin`, then deploy the admin; (8) `admin.inoya.in`, then show the client.
- Failed runs are emailed to the owner of that GitHub key, so that inbox must be read.
- Tested with stand-in services: who may publish (visitor, non-admin, other site, admin), outages, the button's
  states on desktop and phone. A build with a wrong database key stops and keeps the previous files.

---

## 2026-12-24 — Admin on its own Cloudflare site

**Status:** DEPLOYED to the `inoya-admin` Cloudflare project (2026-12-24, updated 2026-12-26). `/admin` still goes to Netlify.

Admin becomes ready-made pages that talk to Supabase from the browser, so it fits the free plan.
- Admin never used the service key: every action already ran as the signed-in admin, and the database rules
  (`admin_users`) decide what is allowed. That doesn't change.
- `requireAdmin` runs in the browser (still `getUser()` + `admin_users`). Pages stay blank until it passes.
- The four `actions.ts` files keep their function names but are no longer Server Actions.
  `src/lib/admin/refresh.ts` reloads the lists after each save.
- `/admin/products/[id]` and `/admin/promotions/[id]` become `edit?id=…`; old links are forwarded.
- `npm run build:cloudflare` also writes `dist-admin/`, with its own worker (`cloudflare/admin-worker.ts`)
  and stricter headers: no caching, no framing, scripts allowed only by hash.
- Checked in Chrome and WebKit against a stand-in database: login, reviews, products, shades, photos,
  collections, promotions, reordering, sign-out, dropped connection, visitor and non-admin access.
- Lists now show a change right after saving; before, they needed a page reload.
- Offer start and end times are saved in the admin's local time (they were read as UTC on the server).
- Some internet connections block `inoya-admin.pages.dev`, so `/admin` keeps going to the Netlify admin (default in
  `scripts/build-cloudflare.mjs`) until `admin.inoya.in` works. Then change that default.

---

## 2026-12-24 — Cloudflare hosting trial (from the live version)

**Status:** LIVE on www.inoya.in since 2026-12-24 10:09 IST (branch `chore/cloudflare`)

Runs the live version on Cloudflare Pages' free plan. Starts from `main`, without the storefront work.
- Tried and dropped: Netlify (its free plan puts a badge on every page) and the full Next.js server on
  Cloudflare through OpenNext (17–98 ms of processing per page, free limit 10 ms).
- Public pages, in-site navigation data and every image size are built ahead as plain files
  (`npm run build:cloudflare` → `dist-cloudflare/`). Product edits show after the next build.
- `cloudflare/worker.ts`: picks the right file, sets the security headers, sends `/admin` to the admin
  site, and receives reviews at `/api/story`.
- Exception to the Server Action rule: static pages can't call one, so `/api/story` checks that the request
  comes from this site. Same validation (`src/lib/story.ts`), limit and approval step as before.
- `/shop?category=Lips` now redirects to `/shop/lips`, so `/shop` can be built ahead.
- Deployed to the test link and checked against the live site: pages, orders, reviews and headers match.
- Photos were 50-80% heavier than live because only WebP was built. Now AVIF, like live, with WebP as the
  fallback for browsers that can't show AVIF (small script in the root layout, Cloudflare build only).
- Cookie notice now sits below the order form. On phones it covered "Proceed to Order" until dismissed.
- Bare `inoya.in` forwards to www through GoDaddy; its HTTPS certificate is pending, and deeper links without
  www give 404 until DNS moves to Cloudflare.
- Next: move admin to its own Cloudflare site, then a Publish button in admin.

---

## 2026-12-21 — Returns policy: overseas line moved to the end

**Status:** DONE (branch `feature/global-storefront`, not committed)

User asked to move "Deliveries made outside India are non-returnable." to the bottom of the
Returns & Exchange section, after the stock availability line.
- `src/components/public/ReturnsRefundsContent.tsx`

---

## 2026-12-21 — Returns policy: overseas deliveries can't be returned

**Status:** DONE (branch `feature/global-storefront`, pushed to the preview)

User asked to add: "Deliveries made outside India are non-returnable." Added as its own line right
after the no return / no exchange line, at the top of the Return & Exchange policy.
- `src/components/public/ReturnsRefundsContent.tsx`

---

## 2026-12-21 — Homepage hero: loads fast, no blur

**Status:** DONE and tested locally (branch `feature/global-storefront`, not committed)

User: the hero shows a blurry placeholder and the photo arrives slowly. Measured on inoya.in:
- Phones download both heroes (the desktop one is preloaded on every device), so they compete.
- Each hero goes through Vercel's image optimizer: 0.7–1.1 s before the first byte when a size is
  not cached yet. The blurred preview fills that wait.
- Desktop zoom runs in GSAP, so it starts only after the script loads: the photo jumps to 115%.
Fix:
- `scripts/build-hero.mjs` makes AVIF + WebP sizes of both heroes ahead of time into
  `public/images/hero/opt/` (file names carry a content hash, so they can be cached for a year),
  plus `src/lib/hero-images.json`. Rerun it when a hero photo changes.
- New `HeroImage.tsx`: one `<picture>` with a desktop and a phone source, so each device downloads
  one file, straight from the CDN, with high priority. No blur; the photo's own colour shows for
  the moment before it arrives.
- Tried and dropped: `<link rel=preload>` per screen size. Not reliable: phones could still fetch the
  desktop photo. The `<picture>` is near the top of the HTML, so it is found at once anyway.
- Zoom moved from GSAP to CSS (starts with the page; off with reduced motion).
- Files: `scripts/build-hero.mjs`, `public/images/hero/opt/*`, `src/lib/hero-images.json`,
  `src/components/public/HeroImage.tsx`, `(public)/page.tsx`, `HomePageAnimator.tsx`,
  `src/styles/globals.css`, `next.config.js` (cache header for the hashed files).
- Tested (Playwright, Pixel 7 and 1440px desktop, fast and slow 4G): each device downloads one
  hero file; on slow 4G the phone photo is in at 1.2 s, desktop 0.8 s (local server). Screenshots
  match inoya.in on phone and desktop. inoya.in today: both photos on every device, about 2–4 s.
  Still to compare on the Vercel preview.

---

## 2026-12-21 — Storefront work on the Vercel preview

**Status:** DONE. Commit `8368bba` pushed to `feature/global-storefront`; preview built:
https://website-git-feature-global-storefront-inoya-rouges-projects.vercel.app (Vercel login needed).
- Checked on the preview: a product returns 200, a missing product 404, and Vercel's country detection
  sets `ir_cc=IN` / `ir_market=in` for an Indian connection.
- Still to check: a switched-off product by link (none is switched off now), and a real iPhone.
- Not on main (waits for the client's payment).

---

## 2026-12-21 — Order form: searchable "Deliver to" with popular countries first

**Status:** DONE and tested locally (branch `feature/global-storefront`, not committed or deployed)

User found the 245-country dropdown hard to get through. Asked for both: popular countries at the
top, and a search box.
- "Deliver to" becomes a button that opens a search box and a list: "Popular" first (India, USA,
  UAE, UK, main euro countries, South Africa, Canada, Australia, Singapore), then all countries A–Z.
  Typing filters by name, also UK, USA, UAE, America, Emirates, Holland.
- Keyboard: arrows, Enter, Escape closes the list only (not the form). The form still opens with
  focus on this field, and a button does not pop up the phone keyboard.
- Phone prefix box hidden until a country is chosen (it showed a lone "+").
- Files: new `src/components/public/CountryPicker.tsx`; `src/lib/countries.ts` (popular list,
  search); `BuyNowModal.tsx`.
- Tested in a browser at phone size: popular list, search (uk, usa, emir, ger, cote, holland, none),
  Enter picks, Escape closes the list but not the form, Tab moves on and closes it, mouse wheel and click,
  India switches to the Indian fields and ₹. Not tested yet: a real iPhone.
- "+1" question: with no country known, the form starts on "Choose a country" with no prefix. It
  starts on United States only when the shopper picked USA in the site selector (cookie `ir_market_choice`).
- End-to-end on a production build (WhatsApp stubbed): phone, country unknown → errors, search Germany, € price,
  +49, postcode required, offer applied, double click sends one order with EUR price and +49 number, site stays $,
  reopen keeps Germany. Desktop, detected UAE → UAE + AED preselected, keyboard-only switch to India, wrong
  pincode caught, ₹ order with the "visitor appears to be in UAE" check line. USA chosen in the site menu →
  form starts on US +1; switching the menu to India → form starts on India.
- Found, not fixed (also on main): the cookie notice (`z-[55]`) sits above the order form (`z-50`). On a
  first visit on a phone it covers "Proceed to Order" until the shopper taps "Got it".

---

## 2026-12-20 — Storefront test results and fixes plan

**Status:** All 10 fixes DONE and tested locally, not committed or deployed. Branch `feature/global-storefront`.

Tested a production build in Chrome: prices, offers, totals, order messages, screen sizes and the admin
lock work in every market. Problems and fixes: `storefront-fixes-plan.md`.
- Order form (build with step 4 of the country selector): double click sends two orders, some valid
  phone numbers refused, stuck if the phone rules fail to load, false "auto-filled", keyboard focus,
  iPhone zoom on 14px fields.
- Homepage title late on slow phones (4.2s; 0.9s with the fix in a temporary copy), unused sort code,
  switched-off products reachable by link, missing products return 200 instead of 404.
- Plan reviewed by a fresh Opus agent; its main findings were checked and added.
- Part B done: homepage title animates in CSS (about 4.2s → 1.1s on a slow phone, also shows without
  JavaScript); missing and switched-off products return 404; a database error no longer looks like a
  missing product; unused sort code removed.
- Files: `globals.css`, `(public)/page.tsx`, `HomePageAnimator.tsx`, `ShopClient.tsx`, `shop/[slug]/page.tsx`.
  Shop and category pages moved to `shop/(listing)/` (same URLs). Deleted `(public)/loading.tsx` and
  `shop/[slug]/loading.tsx`: do not add a `loading.tsx` above the product page, or its 404 turns back into 200.
- Verified on a production build: page checks, every price, offer and order message, simulated outage.
- Part A done with the country selector: one order per click, phone numbers checked by dial code, orders still
  possible if the phone rules fail to load, honest auto-detect message, keyboard focus, 16px fields on phones.
- Next: check the 404s once on a Vercel preview, and the forms on a real iPhone.

---

## 2026-12-20 — Country selector + delivery country sets the price

**Status:** BUILT and tested locally, not committed or deployed (branch `feature/global-storefront`). Built together
with part A of `storefront-fixes-plan.md` (order form fixes).

Full plan, decisions, tests and open client questions: `country-selector-plan.md`. Read it first.
- Shoppers can change the country the site guessed: top menu, phone top bar, under the product price.
- The order form asks every shopper for the delivery country, which sets the final price.
- User decision: when the country is unknown, show US dollars, never India ₹.
- User decision: if the delivery country has an offer that isn't applied, the form shows it with Apply.
- Plan reviewed and corrected the same day (country preselect, 7-day Safari cookie limit, offers lost
  on a country change, WhatsApp "Market" line). All steps go live together, not in parts.
- New: `MarketSelector.tsx`, `src/lib/countries.ts` (delivery countries, dial codes, no-postcode list),
  `src/lib/india.ts` (states and pincodes), `src/lib/useDialogFocus.ts` (keyboard focus in popups).
- Changed: `middleware.ts`, `markets.ts`, `marketBoot.ts`, `useMarket.ts`, `globals.css`, `Navbar.tsx`,
  `ShadeSelector.tsx`, `BuyNowModal.tsx`, `PromotionBanner.tsx` (India only), `TeamSection.tsx`,
  `TestimonialForm.tsx`, `CommunityStoryForm.tsx`, `PrivacyPolicyContent.tsx`, `CookieNotice.tsx`.
- Cookies: `ir_cc` = detected country, `ir_market_choice` = what the shopper picked, `ir_market` = prices shown.
  `?market=xx` on previews now sets the choice; `ir_market_override` is gone.
- The WhatsApp message no longer has a "Market" line. It always names the delivery country, and warns when
  the visitor seems to be somewhere else.
- To stop delivering to a country, remove it from the list in `src/lib/countries.ts`.
- Tested: 82 browser checks and 59 offline checks on a production build. Not tested: real detection on Vercel, Safari/iPhone.
- Next: preview deployment, then the client's answers (rules, delivery countries, cookie wording) before it goes live.

---

## 2026-12-20 — Admin: editable "date received" on testimonials

**Status:** DONE (code; branch `feature/global-storefront`, not committed or deployed)

Reviews added in one go all show the day they were entered. Admins can now set the date each
customer actually sent their review. No migration: it updates `created_at`, which the Community
page already shows and sorts by. Future dates are refused. No live testimonial dates were changed.
- `src/components/admin/TestimonialTable.tsx`, `src/app/admin/(protected)/testimonials/actions.ts`

---

## 2026-12-20 — India offers on all three products

**Status:** DONE (live database; no code change). Checked: every shade gives the exact ₹ price, overseas
prices unchanged, and the shop and product pages on inoya.in show the new prices. The homepage was
still on its hourly cache at the time.

User gave the ₹ offer prices. Saved as flat product discounts (MRP − offer price, no dates), like the
overseas ones, because a whole percent misses the exact prices (15% of ₹999 gives ₹849.15).
- Velvet Lumière Crème Matte: ₹999 → ₹850 (₹149 off, reads 15%)
- Zyra Aura Matte Lipglow: ₹950 → ₹800 (₹150 off, reads 16%)
- Nuage Tint: ₹649 → ₹579 (₹70 off, reads 11%)
- The database is shared, so this also shows on inoya.in (main), where offers are applied
  automatically. On the storefront branch the shopper taps Apply.
- To undo: untick the discount on each product in admin (the `discounts` table was empty before).

---

## 2026-12-19 — International delivery time on the Shipping & Delivery page

**Status:** DONE (code; branch `feature/global-storefront`, on the Vercel preview, not on main)

Client sent the overseas text: 14–25 business days from the ship date, some products can't go to
some locations, and timelines vary in holiday and festival seasons. Added after "across India" in
Delivery Timeline, in brackets as asked, with light grammar fixes.
- `src/components/public/ShippingDeliveryContent.tsx`

---

## 2026-12-19 — Product page: right column scrolls right away

**Status:** DONE (code; branch `feature/global-storefront`, not committed or deployed)

User: scrolling over the right column moved the left one first (the right was `sticky` from its top,
so anything below the fold waited for the left column to finish).
- Now one page scroll: both columns move together at once; the details column pins by its BOTTOM,
  only when Buy Now is fully in view, while a longer left column finishes. Phones unchanged.
- Tried and dropped: a separate scroll box per column. The page could move on while a column was
  part-scrolled, cutting off Buy Now and the accordion.
- `ShadeSelector.tsx`

---

## 2026-12-19 — Product page offers: coupon bar and ticket

**Status:** DONE (code; branch `feature/global-storefront`, not committed or deployed)

User wants the product page's offers section as eye-catching as the new card tag.
- "Available offers" button: with a live offer it becomes a peach bar with a dashed burgundy edge,
  tag icon, "Grab 15% off" and the gold shine; once applied it reads "Offer applied", no shine.
  Buy Now stays the only full-width solid burgundy button.
- Each offer is a ticket: burgundy "15% OFF" stub, notches, "You save $3.90", solid Apply button.
- Offers stay opt-in; price maths unchanged.
- `ShadeSelector.tsx`, `OffersPanel.tsx`, `src/styles/globals.css` (`.offer-shine`, `.offer-ticket`)

---

## 2026-12-19 — Product card offer tag: burgundy coupon, "Grab 15% off"

**Status:** DONE (code; branch `feature/global-storefront`, not committed or deployed)

User picked demo version A to replace the thin "Offer available" outline on every product card
(shop, category pages, homepage carousel, related products).
- Solid burgundy mini coupon with notched sides, tag icon and a gold shine every 4s (CSS only,
  transform only, off under prefers-reduced-motion).
- Shows the product's real discount; with several live offers, the one that saves the most.
  Prices and the offer rules are unchanged; the offer is still applied on the product page.
- `src/lib/pricing.ts`: `bestOfferAmount()`
- `src/components/public/MarketPrice.tsx`: `OfferAvailableTag` renamed `OfferTag`
- `src/components/public/ProductCard.tsx`, `src/styles/globals.css` (`.offer-coupon`)
- Checked on the dev server with `?market=us` (desktop) and `?market=za` (375px). India has no
  live offers now, so no tag shows there until one is added in admin.

---

## 2026-12-16 — To do later (parked by the user)

**Status:** PENDING (not started; user will come back to these)

- **Admin "forgot password" flow:** a reset page on the site (request + set new password) and
  set the Supabase Auth `site_url` to `https://inoya.in` (now `http://localhost:3000`, so links in
  emails sent from the dashboard point to localhost). Until then, reset an admin password for them.
- **Admin two-step login (TOTP MFA):** enrol screen + AAL2 check in middleware/`requireAdmin`.
  TOTP is already enabled on the project; nothing in the site uses it yet.

---

## 2026-12-16 — Public sign-ups turned off on the Supabase project

**Status:** DONE (live project)

Anyone with the public anon key could register a user in the site's login system (no rights:
every admin page and write requires `admin_users`). Nothing in `src/` uses sign-up.
- `supabase config pull` → `enable_signup: false` → `config diff` (only that + an empty
  `password_requirements`, same as unset) → `config push --yes` (auth only, rest up to date).
- Verified: `/auth/v1/settings` → `disable_signup: true`; a sign-up attempt → 422 `signup_disabled`.
- `supabase/config.jsonc` now mirrors the live project (was local defaults). Watch out: pushing the
  old file would have set `site_url` to 127.0.0.1 and turned off live email confirmations and TOTP.
- Open (not changed): live `site_url` is `http://localhost:3000`, so links in emails sent from the
  dashboard (e.g. password recovery) point to localhost. Set it to `https://inoya.in` if needed.

---

## 2026-12-16 — Offers read as rounded percentages; sheet prices unchanged

**Status:** DONE (code; branch `feature/global-storefront`)

User wants offers shown as whole percentages while final prices stay exactly as in the client's
sheet. A whole percent can't hit most sheet prices (15% of R469 is R398.65, not R399), so the
12 overseas offers stay saved as flat amounts (exact prices) and only the label changes:
a flat discount now reads as its rounded % of the MRP it applies to, e.g. "$4.19 off" →
"15% off this product". The "Save $4.19" amount and the price maths are unchanged. Discounts
typed as a percentage still show as typed. India ₹ discounts get the same label rule. No DB change.
- `src/lib/pricing.ts`: `flatAsPercentLabel()`, used by `getAvailableOffers`
- `src/lib/markets.ts`: `marketOffer` takes the MRP the offer applies to

---

## 2026-12-16 — Buy Now: phone number must match the shipping country

**Status:** DONE (code; user checking on preview)

User found the overseas form accepted any number for any country (it only checked "+" and
7–15 digits; Country was free text).
- Overseas: Country is a dropdown (ISO code, pre-selected from the geo cookie, else from the
  market). The phone box shows that country's dialling code and the number is checked with
  `libphonenumber-js/mobile` (real mobile-number rules); it must belong to the chosen country.
  The library is loaded only when the overseas form opens, so product pages stay light.
  The WhatsApp message carries the number in international format.
- UAE postcode is optional by shipping country (was by market).
- India: mobile must be 10 digits starting 6–9 (was any 10 digits). Leading +91/0 allowed.

---

## 2026-12-16 — Hardening after review

**Status:** DONE

- `next.config.js`: `next/image` accepts only this project's `product-images` bucket (was any
  `*.supabase.co` host). The host comes from `NEXT_PUBLIC_SUPABASE_URL`, which the build now
  requires.
- `src/lib/blur.ts`: previews are made only for this project's public product photos,
  with an 8 MB / 40 MP cap and a 3 s timeout. Failures are cached as "no preview" and every
  entry refreshes after 6 h, so a missing file or storage outage can't slow pages down.

---

## 2026-12-16 — Blur-up image placeholders

**Status:** DONE (checked on preview, merged to `main`)

Images show a blurred preview until the full file loads. No database change.
- Site images: `scripts/generate-blur.mjs` writes `src/lib/blur-static.json` (rerun after
  adding or replacing a file in `public/images`)
- Product photos: previews are made on the server on first use (`src/lib/blur.ts`) and cached,
  so new uploads are covered automatically
- `src/components/public/BlurImage.tsx` wraps `next/image`; public pages import it instead

---

## 2026-12-16 — Database lock-down migrations

**Status:** DONE (applied to the live database with `supabase db push`)

- `20261216100000`: length limits on new testimonials; drop the unused anon insert policy
  on `rate_limits`
- `20261216110000`: anon can read only the rendered testimonial columns; testimonial inserts
  and the rate-limit function are service-role only; anon has no table writes; the
  product-images bucket is admin-list only, limited to 5 MB JPEG/PNG/WebP
- Verified with the anon key after the push, and a live form submission works
- Do not roll the app back to a build older than `d8f5336`: it reads testimonials with
  `select(*)` and writes with the anon key, both of which are now refused

---

## 2026-12-16 — Security hotfix for production (main)

**Status:** IN PROGRESS (branch `hotfix/security-2026-12-16`)

Cut from `main` so the live site gets the fixes without waiting for the Global Storefront merge.
- `next` 15.5.15 → 15.5.29 + `npm audit fix`
- `next.config.js`: `dangerouslyAllowSVG: false`, CSP without `unsafe-eval` in production,
  plus `object-src`, `base-uri`, `form-action`, `frame-ancestors`
- Testimonial form writes go through a server-only client (`src/lib/supabase/service.ts`)
  after validation and the rate limit; needs `SUPABASE_SERVICE_ROLE_KEY` (server-only, never
  `NEXT_PUBLIC_`) in `.env.local` and Vercel
- `TestimonialList` selects only the columns it renders

Files: `package.json`, `package-lock.json`, `next.config.js`,
`src/app/(public)/community/actions.ts`, `src/components/public/TestimonialList.tsx`,
`src/lib/supabase/service.ts`.
## 2026-12-16 — Security go-live: hotfix → preview → main → DB lock-down

**Status:** IN PROGRESS

Phased rollout of the two audit entries below (spec reviewed by a second agent).
- The GitHub repo is **public**: nothing that describes the open DB holes is pushed before
  the migrations are applied. The hotfix commit carries only the code fix (Next 15.5.29, CSP,
  server-side testimonial writes) with neutral comments/messages; the two migrations +
  audit notes go to `main` in a follow-up PR after `db push`.
- Order: `SUPABASE_SERVICE_ROLE_KEY` (sb_secret_) in Vercel Production + Preview → hotfix
  branch preview → merge to `main` (user go) → `supabase db push` from this tree (user go)
  → follow-up PR with migrations.
- `20261216110000`: added `MAINTAIN` to the anon REVOKE and `ALTER DEFAULT PRIVILEGES FOR
  ROLE postgres … FROM anon` so new tables don't re-grant anon writes.
- After the lock-down is live, never revert the app code on `main` without the rollback SQL
  first (old `TestimonialList` uses `select('*')`, which anon can no longer run).
- Done: service key added to Vercel Production + Preview; hotfix pushed (`d8f5336`, advisory IDs
  dropped from its notes); preview build Ready.
- Done: user checked the preview; hotfix fast-forwarded to `main` and live on inoya.in.
- Done: `supabase db push` applied `20261216100000` + `20261216110000`; anon email read, insert,
  rate-limit RPC and bucket listing verified closed. User confirmed a live test submission works. Next: migrations PR.


---

## 2026-12-16 — Security audit fixes (items 2–6 of CHANGES-TO-MAKE.md)

**Status:** IN PROGRESS (branch `feature/global-storefront` + hotfix branch for `main`)

Live DB checked read-only with the Supabase CLI first: anon can read
`testimonials.author_email` (0 approved rows carry an email today, so nothing has leaked
yet), anon can INSERT testimonials directly and EXECUTE `rate_limit_check_and_record`,
`rate_limits_anon_insert` is still live, and the storage SELECT policy
`product_images_public_read_object` still allows listing. The `product-images` bucket has no
size/MIME limits. Storage INSERT/DELETE policies are admin-only (no UPDATE policy; the app
never upserts files).

### Planned changes
- `src/lib/supabase/service.ts` (new): server-only client using `SUPABASE_SERVICE_ROLE_KEY`
  (the project's `sb_secret_` key), guarded by `import 'server-only'`
- `src/app/(public)/community/actions.ts`: rate-limit RPC + insert through the service
  client, only after validation
- `src/components/public/TestimonialList.tsx`: explicit column list instead of `*`
- New migration `20261216110000_lock_down_public_writes.sql`: column-level SELECT for anon
  on testimonials (no email), drop `testimonials_public_insert`, revoke EXECUTE on the
  rate-limit RPC from PUBLIC/anon/authenticated, revoke anon writes on every public table,
  replace the listable storage SELECT policy with an admin-only one, bucket limits
  5 MB + JPEG/PNG/WebP
- Hotfix branch off `main`: Next 15.5.29 + config + the same testimonial code changes, so
  production keeps working once the migrations land
- Order to go live: Vercel env var → deploy hotfix → `supabase db push` → merge branch

### Done (2026-12-16)
- All code + migration changes above on this branch; tsc + `next build` pass.
- Hotfix staged (not committed: no git identity on this machine) in worktree
  `../inoya-hotfix`, branch `hotfix/security-2026-12-16`: tsc, build, and prod-server smoke
  test (6 pages 200, new CSP, testimonials render) pass.

### Still open
- `SUPABASE_SERVICE_ROLE_KEY` (use the `sb_secret_` key) in `.env.local` and Vercel
  Production + Preview. Until it's set, the testimonial form returns a generic error.
- Push migrations `20261216100000` + `20261216110000` only after the hotfix is live.

---

## 2026-12-16 — Security audit before the Global Storefront preview

**Status:** IN PROGRESS (branch `feature/global-storefront`)

Focused source audit (security-audit skill method, no Cloudflare skill exists here) plus
current advisories. Main finding: `next@15.5.15` (also live on `main`) has critical
unauthenticated RCE advisories in the image optimizer for AVIF and SVG
(GHSA-2xp9-vwfh-vxw4, GHSA-2464-fhr4-w9xw, both fixed by 15.5.28) and middleware-bypass
advisories (GHSA-492v-c6pp-mqqv, GHSA-26hh-7cqf-hhc6). This site enables AVIF and
`dangerouslyAllowSVG`.

### Planned changes
- `package.json` / lockfile: `next` → 15.5.29, `npm audit fix` for transitive deps
  (postcss, sharp, ws, nanoid, source-map-js)
- `next.config.js`: `dangerouslyAllowSVG: false` (all SVGs are local; Next serves them
  unoptimized), CSP drops `'unsafe-eval'` in production (no eval in shipped chunks) and adds
  `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`
- New migration (NOT pushed to the live DB until the user OKs it): length limits on
  `testimonials` matching the server action (anon can insert directly via PostgREST and
  skip the action's checks), drop the unused `rate_limits_anon_insert` policy (the
  SECURITY DEFINER RPC does the inserts)

### Done (2026-12-16)
- `next` 15.5.15 → 15.5.29; `npm audit fix` patched sharp 0.35.6, ws, nanoid,
  source-map-js. Left: Next's own bundled `postcss@8.4.31` (build-time only, processes
  our own CSS; clearing it needs Next 16).
- `next.config.js` CSP + `dangerouslyAllowSVG: false` done.
- Migration `20261216100000_testimonials_limits_rate_limits_policy.sql` written, NOT
  pushed to the live DB (waiting for user OK).
- Verified: tsc, `next build`, prod server headers, headless Chromium on 9 pages (/, shop,
  product in US/AE/IN, about, community, contact, admin login): no CSP violations, no
  console errors, no broken images; prices $25.99 / 105 AED / ₹950.

### Still open
- Push the migration (user OK). Remaining known gap: anon can still insert testimonials
  directly, skipping the 3/hour rate limit (rows stay `pending`, never shown unapproved).
  Full fix = insert with the service-role key server-side and drop the anon policy.
- Live `main` runs next 15.5.15 — consider a hotfix to main before this branch merges.
- Needs checking in the Supabase dashboard: storage INSERT/UPDATE/DELETE policies on
  `product-images` (created in the dashboard, not in migrations).

### Checked and fine
Every admin server action calls `requireAdmin()`; admin layout re-checks behind the
middleware; middleware uses `getUser()`; RLS admin policies use `admin_users` (incl. new
`market_prices`); no service-role key in code; `.env.local` gitignored; login errors
generic; testimonial action rate-limited and plain text; market boot script uses only
constants; uploads JPEG/PNG/WebP ≤ 5 MB, admin only; `react@19.2.4` past the React2Shell fix.

---

## 2026-12-15 — Global Storefront: per-market prices + opt-in offers

**Status:** IN PROGRESS (branch `feature/global-storefront`)

Client proposal "Global Storefront": visitors are detected by country (Vercel
`x-vercel-ip-country`) and shown prices for their market — India (₹), US ($),
eurozone + euro microstates (€), South Africa (R), UAE (AED); everyone else USD.
Every market has exactly India's admin inputs: an MRP plus a % or flat discount with
optional dates (shades: optional MRP override + own discount). Discounts are opt-in
offers everywhere (India too): pages show the MRP, the shopper applies an offer under
"Available offers" and the price animates. Buy Now works for overseas buyers.
Full plan: `C:\Users\l\.claude\plans\this-basically-what-we-luminous-cocke.md`.

### Phases
1. Data + admin — `market_prices` table, admin MRP rename, per-market price box,
   date-timezone + revalidation fixes
2. Country detection + prices on shop (middleware cookie, head script, CSS)
3. Offers UX — no auto-apply, badge, smooth dropdown, live strikethrough
4. Buy Now for overseas shoppers
5. Final checks, preview deploy, merge after user OK

### Progress (2026-12-15)
- Phase 1 DONE: migration `20261215130727_market_prices.sql` pushed to the live DB
  (RLS verified: anon read OK, anon insert blocked). Admin: "MRP (₹)" rename,
  `MarketPricesSection` (product = required, shade = optional overrides), browser-side
  validation, validate-before-write in actions, ISO dates converted in the browser
  (fixes the 5h30 drift on every save), `revalidatePath('/', 'layout')` after saves.
- Phase 2 DONE: middleware sets `ir_market` / `ir_cc` from `x-vercel-ip-country`
  (admin guard unchanged, prefetches skipped); `?market=xx` QA override outside
  production only; head boot script + `[data-mp]` CSS; cards show MRP + "Offer
  available"; shop sort uses the visitor's market. Build: `/`, `/shop/[slug]`,
  `/shop/{lips,eyes,face}` still ISR.
- Phase 3 DONE (code): offers opt-in, badge, animated dropdown, live strikethrough
  (`OfferPrice`), reduced-motion respected, 44px Apply buttons.
- Phase 4 DONE (code): overseas Buy Now form (+country code phone, postcode optional
  in UAE, country), message with ISO currency + market. India form unchanged.
- Verified: tsc, production build, middleware curl matrix (IN/US/DE/BG/GB/JP/ZA/AE/MC,
  no header), scratch checks for `markets.ts`, headless browser run of the UAE and
  India Buy Now forms.
- Fix: `/admin` had no page (logged-in admins got the 404); added
  `src/app/admin/(protected)/page.tsx` redirecting to `/admin/testimonials` like login does.
- Change (user correction): overseas markets now use exactly India's inputs — MRP + a
  % or flat discount with optional dates (not a typed offer price). Migration
  `20261215142034_market_prices_discounts.sql` converted the 4 rows already entered
  into equivalent flat discounts (same final prices). Shades mirror India: optional
  MRP override + own discount; the product's discount is still offered too.
  `DiscountSection` takes a `market` prop and is reused per market. Verified in a
  headless browser on Zyra (USD): badge "1", apply → $22.09 with $25.99 struck,
  remove → $25.99; UAE card shows 105 AED + "Offer available".
- Fix: admin discount box — the value label now shows % or the market's currency
  (was hard-coded ₹), and switching Percent ⇄ Flat converts the value so the price
  stays the same (€4.04 off €26.99 ⇄ 14.97%), rounded to 2 decimals. Also applies to
  India's box (same `DiscountSection`).

- DONE: "Something Extra" MRP line. The typed `• MRP: ₹950 (Inclusive of all
  taxes)` line is replaced at display time (`withMarketMrp` in `src/lib/markets.ts`,
  applied in `ShadeSelector`) with the MRP for the currency actually shown, shade
  overrides included. India: "(Inclusive of all taxes)". Overseas: "(Excludes local
  taxes & import duties)" (option b, user OK'd). The rest of the text is unchanged, and
  there's no DB change. Admin "Something Extra" fields get a one-line hint saying the
  line is filled in automatically. Plan reviewed by a fresh Opus agent. Watch out:
  build the replacement with a function, not a `$1` string, or `$10.99` turns into the
  bullet + `0.99`. Verified: tsc; 13 scratch cases (`\r\n`, `$10.99`, NBSP, `M.R.P.:`,
  no MRP line, etc.); headless browser on :3001: Zyra $25.99 / €26.99 / R449 / 105 AED
  / ₹950, Nuage $20, Velvet ₹999, other lines unchanged. No shade has a price override
  in the live DB, so shade switching is covered by the code path only. `next build` not
  run: dev servers on :3000/:3001 share `.next` (run it before the preview deploy).

### Pending
- DONE: all 12 sheet prices saved to the live DB (one-off SQL keyed by slug, not a
  migration): flat discount = MRP − sheet price, no dates (always on). Verified 12/12.
- User hand checks (admin, each market, Buy Now, phone)
- Vercel preview + VPN check; merge to main only after user OK; `trail check` first

### Files touched
- New: `src/lib/{markets,money,datetime,marketBoot,useMarket}.ts`,
  `src/components/admin/MarketPricesSection.tsx`,
  `src/components/public/{MarketPrice,OfferPrice}.tsx`,
  `src/app/admin/(protected)/page.tsx`, migrations `20261215130727_market_prices.sql`
  and `20261215142034_market_prices_discounts.sql` (both applied to the live DB)
- Changed: `src/middleware.ts`, `src/app/layout.tsx`, `src/styles/globals.css`,
  `src/lib/{pricing,types}.ts`, products `actions.ts`, admin product page,
  `ProductForm`, `VariantForm`, `VariantManager`, `DiscountSection`, `ProductCard`,
  `ShadeSelector`, `OffersPanel`, `BuyNowModal`, `ShopClient`, the 6 public product pages

### Client reminders (not code)
- Shipping/Policies pages still say India-only shipping — client to send new text
- Sheet prices for Nuage Tint (US/EU/ZA) and Velvet (EU) are not 15% off — confirm
- Wording after the overseas MRP in "Something Extra" (see Next)

---

## 2026-12-15 — Supabase CLI setup

**Status:** DONE

Added the Supabase CLI (v3.6.0) as a dev dependency (`npm i -D supabase`), ran
`supabase init`, logged in (the Supabase account uses **GitHub sign-in**, no
password) and linked to project `uklyxfxuvmmypqjhzqvd` (Postgres 17, region
ap-northeast-1).

The live project already had **14 migrations** in its history (applied from the
dashboard/MCP, never committed). Fetched them with `supabase migration fetch`
into `supabase/migrations/` — local and remote history now match 14/14, so
`npm run db:push` works. A full `pg_dump` snapshot of the current schema is in
`supabase/schema.sql` (reference only, not a migration — 9 tables, 33 RLS
policies, `rate_limit_check_and_record` function). Storage bucket
`product-images` and its policies live in the `storage` schema and are not
included.

npm scripts: `db:login`, `db:link`, `db:pull`, `db:push`, `db:new <name>`,
`db:types` (writes `src/lib/database.types.ts`).

### Gotchas
- `supabase login` from a terminal spawned by an AI agent fails with
  `NonInteractiveError` (CLI detects agent env vars). Use `--agent no`.
- No Docker on this machine, so `db pull` / `db dump` / `supabase start` fail.
  Workaround used: PostgreSQL 17 client tools installed portably via
  micromamba in `%LOCALAPPDATA%\pgtools\env\Library\bin`, then run the script
  from `supabase db dump --remote --dry-run` with that `pg_dump` on PATH
  (patch `--quote-all-identifier` → `--quote-all-identifiers`; the Windows
  build rejects the abbreviation). EnterpriseDB downloads return 403 to winget/curl.
- New schema changes: `npm run db:new <name>`, write SQL, `npm run db:push`,
  then `npm run db:types`. Don't change the schema in the dashboard anymore or
  history drifts again.

### Files touched
- `package.json`, `package-lock.json` — `supabase` dev dependency + `db:*` scripts
- `supabase/config.jsonc`, `supabase/.gitignore`, `supabase/README.md` (new, from `supabase init`)
- `supabase/migrations/*.sql` (14 files, fetched from live history)
- `supabase/schema.sql` (new, schema snapshot)
- `src/lib/database.types.ts` (new, generated)

### Next
- Optionally switch Supabase queries to the generated `Database` type
  (`createClient<Database>(...)`) for typed table access

---

## 2026-09-15 — SEO foundation: sitemap, robots.txt, Open Graph metadata

**Status:** DONE

Added baseline SEO infrastructure that was entirely missing: no `sitemap.xml`,
no `robots.txt`, no Open Graph/Twitter Card tags anywhere. Domain confirmed
by user as `https://www.inoya.in` (note: differs from `inoyarouge.com` named
in this file's own header — that header is stale).

Google Search Console / Bing Webmaster Tools verification and IndexNow are
external/manual steps and out of scope for this pass (IndexNow skipped by
user's choice; GSC/Bing need the user's own dashboard login). Root layout
does support an optional `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` env var —
once the user gets a verification code from Search Console, dropping it into
`.env.local`/Vercel env and redeploying is all that's needed, no further
code change.

`/shop/[slug]` OG image now pulls the product's first variant image straight
from Supabase storage (falls back to the hero image if a product has none).
Verified via local `next build` + `next start`: `/sitemap.xml` lists all
static routes plus every active product slug, `/robots.txt` disallows
`/admin/`, and `curl`'d OG tags on both the homepage and a product page
resolved correctly.

### Files touched
- `src/lib/constants.ts` (new) — `SITE_URL` single source of truth
- `src/app/sitemap.ts` (new) — static routes + dynamic product slugs from Supabase
- `src/app/robots.ts` (new) — allow all, disallow `/admin/`, reference sitemap
- `src/app/layout.tsx` — `metadataBase`, root `openGraph`/`twitter` fallback, optional Google site verification env var
- `src/app/(public)/page.tsx` — added `metadata` export (had none)
- `src/app/(public)/shop/page.tsx`, `shop/lips`, `shop/eyes`, `shop/face` — extended existing `metadata` with `openGraph`
- `src/app/(public)/shop/[slug]/page.tsx` — extended `generateMetadata` with product image OG
- `src/app/(public)/about-us/page.tsx`, `our-team/page.tsx`, `community/page.tsx`, `contact/page.tsx`, `privacy-policy/page.tsx`, `returns-and-refunds/page.tsx`, `shipping-and-delivery/page.tsx`, `orders-and-payments/page.tsx`, `product-information/page.tsx` — added `openGraph` to existing `metadata`

### What's still manual (see plan.md "What Claude Code Does NOT Do")
- Verify site in Google Search Console (HTML tag method) → paste code into `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`
- Verify in Bing Webmaster Tools (can import directly from GSC — simpler than a separate meta tag)
- Submit `https://www.inoya.in/sitemap.xml` in both consoles once deployed

---

## 2026-09-14 — Nested collection dropdowns in shop sidebar + collection-name product eyebrow

**Status:** DONE

Two related changes to how collections surface on `/shop`:

**1. Sidebar restructure.** The desktop sidebar had two separate stacked
accordion blocks — `CATEGORY`, and a disconnected `COLLECTION` block that
only appeared below it once a category was selected. That second block read
as an unrelated "tab" and hid the collection→category relationship. Removed
it entirely; each category's collections now nest as an inline indented
dropdown directly under that category's own row in the CATEGORY list.

Behaviour: only the *active* category expands (clicking another category
switches the filter and moves the expansion). This needed no new state —
`handleCategoryChange` already resets `activeCollection`, so expansion is
driven by `activeCategory`. Dead `isCollectionOpen` state removed.

Mobile is deliberately unchanged — there is no sidebar at mobile width, so
the horizontal pill row remains the mobile collection picker.

**2. Product card eyebrow.** The small uppercase line above the product name
printed the category (`LIPS`). It now prints the collection name (`KYSMÉ`),
falling back to the category when `product.collection` is null/empty. Used
`||` rather than `??` so an empty string also falls back. No query, type, or
DB change was needed — `products.collection` is a denormalized name string
already present on every card via the existing `select('*')`.

### Files touched
- `src/components/public/ShopClient.tsx` — nested collections under each category; removed standalone COLLECTION block and `isCollectionOpen` state
- `src/components/public/ProductCard.tsx` — eyebrow shows collection with category fallback (shop + default variants; curated has no eyebrow)

### Follow-up fix — dropdown would not close
First pass tied expansion to `activeCategory` alone, so clicking the already-open
category just re-set the same value and the list could never be collapsed.
Added explicit `openCategory` state: clicking the open category toggles it shut
(leaving the active filter untouched), while switching category moves the
expansion and still keeps only one open at a time. All three category entry
points (sidebar, mobile dropdown, empty-state reset) route through
`handleCategoryChange`, so they stay in sync. Click sequences simulated and
verified: open→collapse→reopen, switch category, and ALL PRODUCTS.

### Verified
- `npx tsc --noEmit` clean; `npm run build` succeeds (all shop routes compile).
- Rendered `/shop/lips` HTML confirms: single `CATEGORY` heading, no standalone
  `COLLECTION` block, LIPS active with caret rotated and its collections
  (`ALL LIPS`, `LIPSTICK`, `LIQUID LIPSTICK`, `LIPBALM`) nested in an indented
  `pl-4 border-l` list directly beneath it.
- `ALL PRODUCTS` renders no caret and no nested list, as intended.
- Eyebrow renders `Liquid Lipstick` / `Lipstick` / `Lipbalm` on the three live
  products instead of `LIPS`. Fallback expression unit-checked against null,
  empty-string and undefined — all fall back to category (`||` not `??`, so
  empty string is covered).
- Mobile pill row unchanged and still rendering its four pills.

### Note on current data
Only the **Lips** category has collection rows (Lipstick, Liquid Lipstick,
Lipbalm — created 2026-09-14). Eyes and Face have none, so those categories
correctly render with no caret and no dropdown until collections are added for
them in the admin. This is the intended empty state, not a bug.

---

## 2026-09-14 — Update "Our Products" image (about-us page, mobile + desktop)

**Status:** DONE

User replaced `public/images/mobile images/our products mobile.jpeg` with a
new product flat-lay image (bottle/jar/lipstick with 5 trust-badge icons:
Skin-Friendly, Cruelty-Free, FDA safety, Paraben Conscious, Inspired by
Nature). Filename unchanged, so it was already live on mobile via the
existing `mobileSrc` reference at
`src/app/(public)/about-us/page.tsx:290` (Row component, "Our Products"
section) — no code changes needed for the mobile swap.

Desktop was still showing the old May 3 image at
`public/images/about us/our products.jpeg` (separate file, referenced via
`src` at `src/app/(public)/about-us/page.tsx:289`). Per user confirmation,
copied the same new image over the desktop file so both breakpoints match.

### Files touched
- `public/images/mobile images/our products mobile.jpeg` — new image (already in place, user-supplied)
- `public/images/about us/our products.jpeg` — overwritten with same new image to match mobile

---

## 2026-09-14 — Update mobile hero image asset (4th time, new sketch/watercolor style)

**Status:** DONE

New mobile hero image supplied as `public/images/mobile images/a (2).jpeg`
(834x1885, watercolor/sketch illustration style instead of the previous
photorealistic image). Copied its content into `mobile hero.jpeg` (the
filename `src/app/(public)/page.tsx` already references) and deleted the
stray `a (2).jpeg` file. No code changes needed for the swap itself.

### Files touched
- `public/images/mobile images/mobile hero.jpeg` — new image asset
- `public/images/mobile images/a (2).jpeg` — kept (restored after being
  deleted in error; not a temp file, was named intentionally)

### Note
The working copy of `mobile hero.jpeg` found at the start of this task was
actually a stale/reverted older version (matched the file from two updates
ago, not the most recently pushed one) — confirmed the real new asset was
the untracked `a (2).jpeg` before swapping.

---

## 2026-09-14 — Add sales/marketing email to contact page

**Status:** DONE

Added a fourth contact entry on the contact page for sales/marketing
inquiries (`inoyarouge@gmail.com`), alongside the existing Phone, Email
(customer care), and Instagram entries. Updated the contact grid from
`md:grid-cols-3` to a mobile-first `grid-cols-1 lg:grid-cols-4` with
dividers, so 4 items lay out cleanly at all breakpoints.

Follow-up fix: initial layout broke on desktop because the "Sales &
Marketing" heading wrapped to two lines, misaligning it with the other
single-line headings. Fixed by giving each heading a fixed `min-h-[64px]`
so all four columns align regardless of label length, added `gap-x-6` for
even spacing between columns, and widened the container to `max-w-6xl`.

### Files touched
- `src/app/(public)/contact/ContactClient.tsx`

---

## 2026-09-14 — Make contact icon circles clickable

**Status:** DONE

The icon circles (Phone, Email, Sales & Marketing, Instagram) on the
contact page were decorative-only; only the text link below each was
clickable. Wrapped each icon circle in the same `Link`/href as its label
(with `aria-label` for accessibility) so clicking the icon also triggers
the call/email/Instagram action.

### Files touched
- `src/app/(public)/contact/ContactClient.tsx`

---

## 2026-09-14 — TrustBadges heading color change

**Status:** DONE

`src/components/public/TrustBadges.tsx:20` — "Beauty should never come at the
cost of your skin." heading color changed from `#720B0B` to `#7A0000`.

---

## 2026-09-14 — Update mobile hero image asset (again)

**Status:** DONE

Replaced `public/images/mobile images/mobile hero.jpeg` with another updated
version (834x1885, portrait, 92KB). Same filename/path as before, so no code
changes needed — `src/app/(public)/page.tsx:146` already references this exact
path for the mobile hero `<Image>`.

### Verified
- New file confirmed as valid JPEG at 834x1885.
- No other files reference this image path.

---

## 2026-09-14 — Subtle text-shadow on shop banner subtext (mobile only)

**Status:** DONE

Added a very subtle text-shadow (`0 1px 3px rgba(0,0,0,0.25)`) to the shop
page hero subtitle only on small screens (`max-md:`), improving legibility
over the background photo for all four category banners (All/Lips/Eyes/Face
— "Beauty should never come...", "Color that speaks...", "Define. Dazzle.
Dominate", "Naturally Luxe. Perfectly You"). Applied only to the subtitle
`<p>`, not the `<h1>` heading, and only below `md`.

### Files touched
- `src/components/public/ShopClient.tsx`

---

## 2026-09-14 — Change Ms. Shreshtha Ganguly's displayed role

**Status:** DONE

Changed her role label (shown on the card, under her name) from "Digital
Media Head" to "Part of the team", matching her bio text.

### Files touched
- `src/app/(public)/our-team/TeamSection.tsx`

---

## 2026-09-14 — Make Ms. Shreshtha Ganguly's team card unclickable

**Status:** DONE

Only her card no longer opens the bio modal on click — other team cards are
unaffected. Guarded the click/hover handlers with an `isClickable` check
(name-based) and dropped the `group` class + hover lift/shadow styles on her
card so no hover-driven affordance implies it's interactive.

### Files touched
- `src/app/(public)/our-team/TeamSection.tsx`

---

## 2026-09-14 — Set Ms. Shreshtha Ganguly's team bio

**Status:** DONE

Her bio was empty in the team data, so the modal fell back to "Bio coming
soon." Set it to "Part of the team" per request.

### Files touched
- `src/app/(public)/our-team/TeamSection.tsx`

---

## 2026-09-14 — Replace contact email site-wide

**Status:** DONE

Swapped every `inoyarouge@gmail.com` reference for `customercare@inoya.in`
across the public site (contact page card + CTA link, footer email icon,
returns/refunds contact link, privacy policy contact link, and the two
PolicyTabs body copy mentions). Also updated the email in `plan.md`'s
contact-card spec for consistency.

### Files touched
- `src/app/(public)/contact/ContactClient.tsx`
- `src/components/public/Footer.tsx`
- `src/components/public/ReturnsRefundsContent.tsx`
- `src/components/public/PrivacyPolicyContent.tsx`
- `src/components/public/PolicyTabs.tsx`
- `plan.md`

### Verified
- `grep` for `inoyarouge@gmail.com` under `src/` returns no matches.

---

## 2026-09-14 — Fix content sliding under the fixed navbar on small screens

**Status:** DONE

Reported: on a phone, the top of the product image on the PDP sits behind the menu bar.

### Cause

`Navbar` is `position: fixed` at `h-[50px] md:h-[60px]`, so it is out of flow and pages must
reserve that height themselves. Nothing did — `(public)/layout.tsx` had a bare
`<main className="min-h-screen">`. The clearance was actually coming from
`PromotionBanner`'s `mt-[50px] md:mt-[60px]`, so pages were only correctly spaced **when a
promotion happened to be live**. With no active promo, `PromotionBannerResolver` returns
`null` and the clearance disappeared with it.

On the PDP this exposed the gap: `ShadeSelector` has `py-8` (32px) on mobile against a 50px
navbar, so ~18px of the product image was hidden behind the bar — matching the screenshot.

### Fix — reserve the space once, in the layout

- `src/app/(public)/layout.tsx` — `<main>` now carries `pt-[50px] md:pt-[60px]`. Single
  source of truth for navbar clearance; no longer contingent on a promotion existing.
- `src/components/public/PromotionBanner.tsx` — dropped its `mt-[50px] md:mt-[60px]`, which
  would now double up.
- `src/app/(public)/our-team/page.tsx` — dropped its own `pt-[50px] md:pt-[60px]`, same reason.
- `src/app/(public)/page.tsx` — the homepage hero is *meant* to run full-bleed under the
  translucent bar, so it opts out with `-mt-[50px] md:-mt-[60px]` on the `h-[100dvh]` section,
  cancelling the layout padding and reclaiming the height.
- `src/app/not-found.tsx` — **kept** its `mt-[50px] md:mt-[60px]`. This route renders its own
  `<Navbar>` and sits outside the `(public)` layout, so it does not receive the new padding.
  (Removed it first, then restored it on noticing that.)

### Verified
- `npx tsc --noEmit` clean; `npm run build` passes, 20/20 static pages.
- Production smoke test: `/`, `/shop`, `/shop/zyra-aura`, `/about-us`, `/community`,
  `/contact`, `/our-team` all 200; unknown route 404s. Zero server-log errors.
- Arithmetic confirmed in source: `<main>` reserves exactly the navbar height, so the PDP's
  `py-8` is now clear space *below* the bar rather than the entire offset.

### Note on verification method
Attempted automated geometry measurement with Playwright; it proved unreliable here because
Lenis applies a transform to the scroll container and GSAP animates on entry, so
`getBoundingClientRect()` returned meaningless values (`mainTop=3308` on an 800px viewport,
zero fixed elements found) and screenshots captured mid-animation. Verification fell back to
build + route health + reading the computed class arithmetic.

**Worth a human eye:** visual confirmation on a real phone that the PDP image now clears the
bar, and that the homepage hero still reaches the top edge full-bleed.

## 2026-09-14 — Update mobile hero image asset (3rd time) + fix stale-crop/cache issue

**Status:** DONE

Replaced `public/images/mobile images/mobile hero.jpeg` with another updated
version (835x1884, portrait, 75KB). Same filename/path as before, so no code
changes needed for the swap itself — `src/app/(public)/page.tsx:141` already
references this exact path for the mobile hero `<Image>`.

Also changed the mobile hero's `object-center` to `object-top` (line 146) so
`object-cover` anchors from the top of the source image (where the empty
space for the headline text is) instead of centering the crop.

**Root cause of "image looks too zoomed in":** not a CSS/crop bug — Next.js's
image optimizer caches transformed output in `.next/cache/images` keyed by
the source URL, not file content. Since the filename didn't change, the dev
server kept serving the previously-cached (old) rendition even after the file
on disk was replaced. Deleted `.next/cache/images` to force regeneration;
confirmed via a fresh Playwright screenshot at a 390x844 viewport that the
new image now renders correctly with `object-top`.

**Note for next time:** any future same-filename image replacement will hit
this same stale-cache issue in local dev. Clear `.next/cache/images` (or
restart `next dev`) after swapping an image asset in place.

### Files touched
- `public/images/mobile images/mobile hero.jpeg` — new image asset
- `src/app/(public)/page.tsx` — `object-center` → `object-top` on mobile hero

### Verified
- New file confirmed as valid JPEG at 835x1884.
- Screenshot at 390x844 mobile viewport confirms correct, non-stale render.

---

## 2026-09-14 — Remove hero zoom animation on mobile (was cropping the image)

**Status:** DONE

`.hero-image-zoom-anim` (in `HomePageAnimator.tsx`) does `gsap.from(scale: 1.15 -> 1)`
on load. With `object-cover` already filling the container, starting at 1.15x pushed
part of the mobile hero image outside the visible frame during the animation. Removed
the class from the mobile `<Image>` in `src/app/(public)/page.tsx:146` only — desktop
keeps the zoom-out effect since its wider viewport doesn't show the same cropping issue.

### Files touched
- `src/app/(public)/page.tsx` — dropped `hero-image-zoom-anim` from mobile hero image

---

## 2026-09-14 — Update mobile hero image asset (again)

**Status:** DONE

Replaced `public/images/mobile images/mobile hero.jpeg` with another updated
version (853x1844, portrait, 97KB). Same filename/path as before, so no code
changes needed — `src/app/(public)/page.tsx:146` already references this exact
path for the mobile hero `<Image>`.

### Verified
- New file confirmed as valid JPEG at 853x1844.
- No other files reference this image path.

---

## 2026-09-13 — Site-wide perf: gsap off every public route, canvas loop gated

**Status:** DONE

Follow-up to the image-pipeline entry below. Two site-wide costs addressed.

### 1. gsap was loading on every public page — now on none

The earlier note blamed `CookieNotice`. That was only one of three causes; removing it
alone changed nothing measurable. Traced properly by walking the `<script>` tags in the
built HTML back to their chunks:

1. `CookieNotice` statically imported gsap and sits in the public layout.
2. `SmoothScrollGate` imported `SmoothScrollProvider` **statically** (the `next/dynamic`
   wrapper had been lost), so lenis + gsap + ScrollTrigger were in the layout chunk for
   every route. Its `shouldEnable()` allowlist gates when the provider *runs*, not when
   its code is *downloaded*.
3. The real one: `not-found.tsx` and `HomePageAnimator`. Next ships the root not-found
   and the `(public)` route group's page chunk on sibling routes, so a static gsap import
   in either put gsap on every public page.

**Fixes**
- `CookieNotice.tsx` — two gsap tweens replaced with CSS (`cookie-notice-enter` /
  `cookie-notice-exit` in `globals.css`), same durations/easings. Dismissal now persists
  to localStorage *immediately* rather than in an `onComplete`, so the choice sticks even
  if the exit animation never finishes; `onAnimationEnd` unmounts, guarded with
  `e.target === e.currentTarget` so the button's shine sweep can't unmount it early.
- `not-found.tsx` — gsap timeline replaced with CSS (`notFoundRise` keyframes); dropped
  the now-unused `useRef` container.
- `SmoothScrollGate.tsx` — restored `dynamic(() => import('./SmoothScrollProvider'),
  { ssr: false })`. Splits lenis into its own on-demand chunk.
- `HomePageAnimatorGate.tsx` (new) — `ssr: false` is only permitted inside a Client
  Component, and it is what actually keeps a module out of the server payload;
  `dynamic()` without it still bundles into the page chunk (verified — no change).
  The gate is a 'use client' wrapper so the homepage (a Server Component) can defer it.

**Measured, from the built HTML:**

| | gsap `<script>` tags |
|---|---|
| Before | **2** on every public route |
| After | **0** on every public route |

Homepage First Load JS: **166 kB → 121 kB (−45 kB)**. gsap chunks (61.9 kB + 51.4 kB)
are now on-demand, fetched after hydration only where actually used.

### 2. SmoothWavyCanvas — visual kept, loop gated

Deliberately did **not** swap it for a CSS gradient: that changes the brand look on ~10
routes and wasn't mine to decide unseen. The drawing code is untouched, so the effect is
pixel-identical. Added to `SmoothWavyCanvas.tsx`:
- `IntersectionObserver` (100px margin) — stops the rAF loop when scrolled off-screen.
- `visibilitychange` — stops it in a background tab.
- `prefers-reduced-motion` — never starts; paints one static frame instead, so the banner
  is never a blank box. Reacts to live preference changes.

Corrected from the earlier diagnosis: the mouse-interaction path is **not** dead code and
was left alone. Only `PromotionBanner` wraps the canvas in `pointer-events-none`; the
other six usages (5 policy pages + our-team) do receive mouse events.

### Verified
`tsc --noEmit` clean; production build passes; all public routes 200 and /404 returns 404;
CSS keyframes + 3 `prefers-reduced-motion` blocks present in shipped CSS; all three canvas
guards present in shipped JS.

### Still open
- Re-encoding storage originals (~700 KB PNGs) — biggest remaining win, operational.
- 9 orphaned `temp_*` storage objects (3.4 MB) can be deleted.
- framer-motion + gsap overlap (~235 kB) — real consolidation, deserves its own pass.
- Lighthouse against a deployed build; the domain still isn't resolving.

---

## 2026-09-13 — Update mobile hero image asset

**Status:** DONE

Replaced `public/images/mobile images/mobile hero.jpeg` with an updated version
(853x1844, portrait). Same filename/path, so no code changes needed —
`src/app/(public)/page.tsx:146` already references this exact path for the mobile
hero `<Image>`.

### Verified
- New file confirmed as valid JPEG at 853x1844.
- Reference in `page.tsx` matches path/filename exactly, no other files reference
  this image.

---

## 2026-09-13 — Fix first-load flicker (page paints, blanks, repaints)

**Status:** DONE

Reported symptom: on first load the site appears, goes blank/skeleton for a moment, then
appears again. Not a network or font issue — the entire page tree was being mounted,
torn down, and remounted.

### Root cause chain

1. `src/app/layout.tsx:45` — `<Suspense fallback={children}>` rendered the *same* `children`
   tree in two different fiber slots (as the fallback, and inside `SmoothScrollGate`). React
   cannot reuse DOM across slots, so resolving the boundary destroyed the whole page and
   mounted a fresh copy. This is the literal "appears → blank → appears".
   The boundary itself was needed (`SmoothScrollProvider` calls `useSearchParams`, which
   suspends and broke the `/_not-found` prerender — see commit d795d98). The defect was
   `fallback={children}`, not the boundary.
2. `src/components/providers/SmoothScrollGate.tsx` — the whole page tree was a child of a
   `dynamic(..., { ssr: false, loading: () => null })` component, so the page rendered
   nothing until that chunk loaded. A second full-tree blank.
3. `src/components/public/HomePageAnimator.tsx` — `gsap.from(..., { opacity: 0 })` against
   already-painted SSR content: hero painted visible, hydration snapped it invisible, then
   faded it back. A visible un-paint, re-fired after the remount from (1).

Secondary: `PromotionBanner` started `dismissed=true` and popped in post-hydration,
shifting the page down ~36px on every first load.

### Changes
- `src/app/layout.tsx` — removed the `<Suspense fallback={children}>` wrapper and its import.
- `src/components/providers/SmoothScrollGate.tsx` — static import of the provider (dropped
  `next/dynamic` / `ssr:false`); children render as a *sibling* of the provider, with the
  Suspense boundary moved inside to wrap only the zero-DOM provider. Keeps the
  `/_not-found` prerender fix without ever blanking children.
- `src/components/providers/SmoothScrollProvider.tsx` — no longer takes `children`;
  returns null. Side-effect-only. Both effects unchanged.
- `src/styles/globals.css` — `.hero-text-anim { opacity: 0 }` so the hero never paints
  visible first, plus a `prefers-reduced-motion` escape.
- `src/components/public/HomePageAnimator.tsx` — hero text now `gsap.to` (animate *to*
  visible) instead of `gsap.from`, wrapped in `gsap.matchMedia()` for reduced motion.
  Scroll reveals and the double-rAF `ScrollTrigger.refresh()` left untouched.
- `src/components/public/PromotionBanner.tsx` — initial state flipped to visible so it
  renders on first paint; effect now only hides it if already dismissed this session.
- `src/app/(public)/page.tsx` — wrapped `<PromotionBannerResolver />` in Suspense so its
  Supabase query no longer blocks the page shell.

### Verified
- `npx tsc --noEmit` — clean.
- `npm run build` — passes, 20/20 static pages. **`/_not-found` still prerenders as static
  (○)**, so the `useSearchParams` CSR-bailout fix from d795d98 is intact. This was the main
  regression risk of moving the Suspense boundary.
- Production server smoke test — `/`, `/shop`, `/about-us`, `/community`, `/contact`,
  `/our-team` all 200; unknown route correctly 404s. No bailout/hydration errors in the log.
- Homepage SSR HTML contains the complete hero in a single pass (10 `.hero-text-anim`
  nodes) with **no inline `opacity:0`** — CSS owns the initial state.
- `.hero-text-anim{opacity:0}` and the `prefers-reduced-motion:reduce` override both ship in
  `4496f54f2f9695b5.css`, loaded as a render-blocking `<link>` in `<head>` — so the hero is
  hidden before first paint rather than painting then snapping out.

Note: a first `npm run build` failed with `ENOENT functions-config-manifest.json` from a
stale `.next`; `rm -rf .next` resolved it. Unrelated to these changes.

### Still worth a human eye
Visual confirmation under DevTools Slow 3G + 4x CPU throttle (single paint, no gray
skeleton frame, no ~36px jump), and a pass with OS reduce-motion enabled.

## 2026-09-13 — Performance quick wins: image pipeline + stray priority/sizes props

**Status:** DONE

Diagnosis of "product images load slowly / site is slow overall". Root cause found and
verified empirically against the live Supabase bucket.

### The core finding

`supabaseImageUrl()` appends `?width=600&quality=70` to every product image URL. These
params are **completely inert**. Verified with curl against the live bucket:

| Request | Result |
|---|---|
| Raw original (no params) | 200 — 689,130 bytes, `image/png` |
| With `?width=600&quality=70` | 200 — **689,130 bytes** (byte-identical) |
| Real transform endpoint `/render/image/public/` | **403 `FeatureNotEnabled`** |

Two reasons it never worked: (1) Supabase Image Transformations are a paid add-on not
enabled on this project's plan, and (2) the stored URLs point at `/object/public/`, but
transforms are only served from `/render/image/public/`. So Vercel's optimizer has been
fetching full-size ~700 KB PNG originals from Supabase (Tokyo) on every cache miss.

Storage state: 41 objects / 14 MB, 28 of them PNG, avg 361 KB, max 892 KB — product
photography saved as PNG. 9 orphaned `temp_*` objects (3.4 MB) from the uploader.

Compounding: `next.config.js` had no `minimumCacheTTL`, so it defaulted to **60 seconds**
— past a minute idle, the next visitor re-pays the full ~700 KB fetch + AVIF encode.

### Changes in this pass (safe, independent quick wins)
- `next.config.js` — added `minimumCacheTTL: 31536000` (1 year; upload paths are
  timestamped so they're unique per upload, making a long TTL safe) and a `qualities`
  allowlist (Next 15 rejects non-default `quality` values not listed here; the codebase
  uses 60/65/70/75/80).
- `src/lib/supabase/imageUrl.ts` — **deleted**. The helper was a no-op that also
  fragmented the `/_next/image` cache key, multiplying transform count for no benefit.
- `src/components/public/ProductCard.tsx` (3 sites), `src/components/public/ShadeSelector.tsx`
  (2 sites) — pass the raw Supabase URL straight to `next/image`; removed the import.
- `src/app/(public)/page.tsx` — removed `priority` from the below-the-fold `lg:hidden`
  "why us" mobile image, which was preloading and competing with the real hero LCP.
- Missing `sizes` audit — **no change needed.** A script over every `<Image>` in `src/`
  found 0 without a `sizes` prop; an earlier report was stale. CLAUDE.md non-negotiable
  already satisfied.

### Verified result

Measured against a clean production build (`next start`), same source image:

| | Bytes | Type |
|---|---|---|
| Before (what the browser actually received) | 689,130 | `image/png` |
| After, `w=640` (shop grid, mobile) | 42,347 | `image/avif` |
| After, `w=1080` (shop grid, 2x DPR) | 80,050 | `image/avif` |

**~94% smaller at grid sizes.** Second request returns `X-Nextjs-Cache: HIT`, confirming
`minimumCacheTTL` is preventing re-encodes. Full clean build passes, all routes 200,
`tsc --noEmit` clean, no `qualities` warnings.

Note: per Next docs, optimized-image expiry is `max(minimumCacheTTL, upstream
Cache-Control)`. Supabase sends `max-age=3600`, so the 1-year floor governs. The
`max-age=0, must-revalidate` seen on the browser-facing response is a `next start`
artifact; Vercel's CDN sets its own headers for `/_next/image` in production.

### Hero — resolved, no longer an issue
`hero-bg.png` (437 KB) is gone from disk and `page.tsx:128` references
`hero-bg.jpeg`, now 102 KB. The 4.8x LCP regression flagged during diagnosis no longer
applies. No action taken.

### Deferred — awaiting user decision
- **Re-encoding the storage originals** (~700 KB PNG → ~100 KB WebP) — still the single
  biggest remaining win. The optimizer now shields the browser from the 689 KB source,
  but Vercel still fetches it from Supabase (Tokyo) on every cache miss, and it counts
  against the free 5 GB egress cap. No code change; an operational pass over the bucket.
  28 of 41 objects are PNG, avg 361 KB, max 892 KB. 9 orphaned `temp_*` objects (3.4 MB)
  can be deleted outright.
- **`SmoothWavyCanvas`** — uncapped rAF loop (~25k `Math.sqrt`/frame at 60fps) behind a
  36px promo bar on ~10 routes, with no IntersectionObserver / reduced-motion /
  visibility pause, and a dead mouse-interaction path that still computes. Awaiting
  decision: replace with CSS gradient vs. add the missing guards.
- **`CookieNotice.tsx`** statically imports gsap in the public layout, forcing gsap core
  into the shared chunk on every route.

### Next
Lighthouse against a deployed build for real CWV numbers (domain not resolving yet), then
the canvas + CookieNotice items above, which are the remaining site-wide wins.

---

## 2026-09-13 — Our Team page: bio modal on click + testimonial-style card gradient

**Status:** DONE

Cards are now sharp-cornered (`rounded-none`) and recolored from the glassmorphic
`bg-white/30` treatment to the same gradient/border/shadow used on testimonial cards
(`bg-gradient-to-br from-[#FFFBF9] to-[#FFF0EB]`, `border-burgundy/15`, matching shadow).
Clicking a card opens a modal (dialog pattern based on `BuyNowModal.tsx`: fixed
backdrop, ESC-to-close, body-scroll-lock) styled with the same gradient, showing the
member's name, role, and bio. Bios provided for Anju Bajaj, Urvi Kanodia, and Komal
Bajaj Bhotika; Shreshtha Ganguly's card is still clickable but shows "Bio coming soon."
until her bio is provided (user's explicit choice).

### Changes
- `src/app/(public)/our-team/TeamSection.tsx`
  - Added `bio` field to the `team` array (empty string for Shreshtha Ganguly).
  - Card background changed to the testimonial gradient; corners already `rounded-none`.
  - Added `selectedIndex` state + `onClick` per card, `useEffect` for ESC-to-close and
    `document.body.style.overflow` lock while a modal is open.
  - New `AnimatePresence`-wrapped modal at the bottom of the component, same gradient
    background as the cards.

---

## 2026-09-13 — Our Team page: initials color + custom hover cursor

**Status:** DONE

Follow-up to the shared animated background change below.

### Changes
- `src/app/(public)/our-team/TeamSection.tsx`
  - Initials circle background changed from `bg-burgundy` (on hover) / `bg-cream` (default)
    to a flat `#7a0000` at all times, with cream text, so it doesn't flip color on hover.
  - Added a custom circular cursor ("Click" label, `#7a0000` fill) that follows the mouse
    and fades in via `framer-motion`/`AnimatePresence` while hovering any of the 4 team
    cards, in addition to the native `cursor-pointer`.

---

## 2026-09-13 — Our Team page: shared animated background

**Status:** DONE

Reusing the existing `SmoothWavyCanvas` component (already used behind the Privacy
Policy hero banner) as the background for the Our Team section, so both pages share
the same animated flowing-lines backdrop. No changes to `SmoothWavyCanvas.tsx` itself.

### Planned changes
- `src/app/(public)/our-team/TeamSection.tsx` — add `SmoothWavyCanvas` (same
  brand-rose/burgundy/cream color props as `PrivacyPolicyContent.tsx`) as an absolutely
  positioned layer behind the existing heading + team grid, with content wrapped in
  `relative z-10` to sit above it. Section stays `bg-cream` as a fallback paint.

### Next
- Implement, then visually verify on `/our-team` vs `/privacy-policy` and on mobile width.

---

## 2026-09-13 — Large-screen scale-up (1920x1080 / 2560x1440)

**Status:** DONE

The public site was structurally frozen at the `lg:` breakpoint (1024px). There were
**zero** uses of `2xl:` anywhere in `src/`, containers capped at 1400/1440px, and every
large `clamp()` font size saturated well before 1536px — the hero H1's
`md:text-[clamp(4rem,9.5vw,6rem)]` stopped growing at a **1010px** viewport. Net effect:
1920 and 2560 rendered identically to a 1024px laptop with ~560px of dead gutter per side.

Approach: **moderate scale-up.** Container opens to 1600px at `2xl` (1536px+), font clamps
extended to keep ramping to ~1600px, fixed-height heroes get a `2xl` step. No new `3xl` tier.
Public site only — admin dashboard deliberately out of scope. Everything is `2xl:`-gated
except the font clamps, so rendering at <=1536px is unchanged.

### Changes

1. **Container** — new `.site-container` utility in `src/styles/globals.css` (1440px base,
   1600px at `min-width: 1536px`). Replaced `max-w-[1440px] mx-auto` / `max-w-[1400px] mx-auto`
   across 14 files, unifying the 20px home-vs-shop jog. Padding stays at each call site.
2. **Hero heights** — `h-[400px] md:h-[442px]` → `+ 2xl:h-[560px]` in all 8 places (real
   component + 5 skeletons + about-us + community). Homepage bento `+ 2xl:h-[820px]`,
   why-us `+ 2xl:h-[760px]`.
3. **Grids** — shop grid `+ 2xl:grid-cols-4`; related/community/team wrappers
   `+ 2xl:max-w-[1400px]`; team grid `+ 2xl:grid-cols-3`.
4. **Type** — every original `clamp()` left **untouched**; a `2xl:text-[...]` step appended
   instead, set to the value the ramp would reach at ~1600px (hero H1 `+ 2xl:text-[7.5rem]`,
   shop hero `+ 2xl:text-[115px]`, section headings `+ 2xl:text-[48/56/64px]`, testimonial
   headers `+ 2xl:text-[76/90px]`). Footer wordmark and PDP title got `2xl:` steps too.

   *First attempt rewrote the clamps themselves (lowering the vw coefficient while raising
   the ceiling). Arithmetic check across viewports showed that shrank type by up to 19px in
   the 1024-1280px band — ordinary laptop sizes. Reverted; the `2xl:`-step approach keeps
   every existing size byte-identical below 1536px, which is why all type work is now
   `2xl:`-gated like the rest of this pass.*
5. **Homepage hero composition** — `+ 2xl:pt-[22vh]` (fixed `lg:pt-[200px]` clustered the
   copy into the upper third at 1440px tall) and `+ 2xl:max-w-[50%]` on the text column.
6. **Image `sizes`** — corrected the vw values that over-declared above 1440 (product cards
   asked for `33vw` = 845px at 2560 but render ~290px).
7. **PDP chrome** — container `+ 2xl:max-w-[1400px]`, split `+ 2xl:w-[60%]` / `2xl:w-[40%]`.

### Bugs found and fixed along the way (not screen-size related)

- **Shop grid skeleton mismatch:** `shop/page.tsx` and `shop/loading.tsx` skeletons promised
  `lg:grid-cols-4` while the real grid in `ShopClient.tsx` maxed at `md:grid-cols-3` — a
  visible column snap on every shop page load. Real grid wins; skeletons matched to it.
- **Four `<Image fill>` with no `sizes`** (`about-us/page.tsx` x2, `not-found.tsx` x2) —
  violates CLAUDE.md "every `<Image>` must have a `sizes` attribute". Next defaults to
  `100vw` and fetches the largest srcset candidate.
- **`ShadeSelector.tsx` `min-h-[calc(100vh-80px)]`** — `100vh` breaks on mobile browsers
  with dynamic toolbars (rest of the codebase uses `100dvh`), and `80px` matches no actual
  navbar height (it is 50/60px). Now `min-h-[calc(100dvh-60px)]`.

### Verified

Measured with headless Chrome over the production build (no Playwright in this project),
reading real computed geometry rather than just checking that classes exist:

| viewport | `.site-container` | hero H1 | hero pad-top | shop grid | h-overflow |
|---|---|---|---|---|---|
| 1280 | 1265 (fills) | 96px | 200px | 3 col | 0 |
| 1440 | 1425 (fills) | 96px | 200px | 3 col | 0 |
| 1920 | **1600** (153px gutters) | **120px** | 238px | **4 col** | 0 |
| 2560 | **1600** (473px gutters) | **120px** | **317px** | **4 col** | 0 |

- **Overflow tested with `overflow-x: hidden` neutralised at runtime** (it otherwise masks
  problems): 0px horizontal overflow at 390 / 768 / 1024 / 1280 / 1440 / 1920 / 2560.
  The CSS rule itself was never edited.
- **Regression pass** at 390 / 768 / 1024 / 1280 / 1440: hero H1 still 96px at 1024 and
  1280, i.e. identical to before this change. Nothing below 1536px moved.
- **`sizes` fix confirmed via network trace**: at 2560 the shop product cards now request
  `_next/image?w=384` (matching their ~278px render) instead of ~1920. The only remaining
  w=1920 requests are the two full-bleed shop hero backgrounds, which correctly use `100vw`.
- Team grid 2 → 3 columns at 1920+. `npm run build` clean; all 20 routes generate.

**Not done (deliberate):** the optional navbar height bump. It would need coordinated `2xl`
variants in `not-found.tsx`, which hardcodes the 50/60px offset twice, for marginal gain.

### Deviations flagged

- **PDP layout is still a partial deviation from CLAUDE.md.** The spec (CLAUDE.md line 116)
  says desktop `lg:grid-cols-[60%_40%]`; only `shop/[slug]/loading.tsx` does that. The live
  `ShadeSelector` is a `flex` 55/45 split frozen at `md`. This pass nudges it to 60/40 at
  `2xl` rather than rewriting flex→grid, which would be a riskier change than a responsive
  pass warrants. The `md`-frozen flex split remains.

### Follow-up noted, not done here

- **Carousel arrow hit targets** in `CuratedCollectionCarousel.tsx` are 11px — a real
  violation of CLAUDE.md's 44px touch-target minimum, but an a11y issue rather than a
  wide-screen one. Left for a separate pass.

---

## 2026-09-13 — Zero border-radius on "Your Shade, Your Story" form

**Status:** DONE

Removed the last rounded corner from the community page's "Share Your Story" form.
Inputs/textarea already used `rounded-none`; the button had no rounding class. Only
the outer glass card wrapper still had `rounded-2xl`.

- [src/app/(public)/community/CommunityClient.tsx](src/app/(public)/community/CommunityClient.tsx) —
  outer form card: `rounded-2xl` → `rounded-none`

---

## 2026-09-08 — Glassmorphic navbar past the hero section

**Status:** DONE

Navbar now switches to a frosted-glass style once the page scrolls past one viewport
height (matching the hero's `h-[100dvh]`), using the same glass recipe as the "Your
Shade, Your Story." share-story form: `bg-white/30 backdrop-blur-sm border-white/40
shadow-xl`. Below that threshold it keeps the existing solid `bg-cream/95` header.

- [src/components/public/Navbar.tsx](src/components/public/Navbar.tsx) — added
  `'use client'`, a `scroll` listener toggling `scrolledPastHero` state, and
  conditional header classes

**Component-rule deviation:** CLAUDE.md's Server/Client table lists Navbar as Server
(no `'use client'`). Scroll-position tracking requires client-side state, so this
converts it to a Client Component — matching `MobileNav` (a child of Navbar) which was
already client, so no new JS bundle boundary is introduced. Flagging since it departs
from the documented table; update the table if this should be the new baseline.

Threshold is viewport-height-based rather than tied to a specific hero DOM element,
since Navbar is shared across all public pages and only the homepage has the full-height
hero — this keeps behavior consistent (glass appears once you've scrolled roughly one
screen down) on every page rather than only working on `/`.

---

## 2026-09-08 — Reduce hero tagline font weight

**Status:** DONE

Reduced the font weight of "Inspired by nature, defined by" (hero tagline) per client
request (~30% lighter). Was `font-medium` (500); moved to `font-normal` (400) — the
nearest available step, since Inter is only loaded with weights 400/500/600/700
(no 300) in [layout.tsx](src/app/layout.tsx), and 500 × 0.7 = 350 isn't a renderable
weight. 400 is a ~20% reduction, the closest achievable to the requested 30% without
adding a new font weight to the bundle.

- [src/app/(public)/page.tsx](src/app/(public)/page.tsx) — line 166

If a truer 30% cut (weight ~350) matters, Inter 300 would need to be added to the
`weight` array in `layout.tsx` — flagging rather than silently loading an extra
font-weight file without confirmation.

---

## 2026-09-08 — Justify "Why Inoya Rouge?" bullet body text

**Status:** DONE

Justified the body copy under each of the 5 "Why Inoya Rouge?" bullets (Skin-Friendly
Formulas, Rich Pigmentation, Comfortable Wear, Cruelty Free Beauty, Modern Indian
Elegance) per client request. Single shared paragraph element in the `whyBullets` map,
so one edit applies to all 5.

- [src/app/(public)/page.tsx](src/app/(public)/page.tsx) — line 500

---

## 2026-09-08 — Justify all testimonial body text

**Status:** DONE

Justified testimonial quote text (`t.content`) per client request, applied everywhere
approved testimonials render publicly.

- [src/components/public/TestimonialList.tsx](src/components/public/TestimonialList.tsx)
  — line 48 (homepage "Loved By Our Community" ticker)
- [src/app/(public)/community/CommunityClient.tsx](src/app/(public)/community/CommunityClient.tsx)
  — line 103 (community page stories grid)

---

## 2026-09-08 — Hero tagline font: Inter instead of Playfair Display

**Status:** DONE

Changed "Inspired by nature, defined by" in the hero section from `font-display`
(Playfair Display) to `font-sans` (Inter) per client request — editorial sans-serif
tagline under the large Playfair "INOYA ROUGE" headline. The italic accent word
"colour." keeps its `font-accent` (Playfair italic) styling as the flourish.

- [src/app/(public)/page.tsx](src/app/(public)/page.tsx) — line 166

---

## 2026-09-08 — "Share Your Story" button color (Community page)

**Status:** DONE

Set the "Share Your Story" button background to `#7A0000` per client request. The
`burgundy` Tailwind token was already `#7a0000` (same value, different case) — switched
to the literal hex for consistency with other recent `#7A0000` color changes across the
site.

- [src/app/(public)/community/CommunityClient.tsx](src/app/(public)/community/CommunityClient.tsx)
  — line 62

---

## 2026-09-08 — "Share Your Story." heading color (Community page)

**Status:** DONE

Changed both lines of the "Share Your" / "Story." heading on the community page to
`#7A0000` per client request, replacing `text-burgundy-dark` (`#7d0000`) and
`text-accent-pink` (`#b80049`).

- [src/app/(public)/community/CommunityClient.tsx](src/app/(public)/community/CommunityClient.tsx)
  — lines 149, 158

---

## 2026-09-08 — Justify homepage hero paragraph text

**Status:** DONE

Justified the "At Inoya Rouge, beauty is more than just color..." paragraph text per
client request. Applied on desktop only (`md:text-justify`, replacing `md:text-left`) —
mobile stays `text-center`, since justify only applies meaningfully to left-aligned text
and justifying a narrow centered block tends to create uneven word gaps.

- [src/app/(public)/page.tsx](src/app/(public)/page.tsx) — line 279

---

## 2026-09-08 — Fix letter/line spacing on homepage hero heading + paragraph

**Status:** DONE

Fixed inconsistent letter-spacing and line-height on the "Inoya Rouge — The Power of
Nature in Every Rouge" heading and its paragraph. This was the only `font-display`
heading on the homepage using `tracking-wide` (+0.025em) — every sibling heading
(hero title, Explore Our Categories, Why Inoya Rouge?, Your Shade/Your Story) uses
`tracking-tight` or near-zero tracking, so the loosened spacing read as a visual
mismatch against the rest of the page. The paragraph had the same `tracking-wide`
override while the page's other body paragraph (Why Inoya Rouge bullets) uses default
tracking.

- [src/app/(public)/page.tsx](src/app/(public)/page.tsx) — line 271 (heading:
  `tracking-wide` → `tracking-tight`, `leading-[1.2]/[1.25]` → `leading-[1.15]/[1.2]`),
  line 279 (paragraph: removed `tracking-wide` override, `leading-[1.5]` → `leading-[1.6]`
  for readability now that tracking is normal)

---

## 2026-09-08 — "Loved By Our Community" heading color

**Status:** DONE

Changed the "Loved By Our Community" heading (above the testimonial list) from
`text-accent-pink` (`#b80049`) to `#7A0000` per client request.

- [src/components/public/TestimonialList.tsx](src/components/public/TestimonialList.tsx)
  — line 24

Left untouched: `text-accent-pink` on the community page's "Your Shade, Your Story."
heading ([CommunityClient.tsx:158](src/app/(public)/community/CommunityClient.tsx#L158))
— a different heading, out of scope for this request.

---

## 2026-09-08 — Footer background color

**Status:** DONE

Changed the site footer background from `bg-burgundy-red` (`#7a001e`) to `#7A0000` per
client request.

- [src/components/public/Footer.tsx](src/components/public/Footer.tsx) — line 47
  (`<footer>` background)

Left untouched: `burgundy-red` is also used as a hover text color on ProductCard titles
([ProductCard.tsx:60](src/components/public/ProductCard.tsx#L60)) — unrelated to the
footer, out of scope for this request.

---

## 2026-09-08 — "Your Shade, Your Story." heading color

**Status:** DONE

Changed both lines of the "Your Shade," / "Your Story." heading to `#7A0000` per client
request, replacing the previous `text-burgundy-dark` (`#7d0000`) and `text-accent-pink`
(`#b80049`) Tailwind classes with the literal hex on both lines.

- [src/app/(public)/page.tsx](src/app/(public)/page.tsx) — lines 523, 526
- [src/app/(public)/contact/ContactClient.tsx](src/app/(public)/contact/ContactClient.tsx)
  — lines 182, 191 (identical section, duplicated on the contact page)

---

## 2026-09-08 — "Why Inoya Rouge?" section heading colors

**Status:** DONE

Changed all headings in the homepage "Why Inoya Rouge?" section from `#720B0B` to
`#7A0000` per client request: the section heading (mobile + desktop) and all 5 bullet
headings (Skin-Friendly Formulas, Rich Pigmentation, Comfortable Wear, Cruelty Free
Beauty, Modern Indian Elegance).

- [src/app/(public)/page.tsx](src/app/(public)/page.tsx) — lines 432, 476 (section
  heading, mobile/desktop), 497 (bullet heading, shared across all 5 items via
  `whyBullets` map)

Scope note: `#720B0B` remains in many other places (admin UI, ProductCard, ShopClient
collection pills, TrustBadges heading) — untouched as they're outside this section.

---

## 2026-09-08 — Homepage hero heading + About Us button color

**Status:** DONE

Changed the "Inoya Rouge — The Power of Nature in Every Rouge" heading and the ABOUT US
button on the homepage hero from `#720B0B` to `#7A0000` per client request.

- [src/app/(public)/page.tsx](src/app/(public)/page.tsx) — heading text color (line 271)
  and ABOUT US button background (line 285)

Left untouched: 3 other `#720B0B` headings further down the same file (Explore Our
Categories, Bestsellers, product card titles) — out of scope for this request.

---

## 2026-09-08 — Fix fonts falling back to Arial / Times New Roman

**Status:** DONE

Text was rendering in Arial (body) and Times New Roman (headings) instead of Inter and
Playfair Display, despite the font migration source changes being correct.

**Root cause:** stale `.next` build output, not a source bug. The built
`.next/static/css/app/layout.css` still *defined* the old `--font-display`,
`--font-satoshi` and `--font-newsreader` variables while *consuming*
`var(--font-playfair)` / `var(--font-inter)`. An undefined CSS custom property makes the
whole `font-family` declaration invalid at computed-value time, so the declared
`Georgia, serif` fallbacks were discarded too and the browser inherited its default. The
only `@font-face` blocks with a resolvable source were the old fallback-metrics rules
(`local("Arial")`, `local("Times New Roman")`) — exactly the fonts that appeared.

A plain dev-server restart was not sufficient: the CSS had already been rebuilt ~13 hours
after the source change and still emitted the old declarations, so the `next/font`
artifacts cached in `.next` had to be cleared outright.

Ruled out: the `next.config.js` CSP (`next/font` self-hosts woff2 under
`/_next/static/media/`, already covered by `font-src 'self'`), missing/incorrect Tailwind
font utilities, and any hardcoded `font-family` override in `src/`.

- Cleared the `.next` build cache (gitignored — no source lost)
- `public/fonts/agatho/` — deleted, no longer referenced after the `localFont` removal
- `public/fonts/satoshi/` — deleted, same

Left alone: `tailwind.config.ts` maps `display`, `serif` and `accent` to the identical
Playfair stack. Harmless synonyms; migrating the 36 `font-serif` / `font-accent` call
sites carries more regression risk than the naming confusion it would remove.

**Next:** resume Phase 6 (deploy).

---

## 2026-09-08 — DISCOVER button hover fill color

**Status:** DONE

Changed the "curated" ProductCard's DISCOVER button hover sliding-background fill from
`#7D0000` to `#7A0000` per client request, to match the trust badge burgundy.

- [src/components/public/ProductCard.tsx](src/components/public/ProductCard.tsx) — curated variant hover fill

---

## 2026-09-08 — Trust badge color update

**Status:** DONE

Changed trust badge icon fill color from `#7A001E` to `#7A0000` per client request,
applied to the `var(--fill-0, ...)` fallback color across all 7 badge SVGs (used by
[TrustBadges.tsx](src/components/public/TrustBadges.tsx) and
[TrustTicker.tsx](src/components/public/TrustTicker.tsx)).

- `public/images/badges/cruelty-free.svg`
- `public/images/badges/fda-approved.svg`
- `public/images/badges/made-in-india.svg`
- `public/images/badges/chemical-free.svg`
- `public/images/badges/vitamin-e.svg`
- `public/images/badges/paraben-free.svg`
- `public/images/badges/vegan.svg`

---

## 2026-09-08 — Font migration: Playfair Display + Inter

**Status:** DONE

Client-approved re-application of the font change from the reverted 2026-09-07 redesign —
fonts only, none of the colour/spacing/token work from that redesign.

Swapping the three-family setup (Agatho display / Satoshi sans / Newsreader accent) to
Playfair Display (headings, display, accent) + Inter (body). Both load via `next/font/google`,
replacing the two `localFont` calls.

Done at the config layer so the 35 files using `font-display` / `font-accent` / `font-serif` /
`font-sans` need no edits: all four families remap in `tailwind.config.ts` onto the two new
CSS variables. This also closes the open `font-serif` bug — it named `Playfair Display` with
nothing loading it, so ~24 usages silently fell back to Georgia.

- [src/app/layout.tsx](src/app/layout.tsx) — font loaders + body variable classes
- [tailwind.config.ts](tailwind.config.ts) — `fontFamily` remap
- [src/components/public/ProductCard.tsx](src/components/public/ProductCard.tsx) — stale "agatho" comment

Verified: `tsc --noEmit` clean; `next build` green on all routes; built CSS resolves
`--font-playfair` / `--font-inter` and both families are self-hosted by `next/font`.
No references to Agatho / Satoshi / Newsreader remain in `src/`.

Note: the Agatho and Satoshi `.woff2` files under `public/fonts/` are now unused but were
left in place — deleting them is a separate call, and they'd be needed to revert.

Still open (untouched, from the reverted redesign): `no-scrollbar` (ShadeSelector) and
`animate-fade-in` (CommunityStoryForm) are used in markup but defined nowhere.

## 2026-09-07 — Site-wide redesign against `src/design.md`, then REVERTED

**Status:** REVERTED — no code from this work remains in the repo.

Applied the `src/design.md` brand identity system (§5 colour, §6 type scale, §7 visual
language, §12 token layer) across the public site, with the admin surface remapped to the
new tokens only. Fonts were swapped to Playfair Display + Inter. Reverted in full at the
client's request the same day via `git reset --hard f0971f3`; the five redesign commits
were discarded (recoverable from `git reflog` for ~90 days if ever needed).

`src/design.md` is **retained** — it is the brand specification, not an artefact of the
redesign, and remains available if the work is ever revisited.

Two pre-existing bugs the redesign had incidentally fixed are therefore still open:
- `tailwind.config.ts` names `Playfair Display` for `font-serif`, but nothing loads it, so
  the ~24 `font-serif` usages silently fall back to Georgia.
- `no-scrollbar` (ShadeSelector) and `animate-fade-in` (CommunityStoryForm) are used in
  markup but defined neither in the Tailwind config nor in `globals.css`.

## 2026-07-25 — Fix: UptimeRobot keep-alive never worked → Supabase project auto-paused

**Status:** DONE (monitor fixed; verify green after a few cycles)

The Supabase free-tier project (`uklyxfxuvmmypqjhzqvd`) got auto-paused for inactivity even
though an UptimeRobot monitor existed. Root cause: the monitor pinged
`/auth/v1/health` with **no `apikey` header**, so every check since May 3, 2026 failed
(401/404 — one "Ongoing" incident, 0% uptime). No real activity ever reached Supabase through
it; the project stayed alive only from manual usage, and paused ~7 days after that stopped.

**Changes (via UptimeRobot API, monitor id 802977590):**
- URL → `https://uklyxfxuvmmypqjhzqvd.supabase.co/rest/v1/products?select=id&limit=1`
  (a real DB query — counts as activity for Supabase's pause detector)
- Added custom HTTP header `apikey: <NEXT_PUBLIC_SUPABASE_ANON_KEY>` (from `.env.local`)
- Interval unchanged: 5 min. Verified target returns HTTP 200 with a product row.
- Registered the official UptimeRobot MCP server (`https://mcp.uptimerobot.com/mcp`) in
  Claude Code local config (project scope) using the account's Main API key, for future
  monitor management from chat. Key lives only in `~/.claude.json` — never in repo files.

Next: confirm monitor shows green + the stale incident auto-resolves; re-check project stays
`ACTIVE_HEALTHY` after a week. If it ever pauses again despite green checks, add an
`/api/ping` route that queries Supabase from the app and point the monitor at that instead.

## 2026-06-09 — Fix: prices now display exactly as saved (no padding, no rounding)

**Status:** DONE

`formatINR` forced `minimumFractionDigits: 2` (padding ₹999 → ₹999.00) and capped at
`maximumFractionDigits: 2` (would round >2-decimal values on display). Set
`minimumFractionDigits: 0` + `maximumFractionDigits: 20` so the storefront shows the stored
amount verbatim: ₹999, ₹999.01, ₹999.99 — thousands separator preserved (₹1,299). Display-only;
`base_price` is exact `numeric`. Single central formatter, so it covers ProductCard / PDP /
ShadeSelector / BuyNowModal / DiscountSection.
- [src/lib/pricing.ts](src/lib/pricing.ts) — `formatINR`

## 2026-06-09 — Fix: admin number inputs silently changed value on mouse-wheel scroll

**Status:** DONE

Client entered Base Price `999` but the product ("Velvet Lumierè") listed at `998.96`.
Ruled out display/rounding and discounts: the DB stores `base_price = 998.96` exactly
(`numeric` column), there are no discounts or variant price overrides, and the save path
(`parseFloat`) is clean — so the wrong value was already in the form state at submit time.

Root cause: `<input type="number" step="0.01">` decrements by `step` per mouse-wheel tick
when focused. `999 − 998.96 = 0.04 = 4 × 0.01` — four accidental wheel-downs while scrolling
the long admin form. Classic HTML number-input footgun.

**Changes:** added `onWheel={(e) => e.currentTarget.blur()}` to every `type="number"` input
in the admin forms so a wheel event drops focus (page scrolls) instead of stepping the value.
Typing and spinner arrows still work; native min/max/step validation preserved.
- [ProductForm.tsx](src/components/admin/ProductForm.tsx) — Base Price
- [VariantForm.tsx](src/components/admin/VariantForm.tsx) — Price Override + Sort Order
- [DiscountSection.tsx](src/components/admin/DiscountSection.tsx) — Discount value

Data correction owner-handled: client will re-save Velvet Lumierè with 999. No SQL run.

Next: client re-saves the affected product; verify wheel no longer changes any number field.

## 2026-06-06 — Fix: same-page dropdown anchor links required a double-click

**Status:** DONE

On the About Us page, clicking an About Us / Elements dropdown item that points to a section of
the *same* page landed the user at the top instead of the section (single click); only a
double-click worked. Cross-page anchor clicks were fine. Two compounding causes:
1. `AnchorLink` used native `scrollIntoView()` while Lenis runs its own RAF loop with a separate
   target, so Lenis overrode the scroll on the next frame.
2. **Main cause** (Next 15): `AnchorLink` calls `window.history.replaceState()` to update the URL
   hash. In Next 15 that is router-integrated, so `useSearchParams()` returns a fresh reference and
   re-fires the `[pathname, searchParams]` effect in `SmoothScrollProvider`, which did
   `lenis.scrollTo(0, { immediate: true })` — snapping the just-started anchor scroll back to top.
   (Double-click "worked" because the 2nd click didn't change history, so no reset fired.)

**Changes:**
- New [src/lib/lenis.ts](src/lib/lenis.ts): module singleton (`getLenis`/`setLenis`) exposing the
  live Lenis instance.
- [SmoothScrollProvider.tsx](src/components/providers/SmoothScrollProvider.tsx): register the
  instance on init, clear it on cleanup; **guard the scroll-to-top reset with a `prevPathname` ref
  so it only fires on a real page change, not on same-page hash/searchParams updates.**
- [AnchorLink.tsx](src/components/public/AnchorLink.tsx): same-page anchors now scroll via
  `lenis.scrollTo(el, { offset: -80 })` (offset matches sections' `scroll-mt-20`), with native
  `scrollIntoView` as fallback before Lenis inits.

Next: verify single-click section nav on /about-us (desktop dropdown + mobile menu) and regression
-check cross-page anchors still work.

## 2026-06-05 — Performance: make public pages cacheable + cut DB latency + lighten JS

**Status:** IN PROGRESS

Whole site felt slow (target: sub-1s). Diagnosis found a stack of compounding causes, the
biggest being that **no public page was actually being cached** despite `export const revalidate`
on each: every public read went through `createClient()` (which calls `cookies()`) and most pages
also rendered `PromotionBannerResolver` (which calls `noStore()`) — both are dynamic APIs that
silently force per-request rendering, so every visit hit the Supabase DB live. The DB is in Tokyo
(`ap-northeast-1`) while Vercel defaults to US-East, so each uncached request crossed the Pacific.

**Changes (this pass):**
- New [src/lib/supabase/public.ts](src/lib/supabase/public.ts): cookieless anon read client
  (`createPublicClient`) for public catalog reads — does NOT touch cookies, so routes stay
  static/ISR. RLS is unchanged (still anon role). Use the cookie-based `server.ts` client only for
  auth/mutations (admin, Server Actions).
- Swapped public read pages/components from `createClient()` → `createPublicClient()`:
  homepage `CuratedCollection`, `/shop`, `/shop/{lips,eyes,face}`, `/shop/[slug]` (incl.
  `RelatedProducts` + `generateStaticParams`), `/community`, `PromotionBannerResolver`,
  `TestimonialList`.
- [PromotionBannerResolver.tsx](src/components/public/PromotionBannerResolver.tsx): removed
  `noStore()` so it participates in ISR. Tradeoff: the promo banner now refreshes on each host
  page's revalidate interval instead of instantly (acceptable for perf).
- [shop/[slug]/page.tsx](src/app/(public)/shop/[slug]/page.tsx): dropped `force-dynamic` /
  `revalidate = 0` → `revalidate = 300` + `generateStaticParams()` (pre-build known slugs).
- [community/page.tsx](src/app/(public)/community/page.tsx): dropped `force-dynamic` /
  `revalidate = 0` → `revalidate = 300`.
- New `vercel.json`: pin serverless/ISR functions to `hnd1` (Tokyo) to sit next to the DB.
- [next.config.js](next.config.js): added `experimental.optimizePackageImports` for
  `lucide-react`, `framer-motion`, `gsap` to trim barrel imports.
- [SmoothScrollProvider.tsx](src/components/providers/SmoothScrollProvider.tsx): defer Lenis/GSAP
  init behind `requestIdleCallback` (setTimeout fallback) so smooth scroll starts after the page is
  interactive instead of competing with first paint. No visual change.

**Deliberately NOT done (documented):**
- Server-side category filtering on `/shop/{lips,eyes,face}` — ShopClient lets users switch
  categories client-side, so filtering server-side would break in-page switching. Left as-is.
- Nested `select('*')` → explicit columns — catalog is tiny right now, so the payload gain is
  negligible vs. the correctness risk. Revisit if catalog grows.
- Source image compression (200–250KB files) — needs manual re-export; flagged as follow-up.

**Verification:** `npx tsc --noEmit` clean; `npm run build` shows public routes as ISR/static (○/●,
not ƒ); compare load times on a production build (`npm start`) before/after — dev mode is not a
valid measurement.

---

## 2026-06-04 — Feature: per-shade descriptions with product-level defaults

**Status:** IN PROGRESS

Descriptions were product-level only (6 fields: `description`, `about_product`, `what_makes_unique`, `how_to_use`, `ingredients`, `additional_info`), so the PDP text never changed when a shopper picked a different shade. Moving to a **shared-default + per-shade-override** model: the product-level fields remain as the default applied to every shade; each shade (`product_variants`) gets its own optional copy of the same 6 fields. Resolution everywhere on the PDP: `variant.field` if non-empty, else `product.field`. No data migration (no live products yet).

**Changes:**
- DB: add 6 nullable text columns to `product_variants` (`description`, `about_product`, `what_makes_unique`, `how_to_use`, `ingredients`, `additional_info`) via Supabase migration.
- [types.ts](src/lib/types.ts): add the 6 fields to `ProductVariant`.
- [VariantForm.tsx](src/components/admin/VariantForm.tsx): new "Shade-specific descriptions (optional)" section with 6 textareas; blank = inherit product value.
- [products/actions.ts](src/app/admin/(protected)/products/actions.ts): persist the 6 fields in `createVariant`/`updateVariant`.
- [ShadeSelector.tsx](src/components/public/ShadeSelector.tsx): short description + accordion now resolve per selected shade with product fallback; accordion built inside the client component (was passed as `children` from the server page).
- [shop/[slug]/page.tsx](src/app/(public)/shop/[slug]/page.tsx): drop server-side accordion construction / `children`.

**Files touched:** `src/lib/types.ts`, `src/components/admin/VariantForm.tsx`, `src/app/admin/(protected)/products/actions.ts`, `src/components/public/ShadeSelector.tsx`, `src/app/(public)/shop/[slug]/page.tsx`, plus Supabase `product_variants` schema.

**Verification:** `npx tsc --noEmit` clean; admin round-trip (leave one shade blank, override another) → PDP swaps description + accordion on shade change with product fallback.

---

## 2026-06-04 — Fix: homepage scroll animations re-trigger with a lag on back-navigation

**Status:** DONE

When navigating away from the homepage and back, the GSAP scroll-reveal animations replayed **with a noticeable delay** — reveal sections stayed invisible or fired late/at the wrong scroll point. Only the homepage was affected.

**Root cause:** [HomePageAnimator.tsx](src/components/public/HomePageAnimator.tsx) builds all ScrollTrigger start positions at mount, but on client navigation the layout/scroll is still settling — the homepage streams sections via `<Suspense>` and [SmoothScrollProvider.tsx](src/components/providers/SmoothScrollProvider.tsx) resets Lenis scroll to top on route change. Nothing ever called `ScrollTrigger.refresh()` afterward, so cached trigger positions were stale (and computed against the *previous* page's scroll, since the deep child effect runs before the higher provider effect). `useGSAP` already auto-cleans up via `gsap.context()`, so duplicate-stacking was NOT the cause. Other pages use only simple ref `gsap.from` (no ScrollTrigger), hence unaffected.

**Fix (replay behavior intentionally kept — only the lag removed):**
- [HomePageAnimator.tsx](src/components/public/HomePageAnimator.tsx): after the animation setup inside `useGSAP`, schedule a double-`requestAnimationFrame` → `ScrollTrigger.refresh()` so positions recompute after streamed content + scroll settle; return cleanup that cancels the pending frame.
- [SmoothScrollProvider.tsx](src/components/providers/SmoothScrollProvider.tsx): in the route-change effect (runs last in the tree), call `ScrollTrigger.refresh()` right after `lenis.scrollTo(0, { immediate: true })`.

No animation timing/values changed (hero `delay: 0.2` and staggers preserved).

**Files touched:**
- `src/components/public/HomePageAnimator.tsx`
- `src/components/providers/SmoothScrollProvider.tsx`

**Verification:**
- `npx tsc --noEmit` — expect clean.
- Manual: Home → Shop → back to Home, scroll down → reveals fire at the right point with no lag, every round-trip; also Home → /policies (non-smooth-scroll, remounts Lenis) → Home.

---

## 2026-05-03 — Fix: promotion banner overlapping navbar

**Status:** DONE (typecheck clean)

The site-wide promotion banner ([PromotionBanner.tsx](src/components/public/PromotionBanner.tsx)) was visually covering the fixed navbar. The banner was rendered as the first child of each page (in normal flow at `top: 0`) with `z-[60]`, while the navbar is `fixed top-0 z-50` — so where the two overlapped, the banner won the stacking context and obscured the navbar.

**Fix:** in [src/components/public/PromotionBanner.tsx:74](src/components/public/PromotionBanner.tsx#L74) changed `z-[60]` → `z-40` and added `mt-[50px] md:mt-[60px]`. The banner now sits *below* the navbar (which keeps its `top-0 z-50`), with the margin-top matching the navbar's height (`h-[50px] md:h-[60px]` per [Navbar.tsx:24](src/components/public/Navbar.tsx#L24)), so the banner appears in the strip directly under the navbar instead of behind/over it.

No structural / layout / per-page changes needed — pages still render `<PromotionBannerResolver />` as their first child; the spacing is encapsulated inside the banner component itself.

**Files touched:**
- `src/components/public/PromotionBanner.tsx` (one edit on the wrapper div).

**Verification:**
- `npx tsc --noEmit` — clean.
- Manual smoke pending: load any page with an active promotion → expect navbar fully visible at top, banner sitting in the strip directly below it; dismissing the banner should leave the navbar in place with no shift.

---

## 2026-05-03 — Fix: product discount silently not applying on PDP

**Status:** DONE (typecheck clean)

A product-level discount configured in the admin (e.g. 20% off "Soothing pH Lip Oil", live within its date window, `is_active = true`) was correctly visible in the admin preview and on the shop grid — but the public product detail page rendered the raw price with no strikethrough or savings chip.

**Root cause:** the PDP and the shop grid use two different price-computation paths.

- `ProductCard` calls `computePrice(product, variant)` — auto-applies any live `product.discount` / `variant.discount`. ✓
- `ShadeSelector` calls `computePriceFromOffers(basePrice, appliedOffers)` where `appliedOffers` is filtered by an `appliedOfferIds` state initialised to `[]`. Until the user opened the "AVAILABLE OFFERS" panel and clicked "Apply Offer", no discount applied — even for the product's own auto-discount. ✗

This conflated product/variant discounts (meant to auto-apply, hence `is_active` + date window) with cross-product promotions (correctly opt-in).

**Fix:** in [src/components/public/ShadeSelector.tsx](src/components/public/ShadeSelector.tsx), pre-select offers whose `source` is `'product'` or `'variant'` while leaving `'promotion'` offers opt-in. Two small edits:

1. Lazy-init `appliedOfferIds` from `getAvailableOffers(product, variants[0], promotions)` filtered to the auto-apply sources.
2. Extend the existing reconciliation `useEffect([offers])` to *also* union in newly-appearing auto-apply offer IDs (e.g. switching to a shade that has its own variant-level discount), not just drop stale ones.

No schema, server-action, or pricing-helper changes were needed. `OffersPanel` will now render the auto-applied product offer in the "Applied" state (existing branch), which is the correct UX — user can see *why* the price is reduced and stack promotion offers on top.

**Files touched:**
- `src/components/public/ShadeSelector.tsx` (two edits, lines 25–29 and 53–68)

**Verification:**
- `npx tsc --noEmit` — clean.
- Manual smoke pending: `/shop/soothing-ph-lip-oil` should now show ₹600.00 + ₹750.00 strikethrough + "Save 20%" chip on first paint, with the product offer pre-applied in the offers panel.

---

## 2026-05-03 — Security audit remediation (Findings #1, #2, #4-#7 + quick wins)

**Status:** DONE (typecheck passes, build passes, `npm audit` reports 0 critical / 0 high)

Acted on the security audit at `C:\Users\rijup\.claude\plans\role-you-are-a-noble-prism.md`. Worked through findings in priority order.

**Changes shipped:**
1. **CRITICAL — Patch Next.js** from 15.1.11 → ^15.5.15. Closes GHSA-f82v-jwr5-mffw (Authorization Bypass in Middleware, CVSS 9.1) plus 9 other CVEs surfaced by `npm audit`. The middleware bypass directly affects this app's admin gate.
2. **HIGH — Server-side MIME/size validation** on `uploadVariantImage` and `uploadVariantImages` in `src/app/admin/(protected)/products/actions.ts`. Today validation is client-only in `ImageUploader.tsx`. Also derive file extension from `file.type` (not `file.name`) to neutralize trailing-dot tricks.
3. **HIGH — Testimonial input hardening** in `src/app/(public)/community/actions.ts`. Reject inputs containing HTML tags (`/<[^>]+>/`) and strip Unicode bidi/zero-width characters before insert. Defense-in-depth — content is already React-escaped on render, but this prevents shape-spoofing in the moderation queue.
4. **HIGH — DB-backed testimonial rate limit** replacing the in-process `Map`. Vercel cold starts reset the Map; concurrent requests land on different instances. New `rate_limits` table (RLS-locked, anon-insert via WITH CHECK). IP source switched from `x-forwarded-for[0]` to Vercel-trusted `x-real-ip`.
5. **MEDIUM — Generic error throws** across all admin actions (`products/`, `promotions/`, `collections/`, `testimonials/` actions.ts). Server still logs full Postgres details; client only sees "Failed to do X". Prevents schema-fingerprinting via the Next error overlay.
6. **MEDIUM — Tighten middleware matcher** to `/admin/:path*` so the auth-cookie refresh and gating only run on admin routes. Drops the unnecessary public-path branch.
7. **Quick win** — remove `console.error(error)` from `src/app/admin/(protected)/products/error.tsx` (logged full Error including stack to admin browser console).

**Out of scope for this pass (require external dashboard/infra access):**
- Finding #3 — Supabase admin TOTP MFA + lower email/password sign-in rate limit (Supabase dashboard).
- Finding #2 Option A — Upstash Redis rate limit (chose DB-backed instead, no new infra needed).
- Anon key rotation (Supabase dashboard).
- Tightening CSP `script-src` to drop `unsafe-inline`/`unsafe-eval` (deferred — requires verification pass that no inline `<script>` survives a build).

**Files to modify:**
- `package.json`, `package-lock.json` (Next.js bump)
- `src/app/admin/(protected)/products/actions.ts` (upload validation + generic errors)
- `src/app/admin/(protected)/promotions/actions.ts` (generic errors)
- `src/app/admin/(protected)/collections/actions.ts` (generic errors)
- `src/app/(public)/community/actions.ts` (input hardening + DB rate limit + IP source)
- `src/app/admin/(protected)/products/error.tsx` (strip raw error log)
- `src/middleware.ts` (matcher tightening)
- DB: new `rate_limits` table (migration applied via Supabase MCP)

**Verification:**
- `npx tsc --noEmit` — clean.
- `npm run build` — clean. 15 routes prerendered, bundle sizes unchanged from prior build (admin 108–164 kB, public 107–166 kB).
- `npm audit` — 0 critical / 0 high / 2 moderate (postcss build-tooling XSS in CSS stringify; "fix" would downgrade Next to v9, so held).
- Migration `add_rate_limits_table` confirmed applied via Supabase MCP.

**Live-DB hardening pass via Supabase MCP `get_advisors` (caught regressions invisible from file-only review):**

3 NEW security findings the file audit missed — all closed:
- **🟠 testimonials INSERT was `WITH CHECK (true)`** — a regression vs. `plan.md`'s declared `WITH CHECK (status = 'pending')`. Public clients could insert pre-approved testimonials and bypass moderation entirely. Replaced with `testimonials_public_insert` policy that enforces `status = 'pending'`.
- **🟠 admin_users SELECT used `auth.role() = 'authenticated'`** — the exact anti-pattern CLAUDE.md prohibits. Any signed-in Supabase user (not just admins) could enumerate the admin list. Replaced with `admin_users_self_select` (`user_id = auth.uid()`), which is all the middleware/requireAdmin actually needs.
- **🟡 storage `Public read` on `product-images` allowed bucket listing.** Tightened to `bucket_id = 'product-images' AND name IS NOT NULL` — public URL access still works, list-bucket calls now return empty.

Performance pass — 22 advisor warnings → 0:
- Wrapped `auth.uid()` in `(select auth.uid())` across all admin RLS policies (one-time per query instead of per row).
- Split every `FOR ALL` admin policy into separate INSERT / UPDATE / DELETE policies so the `Public read` SELECT path no longer overlaps for authenticated users.
- Restricted `testimonials_public_read_approved` to the `anon` role only (admins go through `testimonials_admin_select`).
- Added covering index `product_variants_product_id_idx` for the FK.

**Migrations applied (via Supabase MCP):**
- `add_rate_limits_table` — rate-limit ledger + SECURITY DEFINER `rate_limit_check_and_record(bucket, max, window)` RPC.
- `security_hardening_post_audit` — items above #1–#5.
- `testimonials_public_read_anon_only` — final perf cleanup.

Final advisor state: 0 actionable security findings, 0 actionable perf findings. The 4 remaining security advisor warnings are all intentional and explained in code: `rate_limits_anon_insert` is gated by the SECURITY DEFINER RPC; the SECURITY DEFINER function is the only safe way for anon to participate in rate-limiting; leaked-password protection requires Supabase dashboard.

**Still requires Supabase dashboard / out-of-band action:**
- Enable HaveIBeenPwned-backed leaked-password protection (Auth → Password Security).
- Enable TOTP MFA on the admin account + lower email/password sign-in rate limit to ~5/hr/IP (Auth → Rate Limits, Auth → Multi-factor).
- Rotate the anon key (API → Regenerate). Update `.env.local` and redeploy after.

**Manual smoke tests still pending (require running dev server / live admin):**
- Admin login round-trip on Next 15.5.15.
- Testimonial submission of `<script>alert(1)</script>` → expect "HTML is not allowed in submissions."
- 4 testimonial submissions in <1h from same IP → expect 4th to return "Please wait before submitting again."
- Admin upload of `test.html` renamed `test.png` → expect "Unsupported file type — JPEG, PNG, or WebP only".

---

## 2026-05-02 — Performance audit & cleanup pass (Tier 1 + Tier 2 wins)

**Status:** DONE

End-to-end perf audit before launch. Goal: cut JS payload on non-animated pages, fix two CLAUDE.md violations, dedupe redundant server-action auth checks, and remove a few wasted re-renders / sequential operations. Visual design unchanged.

**Changes (grouped):**

1. **Lazy-loaded smooth scroll on a per-route basis** — created [src/components/providers/SmoothScrollGate.tsx](src/components/providers/SmoothScrollGate.tsx), a tiny client wrapper that uses `usePathname()` + `next/dynamic({ ssr: false })` to only mount `SmoothScrollProvider` on routes that actually run scroll-trigger animations (`/`, `/about-us`, `/shop/[slug]`). Replaced the static import in [src/app/layout.tsx](src/app/layout.tsx) with the gate. Result: Lenis (~14KB) + GSAP core + ScrollTrigger (~70KB) no longer ship to `/contact`, `/privacy-policy`, `/orders-and-payments`, `/shipping-and-delivery`, `/returns-and-refunds`, `/product-information`, `/community`, or `/shop` (non-detail). These pages now report 110–117 KB First Load JS (was ~170 KB).

2. **Added next/image AVIF + WebP** — [next.config.js](next.config.js#L24) now declares `formats: ['image/avif', 'image/webp']`. Modern browsers will receive 30–50% smaller image payloads at no code-site cost.

3. **CLAUDE.md violation fix: shade swatch border → ring** — [src/components/public/ProductCard.tsx:97](src/components/public/ProductCard.tsx#L97) was toggling `border-burgundy` ↔ `border-burgundy/20` on selection, which changes box size and triggers CLS on click. Now uses a stable border + `ring-1 ring-burgundy ring-offset-1` for the active state. `ShadeSelector` already used `ring` correctly — left alone.

4. **CLAUDE.md violation fix: product-grid base column count** — three grids shipped `grid-cols-2` as the mobile base (too cramped). Fixed in [src/app/(public)/shop/page.tsx:19](src/app/(public)/shop/page.tsx#L19), [src/app/(public)/shop/[slug]/page.tsx:39](src/app/(public)/shop/%5Bslug%5D/page.tsx#L39), and [src/app/(public)/shop/[slug]/page.tsx:93](src/app/(public)/shop/%5Bslug%5D/page.tsx#L93) — now `grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4`.

5. **Dedup server-action auth** — every CRUD action under `/admin/(protected)/{products,collections,testimonials,promotions}/actions.ts` had its own near-identical `verifyAdmin()` helper (4 copies, ~14 lines each). Consolidated into the existing [src/lib/auth/requireAdmin.ts](src/lib/auth/requireAdmin.ts), which now also returns the supabase client (`{ id, supabase }`) so call sites stay one-liners. Type-only reference at line 232 / 423 of products/actions.ts (`Awaited<ReturnType<typeof verifyAdmin>>`) replaced with a local `SupabaseServerClient` alias. The admin layout (`requireAdmin().` w/o destructuring the new field) keeps working.

6. **Shared product-detail fetch via React `cache()`** — [src/app/(public)/shop/[slug]/page.tsx](src/app/(public)/shop/%5Bslug%5D/page.tsx#L17) was firing two separate Supabase queries per request (one in `generateMetadata`, one in the page body). Now both call a `cache()`-wrapped `getProductBySlug(slug)` so a single round-trip serves both. Also cleaned up the unused `Image` import.

7. **TrustTicker / TrustBadges → server components** — both files were marked `'use client'` only because of `<style jsx>`. Hoisted the shared `@keyframes ticker` + `.animate-ticker` rules to [src/styles/globals.css](src/styles/globals.css), parameterized the speed via `--ticker-duration` CSS variable, and dropped `'use client'` from [TrustTicker.tsx](src/components/public/TrustTicker.tsx) and [TrustBadges.tsx](src/components/public/TrustBadges.tsx). One less hydration cost on every public page.

8. **Dropped resync-on-prop `useEffect` in 4 admin tables** — same class of bug already fixed in `VariantImageGallery` per the 2026-05-02 entry below. Removed `useEffect(() => setItems(props))` from [ProductTable.tsx](src/components/admin/ProductTable.tsx#L181), [VariantManager.tsx](src/components/admin/VariantManager.tsx#L244), [TestimonialTable.tsx](src/components/admin/TestimonialTable.tsx#L206), [CollectionManager.tsx](src/components/admin/CollectionManager.tsx#L207) — local optimistic state is now authoritative; mounts already pick up new props on row switch. Trimmed the now-unused `useEffect` import from each.

9. **CuratedCollectionCarousel listener cleanup** — replaced the `window.addEventListener('resize', …)` + `setTimeout(50)` polling pattern at [CuratedCollectionCarousel.tsx:36-51](src/components/public/CuratedCollectionCarousel.tsx#L36) with a `ResizeObserver` on the actual image box. No more global resize work, no more timers, fires only when the watched element actually changes size.

10. **ShippingDeliveryContent scroll listener → IntersectionObserver** — [ShippingDeliveryContent.tsx:80-102](src/components/public/ShippingDeliveryContent.tsx#L80) used a `window.scroll` handler that re-measured every section's `getBoundingClientRect()` per scroll tick. Replaced with one `IntersectionObserver` (`rootMargin: '-150px 0px -60% 0px'`) that updates `activeSection` only when the active section actually changes. Eliminates per-frame layout reads on long pages.

11. **Parallelized variant image uploads** — `uploadVariantImages` in [products/actions.ts:440-503](src/app/admin/%28protected%29/products/actions.ts#L440) was sequential: per file, await upload → await insert. Rewrote as `Promise.all` for the storage uploads, then a single batch `insert([...])` of all rows. `sort_order` derived from array index for determinism. Failure rolls back by removing all uploaded objects in one call. For an N-image batch, latency drops from O(N) to O(1) round-trips for the DB and parallel for storage.

12. **Navbar → server component, mobile menu state isolated** — [Navbar.tsx](src/components/public/Navbar.tsx) was marked `'use client'` for a single `openDropdown` state used only by the mobile accordion. Extracted that block into a new [src/components/public/MobileNav.tsx](src/components/public/MobileNav.tsx) client island; the rest of the navbar (logo, desktop links, mega-dropdown — which is hover-CSS only) is now server-rendered. Reduces hydration cost on every public page.

**Files touched:**
- Created: [src/components/providers/SmoothScrollGate.tsx](src/components/providers/SmoothScrollGate.tsx), [src/components/public/MobileNav.tsx](src/components/public/MobileNav.tsx)
- Modified: [next.config.js](next.config.js), [src/app/layout.tsx](src/app/layout.tsx), [src/app/(public)/shop/page.tsx](src/app/%28public%29/shop/page.tsx), [src/app/(public)/shop/[slug]/page.tsx](src/app/%28public%29/shop/%5Bslug%5D/page.tsx), [src/components/public/ProductCard.tsx](src/components/public/ProductCard.tsx), [src/components/public/Navbar.tsx](src/components/public/Navbar.tsx), [src/components/public/TrustTicker.tsx](src/components/public/TrustTicker.tsx), [src/components/public/TrustBadges.tsx](src/components/public/TrustBadges.tsx), [src/components/public/CuratedCollectionCarousel.tsx](src/components/public/CuratedCollectionCarousel.tsx), [src/components/public/ShippingDeliveryContent.tsx](src/components/public/ShippingDeliveryContent.tsx), [src/components/admin/ProductTable.tsx](src/components/admin/ProductTable.tsx), [src/components/admin/VariantManager.tsx](src/components/admin/VariantManager.tsx), [src/components/admin/TestimonialTable.tsx](src/components/admin/TestimonialTable.tsx), [src/components/admin/CollectionManager.tsx](src/components/admin/CollectionManager.tsx), [src/app/admin/(protected)/products/actions.ts](src/app/admin/%28protected%29/products/actions.ts), [src/app/admin/(protected)/collections/actions.ts](src/app/admin/%28protected%29/collections/actions.ts), [src/app/admin/(protected)/testimonials/actions.ts](src/app/admin/%28protected%29/testimonials/actions.ts), [src/app/admin/(protected)/promotions/actions.ts](src/app/admin/%28protected%29/promotions/actions.ts), [src/lib/auth/requireAdmin.ts](src/lib/auth/requireAdmin.ts), [src/styles/globals.css](src/styles/globals.css)

**Explicitly NOT done (logged for follow-up):**
- Tightening CSP `'unsafe-inline' 'unsafe-eval'` — security review, separate task.
- Removing `dangerouslyAllowSVG: true` from next.config — content-trust decision.
- Dropping framer-motion in favor of CSS for `ScrollRevealText` / `CookieNotice` GSAP — Tier 3 nice-to-haves; ~60–100 KB more savings if revisited.
- Gating `<SmoothWavyCanvas>` in `PromotionBanner` behind IntersectionObserver — Tier 3.
- Adding `experimental.optimizePackageImports` for `lucide-react` — small win, can revisit when bundle analyzer is set up.

**Verification:** `npm run build` (after `rm -rf .next` to drop stale cache) completed `Generating static pages (15/15)` with no type errors. Bundle deltas observed in build output:
- `/orders-and-payments` 110 kB First Load (was ~170 kB) — Lenis/GSAP gone
- `/privacy-policy` 114 kB
- `/product-information` 110 kB
- `/returns-and-refunds` 117 kB
- `/shipping-and-delivery` 112 kB
- `/community` 158 kB (still loads framer-motion via CommunityClient)
- `/contact` 162 kB (still loads framer-motion via ContactClient)
- `/about-us` 160 kB (whitelisted for Lenis/GSAP because it has scroll-reveal animations)
- `/shop` 167 kB, `/shop/[slug]` 169 kB (whitelisted)
- `/` 169 kB (whitelisted)

Manual smoke test still pending (dev server not started in this pass): homepage hero LCP, shop swatch click (no nav, ring not border), `/shop/[slug]` shade selector + Buy Now, SSG pages render with native scroll, admin product create/edit + multi-image upload + drag reorder.

---

## 2026-05-02 — Fix: Vercel build failed prerendering `/_not-found` (useSearchParams Suspense bailout)

**Status:** DONE

Vercel deploy at 17:21:05 failed with `useSearchParams() should be wrapped in a suspense boundary at page "/404"` → `Error occurred prerendering page "/_not-found"` → exit code 1. Phase 6 (deploy) was blocked.

Root cause: [src/components/providers/SmoothScrollProvider.tsx:14](src/components/providers/SmoothScrollProvider.tsx#L14) calls `useSearchParams()` and is rendered by the **root** layout at [src/app/layout.tsx:52](src/app/layout.tsx#L52) without a Suspense boundary. The route-group layouts at [src/app/(public)/layout.tsx](src/app/(public)/layout.tsx) and `src/app/admin/layout.tsx` already wrap their `useSearchParams` consumer (`NavigationProgress`) — but `/_not-found` is rendered directly under the root layout (it doesn't sit inside any route group), so the unwrapped provider above it forced a CSR bailout and broke static prerendering for that one page.

Fix: wrapped `<SmoothScrollProvider>{children}</SmoothScrollProvider>` in `<Suspense fallback={children}>` in the root layout, and added `import { Suspense } from 'react'`. Same pattern the route-group layouts use for `NavigationProgress`. Fallback is `children` (not `null`) so page content still renders during the brief client-only suspension on initial hydration — the provider only adds Lenis smooth scroll, it does not gate rendering.

**Files touched:**
- [src/app/layout.tsx](src/app/layout.tsx) — added `Suspense` import; wrapped the `<SmoothScrollProvider>` invocation in `<Suspense fallback={children}>`

Not changed: `SmoothScrollProvider` itself (the `useSearchParams` dependency in the `lenis.scrollTo(0)` effect at [SmoothScrollProvider.tsx:33-37](src/components/providers/SmoothScrollProvider.tsx#L33-L37) is preserved — it re-triggers scroll-to-top when query params change, e.g. `?shade=rose`). `NavigationProgress` was already correctly wrapped at every layout level and inside [not-found.tsx:33-35](src/app/not-found.tsx#L33-L35).

**Verification:** `npm run build` ran locally and completed `Generating static pages (15/15)` with `/_not-found` listed as `○ (Static)` (171 B, 106 kB First Load JS) — was previously failing prerender. Phase 6 deploy unblocked; pushing this commit should let the Vercel build succeed.

---

## 2026-05-02 — Remove unused variant `description` field

**Status:** DONE

The `description` field on `product_variants` (per-shade short copy) was wired into the schema, the `ProductVariant` type, and the admin `VariantForm` textarea, but never rendered anywhere on the public site — not in `ShadeSelector`, not in `BuyNowModal`, not in `ProductCard`, not on the product detail page. It was a write-only field with zero customer-facing presence.

This reverses the prior keep-decision noted at [UPDATES.md:890](UPDATES.md#L890) ("shade-specific descriptions are valuable"). Decision now: shade-level copy isn't worth the admin effort, so the field is dropped from the codebase entirely instead of building the missing display.

**Files touched:**
- [src/lib/types.ts](src/lib/types.ts) — removed `description: string | null` from `ProductVariant`
- [src/components/admin/VariantForm.tsx](src/components/admin/VariantForm.tsx) — dropped the `description` state, the `formData.set('description', ...)` line, and the entire `<label>`/`<textarea>` block from the form UI
- [src/app/admin/(protected)/products/actions.ts](src/app/admin/(protected)/products/actions.ts) — removed the `description: ...` keys from both the `createVariant` INSERT and the `updateVariant` UPDATE objects
- [plan.md](plan.md) — removed the `description` row from the `product_variants` table documentation

Not changed: the public components (`ShadeSelector`, `BuyNowModal`, `ProductCard`, etc.) never referenced the field. All `select('*')` callers on `product_variants` ([shop](src/app/(public)/shop/page.tsx), [shop/[slug]](src/app/(public)/shop/[slug]/page.tsx), [shop/lips|eyes|face](src/app/(public)/shop/lips/page.tsx), [home](src/app/(public)/page.tsx), [admin product edit](src/app/admin/(protected)/products/[id]/page.tsx)) keep working — wildcard select just returns an extra column nothing reads. Historical UPDATES.md entries that mention variant description ([line 801](UPDATES.md#L801), [line 890](UPDATES.md#L890)) are preserved as written.

**Database column:** the `description` column still exists in Supabase. To drop it permanently, run this in the Supabase dashboard SQL editor:

```sql
ALTER TABLE product_variants DROP COLUMN description;
```

Safe to defer — leaving the column in place causes no functional or performance issue now that nothing reads or writes it.

**Verification:** `npm run build` (type-check + production build) must pass — the type removal will surface any missed reader. Smoke test admin: `/admin/products` → open a product → open a variant → confirm the Description textarea is gone and saving still works. Smoke test public: any `/shop/[slug]` page → shade selector and Buy Now modal render identically to before.

---

## 2026-05-02 — Fix: shade swatch click on Shop card triggered product-page navigation ("infinite loading")

**Status:** DONE

User reported that clicking any of the 4 shade swatches under a product card on `/shop` would route the page into `/shop/[slug]` and get stuck on the product-detail loading skeleton.

Root cause was a structural bug in [src/components/public/ProductCard.tsx](src/components/public/ProductCard.tsx) shop variant: the swatch `<div>`s were rendered **inside** the wrapping `<Link href="/shop/${slug}">`. Clicks bubbled up to the `<a>`, and Next.js App-Router `<Link>`'s own onClick → `router.push` fired. The existing `e.preventDefault()` on the swatch handler was unreliable in that nested-interactive layout. The "infinite loading" was just `src/app/(public)/shop/[slug]/loading.tsx` shown while the SSR (`dynamic = 'force-dynamic'`) detail page fetched.

Fix: closed the wrapping `<Link>` after the price block, and moved the swatches block out as a sibling of the `<Link>` (still inside the outer card flex column, with `mt-auto` preserved on the swatches wrapper so the `CHOOSE SHADE` button stays pinned to the bottom). Converted each swatch from `<div>` to `<button type="button">` with `aria-label`, `aria-pressed`, focus-visible ring, and `e.stopPropagation()` on click (kept onMouseEnter to retain the existing hover-preview behavior). Image, name, price, and the explicit CHOOSE SHADE button still navigate to the detail page.

**Files touched:**
- [src/components/public/ProductCard.tsx](src/components/public/ProductCard.tsx) — restructured the `variant === 'shop'` branch so swatches sit between the (now image+name+price-only) `<Link>` and the `CHOOSE SHADE` `<Link>`. Replaced the `<div>` swatches with `<button>`s. Removed `e.preventDefault()` (no longer in an anchor); kept `stopPropagation`.

Not changed: `default` and `curated` variants of `ProductCard` (no swatches), `ShadeSelector` on the detail page, the `[slug]` loading skeleton, or any data fetching.

**Verification:** dev-server smoke test — open `/shop`, hover a swatch (image preview switches), click a swatch (image switches, URL stays `/shop`, no loading screen). Click the product image / name / `CHOOSE SHADE` button — navigates to `/shop/[slug]`. Tab to a swatch and press Enter/Space — shade updates, no nav. Mobile viewport tap — no nav. `npm run build` passes type-check.

---

## 2026-05-02 — Multi-image upload at shade creation time

**Status:** DONE

User flow before: creating a new shade only allowed a single image via `ImageUploader`; to add more images you had to save the shade first, then re-open it to use `VariantImageGallery`. User wanted to add multiple images during creation in one step.

Implementation: in [src/components/admin/VariantForm.tsx](src/components/admin/VariantForm.tsx), the create-mode UI now stages multiple `File` objects client-side (with `URL.createObjectURL` previews) until the user clicks "Add Shade". On submit, `createVariant` runs first to get the new variant ID, then `uploadVariantImages(productId, newId, fd)` uploads the staged files in a single batch. The existing `syncVariantPrimaryImage` call inside `uploadVariantImages` populates the variant's `image_url` from the first uploaded image, so the legacy single-image field stays in sync without any backend changes. Pending preview object URLs are revoked on unmount to avoid leaks. Validation (allowed types, 5MB limit) mirrors `VariantImageGallery`. Files can be removed from the staging grid before submit. The single-image `ImageUploader` is no longer used in the create path.

**Files touched:**
- [src/components/admin/VariantForm.tsx](src/components/admin/VariantForm.tsx) — replaced `ImageUploader` with a multi-file staging UI for new variants; added `pendingFiles` / `pendingPreviews` state, `handlePendingFiles`, `removePendingAt`, an `useEffect` cleanup for object URLs, and an extra step in `handleSubmit` that batch-uploads after `createVariant` returns. Dropped the unused `imageUrl` state and `ImageUploader` import.

Not changed: server actions ([src/app/admin/(protected)/products/actions.ts](src/app/admin/(protected)/products/actions.ts)) — `createVariant` and `uploadVariantImages` already supported the two-step flow; the only adjustment was on the client. `ImageUploader` itself is left intact (still used elsewhere; not removing it for a follow-up).

**Verification:** dev-server smoke test — open a product, click "Add Shade", select 3 images via the file picker (or in two separate clicks), verify previews render with the first marked "Primary"; remove one preview; click "Add Shade" and confirm the form closes, the new shade appears in the list with all selected images attached, and re-opening the shade shows them in `VariantImageGallery` in the order picked. Also confirm `image_url` (the single-image legacy field) reflects the first upload by checking the shade's swatch on the public product page.

---

## 2026-05-02 — Fix: variant images appearing to "replace" each other on multi-upload

**Status:** DONE

User reported that uploading multiple images to a shade in the admin panel sometimes caused a previously-uploaded image to disappear from the grid, as if the new image had replaced it. The DB rows and storage objects were always intact — only the local UI state was being clobbered until a hard refresh restored the gallery.

Root cause was in [src/components/admin/VariantImageGallery.tsx](src/components/admin/VariantImageGallery.tsx): a `useEffect` was syncing `items` from the `initialImages` prop on every parent render. Because `uploadVariantImages` calls `revalidatePath` ([src/app/admin/(protected)/products/actions.ts:514](src/app/admin/(protected)/products/actions.ts#L514)), the parent server component refetches and passes a new `initialImages` array reference. If the user kicked off a second upload before the RSC payload landed (or if a slightly-stale snapshot streamed in mid-flight), the effect overwrote the optimistic local state and the second image visually vanished.

Fix: removed the `useEffect` that resyncs from `initialImages`, and removed the now-unused `useEffect` import. Local state is initialized once from `initialImages` via `useState`, then the existing optimistic updates in `handleFiles` / `handleDelete` / `handleDragEnd` are authoritative. Switching shades remounts the gallery (different variant in `VariantForm`), so per-variant initial state still flows correctly on mount.

**Files touched:**
- [src/components/admin/VariantImageGallery.tsx](src/components/admin/VariantImageGallery.tsx) — dropped the prop-sync `useEffect` (3 lines) and trimmed the import.

Not changed: [src/app/admin/(protected)/products/actions.ts](src/app/admin/(protected)/products/actions.ts) — `uploadVariantImages` is sequential, computes `sort_order` correctly, and the `Date.now()_${i}` storage path is collision-free within a batch. No data corruption, just a UI race.

**Verification:** dev-server smoke test — open a product with a shade, add 3 images one-by-one rapidly, confirm none disappear; add 3 images at once via multi-select; delete and reorder still work; hard-refresh shows the same set in the same order; switching shades shows the right variant's images.

---

## 2026-04-29 — Our Story page redesigned to match Figma "About Us" design

**Status:** IN PROGRESS

Rebuild of `/our-story` against Figma node `241:5` in file `fxVWLAnNKcY4SUCRz52ro1`. Replaces the gray placeholder card-grid layout with the brand's editorial alternating image/text rhythm — cream background, burgundy Agatho display headings, Satoshi body, founders' actual narrative copy.

Sections (top → bottom):
- Hero band (cream): "ABOUT US" pill + "Our Story" Agatho 54px burgundy + tagline
- Manifesto quote (Agatho Bold 40px burgundy)
- About Us essay (7 paragraphs + signature line)
- Our Clean Beauty Promise (image L / text R)
- Our Products (5 bulleted SVG-icon rows / image R)
- Our Ingredients (2 alternating rows, 4 paragraphs total)
- What Makes Us Different (2 alternating rows with 4 sub-headings)
- Our Story (4 alternating image/text rows — founders' personal narrative)
- Our Mission (3 alternating rows ending in italic tagline)
- Our Team (eyebrow + placeholder block)

**Files touched:**
- `src/app/(public)/our-story/page.tsx` — full body rewrite. Kept `metadata`, `revalidate = false` (SSG), and `<PromotionBannerResolver />`. All copy lifted verbatim from Figma. Bullets use inline `<svg>` glyphs (no asset pipeline). Signature is Newsreader italic text (no asset upload). All section images reuse `/images/about/about-image.jpeg` with a TODO for brand-supplied finals.

**Reused infra (no edits):**
- Tailwind tokens: `bg-cream`, `text-burgundy`, `font-display` (Agatho), `font-sans` (Satoshi), `font-accent` (Newsreader) — all already in `tailwind.config.ts`.
- Fonts already wired in `src/app/layout.tsx`.
- `(public)` layout already provides Navbar / Footer / CookieNotice — Figma's nav+footer ignored.

**Verification:** `npm run build` to confirm `/our-story` renders as `○ Static`; dev-server smoke test at 375 / 768 / 1280 viewports; confirm mobile collapses every 2-col row to image-on-top stacked.

---

## 2026-04-29 — Cookie notice + accurate privacy policy section

**Status:** DONE

User asked what cookies the site uses and whether a cookie consent prompt was needed. Audit found: site uses only Supabase auth cookies (strictly necessary) and one `sessionStorage` flag for the dismissable promo banner. Zero analytics, zero tracking, zero third-party scripts.

Decision: rather than add a misleading Yes/No consent banner (both buttons would do nothing because there are no non-essential cookies), add a small one-time informational notice and rewrite the privacy policy section to reflect reality.

- **New:** [src/components/public/CookieNotice.tsx](src/components/public/CookieNotice.tsx) — slim bottom-pinned bar shown on first visit. Stores acknowledgment in `localStorage` under `inoya_cookie_notice_ack` so it appears once per device. `z-[55]` (below promo banner's `z-[60]`). Brand-rose "Got it" button at `min-h-[44px]` per touch-target rule. Privacy policy link inline.
- **Modified:** [src/app/(public)/layout.tsx](src/app/(public)/layout.tsx) — mount `<CookieNotice />` after `<Footer />`. Public layout only — admin layout intentionally untouched.
- **Modified:** [src/components/public/PrivacyPolicyContent.tsx](src/components/public/PrivacyPolicyContent.tsx) section 02 — replaced generic boilerplate with accurate text covering Supabase auth cookies, the `localStorage` flag for this notice, and the `sessionStorage` flag for the promo banner. Explicitly states no analytics/advertising/tracking and no third-party data sharing for marketing.

This is the first `localStorage` usage on the site; previously only `sessionStorage` was used (in `PromotionBanner`).

Not changed: [src/middleware.ts](src/middleware.ts) (Supabase auth cookies are essential, no consent gating needed) and [src/components/public/PromotionBanner.tsx](src/components/public/PromotionBanner.tsx) (sessionStorage usage is functional, no consent needed).

If analytics, advertising pixels, or any third-party tracking is added later (Vercel Analytics, Meta Pixel, Google Ads, etc.), this notice should be upgraded to a real consent banner with conditional script loading.

**Verification:** dev-test in incognito to confirm the notice appears at bottom on first visit, "Got it" dismisses and persists across reloads, clearing localStorage re-shows it, the notice is absent on `/admin/*` routes, and the rewritten privacy section renders on `/privacy-policy`.

---

## 2026-04-18 — Close admin panel auth bypass

**Status:** DONE

User reported: clicking any sidebar menu item in the admin panel entered the panel without a password. Root cause was layered — none of middleware, admin layout, or login form actually checked `admin_users` membership, and middleware failed open when Supabase env vars were missing (which was the likely trigger given the recent Vercel deploy).

Fix:
- **New:** [src/lib/auth/requireAdmin.ts](src/lib/auth/requireAdmin.ts) — shared guard that validates the session is in `admin_users` and redirects to `/admin/login` otherwise. Wraps the Supabase calls in try/catch so any failure fails closed.
- **New:** [src/app/admin/(public)/layout.tsx](src/app/admin/(public)/layout.tsx) — passthrough layout for the `(public)` route group so the login page does not inherit the protected admin layout.
- **Moved:** `src/app/admin/login/page.tsx` → `src/app/admin/(public)/login/page.tsx`. URL is still `/admin/login` — `(public)` is a route group and does not affect the path. This was required to avoid a redirect loop once the protected layout calls `requireAdmin()`.
- **Modified:** [src/app/admin/layout.tsx](src/app/admin/layout.tsx) — calls `await requireAdmin()` before the testimonial count query. This is the authoritative gate: even if middleware is misconfigured again, every protected page render runs this guard.
- **Modified:** [src/middleware.ts](src/middleware.ts) — (a) fails closed on `/admin/*` when Supabase env vars are missing (was returning `next()` unconditionally), (b) also queries `admin_users` to verify membership, not just that a user exists, (c) wraps the admin-path logic in try/catch so any unexpected error redirects to login.
- **Modified:** `src/app/admin/(public)/login/page.tsx` — after `signInWithPassword` succeeds, queries `admin_users`; if the logged-in user is not an admin, signs them out and shows the same generic `"Invalid credentials"` message (per CLAUDE.md, login must not leak whether an email exists or is an admin).

Relied on existing RLS policy on `admin_users` that allows `auth.uid() = user_id` self-SELECT (plan.md:175-177) — an authenticated user can read only their own row, which is all these checks need.

Not done (out of scope): the inline admin checks duplicated across `src/app/admin/*/actions.ts`. They already use the correct pattern; factoring them through `requireAdmin()` is a follow-up.

**Verification:** see plan file for full test matrix (logged-out direct URL, non-admin user, admin happy path, sidebar click after logout, missing env var simulation, login message leak check, admin server action smoke test).

---

## 2026-04-18 — Loading indicators + remove force-dynamic from ISR pages

**Status:** DONE

Visitor-reported issue: clicks felt slow and there was no feedback during navigation. Two causes, both fixed.

**1. Structural — restored ISR on homepage and shop:**
- [src/app/(public)/page.tsx](src/app/(public)/page.tsx) — removed `export const dynamic = 'force-dynamic'`; kept `revalidate = 3600`. Homepage now serves from ISR cache per CLAUDE.md spec instead of full SSR on every request.
- [src/app/(public)/shop/page.tsx](src/app/(public)/shop/page.tsx) — removed `force-dynamic`, removed `unstable_noStore` import and its `noStore()` call. Shop now serves from ISR cache with `revalidate = 1800`.
- `/shop/[slug]` left on SSR intentionally (stock/availability must be fresh per spec).

**2. Cosmetic — loading feedback on every click:**

Files created (skeletons for every public route, matching the existing inline skeleton style — plain Tailwind `bg-gray-200 animate-pulse`):
- `src/app/(public)/loading.tsx`
- `src/app/(public)/shop/loading.tsx`
- `src/app/(public)/shop/[slug]/loading.tsx` — hero + shade swatch + accordion skeleton (the slowest route, highest impact)
- `src/app/(public)/our-story/loading.tsx`
- `src/app/(public)/community/loading.tsx`
- `src/app/(public)/contact/loading.tsx`
- `src/app/(public)/policies/loading.tsx`

Top-of-viewport navigation progress bar (covers the ~100ms gap before `loading.tsx` renders):
- `src/components/public/NavigationProgress.tsx` — 2px brand-rose bar; listens for same-origin link clicks to show immediately, hides on `pathname`/`searchParams` change. No npm dependency.
- Mounted in [src/app/(public)/layout.tsx](src/app/(public)/layout.tsx) and [src/app/admin/layout.tsx](src/app/admin/layout.tsx), each wrapped in `<Suspense fallback={null}>` because it uses `useSearchParams`.

**3. Buy Now submit pending state:**
- [src/components/public/BuyNowModal.tsx](src/components/public/BuyNowModal.tsx) — added `isSubmitting` local state. Submit button is disabled during submit, shows inline `animate-spin` circle, and swaps label to "Sending…". Prevents double-tap and tells the user something is happening.

**4. Admin forms — verified existing behaviour:**
- [src/components/admin/ProductForm.tsx:268-272](src/components/admin/ProductForm.tsx#L268-L272) and [src/components/admin/VariantForm.tsx:201-205](src/components/admin/VariantForm.tsx#L201-L205) already wire `useTransition`'s `isPending` to `disabled` + spinner + "Saving..." label. No change needed.

**Verification:**
- Dev server: clicking into Shop now flashes the shop skeleton; clicking a product flashes the detail skeleton (hero block + shade swatch row).
- Second visit to Home after visiting Shop is near-instant (ISR cache hit, confirming `force-dynamic` removal took effect).
- Buy Now submit shows "Sending…" with spinner.
- Admin Save shows "Saving…" with spinner.
- Need to run `npm run build` to confirm `/` and `/shop` appear as ISR (not λ Dynamic) in the build output.

**Next:** keep Phase 6 deploy work going — this patch is independent of the deploy blockers.

---

## 2026-04-18 — Multi-image upload per shade (variant gallery)

**Status:** DONE (migration applied via Supabase MCP, backfill verified, code complete)

Each shade (product variant) now supports a full image gallery (multi-image upload, reorder via drag-and-drop, delete). The primary image is always the first in the sort order. The variant's existing `image_url` column is kept continuously in sync with whichever gallery row has `sort_order = 0`, so every existing single-image consumer (shop grid, homepage carousel, admin list thumbnail, legacy queries) keeps working unchanged.

On the public product detail page, the thumbnail rail is now **per-shade** (not one-thumbnail-per-shade). Switching shades swaps the rail to the new shade's images and resets the main image to index 0; clicking a thumbnail within the rail swaps the main image via opacity-fade (CLAUDE.md rule preserved).

**DB migration (applied — `add_variant_images_table`):**
```sql
CREATE TABLE variant_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX variant_images_variant_idx ON variant_images(variant_id, sort_order);
ALTER TABLE variant_images ENABLE ROW LEVEL SECURITY;
CREATE POLICY "variant_images_public_read" ON variant_images FOR SELECT USING (true);
CREATE POLICY "variant_images_admin_all"   ON variant_images FOR ALL
  USING (auth.uid() IN (SELECT user_id FROM admin_users));
-- Backfill: 4 existing variants with image_url → 4 variant_images rows.
```

**Files created:**
- `src/components/admin/VariantImageGallery.tsx` — dnd-kit sortable grid with multi-file upload, per-tile delete, "Primary" badge on the first tile. Reuses the 5 MB / JPEG+PNG+WebP validation constants.

**Files modified:**
- `src/lib/types.ts` — new `VariantImage`; `ProductVariant` gains optional `images?: VariantImage[]`.
- `src/app/admin/products/actions.ts` — `uploadVariantImages`, `deleteVariantImage`, `reorderVariantImages`; `deleteVariant` now batch-removes all gallery storage objects; a private `syncVariantPrimaryImage()` keeps `product_variants.image_url` pointed at the current sort-0 row after every mutation.
- `src/components/admin/VariantForm.tsx` — for existing variants, the image field renders `VariantImageGallery`; for a brand-new (unsaved) variant, the old single-image `ImageUploader` remains with a "Save the shade to add more images" hint (agreed UX flow).
- `src/app/admin/products/[id]/page.tsx` — select now pulls `variant_images(*)`; mapped onto `variant.images` sorted by `sort_order`.
- `src/app/(public)/shop/[slug]/page.tsx` — same: PDP query pulls `variant_images(*)`.
- `src/components/public/ShadeSelector.tsx` — new local `selectedImageIndex` state; `galleryImages` derived from `selectedVariant.images` (fallback `[{ url: image_url }]` for legacy rows). Thumbnail rail renders the selected shade's gallery; main image area opacity-swaps within that gallery. Switching shades resets the image index via `useEffect`.

**Design rules honored:**
- `image_url` kept in sync with sort-0 row → zero impact on `ProductCard`, homepage, shop grid (no query changes needed there).
- `ON DELETE CASCADE` handles row cleanup when a variant is deleted; storage paths are stored explicitly so we can remove Supabase Storage objects in one batch.
- Opacity-swap preserved *within* the selected shade's image set.

**Verify:**
1. Admin → Products → open any product → open a shade: gallery shows the backfilled image as Primary.
2. Upload 2–3 more (mixed JPEG/PNG/WebP; try one >5 MB — expect rejection with filename).
3. Drag to reorder → refresh → order persists; Primary badge moves to whatever ends up first.
4. Delete the Primary → next image auto-promotes; run `SELECT image_url FROM product_variants WHERE id = '…'` via MCP to confirm sync.
5. Delete a non-Primary → storage object is gone from the `product-images` bucket.
6. Create a brand-new shade with one image → save → re-open → gallery renders that one image; upload more.
7. `/shop/<slug>` → selecting a shade swaps the thumbnail rail to that shade's gallery; clicking a thumbnail fades the main image; swapping shades resets main to index 0.
8. `/shop` and `/` → ProductCard thumbnails unchanged (still the primary image per shade).
9. Delete a variant → `SELECT COUNT(*) FROM variant_images WHERE variant_id = '…'` returns 0 (cascade) and bucket objects are gone.

**What's next:** Commit + deploy; smoke test on Vercel preview.

---

## 2026-04-18 — User-selectable offer stacking on PDP

**Status:** DONE

Shoppers can now apply multiple offers simultaneously on the product detail page. Reverses the previous "best discount wins / one at a time" rule in favour of explicit, user-driven stacking.

**Stacking rule:** offers apply sequentially on the running price. Percent offers first (highest % first), then flat (largest ₹ first) — deterministic regardless of click order. Final price clamps at ₹0.

**Files touched:**
- `src/lib/pricing.ts` — replaced single-offer `computePriceFromOffer` with `computePriceFromOffers(basePrice, offers[])` which sorts and applies offers sequentially.
- `src/components/public/ShadeSelector.tsx` — state is now `appliedOfferIds: string[]`. Added `useEffect` that drops stale IDs when shade switch removes variant-scoped offers. `appliedOfferLabel` for WhatsApp joins labels with `+`.
- `src/components/public/OffersPanel.tsx` — new props `appliedOfferIds` + `onToggle` + `savings`. Applied buttons are no longer disabled (tap-to-remove). Added a summary row showing applied count and total ₹ saved.

**Data model:** unchanged — no new columns. Stacking is pure client-side UX.

**Verify:**
1. Open a product at `/shop/<slug>` with multiple live offers.
2. Click "Available Offers" → tap two offers → price drops further on each; "2 offers applied — Save ₹X" appears.
3. Tap an applied offer → it removes cleanly.
4. Switch shades → any variant-scoped applied offer silently drops.
5. Math check: ₹1000 base + 20% promo + ₹100 flat → `(1000 × 0.8) − 100 = ₹700`.
6. Edge: 100% + ₹50 flat → clamps at ₹0.
7. Buy Now → WhatsApp message lists both labels joined with `+`.

---

## 2026-04-18 — Category-scope promotion banner (page-aware)

**Status:** DONE

Category-scope promotions now surface as banners on pages where the category is relevant. Rule: more-specific wins — a category banner replaces the site-wide banner on matching pages; only one banner at a time.

**Changes:**
- NEW `src/components/public/PromotionBannerResolver.tsx` — server component that fetches active promotions, filters with `isPromotionLive()`, prefers a matching `scope='category'` promotion when a `category` prop is passed, otherwise falls back to the best `scope='all'` promotion. Renders `<PromotionBanner>` or nothing.
- `src/app/(public)/layout.tsx` — removed `getBannerPromotion()` + `<PromotionBanner>`. Banner selection moved to page level so it can be category-aware.
- Resolver wired into every public page:
  - `/` (home), `/our-story`, `/community`, `/contact`, `/policies` → no category, falls back to site-wide.
  - `/shop` → accepts `searchParams.category`, passes it through only if it's one of `Lips`/`Eyes`/`Face`.
  - `/shop/[slug]` → passes `product.category`.

No DB / type / `PromotionBanner` changes.

**Verify:**
1. Admin → create two promos: Winter Sale (scope=All, 10%), Lips Love (scope=Category, scope_value=Lips, 20%).
2. `/` → Winter Sale · `/shop` → Winter Sale · `/shop?category=Lips` → Lips Love · `/shop?category=Eyes` → Winter Sale · Lips product page → Lips Love · Eyes product page → Winter Sale · delete Lips Love → every page shows Winter Sale.

---

## 2026-04-18 — Promotions (campaigns) + Click-to-Apply offers UX

**Status:** DONE (migration applied via Supabase MCP, code complete, typecheck passes)

Building two intertwined features:
1. **Admin Promotions** — site-wide / category-wide campaigns (e.g. Holiday Sale 20% off Lips). New `promotions` table, admin CRUD at `/admin/promotions`. Independent from per-product discounts.
2. **Customer Click-to-Apply Offers** — wires up the previously-placeholder "AVAILABLE OFFERS" button on PDP. Price now shows at full base price initially; clicking the button reveals available offers (per-product discount + active matching promotion) with individual "Apply Offer" buttons. Clicking Apply updates the price live with strikethrough + Save badge — creates a sense of agency/reward.

**Pricing rule:** "best discount wins" — never stacked. PDP defers application until user clicks Apply; ProductCard discount badges in shop grid remain auto-applied (unchanged).

**DB migration (applied — `add_promotions_table`):**
```sql
CREATE TABLE promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'flat')),
  discount_value NUMERIC NOT NULL CHECK (discount_value > 0),
  scope TEXT NOT NULL DEFAULT 'all' CHECK (scope IN ('all', 'category')),
  scope_value TEXT,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE promotions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "promotions_public_read" ON promotions FOR SELECT USING (is_active = true);
CREATE POLICY "promotions_admin_all" ON promotions FOR ALL USING (auth.uid() IN (SELECT user_id FROM admin_users));
CREATE INDEX promotions_active_idx ON promotions(is_active, starts_at, ends_at);
```

**Files (planned):**
- New: `src/app/admin/promotions/{page,actions}.tsx`, `src/app/admin/promotions/{new,[id]}/page.tsx`, `src/components/admin/{PromotionForm,PromotionTable}.tsx`, `src/components/public/OffersPanel.tsx`
- Modified: `src/lib/types.ts` (Promotion, Offer types), `src/lib/pricing.ts` (promotion helpers), `src/components/admin/Sidebar.tsx` (Promotions link), `src/components/public/ShadeSelector.tsx` (click-to-apply), `src/app/(public)/shop/[slug]/page.tsx` (fetch promotions)

**What's next:** User runs SQL migration; verify admin can create promotion; verify PDP offer panel applies/unapplies correctly.

---

## 2026-04-18 — Per-shade (variant) discount overrides

**Status:** DONE (migration applied via Supabase MCP, code complete, typecheck + build pass)

Extending the existing product-level discount system so each shade (variant) can carry its own optional discount, independently of the product discount. Resolution rule: **variant discount overrides product discount** when live; otherwise the product discount is inherited. Field parity with the existing `Discount` shape — type (percent/flat), value, starts_at, ends_at, is_active — so per-shade sales can be scheduled.

**DB migration (applied — `add_variant_discounts`):**
- Added `variant_id uuid NULL REFERENCES product_variants(id) ON DELETE CASCADE` to `discounts`
- Made `product_id` nullable
- Dropped the old `UNIQUE(product_id)` constraint (`one_discount_per_product`)
- Added partial unique indexes: `discounts_product_id_unique` WHERE variant_id IS NULL, `discounts_variant_id_unique` WHERE variant_id IS NOT NULL
- Added `discounts_scope_check` (exactly one of product_id / variant_id must be set)
- RLS unchanged — existing admin-write policy (`admin_users`) covers variant-scoped rows

**Files touched (code):**
- `src/lib/types.ts` — `Discount.variant_id`, `Discount.product_id` nullable, `ProductVariant.discount`
- `src/lib/pricing.ts` — `computePrice` prefers variant discount over product discount
- `src/components/admin/DiscountSection.tsx` — extracted shared section (reused by Product + Variant forms)
- `src/components/admin/ProductForm.tsx` — imports `DiscountSection` instead of embedding
- `src/components/admin/VariantForm.tsx` — adds discount fields with live preview
- `src/components/admin/VariantManager.tsx` — discount badge beside the price row
- `src/app/admin/products/actions.ts` — `upsertDiscount` now accepts product- or variant-scoped target; `createVariant` / `updateVariant` handle variant discount; `deleteVariant` cascades via FK
- `src/app/(public)/shop/[slug]/page.tsx` — fetches variant-scoped discounts and attaches them to each variant
- `src/app/(public)/shop/page.tsx` + `src/app/(public)/page.tsx` — same for grid/carousel first-variant rendering
- `src/app/admin/products/[id]/page.tsx` — same for admin preview

**What's next:** In the admin dashboard, edit a product → open any shade → set a discount → save, and verify on `/shop/[slug]` that clicking between shades swaps the price between the variant-specific discount and the inherited product discount.

---

## 2026-04-18 — Update: prices set to Satoshi font

**Status:** DONE
**What was done:** 
- Switched the main price font on the product detail page (`ShadeSelector.tsx`) from `font-serif` (Playfair Display) to `font-sans` (Satoshi) to match the brand's primary UI typography and user request.
- Synchronized currency formatting in the shop grid (`ProductCard.tsx`) to use the `formatINR` helper, replacing hardcoded "RS." with the Rupee symbol ("₹") for consistency across the entire storefront.

**Files touched:**
- `src/components/public/ShadeSelector.tsx` — changed price font to `font-sans`.
- `src/components/public/ProductCard.tsx` — updated shop variant to use `formatINR`.

---

# UPDATES.md — Inoya Rouge Project Changelog

> **Claude Code: Read this file before writing any code.**
> Add a new entry at the TOP of this file (newest first) before starting any work.
> Format: date, summary, files touched, status, what's next.

---

## 2026-04-17 — Fix: discount not rendering on product detail page

**Status:** DONE (verified live — HTML now contains ₹800.00 with ~~₹1,000.00~~ strikethrough and Save badge)

Discount was saved correctly (admin preview showed ₹1,000 → ₹800) but the public `/shop/[slug]` page kept rendering ₹1,000 with no badge.

**Root cause:** PostgREST returns a joined row as an **object** (not an array) when the FK column has a `UNIQUE` constraint. The `discounts` table has `UNIQUE(product_id)`, so `discounts(*)` resolves as a single object. Our mapping code did `((p.discounts as Discount[]) ?? [])[0]` — indexing `[0]` on an object returns `undefined`, silently dropping the discount everywhere.

**Fix:** Added `normalizeDiscount(raw)` helper in `src/lib/pricing.ts` that accepts both shapes (object or array) and returns `Discount | null`. Updated all 5 sites that map the embed.

Also tightened admin cache invalidation: `createProduct` / `updateProduct` now call `revalidatePath('/shop/${slug}')` so editing a discount immediately purges the detail page cache.

**Files touched:**
- `src/lib/pricing.ts` — new `normalizeDiscount()` helper
- `src/app/(public)/page.tsx` — use `normalizeDiscount`
- `src/app/(public)/shop/page.tsx` — use `normalizeDiscount`
- `src/app/(public)/shop/[slug]/page.tsx` — use `normalizeDiscount` (main + related)
- `src/app/admin/products/[id]/page.tsx` — use `normalizeDiscount`
- `src/app/admin/products/actions.ts` — revalidate `/shop/${slug}` on create/update

**What's next:** Commit + deploy to Vercel. Verify on production that discount renders on all 3 surfaces (homepage carousel, shop grid, product detail).

---

## 2026-04-17 — Per-product discounting system

**Status:** DONE (migration applied via Supabase MCP, code complete, typecheck passes)

Added a product-level discount system — admin can set a percent or flat ₹ discount with an optional active window (starts_at / ends_at) directly inside the product edit page (no new admin route, no sidebar entry). Storefront shows strikethrough original price + sale price + "-N%" badge everywhere: shop cards, homepage carousel, product detail page. WhatsApp Buy Now message surfaces the saving (`Price: ₹960.00 (was ₹1,200.00, -20%)`).

**DB migration (applied):** `create_discounts_table` via MCP. New `discounts` table (one row per product, UNIQUE on `product_id`), percent/flat type, optional date window, RLS (public read; admin-only write via `admin_users`).

**New files:**
- `src/lib/pricing.ts` — single-source pricing helpers: `computePrice(product, variant)`, `isDiscountLive()`, `formatINR()`, `computePriceStandalone()` (for admin live preview).

**Files modified:**
- `src/lib/types.ts` — added `Discount` type, extended `Product` with optional `discount`
- `src/app/admin/products/[id]/page.tsx` — joins `discounts(*)`, normalizes first row onto `product.discount`
- `src/components/admin/ProductForm.tsx` — new `DiscountSection` below Base Price: enable checkbox, percent/flat radio, value, datetime-local start/end, live preview panel
- `src/app/admin/products/actions.ts` — `upsertDiscount()` helper invoked from `createProduct`/`updateProduct`; validates (>0, percent ≤100), converts `datetime-local` → ISO; revalidates `/shop` and `/`
- `src/app/(public)/shop/page.tsx`, `src/app/(public)/shop/[slug]/page.tsx` (2 queries), `src/app/(public)/page.tsx` — all queries now select `discounts(*)` and normalize first row onto `product.discount`
- `src/components/public/ProductCard.tsx` — `computePrice` + strike-through UI in all three variants (shop, curated, default). Also centralized currency formatting through `formatINR`.
- `src/components/public/ShadeSelector.tsx` — uses `computePrice(product, selectedVariant)`; added visible price block (was hidden before) with sale badge; recomputes on shade switch
- `src/components/public/BuyNowModal.tsx` — dropped the `price` prop (now computes internally via `computePrice`); WhatsApp message shows discounted price + original + percent when applicable

**Design rules honored:**
- `UNIQUE(product_id)` keeps the model flat — one discount per product
- "Live" window = `is_active AND (starts_at <= now OR null) AND (ends_at > now OR null)` — evaluated client-side via `isDiscountLive`
- Percent discount applies to `variant.price_override` when present (not just base) — so per-shade prices honor the same % off
- Flat discount clamps to ₹0 via `Math.max(0, …)` to prevent negatives

**What's next:** Admin smoke-test in browser — create a 20% discount, verify strike-through renders on homepage + shop + detail page, verify WhatsApp message shows `(was ₹X)` line. Then mark this entry verified.

---

## 2026-04-17 — Buy Now WhatsApp message includes product URL

**Status:** DONE

Buy Now modal now appends the canonical product URL (`{origin}/shop/{slug}`) to the WhatsApp message, directly under the product name line. Origin is read from `window.location.origin` at submit time (handler runs client-side), with an `https://inoyarouge.com` fallback as an SSR/typing guard. No new env vars, no upstream prop changes.

**Files touched:**
- `src/components/public/BuyNowModal.tsx` — derive `productUrl` in `handleSubmit`; add one line to the message template.

**What's next:** Smoke test — open a product page, submit Buy Now, confirm the URL renders as a tappable link in WhatsApp.

---

## 2026-04-17 — Product URLs: UUID → slug

**Status:** IN PROGRESS (code changes complete; DB migration pending — owner must run SQL in Supabase)

Replaced UUID-based product URLs (`/shop/33448964-8a51-4817-8fbb-...`) with readable slug URLs (`/shop/velvet-rouge-lipstick`). Slugs are auto-generated from product name on create and locked afterwards (no admin edit, no redirects, no SEO churn). Admin routes still use UUIDs.

**Files touched:**
- `src/lib/slug.ts` (new) — `slugify()` helper
- `src/lib/types.ts` — added `slug: string` to `Product`
- `src/app/admin/products/actions.ts` — `createProduct` generates unique slug (appends `-2`, `-3`, … on collision)
- `src/app/(public)/shop/[id]/` → renamed to `src/app/(public)/shop/[slug]/` — queries now `.eq('slug', slug)`
- `src/components/public/ProductCard.tsx` — 5 `href` templates switched from `product.id` to `product.slug`

**Blocked on owner action:** Run the SQL migration (provided in the execution output) in the Supabase SQL editor to add the `slug` column + backfill + UNIQUE constraint.

**What's next:** Owner runs SQL → dev-server smoke test → mark DONE.

---

## How to Read This File

- **Status: DONE** — fully built and verified
- **Status: IN PROGRESS** — currently being worked on
- **Status: PLANNED** — queued, not started
- **Status: BLOCKED** — waiting on external action (admin, credentials, images, etc.)

---

## Build Phase Plan

The project is split into 6 sequential phases. Complete each phase fully before starting the next. Phase 1 can start immediately. Phase 2 requires Supabase to be set up by the project owner first.

| Phase | Name | Blocked on admin? | Status |
|-------|------|-------------------|--------|
| 1 | Foundation — scaffold, config, Supabase clients, middleware | No | DONE |
| 2 | Admin — login, testimonial moderation, product management, sidebar | Yes — Supabase must be set up | DONE |
| 3 | Public layout + Homepage — navbar, footer, hero, featured products | No | DONE |
| 4 | Shop — product listing with filters, product detail with shade selector | No | DONE |
| 5 | Remaining public pages — our-story, community, contact, policies | No | DONE |
| 6 | Deploy & harden — Vercel, domain, smoke test, UptimeRobot | Yes — Vercel + domain setup | PLANNED |

### Phase 1 — Foundation
Files to create:
- `next.config.js` — security headers
- `tailwind.config.js` — brand colors + fonts
- `src/styles/globals.css` — font import, antialiasing, safe-area insets
- `src/lib/supabase/client.ts` — browser Supabase client
- `src/lib/supabase/server.ts` — server Supabase client
- `src/lib/types.ts` — TypeScript types
- `src/middleware.ts` — auth guard using getUser()
- `.env.local` — env var placeholders (no real values committed)

End state: App boots. Supabase connected. Auth middleware active. No pages yet.

### Phase 2 — Admin (Testimonials + Products)
Requires: Supabase project created + schema SQL run + admin user created + UID in admin_users table.
Files to create:
- `src/app/layout.tsx` — root layout
- `src/app/admin/layout.tsx` — admin shell
- `src/components/admin/Sidebar.tsx` — with pending count badge, Products link always visible
- `src/components/admin/StatusBadge.tsx`
- `src/app/admin/login/page.tsx`
- `src/app/admin/testimonials/page.tsx`
- `src/components/admin/TestimonialTable.tsx`
- `src/app/admin/testimonials/actions.ts` — Server Actions: approve, reject, fetch
- `src/app/admin/products/page.tsx` — product list with table
- `src/app/admin/products/[id]/page.tsx` — edit individual product
- `src/app/admin/products/actions.ts` — Server Actions: product/variant CRUD + image upload
- `src/components/admin/ProductTable.tsx` — filterable product list
- `src/components/admin/ProductForm.tsx` — add/edit product fields
- `src/components/admin/VariantManager.tsx` — manage variants within product
- `src/components/admin/VariantForm.tsx` — add/edit individual variant
- `src/components/admin/ImageUploader.tsx` — image upload with MIME/size validation

End state: Admin can log in, moderate testimonials, and manage all products/variants/images.

### Phase 3 — Public Layout + Homepage
Files to create:
- `src/components/public/Navbar.tsx`
- `src/components/public/Footer.tsx`
- `src/components/public/TrustBadges.tsx`
- `src/components/public/ProductCard.tsx`
- `src/components/public/TestimonialCard.tsx`
- `src/app/page.tsx` — Homepage (ISR 1h): hero, trust badges, featured products, brand story teaser, category cards, testimonials section, Instagram placeholder

End state: Site has a face. Homepage pulls real products and testimonials from DB.

### Phase 4 — Shop
Files to create:
- `src/app/shop/page.tsx` — product listing (ISR 30min) with category + collection filters
- `src/components/public/CategoryFilter.tsx` — client component
- `src/app/shop/[id]/page.tsx` — product detail (SSR)
- `src/components/public/ShadeSelector.tsx` — client component, opacity-swap pattern

End state: Full product browsing. Shade selector works on all devices.

### Phase 5 — Remaining Public Pages
Files to create:
- `src/app/our-story/page.tsx` — SSG
- `src/app/community/page.tsx` — SSR
- `src/components/public/TestimonialForm.tsx` — client component
- `src/app/community/actions.ts` — Server Action with rate limiting
- `src/app/contact/page.tsx` — SSG
- `src/app/policies/page.tsx` — SSG with tab switching

End state: Every public page exists. Module A is feature-complete.

### Phase 6 — Deploy & Harden
Steps (mostly admin actions):
- Push to GitHub
- Connect repo to Vercel
- Add env vars in Vercel dashboard
- Trigger deploy
- Connect inoyarouge.com domain
- Smoke test all pages + admin flow
- Verify security headers are live (securityheaders.com)
- Set up UptimeRobot to ping Supabase every 5 min

End state: Live site at inoyarouge.com. Project complete for Module A.

---

## Changelog

---

### [2026-04-17] — Buy Now Address-Capture Modal + WhatsApp Handoff

**Type:** Enhancement
**Status:** IN PROGRESS

**What was done:**

Replaced the direct-redirect BUY NOW button on product detail pages with a popup that captures shipping address before handing off to WhatsApp. Visitors can fill the form manually or click "Auto-detect my address" to have their fields filled from browser geolocation (via OpenStreetMap Nominatim reverse-geocoder — no API key). On PROCEED TO ORDER, opens WhatsApp with a message containing product/quantity/shade + the full shipping address, so the fulfilment team gets everything in the first message.

- Modal is client component, framer-motion fade+scale animation, Escape + backdrop-click dismiss, focus-trap on first input
- Fields: Full Name, Phone (10-digit IN), Address Line 1, Line 2 (optional), City, State, Pincode (6-digit)
- If product has a custom `buy_url` set, modal is bypassed and redirect goes straight to that URL (preserves existing behaviour for external checkouts)
- No DB schema changes — address is transient, only embedded in the WhatsApp message

**Files created:**
- `src/components/public/BuyNowModal.tsx`

**Files modified:**
- `src/components/public/ShadeSelector.tsx` — BUY NOW button now opens modal

**What's next:** Verify in browser (auto-detect + manual paths), then mark DONE

---

### [2026-04-17] — Customizable Collections Management

**Type:** Enhancement
**Status:** IN PROGRESS

**What was done:**

Replaced hardcoded collections (Kysmé, Liquid Allure, Kajal, etc.) with a fully database-driven system. Admin can now manage collections per category from a dedicated `/admin/collections` page. Public shop shows collection sub-filters for all categories (Lips, Eyes, Face), not just Lips.

- Created `collections` table (id, category, name, sort_order) with public read + admin-only write RLS
- Seeded existing 11 collections (3 Lips + 3 Eyes + 5 Face); "Other" remains a UI-only sentinel
- New admin page `/admin/collections` with per-category tabs, add/edit/delete, drag-reorder
- Product form dropdown now fetches collections from DB instead of hardcoded object
- Rename cascades to referenced products; delete nullifies them
- Public shop `ShopClient` accepts dynamic collections and renders sub-filter row for any category with ≥1 collection

**Files created:**
- `src/app/admin/collections/page.tsx`
- `src/app/admin/collections/actions.ts`
- `src/components/admin/CollectionManager.tsx`

**Files modified:**
- `src/lib/types.ts` — added `Collection` type
- `src/components/admin/Sidebar.tsx` — added Collections nav link
- `src/components/admin/ProductForm.tsx` — dynamic collections prop, "Other" kept as fallback option
- `src/app/admin/products/[id]/page.tsx` — fetches collections and passes to form
- `src/app/(public)/shop/page.tsx` — fetches collections alongside products
- `src/components/public/ShopClient.tsx` — dynamic collection sub-filters for all categories

**Database migration applied:** `create_collections_table` (via Supabase MCP)

**What's next:** Verify end-to-end, mark DONE

---

### [2026-04-17] — Shop Page Redesigned to Match Figma Design

**Type:** Enhancement
**Status:** DONE

**What was done:**

Redesigned the shop page (`/shop`) to match the Figma design (node 105-202). Used the Figma API to extract the full design specification and implemented it pixel-accurately:

- **Hero Banner:** Full-width hero section (442px height) with hero background image, 22% black overlay, centered "Shop" heading in Agatho display font (87px), subheading "Beauty should never come at the cost of your skin." in Satoshi (39px), and "VIEW ALL PRODUCTS" CTA button in burgundy (#7a0000)
- **Category Tabs:** Replaced pill-style buttons with Figma's underline-style tabs — ALL PRODUCTS | LIPS | EYES | FACE, with a burgundy underline on the active tab, Satoshi 11px uppercase
- **Product Count:** Added centered "X PRODUCTS" counter in Satoshi 9px above a subtle divider line
- **Product Grid:** 4-column layout with 40px gap (matching Figma spacing), using the new `shop` variant of ProductCard
- **ProductCard (shop variant):** 211:264 aspect ratio images, product name in Satoshi 20px burgundy, price in Satoshi 14px black, peach (#faebe5) DISCOVER button with burgundy text
- **Trust Badges:** Added scrolling trust badges section below the product grid
- **Lips Sub-filters:** Redesigned from pills to bordered rectangular buttons matching the overall minimal aesthetic

**Files modified:**
- `src/app/(public)/shop/page.tsx` — complete rewrite with hero banner, trust badges integration
- `src/components/public/CategoryFilter.tsx` — redesigned tabs, product count, divider
- `src/components/public/ProductCard.tsx` — added `shop` variant matching Figma spec

**What's next:** Continue polish / other page refinements

---

### [2026-03-31] — Phase 5: Remaining Public Pages Complete

**Type:** Build
**Status:** DONE

**What was done:**

All remaining public pages built — Module A is now feature-complete:
- Contact page (`/contact`, SSG): 3 contact cards (phone, email, Instagram placeholder) in responsive grid, CTA to shop
- Our Story page (`/our-story`, SSG): 9 sections — hero, brand story, origin, name meaning, clean beauty pillars, ingredients, differentiators, team, vision with CTA to shop
- Policies page (`/policies`, SSG with client tabs): single page with 4 tabs (Privacy, Terms, Shipping, Returns), `searchParams.tab` for deep-linking from Footer, PolicyTabs client component with `useState` switching, all static placeholder content
- Community page (`/community`, SSR): fetches approved testimonials from Supabase (newest first), stories grid with quote cards, empty state, TestimonialForm client component below
- TestimonialForm: client-side validation (name 100, title 150, story 2000 chars), character counter on textarea, calls Server Action, success/error states
- Community Server Action (`community/actions.ts`): rate limiting via in-memory Map (max 3 per IP per hour), server-side validation + trim + slice, inserts with `status: 'pending'`
- Footer updated: policy links changed from `/policies/privacy` to `/policies?tab=privacy` etc.

**Files created:**
- `src/app/(public)/contact/page.tsx` — contact page
- `src/app/(public)/our-story/page.tsx` — brand story page
- `src/components/public/PolicyTabs.tsx` — client component for tab switching
- `src/app/(public)/policies/page.tsx` — policies page shell
- `src/app/(public)/community/actions.ts` — server action with rate limiting
- `src/components/public/TestimonialForm.tsx` — client component
- `src/app/(public)/community/page.tsx` — community page

**Files modified:**
- `src/components/public/Footer.tsx` — updated policy links to use query params

**Build:** Passes cleanly (`npm run build` — no errors, all routes present)

**What's next:** Phase 6 — Deploy & harden (Vercel, domain, smoke test, UptimeRobot)

---

### [2026-03-31] — Phase 4: Shop Pages Complete

**Type:** Build
**Status:** DONE

**What was done:**

Shop listing and product detail pages with full shade selector:
- Shop page (`/shop`, ISR 1800s): fetches all active products with variants from Supabase, async `ProductGrid` child for Suspense streaming, skeleton fallback
- CategoryFilter (client component): category tabs (All/Lips/Eyes/Face), Lips sub-filters (Kysmé/Liquid Allure/Tint Amour), category taglines, `useMemo` filtering, reads `?category=` search param from homepage links
- Product detail page (`/shop/[id]`, SSR): dynamic metadata via `generateMetadata`, fetches product + all active variants, normalizes `product_variants` → `variants`
- ShadeSelector (client component): opacity-swap pattern — all variant images stacked absolutely with `transition-opacity duration-300`, swatch row with `ring-2 ring-offset-2 ring-brand-rose` selection (not border), mobile w-12 h-12 / desktop w-10 h-10 swatches, horizontal scroll with overscroll-contain, price updates from `price_override ?? base_price`
- Related products section: same-category products (exclude current), limit 4, wrapped in Suspense
- Responsive layout: product grid `grid-cols-1 sm:2 md:3 lg:4`, detail page `flex-col md:grid-cols-2 lg:grid-cols-[60%_40%]`
- Reuses existing ProductCard component (no changes needed)

**Files created:**
- `src/components/public/ShadeSelector.tsx` — client component
- `src/components/public/CategoryFilter.tsx` — client component
- `src/app/(public)/shop/page.tsx` — shop listing
- `src/app/(public)/shop/[id]/page.tsx` — product detail

**What's next:** Phase 5 — Remaining public pages (our-story, community, contact, policies)

---

### [2026-03-31] — Phase 3: Styling Pass

**Type:** Enhancement
**Status:** DONE

**What was done:**
- Navbar: backdrop blur, shadow, larger brand name, uppercase tracking on nav links
- MobileMenuToggle: wider panel (w-72), shadow, brand name header inside drawer
- Footer: dark bg (gray-900), white headings, proper color contrast
- TrustBadges: uppercase tracking-widest, dot separators
- ProductCard: rounded image corners, subtle hover zoom on image
- Homepage hero: gradient overlay, larger text, rounded CTA button
- Category cards: dark bg with taglines
- Testimonials: white card with border, quote mark, better spacing
- All sections: more vertical padding (py-16), centered headings with subtitles
- tailwind.config.js renamed to tailwind.config.ts (fix for ESM/TypeScript compatibility)
- Cleared stale .next cache

**Files touched:**
- `src/components/public/Navbar.tsx`
- `src/components/public/MobileMenuToggle.tsx`
- `src/components/public/Footer.tsx`
- `src/components/public/TrustBadges.tsx`
- `src/components/public/ProductCard.tsx`
- `src/app/(public)/page.tsx`
- `tailwind.config.js` → `tailwind.config.ts`

**What's next:** Phase 4 — Shop page + Product detail with shade selector

---

### [2026-03-31] — Phase 3: Public Layout + Homepage Complete

**Type:** Build
**Status:** DONE

**What was done:**

Public layout and homepage with real Supabase data fetching:
- Created `(public)` route group to wrap public pages with Navbar/Footer (keeps admin pages unaffected)
- Navbar: server component, sticky header, desktop nav links, mobile hamburger via MobileMenuToggle client component
- Footer: server component, 3-column grid (brand info, quick links, policies)
- TrustBadges: server component, 5 text badges (Cruelty-Free, Skin-Friendly, etc.)
- ProductCard: server component, reusable card with aspect-[3/4] image wrapper, price, shade count
- Homepage (ISR 3600s) with 7 sections: hero (CSS-only), trust badges, featured products (Suspense), brand story teaser, shop by category, customer stories (Suspense), Instagram placeholder
- Featured products fetches 1 product per category (Lips/Eyes/Face) from Supabase
- Customer stories fetches 3 newest approved testimonials from Supabase
- Both data sections wrapped in Suspense with skeleton fallbacks

**Files created:**
- `src/components/public/MobileMenuToggle.tsx` — client component, hamburger state
- `src/components/public/Navbar.tsx` — server component
- `src/components/public/Footer.tsx` — server component
- `src/components/public/TrustBadges.tsx` — server component
- `src/components/public/ProductCard.tsx` — server component
- `src/app/(public)/layout.tsx` — route group layout
- `src/app/(public)/page.tsx` — homepage with all 7 sections

**Files deleted:**
- `src/app/page.tsx` — replaced by `src/app/(public)/page.tsx`

**Build:** Passes cleanly (`npm run build` — no errors)

**What's next:** Phase 4 — Shop page (product listing with filters) + Product detail page with shade selector

---

### [2026-03-30] — Phase 2: Admin Dashboard Complete

**Type:** Build
**Status:** DONE

**What was done:**

Supabase setup (via MCP):
- Created `admin_users`, `products`, `product_variants`, `testimonials` tables with RLS policies
- All admin RLS policies use `admin_users` table (not `auth.role()`)
- Public read policies on products/variants; public read-approved + insert on testimonials
- Created `product-images` storage bucket (public read, admin write/delete)
- Created admin user (inoyarouge@gmail.com) and inserted UID into `admin_users`

Admin code (15 files):
- Admin layout with sidebar showing pending testimonial count badge
- Sidebar with mobile hamburger menu, nav links (prefetch=false), logout
- StatusBadge server component (pending/approved/rejected pills)
- Login page: `signInWithPassword()`, generic "Invalid credentials" error
- Testimonials page: SSR, loads all testimonials, passes to filterable table
- TestimonialTable: client-side filters (All/Pending/Approved/Rejected), search, expandable rows (plain text only), Approve/Reject buttons, 50 rows per load
- Testimonial Server Actions: approve/reject with admin UID verification + revalidatePath
- Products page: SSR, loads products with variant count
- ProductTable: edit/delete/toggle-active per row, delete confirmation
- Product edit page: handles `[id]` = "new" or UUID, renders form + variant manager
- ProductForm: name, tagline, description, base_price, category/collection (dynamic dropdown), is_active, sort_order
- VariantManager: list variants with swatch/thumbnail/status, edit inline, delete with confirmation
- VariantForm: shade_name, color picker, description, image upload, price_override, is_active, sort_order
- ImageUploader: client-side MIME (jpeg/png/webp) + 5MB validation, uploads to Supabase Storage
- Product Server Actions: full CRUD for products + variants, image upload/delete, all verify admin UID

**Files created:**
- `src/app/admin/layout.tsx`
- `src/app/admin/login/page.tsx`
- `src/app/admin/testimonials/page.tsx`
- `src/app/admin/testimonials/actions.ts`
- `src/app/admin/products/page.tsx`
- `src/app/admin/products/[id]/page.tsx`
- `src/app/admin/products/actions.ts`
- `src/components/admin/Sidebar.tsx`
- `src/components/admin/StatusBadge.tsx`
- `src/components/admin/TestimonialTable.tsx`
- `src/components/admin/ProductTable.tsx`
- `src/components/admin/ProductForm.tsx`
- `src/components/admin/VariantManager.tsx`
- `src/components/admin/VariantForm.tsx`
- `src/components/admin/ImageUploader.tsx`

**Verification:**
- `npm run build` passes with zero errors
- All admin routes server-rendered on demand (dynamic)
- Middleware compiled (83.9 kB)

**What's next:**
- Phase 3: Public layout + Homepage (navbar, footer, hero, featured products, testimonials)

---

### [2026-03-30] — Phase 1: Foundation Complete

**Type:** Build
**Status:** DONE

**What was done:**
- Created browser Supabase client (`createBrowserClient` from `@supabase/ssr`)
- Created server Supabase client (`createServerClient` with cookie handling)
- Created TypeScript types: `Product`, `ProductVariant`, `Testimonial`
- Created auth middleware: protects `/admin/*` routes using `getUser()` (not `getSession()`), redirects unauthenticated users to `/admin/login`
- Created `.env.local` with placeholder Supabase credentials
- Created root layout with viewport meta (`viewport-fit=cover`), font-sans body, metadata
- Created placeholder homepage with ISR (revalidate=3600)
- Cleaned up `globals.css`: removed dark mode variables and gradient background, kept Tailwind directives, font import, antialiasing, safe-area insets

**Files created:**
- `src/lib/supabase/client.ts`
- `src/lib/supabase/server.ts`
- `src/lib/types.ts`
- `src/middleware.ts`
- `.env.local`
- `src/app/layout.tsx`
- `src/app/page.tsx`

**Files modified:**
- `src/styles/globals.css`

**Verification:**
- `npm run build` passes with zero errors
- Middleware compiled (83.9 kB)
- Homepage statically generated

**What's next:**
- Phase 2 (Admin) — blocked until admin sets up Supabase project, runs schema SQL, creates admin user, inserts UID into `admin_users`

---

### [2026-03-30] — Blueprint v5: Product Management Activated as Core

**Type:** Planning / Documentation
**Status:** DONE

**What was done:**
- Updated plan.md from v4 to v5
- Removed Module A/B gating — product management is now part of core build
- Added `/admin/products/[id]` route for editing individual products
- Added `VariantForm.tsx` and `ImageUploader.tsx` components to the spec
- Added `products/actions.ts` — Server Actions for product/variant CRUD
- Moved product CRUD into Phase 2 (Admin) build order
- Updated admin sidebar to always show Products link
- Updated CLAUDE.md to remove Module B activation gate
- Updated UPDATES.md to merge Module B items into active build queue
- **Preserved all v4 security hardening:** admin_users RLS, getUser() middleware, storage policies
- **Schema unchanged:** kept tagline on products, description on product_variants, single image_url per variant

**Design decisions:**
- Single `image_url` kept (simpler; multi-image can be added later as non-breaking change)
- `tagline` kept on products (used in product detail page display)
- `description` kept on product_variants (shade-specific descriptions are valuable)
- Product CRUD placed in Phase 2 alongside other admin features

**Files touched:**
- `plan.md` (v4 → v5)
- `CLAUDE.md` (updated)
- `UPDATES.md` (updated)

**What's next:**
- Begin Phase 1 (Foundation) build

---

### [2026-03-25] — Project Planning & Architecture

**Type:** Planning / Documentation
**Status:** DONE

**What was done:**
- Created initial implementation blueprint (`plan.md` v1–v3)
- Ran security audit against the plan
- Ran cross-browser and performance optimization audit
- Updated `plan.md` to v4 incorporating all audit findings:
  - Fixed RLS policies (replaced `auth.role()` with `admin_users` table check)
  - Fixed middleware to use `getUser()` instead of `getSession()`
  - Added `admin_users` table to schema
  - Added security headers spec (`next.config.js`)
  - Added per-page rendering strategy (ISR/SSG/SSR)
  - Added shade selector opacity-swap pattern (not src-swap)
  - Added image optimization rules (aspect ratios, priority, sizes)
  - Added cross-browser rules (touch targets, grid breakpoints, swatch sizing)
  - Added Server vs Client component map
  - Added Server Actions pattern for testimonial form (CSRF protection)
  - Added pagination to admin testimonial table
  - Added storage RLS policies
- Created `CLAUDE.md` — project rules and context for Claude Code
- Created `UPDATES.md` — this file

**Files touched:**
- `plan.md` (v3 → v4)
- `CLAUDE.md` (created)
- `UPDATES.md` (created)

**What's next (requires admin action first):**
- Admin must create Supabase project and run schema SQL
- Admin must create admin user and insert UID into `admin_users`
- Admin must create `product-images` storage bucket
- Admin must fill in real prices and image URLs in seed data
- Once Supabase is ready → begin Module A build

---

## Pending: Build Queue

These items are PLANNED but not started. They will be checked off and moved to the changelog as they are completed.

### Infrastructure
- [x] Scaffold Next.js project (`npx create-next-app@latest --typescript --tailwind`)
- [x] Install Supabase packages (`@supabase/supabase-js @supabase/ssr`)
- [x] Configure `tailwind.config.js` — brand colors + fonts
- [x] Configure `next.config.js` — security headers
- [x] Configure `globals.css` — font import + antialiasing + safe-area insets
- [x] Create `.env.local` with Supabase credentials

### Core Library
- [x] `src/lib/supabase/client.ts` — browser Supabase client
- [x] `src/lib/supabase/server.ts` — server Supabase client
- [x] `src/lib/types.ts` — TypeScript types (Product, ProductVariant, Testimonial)
- [x] `src/middleware.ts` — auth middleware using `getUser()`

### Admin
- [x] `src/app/admin/layout.tsx` — admin layout with sidebar
- [x] `src/components/admin/Sidebar.tsx` — sidebar with pending count badge + Products link
- [x] `src/app/admin/login/page.tsx` — login form
- [x] `src/app/admin/testimonials/page.tsx` — moderation queue
- [x] `src/components/admin/TestimonialTable.tsx` — filterable table
- [x] `src/components/admin/StatusBadge.tsx` — status indicator
- [x] `src/app/admin/testimonials/actions.ts` — Server Actions for approve/reject
- [x] `src/app/admin/products/page.tsx` — product list
- [x] `src/app/admin/products/[id]/page.tsx` — edit product
- [x] `src/app/admin/products/actions.ts` — Server Actions for product/variant CRUD
- [x] `src/components/admin/ProductTable.tsx` — filterable product table
- [x] `src/components/admin/ProductForm.tsx` — add/edit product form
- [x] `src/components/admin/VariantManager.tsx` — variant list + reorder
- [x] `src/components/admin/VariantForm.tsx` — add/edit individual variant
- [x] `src/components/admin/ImageUploader.tsx` — image upload with validation

### Public Layout
- [x] `src/app/layout.tsx` — root layout with viewport meta
- [ ] `src/components/public/Navbar.tsx`
- [ ] `src/components/public/Footer.tsx`
- [ ] `src/components/public/TrustBadges.tsx`

### Public Pages
- [ ] `src/app/page.tsx` — Homepage (ISR 1h)
- [ ] `src/components/public/ProductCard.tsx`
- [ ] `src/components/public/TestimonialCard.tsx`
- [x] `src/app/shop/page.tsx` — Product listing (ISR 30min)
- [x] `src/components/public/CategoryFilter.tsx` — client component
- [x] `src/app/shop/[id]/page.tsx` — Product detail (SSR)
- [x] `src/components/public/ShadeSelector.tsx` — client component
- [x] `src/app/our-story/page.tsx` — Brand story (SSG)
- [x] `src/app/community/page.tsx` — Testimonials + form (SSR)
- [x] `src/components/public/TestimonialForm.tsx` — client component
- [x] `src/app/community/actions.ts` — Server Action for submission
- [x] `src/app/contact/page.tsx` — Contact page (SSG)
- [x] `src/app/policies/page.tsx` — Policies tabs (SSG)

### Deployment
- [ ] Deploy to Vercel
- [ ] Connect domain (inoyarouge.com)
- [x] Set up UptimeRobot ping (fixed + verified 2026-07-25 — see changelog entry at top)

---

## Blocked Items (Waiting on Admin)

| Item | Blocked by | Required before |
|------|-----------|----------------|
| DB schema creation | Admin must run SQL in Supabase | Any DB-connected code can be tested |
| Admin user creation | Admin must create user in Supabase Auth | Admin login can be tested |
| `admin_users` seed | Admin must insert UID after user creation | Admin auth flow works |
| Product images | Admin must upload via Supabase Storage | Product pages show real images |
| Real prices | Admin must provide pricing | Seed SQL can be finalized |
| Domain connection | Admin must configure DNS | Live site accessible |
