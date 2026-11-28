import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { router } from "expo-router";
import { ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useLoginForm } from "../../hooks/useLoginForm"; //Custom hook for managing login form state and logic

// ---- LOGIN SCREEN ASSETS ----
const LOGIN_LOGO = require("../../../assets/images/81ba3158dc827e8844987971545f1559-removebg-preview.png");
const LOGIN_UNI_IMAGE = require("../../../assets/images/image copy.png");

export default function LoginScreen({ onBack }: { onBack: () => void }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  // Custom hook: holds the form state and the login logic
  const {
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    toggleShowPassword,
    error,
    loading,
    submit,
  } = useLoginForm();

  const handleForgot = () => router.push("/forgot-password" as any);

  const topSpace = Math.max(insets.top, StatusBar.currentHeight ?? 0);

  return (
    <View style={login.container}>
      <StatusBar barStyle="dark-content" />

      {/* Light blue background */}
      <LinearGradient
        colors={["#E6F2FF", "#E6F2FF", "#DCEBFD", "#D3E7FD"]}
        locations={[0, 0.3, 0.62, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* University picture at the bottom, soft and faded */}
      <View style={login.uniWrap} pointerEvents="none">
        <Image
          source={LOGIN_UNI_IMAGE}
          style={[login.uniImage, { width }]}
          resizeMode="cover"
        />
        <View style={login.uniWash} />
        <LinearGradient
          colors={["rgba(218, 235, 253, 1)", "rgba(218, 235, 253, 0)"]}
          style={login.uniFadeTop}
        />
      </View>

      <KeyboardAvoidingView
        style={[login.content, { paddingTop: topSpace + 20 }]}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* LOGO + NAME */}
        <View style={login.brand}>
          <Image source={LOGIN_LOGO} style={login.logo} resizeMode="contain" />
          <Text style={login.appName}>
            Riphah<Text style={login.appNameLight}>Go</Text>
          </Text>
          <View style={login.guideRow}>
            <View style={login.guideLine} />
            <Text style={login.guideText}>Campus Guide</Text>
            <View style={login.guideLine} />
          </View>
        </View>

        {/* HEADING */}
        <Text style={login.heading}>Welcome Back</Text>
        <Text style={login.subheading}>
          Log in to continue your journey at Riphah.
        </Text>

        {/* EMAIL */}
        <View style={login.inputBox}>
          <Ionicons name="mail-outline" size={20} color="#0B2A7A" />
          <TextInput
            style={login.input}
            placeholder="Email or Student ID"
            placeholderTextColor="#7F95B8"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
          />
        </View>

        {/* PASSWORD */}
        <View style={login.inputBox}>
          <Ionicons name="lock-closed-outline" size={20} color="#0B2A7A" />
          <TextInput
            style={login.input}
            placeholder="Password"
            placeholderTextColor="#7F95B8"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TouchableOpacity onPress={toggleShowPassword} hitSlop={10}>
            <Ionicons
              name={showPassword ? "eye-outline" : "eye-off-outline"}
              size={20}
              color="#0B2A7A"
            />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={handleForgot}
          hitSlop={8}
          style={login.forgotWrap}
        >
          <Text style={login.forgot}>Forgot password?</Text>
        </TouchableOpacity>

        {/* VALIDATION ERROR (from the custom hook) */}
        {error ? <Text style={login.error}>{error}</Text> : null}

        {/* LOG IN */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={submit}
          style={login.loginButton}
        >
          {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={login.loginText}>Log In</Text>}
        </TouchableOpacity>

        {/* OR divider */}
        <View style={login.orRow}>
          <View style={login.orLine} />
          <Text style={login.orText}>or</Text>
          <View style={login.orLine} />
        </View>

        {/* CREATE ACCOUNT */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.push("/signup" as any)}
          style={login.signupButton}
        >
          <Ionicons name="person-add-outline" size={19} color="#0B2A7A" />
          <Text style={login.signupButtonText}>Create a New Account</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>

      {/* BACK ARROW, top left */}
      <TouchableOpacity
        onPress={onBack}
        hitSlop={12}
        activeOpacity={0.7}
        style={[login.backButton, { top: topSpace + 10 }]}
      >
        <Ionicons name="arrow-back" size={22} color="#0B2A7A" />
      </TouchableOpacity>
    </View>
  );
}

const login = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#E6F2FF" },
  content: { flex: 1, paddingHorizontal: 32 },

  // Back arrow
  backButton: {
    position: "absolute",
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D5E5F8",
    zIndex: 10,
  },

  // University picture
  uniWrap: { position: "absolute", left: 0, right: 0, bottom: 0, height: 200 },
  uniImage: { height: 200, opacity: 0.5 },
  uniWash: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(170, 205, 250, 0.35)",
  },
  uniFadeTop: { position: "absolute", top: 0, left: 0, right: 0, height: 90 },

  // Logo + name
  brand: { alignItems: "center", marginBottom: 26 },
  logo: { width: 76, height: 100 },
  appName: {
    marginTop: 10,
    fontSize: 32,
    fontWeight: "800",
    color: "#0B2A7A",
    letterSpacing: -0.8,
  },
  appNameLight: { color: "#2F7BFF" },
  guideRow: { flexDirection: "row", alignItems: "center" },
  guideLine: { width: 28, height: 1, backgroundColor: "#0B2A7A" },
  guideText: {
    marginHorizontal: 8,
    fontSize: 13,
    fontWeight: "700",
    color: "#0B2A7A",
  },

  // Heading
  heading: { fontSize: 24, fontWeight: "800", color: "#0B2A7A" },
  subheading: {
    marginTop: 4,
    marginBottom: 20,
    fontSize: 13,
    lineHeight: 18,
    color: "#5F7DB5",
  },

  // Inputs
  inputBox: {
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 12,
    borderRadius: 25,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D5E5F8",
  },
  input: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    color: "#0B2A7A",
    paddingVertical: 0,
  },

  forgotWrap: { alignSelf: "flex-end", marginBottom: 18 },
  forgot: {
    fontSize: 12,
    color: "#1D5FE0",
    textDecorationLine: "underline",
  },

  // Validation error
  error: { marginBottom: 8, fontSize: 12, color: "#D93025" },

  // Log In button
  loginButton: {
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1272EA",
    shadowColor: "#1272EA",
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  loginText: { fontSize: 16, fontWeight: "700", color: "#FFFFFF" },

  // "or" divider
  orRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 18,
  },
  orLine: { flex: 1, height: 1, backgroundColor: "#C3D8F2" },
  orText: {
    marginHorizontal: 12,
    fontSize: 12,
    fontWeight: "600",
    color: "#5F7DB5",
  },

  // Create account button
  signupButton: {
    height: 50,
    borderRadius: 25,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#1272EA",
  },
  signupButtonText: {
    marginLeft: 10,
    fontSize: 15,
    fontWeight: "700",
    color: "#0B2A7A",
  },
});