import { useMemo, useRef, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";

import { Avatar, Badge, Card, Chip, ChipRow, Empty, ErrorState, FadeIn, go, Loading, Screen, SearchBar } from "../../components/ui";
import { useApi } from "../../hooks/useApi";
import { api } from "../../services/api";
import type { Faculty, Program } from "../../services/types";
import { colorFor, useTheme } from "../../theme";

const ROW_H = 92; // fixed row height lets the A-Z bar jump straight to a letter

export default function FacultyDirectory() {
  const { c } = useTheme();
  const list = useApi(() => api.get<Faculty[]>("/faculty"));
  const progs = useApi(() => api.get<Program[]>("/programs"));
  const [q, setQ] = useState("");
  const [prog, setProg] = useState<number | "all">("all");
  const ref = useRef<FlatList<Faculty>>(null);

  const data = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (list.data ?? []).filter((f) =>
      (prog === "all" || f.program_id === prog) && (!s || f.name.toLowerCase().includes(s) || (f.research_interests ?? "").toLowerCase().includes(s)));
  }, [list.data, q, prog]);

  const letters = useMemo(() => {
    const m = new Map<string, number>();
    data.forEach((f, i) => { const l = f.name.replace(/^Dr\.\s*/, "")[0].toUpperCase(); if (!m.has(l)) m.set(l, i); });
    return [...m.entries()];
  }, [data]);

  return (
    <Screen title="Faculty Directory" back scroll={false}>
      <View style={{ paddingHorizontal: 16 }}>
        <SearchBar value={q} onChangeText={setQ} placeholder="Search faculty or subject..." />
        <ChipRow>
          <Chip label="All" active={prog === "all"} onPress={() => setProg("all")} />
          {(progs.data ?? []).map((p) => <Chip key={p.id} label={p.short_code} active={prog === p.id} onPress={() => setProg(p.id)} />)}
        </ChipRow>
      </View>
      {list.error && !list.data ? <ErrorState message={list.error} onRetry={list.reload} /> : list.loading ? <Loading /> : (
        <View style={{ flex: 1 }}>
          <FlatList
            ref={ref}
            data={data}
            keyExtractor={(f) => String(f.id)}
            getItemLayout={(_, i) => ({ length: ROW_H, offset: ROW_H * i, index: i })}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 30, paddingRight: 36 }}
            ListEmptyComponent={<Empty icon="people-outline" title="No faculty found" text="Try another name or department." />}
            renderItem={({ item, index }) => (
              <FadeIn delay={Math.min(index, 8) * 30}>
                <Card onPress={() => go(`/faculty/${item.id}`)} style={{ height: ROW_H - 10, marginBottom: 10, flexDirection: "row", alignItems: "center" }}>
                  <Avatar name={item.name} size={52} color={colorFor(item.name)} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={{ color: c.text, fontWeight: "800", fontSize: 15 }} numberOfLines={1}>{item.name}</Text>
                    <Text style={{ color: c.muted, fontSize: 12.5, marginTop: 2 }} numberOfLines={1}>{item.designation}</Text>
                    {item.program_short ? <View style={{ marginTop: 5 }}><Badge text={item.program_name ?? item.program_short} tone="info" /></View> : null}
                  </View>
                </Card>
              </FadeIn>
            )}
          />
          {!q && letters.length > 1 ? (
            <View style={{ position: "absolute", right: 4, top: 0, bottom: 0, justifyContent: "center", alignItems: "center", width: 24 }}>
              {letters.map(([l, i]) => (
                <Pressable key={l} hitSlop={{ left: 10, right: 6 }} onPress={() => ref.current?.scrollToIndex({ index: i, animated: true })}>
                  <Text style={{ color: c.primary, fontSize: 11, fontWeight: "800", paddingVertical: 1.5 }}>{l}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
      )}
    </Screen>
  );
}
