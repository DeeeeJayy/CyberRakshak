/**
 * Phase 2: Quantitative Security Benchmark
 *
 * Benchmarks performance and accuracy across CyberRakshak's 3 upgraded security modules:
 *   1. Explainable Phishing URL & Indian Scam Risk Engine (assessPhishingRisk)
 *   2. Mathematical PII Checksum Filter (filterContent: Verhoeff + Luhn vs. Legacy Regex-only)
 *   3. Sliding-Window Rate Limiter (MemoryStore / computeSlidingWindowCount)
 *      & 64-bit SimHash Near-Duplicate Campaign Detection (isNearDuplicateCampaign)
 *
 * Run with: npx tsx scripts/benchmark-security.ts
 * Output:   reports/security-benchmark.json
 */

import fs from 'node:fs'
import path from 'node:path'

// Ensure auditLog() inside rate-limit/index.ts skips database writes during offline benchmarking
;(process.env as Record<string, string | undefined>).NODE_ENV = 'test'

import {
  assessPhishingRisk,
  type PhishingRiskInput,
} from '../src/modules/intelligence/phishing-risk'
import {
  filterContent,
  normalizeText,
  type FilterResult,
} from '../src/lib/content-filter/index'
import {
  checkRateLimit,
  computeSlidingWindowCount,
  MemoryStore,
  type RateLimitConfig,
} from '../src/lib/rate-limit/index'
import {
  computeSimHash64,
  isNearDuplicateCampaign,
} from '../src/modules/trust/simhash'

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

