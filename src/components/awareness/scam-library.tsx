'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { BackLink } from '@/components/shared/back-link'
import { ScamCategoryValues } from '@/lib/validation/schemas/community'
import { categoryNames } from '@/lib/content/categories'

type Locale = 'en' | 'hi'
type Guide = { title: [string, string]; signs: [string, string]; response: [string, string]; keywords: string }
const REVIEWED_ON = '2026-11-05'

const guides: Record<(typeof ScamCategoryValues)[number], Guide> = {
  UPI_PAYMENT_FRAUD: { title: ['UPI and payment fraud', 'UPI और भुगतान धोखाधड़ी'], signs: ['A caller asks you to enter your UPI PIN to receive money, or pressures you to scan a QR code.', 'पैसे पाने के लिए UPI PIN डालने या QR कोड स्कैन करने का दबाव।'], response: ['A UPI PIN authorizes a payment. Stop, check the transaction in your own app, and contact your bank through its official channel.', 'UPI PIN भुगतान अधिकृत करता है। रुकें, अपने ऐप में लेनदेन जाँचें और बैंक के आधिकारिक माध्यम से संपर्क करें।'], keywords: 'pin qr payment collect transfer' },
  DIGITAL_ARREST: { title: ['Digital arrest threats', 'डिजिटल अरेस्ट की धमकी'], signs: ['Someone claims you are under investigation and demands secrecy, a video call, or an urgent transfer.', 'कोई जाँच का डर दिखाकर गोपनीयता, वीडियो कॉल या तुरंत पैसे भेजने की माँग करे।'], response: ['Do not transfer money or share identity or banking details. End the call and verify through an official government or police contact you find independently.', 'पैसे न भेजें और पहचान या बैंक की जानकारी न दें। कॉल समाप्त कर स्वतंत्र रूप से मिले आधिकारिक सरकारी या पुलिस संपर्क से जाँचें।'], keywords: 'police arrest video call investigation' },
  KYC_BANK_UPDATE: { title: ['KYC and bank update messages', 'KYC और बैंक अपडेट संदेश'], signs: ['A message threatens account closure and sends a link to update KYC or install an app.', 'संदेश अकाउंट बंद करने की धमकी देकर KYC लिंक या ऐप भेजे।'], response: ['Do not open the link or install an app from the message. Contact the bank using the number on your card or official app.', 'लिंक न खोलें और संदेश से ऐप इंस्टॉल न करें। कार्ड पर दिए नंबर या आधिकारिक ऐप से बैंक से संपर्क करें।'], keywords: 'bank kyc account update link' },
  OTP_FRAUD: { title: ['OTP and verification code theft', 'OTP और सत्यापन कोड की चोरी'], signs: ['Someone asks you to read out a one-time code, PIN, password, or screen-sharing code.', 'कोई OTP, PIN, पासवर्ड या स्क्रीन-शेयरिंग कोड बताने को कहे।'], response: ['Never share the code, including with someone claiming to be bank or support staff. If you shared one, contact the service provider immediately.', 'कोड किसी को न बताएं, चाहे वह बैंक या सहायता कर्मचारी होने का दावा करे। बता दिया हो तो सेवा प्रदाता से तुरंत संपर्क करें।'], keywords: 'otp pin code verification' },
  FAKE_JOB: { title: ['Fake job and work-from-home offers', 'नकली नौकरी और घर से काम के प्रस्ताव'], signs: ['A recruiter asks for a fee, deposit, or paid training before a verified offer, or requests sensitive documents over chat.', 'भर्ती करने वाला सत्यापित प्रस्ताव से पहले शुल्क, जमा राशि या दस्तावेज़ माँगे।'], response: ['Verify the employer using its independently found website and official contact. Do not pay to unlock a job or task.', 'कंपनी की आधिकारिक वेबसाइट और संपर्क से पुष्टि करें। नौकरी या काम पाने के लिए पैसे न दें।'], keywords: 'job work employment recruitment fee' },
  INVESTMENT_SCAM: { title: ['Investment and trading fraud', 'निवेश और ट्रेडिंग धोखाधड़ी'], signs: ['A group promises guaranteed returns, pressures you to act quickly, or asks for payment to a personal account.', 'समूह पक्के मुनाफ़े का वादा करे, जल्दी निवेश का दबाव डाले या निजी खाते में पैसे माँगे।'], response: ['Pause before investing. Independently check the intermediary and offer with the relevant regulator, and never rely on a group chat as proof.', 'निवेश से पहले रुकें। संबंधित नियामक से मध्यस्थ और प्रस्ताव की स्वतंत्र जाँच करें; चैट समूह को प्रमाण न मानें।'], keywords: 'investment trading guaranteed returns stock crypto' },
  LOAN_APP_HARASSMENT: { title: ['Unsafe loan apps and harassment', 'असुरक्षित लोन ऐप और उत्पीड़न'], signs: ['An unknown app demands broad phone access, hidden fees, or threatens to contact your family.', 'अनजान ऐप ज़रूरत से ज़्यादा फोन अनुमति, छिपे शुल्क या परिवार को धमकी दे।'], response: ['Do not grant unnecessary permissions. Keep messages and payment records, contact your bank if money moved, and report threats through official channels.', 'अनावश्यक अनुमति न दें। संदेश और भुगतान रिकॉर्ड रखें; पैसे गए हों तो बैंक और आधिकारिक रिपोर्टिंग माध्यम से संपर्क करें।'], keywords: 'loan app lending harassment permissions' },
  SEXTORTION: { title: ['Sextortion and intimate-image threats', 'सेक्सटॉर्शन और निजी तस्वीरों की धमकी'], signs: ['Someone threatens to publish intimate images unless you pay or send more material.', 'कोई निजी तस्वीरें फैलाने की धमकी देकर पैसे या और सामग्री माँगे।'], response: ['Do not send more material or money. Save evidence, block and report the account, and seek help from a trusted person and official cybercrime channels.', 'और सामग्री या पैसे न भेजें। सबूत सुरक्षित रखें, अकाउंट ब्लॉक और रिपोर्ट करें, तथा भरोसेमंद व्यक्ति और आधिकारिक साइबर अपराध माध्यम से मदद लें।'], keywords: 'blackmail intimate image sextortion threat' },
  SIM_SWAP: { title: ['SIM swap and number takeover', 'SIM स्वैप और नंबर पर कब्ज़ा'], signs: ['Your phone unexpectedly loses service while you receive account or password reset alerts.', 'फोन सेवा अचानक बंद हो और अकाउंट या पासवर्ड रीसेट अलर्ट आएँ।'], response: ['Contact your mobile operator through an official channel immediately. Secure email and bank accounts from a trusted device and review recent activity.', 'मोबाइल ऑपरेटर से आधिकारिक माध्यम से तुरंत संपर्क करें। भरोसेमंद डिवाइस से ईमेल और बैंक अकाउंट सुरक्षित करें और हाल की गतिविधि देखें।'], keywords: 'sim swap number port takeover network' },
  COURIER_PARCEL: { title: ['Courier and parcel delivery scams', 'कूरियर और पार्सल धोखाधड़ी'], signs: ['A caller claims a parcel is illegal or stuck and asks for payment, an OTP, or identity details.', 'कॉलर पार्सल में समस्या बताकर पैसे, OTP या पहचान की जानकारी माँगे।'], response: ['Do not follow payment links or install remote-access tools. Check the shipment through the courier’s official app or website using a tracking number you already have.', 'भुगतान लिंक न खोलें और रिमोट-एक्सेस टूल न इंस्टॉल करें। अपने पास मौजूद ट्रैकिंग नंबर से कूरियर की आधिकारिक साइट पर जाँचें।'], keywords: 'courier parcel customs delivery police' },
  FAKE_CUSTOMER_CARE: { title: ['Fake customer-care numbers', 'नकली कस्टमर-केयर नंबर'], signs: ['A number found in a comment, search result, or unsolicited message asks you to install an app or share a code.', 'कमेंट, खोज परिणाम या अनचाहे संदेश का नंबर ऐप इंस्टॉल या कोड साझा करने को कहे।'], response: ['Use the contact number inside the official app, on your card, or on the organization’s verified website. Never grant remote access to your device.', 'आधिकारिक ऐप, कार्ड या सत्यापित वेबसाइट पर दिए संपर्क का उपयोग करें। डिवाइस का रिमोट एक्सेस न दें।'], keywords: 'customer care support helpline bank number' },
  PHISHING_SMS_WHATSAPP: { title: ['Phishing messages and links', 'फ़िशिंग संदेश और लिंक'], signs: ['A message uses urgency, unexpected rewards, or account warnings to make you open a link or attachment.', 'संदेश जल्दबाज़ी, इनाम या अकाउंट चेतावनी देकर लिंक खुलवाए।'], response: ['Do not sign in from the message link. Open the official app or type a known website address yourself, then report and delete the message.', 'संदेश के लिंक से साइन इन न करें। आधिकारिक ऐप खोलें या वेबसाइट का पता स्वयं लिखें, फिर संदेश रिपोर्ट और डिलीट करें।'], keywords: 'phishing sms whatsapp link email' },
  QR_CODE_SCAM: { title: ['QR-code payment tricks', 'QR कोड भुगतान की चाल'], signs: ['Someone says scanning a code or entering your PIN is needed to receive a refund or prize.', 'कोई रिफंड या इनाम पाने के लिए QR स्कैन या PIN डालने को कहे।'], response: ['A QR scan can start a payment. Check the payee and amount in your own payment app before approving; do not enter a PIN to receive money.', 'QR स्कैन भुगतान शुरू कर सकता है। मंज़ूरी से पहले ऐप में प्राप्तकर्ता और राशि जाँचें; पैसे पाने के लिए PIN न डालें।'], keywords: 'qr scan refund prize receive money' },
  SOCIAL_MEDIA_IMPERSONATION: { title: ['Social-media impersonation', 'सोशल मीडिया पर प्रतिरूपण'], signs: ['A familiar profile suddenly asks for money, gift cards, codes, or urgent help.', 'जान-पहचान की प्रोफ़ाइल अचानक पैसे, गिफ्ट कार्ड, कोड या तुरंत मदद माँगे।'], response: ['Verify using another trusted contact method. Report the profile to the platform and warn the person whose identity was copied.', 'दूसरे भरोसेमंद माध्यम से पुष्टि करें। प्रोफ़ाइल को प्लेटफ़ॉर्म पर रिपोर्ट करें और जिसकी पहचान कॉपी हुई है उसे बताएँ।'], keywords: 'impersonation fake profile friend family' },
  OTHER: { title: ['Other suspicious activity', 'अन्य संदिग्ध गतिविधि'], signs: ['A request asks you to bypass normal checks, keep secrets, or act before you can verify it.', 'कोई सामान्य जाँच छोड़ने, बात छिपाने या पुष्टि से पहले कदम उठाने को कहे।'], response: ['Pause. Do not share codes or send money. Verify independently, keep relevant evidence, and report the incident through official channels.', 'रुकें। कोड साझा या पैसे न भेजें। स्वतंत्र रूप से जाँचें, सबूत रखें और आधिकारिक माध्यम से रिपोर्ट करें।'], keywords: 'other suspicious scam fraud' },
  PERSONAL_DATA_REQUEST: { title: ['Personal data requests', 'व्यक्तिगत डेटा के अनुरोध'], signs: ['A checkout, app, or event form asks for contact details but it is unclear what they are used for or whether they are optional.', 'खरीदारी, ऐप या कार्यक्रम का फ़ॉर्म संपर्क विवरण माँगे, लेकिन उसका उपयोग या वैकल्पिक होना स्पष्ट न हो।'], response: ['Ask what each detail is for, whether it is needed to complete the transaction, and whether an alternative is available. Needs vary by service; do not assume the request is unlawful or that your data will be sold.', 'पूछें कि हर जानकारी किसलिए है, लेनदेन पूरा करने के लिए ज़रूरी है या नहीं, और कोई विकल्प है या नहीं। ज़रूरत सेवा के अनुसार बदलती है; अनुरोध को गैरकानूनी या डेटा बिक्री का प्रमाण न मानें।'], keywords: 'privacy personal data phone number shopping mall checkout bill receipt marketing consent information' },
}

