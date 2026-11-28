import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef } from "react";
import {
    Animated,
    Easing,
    Image,
    ImageBackground,
    Pressable,
    StatusBar,
    StyleSheet,
    Text,
    View,
} from "react-native";

// Loading line sizes (used for the animation math)
const TRACK_WIDTH = 130;
const BAR_WIDTH = 40;

export default function SplashScreen() {
  const loadingAnimation = useRef(new Animated.Value(0)).current;
  const fadeIn = useRef(new Animated.Value(0)).current;
  const riseUp = useRef(new Animated.Value(20)).current;

  // Logo animations: pop-in when the app opens, breathing glow, and a coin flip when the logo is tapped
  const popIn = useRef(new Animated.Value(0)).current;   // 0 -> 1 : logo scales in
  const glow = useRef(new Animated.Value(0)).current;    // 0 <-> 1 : soft breathing glow
  const flip = useRef(new Animated.Value(0)).current;    // 0 = front, 1 = back (both sides show the Riphah logo)
  const lift = useRef(new Animated.Value(0)).current;    // 0 -> 1 -> 0 : the logo lifts up while it turns
  const side = useRef(0);
  const turning = useRef(false);

  const flipLogo = () => {
    if (turning.current) return;
    turning.current = true;
    side.current = side.current === 0 ? 1 : 0;
    Animated.parallel([
      Animated.timing(flip, { toValue: side.current, duration: 850, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
      Animated.sequence([
        Animated.timing(lift, { toValue: 1, duration: 330, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(lift, { toValue: 0, duration: 520, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ]),
    ]).start(() => { turning.current = false; });
  };

  useEffect(() => {
    // the logo pops in with a small bounce, then its glow starts to breathe
    Animated.spring(popIn, { toValue: 1, friction: 6, tension: 70, delay: 250, useNativeDriver: true }).start();
    Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    ).start();

    Animated.parallel([
      Animated.timing(fadeIn, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      }),
      Animated.timing(riseUp, {
        toValue: 0,
        duration: 900,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    // Loading line moves edge to edge and back
    Animated.loop(
      Animated.sequence([
        Animated.timing(loadingAnimation, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(loadingAnimation, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, []);

  const frontTurn = flip.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] });
  const backTurn = flip.interpolate({ inputRange: [0, 1], outputRange: ["180deg", "360deg"] });
  const liftScale = lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] });
  const popScale = popIn.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] });
  const glowScale = glow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] });
  const glowOpacity = glow.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1] });

  const loadingTranslate = loadingAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, TRACK_WIDTH - BAR_WIDTH],
  });

  return (
    <View style={splash.container}>
      <StatusBar barStyle="light-content" />
      <ImageBackground
        source={require("../../../assets/images/image copy.png")}
        style={splash.background}
        resizeMode="cover"
      >
        <LinearGradient
          colors={[
            "rgba(8, 60, 140, 0.60)",
            "rgba(10, 70, 165, 0.82)",
            "rgba(6, 40, 110, 0.97)",
          ]}
          locations={[0, 0.5, 1]}
          style={splash.overlay}
        >
          <View style={splash.topDot} />

          <Animated.View
            style={[
              splash.content,
              { opacity: fadeIn, transform: [{ translateY: riseUp }] },
            ]}
          >
            <Animated.View style={[splash.logoWrapper, { opacity: popIn, transform: [{ scale: popScale }] }]}>
              <Animated.View style={[splash.logoGlow, { opacity: glowOpacity, transform: [{ scale: glowScale }] }]} />
              <Pressable onPress={flipLogo} hitSlop={16} accessibilityRole="button" accessibilityLabel="Riphah logo. Tap to flip it.">
                <Animated.View style={[splash.flipBox, { transform: [{ perspective: 900 }, { scale: liftScale }] }]}>
                  {/* front: the Riphah logo */}
                  <Animated.View style={[splash.logoRing, splash.face, { transform: [{ perspective: 900 }, { rotateY: frontTurn }] }]}>
                    <View style={splash.logoClip}>
                      <Image
                        source={require("../../../assets/images/Riphah-Logo.jpg")}
                        style={splash.logo}
                        resizeMode="contain"
                      />
                    </View>
                  </Animated.View>
                  {/* back: the same Riphah International University logo, so both sides of the flip show the logo */}
                  <Animated.View style={[splash.logoRing, splash.face, { transform: [{ perspective: 900 }, { rotateY: backTurn }] }]}>
                    <View style={splash.logoClip}>
                      <Image
                        source={require("../../../assets/images/Riphah-Logo.jpg")}
                        style={splash.logo}
                        resizeMode="contain"
                      />
                    </View>
                  </Animated.View>
                </Animated.View>
              </Pressable>
            </Animated.View>

            <Text style={splash.appName}>RiphahGo</Text>
            <Text style={splash.subTitle}>Campus Guide</Text>
            <Text style={splash.tagline}>
              Everything Riphah, in your pocket.
            </Text>

            <View style={splash.loadingContainer}>
              <View style={splash.loadingTrack} />
              <Animated.View
                style={[
                  splash.loadingProgress,
                  { transform: [{ translateX: loadingTranslate }] },
                ]}
              />
            </View>
          </Animated.View>

          <View style={splash.bottomContainer}>
            <Text style={splash.universityText}>
              RIPHAH INTERNATIONAL UNIVERSITY
            </Text>
            <Text style={splash.motto}>Learn • Grow • Belong</Text>
            <View style={splash.versionRow}>
              <View style={splash.versionDot} />
              <Text style={splash.versionText}>v2.0</Text>
            </View>
          </View>
        </LinearGradient>
      </ImageBackground>
    </View>
  );
}

