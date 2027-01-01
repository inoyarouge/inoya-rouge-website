'use client'

import Image from 'next/image'

export default function FooterShareButton() {
  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault()
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: 'Inoya Rouge',
          url: window.location.origin,
        })
      } else {
        await navigator.clipboard.writeText(window.location.origin)
        alert('Link copied to clipboard!')
      }
    } catch (err) {
      console.log('Error sharing:', err)
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      aria-label="Share"
      className="w-11 h-11 flex items-center justify-center tap-highlight-transparent"
    >
      <Image
        src="/images/icons/share.svg"
        alt=""
        width={20}
        height={21}
        className="object-contain opacity-75 hover:opacity-100 transition-opacity duration-300"
      />
    </button>
  )
}
