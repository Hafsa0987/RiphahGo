import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Image, Linking, Text, View } from "react-native";

import { LOST_ICON, LOST_LABEL, useStatusTone } from "../../components/cards";
import { Badge, Btn, Card, ErrorState, FadeIn, go, InfoRow, Loading, Screen } from "../../components/ui";
import { useApi } from "../../hooks/useApi";
import { lostItemPhoto } from "../../constants/campus";
import { api, imgUrl } from "../../services/api";
import type { LostItem } from "../../services/types";
import { R, useTheme } from "../../theme";
import { fmtDate, fmtTimeOf } from "../../utils/time";

export default function ItemDetails() {
  const { c } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: it, loading, error, reload } = useApi(() => api.get<LostItem>(`/lost-found/${id}`), [id]);
  const [busy, setBusy] = useState(false);
  const tone = useStatusTone();

  const contact = async () => {
    if (!it) return;
    setBusy(true);
    try {
      if (it.contact_pref === "phone" && it.phone) { await Linking.openURL(`tel:${it.phone}`); return; }
      const r = await api.post<{ id: number }>("/chat/start", { item_id: it.id });
      const preset = it.kind === "found" ? "Hi, I think this is mine. Can you share more details or photos?" : "Hi, I think I found your item. Can you describe it so we can confirm?";
      go(`/chat/${r.id}?preset=${encodeURIComponent(preset)}`);
    } catch (e: any) { Alert.alert("Error", e.message); } finally { setBusy(false); }
  };
  const setStatus = async (status: string) => {
    try { await api.patch(`/lost-found/${id}/status`, { status }); reload(); } catch (e: any) { Alert.alert("Error", e.message); }
  };
  const remove = () => Alert.alert("Delete this report?", "It will be removed for everyone.", [
    { text: "Cancel", style: "cancel" },
    { text: "Delete", style: "destructive", onPress: async () => { try { await api.del(`/lost-found/${id}`); router.back(); } catch (e: any) { Alert.alert("Error", e.message); } } },
  ]);

  const [label, t] = it ? tone[it.status] : ["", "info" as const];
  const active = it && (it.status === "open" || it.status === "claimed");

  return (
    <Screen title="Item Details" back>
      {error && !it ? <ErrorState message={error} onRetry={reload} /> : loading || !it ? <Loading /> : (
        <FadeIn>
          {it.image_url || lostItemPhoto(it.title) ? (
            <Image source={it.image_url ? { uri: imgUrl(it.image_url)! } : lostItemPhoto(it.title)!} style={{ width: "100%", height: 230, borderRadius: R.lg }} resizeMode="cover" />
          ) : (
            <View style={{ height: 150, borderRadius: R.lg, backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name={LOST_ICON[it.category]} size={64} color={c.primary} />
            </View>
          )}
          <View style={{ flexDirection: "row", alignItems: "center", marginTop: 14 }}>
            <Text style={{ flex: 1, color: c.text, fontSize: 22, fontWeight: "800" }}>{it.title}</Text>
            <Badge text={label} tone={t} />
          </View>
          <View style={{ flexDirection: "row", marginTop: 6 }}>
            <Badge text={it.kind === "lost" ? "LOST" : "FOUND"} tone={it.kind === "lost" ? "danger" : "success"} />
            <View style={{ width: 8 }} />
            <Badge text={LOST_LABEL[it.category]} tone="muted" />
          </View>

          {it.status === "pending" ? (
            <Card style={{ marginTop: 14, backgroundColor: c.warningSoft, flexDirection: "row", alignItems: "center" }}>
              <Ionicons name="hourglass-outline" size={20} color={c.warning} />
              <Text style={{ color: c.body, flex: 1, marginLeft: 10, lineHeight: 19 }}>Waiting for admin approval. Only you can see this report until it is approved.</Text>
            </Card>
          ) : it.status === "rejected" ? (
            <Card style={{ marginTop: 14, backgroundColor: c.dangerSoft }}><Text style={{ color: c.body, lineHeight: 19 }}>This report was not approved. You can delete it and submit a new one with more details.</Text></Card>
          ) : null}

          <Card style={{ marginTop: 14 }}>
            <InfoRow icon="location-outline" label="Location" value={it.location_text ?? it.building_name} onPress={it.building_id ? () => go(`/(tabs)/map?building=${it.building_id}`) : undefined} />
            <InfoRow icon="calendar-outline" label="Date & Time" value={`${fmtDate(it.occurred_at)} · ${fmtTimeOf(it.occurred_at)}`} />
            <InfoRow icon="person-outline" label="Posted by" value={it.is_mine ? "You" : it.poster_name} />
            <InfoRow icon={it.contact_pref === "phone" ? "call-outline" : "chatbubble-outline"} label="Contact" value={it.contact_pref === "phone" ? "Phone call" : "In-app chat"} />
          </Card>

          {it.description ? <><Text style={{ color: c.text, fontWeight: "800", fontSize: 16, marginTop: 16 }}>Description</Text><Text style={{ color: c.body, lineHeight: 22, marginTop: 6 }}>{it.description}</Text></> : null}

          <View style={{ marginTop: 20 }}>
            {!it.is_mine && active ? (
              <Btn title={it.kind === "found" ? "This is mine" : "I found this"} icon={it.contact_pref === "phone" ? "call" : "chatbubble-ellipses"} onPress={contact} loading={busy} />
            ) : null}
            {it.is_mine ? (
              <>
                {active && (it.conversation_count ?? 0) > 0 ? <Btn title={`View messages (${it.conversation_count})`} icon="chatbubbles-outline" variant="soft" onPress={() => go("/chat")} style={{ marginBottom: 10 }} /> : null}
                {it.status === "open" ? <Btn title="Mark as Returned" icon="checkmark-done" onPress={() => setStatus("returned")} style={{ marginBottom: 10 }} /> : null}
                {it.status === "open" ? <Btn title="Mark as Claimed" variant="outline" onPress={() => setStatus("claimed")} style={{ marginBottom: 10 }} /> : null}
                {it.status === "claimed" || it.status === "returned" ? <Btn title="Re-open report" variant="outline" onPress={() => setStatus("open")} style={{ marginBottom: 10 }} /> : null}
                <Btn title="Delete report" variant="ghost" icon="trash-outline" onPress={remove} />
              </>
            ) : null}
          </View>
        </FadeIn>
      )}
    </Screen>
  );
}
