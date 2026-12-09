/**
 * Explainable Phishing URL & Indian Scam Risk-Scoring Engine
 *
 * Pure, deterministic, zero-dependency heuristic and lexical analysis module
 * tailored to Indian banking, UPI, payments, and government portals.
 */

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────

export type RiskSeverity = 'low' | 'medium' | 'high' | 'critical'

export interface RiskSignal {
  code: string
  weight: number
  reason: string
}

export interface ClosestTargetMatch {
  domain: string
  distance: number
}

export interface PhishingRiskMetrics {
  domainEntropy: number
  closestTarget?: ClosestTargetMatch
}

export interface PhishingRiskAssessment {
  score: number
  severity: RiskSeverity
  signals: RiskSignal[]
  metrics: PhishingRiskMetrics
}

export interface PhishingRiskInput {
  url?: string
  message?: string
}

export interface HomographDetectionResult {
  detected: boolean
  hasPunycode: boolean
  punycodeLabels: string[]
  hasNonAscii: boolean
  hasMixedScripts: boolean
  hasConfusableChars: boolean
  scripts: string[]
  confusableChars: string[]
}

export interface CuratedTarget {
  domain: string
  brand: string
  category: 'banking' | 'payments' | 'government' | 'telecom' | 'utility'
  brandTokens: string[]
}

// ─────────────────────────────────────────────
// Curated Indian targets & reference lists
// ─────────────────────────────────────────────

export const CURATED_INDIAN_TARGETS: readonly CuratedTarget[] = [
  { domain: 'sbi.co.in', brand: 'State Bank of India', category: 'banking', brandTokens: ['sbi', 'onlinesbi', 'yonosbi'] },
  { domain: 'hdfcbank.com', brand: 'HDFC Bank', category: 'banking', brandTokens: ['hdfc', 'hdfcbank'] },
  { domain: 'icicibank.com', brand: 'ICICI Bank', category: 'banking', brandTokens: ['icici', 'icicibank'] },
  { domain: 'axisbank.com', brand: 'Axis Bank', category: 'banking', brandTokens: ['axisbank'] },
  { domain: 'kotak.com', brand: 'Kotak Mahindra Bank', category: 'banking', brandTokens: ['kotak', 'kotakbank'] },
  { domain: 'pnbindia.in', brand: 'Punjab National Bank', category: 'banking', brandTokens: ['pnbindia', 'pnb'] },
  { domain: 'bankofbaroda.in', brand: 'Bank of Baroda', category: 'banking', brandTokens: ['bankofbaroda', 'bobibanking'] },
  { domain: 'canarabank.com', brand: 'Canara Bank', category: 'banking', brandTokens: ['canarabank'] },
  { domain: 'npci.org.in', brand: 'NPCI', category: 'payments', brandTokens: ['npci', 'bhimupi'] },
  { domain: 'paytm.com', brand: 'Paytm', category: 'payments', brandTokens: ['paytm'] },
  { domain: 'phonepe.com', brand: 'PhonePe', category: 'payments', brandTokens: ['phonepe'] },
  { domain: 'uidai.gov.in', brand: 'UIDAI (Aadhaar)', category: 'government', brandTokens: ['uidai', 'myaadhaar'] },
  { domain: 'cert-in.org.in', brand: 'CERT-In', category: 'government', brandTokens: ['cert-in', 'certin'] },
  { domain: 'cybercrime.gov.in', brand: 'National Cyber Crime Reporting Portal', category: 'government', brandTokens: ['cybercrime'] },
  { domain: 'incometax.gov.in', brand: 'Income Tax Department', category: 'government', brandTokens: ['incometax', 'incometaxindia'] },
  { domain: 'epfindia.gov.in', brand: 'EPFO', category: 'government', brandTokens: ['epfindia', 'epfo'] },
  { domain: 'digilocker.gov.in', brand: 'DigiLocker', category: 'government', brandTokens: ['digilocker'] },
  { domain: 'parivahan.gov.in', brand: 'Parivahan Sewa', category: 'government', brandTokens: ['parivahan'] },
  { domain: 'irctc.co.in', brand: 'IRCTC', category: 'government', brandTokens: ['irctc'] },
  { domain: 'indiapost.gov.in', brand: 'India Post', category: 'government', brandTokens: ['indiapost'] },
  { domain: 'rbi.org.in', brand: 'Reserve Bank of India', category: 'government', brandTokens: ['rbi'] },
  { domain: 'gst.gov.in', brand: 'GST Portal', category: 'government', brandTokens: ['gst'] },
]

