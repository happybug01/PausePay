export interface AppInfo {
  packageName: string;
  label: string;
  icon: string | null;
}

export type UsageStats = Record<string, number>;

export interface ScheduleInfo {
  enabled: boolean;
  days: number[];
  startMinutes: number;
  endMinutes: number;
}

export interface WeeklyDayUsage {
  date: string;
  totalMs: number;
  perPackage: Record<string, number>;
}

export type PausePayUsageEvents = {
  onBlockedAppOpened: (event: { packageName: string; label: string }) => void;
  onServiceConnected: () => void;
  onServiceDisconnected: () => void;
};
