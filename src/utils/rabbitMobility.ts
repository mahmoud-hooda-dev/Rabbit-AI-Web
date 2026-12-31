import { RABBIT_MOBILITY_TIERS } from '../models';
import type {
  RabbitTierId,
  TripReceiptData,
  TripReceiptTierBreakdown,
} from '../types';

export interface RabbitVehicleSpecs {
  id: RabbitTierId;
  name: string;
  unlockFee: number;
  ratePerMin: number;
  batteryCapacityWh: number;
  whPerKm: number;
  cruiseSpeedKmh: number;
}

/**
 * Unified Rabbit Mobility physics & pricing specs.
 * All tiers share the realistic 22 km/h urban scooter speed, 15 Wh/km draw,
 * and 360 Wh battery pack, with strictly ordered pricing:
 * Standard (0 + 3.00/min) < Pro (0 + 3.35/min) < Ultra (0 + 3.95/min).
 */
export const SCOOTER_AVG_SPEED_KMH = 22;
export const SCOOTER_WH_PER_KM = 15;
export const SCOOTER_BATTERY_CAPACITY_WH = 360;

export const RABBIT_VEHICLE_SPECS: Record<RabbitTierId, RabbitVehicleSpecs> = {
  standard: {
    id: 'standard',
    name: 'Standard',
    unlockFee: 0,
    ratePerMin: 3,
    batteryCapacityWh: SCOOTER_BATTERY_CAPACITY_WH,
    whPerKm: SCOOTER_WH_PER_KM,
    cruiseSpeedKmh: SCOOTER_AVG_SPEED_KMH,
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    unlockFee: 0,
    ratePerMin: 3.35,
    batteryCapacityWh: SCOOTER_BATTERY_CAPACITY_WH,
    whPerKm: SCOOTER_WH_PER_KM,
    cruiseSpeedKmh: SCOOTER_AVG_SPEED_KMH,
  },
  ultra: {
    id: 'ultra',
    name: 'Ultra',
    unlockFee: 0,
    ratePerMin: 3.95,
    batteryCapacityWh: SCOOTER_BATTERY_CAPACITY_WH,
    whPerKm: SCOOTER_WH_PER_KM,
    cruiseSpeedKmh: SCOOTER_AVG_SPEED_KMH,
  },
};

const CO2_KG_PER_KM_PETROL_CAR = 0.171;

export function calculateScooterMinutes(distanceKm: number): number {
  const exactMinutes = (Math.max(0, distanceKm) / SCOOTER_AVG_SPEED_KMH) * 60;
  return Math.max(1, Math.ceil(Number(exactMinutes.toFixed(6))));
}

export function calculateScooterBattery(distanceKm: number): {
  whUsed: number;
  batteryDropPercent: number;
  remainingBatteryPct: number;
  roundTripSafe: boolean;
} {
  const whUsed = Math.round(Math.max(0, distanceKm) * SCOOTER_WH_PER_KM);
  const batteryDropPercent = Number(((whUsed / SCOOTER_BATTERY_CAPACITY_WH) * 100).toFixed(1));
  const remainingBatteryPct = Math.max(0, Number((100 - batteryDropPercent).toFixed(1)));
  const roundTripSafe = batteryDropPercent * 2 <= 88;
  return { whUsed, batteryDropPercent, remainingBatteryPct, roundTripSafe };
}

/**
 * Computes exact Rabbit Mobility ride time (22 km/h scooter speed),
 * battery consumption (15 Wh/km on 360 Wh pack), and strictly ordered
 * tier pricing: totalEGP = Number((unlockFee + scooterMinutes * ratePerMin).toFixed(1)).
 */
