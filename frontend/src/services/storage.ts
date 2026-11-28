import AsyncStorage from "@react-native-async-storage/async-storage";

/** Tiny safe wrapper: storage problems must never crash the app. */
export const storage = {
  async get(key: string): Promise<string | null> {
    try { return await AsyncStorage.getItem(key); } catch { return null; }
  },
  async set(key: string, value: string): Promise<void> {
    try { await AsyncStorage.setItem(key, value); } catch {}
  },
  async remove(key: string): Promise<void> {
    try { await AsyncStorage.removeItem(key); } catch {}
  },
};

export const KEYS = { token: "rg_token", seenOnboarding: "rg_seen_onboarding", dark: "rg_dark" };
