import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Image, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from "react-native";

import { ErrorState, go, Loading, Screen } from "../../components/ui";
import { api, imgUrl } from "../../services/api";
import type { ConversationDetail, Message } from "../../services/types";
import { R, useTheme } from "../../theme";
import { pickImageBase64 } from "../../utils/image";
import { fmt12 } from "../../utils/time";

export default function ChatScreen() {
  const { c } = useTheme();
  const { id, preset } = useLocalSearchParams<{ id: string; preset?: string }>();
  const [conv, setConv] = useState<ConversationDetail | null>(null);
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [text, setText] = useState(preset ?? "");
  const [err, setErr] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const last = useRef(0);
  const list = useRef<FlatList<Message>>(null);

  const poll = useCallback(async () => {
    try {
      const fresh = await api.get<Message[]>(`/chat/${id}/messages?after=${last.current}`);
      if (fresh.length) { last.current = fresh[fresh.length - 1].id; setMsgs((m) => [...m, ...fresh]); }
    } catch { /* keep the old messages; try again on the next tick */ }
  }, [id]);

  useEffect(() => {
    api.get<ConversationDetail>(`/chat/${id}`).then(setConv).catch((e) => setErr(e.message));
    poll();
    const t = setInterval(poll, 4000); // simple polling: new messages show up within ~4 seconds
    return () => clearInterval(t);
  }, [id, poll]);

  const send = async (image?: string) => {
    if (!text.trim() && !image) return;
    setSending(true);
    try {
      await api.post(`/chat/${id}/messages`, { body: text.trim() || undefined, image_base64: image });
      setText("");
      await poll();
    } catch (e: any) { setErr(e.message); } finally { setSending(false); }
  };
  const attach = async () => { const p = await pickImageBase64(); if (p) send(p.dataUri); };

  return (
    <Screen title={conv?.other_user.full_name ?? "Chat"} back scroll={false}
      right={conv ? <Pressable onPress={() => go(`/lost-found/${conv.item_id}`)} hitSlop={8}><Ionicons name="information-circle-outline" size={26} color={c.primary} /></Pressable> : undefined}>
      {err && !conv ? <ErrorState message={err} /> : !conv ? <Loading /> : (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <Pressable onPress={() => go(`/lost-found/${conv.item_id}`)} style={{ marginHorizontal: 16, marginBottom: 8, padding: 10, borderRadius: R.md, backgroundColor: c.primarySoft, flexDirection: "row", alignItems: "center" }}>
            <Ionicons name="pricetag-outline" size={18} color={c.primary} />
            <Text style={{ color: c.text, fontWeight: "700", marginLeft: 8, flex: 1 }} numberOfLines={1}>{conv.item_kind === "lost" ? "Lost" : "Found"}: {conv.item_title}</Text>
            <Ionicons name="chevron-forward" size={16} color={c.muted} />
          </Pressable>
          <FlatList
            ref={list}
            data={msgs}
            keyExtractor={(m) => String(m.id)}
            contentContainerStyle={{ padding: 16, paddingBottom: 8 }}
            onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
            ListEmptyComponent={<Text style={{ color: c.muted, textAlign: "center", marginTop: 40 }}>Say hello 👋 Describe the item to confirm it is yours.</Text>}
            renderItem={({ item }) => {
              const mine = item.sender_id === conv.my_id;
              return (
                <View style={{ alignItems: mine ? "flex-end" : "flex-start", marginBottom: 8 }}>
                  <View style={{ maxWidth: "80%", backgroundColor: mine ? c.primary : c.surface, borderWidth: mine ? 0 : 1, borderColor: c.border, borderRadius: 18, borderBottomRightRadius: mine ? 4 : 18, borderBottomLeftRadius: mine ? 18 : 4, padding: item.image_url ? 4 : 12 }}>
                    {item.image_url ? <Image source={{ uri: imgUrl(item.image_url)! }} style={{ width: 200, height: 200, borderRadius: 14 }} /> : null}
                    {item.body ? <Text style={{ color: mine ? "#fff" : c.text, fontSize: 14.5, lineHeight: 20, padding: item.image_url ? 8 : 0 }}>{item.body}</Text> : null}
                  </View>
                  <Text style={{ color: c.muted, fontSize: 10.5, marginTop: 2 }}>{fmt12(item.created_at.replace("T", " ").split(" ")[1].slice(0, 5))}</Text>
                </View>
              );
            }}
          />
          <View style={{ flexDirection: "row", alignItems: "flex-end", padding: 12, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.surface }}>
            <Pressable onPress={attach} hitSlop={8} style={{ paddingBottom: 12, paddingRight: 10 }}><Ionicons name="image-outline" size={24} color={c.muted} /></Pressable>
            <TextInput value={text} onChangeText={setText} placeholder="Type a message..." placeholderTextColor={c.muted} multiline
              style={{ flex: 1, maxHeight: 100, minHeight: 44, borderRadius: 22, backgroundColor: c.bg, borderWidth: 1, borderColor: c.border, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, color: c.text }} />
            <Pressable onPress={() => send()} disabled={sending} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.primary, alignItems: "center", justifyContent: "center", marginLeft: 8, opacity: sending ? 0.6 : 1 }}>
              <Ionicons name="send" size={19} color="#fff" />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      )}
    </Screen>
  );
}
