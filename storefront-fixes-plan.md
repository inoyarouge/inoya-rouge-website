# Storefront fixes plan

Written 2026-12-20, independently reviewed and corrected the same day. Status: all 10 fixes DONE and tested on a production build, not committed. Still to check: Vercel preview and a real iPhone.
Branch: `feature/global-storefront`. Do not merge to `main` until the user says the client has paid.

## Why

The storefront was tested in Chrome on a production build. Prices, offers, totals, order messages, screen sizes and the admin lock all worked. These problems did not.

The country selector is a separate job with its own plan, `country-selector-plan.md`. It already fixes: delivery country not changing the price, US addresses accepted at the ₹ price, Hong Kong and Qatar needing a postcode, and ₹ shown when the country is unknown. They are not repeated here.

## Order of work

| Part | Fixes | When |
|---|---|---|
| A. Order form | 1–6 | Together with step 4 of `country-selector-plan.md`, because it rewrites the same file |
| B. Pages | 7–10 | Any time; nothing depends on them. Do 7 and 8 together: they share a file |

Update the `UPDATES.md` entry before writing code.

## A. Order form (`src/components/public/BuyNowModal.tsx`)

### 1. Double click opens two WhatsApp tabs
**Cause:** `handleSubmit` sets `isSubmitting` to true and back to false in the same run, so it never blocks anything. The button also stays clickable during the 200 ms closing animation.
**Fix:** a `submittedRef`, set right after validation passes and before `window.open`. Return early if it is set. Reset it each time the form opens. Delete `isSubmitting` and its "Sending…" state, which never show.

### 2. Valid mobile numbers refused in 9 places
**Cause:** `checkOverseasPhone` needs the number's country to equal the delivery country. Places that share a numbering system are reported as the larger country: Isle of Man (UK), Vatican City (Italy), Åland (Finland), Svalbard (Norway), Western Sahara (Morocco), Christmas Island and Cocos Islands (Australia), Saint Barthélemy and Saint Martin (Guadeloupe).
**Fix:** compare calling codes instead: `p.countryCallingCode === lib.getCountryCallingCode(country)`. Keep `p.isValid()` and the `isSupportedCountry` guard.
**Checked:** every country's own example mobile number passes. "12345", `+1 415…` for Germany and `+91…` for the US are still refused.
**Side effect:** countries that share a code accept each other, so a Canadian mobile works for US delivery. The phone number does not affect the price. A number typed without its country code can still look valid somewhere else, as it can today.

### 3. Overseas shoppers stuck if the phone rules fail to download
**Cause:** the country list and the phone check both come from one lazy download. If it fails, the list stays disabled and the form says "Choose a country".
**Fix:**
- The country list comes from the fixed `src/lib/countries.ts` (already in the selector plan), so it always works. Add each country's dial code there, so the form and the message never lack it.
- If the download fails, try once more. If that fails, or it takes over 8 seconds, use a basic check (6–15 digits) and add "Phone number not checked" to the WhatsApp message.
- If the shopper submits while it is still downloading, keep today's "Still loading, please try again".
- Do not wait for the download inside `handleSubmit`: browsers, Safari above all, may block a tab opened after a delay.

**Note:** this reverses a choice in the current code, which refuses to send an unchecked number. The team confirms every order on WhatsApp anyway, so a lost order is worse.

### 4. "Address auto-filled" when nothing was found
**Fix:** in `handleAutoDetect`, show success only if a street, city or postcode came back. Otherwise leave the form as it is and show the existing "Couldn't detect your address" message.

### 5. Keyboard users leave the open form
**Cause:** nothing keeps Tab inside the form, and closing it does not return focus to Buy Now.
**Fix:** a small hook, `src/lib/useDialogFocus.ts`:
- Handle every Tab and Shift+Tab: prevent the default and move to the next or previous control, wrapping at the ends. This covers **all** controls, including Close and Auto-detect, which sit before the first field. Safari on a Mac skips buttons by default, so watching only for "the last control" would not work.
- Find the controls on each key press, because they change with the country. If focus is outside the form (Auto-detect disables itself while searching), go to the first control.
- Depend on `isOpen` only and keep `onClose` in a ref. `ShadeSelector` passes a new `onClose` on every render, so the current effect would pull focus back to the first field whenever an offer is applied inside the form. Fold that effect (Escape, scroll lock, first focus) into the same approach.
- Return focus to Buy Now from `AnimatePresence`'s `onExitComplete`, not at once. Otherwise the second press of a double Enter could land on Buy Now and reopen the form.
- The first focus goes to "Deliver to" once that field exists.

**Team popup** (`src/app/(public)/our-team/TeamSection.tsx`): its cards are plain boxes with a click handler, so keyboard users can't open it at all. Make the clickable cards real buttons, then use the same hook.

### 6. iPhones will zoom in on every field
**Cause:** Safari on iPhone zooms when a focused field has text under 16px. The order form uses 14px, and so do the community story forms (`TestimonialForm.tsx`, `CommunityStoryForm.tsx`). The sizes are confirmed; the zoom is known Safari behaviour and was not tested here.
**Fix:** 16px text on phones, 14px from `md:` up, for inputs, selects and text areas. Also make the form's Close button 44px (it is 32px), as `CLAUDE.md` requires.

