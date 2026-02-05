import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { FarmCard } from "../components/farm/FarmCard";
import { MandiPrices } from "../components/market/MandiPrices";
import { Card, CardTitle, CardContent } from "../components/ui/Card";
import { getStoredUser, getStoredFarmProfile } from "../lib/auth";
import { getLatestAdvisory, getAdvisoryLog } from "../lib/advisoryLog";
import { getCropPrices, type CropPriceEntry, getWeather, type WeatherSnapshot, getAgentTasks, planAgentTasks, type AgentTask } from "../api/client";
import { useToast } from "../components/ui/Toast";

export default function Dashboard() {
  const location = useLocation();
  const user = getStoredUser();
  const profile = getStoredFarmProfile();
  const [latest, setLatest] = useState(getLatestAdvisory());
  const [log, setLog] = useState(getAdvisoryLog());
  const [livePrices, setLivePrices] = useState<CropPriceEntry[]>([]);
  const [pricesSource, setPricesSource] = useState<string | null>(null);
  const [pricesLoading, setPricesLoading] = useState(true);
  const [agentTasks, setAgentTasks] = useState<AgentTask[]>([]);
  const [agentLoading, setAgentLoading] = useState(true);
  const [agentPlanning, setAgentPlanning] = useState(false);
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [coords, setCoords] = useState<{ lat: number | null; lon: number | null }>({
    lat: null,
    lon: null,
  });
  const { addToast } = useToast();

  useEffect(() => {
    setLatest(getLatestAdvisory());
    setLog(getAdvisoryLog());
  }, [location.pathname]);

  // Fetch live mandi prices on mount (default: Maharashtra or user's state)
  useEffect(() => {
    const fetchLivePrices = async () => {
      setPricesLoading(true);
      try {
        // Use user's state from profile, or default to Maharashtra (major agricultural state)
        const defaultState = profile?.location?.split(",").pop()?.trim() || "Maharashtra";
        const res = await getCropPrices({
          state: defaultState,
          // No district or crop filter - get all available prices for the state
        });
        if (res.success && res.data.length > 0) {
          setLivePrices(res.data.slice(0, 5)); // Show top 5 prices
          setPricesSource(res.source || null);
        }
      } catch (e) {
        // Silently fail - user can still use the full MandiPrices component below
      } finally {
        setPricesLoading(false);
      }
    };
    fetchLivePrices();
  }, [profile?.location]);

  // Load existing agent tasks on mount
  useEffect(() => {
    setAgentLoading(true);
    getAgentTasks()
      .then((res) => setAgentTasks(res.tasks ?? []))
      .catch((e) => {
        // Silent: agent is optional, but show toast once
        addToast(e instanceof Error ? e.message : "Failed to load assistant tasks", "error");
      })
      .finally(() => setAgentLoading(false));
  }, []);

  const loadWeather = async (lat: number, lon: number) => {
    setWeatherLoading(true);
    try {
      const res = await getWeather({ lat, lon });
      setWeather(res.current);
      setCoords({ lat: res.lat, lon: res.lon });
    } catch (e) {
      addToast(e instanceof Error ? e.message : "Failed to load weather", "error");
    } finally {
      setWeatherLoading(false);
    }
  };

  return (
    <>
      <h1 className="text-heading font-semibold mb-2">Dashboard</h1>
      <p className="text-body text-surface-muted mb-6">
        Your farm at a glance: crop advice, disease detection, mandi prices, and quick actions.
      </p>

      {/* Quick actions bento */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <FarmCard
          title="Crop Recommendation"
          description="Soil & weather → best crop"
          icon="🌾"
          href="/crop"
        />
        <FarmCard
          title="Disease Detection"
          description="Upload leaf image"
          icon="🔬"
          href="/disease"
        />
        <FarmCard
          title="Ask AI"
          description="Chat & voice"
          icon="💬"
          href="/ask"
        />
        <FarmCard
          title="Live Mandi Prices"
          description="Any crop, any location"
          icon="📊"
          href="/dashboard#mandi"
        />
        <FarmCard
          title="My Activity Summary"
          description="Soil, disease, Q&A, mandi — all in one"
          icon="📄"
          href="/summary"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card variant="glass" className="p-4">
          <CardTitle className="mb-2">Your farm</CardTitle>
          <CardContent className="space-y-3">
            {(user?.name || user?.phone) && (
              <div className="text-small">
                <p className="font-medium text-surface-base">{user.name || "Farmer"}</p>
                {user.phone && <p className="text-surface-muted">{user.phone}</p>}
              </div>
            )}
            {profile?.location || profile?.area || profile?.crops?.length ? (
              <ul className="list-disc list-inside text-small space-y-1 text-surface-muted">
                {profile.location && <li>Location: {profile.location}</li>}
                {profile.area && <li>Area: {profile.area}</li>}
                {profile.crops && profile.crops.length > 0 && <li>Crops: {profile.crops.join(", ")}</li>}
              </ul>
            ) : (
              <p className="text-small text-surface-muted">
                No farm profile yet. <Link to="/onboarding" className="text-accent-dim hover:underline">Create one</Link> for personalized advice.
              </p>
            )}
            <div className="pt-2 border-t border-glass-border text-small text-surface-muted">
              <p>Advisories: {log.length} total · {log.filter((e) => e.actionTaken).length} actions taken</p>
            </div>
          </CardContent>
        </Card>

        <Card variant="glass" className="p-4">
          <CardTitle className="mb-2">Latest advisory</CardTitle>
          <CardContent>
            {latest ? (
              <>
                <p className="text-small text-surface-base font-medium mb-1">{latest.summary}</p>
                <p className="text-small text-surface-muted">
                  {new Date(latest.at).toLocaleDateString(undefined, { dateStyle: "medium" })} · {latest.type === "crop" ? "Crop" : "Disease"}
                </p>
                <Link to="/logs" className="text-small text-accent-dim hover:underline mt-2 inline-block">View all in Farm Logs →</Link>
              </>
            ) : (
              <p className="text-small text-surface-muted">
                No advisories yet. Use <Link to="/crop" className="text-accent-dim hover:underline">Crop Recommendation</Link> or <Link to="/disease" className="text-accent-dim hover:underline">Disease Detection</Link> to get AI advice.
              </p>
            )}
          </CardContent>
        </Card>

        <Card variant="glass" className="p-4">
          <CardTitle className="mb-2 flex items-center gap-2">
            <span className="mono-icon" aria-hidden>📊</span>
            Today's Mandi Prices
          </CardTitle>
          <CardContent>
            {pricesLoading ? (
              <div className="space-y-2 animate-pulse">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-12 rounded bg-white/10" />
                ))}
              </div>
            ) : livePrices.length > 0 ? (
              <>
                <div className="space-y-2 mb-3">
                  {livePrices.map((price, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-2 rounded-card bg-white/5 border border-glass-border"
                    >
                      <div>
                        <p className="text-small font-medium text-surface-base">{price.crop_name}</p>
                        <p className="text-xs text-surface-muted">{price.district}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-small font-semibold text-emerald-400">
                          ₹{price.modal_price.toLocaleString("en-IN")}
                        </p>
                        <p className="text-xs text-surface-muted">/Quintal</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-glass-border">
                  <Link
                    to="/dashboard#mandi"
                    className="text-small text-accent-dim hover:text-accent hover:underline"
                  >
                    View all prices →
                  </Link>
                  {pricesSource && (
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                        pricesSource === "datagov"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : pricesSource === "agmarknet"
                          ? "bg-teal-500/20 text-teal-300"
                          : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {pricesSource === "datagov"
                        ? "data.gov.in"
                        : pricesSource === "agmarknet"
                        ? "AGMARKNET"
                        : "Sample"}
                    </span>
                  )}
                </div>
              </>
            ) : (
              <p className="text-small text-surface-muted">
                No live prices available. <Link to="/dashboard#mandi" className="text-accent-dim hover:underline">Search manually</Link> for your state and crop.
              </p>
            )}
          </CardContent>
        </Card>

        <Card variant="glass" className="p-4">
          <CardTitle className="mb-2">Pending actions</CardTitle>
          <CardContent>
            {latest?.crop?.action_plan && latest.crop.action_plan.length > 0 ? (
              <ul className="list-disc list-inside text-small text-surface-muted space-y-1">
                {latest.crop.action_plan.slice(0, 5).map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ul>
            ) : latest?.disease?.treatment && latest.disease.treatment.length > 0 ? (
              <ul className="list-disc list-inside text-small text-surface-muted space-y-1">
                {latest.disease.treatment.slice(0, 5).map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ul>
            ) : (
              <p className="text-small text-surface-muted">
                No pending actions. Follow the steps in your latest advisory when you get one.
              </p>
            )}
          </CardContent>
        </Card>

        <Card variant="glass" className="p-4">
          <CardTitle className="mb-2 flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <span className="mono-icon" aria-hidden>🤖</span>
              Smart Assistant
            </span>
            <button
              type="button"
              onClick={() => {
                setAgentPlanning(true);
                planAgentTasks()
                  .then((res) => {
                    setAgentTasks(res.tasks ?? []);
                    addToast(
                      res.created > 0
                        ? `Updated plan with ${res.created} task${res.created === 1 ? "" : "s"}.`
                        : "No new tasks to plan right now.",
                      "info"
                    );
                  })
                  .catch((e) =>
                    addToast(e instanceof Error ? e.message : "Failed to plan tasks", "error")
                  )
                  .finally(() => setAgentPlanning(false));
              }}
              className="text-small text-accent-dim hover:text-accent disabled:opacity-60"
              disabled={agentPlanning}
            >
              {agentPlanning ? "Planning…" : "Refresh plan"}
            </button>
          </CardTitle>
          <CardContent>
            {agentLoading ? (
              <div className="space-y-2 animate-pulse">
                <div className="h-10 rounded bg-white/10" />
                <div className="h-10 rounded bg-white/10" />
              </div>
            ) : agentTasks.length === 0 ? (
              <p className="text-small text-surface-muted">
                No smart tasks yet. Use Crop Recommendation, Disease Detection, Ask AI, and Mandi Prices, then click
                &quot;Refresh plan&quot; to see auto-generated next steps.
              </p>
            ) : (
              <ul className="space-y-2 text-small">
                {agentTasks.slice(0, 5).map((t) => (
                  <li
                    key={t.id ?? t.title}
                    className="rounded-card bg-white/5 border border-glass-border p-3 flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-surface-base">{t.title}</span>
                      <span
                        className={
                          t.priority === "high"
                            ? "text-xs px-2 py-0.5 rounded-full bg-red-500/20 text-red-200"
                            : t.priority === "low"
                            ? "text-xs px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-200"
                            : "text-xs px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-200"
                        }
                      >
                        {t.priority ?? "medium"}
                      </span>
                    </div>
                    {t.description && (
                      <p className="text-surface-muted">
                        {t.description}
                      </p>
                    )}
                    {t.due_days != null && (
                      <p className="text-xs text-surface-muted">
                        Suggested within {t.due_days} day{t.due_days === 1 ? "" : "s"}.
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card variant="glass" className="p-4">
          <CardTitle className="mb-2 flex items-center gap-2">
            <span className="mono-icon" aria-hidden>🌤️</span>
            Live Weather
          </CardTitle>
          <CardContent>
            <p className="text-small mb-3">
              See real-time weather at your location using Open-Meteo (no API key). Use this when planning irrigation,
              spraying, or harvest.
            </p>
            <div className="flex flex-wrap items-center gap-2 mb-3 text-small">
              <button
                type="button"
                onClick={() => {
                  if (typeof window === "undefined" || !("geolocation" in navigator)) {
                    addToast("Geolocation not supported in this browser.", "error");
                    return;
                  }
                  setWeatherLoading(true);
                  navigator.geolocation.getCurrentPosition(
                    (pos) => {
                      const { latitude, longitude } = pos.coords;
                      loadWeather(latitude, longitude);
                    },
                    () => {
                      setWeatherLoading(false);
                      addToast(
                        "Could not get your location. Please allow location access in your browser settings.",
                        "error"
                      );
                    },
                    { enableHighAccuracy: true, timeout: 10000 }
                  );
                }}
                className="inline-flex items-center gap-1 rounded-card px-3 py-1 border border-glass-border bg-white/5 hover:bg-white/10"
                disabled={weatherLoading}
              >
                {weatherLoading ? "Detecting…" : "Use my GPS location"}
              </button>
              {profile?.location && (
                <span className="text-surface-muted">
                  Farm location: {profile.location}
                </span>
              )}
            </div>
            {weather ? (
              <div className="space-y-3">
                <div className="flex items-baseline gap-3">
                  <span className="text-4xl font-semibold text-surface-base">
                    {weather.temperature_c != null ? `${weather.temperature_c.toFixed(1)}°C` : "--"}
                  </span>
                  <span className="text-small text-surface-muted">
                    {coords.lat != null && coords.lon != null
                      ? `@ ${coords.lat.toFixed(3)}, ${coords.lon.toFixed(3)}`
                      : ""}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-small">
                  <div className="rounded-card bg-white/5 p-2 text-center">
                    <p className="text-xs text-surface-muted">Humidity</p>
                    <p className="font-semibold text-surface-base">
                      {weather.humidity_pct != null ? `${weather.humidity_pct}%` : "--"}
                    </p>
                  </div>
                  <div className="rounded-card bg-white/5 p-2 text-center">
                    <p className="text-xs text-surface-muted">Rain</p>
                    <p className="font-semibold text-surface-base">
                      {weather.rain_mm != null ? `${weather.rain_mm} mm` : "0 mm"}
                    </p>
                  </div>
                  <div className="rounded-card bg-white/5 p-2 text-center">
                    <p className="text-xs text-surface-muted">Wind</p>
                    <p className="font-semibold text-surface-base">
                      {weather.wind_speed_10m_ms != null ? `${weather.wind_speed_10m_ms} m/s` : "--"}
                    </p>
                  </div>
                </div>
                {weather.time && (
                  <p className="text-xs text-surface-muted">
                    Updated: {new Date(weather.time).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-small text-surface-muted">
                Click &quot;Use my GPS location&quot; to see current temperature, humidity, rain and wind for your farm.
              </p>
            )}
          </CardContent>
        </Card>

        <div id="mandi">
          <MandiPrices />
        </div>
      </div>
    </>
  );
}
