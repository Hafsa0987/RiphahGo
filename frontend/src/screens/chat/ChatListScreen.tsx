import { Text, View } from "react-native";

import { Avatar, Badge, Card, Empty, ErrorState, go, Loading, Screen } from "../../components/ui";
import { useApi } from "../../hooks/useApi";
import { api } from "../../services/api";
import type { Conversation } from "../../services/types";
import { useTheme } from "../../theme";
import { timeAgo } from "../../utils/time";

export default function Chats() {
  const { c } = useTheme();
  const { data, loading, error, reload, refresh, refreshing } = useApi(() => api.get<Conversation[]>("/chat"));
  return (
    <Screen title="Messages" back onRefresh={refresh} refreshing={refreshing}>
      {error && !data ? <ErrorState message={error} onRetry={reload} /> : loading ? <Loading /> : data?.length ? data.map((x) => (
        <Card key={x.id} onPress={() => go(`/chat/${x.id}`)} style={{ flexDirection: "row", alignItems: "center", marginBottom: 10 }}>
          <Avatar name={x.other_name} size={48} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={{ color: c.text, fontWeight: "800" }} numberOfLines={1}>{x.other_name}</Text>
            <Text style={{ color: c.primary, fontSize: 12, fontWeight: "700" }} numberOfLines={1}>{x.item_kind === "lost" ? "Lost" : "Found"}: {x.item_title}</Text>
            <Text style={{ color: x.unread ? c.text : c.muted, fontWeight: x.unread ? "700" : "400", marginTop: 2 }} numberOfLines={1}>{x.last_body ?? "Photo / no messages yet"}</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            {x.last_at ? <Text style={{ color: c.muted, fontSize: 11 }}>{timeAgo(x.last_at)}</Text> : null}
            {x.unread ? <View style={{ marginTop: 6 }}><Badge text={String(x.unread)} tone="danger" /></View> : null}
          </View>
        </Card>
      )) : <Empty icon="chatbubbles-outline" title="No conversations yet" text="When you contact someone about a lost or found item, the chat appears here." />}
    </Screen>
  );
}
