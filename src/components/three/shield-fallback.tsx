export function ShieldFallback() {
  return <div aria-hidden="true" className="relative mx-auto aspect-square w-full max-w-[440px]">
    <div className="absolute inset-[12%] rounded-full border border-blue-300/15 bg-[radial-gradient(circle,rgba(255,104,33,.22),transparent_67%)] shadow-[0_0_80px_rgba(255,104,33,.16)]" />
    <div className="absolute inset-[19%] animate-pulse rounded-full border border-cyan-200/20" />
    <svg viewBox="0 0 220 250" className="absolute inset-0 m-auto h-[68%] w-[68%] drop-shadow-[0_0_28px_rgba(255,104,33,.7)]">
      <defs><linearGradient id="shieldGlow" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#FFFFFF" /><stop offset=".5" stopColor="#FF6821" /><stop offset="1" stopColor="#076033" /></linearGradient></defs>
      <path d="M110 9 202 44 190 140c-7 49-39 78-80 101-41-23-73-52-80-101L18 44 110 9Z" fill="rgba(255,104,33,.16)" stroke="url(#shieldGlow)" strokeWidth="4" />
      <g transform="translate(110 96)" fill="none" stroke="#07038D" strokeWidth="2">
        <circle r="20" fill="#FFFFFF" strokeWidth="2.5" />
        <circle r="16" />
        {Array.from({ length: 24 }, (_, index) => <line key={index} x1="0" y1="0" x2="0" y2="15" transform={`rotate(${index * 15})`} />)}
        <circle r="2.5" fill="#07038D" />
      </g>
      <path d="m76 124 22 22 47-51" fill="none" stroke="#FFFFFF" strokeLinecap="round" strokeLinejoin="round" strokeWidth="9" />
    </svg>
    <div className="absolute inset-0 rounded-full border border-dashed border-blue-300/10" />
  </div>
}
