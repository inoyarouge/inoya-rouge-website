'use client'

import { useId, useState } from 'react'
import { submitStory } from '@/lib/submitStory'

export default function CommunityStoryForm() {
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const id = useId()

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    const formData = new FormData(e.currentTarget)
    const result = await submitStory(formData)

    setSubmitting(false)

    if (result.success) {
      setSubmitted(true)
    } else {
      setError(result.error ?? 'Something went wrong.')
    }
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center py-10 animate-fade-in">
        {/* Takes the focus the button had, so a screen reader reads it. */}
        <p
          ref={(el) => el?.focus({ preventScroll: true })}
          tabIndex={-1}
          className="font-accent italic text-[28px] md:text-[36px] text-burgundy-dark text-center leading-tight outline-none"
        >
          Thank you for sharing.
        </p>
      </div>
    )
  }

  const inputStyles = "w-full bg-white/95 border border-burgundy-dark/60 font-sans text-[16px] md:text-[15px] text-gray-900 px-6 py-4 focus:outline-none focus:border-burgundy focus:ring-1 focus:ring-burgundy transition-all rounded-none shadow-sm"
  const labelStyles = "block font-sans text-[14px] text-burgundy-dark mb-1.5"

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-[14px] w-full max-w-[650px] mx-auto mt-6">

      {/* Row 1: Name and Email */}
      <div className="flex flex-col md:flex-row gap-[14px]">
        <div className="md:flex-1">
          <label htmlFor={`${id}-name`} className={labelStyles}>Your name</label>
          <input
            id={`${id}-name`}
            type="text"
            name="name"
            required
            maxLength={100}
            autoComplete="name"
            className={`${inputStyles} h-[54px]`}
          />
        </div>
        <div className="md:flex-1">
          <label htmlFor={`${id}-email`} className={labelStyles}>Your email (optional)</label>
          <input
            id={`${id}-email`}
            type="email"
            name="email"
            autoComplete="email"
            className={`${inputStyles} h-[54px]`}
          />
        </div>
      </div>

      {/* Row 2: Title */}
      <div>
        <label htmlFor={`${id}-title`} className={labelStyles}>Story title</label>
        <input
          id={`${id}-title`}
          type="text"
          name="title"
          required
          maxLength={150}
          className={`${inputStyles} h-[54px]`}
        />
      </div>

      {/* Row 3: Story */}
      <div>
        <label htmlFor={`${id}-story`} className={labelStyles}>Your story</label>
        <textarea
          id={`${id}-story`}
          name="story"
          required
          maxLength={2000}
          rows={4}
          className={`${inputStyles} block resize-none`}
        />
      </div>

      {error && (
        <p role="alert" className="text-red-800 font-sans text-sm tracking-wide text-center">{error}</p>
      )}

      {/* Row 4: Submit Button */}
      <div className="flex justify-center mt-2">
        <button
          type="submit"
          disabled={submitting}
          className="group/btn relative bg-burgundy overflow-hidden text-white font-sans text-[14px] font-normal uppercase tracking-[0.15em] px-12 h-[54px] disabled:opacity-50 disabled:pointer-events-none min-w-[200px]"
        >
          <span className="absolute top-0 -left-[100%] w-[60%] h-full bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-[-25deg] transition-all duration-[800ms] ease-in-out group-hover/btn:left-[200%]" />
          <span className="relative z-10">
            {submitting ? 'Submitting...' : 'Submit Story'}
          </span>
        </button>
      </div>
    </form>
  )
}
