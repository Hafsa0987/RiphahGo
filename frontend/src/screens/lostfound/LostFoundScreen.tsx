import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Image, Pressable, Text, View } from "react-native";

import { LOST_ICON, LOST_LABEL, useStatusTone } from "../../components/cards";
import { Badge, Btn, Card, Chip, ChipRow, Empty, ErrorState, FadeIn, go, IconBubble, Loading, Screen, SearchBar, Segmented } from "../../components/ui";
import { lostItemPhoto } from "../../constants/campus";
import { useApi } from "../../hooks/useApi";
import { api, imgUrl } from "../../services/api";
import type { LostCategory, LostItem } from "../../services/types";
import { useTheme } from "../../theme";
import { timeAgo } from "../../utils/time";

export default function LostFound() {
  const { c } = useTheme();
  const { mine } = useLocalSearchParams<{ mine?: string }>();
  const isMine = mine === "1";
  const { data, loading, error, reload, refresh, refreshing } = useApi(() => api.get<LostItem[]>(`/lost-found${isMine ? "?mine=1" : ""}`), [isMine]);
  const chats = useApi(() => api.get<{ unread: number }[]>("/chat"));
  const [kind, setKind] = useState<"lost" | "found">("lost");
  const [cat, setCat] = useState<LostCategory | "all">("all");
  const [q, setQ] = useState("");
  const tone = useStatusTone();

  const list = useMemo(() => (data ?? []).filter((i) =>
    (isMine || i.kind === kind) && (cat === "all" || i.category === cat) &&
    (!q.trim() || (i.title + " " + i.description + " " + (i.location_text ?? "")).toLowerCase().includes(q.trim().toLowerCase()))), [data, kind, cat, q, isMine]);
  const unread = (chats.data ?? []).reduce((a, x) => a + x.unread, 0);

  return (
    <Screen
      title={isMine ? "My Reports" : "Lost & Found"} back onRefresh={refresh} refreshing={refreshing}
      right={!isMine ? (
        <Pressable onPress={() => go("/chat")} hitSlop={8}>
          <Ionicons name="chatbubbles-outline" size={24} color={c.text} />
          {unread > 0 ? <View style={{ position: "absolute", top: -4, right: -6, backgroundColor: c.danger, borderRadius: 8, minWidth: 16, height: 16, alignItems: "center", justifyContent: "center" }}><Text style={{ color: "#fff", fontSize: 10, fontWeight: "800" }}>{unread}</Text></View> : null}
        </Pressable>
      ) : undefined}
      footer={<Btn title="Report Item" icon="add-circle-outline" onPress={() => go("/lost-found/report")} />}
    >
      {!isMine ? <><Segmented value={kind} onChange={setKind} options={[{ value: "lost", label: "Lost Items" }, { value: "found", label: "Found Items" }]} /><View style={{ height: 12 }} /></> : null}
      <SearchBar value={q} onChangeText={setQ} placeholder="Search items..." />
      <ChipRow>
        <Chip label="All" active={cat === "all"} onPress={() => setCat("all")} />
        {(Object.keys(LOST_LABEL) as LostCategory[]).map((k) => <Chip key={k} label={LOST_LABEL[k]} icon={LOST_ICON[k]} active={cat === k} onPress={() => setCat(k)} />)}
      </ChipRow>

      {error && !data ? <ErrorState message={error} onRetry={reload} /> : loading ? <Loading /> : list.length ? (
        <View style={{ marginTop: 8 }}>
          {list.map((i, idx) => {
            const [label, t] = tone[i.status];
            return (
              <FadeIn key={i.id} delay={Math.min(idx, 8) * 40}>
                <Card onPress={() => go(`/lost-found/${i.id}`)} style={{ flexDirection: "row", alignItems: "center", marginBottom: 10 }}>
                  {i.image_url ? <Image source={{ uri: imgUrl(i.image_url)! }} style={{ width: 64, height: 64, borderRadius: 14 }} /> : lostItemPhoto(i.title) ? <Image source={lostItemPhoto(i.title)!} style={{ width: 64, height: 64, borderRadius: 14 }} /> : <IconBubble icon={LOST_ICON[i.category]} color={c.primary} size={64} />}
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={{ color: c.text, fontWeight: "800", fontSize: 15.5 }} numberOfLines={1}>{i.title}</Text>
                    <Text style={{ color: c.muted, fontSize: 12.5, marginTop: 2 }}>{LOST_LABEL[i.category]}{isMine ? ` · ${i.kind === "lost" ? "Lost" : "Found"}` : ""}</Text>
                    <Text style={{ color: c.muted, fontSize: 12.5 }} numberOfLines={1}>📍 {i.location_text ?? i.building_name ?? "Unknown"} · {timeAgo(i.occurred_at)}</Text>
                  </View>
                  <Badge text={label} tone={t} />
                </Card>
              </FadeIn>
            );
          })}
        </View>
      ) : <Empty icon="search-outline" title={isMine ? "You haven't reported anything" : `No ${kind} items`} text="Tap Report Item to add one." />}
    </Screen>
  );
}