export const URL_SHORTENER_DOMAINS: ReadonlySet<string> = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'buff.ly',
  'rb.gy',
  'cutt.ly',
  'shorturl.at',
  'rebrand.ly',
  'tiny.cc',
  't.ly',
  'short.io',
  'v.gd',
  'lnkd.in',
  'cli.re',
  'bl.ink',
])

export const SUSPICIOUS_TLDS: ReadonlySet<string> = new Set([
  'tk',
  'ml',
  'ga',
  'cf',
  'gq',
  'xyz',
  'top',
  'click',
  'work',
  'zip',
  'mov',
  'cam',
  'loan',
  'win',
  'bid',
  'icu',
  'buzz',
  'support',
  'rest',
  'cfd',
  'sbs',
])

const TWO_LEVEL_PUBLIC_SUFFIXES: ReadonlySet<string> = new Set([
  'co.in',
  'gov.in',
  'org.in',
  'net.in',
  'nic.in',
  'ac.in',
  'edu.in',
  'res.in',
  'gen.in',
  'firm.in',
  'ind.in',
  'co.uk',
  'org.uk',
  'gov.uk',
  'com.au',
  'org.au',
  'com.sg',
])

// Common Unicode confusable characters mapped to ASCII lookalikes
const CONFUSABLE_CHAR_MAP: Readonly<Record<string, string>> = {
  // Cyrillic lookalikes
  '\u0430': 'a', // а
  '\u0410': 'a', // А
  '\u0435': 'e', // е
  '\u0415': 'e', // Е
  '\u0451': 'e', // ё
  '\u043E': 'o', // о
  '\u041E': 'o', // О
  '\u0440': 'p', // р
  '\u0420': 'p', // Р
  '\u0441': 'c', // с
  '\u0421': 'c', // С
  '\u0443': 'y', // у
  '\u0423': 'y', // У
  '\u0445': 'x', // х
  '\u0425': 'x', // Х
  '\u0456': 'i', // і
  '\u0406': 'i', // І
  '\u0455': 's', // ѕ
  '\u0405': 's', // Ѕ
  '\u0458': 'j', // ј
  '\u0408': 'j', // Ј
  '\u04BB': 'h', // һ
  '\u041D': 'h', // Н
  '\u0412': 'b', // В
  '\u041C': 'm', // М
  '\u0422': 't', // Т
  '\u041A': 'k', // К
  '\u0501': 'd', // ԁ
  '\u051D': 'w', // ԝ
  '\u04CF': 'l', // ӏ
  '\u04C0': 'l', // Ӏ
  // Greek lookalikes
  '\u03B1': 'a', // α
  '\u0391': 'a', // Α
  '\u03B2': 'b', // β
  '\u0392': 'b', // Β
  '\u03B5': 'e', // ε
  '\u0395': 'e', // Ε
  '\u03B9': 'i', // ι
  '\u0399': 'i', // Ι
  '\u03BA': 'k', // κ
  '\u039A': 'k', // Κ
  '\u03BD': 'v', // ν
  '\u03BF': 'o', // ο
  '\u039F': 'o', // Ο
  '\u03C1': 'p', // ρ
  '\u03A1': 'p', // Ρ
  '\u03C4': 't', // τ
  '\u03A4': 't', // Τ
  '\u03C5': 'u', // υ
  '\u03C7': 'x', // χ
  '\u03A7': 'x', // Χ
  '\u0396': 'z', // Ζ
  '\u0397': 'h', // Η
  '\u039C': 'm', // Μ
  '\u039D': 'n', // Ν
  // Latin / symbol lookalikes
  '\u0131': 'i', // ı (dotless i)
  '\u0261': 'g', // ɡ
  '\u2113': 'l', // ℓ
  '\uFF41': 'a', // fullwidth a
}

const SCRIPT_MATCHERS: ReadonlyArray<{ name: string; regex: RegExp }> = [
  { name: 'Latin', regex: /\p{Script=Latin}/u },
  { name: 'Cyrillic', regex: /\p{Script=Cyrillic}/u },
  { name: 'Greek', regex: /\p{Script=Greek}/u },
  { name: 'Devanagari', regex: /\p{Script=Devanagari}/u },
  { name: 'Arabic', regex: /\p{Script=Arabic}/u },
  { name: 'Hebrew', regex: /\p{Script=Hebrew}/u },
  { name: 'Armenian', regex: /\p{Script=Armenian}/u },
  { name: 'Cherokee', regex: /\p{Script=Cherokee}/u },
  { name: 'Han', regex: /\p{Script=Han}/u },
  { name: 'Hangul', regex: /\p{Script=Hangul}/u },
  { name: 'Tamil', regex: /\p{Script=Tamil}/u },
  { name: 'Telugu', regex: /\p{Script=Telugu}/u },
  { name: 'Bengali', regex: /\p{Script=Bengali}/u },
]

