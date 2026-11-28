import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator, Animated, Easing, FlatList, Image, Modal, Pressable, RefreshControl, ScrollView, StatusBar, StyleProp,
  StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { imgUrl } from "../../services/api";

import { Colors, R, useTheme } from "../../theme";
import { fmt12, hhmm, toSqlDate } from "../../utils/time";

type IconName = keyof typeof Ionicons.glyphMap;
export const go = (path: string) => router.push(path as any);
export const goBack = () => (router.canGoBack() ? router.back() : router.replace("/(tabs)/home" as any));

/* ---------- animations ---------- */
export function FadeIn({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 420, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [v, delay]);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

/** Press feedback: gently shrinks while pressed. */
export function Tap({ children, onPress, style, disabled, onLongPress }: {
  children: ReactNode; onPress?: () => void; onLongPress?: () => void; style?: StyleProp<ViewStyle>; disabled?: boolean;
}) {
  const s = useRef(new Animated.Value(1)).current;
  const to = (x: number) => Animated.spring(s, { toValue: x, useNativeDriver: true, speed: 40, bounciness: 4 }).start();
  return (
    <Pressable onPress={onPress} onLongPress={onLongPress} disabled={disabled} onPressIn={() => to(0.97)} onPressOut={() => to(1)}>
      <Animated.View style={[style, { transform: [{ scale: s }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

/* ---------- layout ---------- */
export function Screen({
  title, back = false, right, children, scroll = true, onRefresh, refreshing = false, footer, tabScreen = false, headerBg, fab, noTopInset, lightStatus,
}: {
  title?: string; back?: boolean; right?: ReactNode; children: ReactNode; scroll?: boolean; onRefresh?: () => void;
  refreshing?: boolean; footer?: ReactNode; tabScreen?: boolean; headerBg?: string; fab?: { icon: IconName; onPress: () => void };
  /** let a full-width hero reach the top of the screen (the hero adds the inset itself) */
  noTopInset?: boolean; lightStatus?: boolean;
}) {
  const { c, dark } = useTheme();
  const insets = useSafeAreaInsets();
  const s = useMemo(() => makeStyles(c), [c]);
  const top = Math.max(insets.top, StatusBar.currentHeight ?? 0);
  return (
    <View style={[s.screen, { paddingTop: noTopInset ? 0 : top }]}>
      <StatusBar barStyle={dark || lightStatus ? "light-content" : "dark-content"} />
      {title !== undefined || back || right ? (
        <View style={[s.header, headerBg ? { backgroundColor: headerBg } : null]}>
          {back ? (
            <Pressable onPress={goBack} hitSlop={10} style={s.backBtn}><Ionicons name="arrow-back" size={20} color={c.text} /></Pressable>
          ) : null}
          <Text style={s.headerTitle} numberOfLines={1}>{title}</Text>
          <View style={s.headerRight}>{right}</View>
        </View>
      ) : null}
      {scroll ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: (tabScreen ? 24 : 32) + (footer ? 0 : insets.bottom) }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} /> : undefined}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>{children}</View>
      )}
      {fab ? (
        <Tap onPress={fab.onPress} style={{ position: "absolute", right: 18, bottom: 18 + (footer ? 70 : 0), width: 56, height: 56, borderRadius: 28, backgroundColor: c.primary, alignItems: "center", justifyContent: "center", shadowColor: c.primary, shadowOpacity: 0.4, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 }}>
          <Ionicons name={fab.icon} size={28} color="#fff" />
        </Tap>
      ) : null}
      {footer ? <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>{footer}</View> : null}
    </View>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const { c } = useTheme();
  const s = useMemo(() => makeStyles(c), [c]);
  if (onPress) return <Tap onPress={onPress} style={[s.card, style]}>{children}</Tap>;
  return <View style={[s.card, style]}>{children}</View>;
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const { c } = useTheme();
  const s = useMemo(() => makeStyles(c), [c]);
  return (
    <View style={s.sectionRow}>
      <Text style={s.sectionTitle}>{title}</Text>
      {action ? <Pressable onPress={onAction} hitSlop={8}><Text style={s.sectionAction}>{action}</Text></Pressable> : null}
    </View>
  );
}

/* ---------- buttons / chips / badges ---------- */
export function Btn({ title, onPress, variant = "primary", icon, loading, disabled, small, style }: {
  title: string; onPress?: () => void; variant?: "primary" | "outline" | "ghost" | "danger" | "soft"; icon?: IconName;
  loading?: boolean; disabled?: boolean; small?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  const s = useMemo(() => makeStyles(c), [c]);
  const bg = variant === "primary" ? c.primary : variant === "danger" ? c.danger : variant === "soft" ? c.primarySoft : "transparent";
  const fg = variant === "primary" || variant === "danger" ? "#FFFFFF" : variant === "ghost" ? c.muted : c.primary;
  const border = variant === "outline" ? c.primary : "transparent";
  return (
    <Tap onPress={loading || disabled ? undefined : onPress} style={[s.btn, small && s.btnSmall, { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.5 : 1 }, style]}>
      {loading ? <ActivityIndicator color={fg} /> : (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center" }}>
          {icon ? <Ionicons name={icon} size={small ? 16 : 18} color={fg} style={{ marginRight: 7 }} /> : null}
          <Text style={[s.btnText, small && { fontSize: 13 }, { color: fg }]}>{title}</Text>
        </View>
      )}
    </Tap>
  );
}

export function Chip({ label, active, onPress, icon, color }: { label: string; active?: boolean; onPress?: () => void; icon?: IconName; color?: string }) {
  const { c } = useTheme();
  const s = useMemo(() => makeStyles(c), [c]);
  const on = color ?? c.primary;
  return (
    <Pressable onPress={onPress} style={[s.chip, active ? { backgroundColor: on, borderColor: on } : null]}>
      {icon ? <Ionicons name={icon} size={14} color={active ? "#fff" : c.muted} style={{ marginRight: 5 }} /> : null}
      <Text style={[s.chipText, active ? { color: "#fff" } : null]}>{label}</Text>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: ReactNode }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 4, paddingRight: 8 }}>{children}</ScrollView>;
}

export type Tone = "success" | "warning" | "danger" | "info" | "muted";
export function Badge({ text, tone = "info" }: { text: string; tone?: Tone }) {
  const { c } = useTheme();
  const map: Record<Tone, [string, string]> = {
    success: [c.successSoft, c.success], warning: [c.warningSoft, c.warning], danger: [c.dangerSoft, c.danger],
    info: [c.primarySoft, c.primary], muted: [c.surfaceAlt, c.muted],
  };
  return (
    <View style={{ backgroundColor: map[tone][0], paddingHorizontal: 10, paddingVertical: 4, borderRadius: R.pill, alignSelf: "flex-start" }}>
      <Text style={{ color: map[tone][1], fontSize: 11, fontWeight: "700" }}>{text}</Text>
    </View>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const { c } = useTheme();
  const s = useMemo(() => makeStyles(c), [c]);
  return (
    <View style={s.segment}>
      {options.map((o) => (
        <Pressable key={o.value} onPress={() => onChange(o.value)} style={[s.segItem, value === o.value && { backgroundColor: c.primary }]}>
          <Text style={[s.segText, value === o.value && { color: "#fff" }]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Avatar({ name, size = 48, color, uri }: { name: string; size?: number; color?: string; uri?: string | null }) {
  const { c } = useTheme();
  const initials = name.replace(/^(Dr\.|Prof\.)\s*/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
  const bg = color ?? c.primary;
  const photo = imgUrl(uri);
  if (photo) return <Image source={{ uri: photo }} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg + "22" }} />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg + "22", alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: bg, fontWeight: "800", fontSize: size * 0.36 }}>{initials || "?"}</Text>
    </View>
  );
}

export function IconBubble({ icon, color, size = 40 }: { icon: IconName; color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: color + "1F", alignItems: "center", justifyContent: "center" }}>
      <Ionicons name={icon} size={size * 0.5} color={color} />
    </View>
  );
}

export function InfoRow({ icon, label, value, onPress }: { icon: IconName; label: string; value?: string | null; onPress?: () => void }) {
  const { c } = useTheme();
  const s = useMemo(() => makeStyles(c), [c]);
  const Row: any = onPress ? Pressable : View;
  return (
    <Row onPress={onPress} style={s.infoRow}>
      <IconBubble icon={icon} color={c.primary} size={36} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={s.infoLabel}>{label}</Text>
        <Text style={s.infoValue}>{value || "-"}</Text>
      </View>
      {onPress ? <Ionicons name="chevron-forward" size={18} color={c.muted} /> : null}
    </Row>
  );
}

/* ---------- states ---------- */
export function Loading({ text }: { text?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ padding: 40, alignItems: "center" }}>
      <ActivityIndicator size="large" color={c.primary} />
      {text ? <Text style={{ color: c.muted, marginTop: 10 }}>{text}</Text> : null}
    </View>
  );
}
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { c } = useTheme();
  return (
    <View style={{ padding: 28, alignItems: "center" }}>
      <IconBubble icon="cloud-offline-outline" color={c.danger} size={56} />
      <Text style={{ color: c.text, fontWeight: "700", fontSize: 16, marginTop: 14, textAlign: "center" }}>Something went wrong</Text>
      <Text style={{ color: c.muted, marginTop: 6, textAlign: "center", lineHeight: 19 }}>{message}</Text>
      {onRetry ? <Btn title="Try again" icon="refresh" small onPress={onRetry} style={{ marginTop: 16, paddingHorizontal: 22 }} /> : null}
    </View>
  );
}
export function Empty({ icon = "file-tray-outline", title, text }: { icon?: IconName; title: string; text?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ padding: 32, alignItems: "center" }}>
      <IconBubble icon={icon} color={c.muted} size={56} />
      <Text style={{ color: c.text, fontWeight: "700", fontSize: 16, marginTop: 14 }}>{title}</Text>
      {text ? <Text style={{ color: c.muted, marginTop: 6, textAlign: "center", lineHeight: 19 }}>{text}</Text> : null}
    </View>
  );
}

