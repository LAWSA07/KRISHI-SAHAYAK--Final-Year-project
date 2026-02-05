import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";

/** High-quality placeholder images for agriculture */
const HERO_IMG = "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1200&q=80";
const CROP_IMG = "https://images.unsplash.com/photo-1574943320219-553eb213f72d?w=400&q=80";
const DISEASE_IMG = "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=400&q=80";
const MANDI_IMG = "https://images.unsplash.com/photo-1605000797499-95a51c5269ae?w=400&q=80";

export default function Landing() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Hero */}
      <section className="relative flex-1 flex flex-col items-center justify-center px-4 py-16 sm:py-24 text-center overflow-hidden">
        {/* Background image overlay */}
        <div
          className="absolute inset-0 opacity-15 z-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url(${HERO_IMG})` }}
          aria-hidden
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b1517] via-transparent to-[#0b1517]/80 z-0" aria-hidden />

        <div className="relative z-10 w-full max-w-5xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-4 py-1.5 text-small text-accent-dim mb-6">
            <span className="mono-icon" aria-hidden>🌾</span>
            <span>AI for Indian Farmers</span>
          </div>
          <h1 className="text-display font-bold text-surface-base mb-3 font-display tracking-tight" id="landing-heading">
            कृषि सहायक
          </h1>
          <p className="text-xl text-surface-muted mb-2 max-w-2xl mx-auto">
            Smart crop recommendation, disease detection, and live mandi prices — all in one place.
          </p>
          <p className="max-w-xl mx-auto text-body text-surface-muted mb-10">
            Enter soil & weather for crop advice, upload a leaf image for disease diagnosis, or check mandi prices for any crop in India. Powered by ML and AI.
          </p>

          <div className="flex flex-wrap gap-3 justify-center mb-14">
            <Link to="/signup">
              <Button size="lg">Get started</Button>
            </Link>
            <Link to="/dashboard">
              <Button variant="secondary" size="lg">Try demo</Button>
            </Link>
          </div>

          <div className="flex flex-wrap justify-center gap-3 text-small text-surface-muted">
            <span className="rounded-full border border-glass-border bg-white/5 px-3 py-1">ML crop model</span>
            <span className="rounded-full border border-glass-border bg-white/5 px-3 py-1">CNN disease detection</span>
            <span className="rounded-full border border-glass-border bg-white/5 px-3 py-1">Live AGMARKNET prices</span>
            <span className="rounded-full border border-glass-border bg-white/5 px-3 py-1">RAG + LLM explainability</span>
          </div>
        </div>

        {/* Feature cards */}
        <section aria-labelledby="features-heading" className="relative z-10 w-full max-w-5xl">
          <h2 id="features-heading" className="sr-only">Features</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link to="/crop">
              <Card variant="glass" className="p-0 h-full overflow-hidden group hover:bg-white/10 transition-all duration-300 hover:scale-[1.02]">
                <div className="aspect-video overflow-hidden">
                  <img src={CROP_IMG} alt="" className="w-full h-full object-cover opacity-80 group-hover:opacity-90 transition-opacity" />
                </div>
                <div className="p-4 flex items-start gap-3">
                  <span className="mono-icon text-2xl shrink-0" aria-hidden>🌾</span>
                  <div className="text-left min-w-0">
                    <strong className="text-surface-base group-hover:text-accent-dim block">Crop recommendation</strong>
                    <p className="text-small text-surface-muted">Soil & weather → best crop + action plan</p>
                  </div>
                </div>
              </Card>
            </Link>
            <Link to="/disease">
              <Card variant="glass" className="p-0 h-full overflow-hidden group hover:bg-white/10 transition-all duration-300 hover:scale-[1.02]">
                <div className="aspect-video overflow-hidden">
                  <img src={DISEASE_IMG} alt="" className="w-full h-full object-cover opacity-80 group-hover:opacity-90 transition-opacity" />
                </div>
                <div className="p-4 flex items-start gap-3">
                  <span className="mono-icon text-2xl shrink-0" aria-hidden>🔬</span>
                  <div className="text-left min-w-0">
                    <strong className="text-surface-base group-hover:text-accent-dim block">Disease detection</strong>
                    <p className="text-small text-surface-muted">Upload leaf → treatment & prevention</p>
                  </div>
                </div>
              </Card>
            </Link>
            <Link to="/ask">
              <Card variant="glass" className="p-0 h-full overflow-hidden group hover:bg-white/10 transition-all duration-300 hover:scale-[1.02]">
                <div className="aspect-video bg-gradient-to-br from-accent/20 to-primary-500/20 flex items-center justify-center">
                  <span className="mono-icon text-5xl opacity-80" aria-hidden>💬</span>
                </div>
                <div className="p-4 flex items-start gap-3">
                  <span className="mono-icon text-2xl shrink-0" aria-hidden>💬</span>
                  <div className="text-left min-w-0">
                    <strong className="text-surface-base group-hover:text-accent-dim block">Ask AI + voice</strong>
                    <p className="text-small text-surface-muted">Chat or speak in your language</p>
                  </div>
                </div>
              </Card>
            </Link>
            <Link to="/dashboard">
              <Card variant="glass" className="p-0 h-full overflow-hidden group hover:bg-white/10 transition-all duration-300 hover:scale-[1.02]">
                <div className="aspect-video overflow-hidden">
                  <img src={MANDI_IMG} alt="" className="w-full h-full object-cover opacity-80 group-hover:opacity-90 transition-opacity" />
                </div>
                <div className="p-4 flex items-start gap-3">
                  <span className="mono-icon text-2xl shrink-0" aria-hidden>📊</span>
                  <div className="text-left min-w-0">
                    <strong className="text-surface-base group-hover:text-accent-dim block">Live mandi prices</strong>
                    <p className="text-small text-surface-muted">Any crop, any location in India</p>
                  </div>
                </div>
              </Card>
            </Link>
          </div>
        </section>
      </section>

      {/* About / What we do */}
      <section className="relative z-10 border-t border-glass-border py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-heading font-bold text-surface-base text-center mb-4 font-display">What is Krishi Sahayak?</h2>
          <p className="text-body text-surface-muted text-center max-w-2xl mx-auto mb-10">
            Krishi Sahayak is an AI-powered agriculture platform built for Indian farmers. We combine machine learning, computer vision, and live market data to help you make better farming decisions.
          </p>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <Card variant="glass" className="p-6 text-center">
              <span className="mono-icon text-3xl mb-3 block" aria-hidden>🤖</span>
              <h3 className="text-small font-semibold text-surface-base mb-2">ML-Powered Recommendations</h3>
              <p className="text-small text-surface-muted">Our crop model analyzes N, P, K, pH, rainfall, and soil type to recommend the best crop with actionable steps.</p>
            </Card>
            <Card variant="glass" className="p-6 text-center">
              <span className="mono-icon text-3xl mb-3 block" aria-hidden>🩺</span>
              <h3 className="text-small font-semibold text-surface-base mb-2">Disease Detection</h3>
              <p className="text-small text-surface-muted">Upload a leaf image — our CNN detects diseases and suggests treatment and prevention in simple language.</p>
            </Card>
            <Card variant="glass" className="p-6 text-center">
              <span className="mono-icon text-3xl mb-3 block" aria-hidden>📡</span>
              <h3 className="text-small font-semibold text-surface-base mb-2">Live Mandi Prices</h3>
              <p className="text-small text-surface-muted">Check real-time AGMARKNET mandi prices for any crop in any state. Plan sales with accurate market data.</p>
            </Card>
          </div>
          <div className="mt-10 text-center">
            <Link to="/dashboard">
              <Button variant="secondary">Explore Dashboard</Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="py-8 text-center border-t border-glass-border">
        <div className="flex flex-wrap justify-center gap-4 text-small text-surface-muted mb-4">
          <Link to="/privacy" className="hover:text-accent-dim transition-colors">Privacy Policy</Link>
          <span aria-hidden>·</span>
          <Link to="/terms" className="hover:text-accent-dim transition-colors">Terms of Service</Link>
        </div>
        <p className="text-small text-surface-muted">Farmer-first · Offline-ready · Explainable AI</p>
      </footer>
    </div>
  );
}
