import React, { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import {
  isAccessibilityEnabled,
  openAccessibilitySettings,
  setBlockedPackages,
  setBlockingEnabled,
} from "../api";
import AppPickerScreen from "./AppPickerScreen";

interface OnboardingScreenProps {
  onDone: () => void;
}

export default function OnboardingScreen({ onDone }: OnboardingScreenProps) {
  const [step, setStep] = useState<"permission" | "picker">("permission");
  const [accessEnabled, setAccessEnabled] = useState(false);

  useEffect(() => {
    let mounted = true;
    const check = () => {
      isAccessibilityEnabled()
        .then((enabled) => {
          if (!mounted) return;
          setAccessEnabled(enabled);
          if (enabled) setStep("picker");
        })
        .catch(() => undefined);
    };
    check();
    const interval = setInterval(check, 2000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const handleSaved = useCallback(
    async (selected: string[]) => {
      if (selected.length === 0) {
        Alert.alert(
          "Aucune application",
          "Sélectionnez au moins une application à bloquer.",
        );
        return;
      }
      await setBlockedPackages(selected);
      await setBlockingEnabled(true);
      onDone();
    },
    [onDone],
  );

  if (step === "picker") {
    return (
      <AppPickerScreen
        initialSelected={[]}
        saveLabel="Terminer"
        onSaved={handleSaved}
      />
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Bienvenue dans PausePay</Text>
      <Text style={styles.text}>
        PausePay bloque les applications de votre choix pour vous aider à vous
        concentrer. Un service d&apos;accessibilité Android est nécessaire : il
        détecte l&apos;application au premier plan et affiche un écran de pause.
        Aucune donnée ne quitte votre téléphone.
      </Text>
      <Text style={styles.text}>
        Vous gagnerez des crédits fictifs tant que le blocage est actif, et vous
        pourrez les dépenser pour débloquer une application 5 minutes.
      </Text>
      <Pressable
        style={styles.button}
        onPress={() => {
          openAccessibilitySettings().catch(() => undefined);
        }}
      >
        <Text style={styles.buttonText}>
          {accessEnabled
            ? "Autorisation accordée ✓"
            : "Ouvrir les réglages d'accessibilité"}
        </Text>
      </Pressable>
      {accessEnabled ? (
        <Pressable
          style={[styles.button, styles.buttonSecondary]}
          onPress={() => setStep("picker")}
        >
          <Text style={styles.buttonText}>Choisir les applications →</Text>
        </Pressable>
      ) : (
        <Text style={styles.hint}>
          Activez « PausePay — blocage d&apos;applications » dans la liste des
          services d&apos;accessibilité, puis revenez ici.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#121212", padding: 24, justifyContent: "center" },
  title: { color: "#FFF", fontSize: 26, fontWeight: "800", marginBottom: 16 },
  text: { color: "#B0B0B0", fontSize: 15, lineHeight: 22, marginBottom: 12 },
  button: {
    backgroundColor: "#6C5CE7",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 20,
    minHeight: 54,
  },
  buttonSecondary: { backgroundColor: "#2D2D2D" },
  buttonText: { color: "#FFF", fontWeight: "700", fontSize: 16 },
  hint: { color: "#777", fontSize: 13, marginTop: 14, textAlign: "center" },
});
