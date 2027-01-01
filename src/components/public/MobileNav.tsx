'use client'

import { useState } from 'react'
import Link from 'next/link'
import MobileMenuToggle from './MobileMenuToggle'
import AnchorLink from './AnchorLink'

type DropdownItem = { name: string; image: string; href: string }
type TextDropdownItem = { name: string; href: string }
type NavLink = { href: string; label: string; dropdown?: DropdownItem[]; textDropdown?: TextDropdownItem[] }

export default function MobileNav({ navLinks }: { navLinks: NavLink[] }) {
  const [openDropdown, setOpenDropdown] = useState<string | null>(null)

  return (
    <MobileMenuToggle>
      <div className="flex flex-col gap-6 mt-4 pb-12 w-full">
        {navLinks.map((link) => (
          <div key={link.href} className="flex flex-col">
            {link.dropdown || link.textDropdown ? (
              <>
                <div className="flex items-center justify-between w-full border-b border-black/5">
                  <Link
                    href={link.href}
                    className="text-[#211a17] text-[20px] font-sans font-medium uppercase tracking-widest py-3 block flex-1"
                  >
                    {link.label}
                  </Link>
                  <button
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      setOpenDropdown(openDropdown === link.label ? null : link.label)
                    }}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-end"
                    aria-label={`${link.label} submenu`}
                    aria-expanded={openDropdown === link.label}
                  >
                    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={`text-burgundy transition-transform duration-300 ${openDropdown === link.label ? 'rotate-180' : ''}`}>
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </button>
                </div>
                <div className={`overflow-hidden transition-all duration-300 ${openDropdown === link.label ? 'max-h-[40rem] opacity-100 mt-4' : 'max-h-0 opacity-0 invisible'}`}>
                  <div className="flex flex-col gap-4 pl-4 border-l border-black/10">
                    {link.dropdown?.map((item) => (
                      <Link key={item.name} href={item.href} className="text-[#211a17]/80 text-[16px] font-sans uppercase tracking-widest py-1 flex items-center gap-3">
                        <span className="w-1.5 h-1.5 rounded-full bg-burgundy/40"></span>
                        {item.name}
                      </Link>
                    ))}
                    {link.textDropdown?.map((item) => (
                      <AnchorLink key={item.name} href={item.href} className="text-[#211a17]/80 text-[16px] font-sans uppercase tracking-widest py-1 flex items-center gap-3">
                        <span className="w-1.5 h-1.5 rounded-full bg-burgundy/40"></span>
                        {item.name}
                      </AnchorLink>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <Link
                href={link.href}
                className="text-[#211a17] text-[20px] font-sans font-medium uppercase tracking-widest py-3 border-b border-black/5 block"
              >
                {link.label}
              </Link>
            )}
          </div>
        ))}
      </div>
    </MobileMenuToggle>
  )
}
