import React, { useState } from 'react';
import {
  BatteryCharging,
  Check,
  Clock,
  Copy,
  Leaf,
  Navigation,
  ReceiptText,
  Route as RouteIcon,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import type { TripReceiptData } from '../types';
import { RabbitLogo } from './RabbitLogo';

interface TripReceiptCardProps {
  receipt: TripReceiptData;
}

export const TripReceiptCard: React.FC<TripReceiptCardProps> = ({ receipt }) => {
  const [copied, setCopied] = useState(false);

  const batteryBarColor =
    receipt.batteryUsedPct >= 75
      ? 'from-rose-500 to-amber-500'
      : receipt.batteryUsedPct >= 45
        ? 'from-amber-400 to-teal-400'
        : 'from-teal-400 to-emerald-400';

  const dateStr = new Date(receipt.createdAt).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const handleCopy = async () => {
    const text = [
      `RABBIT MOBILITY RECEIPT · ${receipt.id}`,
      `Date: ${dateStr}`,
      `From: ${receipt.fromLabel}`,
      `To: ${receipt.toLabel}`,
      `Tier: Rabbit ${receipt.tierName} (${receipt.ratePerMin} EGP/min)`,
      `Distance: ${receipt.distanceKm.toFixed(2)} km`,
      `Ride Time: ${receipt.durationMinutes} min`,
      `Cost: ${receipt.costEgp.toFixed(1)} EGP (${receipt.costPerKm.toFixed(2)} EGP/km)`,
      `Battery Used: ${receipt.batteryUsedPct.toFixed(1)}% (${receipt.energyWh.toFixed(0)} Wh · ${receipt.remainingBatteryPct.toFixed(1)}% left)`,
      `Round Trip: ${receipt.roundTripSafe ? 'Safe' : 'Recharge recommended'}`,
      `CO2 Saved: ~${receipt.co2SavedKg.toFixed(2)} kg`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="w-full max-w-[380px] rounded-2xl liquid-glass-strong overflow-hidden glass-text-reveal border border-black/[0.06] dark:border-white/[0.10]">
      {/* Receipt Header */}
      <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-black/[0.03] dark:bg-white/[0.04]">
        <div className="flex items-center gap-2 min-w-0">
          <RabbitLogo size={20} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-display text-xs font-bold tracking-wide text-neutral-950 dark:text-white uppercase">
                Rabbit Mobility
              </span>
              <ReceiptText className="w-3 h-3 text-teal-500 shrink-0" />
            </div>
            <div className="text-[10px] font-mono-code text-neutral-500 dark:text-neutral-400">
              {receipt.id} · {dateStr}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label="Copy receipt"
          className="spring-tap min-h-[28px] px-2 rounded-lg bg-black/[0.05] dark:bg-white/[0.08] text-[10px] font-medium text-neutral-700 dark:text-neutral-200 inline-flex items-center gap-1 hover:opacity-85 shrink-0"
        >
          {copied ? (
            <Check className="w-3 h-3 text-teal-500 action-pop" />
          ) : (
            <Copy className="w-3 h-3" />
          )}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>

      {/* Perforated Dashed Divider */}
      <div className="border-t border-dashed border-black/15 dark:border-white/15" />

      {/* Route From -> To */}
      <div className="px-3.5 py-2.5 space-y-1.5">
        <div className="flex items-start gap-2 text-xs">
          <span className="mt-1.5 w-2 h-2 rounded-full bg-teal-500 shrink-0" />
          <div className="min-w-0">
            <span className="text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400 font-semibold">
              From {receipt.isGpsOrigin ? '· Live GPS' : ''}
            </span>
            <div className="text-xs font-medium text-neutral-950 dark:text-white truncate">
              {receipt.fromLabel}
            </div>
          </div>
        </div>
        <div className="ml-[3px] h-2.5 border-l border-dashed border-black/20 dark:border-white/20" />
        <div className="flex items-start gap-2 text-xs">
          <span className="mt-1.5 w-2 h-2 rounded-full bg-purple-500 shrink-0" />
          <div className="min-w-0">
            <span className="text-[10px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400 font-semibold">
              To
            </span>
            <div className="text-xs font-medium text-neutral-950 dark:text-white truncate">
              {receipt.toLabel}
            </div>
          </div>
        </div>
      </div>

      {/* 3 Primary Receipt Metrics: Cost, Distance, Battery */}
      <div className="px-3.5 pb-2.5 grid grid-cols-3 gap-1.5">
        <div className="p-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06]">
          <div className="text-[9px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400 font-semibold">
            Cost
          </div>
          <div className="font-display text-sm font-bold text-neutral-950 dark:text-white mt-0.5 leading-none">
            {receipt.costEgp.toFixed(1)}
          </div>
          <div className="text-[9px] text-neutral-500 dark:text-neutral-400 mt-0.5">
            EGP · {receipt.tierName}
          </div>
        </div>

        <div className="p-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06]">
          <div className="text-[9px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400 font-semibold flex items-center gap-0.5">
            <RouteIcon className="w-2.5 h-2.5 text-purple-500" />
            <span>Distance</span>
          </div>
          <div className="font-display text-sm font-bold text-neutral-950 dark:text-white mt-0.5 leading-none">
            {receipt.distanceKm.toFixed(2)}
          </div>
          <div className="text-[9px] text-neutral-500 dark:text-neutral-400 mt-0.5">
            km · {receipt.durationMinutes} min
          </div>
        </div>

        <div className="p-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06]">
          <div className="text-[9px] uppercase tracking-wider text-neutral-500 dark:text-neutral-400 font-semibold flex items-center gap-0.5">
            <BatteryCharging className="w-2.5 h-2.5 text-teal-500" />
            <span>Battery</span>
          </div>
          <div className="font-display text-sm font-bold text-neutral-950 dark:text-white mt-0.5 leading-none">
            -{receipt.batteryUsedPct.toFixed(1)}%
          </div>
          <div className="text-[9px] text-neutral-500 dark:text-neutral-400 mt-0.5">
            {receipt.energyWh.toFixed(0)} Wh used
          </div>
        </div>
      </div>

      {/* Battery Consumption Meter */}
      <div className="px-3.5 pb-2.5 space-y-1">
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-neutral-600 dark:text-neutral-300 font-medium inline-flex items-center gap-1">
            {receipt.roundTripSafe ? (
              <ShieldCheck className="w-3 h-3 text-emerald-500" />
            ) : (
              <AlertTriangle className="w-3 h-3 text-amber-500" />
            )}
            <span>
              {receipt.roundTripSafe
                ? 'Round-trip safe on full charge'
                : 'Recharge before return trip'}
            </span>
          </span>
          <span className="font-mono-code text-neutral-500 dark:text-neutral-400">
            {receipt.remainingBatteryPct.toFixed(1)}% left
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-black/[0.08] dark:bg-white/[0.10] overflow-hidden">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${batteryBarColor} transition-all duration-700`}
            style={{ width: `${Math.min(100, Math.max(4, receipt.batteryUsedPct))}%` }}
          />
        </div>
      </div>

      {/* Dashed Divider */}
      <div className="border-t border-dashed border-black/15 dark:border-white/15" />

      {/* 3-Tier Logic Comparison Strip (Exact ordered pricing, no fake discount badges) */}
      <div className="px-3.5 py-2 grid grid-cols-3 gap-1.5 text-[10px]">
        {receipt.tiers.map((t) => {
          const isCurrent = t.id === receipt.tier;
          return (
            <div
              key={t.id}
              className={`card-interactive rounded-lg px-2 py-1.5 ${
                isCurrent
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-black'
                  : 'bg-black/[0.04] dark:bg-white/[0.05] text-neutral-700 dark:text-neutral-300'
              }`}
            >
              <div className="font-semibold">{t.name}</div>
              <div className="font-mono-code text-[9px] opacity-70">
                {t.ratePerMin} EGP/m
              </div>
              <div className="font-mono-code font-semibold mt-0.5">
                {t.costEgp.toFixed(1)} EGP
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Metadata */}
      <div className="px-3.5 py-2 bg-black/[0.03] dark:bg-white/[0.04] flex items-center justify-between text-[10px] text-neutral-500 dark:text-neutral-400">
        <span className="inline-flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {receipt.costPerKm.toFixed(2)} EGP/km
        </span>
        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
          <Leaf className="w-3 h-3" />
          ~{receipt.co2SavedKg.toFixed(2)} kg CO₂ saved
        </span>
        <span className="inline-flex items-center gap-1">
          <Navigation className="w-2.5 h-2.5" />
          {receipt.isApproxRoute ? 'Est.' : 'OSRM'}
        </span>
      </div>
    </div>
  );
};
