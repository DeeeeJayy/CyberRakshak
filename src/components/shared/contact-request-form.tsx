'use client'

import { useState, type FormEvent } from 'react'

export function ContactRequestForm({ locale }: { locale: 'en' | 'hi' }) {
  const hi = locale === 'hi'
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/contact', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: data.get('name'), email: data.get('email'), phone: data.get('phone'), topic: data.get('topic'), message: data.get('message') }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      setSent(true)
      form.reset()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : (hi ? 'अनुरोध नहीं भेजा जा सका। कृपया फिर कोशिश करें।' : 'Could not send your request. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  const fieldClass = 'mt-1.5 min-h-11 w-full rounded-lg border border-white/15 bg-[#07038D]/70 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6821]'
  return <section className="glass mt-8 rounded-2xl border border-[#FF6821]/20 p-5 sm:p-7" aria-labelledby="contact-request-title">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div><h2 id="contact-request-title" className="text-xl font-semibold text-white">{hi ? 'हमसे संपर्क करें' : 'Contact us'}</h2><p className="mt-1 max-w-2xl text-sm leading-6 text-slate-400">{hi ? 'साइबरRakshak टीम को अपनी समस्या बताएँ। हमारी सहायता टीम आपके दिए गए ईमेल पर संपर्क करेगी।' : 'Tell the CyberRakshak team what you need help with. Our support team will follow up using the email you provide.'}</p></div>
      <button type="button" onClick={() => { setOpen((value) => !value); setSent(false); setError('') }} aria-expanded={open} className="min-h-11 rounded-lg bg-[#FF6821] px-4 py-2.5 text-sm font-semibold text-[#07038D] transition hover:bg-[#ff8145]">{open ? (hi ? 'फ़ॉर्म बंद करें' : 'Close form') : (hi ? 'संपर्क फ़ॉर्म खोलें' : 'Contact us')}</button>
    </div>
    {open && <div className="mt-5 border-t border-white/10 pt-5">
      <p className="text-xs leading-5 text-slate-400">{hi ? 'तत्काल वित्तीय धोखाधड़ी के लिए बैंक को कॉल करें और 1930 पर तुरंत रिपोर्ट करें। यहाँ OTP, पासवर्ड, UPI PIN या कार्ड विवरण न भेजें।' : 'For urgent financial cyber fraud, contact your bank and report it promptly to 1930. Do not include OTPs, passwords, UPI PINs, or card details here.'}</p>
      {sent ? <p role="status" className="mt-4 rounded-xl border border-emerald-300/20 bg-emerald-300/[.07] p-4 text-sm text-emerald-100">{hi ? 'आपका संदेश सहायता टीम को भेज दिया गया है। वे आपके दिए गए ईमेल पर संपर्क करेंगे।' : 'Your message is with the help team. They will contact you at the email address you provided.'}</p> : <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={submit}>
        <label className="text-sm font-medium text-slate-200">{hi ? 'आपका नाम' : 'Your name'}<input name="name" autoComplete="name" required minLength={2} maxLength={100} className={fieldClass} /></label>
        <label className="text-sm font-medium text-slate-200">{hi ? 'ईमेल पता' : 'Email address'}<input name="email" type="email" autoComplete="email" required maxLength={255} className={fieldClass} /></label>
        <label className="text-sm font-medium text-slate-200">{hi ? 'फ़ोन (वैकल्पिक)' : 'Phone (optional)'}<input name="phone" type="tel" autoComplete="tel" maxLength={30} className={fieldClass} /></label>
        <label className="text-sm font-medium text-slate-200">{hi ? 'मदद का विषय' : 'What do you need help with?'}<select name="topic" required defaultValue="" className={fieldClass}><option value="" disabled>{hi ? 'एक विषय चुनें' : 'Choose a topic'}</option><option>{hi ? 'संदिग्ध संदेश या कॉल' : 'Suspicious message or call'}</option><option>{hi ? 'अकाउंट या डिवाइस सुरक्षा' : 'Account or device security'}</option><option>{hi ? 'साइबर घटना सहायता' : 'Help with a cyber incident'}</option><option>{hi ? 'पोर्टल का उपयोग' : 'Using the portal'}</option><option>{hi ? 'अन्य' : 'Other'}</option></select></label>
        <label className="text-sm font-medium text-slate-200 sm:col-span-2">{hi ? 'हमें कैसे मदद करनी चाहिए?' : 'How can we help?'}<textarea name="message" required minLength={20} maxLength={3000} rows={5} className={fieldClass} /></label>
        {error && <p role="alert" className="sm:col-span-2 rounded-lg border border-red-300/20 bg-red-300/[.06] p-3 text-sm text-red-100">{error}</p>}
        <button type="submit" disabled={busy} className="min-h-11 rounded-lg bg-[#FF6821] px-5 py-3 text-sm font-semibold text-[#07038D] hover:bg-[#ff8145] disabled:opacity-60 sm:col-span-2">{busy ? (hi ? 'भेजा जा रहा है…' : 'Sending…') : (hi ? 'संदेश भेजें' : 'Send message')}</button>
        <p className="text-xs leading-5 text-slate-500 sm:col-span-2">{hi ? 'आपका विवरण सहायता टीम तक पहुँचाने के लिए संग्रहीत होगा।' : 'Your details will be stored so the help team can review your request and follow up.'}</p>
      </form>}
    </div>}
  </section>
}
