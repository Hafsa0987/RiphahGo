// Page background colour = the illustration's background colour.
// If you still see a faint square, adjust these two lines (keep them matching).
export const IMAGE_BG = "#F6FAFF";
export const IMAGE_BG_RGB = "246, 250, 255";

// Dot indicator look
export const DOT_SIZE = 10;
export const DOT_ACTIVE_WIDTH = 28;
export const DOT_COLOR = "#BCD6F7";
export const DOT_ACTIVE_COLOR = "#1D5FE0";

/* ONBOARDING SLIDES
   To add another slide later, just add one more object here.
   The dots update automatically. */
export type Slide = {
  id: string;
  image: any;
  titleStart: string;
  titleBlue: string;
  subtitle: string;
  // true = title/subtitle above the image (like the "Stay updated" design)
  textOnTop?: boolean;
};

export const SLIDES: Slide[] = [
  {
    id: "1",
    image: require("../../assets/images/image copy 2.png"),
    titleStart: "Never miss a ",
    titleBlue: "class",
    subtitle:
      "View your schedule, get reminders and stay on track with your classes.",
  },
  {
    id: "2",
    image: require("../../assets/images/image copy 3.png"),
    titleStart: "Find your way around ",
    titleBlue: "campus",
    subtitle:
      "Explore buildings, classrooms, facilities and more with our interactive campus map.",
  },
  {
    id: "3",
    image: require("../../assets/images/image copy 4.png"),
    titleStart: "Stay updated and recover ",
    titleBlue: "lost items",
    subtitle:
      "Get the latest news, events, announcements and help find lost items.",
    textOnTop: true,
  },
];
