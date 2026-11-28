import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Image, Linking, Pressable, Text, View } from "react-native";

import { classColor } from "../../components/cards";
import { Avatar, Badge, Btn, Card, ErrorState, FadeIn, go, InfoRow, Loading, Screen, SectionTitle } from "../../components/ui";
import { CAMPUS_PHOTO } from "../../constants/campus";
import { useApi } from "../../hooks/useApi";
import { api } from "../../services/api";
import type { FacultyDetail } from "../../services/types";
import { colorFor, R, useTheme } from "../../theme";
import { DAYS, dayKey, FULL_DAY, fmt12, fmtRange, nowMin, toMin } from "../../utils/time";

export default function FacultyProfile() {
  const { c } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: f, setData, loading, error, reload } = useApi(() => api.get<FacultyDetail>(`/faculty/${id}`), [id]);
  const [saving, setSaving] = useState(false);

  const toggleSave = async () => {
    if (!f) return;
    setSaving(true);
    try {
      const r = await api.post<{ bookmarked: boolean }>("/bookmarks/toggle", { ref_type: "faculty", ref_id: f.id });
      setData({ ...f, bookmarked: r.bookmarked });
    } catch (e: any) { Alert.alert("Error", e.message); } finally { setSaving(false); }
  };

  // Is she teaching right now?
  const now = nowMin(), today = dayKey(new Date());
  const current = f?.slots.find((s) => s.day === today && toMin(s.start_time) <= now && now < toMin(s.end_time));
  const nextToday = f?.slots.find((s) => s.day === today && toMin(s.start_time) > now);

  return (
    <Screen title="Faculty Profile" back>
      {error && !f ? <ErrorState message={error} onRetry={reload} /> : loading || !f ? <Loading /> : (
        <FadeIn>
          <View style={{ borderRadius: R.lg, overflow: "hidden" }}>
            <Image source={CAMPUS_PHOTO} style={{ position: "absolute", width: "100%", height: "100%" }} resizeMode="cover" />
            <LinearGradient colors={["#0B3FA8D9", "#05143CF2"]} style={{ alignItems: "center", padding: 22 }}>
              <View style={{ borderWidth: 3, borderColor: "#fff", borderRadius: 50, padding: 2, backgroundColor: "#fff" }}>
                <Avatar name={f.name} size={86} color={colorFor(f.name)} />
              </View>
              <Text style={{ color: "#fff", fontSize: 21, fontWeight: "800", marginTop: 10, textAlign: "center" }}>{f.name}</Text>
              <Text style={{ color: "#ffffffCC", marginTop: 2 }}>{f.designation}</Text>
              {f.program_name ? <Text style={{ color: "#FFD86B", fontWeight: "700", marginTop: 2 }}>{f.program_name}</Text> : null}
              {f.building_id ? (
                <Pressable onPress={() => go(`/(tabs)/map?building=${f.building_id}`)} style={{ flexDirection: "row", alignItems: "center", backgroundColor: "#ffffff26", paddingHorizontal: 14, paddingVertical: 8, borderRadius: R.pill, marginTop: 14 }}>
                  <Ionicons name="location" size={16} color="#fff" />
                  <Text style={{ color: "#fff", fontWeight: "800", marginLeft: 6 }}>Show on Map</Text>
                </Pressable>
              ) : null}
            </LinearGradient>
          </View>

          <View style={{ marginTop: 14 }}>
            {current ? <Badge text={`Teaching now · ${current.room} until ${fmt12(current.end_time)}`} tone="warning" />
              : nextToday ? <Badge text={`Free now · next class ${fmt12(nextToday.start_time)} in ${nextToday.room}`} tone="success" />
              : <Badge text="No more classes today" tone="muted" />}
          </View>

          <Card style={{ marginTop: 12 }}>
            <InfoRow icon="location-outline" label="Office Location" value={f.office_location} onPress={f.building_id ? () => go(`/(tabs)/map?building=${f.building_id}`) : undefined} />
            <InfoRow icon="time-outline" label="Office Hours" value={f.office_hours} />
            <InfoRow icon="mail-outline" label="Email" value={f.email} onPress={f.email ? () => Linking.openURL(`mailto:${f.email}`) : undefined} />
            <InfoRow icon="call-outline" label="Phone" value={f.phone} />
            <InfoRow icon="flask-outline" label="Teaches / Interests" value={f.research_interests} />
            {!f.cabin_verified ? <Text style={{ color: c.muted, fontSize: 11.5, marginTop: 4 }}>Office details are placeholders and will be confirmed soon.</Text> : null}
          </Card>

          {f.courses.length ? (
            <>
              <SectionTitle title="Courses Taught" />
              <Card>
                {f.courses.map((k, i) => (
                  <View key={k.course_name + k.short_code + k.semester} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: c.border }}>
                    <Ionicons name="book-outline" size={17} color={c.primary} />
                    <Text style={{ color: c.text, fontWeight: "600", marginLeft: 10, flex: 1 }}>{k.course_name}</Text>
                    <Badge text={`${k.short_code} · Sem ${k.semester}`} tone="muted" />
                  </View>
                ))}
              </Card>
            </>
          ) : null}

          {f.slots.length ? (
            <>
              <SectionTitle title="Weekly Teaching Schedule" />
              {DAYS.map((d) => {
                const l = f.slots.filter((s) => s.day === d);
                if (!l.length) return null;
                return (
                  <Card key={d} style={{ marginBottom: 8 }}>
                    <Text style={{ color: c.text, fontWeight: "800", marginBottom: 4 }}>{FULL_DAY[d]}</Text>
                    {l.map((s) => (
                      <Pressable key={s.id} onPress={() => go(`/(tabs)/map?room=${encodeURIComponent(s.room)}`)} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 5 }}>
                        <View style={{ width: 4, height: 30, borderRadius: 2, backgroundColor: classColor(s), marginRight: 10 }} />
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: c.text, fontWeight: "700", fontSize: 13 }} numberOfLines={1}>{s.course_name}</Text>
                          <Text style={{ color: c.muted, fontSize: 12 }}>{fmtRange(s.start_time, s.end_time)}</Text>
                        </View>
                        <Badge text={s.room} tone="info" />
                      </Pressable>
                    ))}
                  </Card>
                );
              })}
            </>
          ) : null}

          <View style={{ flexDirection: "row", marginTop: 16 }}>
            <Btn title="Send Email" icon="mail" onPress={() => f.email && Linking.openURL(`mailto:${f.email}`)} style={{ flex: 1 }} />
            <Btn title={f.bookmarked ? "Saved" : "Save Contact"} icon={f.bookmarked ? "bookmark" : "bookmark-outline"} variant="outline" loading={saving} onPress={toggleSave} style={{ flex: 1, marginLeft: 8 }} />
          </View>
        </FadeIn>
      )}
    </Screen>
  );
}
