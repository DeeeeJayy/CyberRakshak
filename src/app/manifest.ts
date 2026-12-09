import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'CyberRakshak — साइबर रक्षक',
    short_name: 'CyberRakshak',
    description: 'Digital safety awareness and community guidance for India.',
    start_url: '/en',
    display: 'standalone',
    background_color: '#07038D',
    theme_color: '#07038D',
    lang: 'en-IN',
    icons: [{ src: '/icons/cyberrakshak.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' }],
  }
}
