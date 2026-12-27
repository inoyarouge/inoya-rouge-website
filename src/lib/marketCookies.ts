import {
  COUNTRY_COOKIE,
  MARKET_CHOICE_COOKIE,
  MARKET_COOKIE,
  choiceToMarket,
  countryToMarket,
  isCountryCode,
  isMarketChoice,
} from './markets'

/** A cookie to set, or to delete when the value is null. */
export type CookieChange = { name: string; value: string | null }

/**
 * Works out the visitor's market (their own choice, then the detected country) and which cookies
 * must change. The inline head script reads them before first paint (src/app/layout.tsx), so pages
 * are the same for everyone. Country unknown: no market cookie, and the page shows US dollars.
 *
 * Used by the live site (cloudflare/worker.ts) and by the Next.js server (src/middleware.ts).
 */
export function marketCookieChanges({
  cookie,
  detected,
  resendChoice,
  testChoice = null,
}: {
  cookie: (name: string) => string | null | undefined
  /** Country code from the host; anything that isn't a real country counts as unknown. */
  detected: string | null | undefined
  /**
   * Safari drops cookies written by page scripts after 7 days, so a saved choice is sent again.
   * Full page loads only: a late reply to an in-site navigation could undo a choice made while
   * it was loading.
   */
  resendChoice: boolean
  /** ?market=xx on test sites only: makes the choice, or forgets it with "clear". */
  testChoice?: string | null
}): CookieChange[] {
  const changes: CookieChange[] = []

  const saved = cookie(MARKET_CHOICE_COOKIE)
  let choice = isMarketChoice(saved) ? saved : null
  if (testChoice === 'clear') {
    choice = null
    changes.push({ name: MARKET_CHOICE_COOKIE, value: null })
  } else if (isMarketChoice(testChoice)) {
    choice = testChoice
    changes.push({ name: MARKET_CHOICE_COOKIE, value: choice })
  } else if (choice && resendChoice) {
    changes.push({ name: MARKET_CHOICE_COOKIE, value: choice })
  }

  // A visit that can't be located keeps the last country detected.
  const found = detected?.toUpperCase()
  const last = cookie(COUNTRY_COOKIE)
  const country = isCountryCode(found) ? found : isCountryCode(last) ? last : null
  if (country && country !== last) changes.push({ name: COUNTRY_COOKIE, value: country })

  const market = choice ? choiceToMarket(choice) : country ? countryToMarket(country) : null
  const current = cookie(MARKET_COOKIE)
  if (market && market !== current) changes.push({ name: MARKET_COOKIE, value: market })
  else if (!market && current) changes.push({ name: MARKET_COOKIE, value: null })
  return changes
}
