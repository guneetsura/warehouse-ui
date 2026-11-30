/* Machined aperture: corner brackets around a hex core with one signal node. */
export function RobowareMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      className={className + " shrink-0 text-primary"}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 10V4h6M18 4h6v6M24 18v6h-6M10 24H4v-6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="square"
      />
      <path
        d="M14 7.5 19.5 10.5v7L14 20.5 8.5 17.5v-7z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="14" cy="14" r="2.6" fill="var(--accent)" />
    </svg>
  )
}
