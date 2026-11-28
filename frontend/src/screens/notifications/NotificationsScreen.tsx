import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

import { Card, Empty, ErrorState, FadeIn, go, IconBubble, Loading, Screen, SectionTitle } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { useApi } from "../../hooks/useApi";
import { useSchedule } from "../../hooks/useSchedule";
import { api } from "../../services/api";
import type { AppNotification } from "../../services/types";
import { useTheme } from "../../theme";
import { fmtRange, getNextClass, minutesLabel, parseDT, sameDay, timeAgo } from "../../utils/time";

const ICON: Record<string, [keyof typeof Ionicons.glyphMap, string]> = {
  event: ["calendar", "#F59E0B"], announcement: ["megaphone", "#0EA5E9"], lostfound: ["search", "#E11D48"], class: ["alarm", "#1272EA"], schedule: ["swap-horizontal", "#7C3AED"],
};

export default function Notifications() {
  const { c } = useTheme();
  const { user } = useAuth();
  const { data, loading, error, reload, refresh, refreshing, setData } = useApi(() => api.get<{ items: AppNotification[]; unread: number }>("/notifications"));
  const sched = useSchedule();

  // Live class reminder (calculated on the phone from your timetable)
  const next = getNextClass(sched.entries);
  const window_ = next?.entry.reminder_minutes ?? 30;
  const reminder = user?.notif_class && next && next.isToday && next.state === "upcoming" && window_ > 0 && next.minutes <= window_ ? next : null;

  const open = async (n: AppNotification) => {
    if (!n.is_read) {
      api.post("/notifications/read", { id: n.id }).catch(() => {});
      setData(data && { items: data.items.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)), unread: Math.max(0, data.unread - 1) });
    }
    if (n.ref_type === "event" && n.ref_id) go(`/event/${n.ref_id}`);
    else if (n.ref_type === "chat" && n.ref_id) go(`/chat/${n.ref_id}`);
    else if (n.ref_type === "lost" && n.ref_id) go(`/lost-found/${n.ref_id}`);
    else if (n.ref_type === "announcement") go("/(tabs)/events?tab=news");
    else if (n.ref_type === "reschedule") go("/(tabs)/schedule");
  };
  const readAll = async () => { await api.post("/notifications/read", {}).catch(() => {}); reload(); };

  const today = (data?.items ?? []).filter((n) => sameDay(parseDT(n.created_at), new Date()));
  const earlier = (data?.items ?? []).filter((n) => !sameDay(parseDT(n.created_at), new Date()));

  const row = (n: AppNotification, i: number) => {
    const [icon, col] = ICON[n.type] ?? ICON.announcement;
    return (
      <FadeIn key={n.id} delay={Math.min(i, 8) * 40}>
        <Card onPress={() => open(n)} style={{ flexDirection: "row", alignItems: "center", marginBottom: 10, backgroundColor: n.is_read ? c.surface : c.primarySoft }}>
          <IconBubble icon={icon} color={col} size={44} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={{ color: c.text, fontWeight: "800" }} numberOfLines={1}>{n.title}</Text>
            {n.body ? <Text style={{ color: c.body, fontSize: 13, marginTop: 2 }} numberOfLines={2}>{n.body}</Text> : null}
            <Text style={{ color: c.muted, fontSize: 11.5, marginTop: 3 }}>{timeAgo(n.created_at)}</Text>
          </View>
          {!n.is_read ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.danger }} /> : null}
        </Card>
      </FadeIn>
    );
  };

  return (
    <Screen title="Notifications" back onRefresh={() => { refresh(); sched.refresh(); }} refreshing={refreshing}
      right={data && data.unread > 0 ? <Pressable onPress={readAll} hitSlop={8}><Text style={{ color: c.primary, fontWeight: "800" }}>Mark all read</Text></Pressable> : undefined}>
      {error && !data ? <ErrorState message={error} onRetry={reload} /> : loading ? <Loading /> : (
        <>
          {reminder ? (
            <Card onPress={() => go(`/(tabs)/map?room=${encodeURIComponent(reminder.entry.room)}`)} style={{ flexDirection: "row", alignItems: "center", marginBottom: 12, borderColor: c.primary }}>
              <IconBubble icon="alarm" color={c.primary} size={44} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ color: c.text, fontWeight: "800" }}>Class Reminder</Text>
                <Text style={{ color: c.body, fontSize: 13, marginTop: 2 }}>{reminder.entry.course_name} starts in {minutesLabel(reminder.minutes)} · {reminder.entry.room}</Text>
                <Text style={{ color: c.muted, fontSize: 11.5, marginTop: 3 }}>{fmtRange(reminder.entry.start_time, reminder.entry.end_time)} · tap to navigate</Text>
              </View>
            </Card>
          ) : null}
          {today.length ? <><SectionTitle title="Today" />{today.map(row)}</> : null}
          {earlier.length ? <><SectionTitle title="Earlier" />{earlier.map(row)}</> : null}
          {!today.length && !earlier.length && !reminder ? <Empty icon="notifications-off-outline" title="You're all caught up" text="New events, announcements and lost & found updates will show here." /> : null}
        </>
      )}
    </Screen>
  );
}
