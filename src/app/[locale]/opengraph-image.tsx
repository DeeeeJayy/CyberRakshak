import { ImageResponse } from 'next/og'

export const alt = 'CyberRakshak — Digital Safety for India'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function OpenGraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const hindi = locale === 'hi'
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '76px 88px', background: 'radial-gradient(ellipse at 78% 50%, rgba(255,104,33,.16), transparent 42%), linear-gradient(135deg, #050608 0%, #10131b 65%, #07038D 130%)', color: '#FFFFFF', fontFamily: 'Arial, sans-serif' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: 9, display: 'flex' }}>
        <div style={{ width: '42%', background: '#FF6821' }} /><div style={{ width: '16%', background: '#FFFFFF' }} /><div style={{ width: '42%', background: '#076033' }} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 730 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, fontSize: 28, fontWeight: 700, letterSpacing: 1 }}><span style={{ color: '#FF6821', fontSize: 38 }}>◈</span> CYBERRAKSHAK</div>
        <div style={{ marginTop: 38, fontSize: 58, lineHeight: 1.15, fontWeight: 700 }}>{hindi ? 'साइबर सुरक्षा, सबके लिए' : 'Digital safety for everyone'}</div>
        <div style={{ marginTop: 24, fontSize: 26, lineHeight: 1.45, color: '#D7D9E0' }}>{hindi ? 'पहचानें · समझें · सुरक्षित रहें' : 'Recognize scams. Take safer actions. Help others.'}</div>
        <div style={{ marginTop: 42, display: 'flex', alignItems: 'center', gap: 12, fontSize: 19, color: '#FF8955' }}>INDEPENDENT CYBER AWARENESS PLATFORM</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 260, height: 260, borderRadius: 160, background: 'rgba(255,255,255,.96)', boxShadow: '0 0 70px rgba(255,104,33,.22)' }}>
        <svg width="196" height="196" viewBox="0 0 100 100" role="img" aria-label="Ashoka Chakra">
          <circle cx="50" cy="50" r="43" fill="none" stroke="#07038D" strokeWidth="4" />
          <circle cx="50" cy="50" r="5" fill="#07038D" />
          {Array.from({ length: 24 }, (_, index) => <line key={index} x1="50" y1="50" x2="50" y2="10" transform={`rotate(${index * 15} 50 50)`} stroke="#07038D" strokeWidth="2" />)}
        </svg>
      </div>
    </div>,
    { ...size },
  )
}
