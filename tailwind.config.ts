import type { Config } from "tailwindcss";

export default {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: { extend: { colors: { navy: "#14336E", brand: "#1958A5", interactive: "#1C79C7", highlight: "#F8D91D" } } },
  plugins: []
} satisfies Config;
