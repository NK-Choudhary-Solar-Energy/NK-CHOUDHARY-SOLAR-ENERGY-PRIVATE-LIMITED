import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import type {
  AnalyticsStats,
  CustomerReview,
  LeadRecord,
  LeadStatus,
  SiteConfig,
} from '../types/solar';
import { DEFAULT_SITE_CONFIG, EXACT_OFFICE_MAPS_URL } from './solarData';
import { db, handleFirestoreError, OperationType } from './firebase';

const CONFIG_CACHE_KEY = 'nk_solar_site_config_v1';
const VISIT_SESSION_KEY = 'nk_solar_visit_counted_v1';

export const EMPTY_STATS: AnalyticsStats = {
  visits: 0,
  quoteViews: 0,
  quoteSubmits: 0,
  whatsappClicks: 0,
  callClicks: 0,
  instagramClicks: 0,
  mapClicks: 0,
  estimatorUses: 0,
  energyFlowInteractions: 0,
};

function sanitizeString(value: unknown, fallback: string, maxLen: number): string {
  const raw = typeof value === 'string' ? value.trim() : '';
  const safe = raw.length > 0 ? raw : fallback;
  return safe.slice(0, maxLen);
}

function sanitizeOptionalString(value: unknown, maxLen: number): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLen) : '';
}

function sanitizeHttpUrl(value: unknown, fallback: string, maxLen: number): string {
  const raw = typeof value === 'string' ? value.trim().slice(0, maxLen) : '';
  if (/^https?:\/\/.+/i.test(raw)) return raw;
  return fallback;
}

function tsToMs(val: unknown): number | undefined {
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: unknown }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return undefined;
}

// ─── Site Config (Cache + Live Firestore) ────────────────────────────────────