const URL_PHISHING_KEYWORDS: readonly string[] = [
  'kyc',
  'ekyc',
  'verify',
  'verification',
  'update',
  'suspend',
  'suspended',
  'blocked',
  'unlock',
  'refund',
  'reward',
  'cashback',
  'claim',
  'pan-link',
  'aadhaar',
  'login',
  'signin',
  'secure',
  'webscr',
  'confirm',
  'dispute',
]

// ─────────────────────────────────────────────
// Core algorithms
// ─────────────────────────────────────────────

/**
 * Calculate Shannon entropy in bits per character.
 * Useful for detecting DGA/random subdomains and obfuscated URL paths.
 */
export function calculateShannonEntropy(input: string): number {
  if (!input) return 0

  const chars = Array.from(input)
  const total = chars.length
  if (total === 0) return 0

  const frequencies = new Map<string, number>()
  for (const ch of chars) {
    frequencies.set(ch, (frequencies.get(ch) ?? 0) + 1)
  }

  let entropy = 0
  for (const count of frequencies.values()) {
    const p = count / total
    entropy -= p * Math.log2(p)
  }

  return entropy
}

/**
 * Compute Optimal String Alignment (restricted Damerau-Levenshtein) distance
 * between strings `a` and `b`. Counts insertions, deletions, substitutions,
 * and adjacent transpositions, each with cost 1.
 */
export function damerauLevenshteinDistance(a: string, b: string): number {
  const s1 = Array.from(a)
  const s2 = Array.from(b)
  const m = s1.length
  const n = s2.length

  if (m === 0) return n
  if (n === 0) return m

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0))

  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1
      let best = Math.min(
        dp[i - 1][j] + 1, // deletion
        dp[i][j - 1] + 1, // insertion
        dp[i - 1][j - 1] + cost // substitution
      )

      if (
        i > 1 &&
        j > 1 &&
        s1[i - 1] === s2[j - 2] &&
        s1[i - 2] === s2[j - 1]
      ) {
        best = Math.min(best, dp[i - 2][j - 2] + 1) // adjacent transposition
      }

      dp[i][j] = best
    }
  }

  return dp[m][n]
}

/**
 * Detect Punycode labels (`xn--`), non-ASCII characters, mixed Unicode scripts,
 * and homoglyph/confusable characters in a hostname.
 */
export function detectHomographOrPunycode(hostname: string): HomographDetectionResult {
  const trimmed = hostname.trim().replace(/\.+$/, '')
  const labels = trimmed.split('.').filter(Boolean)

  const punycodeLabels = labels.filter((label) => label.toLowerCase().startsWith('xn--'))
  const hasPunycode = punycodeLabels.length > 0

  const hasNonAscii = /[^\x00-\x7F]/.test(trimmed)

  const detectedScripts = new Set<string>()
  const confusableCharsSet = new Set<string>()

  for (const ch of Array.from(trimmed)) {
    if (ch in CONFUSABLE_CHAR_MAP) {
      confusableCharsSet.add(ch)
    } else if (/[\u200B-\u200D\uFEFF\u00AD]/.test(ch)) {
      confusableCharsSet.add(ch)
    }

    for (const matcher of SCRIPT_MATCHERS) {
      if (matcher.regex.test(ch)) {
        detectedScripts.add(matcher.name)
      }
    }
  }

  const scripts = Array.from(detectedScripts)
  const confusableChars = Array.from(confusableCharsSet)
  const hasMixedScripts = scripts.length > 1
  const hasConfusableChars = confusableChars.length > 0

  const detected = hasPunycode || hasMixedScripts || hasConfusableChars || hasNonAscii

  return {
    detected,
    hasPunycode,
    punycodeLabels,
    hasNonAscii,
    hasMixedScripts,
    hasConfusableChars,
    scripts,
    confusableChars,
  }
}

// ─────────────────────────────────────────────
// Domain & URL parsing helpers
// ─────────────────────────────────────────────

