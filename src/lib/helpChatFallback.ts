import type { SiteConfig } from '../types/solar';
import { getOfficeMapsUrl } from './solarData';

function detectLang(text: string): 'hi' | 'hinglish' | 'en' {
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  const lower = text.toLowerCase();
  const hinglishWords = [
    'kya', 'kitna', 'kitni', 'kaise', 'kahan', 'milega', 'milegi', 'chahiye',
    'hai', 'hain', 'nahi', 'batao', 'bata', 'lagwane', 'lagwana', 'bijli',
    'barish', 'kagaz', 'paisa', 'paise', 'kimat', 'daam', 'baje', 'band',
    'rehta', 'rahta', 'mera', 'meri', 'hamara', 'aapka', 'kripya',
  ];
  const hits = hinglishWords.filter((w) => new RegExp(`\\b${w}\\b`, 'i').test(lower)).length;
  return hits >= 1 ? 'hinglish' : 'en';
}

export function getLocalHelpReply(rawQuestion: string, config: SiteConfig): string {
  const q = rawQuestion.toLowerCase();
  const lang = detectLang(rawQuestion);
  const mapsUrl = getOfficeMapsUrl(config);
  const cleanWa = config.whatsapp.replace(/\D/g, '');
  const waUrl = `https://wa.me/${cleanWa}`;
  const hours = config.officeHours || 'Open Daily · Call before visiting';

  // Documents (check before subsidy so "Documents for subsidy?" answers correctly)
  if (/document|kagaz|paper|aadhaar|aadhar|passbook|कागज|दस्तावेज|आधार/.test(q)) {
    if (lang === 'hinglish' || lang === 'hi') {
      return `**Subsidy aur net meter ke liye zaroori kagaz:**\n• Aadhaar card (bijli bill wale naam ka)\n• Latest CSPDCL bijli bill\n• Bank passbook ka front page ya cancelled cheque\n• Passport size photo aur Aadhaar se juda mobile number\n• Ghar/chhat malikana proof\nForm bharne me hum madad karte hain — call karein **${config.phone}**.`;
    }
    return `**Documents usually needed:**\n• Aadhaar card (matching electricity bill holder)\n• Latest CSPDCL electricity bill\n• Bank passbook front page or cancelled cheque\n• Passport-size photo & Aadhaar-linked mobile number\n• House / roof ownership proof\nOur team helps with all paperwork. Call **${config.phone}**.`;
  }

  // Subsidy
  if (/subsidy|surya ghar|yojana|discount|सब्सिडी|छूट/.test(q)) {
    if (lang === 'hi') {
      return `**पीएम सूर्य घर सब्सिडी (घर के लिए):**\n• **1 kW:** ₹30,000\n• **2 kW:** ₹60,000\n• **3 kW या बड़ा:** अधिकतम ₹78,000 सीधे बैंक खाते में।\nदुकान/फैक्ट्री पर यह घरेलू सब्सिडी नहीं मिलती। अधिक जानकारी के लिए कॉल करें: **${config.phone}**`;
    }
    if (lang === 'hinglish') {
      return `**PM Surya Ghar Subsidy (ghar ke liye):**\n• **1 kW:** ₹30,000\n• **2 kW:** ₹60,000\n• **3 kW ya usse bada:** ₹78,000 max seedha bank account me.\nShop/factory ke liye subsidy nahi hai, par 3–4 saal me paisa vasool ho jata hai. Call karein: **${config.phone}**`;
    }
    return `**PM Surya Ghar Subsidy (for homes):**\n• **1 kW:** ₹30,000\n• **2 kW:** ₹60,000\n• **3 kW or larger:** ₹78,000 maximum directly to your bank account.\nShops and factories do not get this home subsidy, but recover cost in about 3–4 years. Call **${config.phone}** for help.`;
  }

  // Office location, map & timing
  if (/location|map|address|office|direction|kahan|timing|time|open|बजे|ऑफिस|पता|कहाँ/.test(q)) {
    if (lang === 'hinglish' || lang === 'hi') {
      return `**Hamara Office:** ${config.address}\n**Timing:** ${hours}\n**Phone:** ${config.phone}\n${mapsUrl}`;
    }
    return `**Our Office:** ${config.address}\n**Timing:** ${hours}\n**Phone:** ${config.phone}\n${mapsUrl}`;
  }

  // Loan / EMI
  if (/loan|emi|finance|bank|kist|किस्त|लोन/.test(q)) {
    if (lang === 'hinglish' || lang === 'hi') {
      return `Haan, eligible home solar customers ke liye **bank loan / EMI** (JanSamarth portal aur nationalized banks se) mil sakta hai. Sahi interest rate aur kagaz ke liye call ya WhatsApp karein: **${config.phone}** (${waUrl}).`;
    }
    return `Yes, eligible home solar customers can apply for **bank loan / EMI** options through the JanSamarth portal and nationalized banks. Exact rates depend on the bank—call or WhatsApp **${config.phone}** (${waUrl}) and our team will guide you.`;
  }

  // Power cut / Battery / Off-Grid / Hybrid / On-Grid comparison
  if (/power cut|light|backup|battery|hybrid|on-grid|off-grid|ongrid|offgrid|which solar|best|बिजली|बैटरी|कट/.test(q)) {
    if (lang === 'hinglish' || lang === 'hi') {
      return `**3 solar types:**\n• **On-Grid:** Sabse sasta aur sabse zyada bill saving (80–90%), bina battery. Power cut me safety ke liye band ho jata hai.\n• **Off-Grid:** Battery wala system — lambe power cut ya bina bijli line ke liye.\n• **Hybrid:** Dono ka fayda — bill bhi kam aur power cut me backup bhi.\nApne ghar ke liye sahi choice jaanne ke liye call karein: **${config.phone}**`;
    }
    return `**3 solar types:**\n• **On-Grid:** Lowest cost & highest bill savings (up to 80–90%), no battery. Turns off automatically during power cuts for safety.\n• **Off-Grid:** Uses solar batteries for areas with long power cuts or no grid line.\n• **Hybrid:** Both bill savings via net meter AND silent battery backup during power cuts.\nNeed help picking? Call **${config.phone}**.`;
  }

  // Price / Cost / Sizing
  if (/price|cost|rate|budget|kw|quote|kimat|daam|kharcha|कितना|कीमत|दाम|खर्च/.test(q)) {
    if (lang === 'hinglish' || lang === 'hi') {
      return `**Andazan ghar solar size aur kharcha (subsidy se pehle):**\n• **1–2 kW:** Bill ₹1,000–₹2,000/month\n• **3 kW:** Bill ₹2,500–₹3,500/month (1 AC ya pump ke liye)\n• **5–10 kW:** Bada ghar / multiple AC\nRough rate lagbhag **₹53,000–₹64,000 per kW** (chhat ke hisab se). Home par **₹78,000 tak subsidy** alag se milti hai.\nFinal pakka rate free roof check ke baad milta hai — tap karein **Free Quote** ya call **${config.phone}**.`;
    }
    return `**Rough home sizing & planning range (before subsidy):**\n• **1–2 kW:** Monthly bill ₹1,000–₹2,000\n• **3 kW:** Monthly bill ₹2,500–₹3,500 (runs lights, fans + 1 AC or pump)\n• **5–10 kW:** Big homes / multiple ACs\nTypical range is roughly **₹53,000–₹64,000 per kW** depending on size and roof type. Homes also get up to **₹78,000 subsidy**.\nExact final quote comes after our free roof visit—tap **Free Quote** or call **${config.phone}**.`;
  }

  // Rain / Cloudy / Monsoon
  if (/rain|cloud|monsoon|weather|barish|badal|मौसम|बारिश|बादल/.test(q)) {
    if (lang === 'hinglish' || lang === 'hi') {
      return `Haan, solar panels **din ki roshni** se kaam karte hain. Gehre badal ya barish me power kam (lagbhag 20–40%) milti hai, par Chhattisgarh ke saaf dinon me poore saal badhiya bijli banti hai.`;
    }
    return `Yes! Solar panels work from **daylight**, not just hot sun. On heavy cloudy or rainy days output is lower (about 20–40%), while sunny winter and summer days in Chhattisgarh deliver strong power year-round.`;
  }

  // Cleaning / Maintenance / Warranty / Fitting time / Space
  if (/clean|wash|mainten|warranty|space|roof|sqft|install|time|days|सफाई|वारंटी|छत|जगह/.test(q)) {
    if (lang === 'hinglish' || lang === 'hi') {
      return `• **Jagah:** Har 1 kW ke liye lagbhag **85–100 sq.ft.** dhoop wali chhat.\n• **Fitting:** Roof check aur approval ke baad **2–4 din** me fitting.\n• **Safai:** Har 10–15 din me subah/shaam saaf paani se halka dho dein.\n• **Warranty:** **25 saal** panel output warranty aur full earthing/safety protection.`;
    }
    return `• **Roof Space:** About **85–100 sq.ft.** sunny shadow-free area per kW.\n• **Fitting Time:** Usually **2–4 days** after roof check and approval.\n• **Cleaning:** Gently rinse with clean water every 10–15 days (morning or evening).\n• **Warranty:** **25-year** panel output warranty with ACDB/DCDB, earthing & lightning protection.`;
  }

  // Contact / WhatsApp / Phone / Instagram
  if (/contact|phone|call|whatsapp|number|instagram|insta|talk|संपर्क|फोन|नंबर/.test(q)) {
    return `**Talk directly to ${config.brandShort}:**\n• **Call:** ${config.phone}\n• **WhatsApp:** ${waUrl}\n• **Instagram:** ${config.instagramHandle}\n• **Office Timing:** ${hours}\n• **Map:** ${mapsUrl}`;
  }

  // Default friendly fallback
  if (lang === 'hinglish' || lang === 'hi') {
    return `Namaste! Main **${config.brandShort}** ke baare me in topics par madad kar sakta hoon: **subsidy, kagaz/documents, price, solar types (On-Grid / Hybrid / Off-Grid), loan, barish/cleaning, ya office map**.\nDirect baat karne ke liye call karein **${config.phone}** ya WhatsApp karein: ${waUrl}`;
  }
  return `Namaste! I can help with **subsidy, documents, rough pricing, solar types (On-Grid / Hybrid / Off-Grid), loans, rainy days, cleaning, and office directions**.\nFor a quick direct answer, call **${config.phone}** or message us on WhatsApp: ${waUrl}`;
}
