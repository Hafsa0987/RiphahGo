import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Image, Modal, Pressable, ScrollView, Text, View } from "react-native";

import { FLOOR_AREAS, floorArea, WING_SIDE } from "../constants/floorPlans";
import type { BuildingDetail, RoomInfo } from "../services/types";
import { R, useTheme } from "../theme";
import { indoorDirections, parseRoomCode } from "../utils/directions";

type Wings = { A?: BuildingDetail; B?: BuildingDetail };

/** Full-screen page for one floor: its picture and name, the floor plan, the rooms and (if a room is chosen) directions. */
export function FloorSheet({ floorNo, onClose, onChangeFloor, wings, room, onPickRoom }: {
  floorNo: number | null; onClose: () => void; onChangeFloor: (no: number) => void;
  wings: Wings; room: RoomInfo | null; onPickRoom: (wing: "A" | "B", r: { code: string; name: string | null; kind: string }) => void;
}) {
  const { c } = useTheme();
  const area = floorNo === null ? null : floorArea(floorNo);
  const place = room ? parseRoomCode(room.code) : null;
  const here = !!place && place.floor === floorNo;
  const indoor = room && here ? indoorDirections(room) : null;
  const roomsOf = (w: "A" | "B") => wings[w]?.floors.find((f) => f.floor_no === floorNo)?.rooms ?? [];

  return (
    <Modal visible={!!area} animationType="slide" onRequestClose={onClose}>
      {area ? (
        <View style={{ flex: 1, backgroundColor: c.bg }}>
          <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
            {/* picture + name */}
            <View style={{ height: 270 }}>
              <Image source={area.photo} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
              <LinearGradient pointerEvents="none" colors={["#05143C99", "transparent", "#05143CEE"]} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, justifyContent: "flex-end", padding: 18 }}>
                <View style={{ alignSelf: "flex-start", backgroundColor: "#F5B700", borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 3, marginBottom: 8 }}>
                  <Text style={{ color: "#0B2A7A", fontSize: 11, fontWeight: "800" }}>MAIN BUILDING · WING A + WING B</Text>
                </View>
                <Text style={{ color: "#fff", fontSize: 30, fontWeight: "800" }}>{area.label}</Text>
              </LinearGradient>
              <Pressable onPress={onClose} hitSlop={10} style={{ position: "absolute", top: 44, right: 16, width: 42, height: 42, borderRadius: 21, backgroundColor: "#00000088", alignItems: "center", justifyContent: "center" }}>
                <Ionicons name="close" size={24} color="#fff" />
              </Pressable>
            </View>

            <View style={{ padding: 16 }}>
              {/* switch floor */}
              <View style={{ flexDirection: "row", backgroundColor: c.surfaceAlt, borderRadius: R.pill, padding: 4 }}>
                {FLOOR_AREAS.slice().reverse().map((a) => {
                  const on = a.no === floorNo;
                  return (
                    <Pressable key={a.key} onPress={() => onChangeFloor(a.no)} style={{ flex: 1, paddingVertical: 9, borderRadius: R.pill, alignItems: "center", backgroundColor: on ? c.primary : "transparent" }}>
                      <Text style={{ color: on ? "#fff" : c.body, fontWeight: "800", fontSize: 13 }}>{a.label.replace(" Floor", "")}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={{ color: c.body, lineHeight: 21, marginTop: 14 }}>{area.blurb}</Text>

              {/* floor plan */}
              <Text style={{ color: c.text, fontWeight: "800", fontSize: 17, marginTop: 20, marginBottom: 10 }}>Floor plan</Text>
              <View style={{ borderRadius: R.md, overflow: "hidden", borderWidth: 1, borderColor: c.border, backgroundColor: "#fff" }}>
                <View style={{ width: "100%", aspectRatio: area.planAspect }}>
                  <Image source={area.plan} style={{ position: "absolute", width: "100%", height: "100%" }} resizeMode="stretch" />
                  {here && place ? (
                    <View pointerEvents="none" style={{ position: "absolute", top: 0, bottom: 0, width: "50%", left: WING_SIDE[place.wing] === "left" ? 0 : "50%", backgroundColor: "#F5B70033", borderWidth: 2, borderColor: "#F5B700", borderStyle: "dashed" }} />
                  ) : null}
                </View>
              </View>
              <Text style={{ color: c.muted, fontSize: 12, marginTop: 8, lineHeight: 17 }}>Wing A is the left arm and Wing B the right arm. They meet at the central lobby, where the stairs and lift are.</Text>

              {/* directions for the chosen room */}
              {room && indoor ? (
                <View style={{ marginTop: 18, backgroundColor: c.primarySoft, borderRadius: R.md, padding: 14 }}>
                  <Text style={{ color: c.text, fontWeight: "800", fontSize: 16 }}>How to reach {room.code}{room.name ? ` · ${room.name}` : ""}</Text>
                  {indoor.steps.map((t, i) => (
                    <View key={i} style={{ flexDirection: "row", marginTop: 8 }}>
                      <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: c.primary, alignItems: "center", justifyContent: "center" }}><Text style={{ color: "#fff", fontSize: 11, fontWeight: "800" }}>{i + 1}</Text></View>
                      <Text style={{ color: c.body, marginLeft: 10, flex: 1, lineHeight: 19 }}>{t}</Text>
                    </View>
                  ))}
                </View>
              ) : null}

              {/* rooms */}
              {(["A", "B"] as const).map((w) => (
                <View key={w} style={{ marginTop: 20 }}>
                  <Text style={{ color: c.text, fontWeight: "800", fontSize: 17 }}>Wing {w} rooms</Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 10 }}>
                    {!wings[w] ? <Text style={{ color: c.muted }}>Loading rooms...</Text> : roomsOf(w).length ? roomsOf(w).map((r) => {
                      const on = room?.code === r.code;
                      return (
                        <Pressable key={r.code} onPress={() => onPickRoom(w, r)} style={{ backgroundColor: on ? c.primary : r.kind === "lab" ? c.warningSoft : c.primarySoft, borderRadius: R.md, paddingHorizontal: 12, paddingVertical: 8, marginRight: 8, marginBottom: 8, maxWidth: "100%" }}>
                          <Text style={{ color: on ? "#fff" : c.text, fontWeight: "800", fontSize: 13 }}>{r.code}</Text>
                          {r.name ? <Text style={{ color: on ? "#ffffffCC" : c.muted, fontSize: 11 }} numberOfLines={1}>{r.name}</Text> : null}
                        </Pressable>
                      );
                    }) : <Text style={{ color: c.muted }}>No rooms listed on this floor.</Text>}
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      ) : null}
    </Modal>
  );
}
