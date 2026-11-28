import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";

import { EVENT_LABEL, EventRow } from "../../components/cards";
import { Badge, Card, Chip, ChipRow, Empty, ErrorState, FadeIn, go, Loading, Screen, SectionTitle, Segmented } from "../../components/ui";
import { useApi } from "../../hooks/useApi";
import { api } from "../../services/api";
import type { Announcement, EventCategory, EventItem } from "../../services/types";
import { useTheme } from "../../theme";
import { parseDT, timeAgo } from "../../utils/time";

export default function Events() {
  const { c } = useTheme();
  const { tab: tabParam } = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<"events" | "news">("events");
  const [cat, setCat] = useState<EventCategory | "all">("all");
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => { if (tabParam === "news") setTab("news"); }, [tabParam]);

  const events = useApi(() => api.get<EventItem[]>("/events"));
  const news = useApi(() => api.get<Announcement[]>("/announcements"));

  const { upcoming, past } = useMemo(() => {
    const all = (events.data ?? []).filter((e) => cat === "all" || e.category === cat);
    const now = Date.now();
    return { upcoming: all.filter((e) => parseDT(e.end_at).getTime() >= now), past: all.filter((e) => parseDT(e.end_at).getTime() < now).reverse() };
  }, [events.data, cat]);

  const toggle = async (e: EventItem) => {
    // optimistic update, rolled back if the server says no
    const prev = events.data;
    events.setData((prev ?? []).map((x) => x.id === e.id ? { ...x, is_interested: !x.is_interested, interested_count: x.interested_count + (x.is_interested ? -1 : 1) } : x));
    try { await api.post(`/events/${e.id}/interest`); } catch (err: any) { events.setData(prev); Alert.alert("Error", err.message); }
  };

  const cur = tab === "events" ? events : news;
  return (
    <Screen title="Events & News" tabScreen onRefresh={cur.refresh} refreshing={cur.refreshing}>
      <Segmented value={tab} onChange={setTab} options={[{ value: "events", label: "Events" }, { value: "news", label: "News" }]} />
      <View style={{ height: 12 }} />

      {tab === "events" ? (
        <>
          <ChipRow>
            <Chip label="All" active={cat === "all"} onPress={() => setCat("all")} />
            {(Object.keys(EVENT_LABEL) as EventCategory[]).map((k) => <Chip key={k} label={EVENT_LABEL[k]} active={cat === k} onPress={() => setCat(k)} />)}
          </ChipRow>
          {events.error && !events.data ? <ErrorState message={events.error} onRetry={events.reload} /> : events.loading ? <Loading /> : (
            <View style={{ marginTop: 8 }}>
              {upcoming.length ? upcoming.map((e, i) => <FadeIn key={e.id} delay={i * 50}><EventRow event={e} onPress={() => go(`/event/${e.id}`)} onToggleInterest={() => toggle(e)} /></FadeIn>) : <Empty icon="calendar-clear-outline" title="No upcoming events" text="Check back soon." />}
              {past.length ? (<><SectionTitle title="Past events" />{past.map((e) => <EventRow key={e.id} event={e} onPress={() => go(`/event/${e.id}`)} />)}</>) : null}
            </View>
          )}
        </>
      ) : news.error && !news.data ? <ErrorState message={news.error} onRetry={news.reload} /> : news.loading ? <Loading /> : (
        <View>
          {(news.data ?? []).length ? news.data!.map((a, i) => (
            <FadeIn key={a.id} delay={i * 50}>
              <Card onPress={() => setOpen(open === a.id ? null : a.id)} style={{ marginBottom: 10 }}>
                <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 6 }}>
                  <Badge text={a.category} tone="info" />
                  {a.pinned ? <Ionicons name="pin" size={14} color={c.accent} style={{ marginLeft: 8 }} /> : null}
                  <Text style={{ flex: 1, textAlign: "right", color: c.muted, fontSize: 12 }}>{timeAgo(a.created_at)}</Text>
                </View>
                <Text style={{ color: c.text, fontWeight: "800", fontSize: 15.5 }}>{a.title}</Text>
                <Text style={{ color: c.body, marginTop: 6, lineHeight: 20 }} numberOfLines={open === a.id ? undefined : 2}>{a.body}</Text>
              </Card>
            </FadeIn>
          )) : <Empty icon="newspaper-outline" title="No announcements" />}
        </View>
      )}
    </Screen>
  );
}
