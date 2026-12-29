import type { AudienceMode, RoofType, SiteConfig, SolarEstimate } from '../types/solar';

export const EXACT_OFFICE_MAPS_URL = 'https://maps.app.goo.gl/6H25rsRQTtPDq91q7';

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  brandShort: 'NK Choudhary Solar',
  companyName: 'NK Choudhary Solar Energy Private Limited',
  phone: '+91 9753545921',
  whatsapp: '919753545921',
  instagram: 'https://www.instagram.com/nkchoudhary_solar_energy',
  instagramHandle: '@nkchoudhary_solar_energy',
  cin: 'U35105CT2025PTC019058',
  address:
    'Near of Anganbadi, Ward No-09, Jharband, Bhanwarpur (Bhanwarpur), Mahasamund – 493558, Chhattisgarh, India',
  officeHours: 'Open Daily · Call before visiting',
  subtext:
    'Cut electricity bills by up to 90% with durable On-Grid, Off-Grid & Hybrid rooftop solar installations engineered for Mahasamund, Chhattisgarh and nearby regions.',
  mapsUrl: EXACT_OFFICE_MAPS_URL,
};

export interface SolarPlan {
  id: string;
  tierLabel: string;
  title: string;
  subtitle: string;
  quoteValue: string;
  featured?: boolean;
  audience: AudienceMode | 'both';
  subsidyNote: string;
  capacityRange: string;
  dailyOutput: string;
  roofArea: string;
  features: string[];
  ctaLabel: string;
}

export function getOfficeMapsUrl(config: SiteConfig): string {
  if (config.mapsUrl && config.mapsUrl.trim().startsWith('https://')) {
    return config.mapsUrl.trim();
  }
  if (config.mapsUrl && config.mapsUrl.trim().startsWith('http://')) {
    return config.mapsUrl.trim();
  }
  return EXACT_OFFICE_MAPS_URL;
}

export const SOLAR_PLANS: SolarPlan[] = [
  {
    id: 'starter-home',
    tierLabel: 'Small & Medium Home',
    title: '2 kW – 3 kW On-Grid',
    subtitle: 'Best for homes with monthly electricity bills around ₹1,500 to ₹3,500.',
    quoteValue: '2 kW - 3 kW On-Grid Home',
    audience: 'residential',
    subsidyNote: 'Up to ₹60,000 – ₹78,000 Govt. Subsidy',
    capacityRange: '2–3 kW',
    dailyOutput: '8 – 12 units/day',
    roofArea: '200 – 300 sq.ft.',
    features: [
      'High-power Mono PERC or Bifacial solar panels',
      'Smart inverter with mobile phone tracking',
      'Strong rust-free iron stand (keeps roof usable)',
      'Full safety kit: earthing, switches & lightning rod',
      'Complete help with CSPDCL net meter & subsidy forms',
    ],
    ctaLabel: 'Ask Price',
  },
  {
    id: 'large-home-hybrid',
    tierLabel: 'Big Home & Villa',
    title: '5 kW – 10 kW On-Grid / Hybrid',
    subtitle: 'Made for homes with ACs, water pumps, EV chargers & bills of ₹4,500 to ₹10,000+.',
    quoteValue: '5 kW - 10 kW On-Grid / Hybrid',
    featured: true,
    audience: 'both',
    subsidyNote: 'Up to ₹78,000 Govt. Subsidy for Homes',
    capacityRange: '5–10 kW',
    dailyOutput: '20 – 40 units/day',
    roofArea: '500 – 950 sq.ft.',
    features: [
      'Top-grade Bifacial / TOPCon panels (25-year warranty)',
      '3-Phase smart inverter with Wi-Fi app tracking',
      'Option to add battery backup for power cuts (Hybrid)',
      'Strong surge protection, dual earthing & thick wiring',
      'Fast fitting & full net-metering help',
    ],
    ctaLabel: 'Ask Price',
  },
  {
    id: 'commercial-industrial',
    tierLabel: 'Shop, Mill & Factory',
    title: '15 kW+ Custom Plant',
    subtitle: 'Big solar systems for rice mills, factories, schools, hospitals, petrol pumps & shops.',
    quoteValue: '15 kW+ Commercial / Industrial',
    audience: 'commercial',
    subsidyNote: 'Fast payback in 3–4 years + tax savings',
    capacityRange: '15 kW – 200 kW+',
    dailyOutput: '60 – 800+ units/day',
    roofArea: 'Roof, Tin Shed or Land',
    features: [
      'Complete electricity load & roof shade checking',
      'Fits on RCC roof, tin shed, or open ground',
      'Heavy-duty inverters with remote health checks',
      'All safety checks & electricity dept. approvals',
      'Optional yearly cleaning & service plan',
    ],
    ctaLabel: 'Book Free Visit',
  },
];

