// First two digits of the pincodes used in each state. Deliberately loose: neighbours that
// share a range accept each other, and ranges not listed for any state (army codes 90-99,
// unused ones) are accepted everywhere. It catches obvious mismatches only.
const STATE_PREFIXES: Record<string, string> = {
  'Andaman and Nicobar Islands': '74',
  'Andhra Pradesh': '50 51 52 53',
  'Arunachal Pradesh': '78 79',
  Assam: '78 79',
  Bihar: '80 81 82 83 84 85',
  Chandigarh: '14 16',
  Chhattisgarh: '45 46 47 48 49',
  'Dadra and Nagar Haveli and Daman and Diu': '36 39',
  Delhi: '11',
  Goa: '40',
  Gujarat: '36 37 38 39',
  Haryana: '12 13',
  'Himachal Pradesh': '17',
  'Jammu and Kashmir': '18 19',
  Jharkhand: '80 81 82 83 84 85',
  Karnataka: '56 57 58 59',
  Kerala: '67 68 69',
  Ladakh: '18 19',
  Lakshadweep: '67 68',
  'Madhya Pradesh': '45 46 47 48 49',
  Maharashtra: '40 41 42 43 44',
  Manipur: '78 79',
  Meghalaya: '78 79',
  Mizoram: '78 79',
  Nagaland: '78 79',
  Odisha: '75 76 77',
  Puducherry: '53 60 67',
  Punjab: '14 15 16',
  Rajasthan: '30 31 32 33 34',
  Sikkim: '73',
  'Tamil Nadu': '60 61 62 63 64',
  Telangana: '50 51 52 53',
  Tripura: '78 79',
  'Uttar Pradesh': '20 21 22 23 24 25 26 27 28',
  Uttarakhand: '20 21 22 23 24 25 26 27 28',
  'West Bengal': '70 71 72 73 74',
}

export const INDIAN_STATES = Object.keys(STATE_PREFIXES)

const KNOWN_PREFIXES = new Set(Object.values(STATE_PREFIXES).flatMap((p) => p.split(' ')))

/** False only when the pincode clearly belongs to another state. */
export function pincodeFitsState(pincode: string, state: string): boolean {
  const prefix = pincode.slice(0, 2)
  const own = STATE_PREFIXES[state]
  return !own || !KNOWN_PREFIXES.has(prefix) || own.split(' ').includes(prefix)
}

const ALIASES: Record<string, string> = {
  orissa: 'Odisha',
  pondicherry: 'Puducherry',
  uttaranchal: 'Uttarakhand',
  'nct of delhi': 'Delhi',
  'new delhi': 'Delhi',
  'national capital territory of delhi': 'Delhi',
  'dadra and nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu',
  'daman and diu': 'Dadra and Nagar Haveli and Daman and Diu',
}

/** Matches a state name from a map service to the dropdown; '' when it isn't recognised. */
export function matchIndianState(name: string | undefined): string {
  const n = (name ?? '').trim().toLowerCase().replace(/&/g, 'and').replace(/\s+/g, ' ')
  return INDIAN_STATES.find((s) => s.toLowerCase() === n) ?? ALIASES[n] ?? ''
}
