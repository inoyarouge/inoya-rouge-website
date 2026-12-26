'use client'

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import PromotionEditor from './PromotionEditor'

// The id is in the address (edit?id=...) because these pages are built ahead, before any id exists.
function Editor() {
  const id = useSearchParams().get('id') ?? ''
  return <PromotionEditor key={id} id={id} />
}

export default function EditPromotionPage() {
  return (
    <Suspense>
      <Editor />
    </Suspense>
  )
}
