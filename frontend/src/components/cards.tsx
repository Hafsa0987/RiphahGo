import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useMemo } from "react";
import { ImageBackground, Pressable, Text, View } from "react-native";

import { eventImage } from "../constants/eventArt";
import type { ClassEntry, EventCategory, EventItem, LostCategory } from "../services/types";
import { colorFor, R, useTheme } from "../theme";
import { fmt12, fmtDate, fmtRange, fmtTimeOf, parseDT } from "../utils/time";
import { Badge, Card, Tap } from "./ui";

type IconName = keyof typeof Ionicons.glyphMap;

export const EVENT_ICON: Record<EventCategory, IconName> = { seminar: "mic-outline", sports: "football-outline", society: "people-outline", career: "briefcase-outline" };
export const EVENT_LABEL: Record<EventCategory, string> = { seminar: "Seminar", sports: "Sports", society: "Society", career: "Career Fair" };
export const LOST_ICON: Record<LostCategory, IconName> = { wallet: "wallet-outline", id_card: "card-outline", keys: "key-outline", electronics: "phone-portrait-outline", bag: "bag-handle-outline", books: "book-outline", other: "cube-outline" };
export const LOST_LABEL: Record<LostCategory, string> = { wallet: "Wallet", id_card: "ID Card", keys: "Keys", electronics: "Electronics", bag: "Bag", books: "Books", other: "Other" };

export const classColor = (e: ClassEntry) => e.color ?? colorFor(e.course_name);

