import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { ClassRow } from "../../components/cards";
import { ClassChanges } from "../../components/ClassChanges";
import ClassSheet from "../../components/ClassSheet";
import { Badge, Btn, Empty, ErrorState, FadeIn, go, Loading, Screen, Segmented } from "../../components/ui";
import { useApi } from "../../hooks/useApi";
import { useSchedule } from "../../hooks/useSchedule";
import { api } from "../../services/api";
import type { ClassChange, ClassEntry } from "../../services/types";
import { R, useTheme } from "../../theme";
import { DAYS, dayKey, FULL_DAY, fmtRange, forDay, freeSlots, monthName, nowMin, sameDay, toMin, weekDates } from "../../utils/time";

export default function Schedule() {
  const { c } = useTheme();
  const { view: viewParam } = useLocalSearchParams<{ view?: string }>();
  const { entries, loading, error, reload, refresh, refreshing, hasProgram, isFaculty, faculty } = useSchedule();
  const changes = useApi(() => api.get<ClassChange[]>("/schedule/changes"));
  const [selected, setSelected] = useState(new Date());
  const [view, setView] = useState<"day" | "week">(viewParam === "week" ? "week" : "day");
  const [sheet, setSheet] = useState<ClassEntry | null>(null);

  const week = useMemo(() => weekDates(selected), [selected]);
  const today = new Date();
  const key = dayKey(selected);
  const list = forDay(entries, key);
  const gaps = freeSlots(list);
  const isToday = sameDay(selected, today);
  const shiftWeek = (n: number) => setSelected(new Date(selected.getFullYear(), selected.getMonth(), selected.getDate() + 7 * n));

  return (
    <Screen
      title={isFaculty ? "My Teaching Schedule" : "Class Schedule"}
      tabScreen
      onRefresh={() => { refresh(); changes.refresh(); }}
      refreshing={refreshing}
      fab={{ icon: "add", onPress: () => go("/add-class") }}
      right={<Pressable onPress={() => setSelected(new Date())} hitSlop={8}><Text style={{ color: c.primary, fontWeight: "800" }}>Today</Text></Pressable>}
    >
      {isFaculty && faculty ? <Btn title="Reschedule a class" icon="swap-horizontal" onPress={() => go("/reschedule")} style={{ marginBottom: 14 }} /> : null}
      <ClassChanges changes={changes.data ?? []} canCancel={isFaculty} onCancel={async (id) => { try { await api.del(`/reschedule/${id}`); changes.reload(); } catch (e: any) { /* the list refreshes on the next pull */ } }} />
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 12 }}>
        <Pressable onPress={() => shiftWeek(-1)} hitSlop={10}><Ionicons name="chevron-back" size={22} color={c.text} /></Pressable>
        <Text style={{ flex: 1, textAlign: "center", color: c.text, fontSize: 17, fontWeight: "800" }}>{monthName(selected)} {selected.getFullYear()}</Text>
        <Pressable onPress={() => shiftWeek(1)} hitSlop={10}><Ionicons name="chevron-forward" size={22} color={c.text} /></Pressable>
      </View>

      {/* week strip */}
      <View style={{ flexDirection: "row", marginBottom: 14 }}>
        {week.map((d, i) => {
          const sel = sameDay(d, selected);
          const has = forDay(entries, DAYS[i]).length > 0;
          return (
            <Pressable key={i} onPress={() => { setSelected(d); setView("day"); }} style={{ flex: 1, alignItems: "center" }}>
              <Text style={{ color: c.muted, fontSize: 12, fontWeight: "700", marginBottom: 6 }}>{DAYS[i]}</Text>
              <View style={{ width: 40, height: 46, borderRadius: R.md, alignItems: "center", justifyContent: "center", backgroundColor: sel ? c.primary : sameDay(d, today) ? c.primarySoft : "transparent" }}>
                <Text style={{ color: sel ? "#fff" : c.text, fontWeight: "800", fontSize: 16 }}>{d.getDate()}</Text>
                <View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 3, backgroundColor: has ? (sel ? "#fff" : c.primary) : "transparent" }} />
              </View>
            </Pressable>
          );
        })}
      </View>

      {isFaculty && faculty ? (
        <Text style={{ color: c.muted, marginBottom: 12, lineHeight: 19 }}>Classes for <Text style={{ color: c.text, fontWeight: "800" }}>{faculty.name}</Text> · {faculty.designation}</Text>
      ) : null}
      <Segmented value={view} onChange={setView} options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }]} />
      <View style={{ height: 16 }} />

      {error && !entries.length ? <ErrorState message={error} onRetry={reload} /> : loading ? <Loading /> : isFaculty && !faculty && !entries.length ? (
        <Empty icon="person-outline" title="We could not find your name" text="Your name must match the faculty list. Open More > Edit Profile and type your name the way it appears in the Faculty directory, then pull down to refresh." />
      ) : !hasProgram && !entries.length ? (
        <Empty icon="school-outline" title="Choose your program" text="Open More > Edit Profile and select your program and semester to load your timetable." />
      ) : view === "day" ? (
        list.length ? (
          <View>
            <Text style={{ color: c.muted, marginBottom: 10, fontWeight: "600" }}>{FULL_DAY[key]} · {list.length} class{list.length > 1 ? "es" : ""}</Text>
            {list.map((e, i) => {
              const gap = gaps.find((g) => g.after === e.id);
              const now = isToday && toMin(e.start_time) <= nowMin() && nowMin() < toMin(e.end_time);
              return (
                <FadeIn key={e.id} delay={i * 50}>
                  {now ? <View style={{ marginBottom: 6 }}><Badge text="HAPPENING NOW" tone="success" /></View> : null}
                  <ClassRow showProgram={isFaculty} entry={e} onPress={() => setSheet(e)} />
                  {gap ? (
                    <View style={{ backgroundColor: c.primarySoft, borderRadius: R.md, padding: 10, alignItems: "center", marginBottom: 10, borderWidth: 1, borderStyle: "dashed", borderColor: c.primary }}>
                      <Text style={{ color: c.primary, fontWeight: "800" }}>Free Slot</Text>
                      <Text style={{ color: c.muted, fontSize: 12 }}>{fmtRange(gap.start, gap.end)}</Text>
                    </View>
                  ) : null}
                </FadeIn>
              );
            })}
          </View>
        ) : (
          <Empty icon="sunny-outline" title={`No classes on ${FULL_DAY[key] ?? "this day"}`} text={key === "Sun" ? "Enjoy your Sunday!" : "Tap + to add an extra class or study session."} />
        )
      ) : (
        <View>
          {DAYS.map((d) => {
            const l = forDay(entries, d);
            if (!l.length) return null;
            return (
              <View key={d} style={{ marginBottom: 6 }}>
                <Text style={{ color: c.text, fontWeight: "800", fontSize: 16, marginBottom: 8 }}>{FULL_DAY[d]} <Text style={{ color: c.muted, fontSize: 13, fontWeight: "600" }}>· {l.length}</Text></Text>
                {l.map((e) => <ClassRow showProgram={isFaculty} key={e.id} entry={e} onPress={() => setSheet(e)} />)}
              </View>
            );
          })}
        </View>
      )}
      <ClassSheet entry={sheet} onClose={() => setSheet(null)} onChanged={reload} />
    </Screen>
  );
}