interface ParsedUrlDetails {
  rawUrl: string
  parsed: URL
  rawHostname: string
  hostname: string
  registrableDomain: string
  subdomainLabels: string[]
  tld: string
  hadExplicitScheme: boolean
  hasAtAuthorityConfusion: boolean
}

function normalizeConfusables(input: string): string {
  return Array.from(input)
    .map((ch) => CONFUSABLE_CHAR_MAP[ch] ?? ch)
    .join('')
    .toLowerCase()
}

function getRegistrableDomainParts(hostname: string): {
  registrableDomain: string
  primaryLabel: string
  subdomainLabels: string[]
  tld: string
} {
  const clean = hostname.toLowerCase().replace(/\.+$/, '')
  const labels = clean.split('.').filter(Boolean)

  if (labels.length === 0) {
    return { registrableDomain: '', primaryLabel: '', subdomainLabels: [], tld: '' }
  }
  if (labels.length === 1) {
    return { registrableDomain: labels[0], primaryLabel: labels[0], subdomainLabels: [], tld: labels[0] }
  }

  const lastTwo = `${labels[labels.length - 2]}.${labels[labels.length - 1]}`
  const suffixLabelCount = labels.length >= 3 && TWO_LEVEL_PUBLIC_SUFFIXES.has(lastTwo) ? 2 : 1
  const regIndex = Math.max(0, labels.length - suffixLabelCount - 1)

  return {
    registrableDomain: labels.slice(regIndex).join('.'),
    primaryLabel: labels[regIndex],
    subdomainLabels: labels.slice(0, regIndex),
    tld: labels[labels.length - 1],
  }
}

