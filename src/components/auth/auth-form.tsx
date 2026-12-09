'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { LoadingChakra } from '@/components/shared/loading-chakra'

type Mode = 'login' | 'register' | 'forgot' | 'reset' | 'verify'

const copy = {
  en: {
    login: 'Welcome back', register: 'Create your account', forgot: 'Reset your password', reset: 'Choose a new password', verify: 'Verify your email',
    email: 'Email address', username: 'Username', password: 'Password', confirmPassword: 'Confirm password', submit: 'Continue', working: 'Please wait…',
    showPassword: 'Show password', hidePassword: 'Hide password', passwordHint: 'Use at least 12 characters, including uppercase and lowercase letters, a number, and a symbol. No spaces.',
    passwordLength: '12 or more characters', passwordUpper: 'An uppercase letter', passwordLower: 'A lowercase letter', passwordNumber: 'A number', passwordSymbol: 'A symbol', passwordSpaces: 'No spaces',
    passwordMismatch: 'These passwords do not match.', passwordInvalid: 'Please meet the password requirements below.', usernameInvalid: 'Use 3–30 letters, numbers, underscores, or hyphens. Start and end with a letter or number.',
    requestError: 'We could not complete that request. Please try again.', registrationAccepted: 'If an account could be created, check your inbox for a verification link. If you already have an account, sign in instead.',
    loginError: 'We could not sign you in. Check your email and password.',
    rateLimitError: 'Too many sign-up attempts. Please wait a little while and try again.', requestVerifiedError: 'This request could not be verified. Refresh the page and try again.', serviceError: 'Sign-up is temporarily unavailable. Please try again shortly.',
    google: 'Continue with Google', googleUnavailable: 'Google sign-in unavailable', googleHelp: 'Use the same Google email as your existing CyberRakshak account. New here? Create an account first.', googleSetup: 'Google sign-in is currently unavailable. You can use your email and password instead.',
    googleError: 'Google sign-in could not be completed. Sign up with this email first, then try again.',
    forgotSent: 'If an account exists and email delivery is configured, reset instructions will arrive shortly. Local development does not deliver email; check the server log for the mock link.',
    resetDone: 'Password updated. Please sign in.', verified: 'Your email is verified. You can now sign in.', resendSent: 'If an unverified account exists and email delivery is configured, a link will arrive shortly. Local development does not deliver email; check the server log for the mock link.',
    verifyPrompt: 'Use the verification link from your email to verify this account.', resetMissing: 'This page needs a password reset link. Request a new one to continue.',
    loginLink: 'Already have an account? Sign in', registerLink: 'New here? Create an account', forgotLink: 'Forgot password?',
    verifySent: 'Enter the email address you registered with to resend the link. If it was mistyped, return to sign-up and use the correct address.', resend: 'Resend verification email', verifyLinkReady: 'Your local verification link is ready.', openVerifyLink: 'Open verification link', verifyAction: 'Verify email',
    verifyFix: 'Resend verification email',
    consent: 'I have read and accept the privacy notice and community terms.',
  },
  hi: {
    login: 'वापसी पर स्वागत है', register: 'अपना अकाउंट बनाएं', forgot: 'पासवर्ड रीसेट करें', reset: 'नया पासवर्ड चुनें', verify: 'ईमेल सत्यापित करें',
    email: 'ईमेल पता', username: 'यूज़रनेम', password: 'पासवर्ड', confirmPassword: 'पासवर्ड की पुष्टि करें', submit: 'जारी रखें', working: 'कृपया प्रतीक्षा करें…',
    showPassword: 'पासवर्ड दिखाएँ', hidePassword: 'पासवर्ड छिपाएँ', passwordHint: 'कम से कम 12 अक्षर रखें। बड़े और छोटे अक्षर, एक संख्या और एक चिन्ह जोड़ें। स्पेस न रखें।',
    passwordLength: 'कम से कम 12 अक्षर', passwordUpper: 'एक बड़ा अक्षर', passwordLower: 'एक छोटा अक्षर', passwordNumber: 'एक संख्या', passwordSymbol: 'एक चिन्ह', passwordSpaces: 'स्पेस नहीं',
    passwordMismatch: 'दोनों पासवर्ड मेल नहीं खाते।', passwordInvalid: 'नीचे दी गई पासवर्ड शर्तें पूरी करें।', usernameInvalid: '3–30 अक्षर, संख्या, अंडरस्कोर या हाइफ़न इस्तेमाल करें। शुरुआत और अंत अक्षर या संख्या से करें।',
    requestError: 'अनुरोध पूरा नहीं हो सका। कृपया फिर कोशिश करें।', registrationAccepted: 'यदि अकाउंट बनाया जा सकता है, तो सत्यापन लिंक के लिए ईमेल देखें। अकाउंट पहले से है तो साइन इन करें।',
    loginError: 'साइन इन नहीं हो सका। कृपया ईमेल और पासवर्ड जाँचें।',
    rateLimitError: 'साइन-अप के बहुत प्रयास हुए हैं। थोड़ी देर बाद फिर कोशिश करें।', requestVerifiedError: 'इस अनुरोध की पुष्टि नहीं हो सकी। पेज रीफ़्रेश करके फिर कोशिश करें।', serviceError: 'अभी साइन-अप उपलब्ध नहीं है। कृपया थोड़ी देर बाद कोशिश करें।',
    google: 'Google से जारी रखें', googleUnavailable: 'Google साइन-इन उपलब्ध नहीं', googleHelp: 'अपने मौजूदा CyberRakshak अकाउंट वाला Google ईमेल इस्तेमाल करें। नए हैं? पहले अकाउंट बनाएँ।', googleSetup: 'Google साइन-इन अभी उपलब्ध नहीं है। आप ईमेल और पासवर्ड से साइन इन कर सकते हैं।',
    googleError: 'Google से साइन इन नहीं हो सका। पहले इस ईमेल से अकाउंट बनाएँ, फिर कोशिश करें।',
    forgotSent: 'यदि अकाउंट मौजूद है और ईमेल सेवा सेट है, तो रीसेट निर्देश जल्द आएँगे। स्थानीय विकास में ईमेल नहीं भेजा जाता; नकली लिंक सर्वर लॉग में देखें।',
    resetDone: 'पासवर्ड बदल गया। अब साइन इन करें।', verified: 'आपका ईमेल सत्यापित है। अब साइन इन कर सकते हैं।', resendSent: 'यदि असत्यापित अकाउंट मौजूद है और ईमेल सेवा सेट है, तो लिंक जल्द आएगा। स्थानीय विकास में ईमेल नहीं भेजा जाता; नकली लिंक सर्वर लॉग में देखें।',
    verifyPrompt: 'इस अकाउंट को सत्यापित करने के लिए ईमेल में मिला लिंक खोलें।', resetMissing: 'इस पेज के लिए पासवर्ड रीसेट लिंक चाहिए। आगे बढ़ने के लिए नया लिंक माँगें।',
    loginLink: 'पहले से अकाउंट है? साइन इन करें', registerLink: 'नए हैं? अकाउंट बनाएं', forgotLink: 'पासवर्ड भूल गए?',
    verifySent: 'लिंक दोबारा भेजने के लिए पंजीकरण वाला ईमेल दर्ज करें। पता गलत था तो साइन-अप पर लौटकर सही ईमेल इस्तेमाल करें।', resend: 'सत्यापन ईमेल दोबारा भेजें', verifyLinkReady: 'आपका स्थानीय सत्यापन लिंक तैयार है।', openVerifyLink: 'सत्यापन लिंक खोलें', verifyAction: 'ईमेल सत्यापित करें',
    verifyFix: 'सत्यापन ईमेल दोबारा भेजें',
    consent: 'मैंने गोपनीयता सूचना और समुदाय की शर्तें पढ़कर स्वीकार की हैं।',
  },
} as const

