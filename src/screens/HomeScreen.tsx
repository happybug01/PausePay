import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import {
  addCredits,
  getBlockedPackages,
  getCredits,
  getUsageStats,
  isAccessibilityEnabled,
  isBlockingActive,
  isBlockingEnabled,
  listLaunchableApps,
  openAccessibilitySettings,
  payForUnlock,
  PausePayEvents,
  resetCredits,
  setBlockedPackages,
  setBlockingEnabled,
  sortApps,
  unlockUntil,
} from "../api";
import type { AppInfo, UsageStats } from "../api";
import ScheduleEditor from "../components/ScheduleEditor";
import WeeklyStats from "../components/WeeklyStats";
import { CREDITS_PER_BLOCKED_MINUTE, UNLOCK_COST_CREDITS, UNLOCK_MINUTES } from "../lib/credits";
import { formatClock, formatDurationMs } from "../lib/format";
import { useTheme, type Palette } from "../theme";
import AppPickerScreen from "./AppPickerScreen";

export default function HomeScreen() {
  const { mode, colors, toggle } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [credits, setCredits] = useState(0);
  const [blocking, setBlocking] = useState(false);
  const [blockingActive, setBlockingActive] = useState(false);
  const [accessEnabled, setAccessEnabled] = useState(true);
  const [blocked, setBlocked] = useState<string[]>([]);
  const [appsByPackage, setAppsByPackage] = useState<Map<string, AppInfo>>(new Map());
  const [usage, setUsage] = useState<UsageStats>({});
  const [unlockUntilByPackage, setUnlockUntilByPackage] = useState<Map<string, number>>(new Map());
  const [pickerVisible, setPickerVisible] = useState(false);

  const refresh = useCallback(async () => {
    const [c, b, active, enabled, blockedList, stats, apps] = await Promise.all([
      getCredits(),
      isBlockingEnabled(),
      isBlockingActive(),
      isAccessibilityEnabled(),
      getBlockedPackages(),
      getUsageStats(),
      listLaunchableApps(),
    ]);
    setCredits(c);
    setBlocking(b);
    setBlockingActive(active);
    setAccessEnabled(enabled);
    setBlocked(blockedList);
    setUsage(stats);
    setAppsByPackage(new Map(sortApps(apps).map((a) => [a.packageName, a])));
    const unlocks = await Promise.all(
      blockedList.map(async (pkg) => [pkg, await unlockUntil(pkg)] as const),
    );
    setUnlockUntilByPackage(new Map(unlocks));
  }, []);

  useEffect(() => {
    refresh().catch(() => undefined);
    const refreshInterval = setInterval(() => {
      refresh().catch(() => undefined);
    }, 15000);
    const earnInterval = setInterval(() => {
      isBlockingActive()
        .then((active) => {
          if (!active) return undefined;
          return isAccessibilityEnabled().then((enabled) => {
            if (!enabled) return undefined;
            return addCredits(CREDITS_PER_BLOCKED_MINUTE).then((c) => setCredits(c));
          });
        })
        .catch(() => undefined);
    }, 60000);
    const subscription = PausePayEvents.addListener(
      "onBlockedAppOpened",
      () => {
        refresh().catch(() => undefined);
      },
    );
    return () => {
      clearInterval(refreshInterval);
      clearInterval(earnInterval);
      subscription.remove();
    };
  }, [refresh]);

  const blockedApps = useMemo(
    () =>
      blocked
        .map((pkg) => appsByPackage.get(pkg) ?? { packageName: pkg, label: pkg, icon: null })
        .sort((a, b) => a.label.localeCompare(b.label, "fr", { sensitivity: "base" })),
    [blocked, appsByPackage],
  );

  const handleToggleBlocking = async (value: boolean) => {
    setBlocking(value);
    try {
      await setBlockingEnabled(value);
      await refresh();
    } catch {
      setBlocking(!value);
    }
  };

  const handlePayUnlock = async (pkg: string, label: string) => {
    const ok = await payForUnlock(pkg, UNLOCK_MINUTES);
    if (ok) {
      Alert.alert("Application débloquée", `${label} est débloquée ${UNLOCK_MINUTES} min.`);
    } else {
      Alert.alert(
        "Crédits insuffisants",
        `Il faut ${UNLOCK_COST_CREDITS} crédits pour débloquer une application ${UNLOCK_MINUTES} min.`,
      );
    }
    await refresh();
  };

  const handleResetCredits = () => {
    Alert.alert(
      "Réinitialiser les crédits ?",
      "Le solde de crédits fictifs reviendra à son montant initial.",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Réinitialiser",
          style: "destructive",
          onPress: () => {
            resetCredits()
              .then((c) => setCredits(c))
              .catch(() => undefined);
          },
        },
      ],
    );
  };

  const handlePickerSaved = async (selected: string[]) => {
    await setBlockedPackages(selected);
    setPickerVisible(false);
    await refresh();
  };

  if (pickerVisible) {
    return (
      <AppPickerScreen
        initialSelected={blocked}
        saveLabel="Enregistrer"
        onSaved={handlePickerSaved}
        onCancel={() => setPickerVisible(false)}
      />
    );
  }

  const now = Date.now();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>PausePay</Text>
        <Pressable style={styles.themeButton} onPress={toggle}>
          <Text style={styles.themeButtonText}>{mode === "dark" ? "☀️" : "🌙"}</Text>
        </Pressable>
      </View>

      <View style={styles.creditsCard}>
        <Text style={styles.creditsValue}>{credits}</Text>
        <Text style={styles.creditsLabel}>crédits fictifs</Text>
        <Text style={styles.creditsHint}>
          +{CREDITS_PER_BLOCKED_MINUTE} crédit / min de blocage actif
          {blockingActive ? " · blocage actif" : ""}
        </Text>
        <Pressable onPress={handleResetCredits}>
          <Text style={styles.resetLink}>réinitialiser</Text>
        </Pressable>
      </View>

      {!accessEnabled ? (
        <Pressable
          style={styles.warning}
          onPress={() => openAccessibilitySettings().catch(() => undefined)}
        >
          <Text style={styles.warningText}>
            Le service d&apos;accessibilité est désactivé — touchez pour l&apos;activer
          </Text>
        </Pressable>
      ) : null}

      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>Mode blocage</Text>
        <Switch
          value={blocking}
          onValueChange={handleToggleBlocking}
          trackColor={{ false: colors.border, true: colors.accent }}
          thumbColor={colors.text}
        />
      </View>

      <ScheduleEditor onSaved={() => refresh().catch(() => undefined)} />
      <WeeklyStats appsByPackage={appsByPackage} />

      <Text style={styles.sectionTitle}>
        Applications bloquées ({blockedApps.length})
      </Text>
      <FlatList
        data={blockedApps}
        keyExtractor={(item) => item.packageName}
        ListEmptyComponent={
          <Text style={styles.empty}>
            Aucune application bloquée pour le moment.
          </Text>
        }
        renderItem={({ item }) => {
          const until = unlockUntilByPackage.get(item.packageName) ?? 0;
          const unlocked = until > now;
          const canPay = credits >= UNLOCK_COST_CREDITS;
          return (
            <View style={styles.row}>
              {item.icon ? (
                <Image source={{ uri: item.icon }} style={styles.icon} />
              ) : (
                <View style={[styles.icon, styles.iconFallback]}>
                  <Text style={styles.iconLetter}>
                    {item.label.charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
              <View style={styles.rowText}>
                <Text style={styles.label} numberOfLines={1}>
                  {item.label}
                </Text>
                <Text style={styles.sub}>
                  aujourd&apos;hui : {formatDurationMs(usage[item.packageName] ?? 0)}
                  {unlocked ? ` · débloquée jusqu'à ${formatClock(until)}` : ""}
                </Text>
              </View>
              <Pressable
                style={[
                  styles.payButton,
                  (unlocked || !canPay) && styles.payButtonDisabled,
                ]}
                disabled={unlocked || !canPay}
                onPress={() => handlePayUnlock(item.packageName, item.label)}
              >
                <Text style={styles.payButtonText}>
                  {unlocked ? "Débloquée" : `${UNLOCK_COST_CREDITS} ¢ · ${UNLOCK_MINUTES} min`}
                </Text>
              </Pressable>
            </View>
          );
        }}
      />

      <Pressable
        style={styles.manageButton}
        onPress={() => setPickerVisible(true)}
      >
        <Text style={styles.manageButtonText}>Modifier les applications bloquées</Text>
      </Pressable>
    </View>
  );
}

function makeStyles(c: Palette) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: c.bg, padding: 16 },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12,
    },
    title: { color: c.text, fontSize: 26, fontWeight: "800" },
    themeButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: c.card,
      alignItems: "center",
      justifyContent: "center",
    },
    themeButtonText: { fontSize: 20 },
    creditsCard: {
      backgroundColor: c.card,
      borderRadius: 16,
      padding: 16,
      alignItems: "center",
      marginBottom: 12,
    },
    creditsValue: { color: c.gold, fontSize: 40, fontWeight: "800" },
    creditsLabel: { color: c.sub, fontSize: 14 },
    creditsHint: { color: c.faint, fontSize: 12, marginTop: 4 },
    resetLink: { color: c.accent, fontSize: 12, marginTop: 8 },
    warning: {
      backgroundColor: c.warningBg,
      borderRadius: 12,
      padding: 12,
      marginBottom: 12,
    },
    warningText: { color: c.warningText, fontSize: 14, textAlign: "center" },
    switchRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: c.card,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 10,
      marginBottom: 12,
    },
    switchLabel: { color: c.text, fontSize: 16, fontWeight: "600" },
    sectionTitle: { color: c.text, fontSize: 16, fontWeight: "700", marginBottom: 8 },
    empty: { color: c.faint, textAlign: "center", marginTop: 24 },
    row: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: c.row,
      borderRadius: 12,
      padding: 10,
      marginBottom: 8,
    },
    icon: { width: 40, height: 40, borderRadius: 10 },
    iconFallback: {
      backgroundColor: c.accent,
      alignItems: "center",
      justifyContent: "center",
    },
    iconLetter: { color: c.accentText, fontWeight: "700" },
    rowText: { flex: 1, marginLeft: 12 },
    label: { color: c.text, fontSize: 15, fontWeight: "600" },
    sub: { color: c.faint, fontSize: 12, marginTop: 2 },
    payButton: {
      backgroundColor: c.gold,
      borderRadius: 10,
      paddingHorizontal: 10,
      paddingVertical: 8,
      minHeight: 40,
      justifyContent: "center",
    },
    payButtonDisabled: { backgroundColor: c.secondaryBtn },
    payButtonText: { color: c.goldText, fontWeight: "700", fontSize: 12 },
    manageButton: {
      backgroundColor: c.accent,
      borderRadius: 12,
      paddingVertical: 14,
      alignItems: "center",
      marginTop: 8,
      minHeight: 54,
    },
    manageButtonText: { color: c.accentText, fontWeight: "700", fontSize: 16 },
  });
}
