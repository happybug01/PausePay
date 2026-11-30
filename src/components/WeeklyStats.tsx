import React, { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { formatDateShort, getWeeklyUsage } from "../api";
import type { AppInfo, WeeklyDayUsage } from "../api";
import { formatDurationMs } from "../lib/format";
import { useTheme, type Palette } from "../theme";

interface WeeklyStatsProps {
  appsByPackage: Map<string, AppInfo>;
}

export default function WeeklyStats({ appsByPackage }: WeeklyStatsProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [days, setDays] = useState<WeeklyDayUsage[]>([]);

  useEffect(() => {
    getWeeklyUsage()
      .then(setDays)
      .catch(() => undefined);
  }, []);

  const maxMs = useMemo(
    () => Math.max(1, ...days.map((d) => d.totalMs)),
    [days],
  );

  const weekTotal = useMemo(() => days.reduce((sum, d) => sum + d.totalMs, 0), [days]);

  const topApps = useMemo(() => {
    const totals = new Map<string, number>();
    for (const day of days) {
      for (const [pkg, ms] of Object.entries(day.perPackage)) {
        totals.set(pkg, (totals.get(pkg) ?? 0) + ms);
      }
    }
    return [...totals.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
  }, [days]);

  return (
    <View style={styles.card}>
      <Text style={styles.title}>7 derniers jours</Text>
      <Text style={styles.total}>Total : {formatDurationMs(weekTotal)}</Text>
      <View style={styles.barsRow}>
        {days.map((day) => {
          const height = Math.max(4, Math.round((day.totalMs / maxMs) * 80));
          return (
            <View key={day.date} style={styles.barColumn}>
              <View style={[styles.bar, { height }]} />
              <Text style={styles.barLabel}>{formatDateShort(day.date)}</Text>
            </View>
          );
        })}
      </View>
      {topApps.length > 0 ? (
        <View style={styles.topApps}>
          {topApps.map(([pkg, ms]) => (
            <Text key={pkg} style={styles.topApp} numberOfLines={1}>
              {appsByPackage.get(pkg)?.label ?? pkg} · {formatDurationMs(ms)}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function makeStyles(c: Palette) {
  return StyleSheet.create({
    card: {
      backgroundColor: c.card,
      borderRadius: 16,
      padding: 14,
      marginBottom: 12,
    },
    title: { color: c.text, fontSize: 16, fontWeight: "700" },
    total: { color: c.sub, fontSize: 13, marginTop: 2 },
    barsRow: {
      flexDirection: "row",
      alignItems: "flex-end",
      justifyContent: "space-between",
      marginTop: 12,
      height: 96,
    },
    barColumn: { alignItems: "center", flex: 1 },
    bar: {
      width: 18,
      borderRadius: 6,
      backgroundColor: c.accent,
      marginBottom: 4,
    },
    barLabel: { color: c.faint, fontSize: 10 },
    topApps: { marginTop: 10 },
    topApp: { color: c.sub, fontSize: 12, marginTop: 2 },
  });
}
