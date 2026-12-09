export type CommunityImageType = 'image/jpeg' | 'image/png' | 'image/webp'

export function getCommunityImageType(bytes: Uint8Array): CommunityImageType | null {
  if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff && bytes.at(-2) === 0xff && bytes.at(-1) === 0xd9) return 'image/jpeg'
  if (bytes.length >= 33 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes.slice(-8, -4).every((value, index) => value === [0x49, 0x45, 0x4e, 0x44][index])) return 'image/png'
  const isWebp = bytes.length >= 20
    && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46
    && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
    && new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(4, true) + 8 === bytes.length
  if (isWebp) return 'image/webp'
  return null
}
