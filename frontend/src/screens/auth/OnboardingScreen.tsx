import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Image,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  DOT_ACTIVE_COLOR,
  DOT_ACTIVE_WIDTH,
  DOT_COLOR,
  DOT_SIZE,
  IMAGE_BG,
  IMAGE_BG_RGB,
  Slide,
  SLIDES,
} from "../../constants/onboarding";

/* ONBOARDING PAGER
   - swipe left/right between slides
   - dots stretch and fade smoothly while you drag
   - Next button scrolls to the next slide
   - Skip jumps to login */
export default function OnboardingScreen({
  onFinish,
}: {
  onFinish: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  // Space above Skip: safe area, or the status bar height as a fallback
  const topPad = Math.max(insets.top, StatusBar.currentHeight ?? 0) + 8;

  const listRef = useRef<any>(null);
  const [listHeight, setListHeight] = useState(0);
  const [index, setIndex] = useState(0);

  // scrollX follows the finger. It drives the dots and the image parallax.
  const scrollX = useRef(new Animated.Value(0)).current;

  const headerAnim = useRef(new Animated.Value(0)).current;
  const footerAnim = useRef(new Animated.Value(0)).current;
  const floatY = useRef(new Animated.Value(0)).current;

  const isLast = index === SLIDES.length - 1;

  useEffect(() => {
    // Header and footer fade in once when the screen opens
    Animated.stagger(150, [
      Animated.timing(headerAnim, {
        toValue: 1,
        duration: 650,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(footerAnim, {
        toValue: 1,
        duration: 650,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    // Illustration floats gently
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatY, {
          toValue: -5,
          duration: 2200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(floatY, {
          toValue: 0,
          duration: 2200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, []);

  // Fade + slide-up helper
  const reveal = (anim: Animated.Value, distance = 20) => ({
    opacity: anim,
    transform: [
      {
        translateY: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [distance, 0],
        }),
      },
    ],
  });

  // Update which slide we are on when a swipe finishes
  const handleMomentumEnd = (e: any) => {
    const newIndex = Math.round(e.nativeEvent.contentOffset.x / width);
    setIndex(newIndex);
  };

  const handleNext = () => {
    if (isLast) {
      onFinish();
    } else {
      listRef.current?.scrollToOffset({
        offset: (index + 1) * width,
        animated: true,
      });
    }
  };

  const handleSkip = () => onFinish();

  return (
    <View
      style={[
        onboard.container,
        { backgroundColor: IMAGE_BG, paddingTop: topPad },
      ]}
    >
      <StatusBar barStyle="dark-content" />

      {/* SKIP button, top right */}
      <Animated.View style={[onboard.header, { opacity: headerAnim }]}>
        <TouchableOpacity
          onPress={handleSkip}
          hitSlop={12}
          style={onboard.skipButton}
        >
          <Text style={onboard.skip}>Skip</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* SWIPEABLE SLIDES */}
      <View
        style={onboard.pagerArea}
        onLayout={(e) => setListHeight(e.nativeEvent.layout.height)}
      >
        {listHeight > 0 && (
          <Animated.FlatList
            ref={listRef}
            data={SLIDES}
            keyExtractor={(item: Slide) => item.id}
            horizontal
            pagingEnabled
            bounces={false}
            showsHorizontalScrollIndicator={false}
            onScroll={Animated.event(
              [{ nativeEvent: { contentOffset: { x: scrollX } } }],
              { useNativeDriver: false },
            )}
            scrollEventThrottle={16}
            onMomentumScrollEnd={handleMomentumEnd}
            getItemLayout={(_: any, i: number) => ({
              length: width,
              offset: width * i,
              index: i,
            })}
            renderItem={({
              item,
              index: i,
            }: {
              item: Slide;
              index: number;
            }) => (
              <SlidePage
                slide={item}
                i={i}
                width={width}
                height={listHeight}
                scrollX={scrollX}
                floatY={floatY}
              />
            )}
          />
        )}
      </View>

      {/* DOTS + NEXT BUTTON */}
      <Animated.View
        style={[
          onboard.footer,
          { paddingBottom: Math.max(insets.bottom, 16) + 20 },
          reveal(footerAnim, 16),
        ]}
      >
        <View style={onboard.dotsRow}>
          {SLIDES.map((_, i) => {
            const inputRange = [(i - 1) * width, i * width, (i + 1) * width];

            // The active dot stretches into a pill, the others shrink back
            const dotWidth = scrollX.interpolate({
              inputRange,
              outputRange: [DOT_SIZE, DOT_ACTIVE_WIDTH, DOT_SIZE],
              extrapolate: "clamp",
            });
            const dotColor = scrollX.interpolate({
              inputRange,
              outputRange: [DOT_COLOR, DOT_ACTIVE_COLOR, DOT_COLOR],
              extrapolate: "clamp",
            });

            return (
              <Animated.View
                key={i}
                style={[
                  onboard.dot,
                  { width: dotWidth, backgroundColor: dotColor },
                ]}
              />
            );
          })}
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleNext}
          style={onboard.nextShadow}
        >
          <LinearGradient
            colors={["#2F7BFF", "#1750D8"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={onboard.nextButton}
          >
            <Text style={onboard.nextText}>
              {isLast ? "Get Started" : "Next"}
            </Text>
            <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

/* ONE SLIDE (image + title + subtitle)
   The image slides a little slower than the page (parallax),
   and the text fades as you swipe away from it. */
type SlidePageProps = {
  slide: Slide;
  i: number;
  width: number;
  height: number;
  scrollX: Animated.Value;
  floatY: Animated.Value;
};

function SlidePage({
  slide,
  i,
  width,
  height,
  scrollX,
  floatY,
}: SlidePageProps) {
  const solid = `rgba(${IMAGE_BG_RGB}, 1)`;
  const clear = `rgba(${IMAGE_BG_RGB}, 0)`;

  const inputRange = [(i - 1) * width, i * width, (i + 1) * width];

  // Image drifts sideways a bit while swiping
  const imageShift = scrollX.interpolate({
    inputRange,
    outputRange: [width * 0.25, 0, -width * 0.25],
    extrapolate: "clamp",
  });
  const imageScale = scrollX.interpolate({
    inputRange,
    outputRange: [0.85, 1, 0.85],
    extrapolate: "clamp",
  });

  // Text fades out/in as the page leaves/arrives
  const textOpacity = scrollX.interpolate({
    inputRange,
    outputRange: [0, 1, 0],
    extrapolate: "clamp",
  });

  return (
    <View
      style={{
        width,
        height,
        // column-reverse puts the text block above the image
        flexDirection: slide.textOnTop ? "column-reverse" : "column",
      }}
    >
      {/* IMAGE AREA */}
      <View style={onboard.imageArea}>
        <Animated.View
          style={[
            onboard.imageSquare,
            { transform: [{ translateX: imageShift }, { scale: imageScale }] },
          ]}
        >
          {/* inner view holds the gentle floating motion */}
          <Animated.View
            style={{ flex: 1, transform: [{ translateY: floatY }] }}
          >
            <Image
              source={slide.image}
              style={onboard.image}
              resizeMode="cover"
            />

            {/* Edge fades: melt the picture's edges into the page colour */}
            <LinearGradient
              colors={[solid, clear]}
              style={[onboard.fadeV, { top: 0 }]}
              pointerEvents="none"
            />
            <LinearGradient
              colors={[clear, solid]}
              style={[onboard.fadeV, { bottom: 0 }]}
              pointerEvents="none"
            />
            <LinearGradient
              colors={[solid, clear]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[onboard.fadeH, { left: 0 }]}
              pointerEvents="none"
            />
            <LinearGradient
              colors={[clear, solid]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[onboard.fadeH, { right: 0 }]}
              pointerEvents="none"
            />
          </Animated.View>
        </Animated.View>
      </View>

      {/* TITLE + SUBTITLE */}
      <Animated.View
        style={[
          onboard.textBlock,
          slide.textOnTop && onboard.textBlockTop,
          { opacity: textOpacity },
        ]}
      >
        <Text style={onboard.title}>
          {slide.titleStart}
          <Text style={onboard.titleBlue}>{slide.titleBlue}</Text>
        </Text>
        <Text style={onboard.subtitle}>{slide.subtitle}</Text>
      </Animated.View>
    </View>
  );
}

const onboard = StyleSheet.create({
  container: { flex: 1 },

  header: {
    height: 44,
    alignItems: "flex-end",
    justifyContent: "center",
    paddingHorizontal: 22,
  },
  skipButton: {
    paddingVertical: 7,
    paddingHorizontal: 18,
    borderRadius: 18,
    backgroundColor: "rgba(29, 95, 224, 0.10)",
  },
  skip: { fontSize: 15, fontWeight: "600", color: "#1D5FE0" },

  pagerArea: { flex: 1 },

  imageArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  imageSquare: {
    height: "100%",
    aspectRatio: 1,
    maxWidth: "100%",
  },
  image: { width: "100%", height: "100%" },

  fadeV: { position: "absolute", left: 0, right: 0, height: 36 },
  fadeH: { position: "absolute", top: 0, bottom: 0, width: 36 },

  textBlock: {
    alignItems: "center",
    paddingHorizontal: 28,
    paddingTop: 8,
  },
  textBlockTop: {
    paddingTop: 28,
    paddingBottom: 12,
  },
  title: {
    fontSize: 34,
    fontWeight: "800",
    color: "#0B2A7A",
    textAlign: "center",
    letterSpacing: -0.8,
  },
  titleBlue: { color: "#1D5FE0" },
  subtitle: {
    marginTop: 10,
    fontSize: 16,
    lineHeight: 24,
    color: "#5F7DB5",
    textAlign: "center",
  },

  footer: {
    alignItems: "center",
    paddingHorizontal: 28,
    paddingTop: 20,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  dot: {
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    marginHorizontal: 5,
  },

  nextShadow: {
    width: "100%",
    borderRadius: 30,
    shadowColor: "#1D5FE0",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 8,
  },
  nextButton: {
    height: 56,
    borderRadius: 28,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  nextText: {
    fontSize: 17,
    fontWeight: "700",
    color: "#FFFFFF",
    marginRight: 8,
  },
});
