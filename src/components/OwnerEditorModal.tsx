import { useState, useEffect, type FormEvent } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Check,
  Download,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  RotateCcw,
  Save,
  ShieldAlert,
  X,
} from 'lucide-react';
import type { SiteConfig } from '../types/solar';
import { DEFAULT_SITE_CONFIG } from '../lib/solarData';
import {
  auth,
  isOwnerUser,
  OWNER_EMAIL,
  signInOwnerWithGoogle,
  signOutOwner,
} from '../lib/firebase';
import { saveRemoteSiteConfig } from '../lib/storage';

interface OwnerEditorModalProps {
  open: boolean;
  config: SiteConfig;
  onClose: () => void;
  onSaved: (next: SiteConfig) => void;
}

export function OwnerEditorModal({
  open,
  config,
  onClose,
  onSaved,
}: OwnerEditorModalProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [saving, setSaving] = useState(false);
  const [authError, setAuthError] = useState('');
  const [saveError, setSaveError] = useState('');

  const [brandShort, setBrandShort] = useState(config.brandShort);
  const [companyName, setCompanyName] = useState(config.companyName);
  const [phone, setPhone] = useState(config.phone);
  const [whatsapp, setWhatsapp] = useState(config.whatsapp);
  const [instagram, setInstagram] = useState(config.instagram);
  const [instagramHandle, setInstagramHandle] = useState(config.instagramHandle);
  const [cin, setCin] = useState(config.cin);
  const [address, setAddress] = useState(config.address);
  const [officeHours, setOfficeHours] = useState(
    config.officeHours || 'Open Daily · Call before visiting'
  );
  const [subtext, setSubtext] = useState(config.subtext);
  const [mapsUrl, setMapsUrl] = useState(config.mapsUrl || '');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (current) => {
      setUser(current);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!open) return;
    setBrandShort(config.brandShort);
    setCompanyName(config.companyName);
    setPhone(config.phone);
    setWhatsapp(config.whatsapp);
    setInstagram(config.instagram);
    setInstagramHandle(config.instagramHandle);
    setCin(config.cin);
    setAddress(config.address);
    setOfficeHours(config.officeHours || 'Open Daily · Call before visiting');
    setSubtext(config.subtext);
    setMapsUrl(config.mapsUrl || '');
    setNotice('');
    setAuthError('');
    setSaveError('');
  }, [open, config]);

  if (!open) return null;

  const authorized = isOwnerUser(user);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInOwnerWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Could not sign in with Google. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError('');
    await signOutOwner();
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setNotice('');
    setSaveError('');
    setSaving(true);

    const trimmedMaps = mapsUrl.trim();
    const candidate: SiteConfig = {
      brandShort: brandShort.trim() || DEFAULT_SITE_CONFIG.brandShort,
      companyName: companyName.trim() || DEFAULT_SITE_CONFIG.companyName,
      phone: phone.trim() || DEFAULT_SITE_CONFIG.phone,
      whatsapp: whatsapp.replace(/\D/g, '') || DEFAULT_SITE_CONFIG.whatsapp,
      instagram: instagram.trim() || DEFAULT_SITE_CONFIG.instagram,
      instagramHandle: instagramHandle.trim() || DEFAULT_SITE_CONFIG.instagramHandle,
      cin: cin.trim() || DEFAULT_SITE_CONFIG.cin,
      address: address.trim() || DEFAULT_SITE_CONFIG.address,
      officeHours: officeHours.trim() || 'Open Daily · Call before visiting',
      subtext: subtext.trim() || DEFAULT_SITE_CONFIG.subtext,
      mapsUrl: trimmedMaps ? trimmedMaps : undefined,
    };

    try {
      const saved = await saveRemoteSiteConfig(candidate);
      onSaved(saved);
      setNotice('Saved live for all visitors!');
    } catch {
      setSaveError('Could not save changes to database. Please check your connection and sign-in.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    setNotice('');
    setSaveError('');
    setSaving(true);
    try {
      const saved = await saveRemoteSiteConfig(DEFAULT_SITE_CONFIG);
      setBrandShort(saved.brandShort);
      setCompanyName(saved.companyName);
      setPhone(saved.phone);
      setWhatsapp(saved.whatsapp);
      setInstagram(saved.instagram);
      setInstagramHandle(saved.instagramHandle);
      setCin(saved.cin);
      setAddress(saved.address);
      setOfficeHours(saved.officeHours || 'Open Daily · Call before visiting');
      setSubtext(saved.subtext);
      setMapsUrl(saved.mapsUrl || '');
      onSaved(saved);
      setNotice('Restored original details live for all visitors.');
    } catch {
      setSaveError('Could not restore defaults right now.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportJson = () => {
    const trimmedMaps = mapsUrl.trim();
    const data: SiteConfig = {
      brandShort: brandShort.trim(),
      companyName: companyName.trim(),
      phone: phone.trim(),
      whatsapp: whatsapp.trim(),
      instagram: instagram.trim(),
      instagramHandle: instagramHandle.trim(),
      cin: cin.trim(),
      address: address.trim(),
      officeHours: officeHours.trim(),
      subtext: subtext.trim(),
      ...(trimmedMaps ? { mapsUrl: trimmedMaps } : {}),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nk-solar-config.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e293b]/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Owner Site Editor"
    >
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#dfe6ed] bg-white shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#dfe6ed] bg-[#f8f9fb] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#243447] text-white">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#1e293b]">
                Owner Site Editor
              </h2>
              <p className="text-xs text-[#64748b]">
                {authorized
                  ? 'Updates go live immediately for every visitor'
                  : 'Sign in with verified owner Google account'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1 rounded-lg border border-[#dfe6ed] bg-white px-2.5 py-1.5 text-xs font-medium text-[#475569] hover:bg-[#eef3f7] cursor-pointer"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close editor"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#dfe6ed] bg-white text-[#475569] transition hover:bg-[#eef3f7] hover:text-[#1e293b] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {!authReady ? (
          <div className="flex items-center justify-center gap-2 p-10 text-sm text-[#64748b]">
            <Loader2 className="h-4 w-4 animate-spin" />
            Checking sign-in...
          </div>
        ) : !user ? (
          <div className="space-y-4 p-6 text-center sm:p-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#eef3f7] text-[#243447]">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-[#1e293b]">
                Owner Sign-In Required
              </h3>
              <p className="mx-auto mt-1.5 max-w-sm text-sm text-[#64748b]">
                Sign in with your Google account ({OWNER_EMAIL}) to edit phone, address, office timing, and website details live for everyone.
              </p>
            </div>
            {authError && (
              <p className="text-xs font-medium text-[#a33327]">{authError}</p>
            )}
            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#dfe6ed] bg-white px-4 py-2.5 text-sm font-medium text-[#475569] hover:bg-[#eef3f7] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={signingIn}
                className="inline-flex items-center gap-2 rounded-xl bg-[#243447] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1b2836] disabled:opacity-60 cursor-pointer"
              >
                {signingIn ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogIn className="h-4 w-4" />
                )}
                {signingIn ? 'Signing in...' : 'Sign in with Google'}
              </button>
            </div>
          </div>
        ) : !authorized ? (
          <div className="space-y-4 p-6 text-center sm:p-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#fef2f0] text-[#a33327]">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-[#1e293b]">
                Access Restricted — Owner Only
              </h3>
              <p className="mx-auto mt-1.5 max-w-sm text-sm text-[#64748b]">
                Signed in as <strong>{user.email}</strong>. Only the verified owner account can change live site details.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-xl bg-[#243447] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1b2836] cursor-pointer"
              >
                Switch Account
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSave} className="flex-1 space-y-4 overflow-y-auto p-6">
            {notice && (
              <div className="flex items-center gap-2 rounded-xl border border-[#c6e2dc] bg-[#e9f3f1] px-4 py-2.5 text-sm font-medium text-[#215c52]">
                <Check className="h-4 w-4 shrink-0" />
                {notice}
              </div>
            )}
            {saveError && (
              <div className="rounded-xl border border-[#f5c2b8] bg-[#fef2f0] px-4 py-2.5 text-sm font-medium text-[#a33327]">
                {saveError}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#475569]">Short Brand Name</label>
                <input
                  type="text"
                  maxLength={80}
                  value={brandShort}
                  onChange={(e) => setBrandShort(e.target.value)}
                  className="w-full rounded-lg border border-[#cbd5e1] bg-[#f8f9fb] px-3 py-2 text-base sm:text-sm text-[#1e293b] outline-none focus:border-[#2d7a6d] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#475569]">Full Company Name</label>
                <input
                  type="text"
                  maxLength={140}
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full rounded-lg border border-[#cbd5e1] bg-[#f8f9fb] px-3 py-2 text-base sm:text-sm text-[#1e293b] outline-none focus:border-[#2d7a6d] focus:bg-white"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#475569]">Phone Number</label>
                <input
                  type="text"
                  maxLength={30}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-[#cbd5e1] bg-[#f8f9fb] px-3 py-2 font-mono text-base sm:text-sm text-[#1e293b] outline-none focus:border-[#2d7a6d] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#475569]">WhatsApp Number (digits only)</label>
                <input
                  type="text"
                  maxLength={20}
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="w-full rounded-lg border border-[#cbd5e1] bg-[#f8f9fb] px-3 py-2 font-mono text-base sm:text-sm text-[#1e293b] outline-none focus:border-[#2d7a6d] focus:bg-white"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#475569]">Instagram URL</label>
                <input
                  type="url"
                  maxLength={250}
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value)}
                  className="w-full rounded-lg border border-[#cbd5e1] bg-[#f8f9fb] px-3 py-2 text-base sm:text-sm text-[#1e293b] outline-none focus:border-[#2d7a6d] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#475569]">Instagram Handle</label>
                <input
                  type="text"
                  maxLength={80}
                  value={instagramHandle}
                  onChange={(e) => setInstagramHandle(e.target.value)}
                  className="w-full rounded-lg border border-[#cbd5e1] bg-[#f8f9fb] px-3 py-2 text-base sm:text-sm text-[#1e293b] outline-none focus:border-[#2d7a6d] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">Office Address</label>
              <textarea
                rows={2}
                maxLength={400}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full resize-none rounded-lg border border-[#cbd5e1] bg-[#f8f9fb] px-3 py-2 text-base sm:text-sm text-[#1e293b] outline-none focus:border-[#2d7a6d] focus:bg-white"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#475569]">
                  Office Timing
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={officeHours}
                  onChange={(e) => setOfficeHours(e.target.value)}
                  placeholder="Open Daily · Call before visiting"
                  className="w-full rounded-lg border border-[#cbd5e1] bg-[#f8f9fb] px-3 py-2 text-base sm:text-sm text-[#1e293b] outline-none focus:border-[#2d7a6d] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#475569]">
                  Google Maps Link (Optional)
                </label>
                <input
                  type="url"
                  maxLength={300}
                  value={mapsUrl}
                  onChange={(e) => setMapsUrl(e.target.value)}
                  placeholder="https://maps.app.goo.gl/..."
                  className="w-full rounded-lg border border-[#cbd5e1] bg-[#f8f9fb] px-3 py-2 text-base sm:text-sm text-[#1e293b] placeholder-[#64748b] outline-none focus:border-[#2d7a6d] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">Hero Subtext</label>
              <textarea
                rows={2}
                maxLength={500}
                value={subtext}
                onChange={(e) => setSubtext(e.target.value)}
                className="w-full resize-none rounded-lg border border-[#cbd5e1] bg-[#f8f9fb] px-3 py-2 text-base sm:text-sm text-[#1e293b] outline-none focus:border-[#2d7a6d] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">Company CIN</label>
              <input
                type="text"
                maxLength={40}
                value={cin}
                onChange={(e) => setCin(e.target.value)}
                className="w-full rounded-lg border border-[#cbd5e1] bg-[#f8f9fb] px-3 py-2 font-mono text-base sm:text-sm text-[#1e293b] outline-none focus:border-[#2d7a6d] focus:bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#dfe6ed] pt-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleResetDefaults}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfe6ed] bg-white px-3 py-2 text-xs font-semibold text-[#475569] transition hover:bg-[#eef3f7] disabled:opacity-50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Default
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfe6ed] bg-white px-3 py-2 text-xs font-semibold text-[#475569] transition hover:bg-[#eef3f7] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export JSON
                </button>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#d9822b] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#c27120] disabled:opacity-60 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {saving ? 'Saving Live...' : 'Save Live Changes'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
