import { useEffect, useState } from "react";
import { Alert } from "react-native";

import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import { GOOGLE_WEB_CLIENT_ID } from "../services/config";
import type { User } from "../services/types";

// Custom hook: all the login form logic in one reusable place
export function useLoginForm() {
  const { login, acceptSession } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Runs every time the email or password changes: hides the old error
  useEffect(() => {
    setError("");
  }, [email, password]);

  const toggleShowPassword = () => setShowPassword((v) => !v);

  const submit = async () => {
    if (!email.trim() || !password) {
      setError("Please enter your email or Student ID and password.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), password); // on success the app flow moves to the home screen
    } catch (e: any) {
      setError(e?.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const googleLogin = async () => {
    if (!GOOGLE_WEB_CLIENT_ID) {
      Alert.alert(
        "Google sign-in is not set up yet",
        "Add EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID to your .env file (see README) and rebuild the app."
      );
      return;
    }
    // Loaded only when the button is pressed, so the app still opens if this build has no Google module yet
    let GoogleSignin: typeof import("@react-native-google-signin/google-signin").GoogleSignin;
    try {
      GoogleSignin = require("@react-native-google-signin/google-signin").GoogleSignin;
    } catch {
      Alert.alert("Rebuild needed", "Google sign-in is not in this app build yet. Run: npx expo run:android");
      return;
    }
    setLoading(true);
    try {
      GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });
      await GoogleSignin.hasPlayServices();
      const res = await GoogleSignin.signIn();
      if (res.type !== "success" || !res.data.idToken) return;
      const session = await api.post<{ token: string; user: User; needs_profile?: boolean }>("/auth/google", { id_token: res.data.idToken });
      await acceptSession(session);
    } catch (e: any) {
      setError(e?.message || "Google sign-in failed.");
    } finally {
      setLoading(false);
    }
  };

  return { email, setEmail, password, setPassword, showPassword, toggleShowPassword, error, loading, submit, googleLogin };
}
