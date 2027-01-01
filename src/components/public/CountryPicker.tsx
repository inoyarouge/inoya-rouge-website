'use client'

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from 'react'
import { searchCountries, type CountryOption } from '@/lib/countries'

interface CountryPickerProps {
  label: string
  value: string
  onChange: (code: string) => void
  /** Every country, sorted by name. */
  countries: CountryOption[]
  /** Shown first while nothing is typed. */
  popular: CountryOption[]
  placeholder: string
  error?: string
  buttonRef?: RefObject<HTMLButtonElement | null>
}

type Row = { key: string; option: CountryOption } | { key: string; heading: string }

/**
 * A country field for long lists: a button that opens a search box and the list below it,
 * inline, so nothing is clipped inside a scrolling popup. A button (not a text field) takes
 * the first focus, so phones don't open the keyboard until the shopper asks to search.
 */
export default function CountryPicker({
  label,
  value,
  onChange,
  countries,
  popular,
  placeholder,
  error,
  buttonRef,
}: CountryPickerProps) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const wrapRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const ownButtonRef = useRef<HTMLButtonElement>(null)
  const button = buttonRef ?? ownButtonRef

  const selected = countries.find((c) => c.code === value)

  const rows = useMemo<Row[]>(() => {
    if (query.trim()) {
      return searchCountries(countries, query).map((option) => ({ key: `r-${option.code}`, option }))
    }
    return [
      { key: 'h-popular', heading: 'Popular' },
      ...popular.map((option) => ({ key: `p-${option.code}`, option })),
      { key: 'h-all', heading: 'All countries' },
      ...countries.map((option) => ({ key: `a-${option.code}`, option })),
    ]
  }, [countries, popular, query])
  const choices = rows.filter((r): r is Extract<Row, { option: CountryOption }> => 'option' in r)
  const current = choices[Math.min(active, choices.length - 1)]
  const optionId = (key: string) => `${id}-${key}`

  const openList = () => {
    setQuery('')
    // Start on the chosen country (in Popular if it is there), or the top of the list.
    const inPopular = popular.findIndex((c) => c.code === value)
    const inAll = countries.findIndex((c) => c.code === value)
    setActive(inPopular >= 0 ? inPopular : inAll >= 0 ? popular.length + inAll : 0)
    setOpen(true)
  }
  const close = (focusButton: boolean) => {
    setOpen(false)
    if (focusButton) button.current?.focus()
  }
  const pick = (code: string) => {
    onChange(code)
    close(true)
  }

  useEffect(() => {
    if (open) searchRef.current?.focus()
  }, [open])
  useEffect(() => {
    if (open && current) document.getElementById(optionId(current.key))?.scrollIntoView({ block: 'nearest' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, current?.key])

  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const step = e.key === 'ArrowDown' ? 1 : -1
      setActive((i) => Math.max(0, Math.min(choices.length - 1, i + step)))
    } else if (e.key === 'Enter') {
      // Never submit the order form from here.
      e.preventDefault()
      if (current) pick(current.option.code)
    } else if (e.key === 'Escape') {
      // Close the list only, not the whole order form.
      e.preventDefault()
      e.stopPropagation()
      close(true)
    }
  }

  const onButtonKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      openList()
    }
  }

  return (
    <div
      ref={wrapRef}
      onBlur={(e) => {
        if (open && !wrapRef.current?.contains(e.relatedTarget as Node | null)) setOpen(false)
      }}
    >
      <span id={`${id}-label`} className="text-[12px] text-gray-600 mb-1.5 block uppercase tracking-wider">
        {label}
      </span>
      <button
        ref={button}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${id}-label ${id}-value`}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        onClick={() => (open ? close(false) : openList())}
        onKeyDown={onButtonKey}
        className={`w-full min-h-[44px] flex items-center justify-between gap-3 border ${
          error ? 'border-red-700' : open ? 'border-burgundy' : 'border-[#8a8a8a]'
        } bg-white px-3 py-2.5 text-left text-[16px] md:text-[14px] outline-none focus-visible:border-burgundy focus-visible:ring-1 focus-visible:ring-burgundy transition-colors`}
      >
        <span id={`${id}-value`} className={selected ? 'text-gray-900' : 'text-gray-600'}>
          {selected ? selected.name : placeholder}
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className={`w-4 h-4 shrink-0 text-gray-500 transition-transform ${open ? 'rotate-180' : ''}`}
        >
          <path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </button>

      {open && (
        <div className="border border-t-0 border-burgundy bg-white">
          <div className="p-2 border-b border-gray-100">
            <input
              ref={searchRef}
              type="text"
              role="combobox"
              aria-label="Search countries"
              aria-expanded="true"
              aria-controls={`${id}-list`}
              aria-autocomplete="list"
              aria-activedescendant={current ? optionId(current.key) : undefined}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="done"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setActive(0)
              }}
              onKeyDown={onSearchKey}
              placeholder="Search countries"
              className="w-full border border-[#8a8a8a] bg-white px-3 py-2 text-[16px] md:text-[14px] text-gray-900 placeholder:text-gray-500 outline-none focus:border-burgundy focus:ring-1 focus:ring-burgundy"
            />
            <span role="status" className="sr-only">
              {query.trim() ? `${choices.length || 'No'} ${choices.length === 1 ? 'country' : 'countries'} found` : ''}
            </span>
          </div>
          <ul
            id={`${id}-list`}
            role="listbox"
            aria-label={label}
            // Focusable by script only: a tap on the list keeps focus inside the picker, so it
            // stays open while the shopper scrolls.
            tabIndex={-1}
            className="max-h-[260px] overflow-y-auto overscroll-contain outline-none py-1"
          >
            {choices.length === 0 && <li role="presentation" className="px-3 py-3 text-[14px] text-gray-600">No country found</li>}
            {rows.map((row) =>
              'heading' in row ? (
                <li
                  key={row.key}
                  role="presentation"
                  className="px-3 pt-3 pb-1 text-[11px] uppercase tracking-wider text-gray-600"
                >
                  {row.heading}
                </li>
              ) : (
                <li
                  key={row.key}
                  id={optionId(row.key)}
                  role="option"
                  aria-selected={row.option.code === value}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseMove={() => {
                    const i = choices.indexOf(row)
                    if (i !== active) setActive(i)
                  }}
                  onClick={() => pick(row.option.code)}
                  className={`min-h-[44px] flex items-center justify-between px-3 text-[16px] md:text-[14px] cursor-pointer ${
                    current?.key === row.key ? 'bg-peach' : ''
                  } ${row.option.code === value ? 'text-burgundy font-medium' : 'text-gray-900'}`}
                >
                  {row.option.name}
                  {row.option.code === value && <span aria-hidden="true">✓</span>}
                </li>
              ),
            )}
          </ul>
        </div>
      )}
      {error && <span id={`${id}-error`} className="text-[12px] text-red-700 mt-1 block">{error}</span>}
    </div>
  )
}
