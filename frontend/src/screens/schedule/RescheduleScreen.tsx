import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";

import { classColor } from "../../components/cards";
import { niceDate } from "../../components/ClassChanges";
import { Btn, Card, Chip, ChipRow, Empty, ErrorState, Field, Loading, Screen, SectionTitle } from "../../components/ui";
import { useSchedule } from "../../hooks/useSchedule";
import { api } from "../../services/api";
import { R, useTheme } from "../../theme";
import { FULL_DAY, fmtRange } from "../../utils/time";

type Room = { code: string; name: string | null; original: boolean };
type Slot = { start: string; end: string; rooms: Room[] };
type SlotDay = { date: string; day: string; slots: Slot[] };
type SlotsResponse = { original_date: string; duration_min: number; students: number; days: SlotDay[] };

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const JS_DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
/** The next two dates (from tomorrow) on which this weekly class is held. */
const nextDates = (day: string) => {
  const out: string[] = []; const d = new Date(); d.setDate(d.getDate() + 1);
  for (let i = 0; i < 21 && out.length < 2; i++) { if (JS_DAY[d.getDay()] === day) out.push(ymd(d)); d.setDate(d.getDate() + 1); }
  return out;
};

export default function RescheduleScreen() {
  const { c } = useTheme();
  const { entry: entryParam } = useLocalSearchParams<{ entry?: string }>();
  const sched = useSchedule();
  const [entryId, setEntryId] = useState<string | null>(entryParam ?? null);
  const [origDate, setOrigDate] = useState<string | null>(null);
  const [data, setData] = useState<SlotsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [start, setStart] = useState<string | null>(null);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const classes = sched.entries.filter((e) => e.source === "timetable" && e.faculty_id);
  const entry = classes.find((e) => e.id === entryId) ?? null;
  const slotDay = data?.days.find((d) => d.date === date) ?? null;
  const slot = slotDay?.slots.find((s) => s.start === start) ?? null;

  // a class was chosen: start with its next date
  useEffect(() => { setOrigDate(entry ? nextDates(entry.day)[0] ?? null : null); }, [entry?.id]);

  // look for free slots (teacher + all students + a room)
  const search = () => {
    if (!entry || !origDate) return;
    setLoading(true); setError(null); setDate(null); setStart(null); setRoomCode(null);
    api.get<SlotsResponse>(`/reschedule/slots?entry_id=${Number(entry.id.slice(1))}&days=14&original_date=${origDate}`)
      .then(setData).catch((e: any) => setError(e.message ?? "Could not load free slots")).finally(() => setLoading(false));
  };
  useEffect(search, [entry?.id, origDate]);

  const submit = async () => {
    if (!entry || !origDate || !date || !slot || !roomCode) return;
    setBusy(true);
    try {
      const r = await api.post<{ notified: number }>("/reschedule", { entry_id: Number(entry.id.slice(1)), original_date: origDate, new_date: date, start: slot.start, room_code: roomCode, reason: reason.trim() || undefined });
      Alert.alert("Class rescheduled", `${r.notified} student${r.notified === 1 ? "" : "s"} will be notified.`, [{ text: "OK", onPress: () => router.back() }]);
    } catch (e: any) {
      Alert.alert("Could not reschedule", e.message ?? "Please try again.");
      search();
    } finally { setBusy(false); }
  };

  const ready = !!(slot && roomCode);
  const wrap = { flexDirection: "row" as const, flexWrap: "wrap" as const };

  return (
    <Screen title="Reschedule a class" back
      footer={entry ? (
        <View style={{ padding: 16 }}>
          <Btn title={busy ? "Saving..." : "Reschedule & notify students"} icon="notifications-outline" onPress={submit} disabled={!ready || busy} />
        </View>
      ) : undefined}>
      {sched.loading ? <Loading /> : !sched.isFaculty ? (
        <Empty icon="lock-closed-outline" title="Faculty only" text="Only faculty accounts can reschedule classes." />
      ) : !sched.faculty ? (
        <Empty icon="person-outline" title="We could not find your name" text="Your name must match the faculty list. Check it in Edit Profile." />
      ) : !entry ? (
        <>
          <Text style={{ color: c.muted, lineHeight: 20, marginBottom: 12 }}>Choose the class you want to move. The app then shows only the times when you, all the students of that class and a room are free.</Text>
          {classes.length ? classes.map((e) => (
            <Card key={e.id} onPress={() => setEntryId(e.id)} style={{ marginBottom: 10, borderLeftWidth: 5, borderLeftColor: classColor(e) }}>
              <Text style={{ color: c.text, fontWeight: "800", fontSize: 16 }}>{e.course_name}</Text>
              <Text style={{ color: c.muted, marginTop: 3 }}>{FULL_DAY[e.day]} · {fmtRange(e.start_time, e.end_time)} · {e.room}</Text>
              {e.program_short ? <Text style={{ color: c.muted, marginTop: 2, fontSize: 12.5 }}>{e.program_short} · Semester {e.semester}</Text> : null}
            </Card>
          )) : <Empty icon="calendar-outline" title="No classes found" text="You have no classes in the timetable yet." />}
        </>
      ) : (
        <>
          <Card style={{ borderLeftWidth: 5, borderLeftColor: classColor(entry) }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.text, fontWeight: "800", fontSize: 17 }}>{entry.course_name}</Text>
                <Text style={{ color: c.muted, marginTop: 3 }}>{FULL_DAY[entry.day]} · {fmtRange(entry.start_time, entry.end_time)} · {entry.room}</Text>
                <Text style={{ color: c.muted, marginTop: 2, fontSize: 12.5 }}>{entry.program_short} · Semester {entry.semester}{data ? ` · ${data.students} student${data.students === 1 ? "" : "s"} registered` : ""}</Text>
              </View>
              <Pressable onPress={() => { setEntryId(null); setData(null); }} hitSlop={8}><Text style={{ color: c.primary, fontWeight: "800" }}>Change</Text></Pressable>
            </View>
          </Card>

          <SectionTitle title="1. Which class do you want to move?" />
          <ChipRow>
            {nextDates(entry.day).map((d) => <Chip key={d} label={niceDate(d)} active={origDate === d} onPress={() => setOrigDate(d)} />)}
          </ChipRow>

          <SectionTitle title="2. Pick a new day" />
          {loading ? <Loading /> : error ? <ErrorState message={error} onRetry={search} /> : data && !data.days.length ? (
            <Empty icon="calendar-clear-outline" title="No common free slot" text="In the next 2 weeks there is no time when you, all the students of this class and a room are free." />
          ) : data ? (
            <>
              <Text style={{ color: c.muted, fontSize: 12.5, marginBottom: 8 }}>Only days when you and every student are free are shown.</Text>
              <ChipRow>
                {data.days.map((d) => <Chip key={d.date} label={`${niceDate(d.date)} · ${d.slots.length}`} active={date === d.date} onPress={() => { setDate(d.date); setStart(null); setRoomCode(null); }} />)}
              </ChipRow>
            </>
          ) : null}

          {slotDay ? (
            <>
              <SectionTitle title="3. Pick a time" />
              <View style={wrap}>
                {slotDay.slots.map((s) => (
                  <Pressable key={s.start} onPress={() => { setStart(s.start); setRoomCode(s.rooms[0]?.code ?? null); }}
                    style={{ backgroundColor: start === s.start ? c.primary : c.primarySoft, borderRadius: R.md, paddingHorizontal: 14, paddingVertical: 9, marginRight: 8, marginBottom: 8 }}>
                    <Text style={{ color: start === s.start ? "#fff" : c.text, fontWeight: "800" }}>{s.start} - {s.end}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          ) : null}

          {slot ? (
            <>
              <SectionTitle title="4. Room" />
              <View style={wrap}>
                {slot.rooms.map((r) => (
                  <Pressable key={r.code} onPress={() => setRoomCode(r.code)}
                    style={{ backgroundColor: roomCode === r.code ? c.primary : c.surfaceAlt, borderRadius: R.md, paddingHorizontal: 14, paddingVertical: 8, marginRight: 8, marginBottom: 8 }}>
                    <Text style={{ color: roomCode === r.code ? "#fff" : c.text, fontWeight: "800" }}>{r.code}</Text>
                    <Text style={{ color: roomCode === r.code ? "#ffffffCC" : c.muted, fontSize: 11 }}>{r.original ? "Same room" : r.name ?? "Free"}</Text>
                  </Pressable>
                ))}
              </View>

              <SectionTitle title="5. Reason (optional)" />
              <Field value={reason} onChangeText={setReason} placeholder="For example: I have a conference on the normal day" maxLength={150} />

              <Card style={{ marginTop: 6, backgroundColor: c.primarySoft, borderColor: c.primarySoft }}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <Ionicons name="notifications" size={18} color={c.primary} />
                  <Text style={{ color: c.text, fontWeight: "800", marginLeft: 8 }}>Students will be notified</Text>
                </View>
                <Text style={{ color: c.body, marginTop: 6, lineHeight: 20 }}>
                  {niceDate(origDate!)} {entry.start_time} → {niceDate(date!)} {slot.start}-{slot.end}, room {roomCode}
                </Text>
              </Card>
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}
