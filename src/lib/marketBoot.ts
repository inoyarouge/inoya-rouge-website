import { DEFAULT_MARKET, MARKET_CODES, MARKET_COOKIE } from './markets'

/**
 * Runs in <head> before first paint. Reads the market cookie set by the middleware, checks
 * it against the allowed values and sets <html data-market>, which CSS uses to show the
 * matching pre-rendered price (see [data-mp] in globals.css). Defaults to US dollars.
 */
export const MARKET_BOOT_SCRIPT = `(function(){var d=document.documentElement,v='${DEFAULT_MARKET}';try{var m=document.cookie.match(/(?:^|; )${MARKET_COOKIE}=([a-z]{2})(?:;|$)/);if(m&&${JSON.stringify(MARKET_CODES)}.indexOf(m[1])>-1)v=m[1]}catch(e){}d.setAttribute('data-market',v)})()`
