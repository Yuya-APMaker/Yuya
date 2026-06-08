import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#050505",
        panel: "#151515",
        line: "#2a251b",
        champagne: "#e8d199",
        gold: "#c9a852"
      },
      boxShadow: {
        glow: "0 24px 80px rgba(201, 168, 82, 0.16)"
      }
    }
  },
  plugins: []
};

export default config;
