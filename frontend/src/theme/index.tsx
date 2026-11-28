import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { KEYS, storage } from "../services/storage";

export const lightColors = {
  bg: "#F3F8FF",
  surface: "#FFFFFF",
  surfaceAlt: "#EAF2FF",
  primary: "#1272EA",
  primaryDark: "#0B2A7A",
  primarySoft: "#E3EEFF",
  accent: "#F5B700",
  text: "#0B2A7A",
  body: "#33466F",
  muted: "#6B84B3",
  border: "#D9E6F8",
  success: "#16A34A",
  successSoft: "#DCF5E4",
  warning: "#F59E0B",
  warningSoft: "#FFF1D6",
  danger: "#D93025",
  dangerSoft: "#FDE4E1",
  overlay: "rgba(5, 20, 60, 0.45)",
  white: "#FFFFFF",
  tabBar: "#FFFFFF",
  shadow: "#0B2A7A",
};
export type Colors = typeof lightColors;

export const darkColors: Colors = {
  bg: "#081125",
  surface: "#101C39",
  surfaceAlt: "#162547",
  primary: "#3B8BFF",
  primaryDark: "#EAF1FF",
  primarySoft: "#16295A",
  accent: "#F5B700",
  text: "#EAF1FF",
  body: "#B9C8E8",
  muted: "#8CA2D2",
  border: "#23365F",
  success: "#34D399",
  successSoft: "#0F3A2C",
  warning: "#FBBF24",
  warningSoft: "#3D2E0B",
  danger: "#F87171",
  dangerSoft: "#401A1A",
  overlay: "rgba(0, 0, 0, 0.6)",
  white: "#FFFFFF",
  tabBar: "#0D1730",
  shadow: "#000000",
};

type Ctx = { c: Colors; dark: boolean; setDark: (v: boolean) => void };
const ThemeContext = createContext<Ctx>({ c: lightColors, dark: false, setDark: () => {} });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [dark, setDarkState] = useState(false);
  useEffect(() => { storage.get(KEYS.dark).then((v) => { if (v === "1") setDarkState(true); }); }, []);
  const setDark = useCallback((v: boolean) => { setDarkState(v); storage.set(KEYS.dark, v ? "1" : "0"); }, []);
  const value = useMemo(() => ({ c: dark ? darkColors : lightColors, dark, setDark }), [dark, setDark]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

/** Shared radii / spacing so every screen feels the same. */
export const R = { sm: 10, md: 14, lg: 20, pill: 999 };
export const COURSE_COLORS = ["#1272EA", "#7C3AED", "#0E9F6E", "#F59E0B", "#E11D48", "#0EA5E9", "#DB2777", "#14B8A6"];
export const colorFor = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return COURSE_COLORS[h % COURSE_COLORS.length];
};
