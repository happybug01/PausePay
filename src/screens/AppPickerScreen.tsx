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
import { useTheme, type Palette } from "../theme";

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
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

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
        placeholderTextColor={colors.faint}
        value={query}
        onChangeText={setQuery}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Text style={styles.counter}>
        {selected.size} sélectionnée(s) · {visibleApps.length} affichée(s)
      </Text>
      {loading ? (
        <ActivityIndicator style={styles.loading} color={colors.accent} />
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

function makeStyles(c: Palette) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: c.bg, padding: 16 },
    title: { color: c.text, fontSize: 20, fontWeight: "700", marginBottom: 12 },
    search: {
      backgroundColor: c.inputBg,
      color: c.text,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 10,
      fontSize: 16,
    },
    counter: { color: c.faint, fontSize: 12, marginVertical: 8 },
    loading: { marginTop: 32 },
    error: { color: c.error, marginTop: 16 },
    empty: { color: c.faint, textAlign: "center", marginTop: 32 },
    row: {
      flexDirection: "row",
      alignItems: "center",
      padding: 10,
      borderRadius: 12,
      marginBottom: 6,
      backgroundColor: c.row,
    },
    rowSelected: { backgroundColor: c.rowSelected },
    icon: { width: 40, height: 40, borderRadius: 10 },
    iconFallback: {
      backgroundColor: c.accent,
      alignItems: "center",
      justifyContent: "center",
    },
    iconLetter: { color: c.accentText, fontWeight: "700" },
    rowText: { flex: 1, marginLeft: 12 },
    label: { color: c.text, fontSize: 15, fontWeight: "600" },
    packageName: { color: c.faint, fontSize: 12 },
    check: {
      width: 26,
      height: 26,
      borderRadius: 13,
      borderWidth: 2,
      borderColor: c.border,
      alignItems: "center",
      justifyContent: "center",
    },
    checkOn: { backgroundColor: c.accent, borderColor: c.accent },
    checkMark: { color: c.accentText, fontWeight: "700" },
    footer: { flexDirection: "row", gap: 12, marginTop: 12 },
    button: {
      flex: 1,
      borderRadius: 12,
      paddingVertical: 14,
      alignItems: "center",
      justifyContent: "center",
      minHeight: 54,
    },
    buttonPrimary: { backgroundColor: c.accent },
    buttonPrimaryText: { color: c.accentText, fontWeight: "700", fontSize: 16 },
    buttonSecondary: { backgroundColor: c.secondaryBtn },
    buttonSecondaryText: { color: c.text, fontWeight: "600", fontSize: 16 },
  });
}
