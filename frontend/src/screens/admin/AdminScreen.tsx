import { Redirect } from "expo-router";
import { useState } from "react";
import { Alert, Image, Pressable, ScrollView, Text, View } from "react-native";

import { LOST_ICON } from "../../components/cards";
import { Btn, Card, Chip, DateField, Empty, ErrorState, Field, go, IconBubble, Loading, Screen, SectionTitle, Sheet, TimeField } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { useApi } from "../../hooks/useApi";
import { api, imgUrl } from "../../services/api";
import type { AdminStats, LostItem } from "../../services/types";
import { useTheme } from "../../theme";
import { CATEGORY_ART, EVENT_ART } from "../../constants/eventArt";
import { pickImageBase64 } from "../../utils/image";
import { timeAgo, toSqlDate } from "../../utils/time";

const CATS = [["seminar", "Seminar"], ["sports", "Sports"], ["society", "Society"], ["career", "Career Fair"]] as const;
const THEME = ["#1D5FE0", "#6D4AFF", "#0E9F6E", "#F59E0B", "#E11D48", "#0EA5E9"];

export default function Admin() {
  const { c } = useTheme();
  const { user } = useAuth();
  const stats = useApi(() => api.get<AdminStats>("/admin/stats"));
  const pending = useApi(() => api.get<LostItem[]>("/admin/reports/pending"));
  const [sheet, setSheet] = useState<"event" | "news" | null>(null);

  // event form
  const [title, setTitle] = useState(""); const [venue, setVenue] = useState(""); const [desc, setDesc] = useState("");
  const [cat, setCat] = useState<string>("society"); const [color, setColor] = useState(THEME[0]); const [org, setOrg] = useState("");
  const [date, setDate] = useState(toSqlDate(new Date())); const [from, setFrom] = useState("10:00"); const [to, setTo] = useState("12:00");
  const [pin, setPin] = useState(false);
  const [art, setArt] = useState<string | null>(null); // null = follow the category
  const [photo, setPhoto] = useState<{ uri: string; dataUri: string } | null>(null);
  const bannerKey = art ?? CATEGORY_ART[cat as keyof typeof CATEGORY_ART];
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");

  if (user && user.role !== "admin") return <Redirect href={"/(tabs)/more" as any} />;

  const reset = () => { setArt(null); setPhoto(null); setTitle(""); setVenue(""); setDesc(""); setOrg(""); setErr(""); setPin(false); };
  const submit = async () => {
    setErr("");
    if (!title.trim()) return setErr("Title is required.");
    setBusy(true);
    try {
      if (sheet === "event") {
        if (!venue.trim()) { setBusy(false); return setErr("Venue is required."); }
        if (to <= from) { setBusy(false); return setErr("End time must be after start time."); }
        await api.post("/events", { title, venue, description: desc, category: cat, theme_color: color, organizer: org, ...(photo ? { image_base64: photo.dataUri } : { image_url: `asset:${bannerKey}` }), start_at: `${date} ${from}:00`, end_at: `${date} ${to}:00` });
      } else {
        if (!desc.trim()) { setBusy(false); return setErr("Write the announcement text."); }
        await api.post("/announcements", { title, body: desc, pinned: pin, category: "General" });
      }
      setSheet(null); reset(); stats.reload();
      Alert.alert("Published", "All students with notifications on have been notified.");
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  };

  const verify = async (it: LostItem, approve: boolean) => {
    try { await api.patch(`/lost-found/${it.id}/verify`, { approve }); pending.reload(); stats.reload(); } catch (e: any) { Alert.alert("Error", e.message); }
  };

  const tile = (label: string, v: number | undefined, color: string) => (
    <Card style={{ flex: 1, alignItems: "center", paddingVertical: 16, marginHorizontal: 4 }}>
      <Text style={{ color, fontSize: 26, fontWeight: "800" }}>{v ?? "-"}</Text>
      <Text style={{ color: c.muted, fontSize: 11.5, fontWeight: "700", textAlign: "center" }}>{label}</Text>
    </Card>
  );

  return (
    <Screen title="Admin Panel" back onRefresh={() => { stats.refresh(); pending.refresh(); }} refreshing={stats.refreshing}>
      {stats.error && !stats.data ? <ErrorState message={stats.error} onRetry={stats.reload} /> : (
        <>
          <View style={{ flexDirection: "row", marginHorizontal: -4 }}>
            {tile("Total Events", stats.data?.total_events, c.primary)}
            {tile("Pending Reports", stats.data?.pending_reports, c.warning)}
            {tile("Active Users", stats.data?.active_users, c.success)}
          </View>
          <View style={{ flexDirection: "row", marginTop: 14 }}>
            <Btn title="Post Event" icon="calendar" onPress={() => setSheet("event")} style={{ flex: 1 }} />
            <Btn title="Post Announcement" icon="megaphone" variant="outline" onPress={() => setSheet("news")} style={{ flex: 1, marginLeft: 8 }} />
          </View>

          <SectionTitle title="Verify Lost & Found Reports" />
          {pending.loading ? <Loading /> : pending.data?.length ? pending.data.map((it) => (
            <Card key={it.id} style={{ marginBottom: 10 }}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                {it.image_url ? <Image source={{ uri: imgUrl(it.image_url)! }} style={{ width: 52, height: 52, borderRadius: 12 }} /> : <IconBubble icon={LOST_ICON[it.category]} color={c.primary} size={52} />}
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={{ color: c.text, fontWeight: "800" }} numberOfLines={1}>{it.title}</Text>
                  <Text style={{ color: c.muted, fontSize: 12.5 }}>{it.kind === "lost" ? "Lost" : "Found"} · {it.poster_name} · {timeAgo(it.created_at)}</Text>
                  <Text style={{ color: c.muted, fontSize: 12.5 }} numberOfLines={1}>📍 {it.location_text ?? "-"}</Text>
                </View>
              </View>
              <View style={{ flexDirection: "row", marginTop: 10 }}>
                <Btn title="Approve" small onPress={() => verify(it, true)} style={{ flex: 1, backgroundColor: c.success, borderColor: c.success }} />
                <Btn title="Reject" small variant="outline" onPress={() => verify(it, false)} style={{ flex: 1, marginLeft: 8, borderColor: c.danger }} />
                <Btn title="View" small variant="soft" onPress={() => go(`/lost-found/${it.id}`)} style={{ marginLeft: 8 }} />
              </View>
            </Card>
          )) : <Empty icon="checkmark-done-circle-outline" title="Nothing to verify" text="New reports will appear here." />}
        </>
      )}

      <Sheet visible={sheet !== null} onClose={() => setSheet(null)} title={sheet === "event" ? "Post Event" : "Post Announcement"}>
        <Field label="Title" value={title} onChangeText={setTitle} placeholder={sheet === "event" ? "e.g. Poster Day 2026" : "e.g. Library timings changed"} />
        {sheet === "event" ? (
          <>
            <Field label="Venue" value={venue} onChangeText={setVenue} placeholder="e.g. Main Auditorium" />
            <Field label="Organizer (optional)" value={org} onChangeText={setOrg} />
            <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 6 }}>{CATS.map(([k, l]) => <Chip key={k} label={l} active={cat === k} onPress={() => setCat(k)} />)}</View>
            <Text style={{ color: c.body, fontWeight: "700", marginBottom: 6 }}>Banner picture</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              <Pressable onPress={async () => { try { const p = await pickImageBase64(); if (p) setPhoto(p); } catch (e: any) { Alert.alert("Photo", e.message); } }}
                style={{ width: 92, height: 60, borderRadius: 12, borderWidth: 2, borderStyle: "dashed", borderColor: photo ? c.primary : c.border, marginRight: 8, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                {photo ? <Image source={{ uri: photo.uri }} style={{ width: "100%", height: "100%" }} /> : <Text style={{ color: c.primary, fontWeight: "800", fontSize: 12 }}>+ Upload</Text>}
              </Pressable>
              {Object.entries(EVENT_ART).map(([k, v]) => (
                <Pressable key={k} onPress={() => { setArt(k); setPhoto(null); }} style={{ marginRight: 8 }}>
                  <Image source={v.source} style={{ width: 92, height: 60, borderRadius: 12, borderWidth: 3, borderColor: !photo && bannerKey === k ? c.primary : "transparent" }} />
                  <Text style={{ color: c.muted, fontSize: 10.5, textAlign: "center", marginTop: 2 }}>{v.label}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <DateField label="Date" value={date} onChange={setDate} past={0} />
            <View style={{ flexDirection: "row" }}><TimeField label="From" value={from} onChange={setFrom} /><View style={{ width: 12 }} /><TimeField label="To" value={to} onChange={setTo} /></View>
            <View style={{ flexDirection: "row", marginBottom: 12 }}>{THEME.map((t) => <View key={t} style={{ marginRight: 10 }}><Chip label={t === color ? "✓" : " "} active color={t} onPress={() => setColor(t)} /></View>)}</View>
          </>
        ) : <Chip label={pin ? "📌 Pinned to top" : "Pin to top"} active={pin} onPress={() => setPin(!pin)} />}
        <Field label={sheet === "event" ? "Description" : "Announcement"} value={desc} onChangeText={setDesc} multiline placeholder="Write the details..." />
        {err ? <Text style={{ color: c.danger, marginBottom: 8 }}>{err}</Text> : null}
        <Btn title="Publish" onPress={submit} loading={busy} />
      </Sheet>
    </Screen>
  );
}
