/** The first Tab stop on every page: jumps past the menu. Visible only while focused. */
export default function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:bg-burgundy focus:text-white focus:font-sans focus:text-[14px] focus:px-5 focus:py-3 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-burgundy"
    >
      Skip to main content
    </a>
  )
}