function extractRawAuthorityHost(rawUrl: string): { rawHostname: string; hasAt: boolean } {
  const withoutScheme = rawUrl.replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//, '')
  const authority = withoutScheme.split(/[/?#]/, 1)[0] ?? ''
  const atIndex = authority.lastIndexOf('@')
  const hasAt = atIndex !== -1
  const hostPort = hasAt ? authority.slice(atIndex + 1) : authority

  // Keep bracketed IPv6 intact; strip :port otherwise
  if (hostPort.startsWith('[')) {
    const closeBracket = hostPort.indexOf(']')
    return {
      rawHostname: closeBracket !== -1 ? hostPort.slice(0, closeBracket + 1) : hostPort,
      hasAt,
    }
  }

  return {
    rawHostname: hostPort.replace(/:\d+$/, ''),
    hasAt,
  }
}

function parseTargetUrl(inputUrl: string): ParsedUrlDetails | null {
  const trimmed = inputUrl.trim()
  if (!trimmed) return null

  // Defang common hxxp / [.] obfuscations used in scam feeds/messages
  const normalizedScheme = trimmed
    .replace(/^hxxps:\/\//i, 'https://')
    .replace(/^hxxp:\/\//i, 'http://')
    .replace(/\[\.\]/g, '.')

  const hadExplicitScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(normalizedScheme)
  const candidate = hadExplicitScheme ? normalizedScheme : `https://${normalizedScheme}`

  let parsed: URL
  try {
    parsed = new URL(candidate)
  } catch {
    return null
  }

  if (!parsed.hostname) return null

  const { rawHostname, hasAt } = extractRawAuthorityHost(normalizedScheme)
  const hostname = parsed.hostname.toLowerCase().replace(/\.+$/, '')
  const { registrableDomain, subdomainLabels, tld } = getRegistrableDomainParts(hostname)

  return {
    rawUrl: trimmed,
    parsed,
    rawHostname: rawHostname.replace(/\.+$/, ''),
    hostname,
    registrableDomain,
    subdomainLabels,
    tld,
    hadExplicitScheme,
    hasAtAuthorityConfusion: hasAt || Boolean(parsed.username || parsed.password),
  }
}

function isIpLiteralHost(hostname: string): boolean {
  // Bracketed IPv6 or bare IPv6
  if (/^\[[0-9a-fA-F:]+\]$/.test(hostname) || (hostname.includes(':') && /^[0-9a-fA-F:]+$/.test(hostname))) {
    return true
  }

  // Standard dotted IPv4
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(hostname)
  if (!ipv4Match) return false

  return ipv4Match.slice(1).every((octet) => {
    const num = Number(octet)
    return num >= 0 && num <= 255
  })
}

function extractPrimaryUrlFromMessage(message: string): string | undefined {
  const match = message.match(/(?:hxxps?|https?):\/\/[^\s<>"')]+|www\.[^\s<>"')]+/i)
  if (!match) return undefined
  return match[0].replace(/[.,;!?]+$/, '')
}

// ─────────────────────────────────────────────
// Typosquatting & brand impersonation checks
// ─────────────────────────────────────────────

interface TargetAnalysis {
  closestTarget?: ClosestTargetMatch
  isOfficialTarget: boolean
  typosquatTarget?: ClosestTargetMatch
  brandImpersonationTarget?: CuratedTarget
}

function analyzeIndianTargetSimilarity(hostname: string, rawHostname: string): TargetAnalysis {
  const { registrableDomain, primaryLabel } = getRegistrableDomainParts(hostname)
  const normalizedRaw = normalizeConfusables(rawHostname)
  const rawParts = getRegistrableDomainParts(normalizedRaw)

  let closestTarget: ClosestTargetMatch | undefined

  for (const target of CURATED_INDIAN_TARGETS) {
    const dist = damerauLevenshteinDistance(registrableDomain, target.domain)
    if (!closestTarget || dist < closestTarget.distance) {
      closestTarget = { domain: target.domain, distance: dist }
    }
  }

  // Exact match to an official curated domain (including subdomains such as www.sbi.co.in)
  const isOfficialTarget = CURATED_INDIAN_TARGETS.some(
    (target) => hostname === target.domain || hostname.endsWith(`.${target.domain}`)
  )
  if (isOfficialTarget) {
    return {
      closestTarget,
      isOfficialTarget: true,
    }
  }

  // Direct homograph impersonation: confusable-normalized hostname matches an official domain
  const homoglyphMatchesOfficial = CURATED_INDIAN_TARGETS.find(
    (target) => normalizedRaw === target.domain || normalizedRaw.endsWith(`.${target.domain}`)
  )
  if (homoglyphMatchesOfficial) {
    return {
      closestTarget,
      isOfficialTarget: false,
      brandImpersonationTarget: homoglyphMatchesOfficial,
    }
  }

  // 1. Check edit-distance typosquatting against full curated domains or primary brand labels
  let typosquatTarget: ClosestTargetMatch | undefined

  for (const target of CURATED_INDIAN_TARGETS) {
    const targetParts = getRegistrableDomainParts(target.domain)
    const fullDist = damerauLevenshteinDistance(registrableDomain, target.domain)
    const rawFullDist = damerauLevenshteinDistance(rawParts.registrableDomain, target.domain)
    const minFullDist = Math.min(fullDist, rawFullDist)

    const maxFullThreshold = target.domain.length >= 12 ? 2 : 1
    if (minFullDist > 0 && minFullDist <= maxFullThreshold) {
      if (!typosquatTarget || minFullDist < typosquatTarget.distance) {
        typosquatTarget = { domain: target.domain, distance: minFullDist }
      }
      continue
    }

    // Also check primary label distance (catches e.g. hdfcbnk.xyz or sbl.com)
    const labelDist = Math.min(
      damerauLevenshteinDistance(primaryLabel, targetParts.primaryLabel),
      damerauLevenshteinDistance(rawParts.primaryLabel, targetParts.primaryLabel)
    )
    const maxLabelThreshold = targetParts.primaryLabel.length >= 6 ? 2 : 1
    if (labelDist > 0 && labelDist <= maxLabelThreshold) {
      if (!typosquatTarget || labelDist < typosquatTarget.distance) {
        typosquatTarget = { domain: target.domain, distance: labelDist }
      }
    }
  }

  // 2. Check combo-squatting / brand impersonation (e.g. sbi-kyc-update.co.in, sbi.co.in.evil.com)
  const hostTokens = new Set(
    hostname
      .split(/[.-]/)
      .filter(Boolean)
  )
  let brandImpersonationTarget: CuratedTarget | undefined

  for (const target of CURATED_INDIAN_TARGETS) {
    const tokenHit = target.brandTokens.some((token) => {
      if (hostTokens.has(token)) return true
      // For longer brand tokens (>= 5 chars), catch concatenated combos like hdfcbanklogin
      return token.length >= 5 && hostname.includes(token)
    })

    if (tokenHit) {
      brandImpersonationTarget = target
      break
    }
  }

  return {
    closestTarget,
    isOfficialTarget: false,
    typosquatTarget,
    brandImpersonationTarget,
  }
}

// ─────────────────────────────────────────────
// Indian scam message lure analyzer
// ─────────────────────────────────────────────

interface LureRule {
  code: string
  weight: number
  reason: string
  patterns: RegExp[]
}

const INDIAN_SCAM_LURE_RULES: readonly LureRule[] = [
  {
    code: 'SCAM_DIGITAL_ARREST',
    weight: 55,
    reason: 'Matches Indian "digital arrest" or law-enforcement video interrogation coercion lure',
    patterns: [
      /\bdigital\s+arrest\b/i,
      /\bvirtual\s+arrest\b/i,
      /\b(?:skype|video\s*call)\s+(?:interrogation|statement|verification|custody)\b/i,
      /\b(?:cbi|ncb|ed|enforcement\s+directorate|cyber\s*cell|crime\s*branch|mumbai\s+police|delhi\s+police|trai)\b[\s\S]{0,80}\b(?:arrest|warrant|money\s+laundering|seized|illegal\s+parcel|disconnect|fir|case\s+registered)\b/i,
      /\b(?:arrest\s+warrant|money\s+laundering|narcotics|drugs\s+parcel)\b[\s\S]{0,80}\b(?:cbi|ncb|police|court|do\s+not\s+disconnect|stay\s+on\s+(?:the\s+)?call)\b/i,
    ],
  },
  {
    code: 'SCAM_KYC_SUSPENSION',
    weight: 35,
    reason: 'Matches fake KYC expiration or bank/SIM/PAN account suspension lure',
    patterns: [
      /\b(?:re-?kyc|e-?kyc|kyc)\b[\s\S]{0,50}\b(?:update|pending|expired|suspend(?:ed)?|block(?:ed)?|deactivat(?:ed?|ion)|freeze|frozen|incomplete|verify)\b/i,
      /\b(?:update|verify|complete)\b[\s\S]{0,30}\b(?:your\s+)?(?:kyc|pan|aadhaar)\b/i,
      /\b(?:bank\s+account|sbi|hdfc|icici|yono|sim\s+card|mobile\s+number|pan\s+card|wallet)\b[\s\S]{0,50}\b(?:will\s+be\s+(?:blocked|suspended|deactivated|closed)|has\s+been\s+(?:suspended|blocked|frozen))\b/i,
    ],
  },
  {
    code: 'SCAM_OTP_UPI_PIN',
    weight: 45,
    reason: 'Requests OTP, UPI PIN, card CVV, UPI collect approval, or remote-access app installation',
    patterns: [
      /\b(?:share|send|tell|give|provide|enter|forward)\b[\s\S]{0,30}\b(?:otp|one\s+time\s+password|upi\s*pin|mpin|atm\s*pin|cvv)\b/i,
      /\b(?:accept|approve|authorize)\b[\s\S]{0,40}\b(?:upi\s+)?(?:collect\s+request|payment\s+request)\b[\s\S]{0,40}\b(?:receive|cashback|refund|prize|money)\b/i,
      /\benter\s+(?:your\s+)?(?:upi\s*)?pin\s+to\s+(?:receive|claim|get)\b/i,
      /\bscan\s+(?:this\s+)?qr(?:\s+code)?\s+to\s+(?:receive|get|claim)\b/i,
      /\b(?:install|download)\b[\s\S]{0,30}\b(?:anydesk|teamviewer|quicksupport|rustdesk)\b/i,
    ],
  },
  {
    code: 'SCAM_FAKE_CUSTOMS',
    weight: 45,
    reason: 'Matches fake customs duty, detained courier parcel, or contraband clearance scam',
    patterns: [
      /\b(?:customs\s+(?:duty|fee|clearance|department|officer)|package\s+held\s+at\s+customs)\b/i,
      /\b(?:parcel|package|courier|shipment|fedex|dhl|india\s+post)\b[\s\S]{0,60}\b(?:seized|detained|held|confiscated|contraband|customs\s+(?:fee|duty|clearance))\b/i,
    ],
  },
  {
    code: 'SCAM_ELECTRICITY_DISCONNECT',
    weight: 45,
    reason: 'Matches fake electricity bill non-payment / tonight power disconnection threat',
    patterns: [
      /\b(?:electricity|power|meter)\b[\s\S]{0,60}\b(?:disconnect(?:ed|ion)?|cut\s+off)\b/i,
      /\b(?:bescom|msedcl|bses|tata\s+power|uppcl|electricity\s+office(?:r)?)\b[\s\S]{0,70}\b(?:bill\s+not\s+updated|disconnect|tonight|9\s*:?\s*30|10\s*:?\s*30)\b/i,
    ],
  },
  {
    code: 'SCAM_URGENCY_COERCION',
    weight: 15,
    reason: 'Uses high-pressure urgency, deadlines, or legal/financial threats',
    patterns: [
      /\b(?:within\s+(?:\d+\s+)?(?:minutes?|hours?|hrs?)|immediately|urgent\s+action|final\s+(?:notice|warning)|last\s+chance)\b/i,
      /\b(?:legal\s+action|heavy\s+penalty|avoid\s+(?:arrest|blocking|disconnection))\b/i,
    ],
  },
]

function analyzeMessageLures(message: string): RiskSignal[] {
  const signals: RiskSignal[] = []
  const normalized = message.replace(/[\u200B-\u200D\uFEFF]/g, '').trim()
  if (!normalized) return signals

  for (const rule of INDIAN_SCAM_LURE_RULES) {
    if (rule.patterns.some((pattern) => pattern.test(normalized))) {
      signals.push({
        code: rule.code,
        weight: rule.weight,
        reason: rule.reason,
      })
    }
  }

  return signals
}

// ─────────────────────────────────────────────
// Main risk-scoring entry point
// ─────────────────────────────────────────────

function classifySeverity(score: number): RiskSeverity {
  if (score >= 75) return 'critical'
  if (score >= 50) return 'high'
  if (score >= 25) return 'medium'
  return 'low'
}

/**
 * Assess phishing and Indian scam risk for a URL, a text message, or both.
 * Returns a clamped 0-100 risk score, severity tier, explainable signals,
 * and quantitative domain metrics.
 */
export function assessPhishingRisk(input: PhishingRiskInput): PhishingRiskAssessment {
  const signals: RiskSignal[] = []
  let domainEntropy = 0
  let closestTarget: ClosestTargetMatch | undefined

  const explicitUrl = input.url?.trim()
  const messageText = input.message?.trim()
  const urlToInspect = explicitUrl || (messageText ? extractPrimaryUrlFromMessage(messageText) : undefined)

  if (urlToInspect) {
    const parsedUrl = parseTargetUrl(urlToInspect)

    if (!parsedUrl) {
      signals.push({
        code: 'MALFORMED_URL',
        weight: 20,
        reason: 'URL could not be safely parsed and may be obfuscated',
      })
    } else {
      const {
        parsed,
        rawHostname,
        hostname,
        subdomainLabels,
        tld,
        hadExplicitScheme,
        hasAtAuthorityConfusion,
      } = parsedUrl

      domainEntropy = Number(calculateShannonEntropy(hostname).toFixed(4))

      const ipLiteral = isIpLiteralHost(hostname)
      const homograph = detectHomographOrPunycode(rawHostname || hostname)
      const parsedHomograph = detectHomographOrPunycode(hostname)
      const hasAnyHomograph = homograph.detected || parsedHomograph.detected

      // 1. Structural URL checks
      if (ipLiteral) {
        signals.push({
          code: 'IP_LITERAL_HOST',
          weight: 50,
          reason: `URL uses a raw IP literal (${hostname}) instead of a verifiable domain name`,
        })
      }

      if (hasAtAuthorityConfusion) {
        signals.push({
          code: 'AT_AUTHORITY_CONFUSION',
          weight: 55,
          reason: `URL uses "@" authority userinfo before the real destination host (${hostname})`,
        })
      }

      if (hadExplicitScheme && parsed.protocol !== 'https:') {
        signals.push({
          code: 'NON_HTTPS',
          weight: 10,
          reason: `URL uses unencrypted protocol (${parsed.protocol.replace(':', '')}) instead of HTTPS`,
        })
      }

      if (!ipLiteral && subdomainLabels.length >= 3) {
        signals.push({
          code: 'EXCESSIVE_SUBDOMAINS',
          weight: 20,
          reason: `Hostname contains ${subdomainLabels.length} subdomain levels (${subdomainLabels.join('.')}) to obscure the true registrable domain`,
        })
      }

      if (URL_SHORTENER_DOMAINS.has(parsedUrl.registrableDomain)) {
        signals.push({
          code: 'URL_SHORTENER',
          weight: 25,
          reason: `URL relies on link shortener (${parsedUrl.registrableDomain}) which hides the final destination`,
        })
      }

      if (!ipLiteral && SUSPICIOUS_TLDS.has(tld)) {
        signals.push({
          code: 'SUSPICIOUS_TLD',
          weight: 20,
          reason: `Domain uses high-abuse TLD (.${tld}) frequently associated with phishing campaigns`,
        })
      }

      // 2. Punycode / homograph detection
      if (hasAnyHomograph) {
        const reasons: string[] = []
        if (homograph.hasPunycode || parsedHomograph.hasPunycode) {
          const labels = Array.from(new Set([...homograph.punycodeLabels, ...parsedHomograph.punycodeLabels]))
          reasons.push(`Punycode label (${labels.join(', ')})`)
        }
        if (homograph.hasMixedScripts) {
          reasons.push(`mixed scripts (${homograph.scripts.join(' + ')})`)
        }
        if (homograph.hasConfusableChars) {
          reasons.push('confusable Unicode homoglyph characters')
        }
        if (reasons.length === 0) {
          reasons.push('non-ASCII characters in hostname')
        }

        signals.push({
          code: 'HOMOGRAPH_OR_PUNYCODE',
          weight: 55,
          reason: `Hostname triggers IDN homograph detection via ${reasons.join(' and ')}`,
        })
      }

      // 3. Shannon entropy check for DGA / random subdomains and obfuscated paths
      const labelCandidates = hostname.split('.').filter((lbl) => !lbl.startsWith('xn--'))
      const highEntropyLabel = labelCandidates.find(
        (lbl) => lbl.length >= 10 && calculateShannonEntropy(lbl) >= 3.55
      )
      if (highEntropyLabel) {
        const labelEntropy = calculateShannonEntropy(highEntropyLabel).toFixed(2)
        signals.push({
          code: 'HIGH_DOMAIN_ENTROPY',
          weight: 30,
          reason: `Domain label "${highEntropyLabel}" has high Shannon entropy (${labelEntropy} bits/char), typical of DGA or randomized phishing subdomains`,
        })
      }

      const pathAndQuery = `${parsed.pathname}${parsed.search}`.replace(/^\/+/, '')
      if (pathAndQuery.length >= 20 && calculateShannonEntropy(pathAndQuery) >= 4.2) {
        const pathEntropy = calculateShannonEntropy(pathAndQuery).toFixed(2)
        signals.push({
          code: 'OBFUSCATED_PATH_ENTROPY',
          weight: 15,
          reason: `URL path/query exhibits high Shannon entropy (${pathEntropy} bits/char), suggesting encoded or obfuscated tracking payloads`,
        })
      }

      // 4. Indian brand / government typosquatting & impersonation
      if (!ipLiteral) {
        const targetAnalysis = analyzeIndianTargetSimilarity(hostname, rawHostname || hostname)
        closestTarget = targetAnalysis.closestTarget

        if (targetAnalysis.typosquatTarget) {
          signals.push({
            code: 'TARGET_TYPOSQUATTING',
            weight: 55,
            reason: `Domain closely resembles curated Indian target "${targetAnalysis.typosquatTarget.domain}" (Damerau-Levenshtein distance ${targetAnalysis.typosquatTarget.distance})`,
          })
        } else if (targetAnalysis.brandImpersonationTarget) {
          signals.push({
            code: 'BRAND_IMPERSONATION',
            weight: 45,
            reason: `Non-official domain impersonates ${targetAnalysis.brandImpersonationTarget.brand} (${targetAnalysis.brandImpersonationTarget.domain})`,
          })
        }

        // Phishing lure keywords inside non-official URLs
        if (!targetAnalysis.isOfficialTarget) {
          const urlTextLower = `${hostname}${parsed.pathname}`.toLowerCase()
          const matchedKeywords = URL_PHISHING_KEYWORDS.filter((kw) => {
            const regex = new RegExp(`(^|[^a-z0-9])${kw}([^a-z0-9]|$)`, 'i')
            return regex.test(urlTextLower)
          })
          if (matchedKeywords.length > 0) {
            signals.push({
              code: 'SUSPICIOUS_URL_KEYWORDS',
              weight: 15,
              reason: `Non-official URL contains phishing lure keywords: ${matchedKeywords.slice(0, 4).join(', ')}`,
            })
          }
        }
      }
    }
  }

  if (messageText) {
    const lureSignals = analyzeMessageLures(messageText)
    signals.push(...lureSignals)
  }

  const rawScore = signals.reduce((sum, signal) => sum + signal.weight, 0)
  const score = Math.min(100, Math.max(0, rawScore))
  const severity = classifySeverity(score)

  const metrics: PhishingRiskMetrics = {
    domainEntropy,
    ...(closestTarget ? { closestTarget } : {}),
  }

  return {
    score,
    severity,
    signals,
    metrics,
  }
}
