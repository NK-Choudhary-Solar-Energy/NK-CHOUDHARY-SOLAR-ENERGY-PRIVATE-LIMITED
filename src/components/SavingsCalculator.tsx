import { useMemo, useRef, useState } from 'react';
import { ArrowRight, Leaf } from 'lucide-react';
import type { AudienceMode, RoofType } from '../types/solar';
import { calculateSolarEstimate, formatINR, formatLakhs } from '../lib/solarData';
import { trackAnalyticsEvent } from '../lib/storage';

interface SavingsCalculatorProps {
  audience: AudienceMode;
  onAudienceChange: (mode: AudienceMode) => void;
  onRequestQuote: (params: { bill: number; capacityKw: number; property: string }) => void;
}

export function SavingsCalculator({
  audience,
  onAudienceChange,
  onRequestQuote,
}: SavingsCalculatorProps) {
  const [bill, setBill] = useState<number>(audience === 'residential' ? 3500 : 18000);
  const [roofType, setRoofType] = useState<RoofType>('rcc');
  const [hoverYear, setHoverYear] = useState<number | null>(null);
  const hasTrackedRef = useRef(false);

  const handleAudienceSwitch = (mode: AudienceMode) => {
    onAudienceChange(mode);
    if (mode === 'residential' && bill > 20000) setBill(3500);
    if (mode === 'commercial' && bill < 8000) setBill(18000);
  };

  const trackUse = () => {
    if (!hasTrackedRef.current) {
      hasTrackedRef.current = true;
      trackAnalyticsEvent('estimatorUses');
    }
  };

  const estimate = useMemo(
    () => calculateSolarEstimate(bill, audience, roofType),
    [bill, audience, roofType]
  );

  const sliderMin = audience === 'residential' ? 1000 : 5000;
  const sliderMax = audience === 'residential' ? 20000 : 60000;
  const sliderStep = audience === 'residential' ? 500 : 1000;

  const chartW = 560;
  const chartH = 220;
  const padL = 56;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const maxY = Math.max(estimate.twentyFiveYearSavings * 1.08, estimate.netCost * 1.35);
  const xForYear = (yr: number) => padL + ((yr - 1) / 24) * innerW;
  const yForVal = (val: number) => padT + innerH - (val / maxY) * innerH;

  const linePath = estimate.yearlyBreakdown
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xForYear(pt.year).toFixed(1)} ${yForVal(pt.cumulativeSavings).toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${xForYear(25).toFixed(1)} ${(padT + innerH).toFixed(1)} L ${xForYear(1).toFixed(1)} ${(padT + innerH).toFixed(1)} Z`;

  const netCostY = yForVal(estimate.netCost);
  const activePoint =
    hoverYear !== null
      ? estimate.yearlyBreakdown.find((d) => d.year === hoverYear) ?? null
      : estimate.yearlyBreakdown[24];

  const breakEvenYear = Math.min(25, Math.max(1, Math.round(estimate.paybackYears)));

  return (
    <section id="calculator" className="scroll-mt-20 py-14 sm:py-20 lg:py-24 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-7 sm:mb-10">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold tracking-wide text-[#2d7a6d] mb-2">
              Bill &amp; Savings Calculator
            </div>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-[-0.02em] text-[#1e293b]">
              Check how much money solar can save you
            </h2>
            <p className="text-[#475569] mt-2.5 text-sm sm:text-base leading-relaxed">
              Slide to your monthly electricity bill to see the right solar size, government subsidy (up to ₹78,000 for homes), and yearly savings.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:inline-flex items-center p-1 rounded-xl bg-[#eef3f7] border border-[#dfe6ed] w-full sm:w-auto" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={audience === 'residential'}
              onClick={() => handleAudienceSwitch('residential')}
              className={`px-3 sm:px-4 py-2.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                audience === 'residential'
                  ? 'bg-[#243447] text-white'
                  : 'text-[#475569] hover:text-[#1e293b]'
              }`}
            >
              For Home
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={audience === 'commercial'}
              onClick={() => handleAudienceSwitch('commercial')}
              className={`px-3 sm:px-4 py-2.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                audience === 'commercial'
                  ? 'bg-[#243447] text-white'
                  : 'text-[#475569] hover:text-[#1e293b]'
              }`}
            >
              For Shop / Factory
            </button>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-5 sm:gap-8 items-stretch">
          <div className="lg:col-span-5 bg-[#f8f9fb] rounded-2xl border border-[#dfe6ed] p-5 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-6">
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                  <label htmlFor="calcBillSlider" className="text-sm font-semibold text-[#1e293b]">
                    Your monthly electricity bill
                  </label>
                  <span className="font-mono text-xl sm:text-2xl font-semibold text-[#1e293b] tabular-nums">
                    {formatINR(bill)}
                  </span>
                </div>
                <input
                  id="calcBillSlider"
                  type="range"
                  min={sliderMin}
                  max={sliderMax}
                  step={sliderStep}
                  value={bill}
                  onChange={(e) => {
                    setBill(Number(e.target.value));
                    trackUse();
                  }}
                  className="solar-slider w-full bg-[#dbe4ec]"
                />
                <div className="flex justify-between text-xs font-mono text-[#64748b] mt-2 tabular-nums">
                  <span>{formatINR(sliderMin)}</span>
                  <span>{formatINR(Math.round((sliderMin + sliderMax) / 2))}</span>
                  <span>{formatINR(sliderMax)}+</span>
                </div>
              </div>

              <div>
                <div className="text-sm font-semibold text-[#1e293b] mb-2.5">Where will you put panels?</div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'rcc' as RoofType, label: 'Flat Roof' },
                    { id: 'tin' as RoofType, label: 'Tin Shed' },
                    { id: 'ground' as RoofType, label: 'Open Land' },
                  ].map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        setRoofType(option.id);
                        trackUse();
                      }}
                      className={`py-2.5 px-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                        roofType === option.id
                          ? 'bg-[#243447] border-[#243447] text-white'
                          : 'bg-white border-[#dfe6ed] text-[#475569] hover:border-[#94a3b8]'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-5 border-t border-[#e2e8f0] space-y-3 text-sm">
                <div className="flex justify-between items-start gap-3">
                  <span className="text-[#475569]">Best solar size</span>
                  <span className="font-mono font-semibold text-[#1e293b] tabular-nums text-right">
                    {estimate.capacityKw} kW <span className="block sm:inline text-xs font-normal text-[#64748b]">({estimate.roofMinSqft}–{estimate.roofMaxSqft} sq.ft.)</span>
                  </span>
                </div>
                <div className="flex justify-between items-center gap-3">
                  <span className="text-[#475569]">Approx. total cost</span>
                  <span className="font-mono font-medium text-[#1e293b] tabular-nums">
                    {formatINR(estimate.grossCost)}
                  </span>
                </div>
                {audience === 'residential' && (
                  <div className="flex justify-between items-center gap-3">
                    <span className="text-[#2d7a6d] font-medium">Govt. subsidy (in bank)</span>
                    <span className="font-mono font-semibold text-[#2d7a6d] tabular-nums">
                      −{formatINR(estimate.subsidyAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center gap-3 pt-3 border-t border-[#e2e8f0]">
                  <span className="font-semibold text-[#1e293b]">Your final cost</span>
                  <span className="font-mono text-lg font-semibold text-[#1e293b] tabular-nums">
                    {formatINR(estimate.netCost)}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onRequestQuote({
                  bill,
                  capacityKw: estimate.capacityKw,
                  property:
                    audience === 'residential'
                      ? 'Residential Home'
                      : 'Commercial Shop / Office',
                })
              }
              className="btn-solar-sweep w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-[#d9822b] hover:bg-[#c27020] text-white font-bold text-sm transition-colors cursor-pointer"
            >
              Ask Exact Price for {estimate.capacityKw} kW
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-7 bg-[#243447] text-white rounded-2xl p-5 sm:p-8 flex flex-col justify-between gap-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-5 pb-5 sm:pb-6 border-b border-white/12">
              <div>
                <div className="text-xs text-[#cbd5e1]">Monthly Saving</div>
                <div className="font-mono text-xl sm:text-2xl font-semibold text-[#96d6c7] mt-1 tabular-nums">
                  {formatINR(estimate.monthlySavings)}
                </div>
                <div className="text-[11px] text-[#cbd5e1] mt-0.5 tabular-nums">
                  ~{estimate.monthlyGenerationUnits} units/mo
                </div>
              </div>
              <div>
                <div className="text-xs text-[#cbd5e1]">Yearly Saving</div>
                <div className="font-mono text-xl sm:text-2xl font-semibold text-[#f3be7c] mt-1 tabular-nums">
                  {formatINR(estimate.annualSavings)}
                </div>
                <div className="text-[11px] text-[#cbd5e1] mt-0.5">
                  ~{audience === 'residential' ? '86%' : '84%'} bill cut
                </div>
              </div>
              <div>
                <div className="text-xs text-[#cbd5e1]">Money Back In</div>
                <div className="font-mono text-xl sm:text-2xl font-semibold text-white mt-1 tabular-nums">
                  {estimate.paybackYears} yrs
                </div>
                <div className="text-[11px] text-[#cbd5e1] mt-0.5">
                  Then free power
                </div>
              </div>
              <div>
                <div className="text-xs text-[#cbd5e1]">25-Yr Saving</div>
                <div className="font-mono text-xl sm:text-2xl font-semibold text-white mt-1 tabular-nums">
                  {formatLakhs(estimate.twentyFiveYearSavings)}
                </div>
                <div className="text-[11px] text-[#cbd5e1] mt-0.5">
                  Lifetime total
                </div>
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <div className="text-sm font-semibold text-white">
                  25-year savings chart
                </div>
                {activePoint && (
                  <div className="text-xs font-mono text-[#e2e8f0] tabular-nums">
                    Year {activePoint.year}: <span className="text-[#f3be7c] font-semibold">{formatLakhs(activePoint.cumulativeSavings)}</span> saved
                    {activePoint.netProfit >= 0 && (
                      <span className="text-[#96d6c7]"> · +{formatLakhs(activePoint.netProfit)} profit</span>
                    )}
                  </div>
                )}
              </div>

              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full h-auto block"
                onMouseLeave={() => setHoverYear(null)}
              >
                <defs>
                  <linearGradient id="roiFillSoft" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e5953a" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#e5953a" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const val = maxY * t;
                  const y = yForVal(val);
                  return (
                    <g key={t}>
                      <line x1={padL} y1={y} x2={chartW - padR} y2={y} stroke="#ffffff" strokeOpacity="0.09" />
                      <text x={padL - 8} y={y + 4} textAnchor="end" fill="#cbd5e1" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                        {formatLakhs(val).replace('₹', '')}
                      </text>
                    </g>
                  );
                })}

                <line
                  x1={padL}
                  y1={netCostY}
                  x2={chartW - padR}
                  y2={netCostY}
                  stroke="#96d6c7"
                  strokeOpacity="0.65"
                  strokeWidth="1.2"
                  strokeDasharray="4 4"
                />
                <text x={chartW - padR} y={Math.max(padT + 10, netCostY - 6)} textAnchor="end" fill="#96d6c7" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                  Your Cost {formatLakhs(estimate.netCost)}
                </text>

                <path d={areaPath} fill="url(#roiFillSoft)" />
                <path d={linePath} fill="none" stroke="#e5953a" strokeWidth="2.5" strokeLinejoin="round" />

                <circle
                  cx={xForYear(breakEvenYear)}
                  cy={yForVal(estimate.yearlyBreakdown[breakEvenYear - 1]?.cumulativeSavings ?? 0)}
                  r="4.5"
                  fill="#96d6c7"
                  stroke="#243447"
                  strokeWidth="2"
                />

                {hoverYear !== null && activePoint && (
                  <g>
                    <line
                      x1={xForYear(hoverYear)}
                      y1={padT}
                      x2={xForYear(hoverYear)}
                      y2={padT + innerH}
                      stroke="#ffffff"
                      strokeOpacity="0.28"
                      strokeDasharray="3 3"
                    />
                    <circle
                      cx={xForYear(hoverYear)}
                      cy={yForVal(activePoint.cumulativeSavings)}
                      r="5.5"
                      fill="#e5953a"
                      stroke="#243447"
                      strokeWidth="2"
                    />
                  </g>
                )}

                {[1, 5, 10, 15, 20, 25].map((yr) => (
                  <text key={yr} x={xForYear(yr)} y={chartH - 10} textAnchor="middle" fill="#cbd5e1" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                    Yr {yr}
                  </text>
                ))}

                {estimate.yearlyBreakdown.map((pt) => (
                  <rect
                    key={pt.year}
                    x={xForYear(pt.year) - innerW / 48}
                    y={padT}
                    width={innerW / 24}
                    height={innerH}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoverYear(pt.year)}
                    onPointerDown={() => setHoverYear(pt.year)}
                    onClick={() => setHoverYear(pt.year)}
                  />
                ))}
              </svg>

              {/* Touch-friendly quick year buttons for phones */}
              <div className="mt-3 flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="text-[11px] text-[#cbd5e1] mr-1">Tap year:</span>
                {[1, 5, 10, 15, 20, 25].map((yr) => {
                  const selected = (hoverYear ?? 25) === yr;
                  return (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setHoverYear(yr)}
                      className={`px-2.5 py-1.5 rounded-lg font-mono text-[11px] font-semibold transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#e5953a] text-[#1e293b]'
                          : 'bg-white/10 text-[#e2e8f0] hover:bg-white/20'
                      }`}
                    >
                      Yr {yr}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-5 border-t border-white/12 flex flex-wrap items-center justify-between gap-4 text-xs text-[#e2e8f0]">
              <div className="inline-flex items-center gap-2">
                <Leaf className="w-4 h-4 text-[#96d6c7] shrink-0" />
                <span>
                  Saves approx. <strong className="font-mono text-white tabular-nums">{estimate.annualCo2Tonnes} tonnes CO₂/yr</strong> — like planting <strong className="font-mono text-white tabular-nums">{estimate.treesEquivalent} trees</strong> every year.
                </span>
              </div>
              <span className="text-[#cbd5e1]">*Final price depends on roof check.</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
