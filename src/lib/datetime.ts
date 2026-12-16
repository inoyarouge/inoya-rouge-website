/**
 * Converts a `<input type="datetime-local">` value (the admin's local wall-clock time) to
 * an ISO string IN THE BROWSER. Parsing the raw value on the server instead reads it as
 * UTC (Vercel), which shifted saved dates by the admin's UTC offset on every save.
 */
export function localInputToIso(value: string): string {
  if (!value) return ''
  const d = new Date(value)
  return isNaN(d.getTime()) ? '' : d.toISOString()
}

/** ISO → `datetime-local` value in the browser's local time. */
export function isoToLocalInput(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const pad = (n: number) => n.toString().padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
