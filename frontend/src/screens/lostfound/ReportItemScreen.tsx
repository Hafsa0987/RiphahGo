import { router } from "expo-router";
import { useState } from "react";
import { Alert, Image, Pressable, Text, View } from "react-native";

import { LOST_ICON, LOST_LABEL } from "../../components/cards";
import { Btn, Chip, DateField, Field, IconBubble, Screen, Segmented, TimeField } from "../../components/ui";
import { useApi } from "../../hooks/useApi";
import { api } from "../../services/api";
import type { Building, LostCategory, LostKind } from "../../services/types";
import { R, useTheme } from "../../theme";
import { pickImageBase64 } from "../../utils/image";
import { hhmm, toSqlDate } from "../../utils/time";

export default function ReportItem() {
  const { c } = useTheme();
  const buildings = useApi(() => api.get<Building[]>("/buildings"));
  const n = new Date();
  const [kind, setKind] = useState<LostKind>("lost");
  const [photo, setPhoto] = useState<{ uri: string; dataUri: string } | null>(null);
  const [title, setTitle] = useState("");
  const [cat, setCat] = useState<LostCategory>("bag");
  const [desc, setDesc] = useState("");
  const [bid, setBid] = useState<number | null>(null);
  const [place, setPlace] = useState("");
  const [date, setDate] = useState(toSqlDate(n));
  const [time, setTime] = useState(hhmm(Math.min(Math.max(n.getHours(), 7), 21), Math.floor(n.getMinutes() / 5) * 5));
  const [contact, setContact] = useState<"chat" | "phone">("chat");
  const [phone, setPhone] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const pick = async () => { try { const p = await pickImageBase64(); if (p) setPhoto(p); } catch { Alert.alert("Could not open the gallery"); } };

  const submit = async () => {
    setErr("");
    if (!title.trim()) return setErr("Please give the item a title.");
    if (!bid && !place.trim()) return setErr("Please tell us where it was " + (kind === "lost" ? "lost." : "found."));
    if (contact === "phone" && !phone.trim()) return setErr("Please enter a phone number or choose in-app chat.");
    const b = buildings.data?.find((x) => x.id === bid);
    setLoading(true);
    try {
      await api.post("/lost-found", {
        kind, title: title.trim(), category: cat, description: desc.trim(), building_id: bid, location_text: [b?.name, place.trim()].filter(Boolean).join(" - "),
        occurred_at: `${date} ${time}:00`, contact_pref: contact, phone: contact === "phone" ? phone.trim() : undefined, image_base64: photo?.dataUri,
      });
      Alert.alert("Report submitted", "An admin will verify it shortly. You'll get a notification once it is approved.", [{ text: "OK", onPress: () => router.replace("/lost-found?mine=1" as any) }]);
    } catch (e: any) { setErr(e.message); } finally { setLoading(false); }
  };

  return (
    <Screen title="Report Item" back footer={<Btn title="Submit" onPress={submit} loading={loading} />}>
      <Segmented value={kind} onChange={setKind} options={[{ value: "lost", label: "Lost Item" }, { value: "found", label: "Found Item" }]} />
      <View style={{ height: 16 }} />

      <Pressable onPress={pick} style={{ height: 130, borderRadius: R.lg, borderWidth: 1.5, borderStyle: "dashed", borderColor: c.primary, backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center", overflow: "hidden", marginBottom: 16 }}>
        {photo ? <Image source={{ uri: photo.uri }} style={{ width: "100%", height: "100%" }} resizeMode="cover" /> : (
          <>
            <IconBubble icon="cloud-upload-outline" color={c.primary} size={46} />
            <Text style={{ color: c.primary, fontWeight: "800", marginTop: 8 }}>Tap to upload photo</Text>
            <Text style={{ color: c.muted, fontSize: 12 }}>JPG, PNG</Text>
          </>
        )}
      </Pressable>

      <Field label="Item Title" value={title} onChangeText={setTitle} placeholder="e.g. Blue Backpack" />
      <Text style={{ color: c.body, fontWeight: "700", marginBottom: 8 }}>Category</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 10 }}>
        {(Object.keys(LOST_LABEL) as LostCategory[]).map((k) => <Chip key={k} label={LOST_LABEL[k]} icon={LOST_ICON[k]} active={cat === k} onPress={() => setCat(k)} />)}
      </View>
      <Field label="Description" value={desc} onChangeText={setDesc} placeholder="Colour, brand, marks, what's inside..." multiline />

      <Text style={{ color: c.body, fontWeight: "700", marginBottom: 8 }}>Location</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 6 }}>
        {(buildings.data ?? []).map((b) => <Chip key={b.id} label={b.name} active={bid === b.id} onPress={() => setBid(bid === b.id ? null : b.id)} />)}
      </View>
      <Field value={place} onChangeText={setPlace} placeholder="Exact place, e.g. near the stairs, room A-210" icon="location-outline" />

      <View style={{ flexDirection: "row" }}>
        <DateField label="Date" value={date} onChange={setDate} future={1} />
        <View style={{ width: 12 }} />
        <TimeField label="Time" value={time} onChange={setTime} />
      </View>

      <Text style={{ color: c.body, fontWeight: "700", marginBottom: 8 }}>Contact Preference</Text>
      <View style={{ flexDirection: "row", marginBottom: 10 }}>
        <Chip label="In-app chat" icon="chatbubble-outline" active={contact === "chat"} onPress={() => setContact("chat")} />
        <Chip label="Phone" icon="call-outline" active={contact === "phone"} onPress={() => setContact("phone")} />
      </View>
      {contact === "phone" ? <Field value={phone} onChangeText={setPhone} placeholder="03XX-XXXXXXX" keyboardType="phone-pad" icon="call-outline" /> : null}
      {err ? <Text style={{ color: c.danger, marginTop: 4 }}>{err}</Text> : null}
    </Screen>
  );
}
