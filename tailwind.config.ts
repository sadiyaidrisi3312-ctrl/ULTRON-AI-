import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { colors: { ember: "#ff2a3d", silver: "#c9ccd4", mute: "#8b8e9b" } } },
  plugins: [],
};
export default config;