const labels = {
  en: { heading: 'Scam and privacy safety library', intro: 'Practical guidance for common scam patterns and everyday personal-data requests in India.', search: 'Search topics or warning signs', category: 'Filter by topic', allCategories: 'All topics', clearFilters: 'Clear filters', resultCount: (count: number) => `${count} ${count === 1 ? 'guide' : 'guides'} found`, how: 'How it works', sign: 'What to notice', action: 'What to do', dont: 'What not to do', report: 'Where to report', resources: 'Official resources', noResults: 'No guides match those filters.', dontText: 'Do not pay to “unlock” a refund or recovery, install remote-access apps, share OTPs/PINs/passwords, or send identity and banking details to the caller.', dataDontText: 'Do not share someone else’s details, full receipts, order references, QR codes, OTPs, or account information in a public post. Describe the situation generally.', reportText: 'If money was lost, contact your bank immediately and call 1930 promptly. For other cybercrime, use the National Cyber Crime Reporting Portal. Suspicious communications can also be reported through Chakshu on Sanchar Saathi.', dataReportText: 'If you have a concern about how an organization handles your information, first use its official contact or privacy channel. For legal rights and current rules, see the official sources on our digital laws page.', reviewed: `Reviewed on ${REVIEWED_ON}. Verify reporting details on official sites.` },
  hi: { heading: 'धोखाधड़ी और गोपनीयता सुरक्षा गाइड', intro: 'भारत में आम धोखाधड़ी और रोज़मर्रा में व्यक्तिगत जानकारी माँगे जाने पर उपयोगी मार्गदर्शन।', search: 'विषय या चेतावनी संकेत खोजें', category: 'विषय के अनुसार छाँटें', allCategories: 'सभी विषय', clearFilters: 'फ़िल्टर हटाएँ', resultCount: (count: number) => `${count} गाइड मिलीं`, how: 'यह कैसे होता है', sign: 'किन बातों पर ध्यान दें', action: 'क्या करें', dont: 'क्या न करें', report: 'कहाँ रिपोर्ट करें', resources: 'आधिकारिक संसाधन', noResults: 'इन फ़िल्टर से कोई गाइड नहीं मिली।', dontText: 'रिफंड या रिकवरी पाने के लिए पैसे न दें, रिमोट-एक्सेस ऐप इंस्टॉल न करें, OTP/PIN/पासवर्ड साझा न करें और कॉलर को पहचान या बैंक विवरण न भेजें।', dataDontText: 'किसी और की जानकारी, पूरा बिल, ऑर्डर संदर्भ, QR कोड, OTP या अकाउंट विवरण सार्वजनिक पोस्ट में साझा न करें। स्थिति को सामान्य रूप से बताएँ।', reportText: 'पैसे गए हों तो तुरंत बैंक से संपर्क करें और 1930 पर जल्द कॉल करें। अन्य साइबर अपराध राष्ट्रीय साइबर अपराध रिपोर्टिंग पोर्टल पर दर्ज करें। संदिग्ध संदेशों की रिपोर्ट संचार साथी के चक्षु पर भी करें।', dataReportText: 'किसी संस्था द्वारा जानकारी के उपयोग पर चिंता हो तो पहले उसके आधिकारिक संपर्क या गोपनीयता माध्यम का उपयोग करें। कानूनी अधिकार और मौजूदा नियम जानने के लिए डिजिटल कानून पेज पर आधिकारिक स्रोत देखें।', reviewed: `समीक्षा: ${REVIEWED_ON}। रिपोर्टिंग जानकारी आधिकारिक साइट पर जाँचें।` },
} as const

