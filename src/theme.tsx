import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type ThemeMode = "dark" | "light";

export interface Palette {
  bg: string;
  card: string;
  row: string;
  rowSelected: string;
  text: string;
  sub: string;
  faint: string;
  accent: string;
  accentText: string;
  gold: string;
  goldText: string;
  border: string;
  inputBg: string;
  secondaryBtn: string;
  warningBg: string;
  warningText: string;
  error: string;
}

const dark: Palette = {
  bg: "#121212",
  card: "#1E1E1E",
  row: "#1A1A1A",
  rowSelected: "#262047",
  text: "#FFFFFF",
  sub: "#B0B0B0",
  faint: "#888888",
  accent: "#6C5CE7",
  accentText: "#FFFFFF",
  gold: "#FFD166",
  goldText: "#121212",
  border: "#555555",
  inputBg: "#1E1E1E",
  secondaryBtn: "#2D2D2D",
  warningBg: "#4A2C2A",
  warningText: "#FFB4A2",
  error: "#FF6B6B",
};

const light: Palette = {
  bg: "#F4F4F8",
  card: "#FFFFFF",
  row: "#FFFFFF",
  rowSelected: "#E4E0FB",
  text: "#121212",
  sub: "#555555",
  faint: "#888888",
  accent: "#6C5CE7",
  accentText: "#FFFFFF",
  gold: "#E8B93E",
  goldText: "#121212",
  border: "#CCCCCC",
  inputBg: "#FFFFFF",
  secondaryBtn: "#E4E4EC",
  warningBg: "#FDECEA",
  warningText: "#B3261E",
  error: "#B3261E",
};

const THEME_KEY = "pausepay.theme.v1";

interface ThemeContextValue {
  mode: ThemeMode;
  colors: Palette;
  toggle: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: "dark",
  colors: dark,
  toggle: () => undefined,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>("dark");

  useEffect(() => {
    AsyncStorage.getItem(THEME_KEY)
      .then((value) => {
        if (value === "light" || value === "dark") setMode(value);
      })
      .catch(() => undefined);
  }, []);

  const toggle = useCallback(() => {
    setMode((prev) => {
      const next: ThemeMode = prev === "dark" ? "light" : "dark";
      AsyncStorage.setItem(THEME_KEY, next).catch(() => undefined);
      return next;
    });
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ mode, colors: mode === "dark" ? dark : light, toggle }),
    [mode, toggle],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
