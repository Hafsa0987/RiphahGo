import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { Avatar, Btn, Card, Field, Screen, SelectField } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { useApi } from "../../hooks/useApi";
import { api } from "../../services/api";
import type { Program, User } from "../../services/types";
import { useTheme } from "../../theme";
import { pickImageBase64 } from "../../utils/image";

export default function EditProfile() {
  const { c } = useTheme();
  const { first } = useLocalSearchParams<{ first?: string }>();
  const { user, setUser } = useAuth();
  const { data: programs } = useApi(() => api.get<Program[]>("/programs"));
  const [name, setName] = useState(user?.full_name ?? "");
  const [sid, setSid] = useState(user?.student_id ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [programId, setProgramId] = useState<number | null>(user?.program_id ?? null);
  const [semester, setSemester] = useState<number | null>(user?.semester ?? null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const prog = programs?.find((p) => p.id === programId);
  const [photoBusy, setPhotoBusy] = useState(false);

  // Profile photo: saved on the server straight away
  const savePhoto = async (body: Record<string, unknown>) => {
    setPhotoBusy(true);
    try { setUser(await api.put<User>("/users/me", body)); } catch (e: any) { Alert.alert("Could not update photo", e.message); } finally { setPhotoBusy(false); }
  };
  const choosePhoto = async () => {
    try {
      const p = await pickImageBase64({ square: true });
      if (p) await savePhoto({ avatar_base64: p.dataUri });
    } catch (e: any) { Alert.alert("Photo", e.message); }
  };
  const photoMenu = () => Alert.alert("Profile photo", undefined, [
    { text: user?.avatar_url ? "Choose a new photo" : "Choose from gallery", onPress: choosePhoto },
    ...(user?.avatar_url ? [{ text: "Remove photo", style: "destructive" as const, onPress: () => savePhoto({ remove_avatar: true }) }] : []),
    { text: "Cancel", style: "cancel" as const },
  ]);

  const save = async () => {
    setErr("");
    if (!name.trim()) return setErr("Name cannot be empty.");
    setLoading(true);
    try {
      const u = await api.put<User>("/users/me", { full_name: name.trim(), student_id: sid.trim(), phone: phone.trim(), program_id: programId, semester });
      setUser(u);
      router.replace((first ? "/(tabs)/home" : "/(tabs)/more") as any);
    } catch (e: any) { setErr(e.message); } finally { setLoading(false); }
  };

  return (
    <Screen title={first ? "Complete your profile" : "Edit Profile"} back={!first}>
      {first ? <Card style={{ marginBottom: 14, backgroundColor: c.primarySoft }}><Text style={{ color: c.body, lineHeight: 19 }}>Choose your program and semester so RiphahGo can load your class timetable.</Text></Card> : null}
      <View style={{ alignItems: "center", marginBottom: 18 }}>
        <Pressable onPress={photoMenu} disabled={photoBusy}>
          <Avatar name={user?.full_name ?? "?"} uri={user?.avatar_url} size={112} />
          <View style={{ position: "absolute", right: 0, bottom: 0, width: 36, height: 36, borderRadius: 18, backgroundColor: c.primary, borderWidth: 3, borderColor: c.bg, alignItems: "center", justifyContent: "center" }}>
            {photoBusy ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="camera" size={18} color="#fff" />}
          </View>
        </Pressable>
        <Text style={{ color: c.primary, fontWeight: "800", marginTop: 10 }} onPress={photoMenu}>{user?.avatar_url ? "Change photo" : "Add profile photo"}</Text>
      </View>
      <Field label="Full Name" icon="person-outline" value={name} onChangeText={setName} />
      <Field label="Student / Employee ID" icon="card-outline" value={sid} onChangeText={setSid} autoCapitalize="characters" />
      <Field label="Phone" icon="call-outline" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      {user?.role !== "faculty" ? (
        <>
          <SelectField label="Program" icon="school-outline" value={programId} placeholder="Select program"
            options={(programs ?? []).map((p) => ({ value: p.id, label: `${p.code} - ${p.name}` }))}
            onChange={(v) => { setProgramId(v); setSemester(null); }} />
          <SelectField label="Semester" icon="layers-outline" value={semester} placeholder="Select semester" disabled={!programId}
            options={(prog?.semesters ?? []).map((n) => ({ value: n, label: `Semester ${n}` }))} onChange={setSemester} />
        </>
      ) : null}
      {err ? <Text style={{ color: c.danger, marginBottom: 10 }}>{err}</Text> : null}
      <Btn title="Save changes" onPress={save} loading={loading} />
    </Screen>
  );
}
