import { Ionicons } from "@expo/vector-icons";
import { Alert, Pressable, Switch, Text, View } from "react-native";

import { Avatar, Badge, Card, FadeIn, go, Screen } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../services/api";
import type { User } from "../../services/types";
import { useTheme } from "../../theme";
import { router } from "expo-router";

type IconName = keyof typeof Ionicons.glyphMap;

export default function More() {
  const { c, dark, setDark } = useTheme();
  const { user, signOut, setUser } = useAuth();

  const switchDark = async (v: boolean) => {
    setDark(v);
    try { setUser(await api.put<User>("/users/me/settings", { dark_mode: v })); } catch {}
  };
  const logout = () => Alert.alert("Log out?", "You will need to sign in again.", [
    { text: "Cancel", style: "cancel" },
    { text: "Log out", style: "destructive", onPress: () => { signOut(); router.replace("/"); } },
  ]);

  const rows: { icon: IconName; label: string; to?: string; right?: string; admin?: boolean }[] = [
    { icon: "person-outline", label: "Edit Profile", to: "/edit-profile" },
    { icon: "bookmark-outline", label: "My Bookmarks", to: "/bookmarks" },
    { icon: "document-text-outline", label: "My Reports", to: "/lost-found?mine=1" },
    { icon: "chatbubbles-outline", label: "Messages", to: "/chat" },
    { icon: "notifications-outline", label: "Notification Settings", to: "/notification-settings" },
    { icon: "shield-checkmark-outline", label: "Admin Panel", to: "/admin", admin: true },
  ];

  return (
    <Screen title="Profile & More" tabScreen>
      <FadeIn>
        <Card style={{ flexDirection: "row", alignItems: "center" }}>
          <Pressable onPress={() => go("/edit-profile")}><Avatar name={user?.full_name ?? "?"} uri={user?.avatar_url} size={68} /></Pressable>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={{ color: c.text, fontSize: 19, fontWeight: "800" }} numberOfLines={1}>{user?.full_name}</Text>
            <Text style={{ color: c.muted, marginTop: 2 }} numberOfLines={1}>{user?.student_id ?? user?.email}</Text>
            <View style={{ flexDirection: "row", marginTop: 6 }}>
              <Badge text={user?.role === "admin" ? "Admin" : user?.role === "faculty" ? "Faculty" : "Student"} tone="info" />
              {user?.program_code ? <View style={{ marginLeft: 6 }}><Badge text={`${user.program_code} · Sem ${user.semester}`} tone="muted" /></View> : null}
            </View>
          </View>
        </Card>
      </FadeIn>

      <Card style={{ marginTop: 16, padding: 4 }}>
        {rows.filter((r) => !r.admin || user?.role === "admin").map((r, i) => (
          <Pressable key={r.label} onPress={() => r.to && go(r.to)} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 14, paddingHorizontal: 12, borderTopWidth: i ? 1 : 0, borderTopColor: c.border }}>
            <Ionicons name={r.icon} size={22} color={c.primary} />
            <Text style={{ flex: 1, marginLeft: 14, color: c.text, fontWeight: "700", fontSize: 15 }}>{r.label}</Text>
            <Ionicons name="chevron-forward" size={18} color={c.muted} />
          </Pressable>
        ))}
        <View style={{ flexDirection: "row", alignItems: "center", paddingVertical: 10, paddingHorizontal: 12, borderTopWidth: 1, borderTopColor: c.border }}>
          <Ionicons name="language-outline" size={22} color={c.primary} />
          <Text style={{ flex: 1, marginLeft: 14, color: c.text, fontWeight: "700", fontSize: 15 }}>Language</Text>
          <Text style={{ color: c.muted }}>English</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", paddingVertical: 8, paddingHorizontal: 12, borderTopWidth: 1, borderTopColor: c.border }}>
          <Ionicons name="moon-outline" size={22} color={c.primary} />
          <Text style={{ flex: 1, marginLeft: 14, color: c.text, fontWeight: "700", fontSize: 15 }}>Dark Mode</Text>
          <Switch value={dark} onValueChange={switchDark} trackColor={{ true: c.primary, false: c.border }} />
        </View>
      </Card>

      <Pressable onPress={logout} style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: 20, padding: 14 }}>
        <Ionicons name="log-out-outline" size={20} color={c.danger} />
        <Text style={{ color: c.danger, fontWeight: "800", marginLeft: 8 }}>Log out</Text>
      </Pressable>
      <Text style={{ color: c.muted, textAlign: "center", fontSize: 12, marginTop: 4 }}>RiphahGo Campus Guide · Faculty of Computing</Text>
    </Screen>
  );
}