/* ---------- inputs ---------- */
export function Field({ label, icon, error, secure, style, right, ...p }: TextInputProps & {
  label?: string; icon?: IconName; error?: string; secure?: boolean; right?: ReactNode; style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  const s = useMemo(() => makeStyles(c), [c]);
  const [hide, setHide] = useState(!!secure);
  return (
    <View style={[{ marginBottom: 14 }, style]}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <View style={[s.input, error ? { borderColor: c.danger } : null, p.multiline ? { height: undefined, minHeight: 90, alignItems: "flex-start", paddingTop: 12 } : null]}>
        {icon ? <Ionicons name={icon} size={18} color={c.muted} style={{ marginRight: 10 }} /> : null}
        <TextInput
          {...p}
          secureTextEntry={hide}
          placeholderTextColor={c.muted}
          style={{ flex: 1, color: c.text, fontSize: 14, paddingVertical: 0, textAlignVertical: p.multiline ? "top" : "center" }}
        />
        {secure ? (
          <Pressable onPress={() => setHide((h) => !h)} hitSlop={8}><Ionicons name={hide ? "eye-off-outline" : "eye-outline"} size={19} color={c.muted} /></Pressable>
        ) : right}
      </View>
      {error ? <Text style={{ color: c.danger, fontSize: 12, marginTop: 4 }}>{error}</Text> : null}
    </View>
  );
}

export function SearchBar({ value, onChangeText, placeholder }: { value: string; onChangeText: (t: string) => void; placeholder: string }) {
  const { c } = useTheme();
  const s = useMemo(() => makeStyles(c), [c]);
  return (
    <View style={[s.input, { borderRadius: R.pill, marginBottom: 10 }]}>
      <Ionicons name="search" size={18} color={c.muted} style={{ marginRight: 10 }} />
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={c.muted} style={{ flex: 1, color: c.text, fontSize: 14, paddingVertical: 0 }} />
      {value ? <Pressable onPress={() => onChangeText("")} hitSlop={8}><Ionicons name="close-circle" size={18} color={c.muted} /></Pressable> : null}
    </View>
  );
}

/* ---------- modal helpers ---------- */
export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  const { c } = useTheme();
  const s = useMemo(() => makeStyles(c), [c]);
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={s.backdrop} onPress={onClose} />
      <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <View style={s.grabber} />
        {title ? <Text style={s.sheetTitle}>{title}</Text> : null}
        {children}
      </View>
    </Modal>
  );
}

