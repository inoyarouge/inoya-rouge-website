'use client'

import { createContext, useContext } from 'react'
import NextImage, { type ImageProps } from 'next/image'
import staticBlur from '@/lib/blur-static.json'

const BlurContext = createContext<Record<string, string>>({})

export function BlurProvider({
  map,
  children,
}: {
  map: Record<string, string>
  children: React.ReactNode
}) {
  return <BlurContext.Provider value={map}>{children}</BlurContext.Provider>
}

/** next/image that shows a blurred preview while loading, when one exists for its src. */
export default function BlurImage(props: ImageProps) {
  const uploaded = useContext(BlurContext)
  const src = typeof props.src === 'string' ? props.src : null
  const blur = src
    ? uploaded[src] ?? (staticBlur as Record<string, string>)[decodeURI(src)]
    : undefined

  return <NextImage {...props} {...(blur ? { placeholder: 'blur' as const, blurDataURL: blur } : {})} />
}
