import { useState, useRef, useEffect, useCallback } from "react";
import { Card } from "../components/ui/Card";
import { Label, Textarea, FormGroup, Input } from "../components/ui/Form";
import Button from "../components/ui/Button";
import VoiceInput from "../components/VoiceInput";
import { useAskAI } from "../hooks/useAskAI";
import { useToast } from "../components/ui/Toast";
import type { VoiceAskResult } from "../lib/api";

interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  at: Date;
}

/** Map AssemblyAI language_code to BCP-47 for SpeechSynthesis (e.g. en-us -> en-IN, hi -> hi-IN). */
function speechLang(code: string): string {
  const c = (code || "").toLowerCase().replace("_", "-");
  if (c.startsWith("en")) return "en-IN";
  if (c.startsWith("hi")) return "hi-IN";
  if (c.startsWith("mr")) return "mr-IN";
  if (c.startsWith("ta")) return "ta-IN";
  if (c.startsWith("te")) return "te-IN";
  if (c.startsWith("bn")) return "bn-IN";
  if (c.startsWith("gu")) return "gu-IN";
  if (c.startsWith("kn")) return "kn-IN";
  if (c.startsWith("ml")) return "ml-IN";
  if (c.startsWith("pa")) return "pa-IN";
  return c || "en-IN";
}

/** Short summary for TTS: first 2–3 sentences or ~220 chars. */
function getAnswerSummary(text: string, maxSentences = 3): string {
  if (!text?.trim()) return "";
  const trimmed = text.trim();
  const sentences = trimmed.split(/(?<=[.!?])\s+/).filter(Boolean);
  if (sentences.length <= maxSentences) return trimmed;
  const summary = sentences.slice(0, maxSentences).join(" ");
  return summary.length > 280 ? summary.slice(0, 277).replace(/\s+\S*$/, "") + "…" : summary;
}

