export {
  assessPhishingRisk,
  calculateShannonEntropy,
  damerauLevenshteinDistance,
  detectHomographOrPunycode,
  CURATED_INDIAN_TARGETS,
  SUSPICIOUS_TLDS,
  URL_SHORTENER_DOMAINS,
} from './phishing-risk'

export type {
  ClosestTargetMatch,
  CuratedTarget,
  HomographDetectionResult,
  PhishingRiskAssessment,
  PhishingRiskInput,
  PhishingRiskMetrics,
  RiskSeverity,
  RiskSignal,
} from './phishing-risk'
