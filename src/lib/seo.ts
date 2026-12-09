import type { Metadata } from 'next'

type Locale = 'en' | 'hi'
type PageKey = 'home' | 'events' | 'awareness' | 'library' | 'resources' | 'about' | 'help' | 'laws' | 'privacy' | 'terms' | 'disclosure' | 'login' | 'register' | 'forgot' | 'reset' | 'verify' | 'profile' | 'dashboard' | 'community' | 'settings' | 'admin'

const copy: Record<PageKey, Record<Locale, { title: string; description: string }>> = {
  home: { en: { title: 'Digital Safety for India', description: 'Recognize cyber scams, learn practical safety steps, follow security updates, and help build a safer digital India.' }, hi: { title: 'भारत के लिए डिजिटल सुरक्षा', description: 'साइबर धोखाधड़ी पहचानें, सुरक्षित कदम जानें, सुरक्षा अपडेट देखें और सुरक्षित डिजिटल भारत बनाने में मदद करें।' } },
  events: { en: { title: 'Cybersecurity Updates', description: 'Follow recent CVEs, NVD vulnerability records, CERT-In advisories, and practical cybersecurity guidance.' }, hi: { title: 'साइबर सुरक्षा अपडेट', description: 'हाल के CVE, NVD कमज़ोरी रिकॉर्ड, CERT-In सलाह और उपयोगी साइबर सुरक्षा मार्गदर्शन देखें।' } },
  awareness: { en: { title: 'Cyber Safety Awareness', description: 'Learn how common online scams work and how to verify messages, links, payment requests, and suspicious calls.' }, hi: { title: 'साइबर सुरक्षा जागरूकता', description: 'जानें कि ऑनलाइन धोखाधड़ी कैसे होती है और संदेश, लिंक, भुगतान अनुरोध तथा संदिग्ध कॉल कैसे जाँचें।' } },
  library: { en: { title: 'Scam and Privacy Safety Library', description: 'Browse practical guides to UPI fraud, digital arrest scams, phishing, identity misuse, and personal data requests.' }, hi: { title: 'धोखाधड़ी और गोपनीयता सुरक्षा गाइड', description: 'UPI धोखाधड़ी, डिजिटल अरेस्ट, फ़िशिंग, पहचान के दुरुपयोग और निजी डेटा अनुरोधों पर उपयोगी गाइड देखें।' } },
  resources: { en: { title: 'Official Safety Resources', description: 'Find official Indian cybercrime reporting, emergency response, account security, and digital safety resources.' }, hi: { title: 'आधिकारिक सुरक्षा संसाधन', description: 'भारत में साइबर अपराध रिपोर्टिंग, आपातकालीन सहायता, अकाउंट सुरक्षा और डिजिटल सुरक्षा के आधिकारिक संसाधन पाएँ।' } },
  about: { en: { title: 'About CyberRakshak', description: 'Learn about CyberRakshak, an independent community platform for practical cyber awareness and safer online actions.' }, hi: { title: 'CyberRakshak के बारे में', description: 'व्यावहारिक साइबर जागरूकता और सुरक्षित ऑनलाइन कदमों के स्वतंत्र सामुदायिक मंच CyberRakshak के बारे में जानें।' } },
  help: { en: { title: 'Report Cyber Fraud and Get Help', description: 'Find official steps for reporting cyber fraud in India, including the 1930 helpline and cybercrime.gov.in.' }, hi: { title: 'साइबर धोखाधड़ी रिपोर्ट करें और सहायता पाएँ', description: 'भारत में साइबर धोखाधड़ी रिपोर्ट करने के आधिकारिक तरीके जानें, जिनमें 1930 हेल्पलाइन और cybercrime.gov.in शामिल हैं।' } },
  laws: { en: { title: 'Digital Rights and Cyber Laws in India', description: 'Read a plain-language guide to India’s IT Act, DPDP framework, online safety, and where to find official information.' }, hi: { title: 'भारत में डिजिटल अधिकार और साइबर कानून', description: 'IT Act, DPDP ढाँचे, ऑनलाइन सुरक्षा और आधिकारिक जानकारी पर आसान भाषा में मार्गदर्शिका पढ़ें।' } },
  privacy: { en: { title: 'Privacy Notice', description: 'Understand what account and community information CyberRakshak uses, how it is handled, and the controls available to you.' }, hi: { title: 'गोपनीयता सूचना', description: 'जानें कि CyberRakshak कौन-सी अकाउंट और समुदाय जानकारी उपयोग करता है, उसे कैसे संभालता है और आपके पास कौन-से विकल्प हैं।' } },
  terms: { en: { title: 'Community Terms', description: 'Review the rules for sharing safety stories and participating respectfully in the CyberRakshak community.' }, hi: { title: 'समुदाय की शर्तें', description: 'सुरक्षा अनुभव साझा करने और CyberRakshak समुदाय में सम्मानपूर्वक भाग लेने के नियम पढ़ें।' } },
  disclosure: { en: { title: 'Vulnerability Disclosure Program', description: 'Learn how to responsibly report security issues affecting CyberRakshak and how validated contributors may be recognized.' }, hi: { title: 'सुरक्षा कमज़ोरी सूचना कार्यक्रम', description: 'CyberRakshak की सुरक्षा समस्याओं की जिम्मेदारी से रिपोर्ट करने और सत्यापित योगदानकर्ताओं के सम्मान के बारे में जानें।' } },
  login: { en: { title: 'Sign In', description: 'Securely sign in to manage your CyberRakshak profile, safety actions, and community activity.' }, hi: { title: 'साइन इन करें', description: 'अपनी CyberRakshak प्रोफ़ाइल, सुरक्षा कदम और सामुदायिक गतिविधि संभालने के लिए सुरक्षित रूप से साइन इन करें।' } },
  register: { en: { title: 'Create an Account', description: 'Create a CyberRakshak account to record safety actions, manage your profile, and learn with the community.' }, hi: { title: 'अकाउंट बनाएँ', description: 'सुरक्षा कदम दर्ज करने, प्रोफ़ाइल संभालने और समुदाय के साथ सीखने के लिए CyberRakshak अकाउंट बनाएँ।' } },
  forgot: { en: { title: 'Reset Your Password', description: 'Request a secure password reset link for your CyberRakshak account.' }, hi: { title: 'पासवर्ड रीसेट करें', description: 'अपने CyberRakshak अकाउंट के लिए सुरक्षित पासवर्ड रीसेट लिंक माँगें।' } },
  reset: { en: { title: 'Choose a New Password', description: 'Set a new password for your CyberRakshak account using your secure reset link.' }, hi: { title: 'नया पासवर्ड चुनें', description: 'सुरक्षित रीसेट लिंक से अपने CyberRakshak अकाउंट का नया पासवर्ड सेट करें।' } },
  verify: { en: { title: 'Verify Your Email', description: 'Verify your email address to complete account setup and protect access to your CyberRakshak account.' }, hi: { title: 'ईमेल सत्यापित करें', description: 'अकाउंट सेटअप पूरा करने और CyberRakshak अकाउंट की पहुँच सुरक्षित रखने के लिए अपना ईमेल सत्यापित करें।' } },
  profile: { en: { title: 'Your Profile and Safety Activity', description: 'Manage your CyberRakshak profile, private safety timeline, shared stories, and reshares.' }, hi: { title: 'आपकी प्रोफ़ाइल और सुरक्षा गतिविधि', description: 'अपनी CyberRakshak प्रोफ़ाइल, निजी सुरक्षा टाइमलाइन, साझा कहानियाँ और रीशेयर संभालें।' } },
  dashboard: { en: { title: 'Your Safety Dashboard', description: 'Review your recorded safety actions, account status, activity streak, and community links.' }, hi: { title: 'आपका सुरक्षा डैशबोर्ड', description: 'दर्ज सुरक्षा कदम, अकाउंट स्थिति, गतिविधि क्रम और समुदाय लिंक देखें।' } },
  community: { en: { title: 'Cyber Safety Community', description: 'Read reviewed community safety stories, record actions, and share practical lessons without exposing personal details.' }, hi: { title: 'साइबर सुरक्षा समुदाय', description: 'समीक्षित सुरक्षा अनुभव पढ़ें, कदम दर्ज करें और निजी जानकारी उजागर किए बिना उपयोगी सीख साझा करें।' } },
  settings: { en: { title: 'Account Settings and Privacy Controls', description: 'Manage account preferences, download your data, or request deletion of your CyberRakshak account.' }, hi: { title: 'अकाउंट सेटिंग्स और गोपनीयता विकल्प', description: 'अकाउंट प्राथमिकताएँ संभालें, अपना डेटा डाउनलोड करें या CyberRakshak अकाउंट हटाने का अनुरोध करें।' } },
  admin: { en: { title: 'Administration', description: 'Authorized CyberRakshak administrators can review moderation, reports, audit events, and platform operations.' }, hi: { title: 'प्रशासन', description: 'अधिकृत CyberRakshak प्रशासक मॉडरेशन, रिपोर्ट, ऑडिट घटनाएँ और प्लेटफ़ॉर्म संचालन देख सकते हैं।' } },
}

export function getPageMetadata(locale: string, key: PageKey): Metadata {
  const lang: Locale = locale === 'hi' ? 'hi' : 'en'
  const item = copy[key][lang]
  const image = `/${lang}/opengraph-image`
  const privatePage: PageKey[] = ['login', 'register', 'forgot', 'reset', 'verify', 'profile', 'dashboard', 'community', 'settings', 'admin']
  return {
    title: item.title,
    description: item.description,
    openGraph: { title: item.title, description: item.description, locale: lang === 'hi' ? 'hi_IN' : 'en_IN', type: 'website', images: [{ url: image, width: 1200, height: 630, alt: 'CyberRakshak — Digital Safety for India' }] },
    twitter: { card: 'summary_large_image', title: item.title, description: item.description, images: [image] },
    ...(privatePage.includes(key) ? { robots: { index: false, follow: false } } : {}),
  }
}
