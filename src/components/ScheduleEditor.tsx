import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  DAY_LABELS,
  DAY_VALUES,
  formatHHMM,
  getSchedule,
  isWithinSchedule,
  parseHHMM,
  setSchedule,
} from "../api";
import type { Schedule } from "../api";
import { useTheme, type Palette } from "../theme";

export default function ScheduleEditor({ onSaved }: { onSaved?: () => void }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [schedule, setScheduleState] = useState<Schedule>({
    enabled: false,
    days: [],
    startMinutes: 22 * 60,
    endMinutes: 7 * 60,
  });
  const [startText, setStartText] = useState("22:00");
  const [endText, setEndText] = useState("07:00");

  useEffect(() => {
    getSchedule()
      .then((s) => {
        setScheduleState(s);
        setStartText(formatHHMM(s.startMinutes));
        setEndText(formatHHMM(s.endMinutes));
      })
      .catch(() => undefined);
  }, []);

  const toggleDay = (day: number) => {
    setScheduleState((prev) => ({
      ...prev,
      days: prev.days.includes(day)
        ? prev.days.filter((d) => d !== day)
        : [...prev.days, day],
    }));
  };

  const save = async () => {
    const start = parseHHMM(startText);
    const end = parseHHMM(endText);
    if (start === null || end === null) {
      Alert.alert("Horaires invalides", "Utilisez le format HH:MM (ex. 22:00).");
      return;
    }
    await setSchedule(schedule.enabled, schedule.days, start, end);
    onSaved?.();
  };

  const activeNow = isWithinSchedule(schedule);

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Planning de blocage</Text>
        <Switch
          value={schedule.enabled}
          onValueChange={(enabled) => setScheduleState((p) => ({ ...p, enabled }))}
          trackColor={{ false: colors.border, true: colors.accent }}
          thumbColor={colors.text}
        />
      </View>
      {schedule.enabled ? (
        <>
          <View style={styles.daysRow}>
            {DAY_VALUES.map((day, index) => {
              const on = schedule.days.includes(day);
              return (
                <Pressable
                  key={day}
                  style={[styles.dayChip, on && styles.dayChipOn]}
                  onPress={() => toggleDay(day)}
                >
                  <Text style={[styles.dayLabel, on && styles.dayLabelOn]}>
                    {DAY_LABELS[index]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.timesRow}>
            <TextInput
              style={styles.timeInput}
              value={startText}
              onChangeText={setStartText}
              placeholder="22:00"
              placeholderTextColor={colors.faint}
              keyboardType="numbers-and-punctuation"
              maxLength={5}
            />
            <Text style={styles.arrow}>→</Text>
            <TextInput
              style={styles.timeInput}
              value={endText}
              onChangeText={setEndText}
              placeholder="07:00"
              placeholderTextColor={colors.faint}
              keyboardType="numbers-and-punctuation"
              maxLength={5}
            />
          </View>
          <Text style={styles.hint}>
            {activeNow
              ? "Le planning est actif actuellement."
              : "Le blocage s'appliquera automatiquement à ces horaires."}
          </Text>
          <Pressable style={styles.saveButton} onPress={save}>
            <Text style={styles.saveButtonText}>Enregistrer le planning</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Text style={styles.hint}>
            Activez le planning pour bloquer automatiquement à des horaires
            précis (ex. 22:00 → 07:00).
          </Text>
          <Pressable style={styles.saveButton} onPress={save}>
            <Text style={styles.saveButtonText}>Enregistrer le planning</Text>
          </Pressable>
        </>
      )}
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
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    title: { color: c.text, fontSize: 16, fontWeight: "700" },
    daysRow: { flexDirection: "row", gap: 6, marginTop: 12 },
    dayChip: {
      width: 36,
      height: 36,
      borderRadius: 18,
      borderWidth: 2,
      borderColor: c.border,
      alignItems: "center",
      justifyContent: "center",
    },
    dayChipOn: { backgroundColor: c.accent, borderColor: c.accent },
    dayLabel: { color: c.sub, fontWeight: "700" },
    dayLabelOn: { color: c.accentText },
    timesRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginTop: 12,
    },
    timeInput: {
      backgroundColor: c.inputBg,
      color: c.text,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 8,
      fontSize: 16,
      textAlign: "center",
    },
    arrow: { color: c.sub, fontSize: 16 },
    hint: { color: c.faint, fontSize: 12, marginTop: 10 },
    saveButton: {
      backgroundColor: c.accent,
      borderRadius: 10,
      paddingVertical: 12,
      alignItems: "center",
      marginTop: 12,
      minHeight: 48,
    },
    saveButtonText: { color: c.accentText, fontWeight: "700" },
  });
}
