import { router } from "expo-router";
import { useEffect, useState } from "react";
import { BackHandler } from "react-native";

import { useAuth } from "../../context/AuthContext";
import { KEYS, storage } from "../../services/storage";
import LoginScreen from "./LoginScreen";
import OnboardingScreen from "./OnboardingScreen";
import SplashScreen from "./Splashscreen";

type Stage = "splash" | "onboarding" | "login";

/* TESTING MODE: splash -> onboarding -> login -> home, every launch.
   Back on the login screen returns to the splash screen. */
export default function AppFlow() {
  const { user, loading, signOut } = useAuth();
  const [stage, setStage] = useState<Stage>("splash");
  const [minTimePassed, setMinTimePassed] = useState(false);

  // Go back to the splash screen and restart its timer
  const goToSplash = () => {
    setMinTimePassed(false);
    setStage("splash");
  };

  // Keep the splash visible for at least 6 seconds (runs every time the splash is shown)
  useEffect(() => {
    if (stage !== "splash") return;
    const t = setTimeout(() => setMinTimePassed(true), 4000);
    return () => clearTimeout(t);
  }, [stage]);

  // After the splash: log out any saved session, then show onboarding
  useEffect(() => {
    if (stage !== "splash" || !minTimePassed || loading) return;
    if (user) { signOut(); return; }
    setStage("onboarding");
  }, [stage, minTimePassed, loading, user, signOut]);

  // Logged in from the login screen (email or Google) -> home
  useEffect(() => {
    if (user && stage === "login") router.replace("/(tabs)/home" as any);
  }, [user, stage]);

  // Android back button on the login screen goes back to the splash screen
  useEffect(() => {
    if (stage !== "login") return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => { goToSplash(); return true; });
    return () => sub.remove();
  }, [stage]);

  if (stage === "splash") return <SplashScreen />;
  if (stage === "login") return <LoginScreen onBack={goToSplash} />;
  return (
    <OnboardingScreen
      onFinish={() => { storage.set(KEYS.seenOnboarding, "1"); setStage("login"); }}
    />
  );
}