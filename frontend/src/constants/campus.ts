import type { ImageSourcePropType } from "react-native";

/** Photo of the campus used as a header/thumbnail wherever a building has no picture of its own. */
export const CAMPUS_PHOTO: ImageSourcePropType = require("../../assets/images/image copy.png");

/**
 * When you have the official campus map picture, save it as assets/images/campus-map.png and replace the line below with:
 *   export const MAP_IMAGE: ImageSourcePropType | null = require("../../assets/images/campus-map.png");
 * The buildings are then drawn on top of it using the map_x / map_y / map_w / map_h percentages stored in the
 * `buildings` table (0-100, measured from the top-left corner of the image).
 */
export const MAP_IMAGE: ImageSourcePropType | null = null;

/** Where the walking route starts (percent of the map). */
export const GATE = { x: 50, y: 95 };
/** Horizontal walkways of the placeholder layout (percent from the top). Only used for drawing the route. */
export const CORRIDORS = [41, 64];
export const AVENUE_X = 50;

export const BUILDING_CATEGORIES: { key: string; label: string; color: string; icon: string }[] = [
  { key: "academic", label: "Academic", color: "#1272EA", icon: "school" },
  { key: "library", label: "Library", color: "#7C3AED", icon: "library" },
  { key: "food", label: "Food", color: "#F59E0B", icon: "restaurant" },
  { key: "mosque", label: "Prayer", color: "#0E9F6E", icon: "moon" },
  { key: "admin", label: "Admin", color: "#0EA5E9", icon: "business" },
  { key: "sports", label: "Sports", color: "#16A34A", icon: "football" },
  { key: "medical", label: "Medical", color: "#E11D48", icon: "medkit" },
  { key: "parking", label: "Parking", color: "#6B7280", icon: "car" },
];
export const catMeta = (k: string) => BUILDING_CATEGORIES.find((c) => c.key === k) ?? BUILDING_CATEGORIES[0];

/* ---------- University pictures (assets/images/campus) ----------
   Key = building `code` from the database. The first picture is shown first; swipe for the rest.
   To change a picture, just swap the file name below. Buildings that are not listed use CAMPUS_PHOTO. */
export const BUILDING_PHOTOS: Record<string, ImageSourcePropType[]> = {
  "A-BLOCK": [require("../../assets/images/campus/a-block-front.jpg"), require("../../assets/images/campus/a-block-corridor.jpg"), require("../../assets/images/campus/a-block-second-floor.jpg")],
  "B-BLOCK": [require("../../assets/images/campus/b-block-back.jpg"), require("../../assets/images/campus/b-block-corridor.jpg"), require("../../assets/images/campus/b-block-basement.jpg")],
  LIBRARY: [require("../../assets/images/campus/library.jpg"), require("../../assets/images/campus/library-inside.jpg")],
  CAFE: [require("../../assets/images/campus/cafeteria.jpg"), require("../../assets/images/campus/cafeteria-inside.jpg")],
  MASJID: [require("../../assets/images/campus/masjid.jpg")],
  ADMIN: [require("../../assets/images/campus/reception.jpg"), require("../../assets/images/campus/bank.jpg")],
  SPORTS: [require("../../assets/images/campus/sports-ground.jpg")],
  MEDICAL: [require("../../assets/images/campus/medical.jpg")],
  PARKING: [require("../../assets/images/campus/parking-student.jpg"), require("../../assets/images/campus/parking-faculty.jpg"), require("../../assets/images/campus/parking-executive.jpg")],
};

/** Photos used next to the walking directions. */
export const MAIN_GATE_PHOTO: ImageSourcePropType = require("../../assets/images/campus/main-gate.jpg");
export const RECEPTION_PHOTO: ImageSourcePropType = require("../../assets/images/campus/reception.jpg");

/** Pictures of a building from the app's own assets (never empty). */
export const buildingPhotos = (code: string): ImageSourcePropType[] => BUILDING_PHOTOS[code] ?? [CAMPUS_PHOTO];

/* ---------- Lost & Found pictures (assets/images/lostfound) ----------
   Used when an item has no photo of its own: the first word that matches the item title wins. */
const LOST_PHOTOS: { words: string[]; image: ImageSourcePropType }[] = [
  { words: ["wallet", "purse"], image: require("../../assets/images/lostfound/wallet.jpg") },
  { words: ["bottle", "flask", "tumbler"], image: require("../../assets/images/lostfound/bottle.jpg") },
  { words: ["geometry", "pouch", "pencil", "pencil case", "stationery"], image: require("../../assets/images/lostfound/geometry.jpg") },
  { words: ["iphone", "phone", "mobile"], image: require("../../assets/images/lostfound/mobile.jpg") },
];
export const lostItemPhoto = (title: string): ImageSourcePropType | null => {
  const t = title.toLowerCase();
  return LOST_PHOTOS.find((p) => p.words.some((w) => t.includes(w)))?.image ?? null;
};