const splash = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#083C8C" },
  background: { flex: 1 },
  overlay: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { alignItems: "center" },

  topDot: {
    position: "absolute",
    top: 75,
    right: 28,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#FFFFFF",
    opacity: 0.6,
  },

  logoWrapper: {
    width: 190,
    height: 190,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  logoGlow: {
    position: "absolute",
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: "rgba(255, 255, 255, 0.16)",
  },
  logoRing: {
    width: 146,
    height: 146,
    borderRadius: 73,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#F5B700",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 10,
  },
  flipBox: { width: 146, height: 146 },
  face: { position: "absolute", top: 0, left: 0, backfaceVisibility: "hidden" },
  logoBack: { overflow: "hidden", backgroundColor: "#0B2A7A" },
  logoBackFill: { width: 140, height: 140, borderRadius: 70, alignItems: "center", justifyContent: "center" },
  badgeText: { fontSize: 50, fontWeight: "800", color: "#FFFFFF", letterSpacing: -1 },
  badgeSub: { marginTop: 2, fontSize: 9, fontWeight: "700", color: "#F5B700", letterSpacing: 1.4 },
  logoClip: {
    width: 134,
    height: 134,
    borderRadius: 67,
    overflow: "hidden",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  logo: { width: 142, height: 142 },

  appName: {
    fontSize: 38,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: -0.5,
  },
  subTitle: {
    marginTop: 2,
    fontSize: 16,
    fontWeight: "600",
    color: "#F5B700",
    letterSpacing: 1.5,
  },
  tagline: {
    marginTop: 14,
    fontSize: 13,
    color: "rgba(255, 255, 255, 0.85)",
    letterSpacing: 0.3,
  },

  loadingContainer: {
    width: TRACK_WIDTH,
    height: 5,
    marginTop: 30,
    justifyContent: "center",
    overflow: "hidden",
    borderRadius: 4,
  },
  loadingTrack: {
    position: "absolute",
    width: "100%",
    height: 4,
    borderRadius: 4,
    backgroundColor: "rgba(255, 255, 255, 0.25)",
  },
  loadingProgress: {
    position: "absolute",
    left: 0,
    width: BAR_WIDTH,
    height: 4,
    borderRadius: 4,
    backgroundColor: "#F5B700",
  },

  bottomContainer: { position: "absolute", bottom: 38, alignItems: "center" },
  universityText: {
    fontSize: 11,
    fontWeight: "600",
    color: "rgba(255, 255, 255, 0.9)",
    letterSpacing: 1,
    textAlign: "center",
  },
  motto: {
    marginTop: 5,
    fontSize: 10,
    color: "#F5B700",
    letterSpacing: 1.2,
  },
  versionRow: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  versionDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#F5B700",
    marginRight: 5,
  },
  versionText: {
    fontSize: 10,
    color: "rgba(255, 255, 255, 0.7)",
    fontWeight: "500",
  },
});