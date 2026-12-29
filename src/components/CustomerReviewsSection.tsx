import { useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  Loader2,
  MapPin,
  MessageSquarePlus,
  Quote,
  Star,
  X,
} from 'lucide-react';
import type { CustomerReview } from '../types/solar';
import { submitReviewForApproval } from '../lib/storage';

interface CustomerReviewsSectionProps {
  reviews: CustomerReview[];
  loading: boolean;
}

function StarRow({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`h-4 w-4 ${
            n <= rating
              ? 'fill-[#d9822b] text-[#d9822b]'
              : 'fill-[#eef3f7] text-[#cbd5e1]'
          }`}
        />
      ))}
    </div>
  );
}

export function CustomerReviewsSection({
  reviews,
  loading,
}: CustomerReviewsSectionProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [systemSize, setSystemSize] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  const resetForm = () => {
    setName('');
    setLocation('');
    setSystemSize('');
    setRating(5);
    setComment('');
    setError('');
    setSubmitted(false);
  };

  const handleClose = () => {
    setModalOpen(false);
    if (submitted) resetForm();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!location.trim()) {
      setError('Please enter your village or city.');
      return;
    }
    if (comment.trim().length < 5) {
      setError('Please write at least a short sentence about your experience.');
      return;
    }

    if (honeypot.trim().length > 0) {
      setSubmitted(true);
      return;
    }

    try {
      const lastTs = Number(localStorage.getItem('nk_solar_last_review_ts') || '0');
      if (Date.now() - lastTs < 60_000) {
        setError('Please wait a minute before submitting another review.');
        return;
      }
    } catch {
      // ignore storage restrictions
    }

    setSubmitting(true);
    try {
      await submitReviewForApproval({
        name: name.trim(),
        location: location.trim(),
        systemSize: systemSize.trim() || 'Home Solar',
        rating,
        comment: comment.trim(),
      });
      try {
        localStorage.setItem('nk_solar_last_review_ts', String(Date.now()));
      } catch {
        // ignore
      }
      setSubmitted(true);
    } catch {
      setError('Could not send your review right now. Please try again in a moment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="reviews"
      className="scroll-mt-20 border-t border-[#dfe6ed] bg-[#f8f9fb] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2d7a6d]">
              Customer Feedback
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#1e293b] sm:text-4xl">
              What Customers Say
            </h2>
            {avgRating && (
              <div className="mt-2.5 inline-flex items-center gap-2 text-sm font-medium text-[#334155]">
                <StarRow rating={Math.round(Number(avgRating))} />
                <span className="font-mono font-bold text-[#1e293b]">{avgRating}/5</span>
                <span className="text-[#64748b]">
                  from {reviews.length} verified {reviews.length === 1 ? 'review' : 'reviews'}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              resetForm();
              setModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#cbd5e1] bg-white px-5 py-3 text-sm font-semibold text-[#243447] shadow-xs transition hover:border-[#2d7a6d] hover:bg-[#e9f3f1] hover:text-[#1f5c52] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageSquarePlus className="h-4 w-4 text-[#d9822b]" />
            Write a Review
          </button>
        </div>

        {loading ? (
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-44 animate-pulse rounded-2xl border border-[#dfe6ed] bg-white p-6"
              />
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-[#cbd5e1] bg-white px-6 py-12 text-center">
            <Quote className="mx-auto h-8 w-8 text-[#cbd5e1]" />
            <h3 className="mt-3 font-display text-lg font-bold text-[#1e293b]">
              Be the first to share your experience
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#64748b]">
              Already got solar fitted by our team? Share your feedback here. Reviews appear live after quick verification.
            </p>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setModalOpen(true);
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#d9822b] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#c27120] cursor-pointer"
            >
              <MessageSquarePlus className="h-4 w-4" />
              Share Your Review
            </button>
          </div>
        ) : (
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((review) => (
              <article
                key={review.id}
                className="flex flex-col justify-between rounded-2xl border border-[#dfe6ed] bg-white p-6 shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <StarRow rating={review.rating} />
                    <span className="rounded-md bg-[#e9f3f1] px-2 py-0.5 text-[11px] font-semibold text-[#2d7a6d]">
                      {review.systemSize}
                    </span>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[#334155]">
                    “{review.comment}”
                  </p>
                </div>

                <div className="mt-5 border-t border-[#eef3f7] pt-4">
                  <p className="font-display text-sm font-bold text-[#1e293b]">
                    {review.name}
                  </p>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#64748b]">
                    <MapPin className="h-3 w-3 text-[#d9822b]" />
                    {review.location}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Write a Review Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e293b]/55 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label="Write a customer review"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-[#dfe6ed] bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#dfe6ed] bg-[#f8f9fb] px-6 py-4">
                <div>
                  <h3 className="font-display text-base font-bold text-[#1e293b]">
                    Share Your Experience
                  </h3>
                  <p className="text-xs text-[#64748b]">
                    Appears publicly after quick owner approval
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close review form"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#dfe6ed] bg-white text-[#475569] hover:bg-[#eef3f7] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {submitted ? (
                <div className="space-y-4 p-6 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#2d7a6d] text-white">
                    <Check className="h-6 w-6" />
                  </div>
                  <h4 className="font-display text-xl font-bold text-[#1e293b]">
                    Thank You!
                  </h4>
                  <p className="text-sm text-[#475569]">
                    Your review has been saved safely. It will show on the website as soon as the owner approves it.
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="mt-2 inline-flex items-center justify-center rounded-xl bg-[#243447] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1b2836] cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4 p-6">
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="rev-website">Website</label>
                    <input
                      id="rev-website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypot}
                      onChange={(e) => setHoneypot(e.target.value)}
                    />
                  </div>
                  {error && (
                    <div className="rounded-xl border border-[#f5c2b8] bg-[#fef2f0] px-4 py-2.5 text-sm font-medium text-[#a33327]">
                      {error}
                    </div>
                  )}

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
                      Your Rating *
                    </label>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          aria-label={`Rate ${star} stars`}
                          className="rounded-lg p-1 transition hover:bg-[#fcf2e6] cursor-pointer"
                        >
                          <Star
                            className={`h-7 w-7 ${
                              star <= rating
                                ? 'fill-[#d9822b] text-[#d9822b]'
                                : 'fill-[#eef3f7] text-[#cbd5e1]'
                            }`}
                          />
                        </button>
                      ))}
                      <span className="ml-2 font-mono text-xs font-semibold text-[#475569]">
                        {rating}/5
                      </span>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="rev-name" className="mb-1 block text-xs font-semibold text-[#475569]">
                        Your Name *
                      </label>
                      <input
                        id="rev-name"
                        type="text"
                        maxLength={80}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Rajesh Sahu"
                        className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8f9fb] px-3.5 py-2.5 text-base sm:text-sm text-[#1e293b] outline-none focus:border-[#2d7a6d] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="rev-loc" className="mb-1 block text-xs font-semibold text-[#475569]">
                        Village / City *
                      </label>
                      <input
                        id="rev-loc"
                        type="text"
                        maxLength={100}
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="e.g. Bhanwarpur"
                        className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8f9fb] px-3.5 py-2.5 text-base sm:text-sm text-[#1e293b] outline-none focus:border-[#2d7a6d] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="rev-size" className="mb-1 block text-xs font-semibold text-[#475569]">
                      Solar System Installed (Optional)
                    </label>
                    <input
                      id="rev-size"
                      type="text"
                      maxLength={60}
                      value={systemSize}
                      onChange={(e) => setSystemSize(e.target.value)}
                      placeholder="e.g. 3 kW On-Grid Home"
                      className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8f9fb] px-3.5 py-2.5 text-base sm:text-sm text-[#1e293b] outline-none focus:border-[#2d7a6d] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label htmlFor="rev-comment" className="mb-1 block text-xs font-semibold text-[#475569]">
                      Your Review *
                    </label>
                    <textarea
                      id="rev-comment"
                      rows={3}
                      maxLength={600}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="How was the installation, service, and bill savings?"
                      className="w-full resize-none rounded-xl border border-[#cbd5e1] bg-[#f8f9fb] px-3.5 py-2.5 text-base sm:text-sm text-[#1e293b] outline-none focus:border-[#2d7a6d] focus:bg-white"
                    />
                    <p className="mt-1 text-right text-[11px] text-[#64748b]">
                      {comment.length}/600
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handleClose}
                      className="rounded-xl border border-[#dfe6ed] bg-white px-4 py-2.5 text-sm font-medium text-[#475569] hover:bg-[#eef3f7] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#d9822b] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#c27120] disabled:opacity-60 cursor-pointer"
                    >
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                      {submitting ? 'Sending...' : 'Submit Review'}
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
