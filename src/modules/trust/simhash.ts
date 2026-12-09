/**
 * 64-bit SimHash near-duplicate campaign detection.
 *
 * Detects coordinated scam / phishing template campaigns that vary minor
 * details (punctuation, URLs, phone numbers, amounts, or single words)
 * while preserving near-identical structure.
 */

const FNV1A_64_OFFSET_BASIS = BigInt('0xcbf29ce484222325')
const FNV1A_64_PRIME = BigInt('0x100000001b3')
const MASK_64 = BigInt('0xffffffffffffffff')
const ZERO_64 = BigInt(0)
const ONE_64 = BigInt(1)

const BIT_MASKS: readonly bigint[] = Array.from(
  { length: 64 },
  (_, bit) => ONE_64 << BigInt(bit)
)

const PUNCTUATION_RE =
  /[\u2000-\u206f\u2e00-\u2e7f\\'!"#$%&()*+,\-./:;<=>?@[\]^_`{|}~]+/g

const textEncoder = new TextEncoder()

export const DEFAULT_SIMHASH_THRESHOLD = 3

export interface NearDuplicateCampaignResult {
  isDuplicate: boolean
  minDistance: number
  fingerprint: bigint
}

function normalizeText(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(PUNCTUATION_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function extractWeightedFeatures(normalized: string): Map<string, number> {
  const features = new Map<string, number>()
  if (!normalized) return features

  const words = normalized.split(' ').filter(Boolean)
  for (const word of words) {
    const key = `w:${word}`
    features.set(key, (features.get(key) ?? 0) + 1)
  }

  if (normalized.length >= 3) {
    for (let i = 0; i <= normalized.length - 3; i++) {
      const shingle = `c:${normalized.slice(i, i + 3)}`
      features.set(shingle, (features.get(shingle) ?? 0) + 1)
    }
  }

  return features
}

/**
 * Compute an unsigned 64-bit FNV-1a hash of a UTF-8 string.
 */
export function fnv1a64(input: string): bigint {
  let hash = FNV1A_64_OFFSET_BASIS
  const bytes = textEncoder.encode(input)
  for (let i = 0; i < bytes.length; i++) {
    hash ^= BigInt(bytes[i])
    hash = (hash * FNV1A_64_PRIME) & MASK_64
  }
  return hash
}

/**
 * Compute a 64-bit SimHash fingerprint for normalized text using
 * word tokens + character 3-shingles hashed with 64-bit FNV-1a.
 */
export function computeSimHash64(text: string): bigint {
  const normalized = normalizeText(text)
  if (!normalized) return ZERO_64

  const features = extractWeightedFeatures(normalized)
  const bitWeights = new Array<number>(64).fill(0)

  for (const [feature, weight] of features) {
    const tokenHash = fnv1a64(feature)
    for (let bit = 0; bit < 64; bit++) {
      if ((tokenHash & BIT_MASKS[bit]) !== ZERO_64) {
        bitWeights[bit] += weight
      } else {
        bitWeights[bit] -= weight
      }
    }
  }

  let fingerprint = ZERO_64
  for (let bit = 0; bit < 64; bit++) {
    if (bitWeights[bit] > 0) {
      fingerprint |= BIT_MASKS[bit]
    }
  }

  return fingerprint
}

/**
 * Compute the 64-bit Hamming distance (XOR + popcount) between two fingerprints.
 */
export function hammingDistance64(a: bigint, b: bigint): number {
  let diff = (a ^ b) & MASK_64
  let distance = 0
  while (diff > ZERO_64) {
    diff &= diff - ONE_64
    distance += 1
  }
  return distance
}

/**
 * Determine whether a candidate submission is a near-duplicate of any known
 * campaign template or fingerprint in `corpus`.
 */
export function isNearDuplicateCampaign(
  candidate: string,
  corpus: Array<string | bigint>,
  threshold: number = DEFAULT_SIMHASH_THRESHOLD
): NearDuplicateCampaignResult {
  const fingerprint = computeSimHash64(candidate)
  if (corpus.length === 0) {
    return {
      isDuplicate: false,
      minDistance: 64,
      fingerprint,
    }
  }

  let minDistance = 64
  for (const entry of corpus) {
    const targetFingerprint =
      typeof entry === 'bigint' ? entry & MASK_64 : computeSimHash64(entry)
    const distance = hammingDistance64(fingerprint, targetFingerprint)
    if (distance < minDistance) {
      minDistance = distance
      if (minDistance === 0) break
    }
  }

  return {
    isDuplicate: minDistance <= threshold,
    minDistance,
    fingerprint,
  }
}
