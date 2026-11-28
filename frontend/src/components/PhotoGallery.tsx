import { useState } from "react";
import { Image, ImageSourcePropType, NativeScrollEvent, NativeSyntheticEvent, ScrollView, View } from "react-native";

/** A swipeable row of pictures with small dots. Fills the width of its parent. */
export function PhotoGallery({ photos, height = 180, radius = 16, children }: { photos: ImageSourcePropType[]; height?: number; radius?: number; children?: React.ReactNode }) {
  const [w, setW] = useState(0);
  const [page, setPage] = useState(0);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (w > 0) setPage(Math.round(e.nativeEvent.contentOffset.x / w));
  };
  return (
    <View style={{ height, borderRadius: radius, overflow: "hidden" }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 ? (
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={16} scrollEnabled={photos.length > 1}>
          {photos.map((p, i) => <Image key={i} source={p} style={{ width: w, height }} resizeMode="cover" />)}
        </ScrollView>
      ) : null}
      {children}
      {photos.length > 1 ? (
        <View pointerEvents="none" style={{ position: "absolute", top: 10, right: 10, flexDirection: "row", backgroundColor: "#00000055", borderRadius: 10, paddingHorizontal: 7, paddingVertical: 5 }}>
          {photos.map((_, i) => <View key={i} style={{ width: 6, height: 6, borderRadius: 3, marginHorizontal: 2.5, backgroundColor: i === page ? "#fff" : "#ffffff77" }} />)}
        </View>
      ) : null}
    </View>
  );
}
