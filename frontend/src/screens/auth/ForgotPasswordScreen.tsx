import { router } from "expo-router";
import { useState } from "react";
import { Alert, Text, View } from "react-native";

import { Btn, Card, Field, Screen } from "../../components/ui";
import { api } from "../../services/api";
import { useTheme } from "../../theme";

export default function ForgotPassword() {
  const { c } = useTheme();
  const [step, setStep] = useState<"email" | "reset">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  const sendCode = async () => {
    setErr("");
    setLoading(true);
    try {
      const r = await api.post<{ message: string; dev_code?: string }>("/auth/forgot-password", { email: email.trim() });
      if (r.dev_code) { setCode(r.dev_code); setNote("Development mode: the code was filled in for you (no email server is connected yet)."); }
      else setNote(r.message);
      setStep("reset");
    } catch (e: any) { setErr(e.message); } finally { setLoading(false); }
  };

  const reset = async () => {
    setErr("");
    if (pw.length < 6) return setErr("Password must be at least 6 characters.");
    if (pw !== pw2) return setErr("Passwords do not match.");
    setLoading(true);
    try {
      await api.post("/auth/reset-password", { email: email.trim(), code: code.trim(), new_password: pw });
      Alert.alert("Password updated", "You can log in with your new password now.", [{ text: "OK", onPress: () => router.back() }]);
    } catch (e: any) { setErr(e.message); } finally { setLoading(false); }
  };

  return (
    <Screen title="Forgot Password" back>
      <Text style={{ color: c.muted, lineHeight: 20, marginBottom: 18 }}>
        {step === "email" ? "Enter your university email and we'll generate a 6-digit reset code." : "Enter the 6-digit code and choose a new password."}
      </Text>
      {step === "email" ? (
        <Field label="Email" icon="mail-outline" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="name@riphah.edu.pk" />
      ) : (
        <View>
          {note ? <Card style={{ marginBottom: 14, backgroundColor: c.primarySoft }}><Text style={{ color: c.body, lineHeight: 19 }}>{note}</Text></Card> : null}
          <Field label="6-digit code" icon="key-outline" value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={6} />
          <Field label="New password" icon="lock-closed-outline" value={pw} onChangeText={setPw} secure />
          <Field label="Confirm new password" icon="lock-closed-outline" value={pw2} onChangeText={setPw2} secure />
        </View>
      )}
      {err ? <Text style={{ color: c.danger, marginBottom: 10 }}>{err}</Text> : null}
      <Btn title={step === "email" ? "Send reset code" : "Update password"} onPress={step === "email" ? sendCode : reset} loading={loading} />
    </Screen>
  );
}
