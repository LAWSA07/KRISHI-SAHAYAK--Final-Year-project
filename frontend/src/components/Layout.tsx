import { useState, useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { cn } from "../lib/cn";
import { useBackendHealth } from "../hooks/useBackendHealth";
import { BACKEND_NOT_RUNNING_MESSAGE } from "../api/client";
import { getStoredUser, getStoredFarmProfile } from "../lib/auth";

const navItems = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/crop", label: "Crop" },
  { to: "/disease", label: "Disease" },
  { to: "/ask", label: "Ask AI" },
  { to: "/logs", label: "Farm Logs" },
  { to: "/summary", label: "My Summary" },
  { to: "/settings", label: "Settings" },
];

export default function Layout() {
  const location = useLocation();
  const { connected, checking } = useBackendHealth();
  const [backendBannerDismissed, setBackendBannerDismissed] = useState(false);
  const [online, setOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const user = getStoredUser();
  const profile = getStoredFarmProfile();
  const displayName = user?.name || user?.phone || "Guest Farmer";
  const initials = displayName
    .split(" ")
    .map((s) => s.trim()[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen relative">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-primary-500/20 blur-3xl animate-float" />
        <div className="absolute top-20 right-0 h-80 w-80 rounded-full bg-accent/20 blur-3xl animate-float" />
        <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-primary-400/15 blur-3xl" />
      </div>
      <div className="flex min-h-screen">
        {/* Sidebar (desktop) */}
        <aside className="hidden md:flex md:w-64 lg:w-72 border-r border-glass-border card-glass-strong flex-col">
          <div className="p-5 border-b border-glass-border">
            <Link
              to="/"
              className="flex items-center gap-2 font-bold text-lg text-surface-base rounded-card hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 font-display tracking-wide px-2 py-1"
              aria-label="Krishi Sahayak home"
            >
              कृषि सहायक
            </Link>
          </div>
          <div className="p-5 border-b border-glass-border">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-full bg-white/10 border border-glass-border flex items-center justify-center text-sm font-semibold text-surface-base">
                {initials || "KS"}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-surface-base truncate">{displayName}</p>
                <p className="text-xs text-surface-muted truncate">
                  {profile?.location ? profile.location : "Farm profile not set"}
                </p>
              </div>
            </div>
          </div>
          <nav className="p-4 space-y-1" aria-label="Sidebar navigation">
            {navItems.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className={cn(
                  "flex items-center min-h-[44px] px-3 py-2 rounded-card text-small font-medium transition-all duration-fast",
                  location.pathname === to
                    ? "bg-white/10 text-surface-base shadow-glass"
                    : "text-surface-muted hover:bg-white/10 hover:text-surface-base"
                )}
                aria-current={location.pathname === to ? "page" : undefined}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="mt-auto p-4 border-t border-glass-border text-xs text-surface-muted">
            <div className="flex items-center justify-between">
              <Link to="/privacy" className="hover:text-accent-dim transition-colors">Privacy</Link>
              <Link to="/terms" className="hover:text-accent-dim transition-colors">Terms</Link>
            </div>
          </div>
        </aside>

        {/* Main content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Mobile top bar */}
          <header className="md:hidden sticky top-0 z-40 card-glass-strong border-b border-glass-border">
            <nav className="flex items-center justify-between gap-2 p-3" aria-label="Main navigation">
              <Link
                to="/"
                className="flex items-center gap-2 font-bold text-base text-surface-base rounded-card hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 font-display tracking-wide px-2 py-1"
                aria-label="Krishi Sahayak home"
              >
                कृषि सहायक
              </Link>
              <div className="flex items-center gap-2">
                {!online && (
                  <span className="rounded-card bg-amber-500/20 text-amber-200 text-xs px-2 py-1 font-medium" role="status" aria-live="polite">
                    Offline
                  </span>
                )}
                <button
                  type="button"
                  className="tap-target flex items-center justify-center rounded-card hover:bg-white/5 text-surface-base"
                  onClick={() => setMobileNavOpen((o) => !o)}
                  aria-expanded={mobileNavOpen}
                  aria-label="Toggle menu"
                >
                  <span className="text-2xl" aria-hidden>{mobileNavOpen ? "✕" : "☰"}</span>
                </button>
              </div>
            </nav>
            {mobileNavOpen && (
              <div className="border-t border-glass-border p-3 space-y-1">
                <div className="px-2 py-2">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-white/10 border border-glass-border flex items-center justify-center text-sm font-semibold text-surface-base">
                      {initials || "KS"}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-surface-base truncate">{displayName}</p>
                      <p className="text-xs text-surface-muted truncate">
                        {profile?.location ? profile.location : "Farm profile not set"}
                      </p>
                    </div>
                  </div>
                </div>
                {navItems.map(({ to, label }) => (
                  <Link
                    key={to}
                    to={to}
                    className={cn(
                      "flex items-center min-h-[44px] px-3 py-2 rounded-card text-small font-medium w-full",
                      location.pathname === to ? "bg-white/10 text-surface-base" : "text-surface-muted hover:bg-white/10"
                    )}
                  >
                    {label}
                  </Link>
                ))}
              </div>
            )}
          </header>

          {!checking && !connected && !backendBannerDismissed && (
            <div className="sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-2 bg-amber-500/20 border-b border-amber-500/30 text-small text-amber-200" role="alert">
              <span>{BACKEND_NOT_RUNNING_MESSAGE}</span>
              <button
                type="button"
                className="shrink-0 min-h-[44px] min-w-[44px] rounded-card hover:bg-amber-500/20"
                onClick={() => setBackendBannerDismissed(true)}
                aria-label="Dismiss"
              >
                ✕
              </button>
            </div>
          )}
          <main className="flex-1 p-4 sm:p-6 max-w-5xl w-full mx-auto">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