export function loadSiteConfig(): SiteConfig {
  try {
    const raw = localStorage.getItem(CONFIG_CACHE_KEY);
    if (!raw) return DEFAULT_SITE_CONFIG;
    return { ...DEFAULT_SITE_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SITE_CONFIG;
  }
}

export function cacheSiteConfig(config: SiteConfig): void {
  try {
    localStorage.setItem(CONFIG_CACHE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage quota errors
  }
}

export async function loadRemoteSiteConfig(): Promise<SiteConfig | null> {
  const path = 'config/site';
  try {
    const snap = await getDoc(doc(db, 'config', 'site'));
    if (!snap.exists()) return null;
    const data = snap.data();
    const merged: SiteConfig = {
      brandShort: sanitizeString(data.brandShort, DEFAULT_SITE_CONFIG.brandShort, 80),
      companyName: sanitizeString(data.companyName, DEFAULT_SITE_CONFIG.companyName, 140),
      phone: sanitizeString(data.phone, DEFAULT_SITE_CONFIG.phone, 30),
      whatsapp: sanitizeString(data.whatsapp, DEFAULT_SITE_CONFIG.whatsapp, 20),
      instagram: sanitizeHttpUrl(data.instagram, DEFAULT_SITE_CONFIG.instagram, 250),
      instagramHandle: sanitizeString(
        data.instagramHandle,
        DEFAULT_SITE_CONFIG.instagramHandle,
        80
      ),
      cin: sanitizeString(data.cin, DEFAULT_SITE_CONFIG.cin, 40),
      address: sanitizeString(data.address, DEFAULT_SITE_CONFIG.address, 400),
      officeHours: sanitizeString(
        data.officeHours,
        DEFAULT_SITE_CONFIG.officeHours || 'Open Daily · Call before visiting',
        120
      ),
      subtext: sanitizeString(data.subtext, DEFAULT_SITE_CONFIG.subtext, 500),
      mapsUrl: sanitizeHttpUrl(data.mapsUrl, EXACT_OFFICE_MAPS_URL, 300),
    };
    cacheSiteConfig(merged);
    return merged;
  } catch (error) {
    console.warn('Could not load remote site config:', error);
    return null;
  }
}

export async function saveRemoteSiteConfig(config: SiteConfig): Promise<SiteConfig> {
  const path = 'config/site';
  const cleanDigits = (config.whatsapp || '').replace(/\D/g, '').slice(0, 20);
  const safeMaps =
    config.mapsUrl && /^https?:\/\/.+/i.test(config.mapsUrl.trim())
      ? config.mapsUrl.trim().slice(0, 300)
      : '';

  const payload = {
    brandShort: sanitizeString(config.brandShort, DEFAULT_SITE_CONFIG.brandShort, 80),
    companyName: sanitizeString(config.companyName, DEFAULT_SITE_CONFIG.companyName, 140),
    phone: sanitizeString(config.phone, DEFAULT_SITE_CONFIG.phone, 30),
    whatsapp:
      cleanDigits.length >= 8 ? cleanDigits : DEFAULT_SITE_CONFIG.whatsapp,
    instagram: sanitizeHttpUrl(config.instagram, DEFAULT_SITE_CONFIG.instagram, 250),
    instagramHandle: sanitizeString(
      config.instagramHandle,
      DEFAULT_SITE_CONFIG.instagramHandle,
      80
    ),
    cin: sanitizeString(config.cin, DEFAULT_SITE_CONFIG.cin, 40),
    address: sanitizeString(config.address, DEFAULT_SITE_CONFIG.address, 400),
    officeHours: sanitizeOptionalString(
      config.officeHours || 'Open Daily · Call before visiting',
      120
    ),
    subtext: sanitizeString(config.subtext, DEFAULT_SITE_CONFIG.subtext, 500),
    mapsUrl: safeMaps,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'config', 'site'), payload);
    const saved: SiteConfig = {
      brandShort: payload.brandShort,
      companyName: payload.companyName,
      phone: payload.phone,
      whatsapp: payload.whatsapp,
      instagram: payload.instagram,
      instagramHandle: payload.instagramHandle,
      cin: payload.cin,
      address: payload.address,
      officeHours: payload.officeHours,
      subtext: payload.subtext,
      mapsUrl: payload.mapsUrl || undefined,
    };
    cacheSiteConfig(saved);
    return saved;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ─── Live Analytics Counters ─────────────────────────────────────────────────

export function trackAnalyticsEvent(key: keyof AnalyticsStats): void {
  if (key === 'visits') {
    try {
      if (sessionStorage.getItem(VISIT_SESSION_KEY) === '1') return;
      sessionStorage.setItem(VISIT_SESSION_KEY, '1');
    } catch {
      // continue if sessionStorage unavailable
    }
  }

  const ref = doc(db, 'analytics', 'global');
  void (async () => {
    try {
      await updateDoc(ref, { [key]: increment(1) });
    } catch (error) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      if (code === 'not-found') {
        try {
          await setDoc(ref, { ...EMPTY_STATS, [key]: 1 });
        } catch (createErr) {
          console.warn('Analytics init skipped:', createErr);
        }
      } else {
        console.warn(`Analytics increment skipped for ${key}:`, error);
      }
    }
  })();
}

export async function loadRemoteStats(): Promise<AnalyticsStats> {
  const path = 'analytics/global';
  try {
    const snap = await getDoc(doc(db, 'analytics', 'global'));
    if (!snap.exists()) return { ...EMPTY_STATS };
    const data = snap.data();
    return {
      visits: typeof data.visits === 'number' ? data.visits : 0,
      quoteViews: typeof data.quoteViews === 'number' ? data.quoteViews : 0,
      quoteSubmits: typeof data.quoteSubmits === 'number' ? data.quoteSubmits : 0,
      whatsappClicks: typeof data.whatsappClicks === 'number' ? data.whatsappClicks : 0,
      callClicks: typeof data.callClicks === 'number' ? data.callClicks : 0,
      instagramClicks: typeof data.instagramClicks === 'number' ? data.instagramClicks : 0,
      mapClicks: typeof data.mapClicks === 'number' ? data.mapClicks : 0,
      estimatorUses: typeof data.estimatorUses === 'number' ? data.estimatorUses : 0,
      energyFlowInteractions:
        typeof data.energyFlowInteractions === 'number' ? data.energyFlowInteractions : 0,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function resetRemoteAnalytics(): Promise<void> {
  const path = 'analytics/global';
  try {
    await setDoc(doc(db, 'analytics', 'global'), { ...EMPTY_STATS });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ─── Live Quote Leads (Public Write-Only, Owner Read/Manage) ────────────────

export async function submitLeadToFirestore(
  record: Omit<LeadRecord, 'id' | 'time' | 'status' | 'createdAtMs'>
): Promise<string> {
  const path = 'leads';
  const payload = {
    name: sanitizeString(record.name, 'Customer', 100),
    phone: sanitizeString(record.phone, '', 25),
    city: sanitizeString(record.city, 'Mahasamund', 120),
    property: sanitizeString(record.property, 'Home', 60),
    bill: sanitizeString(record.bill, 'Not given', 40),
    system: sanitizeString(record.system, 'Not Sure — Help Me Choose', 100),
    notes: sanitizeOptionalString(record.notes, 600),
    time: new Date().toLocaleString('en-IN').slice(0, 60),
    status: 'new' as LeadStatus,
    createdAt: serverTimestamp(),
  };

  try {
    const docRef = await addDoc(collection(db, path), payload);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadRemoteLeads(): Promise<LeadRecord[]> {
  const path = 'leads';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        phone: String(data.phone || ''),
        city: String(data.city || ''),
        property: String(data.property || ''),
        bill: String(data.bill || ''),
        system: String(data.system || ''),
        notes: typeof data.notes === 'string' && data.notes.length > 0 ? data.notes : undefined,
        time: String(data.time || ''),
        status:
          data.status === 'contacted' || data.status === 'closed'
            ? data.status
            : 'new',
        createdAtMs: tsToMs(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateLeadStatus(id: string, status: LeadStatus): Promise<void> {
  const path = `leads/${id}`;
  try {
    await updateDoc(doc(db, 'leads', id), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRemoteLead(id: string): Promise<void> {
  const path = `leads/${id}`;
  try {
    await deleteDoc(doc(db, 'leads', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ─── Live Customer Reviews (Moderated) ───────────────────────────────────────

export async function loadApprovedReviews(): Promise<CustomerReview[]> {
  const path = 'reviews';
  try {
    const q = query(
      collection(db, path),
      where('approved', '==', true),
      limit(50)
    );
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        location: String(data.location || ''),
        systemSize: String(data.systemSize || ''),
        rating: Math.min(5, Math.max(1, Math.round(Number(data.rating) || 5))),
        comment: String(data.comment || ''),
        approved: Boolean(data.approved),
        createdAtMs: tsToMs(data.createdAt),
      };
    });
    return rows.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch (error) {
    console.warn('Could not load approved reviews:', error);
    return [];
  }
}

export async function loadAllReviews(): Promise<CustomerReview[]> {
  const path = 'reviews';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        location: String(data.location || ''),
        systemSize: String(data.systemSize || ''),
        rating: Math.min(5, Math.max(1, Math.round(Number(data.rating) || 5))),
        comment: String(data.comment || ''),
        approved: Boolean(data.approved),
        createdAtMs: tsToMs(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitReviewForApproval(input: {
  name: string;
  location: string;
  systemSize: string;
  rating: number;
  comment: string;
}): Promise<string> {
  const path = 'reviews';
  const payload = {
    name: sanitizeString(input.name, 'Customer', 80),
    location: sanitizeString(input.location, 'Mahasamund', 100),
    systemSize: sanitizeString(input.systemSize, 'Home Solar', 60),
    rating: Math.min(5, Math.max(1, Math.round(Number(input.rating) || 5))),
    comment: sanitizeString(input.comment, '', 600),
    approved: false,
    createdAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, path), payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addOwnerReview(input: {
  name: string;
  location: string;
  systemSize: string;
  rating: number;
  comment: string;
}): Promise<string> {
  const path = 'reviews';
  const payload = {
    name: sanitizeString(input.name, 'Customer', 80),
    location: sanitizeString(input.location, 'Mahasamund', 100),
    systemSize: sanitizeString(input.systemSize, 'Home Solar', 60),
    rating: Math.min(5, Math.max(1, Math.round(Number(input.rating) || 5))),
    comment: sanitizeString(input.comment, '', 600),
    approved: true,
    createdAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, path), payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function setReviewApproved(id: string, approved: boolean): Promise<void> {
  const path = `reviews/${id}`;
  try {
    await updateDoc(doc(db, 'reviews', id), { approved });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRemoteReview(id: string): Promise<void> {
  const path = `reviews/${id}`;
  try {
    await deleteDoc(doc(db, 'reviews', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
