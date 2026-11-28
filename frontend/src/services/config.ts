import Constants from "expo-constants";
import { Platform } from "react-native";

/**
 * Where the RiphahGo backend lives.
 *
 * - While developing with `expo start`, the phone and the laptop are on the same Wi-Fi, so we reuse
 *   the laptop's address from Expo (hostUri) and just switch the port to 5000.
 * - Android emulator -> 10.0.2.2, iOS simulator / web -> localhost.
 * - For a production build set EXPO_PUBLIC_API_URL (e.g. https://api.yourdomain.com) in a .env file.
 */
const PORT = 5000;

function guessHost(): string {
  const hostUri: string | undefined = (Constants.expoConfig as any)?.hostUri;
  if (hostUri) return hostUri.split(":")[0];
  return Platform.OS === "android" ? "10.0.2.2" : "localhost";
}

export const API_ORIGIN: string =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "") ?? `http://${guessHost()}:${PORT}`;
export const API_URL = `${API_ORIGIN}/api`;

/** Web Client ID from Google Cloud Console (needed only for "Continue with Google"). */
export const GOOGLE_WEB_CLIENT_ID: string | undefined = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
