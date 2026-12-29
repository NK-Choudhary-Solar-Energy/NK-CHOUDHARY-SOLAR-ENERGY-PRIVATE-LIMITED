import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  BatteryCharging,
  Building2,
  Check,
  ChevronDown,
  Clock,
  ExternalLink,
  Home,
  Instagram,
  Layers,
  Leaf,
  MapPin,
  Menu,
  MessageCircle,
  Navigation,
  Phone,
  ShieldCheck,
  Sun,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import type {
  AppView,
  AudienceMode,
  CustomerReview,
  QuotePrefill,
  SiteConfig,
} from './types/solar';
import {
  GALLERY_PROJECTS,
  HERO_IMAGE_URL,
  SOLAR_PLANS,
  getOfficeMapsUrl,
  type GalleryProject,
} from './lib/solarData';
import {
  loadApprovedReviews,
  loadRemoteSiteConfig,
  loadSiteConfig,
  trackAnalyticsEvent,
} from './lib/storage';
import { ScrollProgressBar } from './components/ScrollProgressBar';
import { ResilientImage } from './components/ResilientImage';
import { AnimatedCounter } from './components/AnimatedCounter';
import { SolarEnergyFlow } from './components/SolarEnergyFlow';
import { SavingsCalculator } from './components/SavingsCalculator';
import { QuoteView } from './components/QuoteView';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { OwnerEditorModal } from './components/OwnerEditorModal';
import { SupportBotWidget } from './components/SupportBotWidget';
import { CustomerReviewsSection } from './components/CustomerReviewsSection';

const NAV_LINKS = [
  { label: 'Services', id: 'solutions' },
  { label: 'How It Works', id: 'energy-flow' },
  { label: 'Calculator', id: 'calculator' },
  { label: 'Plans', id: 'plans' },
  { label: 'Photos', id: 'projects' },
  { label: 'Reviews', id: 'reviews' },
];

const SIMPLE_PROCESS_STEPS = [
  {
    step: '01',
    title: 'Free Roof Check',
    description:
      'Our team visits your home or shop to check roof space, sunlight, and your electricity bill.',
  },
  {
    step: '02',
    title: 'Price & Subsidy Help',
    description:
      'We give you a clear final price and help fill out your PM Surya Ghar government subsidy form.',
  },
  {
    step: '03',
    title: 'Clean Fitting',
    description:
      'Trained workers fit strong rust-free stands, solar panels, inverter, earthing, and safety switches.',
  },
  {
    step: '04',
    title: 'Net Meter & Support',
    description:
      'We help start your CSPDCL net meter, set up phone tracking, and give full warranty support.',
  },
];

const SIMPLE_FAQS = [
  {
    q: 'How much government subsidy will I get for home solar?',
    a: 'For home rooftop solar in Chhattisgarh, the government gives ₹30,000 for 1 kW, ₹60,000 for 2 kW, and up to ₹78,000 maximum for 3 kW or bigger systems directly into your bank account after meter check.',
  },
  {
    q: 'Which solar type should I pick: On-Grid, Off-Grid, or Hybrid?',
    a: 'Pick On-Grid if your area has good electricity and you want the lowest bill at the lowest cost. Pick Off-Grid if power cuts are very long and you need battery backup. Pick Hybrid if you want both lower bills and battery backup during power cuts.',
  },
  {
    q: 'How much roof space do solar panels need?',
    a: 'You need about 85 to 100 sq.ft. of sunny, shade-free roof for each 1 kW. A normal 3 kW home system easily fits in around 270 to 300 sq.ft.',
  },
  {
    q: 'Will solar work on cloudy or rainy days?',
    a: 'Yes. Solar panels work from daylight, not only hot sun. Power is lower on heavy cloudy days, while sunny winter and summer days in Chhattisgarh give strong power all year round.',
  },
  {
    q: 'How do I reach your office in Bhanwarpur?',
    a: 'Tap any "Open Office Map" button on this page to open our exact office location in Google Maps for easy driving directions.',
  },
  {
    q: 'What does a net meter do to my electricity bill?',
    a: 'A net meter counts extra power your solar sends to the electricity line during the day and power you use at night. You only pay the small balance—often cutting bills by 80% to 90%.',
  },
];

const MARQUEE_ITEMS = [
  'Home & Shop Solar',
  'Up to ₹78,000 Govt. Subsidy',
  'On-Grid · Off-Grid · Hybrid',
  'Free Roof Check in Mahasamund',
  '25-Year Panel Warranty',
  'CSPDCL Net Meter Help',
  'Direct Office Visit in Bhanwarpur',
];

function SunMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="18" cy="18" r="7.5" fill="#d9822b" />
      <g stroke="#d9822b" strokeWidth="2.4" strokeLinecap="round">
        <line x1="18" y1="3.5" x2="18" y2="7" />
        <line x1="18" y1="29" x2="18" y2="32.5" />
        <line x1="3.5" y1="18" x2="7" y2="18" />
        <line x1="29" y1="18" x2="32.5" y2="18" />
        <line x1="7.7" y1="7.7" x2="10.2" y2="10.2" />
        <line x1="25.8" y1="25.8" x2="28.3" y2="28.3" />
        <line x1="28.3" y1="7.7" x2="25.8" y2="10.2" />
        <line x1="10.2" y1="25.8" x2="7.7" y2="28.3" />
      </g>
    </svg>
  );
}

