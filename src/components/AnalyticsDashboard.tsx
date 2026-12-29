import { useState, useMemo, useEffect, useCallback, type FormEvent } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ArrowLeft,
  BarChart3,
  Check,
  Download,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  MessageSquareQuote,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  AnalyticsStats,
  CustomerReview,
  LeadRecord,
  LeadStatus,
  SiteConfig,
} from '../types/solar';
import {
  auth,
  isOwnerUser,
  OWNER_EMAIL,
  signInOwnerWithGoogle,
  signOutOwner,
} from '../lib/firebase';
import {
  addOwnerReview,
  deleteRemoteLead,
  deleteRemoteReview,
  EMPTY_STATS,
  loadAllReviews,
  loadRemoteLeads,
  loadRemoteStats,
  resetRemoteAnalytics,
  setReviewApproved,
  updateLeadStatus,
} from '../lib/storage';

interface AnalyticsDashboardProps {
  config: SiteConfig;
  onBack: () => void;
  onReviewsChanged?: () => void;
}

type AdminTab = 'overview' | 'leads' | 'reviews';

export function AnalyticsDashboard({
  config,
  onBack,
  onReviewsChanged,
}: AnalyticsDashboardProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [stats, setStats] = useState<AnalyticsStats>({ ...EMPTY_STATS });
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);

  const [query, setQuery] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [deletingLeadId, setDeletingLeadId] = useState<string | null>(null);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);

  // Add review form
  const [showAddReview, setShowAddReview] = useState(false);
  const [revName, setRevName] = useState('');
  const [revLocation, setRevLocation] = useState('');
  const [revSystemSize, setRevSystemSize] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [savingReview, setSavingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (current) => {
      setUser(current);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const authorized = isOwnerUser(user);

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [nextStats, nextLeads, nextReviews] = await Promise.all([
        loadRemoteStats(),
        loadRemoteLeads(),
        loadAllReviews(),
      ]);
      setStats(nextStats);
      setLeads(nextLeads);
      setReviews(nextReviews);
    } catch {
      setLoadError('Could not load live data from database. Tap Refresh to try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authReady && authorized) {
      void fetchAllData();
    }
  }, [authReady, authorized, fetchAllData]);

  const bars = useMemo(
    () => [
      { label: 'Site Visits', value: stats.visits, color: 'bg-[#243447]' },
      { label: 'Quote Page Opens', value: stats.quoteViews, color: 'bg-[#46637f]' },
      { label: 'Form Submits', value: stats.quoteSubmits, color: 'bg-[#2d7a6d]' },
      { label: 'WhatsApp Clicks', value: stats.whatsappClicks, color: 'bg-[#3c9686]' },
      { label: 'Phone Call Clicks', value: stats.callClicks, color: 'bg-[#d9822b]' },
      { label: 'Office Map Clicks', value: stats.mapClicks, color: 'bg-[#3f84a8]' },
      { label: 'Instagram Clicks', value: stats.instagramClicks, color: 'bg-[#c46b57]' },
      { label: 'Calculator Uses', value: stats.estimatorUses, color: 'bg-[#6b7f93]' },
      { label: 'Energy Flow Taps', value: stats.energyFlowInteractions, color: 'bg-[#8fa0b2]' },
    ],
    [stats]
  );

  const maxBar = Math.max(1, ...bars.map((b) => b.value));
  const pendingReviewsCount = reviews.filter((r) => !r.approved).length;

  const filteredLeads = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return leads;
    return leads.filter((l) =>
      [l.name, l.phone, l.city, l.property, l.system, l.notes || '', l.status || 'new']
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [leads, query]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInOwnerWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Could not sign in with Google. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleExportCsv = () => {
    if (leads.length === 0) return;
    const headers = ['Time', 'Status', 'Name', 'Phone', 'Village/City', 'Place', 'Bill', 'Solar Type', 'Notes'];
    const escapeCell = (val: string) => `"${(val || '').replace(/"/g, '""')}"`;
    const rows = leads.map((l) =>
      [l.time, l.status || 'new', l.name, l.phone, l.city, l.property, l.bill, l.system, l.notes || '']
        .map(escapeCell)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nk-solar-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirmResetStats = async () => {
    setLoadError('');
    try {
      await resetRemoteAnalytics();
      setStats({ ...EMPTY_STATS });
      setConfirmReset(false);
    } catch {
      setLoadError('Could not reset counters right now.');
    }
  };

  const handleLeadStatusChange = async (id: string, nextStatus: LeadStatus) => {
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, status: nextStatus } : l)));
    try {
      await updateLeadStatus(id, nextStatus);
    } catch {
      setLoadError('Could not update lead status.');
      void fetchAllData();
    }
  };

  const handleDeleteLead = async (id: string) => {
    try {
      await deleteRemoteLead(id);
      setLeads((prev) => prev.filter((l) => l.id !== id));
      setDeletingLeadId(null);
    } catch {
      setLoadError('Could not delete enquiry.');
    }
  };

  const handleToggleReview = async (review: CustomerReview) => {
    const nextApproved = !review.approved;
    setReviews((prev) =>
      prev.map((r) => (r.id === review.id ? { ...r, approved: nextApproved } : r))
    );
    try {
      await setReviewApproved(review.id, nextApproved);
      onReviewsChanged?.();
    } catch {
      setLoadError('Could not update review status.');
      void fetchAllData();
    }
  };

  const handleDeleteReview = async (id: string) => {
    try {
      await deleteRemoteReview(id);
      setReviews((prev) => prev.filter((r) => r.id !== id));
      setDeletingReviewId(null);
      onReviewsChanged?.();
    } catch {
      setLoadError('Could not delete review.');
    }
  };

  const handleAddOwnerReview = async (e: FormEvent) => {
    e.preventDefault();
    setReviewError('');
    if (!revName.trim() || !revLocation.trim() || revComment.trim().length < 5) {
      setReviewError('Please fill name, village/city, and a short review comment.');
      return;
    }
    setSavingReview(true);
    try {
      await addOwnerReview({
        name: revName.trim(),
        location: revLocation.trim(),
        systemSize: revSystemSize.trim() || 'Home Solar',
        rating: revRating,
        comment: revComment.trim(),
      });
      setRevName('');
      setRevLocation('');
      setRevSystemSize('');
      setRevRating(5);
      setRevComment('');
      setShowAddReview(false);
      await fetchAllData();
      onReviewsChanged?.();
    } catch {
      setReviewError('Could not save review right now.');
    } finally {
      setSavingReview(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f9fb] text-[#1e293b]">
      <header className="sticky top-0 z-30 border-b border-[#dfe6ed] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 rounded-lg border border-[#dfe6ed] bg-white px-3.5 py-2 text-sm font-medium text-[#243447] transition hover:bg-[#eef3f7] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Website
            </button>
            <span className="hidden font-display text-sm font-bold text-[#243447] sm:inline truncate">
              {config.brandShort} — Owner Panel
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {authorized && (
              <button
                type="button"
                onClick={() => void fetchAllData()}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfe6ed] bg-white px-3 py-2 text-xs font-semibold text-[#243447] transition hover:bg-[#eef3f7] disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            )}
            {user && (
              <button
                type="button"
                onClick={() => void signOutOwner()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfe6ed] bg-white px-3 py-2 text-xs font-semibold text-[#475569] transition hover:bg-[#eef3f7] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {!authReady ? (
          <div className="flex items-center justify-center gap-2 py-24 text-sm text-[#64748b]">
            <Loader2 className="h-5 w-5 animate-spin" />
            Checking owner login...
          </div>
        ) : !user ? (
          <div className="mx-auto max-w-md rounded-2xl border border-[#dfe6ed] bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#eef3f7] text-[#243447]">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-display text-2xl font-bold text-[#1e293b]">
              Owner Sign-In
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#64748b]">
              Sign in with your Google account (<strong>{OWNER_EMAIL}</strong>) to see live site stats, customer quotes, and manage reviews.
            </p>
            {authError && (
              <p className="mt-3 text-xs font-medium text-[#a33327]">{authError}</p>
            )}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#243447] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1b2836] disabled:opacity-60 cursor-pointer"
            >
              {signingIn ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogIn className="h-4 w-4" />
              )}
              {signingIn ? 'Signing in...' : 'Sign in with Google'}
            </button>
          </div>
        ) : !authorized ? (
          <div className="mx-auto max-w-md rounded-2xl border border-[#f5c2b8] bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#fef2f0] text-[#a33327]">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-display text-2xl font-bold text-[#1e293b]">
              Access Restricted
            </h1>
            <p className="mt-2 text-sm text-[#64748b]">
              You are signed in as <strong>{user.email}</strong>. Only the verified business owner can open analytics, customer leads, and review controls.
            </p>
            <button
              type="button"
              onClick={() => void signOutOwner()}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#243447] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1b2836] cursor-pointer"
            >
              Switch Google Account
            </button>
          </div>
        ) : (
          <div className="space-y-7">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2d7a6d]">
                  Live Cloud Database
                </p>
                <h1 className="mt-1 font-display text-2xl font-bold text-[#1e293b] sm:text-3xl">
                  Owner Dashboard
                </h1>
                <p className="mt-1 text-sm text-[#475569]">
                  Synced live across every visitor device ({user.email}).
                </p>
              </div>

              {/* Clean Section Tabs */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setTab('overview')}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                    tab === 'overview'
                      ? 'bg-[#243447] text-white'
                      : 'border border-[#dfe6ed] bg-white text-[#475569] hover:bg-[#eef3f7]'
                  }`}
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  Activity
                </button>
                <button
                  type="button"
                  onClick={() => setTab('leads')}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                    tab === 'leads'
                      ? 'bg-[#243447] text-white'
                      : 'border border-[#dfe6ed] bg-white text-[#475569] hover:bg-[#eef3f7]'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  Quotes ({leads.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab('reviews')}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                    tab === 'reviews'
                      ? 'bg-[#243447] text-white'
                      : 'border border-[#dfe6ed] bg-white text-[#475569] hover:bg-[#eef3f7]'
                  }`}
                >
                  <MessageSquareQuote className="h-3.5 w-3.5" />
                  Reviews ({reviews.length})
                  {pendingReviewsCount > 0 && (
                    <span className="rounded-full bg-[#d9822b] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {pendingReviewsCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {loadError && (
              <div className="rounded-xl border border-[#f5c2b8] bg-[#fef2f0] px-4 py-3 text-sm font-medium text-[#a33327]">
                {loadError}
              </div>
            )}

            {tab === 'overview' && (
              <div className="space-y-6">
                {/* Highlighted Quotes Submitted Card */}
                <section className="flex flex-col gap-4 rounded-2xl border border-[#c6e2dc] bg-[#e9f3f1] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2d7a6d]">
                      Total Quotes Submitted
                    </p>
                    <div className="mt-1 flex items-baseline gap-3">
                      <span className="font-mono text-3xl font-bold tabular-nums text-[#1e293b] sm:text-4xl">
                        {stats.quoteSubmits}
                      </span>
                      <span className="text-sm font-medium text-[#334155]">
                        ({leads.length} saved in Quotes tab)
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setTab('leads')}
                      className="inline-flex items-center justify-center rounded-xl bg-[#243447] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1b2836] cursor-pointer"
                    >
                      Open Quotes List
                    </button>
                    {confirmReset ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleConfirmResetStats()}
                          className="rounded-xl bg-[#b9382c] px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-[#9c2f24] cursor-pointer"
                        >
                          Confirm Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="rounded-xl border border-[#cbd5e1] bg-white px-3 py-2.5 text-xs font-medium text-[#475569] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmReset(true)}
                        className="rounded-xl border border-[#f2c8c2] bg-[#fef2f0] px-3.5 py-2.5 text-xs font-semibold text-[#a33327] hover:bg-[#fce3df] cursor-pointer"
                      >
                        Reset Counters
                      </button>
                    )}
                  </div>
                </section>

                {/* 9-KPI Grid */}
                <section className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {bars.map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-[#dfe6ed] bg-white p-5 shadow-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#64748b]">{item.label}</span>
                        <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                      </div>
                      <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#1e293b] sm:text-3xl">
                        {item.value}
                      </div>
                    </div>
                  ))}
                </section>

                {/* Click Breakdown Bars */}
                <section className="rounded-2xl border border-[#dfe6ed] bg-white p-6 shadow-xs">
                  <div className="mb-5 flex items-center gap-2.5">
                    <BarChart3 className="h-5 w-5 text-[#2d7a6d]" />
                    <h2 className="font-display text-lg font-bold text-[#1e293b]">
                      Click Breakdown
                    </h2>
                  </div>
                  <div className="space-y-3.5">
                    {bars.map((item) => {
                      const pct = Math.round((item.value / maxBar) * 100);
                      return (
                        <div key={item.label} className="grid grid-cols-12 items-center gap-3">
                          <span className="col-span-5 text-xs font-medium text-[#334155] sm:col-span-3 sm:text-sm">
                            {item.label}
                          </span>
                          <div className="col-span-5 h-3 overflow-hidden rounded-full bg-[#eef3f7] sm:col-span-8">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                              style={{ width: `${item.value > 0 ? Math.max(4, pct) : 0}%` }}
                            />
                          </div>
                          <span className="col-span-2 text-right font-mono text-xs font-semibold tabular-nums text-[#243447] sm:col-span-1 sm:text-sm">
                            {item.value}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            )}

            {tab === 'leads' && (
              <section className="rounded-2xl border border-[#dfe6ed] bg-white p-6 shadow-xs">
                <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2.5">
                    <Users className="h-5 w-5 text-[#d9822b]" />
                    <h2 className="font-display text-lg font-bold text-[#1e293b]">
                      Live Customer Enquiries ({leads.length})
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative flex-1 sm:flex-initial">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748b]" />
                      <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search name, village, phone..."
                        className="w-full rounded-lg border border-[#cbd5e1] bg-[#f8f9fb] py-2 pl-9 pr-3 text-base sm:text-sm text-[#1e293b] placeholder-[#64748b] outline-none focus:border-[#2d7a6d] focus:bg-white sm:w-64"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      disabled={leads.length === 0}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#243447] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#1b2836] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export CSV
                    </button>
                  </div>
                </div>

                {filteredLeads.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#cbd5e1] bg-[#f8f9fb] px-6 py-10 text-center text-sm text-[#64748b]">
                    {leads.length === 0
                      ? 'No customer quote requests yet. New submissions appear here live.'
                      : 'No enquiries match your search.'}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[760px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#dfe6ed] text-xs font-semibold uppercase tracking-wider text-[#64748b]">
                          <th className="py-3 pr-4">Date &amp; Time</th>
                          <th className="py-3 pr-4">Name</th>
                          <th className="py-3 pr-4">Phone</th>
                          <th className="py-3 pr-4">Village / City</th>
                          <th className="py-3 pr-4">Place &amp; Bill</th>
                          <th className="py-3 pr-4">Solar Type</th>
                          <th className="py-3 pr-4">Status</th>
                          <th className="py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#eef3f7]">
                        {filteredLeads.map((lead) => (
                          <tr key={lead.id} className="align-top hover:bg-[#f8f9fb]">
                            <td className="py-3 pr-4 font-mono text-xs text-[#64748b] whitespace-nowrap">
                              {lead.time}
                            </td>
                            <td className="py-3 pr-4 font-semibold text-[#1e293b]">
                              {lead.name}
                              {lead.notes && (
                                <div className="mt-0.5 max-w-xs text-xs font-normal text-[#64748b]">
                                  {lead.notes}
                                </div>
                              )}
                            </td>
                            <td className="py-3 pr-4 font-mono text-xs tabular-nums text-[#243447] whitespace-nowrap">
                              <a
                                href={`tel:${lead.phone.replace(/\s+/g, '')}`}
                                className="hover:text-[#d9822b]"
                              >
                                {lead.phone}
                              </a>
                            </td>
                            <td className="py-3 pr-4 text-[#334155]">{lead.city}</td>
                            <td className="py-3 pr-4 text-[#334155]">
                              <div>{lead.property}</div>
                              <div className="font-mono text-xs text-[#64748b]">{lead.bill}</div>
                            </td>
                            <td className="py-3 pr-4 font-medium text-[#2d7a6d]">
                              {lead.system}
                            </td>
                            <td className="py-3 pr-4">
                              <select
                                value={lead.status || 'new'}
                                onChange={(e) =>
                                  void handleLeadStatusChange(lead.id, e.target.value as LeadStatus)
                                }
                                className="rounded-lg border border-[#cbd5e1] bg-white px-2.5 py-1 text-xs font-semibold text-[#243447] outline-none focus:border-[#2d7a6d]"
                              >
                                <option value="new">New</option>
                                <option value="contacted">Contacted</option>
                                <option value="closed">Closed</option>
                              </select>
                            </td>
                            <td className="py-3 text-right whitespace-nowrap">
                              {deletingLeadId === lead.id ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteLead(lead.id)}
                                    className="rounded-md bg-[#b9382c] px-2 py-1 text-xs font-semibold text-white cursor-pointer"
                                  >
                                    Delete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeletingLeadId(null)}
                                    className="rounded-md border border-[#cbd5e1] px-2 py-1 text-xs text-[#475569] cursor-pointer"
                                  >
                                    No
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setDeletingLeadId(lead.id)}
                                  aria-label={`Delete enquiry from ${lead.name}`}
                                  className="rounded-lg p-1.5 text-[#94a3b8] transition hover:bg-[#fef2f0] hover:text-[#a33327] cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {tab === 'reviews' && (
              <section className="space-y-5 rounded-2xl border border-[#dfe6ed] bg-white p-6 shadow-xs">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#1e293b]">
                      Manage Customer Reviews ({reviews.length})
                    </h2>
                    <p className="text-xs text-[#64748b]">
                      Only approved reviews appear on the public website.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddReview((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#d9822b] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#c27120] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Add Real Review
                  </button>
                </div>

                {showAddReview && (
                  <form
                    onSubmit={handleAddOwnerReview}
                    className="space-y-3 rounded-xl border border-[#dfe6ed] bg-[#f8f9fb] p-4"
                  >
                    {reviewError && (
                      <p className="text-xs font-medium text-[#a33327]">{reviewError}</p>
                    )}
                    <div className="grid gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        maxLength={80}
                        placeholder="Customer Name *"
                        value={revName}
                        onChange={(e) => setRevName(e.target.value)}
                        className="rounded-lg border border-[#cbd5e1] bg-white px-3 py-2 text-base sm:text-sm outline-none focus:border-[#2d7a6d]"
                      />
                      <input
                        type="text"
                        maxLength={100}
                        placeholder="Village / City *"
                        value={revLocation}
                        onChange={(e) => setRevLocation(e.target.value)}
                        className="rounded-lg border border-[#cbd5e1] bg-white px-3 py-2 text-base sm:text-sm outline-none focus:border-[#2d7a6d]"
                      />
                      <input
                        type="text"
                        maxLength={60}
                        placeholder="System (e.g. 3 kW On-Grid)"
                        value={revSystemSize}
                        onChange={(e) => setRevSystemSize(e.target.value)}
                        className="rounded-lg border border-[#cbd5e1] bg-white px-3 py-2 text-base sm:text-sm outline-none focus:border-[#2d7a6d]"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="mr-2 text-xs font-semibold text-[#475569]">Stars:</span>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setRevRating(s)}
                          className="p-0.5 cursor-pointer"
                        >
                          <Star
                            className={`h-5 w-5 ${
                              s <= revRating
                                ? 'fill-[#d9822b] text-[#d9822b]'
                                : 'fill-[#e2e8f0] text-[#cbd5e1]'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <textarea
                      rows={2}
                      maxLength={600}
                      placeholder="Write the customer's real feedback *"
                      value={revComment}
                      onChange={(e) => setRevComment(e.target.value)}
                      className="w-full resize-none rounded-lg border border-[#cbd5e1] bg-white px-3 py-2 text-base sm:text-sm outline-none focus:border-[#2d7a6d]"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAddReview(false)}
                        className="rounded-lg border border-[#cbd5e1] bg-white px-3.5 py-2 text-xs font-medium text-[#475569] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingReview}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#2d7a6d] px-4 py-2 text-xs font-semibold text-white hover:bg-[#236358] disabled:opacity-60 cursor-pointer"
                      >
                        {savingReview && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        Publish Review
                      </button>
                    </div>
                  </form>
                )}

                {reviews.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#cbd5e1] bg-[#f8f9fb] px-6 py-10 text-center text-sm text-[#64748b]">
                    No reviews yet. Customer submissions and reviews you add will show here.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {reviews.map((review) => (
                      <div
                        key={review.id}
                        className="flex flex-col justify-between gap-4 rounded-xl border border-[#dfe6ed] bg-[#f8f9fb] p-4 sm:flex-row sm:items-start"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-sm font-bold text-[#1e293b]">
                              {review.name}
                            </span>
                            <span className="text-xs text-[#64748b]">• {review.location}</span>
                            <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-[#475569] border border-[#dfe6ed]">
                              {review.systemSize}
                            </span>
                            <span
                              className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                review.approved
                                  ? 'bg-[#e9f3f1] text-[#2d7a6d]'
                                  : 'bg-[#fcf2e6] text-[#a35d17]'
                              }`}
                            >
                              {review.approved ? 'Live on Site' : 'Pending Approval'}
                            </span>
                          </div>
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`h-3.5 w-3.5 ${
                                  s <= review.rating
                                    ? 'fill-[#d9822b] text-[#d9822b]'
                                    : 'fill-[#e2e8f0] text-[#cbd5e1]'
                                }`}
                              />
                            ))}
                          </div>
                          <p className="text-sm text-[#334155]">“{review.comment}”</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleToggleReview(review)}
                            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                              review.approved
                                ? 'border border-[#cbd5e1] bg-white text-[#475569] hover:bg-[#eef3f7]'
                                : 'bg-[#2d7a6d] text-white hover:bg-[#236358]'
                            }`}
                          >
                            {!review.approved && <Check className="h-3.5 w-3.5" />}
                            {review.approved ? 'Hide' : 'Approve'}
                          </button>

                          {deletingReviewId === review.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => void handleDeleteReview(review.id)}
                                className="rounded-lg bg-[#b9382c] px-2.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingReviewId(null)}
                                className="rounded-lg border border-[#cbd5e1] bg-white px-2 py-1.5 text-xs text-[#475569] cursor-pointer"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDeletingReviewId(review.id)}
                              aria-label="Delete review"
                              className="rounded-lg border border-[#f2c8c2] bg-white p-1.5 text-[#a33327] hover:bg-[#fef2f0] cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
