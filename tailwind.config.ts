import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F7F6F2", ink: "#242421", crimson: "#A83232", stone: "#D9D5CC",
        sand: "#E9E5DD", moss: "#47765B", amber: "#C18B42"
      },
      boxShadow: { soft: "0 14px 45px rgba(36,36,33,.06)" },
      fontFamily: { sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"] }
    }
  },
  plugins: []
};
export default config;
