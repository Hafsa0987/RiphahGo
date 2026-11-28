import { Ionicons } from "@expo/vector-icons";
import { Redirect, Tabs } from "expo-router";

import { Loading } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../theme";

type IconName = keyof typeof Ionicons.glyphMap;
const tab = (name: string, title: string, icon: IconName, iconOff: IconName) => (
  <Tabs.Screen
    name={name}
    options={{ title, tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? icon : iconOff} size={23} color={color as string} /> }}
  />
);

export default function TabsLayout() {
  const { c } = useTheme();
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Redirect href="/" />;
  if (user.role === "student" && !user.program_id) return <Redirect href={"/edit-profile?first=1" as any} />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: { backgroundColor: c.tabBar, borderTopColor: c.border, paddingTop: 4 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "700" },
      }}
    >
      {tab("home", "Home", "home", "home-outline")}
      {tab("schedule", "Schedule", "calendar", "calendar-outline")}
      {tab("map", "Map", "map", "map-outline")}
      {tab("events", "Events", "megaphone", "megaphone-outline")}
      {tab("more", "More", "grid", "grid-outline")}
    </Tabs>
  );
}
