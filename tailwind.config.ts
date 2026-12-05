import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Church red (from the logo) for buttons, the current page, focus and highlights.
        brand: { 50: "#fdeaec", 100: "#fbd5da", 200: "#f7aab3", 300: "#f08a93", 400: "#ff5a66", 500: "#e30613", 600: "#d4101c", 700: "#b8000c", 800: "#a8000d", 900: "#7d000a" },
        // NOTE: the default blue-grey "slate" is replaced with warm neutrals so greys sit comfortably beside the red.
        slate: { 50: "#fbf6f5", 100: "#f5ecec", 200: "#eadfe0", 300: "#d9cacc", 400: "#b3a1a4", 500: "#7a6a6e", 600: "#65565a", 700: "#4d3f43", 800: "#3a2a2e", 900: "#2b1013" },
      },
    },
  },
  plugins: [],
} satisfies Config;
