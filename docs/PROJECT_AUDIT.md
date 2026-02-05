# Krishi Sahayak – Project Audit (2/10 → 10/10)

## Executive Summary

**Current state: ~4/10** – Functional MVP with ML, AI, and PWA. Core features work. Visual polish and market-readiness gaps limit adoption.

**Target: 8–9/10** – Market-ready for Indian farmers, with polished UI, clear value proposition, and production-quality UX.

---

## Detailed Audit

### 1. Visual & UX (Current: 3/10)

| Gap | Impact | Fix |
|-----|--------|-----|
| Landing page generic | First impression weak | Hero section, farmer imagery, clear value prop |
| "Phase 2" text everywhere | Unprofessional | Remove or replace with real features |
| No Mandi Prices in quick actions | Feature buried | Add FarmCard for Mandi Prices |
| Nav wraps poorly on mobile | Poor mobile UX | Hamburger menu for small screens |
| Empty states plain | Low engagement | Illustrations, guidance, CTAs |
| No skeleton loaders | Perceived slowness | Loading skeletons for Crop/Disease/Ask |
| 404 minimal | Dead-end feeling | Friendly 404 with nav back |
| Meta/OG tags missing | Poor sharing, SEO | Add description, og:image |
| Language dropdown inactive | Broken promise | Remove or wire up i18n |
| Favicon generic | Brand recall | Agriculture-themed icon |

### 2. Logical & Functional (Current: 5/10)

| Gap | Impact | Fix |
|-----|--------|-----|
| Auth stub (fake OTP) | Trust issues | Demo mode + hide "Phase 2" |
| No route protection | Inconsistent UX | Optional: demo mode vs protected |
| Advisory log localStorage only | Data loss risk | Add backend sync when MongoDB set |
| RAG stub | Generic AI answers | Real knowledge base (Phase 2) |
| Mandi data source unclear | Transparency | Badge: AGMARKNET vs mock |
| No error boundary | App crash on error | React error boundary |
| Form validation weak | Wrong inputs accepted | Range hints, required indicators |
| No rate limiting | Abuse risk | Backend rate limit (Phase 2) |

### 3. Market Readiness (Current: 3/10)

| Gap | Impact | Fix |
|-----|--------|-----|
| README env outdated | Setup friction | Update GROQ, CROP_PRICE_DEV_MODE |
| No Privacy/Terms | Legal risk | Placeholder pages |
| No feedback mechanism | No user input | Contact/feedback link |
| No FAQ/Help | Support burden | Help section in Settings |
| Deployment docs minimal | Hard to ship | Add deploy section |
| No analytics | No insights | Placeholder for GA/Plausible |

### 4. Strengths to Keep

- ✅ ML pipeline (crop + disease)
- ✅ Groq first, Gemini fallback
- ✅ AGMARKNET first, mock fallback
- ✅ PWA + offline caching
- ✅ WCAG AA (44px targets, focus-visible)
- ✅ Voice input (AssemblyAI when key set)
- ✅ TanStack Query, hooks
- ✅ Mandi prices with state/district/crop filters

---

## Improvement Plan (One-Go Implementation)

1. **Landing**: Hero, remove Phase 2, farmer-focused CTA
2. **Dashboard**: Mandi Prices card, mobile nav, layout polish
3. **Meta tags**: description, og:image placeholder
4. **Empty states**: Icons, guidance, CTAs
5. **404**: Friendly page with nav
6. **Login/SignUp**: Remove "Phase 2" text, polish
7. **DiseaseResult**: Remove "Send to expert" Phase 2 toast, polish
8. **Settings**: Remove inactive language or add note
9. **MandiPrices**: Data source badge (AGMARKNET vs mock)
10. **Error boundary**: Catch and display errors gracefully
11. **README**: Update env table
12. **Skeleton loaders**: Crop, Disease, Ask (optional – lighter touch)
