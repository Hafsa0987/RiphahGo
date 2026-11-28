import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Image, Pressable, Text, View } from "react-native";

import { Btn, Field, FadeIn, Screen, Segmented, SelectField } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { useApi } from "../../hooks/useApi";
import { api } from "../../services/api";
import type { Program } from "../../services/types";
import { useTheme } from "../../theme";

export default function SignUp() {
  const { c } = useTheme();
  const { register } = useAuth();
  const { data: programs } = useApi(() => api.get<Program[]>("/programs"));

  const [role, setRole] = useState<"student" | "faculty">("student");
  const [name, setName] = useState("");
  const [sid, setSid] = useState("");
  const [programId, setProgramId] = useState<number | null>(null);
  const [semester, setSemester] = useState<number | null>(null);
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [agree, setAgree] = useState(true);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const prog = programs?.find((p) => p.id === programId);

  // Faculty: check the typed name against the faculty list (after a short pause)
  const [facultyHit, setFacultyHit] = useState<{ name: string; designation: string } | null | undefined>(undefined);
  useEffect(() => {
    if (role !== "faculty" || name.trim().length < 3) { setFacultyHit(undefined); return; }
    const t = setTimeout(() => {
      api.get<{ faculty: { name: string; designation: string } | null }>(`/faculty/match?name=${encodeURIComponent(name.trim())}&email=${encodeURIComponent(email.trim())}`)
        .then((r) => setFacultyHit(r.faculty)).catch(() => setFacultyHit(undefined));
    }, 600);
    return () => clearTimeout(t);
  }, [role, name, email]);

  const submit = async () => {
    setErr("");
    if (!name.trim() || !email.trim() || !pw) return setErr("Please fill in your name, email and password.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setErr("Please enter a valid email address.");
    if (role === "student" && (!programId || !semester)) return setErr("Please choose your program and semester so we can load your timetable.");
    if (pw.length < 6) return setErr("Password must be at least 6 characters.");
    if (pw !== pw2) return setErr("Passwords do not match.");
    if (!agree) return setErr("Please accept the Terms & Conditions.");
    setLoading(true);
    try {
      await register({
        full_name: name.trim(), student_id: sid.trim() || undefined, email: email.trim(), password: pw, role,
        program_id: role === "student" ? programId : undefined, semester: role === "student" ? semester : undefined,
      });
      router.replace("/(tabs)/home" as any);
    } catch (e: any) {
      setErr(e?.message || "Could not create the account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen title="Create Account" back>
      <FadeIn>
        <View style={{ alignItems: "center", marginBottom: 14 }}>
          <Image source={require("../../../assets/images/81ba3158dc827e8844987971545f1559-removebg-preview.png")} style={{ width: 54, height: 70 }} resizeMode="contain" />
          <Text style={{ color: c.muted, textAlign: "center", marginTop: 8, lineHeight: 19 }}>
            Join RiphahGo and get the most out of your university experience.
          </Text>
        </View>

        <Text style={{ color: c.body, fontWeight: "700", marginBottom: 6 }}>I am a</Text>
        <Segmented value={role} onChange={setRole} options={[{ value: "student", label: "Student" }, { value: "faculty", label: "Faculty" }]} />
        <View style={{ height: 16 }} />

        <Field label="Full Name" icon="person-outline" value={name} onChangeText={setName} placeholder={role === "faculty" ? "Your name as in the faculty list" : "Your full name"} />
        {role === "faculty" && facultyHit !== undefined ? (
          <Text style={{ color: facultyHit ? c.success : c.warning, marginTop: -6, marginBottom: 12, lineHeight: 18 }}>
            {facultyHit ? `Found in the faculty list: ${facultyHit.name} (${facultyHit.designation}). Your classes will appear after you sign up.` : "This name is not in the faculty list. Type it as it appears in the Faculty directory to see your classes."}
          </Text>
        ) : null}
        <Field label={role === "student" ? "Student ID" : "Employee ID"} icon="card-outline" value={sid} onChangeText={setSid} placeholder="Optional" autoCapitalize="characters" />

        {role === "student" ? (
          <>
            <SelectField
              label="Program" icon="school-outline" value={programId} placeholder="Select your program"
              options={(programs ?? []).map((p) => ({ value: p.id, label: `${p.code} - ${p.name}` }))}
              onChange={(v) => { setProgramId(v); setSemester(null); }}
            />
            <SelectField
              label="Semester" icon="layers-outline" value={semester} placeholder={programId ? "Select your semester" : "Choose a program first"} disabled={!programId}
              options={(prog?.semesters ?? []).map((n) => ({ value: n, label: `Semester ${n}` }))} onChange={setSemester}
            />
          </>
        ) : null}

        <Field label="Email" icon="mail-outline" value={email} onChangeText={setEmail} placeholder="name@riphah.edu.pk" autoCapitalize="none" keyboardType="email-address" />
        <Field label="Password" icon="lock-closed-outline" value={pw} onChangeText={setPw} placeholder="At least 6 characters" secure />
        <Field label="Confirm Password" icon="lock-closed-outline" value={pw2} onChangeText={setPw2} placeholder="Repeat password" secure />

        <Pressable onPress={() => setAgree((a) => !a)} style={{ flexDirection: "row", alignItems: "center", marginBottom: 14 }}>
          <Ionicons name={agree ? "checkbox" : "square-outline"} size={22} color={c.primary} />
          <Text style={{ marginLeft: 8, color: c.body, flex: 1 }}>I agree to the Terms & Conditions</Text>
        </Pressable>

        {err ? <Text style={{ color: c.danger, marginBottom: 10 }}>{err}</Text> : null}
        <Btn title="Create Account" onPress={submit} loading={loading} />
        <Pressable onPress={() => router.back()} style={{ alignItems: "center", marginTop: 16 }}>
          <Text style={{ color: c.muted }}>Already have an account? <Text style={{ color: c.primary, fontWeight: "800" }}>Log In</Text></Text>
        </Pressable>
      </FadeIn>
    </Screen>
  );
}