## B. Pages

### 7. Homepage title appears after about 4.2 seconds on a slow phone
**Cause:** `.hero-text-anim` starts at `opacity: 0` in `globals.css` and only appears once the animation library (GSAP) has downloaded and run. Hiding it was deliberate: it stopped the title showing, vanishing and fading back in. Also, `src/app/(public)/loading.tsx` makes the server send the homepage inside a hidden block that needs JavaScript to appear. The live site does this too.
**Fix:**
- `globals.css`: replace the `opacity: 0` rule with a CSS fade-and-rise animation (`both`, 1.2s). CSS starts on the first paint, so it cannot cause the old flash. The `h1` gets a slide-only version, so it is visible immediately. Keep the small delays between items. No animation under `prefers-reduced-motion`.
- `HomePageAnimator.tsx`: remove the hero text block and its `matchMedia`. Leave the image zoom and scroll animations alone.
- Delete `src/app/(public)/loading.tsx` (see 8). The homepage already has its own loading states for the parts that need data.

**Tried in a temporary copy:** on a phone screen with slow 4G and a slowed processor, 4.2s before and 0.9s after (CSS change alone). With the loading screen gone too, the title also shows with JavaScript off.
**Visible change:** the title slides up without fading in. The rest still fades.

### 8. Missing products return "200 OK" instead of "404"
**Cause:** the loading screens around the product page catch the "not found" result, so the page counts as a success. The live site does this too.
**Impact: low.** Shoppers see the not-found page, and it carries `noindex`, so search engines skip it.
**Fix:** no product page code changes, only files:
- Delete `src/app/(public)/loading.tsx` and `src/app/(public)/shop/[slug]/loading.tsx`.
- Move `shop/page.tsx`, `shop/eyes`, `shop/face`, `shop/lips` and `shop/loading.tsx` into `src/app/(public)/shop/(listing)/`. URLs do not change, and the shop keeps its loading screen.

**Tried in a temporary copy, exactly as above:** a made-up product returns 404 on the first and later visits, and the homepage, shop, category and product pages return 200. Calling `notFound()` in `generateMetadata`, with or without `htmlLimitedBots`, did not work.
**Trade-off:** product pages, and pages without a loading screen of their own, show only the top progress bar while loading. They are built in advance, so this should rarely be noticed. The slowest case is the first visit after an admin save.

### 9. Products switched off in admin still open by direct link
**Cause:** `getProductBySlug` in `src/app/(public)/shop/[slug]/page.tsx` does not check `is_active`, and the database lets anyone read products. Found by reading the code; all 3 products are active, so it was not tested.
**Fix:** `.eq('is_active', true).maybeSingle()`, and `if (error) throw error`. Today a database error is ignored and looks like "no such product". After fix 8 that would be a real 404, cached for up to 5 minutes. Throwing makes Next keep the last good page instead. If the database fails during a build, the build should stop rather than publish a missing product.

### 10. Price sorting can't be used
**Cause:** `ShopClient.tsx` has the sort code but no menu was ever built.
**Fix:** delete `sortBy`, `showSortMenu`, `isPriceOpen`, the sort block, the `market` variable and the two imports only it uses (`useMarket`, `getMarketPricing`). With 3 products a menu adds nothing. Then remove `ShopClient` and "price sorting" from `country-selector-plan.md`.

## Checks

- `npx tsc --noEmit` and `npm run build` pass.
- Double click and double Enter on "Proceed to Order": one tab, and the form stays closed. Reopen and order again: works.
- Phone: all 9 places accepted; junk, and numbers with a different calling code, refused; India's 10-digit rule unchanged.
- Phone download: blocked once (the retry works), and blocked fully (an overseas order goes through with the "not checked" line and the dial code).
- Auto-detect: nothing found, offline, permission refused, and a full address.
- Keyboard only, India and overseas forms: Tab and Shift+Tab reach every control and never leave the form; focus survives Auto-detect; Escape returns to Buy Now; pressing Apply on an offer inside the form keeps focus on that button.
- Team popup opens, closes and returns focus by keyboard.
- Homepage: title visible with JavaScript off and with reduced motion; the `h1` is not inside a `<div hidden id="S:…">` in the built HTML; no flash on load or when coming back to the page; speed measured again.
- A switched-off product, a made-up product and an unknown page return 404, on the first and second visit. The 3 real products return 200.
- A simulated database error on a product page does not produce a 404.
- The shop and category pages still show their loading screen.
- All prices, offers and order messages tested again, in every market.
- On a Vercel preview: the 404s, and opening a product right after an admin save.
- On a real iPhone: no zoom when tapping a field, and WhatsApp opens.

## Decisions

The user accepted the recommendation on all three (2026-12-20).

1. Homepage title slides in without fading (7). Recommended: yes.
2. Accept an unchecked phone number when the rules can't download (3). Recommended: yes.
3. Remove the unused sorting code rather than build a menu (10). Recommended: remove.

## Not tested so far

Real country detection on Vercel, Safari, admin pages after login, and sending a community story.