/** One class on the timeline / list. */
export function ClassRow({ entry, onPress, showDay, showProgram }: { entry: ClassEntry; onPress?: () => void; showDay?: boolean; showProgram?: boolean }) {
  const { c } = useTheme();
  const col = classColor(entry);
  return (
    <Card onPress={onPress} style={{ flexDirection: "row", padding: 0, overflow: "hidden", marginBottom: 10 }}>
      <View style={{ width: 5, backgroundColor: col }} />
      <View style={{ flex: 1, padding: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Text style={{ color: col, fontWeight: "800", fontSize: 12.5, flex: 1 }}>
            {showDay ? `${entry.day}  ·  ` : ""}{fmtRange(entry.start_time, entry.end_time)}
          </Text>
          {entry.is_lab ? <Badge text="LAB" tone="info" /> : null}
          {entry.source === "custom" ? <Badge text="MY CLASS" tone="warning" /> : null}
        </View>
        <Text style={{ color: c.text, fontWeight: "800", fontSize: 15, marginTop: 4 }} numberOfLines={2}>{entry.course_name}</Text>
        <View style={{ flexDirection: "row", alignItems: "center", marginTop: 5 }}>
          <Ionicons name="location-outline" size={13} color={c.muted} />
          <Text style={{ color: c.muted, fontSize: 12.5, marginLeft: 4 }} numberOfLines={1}>
            {entry.room || "Room not set"}{entry.floor ? ` · ${entry.floor}` : ""}{entry.room_name ? ` · ${entry.room_name}` : ""}
          </Text>
        </View>
        {showProgram && entry.program_short ? (
          <View style={{ flexDirection: "row", alignItems: "center", marginTop: 3 }}>
            <Ionicons name="school-outline" size={13} color={c.muted} />
            <Text style={{ color: c.muted, fontSize: 12.5, marginLeft: 4 }} numberOfLines={1}>{entry.program_short}{entry.semester ? ` · Semester ${entry.semester}` : ""}</Text>
          </View>
        ) : entry.instructor ? (
          <View style={{ flexDirection: "row", alignItems: "center", marginTop: 3 }}>
            <Ionicons name="person-outline" size={13} color={c.muted} />
            <Text style={{ color: c.muted, fontSize: 12.5, marginLeft: 4 }} numberOfLines={1}>{entry.instructor}</Text>
          </View>
        ) : null}
      </View>
    </Card>
  );
}

const SHADE: [string, string, string] = ["#00000010", "#00000040", "#000000CC"];

/** Event card with its own picture behind the text (horizontal lists on Home). */
export function EventBanner({ event, onPress, width = 270 }: { event: EventItem; onPress: () => void; width?: number }) {
  const d = parseDT(event.start_at);
  return (
    <Tap onPress={onPress} style={{ width, height: 158, borderRadius: R.lg, overflow: "hidden", marginRight: 12 }}>
      <ImageBackground source={eventImage(event)} style={{ flex: 1 }} resizeMode="cover">
        <LinearGradient colors={SHADE} style={{ flex: 1, padding: 12, justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Badge text={EVENT_LABEL[event.category]} tone="muted" />
            <View style={{ backgroundColor: "#ffffffEE", borderRadius: 12, paddingHorizontal: 9, paddingVertical: 3, alignItems: "center" }}>
              <Text style={{ color: "#0B2A7A", fontSize: 9.5, fontWeight: "800" }}>{d.toLocaleString("en-US", { month: "short" }).toUpperCase()}</Text>
              <Text style={{ color: "#0B2A7A", fontSize: 16, fontWeight: "800", marginTop: -2 }}>{d.getDate()}</Text>
            </View>
          </View>
          <View>
            <Text style={{ color: "#fff", fontWeight: "800", fontSize: 18 }} numberOfLines={1}>{event.title}</Text>
            <Text style={{ color: "#ffffffDD", fontSize: 12.5, marginTop: 2 }} numberOfLines={1}>{event.venue} · {fmtTimeOf(event.start_at)}</Text>
          </View>
        </LinearGradient>
      </ImageBackground>
    </Tap>
  );
}

/** Large event card for the Events list: picture, date chip, star and title on top of it. */
export function EventRow({ event, onPress, onToggleInterest }: { event: EventItem; onPress: () => void; onToggleInterest?: () => void }) {
  const d = parseDT(event.start_at);
  const past = parseDT(event.end_at).getTime() < Date.now();
  const month = d.toLocaleString("en-US", { month: "short" }).toUpperCase();
  return (
    <Tap onPress={onPress} style={{ height: 160, borderRadius: R.lg, overflow: "hidden", marginBottom: 12, opacity: past ? 0.6 : 1 }}>
      <ImageBackground source={eventImage(event)} style={{ flex: 1 }} resizeMode="cover">
        <LinearGradient colors={SHADE} style={{ flex: 1, padding: 12, justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
            <View style={{ backgroundColor: "#ffffffEE", borderRadius: 14, paddingHorizontal: 12, paddingVertical: 5, alignItems: "center" }}>
              <Text style={{ color: "#0B2A7A", fontSize: 10.5, fontWeight: "800" }}>{month}</Text>
              <Text style={{ color: "#0B2A7A", fontSize: 21, fontWeight: "800", marginTop: -2 }}>{d.getDate()}</Text>
            </View>
            {onToggleInterest ? (
              <Pressable onPress={onToggleInterest} hitSlop={8} style={{ backgroundColor: "#00000066", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6, flexDirection: "row", alignItems: "center" }}>
                <Ionicons name={event.is_interested ? "star" : "star-outline"} size={18} color={event.is_interested ? "#FFD34D" : "#fff"} />
                <Text style={{ color: "#fff", fontSize: 12, fontWeight: "800", marginLeft: 5 }}>{event.interested_count}</Text>
              </Pressable>
            ) : null}
          </View>
          <View>
            <Badge text={EVENT_LABEL[event.category]} tone="muted" />
            <Text style={{ color: "#fff", fontWeight: "800", fontSize: 19, marginTop: 6 }} numberOfLines={1}>{event.title}</Text>
            <Text style={{ color: "#ffffffDD", fontSize: 12.5, marginTop: 2 }} numberOfLines={1}>{event.venue} · {fmtTimeOf(event.start_at)}</Text>
          </View>
        </LinearGradient>
      </ImageBackground>
    </Tap>
  );
}

export function useStatusTone() {
  return useMemo(() => ({
    open: ["Open", "success"], claimed: ["Claimed", "danger"], returned: ["Returned", "muted"], pending: ["Pending approval", "warning"], rejected: ["Not approved", "danger"],
  } as const), []);
}

export { fmt12, fmtDate };