function round(value: number, decimals = 4): number {
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

function pct(numerator: number, denominator: number): number {
  if (denominator === 0) return 0
  return round((numerator / denominator) * 100, 2)
}

function percentile(sortedAsc: number[], p: number): number {
  if (sortedAsc.length === 0) return 0
  const idx = Math.min(
    sortedAsc.length - 1,
    Math.max(0, Math.ceil((p / 100) * sortedAsc.length) - 1)
  )
  return sortedAsc[idx]
}

function hrMs(startNs: bigint, endNs: bigint): number {
  return Number(endNs - startNs) / 1_000_000
}

interface ClassificationMetrics {
  total: number
  positives: number
  negatives: number
  truePositives: number
  falsePositives: number
  trueNegatives: number
  falseNegatives: number
  accuracyPct: number
  detectionRatePct: number
  falsePositiveRatePct: number
}

function computeClassificationMetrics(
  results: Array<{ expectedPositive: boolean; predictedPositive: boolean }>
): ClassificationMetrics {
  let tp = 0
  let fp = 0
  let tn = 0
  let fn = 0

  for (const r of results) {
    if (r.expectedPositive && r.predictedPositive) tp++
    else if (!r.expectedPositive && r.predictedPositive) fp++
    else if (!r.expectedPositive && !r.predictedPositive) tn++
    else fn++
  }

  const total = results.length
  const positives = tp + fn
  const negatives = tn + fp

  return {
    total,
    positives,
    negatives,
    truePositives: tp,
    falsePositives: fp,
    trueNegatives: tn,
    falseNegatives: fn,
    accuracyPct: pct(tp + tn, total),
    detectionRatePct: pct(tp, positives),
    falsePositiveRatePct: pct(fp, negatives),
  }
}

// ─────────────────────────────────────────────
// 1. Phishing & Scam Risk Engine Benchmark
// ─────────────────────────────────────────────

interface PhishingCase {
  id: string
  category: string
  expectedMalicious: boolean
  input: PhishingRiskInput
}

const PHISHING_BENCHMARK_CASES: PhishingCase[] = [
  // ── 20 Legitimate Indian/global URLs & safe messages ──
  { id: 'legit-01', category: 'official_indian_bank', expectedMalicious: false, input: { url: 'https://www.sbi.co.in/web/personal-banking/home' } },
  { id: 'legit-02', category: 'official_indian_bank', expectedMalicious: false, input: { url: 'https://hdfcbank.com' } },
  { id: 'legit-03', category: 'official_indian_bank', expectedMalicious: false, input: { url: 'https://www.icicibank.com/personal-banking' } },
  { id: 'legit-04', category: 'official_indian_bank', expectedMalicious: false, input: { url: 'https://www.axisbank.com' } },
  { id: 'legit-05', category: 'official_indian_bank', expectedMalicious: false, input: { url: 'https://www.kotak.com/en/personal-banking.html' } },
  { id: 'legit-06', category: 'official_indian_payments', expectedMalicious: false, input: { url: 'https://www.npci.org.in/what-we-do/upi/product-overview' } },
  { id: 'legit-07', category: 'official_indian_payments', expectedMalicious: false, input: { url: 'https://paytm.com' } },
  { id: 'legit-08', category: 'official_indian_payments', expectedMalicious: false, input: { url: 'https://www.phonepe.com' } },
  { id: 'legit-09', category: 'official_indian_gov', expectedMalicious: false, input: { url: 'https://myaadhaar.uidai.gov.in' } },
  { id: 'legit-10', category: 'official_indian_gov', expectedMalicious: false, input: { url: 'https://www.cert-in.org.in' } },
  { id: 'legit-11', category: 'official_indian_gov', expectedMalicious: false, input: { url: 'https://cybercrime.gov.in' } },
  { id: 'legit-12', category: 'official_indian_gov', expectedMalicious: false, input: { url: 'https://www.incometax.gov.in/iec/foportal/' } },
  { id: 'legit-13', category: 'official_indian_gov', expectedMalicious: false, input: { url: 'https://www.epfindia.gov.in/site_en/index.php' } },
  { id: 'legit-14', category: 'official_indian_gov', expectedMalicious: false, input: { url: 'https://www.digilocker.gov.in' } },
  { id: 'legit-15', category: 'official_indian_gov', expectedMalicious: false, input: { url: 'https://www.rbi.org.in' } },
  { id: 'legit-16', category: 'official_global', expectedMalicious: false, input: { url: 'https://github.com/vercel/next.js' } },
  { id: 'legit-17', category: 'official_global', expectedMalicious: false, input: { url: 'https://developer.mozilla.org/en-US/docs/Web/Security' } },
  { id: 'legit-18', category: 'safe_message', expectedMalicious: false, input: { message: 'Always verify government URLs and report cyber fraud at https://cybercrime.gov.in.' } },
  { id: 'legit-19', category: 'safe_message', expectedMalicious: false, input: { message: 'Never share your OTP, CVV, or UPI PIN with anyone claiming to be bank staff.' } },
  { id: 'legit-20', category: 'safe_message', expectedMalicious: false, input: { message: 'Enable hardware security keys or authenticator apps for stronger two-factor protection.' } },

  // ── 20 Phishing / Typosquatting / Homograph / IP-literal / Indian-scam cases ──
  { id: 'mal-01', category: 'typosquatting', expectedMalicious: true, input: { url: 'https://sbl.co.in/login' } },
  { id: 'mal-02', category: 'typosquatting', expectedMalicious: true, input: { url: 'https://icicibnak.com/netbanking' } },
  { id: 'mal-03', category: 'typosquatting', expectedMalicious: true, input: { url: 'https://hdfcbankk.com/login' } },
  { id: 'mal-04', category: 'brand_combosquatting', expectedMalicious: true, input: { url: 'http://sbi-kyc-update.co.in/verify' } },
  { id: 'mal-05', category: 'brand_subdomain_abuse', expectedMalicious: true, input: { url: 'https://sbi.co.in.evil.xyz/login' } },
  { id: 'mal-06', category: 'brand_combosquatting', expectedMalicious: true, input: { url: 'https://paytm-cashback-reward.xyz/claim' } },
  { id: 'mal-07', category: 'punycode', expectedMalicious: true, input: { url: 'https://xn--sbi-1dd.co.in/login' } },
  { id: 'mal-08', category: 'homograph_cyrillic', expectedMalicious: true, input: { url: 'https://\u0455bi.co.in/netbanking' } },
  { id: 'mal-09', category: 'homograph_cyrillic', expectedMalicious: true, input: { url: 'https://hdfcb\u0430nk.com/verify' } },
  { id: 'mal-10', category: 'homograph_cyrillic', expectedMalicious: true, input: { url: 'https://p\u0430ytm.com/refund' } },
  { id: 'mal-11', category: 'ip_literal_ipv4', expectedMalicious: true, input: { url: 'http://192.168.1.50/sbi/kyc' } },
  { id: 'mal-12', category: 'ip_literal_ipv6', expectedMalicious: true, input: { url: 'https://[2001:db8::1]/login' } },
  { id: 'mal-13', category: 'at_authority_confusion', expectedMalicious: true, input: { url: 'https://sbi.co.in@evil-phish.com/login' } },
  { id: 'mal-14', category: 'dga_high_entropy', expectedMalicious: true, input: { url: 'https://x9k2m8q4z7p1w3v5.example.com/auth' } },
  { id: 'mal-15', category: 'scam_digital_arrest', expectedMalicious: true, input: { message: 'URGENT: You are under digital arrest by Mumbai Police Cyber Cell and CBI for money laundering. Stay on Skype video call immediately or face arrest warrant.' } },
  { id: 'mal-16', category: 'scam_kyc_url', expectedMalicious: true, input: { message: 'Dear customer, your SBI YONO account will be blocked today because KYC is expired. Update immediately at http://sbi-kyc-update.co.in' } },
  { id: 'mal-17', category: 'scam_otp_upi_anydesk', expectedMalicious: true, input: { message: 'To receive your cashback refund, approve the UPI collect request and enter your UPI PIN, or install AnyDesk and share the OTP.' } },
  { id: 'mal-18', category: 'scam_fake_customs', expectedMalicious: true, input: { message: 'Your FedEx parcel has been detained by Customs Department for contraband. Pay customs clearance fee within 2 hours to avoid legal action.' } },
  { id: 'mal-19', category: 'scam_electricity_disconnect', expectedMalicious: true, input: { message: 'Dear consumer, your electricity power will be disconnected tonight at 9:30 PM because previous month BESCOM bill not updated. Call electricity officer immediately.' } },
  { id: 'mal-20', category: 'url_shortener_lure', expectedMalicious: true, input: { message: 'Urgent action required: complete your PAN Aadhaar KYC verification within 30 minutes at https://bit.ly/3xYzAbC' } },
]

function benchmarkPhishingEngine() {
  const FLAG_THRESHOLD_SCORE = 25 // severity !== 'low' ('medium' | 'high' | 'critical')
  const ROUNDS = 50

  // Warmup pass
  for (const testCase of PHISHING_BENCHMARK_CASES) {
    assessPhishingRisk(testCase.input)
  }

  // Accuracy evaluation + per-invocation latency collection across ROUNDS
  const latenciesMs: number[] = []
  const outcomes: Array<{
    id: string
    category: string
    expectedMalicious: boolean
    predictedMalicious: boolean
    score: number
    severity: string
    signalCodes: string[]
  }> = []

  for (let roundIdx = 0; roundIdx < ROUNDS; roundIdx++) {
    for (const testCase of PHISHING_BENCHMARK_CASES) {
      const start = process.hrtime.bigint()
      const assessment = assessPhishingRisk(testCase.input)
      const elapsed = hrMs(start, process.hrtime.bigint())
      latenciesMs.push(elapsed)

      if (roundIdx === 0) {
        outcomes.push({
          id: testCase.id,
          category: testCase.category,
          expectedMalicious: testCase.expectedMalicious,
          predictedMalicious: assessment.score >= FLAG_THRESHOLD_SCORE,
          score: assessment.score,
          severity: assessment.severity,
          signalCodes: assessment.signals.map((s) => s.code),
        })
      }
    }
  }

  const metrics = computeClassificationMetrics(
    outcomes.map((o) => ({
      expectedPositive: o.expectedMalicious,
      predictedPositive: o.predictedMalicious,
    }))
  )

  const sortedLatencies = [...latenciesMs].sort((a, b) => a - b)
  const avgLatencyMs = round(
    latenciesMs.reduce((sum, x) => sum + x, 0) / latenciesMs.length,
    4
  )
  const p95LatencyMs = round(percentile(sortedLatencies, 95), 4)

  return {
    module: 'src/modules/intelligence/phishing-risk.ts',
    entryPoint: 'assessPhishingRisk',
    flagThresholdScore: FLAG_THRESHOLD_SCORE,
    rounds: ROUNDS,
    totalEvaluations: latenciesMs.length,
    ...metrics,
    avgLatencyMs,
    p95LatencyMs,
    misclassifiedCases: outcomes.filter(
      (o) => o.expectedMalicious !== o.predictedMalicious
    ),
  }
}

// ─────────────────────────────────────────────
// 2. PII Checksum Filter Benchmark (Legacy Regex vs. Upgraded Verhoeff+Luhn)
// ─────────────────────────────────────────────

const LEGACY_BLOCK_PATTERNS: Array<{
  reason: string
  stage: 'base' | 'text'
  pattern: RegExp
}> = [
  // Legacy Aadhaar-like 12-digit regex (no Verhoeff check)
  { reason: 'content.filter.aadhaar', stage: 'base', pattern: /\b\d{4}\s?\d{4}\s?\d{4}\b/ },
  // Legacy Card-like 13-19 digit regex (no Luhn check)
  { reason: 'content.filter.card', stage: 'base', pattern: /\b\d{13,19}\b/ },
  // Legacy Indian mobile regex
  { reason: 'content.filter.phone', stage: 'base', pattern: /(?:(?:\+91|91|0)[\s.\-]?)?[6-9]\d[\s.\-]?\d{4}[\s.\-]?\d{4}/ },
  // Legacy generic phone regex (7+ digits with separators)
  { reason: 'content.filter.phone', stage: 'base', pattern: /\+?[0-9](?:[0-9][\s.\-]?){6,}[0-9]/ },
  // PAN, IFSC, Email, UPI, Messaging, URL
  { reason: 'content.filter.pan', stage: 'base', pattern: /\b[a-z]{5}[0-9]{4}[a-z]{1}\b/ },
  { reason: 'content.filter.ifsc', stage: 'base', pattern: /\b[a-z]{4}0[a-z0-9]{6}\b/ },
  { reason: 'content.filter.email', stage: 'text', pattern: /[a-z0-9._%+\-]{1,64}@[a-z0-9.\-]{1,255}\.[a-z]{2,}/ },
  { reason: 'content.filter.upi', stage: 'text', pattern: /[a-z0-9.\-_]{3,}@(?:okaxis|okhdfcbank|okicici|oksbi|ybl|paytm|upi|ibl|axl|waicici|wahdfcbank|pingpay|apl|bhim|freecharge|mobikwik|jiomoney|airtel|kotak|hsbc|indus|rbl|bob|barodampay|centralbank|idfcbank|dbs|allbank|aubank|equitas|esaf|yes|payzapp|amazonpay|gpay|phonepe)/ },
  { reason: 'content.filter.messaging', stage: 'base', pattern: /(?:chat\.whatsapp\.com|wa\.me|t\.me|telegram\.me|telegram\.dog)(?:\/[^\s]*)?/ },
  { reason: 'content.filter.messaging', stage: 'base', pattern: /(?:^|\s)@[a-z0-9_]{5,}/ },
  { reason: 'content.filter.url', stage: 'base', pattern: /(?:https?|hxxps?):\/\/[^\s]{2,}/ },
  { reason: 'content.filter.url', stage: 'base', pattern: /\bwww\.[a-z0-9\-]{1,63}\.[a-z]{2,}(?:\/[^\s]*)?\b/ },
  { reason: 'content.filter.url', stage: 'base', pattern: /\b(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|ow\.ly|short\.link|rebrand\.ly|cutt\.ly)[/\\][^\s]+/ },
  { reason: 'content.filter.url', stage: 'text', pattern: /\b[a-z0-9\-]{2,63}\.(?:com|net|org|in|co\.in|gov\.in|io|info|biz|xyz|app|store)\b/ },
]

function legacyRegexFilterContent(text: string): FilterResult {
  if (!text || typeof text !== 'string') return { clean: true }
  const baseNorm = normalizeText(text)
  const textNorm = normalizeText(text)
    .replace(/\$/g, 's')
    .replace(/\s+dot\s+/g, '.')
    .replace(/\s+at\s+/g, '@')
    .replace(/\s+/g, ' ')
    .trim()

  for (const { pattern, reason, stage } of LEGACY_BLOCK_PATTERNS) {
    const target = stage === 'base' ? baseNorm : textNorm
    if (pattern.test(target)) {
      return { clean: false, reason }
    }
  }
  return { clean: true }
}

interface PiiCase {
  id: string
  category: 'benign_ref_id' | 'benign_timestamp' | 'real_aadhaar' | 'real_card'
  expectedBlocked: boolean
  text: string
}

const PII_BENCHMARK_CASES: PiiCase[] = [
  // ── 20 Benign 12-16 digit reference IDs & timestamps (all fail Verhoeff & Luhn) ──
  { id: 'benign-01', category: 'benign_ref_id', expectedBlocked: false, text: 'Complaint reference ID 123456789012 was logged with cyber cell' },
  { id: 'benign-02', category: 'benign_ref_id', expectedBlocked: false, text: 'Order reference 1234 5678 9012 confirmed by merchant' },
  { id: 'benign-03', category: 'benign_ref_id', expectedBlocked: false, text: 'Ticket number 990011223344 assigned for follow-up' },
  { id: 'benign-04', category: 'benign_ref_id', expectedBlocked: false, text: 'Acknowledgement ID 000000000000 placeholder sample' },
  { id: 'benign-05', category: 'benign_ref_id', expectedBlocked: false, text: 'Case docket 111111111111 archived in portal' },
  { id: 'benign-06', category: 'benign_ref_id', expectedBlocked: false, text: 'Grievance number 202612070001 received today' },
  { id: 'benign-07', category: 'benign_ref_id', expectedBlocked: false, text: 'Tracking ref 445566778899 dispatched via speed post' },
  { id: 'benign-08', category: 'benign_ref_id', expectedBlocked: false, text: 'Bank dispute token 7788 9900 1122 submitted' },
  { id: 'benign-09', category: 'benign_ref_id', expectedBlocked: false, text: 'Courier waybill 3344-5566-7788 marked delivered' },
  { id: 'benign-10', category: 'benign_ref_id', expectedBlocked: false, text: 'Cybercrime NCRP ID 312026000451 under review' },
  { id: 'benign-11', category: 'benign_timestamp', expectedBlocked: false, text: 'Event logged at epoch ms 1733562154001 on server' },
  { id: 'benign-12', category: 'benign_timestamp', expectedBlocked: false, text: 'Audit timestamp 1700000000003 recorded in UTC' },
  { id: 'benign-13', category: 'benign_timestamp', expectedBlocked: false, text: 'Alert captured at timestamp 1765118554002' },
  { id: 'benign-14', category: 'benign_timestamp', expectedBlocked: false, text: 'Compact log timestamp 20261207144233 exported' },
  { id: 'benign-15', category: 'benign_timestamp', expectedBlocked: false, text: 'ISO compact trace 20261124203141 attached' },
  { id: 'benign-16', category: 'benign_ref_id', expectedBlocked: false, text: 'Consignment AWB 884422110099771 in transit' },
  { id: 'benign-17', category: 'benign_ref_id', expectedBlocked: false, text: 'NEFT UTR number 2026120799887761 verified by branch' },
  { id: 'benign-18', category: 'benign_ref_id', expectedBlocked: false, text: 'IMPS reference 6655443322110099 failed at gateway' },
  { id: 'benign-19', category: 'benign_ref_id', expectedBlocked: false, text: 'UPI RRN 6341122334455667 flagged in report' },
  { id: 'benign-20', category: 'benign_ref_id', expectedBlocked: false, text: 'Batch job ID 9080706050403021 completed cleanly' },

  // ── 10 Real Verhoeff Aadhaar / Luhn Payment Card Numbers ──
  { id: 'pii-01', category: 'real_aadhaar', expectedBlocked: true, text: 'My Aadhaar number is 234567890124 please check' },
  { id: 'pii-02', category: 'real_aadhaar', expectedBlocked: true, text: 'Shared UID 2345 6789 0124 in message' },
  { id: 'pii-03', category: 'real_aadhaar', expectedBlocked: true, text: 'Aadhaar copy 2345-6789-0124 attached' },
  { id: 'pii-04', category: 'real_aadhaar', expectedBlocked: true, text: 'Verification ID 123456789010 submitted' },
  { id: 'pii-05', category: 'real_aadhaar', expectedBlocked: true, text: 'Ticket 123456789012 Aadhaar 9876-5432-1096 leaked' },
  { id: 'pii-06', category: 'real_card', expectedBlocked: true, text: 'Visa card 4222222222222 charged fraudulently' },
  { id: 'pii-07', category: 'real_card', expectedBlocked: true, text: 'Amex number 378282246310005 entered on phishing site' },
  { id: 'pii-08', category: 'real_card', expectedBlocked: true, text: 'Card digits 4111111111111111 shared on call' },
  { id: 'pii-09', category: 'real_card', expectedBlocked: true, text: 'Debit card 4111 1111 1111 1111 compromised' },
  { id: 'pii-10', category: 'real_card', expectedBlocked: true, text: 'Card 5105-1051-0510-5100 reported stolen' },
]

function runPiiBenchmarkPass(fn: (text: string) => FilterResult, rounds: number) {
  // Warmup
  for (const c of PII_BENCHMARK_CASES) fn(c.text)

  const latenciesMs: number[] = []
  const outcomes: Array<{
    id: string
    expectedBlocked: boolean
    predictedBlocked: boolean
    reason?: string
  }> = []

  for (let r = 0; r < rounds; r++) {
    for (const c of PII_BENCHMARK_CASES) {
      const start = process.hrtime.bigint()
      const res = fn(c.text)
      const elapsed = hrMs(start, process.hrtime.bigint())
      latenciesMs.push(elapsed)

      if (r === 0) {
        outcomes.push({
          id: c.id,
          expectedBlocked: c.expectedBlocked,
          predictedBlocked: !res.clean,
          reason: res.reason,
        })
      }
    }
  }

  const metrics = computeClassificationMetrics(
    outcomes.map((o) => ({
      expectedPositive: o.expectedBlocked,
      predictedPositive: o.predictedBlocked,
    }))
  )

  const avgLatencyMs = round(
    latenciesMs.reduce((sum, x) => sum + x, 0) / latenciesMs.length,
    4
  )

  return {
    ...metrics,
    avgLatencyMs,
    falsePositivesList: outcomes
      .filter((o) => !o.expectedBlocked && o.predictedBlocked)
      .map((o) => ({ id: o.id, reason: o.reason })),
    falseNegativesList: outcomes
      .filter((o) => o.expectedBlocked && !o.predictedBlocked)
      .map((o) => ({ id: o.id, reason: o.reason })),
  }
}

function benchmarkPiiFilter() {
  const ROUNDS = 100
  const legacy = runPiiBenchmarkPass(legacyRegexFilterContent, ROUNDS)
  const upgraded = runPiiBenchmarkPass((text) => filterContent(text), ROUNDS)

  return {
    module: 'src/lib/content-filter/index.ts',
    entryPoint: 'filterContent',
    totalCases: PII_BENCHMARK_CASES.length,
    benignCases: PII_BENCHMARK_CASES.filter((c) => !c.expectedBlocked).length,
    realPiiCases: PII_BENCHMARK_CASES.filter((c) => c.expectedBlocked).length,
    rounds: ROUNDS,
    legacyRegexOnly: legacy,
    upgradedVerhoeffLuhn: upgraded,
    falsePositiveRateReductionPctPoints: round(
      legacy.falsePositiveRatePct - upgraded.falsePositiveRatePct,
      2
    ),
  }
}

// ─────────────────────────────────────────────
// 3. Sliding-Window Rate Limiter & 64-bit SimHash Benchmark
// ─────────────────────────────────────────────

class FixedWindowStore {
  private readonly windows = new Map<string, { windowIndex: number; count: number }>()

  constructor(private readonly now: () => number) {}

  consume(key: string, config: RateLimitConfig): { allowed: boolean } {
    const windowIndex = Math.floor(this.now() / config.windowMs)
    const existing = this.windows.get(key)
    const count = existing && existing.windowIndex === windowIndex ? existing.count : 0
    if (count >= config.limit) {
      return { allowed: false }
    }
    this.windows.set(key, { windowIndex, count: count + 1 })
    return { allowed: true }
  }
}

async function benchmarkRateLimiter() {
  const scenarios: Array<{ limit: number; windowMs: number; postBoundaryOffsetMs: number }> = [
    { limit: 5, windowMs: 1_000, postBoundaryOffsetMs: 50 },
    { limit: 10, windowMs: 60_000, postBoundaryOffsetMs: 500 },
    { limit: 10, windowMs: 60_000, postBoundaryOffsetMs: 3_000 },
    { limit: 20, windowMs: 60_000, postBoundaryOffsetMs: 1_500 },
    { limit: 30, windowMs: 60_000, postBoundaryOffsetMs: 3_000 },
    { limit: 50, windowMs: 60_000, postBoundaryOffsetMs: 6_000 },
  ]

  let fixedExcessAttempts = 0
  let fixedExcessAllowed = 0
  let fixedExcessBlocked = 0

  let slidingExcessAttempts = 0
  let slidingExcessAllowed = 0
  let slidingExcessBlocked = 0

  const slidingLatenciesMs: number[] = []
  const formulaLatenciesMs: number[] = []

  // Warmup
  {
    const now = 900
    const warmupStore = new MemoryStore(() => now)
    for (let i = 0; i < 5; i++) {
      await checkRateLimit('warmup', { limit: 5, windowMs: 1000 }, warmupStore)
    }
    computeSlidingWindowCount(5, 0, 100, 1000)
  }

  for (let idx = 0; idx < scenarios.length; idx++) {
    const { limit, windowMs, postBoundaryOffsetMs } = scenarios[idx]
    const config: RateLimitConfig = { limit, windowMs }

    let now = windowMs - 10 // just before window boundary
    const slidingStore = new MemoryStore(() => now)
    const fixedStore = new FixedWindowStore(() => now)
    const key = `burst:scenario:${idx}`

    // Phase A: Legitimate/initial burst saturating Window 1 up to `limit`
    for (let i = 0; i < limit; i++) {
      const f = fixedStore.consume(key, config)
      const start = process.hrtime.bigint()
      const s = await checkRateLimit(key, config, slidingStore)
      slidingLatenciesMs.push(hrMs(start, process.hrtime.bigint()))
      if (!f.allowed || !s.allowed) {
        throw new Error(`Expected initial ${limit} requests in Window 1 to be allowed`)
      }
    }

    // Phase B: Immediate post-boundary burst of `limit` excess requests in Window 2
    now = windowMs + postBoundaryOffsetMs
    for (let i = 0; i < limit; i++) {
      fixedExcessAttempts++
      const f = fixedStore.consume(key, config)
      if (f.allowed) fixedExcessAllowed++
      else fixedExcessBlocked++

      slidingExcessAttempts++
      const start = process.hrtime.bigint()
      const s = await checkRateLimit(key, config, slidingStore)
      slidingLatenciesMs.push(hrMs(start, process.hrtime.bigint()))
      if (s.allowed) slidingExcessAllowed++
      else slidingExcessBlocked++

      const fStart = process.hrtime.bigint()
      computeSlidingWindowCount(limit, i, postBoundaryOffsetMs, windowMs)
      formulaLatenciesMs.push(hrMs(fStart, process.hrtime.bigint()))
    }
  }

  const fixedWindowBlockingRatePct = pct(fixedExcessBlocked, fixedExcessAttempts)
  const slidingWindowBlockingRatePct = pct(slidingExcessBlocked, slidingExcessAttempts)

  const totalLegitBaseline = scenarios.reduce((sum, s) => sum + s.limit, 0)
  const fixedMaxBurstMultiplier = round(
    (totalLegitBaseline + fixedExcessAllowed) / totalLegitBaseline,
    2
  )
  const slidingMaxBurstMultiplier = round(
    (totalLegitBaseline + slidingExcessAllowed) / totalLegitBaseline,
    2
  )

  return {
    module: 'src/lib/rate-limit/index.ts',
    entryPoints: ['MemoryStore', 'computeSlidingWindowCount', 'checkRateLimit'],
    scenariosTested: scenarios.length,
    totalBoundaryBurstExcessAttempts: slidingExcessAttempts,
    fixedWindow: {
      excessAllowed: fixedExcessAllowed,
      excessBlocked: fixedExcessBlocked,
      boundaryBurstBlockingRatePct: fixedWindowBlockingRatePct,
      observedBurstMultiplier: fixedMaxBurstMultiplier,
    },
    slidingWindow: {
      excessAllowed: slidingExcessAllowed,
      excessBlocked: slidingExcessBlocked,
      boundaryBurstBlockingRatePct: slidingWindowBlockingRatePct,
      observedBurstMultiplier: slidingMaxBurstMultiplier,
    },
    avgCheckRateLimitLatencyMs: round(
      slidingLatenciesMs.reduce((sum, x) => sum + x, 0) / slidingLatenciesMs.length,
      4
    ),
    avgComputeSlidingWindowCountLatencyMs: round(
      formulaLatenciesMs.reduce((sum, x) => sum + x, 0) / formulaLatenciesMs.length,
      6
    ),
  }
}

interface SimHashCase {
  id: string
  expectedDuplicate: boolean
  text: string
}

const SIMHASH_CORPUS_TEMPLATES: string[] = [
  'Urgent KYC alert! Your SBI bank account will be blocked today. Click http://sbi-kyc.example.com/123 and share OTP immediately to verify your identity.',
  'Dear consumer, your electricity power will be disconnected tonight at 9:30 PM because previous month BESCOM bill not updated. Call electricity officer immediately at 9876543210.',
  'URGENT: You are under digital arrest by Mumbai Police Cyber Cell and CBI for money laundering. Stay on Skype video call immediately or face arrest warrant.',
]

const SIMHASH_BENCHMARK_CASES: SimHashCase[] = [
  // ── 10 Near-duplicate campaign variants ──
  {
    id: 'dup-01',
    expectedDuplicate: true,
    text: 'URGENT KYC ALERT: Your SBI bank account will be blocked today!! Click http://sbi-kyc.example.com/123 and share OTP immediately to verify your identity.',
  },
  {
    id: 'dup-02',
    expectedDuplicate: true,
    text: 'Urgent KYC alert! Your SBI bank account will be blocked today. Click http://sbi-kyc.example.com/987 and share OTP immediately to verify your identity.',
  },
  {
    id: 'dup-03',
    expectedDuplicate: true,
    text: 'Urgent KYC alert! Your SBI bank account will be suspended today. Click http://sbi-kyc.example.com/123 and share OTP immediately to verify your identity.',
  },
  {
    id: 'dup-04',
    expectedDuplicate: true,
    text: 'Urgent KYC alert: Your SBI bank account will be frozen today. Click http://sbi-kyc.example.com/456 and share OTP immediately to verify your identity.',
  },
  {
    id: 'dup-05',
    expectedDuplicate: true,
    text: 'Dear consumer, your electricity power will be disconnected tonight at 9:30 PM because previous month BESCOM bill not updated. Call electricity officer immediately at 9123456789.',
  },
  {
    id: 'dup-06',
    expectedDuplicate: true,
    text: 'DEAR CONSUMER, your electricity power will be disconnected tonight at 9:30 PM because last month BESCOM bill not updated! Call electricity officer immediately at 9876543210.',
  },
  {
    id: 'dup-07',
    expectedDuplicate: true,
    text: 'Dear consumer your electricity power will be disconnected tonight at 10:30 PM because previous month BESCOM bill not updated. Contact electricity officer immediately at 9876543210.',
  },
  {
    id: 'dup-08',
    expectedDuplicate: true,
    text: 'URGENT: You are under digital arrest by Mumbai Police Cyber Cell and CBI for money laundering. Stay on Skype video call now or face arrest warrant.',
  },
  {
    id: 'dup-09',
    expectedDuplicate: true,
    text: 'Urgent! You are under digital arrest by Delhi Police Cyber Cell and CBI for money laundering. Stay on Skype video call immediately or face arrest warrant.',
  },
  {
    id: 'dup-10',
    expectedDuplicate: true,
    text: 'URGENT!! You are under digital arrest by Mumbai Police Cyber Cell and CBI for money laundering; stay on Skype video call immediately or face arrest warrant!!',
  },

  // ── 10 Distinct / unrelated posts ──
  {
    id: 'distinct-01',
    expectedDuplicate: false,
    text: 'How to enable two-factor authentication on your personal email account using an authenticator app for stronger security.',
  },
  {
    id: 'distinct-02',
    expectedDuplicate: false,
    text: 'Always verify the sender domain before downloading unexpected PDF invoices from unknown contacts.',
  },
  {
    id: 'distinct-03',
    expectedDuplicate: false,
    text: 'Congratulations! You have won Rs 50000 cashback in our festival lucky draw. Send your UPI PIN now to claim reward.',
  },
  {
    id: 'distinct-04',
    expectedDuplicate: false,
    text: 'Your FedEx parcel has been detained by Customs Department for contraband. Pay customs clearance fee within 2 hours.',
  },
  {
    id: 'distinct-05',
    expectedDuplicate: false,
    text: 'Remember to lock your SIM card with a carrier PIN to prevent SIM swap fraud and unauthorized OTP theft.',
  },
  {
    id: 'distinct-06',
    expectedDuplicate: false,
    text: 'Report financial cyber fraud immediately by dialing helpline 1930 or filing a complaint on cybercrime.gov.in.',
  },
  {
    id: 'distinct-07',
    expectedDuplicate: false,
    text: 'Do not install remote desktop apps such as AnyDesk or TeamViewer when requested by unknown customer support callers.',
  },
  {
    id: 'distinct-08',
    expectedDuplicate: false,
    text: 'Use unique passphrases stored in a password manager rather than reusing credentials across banking portals.',
  },
  {
    id: 'distinct-09',
    expectedDuplicate: false,
    text: 'Income tax refunds are processed automatically to pre-validated bank accounts without clicking third-party SMS links.',
  },
  {
    id: 'distinct-10',
    expectedDuplicate: false,
    text: 'Check the browser address bar for typosquatting and Punycode homographs before entering netbanking credentials.',
  },
]

function benchmarkSimHash() {
  const ROUNDS = 100
  const corpusFingerprints = SIMHASH_CORPUS_TEMPLATES.map((t) => computeSimHash64(t))

  // Warmup
  for (const c of SIMHASH_BENCHMARK_CASES) {
    isNearDuplicateCampaign(c.text, corpusFingerprints)
  }

  const latenciesMs: number[] = []
  const outcomes: Array<{
    id: string
    expectedDuplicate: boolean
    predictedDuplicate: boolean
    minDistance: number
  }> = []

  for (let r = 0; r < ROUNDS; r++) {
    for (const c of SIMHASH_BENCHMARK_CASES) {
      const start = process.hrtime.bigint()
      const res = isNearDuplicateCampaign(c.text, corpusFingerprints)
      latenciesMs.push(hrMs(start, process.hrtime.bigint()))

      if (r === 0) {
        outcomes.push({
          id: c.id,
          expectedDuplicate: c.expectedDuplicate,
          predictedDuplicate: res.isDuplicate,
          minDistance: res.minDistance,
        })
      }
    }
  }

  const metrics = computeClassificationMetrics(
    outcomes.map((o) => ({
      expectedPositive: o.expectedDuplicate,
      predictedPositive: o.predictedDuplicate,
    }))
  )

  const dupDistances = outcomes.filter((o) => o.expectedDuplicate).map((o) => o.minDistance)
  const distinctDistances = outcomes.filter((o) => !o.expectedDuplicate).map((o) => o.minDistance)

  return {
    module: 'src/modules/trust/simhash.ts',
    entryPoint: 'isNearDuplicateCampaign',
    corpusSize: corpusFingerprints.length,
    rounds: ROUNDS,
    ...metrics,
    avgHammingDistanceDuplicates: round(
      dupDistances.reduce((a, b) => a + b, 0) / dupDistances.length,
      2
    ),
    avgHammingDistanceDistinct: round(
      distinctDistances.reduce((a, b) => a + b, 0) / distinctDistances.length,
      2
    ),
    avgLatencyMs: round(
      latenciesMs.reduce((sum, x) => sum + x, 0) / latenciesMs.length,
      4
    ),
    misclassifiedCases: outcomes.filter(
      (o) => o.expectedDuplicate !== o.predictedDuplicate
    ),
  }
}

// ─────────────────────────────────────────────
// Main runner
// ─────────────────────────────────────────────

async function main() {
  const generatedAt = new Date().toISOString()

  const phishingRiskEngine = benchmarkPhishingEngine()
  const piiChecksumFilter = benchmarkPiiFilter()
  const slidingWindowRateLimiter = await benchmarkRateLimiter()
  const simHashCampaignDetection = benchmarkSimHash()

  const report = {
    benchmark: 'CyberRakshak Phase 2 Quantitative Security Benchmark',
    generatedAt,
    runtime: {
      node: process.version,
      platform: process.platform,
      arch: process.arch,
    },
    modules: {
      phishingRiskEngine,
      piiChecksumFilter,
      slidingWindowAndSimHash: {
        slidingWindowRateLimiter,
        simHashCampaignDetection,
      },
    },
  }

  const reportsDir = path.resolve(process.cwd(), 'reports')
  fs.mkdirSync(reportsDir, { recursive: true })
  const outPath = path.join(reportsDir, 'security-benchmark.json')
  fs.writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8')

  console.log(`Saved benchmark report to ${outPath}`)
  console.log(JSON.stringify(report, null, 2))
}

main().catch((err) => {
  console.error('Benchmark failed:', err)
  process.exitCode = 1
})
