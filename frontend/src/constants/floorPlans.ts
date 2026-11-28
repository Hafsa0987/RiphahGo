import type { ImageSourcePropType } from "react-native";

/* The academic building (Gulberg Greens Campus) is one V-shaped building:
   Wing A = the LEFT arm, Wing B = the RIGHT arm, joined by the central lobby (reception, stairs and lift).
   Seen from the front entrance. Change WING_SIDE if the wings are ever the other way round. */
export const WING_SIDE: Record<"A" | "B", "left" | "right"> = { A: "left", B: "right" };

/** The three-level floor map picture (assets/images/campus/three-level-floor-map.jpg, 1024 x 1470 px). */
export const FLOOR_MAP_IMAGE: ImageSourcePropType = require("../../assets/images/campus/three-level-floor-map.jpg");
export const FLOOR_MAP_ASPECT = 1024 / 1470;

/** One tappable floor of the map. `top` and `height` are fractions of the picture's height (where the floor sits in the picture). */
export type FloorArea = {
  no: number; key: string; label: string; top: number; height: number;
  photo: ImageSourcePropType;   // picture shown when the floor is opened
  plan: ImageSourcePropType;    // this floor cut out of the three-level map
  planAspect: number;           // width / height of `plan`
  blurb: string;
};

export const FLOOR_AREAS: FloorArea[] = [
  { no: 2, key: "first", label: "First Floor", top: 498 / 1470, height: 470 / 1470,
    photo: require("../../assets/images/campus/floor-photo-first.jpg"), plan: require("../../assets/images/campus/floor-map-first.jpg"), planAspect: 1012 / 470,
    blurb: "Principal and HOD offices, classrooms, programming and system labs, exam branch, finance office and daycare." },
  { no: 1, key: "ground", label: "Ground Floor", top: 6 / 1470, height: 481 / 1470,
    photo: require("../../assets/images/campus/floor-photo-ground.jpg"), plan: require("../../assets/images/campus/floor-map-ground.jpg"), planAspect: 1012 / 481,
    blurb: "Main entrance and reception, admission office, library, medical and science labs, and the Director Campus office." },
  { no: 0, key: "basement", label: "Basement", top: 979 / 1470, height: 478 / 1470,
    photo: require("../../assets/images/campus/floor-photo-basement.jpg"), plan: require("../../assets/images/campus/floor-map-basement.jpg"), planAspect: 1012 / 478,
    blurb: "Cafeteria, classrooms, computer, hardware and language labs, and faculty offices." },
];

export const floorArea = (no: number) => FLOOR_AREAS.find((a) => a.no === no) ?? null;

/** Floors shown in the floor selector. */
export const FLOORS: { no: number; label: string }[] = [
  { no: 0, label: "Basement" },
  { no: 1, label: "Ground" },
  { no: 2, label: "First" },
  { no: 3, label: "Second" },
];

export const floorName = (no: number) => (no === 0 ? "Basement" : no === 1 ? "Ground Floor" : no === 2 ? "First Floor" : no === 3 ? "Second Floor" : `Floor ${no}`);
