# Krishi Sahayak — Frontend Design System

## Design goals (from report)

- **Farmer-first**: Icon-first screens, voice + multilingual support (Phase 2).
- **Fast & reliable**: PWA / offline-first (Vite PWA, Workbox caching).
- **Accessible**: WCAG AA baseline, large tappable controls (≥44px), focus-visible, motion-safe.
- **Trustworthy**: ML outputs with confidence + step-by-step actions; LLM as interpretation layer only.
- **Modular**: Tokenized design system, component library under `src/components/ui`, `farm`, `disease`.

## Visual tokens (Tailwind + CSS)

- **Colors**: Earthy greens + high-contrast accent. `primary.*`, `accent` (DEFAULT, hover, dim), `glass` (DEFAULT, strong, border), `surface` (base, muted).
- **Typography**: `font-sans` (Outfit), `text-display`, `text-heading`, `text-body`, `text-small`.
- **Spacing**: `tap` (44px for touch targets), `bento` (1.5rem).
- **Motion**: `duration-micro` (40ms), `duration-fast` (150ms); `prefers-reduced-motion` respected.
- **Glass**: `card-glass`, `card-glass-strong`, `backdrop-blur-glass`, `shadow-glass`, `rounded-glass`, `rounded-card`.

## Component structure

```
src/components/
  ui/       Button, Card, Form (Label, Input, Select, Textarea), Modal, Toast, Upload
  farm/     FarmCard, FarmForm
  disease/  ImageUploader, DiseaseResult
  VoiceInput.tsx  (Phase 2: AssemblyAI)
```

## Pages

Landing, Login (phone OTP ready), SignUp, Onboarding (farm profile), Dashboard (bento), Crop Recommendation, Disease Detection, Ask AI (chat + history), Farm Logs, Settings & Help, 404.

## PWA

- Manifest: name, short_name, theme_color, background_color, icons, standalone.
- Workbox: CacheFirst for fonts, NetworkFirst for `/api/*` with 5min cache.
- `registerType: "autoUpdate"`, devOptions enabled for local testing.

## Backend

All API calls go to FastAPI backend via Vite proxy `/api` → `http://127.0.0.1:8000`. No backend changes required; backend remains FastAPI Python only.