export interface GalleryProject {
  id: string;
  title: string;
  category: string;
  specs: string;
  description: string;
  imageUrl: string;
  alt: string;
  fallbackTone: 'forest' | 'amber' | 'slate';
}

export const GALLERY_PROJECTS: GalleryProject[] = [
  {
    id: 'rooftop-array',
    title: 'Modern Rooftop Arrays',
    category: 'Residential',
    specs: '3 kW – 10 kW · Mono PERC & Bifacial',
    description:
      'Elevated hot-dip galvanized structures preserve usable terrace space while keeping panels angled for maximum Chhattisgarh sunlight year-round.',
    imageUrl: 'https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?auto=format&fit=crop&w=1000&q=80',
    alt: 'Residential rooftop solar panels angled under clear sky',
    fallbackTone: 'forest',
  },
  {
    id: 'commercial-scale',
    title: 'Commercial & Industrial Scale',
    category: 'Industrial',
    specs: '15 kW – 100 kW+ · High-Yield String Inverters',
    description:
      'Heavy-duty shed-mounted and ground-mounted solar arrays built to offset peak daytime demand across rice mills, cold storage units, and schools.',
    imageUrl: 'https://images.unsplash.com/photo-1497440001374-f26997328c1b?auto=format&fit=crop&w=1000&q=80',
    alt: 'Large scale commercial solar array installation',
    fallbackTone: 'amber',
  },
  {
    id: 'inspection-safety',
    title: 'Engineered Installation & Safety',
    category: 'Quality & O&M',
    specs: 'ACDB / DCDB · Dual Earthing · Lightning Arrestor',
    description:
      'Every plant undergoes voltage checks, proper cable dressing, surge protection, and earthing testing before commissioning and net meter sync.',
    imageUrl: 'https://images.unsplash.com/photo-1559302504-64aae6ca6b6d?auto=format&fit=crop&w=1000&q=80',
    alt: 'Solar technician inspecting photovoltaic array connections',
    fallbackTone: 'slate',
  },
];

export const HERO_IMAGE_URL =
  'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=1200&q=85';

export const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Free Site & Shadow Audit',
    description:
      'Our team inspects your roof dimensions, shading from nearby buildings or trees, sanctioned load, and monthly electricity bills.',
  },
  {
    step: '02',
    title: 'System Design & Subsidy Filing',
    description:
      'We prepare your tailored kW capacity layout, transparent quotation, and assist with PM Surya Ghar portal registration where eligible.',
  },
  {
    step: '03',
    title: 'Clean, Safe Installation',
    description:
      'Certified technicians install galvanized mounting structures, Tier-1 panels, smart inverters, earthing, and lightning protection.',
  },
  {
    step: '04',
    title: 'Net Metering & After-Care',
    description:
      'We coordinate CSPDCL inspection, bidirectional net meter activation, app monitoring setup, and ongoing warranty support.',
  },
];

export function calculateResidentialSubsidy(capacityKw: number): number {
  if (capacityKw <= 0) return 0;
  if (capacityKw === 1) return 30000;
  if (capacityKw === 2) return 60000;
  return 78000; // Capped at ₹78,000 for 3 kW and above under PM Surya Ghar
}