export function AuthForm({ mode, locale, token, callbackUrl, googleEnabled = false, initialError, initialNotice }: { mode: Mode; locale: 'en' | 'hi'; token?: string; callbackUrl?: string; googleEnabled?: boolean; initialError?: string; initialNotice?: string }) {
  const t = copy[locale]
  const router = useRouter()
  const [message, setMessage] = useState('')
  const [verificationUrl, setVerificationUrl] = useState('')
  const [error, setError] = useState(initialError ?? '')
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<'email' | 'username' | 'password' | 'confirmPassword', string>>>({})
  const [notice] = useState(initialNotice ?? '')
  const [busy, setBusy] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [confirmError, setConfirmError] = useState('')

  const passwordRules = [
    { label: t.passwordLength, valid: password.length >= 12 },
    { label: t.passwordUpper, valid: /[A-Z]/.test(password) },
    { label: t.passwordLower, valid: /[a-z]/.test(password) },
    { label: t.passwordNumber, valid: /[0-9]/.test(password) },
    { label: t.passwordSymbol, valid: /[^A-Za-z0-9]/.test(password) },
    { label: t.passwordSpaces, valid: password.length > 0 && !/\s/.test(password) },
  ]
  const needsStrongPassword = mode === 'register' || mode === 'reset'
  const passwordIsValid = passwordRules.every((rule) => rule.valid)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (needsStrongPassword && !passwordIsValid) {
      setPasswordError(t.passwordInvalid)
      return
    }
    if (needsStrongPassword && password !== confirmPassword) {
      setConfirmError(t.passwordMismatch)
      return
    }
    setBusy(true)
    setError('')
    setFieldErrors({})
    setMessage('')
    setVerificationUrl('')
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email') ?? '')
    const submittedPassword = String(data.get('password') ?? '')

    let responseStatus: number | undefined
    let safeResponseError = ''
    try {
      if (mode === 'login') {
        const destination = callbackUrl ?? `/${locale}/profile`
        const result = await signIn('credentials', { email, password: submittedPassword, redirect: false, redirectTo: destination })
        if (!result?.ok || result.error) throw new Error(t.loginError)
        router.replace(destination)
        router.refresh()
        return
      }

      const endpoint = {
        register: '/api/auth/register', forgot: '/api/auth/forgot-password',
        reset: '/api/auth/reset-password', verify: token ? '/api/auth/verify-email' : '/api/auth/resend-verification',
      }[mode as Exclude<Mode, 'login'>]
      const body = mode === 'register'
        ? { username: data.get('username'), email, password, confirmPassword, consent: data.get('consent') === 'on' }
        : mode === 'forgot'
          ? { email }
          : mode === 'reset'
            ? { token, password, confirmPassword }
            : mode === 'verify' && token
              ? { token }
              : { email }
      const response = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      })
      responseStatus = response.status
      const result = await response.json()
      if (typeof result?.error === 'string') safeResponseError = result.error
      if (!response.ok) throw new Error(result.error ?? 'Unable to complete this request.')
      if (mode === 'register') {
        const delivery = ['sent', 'mock', 'unavailable'].includes(result.delivery) ? result.delivery : 'accepted'
        const destination = `/${locale}/profile`
        const session = await signIn('credentials', { email, password, redirect: false, redirectTo: destination }).catch(() => null)
        if (session?.ok && !session.error) {
          router.replace(destination)
          router.refresh()
          return
        }
        router.replace(`/${locale}/login?registered=${delivery}`)
        router.refresh()
        return
      }
      if (mode === 'verify' && !token && typeof result.verificationUrl === 'string') {
        setVerificationUrl(result.verificationUrl)
        setMessage(t.verifyLinkReady)
        return
      }
      const successMessage = mode === 'forgot'
        ? t.forgotSent
        : mode === 'reset'
          ? t.resetDone
          : mode === 'verify' && token
            ? t.verified
            : t.resendSent
      setMessage(successMessage)
    } catch (cause) {
      const message = cause instanceof Error ? cause.message.toLowerCase() : ''
      if (mode === 'login') setError(t.loginError)
      else if (message.includes('email')) setFieldErrors({ email: locale === 'hi' ? 'कृपया मान्य ईमेल पता दर्ज करें।' : 'Enter a valid email address.' })
      else if (message.includes('username')) setFieldErrors({ username: t.usernameInvalid })
      else if (message.includes('password')) setFieldErrors({ password: t.passwordInvalid })
      else if (responseStatus === 429) setError(t.rateLimitError)
      else if (responseStatus === 403) setError(t.requestVerifiedError)
      else if (responseStatus && responseStatus >= 500) setError(t.serviceError)
      else if (responseStatus === 400 && safeResponseError) setError(safeResponseError)
      else setError(t.requestError)
    } finally {
      setBusy(false)
    }
  }

  async function continueWithGoogle() {
    setBusy(true)
    setError('')
    const destination = callbackUrl ?? `/${locale}/profile`
    try {
      await signIn('google', { redirectTo: destination })
    } catch {
      setError(t.googleError)
      setBusy(false)
    }
  }

  const title = t[mode]
  return (
    <main className="auth-page relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-5 sm:px-6 sm:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_10%,rgba(255,104,33,.16),transparent_38%),radial-gradient(ellipse_at_90%_90%,rgba(7,96,51,.12),transparent_38%)]" />
      <div className="auth-glass relative grid w-full max-w-5xl overflow-hidden rounded-[28px] lg:grid-cols-[.9fr_1.1fr]">
        <aside className="auth-glass-aside hidden flex-col justify-between border-r border-white/10 p-10 lg:flex xl:p-12">
          <div>
            <Link href={`/${locale}`} className="inline-flex items-center gap-3 text-lg font-bold tracking-tight text-white">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-[#FF6821]/15 text-[#FF6821] ring-1 ring-[#FF6821]/30" aria-hidden="true"><ShieldMark /></span>
              CyberRakshak
            </Link>
            <p className="mt-16 text-xs font-bold uppercase tracking-[.24em] text-[#FF6821]">{locale === 'hi' ? 'सबके लिए डिजिटल सुरक्षा' : 'Digital safety for everyone'}</p>
            <h2 className="mt-4 max-w-sm text-4xl font-bold leading-tight text-white">{locale === 'hi' ? 'सुरक्षित डिजिटल भारत के लिए साथ आएँ।' : 'A safer digital India starts with us.'}</h2>
            <p className="mt-5 max-w-sm text-sm leading-7 text-slate-300">{locale === 'hi' ? 'साइबर अपराध की जानकारी पाएँ, उपयोगी कदम साझा करें और अपने समुदाय को सुरक्षित रहने में मदद करें।' : 'Learn about cybercrime, share practical actions, and help your community stay safer.'}</p>
          </div>
          <p className="text-xs leading-6 text-slate-500">{locale === 'hi' ? 'हम OTP, भुगतान जानकारी या संवेदनशील पहचान संख्या कभी नहीं माँगते।' : 'We never ask for OTPs, payment details, or sensitive identity numbers.'}</p>
        </aside>

        <section className="relative p-5 sm:p-9 lg:p-10 xl:p-12">
          <Link href={`/${locale}`} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-400 transition hover:text-white lg:hidden"><ShieldMark /> CyberRakshak</Link>
          <div className="mt-7 flex items-center gap-3 lg:mt-0">
            <span className="flex size-10 items-center justify-center rounded-xl bg-[#FF6821]/10 text-[#FF6821] ring-1 ring-[#FF6821]/25" aria-hidden="true"><ShieldMark /></span>
            <p className="text-xs font-bold uppercase tracking-[.2em] text-[#FF6821]">{locale === 'hi' ? 'सुरक्षित समुदाय' : 'A safer community'}</p>
          </div>
          <h1 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-4xl">{title}</h1>
          {mode === 'register' && <p className="mt-2 text-sm leading-6 text-slate-400">{locale === 'hi' ? 'अपना अकाउंट बनाएँ और सुरक्षा से जुड़े अनुभव साझा करें।' : 'Create an account to share and learn practical safety actions.'}</p>}
          {notice && <div role="status" className="mt-5 rounded-xl border border-emerald-300/20 bg-emerald-300/[.07] p-4 text-sm leading-6 text-emerald-100"><p className="flex gap-3"><span aria-hidden="true">✓</span><span>{notice}</span></p>{mode === 'login' && <Link className="mt-2 ml-7 inline-block font-semibold underline underline-offset-2" href={`/${locale}/verify-email`}>{t.verifyFix}</Link>}</div>}
          {mode === 'verify' && <p className="mt-2 text-sm text-slate-400">{token ? t.verifyPrompt : t.verifySent}</p>}
          {mode === 'reset' && !token && <p role="alert" className="mt-4 rounded-xl border border-amber-300/20 bg-amber-300/[.06] p-4 text-sm leading-6 text-amber-100">{t.resetMissing} <Link className="underline underline-offset-2" href={`/${locale}/forgot-password`}>{t.forgotLink}</Link></p>}

          {!message && !(mode === 'reset' && !token) && <form className="mt-7 space-y-4" onSubmit={submit}>
            {mode === 'register' && <Field name="username" label={t.username} autoComplete="username" minLength={3} maxLength={30} required error={fieldErrors.username} onValueChange={() => setFieldErrors((current) => ({ ...current, username: undefined }))} />}
            {(mode === 'login' || mode === 'register' || mode === 'forgot' || (mode === 'verify' && !token)) && <Field name="email" label={t.email} type="email" autoComplete="email" maxLength={255} required error={fieldErrors.email} onValueChange={() => setFieldErrors((current) => ({ ...current, email: undefined }))} />}
            {(mode === 'login' || needsStrongPassword) && <>
              <Field name="password" label={t.password} type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'login' ? 1 : 12} maxLength={128} required value={password} onChange={(value) => { setPassword(value); setPasswordError(''); setFieldErrors((current) => ({ ...current, password: undefined })) }} toggleLabel={showPassword ? t.hidePassword : t.showPassword} onToggle={() => setShowPassword((value) => !value)} describedBy={needsStrongPassword ? `password-guidance${passwordError ? ' password-guidance-error' : ''}` : undefined} error={fieldErrors.password} />
              {needsStrongPassword && <div id="password-guidance" className="-mt-1 rounded-xl border border-white/[.07] bg-white/[.025] p-3.5">
                <p className="text-xs leading-5 text-slate-400">{t.passwordHint}</p>
                <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2" aria-live="polite">{passwordRules.map((rule) => <li key={rule.label} className={`flex items-center gap-2 text-xs ${rule.valid ? 'text-emerald-300' : 'text-slate-500'}`}><span className="flex size-4 items-center justify-center rounded-full border border-current text-[10px]" aria-hidden="true">{rule.valid ? '✓' : '·'}</span>{rule.label}</li>)}</ul>
                {passwordError && <p id="password-guidance-error" role="alert" className="auth-field-error mt-3 text-xs font-medium">{passwordError}</p>}
              </div>}
              {needsStrongPassword && <div>
                <Field name="confirmPassword" label={t.confirmPassword} type={showConfirmPassword ? 'text' : 'password'} autoComplete="new-password" maxLength={128} required value={confirmPassword} onChange={(value) => { setConfirmPassword(value); setConfirmError(''); setFieldErrors((current) => ({ ...current, confirmPassword: undefined })) }} toggleLabel={showConfirmPassword ? t.hidePassword : t.showPassword} onToggle={() => setShowConfirmPassword((value) => !value)} error={fieldErrors.confirmPassword ?? (confirmError || (confirmPassword.length > 0 && confirmPassword !== password ? t.passwordMismatch : undefined))} />
                {confirmPassword.length > 0 && confirmPassword === password && <p className="mt-2 text-xs font-medium text-emerald-300">✓ {locale === 'hi' ? 'पासवर्ड मेल खाते हैं' : 'Passwords match'}</p>}
              </div>}
            </>}
            {mode === 'register' && <label className="flex items-start gap-3 rounded-xl border border-white/[.07] bg-white/[.025] p-3.5 text-sm leading-6 text-slate-300"><input name="consent" type="checkbox" required className="mt-1 size-4 shrink-0 accent-[#FF6821]" /><span>{t.consent} <Link className="text-[#FF6821] underline underline-offset-2" href={`/${locale}/privacy`}>{locale === 'hi' ? 'गोपनीयता सूचना' : 'Privacy notice'}</Link> · <Link className="text-[#FF6821] underline underline-offset-2" href={`/${locale}/terms`}>{locale === 'hi' ? 'समुदाय की शर्तें' : 'Community terms'}</Link></span></label>}
            {mode === 'login' && <div className="-mt-1 text-right"><Link className="text-sm font-medium text-[#FF6821] hover:text-white" href={`/${locale}/forgot-password`}>{t.forgotLink}</Link></div>}
            {error && <div role="alert" className="auth-error-box rounded-xl border border-rose-300/30 bg-rose-300/[.08] p-3.5 text-sm leading-5"><p className="flex gap-2"><span aria-hidden="true">!</span><span>{error}</span></p>{mode === 'login' && <Link className="mt-2 ml-5 inline-block font-semibold underline underline-offset-2" href={`/${locale}/verify-email`}>{t.verifyFix}</Link>}</div>}
            <button disabled={busy} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#FF6821] px-4 py-3 font-bold text-[#07038D] shadow-lg shadow-[#FF6821]/10 transition hover:bg-[#FF6821] focus:outline-none focus:ring-2 focus:ring-[#FF6821] focus:ring-offset-2 focus:ring-offset-[#07038D] disabled:cursor-wait disabled:opacity-60" type="submit">
              {busy && <LoadingChakra size={19} label={t.working} />}{busy ? t.working : mode === 'verify' && !token ? t.resend : mode === 'verify' ? t.verifyAction : t.submit}
            </button>
          </form>}
          {mode === 'login' && <div className="mt-5">
            <div className="relative mb-5 flex items-center"><span className="h-px flex-1 bg-white/10" /><span className="px-3 text-xs text-slate-500">{locale === 'hi' ? 'या' : 'or'}</span><span className="h-px flex-1 bg-white/10" /></div>
            <button type="button" disabled={busy || !googleEnabled} aria-describedby="google-signin-help" onClick={() => void continueWithGoogle()} className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-white/15 bg-white/[.035] px-4 py-3 font-semibold text-white transition hover:border-white/30 hover:bg-white/[.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6821]/80 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent disabled:cursor-not-allowed disabled:opacity-60">
              {busy ? <LoadingChakra size={19} label={t.working} /> : googleEnabled ? <span aria-hidden="true" className="rounded-full bg-white px-1.5 py-0.5 font-bold text-[#07038D]">G</span> : null}{busy ? t.working : googleEnabled ? t.google : t.googleUnavailable}
            </button>
            <p id="google-signin-help" role={googleEnabled ? undefined : 'note'} className="mt-3 text-xs leading-5 text-slate-500">{googleEnabled ? t.googleHelp : t.googleSetup}</p>
          </div>}
          {message && <div role="status" className="mt-5 rounded-xl border border-emerald-300/20 bg-emerald-300/[.07] p-4 text-sm leading-6 text-emerald-100"><p className="flex gap-3"><span aria-hidden="true">✓</span><span>{message}</span></p>{verificationUrl && <Link className="mt-2 ml-7 inline-block font-semibold underline underline-offset-2" href={verificationUrl}>{t.openVerifyLink}</Link>}</div>}

          <nav className="mt-6 border-t border-white/[.08] pt-5 text-sm text-slate-400">
            {mode === 'login' && <p>{locale === 'hi' ? 'नए हैं?' : 'New to CyberRakshak?'} <Link className="ml-1 font-semibold text-[#FF6821] hover:text-white" href={`/${locale}/register`}>{locale === 'hi' ? 'अकाउंट बनाएँ' : 'Create an account'}</Link></p>}
            {mode === 'verify' && !token && <p>{locale === 'hi' ? 'ईमेल गलत है?' : 'Email entered incorrectly?'} <Link className="ml-1 font-semibold text-[#FF6821] hover:text-white" href={`/${locale}/register`}>{t.registerLink}</Link></p>}
            {mode !== 'login' && mode !== 'verify' && <Link className="font-medium text-[#FF6821] hover:text-white" href={`/${locale}/login`}>{t.loginLink}</Link>}
            {mode === 'reset' && !token && <Link className="ml-3 underline underline-offset-2 hover:text-white" href={`/${locale}/forgot-password`}>{t.forgotLink}</Link>}
            {(mode === 'verify' || mode === 'reset') && <Link className="font-medium text-[#FF6821] hover:text-white" href={`/${locale}/login`}>{t.loginLink}</Link>}
          </nav>
          <p className="mt-6 text-xs leading-5 text-slate-500 lg:hidden">{locale === 'hi' ? 'हम OTP, भुगतान जानकारी या संवेदनशील पहचान संख्या कभी नहीं माँगते।' : 'We never ask for OTPs, payment details, or sensitive identity numbers.'}</p>
        </section>
      </div>
    </main>
  )
}

