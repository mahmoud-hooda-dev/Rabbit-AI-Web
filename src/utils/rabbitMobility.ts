import { RABBIT_MOBILITY_TIERS } from '../models';
import type {
  RabbitTierId,
  TripReceiptData,
  TripReceiptTierBreakdown,
} from '../types';

export interface RabbitVehicleSpecs {
  id: RabbitTierId;
  name: string;
  ratePerMin: number;
  batteryCapacityWh: number;
  whPerKm: number;
  cruiseSpeedKmh: number;
  maxRangeKm: number;
}

export const RABBIT_VEHICLE_SPECS: Record<RabbitTierId, RabbitVehicleSpecs> = {
  standard: {
    id: 'standard',
    name: 'Standard',
    ratePerMin: 3,
    batteryCapacityWh: 360,
    whPerKm: 12.86,
    cruiseSpeedKmh: 20,
    maxRangeKm: 28,
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    ratePerMin: 3.35,
    batteryCapacityWh: 570,
    whPerKm: 13.57,
    cruiseSpeedKmh: 24,
    maxRangeKm: 42,
  },
  ultra: {
    id: 'ultra',
    name: 'Ultra',
    ratePerMin: 3.95,
    batteryCapacityWh: 930,
    whPerKm: 15.5,
    cruiseSpeedKmh: 28,
    maxRangeKm: 60,
  },
};

const CO2_KG_PER_KM_PETROL_CAR = 0.171;
const MIN_RIDE_MINUTES = 1;

/**
 * Computes realistic Rabbit Mobility ride time, EGP cost, battery Wh/% usage,
 * remaining charge, round-trip viability, and CO2 savings for all 3 tiers.
 */
export function computeTierBreakdown(
  tierId: RabbitTierId,
  distanceMeters: number,
  osrmDurationSeconds: number,
  elevationFactor = 1.0
): TripReceiptTierBreakdown {
  const spec = RABBIT_VEHICLE_SPECS[tierId];
  const distanceKm = Math.max(0.05, distanceMeters / 1000);

  // Realistic urban scooter ETA: blend road route time with tier cruise speed
  // so highway car routes never underestimate electric scooter travel time.
  const scooterBaseMinutes = (distanceKm / spec.cruiseSpeedKmh) * 60 + 0.8;
  const roadMinutes = osrmDurationSeconds > 0 ? osrmDurationSeconds / 60 : scooterBaseMinutes;
  const logicalMinutes = Math.max(
    MIN_RIDE_MINUTES,
    Math.round(scooterBaseMinutes * 0.65 + roadMinutes * 0.35)
  );

  const costEgp = Number((logicalMinutes * spec.ratePerMin).toFixed(2));
  const costPerKm = Number((costEgp / Math.max(0.2, distanceKm)).toFixed(2));

  // Battery consumption physics: Wh/km * elevation factor (mild climb/stop-go factor)
  const stopAndGoMultiplier = distanceKm < 3 ? 1.08 : 1.0;
  const energyWh = Number(
    (distanceKm * spec.whPerKm * elevationFactor * stopAndGoMultiplier).toFixed(1)
  );
  const rawPct = (energyWh / spec.batteryCapacityWh) * 100;
  const batteryUsedPct = Math.min(100, Number(Math.max(1, rawPct).toFixed(1)));
  const remainingBatteryPct = Math.max(0, Number((100 - batteryUsedPct).toFixed(1)));
  const roundTripSafe = batteryUsedPct * 2 <= 88;

  return {
    id: tierId,
    name: spec.name,
    ratePerMin: spec.ratePerMin,
    durationMinutes: logicalMinutes,
    costEgp,
    costPerKm,
    batteryUsedPct,
    energyWh,
    remainingBatteryPct,
    roundTripSafe,
  };
}