export default function App() {
  const [config, setConfig] = useState<SiteConfig>(() => loadSiteConfig());
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [view, setView] = useState<AppView>('home');
  const [audience, setAudience] = useState<AudienceMode>('residential');
  const [quotePrefill, setQuotePrefill] = useState<QuotePrefill | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [lightboxProject, setLightboxProject] = useState<GalleryProject | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);

  const logoTapRef = useRef<{ count: number; last: number }>({ count: 0, last: 0 });
  const copyTapRef = useRef<{ count: number; last: number }>({ count: 0, last: 0 });
  const visitTrackedRef = useRef(false);

  const mapsUrl = getOfficeMapsUrl(config);
  const telHref = `tel:${config.phone.replace(/\s+/g, '')}`;
  const cleanWa = config.whatsapp.replace(/\D/g, '');
  const waHref = `https://wa.me/${cleanWa}?text=${encodeURIComponent(
    `Namaste ${config.brandShort}, I want information about solar panels.`
  )}`;

  const refreshReviews = useCallback(async () => {
    setReviewsLoading(true);
    const list = await loadApprovedReviews();
    setReviews(list);
    setReviewsLoading(false);
  }, []);

  // Keep SEO title synced with custom brand name if changed
  useEffect(() => {
    document.title = `${config.brandShort} | Clean Rooftop Solar in Mahasamund`;
  }, [config.brandShort]);

  // Load live remote site config and approved reviews from Firestore
  useEffect(() => {
    let active = true;
    void (async () => {
      const [remoteCfg, remoteReviews] = await Promise.all([
        loadRemoteSiteConfig(),
        loadApprovedReviews(),
      ]);
      if (!active) return;
      if (remoteCfg) setConfig(remoteCfg);
      setReviews(remoteReviews);
      setReviewsLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  // Track initial site visit once per session
  useEffect(() => {
    if (!visitTrackedRef.current) {
      visitTrackedRef.current = true;
      trackAnalyticsEvent('visits');
    }
  }, []);

  // Support #analytics and #owner-edit hash routing
  useEffect(() => {
    const syncHash = () => {
      const hash = window.location.hash.toLowerCase();
      if (hash === '#analytics') {
        setView('analytics');
      } else if (hash === '#owner-edit') {
        setEditorOpen(true);
      }
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const handleOpenQuote = (prefill?: QuotePrefill) => {
    setQuotePrefill(prefill ?? null);
    trackAnalyticsEvent('quoteViews');
    setView('quote');
    setMobileMenuOpen(false);
  };

  const handleBackHome = () => {
    setView('home');
    if (window.location.hash === '#analytics') {
      window.history.replaceState(null, '', window.location.pathname);
    }
  };

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Hidden 5-tap Sun Logo trigger → Owner Analytics
  const handleSunLogoTap = () => {
    const now = Date.now();
    if (now - logoTapRef.current.last > 1800) {
      logoTapRef.current = { count: 1, last: now };
    } else {
      logoTapRef.current = { count: logoTapRef.current.count + 1, last: now };
    }
    if (logoTapRef.current.count >= 5) {
      logoTapRef.current = { count: 0, last: 0 };
      setView('analytics');
      return;
    }
    if (view !== 'home') {
      handleBackHome();
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Hidden 5-tap Copyright trigger → Owner Site Editor
  const handleCopyrightTap = () => {
    const now = Date.now();
    if (now - copyTapRef.current.last > 1800) {
      copyTapRef.current = { count: 1, last: now };
    } else {
      copyTapRef.current = { count: copyTapRef.current.count + 1, last: now };
    }
    if (copyTapRef.current.count >= 5) {
      copyTapRef.current = { count: 0, last: 0 };
      setEditorOpen(true);
    }
  };

  if (view === 'analytics') {
    return (
      <>
        <AnalyticsDashboard
          config={config}
          onBack={handleBackHome}
          onReviewsChanged={() => void refreshReviews()}
        />
        <OwnerEditorModal
          open={editorOpen}
          config={config}
          onClose={() => setEditorOpen(false)}
          onSaved={setConfig}
        />
      </>
    );
  }

  if (view === 'quote') {
    return (
      <>
        <QuoteView config={config} prefill={quotePrefill} onBack={handleBackHome} />
        <SupportBotWidget config={config} onOpenQuote={() => handleOpenQuote()} />
        <OwnerEditorModal
          open={editorOpen}
          config={config}
          onClose={() => setEditorOpen(false)}
          onSaved={setConfig}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-[#f8f9fb] text-[#1e293b]">
      <ScrollProgressBar />

      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#dfe6ed]/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          {/* Zone 1: Brand (5-tap Sun Logo → Analytics) */}
          <button
            type="button"
            onClick={handleSunLogoTap}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
            title={config.companyName}
          >
            <SunMark className="h-8 w-8 shrink-0" />
            <span className="font-display text-base font-bold tracking-tight text-[#243447] sm:text-lg">
              {config.brandShort}
            </span>
          </button>

          {/* Zone 2: Single-line Nav Links */}
          <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary navigation">
            {NAV_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => scrollToSection(link.id)}
                className="text-sm font-medium text-[#475569] transition hover:text-[#243447] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 Primary CTA + Mobile/Tablet Hamburger */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenQuote()}
              className="hidden items-center gap-1.5 rounded-xl bg-[#d9822b] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#c27120] whitespace-nowrap shrink-0 sm:inline-flex cursor-pointer"
            >
              Free Quote
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#dfe6ed] bg-white text-[#243447] transition hover:bg-[#eef3f7] lg:hidden cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22 }}
              className="overflow-hidden border-t border-[#dfe6ed] bg-white lg:hidden"
            >
              <div className="space-y-1 px-4 py-4">
                {NAV_LINKS.map((link) => (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => scrollToSection(link.id)}
                    className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold text-[#243447] hover:bg-[#eef3f7] cursor-pointer"
                  >
                    {link.label}
                    <ArrowRight className="h-4 w-4 text-[#64748b]" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => scrollToSection('office-map')}
                  className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold text-[#2d7a6d] hover:bg-[#e9f3f1] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Office Map
                  </span>
                  <ExternalLink className="h-4 w-4" />
                </button>
                <div className="grid grid-cols-2 gap-2.5 pt-3">
                  <button
                    type="button"
                    onClick={() => handleOpenQuote()}
                    className="rounded-xl bg-[#d9822b] px-4 py-3 text-sm font-semibold text-white hover:bg-[#c27120] cursor-pointer"
                  >
                    Free Quote
                  </button>
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      trackAnalyticsEvent('mapClicks');
                      setMobileMenuOpen(false);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#243447] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1b2836]"
                  >
                    <MapPin className="h-4 w-4 text-[#f5b66e]" />
                    Open Map
                  </a>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main>
        {/* Hero Section — Soft Daylight Horizon */}
        <section className="horizon-wash-bg relative overflow-hidden pb-12 pt-8 sm:pb-24 sm:pt-16">
          {/* Subtle decorative contour arc */}
          <svg
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 w-full text-[#f8f9fb] sm:h-28"
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0,70 C360,125 1080,10 1440,68 L1440,120 L0,120 Z"
              fill="currentColor"
            />
          </svg>

          <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
              {/* Left Copy */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55 }}
                className="lg:col-span-7"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2d7a6d] sm:text-xs sm:tracking-[0.14em]">
                  Mahasamund &amp; Chhattisgarh · On-Grid · Off-Grid · Hybrid
                </p>
                <h1 className="mt-2.5 font-display text-[2rem] font-bold leading-[1.13] tracking-tight text-[#1e293b] sm:mt-3 sm:text-5xl lg:text-[3.4rem]">
                  Power Your Home &amp; Shop with Clean Solar
                </h1>
                <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-[#475569] sm:mt-5 sm:text-lg">
                  {config.subtext}
                </p>

                {/* Primary & Simple Local Action Buttons — 2x2 grid on phones */}
                <div className="mt-6 grid grid-cols-2 gap-2.5 sm:mt-8 sm:flex sm:flex-wrap sm:gap-3">
                  <button
                    type="button"
                    onClick={() => handleOpenQuote()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#d9822b] px-3.5 py-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#c27120] sm:gap-2 sm:px-6 sm:py-3.5 sm:text-sm cursor-pointer"
                  >
                    Free Visit &amp; Price
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                  </button>

                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackAnalyticsEvent('whatsappClicks')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2d7a6d] px-3.5 py-3 text-xs font-semibold text-white shadow-xs transition hover:bg-[#236358] sm:gap-2 sm:px-5 sm:py-3.5 sm:text-sm"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" />
                    WhatsApp Us
                  </a>

                  <a
                    href={telHref}
                    onClick={() => trackAnalyticsEvent('callClicks')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-3 text-xs font-semibold text-[#243447] transition hover:bg-[#eef3f7] sm:gap-2 sm:px-5 sm:py-3.5 sm:text-sm"
                  >
                    <Phone className="h-4 w-4 shrink-0 text-[#243447]" />
                    Call Us
                  </a>

                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackAnalyticsEvent('mapClicks')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-3 text-xs font-semibold text-[#243447] transition hover:border-[#2d7a6d] hover:bg-[#e9f3f1] hover:text-[#1f5c52] sm:gap-2 sm:px-5 sm:py-3.5 sm:text-sm"
                  >
                    <MapPin className="h-4 w-4 shrink-0 text-[#d9822b]" />
                    Office Map
                    <ExternalLink className="h-3 w-3 shrink-0 opacity-70 sm:h-3.5 sm:w-3.5" />
                  </a>
                </div>

                {/* Quick Audience Jump */}
                <div className="mt-7 flex flex-wrap items-center gap-3 text-sm text-[#475569]">
                  <span className="font-medium">Show solar for:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAudience('residential');
                      scrollToSection('calculator');
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      audience === 'residential'
                        ? 'border-[#243447] bg-[#243447] text-white'
                        : 'border-[#cbd5e1] bg-white text-[#243447] hover:bg-[#eef3f7]'
                    }`}
                  >
                    <Home className="h-3.5 w-3.5" />
                    For Home
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAudience('commercial');
                      scrollToSection('calculator');
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      audience === 'commercial'
                        ? 'border-[#243447] bg-[#243447] text-white'
                        : 'border-[#cbd5e1] bg-white text-[#243447] hover:bg-[#eef3f7]'
                    }`}
                  >
                    <Building2 className="h-3.5 w-3.5" />
                    For Shop / Factory
                  </button>
                </div>
              </motion.div>

              {/* Right Hero Image */}
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6, delay: 0.1 }}
                className="lg:col-span-5"
              >
                <div className="relative overflow-hidden rounded-3xl border border-[#dfe6ed] bg-white p-2.5 shadow-xl shadow-[#243447]/8">
                  <div className="overflow-hidden rounded-2xl aspect-[4/3]">
                    <ResilientImage
                      src={HERO_IMAGE_URL}
                      alt="Clean rooftop solar panels under bright daylight sky"
                      fallbackTone="forest"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3 px-2 pb-1">
                    <div>
                      <p className="text-xs font-semibold text-[#2d7a6d]">
                        Local Office · Bhanwarpur
                      </p>
                      <p className="text-sm font-bold text-[#1e293b]">
                        Free Site Visit &amp; Subsidy Help
                      </p>
                    </div>
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackAnalyticsEvent('mapClicks')}
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef3f7] text-[#243447] transition hover:bg-[#243447] hover:text-white"
                      aria-label="Open office location in Google Maps"
                      title="Open Office Map"
                    >
                      <Navigation className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Elevated 4-Column Trust Strip */}
            <div className="mt-8 sm:mt-12 grid grid-cols-2 gap-4 rounded-2xl border border-[#dfe6ed] bg-white p-4 shadow-md shadow-[#243447]/5 sm:grid-cols-4 sm:p-6">
              <div className="space-y-0.5 sm:space-y-1">
                <div className="font-mono text-xl font-bold tabular-nums text-[#243447] sm:text-3xl">
                  <AnimatedCounter target={90} suffix="%" />
                </div>
                <p className="text-xs font-medium text-[#64748b] sm:text-sm">
                  Lower Electricity Bills
                </p>
              </div>
              <div className="space-y-0.5 sm:space-y-1">
                <div className="font-mono text-xl font-bold tabular-nums text-[#2d7a6d] sm:text-3xl">
                  <AnimatedCounter target={78000} prefix="₹" formatIndian />
                </div>
                <p className="text-xs font-medium text-[#64748b] sm:text-sm">
                  Max Home Subsidy
                </p>
              </div>
              <div className="space-y-0.5 sm:space-y-1">
                <div className="font-mono text-xl font-bold tabular-nums text-[#d9822b] sm:text-3xl">
                  <AnimatedCounter target={25} suffix=" Yrs" />
                </div>
                <p className="text-xs font-medium text-[#64748b] sm:text-sm">
                  Panel Output Warranty
                </p>
              </div>
              <div className="space-y-0.5 sm:space-y-1">
                <div className="font-mono text-xl font-bold tabular-nums text-[#243447] sm:text-3xl">
                  3–4 Yrs
                </div>
                <p className="text-xs font-medium text-[#64748b] sm:text-sm">
                  Typical Money Back
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Gentle Marquee Strip */}
        <div className="overflow-hidden border-y border-[#dfe6ed] bg-white py-3.5">
          <div className="marquee-track flex w-max items-center gap-8 whitespace-nowrap">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className="inline-flex items-center gap-8 text-sm font-medium text-[#475569]"
              >
                <span>{item}</span>
                <span className="h-1.5 w-1.5 rounded-full bg-[#d9822b]" aria-hidden="true" />
              </span>
            ))}
          </div>
        </div>

        {/* Services Bento Grid */}
        <section id="solutions" className="scroll-mt-20 py-16 sm:py-22">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2d7a6d]">
                What We Do
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#1e293b] sm:text-4xl">
                Our Solar Services
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#475569]">
                Simple, strong solar setups for homes, shops, farms, rice mills, schools, and factories across Chhattisgarh.
              </p>
            </div>

            <div className="mt-10 grid gap-5 lg:grid-cols-12">
              {/* Home Solar Feature */}
              <div className="flex flex-col justify-between rounded-2xl border border-[#dfe6ed] bg-white p-7 shadow-xs lg:col-span-6">
                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#fcf2e6] text-[#d9822b]">
                    <Home className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 font-display text-2xl font-bold text-[#1e293b]">
                    Govt. Subsidy for Home Solar
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#475569] sm:text-base">
                    Run your fans, fridge, TV, water pump, and ACs with sunlight. Under PM Surya Ghar, homes get ₹30,000 for 1 kW, ₹60,000 for 2 kW, and ₹78,000 for 3 kW+ directly in their bank account.
                  </p>
                </div>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#eef3f7] pt-5">
                  <span className="text-xs font-semibold text-[#2d7a6d]">
                    Best for bills of ₹1,500 – ₹10,000/month
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenQuote({ property: 'Home', system: '2 kW - 3 kW On-Grid Home' })}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#d9822b] hover:text-[#b5661a] cursor-pointer"
                  >
                    Ask Home Price
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Shop / Factory Feature */}
              <div className="flex flex-col justify-between rounded-2xl border border-[#dfe6ed] bg-[#eef3f7] p-7 lg:col-span-6">
                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#243447] text-white">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 font-display text-2xl font-bold text-[#1e293b]">
                    Solar for Shops, Mills &amp; Factories
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#475569] sm:text-base">
                    Save big on daytime power bills for rice mills, petrol pumps, schools, hospitals, cold storage, and big shops. We fit panels on RCC roofs, tin sheds, or open ground.
                  </p>
                </div>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#d8e1ea] pt-5">
                  <span className="text-xs font-semibold text-[#243447]">
                    15 kW to 200 kW+ · Fast payback
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenQuote({ property: 'Factory / Rice Mill', system: '15 kW+ Commercial / Industrial' })}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#243447] hover:text-[#0f172a] cursor-pointer"
                  >
                    Book Free Visit
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* 3 Solar Types */}
              <div className="rounded-2xl border border-[#dfe6ed] bg-white p-6 shadow-xs lg:col-span-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e9f3f1] text-[#2d7a6d]">
                  <Zap className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-[#1e293b]">
                  On-Grid Solar
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                  Connected to the electricity line. Lowest cost and biggest monthly bill savings. No battery needed.
                </p>
              </div>

              <div className="rounded-2xl border border-[#dfe6ed] bg-white p-6 shadow-xs lg:col-span-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fcf2e6] text-[#d9822b]">
                  <BatteryCharging className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-[#1e293b]">
                  Off-Grid (Battery)
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                  Works with solar batteries even where there is no electricity line or power cuts last for many hours.
                </p>
              </div>

              <div className="rounded-2xl border border-[#dfe6ed] bg-white p-6 shadow-xs lg:col-span-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef3f7] text-[#243447]">
                  <Layers className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-[#1e293b]">
                  Hybrid (Both)
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                  Best of both worlds: lowers your monthly bill through net metering AND keeps lights on during power cuts.
                </p>
              </div>
            </div>

            {/* Gentle Eco-Impact Strip */}
            <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#c6e2dc] bg-[#e9f3f1] px-6 py-5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3.5 sm:items-center">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2d7a6d] text-white">
                  <Leaf className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="font-display text-base font-bold text-[#1e293b]">
                    Clean Sunlight, Cleaner Chhattisgarh
                  </h4>
                  <p className="text-sm text-[#334155]">
                    A single 3 kW home solar plant saves as much clean air as planting over 150 trees every year.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => scrollToSection('calculator')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#2d7a6d] shadow-xs transition hover:bg-[#dcece9] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Check My Savings
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Interactive Energy Flow Simulator */}
        <SolarEnergyFlow />

        {/* Savings Calculator */}
        <SavingsCalculator
          audience={audience}
          onAudienceChange={setAudience}
          onRequestQuote={({ bill, capacityKw, property }) =>
            handleOpenQuote({
              bill,
              property,
              system: `${capacityKw} kW Solar System`,
            })
          }
        />

        {/* 3-Tier Plans */}
        <section id="plans" className="scroll-mt-20 border-t border-[#dfe6ed] bg-white py-16 sm:py-22">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2d7a6d]">
                Popular Options
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#1e293b] sm:text-4xl">
                Simple solar plans for every budget
              </h2>
              <p className="mt-3 text-base text-[#475569]">
                Pick a size close to your monthly bill. We confirm the exact size after our free roof visit.
              </p>
            </div>

            <div className="mt-12 grid gap-6 lg:grid-cols-3">
              {SOLAR_PLANS.map((plan) => {
                const isFeatured = Boolean(plan.featured);
                return (
                  <div
                    key={plan.id}
                    className={`flex flex-col justify-between rounded-2xl border p-7 transition ${
                      isFeatured
                        ? 'border-[#243447] bg-[#243447] text-white shadow-xl shadow-[#243447]/15'
                        : 'border-[#dfe6ed] bg-[#f8f9fb] text-[#1e293b] shadow-xs hover:border-[#cbd5e1]'
                    }`}
                  >
                    <div>
                      <p
                        className={`text-xs font-semibold uppercase tracking-[0.12em] ${
                          isFeatured ? 'text-[#f5b66e]' : 'text-[#2d7a6d]'
                        }`}
                      >
                        {plan.tierLabel}
                      </p>
                      <h3 className="mt-2 font-display text-2xl font-bold">
                        {plan.title}
                      </h3>
                      <p
                        className={`mt-2 text-sm leading-relaxed ${
                          isFeatured ? 'text-[#d4dde7]' : 'text-[#475569]'
                        }`}
                      >
                        {plan.subtitle}
                      </p>

                      <div
                        className={`mt-5 rounded-xl border p-3.5 ${
                          isFeatured
                            ? 'border-white/15 bg-white/8'
                            : 'border-[#dfe6ed] bg-white'
                        }`}
                      >
                        <div className="text-xs font-semibold text-[#d9822b]">
                          {plan.subsidyNote}
                        </div>
                        <div
                          className={`mt-1.5 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs tabular-nums ${
                            isFeatured ? 'text-[#e2e8f0]' : 'text-[#334155]'
                          }`}
                        >
                          <span>Size: {plan.capacityRange}</span>
                          <span>·</span>
                          <span>{plan.dailyOutput}</span>
                        </div>
                      </div>

                      <ul className="mt-6 space-y-3">
                        {plan.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2.5 text-sm">
                            <Check
                              className={`mt-0.5 h-4 w-4 shrink-0 ${
                                isFeatured ? 'text-[#f5b66e]' : 'text-[#2d7a6d]'
                              }`}
                            />
                            <span className={isFeatured ? 'text-[#e7edf4]' : 'text-[#334155]'}>
                              {feat}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleOpenQuote({
                          system: plan.quoteValue,
                          property: plan.audience === 'commercial' ? 'Factory / Rice Mill' : 'Home',
                        })
                      }
                      className={`mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold transition cursor-pointer ${
                        isFeatured
                          ? 'bg-[#d9822b] text-white hover:bg-[#c27120]'
                          : 'bg-[#243447] text-white hover:bg-[#1b2836]'
                      }`}
                    >
                      {plan.ctaLabel}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Photos & 4-Step Process */}
        <section id="projects" className="scroll-mt-20 border-t border-[#dfe6ed] bg-[#f8f9fb] py-16 sm:py-22">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2d7a6d]">
                  Our Work
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#1e293b] sm:text-4xl">
                  Photos of Solar Work
                </h2>
              </div>
              <p className="max-w-md text-sm text-[#475569]">
                Strong stands, neat wiring, and full safety checks on every home and business roof.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {GALLERY_PROJECTS.map((project) => (
                <article
                  key={project.id}
                  className="group overflow-hidden rounded-2xl border border-[#dfe6ed] bg-white shadow-xs transition hover:shadow-md"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#eef3f7]">
                    <ResilientImage
                      src={project.imageUrl}
                      alt={project.alt}
                      fallbackTone={project.fallbackTone}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-5">
                    <p className="text-xs font-semibold text-[#2d7a6d]">
                      {project.category} · {project.specs.split('·')[0].trim()}
                    </p>
                    <h3 className="mt-1 font-display text-lg font-bold text-[#1e293b]">
                      {project.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setLightboxProject(project)}
                      className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#d9822b] hover:text-[#b5661a] cursor-pointer"
                    >
                      See details
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {/* Direct Instagram Link for Real Customer Photos */}
            <div className="mt-7 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#f2dcc2] bg-[#fcf2e6] p-5 sm:flex-row sm:items-center sm:px-6">
              <div>
                <h3 className="font-display text-base font-bold text-[#1e293b]">
                  See Our Latest Real Photos &amp; Videos
                </h3>
                <p className="mt-0.5 text-sm text-[#5c4b37]">
                  We share new home &amp; shop solar installations regularly on Instagram ({config.instagramHandle}).
                </p>
              </div>
              <a
                href={config.instagram}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackAnalyticsEvent('instagramClicks')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#d9822b] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#c27120] whitespace-nowrap shrink-0"
              >
                <Instagram className="h-4 w-4" />
                View on Instagram
                <ExternalLink className="h-3.5 w-3.5 opacity-85" />
              </a>
            </div>

            {/* 4 Easy Steps */}
            <div className="mt-16 rounded-3xl border border-[#dfe6ed] bg-white p-6 shadow-xs sm:p-10">
              <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#d9822b]">
                    How We Install
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-bold text-[#1e293b] sm:text-3xl">
                    4 Simple Steps to Go Solar
                  </h3>
                </div>
                <span className="inline-flex items-center gap-2 text-xs font-medium text-[#64748b]">
                  <Wrench className="h-4 w-4 text-[#2d7a6d]" />
                  End-to-end help from our local team
                </span>
              </div>

              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {SIMPLE_PROCESS_STEPS.map((item) => (
                  <div key={item.step} className="space-y-2.5">
                    <span className="font-mono text-sm font-bold text-[#d9822b]">
                      {item.step}
                    </span>
                    <h4 className="font-display text-lg font-bold text-[#1e293b]">
                      {item.title}
                    </h4>
                    <p className="text-sm leading-relaxed text-[#475569]">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Live Approved Customer Reviews */}
        <CustomerReviewsSection reviews={reviews} loading={reviewsLoading} />

        {/* Simple FAQ Accordion */}
        <section className="border-t border-[#dfe6ed] bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2d7a6d]">
                Common Questions
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#1e293b] sm:text-4xl">
                Questions People Ask Us
              </h2>
            </div>

            <div className="mt-10 divide-y divide-[#dfe6ed] rounded-2xl border border-[#dfe6ed] bg-[#f8f9fb]">
              {SIMPLE_FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={faq.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-white/70 sm:px-6 sm:py-5 cursor-pointer"
                    >
                      <span className="font-display text-base font-bold text-[#1e293b]">
                        {faq.q}
                      </span>
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-[#64748b] transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#d9822b]' : ''
                        }`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22 }}
                          className="overflow-hidden"
                        >
                          <p className="px-5 pb-5 text-sm leading-relaxed text-[#475569] sm:px-6">
                            {faq.a}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Dedicated "Visit Our Office" Google Map Section */}
        <section id="office-map" className="scroll-mt-20 border-t border-[#dfe6ed] bg-[#eef3f7]/70 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="overflow-hidden rounded-3xl border border-[#dfe6ed] bg-white shadow-sm">
              <div className="grid lg:grid-cols-12">
                {/* Left Office Details + Clear Simple Buttons */}
                <div className="flex flex-col justify-between p-7 sm:p-10 lg:col-span-6">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2d7a6d]">
                      Find Us Easily
                    </p>
                    <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#1e293b]">
                      Visit Our Office
                    </h2>
                    <p className="mt-2 text-base text-[#475569]">
                      Come talk to us in person in Bhanwarpur, Mahasamund.
                    </p>

                    <div className="mt-6 space-y-4">
                      <div className="flex items-start gap-3.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fcf2e6] text-[#d9822b]">
                          <MapPin className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="text-xs font-semibold uppercase tracking-wider text-[#64748b]">
                            Office Address
                          </div>
                          <p className="mt-0.5 text-sm leading-relaxed text-[#1e293b]">
                            {config.address}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e9f3f1] text-[#2d7a6d]">
                          <Phone className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="text-xs font-semibold uppercase tracking-wider text-[#64748b]">
                            Phone Number
                          </div>
                          <a
                            href={telHref}
                            onClick={() => trackAnalyticsEvent('callClicks')}
                            className="mt-0.5 inline-block font-mono text-base font-semibold tabular-nums text-[#243447] hover:text-[#d9822b]"
                          >
                            {config.phone}
                          </a>
                        </div>
                      </div>

                      <div className="flex items-start gap-3.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eef3f7] text-[#243447]">
                          <Clock className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="text-xs font-semibold uppercase tracking-wider text-[#64748b]">
                            Office Timing
                          </div>
                          <p className="mt-0.5 text-sm font-medium text-[#1e293b]">
                            {config.officeHours || 'Open Daily · Call before visiting'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-7 space-y-3">
                    <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-3">
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => trackAnalyticsEvent('mapClicks')}
                        className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#243447] px-6 py-3.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#1b2836]"
                      >
                        <MapPin className="h-4 w-4 text-[#f5b66e]" />
                        Open Office Map
                        <ExternalLink className="h-4 w-4 opacity-80" />
                      </a>

                      <a
                        href={telHref}
                        onClick={() => trackAnalyticsEvent('callClicks')}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#cbd5e1] bg-white px-4 py-3 text-sm font-semibold text-[#243447] transition hover:bg-[#eef3f7] sm:px-5 sm:py-3.5"
                      >
                        <Phone className="h-4 w-4 shrink-0" />
                        Call Us
                      </a>

                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => trackAnalyticsEvent('whatsappClicks')}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#c6e2dc] bg-[#e9f3f1] px-4 py-3 text-sm font-semibold text-[#215c52] transition hover:bg-[#dcece9] sm:px-5 sm:py-3.5"
                      >
                        <MessageCircle className="h-4 w-4 shrink-0" />
                        WhatsApp Us
                      </a>
                    </div>
                    <p className="text-xs text-[#64748b]">
                      Opens directly in Google Maps for directions.
                    </p>
                  </div>
                </div>

                {/* Right Clickable Stylized Visual Location Card */}
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackAnalyticsEvent('mapClicks')}
                  className="group relative flex min-h-[300px] flex-col items-center justify-center overflow-hidden border-t border-[#dfe6ed] bg-[#e7eff4] p-8 text-center lg:col-span-6 lg:border-l lg:border-t-0"
                  aria-label="Open NK Choudhary Solar office location in Google Maps"
                >
                  {/* Clean vector road/block preview pattern (clearly stylized preview, NOT a live map tile) */}
                  <svg
                    viewBox="0 0 600 400"
                    className="pointer-events-none absolute inset-0 h-full w-full opacity-75 transition duration-500 group-hover:scale-105"
                    preserveAspectRatio="xMidYMid slice"
                    aria-hidden="true"
                  >
                    <rect width="600" height="400" fill="#e7eff4" />
                    {/* Soft green fields/parks */}
                    <rect x="40" y="36" width="160" height="90" rx="14" fill="#d9eae5" />
                    <rect x="410" y="255" width="150" height="105" rx="14" fill="#d9eae5" />
                    <rect x="370" y="45" width="120" height="75" rx="12" fill="#edf2f6" />
                    <rect x="75" y="245" width="145" height="95" rx="12" fill="#edf2f6" />
                    {/* Roads */}
                    <path d="M-20,210 C150,190 310,235 620,185" fill="none" stroke="#ffffff" strokeWidth="18" />
                    <path d="M-20,210 C150,190 310,235 620,185" fill="none" stroke="#cbd8e2" strokeWidth="2" strokeDasharray="8 8" />
                    <path d="M295,-20 C285,120 325,250 280,420" fill="none" stroke="#ffffff" strokeWidth="16" />
                    <path d="M120,-10 L210,410" fill="none" stroke="#f5f8fa" strokeWidth="8" />
                    <path d="M460,-10 L390,410" fill="none" stroke="#f5f8fa" strokeWidth="8" />
                    <path d="M0,120 L600,150" fill="none" stroke="#f5f8fa" strokeWidth="7" />
                    {/* Compass ring */}
                    <circle cx="300" cy="195" r="56" fill="#d9822b" fillOpacity="0.12" />
                    <circle cx="300" cy="195" r="32" fill="#d9822b" fillOpacity="0.18" />
                  </svg>

                  {/* Center Pin Badge */}
                  <div className="relative z-10 flex flex-col items-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-[#d9822b] text-white shadow-lg transition duration-300 group-hover:-translate-y-1">
                      <MapPin className="h-7 w-7" />
                    </div>
                    <div className="mt-4 rounded-2xl border border-[#dfe6ed] bg-white/95 px-5 py-3 shadow-md backdrop-blur-xs">
                      <div className="font-display text-base font-bold text-[#1e293b]">
                        {config.brandShort}
                      </div>
                      <div className="mt-0.5 text-xs font-medium text-[#475569]">
                        Bhanwarpur, Mahasamund · 493558
                      </div>
                      <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2d7a6d]">
                        Tap to open in Google Maps
                        <ExternalLink className="h-3.5 w-3.5" />
                      </div>
                    </div>
                  </div>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Warm Connect Strip */}
        <section className="border-t border-[#f2dcc2] bg-[#fcf2e6] py-12">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#1e293b]">
                Have a question? We are happy to help.
              </h2>
              <p className="mt-1 text-sm text-[#5c4b37]">
                Message us on WhatsApp or see our latest photos and updates on Instagram.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackAnalyticsEvent('whatsappClicks')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2d7a6d] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#236358]"
              >
                <MessageCircle className="h-4 w-4" />
                Chat on WhatsApp
              </a>
              <a
                href={config.instagram}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackAnalyticsEvent('instagramClicks')}
                className="inline-flex items-center gap-2 rounded-xl border border-[#e3c49d] bg-white px-5 py-3 text-sm font-semibold text-[#8c4f13] transition hover:bg-[#fdf8f1]"
              >
                <Instagram className="h-4 w-4" />
                Follow on Instagram
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Soft Slate Footer */}
      <footer className="bg-[#243447] text-[#dce4ec]">
        <div className="mx-auto max-w-6xl px-4 pt-12 pb-24 sm:px-6 sm:py-14">
          <div className="grid gap-10 md:grid-cols-12">
            {/* Brand Column */}
            <div className="md:col-span-5">
              <div className="flex items-center gap-2.5">
                <Sun className="h-6 w-6 text-[#f5b66e]" />
                <span className="font-display text-lg font-bold text-white">
                  {config.companyName}
                </span>
              </div>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#b9c7d6]">
                {config.address}
              </p>
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#74c4b5]">
                <Clock className="h-3.5 w-3.5" />
                {config.officeHours || 'Open Daily · Call before visiting'}
              </p>
              <p className="mt-1.5 font-mono text-xs text-[#94a7bb]">
                CIN: {config.cin}
              </p>
            </div>

            {/* Quick Links */}
            <div className="md:col-span-3">
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#f5b66e]">
                Explore
              </h3>
              <ul className="mt-3 space-y-2 text-sm">
                {NAV_LINKS.map((link) => (
                  <li key={link.id}>
                    <button
                      type="button"
                      onClick={() => scrollToSection(link.id)}
                      className="text-[#cbd6e2] transition hover:text-white cursor-pointer"
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    onClick={() => handleOpenQuote()}
                    className="text-[#cbd6e2] transition hover:text-white cursor-pointer"
                  >
                    Free Quote
                  </button>
                </li>
              </ul>
            </div>

            {/* Direct Contact */}
            <div className="md:col-span-4">
              <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#f5b66e]">
                Contact &amp; Directions
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm">
                <li>
                  <a
                    href={telHref}
                    onClick={() => trackAnalyticsEvent('callClicks')}
                    className="inline-flex items-center gap-2 text-[#cbd6e2] transition hover:text-white"
                  >
                    <Phone className="h-4 w-4 text-[#f5b66e]" />
                    <span className="font-mono tabular-nums">{config.phone}</span>
                  </a>
                </li>
                <li>
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackAnalyticsEvent('whatsappClicks')}
                    className="inline-flex items-center gap-2 text-[#cbd6e2] transition hover:text-white"
                  >
                    <MessageCircle className="h-4 w-4 text-[#74c4b5]" />
                    WhatsApp Us
                  </a>
                </li>
                <li>
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackAnalyticsEvent('mapClicks')}
                    className="inline-flex items-center gap-2 font-medium text-white transition hover:text-[#f5b66e]"
                  >
                    <MapPin className="h-4 w-4 text-[#f5b66e]" />
                    Open in Google Maps
                    <ExternalLink className="h-3.5 w-3.5 opacity-75" />
                  </a>
                </li>
                <li>
                  <a
                    href={config.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackAnalyticsEvent('instagramClicks')}
                    className="inline-flex items-center gap-2 text-[#cbd6e2] transition hover:text-white"
                  >
                    <Instagram className="h-4 w-4 text-[#f5b66e]" />
                    {config.instagramHandle}
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-[#9fb0c2] sm:flex-row sm:items-center">
            {/* Hidden 5-tap Copyright trigger → Owner Site Editor */}
            <button
              type="button"
              onClick={handleCopyrightTap}
              className="text-left transition hover:text-white cursor-default"
            >
              © {new Date().getFullYear()} {config.companyName}. All rights reserved.
            </button>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#74c4b5]" />
              PM Surya Ghar &amp; Commercial Solar Experts
            </span>
          </div>
        </div>
      </footer>

      {/* Project Photo Lightbox Modal */}
      <AnimatePresence>
        {lightboxProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxProject(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e293b]/70 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label={lightboxProject.title}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-[#dfe6ed] bg-white shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setLightboxProject(null)}
                aria-label="Close photo details"
                className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#1e293b] shadow-md transition hover:bg-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="aspect-[16/10] bg-[#eef3f7]">
                <ResilientImage
                  src={lightboxProject.imageUrl}
                  alt={lightboxProject.alt}
                  fallbackTone={lightboxProject.fallbackTone}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-6">
                <p className="text-xs font-semibold text-[#2d7a6d]">
                  {lightboxProject.category} · {lightboxProject.specs}
                </p>
                <h3 className="mt-1 font-display text-2xl font-bold text-[#1e293b]">
                  {lightboxProject.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#475569]">
                  {lightboxProject.description}
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const title = lightboxProject.title;
                      setLightboxProject(null);
                      handleOpenQuote({ system: title });
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#d9822b] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#c27120] cursor-pointer"
                  >
                    Ask Price for Similar Work
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxProject(null)}
                    className="rounded-xl border border-[#dfe6ed] bg-white px-4 py-2.5 text-sm font-medium text-[#475569] hover:bg-[#eef3f7] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Customer Support Bot */}
      <SupportBotWidget config={config} onOpenQuote={() => handleOpenQuote()} />

      {/* Owner Site Editor Modal (Hidden 5-tap on Copyright or #owner-edit) */}
      <OwnerEditorModal
        open={editorOpen}
        config={config}
        onClose={() => setEditorOpen(false)}
        onSaved={setConfig}
      />
    </div>
  );
}
