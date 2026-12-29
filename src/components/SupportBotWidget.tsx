import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ExternalLink,
  HelpCircle,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  Send,
  Sun,
  X,
} from 'lucide-react';
import type { SiteConfig } from '../types/solar';
import { getOfficeMapsUrl } from '../lib/solarData';
import { trackAnalyticsEvent } from '../lib/storage';
import { getLocalHelpReply } from '../lib/helpChatFallback';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isError?: boolean;
}

interface SupportBotWidgetProps {
  config: SiteConfig;
  onOpenQuote: () => void;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: 'Namaste! I am the helper for NK Choudhary Solar.\nTap any question below or type in English, Hindi, or Hinglish—like subsidy, loan, documents, or our office location.',
};

const QUICK_QUESTIONS = [
  'How much subsidy?',
  'Documents for subsidy?',
  'Office location & map',
  'Price for 3 kW home',
  'Which solar is best?',
  'Loan / EMI available?',
  'Works in rain & clouds?',
  'Power cut backup?',
];

const URL_REGEX = /(https:\/\/(?:maps\.app\.goo\.gl|wa\.me|www\.google\.com\/maps|www\.instagram\.com)[^\s),]*)/g;

function renderBoldSpans(segment: string, keyPrefix: string): ReactNode {
  const pieces = segment.split(/(\*\*[^*]+\*\*)/g);
  return pieces.map((piece, idx) => {
    if (piece.startsWith('**') && piece.endsWith('**') && piece.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold text-[#1e293b]">
          {piece.slice(2, -2)}
        </strong>
      );
    }
    return <span key={`${keyPrefix}-t-${idx}`}>{piece}</span>;
  });
}

function renderSafeMessageText(text: string, onMapClick: () => void): ReactNode {
  return text.split('\n').map((line, lineIdx) => {
    const parts = line.split(URL_REGEX);
    return (
      <span key={lineIdx} className={lineIdx > 0 ? 'mt-1.5 block' : 'block'}>
        {parts.map((part, partIdx) => {
          if (part.startsWith('https://')) {
            const isMap = part.includes('maps.app.goo.gl') || part.includes('google.com/maps');
            return (
              <a
                key={partIdx}
                href={part}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  if (isMap) onMapClick();
                  else if (part.includes('wa.me')) trackAnalyticsEvent('whatsappClicks');
                }}
                className="inline-flex items-center gap-1 font-semibold underline decoration-[#2d7a6d]/50 underline-offset-2 text-[#2d7a6d] hover:text-[#1f5c52] break-all"
              >
                {isMap ? 'Open Office Map' : part}
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            );
          }
          return (
            <span key={partIdx}>
              {renderBoldSpans(part, `${lineIdx}-${partIdx}`)}
            </span>
          );
        })}
      </span>
    );
  });
}

