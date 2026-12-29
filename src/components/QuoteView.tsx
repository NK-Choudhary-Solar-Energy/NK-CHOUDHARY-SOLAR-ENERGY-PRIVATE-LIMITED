import { useState, useEffect, type FormEvent } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Instagram,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type { QuotePrefill, SiteConfig } from '../types/solar';
import { getOfficeMapsUrl } from '../lib/solarData';
import { submitLeadToFirestore, trackAnalyticsEvent } from '../lib/storage';

interface QuoteViewProps {
  config: SiteConfig;
  prefill: QuotePrefill | null;
  onBack: () => void;
}

const PROPERTY_OPTIONS = [
  'Home',
  'Shop',
  'Factory / Rice Mill',
  'School / Hospital',
  'Farm / Water Pump',
];

const SYSTEM_OPTIONS = [
  'Not Sure — Help Me Choose',
  'On-Grid (Best Bill Saving)',
  'Hybrid (Solar + Battery)',
  'Off-Grid (Only Battery)',
  '2 kW - 3 kW On-Grid Home',
  '5 kW - 10 kW On-Grid / Hybrid',
  '15 kW+ Commercial / Industrial',
];

function mapPrefillProperty(raw?: string): string {
  if (!raw) return 'Home';
  const lower = raw.toLowerCase();
  if (lower.includes('commercial') || lower.includes('industrial') || lower.includes('factory') || lower.includes('mill')) {
    return 'Factory / Rice Mill';
  }
  if (lower.includes('shop')) return 'Shop';
  if (lower.includes('school') || lower.includes('hospital')) return 'School / Hospital';
  if (lower.includes('farm') || lower.includes('pump')) return 'Farm / Water Pump';
  return 'Home';
}

function mapPrefillSystem(raw?: string): string {
  if (!raw) return SYSTEM_OPTIONS[0];
  if (SYSTEM_OPTIONS.includes(raw)) return raw;
  const lower = raw.toLowerCase();
  if (lower.includes('15 kw')) return '15 kW+ Commercial / Industrial';
  if (lower.includes('5 kw') || lower.includes('10 kw')) return '5 kW - 10 kW On-Grid / Hybrid';
  if (lower.includes('2 kw') || lower.includes('3 kw')) return '2 kW - 3 kW On-Grid Home';
  if (lower.includes('hybrid')) return 'Hybrid (Solar + Battery)';
  if (lower.includes('off-grid') || lower.includes('battery')) return 'Off-Grid (Only Battery)';
  if (lower.includes('on-grid')) return 'On-Grid (Best Bill Saving)';
  return SYSTEM_OPTIONS[0];
}

