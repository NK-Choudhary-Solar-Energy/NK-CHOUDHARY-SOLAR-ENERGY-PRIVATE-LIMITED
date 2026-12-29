import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, ZapOff, Zap } from 'lucide-react';
import type { SystemTopology } from '../types/solar';
import { trackAnalyticsEvent } from '../lib/storage';

const SYSTEM_TABS: Array<{ id: SystemTopology; label: string; shortLabel: string }> = [
  { id: 'hybrid', label: 'Hybrid (Both)', shortLabel: 'Hybrid' },
  { id: 'on-grid', label: 'On-Grid', shortLabel: 'On-Grid' },
  { id: 'off-grid', label: 'Off-Grid (Battery)', shortLabel: 'Off-Grid' },
];

function formatHour(hour: number): string {
  const h = Math.floor(hour) % 24;
  const m = Math.round((hour - Math.floor(hour)) * 60) % 60;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const displayH = h % 12 === 0 ? 12 : h % 12;
  return `${displayH}:${m.toString().padStart(2, '0')} ${suffix}`;
}

export function SolarEnergyFlow() {
  const [topology, setTopology] = useState<SystemTopology>('hybrid');
  const [hour, setHour] = useState<number>(12.5);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [gridOutage, setGridOutage] = useState<boolean>(false);
  const hasTrackedRef = useRef(false);

  const markInteraction = () => {
    if (!hasTrackedRef.current) {
      hasTrackedRef.current = true;
      trackAnalyticsEvent('energyFlowInteractions');
    }
  };

  useEffect(() => {
    if (!isPlaying) return;
    const interval = window.setInterval(() => {
      setHour((prev) => {
        const next = prev + 0.15;
        return next >= 24 ? 0 : Number(next.toFixed(2));
      });
    }, 90);
    return () => window.clearInterval(interval);
  }, [isPlaying]);

  const sim = useMemo(() => {
    const isDay = hour >= 6 && hour <= 18.5;
    const solarProgress = isDay ? (hour - 6) / 12.5 : 0;
    const irradiance = isDay ? Math.pow(Math.sin(solarProgress * Math.PI), 1.25) : 0;

    const maxSolarKw = 4.6;
    const solarKw = Number((maxSolarKw * irradiance).toFixed(1));

    const morningBump = Math.exp(-Math.pow(hour - 8.5, 2) / 3.5) * 1.1;
    const middayAC = Math.exp(-Math.pow(hour - 14.0, 2) / 6.5) * 1.8;
    const eveningPeak = Math.exp(-Math.pow(hour - 20.0, 2) / 5.5) * 2.1;
    const baseLoad = 0.6;
    const homeLoadKw = Number((baseLoad + morningBump + middayAC + eveningPeak).toFixed(1));

    const hasBattery = topology === 'hybrid' || topology === 'off-grid';
    const hasGrid = topology === 'hybrid' || topology === 'on-grid';

    let effectiveSolarKw = solarKw;
    let solarToHome = 0;
    let batteryCharge = 0;
    let batteryDischarge = 0;
    let gridExport = 0;
    let gridImport = 0;
    let homePowered = true;

    if (gridOutage && topology === 'on-grid') {
      effectiveSolarKw = 0;
      homePowered = false;
    } else {
      solarToHome = Math.min(effectiveSolarKw, homeLoadKw);
      const surplus = Math.max(0, effectiveSolarKw - homeLoadKw);
      const deficit = Math.max(0, homeLoadKw - effectiveSolarKw);

      if (hasBattery && surplus > 0) {
        batteryCharge = Number(Math.min(surplus, 2.2).toFixed(1));
      }
      if (hasGrid && !gridOutage && surplus - batteryCharge > 0) {
        gridExport = Number((surplus - batteryCharge).toFixed(1));
      }

      if (deficit > 0) {
        if (topology === 'off-grid') {
          batteryDischarge = Number(deficit.toFixed(1));
        } else if (topology === 'hybrid') {
          if (gridOutage) {
            batteryDischarge = Number(deficit.toFixed(1));
          } else {
            batteryDischarge = Number(Math.min(deficit, 1.8).toFixed(1));
            gridImport = Number(Math.max(0, deficit - batteryDischarge).toFixed(1));
          }
        } else if (topology === 'on-grid') {
          gridImport = Number(deficit.toFixed(1));
        }
      }
    }

    const socRaw = 42 + Math.sin(((hour - 7.5) / 24) * Math.PI * 2) * 34 + (isDay ? irradiance * 22 : -8);
    const batterySoc = Math.max(20, Math.min(98, Math.round(socRaw)));

    let skyTop = '#1f2d3d';
    let skyBottom = '#33475b';
    let phaseLabel = 'Night Time';
    let isLightSky = false;
    if (hour >= 5.5 && hour < 7.5) {
      skyTop = '#8da9c4';
      skyBottom = '#f2d0a9';
      phaseLabel = 'Morning Sunrise';
      isLightSky = true;
    } else if (hour >= 7.5 && hour < 10.5) {
      skyTop = '#a9cde4';
      skyBottom = '#eaf3f8';
      phaseLabel = 'Morning Sunlight';
      isLightSky = true;
    } else if (hour >= 10.5 && hour < 15.5) {
      skyTop = '#8ec0df';
      skyBottom = '#e4f0f7';
      phaseLabel = 'Strong Afternoon Sun';
      isLightSky = true;
    } else if (hour >= 15.5 && hour < 18.5) {
      skyTop = '#99b4c9';
      skyBottom = '#f3dcc2';
      phaseLabel = 'Evening Sun';
      isLightSky = true;
    } else if (hour >= 18.5 && hour < 20) {
      skyTop = '#3e536b';
      skyBottom = '#7d6f7a';
      phaseLabel = 'Sunset';
      isLightSky = false;
    }

    const sunX = 70 + solarProgress * 620;
    const sunY = isDay ? 128 - Math.sin(solarProgress * Math.PI) * 90 : 200;

    const nightHour = hour > 18.5 ? hour - 18.5 : hour + 5.5;
    const moonProgress = Math.max(0, Math.min(1, nightHour / 11.5));
    const moonX = 95 + moonProgress * 570;
    const moonY = !isDay ? 112 - Math.sin(moonProgress * Math.PI) * 72 : 200;

    let narrative = '';
    if (gridOutage && topology === 'on-grid') {
      narrative =
        'Grid power is off. Normal On-Grid solar turns off for safety during a power cut and restarts as soon as electricity comes back.';
    } else if (gridOutage && hasBattery) {
      narrative =
        effectiveSolarKw >= homeLoadKw
          ? `Even during a power cut, your home stays fully ON with sunlight (${effectiveSolarKw} kW)${batteryCharge > 0 ? ` and saves extra power (${batteryCharge} kW) in the battery.` : '.'}`
          : `Even during a power cut, your lights and fans keep running smoothly on battery (${batteryDischarge} kW) and solar power.`;
    } else if (gridExport > 0) {
      narrative = `Strong sunlight makes ${effectiveSolarKw} kW power — runs your home (${solarToHome.toFixed(1)} kW)${batteryCharge > 0 ? `, charges battery (${batteryCharge} kW)` : ''}, and sends extra ${gridExport} kW back to reduce your electricity bill.`;
    } else if (batteryCharge > 0) {
      narrative = `Solar runs your home (${solarToHome.toFixed(1)} kW) and saves extra ${batteryCharge} kW in the battery for night use.`;
    } else if (batteryDischarge > 0 && gridImport > 0) {
      narrative = `Battery helps run your home (${batteryDischarge} kW) in the evening so you buy only ${gridImport} kW from the grid.`;
    } else if (batteryDischarge > 0) {
      narrative = `Your home runs quietly on saved battery power (${batteryDischarge} kW) with zero grid bill.`;
    } else {
      narrative = `Using ${gridImport} kW from CSPDCL line at night — this gets adjusted against extra solar power you sent during the day.`;
    }

    return {
      isDay,
      isLightSky,
      irradiance,
      solarKw: effectiveSolarKw,
      homeLoadKw,
      solarToHome: Number(solarToHome.toFixed(1)),
      batteryCharge,
      batteryDischarge,
      gridExport,
      gridImport,
      batterySoc,
      hasBattery,
      hasGrid,
      homePowered,
      skyTop,
      skyBottom,
      phaseLabel,
      sunX,
      sunY,
      moonX,
      moonY,
      narrative,
    };
  }, [hour, topology, gridOutage]);

  const panelFlowActive = sim.solarKw > 0.1;
  const toBatteryActive = sim.batteryCharge > 0.1;
  const fromBatteryActive = sim.batteryDischarge > 0.1;
  const toGridActive = sim.gridExport > 0.1;
  const fromGridActive = sim.gridImport > 0.1;
  const toHomeActive = sim.homePowered && sim.homeLoadKw > 0;

  return (
    <section id="energy-flow" className="scroll-mt-20 soft-linen-bg py-14 sm:py-20 lg:py-24 border-y border-[#dfe6ed]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-7 sm:mb-10">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold tracking-wide text-[#2d7a6d] mb-2">
              See It Live · Morning to Night
            </div>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-[-0.02em] text-[#1e293b]">
              See how solar runs your home day and night
            </h2>
            <p className="text-[#475569] mt-2.5 text-sm sm:text-base leading-relaxed">
              Move the time slider or press &ldquo;Test Power Cut&rdquo; to see how each solar type works.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
            <div
              className="grid grid-cols-3 sm:inline-flex items-center p-1 rounded-xl bg-white border border-[#dfe6ed] shadow-xs w-full sm:w-auto"
              role="tablist"
              aria-label="Solar System Type"
            >
              {SYSTEM_TABS.map((tab) => {
                const active = topology === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setTopology(tab.id);
                      markInteraction();
                    }}
                    className={`px-2 sm:px-4 py-2.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#243447] text-white'
                        : 'text-[#475569] hover:text-[#1e293b]'
                    }`}
                  >
                    <span className="sm:hidden">{tab.shortLabel}</span>
                    <span className="hidden sm:inline">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setGridOutage((v) => !v);
                markInteraction();
              }}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                gridOutage
                  ? 'bg-[#fdeceb] border-[#e8a8a4] text-[#9b332d]'
                  : 'bg-white border-[#dfe6ed] text-[#334155] hover:border-[#94a3b8]'
              }`}
            >
              {gridOutage ? <ZapOff className="w-4 h-4" /> : <Zap className="w-4 h-4 text-[#d9822b]" />}
              {gridOutage ? 'Power Cut On' : 'Test Power Cut'}
            </button>
          </div>
        </div>

        <div className="rounded-2xl overflow-hidden border border-[#d6dfe8] bg-white shadow-sm">
          <svg
            viewBox="0 0 760 350"
            className="w-full h-auto block"
            role="img"
            aria-label="Animated day-to-night solar power flow diagram"
          >
            <defs>
              <linearGradient id="dynamicSkySoft" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={sim.skyTop} />
                <stop offset="100%" stopColor={sim.skyBottom} />
              </linearGradient>
              <radialGradient id="sunHaloSoft" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fff4d6" stopOpacity="0.95" />
                <stop offset="45%" stopColor="#e8a34f" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#e8a34f" stopOpacity="0" />
              </radialGradient>
            </defs>

            <rect x="0" y="0" width="760" height="350" fill="url(#dynamicSkySoft)" />

            <path
              d="M 70 128 Q 380 -52 690 128"
              fill="none"
              stroke={sim.isLightSky ? '#243447' : '#ffffff'}
              strokeOpacity={sim.isLightSky ? '0.16' : '0.18'}
              strokeWidth="1.5"
              strokeDasharray="4 6"
            />

            {!sim.isDay && (
              <g opacity="0.65">
                <circle cx="120" cy="42" r="1.4" fill="#eef3f7" />
                <circle cx="240" cy="28" r="1.1" fill="#eef3f7" />
                <circle cx="355" cy="54" r="1.5" fill="#eef3f7" />
                <circle cx="490" cy="34" r="1.2" fill="#eef3f7" />
                <circle cx="615" cy="52" r="1.6" fill="#eef3f7" />
                <circle cx="685" cy="30" r="1.1" fill="#eef3f7" />
              </g>
            )}

            {sim.isDay && (
              <g transform={`translate(${sim.sunX}, ${sim.sunY})`}>
                <circle r="50" fill="url(#sunHaloSoft)" />
                <circle r="16" fill="#e5953a" />
                <circle r="11" fill="#fce1a8" />
              </g>
            )}

            {!sim.isDay && (
              <g transform={`translate(${sim.moonX}, ${sim.moonY})`}>
                <circle r="24" fill="#cbd5e1" fillOpacity="0.18" />
                <circle r="12" fill="#e2e8f0" />
                <circle cx="5" cy="-3" r="10" fill={sim.skyTop} />
              </g>
            )}

            <path
              d="M0,268 Q185,244 380,264 T760,256 L760,350 L0,350 Z"
              fill={sim.isLightSky ? '#dce6ee' : '#243447'}
            />
            <path
              d="M0,290 Q210,276 440,290 T760,282 L760,350 L0,350 Z"
              fill={sim.isLightSky ? '#eef3f7' : '#1d2b3b'}
            />

            <path d="M 195 190 L 315 215" fill="none" stroke={sim.isLightSky ? '#94a3b8' : '#ffffff'} strokeOpacity={sim.isLightSky ? 0.35 : 0.16} strokeWidth="4" strokeLinecap="round" />
            {panelFlowActive && (
              <path
                d="M 195 190 L 315 215"
                fill="none"
                stroke="#d9822b"
                strokeWidth="3.5"
                strokeLinecap="round"
                className={sim.solarKw > 2.5 ? 'animate-flow-fast' : 'animate-flow'}
              />
            )}

            <path d="M 395 215 L 490 215" fill="none" stroke={sim.isLightSky ? '#94a3b8' : '#ffffff'} strokeOpacity={sim.isLightSky ? 0.35 : 0.16} strokeWidth="4" strokeLinecap="round" />
            {toHomeActive && (
              <path
                d="M 395 215 L 490 215"
                fill="none"
                stroke={sim.solarKw > 0.2 ? '#2d7a6d' : '#d9822b'}
                strokeWidth="3.5"
                strokeLinecap="round"
                className="animate-flow"
              />
            )}

            <path d="M 355 245 L 355 288" fill="none" stroke={sim.isLightSky ? '#94a3b8' : '#ffffff'} strokeOpacity={sim.hasBattery ? (sim.isLightSky ? 0.35 : 0.16) : 0.08} strokeWidth="4" strokeLinecap="round" />
            {toBatteryActive && (
              <path d="M 355 245 L 355 288" fill="none" stroke="#2d7a6d" strokeWidth="3.5" strokeLinecap="round" className="animate-flow" />
            )}
            {fromBatteryActive && (
              <path d="M 355 245 L 355 288" fill="none" stroke="#d9822b" strokeWidth="3.5" strokeLinecap="round" className="animate-flow-reverse" />
            )}

            <path
              d="M 395 232 L 620 232"
              fill="none"
              stroke={gridOutage && sim.hasGrid ? '#c75a54' : sim.isLightSky ? '#94a3b8' : '#ffffff'}
              strokeOpacity={sim.hasGrid ? (gridOutage ? 0.6 : sim.isLightSky ? 0.35 : 0.16) : 0.08}
              strokeWidth="3.5"
              strokeDasharray={gridOutage ? '4 6' : undefined}
              strokeLinecap="round"
            />
            {toGridActive && (
              <path d="M 395 232 L 620 232" fill="none" stroke="#3f84a8" strokeWidth="3.5" strokeLinecap="round" className="animate-flow-fast" />
            )}
            {fromGridActive && (
              <path d="M 395 232 L 620 232" fill="none" stroke="#c87b4b" strokeWidth="3.5" strokeLinecap="round" className="animate-flow-reverse" />
            )}

            <g transform="translate(65, 130)">
              <rect x="0" y="0" width="138" height="106" rx="14" fill="#ffffff" stroke="#d6dfe8" />
              <g transform="translate(18, 20) skewX(-14)">
                <rect x="0" y="0" width="104" height="44" rx="4" fill="#2c4157" stroke={panelFlowActive ? '#d9822b' : '#94a3b8'} strokeWidth="1.5" />
                <line x1="26" y1="0" x2="26" y2="44" stroke="#cbd5e1" strokeOpacity="0.4" />
                <line x1="52" y1="0" x2="52" y2="44" stroke="#cbd5e1" strokeOpacity="0.4" />
                <line x1="78" y1="0" x2="78" y2="44" stroke="#cbd5e1" strokeOpacity="0.4" />
                <line x1="0" y1="22" x2="104" y2="22" stroke="#cbd5e1" strokeOpacity="0.4" />
              </g>
              <text x="69" y="81" textAnchor="middle" fill="#64748b" fontSize="11" fontFamily="DM Sans, sans-serif">
                Solar Panels
              </text>
              <text x="69" y="96" textAnchor="middle" fill={panelFlowActive ? '#c27020' : '#64748b'} fontSize="13" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
                {sim.solarKw.toFixed(1)} kW
              </text>
            </g>

            <g transform="translate(313, 184)">
              <rect x="0" y="0" width="84" height="62" rx="12" fill="#ffffff" stroke={sim.homePowered ? '#d9822b' : '#c75a54'} strokeWidth="1.5" />
              <text x="42" y="25" textAnchor="middle" fill="#1e293b" fontSize="11" fontWeight="600" fontFamily="DM Sans, sans-serif">
                Inverter
              </text>
              <text x="42" y="44" textAnchor="middle" fill={sim.homePowered ? '#2d7a6d' : '#b24540'} fontSize="10" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
                {sim.homePowered ? 'ON' : 'OFF'}
              </text>
            </g>

            <g transform="translate(476, 128)">
              <rect x="0" y="0" width="116" height="90" rx="14" fill="#ffffff" stroke={sim.homePowered ? '#d6dfe8' : '#c75a54'} strokeWidth="1.2" />
              <path d="M40 34 L58 20 L76 34 V52 H40 Z" fill={sim.homePowered ? '#e9f3f1' : '#f9ebe9'} stroke={sim.homePowered ? '#243447' : '#b24540'} strokeWidth="1.4" />
              <rect x="52" y="37" width="12" height="10" rx="1.5" fill={sim.homePowered ? '#e5953a' : '#d8b4b1'} />
              <text x="58" y="69" textAnchor="middle" fill="#64748b" fontSize="11" fontFamily="DM Sans, sans-serif">
                Your Home
              </text>
              <text x="58" y="83" textAnchor="middle" fill={sim.homePowered ? '#1e293b' : '#b24540'} fontSize="12.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
                {sim.homePowered ? `${sim.homeLoadKw.toFixed(1)} kW` : '0.0 kW'}
              </text>
            </g>

            <g transform="translate(290, 286)" opacity={sim.hasBattery ? 1 : 0.45}>
              <rect x="0" y="0" width="130" height="50" rx="10" fill="#ffffff" stroke={toBatteryActive ? '#2d7a6d' : fromBatteryActive ? '#d9822b' : '#d6dfe8'} strokeWidth="1.3" />
              <rect x="14" y="16" width="22" height="18" rx="3" fill="none" stroke="#475569" strokeWidth="1.3" />
              <rect x="16" y="18" width={Math.max(2, (sim.batterySoc / 100) * 18)} height="14" rx="1.5" fill={sim.batterySoc > 35 ? '#2d7a6d' : '#d9822b'} />
              <text x="45" y="23" fill="#64748b" fontSize="10.5" fontFamily="DM Sans, sans-serif">
                {sim.hasBattery ? 'Battery' : 'No Battery'}
              </text>
              <text x="45" y="38" fill="#1e293b" fontSize="11.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
                {sim.hasBattery ? `${sim.batterySoc}%` : '—'}
                {toBatteryActive ? ` +${sim.batteryCharge}` : fromBatteryActive ? ` -${sim.batteryDischarge}` : ''}
              </text>
            </g>

            <g transform="translate(612, 184)" opacity={sim.hasGrid ? 1 : 0.45}>
              <rect x="0" y="0" width="110" height="82" rx="12" fill="#ffffff" stroke={gridOutage && sim.hasGrid ? '#c75a54' : '#d6dfe8'} strokeWidth="1.3" />
              <path d="M55 15 L44 43 M55 15 L66 43 M47 26 H63 M45 35 H65" fill="none" stroke={gridOutage && sim.hasGrid ? '#b24540' : '#475569'} strokeWidth="1.5" strokeLinecap="round" />
              <text x="55" y="59" textAnchor="middle" fill="#64748b" fontSize="10.5" fontFamily="DM Sans, sans-serif">
                Bijli Line
              </text>
              <text x="55" y="73" textAnchor="middle" fill={gridOutage && sim.hasGrid ? '#b24540' : toGridActive ? '#2c7196' : fromGridActive ? '#b86839' : '#334155'} fontSize="11" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
                {!sim.hasGrid
                  ? 'OFF-GRID'
                  : gridOutage
                    ? 'POWER CUT'
                    : toGridActive
                      ? `SEND ${sim.gridExport}`
                      : fromGridActive
                        ? `USE ${sim.gridImport}`
                        : '0.0 kW'}
              </text>
            </g>

            <g transform="translate(24, 24)">
              <text x="0" y="16" fill={sim.isLightSky ? '#243447' : '#f2c078'} fontSize="12" fontWeight="600" fontFamily="DM Sans, sans-serif">
                {sim.phaseLabel}
              </text>
              <text x="0" y="42" fill={sim.isLightSky ? '#1e293b' : '#ffffff'} fontSize="24" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                {formatHour(hour)}
              </text>
            </g>
          </svg>

          {/* Easy-to-read live cards for small phone screens */}
          <div className="grid grid-cols-2 gap-2.5 border-t border-[#e2e8f0] bg-[#f8f9fb] p-3.5 sm:hidden">
            <div className="rounded-xl border border-[#dfe6ed] bg-white px-3 py-2">
              <span className="block text-[11px] text-[#64748b]">Solar Panels</span>
              <span className="font-mono text-sm font-semibold text-[#c27020] tabular-nums">
                {sim.solarKw.toFixed(1)} kW
              </span>
            </div>
            <div className="rounded-xl border border-[#dfe6ed] bg-white px-3 py-2">
              <span className="block text-[11px] text-[#64748b]">Your Home</span>
              <span className={`font-mono text-sm font-semibold tabular-nums ${sim.homePowered ? 'text-[#1e293b]' : 'text-[#b24540]'}`}>
                {sim.homePowered ? `${sim.homeLoadKw.toFixed(1)} kW ON` : 'OFF'}
              </span>
            </div>
            <div className="rounded-xl border border-[#dfe6ed] bg-white px-3 py-2">
              <span className="block text-[11px] text-[#64748b]">Battery</span>
              <span className="font-mono text-sm font-semibold text-[#2d7a6d] tabular-nums">
                {sim.hasBattery ? `${sim.batterySoc}%` : 'No Battery'}
              </span>
            </div>
            <div className="rounded-xl border border-[#dfe6ed] bg-white px-3 py-2">
              <span className="block text-[11px] text-[#64748b]">Bijli Line</span>
              <span className={`font-mono text-sm font-semibold tabular-nums ${gridOutage && sim.hasGrid ? 'text-[#b24540]' : 'text-[#243447]'}`}>
                {!sim.hasGrid
                  ? 'Off-Grid'
                  : gridOutage
                    ? 'Power Cut'
                    : sim.gridExport > 0
                      ? `Send ${sim.gridExport}`
                      : sim.gridImport > 0
                        ? `Use ${sim.gridImport}`
                        : '0.0 kW'}
              </span>
            </div>
          </div>

          <div className="p-5 sm:p-6 bg-white border-t border-[#e2e8f0] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying((p) => !p);
                  markInteraction();
                }}
                className="btn-solar-sweep inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#d9822b] hover:bg-[#c27020] text-white font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {isPlaying ? 'Stop' : 'Play Full Day'}
              </button>

              <div className="flex-1 space-y-1.5">
                <input
                  type="range"
                  min="0"
                  max="23.9"
                  step="0.1"
                  value={hour}
                  aria-label="Time of day slider"
                  onChange={(e) => {
                    setIsPlaying(false);
                    setHour(Number(e.target.value));
                    markInteraction();
                  }}
                  className="solar-slider w-full bg-[#e2e8f0]"
                />
                <div className="flex justify-between text-[11px] font-mono text-[#64748b] tabular-nums">
                  <span>12 AM</span>
                  <span>6 AM</span>
                  <span>12 PM</span>
                  <span>6 PM</span>
                  <span>11:59 PM</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#edf2f7] flex flex-col md:flex-row md:items-center justify-between gap-4">
              <p className="text-sm text-[#475569] leading-relaxed max-w-3xl">
                {sim.narrative}
              </p>
              <div className="grid grid-cols-3 gap-3 w-full md:w-auto md:flex md:items-center md:gap-5 shrink-0 font-mono text-xs tabular-nums pt-2 md:pt-0 border-t md:border-t-0 border-[#edf2f7]">
                <div>
                  <span className="text-[#64748b] block text-[11px]">Solar Made</span>
                  <span className="text-[#c27020] font-semibold text-sm">{sim.solarKw.toFixed(1)} kW</span>
                </div>
                <div>
                  <span className="text-[#64748b] block text-[11px]">Home Used</span>
                  <span className="text-[#1e293b] font-semibold text-sm">{sim.homeLoadKw.toFixed(1)} kW</span>
                </div>
                <div>
                  <span className="text-[#64748b] block text-[11px]">Balance</span>
                  <span className="text-[#2d7a6d] font-semibold text-sm leading-tight block">
                    {sim.gridExport > 0
                      ? `+${sim.gridExport} Extra`
                      : sim.gridImport > 0
                        ? `-${sim.gridImport} Line`
                        : 'Equal'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
