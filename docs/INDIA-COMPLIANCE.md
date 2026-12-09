# CyberRakshak — India Compliance & Data Handling

> **Independence Notice:** CyberRakshak is an independent awareness platform. We are not affiliated with, endorsed by, or a substitute for any government agency, including but not limited to MeitY, CERT-In, or any state police cyber cell.

---

## Data Handling Principles

### What We Collect

| Data | Purpose | Retention |
|------|---------|-----------|
| Email address | Account identification, password reset | Until account deletion + 30 days |
| Username | Public display name | Until account deletion + 30 days |
| Password hash (Argon2id) | Authentication | Until account deletion |
| State/UT (optional, coarse) | Regional insights | User-controlled |
| Age band (optional) | Demographic understanding | User-controlled |
| User type (optional) | Content personalization | User-controlled |
| IP address hash (not raw IP) | Rate limiting, fraud prevention | 90 days |
| Audit log entries | Security, moderation | 1 year |
| Consent timestamp and notice version | Record of signup privacy consent | Account lifetime; retained in anonymized form after deletion |

### What We Do NOT Collect

- Precise GPS coordinates or fine-grained location
- Device identifiers beyond what the browser sends
- Financial account details (UPI IDs, bank account numbers, etc.)
- Government IDs (Aadhaar, PAN, Voter ID)
- Third-party social profile data without explicit consent

---

## Community Content PII Protection

Community "I Took Action" posts are user-generated. To prevent the platform from becoming a vector for fraud (e.g., publishing scammer phone numbers that get misused), the following are **blocked server-side** before any post is stored or displayed:

### Blocked Patterns

| Category | Examples Blocked |
|----------|-----------------|
| Indian mobile numbers | 10-digit numbers starting 6–9; with/without +91/91/0; spaced, dotted, or hyphenated |
| Email addresses | Standard format; "at" / "[at]" / "dot" obfuscations |
| URLs | http/https links, bare domains, shorteners (bit.ly, t.me, etc.) |
| UPI IDs | handle@bankname patterns |
| Aadhaar-like numbers | 12-digit numeric strings |
| PAN numbers | AAAAA9999A pattern |
| Card numbers | 13–19 digit numeric sequences |
| IFSC codes | Standard format |
| WhatsApp/Telegram invites | t.me/join links and handles |

### Normalization Before Filtering

To prevent obfuscation bypasses, content is normalized before filtering:
- Unicode NFKC normalization
- Devanagari and other Indic numerals converted to ASCII (०→0, etc.)
- Zero-width characters stripped
- Spacing collapsed
- Common leet-speak substitutions reversed (@ → a, 0 → o, etc.)
- "dot" / "डॉट" substitutions resolved

This blocking is enforced **server-side**. Client-side checks are cosmetic only.

---

## Helplines Policy

CyberRakshak only displays **verified, official government helpline numbers**:

- **1930** — National Cyber Crime Helpline (MHA)
- **cybercrime.gov.in** — Official portal
- **100** — Police
- **1091** — Women Helpline

We do not list unofficial "cyber helplines" or third-party services. We do not accept payment for listing any number. If a listed number becomes inactive, it will be removed.

---

## No Fabricated Data Policy

CyberRakshak does not fabricate:
- Statistics or impact numbers (e.g., "₹10 crore saved")
- Testimonials
- Certifications or awards
- Government affiliations
- API responses or user counts

Any aggregate statistic displayed (e.g., total community posts) is sourced directly from the `PlatformStats` database table, which records only real events. Estimates, if ever shown, will be labeled as estimates with the documented calculation formula.

---

## Indian cyber and data protection laws (operator reference)

The user-facing, bilingual guide is available at `/{locale}/laws`. It summarizes the Information Technology Act, 2000 and the Digital Personal Data Protection Act, 2023 in plain language and links to official sources. This document and the in-app guide are educational summaries, not legal advice or a statement that the product complies with any law.

The DPDP Act and Digital Personal Data Protection Rules, 2025 were notified with phased commencement. The published commencement notifications set different start dates for different provisions; core duties and rights are scheduled to commence 18 months after publication of the November 13, 2025 Gazette (May 13, 2027), with some provisions taking effect earlier. Re-check the latest Act notification, Rules, corrigenda, and subsequent Gazette orders before making product or compliance decisions. Source links:

- [DPDP Act, 2023 (MeitY)](https://www.meity.gov.in/static/uploads/2024/02/Digital-Personal-Data-Protection-Act-2023.pdf)
- [DPDP Rules, 2025 and commencement documents (MeitY)](https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa?pageTitle=Digital-Personal-Data-Protection-Rules-2025%3B)
- [IT Act, 2000 (India Code)](https://www.indiacode.nic.in/indiacode/handle/123456789/21433?view_type=browse)

Do not describe CyberRakshak as a legally compliant data fiduciary, IT Rules-compliant intermediary, or CERT-In-compliant entity without a qualified legal assessment and verified operational controls. Applicability depends on facts and platform operations.

### User Controls and Retention

Users can export account/profile data, posts, actions, reactions, and recent activity from Settings. Account deletion revokes sessions, removes profile/content/activity, and anonymizes the account; limited security/audit records may be retained according to the retention policy. An external scheduled job must run `npm run maintenance:retention` at least daily to purge anonymized deleted accounts after 30 days and old audit/activity records after one year. This job is not scheduled by the application itself. A public privacy contact channel is not configured; this remains a launch-readiness item.

### Hosting Region

`DATA_REGION` documents the operator's intended deployment region (for example `ap-south-1`). It does not move or enforce data residency. Select an India region in the database and application hosting providers and verify backups, logs, and email-provider processing locations separately.

> Before public launch, obtain qualified Indian legal review of the privacy notice, consent and grievance flows, data retention, incident response, the platform's classification and any applicable intermediary or CERT-In requirements. Product documentation is not a compliance certification.

---

## Moderation

Community posts go through `PENDING_REVIEW` status before being publicly visible. Moderation checks:

1. PII/contact detection (automated, server-side)
2. Human moderator review for tone, accuracy, and appropriateness
3. Posts can be `LIMITED` (visible only to author) or `REMOVED` with a `moderatorNote`

Moderators may not edit post content — only change status and add a note.

---

## Incident Response

If a security incident is detected (e.g., data breach, unauthorized access), the operator must investigate, preserve relevant records, contain the incident, and follow applicable CERT-In directions and legal notification timelines. The app does not currently include an incident-response workflow or automated user notifications; the operator must maintain and test one before launch.

---

## Contact

For data access or deletion, use Settings in the authenticated app. A public privacy contact channel has not been configured yet and must be added before launch.
