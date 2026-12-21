# Country selector: build plan

Written 2026-12-20, reviewed and corrected the same day. Status: BUILT and tested locally, not committed. Still to do: Vercel preview, real iPhone, client's answers.
Branch: `feature/global-storefront`. Do not merge to `main` until the user says the client has paid.

## Goal

1. Shoppers can correct the country the site guessed.
2. The delivery country in the order form decides the final price.

The selector changes the price they **see**. The delivery country decides the price they **pay**.

## How it worked before this build (storefront branch only)

Country pricing is not on `main` or the live site (inoya.in) yet. It exists only on this branch, so the selector ships with it.

- `src/middleware.ts` reads Vercel's `x-vercel-ip-country` header and sets two 30-day cookies: `ir_market` (in/us/eu/za/ae) and `ir_cc` (ISO country). No GPS, no popup.
- `src/lib/marketBoot.ts` copies `ir_market` onto `<html data-market>` before first paint. Every market's price is already in the HTML and CSS shows one (`[data-mp]`, `src/styles/globals.css`). Pages stay CDN-cached: keep it that way.
- `src/lib/useMarket.ts` gives client components the market. Its subscribe is a no-op, so nothing reacts to a change. Used by `ShadeSelector` and `OfferTag`.
- A known country with no price of its own (UK, Japan) gets dollars. With no country at all, the site falls back to India ₹. **That fallback must change to dollars (step 1).**
- `BuyNowModal` picks the India or overseas form from the browsing market, not the delivery country. The price never changes inside the form, and India shoppers get no country field.
- The only location popup is "Auto-detect my address" in the form (browser GPS, then OpenStreetMap). It does not affect prices.

## Decisions

| Topic | Decision |
|---|---|
| Choices | India ₹, USA $, Europe (euro countries) €, South Africa R, UAE AED, Other countries $ |
| Computer | Right end of the top menu on every page, homepage included |
| Phone | Top bar beside the menu button on every page; not inside the menu |
| Product page | "Shipping to: USA · Change" under the price |
| Footer, homepage banner, popup | None |
| Priority | Shopper's choice, then detected country, then **US dollars** |
| Country unknown | Dollars everywhere, never India ₹. Say "Prices in US dollars · Change", not "Shipping to: USA". Same wording for "Other countries" |
| Final price | Delivery country's market. It does not change the sitewide choice |
| Offers in the form | If the delivery country has a live offer that isn't applied, show it with an Apply button. Never apply it automatically |
| Gifts to India from abroad | ₹ price; ask for the recipient's Indian mobile number |
| Countries with no market of their own | US dollar price, with that country's own phone rules |
| Release | Steps 1–6 go live together |

UK, Switzerland, Sweden, Poland and other non-euro countries get dollars. That is why the label says "euro countries".

Accepted side effect of the dollar fallback: an Indian shopper we can't locate, or who blocks cookies, sees dollars until they tap Change. With cookies blocked, the choice lasts only until the page reloads.

## Build steps

Build in order, but **do not release in parts**. With the selector alone, a shopper could pick the cheapest country and the form would not correct the price.

### 1. Dollar fallback, and remembering the choice

Dollar fallback:
- `src/lib/markets.ts`: add `DEFAULT_MARKET = 'us'` and use it everywhere below.
- `src/lib/marketBoot.ts`: start from it instead of `'in'`.
- `src/styles/globals.css`: the `html:not([data-market])` rule (no JavaScript) must show the `us` price.
- `src/lib/useMarket.ts`: `readMarket()` falls back to it.
- `ShadeSelector.tsx`: the `indiaMrp` / `'in'` values used before the market is known, and `market ?? 'in'` passed to the form.
- `BuyNowModal.tsx`: remove the ₹ fallback price in `handleSubmit`.
- `getMarketPricing` still ends at ₹ when a product has no dollar price, because there is nothing else to show. See the launch check below.

The choice:
- `src/lib/markets.ts`: add a choice cookie, `ir_market_choice`, with values `in us eu za ae other`, plus labels and a helper (`other` maps to `us`). Validate the value as `isMarket` does.
- `src/middleware.ts`: market = choice, then detected country. If neither is known, keep the last detected country's cookies; if there are none, set nothing and let the page default to dollars.
- Keep `ir_cc` as the **detected** country; steps 4 and 5 need it. Ignore placeholder codes such as `XX`.
- Safari deletes cookies written by page scripts after 7 days. The middleware must re-send a valid choice cookie (30 days), on full page loads only (`sec-fetch-dest: document`). Doing it on in-site navigation could put an old choice back if the shopper taps Change while a page is loading.
- Preview test switch: make `?market=xx` (and `other`) set the choice cookie, and delete `ir_market_override`. `?market=clear` removes the choice, and also `ir_market` when no country is detected (today it leaves the old market behind on localhost). Still ignored in production.
- `src/lib/useMarket.ts`: add a real subscribe and a `setMarketChoice()` that writes `ir_market_choice` and `ir_market`, updates `data-market` and notifies listeners. Keep the choice in memory too, so it works for the current page when cookies are blocked.

### 2. Selector component
- New client component `src/components/public/MarketSelector.tsx`, with a compact version (menus) and a line version (product page).
- `Navbar.tsx` stays a server component and just renders it, on desktop and in the mobile bar.
- Label: the chosen option, else the detected country's name, else "Prices in US dollars" (compact: "US $", as in the deck; it names the currency, so it is right for everyone who sees dollars). The market is unknown until hydration, so reserve the space to avoid layout shift.
- 44px touch targets, keyboard and Escape support, closes on outside click, readable by screen readers.
- `PromotionBanner.tsx`: add `data-mp="in"` to the wrapper. Promotions are India only, but the banner shows "₹… off" to everyone.

