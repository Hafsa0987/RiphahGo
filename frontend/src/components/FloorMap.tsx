import { Ionicons } from "@expo/vector-icons";
import { Image, Pressable, Text, View } from "react-native";

import { FLOOR_AREAS, FLOOR_MAP_ASPECT, FLOOR_MAP_IMAGE } from "../constants/floorPlans";
import { R, useTheme } from "../theme";

/** The three-level floor map. Every floor is a tappable area; `highlight` marks the floor of the selected room. */
export function FloorMap({ onOpen, highlight }: { onOpen: (floorNo: number) => void; highlight?: number | null }) {
  const { c } = useTheme();
  return (
    <View style={{ borderRadius: R.lg, overflow: "hidden", borderWidth: 1, borderColor: c.border, backgroundColor: "#fff", shadowColor: "#0B2A7A", shadowOpacity: 0.12, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 4 }}>
      <View style={{ width: "100%", aspectRatio: FLOOR_MAP_ASPECT }}>
        <Image source={FLOOR_MAP_IMAGE} style={{ position: "absolute", width: "100%", height: "100%" }} resizeMode="stretch" />
        {FLOOR_AREAS.map((a) => {
          const on = highlight === a.no;
          return (
            <Pressable key={a.key} onPress={() => onOpen(a.no)} accessibilityRole="button" accessibilityLabel={`Open ${a.label}`}
              style={({ pressed }) => ({
                position: "absolute", left: "0.6%", right: "0.6%", top: `${a.top * 100}%`, height: `${a.height * 100}%`, borderRadius: 18,
                borderWidth: on || pressed ? 3 : 0, borderColor: on ? "#F5B700" : "#1272EA",
                backgroundColor: pressed ? "#1272EA26" : on ? "#F5B70018" : "transparent",
              } as any)}>
              <View style={{ position: "absolute", right: "3%", top: "2.4%", flexDirection: "row", alignItems: "center", backgroundColor: "#F5B700", borderRadius: 10, paddingLeft: 8, paddingRight: 4, paddingVertical: 2 }}>
                <Text style={{ color: "#0B2A7A", fontWeight: "800", fontSize: 10 }}>Open</Text>
                <Ionicons name="chevron-forward" size={11} color="#0B2A7A" />
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