export function calculateSolarEstimate(
  monthlyBill: number,
  audience: AudienceMode,
  roofType: RoofType
): SolarEstimate {
  const tariffPerUnit = audience === 'residential' ? 7.5 : 9.2;
  const unitsPerKwMonth = 122; // Realistic Chhattisgarh annual average (~4.07 units/kW/day)
  const estimatedUnitsPerMonth = Math.round(monthlyBill / tariffPerUnit);

  const rawKw = estimatedUnitsPerMonth / unitsPerKwMonth;
  const capacityKw =
    audience === 'residential'
      ? Math.max(1, Math.min(20, Math.round(rawKw)))
      : Math.max(5, Math.min(100, Math.round(rawKw / 5) * 5 || 5));

  const monthlyGenerationUnits = capacityKw * unitsPerKwMonth;
  const roofMultiplier = roofType === 'tin' ? 85 : roofType === 'ground' ? 105 : 92;
  const roofMinSqft = Math.round(capacityKw * (roofMultiplier - 6));
  const roofMaxSqft = Math.round(capacityKw * (roofMultiplier + 8));

  const offsetRatio = audience === 'residential' ? 0.86 : 0.84;
  const monthlySavings = Math.round(Math.min(monthlyBill * offsetRatio, monthlyGenerationUnits * tariffPerUnit * 0.92));
  const annualSavings = monthlySavings * 12;

  // Indicative market turn-key pricing in INR per kW
  let costPerKw = 58000;
  if (audience === 'commercial') {
    costPerKw = capacityKw >= 30 ? 48000 : 52000;
  } else {
    if (capacityKw <= 2) costPerKw = 64000;
    else if (capacityKw <= 3) costPerKw = 60000;
    else if (capacityKw <= 5) costPerKw = 56000;
    else costPerKw = 53000;
  }
  if (roofType === 'ground') costPerKw += 4000;
  if (roofType === 'tin') costPerKw -= 2000;

  const grossCost = Math.round(capacityKw * costPerKw);
  const subsidyAmount = audience === 'residential' ? calculateResidentialSubsidy(capacityKw) : 0;
  const netCost = Math.max(0, grossCost - subsidyAmount);
  const paybackYears = annualSavings > 0 ? Number((netCost / annualSavings).toFixed(1)) : 0;

  // 25-year projection accounting for ~3.5% annual grid tariff escalation and ~0.5% panel degradation
  const yearlyBreakdown: SolarEstimate['yearlyBreakdown'] = [];
  let cumulativeSavings = 0;
  for (let year = 1; year <= 25; year++) {
    const degradation = Math.pow(0.995, year - 1);
    const tariffEscalation = Math.pow(1.035, year - 1);
    cumulativeSavings += annualSavings * degradation * tariffEscalation;
    yearlyBreakdown.push({
      year,
      cumulativeSavings: Math.round(cumulativeSavings),
      netCostLine: netCost,
      netProfit: Math.round(cumulativeSavings - netCost),
    });
  }

  const twentyFiveYearSavings = yearlyBreakdown[24]?.cumulativeSavings ?? annualSavings * 25;
  const annualCo2Tonnes = Number(((monthlyGenerationUnits * 12 * 0.82) / 1000).toFixed(1));
  const treesEquivalent = Math.round((annualCo2Tonnes * 1000) / 21);

  return {
    monthlyBill,
    estimatedUnitsPerMonth,
    capacityKw,
    roofMinSqft,
    roofMaxSqft,
    monthlyGenerationUnits,
    monthlySavings,
    annualSavings,
    grossCost,
    subsidyAmount,
    netCost,
    paybackYears,
    twentyFiveYearSavings,
    annualCo2Tonnes,
    treesEquivalent,
    yearlyBreakdown,
  };
}

export function formatINR(value: number): string {
  return '₹' + Math.round(value).toLocaleString('en-IN');
}

export function formatLakhs(value: number): string {
  if (value >= 10000000) {
    return `₹${(value / 10000000).toFixed(2)} Cr`;
  }
  if (value >= 100000) {
    return `₹${(value / 100000).toFixed(1)} L`;
  }
  return formatINR(value);
}
