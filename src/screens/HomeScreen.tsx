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
import { CREDITS_PER_BLOCKED_MINUTE, UNLOCK_COST_CREDITS, UNLOCK_MINUTES } from "../lib/credits";
import { formatClock, formatDurationMs } from "../lib/format";
import AppPickerScreen from "./AppPickerScreen";

export default function HomeScreen() {
  const [credits, setCredits] = useState(0);
  const [blocking, setBlocking] = useState(false);
  const [accessEnabled, setAccessEnabled] = useState(true);
  const [blocked, setBlocked] = useState<string[]>([]);
  const [appsByPackage, setAppsByPackage] = useState<Map<string, AppInfo>>(new Map());
  const [usage, setUsage] = useState<UsageStats>({});
  const [unlockUntilByPackage, setUnlockUntilByPackage] = useState<Map<string, number>>(new Map());
  const [pickerVisible, setPickerVisible] = useState(false);

  const refresh = useCallback(async () => {
    const [c, b, enabled, blockedList, stats, apps] = await Promise.all([
      getCredits(),
      isBlockingEnabled(),
      isAccessibilityEnabled(),
      getBlockedPackages(),
      getUsageStats(),
      listLaunchableApps(),
    ]);
    setCredits(c);
    setBlocking(b);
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
      Promise.all([isBlockingEnabled(), isAccessibilityEnabled()])
        .then(([b, enabled]) => {
          if (b && enabled) {
            return addCredits(CREDITS_PER_BLOCKED_MINUTE).then((c) => setCredits(c));
          }
          return undefined;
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
      <Text style={styles.title}>PausePay</Text>

      <View style={styles.creditsCard}>
        <Text style={styles.creditsValue}>{credits}</Text>
        <Text style={styles.creditsLabel}>crédits fictifs</Text>
        <Text style={styles.creditsHint}>
          +{CREDITS_PER_BLOCKED_MINUTE} crédit / min de blocage actif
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
          trackColor={{ false: "#444", true: "#6C5CE7" }}
          thumbColor="#FFF"
        />
      </View>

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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212", padding: 16 },
  title: { color: "#FFF", fontSize: 26, fontWeight: "800", marginBottom: 12 },
  creditsCard: {
    backgroundColor: "#1E1E1E",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    marginBottom: 12,
  },
  creditsValue: { color: "#FFD166", fontSize: 40, fontWeight: "800" },
  creditsLabel: { color: "#B0B0B0", fontSize: 14 },
  creditsHint: { color: "#777", fontSize: 12, marginTop: 4 },
  resetLink: { color: "#6C5CE7", fontSize: 12, marginTop: 8 },
  warning: {
    backgroundColor: "#4A2C2A",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  warningText: { color: "#FFB4A2", fontSize: 14, textAlign: "center" },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 16,
  },
  switchLabel: { color: "#FFF", fontSize: 16, fontWeight: "600" },
  sectionTitle: { color: "#FFF", fontSize: 16, fontWeight: "700", marginBottom: 8 },
  empty: { color: "#888", textAlign: "center", marginTop: 24 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1A1A1A",
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },
  icon: { width: 40, height: 40, borderRadius: 10 },
  iconFallback: {
    backgroundColor: "#6C5CE7",
    alignItems: "center",
    justifyContent: "center",
  },
  iconLetter: { color: "#FFF", fontWeight: "700" },
  rowText: { flex: 1, marginLeft: 12 },
  label: { color: "#FFF", fontSize: 15, fontWeight: "600" },
  sub: { color: "#888", fontSize: 12, marginTop: 2 },
  payButton: {
    backgroundColor: "#FFD166",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minHeight: 40,
    justifyContent: "center",
  },
  payButtonDisabled: { backgroundColor: "#2D2D2D" },
  payButtonText: { color: "#121212", fontWeight: "700", fontSize: 12 },
  manageButton: {
    backgroundColor: "#6C5CE7",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 8,
    minHeight: 54,
  },
  manageButtonText: { color: "#FFF", fontWeight: "700", fontSize: 16 },
});
