import { EventEmitter, requireNativeModule } from "expo-modules-core";
import type {
  AppInfo,
  PausePayUsageEvents,
  ScheduleInfo,
  UsageStats,
  WeeklyDayUsage,
} from "./PausePayUsage.types";

type NativeApi = {
  isAccessibilityEnabled(): Promise<boolean>;
  openAccessibilitySettings(): Promise<void>;
  listLaunchableApps(): Promise<AppInfo[]>;
  getBlockedPackages(): Promise<string[]>;
  setBlockedPackages(packages: string[]): Promise<void>;
  isBlockingEnabled(): Promise<boolean>;
  isBlockingActive(): Promise<boolean>;
  setBlockingEnabled(enabled: boolean): Promise<void>;
  getSchedule(): Promise<ScheduleInfo>;
  setSchedule(
    enabled: boolean,
    days: number[],
    startMinutes: number,
    endMinutes: number,
  ): Promise<void>;
  getWeeklyUsage(): Promise<WeeklyDayUsage[]>;
  getCredits(): Promise<number>;
  addCredits(amount: number): Promise<number>;
  spendCredits(amount: number): Promise<boolean>;
  payForUnlock(packageName: string, minutes: number): Promise<boolean>;
  isAppUnlocked(packageName: string): Promise<boolean>;
  unlockUntil(packageName: string): Promise<number>;
  getUsageStats(): Promise<UsageStats>;
  resetCredits(): Promise<number>;
};

const native = requireNativeModule("PausePayUsage") as unknown as NativeApi;

export const PausePayEvents = new EventEmitter<PausePayUsageEvents>(
  requireNativeModule("PausePayUsage"),
);

export function isAccessibilityEnabled(): Promise<boolean> {
  return native.isAccessibilityEnabled();
}

export function openAccessibilitySettings(): Promise<void> {
  return native.openAccessibilitySettings();
}

export function listLaunchableApps(): Promise<AppInfo[]> {
  return native.listLaunchableApps();
}

export function getBlockedPackages(): Promise<string[]> {
  return native.getBlockedPackages();
}

export function setBlockedPackages(packages: string[]): Promise<void> {
  return native.setBlockedPackages(packages);
}

export function isBlockingEnabled(): Promise<boolean> {
  return native.isBlockingEnabled();
}

export function isBlockingActive(): Promise<boolean> {
  return native.isBlockingActive();
}

export function setBlockingEnabled(enabled: boolean): Promise<void> {
  return native.setBlockingEnabled(enabled);
}

export function getSchedule(): Promise<ScheduleInfo> {
  return native.getSchedule();
}

export function setSchedule(
  enabled: boolean,
  days: number[],
  startMinutes: number,
  endMinutes: number,
): Promise<void> {
  return native.setSchedule(enabled, days, startMinutes, endMinutes);
}

export function getWeeklyUsage(): Promise<WeeklyDayUsage[]> {
  return native.getWeeklyUsage();
}

export function getCredits(): Promise<number> {
  return native.getCredits();
}

export function addCredits(amount: number): Promise<number> {
  return native.addCredits(amount);
}

export function spendCredits(amount: number): Promise<boolean> {
  return native.spendCredits(amount);
}

export function payForUnlock(
  packageName: string,
  minutes: number,
): Promise<boolean> {
  return native.payForUnlock(packageName, minutes);
}

export function isAppUnlocked(packageName: string): Promise<boolean> {
  return native.isAppUnlocked(packageName);
}

export function unlockUntil(packageName: string): Promise<number> {
  return native.unlockUntil(packageName);
}

export function getUsageStats(): Promise<UsageStats> {
  return native.getUsageStats();
}

export function resetCredits(): Promise<number> {
  return native.resetCredits();
}
