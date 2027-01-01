'use client'

import { useId, useState } from 'react'

interface AccordionItem {
  title: string
  content: string
}

export default function ProductAccordion({ items }: { items: AccordionItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const id = useId()

  if (items.length === 0) return null

  return (
    <div className="divide-y divide-gray-200 border-t border-b border-gray-200">
      {items.map((item, i) => (
        <div key={item.title}>
          <h2>
            <button
              type="button"
              onClick={() => setOpenIndex(openIndex === i ? null : i)}
              aria-expanded={openIndex === i}
              aria-controls={`${id}-${i}`}
              className="w-full flex items-center justify-between py-5 min-h-[44px] text-left group"
            >
              <span className="text-xs uppercase tracking-[0.15em] font-medium text-gray-800">
                {item.title}
              </span>
              <span aria-hidden="true" className="text-xl leading-none text-gray-600 group-hover:text-gray-900 transition-colors ml-4 flex-shrink-0">
                {openIndex === i ? '\u2212' : '+'}
              </span>
            </button>
          </h2>
          {/* Invisible while closed, so screen readers don't read text nobody opened. */}
          <div
            id={`${id}-${i}`}
            className={`grid transition-[grid-template-rows,visibility] duration-300 ease-in-out ${
              openIndex === i ? 'grid-rows-[1fr]' : 'grid-rows-[0fr] invisible'
            }`}
          >
            <div className="overflow-hidden">
              <p className={`text-sm text-gray-600 leading-relaxed whitespace-pre-line ${openIndex === i ? 'pb-5' : ''}`}>
                {item.content}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
