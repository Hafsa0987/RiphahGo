import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, ImageBackground, Linking, Pressable, Share, Text, View } from "react-native";

import { EVENT_LABEL } from "../../components/cards";
import { Badge, Btn, Card, ErrorState, FadeIn, InfoRow, Loading, Screen } from "../../components/ui";
import { eventImage } from "../../constants/eventArt";
import { useApi } from "../../hooks/useApi";
import { api } from "../../services/api";
import type { EventItem } from "../../services/types";
import { R, useTheme } from "../../theme";
import { fmtDate, fmtTimeOf, parseDT } from "../../utils/time";

const gcal = (d: Date) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}T${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}00`;

export default function EventDetails() {
  const { c } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: e, setData, loading, error, reload } = useApi(() => api.get<EventItem>(`/events/${id}`), [id]);
  const [busy, setBusy] = useState(false);

  const interest = async () => {
    if (!e) return;
    setBusy(true);
    try {
      const r = await api.post<{ interested: boolean; interested_count: number }>(`/events/${e.id}/interest`);
      setData({ ...e, is_interested: r.interested, interested_count: r.interested_count });
    } catch (err: any) { Alert.alert("Error", err.message); } finally { setBusy(false); }
  };
  const bookmark = async () => {
    if (!e) return;
    try { const r = await api.post<{ bookmarked: boolean }>("/bookmarks/toggle", { ref_type: "event", ref_id: e.id }); setData({ ...e, is_bookmarked: r.bookmarked }); } catch (err: any) { Alert.alert("Error", err.message); }
  };
  const calendar = () => {
    if (!e) return;
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.title)}&dates=${gcal(parseDT(e.start_at))}/${gcal(parseDT(e.end_at))}&location=${encodeURIComponent(e.venue)}&details=${encodeURIComponent(e.description ?? "")}`;
    Linking.openURL(url).catch(() => Alert.alert("Could not open the calendar"));
  };
  const share = () => e && Share.share({ message: `${e.title}\n${fmtDate(e.start_at)} · ${fmtTimeOf(e.start_at)}\n${e.venue}\n\nShared from RiphahGo` });

  const s = e ? parseDT(e.start_at) : null, en = e ? parseDT(e.end_at) : null;
  const sameDayEvent = s && en && s.toDateString() === en.toDateString();

  return (
    <Screen title="Event Details" back right={e ? <Pressable onPress={bookmark} hitSlop={8}><Ionicons name={e.is_bookmarked ? "bookmark" : "bookmark-outline"} size={24} color={c.primary} /></Pressable> : undefined}>
      {error && !e ? <ErrorState message={error} onRetry={reload} /> : loading || !e ? <Loading /> : (
        <FadeIn>
          <View style={{ height: 210, borderRadius: R.lg, overflow: "hidden" }}>
            <ImageBackground source={eventImage(e)} style={{ flex: 1 }} resizeMode="cover">
              <LinearGradient colors={["#00000010", "#00000030", "#000000D0"]} style={{ flex: 1, padding: 18, justifyContent: "flex-end" }}>
                <Badge text={EVENT_LABEL[e.category]} tone="muted" />
                <Text style={{ color: "#fff", fontSize: 26, fontWeight: "800", marginTop: 8 }}>{e.title}</Text>
              </LinearGradient>
            </ImageBackground>
          </View>

          <Card style={{ marginTop: 14 }}>
            {e.organizer ? <InfoRow icon="business-outline" label="Organizer" value={e.organizer} /> : null}
            <InfoRow icon="calendar-outline" label="Date" value={sameDayEvent ? fmtDate(e.start_at) : `${fmtDate(e.start_at)} - ${fmtDate(e.end_at)}`} />
            <InfoRow icon="time-outline" label="Time" value={`${fmtTimeOf(e.start_at)} - ${fmtTimeOf(e.end_at)}`} />
            <InfoRow icon="location-outline" label="Venue" value={e.venue} />
          </Card>

          <Text style={{ color: c.body, lineHeight: 22, marginTop: 16 }}>{e.description}</Text>
          <Text style={{ color: c.muted, marginTop: 12, fontWeight: "600" }}>⭐ {e.interested_count} student{e.interested_count === 1 ? " is" : "s are"} interested</Text>

          <View style={{ marginTop: 18 }}>
            <Btn title={e.is_interested ? "Interested ✓" : "Register / Interested"} icon={e.is_interested ? "star" : "star-outline"} onPress={interest} loading={busy} />
            <View style={{ flexDirection: "row", marginTop: 10 }}>
              <Btn title="Add to Calendar" icon="calendar-outline" variant="outline" onPress={calendar} style={{ flex: 1 }} />
              <Btn title="Share" icon="share-social-outline" variant="outline" onPress={share} style={{ flex: 1, marginLeft: 8 }} />
            </View>
          </View>
        </FadeIn>
      )}
    </Screen>
  );
}
