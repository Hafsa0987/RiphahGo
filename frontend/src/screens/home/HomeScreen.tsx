import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { ClassRow, EventBanner } from "../../components/cards";
import { Avatar, Badge, Empty, ErrorState, FadeIn, go, Loading, Screen, SectionTitle, Tap } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { useApi } from "../../hooks/useApi";
import { useSchedule } from "../../hooks/useSchedule";
import { api } from "../../services/api";
import type { EventItem } from "../../services/types";
import { useTheme } from "../../theme";
import { dayKey, fmtRange, forDay, getNextClass, greeting, minutesLabel } from "../../utils/time";

type MCI = keyof typeof MaterialCommunityIcons.glyphMap;

// Quick access shortcuts: filled vector icons on soft coloured squares
const ACTIONS: { label: string; icon: MCI; color: string; to: string }[] = [
  { label: "Schedule", icon: "calendar-clock", color: "#1D5FE0", to: "/(tabs)/schedule" },
  { label: "Campus Map", icon: "map-marker-radius", color: "#7C3AED", to: "/(tabs)/map" },
  { label: "Faculty", icon: "account-school", color: "#059669", to: "/faculty" },
  { label: "Events", icon: "ticket-confirmation", color: "#E08A00", to: "/(tabs)/events" },
  { label: "Lost & Found", icon: "briefcase-search", color: "#E11D48", to: "/lost-found" },
  { label: "Announcements", icon: "bullhorn", color: "#0284C7", to: "/(tabs)/events?tab=news" },
];

