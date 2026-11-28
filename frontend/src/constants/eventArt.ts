import type { ImageSourcePropType } from "react-native";

import { imgUrl } from "../services/api";
import type { EventCategory } from "../services/types";

/** Built-in banner artwork. An event stores one of these as image_url = "asset:<key>". */
export const EVENT_ART: Record<string, { label: string; source: ImageSourcePropType }> = {
  tech: { label: "Tech", source: require("../../assets/images/events/tech.jpg") },
  ai: { label: "AI", source: require("../../assets/images/events/ai.jpg") },
  cyber: { label: "Cyber", source: require("../../assets/images/events/cyber.jpg") },
  hack: { label: "Hackathon", source: require("../../assets/images/events/hack.jpg") },
  seminar: { label: "Seminar", source: require("../../assets/images/events/seminar.jpg") },
  sports: { label: "Sports", source: require("../../assets/images/events/sports.jpg") },
  society: { label: "Society", source: require("../../assets/images/events/society.jpg") },
  career: { label: "Career", source: require("../../assets/images/events/career.jpg") },
  arts: { label: "Arts", source: require("../../assets/images/events/arts.jpg") },
};

export const CATEGORY_ART: Record<EventCategory, string> = { seminar: "seminar", sports: "sports", society: "society", career: "career" };

/** The picture to show behind an event: its own photo / artwork, or a default for its category. */
export function eventImage(e: { image_url: string | null; category: EventCategory }): ImageSourcePropType {
  const u = e.image_url;
  if (u?.startsWith("asset:")) {
    const art = EVENT_ART[u.slice(6)];
    if (art) return art.source;
  } else if (u) {
    const url = imgUrl(u);
    if (url) return { uri: url };
  }
  return EVENT_ART[CATEGORY_ART[e.category]].source;
}
