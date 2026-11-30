import React, { useCallback, useEffect, useState } from "react";
import { SafeAreaView, StatusBar, StyleSheet } from "react-native";
import HomeScreen from "./src/screens/HomeScreen";
import OnboardingScreen from "./src/screens/OnboardingScreen";
import { isOnboarded, setOnboarded } from "./src/store";
import { ThemeProvider, useTheme } from "./src/theme";

function Root() {
  const { mode, colors } = useTheme();
  const [ready, setReady] = useState(false);
  const [onboarded, setOnboardedState] = useState(false);

  useEffect(() => {
    let mounted = true;
    isOnboarded().then((value) => {
      if (!mounted) return;
      setOnboardedState(value);
      setReady(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const finishOnboarding = useCallback(async () => {
    await setOnboarded(true);
    setOnboardedState(true);
  }, []);

  if (!ready) return null;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <StatusBar barStyle={mode === "dark" ? "light-content" : "dark-content"} />
      {onboarded ? (
        <HomeScreen />
      ) : (
        <OnboardingScreen onDone={finishOnboarding} />
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <Root />
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
