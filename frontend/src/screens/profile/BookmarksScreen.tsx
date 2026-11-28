import { Text, View } from "react-native";

import { Avatar, Badge, Card, Empty, ErrorState, go, Loading, Screen, SectionTitle } from "../../components/ui";
import { useApi } from "../../hooks/useApi";
import { api } from "../../services/api";
import { colorFor, useTheme } from "../../theme";
import { fmtDate } from "../../utils/time";

type BM = { events: { id: number; title: string; venue: string; start_at: string; theme_color: string }[]; faculty: { id: number; name: string; designation: string; program_short: string | null }[] };

export default function Bookmarks() {
  const { c } = useTheme();
  const { data, loading, error, reload, refresh, refreshing } = useApi(() => api.get<BM>("/bookmarks"));
  const empty = data && !data.events.length && !data.faculty.length;
  return (
    <Screen title="My Bookmarks" back onRefresh={refresh} refreshing={refreshing}>
      {error && !data ? <ErrorState message={error} onRetry={reload} /> : loading ? <Loading /> : empty ? (
        <Empty icon="bookmark-outline" title="Nothing saved yet" text="Tap the bookmark on an event or 'Save Contact' on a faculty profile." />
      ) : (
        <>
          {data!.events.length ? <SectionTitle title="Events" /> : null}
          {data!.events.map((e) => (
            <Card key={e.id} onPress={() => go(`/event/${e.id}`)} style={{ marginBottom: 10, flexDirection: "row", alignItems: "center" }}>
              <View style={{ width: 6, height: 44, borderRadius: 3, backgroundColor: e.theme_color, marginRight: 12 }} />
              <View style={{ flex: 1 }}><Text style={{ color: c.text, fontWeight: "800" }}>{e.title}</Text><Text style={{ color: c.muted, fontSize: 12.5 }}>{e.venue} · {fmtDate(e.start_at)}</Text></View>
            </Card>
          ))}
          {data!.faculty.length ? <SectionTitle title="Faculty" /> : null}
          {data!.faculty.map((f) => (
            <Card key={f.id} onPress={() => go(`/faculty/${f.id}`)} style={{ marginBottom: 10, flexDirection: "row", alignItems: "center" }}>
              <Avatar name={f.name} size={44} color={colorFor(f.name)} />
              <View style={{ flex: 1, marginLeft: 12 }}><Text style={{ color: c.text, fontWeight: "800" }}>{f.name}</Text><Text style={{ color: c.muted, fontSize: 12.5 }}>{f.designation}</Text></View>
              {f.program_short ? <Badge text={f.program_short} tone="info" /> : null}
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