/** Dropdown-style picker that opens a bottom sheet. */
export function SelectField<T extends string | number>({ label, value, options, onChange, placeholder, icon, disabled }: {
  label?: string; value: T | null; options: { value: T; label: string; sub?: string }[]; onChange: (v: T) => void; placeholder?: string; icon?: IconName; disabled?: boolean;
}) {
  const { c } = useTheme();
  const s = useMemo(() => makeStyles(c), [c]);
  const [open, setOpen] = useState(false);
  const cur = options.find((o) => o.value === value);
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <Pressable onPress={() => !disabled && setOpen(true)} style={[s.input, disabled && { opacity: 0.5 }]}>
        {icon ? <Ionicons name={icon} size={18} color={c.muted} style={{ marginRight: 10 }} /> : null}
        <Text style={{ flex: 1, color: cur ? c.text : c.muted, fontSize: 14 }} numberOfLines={1}>{cur ? cur.label : placeholder ?? "Select"}</Text>
        <Ionicons name="chevron-down" size={18} color={c.muted} />
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
        <FlatList
          data={options}
          keyExtractor={(o) => String(o.value)}
          style={{ maxHeight: 380 }}
          renderItem={({ item }) => (
            <Pressable onPress={() => { onChange(item.value); setOpen(false); }} style={s.optionRow}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.text, fontSize: 15, fontWeight: item.value === value ? "800" : "500" }}>{item.label}</Text>
                {item.sub ? <Text style={{ color: c.muted, fontSize: 12, marginTop: 2 }}>{item.sub}</Text> : null}
              </View>
              {item.value === value ? <Ionicons name="checkmark-circle" size={20} color={c.primary} /> : null}
            </Pressable>
          )}
        />
      </Sheet>
    </View>
  );
}