export default function AskAI() {
  const [text, setText] = useState("");
  const [locationText, setLocationText] = useState("");
  const [coords, setCoords] = useState<{ lat: number | null; lon: number | null }>({
    lat: null,
    lon: null,
  });
  const [locPending, setLocPending] = useState(false);
  const [history, setHistory] = useState<Message[]>([]);
  const listRef = useRef<HTMLDivElement>(null);
  const ask = useAskAI();
  const { addToast } = useToast();

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [history]);

  const speak = useCallback((answer: string, languageCode: string) => {
    if (!answer || typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(answer);
    u.lang = speechLang(languageCode);
    u.rate = 0.9;
    window.speechSynthesis.speak(u);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = text.trim();
    if (!q) return;
    setText("");
    setHistory((prev) => [...prev, { id: `u-${Date.now()}`, role: "user", text: q, at: new Date() }]);
    ask.mutate(
      {
        text: q,
        location_text: locationText.trim() || undefined,
        lat: coords.lat ?? undefined,
        lon: coords.lon ?? undefined,
      },
      {
      onSuccess: (res) => {
        setHistory((prev) => [
          ...prev,
          { id: `a-${Date.now()}`, role: "assistant", text: res.answer, at: new Date() },
        ]);
        },
        onError: (err) => addToast(err instanceof Error ? err.message : "Request failed", "error"),
      }
    );
  };

  const handleVoiceResult = useCallback(
    (result: VoiceAskResult) => {
      const uid = `u-${Date.now()}`;
      const aid = `a-${Date.now()}`;
      setHistory((prev) => [
        ...prev,
        { id: uid, role: "user", text: result.transcript || "(voice)", at: new Date() },
        { id: aid, role: "assistant", text: result.answer, at: new Date() },
      ]);
      speak(getAnswerSummary(result.answer), result.language_code);
    },
    [speak]
  );

  return (
    <>
      <h1 className="text-heading font-semibold mb-2">Ask AI</h1>
      <p className="text-body text-surface-muted mb-6">
        Ask any agriculture question in text or by voice (in your language). Answer is shown and spoken in your language.
      </p>

      <Card variant="glass" className="p-4 mb-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormGroup>
            <Label htmlFor="ask-input">Your question</Label>
            <Textarea
              id="ask-input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g. When should I irrigate wheat? Or use Voice to speak."
              rows={3}
              disabled={ask.isPending}
              aria-label="Your question"
            />
          </FormGroup>
          <FormGroup>
            <Label htmlFor="ask-location">Location (optional)</Label>
            <div className="space-y-2">
              <Input
                id="ask-location"
                value={locationText}
                onChange={(e) => setLocationText(e.target.value)}
                placeholder="Village / district / state or PIN code"
                disabled={ask.isPending}
              />
              <div className="flex flex-wrap items-center gap-2 text-small text-surface-muted">
                <button
                  type="button"
                  onClick={() => {
                    if (typeof window === "undefined" || !("geolocation" in navigator)) {
                      addToast("Geolocation not supported in this browser.", "error");
                      return;
                    }
                    setLocPending(true);
                    navigator.geolocation.getCurrentPosition(
                      (pos) => {
                        const { latitude, longitude } = pos.coords;
                        setCoords({ lat: latitude, lon: longitude });
                        setLocPending(false);
                      },
                      () => {
                        setLocPending(false);
                        addToast("Could not get your location. Please allow location access or enter it manually.", "error");
                      },
                      { enableHighAccuracy: true, timeout: 10000 }
                    );
                  }}
                  className="inline-flex items-center gap-1 rounded-card px-3 py-1 border border-glass-border bg-white/5 text-small hover:bg-white/10"
                  disabled={locPending || ask.isPending}
                >
                  {locPending ? "Detecting location…" : "Use my GPS location"}
                </button>
                {coords.lat != null && coords.lon != null && (
                  <span>
                    Using device location (approx): {coords.lat.toFixed(3)}, {coords.lon.toFixed(3)}
                  </span>
                )}
              </div>
            </div>
          </FormGroup>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" loading={ask.isPending} disabled={!text.trim()}>
              Ask
            </Button>
            <VoiceInput
              onVoiceResult={handleVoiceResult}
              onError={(msg) => addToast(msg, "error")}
              disabled={ask.isPending}
            />
          </div>
        </form>
      </Card>

      {history.length > 0 && (
        <Card variant="strong" className="p-4">
          <h2 className="text-small font-semibold text-surface-base mb-3">History</h2>
          <div ref={listRef} className="max-h-[50vh] overflow-y-auto space-y-3">
            {history.map((m) => (
              <div
                key={m.id}
                className={m.role === "user" ? "text-right" : "text-left"}
              >
                <span className="text-small text-surface-muted">
                  {m.role === "user" ? "You" : "Krishi Sahayak"}
                </span>
                <div
                  className={
                    m.role === "user"
                      ? "inline-block mt-1 px-3 py-2 rounded-card bg-gradient-to-r from-primary-400/30 to-accent/30 text-body border border-white/10"
                      : "mt-1 px-3 py-2 rounded-card bg-white/10 text-body whitespace-pre-wrap border border-glass-border/60"
                  }
                >
                  {m.text}
                  {m.role === "assistant" && m.text && (
                    <button
                      type="button"
                      onClick={() => speak(getAnswerSummary(m.text), "en-IN")}
                      className="mt-2 flex items-center gap-1.5 text-small text-accent-dim hover:text-accent focus:outline-none focus:ring-2 focus:ring-accent rounded px-2 py-1"
                      title="Speak summary"
                      aria-label="Speak answer summary"
                    >
                      <span className="mono-icon" aria-hidden>🔊</span> Speak summary
                    </button>
                  )}
                </div>
              </div>
            ))}
            {ask.isPending && (
              <div className="text-left animate-pulse">
                <span className="text-small text-surface-muted">Krishi Sahayak</span>
                <div className="mt-1 px-3 py-2 rounded-card bg-white/10 space-y-2">
                  <div className="h-3 w-full rounded bg-white/15" />
                  <div className="h-3 w-4/5 rounded bg-white/15" />
                  <div className="h-3 w-2/3 rounded bg-white/15" />
                </div>
              </div>
            )}
          </div>
        </Card>
      )}
    </>
  );
}
