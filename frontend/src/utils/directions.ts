import { WING_SIDE, floorName } from "../constants/floorPlans";

export type RoomPlace = { wing: "A" | "B"; floor: number; number: number };

/** Number of rooms on each floor of each wing (from the university's directory board). */
const ROOMS_ON_FLOOR: Record<"A" | "B", Record<number, number>> = {
  A: { 0: 20, 1: 19, 2: 17 },
  B: { 0: 17, 1: 15, 2: 15 },
};

/** "A-210" -> wing A, first floor, room 10.  "B-001" -> wing B, basement.  "B-303 (B)" works too. */
export function parseRoomCode(code: string): RoomPlace | null {
  const m = /^\s*([AB])\s*-?\s*(\d)(\d{2})/i.exec(code);
  if (!m) return null;
  return { wing: m[1].toUpperCase() as "A" | "B", floor: Number(m[2]), number: Number(m[3]) };
}

export const isMainBuilding = (buildingCode?: string | null) => buildingCode === "A-BLOCK" || buildingCode === "B-BLOCK";

/** Where along the wing the room is. Numbers start at the lobby end, run to the far end, then come back. */
function wherePhrase(p: RoomPlace): string {
  const total = ROOMS_ON_FLOOR[p.wing][p.floor];
  if (!total || total < 2) return "";
  const f = Math.min(1, Math.max(0, (p.number - 1) / (total - 1)));
  if (f <= 0.25) return "Your room is in the first part of the wing, close to the central lobby.";
  if (f <= 0.5) return "Keep walking along the wing - your room is in the middle part.";
  if (f <= 0.85) return "Keep walking to the far end of the wing - your room is near the end.";
  return "Your room is on the way back, close to the central lobby again.";
}

export type IndoorInfo = { place: RoomPlace; steps: string[] };

/** Floor- and wing-aware directions inside the academic building. Returns null for rooms that are not A/B-numbered. */
export function indoorDirections(room: { code: string; name: string | null }): IndoorInfo | null {
  const place = parseRoomCode(room.code);
  if (!place) return null;
  const side = WING_SIDE[place.wing];
  const steps: string[] = [];
  steps.push("Enter the main building and walk to the central lobby (reception, stairs and lift).");
  if (place.floor === 1) steps.push("The Ground Floor is the entrance level, so you do not need to change floors.");
  else if (place.floor === 0) steps.push("Take the stairs or lift in the central lobby DOWN to the Basement.");
  else steps.push(`Take the stairs or lift in the central lobby UP to the ${floorName(place.floor)}${place.floor === 3 ? " (floor above the First Floor)" : ""}.`);
  steps.push(`Turn ${side.toUpperCase()} to enter Wing ${place.wing}.`);
  const where = wherePhrase(place);
  if (where) steps.push(where);
  steps.push(`Look for the door sign ${room.code}${room.name ? ` (${room.name})` : ""}.`);
  return { place, steps };
}