### 3. Product page
- `ShadeSelector.tsx`: add the line under `OfferPrice`. Prices and offers already recalculate from `useMarket()`.
- Offer ids differ per market, so an applied offer is dropped when the country changes. Add one helper in `markets.ts` that carries it over by type (shade or product). Use it only on a country change, not a shade change, and reuse it in step 4.
- Do not break the shared page scroll: read `.trail/learnings/2026-12-19-product-page-columns-share-one-page-priyanshu.md` first.

### 4. Order form (the biggest part)
- Build this together with part A of `storefront-fixes-plan.md`: it fixes bugs in the same file (double orders, phone checks, keyboard focus, iPhone zoom).
- `BuyNowModal.tsx`: "Deliver to" country field for everyone, first in the form, required.
- Preselect:
  - Choice is India, USA, South Africa or UAE: that country.
  - Choice is Europe or Other: the detected country (`ir_cc`) if it belongs to that group, else empty.
  - No choice: the detected country, else empty.
  - Preselect again each time the form opens, unless the shopper picked the country inside the form. The form keeps its fields after closing.
- New `src/lib/countries.ts`: a fixed list of country codes with a "no postcode" flag. The phone library loads late, so the field must not depend on it. Countries they don't deliver to are removed here. Load the phone library only for delivery outside India.
- Work out `isIndia`, phone and postcode rules from the **delivery country**, not `market`.
- When the delivery country changes, clear the state, postcode and their errors, and re-check the phone number. Keep the name and street.
- Recalculate with `getMarketPricing` + `priceWithOffers` for the delivery country's market. Show the total in the form and "Price updated for delivery to X" when it changes. While the country is empty, show the browsing price.
- Offers: carry an applied offer over with the step 3 helper. If the new market has no live match, remove it and say so. If it has a live offer that isn't applied, show it with Apply (reuse `OffersPanel`). Promotions are India only.
- India: state dropdown, and the pincode prefix must fit the state. Some prefixes cover more than one state and army codes (90–99) fit none, so the map must be lenient.
- Postcode optional where the country has none (UAE today; add Hong Kong, Qatar and others from a checked list).
- "Auto-detect my address" must set the country too, and match OpenStreetMap's state name to the dropdown.

### 5. WhatsApp order
- Use the delivery country's price and currency, and always include the country.
- The "Market: …" line uses the browsing country today. Removed: the price already names the currency and the address names the country.
- If `ir_cc` is known and differs from the delivery country, add: "Check: visitor appears to be in X, delivery to Y. Confirm the address before payment." It is a hint: VPNs hide it and customers can edit the message.

### 6. Privacy text
- `PrivacyPolicyContent.tsx`: say the IP address is used to estimate the country for prices, list the country, market and choice cookies (30 days), and say "Auto-detect my address" sends coordinates to OpenStreetMap.
- Also say the estimated country may be included in the WhatsApp order, and that refusing cookies means dollar prices and a choice that isn't remembered.
- The policy now says only Supabase login/hosting cookies are used, and `CookieNotice.tsx` says "only essential cookies". Both need to match what the site does.

## Check before calling it done

- `npm run build` passes.
- Choice survives a reload, a new tab and moving between pages; no price flash on load.
- Homepage, shop, product page and form all change together.
- `?market=xx` and `?market=clear` work on previews and are ignored in production. `?market=clear` on localhost returns to dollars.
- Every market: price, offer, form rules and WhatsApp text are right.
- Country unknown (no header, no cookies): dollars on home, shop, product page and form; no "Shipping to: USA"; "Deliver to" is empty and required.
- JavaScript off, and cookies blocked: dollars.
- India detected: ₹ with no flash of dollars.
- Europe chosen while in India: "Deliver to" is empty. Europe chosen while in Germany: Germany.
- US shopper, gift to India, Nuage Tint: ₹649, the offer is shown, Apply gives ₹579, and WhatsApp says the same.
- Offer applied, then country changed on the product page: the matching offer stays applied.
- Close the form, change the country on the site, reopen: the form follows the new country.
- Switch delivery from US to India after typing a US state and ZIP: both are cleared.
- Change the country while another page is loading: the new choice stays.
- Other cases: India picked then US delivery; Germany seen as US; UK; UAE with no postcode; Hong Kong; offer missing in the new market; location permission refused.
- Phones at 360px wide, the top menu at 768px, and a short laptop screen: nothing overlaps.
- The country header only exists on Vercel, so test detection itself on a preview deployment.
- Launch check: every active product has a US dollar price. All 3 do on 2026-12-20, but the live site's admin shares the database and has no overseas price boxes, so a product added there would show ₹ to everyone.

## Still to answer (client)

1. Yes to the selector, to the delivery country setting the final price, and to dollars when the country is unknown?
2. Which countries do they deliver to? The form lists almost every country, and the shipping page says some products can't go to some places.
3. Have a lawyer check the cookie and IP wording for Europe.

None of these stop the building. Get answer 1 before anything goes live.

## Team rule

Confirm the full address before taking payment. If the delivery country changes, the price changes.

## Not included

More currencies, live exchange rates, online payment, translations, database changes.

## Picture version

Deck: https://claude.ai/artifact/RDpFTVhFvk5PPjxyRR7Kcu (up to date with the dollar fallback).
The files in `C:\Users\l\Downloads\inoya-country-selector\` were exported before that change and still say ₹. Export the PDF again before sending it.