export function SupportBotWidget({ config, onOpenQuote }: SupportBotWidgetProps) {
  const [open, setOpen] = useState(false);
  const [showQuestions, setShowQuestions] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const mapsUrl = getOfficeMapsUrl(config);
  const telHref = `tel:${config.phone.replace(/\s+/g, '')}`;
  const cleanWa = config.whatsapp.replace(/\D/g, '');
  const waHref = `https://wa.me/${cleanWa}?text=${encodeURIComponent(
    `Namaste ${config.brandShort}, I have a question about solar panels.`
  )}`;

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, messages, loading]);

  // Prevent background page scroll while mobile chat sheet is open
  useEffect(() => {
    if (!open || window.innerWidth >= 640) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const sendMessage = (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };

    setMessages((prev) => [...prev, userMsg]);
    setShowQuestions(false);
    setInput('');
    setLoading(true);

    // 100% local in-browser reply — zero external API calls, zero data leaves the device
    const replyText = getLocalHelpReply(text, config);
    window.setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: replyText,
        },
      ]);
      setLoading(false);
    }, 180);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleReset = () => {
    setMessages([WELCOME_MESSAGE]);
    setShowQuestions(true);
    setInput('');
  };

  return (
    <>
      {/* Subtle tap-to-close backdrop on mobile */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 bg-[#1e293b]/40 backdrop-blur-[1px] sm:hidden"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Chat Panel — Bottom Sheet on Mobile, Floating Card on Desktop */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-x-2 bottom-2 z-50 flex h-[82dvh] max-h-[600px] flex-col overflow-hidden rounded-2xl border border-[#dfe6ed] bg-white shadow-2xl shadow-[#243447]/25 sm:inset-x-auto sm:bottom-24 sm:right-6 sm:h-[530px] sm:w-[390px]"
            role="dialog"
            aria-modal="true"
            aria-label="Customer Support Chat"
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-[#243447] px-4 py-3.5 text-white">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/12 text-[#f5b66e]">
                  <Sun className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-bold leading-tight truncate">
                    Solar Help Chat
                  </h2>
                  <p className="text-[11px] text-[#cbd6e2] truncate">
                    English · Hindi · Hinglish
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleReset}
                  title="Start new chat"
                  aria-label="Start new chat"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#cbd6e2] transition hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close help chat"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#cbd6e2] transition hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Quick Action Strip */}
            <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[#dfe6ed] bg-[#f8f9fb] px-3 py-2">
              <button
                type="button"
                onClick={() => setShowQuestions((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                  showQuestions
                    ? 'border-[#243447] bg-[#243447] text-white'
                    : 'border-[#dfe6ed] bg-white text-[#243447] hover:bg-[#eef3f7]'
                }`}
              >
                <HelpCircle className="h-3.5 w-3.5" />
                Questions
              </button>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackAnalyticsEvent('mapClicks')}
                className="inline-flex items-center gap-1 rounded-lg border border-[#dfe6ed] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#243447] transition hover:bg-[#eef3f7] whitespace-nowrap shrink-0"
              >
                <MapPin className="h-3.5 w-3.5 text-[#d9822b]" />
                Map
              </a>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackAnalyticsEvent('whatsappClicks')}
                className="inline-flex items-center gap-1 rounded-lg border border-[#c6e2dc] bg-[#e9f3f1] px-2.5 py-1.5 text-xs font-semibold text-[#215c52] transition hover:bg-[#dcece9] whitespace-nowrap shrink-0"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
              <a
                href={telHref}
                onClick={() => trackAnalyticsEvent('callClicks')}
                className="inline-flex items-center gap-1 rounded-lg border border-[#dfe6ed] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#243447] transition hover:bg-[#eef3f7] whitespace-nowrap shrink-0"
              >
                <Phone className="h-3.5 w-3.5 text-[#2d7a6d]" />
                Call
              </a>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenQuote();
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[#fcf2e6] border border-[#f2dcc2] px-2.5 py-1.5 text-xs font-semibold text-[#a35d17] transition hover:bg-[#f9e8d2] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Free Quote
              </button>
            </div>

            {/* Message List */}
            <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-[#f8f9fb] p-3.5 sm:p-4">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                        isUser
                          ? 'rounded-br-sm bg-[#243447] text-white'
                          : msg.isError
                          ? 'rounded-bl-sm border border-[#f5c2b8] bg-[#fef2f0] text-[#8a2a1f]'
                          : 'rounded-bl-sm border border-[#dfe6ed] bg-white text-[#1e293b] shadow-2xs'
                      }`}
                    >
                      {isUser
                        ? msg.text
                        : renderSafeMessageText(msg.text, () =>
                            trackAnalyticsEvent('mapClicks')
                          )}
                    </div>
                  </div>
                );
              })}

              {/* Rich quick-tap common questions */}
              {showQuestions && !loading && (
                <div className="rounded-2xl border border-[#dfe6ed] bg-white p-3">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">
                    Quick Questions — Tap to Ask
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {QUICK_QUESTIONS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void sendMessage(q)}
                        className="rounded-xl border border-[#dfe6ed] bg-[#f8f9fb] px-2.5 py-2 text-left text-xs font-medium leading-snug text-[#243447] transition hover:border-[#2d7a6d] hover:bg-[#e9f3f1] hover:text-[#1f5c52] cursor-pointer"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {loading && (
                <div className="flex justify-start">
                  <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-[#dfe6ed] bg-white px-3.5 py-2.5 text-xs font-medium text-[#475569]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2d7a6d]" />
                    Typing reply...
                  </div>
                </div>
              )}

              <div ref={endRef} />
            </div>

            {/* Input Bar — text-base on mobile prevents iOS Safari auto-zoom */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-[#dfe6ed] bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={500}
                placeholder="Type your question..."
                className="flex-1 rounded-xl border border-[#cbd5e1] bg-[#f8f9fb] px-3.5 py-2.5 text-base sm:text-sm text-[#1e293b] placeholder-[#64748b] outline-none transition focus:border-[#2d7a6d] focus:bg-white focus:ring-2 focus:ring-[#2d7a6d]/15"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#d9822b] text-white transition hover:bg-[#c27120] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Launcher Button */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open solar help chat"
          className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-2xl border border-[#1b2836]/20 bg-[#243447] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-[#243447]/25 transition hover:-translate-y-0.5 hover:bg-[#1b2836] sm:bottom-6 sm:right-6 cursor-pointer"
        >
          <MessageCircle className="h-5 w-5 text-[#f5b66e]" />
          <span>Help Chat</span>
        </button>
      )}
    </>
  );
}