export function QuoteView({ config, prefill, onBack }: QuoteViewProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [property, setProperty] = useState(() => mapPrefillProperty(prefill?.property));
  const [bill, setBill] = useState(() => (prefill?.bill ? String(prefill.bill) : ''));
  const [system, setSystem] = useState(() => mapPrefillSystem(prefill?.system));
  const [notes, setNotes] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedMessage, setSubmittedMessage] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (!prefill) return;
    if (prefill.property) setProperty(mapPrefillProperty(prefill.property));
    if (prefill.bill) setBill(String(prefill.bill));
    if (prefill.system) setSystem(mapPrefillSystem(prefill.system));
  }, [prefill]);

  const mapsUrl = getOfficeMapsUrl(config);
  const telHref = `tel:${config.phone.replace(/\s+/g, '')}`;
  const cleanWa = config.whatsapp.replace(/\D/g, '');

  const buildSummaryText = () => {
    const lines = [
      `Namaste ${config.brandShort}, I want to know the solar price.`,
      `Name: ${name.trim()}`,
      `Phone: ${phone.trim()}`,
      `Village / City: ${city.trim()}`,
      `Place: ${property}`,
      bill.trim() ? `Monthly Bill: ₹${bill.trim()}` : null,
      `Solar Type: ${system}`,
      notes.trim() ? `Extra Details: ${notes.trim()}` : null,
    ].filter(Boolean);
    return lines.join('\n');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }
    if (!city.trim()) {
      setError('Please enter your village or city name.');
      return;
    }

    // Silent honeypot guard for automated bots
    if (honeypot.trim().length > 0) {
      setSubmittedMessage(buildSummaryText());
      return;
    }

    // Light 30-second cooldown to prevent accidental double submits / spam clicks
    try {
      const lastTs = Number(localStorage.getItem('nk_solar_last_quote_ts') || '0');
      if (Date.now() - lastTs < 30_000) {
        setError('Please wait a few seconds before sending another quote request.');
        return;
      }
    } catch {
      // ignore storage restrictions
    }

    setSubmitting(true);
    try {
      await submitLeadToFirestore({
        name: name.trim(),
        phone: phone.trim(),
        city: city.trim(),
        property,
        bill: bill.trim() ? `₹${bill.trim()}` : 'Not given',
        system,
        notes: notes.trim() || undefined,
      });
      try {
        localStorage.setItem('nk_solar_last_quote_ts', String(Date.now()));
      } catch {
        // ignore
      }
      trackAnalyticsEvent('quoteSubmits');
      setSubmittedMessage(buildSummaryText());
    } catch {
      setError(
        'Could not save your form right now. Please check your internet or message us directly on WhatsApp.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    const text = submittedMessage || buildSummaryText();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f9fb] text-[#1e293b]">
      {/* Simple Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#dfe6ed] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-lg border border-[#dfe6ed] bg-white px-3.5 py-2 text-sm font-medium text-[#243447] transition hover:bg-[#eef3f7] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </button>
          <span className="font-display text-sm font-bold text-[#243447] sm:text-base truncate pl-3">
            {config.brandShort}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-8 pb-24 sm:px-6 sm:py-14">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2d7a6d]">
            Free Home &amp; Shop Visit
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#1e293b] sm:text-4xl">
            Ask for Your Solar Price
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#475569]">
            Fill this short form. Our team saves your request immediately and you can also send it on WhatsApp for a faster reply.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Form Column */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-[#dfe6ed] bg-white p-6 shadow-sm sm:p-8">
              {submittedMessage ? (
                <div className="space-y-6">
                  <div className="flex items-start gap-3.5 rounded-xl border border-[#c6e2dc] bg-[#e9f3f1] p-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2d7a6d] text-white">
                      <Check className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#1e293b]">
                        Quote Submitted!
                      </h2>
                      <p className="mt-1 text-sm text-[#334155]">
                        Your enquiry has been saved for our team. Tap <strong>Open WhatsApp &amp; Send</strong> below if you also want an instant WhatsApp chat.
                      </p>
                    </div>
                  </div>

                  <pre className="whitespace-pre-wrap rounded-xl border border-[#dfe6ed] bg-[#f8f9fb] p-4 font-mono text-xs leading-relaxed text-[#243447] sm:text-sm">
                    {submittedMessage}
                  </pre>

                  <div className="flex flex-wrap gap-3">
                    <a
                      href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(submittedMessage)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackAnalyticsEvent('whatsappClicks')}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#2d7a6d] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#236358]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Open WhatsApp &amp; Send
                    </a>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#dfe6ed] bg-white px-5 py-3 text-sm font-semibold text-[#243447] transition hover:bg-[#eef3f7] cursor-pointer"
                    >
                      {copied ? <Check className="h-4 w-4 text-[#2d7a6d]" /> : <Copy className="h-4 w-4" />}
                      {copied ? 'Copied!' : 'Copy Message'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmittedMessage('');
                        setName('');
                        setPhone('');
                        setCity('');
                        setBill('');
                        setNotes('');
                      }}
                      className="inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-[#475569] transition hover:bg-[#eef3f7] hover:text-[#1e293b] cursor-pointer"
                    >
                      Send Another Form
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Invisible honeypot field for spam bots */}
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="quote-website">Website</label>
                    <input
                      id="quote-website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                    />
                  </div>
                  {error && (
                    <div className="rounded-xl border border-[#f5c2b8] bg-[#fef2f0] px-4 py-3 text-sm font-medium text-[#a33327]">
                      {error}
                    </div>
                  )}

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="quote-name" className="mb-1.5 block text-sm font-semibold text-[#243447]">
                        Your Name *
                      </label>
                      <input
                        id="quote-name"
                        type="text"
                        maxLength={100}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Ramesh Verma"
                        className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8f9fb] px-4 py-3 text-base sm:text-sm text-[#1e293b] placeholder-[#64748b] outline-none transition focus:border-[#2d7a6d] focus:bg-white focus:ring-2 focus:ring-[#2d7a6d]/15"
                      />
                    </div>
                    <div>
                      <label htmlFor="quote-phone" className="mb-1.5 block text-sm font-semibold text-[#243447]">
                        Phone Number *
                      </label>
                      <input
                        id="quote-phone"
                        type="tel"
                        maxLength={25}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. 9876543210"
                        className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8f9fb] px-4 py-3 text-base sm:text-sm text-[#1e293b] placeholder-[#64748b] outline-none transition focus:border-[#2d7a6d] focus:bg-white focus:ring-2 focus:ring-[#2d7a6d]/15"
                      />
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="quote-city" className="mb-1.5 block text-sm font-semibold text-[#243447]">
                        Village / City *
                      </label>
                      <input
                        id="quote-city"
                        type="text"
                        maxLength={120}
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="e.g. Bhanwarpur, Mahasamund"
                        className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8f9fb] px-4 py-3 text-base sm:text-sm text-[#1e293b] placeholder-[#64748b] outline-none transition focus:border-[#2d7a6d] focus:bg-white focus:ring-2 focus:ring-[#2d7a6d]/15"
                      />
                    </div>
                    <div>
                      <label htmlFor="quote-bill" className="mb-1.5 block text-sm font-semibold text-[#243447]">
                        Monthly Electricity Bill (₹)
                      </label>
                      <input
                        id="quote-bill"
                        type="number"
                        min={0}
                        value={bill}
                        onChange={(e) => setBill(e.target.value)}
                        placeholder="e.g. 3000"
                        className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8f9fb] px-4 py-3 font-mono text-base sm:text-sm tabular-nums text-[#1e293b] placeholder-[#64748b] outline-none transition focus:border-[#2d7a6d] focus:bg-white focus:ring-2 focus:ring-[#2d7a6d]/15"
                      />
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="quote-property" className="mb-1.5 block text-sm font-semibold text-[#243447]">
                        Where is it for?
                      </label>
                      <select
                        id="quote-property"
                        value={property}
                        onChange={(e) => setProperty(e.target.value)}
                        className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8f9fb] px-4 py-3 text-base sm:text-sm text-[#1e293b] outline-none transition focus:border-[#2d7a6d] focus:bg-white focus:ring-2 focus:ring-[#2d7a6d]/15"
                      >
                        {PROPERTY_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="quote-system" className="mb-1.5 block text-sm font-semibold text-[#243447]">
                        Which Solar Type?
                      </label>
                      <select
                        id="quote-system"
                        value={system}
                        onChange={(e) => setSystem(e.target.value)}
                        className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8f9fb] px-4 py-3 text-base sm:text-sm text-[#1e293b] outline-none transition focus:border-[#2d7a6d] focus:bg-white focus:ring-2 focus:ring-[#2d7a6d]/15"
                      >
                        {SYSTEM_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="quote-notes" className="mb-1.5 block text-sm font-semibold text-[#243447]">
                      Anything Else to Tell Us? (Optional)
                    </label>
                    <textarea
                      id="quote-notes"
                      rows={3}
                      maxLength={600}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. Tin shed roof, need battery backup, best time to call..."
                      className="w-full resize-none rounded-xl border border-[#cbd5e1] bg-[#f8f9fb] px-4 py-3 text-base sm:text-sm text-[#1e293b] placeholder-[#64748b] outline-none transition focus:border-[#2d7a6d] focus:bg-white focus:ring-2 focus:ring-[#2d7a6d]/15"
                    />
                  </div>

                  <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#d9822b] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#c27120] disabled:opacity-60 cursor-pointer"
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      {submitting ? 'Submitting...' : 'Submit Quote Request'}
                    </button>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#dfe6ed] bg-white px-5 py-3.5 text-sm font-medium text-[#243447] transition hover:bg-[#eef3f7] cursor-pointer"
                    >
                      {copied ? <Check className="h-4 w-4 text-[#2d7a6d]" /> : <Copy className="h-4 w-4" />}
                      {copied ? 'Copied!' : 'Copy Details'}
                    </button>
                  </div>

                  <p className="flex items-center gap-2 pt-1 text-xs text-[#64748b]">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#2d7a6d]" />
                    Free roof check and free price estimate. No advance payment needed.
                  </p>
                </form>
              )}
            </div>
          </div>

          {/* Direct Contact Sidebar */}
          <aside className="space-y-5 lg:col-span-5">
            <div className="rounded-2xl border border-[#dfe6ed] bg-white p-6 shadow-sm">
              <h2 className="font-display text-lg font-bold text-[#1e293b]">
                Talk to Us Directly
              </h2>
              <p className="mt-1.5 text-sm text-[#475569]">
                Prefer talking on the phone? Call or message us anytime during office hours.
              </p>

              <div className="mt-5 space-y-3">
                <a
                  href={telHref}
                  onClick={() => trackAnalyticsEvent('callClicks')}
                  className="flex items-center gap-3.5 rounded-xl border border-[#dfe6ed] bg-[#f8f9fb] p-3.5 transition hover:border-[#243447]/30 hover:bg-[#eef3f7]"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#243447] text-white">
                    <Phone className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-[#64748b]">Call Us</div>
                    <div className="font-mono text-sm font-semibold tabular-nums text-[#1e293b]">
                      {config.phone}
                    </div>
                  </div>
                </a>

                <a
                  href={`https://wa.me/${cleanWa}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackAnalyticsEvent('whatsappClicks')}
                  className="flex items-center gap-3.5 rounded-xl border border-[#c6e2dc] bg-[#e9f3f1] p-3.5 transition hover:bg-[#dcece9]"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#2d7a6d] text-white">
                    <MessageCircle className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-[#2d7a6d]">WhatsApp Chat</div>
                    <div className="text-sm font-semibold text-[#1e293b]">Quick reply on WhatsApp</div>
                  </div>
                </a>

                <a
                  href={config.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackAnalyticsEvent('instagramClicks')}
                  className="flex items-center gap-3.5 rounded-xl border border-[#f2dcc2] bg-[#fcf2e6] p-3.5 transition hover:bg-[#f9e8d2]"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#d9822b] text-white">
                    <Instagram className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-[#a35d17]">Instagram</div>
                    <div className="text-sm font-semibold text-[#1e293b]">{config.instagramHandle}</div>
                  </div>
                </a>
              </div>
            </div>

            {/* Office Address + Google Maps Button */}
            <div className="rounded-2xl border border-[#dfe6ed] bg-[#eef3f7] p-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-[#2d7a6d] shadow-xs">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-[#1e293b]">
                    Visit Our Office
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#475569]">
                    {config.address}
                  </p>
                  <p className="mt-1.5 text-xs font-semibold text-[#2d7a6d]">
                    {config.officeHours || 'Open Daily · Call before visiting'}
                  </p>
                </div>
              </div>

              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackAnalyticsEvent('mapClicks')}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#243447] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1b2836]"
              >
                <MapPin className="h-4 w-4 text-[#f5b66e]" />
                Open Office Map
                <ExternalLink className="h-3.5 w-3.5 opacity-80" />
              </a>
              <p className="mt-2 text-center text-xs text-[#64748b]">
                Opens directly in Google Maps for directions
              </p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
