export const STARTING_CREDITS = 50;
export const UNLOCK_COST_CREDITS = 10;
export const UNLOCK_MINUTES = 5;
export const CREDITS_PER_BLOCKED_MINUTE = 1;

export function canAfford(balance: number, cost: number): boolean {
  return Number.isFinite(balance) && balance >= cost;
}

export function earn(balance: number, blockedMinutes: number): number {
  const minutes = Math.floor(blockedMinutes);
  if (!Number.isFinite(minutes) || minutes <= 0) return balance;
  return balance + minutes * CREDITS_PER_BLOCKED_MINUTE;
}

export function spend(balance: number, cost: number): number | null {
  if (!canAfford(balance, cost)) return null;
  return balance - cost;
}

export function unlockCost(): number {
  return UNLOCK_COST_CREDITS;
}