export function computeTierBreakdown(
  tierId: RabbitTierId,
  distanceMeters: number
): TripReceiptTierBreakdown {
  const spec = RABBIT_VEHICLE_SPECS[tierId];
  const distanceKm = Math.max(0, distanceMeters / 1000);
  const scooterMinutes = calculateScooterMinutes(distanceKm);

  const costEgp = Number((spec.unlockFee + scooterMinutes * spec.ratePerMin).toFixed(1));
  const costPerKm = Number((costEgp / Math.max(0.1, distanceKm)).toFixed(2));
  const { whUsed, batteryDropPercent, remainingBatteryPct, roundTripSafe } =
    calculateScooterBattery(distanceKm);

  return {
    id: tierId,
    name: spec.name,
    unlockFee: spec.unlockFee,
    ratePerMin: spec.ratePerMin,
    durationMinutes: scooterMinutes,
    costEgp,
    costPerKm,
    batteryUsedPct: batteryDropPercent,
    energyWh: whUsed,
    remainingBatteryPct,
    roundTripSafe,
  };
}

export function computeTripReceipt(params: {
  fromLabel: string;
  toLabel: string;
  distanceMeters: number;
  osrmDurationSeconds?: number;
  selectedTier: RabbitTierId;
  isGpsOrigin: boolean;
  isApproxRoute: boolean;
}): TripReceiptData {
  const tiers = RABBIT_MOBILITY_TIERS.map((t) =>
    computeTierBreakdown(t.id, params.distanceMeters)
  );
  const selected = tiers.find((t) => t.id === params.selectedTier) ?? tiers[0];
  const distanceKm = Number(Math.max(0, params.distanceMeters / 1000).toFixed(2));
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
    unlockFee: selected.unlockFee,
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
  const distanceKm = (safeMins / 60) * SCOOTER_AVG_SPEED_KMH;
  const distanceMeters = distanceKm * 1000;
  return computeTripReceipt({
    fromLabel: 'Manual Estimate (Offline)',
    toLabel: `~${safeMins} min ride`,
    distanceMeters,
    selectedTier: tierId,
    isGpsOrigin: false,
    isApproxRoute: true,
  });
}

export function buildReceiptPromptForAI(receipt: TripReceiptData): string {
  const unlock = receipt.unlockFee ?? 0;
  const tierLines = receipt.tiers
    .map(
      (t) =>
        `  - Rabbit ${t.name} (${t.unlockFee ?? 0} EGP unlock + ${t.ratePerMin} EGP/min): ${t.costEgp.toFixed(1)} EGP | ${t.durationMinutes} min`
    )
    .join('\n');

  return [
    'Present a neat, stylized **Rabbit Mobility Trip Receipt** using these EXACT pre-calculated values (do not alter the numbers):',
    `- Receipt ID: ${receipt.id}`,
    `- From: ${receipt.fromLabel}`,
    `- To: ${receipt.toLabel}`,
    `- Road Distance: ${receipt.distanceKm.toFixed(2)} km`,
    `- Scooter Ride Time (22 km/h avg): ${receipt.durationMinutes} min`,
    `- Selected Tier: Rabbit ${receipt.tierName} (${unlock} EGP unlock + ${receipt.ratePerMin} EGP/min)`,
    `- Total Estimated Cost: ${receipt.costEgp.toFixed(1)} EGP (${receipt.costPerKm.toFixed(2)} EGP/km)`,
    `- Battery Consumption (15 Wh/km · 360 Wh pack): ${receipt.energyWh} Wh (${receipt.batteryUsedPct.toFixed(1)}% drop · ${receipt.remainingBatteryPct.toFixed(1)}% remaining from 100%)`,
    `- Round Trip Check: ${receipt.roundTripSafe ? 'Safe on a full charge' : 'Recharge recommended before return trip'}`,
    `- CO₂ Saved vs Petrol Car: ~${receipt.co2SavedKg.toFixed(2)} kg`,
    '',
    'Tier Pricing Comparison:',
    tierLines,
    '',
    'Add 2 short, practical riding tips at the bottom of the receipt.',
  ].join('\n');
}