export function computeTripReceipt(params: {
  fromLabel: string;
  toLabel: string;
  distanceMeters: number;
  osrmDurationSeconds: number;
  selectedTier: RabbitTierId;
  isGpsOrigin: boolean;
  isApproxRoute: boolean;
  elevationFactor?: number;
}): TripReceiptData {
  const elevationFactor = params.elevationFactor ?? 1.0;
  const tiers = RABBIT_MOBILITY_TIERS.map((t) =>
    computeTierBreakdown(
      t.id,
      params.distanceMeters,
      params.osrmDurationSeconds,
      elevationFactor
    )
  );
  const selected = tiers.find((t) => t.id === params.selectedTier) ?? tiers[0];
  const distanceKm = Number(Math.max(0.05, params.distanceMeters / 1000).toFixed(2));
  const co2SavedKg = Number((distanceKm * CO2_KG_PER_KM_PETROL_CAR).toFixed(2));
  const now = Date.now();
  const shortCode = Math.floor(1000 + (now % 9000));

  return {
    id: `RBT-${shortCode}`,
    createdAt: now,
    fromLabel: params.fromLabel.trim() || 'Current Location',
    toLabel: params.toLabel.trim() || 'Selected Destination',
    distanceKm,
    durationMinutes: selected.durationMinutes,
    tier: selected.id,
    tierName: selected.name,
    ratePerMin: selected.ratePerMin,
    costEgp: selected.costEgp,
    costPerKm: selected.costPerKm,
    batteryUsedPct: selected.batteryUsedPct,
    energyWh: selected.energyWh,
    remainingBatteryPct: selected.remainingBatteryPct,
    roundTripSafe: selected.roundTripSafe,
    co2SavedKg,
    isGpsOrigin: params.isGpsOrigin,
    isApproxRoute: params.isApproxRoute,
    tiers,
  };
}

export function computeOfflineTripReceipt(
  tierId: RabbitTierId,
  minutes: number
): TripReceiptData {
  const safeMins = Math.max(1, Math.round(minutes));
  const selectedSpec = RABBIT_VEHICLE_SPECS[tierId];
  const distanceKm = Number(((safeMins / 60) * selectedSpec.cruiseSpeedKmh).toFixed(2));
  const distanceMeters = distanceKm * 1000;
  return computeTripReceipt({
    fromLabel: 'Manual Estimate (Offline)',
    toLabel: `~${safeMins} min ride`,
    distanceMeters,
    osrmDurationSeconds: safeMins * 60,
    selectedTier: tierId,
    isGpsOrigin: false,
    isApproxRoute: true,
  });
}

export function buildReceiptPromptForAI(receipt: TripReceiptData): string {
  const tierLines = receipt.tiers
    .map(
      (t) =>
        `  - Rabbit ${t.name} (${t.ratePerMin} EGP/min): ${t.costEgp.toFixed(2)} EGP | ${t.durationMinutes} min | ${t.batteryUsedPct.toFixed(1)}% battery (${t.energyWh.toFixed(0)} Wh) | ${t.roundTripSafe ? 'Round-trip safe' : 'One-way recommended'}`
    )
    .join('\n');

  return [
    'Present a neat, stylized **Rabbit Mobility Trip Receipt** using these EXACT pre-calculated values (do not alter the numbers):',
    `- Receipt ID: ${receipt.id}`,
    `- From: ${receipt.fromLabel}`,
    `- To: ${receipt.toLabel}`,
    `- Distance: ${receipt.distanceKm.toFixed(2)} km`,
    `- Selected Tier: Rabbit ${receipt.tierName} (${receipt.ratePerMin} EGP/min)`,
    `- Estimated Ride Time: ${receipt.durationMinutes} min`,
    `- Total Estimated Cost: ${receipt.costEgp.toFixed(2)} EGP (${receipt.costPerKm.toFixed(2)} EGP/km)`,
    `- Battery Consumption: ${receipt.batteryUsedPct.toFixed(1)}% (${receipt.energyWh.toFixed(0)} Wh used · ${receipt.remainingBatteryPct.toFixed(1)}% remaining from 100% charge)`,
    `- Round Trip Check: ${receipt.roundTripSafe ? 'Safe on a full charge' : 'Recharge recommended before return trip'}`,
    `- CO₂ Saved vs Petrol Car: ~${receipt.co2SavedKg.toFixed(2)} kg`,
    '',
    'Tier Comparison:',
    tierLines,
    '',
    'Add 2 short, practical riding tips (e.g., traffic pacing or battery preservation) at the bottom of the receipt.',
  ].join('\n');
}
