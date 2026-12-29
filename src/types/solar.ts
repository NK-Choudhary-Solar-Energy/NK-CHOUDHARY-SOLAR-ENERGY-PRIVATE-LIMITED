export type AppView = 'home' | 'quote' | 'analytics';

export type AudienceMode = 'residential' | 'commercial';

export type SystemTopology = 'on-grid' | 'off-grid' | 'hybrid';

export type RoofType = 'rcc' | 'tin' | 'ground';

export interface SiteConfig {
  brandShort: string;
  companyName: string;
  phone: string;
  whatsapp: string;
  instagram: string;
  instagramHandle: string;
  cin: string;
  address: string;
  officeHours?: string;
  subtext: string;
  mapsUrl?: string;
}

export interface AnalyticsStats {
  visits: number;
  quoteViews: number;
  quoteSubmits: number;
  whatsappClicks: number;
  callClicks: number;
  instagramClicks: number;
  mapClicks: number;
  estimatorUses: number;
  energyFlowInteractions: number;
}

export type LeadStatus = 'new' | 'contacted' | 'closed';

export interface LeadRecord {
  id: string;
  name: string;
  phone: string;
  city: string;
  property: string;
  bill: string;
  system: string;
  notes?: string;
  time: string;
  status?: LeadStatus;
  createdAtMs?: number;
}

export interface CustomerReview {
  id: string;
  name: string;
  location: string;
  systemSize: string;
  rating: number;
  comment: string;
  approved: boolean;
  createdAtMs?: number;
}

export interface QuotePrefill {
  system?: string;
  bill?: number;
  property?: string;
}

export interface SolarEstimate {
  monthlyBill: number;
  estimatedUnitsPerMonth: number;
  capacityKw: number;
  roofMinSqft: number;
  roofMaxSqft: number;
  monthlyGenerationUnits: number;
  monthlySavings: number;
  annualSavings: number;
  grossCost: number;
  subsidyAmount: number;
  netCost: number;
  paybackYears: number;
  twentyFiveYearSavings: number;
  annualCo2Tonnes: number;
  treesEquivalent: number;
  yearlyBreakdown: Array<{
    year: number;
    cumulativeSavings: number;
    netCostLine: number;
    netProfit: number;
  }>;
}
