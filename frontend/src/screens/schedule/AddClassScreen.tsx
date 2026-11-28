import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";

import { Btn, Chip, Field, Loading, Screen, SelectField, TimeField } from "../../components/ui";
import { api } from "../../services/api";
import type { Day, UserClass } from "../../services/types";
import { useTheme } from "../../theme";
import { DAYS, REMINDER_LABEL, toMin } from "../../utils/time";

const COLORS = ["#6B7280", "#0E9F6E", "#1272EA", "#F59E0B", "#7C3AED", "#E11D48"];
const REMINDERS = [0, 5, 10, 15, 30, 60];

export default function AddClass() {
  const { c } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const editing = !!id;
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [instructor, setInstructor] = useState("");
  const [room, setRoom] = useState("");
  const [days, setDays] = useState<Day[]>(["Mon"]);
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("10:30");
  const [color, setColor] = useState(COLORS[2]);
  const [reminder, setReminder] = useState(30);

  useEffect(() => {
    if (!id) return;
    api.get<UserClass>(`/classes/${id}`).then((k) => {
      setName(k.course_name); setCode(k.course_code ?? ""); setInstructor(k.instructor ?? ""); setRoom(k.room ?? "");
      setDays(k.days); setStart(k.start_time); setEnd(k.end_time); setColor(k.color); setReminder(k.reminder_minutes);
    }).catch((e) => Alert.alert("Error", e.message)).finally(() => setLoading(false));
  }, [id]);

  const toggleDay = (d: Day) => setDays((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d]));

  const save = async () => {
    setErr("");
    if (!name.trim()) return setErr("Please enter the course name.");
    if (!days.length) return setErr("Select at least one day.");
    if (toMin(end) <= toMin(start)) return setErr("End time must be after the start time.");
    setSaving(true);
    try {
      const body = { course_name: name.trim(), course_code: code.trim(), instructor: instructor.trim(), room: room.trim(), days, start_time: start, end_time: end, color, reminder_minutes: reminder };
      if (editing) await api.put(`/classes/${id}`, body); else await api.post("/classes", body);
      router.back();
    } catch (e: any) { setErr(e.message); } finally { setSaving(false); }
  };

  const remove = () => Alert.alert("Delete class?", "This cannot be undone.", [
    { text: "Cancel", style: "cancel" },
    { text: "Delete", style: "destructive", onPress: async () => { try { await api.del(`/classes/${id}`); router.back(); } catch (e: any) { setErr(e.message); } } },
  ]);

  return (
    <Screen title={editing ? "Edit Class" : "Add Class"} back footer={<Btn title="Save" onPress={save} loading={saving} />}>
      {loading ? <Loading /> : (
        <>
          <Text style={{ color: c.muted, marginBottom: 14, lineHeight: 19 }}>Your official timetable is already loaded. Use this for extra classes, makeup sessions or study groups.</Text>
          <Field label="Course Name" value={name} onChangeText={setName} placeholder="e.g. Data Structures" />
          <Field label="Course Code" value={code} onChangeText={setCode} placeholder="e.g. CS-204" autoCapitalize="characters" />
          <Field label="Instructor" value={instructor} onChangeText={setInstructor} placeholder="e.g. Dr. Hira Jaffar" />
          <Field label="Room" value={room} onChangeText={setRoom} placeholder="e.g. A-210" autoCapitalize="characters" />

          <Text style={{ color: c.body, fontWeight: "700", marginBottom: 8 }}>Day(s)</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 10 }}>
            {DAYS.map((d) => <Chip key={d} label={d} active={days.includes(d)} onPress={() => toggleDay(d)} />)}
          </View>

          <View style={{ flexDirection: "row" }}>
            <TimeField label="Start Time" value={start} onChange={setStart} />
            <View style={{ width: 12 }} />
            <TimeField label="End Time" value={end} onChange={setEnd} />
          </View>

          <Text style={{ color: c.body, fontWeight: "700", marginBottom: 10 }}>Color Tag</Text>
          <View style={{ flexDirection: "row", marginBottom: 18 }}>
            {COLORS.map((col) => (
              <Pressable key={col} onPress={() => setColor(col)} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: col, marginRight: 12, alignItems: "center", justifyContent: "center", borderWidth: color === col ? 3 : 0, borderColor: c.text }} />
            ))}
          </View>

          <SelectField label="Reminder" icon="notifications-outline" value={reminder} options={REMINDERS.map((m) => ({ value: m, label: REMINDER_LABEL(m) }))} onChange={setReminder} />
          {err ? <Text style={{ color: c.danger, marginBottom: 10 }}>{err}</Text> : null}
          {editing ? <Btn title="Delete class" variant="ghost" icon="trash-outline" onPress={remove} /> : null}
        </>
      )}
    </Screen>
  );
}