function Field({ name, label, type = 'text', ...props }: {
  name: string; label: string; type?: string; autoComplete?: string; minLength?: number; maxLength?: number; required?: boolean
  value?: string; onChange?: (value: string) => void; onValueChange?: (value: string) => void
  toggleLabel?: string; onToggle?: () => void; error?: string; describedBy?: string
}) {
  return <div className="block text-sm font-medium text-slate-200">
    <label htmlFor={name}>{label}</label>
    <span className="relative mt-2 block">
      <input id={name} name={name} type={type} autoComplete={props.autoComplete} minLength={props.minLength} maxLength={props.maxLength} required={props.required} value={props.value} onChange={(event) => { props.onChange?.(event.target.value); props.onValueChange?.(event.target.value) }} aria-invalid={Boolean(props.error)} aria-describedby={props.error ? `${name}-error` : props.describedBy}
        className={`auth-input min-h-12 w-full rounded-xl border px-3.5 py-3 placeholder:text-slate-500 focus-visible:outline-none ${props.error ? 'border-rose-400' : ''} ${props.toggleLabel ? 'pr-14' : ''}`} />
      {props.toggleLabel && props.onToggle && <button type="button" onClick={props.onToggle} aria-label={props.toggleLabel} aria-pressed={type === 'text'} title={props.toggleLabel} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-slate-400 transition hover:text-[#FF6821] focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#FF6821]">
        {type === 'password' ? <EyeIcon /> : <EyeOffIcon />}
      </button>}
    </span>
    {props.error && <p id={`${name}-error`} role="alert" className="auth-field-error mt-1.5 text-xs font-semibold">{props.error}</p>}
  </div>
}

function ShieldMark() {
  return <svg viewBox="0 0 24 24" className="size-5" fill="none" aria-hidden="true"><path d="M12 2.5 20 5.6v5.9c0 5.1-3.4 8.5-8 10-4.6-1.5-8-4.9-8-10V5.6l8-3.1Z" stroke="currentColor" strokeWidth="1.7" /><path d="m8.4 12 2.3 2.3 4.9-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

function EyeIcon() {
  return <svg viewBox="0 0 24 24" className="size-5" fill="none" aria-hidden="true"><path d="M2.5 12s3.3-6 9.5-6 9.5 6 9.5 6-3.3 6-9.5 6-9.5-6-9.5-6Z" stroke="currentColor" strokeWidth="1.7" /><circle cx="12" cy="12" r="2.8" stroke="currentColor" strokeWidth="1.7" /></svg>
}

function EyeOffIcon() {
  return <svg viewBox="0 0 24 24" className="size-5" fill="none" aria-hidden="true"><path d="m3 3 18 18M10.6 6.2A9.5 9.5 0 0 1 12 6c6.2 0 9.5 6 9.5 6a16 16 0 0 1-3 3.6M6.2 6.8C3.8 8.4 2.5 12 2.5 12s3.3 6 9.5 6c1 0 1.9-.2 2.7-.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
}