const mechanisms: Record<(typeof ScamCategoryValues)[number], [string, string]> = {
  UPI_PAYMENT_FRAUD: ['A collect request or fake refund is presented as money coming to you, but approving it authorizes a payment.', 'कलेक्ट अनुरोध या नकली रिफंड को पैसा पाने का तरीका बताया जाता है, जबकि उसे मंज़ूर करने से भुगतान हो सकता है।'],
  DIGITAL_ARREST: ['A caller impersonates an authority, invents an investigation, and uses isolation or video calls to pressure a transfer.', 'कॉलर अधिकारी बनकर झूठी जाँच बताता है और डर या वीडियो कॉल से पैसे भेजने का दबाव बनाता है।'],
  KYC_BANK_UPDATE: ['A message threatens service suspension and sends a fake update link or malicious app.', 'संदेश सेवा बंद होने की धमकी देकर नकली अपडेट लिंक या हानिकारक ऐप भेजता है।'],
  OTP_FRAUD: ['A fraudster tricks you into sharing a one-time code or granting screen access to take over an account or payment.', 'धोखेबाज़ OTP बताने या स्क्रीन साझा कराने के बहाने अकाउंट या भुगतान पर नियंत्रण पाने की कोशिश करता है।'],
  FAKE_JOB: ['A fake recruiter uses tasks, deposits, or training fees to extract repeated payments from job seekers.', 'नकली भर्ती करने वाला काम, जमा राशि या प्रशिक्षण शुल्क के बहाने बार-बार पैसे लेता है।'],
  INVESTMENT_SCAM: ['A group or platform shows fabricated gains and pressures people to invest more or pay a fee to withdraw.', 'समूह या प्लेटफ़ॉर्म नकली मुनाफ़ा दिखाकर और निवेश या निकासी शुल्क देने का दबाव डालता है।'],
  LOAN_APP_HARASSMENT: ['An unsafe lender may misuse contacts, permissions, hidden charges, or threats to pressure borrowers.', 'असुरक्षित ऋणदाता संपर्क सूची और अनुमतियों का दुरुपयोग, छिपे शुल्क या धमकी से उधारकर्ता पर दबाव डाल सकता है।'],
  SEXTORTION: ['A scammer threatens to publish intimate material unless the target pays or keeps responding.', 'धोखेबाज़ निजी सामग्री सार्वजनिक करने की धमकी देकर पैसे या लगातार जवाब माँगता है।'],
  SIM_SWAP: ['A criminal tries to take control of a phone number to intercept calls or messages used for account recovery.', 'अपराधी अकाउंट रिकवरी के कॉल या संदेश पाने के लिए आपके मोबाइल नंबर पर नियंत्रण लेने की कोशिश करता है।'],
  COURIER_PARCEL: ['A caller invents a parcel problem or illegal shipment and demands money, codes, or a video call.', 'कॉलर पार्सल की समस्या या अवैध सामान की झूठी बात बनाकर पैसे, कोड या वीडियो कॉल माँगता है।'],
  FAKE_CUSTOMER_CARE: ['Search results, ads, or social posts lead to an impostor support number that requests payment or remote access.', 'खोज नतीजे, विज्ञापन या सोशल पोस्ट नकली सहायता नंबर तक ले जाते हैं जो भुगतान या रिमोट एक्सेस माँगता है।'],
  PHISHING_SMS_WHATSAPP: ['A deceptive message imitates a service and sends a link to steal credentials, money, or device access.', 'भ्रामक संदेश किसी सेवा की नकल कर जानकारी, पैसे या डिवाइस एक्सेस चुराने वाला लिंक भेजता है।'],
  QR_CODE_SCAM: ['A QR code or payment link is framed as a way to receive money, but scanning or approving it may initiate payment.', 'QR कोड या भुगतान लिंक को पैसे पाने का तरीका बताया जाता है, पर उसे स्कैन या मंज़ूर करने से भुगतान शुरू हो सकता है।'],
  SOCIAL_MEDIA_IMPERSONATION: ['A copied or compromised profile uses familiarity and urgency to ask friends or relatives for money or codes.', 'कॉपी या हैक की गई प्रोफ़ाइल जान-पहचान और जल्दबाज़ी का फायदा लेकर पैसे या कोड माँगती है।'],
  OTHER: ['The approach varies, but often relies on urgency, secrecy, impersonation, or bypassing normal checks.', 'तरीका अलग हो सकता है, पर अक्सर जल्दबाज़ी, गोपनीयता, पहचान की नकल या सामान्य जाँच छोड़ने पर निर्भर करता है।'],
  PERSONAL_DATA_REQUEST: ['A business or service may ask for details to complete a purchase, deliver a service, or offer optional updates. The purpose and whether a field is optional may not be clear.', 'व्यवसाय या सेवा खरीदारी पूरी करने, सेवा देने या वैकल्पिक अपडेट के लिए जानकारी माँग सकती है। उद्देश्य या जानकारी वैकल्पिक है या नहीं, यह स्पष्ट न हो।'],
}

