import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { filterApps, listLaunchableApps, sortApps } from "../api";
import type { AppInfo } from "../api";

interface AppPickerScreenProps {
  initialSelected: string[];
  saveLabel: string;
  onSaved: (selected: string[]) => void;
  onCancel?: () => void;
}

export default function AppPickerScreen({
  initialSelected,
  saveLabel,
  onSaved,
  onCancel,
}: AppPickerScreenProps) {
  const [apps, setApps] = useState<AppInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set(initialSelected));

  useEffect(() => {
    let mounted = true;
    listLaunchableApps()
      .then((list) => {
        if (!mounted) return;
        setApps(sortApps(list));
        setLoading(false);
      })
      .catch((e: unknown) => {
        if (!mounted) return;
        setError(e instanceof Error ? e.message : String(e));
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const visibleApps = useMemo(() => filterApps(apps, query), [apps, query]);

  const toggle = (packageName: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(packageName)) next.delete(packageName);
      else next.add(packageName);
      return next;
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Applications à bloquer</Text>
      <TextInput
        style={styles.search}
        placeholder="Rechercher une application…"
        placeholderTextColor="#777"
        value={query}
        onChangeText={setQuery}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Text style={styles.counter}>
        {selected.size} sélectionnée(s) · {visibleApps.length} affichée(s)
      </Text>
      {loading ? (
        <ActivityIndicator style={styles.loading} color="#6C5CE7" />
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : (
        <FlatList
          data={visibleApps}
          keyExtractor={(item) => item.packageName}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => {
            const isSelected = selected.has(item.packageName);
            return (
              <Pressable
                style={[styles.row, isSelected && styles.rowSelected]}
                onPress={() => toggle(item.packageName)}
              >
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
                  <Text style={styles.packageName} numberOfLines={1}>
                    {item.packageName}
                  </Text>
                </View>
                <View style={[styles.check, isSelected && styles.checkOn]}>
                  {isSelected ? <Text style={styles.checkMark}>✓</Text> : null}
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <Text style={styles.empty}>Aucune application ne correspond.</Text>
          }
        />
      )}
      <View style={styles.footer}>
        {onCancel ? (
          <Pressable style={[styles.button, styles.buttonSecondary]} onPress={onCancel}>
            <Text style={styles.buttonSecondaryText}>Annuler</Text>
          </Pressable>
        ) : null}
        <Pressable
          style={[styles.button, styles.buttonPrimary]}
          onPress={() => onSaved([...selected])}
        >
          <Text style={styles.buttonPrimaryText}>{saveLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212", padding: 16 },
  title: { color: "#FFF", fontSize: 20, fontWeight: "700", marginBottom: 12 },
  search: {
    backgroundColor: "#1E1E1E",
    color: "#FFF",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
  },
  counter: { color: "#999", fontSize: 12, marginVertical: 8 },
  loading: { marginTop: 32 },
  error: { color: "#FF6B6B", marginTop: 16 },
  empty: { color: "#999", textAlign: "center", marginTop: 32 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 12,
    marginBottom: 6,
    backgroundColor: "#1A1A1A",
  },
  rowSelected: { backgroundColor: "#262047" },
  icon: { width: 40, height: 40, borderRadius: 10 },
  iconFallback: {
    backgroundColor: "#6C5CE7",
    alignItems: "center",
    justifyContent: "center",
  },
  iconLetter: { color: "#FFF", fontWeight: "700" },
  rowText: { flex: 1, marginLeft: 12 },
  label: { color: "#FFF", fontSize: 15, fontWeight: "600" },
  packageName: { color: "#888", fontSize: 12 },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: "#555",
    alignItems: "center",
    justifyContent: "center",
  },
  checkOn: { backgroundColor: "#6C5CE7", borderColor: "#6C5CE7" },
  checkMark: { color: "#FFF", fontWeight: "700" },
  footer: { flexDirection: "row", gap: 12, marginTop: 12 },
  button: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 54,
  },
  buttonPrimary: { backgroundColor: "#6C5CE7" },
  buttonPrimaryText: { color: "#FFF", fontWeight: "700", fontSize: 16 },
  buttonSecondary: { backgroundColor: "#2D2D2D" },
  buttonSecondaryText: { color: "#FFF", fontWeight: "600", fontSize: 16 },
});
