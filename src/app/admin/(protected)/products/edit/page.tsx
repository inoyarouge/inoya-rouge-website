'use client'

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import ProductEditor from '../ProductEditor'

// The id is in the address (edit?id=...) because these pages are built ahead, before any id exists.
function Editor() {
  const id = useSearchParams().get('id') ?? ''
  return <ProductEditor key={id} id={id} />
}

export default function EditProductPage() {
  return (
    <Suspense>
      <Editor />
    </Suspense>
  )
}
