// Countries the order form offers, each with its dial code (from libphonenumber-js). A fixed
// list, so the form never waits for the phone library. To stop delivering somewhere, remove
// it here: it disappears from the form and is no longer preselected.
const LIST =
  'AC247 AD376 AE971 AF93 AG1 AI1 AL355 AM374 AO244 AR54 AS1 AT43 AU61 AW297 AX358 AZ994 BA387 BB1 BD880 ' +
  'BE32 BF226 BG359 BH973 BI257 BJ229 BL590 BM1 BN673 BO591 BQ599 BR55 BS1 BT975 BW267 BY375 BZ501 CA1 ' +
  'CC61 CD243 CF236 CG242 CH41 CI225 CK682 CL56 CM237 CN86 CO57 CR506 CU53 CV238 CW599 CX61 CY357 CZ420 ' +
  'DE49 DJ253 DK45 DM1 DO1 DZ213 EC593 EE372 EG20 EH212 ER291 ES34 ET251 FI358 FJ679 FK500 FM691 FO298 ' +
  'FR33 GA241 GB44 GD1 GE995 GF594 GG44 GH233 GI350 GL299 GM220 GN224 GP590 GQ240 GR30 GT502 GU1 GW245 ' +
  'GY592 HK852 HN504 HR385 HT509 HU36 ID62 IE353 IL972 IM44 IN91 IO246 IQ964 IR98 IS354 IT39 JE44 JM1 ' +
  'JO962 JP81 KE254 KG996 KH855 KI686 KM269 KN1 KP850 KR82 KW965 KY1 KZ7 LA856 LB961 LC1 LI423 LK94 ' +
  'LR231 LS266 LT370 LU352 LV371 LY218 MA212 MC377 MD373 ME382 MF590 MG261 MH692 MK389 ML223 MM95 MN976 ' +
  'MO853 MP1 MQ596 MR222 MS1 MT356 MU230 MV960 MW265 MX52 MY60 MZ258 NA264 NC687 NE227 NF672 NG234 NI505 ' +
  'NL31 NO47 NP977 NR674 NU683 NZ64 OM968 PA507 PE51 PF689 PG675 PH63 PK92 PL48 PM508 PR1 PS970 PT351 ' +
  'PW680 PY595 QA974 RE262 RO40 RS381 RU7 RW250 SA966 SB677 SC248 SD249 SE46 SG65 SH290 SI386 SJ47 SK421 ' +
  'SL232 SM378 SN221 SO252 SR597 SS211 ST239 SV503 SX1 SY963 SZ268 TA290 TC1 TD235 TG228 TH66 TJ992 ' +
  'TK690 TL670 TM993 TN216 TO676 TR90 TT1 TV688 TW886 TZ255 UA380 UG256 US1 UY598 UZ998 VA39 VC1 VE58 ' +
  'VG1 VI1 VN84 VU678 WF681 WS685 XK383 YE967 YT262 ZA27 ZM260 ZW263'

const DIAL_CODES = new Map(LIST.split(' ').map((c) => [c.slice(0, 2), c.slice(2)]))

// Countries whose address format has no postcode (Google's address data, 2026-12-20).
const NO_POSTCODE = new Set(
  (
    'AE AG AO AW BF BI BJ BO BQ BS BW BZ CD CF CG CI CK CM CW DJ DM ER FJ GA GD GH GM GQ GY HK JM KI KM ' +
    'KN LC LY ML MO MR MS MW NR NU PA PS QA RW SB SC SL SR SS ST SX SY TD TG TK TL TO TV UG VU WS YE ZW'
  ).split(' '),
)

export function isDeliveryCountry(code: string): boolean {
  return DIAL_CODES.has(code)
}

export function dialCode(code: string): string | null {
  return DIAL_CODES.get(code) ?? null
}

export function hasPostcode(code: string): boolean {
  return !NO_POSTCODE.has(code)
}

export function countryName(code: string): string {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code
  } catch {
    return code
  }
}

export type CountryOption = { code: string; name: string }

/** Every delivery country, sorted by name. */
export function deliveryCountries(): CountryOption[] {
  return Array.from(DIAL_CODES.keys(), (code) => ({ code, name: countryName(code) })).sort((a, b) =>
    a.name.localeCompare(b.name),
  )
}

// Shown first in the order form. Change the order or the countries here; any that is not a
// delivery country is skipped.
const POPULAR = ['IN', 'US', 'AE', 'GB', 'DE', 'FR', 'NL', 'IT', 'ES', 'ZA', 'CA', 'AU', 'SG']

export function popularCountries(): CountryOption[] {
  return POPULAR.filter(isDeliveryCountry).map((code) => ({ code, name: countryName(code) }))
}

// Other names shoppers type for a country.
const ALIASES: Record<string, string[]> = {
  GB: ['uk', 'britain', 'great britain', 'england', 'scotland', 'wales'],
  US: ['usa', 'america', 'united states of america'],
  AE: ['uae', 'emirates', 'dubai', 'abu dhabi'],
  NL: ['holland'],
  KR: ['south korea'],
  CZ: ['czech republic'],
}

const fold = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').trim()

/**
 * Countries matching what the shopper typed: an exact name or nickname first ("uk" before
 * Ukraine), then names that start with it, then any word that does, then any part.
 */
export function searchCountries(all: CountryOption[], query: string): CountryOption[] {
  const q = fold(query)
  if (!q) return all
  const rank = (c: CountryOption) => {
    const names = [fold(c.name), ...(ALIASES[c.code] ?? [])]
    if (names.includes(q)) return 0
    if (c.code.toLowerCase() === q || names.some((n) => n.startsWith(q))) return 1
    if (names.some((n) => n.split(' ').some((w) => w.startsWith(q)))) return 2
    if (names.some((n) => n.includes(q))) return 3
    return 4
  }
  return all
    .map((c) => ({ c, r: rank(c) }))
    .filter((x) => x.r < 4)
    .sort((a, b) => a.r - b.r)
    .map((x) => x.c)
}
