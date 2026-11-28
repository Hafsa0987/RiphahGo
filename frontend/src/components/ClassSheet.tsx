import { Alert, Text, View } from "react-native";

import { useAuth } from "../context/AuthContext";
import type { ClassEntry } from "../services/types";
import { api } from "../services/api";
import { useTheme } from "../theme";
import { FULL_DAY, fmtRange } from "../utils/time";
import { classColor } from "./cards";
import { Btn, go, InfoRow, Sheet } from "./ui";

/** Bottom sheet with the full details of a class + quick actions. */
export default function ClassSheet({ entry, onClose, onChanged }: { entry: ClassEntry | null; onClose: () => void; onChanged: () => void }) {
  const { c } = useTheme();
  const { user } = useAuth();
  if (!entry) return null;
  const col = classColor(entry);
  const remove = () =>
    Alert.alert("Delete class?", `"${entry.course_name}" will be removed from all its days.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => { try { await api.del(`/classes/${entry.class_id}`); onClose(); onChanged(); } catch (e: any) { Alert.alert("Error", e.message); } } },
    ]);
  return (
    <Sheet visible onClose={onClose}>
      <View style={{ borderLeftWidth: 5, borderLeftColor: col, paddingLeft: 12, marginBottom: 8 }}>
        <Text style={{ color: c.text, fontSize: 19, fontWeight: "800" }}>{entry.course_name}</Text>
        <Text style={{ color: c.muted, marginTop: 2 }}>{FULL_DAY[entry.day]} · {fmtRange(entry.start_time, entry.end_time)}</Text>
      </View>
      <InfoRow icon="location-outline" label="Room" value={[entry.room, entry.floor, entry.building_name].filter(Boolean).join(" · ") || "Not set"} />
      {entry.instructor ? <InfoRow icon="person-outline" label="Instructor" value={entry.instructor} onPress={entry.faculty_id ? () => { onClose(); go(`/faculty/${entry.faculty_id}`); } : undefined} /> : null}
      <View style={{ flexDirection: "row", marginTop: 10 }}>
        {entry.room ? <Btn title="Navigate" icon="navigate" onPress={() => { onClose(); go(`/(tabs)/map?room=${encodeURIComponent(entry.room)}`); }} style={{ flex: 1 }} /> : null}
        {entry.source === "custom" ? (
          <>
            <Btn title="Edit" variant="outline" icon="create-outline" onPress={() => { onClose(); go(`/add-class?id=${entry.class_id}`); }} style={{ flex: 1, marginLeft: 8 }} />
            <Btn title="" variant="danger" icon="trash-outline" onPress={remove} style={{ width: 52, marginLeft: 8, paddingHorizontal: 0 }} />
          </>
        ) : null}
      </View>
      {user?.role === "faculty" && entry.source === "timetable" && entry.faculty_id ? (
        <Btn title="Reschedule this class" variant="outline" icon="swap-horizontal" onPress={() => { onClose(); go(`/reschedule?entry=${entry.id}`); }} style={{ marginTop: 8 }} />
      ) : null}
    </Sheet>
  );
}
