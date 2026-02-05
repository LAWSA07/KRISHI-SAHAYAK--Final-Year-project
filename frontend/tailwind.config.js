/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      /* Design tokens: earthy dusk + saffron accents */
      colors: {
        primary: {
          50: "#eef8f1",
          100: "#d7efe0",
          200: "#b0dec3",
          300: "#7cc6a0",
          400: "#52ae7f",
          500: "#379366",
          600: "#2a7551",
          700: "#235f43",
          800: "#1e4c36",
          900: "#183a2a",
        },
        accent: {
          DEFAULT: "#f4b26a",
          hover: "#f1a24d",
          dim: "#ffd7a6",
        },
        glass: {
          DEFAULT: "rgba(18, 31, 30, 0.55)",
          strong: "rgba(24, 38, 36, 0.7)",
          border: "rgba(255, 255, 255, 0.14)",
        },
        surface: {
          muted: "#b2c1bc",
          base: "#eef7f2",
        },
      },
      fontFamily: {
        display: ["Bricolage Grotesque", "system-ui", "sans-serif"],
        sans: ["Manrope", "system-ui", "sans-serif"],
      },
      fontSize: {
        "display": ["clamp(2rem, 5vw, 3rem)", { lineHeight: "1.2" }],
        "heading": ["1.5rem", { lineHeight: "1.3" }],
        "body": ["1rem", { lineHeight: "1.6" }],
        "small": ["0.875rem", { lineHeight: "1.5" }],
      },
      spacing: {
        "tap": "44px",
        "bento": "1.5rem",
      },
      borderRadius: {
        "glass": "16px",
        "card": "12px",
      },
      boxShadow: {
        glass: "0 12px 30px -18px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.06) inset",
        accent: "0 10px 26px rgba(244, 178, 106, 0.35)",
        glow: "0 0 30px rgba(82, 174, 127, 0.35)",
      },
      backdropBlur: {
        glass: "12px",
        strong: "16px",
      },
      transitionDuration: {
        micro: "40ms",
        fast: "150ms",
      },
      animation: {
        "fade-in": "fadeIn 150ms ease-out",
        "slide-up": "slideUp 200ms ease-out",
        "float": "float 5s ease-in-out infinite",
      },
      keyframes: {
        fadeIn: { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        slideUp: { "0%": { opacity: "0", transform: "translateY(8px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
      },
    },
  },
  plugins: [],
};
