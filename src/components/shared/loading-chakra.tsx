type LoadingChakraProps = {
  label?: string
  size?: number
  className?: string
}

const spokeColors = ['#FF6821', '#FFFFFF', '#076033'] as const

export function LoadingChakra({ label = 'Loading…', size = 40, className = '' }: LoadingChakraProps) {
  return <span role="status" aria-live="polite" className={`inline-flex items-center justify-center ${className}`}>
    <svg className="chakra-loader shrink-0" style={{ width: size, height: size }} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="43" fill="none" stroke="#076033" strokeWidth="3" />
      {Array.from({ length: 24 }, (_, index) => <line
        key={index}
        x1="50" y1="50" x2="50" y2="9"
        transform={`rotate(${index * 15} 50 50)`}
        stroke={spokeColors[Math.floor(index / 8)]}
        strokeWidth="2.5"
        strokeLinecap="round"
      />)}
      <circle cx="50" cy="50" r="5" fill="#FF6821" />
    </svg>
    <span className="sr-only">{label}</span>
  </span>
}

export function LoadingPage({ label = 'Loading…' }: { label?: string }) {
  return <main className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-5 py-12" aria-busy="true">
    <LoadingChakra label={label} size={56} />
    <p className="text-sm text-slate-300">{label}</p>
  </main>
}
