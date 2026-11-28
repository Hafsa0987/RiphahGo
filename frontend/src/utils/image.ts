/** Opens the gallery and returns a "data:image/..;base64,..." string (or null if cancelled). square = crop to 1:1 (profile photos). */
export async function pickImageBase64(opts: { square?: boolean } = {}): Promise<{ uri: string; dataUri: string } | null> {
  // Loaded only when needed, so the app still opens if this build has no image-picker module yet
  let ImagePicker: typeof import("expo-image-picker");
  try {
    ImagePicker = require("expo-image-picker");
  } catch {
    throw new Error("Photo upload needs a rebuild of the app. Run: npx expo run:android");
  }
  const r = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: opts.square ? 0.6 : 0.5,
    base64: true,
    allowsEditing: !!opts.square,
    aspect: opts.square ? [1, 1] : undefined,
  });
  if (r.canceled || !r.assets?.[0]?.base64) return null;
  const a = r.assets[0];
  return { uri: a.uri, dataUri: `data:${a.mimeType ?? "image/jpeg"};base64,${a.base64}` };
}
