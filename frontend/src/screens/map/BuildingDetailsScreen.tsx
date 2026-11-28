import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { PhotoGallery } from "../../components/PhotoGallery";
import { Badge, Btn, Card, ErrorState, FadeIn, go, IconBubble, Loading, Screen, SectionTitle } from "../../components/ui";
import { buildingPhotos, catMeta } from "../../constants/campus";
import { useApi } from "../../hooks/useApi";
import { api, imgUrl } from "../../services/api";
import type { BuildingDetail } from "../../services/types";
import { R, useTheme } from "../../theme";

export default function BuildingScreen() {
  const { c } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: b, loading, error, reload } = useApi(() => api.get<BuildingDetail>(`/buildings/${id}`), [id]);
  const [open, setOpen] = useState<string | null>(null);

  return (
    <Screen title={b?.name ?? "Building"} back footer={b ? <Btn title="Get Directions" icon="navigate" onPress={() => go(`/(tabs)/map?building=${b.id}`)} /> : undefined}>
      {error && !b ? <ErrorState message={error} onRetry={reload} /> : loading || !b ? <Loading /> : (
        <FadeIn>
          <PhotoGallery photos={[...(imgUrl(b.image_url) ? [{ uri: imgUrl(b.image_url)! }] : []), ...buildingPhotos(b.code)]} height={210} radius={R.lg}>
            <LinearGradient pointerEvents="none" colors={["transparent", "#05143C"]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 110, padding: 14, justifyContent: "flex-end" }}>
              <Text style={{ color: "#fff", fontSize: 22, fontWeight: "800" }}>{b.name}</Text>
              {b.tagline ? <Text style={{ color: "#ffffffCC", marginTop: 2 }}>{b.tagline}</Text> : null}
            </LinearGradient>
          </PhotoGallery>

          <Card style={{ marginTop: 14, flexDirection: "row", alignItems: "center" }}>
            <IconBubble icon="time-outline" color={c.primary} />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={{ color: c.muted, fontSize: 12, fontWeight: "600" }}>Opening Hours</Text>
              <Text style={{ color: c.text, fontWeight: "800" }}>{b.opening_hours ?? "Not available"}</Text>
            </View>
            <Badge text={catMeta(b.category).label} tone="info" />
          </Card>

          {b.floors.length ? (
            <>
              <SectionTitle title="Floors" />
              {b.floors.map((f) => {
                const isOpen = open === f.floor_label;
                return (
                  <Card key={f.floor_label} style={{ marginBottom: 8, padding: 0 }}>
                    <Pressable onPress={() => setOpen(isOpen ? null : f.floor_label)} style={{ flexDirection: "row", alignItems: "center", padding: 14 }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: c.text, fontWeight: "800", fontSize: 15 }}>{f.floor_label}</Text>
                        <Text style={{ color: c.muted, fontSize: 12.5, marginTop: 2 }}>{f.rooms.length} room{f.rooms.length > 1 ? "s" : ""}</Text>
                      </View>
                      <Ionicons name={isOpen ? "chevron-up" : "chevron-down"} size={20} color={c.muted} />
                    </Pressable>
                    {isOpen ? (
                      <View style={{ flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 12, paddingBottom: 10 }}>
                        {f.rooms.map((r) => (
                          <Pressable key={r.code} onPress={() => go(`/(tabs)/map?room=${encodeURIComponent(r.code)}`)}
                            style={{ backgroundColor: r.kind === "lab" ? c.warningSoft : c.primarySoft, borderRadius: R.md, paddingHorizontal: 12, paddingVertical: 8, marginRight: 8, marginBottom: 8 }}>
                            <Text style={{ color: c.text, fontWeight: "800", fontSize: 13 }}>{r.code}</Text>
                            {r.name ? <Text style={{ color: c.muted, fontSize: 11 }}>{r.name}</Text> : null}
                          </Pressable>
                        ))}
                      </View>
                    ) : null}
                  </Card>
                );
              })}
            </>
          ) : null}

          {b.departments.length ? (
            <>
              <SectionTitle title="Departments Inside" />
              <Card>{b.departments.map((d, i) => (
                <View key={d} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 7, borderTopWidth: i ? 1 : 0, borderTopColor: c.border }}>
                  <Ionicons name="school-outline" size={18} color={c.primary} />
                  <Text style={{ color: c.text, marginLeft: 10, fontWeight: "600" }}>{d}</Text>
                </View>
              ))}</Card>
            </>
          ) : null}

          {b.facilities.length ? (
            <>
              <SectionTitle title="Facilities" />
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4 }}>
                {b.facilities.map((f) => (
                  <View key={f.name} style={{ width: "25%", padding: 4 }}>
                    <View style={{ backgroundColor: c.surface, borderRadius: R.md, borderWidth: 1, borderColor: c.border, alignItems: "center", paddingVertical: 12, paddingHorizontal: 4 }}>
                      <Ionicons name={f.icon as any} size={22} color={c.primary} />
                      <Text style={{ color: c.body, fontSize: 10.5, fontWeight: "700", marginTop: 6, textAlign: "center" }} numberOfLines={2}>{f.name}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </>
          ) : null}
        </FadeIn>
      )}
    </Screen>
  );
}
