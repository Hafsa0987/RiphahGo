import { Ionicons } from "@expo/vector-icons";
import { Alert, Pressable, Text, View } from "react-native";

import type { ClassChange } from "../services/types";
import { R, useTheme } from "../theme";
import { Card } from "./ui";

const parse = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const niceDate = (s: string) => parse(s).toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" });

/** Upcoming classes that were moved to another day or time (students see them, the teacher can cancel them). */
export function ClassChanges({ changes, canCancel, onCancel }: { changes: ClassChange[]; canCancel: boolean; onCancel: (id: number) => void }) {
  const { c } = useTheme();
  if (!changes.length) return null;
  const confirmCancel = (ch: ClassChange) =>
    Alert.alert("Cancel this change?", `"${ch.course_name}" goes back to its normal time and the students are told.`, [
      { text: "Keep", style: "cancel" },
      { text: "Cancel change", style: "destructive", onPress: () => onCancel(ch.id) },
    ]);
  return (
    <View style={{ marginBottom: 14 }}>
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
        <Ionicons name="swap-horizontal" size={18} color={c.warning} />
        <Text style={{ color: c.text, fontWeight: "800", fontSize: 16, marginLeft: 8 }}>Class changes</Text>
      </View>
      {changes.map((ch) => (
        <Card key={ch.id} style={{ marginBottom: 8, borderLeftWidth: 5, borderLeftColor: c.warning }}>
          <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontWeight: "800", fontSize: 15.5 }}>{ch.course_name}</Text>
              {canCancel && ch.program_short ? <Text style={{ color: c.muted, fontSize: 12, marginTop: 1 }}>{ch.program_short} · Semester {ch.semester}</Text> : null}
              <Text style={{ color: c.muted, marginTop: 6, textDecorationLine: "line-through" }}>{niceDate(ch.original_date)} · {ch.original_start}-{ch.original_end} · {ch.original_room}</Text>
              <View style={{ flexDirection: "row", alignItems: "center", marginTop: 3 }}>
                <Ionicons name="arrow-forward-circle" size={16} color={c.success} />
                <Text style={{ color: c.success, fontWeight: "800", marginLeft: 6, flex: 1 }}>{niceDate(ch.new_date)} · {ch.new_start}-{ch.new_end} · {ch.new_room}</Text>
              </View>
              {ch.reason ? <Text style={{ color: c.body, marginTop: 6, fontSize: 13 }}>{ch.faculty_name}: {ch.reason}</Text> : null}
            </View>
            {canCancel ? (
              <Pressable onPress={() => confirmCancel(ch)} hitSlop={8} style={{ backgroundColor: c.dangerSoft ?? c.surfaceAlt, borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 6, marginLeft: 8 }}>
                <Text style={{ color: c.danger, fontWeight: "800", fontSize: 12 }}>Cancel</Text>
              </Pressable>
            ) : null}
          </View>
        </Card>
      ))}
    </View>
  );
}
