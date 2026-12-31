/**
 * On a slow connection the product page is visible seconds before React can handle a tap.
 * This inline script remembers those taps; ShadeSelector acts on them once it is ready.
 *
 * It listens on window in the capture phase because React, while half started, stops clicks
 * at the document. Buy now shows it was heard through <html data-early-buy> (globals.css):
 * "waiting", or "failed" when the page finished loading but still doesn't work 10 seconds later.
 */
export const EARLY_TAPS_SCRIPT = `(function(){var d=document.documentElement,r={},t;function show(v){v?d.setAttribute('data-early-buy',v):d.removeAttribute('data-early-buy')}function forget(){r.buy=false;clearTimeout(t);show()}function count(){clearTimeout(t);if(r.buy&&document.readyState==='complete')t=setTimeout(function(){forget();show('failed')},10000)}function tap(e){var b=e.target&&e.target.closest&&e.target.closest('[data-early]');if(!b)return;var k=b.getAttribute('data-early');if(k==='buy'){r.buy=true;show('waiting');count()}else if(k==='quantity')r.quantity=true;else r.shade=Number(k)}addEventListener('click',tap,true);addEventListener('load',count);addEventListener('pagehide',forget);window.__earlyTaps=function(){var x={buy:r.buy,shade:r.shade,quantity:r.quantity};forget();removeEventListener('click',tap,true);removeEventListener('load',count);removeEventListener('pagehide',forget);delete window.__earlyTaps;return x}})()`

interface EarlyTaps {
  buy?: boolean
  /** Position of the last shade tapped. */
  shade?: number
  /** "+" was tapped. The number on the page didn't move, so how often says nothing. */
  quantity?: boolean
}

/** Returns the taps made before the page was ready, and stops remembering them. */
export function takeEarlyTaps(): EarlyTaps {
  return (window as { __earlyTaps?: () => EarlyTaps }).__earlyTaps?.() ?? {}
}