export default function HomeScreen() {
  const { c } = useTheme();
  const { user } = useAuth();
  const sched = useSchedule();
  const events = useApi(() => api.get<EventItem[]>("/events?upcoming=1"));
  const unread = useApi(() => api.get<{ unread: number }>("/notifications/unread-count"));
  const [tick, setTick] = useState(0);

  // re-calculate "starts in X min" every 30 seconds
  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 30000); return () => clearInterval(t); }, []);

  const next = useMemo(() => getNextClass(sched.entries), [sched.entries, tick]);
  const today = forDay(sched.entries, dayKey(new Date()));
  const first = (user?.full_name ?? "").split(" ")[0];

  const refresh = () => { sched.refresh(); events.refresh(); unread.refresh(); };
  const err = sched.error && !sched.data ? sched.error : null;
  const live = next?.state === "ongoing";

  return (
    <Screen tabScreen onRefresh={refresh} refreshing={sched.refreshing}>
      {/* ---------- header ---------- */}
      <FadeIn>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Pressable onPress={() => go("/edit-profile")}>
            <Avatar name={user?.full_name ?? "?"} uri={user?.avatar_url} size={52} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={{ color: c.muted, fontSize: 13 }}>{greeting()}</Text>
            <Text style={{ color: c.text, fontSize: 22, fontWeight: "800" }} numberOfLines={1}>{first}</Text>
            {user?.program_code ? <Text style={{ color: c.muted, fontSize: 12, marginTop: 1 }}>{user.program_code} · Semester {user.semester}</Text> : null}
          </View>
          <Pressable onPress={() => go("/notifications")} hitSlop={8} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center" }}>
            <MaterialCommunityIcons name="bell-outline" size={23} color={c.text} />
            {(unread.data?.unread ?? 0) > 0 ? (
              <View style={{ position: "absolute", top: -3, right: -3, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: c.danger, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 }}>
                <Text style={{ color: "#fff", fontSize: 10, fontWeight: "800" }}>{unread.data!.unread}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>
      </FadeIn>

      {err ? <ErrorState message={err} onRetry={refresh} /> : sched.loading ? <Loading /> : (
        <>
          {/* ---------- next class ---------- */}
          <FadeIn delay={60} style={{ marginTop: 18 }}>
            <LinearGradient colors={live ? ["#16A34A", "#0B6B34"] : ["#1D6FF0", "#0B3FA8"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 22, padding: 18, overflow: "hidden" }}>
              <View style={{ position: "absolute", right: -40, top: -40, width: 140, height: 140, borderRadius: 70, backgroundColor: "#ffffff14" }} />
              <View style={{ position: "absolute", right: 30, bottom: -50, width: 110, height: 110, borderRadius: 55, backgroundColor: "#ffffff0D" }} />

              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <MaterialCommunityIcons name={live ? "broadcast" : "calendar-clock"} size={18} color="#fff" />
                  <Text style={{ color: "#ffffffDD", fontWeight: "700", marginLeft: 7, fontSize: 13 }}>{live ? "Happening now" : "Next class"}</Text>
                </View>
                {next ? (
                  <View style={{ backgroundColor: live ? "#ffffff2E" : "#F5B700", borderRadius: 999, paddingHorizontal: 11, paddingVertical: 4 }}>
                    <Text style={{ color: live ? "#fff" : "#3A2A00", fontWeight: "800", fontSize: 11.5 }}>
                      {live ? `Ends in ${minutesLabel(next.minutes)}` : next.isToday ? `Starts in ${minutesLabel(next.minutes)}` : `${next.day}`}
                    </Text>
                  </View>
                ) : null}
              </View>

              {(!sched.hasProgram || (sched.isFaculty && !sched.faculty)) && !next ? (
                <Text style={{ color: "#ffffffDD", lineHeight: 21, marginTop: 14 }}>{sched.isFaculty ? "We could not find your name in the faculty list. Check your name in Edit Profile to see your classes here." : "Choose your program and semester in Edit Profile to see your timetable here."}</Text>
              ) : next ? (
                <>
                  <Text style={{ color: "#fff", fontSize: 21, fontWeight: "800", marginTop: 14 }} numberOfLines={2}>{next.entry.course_name}</Text>
                  <View style={{ flexDirection: "row", alignItems: "center", marginTop: 10 }}>
                    <MaterialCommunityIcons name="map-marker-outline" size={16} color="#ffffffCC" />
                    <Text style={{ color: "#ffffffDD", marginLeft: 6, flex: 1 }} numberOfLines={1}>
                      {next.entry.room}{next.entry.floor ? ` · ${next.entry.floor}` : ""}{next.entry.building_name ? ` · ${next.entry.building_name}` : ""}
                    </Text>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", marginTop: 5 }}>
                    <MaterialCommunityIcons name="clock-outline" size={16} color="#ffffffCC" />
                    <Text style={{ color: "#ffffffDD", marginLeft: 6 }}>{next.isToday ? "" : `${next.day}  ·  `}{fmtRange(next.entry.start_time, next.entry.end_time)}</Text>
                  </View>
                  <Tap onPress={() => go(`/(tabs)/map?room=${encodeURIComponent(next.entry.room)}`)} style={{ marginTop: 16, backgroundColor: "#fff", borderRadius: 999, height: 44, alignItems: "center", justifyContent: "center", flexDirection: "row" }}>
                    <MaterialCommunityIcons name="navigation-variant" size={18} color="#0B3FA8" />
                    <Text style={{ color: "#0B3FA8", fontWeight: "800", marginLeft: 8 }}>Navigate to class</Text>
                  </Tap>
                </>
              ) : (
                <Text style={{ color: "#ffffffDD", lineHeight: 21, marginTop: 14 }}>No upcoming classes. Enjoy your free time!</Text>
              )}
            </LinearGradient>
          </FadeIn>

          {/* ---------- quick access ---------- */}
          <SectionTitle title="Quick Access" />
          <FadeIn delay={120}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -5 }}>
              {ACTIONS.map((a) => (
                <View key={a.label} style={{ width: "33.33%", padding: 5 }}>
                  <Tap onPress={() => go(a.to)} style={{ backgroundColor: c.surface, borderRadius: 18, borderWidth: 1, borderColor: c.border, alignItems: "center", paddingVertical: 16, paddingHorizontal: 4 }}>
                    <View style={{ width: 48, height: 48, borderRadius: 15, backgroundColor: a.color + "1F", alignItems: "center", justifyContent: "center" }}>
                      <MaterialCommunityIcons name={a.icon} size={27} color={a.color} />
                    </View>
                    <Text style={{ color: c.text, fontWeight: "700", fontSize: 12.5, marginTop: 9 }} numberOfLines={1}>{a.label}</Text>
                  </Tap>
                </View>
              ))}
            </View>
          </FadeIn>

          {/* ---------- today ---------- */}
          <SectionTitle title="Today's Classes" action="View all" onAction={() => go("/(tabs)/schedule")} />
          {today.length ? today.slice(0, 3).map((e, i) => (
            <FadeIn key={e.id} delay={i * 70}><ClassRow entry={e} onPress={() => go(`/(tabs)/map?room=${encodeURIComponent(e.room)}`)} /></FadeIn>
          )) : <Empty icon="cafe-outline" title="No classes today" text="Nothing scheduled - a good day to catch up." />}
          {today.length > 3 ? <Badge text={`+${today.length - 3} more today`} tone="muted" /> : null}

          {/* ---------- events ---------- */}
          <SectionTitle title="Latest Events" action="See all" onAction={() => go("/(tabs)/events")} />
          {events.data?.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16 }}>
              {events.data.slice(0, 6).map((e) => <EventBanner key={e.id} event={e} onPress={() => go(`/event/${e.id}`)} />)}
            </ScrollView>
          ) : <Empty icon="calendar-clear-outline" title="No upcoming events" />}
        </>
      )}
    </Screen>
  );
}
