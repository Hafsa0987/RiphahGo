import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Image, ImageSourcePropType, Pressable, ScrollView, Text, View } from "react-native";

import { FloorMap } from "../../components/FloorMap";
import { FloorSheet } from "../../components/FloorSheet";
import { PhotoGallery } from "../../components/PhotoGallery";
import { Btn, Card, go, Screen, SearchBar, SectionTitle } from "../../components/ui";
import { buildingPhotos, catMeta, MAIN_GATE_PHOTO, RECEPTION_PHOTO } from "../../constants/campus";
import { floorName } from "../../constants/floorPlans";
import { useApi } from "../../hooks/useApi";
import { api, qs } from "../../services/api";
import type { Building, BuildingDetail, RoomInfo } from "../../services/types";
import { R, useTheme } from "../../theme";
import { indoorDirections, isMainBuilding, parseRoomCode } from "../../utils/directions";

type Step = { text: string; photo?: ImageSourcePropType };

export default function CampusMap() {
  const { c } = useTheme();
  const { building: buildingParam, room: roomParam } = useLocalSearchParams<{ building?: string; room?: string }>();
  const { data: buildings } = useApi(() => api.get<Building[]>("/buildings"));

  const [q, setQ] = useState("");
  const [roomResults, setRoomResults] = useState<RoomInfo[]>([]);
  const [room, setRoom] = useState<RoomInfo | null>(null);
  const [sheetFloor, setSheetFloor] = useState<number | null>(null);
  const [focus, setFocus] = useState<Building | null>(null);
  const [wings, setWings] = useState<{ A?: BuildingDetail; B?: BuildingDetail }>({});

  const wingA = buildings?.find((b) => b.code === "A-BLOCK");
  const wingB = buildings?.find((b) => b.code === "B-BLOCK");
  const place = room ? parseRoomCode(room.code) : null;
  const indoor = room && place ? indoorDirections(room) : null;

  // Opened from another screen: ?room=A-210 or ?building=3
  useEffect(() => {
    if (!roomParam) return;
    api.get<RoomInfo>(`/rooms/${encodeURIComponent(roomParam)}`).then(setRoom).catch(() => setRoom(null));
  }, [roomParam]);
  useEffect(() => {
    if (!buildingParam || !buildings) return;
    const b = buildings.find((x) => x.id === Number(buildingParam));
    if (!b) return;
    if (isMainBuilding(b.code)) setSheetFloor(1); else setFocus(b);
  }, [buildingParam, buildings]);

  // Rooms of Wing A and Wing B are loaded when a floor is opened (or a room is chosen)
  useEffect(() => {
    if ((sheetFloor === null && !room) || !wingA || !wingB || wings.A) return;
    Promise.all([api.get<BuildingDetail>(`/buildings/${wingA.id}`), api.get<BuildingDetail>(`/buildings/${wingB.id}`)])
      .then(([A, B]) => setWings({ A, B })).catch(() => {});
  }, [sheetFloor, room, wingA?.id, wingB?.id, wings.A]);

  // Search rooms by code / name
  useEffect(() => {
    if (q.trim().length < 2) { setRoomResults([]); return; }
    const t = setTimeout(() => { api.get<RoomInfo[]>(`/rooms${qs({ q: q.trim() })}`).then(setRoomResults).catch(() => setRoomResults([])); }, 250);
    return () => clearTimeout(t);
  }, [q]);

  const hits = (buildings ?? []).filter((b) => q.trim() && b.name.toLowerCase().includes(q.trim().toLowerCase()));
  const others = (buildings ?? []).filter((b) => !isMainBuilding(b.code));

  const pickRoom = (r: RoomInfo) => { setRoom(r); setQ(""); };
  const openBuilding = (b: Building) => { setQ(""); if (isMainBuilding(b.code)) setSheetFloor(1); else go(`/building/${b.id}`); };
  const pickWingRoom = (w: "A" | "B", r: { code: string; name: string | null; kind: string }) => {
    const bd = wings[w]; if (!bd || sheetFloor === null) return;
    setRoom({ code: r.code, name: r.name, floor_label: floorName(sheetFloor), floor_no: sheetFloor, kind: r.kind, building_id: bd.id, building_name: bd.name, schedule: [] });
  };

  const steps: Step[] = indoor ? [
    { text: "Start at the Main Gate", photo: MAIN_GATE_PHOTO },
    { text: "Walk straight to the main entrance and enter the central lobby (reception, stairs and lift).", photo: RECEPTION_PHOTO },
    ...indoor.steps.slice(1).map((text) => ({ text })),
  ] : [];

  return (
    <Screen title="Campus Map" tabScreen>
      <SearchBar value={q} onChangeText={setQ} placeholder="Search rooms (A-210), labs, buildings..." />
      {q.trim() ? (
        <Card style={{ padding: 4, marginBottom: 10 }}>
          {hits.slice(0, 4).map((b) => (
            <Pressable key={b.id} onPress={() => openBuilding(b)} style={{ flexDirection: "row", alignItems: "center", padding: 10 }}>
              <Ionicons name={catMeta(b.category).icon as any} size={18} color={catMeta(b.category).color} />
              <Text style={{ color: c.text, fontWeight: "700", marginLeft: 10 }}>{b.name}</Text>
            </Pressable>
          ))}
          {roomResults.slice(0, 5).map((r) => (
            <Pressable key={r.code} onPress={() => pickRoom(r)} style={{ flexDirection: "row", alignItems: "center", padding: 10 }}>
              <Ionicons name="enter-outline" size={18} color={c.primary} />
              <Text style={{ color: c.text, fontWeight: "700", marginLeft: 10 }}>{r.code}{r.name ? ` · ${r.name}` : ""}</Text>
              <Text style={{ color: c.muted, marginLeft: 8, fontSize: 12 }}>{r.building_name}</Text>
            </Pressable>
          ))}
          {!hits.length && !roomResults.length ? <Text style={{ color: c.muted, padding: 12 }}>No matches</Text> : null}
        </Card>
      ) : null}

      {/* a place chosen from another screen (for example "Get Directions" on a building) */}
      {focus ? (
        <Card style={{ marginBottom: 14, padding: 0, overflow: "hidden" }}>
          <PhotoGallery photos={buildingPhotos(focus.code)} height={170} radius={0} />
          <View style={{ padding: 14 }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Text style={{ color: c.text, fontWeight: "800", fontSize: 18, flex: 1 }}>{focus.name}</Text>
              <Pressable onPress={() => setFocus(null)} hitSlop={10}><Ionicons name="close-circle" size={24} color={c.muted} /></Pressable>
            </View>
            {focus.tagline ? <Text style={{ color: c.muted, marginTop: 4 }}>{focus.tagline}</Text> : null}
            {focus.opening_hours ? <Text style={{ color: c.body, marginTop: 4 }}>Open: {focus.opening_hours}</Text> : null}
            <Text style={{ color: c.body, marginTop: 8, lineHeight: 19 }}>Enter through the Main Gate and follow the campus walkway. Detailed walking routes will be added with the official campus site plan.</Text>
          </View>
        </Card>
      ) : null}

      {/* directions to the chosen room */}
      {room ? (
        <Card style={{ marginBottom: 14, borderLeftWidth: 5, borderLeftColor: c.accent }}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontWeight: "800", fontSize: 18 }}>{room.code}{room.name ? ` · ${room.name}` : ""}</Text>
              <Text style={{ color: c.muted, marginTop: 2 }}>{place ? `${floorName(place.floor)} · Wing ${place.wing}` : `${room.floor_label} · ${room.building_name}`}</Text>
            </View>
            <Pressable onPress={() => setRoom(null)} hitSlop={10}><Ionicons name="close-circle" size={24} color={c.muted} /></Pressable>
          </View>
          {indoor ? (
            <View style={{ marginTop: 12, backgroundColor: c.surfaceAlt, borderRadius: R.md, padding: 12 }}>
              {steps.map((st, i) => (
                <View key={i} style={{ flexDirection: "row", alignItems: "center", marginBottom: i === steps.length - 1 ? 0 : 8 }}>
                  <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: c.primary, alignItems: "center", justifyContent: "center" }}><Text style={{ color: "#fff", fontSize: 11, fontWeight: "800" }}>{i + 1}</Text></View>
                  <Text style={{ color: c.body, marginLeft: 10, flex: 1, lineHeight: 19 }}>{st.text}</Text>
                  {st.photo ? <Image source={st.photo} style={{ width: 46, height: 46, borderRadius: 10, marginLeft: 8 }} /> : null}
                </View>
              ))}
            </View>
          ) : (
            <Btn title="Open building details" variant="outline" icon="business-outline" onPress={() => go(`/building/${room.building_id}`)} style={{ marginTop: 12 }} />
          )}
          {place && place.floor <= 2 ? <Btn title={`Show on the ${floorName(place.floor)} map`} icon="map-outline" onPress={() => setSheetFloor(place.floor)} style={{ marginTop: 12 }} small /> : null}
        </Card>
      ) : null}

      {/* the floor map */}
      <SectionTitle title="Floor Map" />
      <Text style={{ color: c.muted, marginTop: -6, marginBottom: 12, lineHeight: 19 }}>Tap a floor to see its picture, plan and rooms.</Text>
      <FloorMap onOpen={setSheetFloor} highlight={place && place.floor <= 2 ? place.floor : null} />

      {/* other places */}
      {others.length ? (
        <>
          <SectionTitle title="Other Places on Campus" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16 }}>
            {others.map((b) => (
              <Pressable key={b.id} onPress={() => openBuilding(b)} style={{ width: 150, marginRight: 12, backgroundColor: c.surface, borderRadius: R.md, borderWidth: 1, borderColor: c.border, overflow: "hidden" }}>
                <Image source={buildingPhotos(b.code)[0]} style={{ width: "100%", height: 92 }} resizeMode="cover" />
                <View style={{ padding: 10 }}>
                  <Text style={{ color: c.text, fontWeight: "800", fontSize: 13.5 }} numberOfLines={1}>{b.name}</Text>
                  <Text style={{ color: c.muted, fontSize: 11.5, marginTop: 2 }} numberOfLines={1}>{catMeta(b.category).label}</Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
          <Text style={{ color: c.muted, fontSize: 12, marginTop: 12, lineHeight: 17 }}>Walking routes between buildings will be added with the official campus site plan.</Text>
        </>
      ) : null}

      <FloorSheet floorNo={sheetFloor} onClose={() => setSheetFloor(null)} onChangeFloor={setSheetFloor} wings={wings} room={room} onPickRoom={pickWingRoom} />
    </Screen>
  );
}