export function ScamLibrary({ locale }: { locale: Locale }) {
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<(typeof ScamCategoryValues)[number] | ''>('')
  const t = labels[locale]
  useEffect(() => {
    const readCategory = () => {
      const value = new URL(window.location.href).searchParams.get('category') ?? ''
      setCategoryFilter(ScamCategoryValues.find((category) => category === value) ?? '')
    }
    readCategory()
    window.addEventListener('popstate', readCategory)
    return () => window.removeEventListener('popstate', readCategory)
  }, [])
  useEffect(() => {
    if (!categoryFilter || !window.location.hash) return
    let hashCategory = ''
    try { hashCategory = decodeURIComponent(window.location.hash.slice(1)) } catch { /* Drop malformed anchors safely. */ }
    if (hashCategory === categoryFilter) return
    const url = new URL(window.location.href)
    url.hash = ''
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`)
    document.getElementById('guides')?.scrollIntoView({ block: 'start' })
  }, [categoryFilter])
  const filtered = useMemo(() => ScamCategoryValues.filter((key) => {
    if (categoryFilter && key !== categoryFilter) return false
    const guide = guides[key]
    const needle = search.trim().toLocaleLowerCase(locale === 'hi' ? 'hi-IN' : 'en-IN')
    const searchableText = [
      categoryNames[key].join(' '), guide.title.join(' '), guide.signs.join(' '),
      guide.response.join(' '), guide.keywords, mechanisms[key].join(' '),
    ].join(' ').toLocaleLowerCase(locale === 'hi' ? 'hi-IN' : 'en-IN')
    return !needle || searchableText.includes(needle)
  }), [search, categoryFilter, locale])
  const hasFilters = Boolean(search.trim() || categoryFilter)
  const updateCategory = (value: string) => {
    const selected = ScamCategoryValues.find((category) => category === value) ?? ''
    setCategoryFilter(selected)
    const url = new URL(window.location.href)
    if (selected) url.searchParams.set('category', selected)
    else url.searchParams.delete('category')
    // Filtering changes the guide list, so any previous guide anchor may point
    // to a card that is now hidden. Drop it to keep the viewport predictable.
    url.hash = ''
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
  }
  const clearFilters = () => {
    setSearch('')
    setCategoryFilter('')
    const url = new URL(window.location.href)
    url.searchParams.delete('category')
    url.hash = ''
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
  }
  const featuredCategories = ['UPI_PAYMENT_FRAUD', 'DIGITAL_ARREST', 'PHISHING_SMS_WHATSAPP', 'PERSONAL_DATA_REQUEST'] as const
  return <main className="scam-library-page mx-auto min-h-screen max-w-7xl px-4 pb-16 pt-8 sm:px-8 sm:pt-12">
    <BackLink locale={locale} />

    <header className="scam-library-hero relative mt-7 overflow-hidden rounded-[2rem] border border-white/10 px-6 py-9 shadow-2xl shadow-black/20 sm:px-10 sm:py-12 lg:px-14 lg:py-14">
      <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 size-64 rounded-full border border-white/[.06] sm:size-80"><div className="absolute inset-7 rounded-full border border-[#FF6821]/10" /><div className="absolute inset-14 rounded-full border border-white/[.06]" /></div>
      <div className="relative max-w-3xl">
        <p className="inline-flex items-center gap-2 rounded-full border border-[#FF6821]/25 bg-[#FF6821]/[.08] px-3 py-1.5 text-xs font-bold uppercase tracking-[.16em] text-[#FF6821]"><span className="size-1.5 rounded-full bg-[#FF6821]" />{locale === 'hi' ? 'भारत के लिए व्यावहारिक सुरक्षा' : 'Practical safety, for India'}</p>
        <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">{t.heading}</h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg sm:leading-8">{t.intro}</p>
        <div className="mt-7 flex flex-wrap gap-3 text-sm font-semibold">
          <a href="#guides" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#FF6821] px-5 text-[#07038D] shadow-lg shadow-[#FF6821]/10 transition hover:bg-[#FF6821] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">{locale === 'hi' ? 'गाइड खोजें ↓' : 'Find a guide ↓'}</a>
          <a href="tel:1930" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[.04] px-5 text-white transition hover:bg-white/[.09] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6821]"><span aria-hidden="true">☎</span>{locale === 'hi' ? '1930 पर कॉल करें' : 'Call 1930'}</a>
        </div>
      </div>
    </header>

    <section aria-label={locale === 'hi' ? 'तत्काल कदम' : 'Urgent next steps'} className="scam-library-urgent mt-5 grid overflow-hidden rounded-2xl border border-rose-300/20 sm:grid-cols-[1fr_auto] sm:items-center">
      <div className="flex gap-4 p-5 sm:p-6"><span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-rose-400/10 text-xl text-rose-200" aria-hidden="true">!</span><div><h2 className="font-bold text-white">{locale === 'hi' ? 'पैसे चले गए या खाता खतरे में है?' : 'Lost money or account access?'}</h2><p className="mt-1 text-sm leading-6 text-slate-300">{locale === 'hi' ? 'तुरंत अपने बैंक से संपर्क करें। वित्तीय साइबर धोखाधड़ी में 1930 पर जल्द कॉल करें और cybercrime.gov.in पर शिकायत दर्ज करें।' : 'Contact your bank immediately. For financial cyber fraud, call 1930 promptly and file a complaint at cybercrime.gov.in.'}</p></div></div>
      <div className="flex gap-2 border-t border-white/[.08] p-4 sm:border-l sm:border-t-0 sm:p-5"><OfficialLink href="tel:1930" label="1930" /><OfficialLink href="https://cybercrime.gov.in" label={locale === 'hi' ? 'शिकायत दर्ज करें ↗' : 'File a complaint ↗'} /></div>
    </section>

    <section id="guides" className="scroll-mt-24 pt-12 sm:pt-16">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-[#FF6821]">{locale === 'hi' ? 'धोखाधड़ी और डेटा गोपनीयता' : 'Scams & data privacy'}</p><h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">{locale === 'hi' ? 'आपको किस बारे में जानना है?' : 'What do you need help with?'}</h2></div><p className="text-sm text-slate-400">{locale === 'hi' ? `${ScamCategoryValues.length} गाइड · अंग्रेज़ी और हिंदी` : `${ScamCategoryValues.length} guides · English and Hindi`}</p></div>

      <div className="scam-library-filter-panel mt-6 rounded-2xl border border-white/10 p-4 shadow-xl shadow-black/10 sm:p-5">
        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(240px,.55fr)_auto] md:items-end">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1"><label htmlFor="scam-search" className="text-sm font-bold text-white">{locale === 'hi' ? 'गाइड खोजें' : 'Search guides'}</label><span className="text-xs text-slate-500">{locale === 'hi' ? 'शब्द, धोखाधड़ी या चेतावनी संकेत' : 'Scam, keyword, or warning sign'}</span></div>
            <span className="relative block"><svg aria-hidden="true" viewBox="0 0 24 24" className="absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-[#FF6821]" fill="none"><circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.7"/><path d="m16 16 5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg><input id="scam-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} autoComplete="off" placeholder={locale === 'hi' ? 'जैसे UPI, OTP, नकली नौकरी…' : 'e.g. UPI, OTP, fake job…'} className="scam-library-input min-h-12 w-full rounded-xl border px-4 py-3 pl-11 placeholder:text-slate-500 transition focus:border-[#FF6821] focus:outline-none focus:ring-2 focus:ring-[#FF6821]/20" /></span>
          </div>
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1"><label htmlFor="scam-category" className="text-sm font-bold text-white">{locale === 'hi' ? 'विषय चुनें' : 'Filter by topic'}</label><span className="text-xs text-slate-500">{locale === 'hi' ? 'एक विषय चुनकर गाइड छाँटें' : 'Narrow the guides to one topic'}</span></div>
            <select id="scam-category" value={categoryFilter} onChange={(event) => updateCategory(event.target.value)} className="scam-library-input scam-category-select min-h-12 w-full rounded-xl border px-4 py-3 transition focus:border-[#FF6821] focus:outline-none focus:ring-2 focus:ring-[#FF6821]/20"><option value="">{t.allCategories}</option>{ScamCategoryValues.map((category) => <option key={category} value={category}>{categoryNames[category][locale === 'hi' ? 1 : 0]}</option>)}</select>
          </div>
          {hasFilters && <button type="button" onClick={clearFilters} className="min-h-12 rounded-xl border border-white/15 px-4 text-sm font-semibold text-slate-200 transition hover:border-[#FF6821]/50 hover:bg-white/[.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6821]">{t.clearFilters}</button>}
        </div>
        <div className="mt-4 border-t border-white/[.07] pt-4"><p className="mb-2 text-xs font-medium text-slate-500">{locale === 'hi' ? 'लोकप्रिय विषय' : 'POPULAR TOPICS'}</p><div className="flex gap-2 overflow-x-auto pb-1">{featuredCategories.map((key) => <button key={key} type="button" onClick={() => updateCategory(categoryFilter === key ? '' : key)} aria-pressed={categoryFilter === key} className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6821] ${categoryFilter === key ? 'border-[#FF6821]/50 bg-[#FF6821]/15 text-[#FFFFFF]' : 'border-white/10 bg-white/[.025] text-slate-300 hover:border-white/25 hover:bg-white/[.06]'}`}>{categoryNames[key][locale === 'hi' ? 1 : 0]}</button>)}</div></div>
      </div>

      <div className="mt-5 flex min-h-9 items-center justify-between gap-3" aria-live="polite" aria-atomic="true"><p className="text-sm font-medium text-slate-300">{t.resultCount(filtered.length)}</p>{categoryFilter && <span className="rounded-full bg-[#FF6821]/10 px-3 py-1 text-xs font-semibold text-[#FF6821]">{categoryNames[categoryFilter][locale === 'hi' ? 1 : 0]}</span>}</div>
      <div className={`mt-3 grid gap-4 ${filtered.length === 1 ? 'lg:grid-cols-1' : 'lg:grid-cols-2'}`}>
        {filtered.map((key, index) => {
          const guide = guides[key]
          const isPrivacy = key === 'PERSONAL_DATA_REQUEST'
          return <article key={key} id={key} className={`scam-library-guide-card group scroll-mt-28 rounded-2xl border p-5 transition duration-200 hover:-translate-y-0.5 hover:border-[#FF6821]/25 hover:shadow-xl hover:shadow-black/20 sm:p-6 ${filtered.length === 1 ? 'mx-auto w-full max-w-3xl' : ''}`}>
            <div className="flex items-start gap-4"><span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[#FF6821]/20 bg-[#FF6821]/[.08] text-xs font-bold tracking-wider text-[#FF6821]">{String(index + 1).padStart(2, '0')}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="rounded-full border border-white/10 bg-white/[.035] px-2.5 py-1 text-[11px] font-semibold text-slate-400">{categoryNames[key][locale === 'hi' ? 1 : 0]}</span>{isPrivacy && <span className="rounded-full border border-emerald-300/15 bg-emerald-300/[.06] px-2.5 py-1 text-[11px] font-semibold text-emerald-200">{locale === 'hi' ? 'गोपनीयता' : 'Privacy'}</span>}</div><h3 className="mt-2 text-lg font-bold leading-snug text-white sm:text-xl">{guide.title[locale === 'hi' ? 1 : 0]}</h3><p className="mt-2 text-sm leading-6 text-slate-400">{mechanisms[key][locale === 'hi' ? 1 : 0]}</p></div></div>
            <div className="mt-5 rounded-xl border border-amber-200/10 bg-amber-200/[.035] p-4"><p className="text-[11px] font-bold uppercase tracking-[.14em] text-amber-200">{isPrivacy ? (locale === 'hi' ? 'पूछने योग्य सवाल' : 'What to ask') : t.sign}</p><p className="mt-1.5 text-sm leading-6 text-slate-200">{guide.signs[locale === 'hi' ? 1 : 0]}</p></div>
            <details className="group/details mt-4 rounded-xl border border-white/[.07] bg-black/[.08] open:border-emerald-300/15 open:bg-emerald-300/[.025]"><summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-emerald-200 marker:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FF6821]"><span>{locale === 'hi' ? 'सुरक्षित रहने के कदम और मदद' : 'Safety steps and where to get help'}</span><span aria-hidden="true" className="text-lg transition group-open/details:rotate-45">+</span></summary><div className="space-y-4 px-4 pb-4">
              <InfoBlock title={t.action} tone="text-emerald-200">{guide.response[locale === 'hi' ? 1 : 0]}</InfoBlock>
              <InfoBlock title={t.dont} tone="text-rose-200">{isPrivacy ? t.dataDontText : t.dontText}</InfoBlock>
              <InfoBlock title={isPrivacy ? (locale === 'hi' ? 'मदद कहाँ पाएँ' : 'Where to get help') : t.report} tone="text-[#FF6821]">{isPrivacy ? t.dataReportText : t.reportText}</InfoBlock>
              <p className="border-t border-white/[.07] pt-3 text-[11px] leading-5 text-slate-500">{t.reviewed}</p>
            </div></details>
          </article>
        })}
        {filtered.length === 0 && <div className="scam-library-empty rounded-2xl border border-dashed border-white/15 px-6 py-12 text-center lg:col-span-2"><span className="text-3xl" aria-hidden="true">⌕</span><p className="mt-3 font-semibold text-white">{t.noResults}</p><button type="button" onClick={clearFilters} className="mt-4 rounded-lg px-3 py-2 text-sm font-semibold text-[#FF6821] underline underline-offset-4">{t.clearFilters}</button></div>}
      </div>
    </section>

    <section className="mt-14 grid gap-4 lg:grid-cols-[.8fr_1.2fr]">
      <div className="scam-library-data-card rounded-2xl border border-emerald-300/15 p-6 sm:p-8"><p className="text-xs font-bold uppercase tracking-[.18em] text-emerald-200">{locale === 'hi' ? 'आपकी जानकारी, आपका सवाल' : 'Your data, your questions'}</p><h2 className="mt-3 text-2xl font-bold text-white">{locale === 'hi' ? 'हर जानकारी देने से पहले पूछें।' : 'It is okay to ask why.'}</h2><p className="mt-3 text-sm leading-6 text-slate-300">{locale === 'hi' ? 'दुकान या सेवा से पूछें कि जानकारी किस काम आएगी, देना ज़रूरी है या वैकल्पिक, और क्या बिल के लिए कोई दूसरा विकल्प है। ज़रूरतें सेवा के अनुसार बदलती हैं।' : 'Ask a business what a detail is used for, whether it is required or optional, and whether there is another way to get a receipt. Requirements vary by service.'}</p><Link href={`/${locale}/laws`} className="mt-5 inline-flex font-semibold text-[#FF6821] underline underline-offset-4">{locale === 'hi' ? 'डिजिटल कानून और अधिकार समझें →' : 'Understand digital laws and rights →'}</Link></div>
      <div className="scam-library-resource-card rounded-2xl border border-white/10 p-6 sm:p-8"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#FF6821]">{locale === 'hi' ? 'सत्यापित मदद' : 'Trusted help'}</p><h2 className="mt-2 text-xl font-bold text-white">{t.resources}</h2></div><span className="text-xs text-slate-500">{locale === 'hi' ? 'बाहरी आधिकारिक साइट' : 'Official external sites'}</span></div><div className="mt-5 grid gap-2 sm:grid-cols-2"><OfficialLink href="https://cybercrime.gov.in" label="National Cyber Crime Reporting Portal" /><OfficialLink href="tel:1930" label="Cyber Crime Helpline 1930" /><OfficialLink href="https://sancharsaathi.gov.in/" label="Sanchar Saathi — Chakshu" /><OfficialLink href="https://rbikehtahai.rbi.org.in/safeguards-for-digital-banking.html" label="RBI digital banking safeguards" /><OfficialLink href="https://investor.sebi.gov.in/" label="SEBI investor education" /></div><p className="mt-4 text-xs leading-5 text-slate-500">{locale === 'hi' ? 'तत्काल जोखिम में संबंधित बैंक, सेवा प्रदाता या स्थानीय आपातकालीन सहायता से भी संपर्क करें।' : 'For immediate account or payment risk, contact the relevant bank or service provider as well.'}</p></div>
    </section>
  </main>
}

function InfoBlock({ title, tone, children }: { title: string; tone: string; children: string }) {
  return <div><h4 className={`text-xs font-bold uppercase tracking-wide ${tone}`}>{title}</h4><p className="mt-1.5 text-sm leading-6 text-slate-300">{children}</p></div>
}

function OfficialLink({ href, label }: { href: string; label: string }) {
  const external = href.startsWith('https://')
  return <a href={href} target={external ? '_blank' : undefined} rel={external ? 'noreferrer' : undefined} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-white/15 bg-white/[.025] px-3.5 py-2 text-center text-sm font-semibold text-slate-100 transition hover:border-[#FF6821]/40 hover:bg-white/[.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6821]">{label}{external && !label.includes('↗') ? ' ↗' : ''}</a>
}
