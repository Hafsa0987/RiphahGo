import { Switch, Text, View } from "react-native";

import { Card, Screen } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../services/api";
import type { User } from "../../services/types";
import { useTheme } from "../../theme";

const ITEMS: { key: "notif_class" | "notif_events" | "notif_lostfound"; title: string; sub: string }[] = [
  { key: "notif_class", title: "Class reminders", sub: "Know before your next class starts" },
  { key: "notif_events", title: "Events & announcements", sub: "New events, news and notices" },
  { key: "notif_lostfound", title: "Lost & Found", sub: "Matches, approvals and messages" },
];

export default function NotificationSettings() {
  const { c } = useTheme();
  const { user, setUser } = useAuth();
  const toggle = async (key: string, v: boolean) => {
    if (!user) return;
    setUser({ ...user, [key]: v ? 1 : 0 }); // instant feedback
    try { setUser(await api.put<User>("/users/me/settings", { [key]: v })); } catch { setUser(user); }
  };
  return (
    <Screen title="Notification Settings" back>
      <Card>
        {ITEMS.map((it, i) => (
          <View key={it.key} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: c.border }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontWeight: "800" }}>{it.title}</Text>
              <Text style={{ color: c.muted, fontSize: 12.5, marginTop: 2 }}>{it.sub}</Text>
            </View>
            <Switch value={!!user?.[it.key]} onValueChange={(v) => toggle(it.key, v)} trackColor={{ true: c.primary, false: c.border }} />
          </View>
        ))}
      </Card>
    </Screen>
  );
}