/** Time picker: hour + minute chips in a sheet. Value is "HH:MM" (24h). */
export function TimeField({ label, value, onChange }: { label?: string; value: string; onChange: (v: string) => void }) {
  const { c } = useTheme();
  const s = useMemo(() => makeStyles(c), [c]);
  const [open, setOpen] = useState(false);
  const h = parseInt(value.slice(0, 2), 10), m = parseInt(value.slice(3, 5), 10);
  const hours = Array.from({ length: 15 }, (_, i) => i + 7); // 07..21
  const mins = Array.from({ length: 12 }, (_, i) => i * 5);
  return (
    <View style={{ flex: 1, marginBottom: 14 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <Pressable onPress={() => setOpen(true)} style={s.input}>
        <Text style={{ flex: 1, color: c.text, fontSize: 14 }}>{fmt12(value)}</Text>
        <Ionicons name="time-outline" size={18} color={c.muted} />
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={label ?? "Select time"}>
        <Text style={s.label}>Hour</Text>
        <View style={s.wrap}>{hours.map((x) => <Chip key={x} label={`${x % 12 === 0 ? 12 : x % 12} ${x >= 12 ? "PM" : "AM"}`} active={x === h} onPress={() => onChange(hhmm(x, m))} />)}</View>
        <Text style={[s.label, { marginTop: 10 }]}>Minutes</Text>
        <View style={s.wrap}>{mins.map((x) => <Chip key={x} label={String(x).padStart(2, "0")} active={x === m} onPress={() => onChange(hhmm(h, x))} />)}</View>
        <Btn title={`Done  (${fmt12(value)})`} onPress={() => setOpen(false)} style={{ marginTop: 14 }} />
      </Sheet>
    </View>
  );
}

/** Date picker: the next/previous days as a list. Value is "YYYY-MM-DD". */
export function DateField({ label, value, onChange, past = 14, future = 60 }: { label?: string; value: string; onChange: (v: string) => void; past?: number; future?: number }) {
  const { c } = useTheme();
  const s = useMemo(() => makeStyles(c), [c]);
  const [open, setOpen] = useState(false);
  const days = useMemo(() => {
    const t = new Date();
    return Array.from({ length: past + future }, (_, i) => new Date(t.getFullYear(), t.getMonth(), t.getDate() + i - past));
  }, [past, future]);
  const pretty = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  const [y, mo, da] = value.split("-").map(Number);
  return (
    <View style={{ flex: 1, marginBottom: 14 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <Pressable onPress={() => setOpen(true)} style={s.input}>
        <Text style={{ flex: 1, color: c.text, fontSize: 14 }}>{pretty(new Date(y, mo - 1, da))}</Text>
        <Ionicons name="calendar-outline" size={18} color={c.muted} />
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={label ?? "Select date"}>
        <FlatList
          data={days}
          style={{ maxHeight: 380 }}
          initialScrollIndex={past}
          getItemLayout={(_, i) => ({ length: 50, offset: 50 * i, index: i })}
          keyExtractor={(d) => d.toISOString()}
          renderItem={({ item }) => {
            const v = toSqlDate(item);
            return (
              <Pressable onPress={() => { onChange(v); setOpen(false); }} style={[s.optionRow, { height: 50 }]}>
                <Text style={{ flex: 1, color: c.text, fontWeight: v === value ? "800" : "500" }}>{pretty(item)}</Text>
                {v === value ? <Ionicons name="checkmark-circle" size={20} color={c.primary} /> : null}
              </Pressable>
            );
          }}
        />
      </Sheet>
    </View>
  );
}

/* ---------- styles ---------- */
export const makeStyles = (c: Colors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, height: 54 },
  headerTitle: { flex: 1, fontSize: 20, fontWeight: "800", color: c.text },
  headerRight: { flexDirection: "row", alignItems: "center" },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center", marginRight: 12 },
  footer: { paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.surface },
  card: { backgroundColor: c.surface, borderRadius: R.lg, padding: 14, borderWidth: 1, borderColor: c.border, shadowColor: c.shadow, shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  sectionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 20, marginBottom: 10 },
  sectionTitle: { fontSize: 17, fontWeight: "800", color: c.text },
  sectionAction: { fontSize: 13, fontWeight: "700", color: c.primary },
  btn: { minHeight: 48, borderRadius: R.pill, alignItems: "center", justifyContent: "center", paddingHorizontal: 18, borderWidth: 1.5 },
  btnSmall: { minHeight: 38, paddingHorizontal: 14 },
  btnText: { fontSize: 15, fontWeight: "800" },
  chip: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, height: 34, borderRadius: R.pill, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, marginRight: 8, marginBottom: 6 },
  chipText: { fontSize: 13, fontWeight: "700", color: c.body },
  segment: { flexDirection: "row", backgroundColor: c.surfaceAlt, borderRadius: R.pill, padding: 4 },
  segItem: { flex: 1, height: 38, borderRadius: R.pill, alignItems: "center", justifyContent: "center" },
  segText: { fontSize: 14, fontWeight: "700", color: c.muted },
  infoRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10 },
  infoLabel: { fontSize: 12, color: c.muted, fontWeight: "600" },
  infoValue: { fontSize: 14, color: c.text, fontWeight: "700", marginTop: 1 },
  label: { fontSize: 13, fontWeight: "700", color: c.body, marginBottom: 6 },
  input: { minHeight: 48, flexDirection: "row", alignItems: "center", paddingHorizontal: 14, borderRadius: R.md, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  backdrop: { flex: 1, backgroundColor: c.overlay },
  sheet: { backgroundColor: c.surface, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 18, paddingTop: 10 },
  grabber: { width: 42, height: 5, borderRadius: 3, backgroundColor: c.border, alignSelf: "center", marginBottom: 12 },
  sheetTitle: { fontSize: 18, fontWeight: "800", color: c.text, marginBottom: 12 },
  optionRow: { flexDirection: "row", alignItems: "center", paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: c.border },
  wrap: { flexDirection: "row", flexWrap: "wrap" },
});
